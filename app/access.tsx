'use client';
import { useState } from 'react';
import { LockKeyhole, ArrowRight, Settings } from 'lucide-react';
import { Button } from './ui';

export function Access({ onSuccess }: { onSuccess: () => Promise<void> }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <section className="access-panel" aria-labelledby="access-title">
    <span className="access-symbol"><LockKeyhole size={26}/></span>
    <p className="eyebrow">SEU ESPAÇO DE ESTUDOS</p>
    <h2 id="access-title">Entre para continuar.</h2>
    <p>Seus estudos, revisões e materiais ficam vinculados à sua conta.</p>
    <form onSubmit={async e => {
      e.preventDefault(); setBusy(true); setError('');
      try {
        const res = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'login', email, password }) });
        const body = await res.json(); if (!res.ok) throw new Error(body.error);
        setPassword(''); await onSuccess();
      } catch (e: any) { setError(e.message || 'Não foi possível entrar. Tente novamente.'); }
      finally { setBusy(false); }
    }}>
      <label className="field">E-mail<input className="input" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required maxLength={320}/></label>
      <label className="field">Senha<input className="input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required maxLength={1024}/></label>
      {error && <p className="access-error" role="alert">{error}</p>}
      <Button variant="primary" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar no MNEMOS'}<ArrowRight size={16}/></Button>
    </form>
    <details className="access-help"><summary>Primeiro acesso ou esqueceu a senha?</summary><p>A proprietária cria a conta e define a senha no painel do Supabase, em Authentication → Users. Consulte o <a href="https://github.com/milenamagalhaesch/mnemos/blob/main/DEPLOY_VERCEL.md" target="_blank" rel="noreferrer">guia de publicação</a>.</p></details>
  </section>;
}

export function SetupPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <section className="access-panel" aria-labelledby="setup-title"><span className="access-symbol"><Settings size={26}/></span><h2 id="setup-title">Falta concluir a configuração.</h2><p>{message}</p><p>O guia reúne as variáveis da Vercel, a preparação do banco e a criação da sua conta.</p><div className="button-row"><a className="btn primary" href="https://github.com/milenamagalhaesch/mnemos/blob/main/DEPLOY_VERCEL.md" target="_blank" rel="noreferrer">Abrir guia de publicação</a><Button onClick={onRetry}>Verificar novamente</Button></div></section>;
}
