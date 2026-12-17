-- Nas views, a permissão de EXECUTE das funções é conferida para quem consulta (não para o dono da view).
-- Como bloqueio_entre ficou só para o servidor, as views passam a usar bloqueado_comigo (auth.uid()).
create or replace view public.perfis with (security_barrier = true) as
  select p.user_id, p.username, p.display_name,
    case when public.pode_ver(p.user_id) then p.bio else '' end as bio,
    p.visibility, p.avatar, p.exemplo,
    coalesce((select sum(l.amount) from public.ledger l where l.user_id = p.user_id and l.kind = 'xp'), 0)::int as xp,
    (select count(*) from public.follows f where f.followee = p.user_id)::int as seguidores,
    (select count(*) from public.follows f where f.follower = p.user_id)::int as seguindo
  from public.profiles p
  where p.username is not null and p.onboarded_at is not null
    and auth.uid() is not null
    and not public.bloqueado_comigo(p.user_id);

create or replace view public.comentarios with (security_barrier = true) as
  select c.id, c.post_id, c.user_id, pr.username, pr.avatar, c.text, c.created_at
  from public.comments c
  join public.profiles pr on pr.user_id = c.user_id
  join public.posts po on po.id = c.post_id
  where auth.uid() is not null
    and public.pode_ver(po.user_id)
    and not public.bloqueado_comigo(c.user_id);
