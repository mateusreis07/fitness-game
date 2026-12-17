-- O projeto expõe tabelas novas com todas as permissões por padrão. O RLS já barra escrita (não há
-- políticas de insert/update/delete), mas aqui as permissões de escrita do app são retiradas também:
-- o app só lê; quem grava é a Edge Function (service_role).
revoke insert, update, delete, truncate, references, trigger
  on public.profiles, public.inventory, public.ledger, public.activities, public.reward_claims, public.posts, public.post_likes
  from authenticated, anon;
revoke all on public.feed from anon;
revoke insert, update, delete, truncate, references, trigger on public.feed from authenticated;
