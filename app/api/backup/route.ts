import { identity, json, failure, readData, bucket } from '../../../lib/server';
import { ApiError } from '../../../lib/errors';
import { storePrivateJSON } from '../../../lib/storage';
import { VERSION, ALG_VERSION, today } from '../../../lib/model';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  try {
    const user = await identity(req), data = await readData(user);
    if (data.attachments.reduce((s: number, f: any) => s + f.size, 0) > 25 * 1024 * 1024) throw new ApiError(413, 'Os anexos ultrapassam 25 MB. Exporte os registros sem anexos e baixe os materiais individualmente.');
    const files = []; let total = 0;
    for (const f of data.attachments) {
      const obj = await bucket().get(f.key);
      if (!obj) throw new ApiError(503, `Anexo indisponível: ${f.name}. Backup não gerado.`);
      const bytes = Buffer.from(await obj.arrayBuffer()); total += bytes.length;
      if (total > 25 * 1024 * 1024) throw new ApiError(413, 'Os anexos ultrapassam 25 MB. Exporte os registros e baixe os materiais individualmente.');
      files.push({ id: f.id, content: bytes.toString('base64') });
    }
    const backup = { format: 'mnemos-backup', version: 1, app: VERSION, algorithm: ALG_VERSION, createdAt: new Date().toISOString(), data, files };
    return json(await storePrivateJSON(user.id, 'exports', backup, `MNEMOS_backup_${today()}.json`));
  } catch (e) { return failure(e); }
}
