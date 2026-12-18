-- Story automático de atividade: aplicar_mudancas passa a gravar o tipo do post (kind).
-- Igual à versão de 20261217120000_estado_do_jogo.sql, só muda o insert em posts.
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

  insert into public.posts (id, user_id, author, author_level, text, tag, look, kind, created_at)
  select x ->> 'id', p_user, x ->> 'author', (x ->> 'authorLevel')::int, x ->> 'text', x ->> 'tag', x -> 'look',
         case when x ->> 'kind' in ('look', 'conquista', 'atividade', 'texto') then x ->> 'kind' else 'look' end,
         (x ->> 'createdAt')::timestamptz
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

revoke all on function public.aplicar_mudancas(uuid, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.aplicar_mudancas(uuid, bigint, jsonb) to service_role;
