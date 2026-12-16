# Esteira de arte 3D (IA → app)

```
IA de imagem  →  IA de 3D (Meshy, Tripo, Rodin...)  →  arte/bruto/*.glb  →  npm run arte  →  app
 (PROMPTS.md)        baixar em GLB                      você salva aqui      Blender/script     automático
```

## O que você faz

1. **Gera a imagem** de cada peça com os prompts de [PROMPTS.md](PROMPTS.md).
2. **Gera o modelo 3D** numa ferramenta de imagem → 3D:
   - envie a imagem (ou frente/costas/perfil, se a ferramenta aceitar várias);
   - ative textura (PBR, se houver) e, se der para escolher, malha em triângulos com até ~30 mil polígonos;
   - **não** precisa de esqueleto (rig) nem animação;
   - baixe em **GLB**.
3. **Salva em `arte/bruto/`** com o nome certo:

   | Arquivo | O que é |
   |---|---|
   | `corpo-base-02.glb` | corpo-base (também `corpo-base-01.glb`, `corpo-base-03.glb`) |
   | `<id-da-peça>.glb` | peça do catálogo, ex.: `urb-runner-coral.glb`, `urb-bone-pessego.glb` |

   Os ids das peças estão em `src/modules/catalog/data.ts` e na tabela de PROMPTS.md.
4. **Me avisa** (ou roda `npm run arte` você mesmo) e olha a prévia em `arte/previa/<base>.png`.

## O que o script faz (`npm run arte`)

Roda o Blender sem abrir a janela (`tools/arte/preparar.py`) e, para cada corpo-base:

1. Junta as partes do modelo, remove esqueleto/animação, coloca de pé, com os pés no chão, no centro e na
   altura padrão do app.
2. Mede o corpo em faixas de altura (cabeça, tronco, pernas, pés).
3. Encaixa cada peça na parte certa:
   - **superior** (moletom, jaqueta): do pescoço até o pulso, cobrindo tronco e braços, com uma folga;
   - **inferior** (calça): da cintura (um pouco por baixo da jaqueta) ao tornozelo;
   - **calçado**: deita o tênis no sentido certo, escala pelo pé, apoia no chão e **espelha para formar o par**;
   - **boné**: em cima da cabeça; **óculos**: na frente do rosto, na altura dos olhos.
4. Reduz polígonos (corpo 25 mil, peça 8 mil triângulos) e texturas (1024/512 px) para rodar bem no celular.
5. Exporta para `assets/modelos/<base>/`, gera a prévia em `arte/previa/<base>.png` e o registro
   `src/modules/avatar/modelos/registro.ts`, que o app lê sozinho.

No app: se a base escolhida tem modelos prontos, o personagem passa a ser montado com eles; senão continua o
boneco feito em código. Peças sem modelo ainda simplesmente não aparecem sobre o corpo GLB.

## Ajustes finos — `arte/encaixe.json`

Quando a prévia mostrar algo fora do lugar:

```json
{
  "faixas": { "cabeca": [0.84, 1.0], "tronco": [0.53, 0.8], "pernas": [0.05, 0.58], "pes": [0.0, 0.06], "olhos": 0.91 },
  "folga": { "superior": 1.08, "inferior": 1.06, "calcado": 1.7, "bone": 1.1, "oculos": 1.04 },
  "bases": {
    "base-02": { "girar": 0, "faixas": { "cabeca": [0.58, 1.0] } }
  },
  "itens": {
    "urb-runner-coral": { "girar": 0, "inverter": true },
    "urb-bone-pessego": { "ajuste": { "escala": 1.05, "x": 0, "y": 0.02, "z": -0.05 } }
  }
}
```

- `faixas`: frações da altura total onde fica cada parte do corpo (na proporção de figura fashion, a cabeça
  ocupa só os ~16% de cima).
- `folga.calcado`: o tênis é bem maior que o pé (1,7× o comprimento), como nas referências.
- `girar`: graus no eixo vertical, se o modelo veio de costas ou de lado (o padrão é olhando para a frente).
- `inverter`: tênis com bico e calcanhar trocados.
- `ajuste`: correção final de escala e posição (em unidades do app; o personagem tem 3,7 de altura).

## Cor de pele e de cabelo

O modelo da IA vem com a pele e o cabelo pintados na textura. Para o jogador poder trocar essas cores, as
partes precisam estar em materiais separados chamados **`pele`** e **`cabelo`** (isso eu consigo fazer no
Blender depois que o corpo final estiver aprovado). Com esses nomes, o app aplica a cor escolhida.

## Testar a esteira sem arte

`npm run arte:exemplo` gera modelos provisórios simples em `arte/exemplo/`, processa essa pasta e
atualiza o app com eles. Para voltar ao boneco em código, rode `npm run arte` com `arte/bruto/` vazia.

## Limites conhecidos

- Peças que vestem o corpo (jaqueta, calça) são encaixadas por caixa: dependendo do modelo, partes do corpo
  podem atravessar a roupa. Resolve com folga maior, `ajuste`, ou escondendo a parte do corpo coberta
  (próximo passo, se precisar).
- Para animações com movimento de braços/pernas no futuro, será preciso esqueleto (rig); hoje o personagem só
  gira e "respira", então não precisa.
- Testado no navegador; no celular (expo-gl) o carregamento de GLB ainda precisa ser conferido.
