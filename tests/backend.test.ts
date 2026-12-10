// Integração local: PostgreSQL real em WASM; Auth/Storage substituídos apenas aqui.
// Não usa credenciais, dados reais, rede ou desvios de autenticação no aplicativo.
import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { seedTopics, sessionDefaults, metrics, reviewsFor, uid } from '../lib/model';
import { publicSupabaseConfig } from '../lib/supabase/config';

const state = vi.hoisted(() => ({ user: '11111111-1111-4111-8111-111111111111' as string | null, factory: null as any }));
vi.mock('../lib/supabase/server', () => ({ createServerSupabase: async () => state.factory() }));
import { GET, POST } from '../app/api/data/route';
import { POST as filesPost } from '../app/api/files/route';
import { GET as fileGet } from '../app/api/files/[id]/route';
import { GET as backupGet } from '../app/api/backup/route';
import { POST as authPost } from '../app/api/auth/route';
import { commit, put } from '../lib/persistence';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
let db: PGlite;
const objects = new Map<string, Uint8Array>();
async function asUser<T>(fn: (tx: any) => Promise<T>, user = state.user): Promise<T> {
  return db.transaction(async tx => {
    await tx.exec('set local role authenticated');
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [user || '']);
    return fn(tx);
  });
}
const sqlError = (e: any) => ({ code: e.code, message: e.message });
function storage(name: string) {
  const key = (path: string) => `${name}/${path}`;
  const own = (path: string) => !!state.user && path.startsWith(`${state.user}/`);
  return {
    async upload(path: string, bytes: ArrayBuffer | Uint8Array) {
      if (!own(path)) return { error: { status: 403 } };
      objects.set(key(path), new Uint8Array(bytes)); return { data: { path }, error: null };
    },
    async download(path: string) {
      const bytes = own(path) && objects.get(key(path));
      return bytes ? { data: new Blob([bytes as any]), error: null } : { data: null, error: { statusCode: '404', message: 'not found' } };
    },
    async info(path: string) {
      const bytes = own(path) && objects.get(key(path));
      return bytes ? { data: { size: bytes.length }, error: null } : { data: null, error: { status: 404 } };
    },
    async list(_prefix: string, _options?: any) { return { data: [], error: null }; },
    async remove(paths: string[]) { for (const path of paths) if (own(path)) objects.delete(key(path)); return { error: null }; },
    async createSignedUploadUrl(path: string) { return { data: { path, token: `test-only-${path}` }, error: own(path) ? null : { status: 403 } }; },
    async createSignedUrl(path: string, _seconds: number, _options?: any) { return { data: { signedUrl: `https://storage.example.test/${key(path)}` }, error: own(path) && objects.has(key(path)) ? null : { status: 404 } }; },
  };
}
function client() {
  return {
    auth: {
      getUser: async () => ({ data: { user: state.user ? { id: state.user, email: 'fixture@example.test' } : null }, error: null }),
      signInWithPassword: async ({ password }: any) => password === 'fixture-password' ? (state.user = A, { error: null }) : { error: { status: 400 } },
      signOut: async () => (state.user = null, { error: null }),
    },
    rpc: async (name: string, p: any) => {
      try {
        const result = await asUser(tx => name === 'mnemos_read'
          ? tx.query('select public.mnemos_read($1::jsonb,$2::jsonb) as value', [JSON.stringify(p.p_initial_config), JSON.stringify(p.p_seed_topics)])
          : tx.query('select public.mnemos_apply($1,$2,$3::jsonb,$4::jsonb,$5,$6::jsonb,$7) as value', [p.p_revision, p.p_next_revision, JSON.stringify(p.p_config), JSON.stringify(p.p_changes), p.p_action, JSON.stringify(p.p_detail), p.p_algorithm])) as any;
        return { data: result.rows[0].value, error: null };
      } catch (e) { return { data: null, error: sqlError(e) }; }
    },
    from: (table: string) => {
      if (table !== 'upload_intents') throw new Error('Unexpected test table');
      const filters: Record<string, string> = {}; let mode = 'select';
      const run = async () => {
        try {
          const result = await asUser(tx => {
            const values = Object.values(filters), where = Object.keys(filters).map((k, i) => `${k}=$${i + 1}`).join(' and ');
            return tx.query(`${mode === 'delete' ? 'delete from' : 'select data from'} public.upload_intents where ${where || 'true'}`, values);
          }) as any;
          return { data: result.rows[0] || null, error: null };
        } catch (e) { return { data: null, error: sqlError(e) }; }
      };
      const query: any = {
        insert: async (row: any) => {
          try { await asUser(tx => tx.query('insert into public.upload_intents(id,user_id,data) values($1,$2,$3::jsonb)', [row.id, row.user_id, JSON.stringify(row.data)])); return { error: null }; }
          catch (e) { return { error: sqlError(e) }; }
        },
        select: () => query, delete: () => (mode = 'delete', query),
        eq: (k: string, v: string) => (filters[k] = v, query), maybeSingle: run,
        then: (resolve: any, reject: any) => run().then(resolve, reject),
      };
      return query;
    },
    storage: { from: storage },
  };
}
function request(body?: any, path = '/api/data', headers = {}) {
  return new Request(`https://mnemos.example.test${path}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://mnemos.example.test', ...headers }, body: JSON.stringify(body) } : { headers });
}
async function current() { const res = await GET(request()); expect(res.status).toBe(200); return res.json(); }
async function change(payload: any, revision?: string) { const d = revision ? null : await current(); return POST(request({ ...payload, revision: revision || d.revision })); }
async function save(table: string, row: any) { const res = await change({ action: 'save', table, row }); expect(res.status, JSON.stringify(await res.clone().json())).toBe(200); return res.json(); }
async function upload(bytes = new Uint8Array([1, 2, 3]), purpose = 'attachment') {
  const d = await current();
  const response = await filesPost(request({ phase: 'prepare', purpose, name: purpose === 'restore' ? 'backup.json' : 'estudo.pdf', mime: 'application/pdf', size: bytes.length, topicId: '', revision: d.revision }, '/api/files'));
  expect(response.status).toBe(200); const prepared = await response.json();
  objects.set(`${prepared.bucket}/${prepared.path}`, bytes);
  return { prepared, revision: d.revision };
}

beforeAll(async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://fixture.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_fixture';
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
    create table storage.objects(id text primary key,bucket_id text,name text); alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
    grant usage on schema public,auth,storage to authenticated,anon;
    grant select,insert,update,delete on storage.objects to authenticated;
    insert into auth.users values('${A}'),('${B}');`);
  const migration = await readFile(new URL('../supabase/migrations/001_mnemos.sql', import.meta.url), 'utf8');
  await db.exec(migration); await db.exec(migration);
  state.factory = client;
}, 30000);
beforeEach(async () => { state.user = A; objects.clear(); await db.exec('truncate public.users cascade'); });
afterAll(async () => { await db?.close(); });

describe('PostgreSQL, rotas e isolamento de contas', () => {
  it('inicializa uma única vez e mantém o estado nas próximas leituras', async () => {
    const d = await current(), next = await current(); expect(d.topics.length).toBe(seedTopics().length); expect(next.topics).toEqual(d.topics); expect(next.revision).toBe(d.revision); expect(d.sessions).toHaveLength(0);
  });
  it('recusa acesso sem sessão mesmo com cabeçalhos de identidade falsos', async () => {
    state.user = null;
    expect((await GET(request(undefined, '/api/data', { 'x-oai-user-id': A, 'x-oai-user-email': 'admin@test' }))).status).toBe(401);
    const anonymous = await db.transaction(async tx => { await tx.exec('set local role anon'); return tx.query('select * from public.topics'); }).catch(e => e);
    expect(anonymous.code).toBe('42501');
  });
  it('registra, edita e exclui estudos sem duplicar as métricas', async () => {
    const d = await current(), row = { ...sessionDefaults(d.topics[0].id, '2027-02-01'), total: 40, correct: 24, minutes: 60 };
    let next = await save('sessions', row); expect(metrics(next.sessions).accuracy).toBe(60); expect(reviewsFor(next, '2027-02-01')[0].date).toBe('2027-02-07');
    next = await save('sessions', { ...row, correct: 36 }); expect(next.sessions).toHaveLength(1); expect(metrics(next.sessions).accuracy).toBe(90);
    const deleted = await change({ action: 'delete', table: 'sessions', id: row.id }); expect(deleted.status).toBe(200); expect((await deleted.json()).sessions).toHaveLength(0);
  });
  it('bloqueia revisão antiga e entradas inválidas sem gravação parcial', async () => {
    const d = await current(), row = { ...sessionDefaults(d.topics[0].id), total: 10, correct: 11 };
    expect((await change({ action: 'save', table: 'sessions', row }, d.revision)).status).toBe(400); expect((await current()).revision).toBe(d.revision);
    await save('sessions', { ...row, correct: 8 });
    expect((await change({ action: 'save', table: 'sessions', row: { ...row, correct: 7 } }, d.revision)).status).toBe(409);
  });
  it('o RPC desfaz a transação inteira se um vínculo falhar', async () => {
    const d = await current(), topic = { ...d.topics[0], id: uid() };
    await expect(commit(A, d.revision, d.config, [put('topics', A, topic), put('sessions', A, { ...sessionDefaults('missing'), total: 10, correct: 8 })], 'test', {})).rejects.toThrow(/vínculo/);
    const next = await current(); expect(next.topics.some((t: any) => t.id === topic.id)).toBe(false); expect(next.revision).toBe(d.revision);
  });
  it('RLS e chaves compostas impedem leitura e vínculos entre usuários', async () => {
    const first = await current(); state.user = B; const second = await current(); expect(second.topics.some((t: any) => t.id === first.topics[0].id)).toBe(false);
    const result = await asUser(tx => tx.query('select * from public.topics where user_id=$1', [A])) as any; expect(result.rows).toHaveLength(0);
    await expect(commit(B, second.revision, second.config, [put('sessions', B, { ...sessionDefaults(first.topics[0].id), total: 10, correct: 8 })], 'test', {})).rejects.toThrow(/vínculo/);
    await expect(commit(B, second.revision, second.config, [put('topics', B, first.topics[0])], 'test', {})).rejects.toThrow(/inválidos/);
    state.user = A; expect((await current()).topics).toEqual(first.topics);
  });
  it('simulado de 100 questões é editável e contabilizado uma única vez', async () => {
    const d = await current(), exam = { id: uid(), title: 'Treino', total: 100, date: '2027-02-07', minutes: 180, institution: 'UEL' };
    const results = [{ ...sessionDefaults(d.topics[0].id), total: 40, correct: 24 }, { ...sessionDefaults(d.topics[1].id), total: 60, correct: 50 }];
    let response = await change({ action: 'exam', exam, mode: 'aggregate', results }); expect(response.status).toBe(200); let next = await response.json(); expect(metrics(next.sessions).total).toBe(100);
    response = await change({ action: 'exam', exam, mode: 'aggregate', results: [{ ...results[0], correct: 30 }, results[1]], replace: true }); expect(response.status).toBe(200); next = await response.json(); expect(next.exams).toHaveLength(1); expect(metrics(next.sessions).total).toBe(100); expect(metrics(next.sessions).correct).toBe(80);
    expect((await change({ action: 'delete', table: 'exams', id: exam.id })).status).toBe(200); expect((await current()).sessions).toHaveLength(0);
  });
  it('preserva perguntas, tentativas e a distinção inédita/repetida', async () => {
    const d = await current(), q = { id: uid(), topicId: d.topics[0].id, prompt: 'Pergunta', answer: 'Resposta', reference: 'UEL 1', institution: 'UEL' }; await save('questions', q);
    expect((await change({ action: 'attempt', questionId: q.id, correct: true })).status).toBe(200); expect((await change({ action: 'attempt', questionId: q.id, correct: false })).status).toBe(200);
    const next = await current(); expect(next.attempts).toHaveLength(2); expect(metrics(next.sessions).unique).toBe(1); expect(metrics(next.sessions).repeat).toBe(1);
  });
  it('flashcards, erros e palácios salvam a recuperação e seu histórico', async () => {
    const d = await current(), topicId = d.topics[0].id, card = { id: uid(), topicId, front: 'Frente', back: 'Verso', interval: 0, due: null }; await save('cards', card); expect((await change({ action: 'cardRate', id: card.id, rating: 3 })).status).toBe(200);
    const palace = { id: uid(), name: 'Casa' }; await save('palaces', palace); const locus = { id: uid(), palaceId: palace.id, topicId, name: 'Porta', concept: 'Conceito', association: 'Cena', x: 20, y: 30 }; await save('loci', locus); expect((await change({ action: 'locusRate', id: locus.id, rating: 2 })).status).toBe(200);
    const error = { id: uid(), topicId, prompt: 'Questão', concept: 'Conceito', status: 'Pendente', recurrences: 1, date: '2027-02-01' }; await save('errors', error); expect((await change({ action: 'errorRate', id: error.id, rating: 2 })).status).toBe(200);
    const next = await current(); expect(next.card_history).toHaveLength(1); expect(next.errors[0].status).toBe('Consolidado'); expect(next.sessions).toHaveLength(2);
  });
  it('recusa requisições de outra origem', async () => {
    expect((await POST(request({ action: 'settings' }, '/api/data', { Origin: 'https://other.example.test' }))).status).toBe(403);
  });
  it('confirma upload direto, redireciona o download e impede acesso por outra conta', async () => {
    const { prepared, revision } = await upload(new Uint8Array(6 * 1024 * 1024));
    let response = await filesPost(request({ phase: 'complete', id: prepared.id, revision }, '/api/files')); expect(response.status).toBe(200);
    response = await filesPost(request({ phase: 'complete', id: prepared.id, revision }, '/api/files')); expect(response.status).toBe(200); expect((await response.json()).attachments).toHaveLength(1);
    const downloaded = await fileGet(request(), { params: Promise.resolve({ id: prepared.id }) }); expect(downloaded.status).toBe(303); expect(downloaded.body).toBeNull();
    state.user = B; expect((await fileGet(request(), { params: Promise.resolve({ id: prepared.id }) })).status).toBe(404);
  });
  it('recusa upload incompleto ou com tamanho divergente', async () => {
    const { prepared, revision } = await upload(); objects.set(`${prepared.bucket}/${prepared.path}`, new Uint8Array([1]));
    expect((await filesPost(request({ phase: 'complete', id: prepared.id, revision }, '/api/files'))).status).toBe(400); expect((await current()).attachments).toHaveLength(0);
  });
  it('exporta backup com bytes e restaura por upload sem atravessar o limite HTTP', async () => {
    const bytes = new Uint8Array([0, 1, 127, 128, 255]), { prepared, revision } = await upload(bytes);
    await filesPost(request({ phase: 'complete', id: prepared.id, revision }, '/api/files'));
    const response = await backupGet(request()); expect(response.status).toBe(200); const output = await response.json();
    const storageKey = new URL(output.downloadUrl).pathname.slice(1), backup = JSON.parse(new TextDecoder().decode(objects.get(storageKey)));
    expect(Buffer.from(backup.files[0].content, 'base64')).toEqual(Buffer.from(bytes));
    const stage = await upload(new TextEncoder().encode(JSON.stringify(backup)), 'restore');
    const restored = await change({ action: 'restoreFromUpload', uploadId: stage.prepared.id }, stage.revision); expect(restored.status).toBe(200);
    const next = await restored.json(); expect(next.attachments).toHaveLength(1); expect(next.attachments[0].id).not.toBe(prepared.id); expect(objects.get(`mnemos-files/${next.attachments[0].key}`)).toEqual(bytes); expect(objects.has(`${stage.prepared.bucket}/${stage.prepared.path}`)).toBe(false);
  });
  it('respostas de dados grandes usam link privado e não o corpo da função', async () => {
    const d = await current(), large = { ...d.topics[0], notes: 'x'.repeat(3.2 * 1024 * 1024) };
    await commit(A, d.revision, d.config, [put('topics', A, large)], 'test-large', {});
    const response = await GET(request()); expect(response.status).toBe(303); expect(response.body).toBeNull();
    const storageKey = new URL(response.headers.get('location')!).pathname.slice(1);
    expect(JSON.parse(new TextDecoder().decode(objects.get(storageKey))).topics.find((t: any) => t.id === large.id).notes.length).toBe(large.notes.length);
  });
  it('restauração inválida preserva os registros e os arquivos anteriores', async () => {
    const uploaded = await upload(), completed = await filesPost(request({ phase: 'complete', id: uploaded.prepared.id, revision: uploaded.revision }, '/api/files'));
    const before = await completed.json();
    const backup = { format: 'mnemos-backup', version: 1, data: before, files: [] };
    const response = await change({ action: 'restore', backup }); expect(response.status).toBe(400);
    const after = await current(); expect(after.revision).toBe(before.revision); expect(after.attachments).toEqual(before.attachments); expect(objects.has(`mnemos-files/${before.attachments[0].key}`)).toBe(true);
  });
  it('links e políticas de armazenamento mantêm o prefixo da conta', async () => {
    await current(); await asUser(tx => tx.query('insert into storage.objects values($1,$2,$3)', ['owned', 'mnemos-files', `${A}/file`]));
    await expect(asUser(tx => tx.query('insert into storage.objects values($1,$2,$3)', ['foreign', 'mnemos-files', `${B}/file`]))).rejects.toThrow(/row-level security/);
    state.user = B; const rows = await asUser(tx => tx.query('select * from storage.objects')) as any; expect(rows.rows).toHaveLength(0);
  });
  it('oferece login e saída sem expor tokens em JSON', async () => {
    state.user = null; expect((await authPost(request({ action: 'login', email: 'fixture@example.test', password: 'wrong' }, '/api/auth'))).status).toBe(401);
    let response = await authPost(request({ action: 'login', email: 'fixture@example.test', password: 'fixture-password' }, '/api/auth')); expect(await response.json()).toEqual({ ok: true }); expect(state.user).toBe(A);
    response = await authPost(request({ action: 'logout' }, '/api/auth')); expect(response.status).toBe(200); expect((await GET(request())).status).toBe(401);
  });
  it('não aceita chave secreta nas variáveis públicas', () => {
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_secret_test'; expect(() => publicSupabaseConfig()).toThrow(/publishable/); process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = key;
  });
});
