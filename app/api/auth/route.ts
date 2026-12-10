import { createServerSupabase } from '../../../lib/supabase/server';
import { ApiError } from '../../../lib/errors';
import { originCheck, json, failure } from '../../../lib/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    originCheck(req);
    const text = await req.text();
    if (text.length > 16000) throw new ApiError(413, 'Solicitação muito extensa.');
    const body = JSON.parse(text), client = await createServerSupabase();
    if (body.action === 'logout') {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw new ApiError(503, 'Não foi possível encerrar a sessão. Tente novamente.');
      return json({ ok: true });
    }
    if (body.action !== 'login' || typeof body.email !== 'string' || typeof body.password !== 'string' || !body.email.includes('@') || !body.password || body.email.length > 320 || body.password.length > 1024) {
      throw new ApiError(400, 'Informe seu e-mail e sua senha.');
    }
    const { error } = await client.auth.signInWithPassword({ email: body.email.trim(), password: body.password });
    if (error) {
      if (error.status === 429) throw new ApiError(429, 'Muitas tentativas. Aguarde alguns minutos antes de entrar novamente.');
      throw new ApiError(401, 'Não foi possível entrar. Confira o e-mail e a senha e se a conta está confirmada no Supabase.');
    }
    // O token permanece nos cookies HttpOnly; nunca é devolvido ao JavaScript da página.
    return json({ ok: true });
  } catch (e) { return failure(e); }
}
