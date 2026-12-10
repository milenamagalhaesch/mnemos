-- MNEMOS 1.1 · Execute este arquivo inteiro no SQL Editor de um projeto Supabase.
-- Não contém chaves. Pode ser executado novamente sem apagar os estudos.
begin;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  config text not null check (jsonb_typeof(config::jsonb) = 'object'),
  updated_at text not null
);

-- As colunas de vínculo são verificadas pelo PostgreSQL, além da validação da API.
do $$
declare t text; extra text;
begin
  foreach t in array array['topics','exams','events','sessions','questions','attempts','reviews','errors','cards','card_history','palaces','loci','incidence','attachments','audit'] loop
    extra := case
      when t = 'sessions' then ', topic_id text not null, date text not null, total integer not null check(total between 0 and 10000), correct integer not null check(correct between 0 and total), exam_id text, event_id text'
      when t = 'attempts' then ', session_id text not null, question_id text not null'
      when t = 'card_history' then ', card_id text not null'
      when t = 'loci' then ', topic_id text not null, palace_id text not null'
      when t in ('events','attachments') then ', topic_id text'
      when t in ('questions','reviews','errors','cards','incidence') then ', topic_id text not null'
      else '' end;
    execute format('create table if not exists public.%I (
      id text primary key check(length(id) between 1 and 150),
      user_id uuid not null references public.users(id) on delete cascade,
      data text not null check(jsonb_typeof(data::jsonb) = ''object'' and data::jsonb->>''id'' = id),
      unique(id,user_id) %s)', t, extra);
    execute format('create index if not exists %I on public.%I(user_id)', t || '_owner', t);
  end loop;
end $$;

do $$
declare r record;
begin
  for r in select * from (values
    ('events','topic_id','topics'),('sessions','topic_id','topics'),
    ('sessions','exam_id','exams'),('sessions','event_id','events'),
    ('questions','topic_id','topics'),('attempts','session_id','sessions'),
    ('attempts','question_id','questions'),('reviews','topic_id','topics'),
    ('errors','topic_id','topics'),('cards','topic_id','topics'),
    ('card_history','card_id','cards'),('loci','topic_id','topics'),
    ('loci','palace_id','palaces'),('incidence','topic_id','topics'),
    ('attachments','topic_id','topics')
  ) as links(child,col,parent) loop
    if not exists (select 1 from pg_constraint where conname = r.child || '_' || r.col || '_owner_fk' and conrelid = ('public.' || r.child)::regclass) then
      execute format('alter table public.%I add constraint %I foreign key (%I,user_id) references public.%I(id,user_id) deferrable initially deferred', r.child,r.child || '_' || r.col || '_owner_fk',r.col,r.parent);
    end if;
    execute format('create index if not exists %I on public.%I(%I,user_id)',r.child || '_' || r.col || '_owner_idx',r.child,r.col);
  end loop;
end $$;

create table if not exists public.upload_intents (
  id text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists upload_intents_owner on public.upload_intents(user_id);

-- RLS também protege o acesso direto pelas APIs do Supabase.
do $$
declare t text; owner_column text;
begin
  foreach t in array array['users','topics','exams','events','sessions','questions','attempts','reviews','errors','cards','card_history','palaces','loci','incidence','attachments','audit','upload_intents'] loop
    owner_column := case when t='users' then 'id' else 'user_id' end;
    execute format('alter table public.%I enable row level security',t);
    execute format('drop policy if exists mnemos_owner on public.%I',t);
    execute format('create policy mnemos_owner on public.%I for all to authenticated using (%I = (select auth.uid())) with check (%I = (select auth.uid()))',t,owner_column,owner_column);
    execute format('revoke all on public.%I from anon',t);
    execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  end loop;
end $$;

create or replace function public.mnemos_read(p_initial_config jsonb,p_seed_topics jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare actor uuid := auth.uid(); profile public.users%rowtype; inserted integer;
  t text; seed jsonb; rows jsonb; result jsonb;
begin
  if actor is null then raise insufficient_privilege; end if;
  if jsonb_typeof(p_initial_config) <> 'object' or jsonb_typeof(p_seed_topics) <> 'array' or jsonb_array_length(p_seed_topics)>500 then
    raise exception 'MNEMOS_INVALID';
  end if;
  insert into public.users(id,config,updated_at) values(actor,p_initial_config::text,gen_random_uuid()::text) on conflict(id) do nothing;
  get diagnostics inserted = row_count;
  select * into strict profile from public.users where id=actor for update;
  if inserted=1 then
    for seed in select value from jsonb_array_elements(p_seed_topics) loop
      insert into public.topics(id,user_id,data) values(seed->>'id',actor,seed::text);
    end loop;
  end if;
  result := jsonb_build_object('config',profile.config::jsonb,'revision',profile.updated_at);
  foreach t in array array['topics','exams','events','sessions','questions','attempts','reviews','errors','cards','card_history','palaces','loci','incidence','attachments','audit'] loop
    execute format('select coalesce(jsonb_agg(data::jsonb order by data::jsonb->>''createdAt'',id),''[]''::jsonb) from public.%I where user_id=$1',t) into rows using actor;
    result := result || jsonb_build_object(t,rows);
  end loop;
  return result;
end $$;

-- Uma chamada equivale a uma transação. A revisão bloqueia gravações de abas antigas.
create or replace function public.mnemos_apply(
  p_revision text,p_next_revision text,p_config jsonb,p_changes jsonb,
  p_action text,p_detail jsonb,p_algorithm text
) returns text language plpgsql security invoker set search_path = '' as $$
declare actor uuid := auth.uid(); current_revision text; item jsonb; row_value jsonb;
  t text; updates text; column_name text; clause text; affected integer;
  log_id text := gen_random_uuid()::text;
begin
  if actor is null then raise insufficient_privilege; end if;
  select updated_at into strict current_revision from public.users where id=actor for update;
  if p_revision is distinct from current_revision then raise exception 'MNEMOS_CONFLICT'; end if;
  if p_next_revision is null or length(p_next_revision)>100 or p_next_revision=current_revision
    or jsonb_typeof(p_config) is distinct from 'object'
    or jsonb_typeof(p_changes) is distinct from 'array' or jsonb_array_length(p_changes)>100000 then
    raise exception 'MNEMOS_INVALID';
  end if;
  for item in select value from jsonb_array_elements(p_changes) loop
    t := item->>'table';
    if t is null or not (t = any(array['topics','exams','events','sessions','questions','attempts','reviews','errors','cards','card_history','palaces','loci','incidence','attachments','audit'])) then
      raise exception 'MNEMOS_INVALID table';
    end if;
    if item->>'op'='upsert' then
      row_value := (item->'row') || jsonb_build_object('user_id',actor);
      updates := 'data=excluded.data' || case
        when t='sessions' then ',topic_id=excluded.topic_id,date=excluded.date,total=excluded.total,correct=excluded.correct,exam_id=excluded.exam_id,event_id=excluded.event_id'
        when t='attempts' then ',session_id=excluded.session_id,question_id=excluded.question_id'
        when t='card_history' then ',card_id=excluded.card_id'
        when t='loci' then ',topic_id=excluded.topic_id,palace_id=excluded.palace_id'
        when t in ('questions','reviews','errors','cards','incidence','attachments','events') then ',topic_id=excluded.topic_id'
        else '' end;
      execute format('insert into public.%I as target select * from jsonb_populate_record(null::public.%I,$1) on conflict(id) do update set %s where target.user_id=$2',t,t,updates) using row_value,actor;
      get diagnostics affected = row_count;
      if affected<>1 then raise exception 'MNEMOS_INVALID owner'; end if;
    elsif item->>'op'='delete' then
      if jsonb_typeof(item->'where') is distinct from 'object' then raise exception 'MNEMOS_INVALID filter'; end if;
      clause := '';
      for column_name in select jsonb_object_keys(item->'where') loop
        if not (column_name=any(array['id','topic_id','exam_id','event_id','session_id','question_id','card_id','palace_id'])) then raise exception 'MNEMOS_INVALID filter'; end if;
        -- Somente identificadores permitidos entram no SQL; os valores são parâmetros.
        clause := clause || format(' and %I = ($2->>%L)',column_name,column_name);
      end loop;
      execute format('delete from public.%I where user_id=$1%s',t,clause) using actor,item->'where';
    else raise exception 'MNEMOS_INVALID operation';
    end if;
  end loop;
  update public.users set config=p_config::text,updated_at=p_next_revision where id=actor;
  insert into public.audit(id,user_id,data) values(log_id,actor,jsonb_build_object(
    'id',log_id,'date',to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'action',p_action,'detail',p_detail,'algorithm',p_algorithm
  )::text);
  return p_next_revision;
end $$;

revoke all on function public.mnemos_read(jsonb,jsonb) from public,anon;
revoke all on function public.mnemos_apply(text,text,jsonb,jsonb,text,jsonb,text) from public,anon;
grant execute on function public.mnemos_read(jsonb,jsonb) to authenticated;
grant execute on function public.mnemos_apply(text,text,jsonb,jsonb,text,jsonb,text) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit)
values('mnemos-files','mnemos-files',false,10485760),('mnemos-backups','mnemos-backups',false,41943040)
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit;
drop policy if exists mnemos_private_files on storage.objects;
create policy mnemos_private_files on storage.objects for all to authenticated
  using(bucket_id in ('mnemos-files','mnemos-backups') and (storage.foldername(name))[1]=(select auth.uid())::text)
  with check(bucket_id in ('mnemos-files','mnemos-backups') and (storage.foldername(name))[1]=(select auth.uid())::text);

commit;
