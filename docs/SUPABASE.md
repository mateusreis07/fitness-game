# Supabase (contas e jogo na nuvem)

Projeto: `fitness-game` (ref `szkwxzuajmibhlmuzrac`). Login por **e-mail e senha**. Começou do zero na
nuvem em 17/12/2026 (o progresso que estava só no celular não foi migrado).

## Como funciona

```
App ──(login, Supabase Auth)──► sessão guardada no aparelho
App ──(ação: atividade, compra…)──► Edge Function "game" ──► aplicar_mudancas() ──► tabelas
App ◄──(estado novo do jogo)────────┘
```

- **O app só lê.** As tabelas têm RLS (cada um lê só o que é seu; o feed é visível para quem está
  logado) e o papel `authenticated` não tem permissão de escrita.
- **Quem grava é a Edge Function `game`** (`supabase/functions/game/index.ts`): confere o token do
  login, lê o estado do jogador, aplica a ação com **as mesmas regras do app** e grava só o que mudou,
  de uma vez, pela função `aplicar_mudancas` (só `service_role` pode chamá-la), com trava de versão.
- As regras vêm de `src/` empacotadas em `supabase/functions/game/logica.js`
  (`npm run servidor:build`, arquivo gerado: não edite à mão). No pacote, as contas de dia/semana
  usam o **horário de Brasília** (`src/server/data-brasil.ts`), porque o servidor roda em UTC.
- Idempotência no banco: a mesma atividade (`client_id`), o mesmo lançamento no razão
  (`idempotency_key`) e o mesmo resgate (`missão + período`) nunca entram duas vezes.
- **Sem internet:** o app abre com a última cópia da conta guardada no aparelho; atividade terminada
  sem conexão vai para uma fila (`ffg:nuvem:<usuário>:fila`) e é enviada ao abrir o app com internet.
  O servidor recusa atividade no futuro ou com mais de 7 dias.
- **Trajeto do GPS nunca vai para o servidor**: só o resumo (distância, tempo, qualidade do GPS).
- Sem o `.env`, o app volta a rodar só no aparelho (backend local), como antes.

## Configuração local

`.env` na raiz (fora do git; modelo em `.env.example`):

```
EXPO_PUBLIC_SUPABASE_URL=https://szkwxzuajmibhlmuzrac.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
```

Só a chave **pública** vai no app. A secret/service_role e a senha do banco nunca entram no projeto.
Depois de mudar o `.env`, reinicie o `npx expo start` (e gere APK novo para o app sem cabo).

## Mudar o banco ou o servidor

A CLI do Supabase está no projeto (`npx supabase`). Login feito uma vez com `npx supabase login` e
`npx supabase link --project-ref szkwxzuajmibhlmuzrac`.

| O quê | Comando |
|---|---|
| Nova tabela/coluna | criar `supabase/migrations/AAAAMMDDHHMMSS_nome.sql` e rodar `npm run banco:migrar` |
| Mudou regra do jogo (src/) ou as funções | `npm run servidor:deploy` (publica `game` e `social`) |

- **Rede da empresa:** a conexão direta com o Postgres (porta 5432/6543) é bloqueada, então
  `supabase db push` trava em "Initialising login role". O `npm run banco:migrar`
  (`tools/servidor/migrar.mjs`) aplica as migrações pela API HTTPS (`supabase db query --remote`) e
  registra no histórico oficial (`supabase_migrations.schema_migrations`).
- Toda mudança nas regras do jogo em `src/` precisa de `npm run servidor:deploy`, senão o servidor
  continua com as regras antigas (o servidor é quem vale).

## Tabelas

| Tabela | Conteúdo |
|---|---|
| `profiles` | usuário (único), nome, bio, privacidade, aparência (`avatar`), meta da semana, versão |
| `inventory` | peças de cada jogador |
| `ledger` | lançamentos de XP e moedas (saldo = soma) |
| `activities` | resumo das atividades (sem trajeto) |
| `reward_claims` | missões, ofensiva, meta e conjuntos já resgatados |
| `posts`, `post_likes`, view `feed` | posts (look, conquista, texto) e curtidas; `feed` traz as contagens |
| `follows`, `blocks`, `comments`, `reports` | seguir, bloqueios (valem nos dois sentidos), comentários e denúncias |
| views `perfis`, `comentarios` | perfil público (sem e-mail; bio só para quem pode ver) e comentários com autor |

### Social

- Leitura direto do banco; escrita pela Edge Function **`social`** (`supabase/functions/social/index.ts`): seguir,
  curtir, comentar (até 20 a cada 10 min), apagar comentário (autor ou dono do post), apagar post, denunciar e
  bloquear (desfaz o seguir dos dois lados), desbloquear e listar bloqueados (`bloqueados`, porque a tabela `blocks`
  não é lida pelo app). Publicar look continua na função `game`.
- Story automático: ao enviar uma atividade com `compartilhar: true` (opção do Perfil), a função `game` cria um post
  `kind = 'atividade'` se ela for aprovada e não repetida. Só distância, tempo, nível e peças; o trajeto nunca vai.
  O `kind` é gravado por `aplicar_mudancas` desde a migração `20261218130000_posts_com_tipo.sql`.
- Quem vê: post de perfil público, qualquer pessoa logada; de perfil privado, só quem segue. Bloqueio esconde
  posts, comentários e o perfil nos dois sentidos (`pode_ver`, `bloqueado_comigo`).
- Contas de exemplo (`profiles.exemplo = true`, sem senha): `npm run social:exemplos` cria/renova;
  `npm run social:exemplos -- --remover` apaga.

## Confirmação de e-mail

O projeto exige confirmar o e-mail no cadastro. O app pede que os links do e-mail (confirmar cadastro e
recuperar senha) voltem para ele (`fitnessfashiongame://entrar`, ou `fitnessfashiongame-teste://entrar` no APK
de teste). Tocado no celular, o link abre o app já com a conta conectada; o de recuperar senha abre a tela
"Nova senha". Link vencido mostra o aviso "Esse link expirou ou já foi usado".

O Supabase só aceita voltar para endereços liberados. Configurar uma vez no painel, em
Authentication → URL Configuration:

- **Site URL:** `fitnessfashiongame://entrar`
- **Redirect URLs:** `fitnessfashiongame://**`, `fitnessfashiongame-teste://**` e `http://localhost:8081/**`

Sem isso o Supabase ignora o pedido do app e manda para a Site URL antiga (`localhost:3000`, que dá erro).
Link aberto no computador: a conta é confirmada do mesmo jeito, mas o navegador não abre o app; é só entrar
no celular. Uma página web de "e-mail confirmado" fica para quando houver site.

## Contas de teste

Atividade simulada e "Zerar dados de teste" só valem para os usuários listados no segredo `TESTADORES` das
funções (ids separados por vírgula). Para incluir alguém: `npx supabase secrets set TESTADORES=id1,id2`
(o id aparece em Authentication → Users). As demais contas recebem "Só atividades com GPS contam".

## Excluir conta

Perfil → Conta → "Excluir conta" (digitar EXCLUIR). A Edge Function **`conta`** apaga o usuário no Auth e o
banco apaga o resto em cascata (perfil, inventário, saldo, atividades, posts, curtidas, comentários, seguidores,
bloqueios). O app também limpa o que guardou no aparelho (`ffg:*`, trajetos, lembrete). Para a Google Play
ainda falta um link na web para pedir a exclusão sem o app (exigência da loja).
