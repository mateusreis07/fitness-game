-- Social: seguir, comentários, bloqueios, denúncias, perfis públicos e contas de exemplo.
--
-- Mesma regra do resto do banco: o app só LÊ (RLS); quem grava é a Edge Function "social", com a
-- chave de servidor, depois de conferir o usuário e as regras (bloqueio, privacidade, limites).
--
-- Quem vê o quê:
--   - post de perfil público: qualquer pessoa logada (menos quem está bloqueado de um lado ou do outro);
--   - post de perfil privado: só o dono e quem o segue;
--   - bloqueio vale nos dois sentidos: um some do feed, dos comentários e das buscas do outro.

alter table public.profiles add column exemplo boolean not null default false;
alter table public.posts add column kind text not null default 'look' check (kind in ('look', 'conquista', 'atividade', 'texto'));

create table public.follows (
  follower   uuid not null references public.profiles (user_id) on delete cascade,
  followee   uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index follows_seguidores on public.follows (followee);

create table public.blocks (
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  blocked    uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked),
  check (user_id <> blocked)
);
create index blocks_bloqueado on public.blocks (blocked);

create table public.comments (
  id         text primary key,
  post_id    text not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  text       text not null check (char_length(text) between 1 and 280),
  created_at timestamptz not null default now()
);
create index comments_do_post on public.comments (post_id, created_at);
create index comments_do_usuario on public.comments (user_id, created_at desc);

create table public.reports (
  id         bigint generated always as identity primary key,
  reporter   uuid not null references public.profiles (user_id) on delete cascade,
  post_id    text references public.posts (id) on delete set null,
  target     uuid references public.profiles (user_id) on delete cascade,
  reason     text not null check (reason in ('spam', 'ofensivo', 'impostor', 'outro')),
  created_at timestamptz not null default now()
);
create unique index reports_uma_por_post on public.reports (reporter, post_id) where post_id is not null;

-- Regras de visibilidade (security definer: leem blocks/follows/profiles sem depender do RLS de quem chama).
create function public.bloqueio_entre(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (user_id = a and blocked = b) or (user_id = b and blocked = a)
  );
$$;

create function public.pode_ver_de(quem uuid, autor uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select quem = autor or (
    not public.bloqueio_entre(quem, autor)
    and (
      exists (select 1 from public.profiles p where p.user_id = autor and p.visibility = 'publico')
      or exists (select 1 from public.follows f where f.follower = quem and f.followee = autor)
    )
  );
$$;

create function public.pode_ver(autor uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.pode_ver_de(auth.uid(), autor);
$$;

revoke execute on function public.bloqueio_entre(uuid, uuid), public.pode_ver_de(uuid, uuid), public.pode_ver(uuid) from public, anon;
grant execute on function public.bloqueio_entre(uuid, uuid), public.pode_ver(uuid) to authenticated, service_role;
grant execute on function public.pode_ver_de(uuid, uuid) to service_role;

-- RLS ------------------------------------------------------------------------------------------
alter table public.follows  enable row level security;
alter table public.blocks   enable row level security;
alter table public.comments enable row level security;
alter table public.reports  enable row level security;

drop policy "feed para logados" on public.posts;
create policy "posts visíveis" on public.posts for select to authenticated using (public.pode_ver(user_id));

drop policy "curtidas para logados" on public.post_likes;
create policy "curtidas de posts visíveis" on public.post_likes for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

create policy "seguidores para logados" on public.follows for select to authenticated using (true);
create policy "meus bloqueios" on public.blocks for select to authenticated using (user_id = (select auth.uid()));
create policy "comentários de posts visíveis" on public.comments for select to authenticated
  using (not public.bloqueio_entre((select auth.uid()), user_id) and exists (select 1 from public.posts p where p.id = post_id));
-- reports: ninguém lê pelo app (só o painel do Supabase).

-- Leituras prontas para o app -----------------------------------------------------------------

-- Feed com contagens (respeita o RLS de quem chama).
drop view public.feed;
create view public.feed with (security_invoker = true) as
  select p.id, p.user_id, p.author, p.author_level, p.text, p.tag, p.look, p.kind, p.created_at,
    (select count(*) from public.post_likes l where l.post_id = p.id)::int as likes,
    (select count(*) from public.comments c where c.post_id = p.id)::int as comments
  from public.posts p;

-- Perfil público: só colunas que podem aparecer para outras pessoas (bio só para quem pode ver).
-- Roda com os direitos do dono da view para juntar dados de várias tabelas; o filtro de bloqueio e a
-- privacidade estão aqui dentro.
create view public.perfis with (security_barrier = true) as
  select p.user_id, p.username, p.display_name,
    case when public.pode_ver(p.user_id) then p.bio else '' end as bio,
    p.visibility, p.avatar, p.exemplo,
    coalesce((select sum(l.amount) from public.ledger l where l.user_id = p.user_id and l.kind = 'xp'), 0)::int as xp,
    (select count(*) from public.follows f where f.followee = p.user_id)::int as seguidores,
    (select count(*) from public.follows f where f.follower = p.user_id)::int as seguindo
  from public.profiles p
  where p.username is not null and p.onboarded_at is not null
    and auth.uid() is not null
    and not public.bloqueio_entre(auth.uid(), p.user_id);

-- Comentários com o nome e a aparência de quem comentou.
create view public.comentarios with (security_barrier = true) as
  select c.id, c.post_id, c.user_id, pr.username, pr.avatar, c.text, c.created_at
  from public.comments c
  join public.profiles pr on pr.user_id = c.user_id
  join public.posts po on po.id = c.post_id
  where auth.uid() is not null
    and public.pode_ver(po.user_id)
    and not public.bloqueio_entre(auth.uid(), c.user_id);

-- Permissões: o app só lê; o servidor faz tudo.
revoke all on public.follows, public.blocks, public.comments, public.reports, public.feed, public.perfis, public.comentarios from anon;
revoke all on public.follows, public.blocks, public.comments, public.reports from authenticated;
grant select on public.follows, public.blocks, public.comments, public.feed, public.perfis, public.comentarios to authenticated;
grant select, insert, update, delete on public.follows, public.blocks, public.comments, public.reports to service_role;
grant select on public.feed, public.perfis, public.comentarios to service_role;
