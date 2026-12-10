import { SetupError } from '../errors';
export const FILES_BUCKET = 'mnemos-files';
export const BACKUPS_BUCKET = 'mnemos-backups';
export function publicSupabaseConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) throw new SetupError('Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY na Vercel e publique novamente.');
  try { const parsed = new URL(url); if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error(); }
  catch { throw new SetupError('A URL do Supabase deve ser uma URL HTTPS válida, copiada do painel do seu projeto.'); }
  if (key.startsWith('sb_secret_')) throw new SetupError('Use a chave publishable do Supabase. Chaves secretas não podem ser usadas nesta configuração.');
  if (key.startsWith('eyJ')) {
    try { const payload = JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))); if (payload.role !== 'anon') throw new SetupError('Use a chave publishable ou anon. A chave service_role não deve ser usada pelo aplicativo.'); }
    catch (e) { if (e instanceof SetupError) throw e; throw new SetupError('A chave pública do Supabase está incompleta ou inválida.'); }
  } else if (!key.startsWith('sb_publishable_')) throw new SetupError('Copie a chave pública publishable do painel do Supabase.');
  return { url, key };
}
