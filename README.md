# Fitness Fashion Game (nome provisório)

App React Native + Expo + TypeScript do documento mestre v1.0. Nesta fase roda **só localmente**:
não há banco nem login, e o GPS é simulado.

## Rodar

```powershell
npm install
npx expo start --web     # abre no navegador (http://localhost:8081)
npx expo start           # QR code para abrir no celular com o app Expo Go
```

Antes de considerar uma mudança pronta: `npx tsc --noEmit` e `npx expo lint`.

## O que já funciona

- **Jornada inicial (primeiro acesso):** conceito → nome e @usuário (validados) com escolha de perfil público/privado →
  modelo-base, pele e cabelo → look com as peças iniciais → peças recebidas e próxima missão.
  "Zerar dados de teste" (em Atividades) volta para ela.
- **Perfil** (toque em "Oi, …" no Início): personagem, nível, distância, atividades, peças, conquistas, coleções,
  galeria de looks publicados, edição de nome/@/bio e privacidade.
- **Início:** personagem, nível/XP, moedas, próxima recompensa, missões e coleção em destaque.
- **Avatar:** troca de peças por slot, modelo-base, tom de pele e cabelo; peças incompatíveis com o modelo-base ficam bloqueadas.
- **Atividades:** caminhada/corrida com GPS simulado e *modo teste* (1 s real = 1 min). Envio para o "servidor" local,
  validação, resultado com XP, moedas, missões e itens. Ferramentas de teste: atividade suspeita (rejeitada),
  reenvio da última (duplicada, sem recompensa) e zerar dados.
- **Coleções:** progresso por coleção, loja com moedas e lista de missões.
- **Social:** feed de exemplo, curtir e publicar o próprio look.
- **Studio:** card 9:16, 4:5 ou 1:1 com o personagem; compartilha um texto.

## Organização

```text
src/
├── app/                 rotas (Expo Router): (tabs)/, onboarding, perfil, resultado, studio
├── modules/
│   ├── activities/      validação de atividades (velocidade, distância, sobreposição)
│   ├── avatar/          Personagem (desenho 2D provisório), Peca, regras de equipamento
│   ├── catalog/         itens, coleções, missões e modelos-base
│   ├── economy/         livro-razão com idempotência e processamento de recompensas
│   ├── missions/        progresso derivado das atividades e do inventário
│   ├── profile/         regras de nome de usuário e perfil
│   ├── progression/     curva de níveis
│   └── social/          feed de exemplo
├── services/backend/    contrato Backend + implementação local (AsyncStorage)
├── stores/              estado global (zustand)
├── components/ hooks/ theme/ types/ utils/
```

Regras do documento que já estão no código:

- Recompensa só depois da validação; a mesma atividade nunca recompensa duas vezes (`clientId` + chaves de idempotência).
- Saldo de XP e moedas = soma do livro-razão (auditável); a interface nunca altera saldo direto.
- Limite diário de 15 km recompensados, para não incentivar excesso; o que passar conta só para as missões.
- Missões diárias/semanais com metas flexíveis; descanso não apaga progresso.
- Card do Studio não mostra trajeto nem localização.

Valores (XP/km, moedas/km, limites de velocidade) estão em `modules/economy/rewards.ts` e
`modules/activities/validation.ts`.

## Próximos passos previstos

1. **Supabase:** criar `services/backend/supabase.ts` implementando a mesma interface `Backend` e trocar
   em `services/backend/index.ts`. A lógica de `modules/economy/rewards.ts` vira Edge Function transacional.
2. **GPS real:** `expo-location` com development build (não funciona só no Expo Go em segundo plano).
3. **3D:** substituir `modules/avatar/Personagem.tsx` pelo visualizador 3D, mantendo as props.
4. **Studio:** exportar o card como imagem (`react-native-view-shot`).

## Arte 3D

Os modelos 3D são gerados com IA e preparados no Blender por script. Veja
[docs/arte/ESTEIRA.md](docs/arte/ESTEIRA.md) (fluxo e ajustes) e [docs/arte/PROMPTS.md](docs/arte/PROMPTS.md)
(prompts). Depois de salvar os arquivos em `arte/bruto/`, rode `npm run arte`.
