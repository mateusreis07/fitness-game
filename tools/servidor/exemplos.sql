-- Contas de EXEMPLO do Social (marcadas com profiles.exemplo = true). Não fazem login (sem senha).
-- Pode rodar de novo quando quiser: recria os posts com horários recentes (os "stories" mostram só as
-- últimas 24h), e os comentários/curtidas entre elas. Uso: npm run social:exemplos
-- Para remover tudo: npm run social:exemplos -- --remover

create temporary table ex (id uuid, username text, nome text, bio text, xp int, avatar jsonb) on commit drop;
insert into ex values
  ('0e8a1f00-0000-4000-8000-000000000001', 'kai.run',   'Kai',   'Corrida de manhã cedo. Colecionando tênis.', 2600,
   '{"baseId":"base-01","skin":"#C98B62","hair":"#1F1A24","equipped":{"superior":"spt-corta-vento","inferior":"spt-jogger-grafite","calcado":"spt-cloud-hopper","acessorio":"spt-bone-marinho"}}'),
  ('0e8a1f00-0000-4000-8000-000000000002', 'bia.walks', 'Bia',   'Caminhadas no fim da tarde e looks doces.', 9200,
   '{"baseId":"base-03","skin":"#F2C7A5","hair":"#7A4A2E","equipped":{"superior":"cnd-puffer-algodao","inferior":"urb-cargo-ceu","calcado":"cnd-sugar-rush","acessorio":"fut-oculos-visor"}}'),
  ('0e8a1f00-0000-4000-8000-000000000003', 'theo',      'Theo',  'Começando agora, 3 vezes por semana.', 900,
   '{"baseId":"base-01","skin":"#8D5A3B","hair":"#1F1A24","equipped":{"superior":"urb-puffer-lilas","inferior":"spt-jogger-grafite","calcado":"spt-cloud-hopper","acessorio":"urb-bone-pessego"}}'),
  ('0e8a1f00-0000-4000-8000-000000000004', 'mari.k',    'Mari',  'Sunset Run é a melhor coleção, não aceito discussão.', 5200,
   '{"baseId":"base-03","skin":"#E8B48F","hair":"#2E2440","equipped":{"superior":"sun-corta-vento","inferior":"sun-jogger-terracota","calcado":"sun-cloud-brasa","acessorio":"sun-bone-sol"}}'),
  ('0e8a1f00-0000-4000-8000-000000000005', 'jo.pace',   'Jo',    'Pace constante, look futurista.', 3800,
   '{"baseId":"base-02","skin":"#F2C7A5","hair":"#B9B2C8","equipped":{"superior":"fut-puffer-cromo","inferior":"fut-cargo-limao","calcado":"fut-neon-butter","acessorio":"fut-oculos-visor"}}');

-- Remover: apaga as contas (o resto vai junto em cascata).
do $$ begin
  if current_setting('ffg.remover', true) = 'sim' then
    delete from auth.users where id in (select id from ex);
  end if;
end $$;

-- Contas (sem senha: ninguém entra nelas).
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token, is_sso_user, is_anonymous)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', username || '@exemplo.invalid', '', now(), now(), now(),
  '{"provider":"exemplo","providers":["exemplo"]}', jsonb_build_object('exemplo', true), '', '', '', '', '', '', '', '', false, false
from ex
where current_setting('ffg.remover', true) is distinct from 'sim'
on conflict (id) do nothing;

insert into public.profiles (user_id, username, display_name, bio, visibility, onboarded_at, avatar, exemplo)
select id, username, nome, bio, 'publico', now() - interval '30 days', avatar, true from ex
where current_setting('ffg.remover', true) is distinct from 'sim'
on conflict (user_id) do update set display_name = excluded.display_name, bio = excluded.bio, avatar = excluded.avatar, exemplo = true;

insert into public.ledger (id, user_id, kind, amount, source, source_id, idempotency_key, created_at)
select 'exemplo-xp-' || username, id, 'xp', xp, 'atividade', 'exemplo', 'exemplo:xp', now() - interval '30 days' from ex
where current_setting('ffg.remover', true) is distinct from 'sim'
on conflict (id) do update set amount = excluded.amount;

-- Posts recriados com horários recentes.
delete from public.posts where user_id in (select id from ex);

create temporary table ex_posts (id text, username text, horas numeric, kind text, texto text, tag text, look jsonb) on commit drop;
insert into ex_posts values
  ('ex-bia-1', 'bia.walks', 1.5, 'look', 'Fechei a Candy Pop em 3 semanas de caminhada. O Sugar Rush ficou perfeito com o cargo céu.', 'Coleção completa · Candy Pop',
   '{"base":"base-03","jacket":"#FFC9D4","pants":"#9CC9FF","shoe":"#FFD25E","accent":"#FF5F7E","hair":"#7A4A2E","accessory":"oculos"}'),
  ('ex-kai-1', 'kai.run', 3, 'conquista', 'Primeiros 10 km na semana! Próxima meta: 15.', '10 km na semana', null),
  ('ex-mari-1', 'mari.k', 5, 'look', 'Look do pôr do sol completo. Corrida de 4 km pra estrear.', 'Look do dia',
   '{"base":"base-03","jacket":"#FF8A5C","pants":"#C8664A","shoe":"#FFB38A","accent":"#FFD25E","hair":"#2E2440","accessory":"bone"}'),
  ('ex-jo-1', 'jo.pace', 8, 'look', 'Cromo + limão. Pace de 6:10 hoje.', 'Look do dia',
   '{"base":"base-02","jacket":"#C9D1E8","pants":"#C8F56A","shoe":"#FFE08A","accent":"#7A5AE0","hair":"#B9B2C8","accessory":"oculos"}'),
  ('ex-theo-1', 'theo', 20, 'conquista', 'Primeira semana completa, 3 de 3 atividades.', 'Meta da semana', null),
  ('ex-kai-2', 'kai.run', 30, 'look', 'Corta-vento laranja pra correr no frio.', 'Look do dia',
   '{"base":"base-01","jacket":"#FFB38A","pants":"#4A4160","shoe":"#9CC9FF","accent":"#7A5AE0","hair":"#1F1A24","accessory":"bone"}'),
  ('ex-bia-2', 'bia.walks', 50, 'texto', 'Alguém mais caminha ouvindo podcast? Aceito indicações.', null, null),
  ('ex-theo-2', 'theo', 72, 'look', 'Meu primeiro look montado. Puffer lilás!', 'Look do dia',
   '{"base":"base-01","jacket":"#B79CF2","pants":"#4A4160","shoe":"#9CC9FF","accent":"#FFD25E","hair":"#1F1A24","accessory":"bone"}');

insert into public.posts (id, user_id, author, author_level, text, tag, look, kind, created_at)
select p.id, e.id, e.username,
  -- nível pela mesma curva do app (200, 300, 400... XP por nível)
  (select count(*) + 1 from generate_series(1, 60) n where e.xp >= (n * 200 + (n * (n - 1) / 2) * 100))::int,
  p.texto, p.tag, p.look, p.kind, now() - make_interval(secs => p.horas * 3600)
from ex_posts p join ex e on e.username = p.username
where current_setting('ffg.remover', true) is distinct from 'sim';

-- Seguem umas às outras.
insert into public.follows (follower, followee)
select a.id, b.id from ex a cross join ex b
where a.id <> b.id and (a.username, b.username) not in (('theo', 'jo.pace'), ('jo.pace', 'theo'))
  and current_setting('ffg.remover', true) is distinct from 'sim'
on conflict do nothing;

-- Curtidas e comentários entre elas.
insert into public.post_likes (post_id, user_id)
select p.id, e.id from public.posts p cross join ex e
where p.user_id in (select id from ex) and p.user_id <> e.id
  and (abs(hashtext(p.id || e.username)) % 3) <> 0
on conflict do nothing;

insert into public.comments (id, post_id, user_id, text, created_at)
select 'ex-c-' || c.n, c.post_id, e.id, c.texto, now() - make_interval(secs => c.horas * 3600)
from (values
  (1, 'ex-bia-1', 'mari.k', 'Ficou muito bom! Esse óculos combinou demais.', 1.2),
  (2, 'ex-bia-1', 'kai.run', 'Candy Pop completa em 3 semanas, que ritmo!', 1.0),
  (3, 'ex-kai-1', 'theo', 'Parabéns! Um dia eu chego lá.', 2.5),
  (4, 'ex-kai-1', 'kai.run', '@theo chega sim, começa com 3 por semana.', 2.2),
  (5, 'ex-mari-1', 'bia.walks', 'Sunset Run é linda mesmo.', 4.0),
  (6, 'ex-jo-1', 'mari.k', 'Futurista demais.', 6.0),
  (7, 'ex-bia-2', 'jo.pace', 'Eu escuto audiolivro, ajuda a manter o pace.', 45.0)
) as c(n, post_id, username, texto, horas)
join ex e on e.username = c.username
where current_setting('ffg.remover', true) is distinct from 'sim'
on conflict (id) do nothing;
