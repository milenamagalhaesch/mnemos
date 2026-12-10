'use client';
import { createClient } from '@supabase/supabase-js';

export async function directUpload(file: File, revision: string, topicId = '', purpose: 'attachment' | 'restore' = 'attachment') {
  const res = await fetch('/api/files', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phase: 'prepare', name: file.name, mime: file.type || 'application/octet-stream', size: file.size, topicId, revision, purpose }),
  });
  const prepared = await res.json();
  if (!res.ok) throw new Error(prepared.error || 'Não foi possível preparar o envio.');
  const client = createClient(prepared.url, prepared.publicKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { error } = await client.storage.from(prepared.bucket).uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type || 'application/octet-stream' });
  if (error) throw new Error('O envio do arquivo não foi concluído. Confira sua conexão e tente novamente.');
  return prepared.id as string;
}
