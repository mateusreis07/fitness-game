-- Estado do jogo na nuvem (modelagem do item 14 do documento mestre).
--
-- Regra de segurança: o app NUNCA escreve direto nestas tabelas. Ele só lê os próprios dados (RLS)
-- e chama a Edge Function "game", que confere o usuário, aplica as regras do jogo (as mesmas do app)
-- e grava tudo de uma vez pela função aplicar_mudancas (só o servidor pode chamá-la).
-- O trajeto do GPS não vem para cá: fica só no celular.

-- Perfil, aparência e meta da semana (uma linha por jogador) ----------------------------------
create table public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  username     text,
  display_name text not null default '',
  bio          text not null default '' check (char_length(bio) <= 120),
  visibility   text not null default 'publico' check (visibility in ('publico', 'privado')),
  onboarded_at timestamptz,
  avatar       jsonb not null,
  weekly_goal  jsonb,
  -- Trava otimista: cada gravação confere e incrementa (evita duas operações simultâneas se atropelarem).
  state_version bigint not null default 1,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint username_formato check (username is null or username ~ '^[a-z0-9._]{3,20}$')
);
create unique index profiles_username_unico on public.profiles (username) where username is not null;

-- Peças do jogador ------------------------------------------------------------------------------
create table public.inventory (
  user_id     uuid not null references public.profiles (user_id) on delete cascade,
  item_id     text not null,
  acquisition text not null check (acquisition in ('inicial', 'loja', 'missao', 'nivel')),
  acquired_at timestamptz not null,
  primary key (user_id, item_id)
);

-- Livro-razão de XP e moedas: saldo = soma; a chave de idempotência impede pagar duas vezes ---------
create table public.ledger (
  id              text primary key,
  user_id         uuid not null references public.profiles (user_id) on delete cascade,
  kind            text not null check (kind in ('xp', 'moedas')),
  amount          integer not null check (amount <> 0),
  source          text not null check (source in ('atividade', 'missao', 'compra', 'inicial', 'presente')),
  source_id       text not null,
  idempotency_key text not null,
  created_at      timestamptz not null,
  unique (user_id, idempotency_key)
);
create index ledger_user on public.ledger (user_id);

-- Atividades (só o resumo; o mesmo client_id nunca é processado duas vezes) ------------------------
create table public.activities (
  id          text primary key,
  user_id     uuid not null references public.profiles (user_id) on delete cascade,
  client_id   text not null,
  type        text not null check (type in ('caminhada', 'corrida')),
  status      text not null check (status in ('aprovada', 'rejeitada')),
  reason      text,
  distance_m  integer not null check (distance_m >= 0),
  duration_s  integer not null check (duration_s > 0),
  started_at  timestamptz not null,
  finished_at timestamptz not null,
  source      text check (source in ('gps', 'simulado')),
  gps         jsonb,
  xp          integer not null default 0,
  coins       integer not null default 0,
  created_at  timestamptz not null,
  unique (user_id, client_id)
);
create index activities_user_fim on public.activities (user_id, finished_at desc);

-- Missões, conjuntos, ofensiva e meta já resgatados (uma vez por período) -------------------------
create table public.reward_claims (
  user_id         uuid not null references public.profiles (user_id) on delete cascade,
  mission_id      text not null,
  period_key      text not null,
  idempotency_key text not null,
  claimed_at      timestamptz not null,
  primary key (user_id, mission_id, period_key)
);

-- Social -------------------------------------------------------------------------------------------
create table public.posts (
  id           text primary key,
  user_id      uuid not null references public.profiles (user_id) on delete cascade,
  author       text not null,
  author_level integer not null default 1,
  text         text not null check (char_length(text) <= 280),
  tag          text,
  look         jsonb,
  comments     integer not null default 0,
  created_at   timestamptz not null default now()
);
create index posts_recentes on public.posts (created_at desc);

create table public.post_likes (
  post_id    text not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- RLS: cada um lê só o que é seu; o feed é visível para quem está logado. Sem políticas de escrita. --
alter table public.profiles      enable row level security;
alter table public.inventory     enable row level security;
alter table public.ledger        enable row level security;
alter table public.activities    enable row level security;
alter table public.reward_claims enable row level security;
alter table public.posts         enable row level security;
alter table public.post_likes    enable row level security;

create policy "le o proprio perfil"     on public.profiles      for select to authenticated using (user_id = (select auth.uid()));
create policy "le o proprio inventario" on public.inventory     for select to authenticated using (user_id = (select auth.uid()));
create policy "le o proprio razao"      on public.ledger        for select to authenticated using (user_id = (select auth.uid()));
create policy "le as proprias ativ."    on public.activities    for select to authenticated using (user_id = (select auth.uid()));
create policy "le os proprios resgates" on public.reward_claims for select to authenticated using (user_id = (select auth.uid()));
create policy "feed para logados"       on public.posts         for select to authenticated using (true);
create policy "curtidas para logados"   on public.post_likes    for select to authenticated using (true);

-- Gravação atômica feita pelo servidor ------------------------------------------------------------
-- p_base_version: versão lida antes de calcular (0 = jogador novo, cria o perfil).
-- p_changes: { profile?, inventory[], ledger[], activities[], claims[], posts[], likes_add[], likes_remove[], reset? }
-- Devolve a nova versão, ou -1 se outra operação gravou antes (o servidor recarrega e tenta de novo).
create or replace function public.aplicar_mudancas(p_user uuid, p_base_version bigint, p_changes jsonb)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_version bigint;
  v_profile jsonb := p_changes -> 'profile';
begin
  if p_base_version = 0 then
    insert into public.profiles (user_id, avatar)
    values (p_user, coalesce(v_profile -> 'avatar', '{}'::jsonb))
    on conflict (user_id) do nothing;
    if not found then
      return -1;
    end if;
    v_version := 1;
  else
    update public.profiles
       set state_version = state_version + 1, updated_at = now()
     where user_id = p_user and state_version = p_base_version
    returning state_version into v_version;
    if v_version is null then
      return -1;
    end if;
  end if;

  if coalesce((p_changes ->> 'reset')::boolean, false) then
    delete from public.inventory     where user_id = p_user;
    delete from public.ledger        where user_id = p_user;
    delete from public.activities    where user_id = p_user;
    delete from public.reward_claims where user_id = p_user;
  end if;

  if v_profile is not null then
    update public.profiles set
      username     = nullif(v_profile ->> 'username', ''),
      display_name = coalesce(v_profile ->> 'displayName', ''),
      bio          = coalesce(v_profile ->> 'bio', ''),
      visibility   = coalesce(v_profile ->> 'visibility', 'publico'),
      onboarded_at = (v_profile ->> 'onboardedAt')::timestamptz,
      avatar       = v_profile -> 'avatar',
      weekly_goal  = v_profile -> 'weeklyGoal'
    where user_id = p_user;
  end if;

  insert into public.inventory (user_id, item_id, acquisition, acquired_at)
  select p_user, x ->> 'itemId', x ->> 'acquisition', (x ->> 'acquiredAt')::timestamptz
  from jsonb_array_elements(coalesce(p_changes -> 'inventory', '[]')) x
  on conflict do nothing;

  insert into public.ledger (id, user_id, kind, amount, source, source_id, idempotency_key, created_at)
  select x ->> 'id', p_user, x ->> 'kind', (x ->> 'amount')::int, x ->> 'source', x ->> 'sourceId', x ->> 'idempotencyKey', (x ->> 'createdAt')::timestamptz
  from jsonb_array_elements(coalesce(p_changes -> 'ledger', '[]')) x
  on conflict do nothing;

  insert into public.activities (id, user_id, client_id, type, status, reason, distance_m, duration_s, started_at, finished_at, source, gps, xp, coins, created_at)
  select x ->> 'id', p_user, x ->> 'clientId', x ->> 'type', x ->> 'status', x ->> 'reason', (x ->> 'distanceM')::int, (x ->> 'durationS')::int,
         (x ->> 'startedAt')::timestamptz, (x ->> 'finishedAt')::timestamptz, x ->> 'source', x -> 'gps', (x ->> 'xp')::int, (x ->> 'coins')::int, (x ->> 'createdAt')::timestamptz
  from jsonb_array_elements(coalesce(p_changes -> 'activities', '[]')) x
  on conflict do nothing;

  insert into public.reward_claims (user_id, mission_id, period_key, idempotency_key, claimed_at)
  select p_user, x ->> 'missionId', x ->> 'periodKey', x ->> 'idempotencyKey', (x ->> 'claimedAt')::timestamptz
  from jsonb_array_elements(coalesce(p_changes -> 'claims', '[]')) x
  on conflict do nothing;

  insert into public.posts (id, user_id, author, author_level, text, tag, look, created_at)
  select x ->> 'id', p_user, x ->> 'author', (x ->> 'authorLevel')::int, x ->> 'text', x ->> 'tag', x -> 'look', (x ->> 'createdAt')::timestamptz
  from jsonb_array_elements(coalesce(p_changes -> 'posts', '[]')) x
  on conflict do nothing;

  insert into public.post_likes (post_id, user_id)
  select x #>> '{}', p_user from jsonb_array_elements(coalesce(p_changes -> 'likes_add', '[]')) x
  where exists (select 1 from public.posts p where p.id = x #>> '{}')
  on conflict do nothing;

  delete from public.post_likes
   where user_id = p_user
     and post_id in (select x #>> '{}' from jsonb_array_elements(coalesce(p_changes -> 'likes_remove', '[]')) x);

  return v_version;
end;
$$;

-- Só o servidor (service_role) pode gravar.
revoke all on function public.aplicar_mudancas(uuid, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.aplicar_mudancas(uuid, bigint, jsonb) to service_role;

-- Leitura do feed com contagem de curtidas (respeita o RLS de quem chama).
create or replace view public.feed with (security_invoker = true) as
  select p.*, (select count(*) from public.post_likes l where l.post_id = p.id)::int as likes
  from public.posts p;

-- Permissões explícitas (projetos novos podem não expor tabelas automaticamente pela API).
grant usage on schema public to anon, authenticated, service_role;
revoke all on public.profiles, public.inventory, public.ledger, public.activities, public.reward_claims, public.posts, public.post_likes, public.feed from anon;
grant select on public.profiles, public.inventory, public.ledger, public.activities, public.reward_claims, public.posts, public.post_likes, public.feed to authenticated;
grant select, insert, update, delete on public.profiles, public.inventory, public.ledger, public.activities, public.reward_claims, public.posts, public.post_likes to service_role;
grant select on public.feed to service_role;
