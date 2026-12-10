import { createServerSupabase } from './supabase/server';
import { publicSupabaseConfig, FILES_BUCKET, BACKUPS_BUCKET } from './supabase/config';
import { ApiError } from './errors';
import { databaseError } from './persistence';
import { storageError } from './storage';
import { uid } from './model';
import type { Data } from './model';

export type UploadIntent = { id: string; purpose: 'attachment' | 'restore'; path: string; bucket: string; name: string; mime: string; size: number; topicId: string | null; expires: number };

export async function prepareUpload(userId: string, data: Data, body: any) {
  const purpose = body.purpose === 'restore' ? 'restore' : 'attachment';
  const limit = purpose === 'restore' ? 40 * 1024 * 1024 : 10 * 1024 * 1024;
  if (body.revision !== data.revision) throw new ApiError(409, 'Os dados mudaram em outra aba. Atualize antes de anexar.');
  if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 255 || !Number.isInteger(body.size) || body.size < 1 || body.size > limit) throw new ApiError(400, `Escolha um arquivo de até ${limit / 1024 / 1024} MB.`);
  if (body.mime != null && (typeof body.mime !== 'string' || body.mime.length > 150 || !/^[\w.+-]+\/[\w.+-]+$/.test(body.mime))) throw new ApiError(400, 'Tipo de arquivo inválido.');
  if (body.topicId && !data.topics.some(t => t.id === body.topicId)) throw new ApiError(400, 'Tema não encontrado.');
  const client = await createServerSupabase(), id = uid();
  const intent: UploadIntent = {
    id, purpose, path: `${userId}/${purpose === 'restore' ? 'imports/' : ''}${id}`,
    bucket: purpose === 'restore' ? BACKUPS_BUCKET : FILES_BUCKET,
    name: body.name, mime: body.mime || 'application/octet-stream', size: body.size,
    topicId: body.topicId || null, expires: Date.now() + 30 * 60 * 1000,
  };
  const inserted = await client.from('upload_intents').insert({ id, user_id: userId, data: intent });
  if (inserted.error) databaseError(inserted.error);
  const signed = await client.storage.from(intent.bucket).createSignedUploadUrl(intent.path, { upsert: false });
  if (signed.error) storageError(signed.error);
  const config = publicSupabaseConfig();
  return { id, bucket: intent.bucket, path: intent.path, token: signed.data!.token, url: config.url, publicKey: config.key };
}

export async function getUpload(userId: string, id: unknown, purpose: UploadIntent['purpose']) {
  if (typeof id !== 'string' || !/^[\w-]{1,150}$/.test(id)) throw new ApiError(400, 'Envio inválido.');
  const client = await createServerSupabase();
  const result = await client.from('upload_intents').select('data').eq('id', id).eq('user_id', userId).maybeSingle();
  if (result.error) databaseError(result.error);
  const intent = result.data?.data as UploadIntent | undefined;
  if (!intent || intent.purpose !== purpose || intent.expires < Date.now() || !intent.path.startsWith(`${userId}/`)) throw new ApiError(400, 'Este envio expirou ou não foi encontrado. Envie o arquivo novamente.');
  const info = await client.storage.from(intent.bucket).info(intent.path);
  if (info.error) throw new ApiError(400, 'O arquivo ainda não terminou de ser enviado. Tente novamente.');
  if (Number(info.data.size) !== intent.size) throw new ApiError(400, 'O tamanho recebido difere do arquivo escolhido. Envie novamente.');
  return intent;
}

export async function finishUpload(userId: string, intent: UploadIntent, removeObject = false) {
  const client = await createServerSupabase();
  if (removeObject) await client.storage.from(intent.bucket).remove([intent.path]);
  const result = await client.from('upload_intents').delete().eq('id', intent.id).eq('user_id', userId);
  if (result.error) console.error('MNEMOS upload cleanup failed', { code: result.error.code });
}
