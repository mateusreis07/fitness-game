-- As funções novas recebem EXECUTE para "authenticated" pelas permissões padrão do projeto.
-- pode_ver_de e bloqueio_entre aceitam dois usuários quaisquer: deixá-las abertas permitiria descobrir
-- quem bloqueou quem. O app só precisa das versões "comigo" (auth.uid()).
create function public.bloqueado_comigo(outro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.bloqueio_entre(auth.uid(), outro);
$$;

drop policy "comentários de posts visíveis" on public.comments;
create policy "comentários de posts visíveis" on public.comments for select to authenticated
  using (not public.bloqueado_comigo(user_id) and exists (select 1 from public.posts p where p.id = post_id));

revoke execute on function public.bloqueio_entre(uuid, uuid), public.pode_ver_de(uuid, uuid) from authenticated;
revoke execute on function public.bloqueado_comigo(uuid) from public, anon;
grant execute on function public.bloqueado_comigo(uuid), public.pode_ver(uuid) to authenticated;
grant execute on function public.bloqueado_comigo(uuid) to service_role;
