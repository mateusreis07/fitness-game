# Pendências de teste e decisões

Lista viva do que ainda não foi verificado ou decidido. Marque com [x] ao concluir e anote a data.

## Arte 3D por IA — em espera (aguardando os modelos)

A esteira está pronta e testada com modelos provisórios (docs/arte/ESTEIRA.md). Falta a arte real:

- [ ] **Imagens de conceito do primeiro lote** (Mateus, com IA de imagem e os prompts de docs/arte/PROMPTS.md):
      corpo-base-02, urb-moletom-menta, urb-cargo-lavanda, urb-runner-coral (um pé), urb-bone-pessego.
      Proporção de figura fashion: cabeça ~1/7 da altura, fundo branco, objeto inteiro.
- [ ] **Escolher o serviço de imagem → 3D** (Tripo recomendado; Meshy como alternativa) e criar conta.
      Sem placa NVIDIA nesta máquina, gerar 3D localmente não é viável.
- [ ] **Automação opcional pela API:** criar a chave de API (fica em variável de ambiente, nunca no projeto) e pedir
      ao Claude o script que envia `arte/imagens/` ao serviço e baixa os GLB em `arte/bruto/`.
      Confirmar créditos/preço e se as imagens podem ser enviadas ao serviço.
- [ ] **Sem automação:** gerar no site do serviço, baixar em GLB e salvar em `arte/bruto/` com o nome da peça.
- [ ] **Rodar `npm run arte`** e conferir `arte/previa/base-02.png`; ajustar `arte/encaixe.json` se preciso.
- [ ] **Separar pele e cabelo** em materiais `pele` e `cabelo` no corpo aprovado (para o jogador trocar as cores).
- [ ] **Cabelo sob o boné:** com modelos reais, o cabelo pode atravessar o boné; avaliar variação "sob boné".
- [ ] **Modelos GLB no celular:** carregamento de `.glb` pelo react-three-fiber/native ainda não testado.
- [ ] **Demais peças e bases 01/03** depois que o primeiro lote estiver aprovado (tabela em PROMPTS.md).

## Testes que faltam

- [ ] **GPS real — segundo teste na rua (filtro novo):** o 1º teste (16/12) contou 298 m numa ida e volta de
      ~120 m e desenhou linhas tortas, por causa do tremor do GPS (±8 m). Agora: média das últimas 5 leituras,
      distância pela velocidade medida pelo GPS (limitada pelo deslocamento da posição), parado = velocidade < 0,5 m/s,
      e desenho em escala real (quadro mínimo de 150 m). Em simulação: 1 km → 979–1.001 m; ida e volta de 120 m → ~126 m.
      Testar: caminhada de 10+ min com distância conhecida, tela bloqueada, pausa/retomada.
      O registro bruto da última atividade fica no celular (AsyncStorage `ffg:gps:ultima`) para recalibrar.
      Conferir também que a caminhada foi **aprovada** pelas regras novas do servidor (18/12): ao menos 1 leitura boa
      por minuto, precisão média até 30 m, duração ≤ tempo entre início e fim, até 80 km e 15 atividades por dia.
      Se uma caminhada de verdade for rejeitada, anotar o motivo mostrado para ajustar `VALIDATION_RULES`.
- [ ] **Recuperação de atividade em caminhada real:** já testado com o app fechado à força em casa. Falta ver,
      numa caminhada, se o MIUI/Android mata o app sozinho e quanto do trecho se perde até reabrir.
- [ ] **Ofensiva e meta semanal ao longo dos dias:** conferir no uso real a virada da meia-noite (ofensiva "em risco"
      até o fim do dia, zerando só se passar um dia inteiro sem atividade), a virada da semana na segunda-feira
      (meta volta a 0 e o bônus pode ser ganho de novo) e os prêmios de 7, 14 e 30 dias.
- [ ] **Lembrete da ofensiva:** confirmar que o aviso chega na hora escolhida com o app fechado (MIUI costuma
      segurar alarmes de apps em economia de bateria) e que tocar nele abre a tela de Atividades.
- [ ] **Mapa na caminhada real:** blocos do mapa (MapTiler) carregando com 4G, trajeto alinhado às ruas.
- [ ] **Detalhe da atividade com trajeto salvo:** depois de uma caminhada com GPS, abrir a atividade no histórico e
      ver o mapa do percurso (o trajeto fica só no celular, chave `ffg:trajetos:v1`, até 100 atividades).
      Atividades feitas antes desta versão não têm trajeto guardado.
- [ ] **Loja do dia e conjuntos no celular:** conferir a vitrine, o presente do dia, a compra, o bônus do conjunto e o
      "Vestir conjunto" com o personagem 3D. Ver a vitrine trocar depois da meia-noite com o app aberto.
- [ ] **Estatísticas no celular:** conferir a tela no aparelho (gráfico, toques nos recordes, "Ver todas").
- [ ] **Celular com Expo Go:** passo a passo em docs/TESTE-CELULAR.md (Wi-Fi, cabo USB ou túnel). Conferir toque, fontes,
      teclado no cadastro, desempenho do personagem 3D e rolagem.
- [ ] **iPhone:** só via EAS (não há Mac). Confirmar conta Expo.
- [ ] **Botão de privacidade no Perfil:** trocar público/privado pelo botão da seção Privacidade (a edição de perfil já foi testada).
- [ ] **GPS real:** `expo-location` com tela bloqueada exige development build (Android Studio ou EAS).
      Testar caminhada real, perda de sinal, app em segundo plano e permissão negada.
- [ ] **Validação com trajeto real:** saltos geográficos, precisão ruim, distância calculada pelos pontos.
- [ ] **Exportar card do Studio como imagem:** precisa de development build (`react-native-view-shot`) e,
      com 3D, captura do canvas WebGL.
- [ ] **Personagem 3D em aparelhos simples:** medir FPS e aquecimento num Android intermediário.
- [ ] **Limite de contextos WebGL:** várias telas com 3D abertas ao mesmo tempo (abas ficam montadas).
- [ ] **Personagem 3D no celular (expo-gl):** até agora só testado no navegador. Conferir giro com o dedo,
      iluminação e se a rolagem da tela continua funcionando por cima do personagem.
- [ ] **Primeiro carregamento do 3D:** no navegador o personagem às vezes leva alguns segundos para aparecer.

- [ ] **Protótipo no canvas (claude.ai) ainda cabeçudo:** o app já foi atualizado; o canvas de design não.

## Lembrete com horário livre

- [x] 17/12/2026, celular pelo cabo: Perfil → Lembretes mostra o horário com − / + (15 min) e atalhos; + mudou para 19:15;
      "Enviar um aviso de teste" gerou a notificação no canal de lembretes. Testes da regra 6/6.
- [x] 17/12/2026: barra de abas ficava atrás dos botões de navegação do Android (metade escondida). Agora a altura usa a
      área segura do sistema; telas fora das abas ganham folga no fim. Conferido no celular (navegação por botões).
- [ ] Barra de abas com navegação por gestos e no APK sem cabo (quando gerar um novo).
- [ ] Ver o aviso de verdade no horário escolhido, com o app fechado (e no APK sem cabo, quando gerar um novo).

## Social (seguir, stories, comentários)

- [x] 17/12/2026, navegador com conta real: Pessoas (sugestões e busca) → seguir kai.run e bia.walks; stories com as
      novidades de 24 h (anel colorido = não visto), passa sozinho a cada 5 s e segue para a próxima pessoa; comentar
      e apagar comentário (contagem atualiza); curtir/descurtir (fica salvo); menu "···" (ver perfil, seguir/deixar de
      seguir, denunciar, bloquear; no post próprio: apagar); perfil de outra pessoa com seguidores/seguindo e posts.
      Celular pelo cabo: aba Social com stories e rostos ok.
- [x] 17/12/2026, celular: Perfil mostra seguidores e seguindo de verdade (tocar abre a lista, com Seguir em cada
      pessoa; o mesmo vale no perfil de outra pessoa); bloquear @theo pelo "···" do post → aparece em Perfil >
      Privacidade > Pessoas bloqueadas → desbloquear.
- [x] 17/12/2026: story automático ao terminar atividade aprovada ("Caminhei 3,20 km em 41 min.", com o look do
      momento, nível novo e peças desbloqueadas; nunca o trajeto). Opção "Publicar atividades nos stories" no Perfil
      (ligada por padrão, guardada no aparelho). Regra testada no código: com a opção, 1 story; sem, nenhum; a mesma
      atividade enviada de novo não duplica.
- [ ] Ver o story automático depois de uma caminhada de verdade (e conferir que desligar a opção não publica).
- [ ] Testar no celular: publicar look pela tela nova, denunciar, perfil privado com uma 2ª conta (só quem segue vê
      os posts).
- [ ] Contas de exemplo (kai.run, bia.walks, theo, mari.k, jo.pace): os stories delas somem 24 h depois de criadas.
      Para renovar: `npm run social:exemplos`. Para remover antes de abrir o app: `npm run social:exemplos -- --remover`.
- [ ] Ainda não existe: pedido para seguir perfil privado (hoje seguir é imediato), aviso de curtida/comentário/novo
      seguidor, paginação do feed (40 mais recentes) e painel para analisar denúncias (por enquanto, tabela `reports`
      no painel do Supabase).
- [ ] No modo de desenvolvimento, o botão de engrenagem do Expo cobre o "···" do perfil de outra pessoa (no APK
      não existe engrenagem).

## Supabase (ver docs/SUPABASE.md)

- [ ] **Fila sem internet:** terminar uma atividade em modo avião e ver ela ser enviada ao voltar a conexão.
- [ ] **Outro aparelho:** entrar com a mesma conta e ver o mesmo progresso.
- [ ] **Site URL e Redirect URLs no painel do Supabase** (Mateus, passo a passo em docs/SUPABASE.md, "Confirmação
      de e-mail"). Depois testar: criar conta com outro e-mail e tocar no link no celular (deve abrir o app
      conectado); "Esqueci a senha" → link → tela "Nova senha".
- [ ] **E-mail próprio (SMTP) no Supabase antes de abrir para outras pessoas:** o servidor de e-mail embutido manda
      só poucos e-mails por hora para o projeto todo (cadastro + recuperar senha) e serve só para testes. Em
      18/12/2026 o teste de "Esqueci minha senha" parou em "Muitas tentativas". Configurar um serviço como Resend ou
      Brevo em Authentication → SMTP Settings.
- [ ] **Excluir conta:** testar com uma conta de teste (nunca a principal): Perfil → Excluir conta → digitar
      EXCLUIR. Conferir que volta para "Entrar" e que a conta some do Social. Com a mesma conta, conferir que o
      servidor recusa atividade simulada e "Zerar dados de teste" (só contas em TESTADORES podem).
- [ ] **Política de privacidade e exclusão de conta** (`docs/site/legal.html`, página no claude.ai:
      https://claude.ai/artifact/8SetsmtKp3RFnbNZjsVkwC, #privacidade e #excluir-conta): preencher nome do
      responsável e e-mail de contato, revisar, compartilhar como pública e colocar os dois links no Google Play.
      Confirmar a idade mínima (a página diz 13 anos).
- [x] 17/12/2026: painel de excluir conta abre, botão só funciona com EXCLUIR, Cancelar fecha (navegador).
- [x] 18/12/2026, celular: link de e-mail vencido mostra "Esse link expirou ou já foi usado"; painel de excluir conta com botão desbotado até digitar EXCLUIR.
- [ ] Confiança no cliente: distância e data vêm do app (validadas por velocidade e janela de 7 dias). Avaliar
      limites extras (ex.: km por dia por conta) antes de abrir para outras pessoas.
- [ ] Fuso: o servidor usa o horário de Brasília para todos. Guardar o fuso no perfil se houver jogadores em outros fusos.
- [x] 17/12/2026: "Zerar dados de teste", "Simular atividade suspeita", modo teste e GPS simulado só aparecem no
      modo de desenvolvimento e nos APKs de teste (`EXPO_PUBLIC_MODO_TESTE=1` nos perfis development e preview do
      eas.json). O servidor ainda aceita atividade simulada: bloquear na versão da loja junto com a validação.

## Decisões em aberto

- [ ] Nome do app (hoje "[NOME DO APP]").
- [ ] Artista 3D e especificação dos modelos-base (polígonos, esqueleto, texturas, nomes das peças).
      O personagem atual é montado em código com formas arredondadas (`src/modules/avatar/three/Toy.tsx`);
      os GLB do artista entram no lugar mantendo as mesmas props (base, cores, pele, cabelo, acessório).
- [ ] Feed do Social e galeria do Perfil ainda usam o desenho 2D (muitos personagens na tela ao mesmo tempo);
      decidir entre imagens pré-renderizadas do 3D ou um único canvas compartilhado.
- [ ] Miniaturas de itens: manter desenho 2D ou pré-renderizar a partir dos modelos 3D.
- [x] 18/12/2026: APK de desenvolvimento novo com o Health Connect. No Redmi (Android 15): tela "Do relógio",
      permissão de leitura de exercícios concedida, lista vazia ("Nenhum treino nos últimos 7 dias"). Depois de
      permitir, o app voltou à tela inicial do app de testes (sem erro no log); conferir no APK preview.
- [ ] Importar treino do relógio (Health Connect): falta testar com um treino
      de corrida/caminhada com GPS gravado num relógio (Garmin, Samsung, Fitbit...): permissão, pedido do trajeto,
      envio, resultado com o mapa e o detalhe "GPS do relógio (...)". Conferir se o app do relógio manda o trajeto
      para o Health Connect (alguns mandam só o resumo; sem trajeto o treino não é aceito). Conferir os nomes de
      pacote da lista ORIGENS_RELOGIO (validation.ts) com treinos reais. Para publicar na Play Store: declarar o uso
      do Health Connect no Play Console (aprovação em até 7 dias) e citar na política de privacidade.
- [ ] Importar do relógio no iPhone (Apple Saúde/HealthKit) e, talvez, pelo Strava (regras de exibição limitam).
- [x] 18/12/2026: selo "Privado" mais curto e qualidade do GPS antes de iniciar ("GPS · ±12 m · bom"; laranja quando
      fraco, acima de 30 m). A posição guardada aparece na hora e é trocada por uma leitura nova do GPS.
- [x] 18/12/2026: mapa no estilo Voyager, zoom 16 antes de iniciar, halo da precisão do GPS, mapa segue a posição
      durante a atividade (zoom 17). Resultado com tempo, ritmo e dica "Como acertar na próxima" (testado com
      atividade suspeita). Falta ver o mapa do trajeto no resultado depois de uma caminhada de verdade.
- [x] 18/12/2026: tela de Atividades em modo "em atividade" (mapa ~40% da tela, distância grande, sem histórico e
      ferramentas), selo "Pausado" com mapa apagado e cronômetro piscando, botão de parar que precisa ser segurado
      (toque curto mostra a dica) e aviso "Atividade muito curta" (Continuar/Descartar) abaixo de 100 m.
      Falta ver o envio de uma atividade de verdade (≥ 100 m) segurando o botão e o modo simulado sendo aprovado.
- [x] 18/12/2026: localização desligada ao iniciar: abre a janela "Ativar" do Android e, ao ativar, a atividade
      começa direto (sem segundo aviso); "Agora não" não insiste. Mapa mostra a posição antes de iniciar.
      Falta ver no iPhone (sem a janela do sistema: aviso com "Abrir configurações").
- [x] 18/12/2026: mapa do MapTiler no celular (estilo Pastel, trocado por Voyager em 18/12, crédito "© MapTiler © OpenStreetMap").
      Corrigido também o modo simulado, que era recusado pela regra de duração (cronômetro acelerado).
- [ ] Mapa no MapTiler (18/12/2026, estilo Pastel): o app usa `EXPO_PUBLIC_MAPTILER_KEY` do `.env`; sem a chave
      cai no OpenStreetMap (só uso leve). Falta: (1) no painel do MapTiler, restringir a chave (a chave vai
      dentro do app, como a do Supabase); (2) levar a chave para os APKs (variável de ambiente do EAS ou
      `eas.json`); (3) atualizar a política de privacidade: os blocos passam a vir do MapTiler.
      O plano grátis é para uso não comercial. O pedido dos blocos revela ao provedor a região aproximada.
- [ ] Valores da economia: XP/km, moedas/km, limite diário de 15 km, preços da loja.
- [ ] Loja do dia: preços por raridade (120/240/450/900), chances (55/28/13/4%), 25% de desconto no destaque,
      presente de 10–30 moedas e bônus dos conjuntos (150–300 moedas) são palpites (`src/modules/shop/shop.ts`,
      `SETS` em `src/modules/catalog/data.ts`). A vitrine é igual para todos no mesmo dia; com o Supabase, sortear no servidor.
- [ ] Mudar a data do celular muda a loja do dia e libera outro presente. Aceitável enquanto é tudo local; o
      servidor resolve.
- [ ] Recordes: ritmo só conta a partir de 1 km e atividades simuladas entram nos recordes (são de teste).
      Avaliar se recordes devem valer só para GPS quando o modo simulado sair do app.
- [ ] Ofensiva: hoje basta 1 atividade aprovada por dia e não há "congelamento" para dia de descanso.
      Prêmios de ofensiva (3/7/14/30 dias) e bônus da meta semanal são palpites (`src/modules/habits/habits.ts`).

## Já verificado

- [x] 17/12/2026: login na nuvem no celular pelo cabo (app de desenvolvimento): mesma conta e mesma caminhada do navegador.
- [x] 17/12/2026: APK sem cabo com a nuvem (build d3c37956) instalado; login com a mesma conta funcionou.
- [x] 17/12/2026: Supabase no navegador com conta real: cadastro + confirmação de e-mail, login, onboarding, presente
      do dia (+25), caminhada simulada (aprovada, 3 missões, nível 2, Boné Bala), compra na loja do dia; no banco:
      148 moedas = 150 + 25 + 58 + 35 − 120, 9 peças, 3 resgates, tudo gravado pelo servidor (versão 5); recarregar
      a página mantém tudo. Servidor: 13/13 testes no pacote com relógio em UTC; loja do dia igual no app e no servidor.
      Banco: app sem permissão de escrita, função de gravação só para o servidor, chamada sem login → 401.

- [x] 16/12/2026: loja do dia, presente diário e conjuntos: 21/21 testes (vitrine fixa no dia, 4 peças distintas,
      destaque raro+ com desconto, todas as 15 peças do rodízio aparecem, lendária em ~11% dos dias, compra só no dia
      da vitrine, presente 1x por dia, bônus do conjunto pago uma vez); no navegador, compra que completou o
      conjunto Doce de Rua, bônus e "Vestir conjunto" no personagem 3D.

- [x] 16/12/2026: estatísticas e recordes: cálculo testado com datas (16/16: semana, mês, comparação com o mesmo
      trecho do período anterior, filtro por modalidade, recordes separados, rejeitadas fora, virada de mês);
      no navegador, tela de estatísticas, detalhe com mapa, cartão "Novo recorde pessoal" no resultado.

- [x] 16/12/2026: ofensiva e meta semanal: cálculo testado com datas (sequência, dia perdido, virada de mês, recorde,
      prêmio pago uma vez só); no navegador, 3 dias seguidos geraram "Ofensiva de 3 dias" + "Meta da semana";
      cartão conferido no celular.

- [x] 16/12/2026: atividade com GPS salva no celular (`ffg:gps:atual`, a cada 5 s) e restaurada após fechar o app à força: tempo continua, GPS religado, aviso "Atividade recuperada".

- [x] 16/12/2026: 1º teste de GPS na rua: 485 leituras em 17 min (uma a cada 2 s, inclusive com a tela bloqueada), precisão ~8 m, sem saltos; distância inflada pelo tremor (corrigido no filtro).

- [x] 16/12/2026: APK sem cabo ("Fitness Fashion (teste)") instalado e abrindo com o personagem 3D, após corrigir o fechamento (regras ProGuard do expo-gl).

- [x] 16/12/2026: APK de desenvolvimento gerado pelo EAS (conta mateusreis), instalado e abrindo o app pelo cabo.

- [x] 16/12/2026: commit e push para github.com/mateusreis07/fitness-game (ramo master).
- [x] 15/12/2026: app no Android pelo Expo Go via cabo USB, com o personagem 3D (após corrigir three.cjs no Metro).

- [x] 15/12/2026: ciclo caminhada simulada → validação → XP/moedas → missões → item (navegador).
- [x] 15/12/2026: rejeição por velocidade, bloqueio de reenvio duplicado, compra na loja.
- [x] 15/12/2026: onboarding com validação de @usuário, perfil e edição de bio.
- [x] 15/12/2026: modelos-base com corpo e cabelo diferentes (desenho 2D).
- [x] 15/12/2026: cada peça com formato próprio no 3D (moletom, camiseta, puffer, corta-vento; cargo, jogger;
      runner, cloud, sugar, neon) e desenho 2D do feed/galeria na proporção de figura fashion.
- [x] 15/12/2026: proporção de figura fashion (cabeça ~1/7 da altura, tênis grandes, roupas oversized) no boneco 3D,
      nos prompts e nas medidas da esteira, conforme imagem de referência.
- [x] 15/12/2026: esteira de arte com modelos provisórios: Blender 5.3 portátil, encaixe automático, prévia,
      registro e carregamento dos GLB no app (navegador), com regiões do corpo escondidas sob a roupa.
- [x] 15/12/2026: personagem 3D no Início, Avatar, onboarding, Perfil e Studio (navegador): três bases distintas,
      troca de peças, giro por arraste, animação parada.
