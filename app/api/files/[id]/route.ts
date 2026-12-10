import { identity, failure, readData } from '../../../../lib/server';
import { createServerSupabase } from '../../../../lib/supabase/server';
import { FILES_BUCKET } from '../../../../lib/supabase/config';
import { storageError } from '../../../../lib/storage';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await identity(req), data = await readData(user), { id } = await context.params;
    const file = data.attachments.find((f: any) => f.id === id);
    if (!file) return new Response('Arquivo não encontrado', { status: 404 });
    const client = await createServerSupabase();
    const image = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mime);
    const signed = await client.storage.from(FILES_BUCKET).createSignedUrl(file.key, 60, image ? undefined : { download: file.name });
    if (signed.error) storageError(signed.error);
    return new Response(null, { status: 303, headers: { Location: signed.data!.signedUrl, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
  } catch (e) { return failure(e); }
}
