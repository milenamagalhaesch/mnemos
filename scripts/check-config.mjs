import { existsSync } from 'node:fs';
for (const filename of ['.env.local', '.env']) if (existsSync(filename)) process.loadEnvFile(filename);
const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
const missing = [];
if (!url) missing.push('NEXT_PUBLIC_SUPABASE_URL');
if (!key) missing.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
if (missing.length) { console.error(`Configure: ${missing.join(', ')}. Consulte DEPLOY_VERCEL.md.`); process.exit(1); }
try { const parsed = new URL(url); if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error(); }
catch { console.error('A URL do Supabase precisa ser HTTPS e não pode conter credenciais.'); process.exit(1); }
if (key.startsWith('sb_secret_')) { console.error('Use a chave pública publishable, nunca uma chave secret.'); process.exit(1); }
if (key.startsWith('eyJ')) {
  try { if (JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role !== 'anon') throw new Error(); }
  catch { console.error('Chave pública inválida. Use publishable ou a chave legada anon.'); process.exit(1); }
} else if (!key.startsWith('sb_publishable_')) { console.error('Copie a chave publishable do painel do Supabase.'); process.exit(1); }
console.log('Variáveis presentes e formato válido. Valores omitidos. A conexão será verificada ao entrar no site.');
