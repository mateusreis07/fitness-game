// Loja do dia e presente diário. A vitrine é sorteada a partir da data (horário local), então é a
// mesma o dia todo, não muda ao comprar e não depende de nada guardado. Na versão com servidor o
// sorteio passa a acontecer lá, com a mesma regra.
import { ITEMS, itemById } from '@/modules/catalog/data';
import { hasKey } from '@/modules/economy/ledger';
import type { GameDb, Item, Rarity } from '@/types';
import { dayKey } from '@/utils/dates';

/** Preço das peças da loja do dia, pela raridade. */
export const PRECO_RARIDADE: Record<Rarity, number> = { comum: 120, raro: 240, epico: 450, lendario: 900 };
/** Chance relativa de cada raridade aparecer na vitrine (soma 100 = porcentagem). */
export const PESO_RARIDADE: Record<Rarity, number> = { comum: 55, raro: 28, epico: 13, lendario: 4 };
export const LOJA_RULES = {
  vagas: 4,
  /** Desconto da peça em destaque (sempre rara ou melhor). */
  descontoDestaque: 0.25,
  presenteMin: 10,
  presenteMax: 30,
};

export interface Oferta {
  item: Item;
  preco: number;
  precoCheio: number;
  destaque: boolean;
}

export interface LojaDoDia {
  dia: string;
  ofertas: Oferta[];
  /** Milissegundos até a próxima meia-noite (quando a vitrine renova). */
  renovaEmMs: number;
}

/** Número pseudoaleatório reproduzível a partir de um texto (mulberry32 sobre um hash simples). */
function gerador(semente: string): () => number {
  let h = 1779033703 ^ semente.length;
  for (let i = 0; i < semente.length; i++) {
    h = Math.imul(h ^ semente.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Peças que podem aparecer na loja do dia. */
export const POOL_ROTATIVO = ITEMS.filter((i) => i.unlock.type === 'rotativa');

function sortear(pool: Item[], rnd: () => number): Item | null {
  const total = pool.reduce((s, i) => s + PESO_RARIDADE[i.rarity], 0);
  if (total <= 0) return null;
  let x = rnd() * total;
  for (const i of pool) {
    x -= PESO_RARIDADE[i.rarity];
    if (x < 0) return i;
  }
  return pool[pool.length - 1];
}

export function lojaDoDia(now = new Date(), pool = POOL_ROTATIVO): LojaDoDia {
  const dia = dayKey(now);
  const rnd = gerador(`loja:${dia}`);
  const restantes = [...pool];
  const escolhidas: Item[] = [];
  // Destaque: sempre rara ou melhor.
  const destaque = sortear(restantes.filter((i) => i.rarity !== 'comum'), rnd);
  if (destaque) {
    escolhidas.push(destaque);
    restantes.splice(restantes.indexOf(destaque), 1);
  }
  while (escolhidas.length < LOJA_RULES.vagas && restantes.length) {
    const i = sortear(restantes, rnd);
    if (!i) break;
    escolhidas.push(i);
    restantes.splice(restantes.indexOf(i), 1);
  }
  const ofertas = escolhidas.map((item, idx) => {
    const precoCheio = PRECO_RARIDADE[item.rarity];
    const ehDestaque = idx === 0 && !!destaque;
    const preco = ehDestaque ? Math.round((precoCheio * (1 - LOJA_RULES.descontoDestaque)) / 10) * 10 : precoCheio;
    return { item, preco, precoCheio, destaque: ehDestaque };
  });
  const meiaNoite = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { dia, ofertas, renovaEmMs: meiaNoite.getTime() - now.getTime() };
}

/** Preço de compra hoje: loja fixa, oferta do dia, ou null se a peça não está à venda agora. */
export function precoHoje(itemId: string, now = new Date()): number | null {
  const item = itemById(itemId);
  if (!item) return null;
  if (item.unlock.type === 'loja') return item.unlock.price;
  if (item.unlock.type === 'rotativa') return lojaDoDia(now).ofertas.find((o) => o.item.id === itemId)?.preco ?? null;
  return null;
}

/** Datas (próximos dias) em que a peça volta à vitrine, para avisar o jogador. */
export function proximaVez(itemId: string, now = new Date(), dias = 30): Date | null {
  for (let d = 1; d <= dias; d++) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12);
    if (lojaDoDia(dt).ofertas.some((o) => o.item.id === itemId)) return dt;
  }
  return null;
}

export const chavePresente = (dia: string) => `presente:${dia}`;

/** Moedas do presente do dia (entre o mínimo e o máximo, sorteadas pela data). */
export function valorPresente(dia: string): number {
  const rnd = gerador(`presente:${dia}`);
  const { presenteMin: a, presenteMax: b } = LOJA_RULES;
  return a + Math.floor(rnd() * ((b - a) / 5 + 1)) * 5;
}

export function presenteDisponivel(db: Pick<GameDb, 'ledger'>, now = new Date()): boolean {
  return !hasKey(db.ledger, chavePresente(dayKey(now)));
}

export function formatarRenova(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(min / 60);
  return h > 0 ? `${h} h ${min % 60} min` : `${min} min`;
}
