import { identity, originCheck, failure, readData, mutate } from '../../../lib/server';
import { ApiError } from '../../../lib/errors';
import { stateResponse } from '../../../lib/storage';
import { getUpload, finishUpload } from '../../../lib/uploads';
import { createServerSupabase } from '../../../lib/supabase/server';
import type { UploadIntent } from '../../../lib/uploads';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  try { const user = await identity(req); return stateResponse(user.id, await readData(user)); }
  catch (e) { return failure(e); }
}
export async function POST(req: Request) {
  try {
    originCheck(req);
    const user = await identity(req), text = await req.text();
    if (Buffer.byteLength(text) > 3.5 * 1024 * 1024) throw new ApiError(413, 'Solicitação muito extensa. Use a opção Restaurar backup para importar arquivos.');
    let payload = JSON.parse(text), imported: UploadIntent | undefined;
    if (payload.action === 'restoreFromUpload') {
      imported = await getUpload(user.id, payload.uploadId, 'restore');
      const client = await createServerSupabase(), result = await client.storage.from(imported.bucket).download(imported.path);
      if (result.error || !result.data) throw new ApiError(400, 'Backup indisponível. Envie o arquivo novamente.');
      if (result.data.size > 40 * 1024 * 1024) throw new ApiError(413, 'O backup excede 40 MB.');
      payload = { action: 'restore', revision: payload.revision, backup: JSON.parse(await result.data.text()) };
    }
    const data = await mutate(user, payload);
    if (imported) await finishUpload(user.id, imported, true);
    return stateResponse(user.id, data);
  } catch (e) { return failure(e); }
}
