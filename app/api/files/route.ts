import { identity, originCheck, failure, json, readData, commit, put } from '../../../lib/server';
import { ApiError } from '../../../lib/errors';
import { prepareUpload, getUpload, finishUpload } from '../../../lib/uploads';
import { stateResponse } from '../../../lib/storage';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  try {
    originCheck(req);
    const user = await identity(req), text = await req.text();
    if (text.length > 16000) throw new ApiError(413, 'Solicitação muito extensa.');
    const body = JSON.parse(text), data = await readData(user);
    if (body.phase === 'prepare') return json(await prepareUpload(user.id, data, body));
    if (body.phase !== 'complete') throw new ApiError(400, 'Etapa de envio inválida.');
    if (data.attachments.some((file: any) => file.id === body.id)) return stateResponse(user.id, data);
    if (body.revision !== data.revision) throw new ApiError(409, 'Os dados mudaram em outra aba. Atualize e envie novamente.');
    const intent = await getUpload(user.id, body.id, 'attachment');
    if (intent.topicId && !data.topics.some(t => t.id === intent.topicId)) throw new ApiError(400, 'O tema foi removido. Envie novamente.');
    const row = { id: intent.id, key: intent.path, name: intent.name, mime: intent.mime, size: intent.size, topicId: intent.topicId, date: new Date().toISOString() };
    await commit(user.id, data.revision, data.config, [put('attachments', user.id, row)], 'attachment', { id: row.id, name: row.name });
    await finishUpload(user.id, intent);
    return stateResponse(user.id, await readData(user));
  } catch (e) { return failure(e); }
}
