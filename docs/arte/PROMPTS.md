# Prompts para gerar a arte com IA

Fluxo: **imagem de conceito (IA de imagem) → modelo 3D (IA de 3D) → `arte/bruto/` → `npm run arte` → app**.
O guia completo da esteira está em [ESTEIRA.md](ESTEIRA.md).

## Regras que valem para todas as imagens

As ferramentas de imagem → 3D funcionam muito melhor quando a imagem tem:

- **um objeto só**, inteiro, centralizado, sem cortar nenhuma parte;
- **fundo branco liso**, sem cenário, sem sombra projetada forte, sem texto;
- vista **de frente** (corpo e roupas) ou **3/4** (tênis, boné);
- cores chapadas e formas simples (o estilo das referências já é assim).

Anexe ao gerador de imagens (ChatGPT, Gemini, Midjourney etc.) **2 ou 3 imagens do designer** como referência
de estilo e cole o prompt. Os prompts estão em inglês porque os geradores respondem melhor; o texto entre
colchetes você pode trocar.

### Bloco de estilo (vai no começo de todos)

```
Stylized 3D collectible fashion figure, like the attached references: slim elongated body with a SMALL head
(the head is about one seventh of the total height, NOT chibi, NOT big-headed), long legs, oversized streetwear
with puffy volumes, very large chunky sneakers, smooth matte vinyl and clay-like materials with clean seams
and small details (patches, pins, pockets, stitching), pastel color palette (mint, lilac, baby pink, cream),
minimal calm face with small eyes, clean soft studio lighting, high-quality 3D render.
```

## Primeiro lote

Ordem sugerida: corpo-base primeiro (é a referência de tamanho para o resto), depois as peças.

### 1. Corpo-base (Base 02) → arquivo `corpo-base-02.glb`

Proporção de figura fashion, como na referência: **cabeça pequena (≈1/7 da altura)**, corpo e pernas longos.
Roupa justa e neutra, para as peças encaixarem por cima. Braços levemente afastados do corpo (pose em "A") —
**todas as roupas de cima precisam ser geradas nessa mesma pose**.

```
[bloco de estilo]
Full body character with fashion-figure proportions (small head, about 1/7 of the height, long legs, hands
reaching mid-thigh), standing straight, front view, symmetrical A-pose with arms slightly away from the body
(about 15 to 20 degrees), legs slightly apart, feet flat. Wearing a plain tight light-grey base layer (fitted
t-shirt and fitted shorts) and plain grey socks, no shoes, no accessories. Chin-length bob haircut in
[dark purple]. [Warm medium] skin tone. Single character, centered, entire body visible, plain white
background, no shadow, no text.
```

Se a ferramenta 3D aceitar várias imagens (multi-view), gere também a **costas** e o **perfil** com o mesmo
prompt trocando `front view` por `back view` / `side view`. O resultado fica bem melhor.

### 2. Moletom Menta → `urb-moletom-menta.glb`

Técnica de "manequim invisível": a peça aparece vestida, mas sem corpo dentro.

```
[bloco de estilo]
A single oversized mint green jacket with very puffy balloon sleeves, lilac purple high collar, dark ribbed
cuffs, two chest pockets, small round pins and a pink patch on the sleeve, shown on an invisible mannequin
(ghost mannequin, hollow, no body, no head, no hands), slim elongated torso, symmetrical A-pose with sleeves
slightly away from the body (about 15 to 20 degrees), sleeves long enough to reach mid-thigh, front view, centered,
entire garment visible, plain white background, no shadow, no text.
```

### 3. Cargo Lavanda → `urb-cargo-lavanda.glb`

```
[bloco de estilo]
A single pair of long wide-leg lavender cargo pants with big rounded knee patches (light pink and yellow
circles), rolled-up cuffs in a lighter tone and a dark belt, shown on an invisible mannequin (ghost mannequin,
hollow, no body, no feet), long straight legs slightly apart, front view, centered, entire garment visible, plain white background, no shadow, no text.
```

### 4. Runner Coral → `urb-runner-coral.glb`

Gere **um tênis só** (o pé direito); o script cria o par espelhando.

```
[bloco de estilo]
A single very large chunky high-top sneaker (right foot), coral and baby blue panels, thick cream platform
sole with a thin yellow stripe, big white laces and padded tongue, round target-shaped logo on the side, three-quarter side view, centered, entire shoe
visible, plain white background, no shadow, no text.
```

### 5. Boné Pêssego → `urb-bone-pessego.glb`

```
[bloco de estilo]
A single soft peach baseball cap with a rounded crown, small purple button on top and a curved brim,
three-quarter front view, centered, entire cap visible, empty (no head inside), plain white background,
no shadow, no text.
```

## Próximas peças (depois que o primeiro lote estiver bom)

Use o mesmo molde trocando a descrição. Nomes de arquivo = id da peça no catálogo:

| Arquivo | Descrição para o prompt |
|---|---|
| `urb-tee-butter.glb` | boxy butter-yellow t-shirt with orange collar (ghost mannequin, A-pose) |
| `urb-puffer-lilas.glb` | very puffy lilac puffer jacket (ghost mannequin, A-pose) |
| `cnd-puffer-algodao.glb` | cotton-candy pink puffer jacket with hot pink details (ghost mannequin, A-pose) |
| `spt-corta-vento.glb` | peach windbreaker with reflective stripe (ghost mannequin, A-pose) |
| `urb-cargo-ceu.glb` | sky-blue cargo pants with panel cut-outs (ghost mannequin) |
| `cnd-cargo-chiclete.glb` | bubblegum pink cargo pants (ghost mannequin) |
| `spt-jogger-grafite.glb` | dark graphite jogger pants (ghost mannequin) |
| `urb-runner-menta.glb` | o mesmo tênis do Runner Coral, em menta |
| `cnd-sugar-rush.glb` | yellow chunky sneaker with hot pink details, candy style (right foot) |
| `spt-cloud-hopper.glb` | sky-blue running sneaker with cloud-like cushioned sole (right foot) |
| `fut-neon-butter.glb` | neon yellow sneaker with translucent purple sole (right foot) |
| `cnd-bone-bala.glb` | lilac cap with yellow button |
| `fut-oculos-visor.glb` | futuristic one-piece mint mirrored visor sunglasses, front view |
| `corpo-base-01.glb` | corpo-base com ombros largos, topete curto, orelhas à mostra |
| `corpo-base-03.glb` | corpo-base mais esguio, cabelo longo com rabo de cavalo |
