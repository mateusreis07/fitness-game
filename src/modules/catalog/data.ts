// Catálogo inicial. Na versão com Supabase, isto vem das tabelas items, collections e
// missions e é gerenciado pelo painel administrativo (sem atualizar o app).
import type { BaseModel, Collection, Item, ItemSet, Mission } from '@/types';

export const BASE_MODELS: BaseModel[] = [
  { id: 'base-01', name: 'Base 01' },
  { id: 'base-02', name: 'Base 02' },
  { id: 'base-03', name: 'Base 03' },
];

const ALL = BASE_MODELS.map((b) => b.id);

export const SKIN_TONES = ['#F7D9C4', '#F2C7A5', '#D9A27A', '#B57A52', '#8A5A3C', '#5E3B26'];
export const HAIR_COLORS = ['#3B2E5A', '#7A4A2E', '#1F1A24', '#E8B04A', '#FF8FA3', '#8FE3CF'];

export const COLLECTIONS: Collection[] = [
  { id: 'urban', name: 'Urban', description: 'Básicos de rua para o dia a dia.', color: '#DDF5EE', ink: '#1D7A62' },
  {
    id: 'candy-pop',
    name: 'Candy Pop',
    description: 'Tons de bala e chiclete. Drop limitado.',
    color: '#FFC9D4',
    ink: '#8A2E45',
    endsAt: '2027-01-31T23:59:59Z',
  },
  { id: 'sport-club', name: 'Sport Club', description: 'Clássicos esportivos repaginados.', color: '#E1EDFC', ink: '#1F5BAF' },
  { id: 'future-wave', name: 'Future Wave', description: 'Visores, neon e volumes futuristas.', color: '#EEE6FD', ink: '#6A38CF' },
  { id: 'sunset-run', name: 'Sunset Run', description: 'Laranja de fim de tarde para o treino depois do trabalho.', color: '#FFE6D6', ink: '#A3441C' },
];

const R = { type: 'rotativa' } as const;

export const ITEMS: Item[] = [
  // Urban
  { id: 'urb-moletom-menta', name: 'Moletom Menta', description: 'Moletom oversized com punhos lilás.', slot: 'superior', rarity: 'comum', collectionId: 'urban', color: '#8FE3CF', forma: 'moletom', unlock: { type: 'inicial' }, compatibleBases: ALL },
  { id: 'urb-tee-butter', name: 'Camiseta Manteiga', description: 'Camiseta boxy amarelo-manteiga.', slot: 'superior', rarity: 'comum', collectionId: 'urban', color: '#FFE08A', accent: '#FF8A5C', forma: 'camiseta', unlock: { type: 'inicial' }, compatibleBases: ALL },
  { id: 'urb-cargo-lavanda', name: 'Cargo Lavanda', description: 'Calça cargo de bolsos grandes.', slot: 'inferior', rarity: 'comum', collectionId: 'urban', color: '#C9B8F5', forma: 'cargo', unlock: { type: 'inicial' }, compatibleBases: ALL },
  { id: 'urb-runner-coral', name: 'Runner Coral', description: 'Tênis de solado alto para o primeiro passo.', slot: 'calcado', rarity: 'comum', collectionId: 'urban', color: '#FF8A7A', forma: 'runner', unlock: { type: 'inicial' }, compatibleBases: ALL },
  { id: 'urb-runner-menta', name: 'Runner Menta', description: 'O mesmo solado alto, em menta.', slot: 'calcado', rarity: 'comum', collectionId: 'urban', color: '#8FE3CF', forma: 'runner', unlock: { type: 'inicial' }, compatibleBases: ALL },
  { id: 'urb-sem-acessorio', name: 'Sem acessório', description: 'Visual limpo.', slot: 'acessorio', rarity: 'comum', collectionId: 'urban', color: '#FFFFFF', accessory: 'nenhum', unlock: { type: 'inicial' }, compatibleBases: ALL },
  { id: 'urb-bone-pessego', name: 'Boné Pêssego', description: 'Boné de aba lateral.', slot: 'acessorio', rarity: 'comum', collectionId: 'urban', color: '#FFB38A', accessory: 'bone', unlock: { type: 'inicial' }, compatibleBases: ALL },
  { id: 'urb-cargo-ceu', name: 'Cargo Céu', description: 'Cargo azul-claro com recortes.', slot: 'inferior', rarity: 'raro', collectionId: 'urban', color: '#9CC9FF', forma: 'cargo', unlock: { type: 'loja', price: 180 }, compatibleBases: ALL },
  { id: 'urb-puffer-lilas', name: 'Puffer Lilás', description: 'Jaqueta puffer volumosa.', slot: 'superior', rarity: 'raro', collectionId: 'urban', color: '#B79CF2', forma: 'puffer', unlock: { type: 'loja', price: 240 }, compatibleBases: ALL },

  // Candy Pop
  { id: 'cnd-puffer-algodao', name: 'Puffer Algodão', description: 'Rosa algodão-doce.', slot: 'superior', rarity: 'comum', collectionId: 'candy-pop', color: '#FFC9D4', accent: '#FF5F7E', forma: 'puffer', unlock: { type: 'loja', price: 120 }, compatibleBases: ALL },
  { id: 'cnd-bone-bala', name: 'Boné Bala', description: 'Lilás com botão amarelo.', slot: 'acessorio', rarity: 'raro', collectionId: 'candy-pop', color: '#B79CF2', accent: '#FFD25E', accessory: 'bone', unlock: { type: 'missao', missionId: 'p-primeira' }, compatibleBases: ALL },
  { id: 'cnd-cargo-chiclete', name: 'Cargo Chiclete', description: 'Cargo rosa-chiclete.', slot: 'inferior', rarity: 'epico', collectionId: 'candy-pop', color: '#FF8FA3', forma: 'cargo', unlock: { type: 'missao', missionId: 's-10km' }, compatibleBases: ALL },
  { id: 'cnd-sugar-rush', name: 'Sugar Rush', description: 'O tênis que fecha a coleção.', slot: 'calcado', rarity: 'lendario', collectionId: 'candy-pop', color: '#FFD25E', accent: '#FF5F7E', forma: 'sugar', unlock: { type: 'missao', missionId: 'c-candy-3' }, compatibleBases: ALL },

  // Sport Club
  { id: 'spt-cloud-hopper', name: 'Cloud Hopper', description: 'Amortecimento de nuvem.', slot: 'calcado', rarity: 'raro', collectionId: 'sport-club', color: '#9CC9FF', forma: 'cloud', unlock: { type: 'missao', missionId: 'p-5km' }, compatibleBases: ALL },
  { id: 'spt-corta-vento', name: 'Corta-vento Pêssego', description: 'Leve, com faixa refletiva.', slot: 'superior', rarity: 'epico', collectionId: 'sport-club', color: '#FFB38A', forma: 'corta-vento', unlock: { type: 'missao', missionId: 'p-10km' }, compatibleBases: ALL },
  { id: 'spt-jogger-grafite', name: 'Jogger Grafite', description: 'Jogger escuro de treino.', slot: 'inferior', rarity: 'comum', collectionId: 'sport-club', color: '#4A4160', forma: 'jogger', unlock: { type: 'loja', price: 150 }, compatibleBases: ['base-01', 'base-02'] },

  // Future Wave
  { id: 'fut-oculos-visor', name: 'Óculos Visor', description: 'Visor espelhado em menta.', slot: 'acessorio', rarity: 'epico', collectionId: 'future-wave', color: '#2A2140', accessory: 'oculos', unlock: { type: 'nivel', level: 3 }, compatibleBases: ALL },
  { id: 'fut-neon-butter', name: 'Neon Butter', description: 'Solado translúcido e cabedal neon.', slot: 'calcado', rarity: 'lendario', collectionId: 'future-wave', color: '#FFE08A', accent: '#7A5AE0', forma: 'neon', unlock: { type: 'loja', price: 900 }, compatibleBases: ALL },

  // Peças da loja do dia (aparecem em rodízio; só compráveis nos dias em que estão na vitrine)
  { id: 'urb-tee-lilas', name: 'Camiseta Lilás', description: 'Camiseta boxy lilás com gola menta.', slot: 'superior', rarity: 'comum', collectionId: 'urban', color: '#C9B8F5', accent: '#8FE3CF', forma: 'camiseta', unlock: R, compatibleBases: ALL },
  { id: 'urb-jogger-areia', name: 'Jogger Areia', description: 'Jogger leve cor de areia.', slot: 'inferior', rarity: 'comum', collectionId: 'urban', color: '#E8D8B8', accent: '#B57A52', forma: 'jogger', unlock: R, compatibleBases: ALL },
  { id: 'cnd-tee-menta-bala', name: 'Camiseta Bala de Menta', description: 'Menta com detalhes chiclete.', slot: 'superior', rarity: 'comum', collectionId: 'candy-pop', color: '#8FE3CF', accent: '#FF8FA3', forma: 'camiseta', unlock: R, compatibleBases: ALL },
  { id: 'cnd-runner-chiclete', name: 'Runner Chiclete', description: 'Solado alto rosa com cadarço lilás.', slot: 'calcado', rarity: 'raro', collectionId: 'candy-pop', color: '#FF8FA3', accent: '#B79CF2', forma: 'runner', unlock: R, compatibleBases: ALL },
  { id: 'spt-tee-time', name: 'Camiseta do Time', description: 'Azul-celeste com gola marinho.', slot: 'superior', rarity: 'comum', collectionId: 'sport-club', color: '#9CC9FF', accent: '#1F5BAF', forma: 'camiseta', unlock: R, compatibleBases: ALL },
  { id: 'spt-bone-marinho', name: 'Boné Marinho', description: 'Boné de treino azul-marinho.', slot: 'acessorio', rarity: 'comum', collectionId: 'sport-club', color: '#1F5BAF', accent: '#FFFFFF', accessory: 'bone', unlock: R, compatibleBases: ALL },
  { id: 'spt-runner-pista', name: 'Runner Pista', description: 'Tênis de pista branco e azul.', slot: 'calcado', rarity: 'raro', collectionId: 'sport-club', color: '#F4F7FF', accent: '#1F5BAF', forma: 'runner', unlock: R, compatibleBases: ALL },
  { id: 'fut-puffer-cromo', name: 'Puffer Cromo', description: 'Puffer prateado com reflexo lilás.', slot: 'superior', rarity: 'epico', collectionId: 'future-wave', color: '#C9D1E8', accent: '#7A5AE0', forma: 'puffer', unlock: R, compatibleBases: ALL },
  { id: 'fut-cargo-limao', name: 'Cargo Limão Neon', description: 'Cargo verde-limão com bolsos pretos.', slot: 'inferior', rarity: 'raro', collectionId: 'future-wave', color: '#C8F56A', accent: '#2A2140', forma: 'cargo', unlock: R, compatibleBases: ALL },
  { id: 'fut-moletom-holo', name: 'Moletom Holográfico', description: 'Muda de lilás para menta conforme a luz.', slot: 'superior', rarity: 'lendario', collectionId: 'future-wave', color: '#E6DAFB', accent: '#8FE3CF', forma: 'moletom', unlock: R, compatibleBases: ALL },
  { id: 'sun-corta-vento', name: 'Corta-vento Pôr do Sol', description: 'Degradê laranja com faixa amarela.', slot: 'superior', rarity: 'raro', collectionId: 'sunset-run', color: '#FF8A5C', accent: '#FFD25E', forma: 'corta-vento', unlock: R, compatibleBases: ALL },
  { id: 'sun-jogger-terracota', name: 'Jogger Terracota', description: 'Jogger terracota de tecido leve.', slot: 'inferior', rarity: 'comum', collectionId: 'sunset-run', color: '#C8664A', accent: '#FFB38A', forma: 'jogger', unlock: R, compatibleBases: ALL },
  { id: 'sun-cloud-brasa', name: 'Cloud Brasa', description: 'Amortecimento de nuvem em laranja-brasa.', slot: 'calcado', rarity: 'epico', collectionId: 'sunset-run', color: '#FFB38A', accent: '#FF5F7E', forma: 'cloud', unlock: R, compatibleBases: ALL },
  { id: 'sun-bone-sol', name: 'Boné Sol', description: 'Amarelo-sol com aba coral.', slot: 'acessorio', rarity: 'comum', collectionId: 'sunset-run', color: '#FFD25E', accent: '#FF8A5C', accessory: 'bone', unlock: R, compatibleBases: ALL },
  { id: 'sun-sugar-ouro', name: 'Sugar Dourado', description: 'O tênis mais raro do fim de tarde.', slot: 'calcado', rarity: 'lendario', collectionId: 'sunset-run', color: '#FFC24A', accent: '#A3441C', forma: 'sugar', unlock: R, compatibleBases: ALL },
];

export const SETS: ItemSet[] = [
  {
    id: 'set-doce-de-rua', name: 'Doce de Rua', collectionId: 'candy-pop',
    description: 'O visual completo da Candy Pop.',
    itemIds: ['cnd-puffer-algodao', 'cnd-cargo-chiclete', 'cnd-sugar-rush', 'cnd-bone-bala'],
    reward: { coins: 200, xp: 150 },
  },
  {
    id: 'set-time-da-casa', name: 'Time da Casa', collectionId: 'sport-club',
    description: 'Uniforme de treino do Sport Club.',
    itemIds: ['spt-tee-time', 'spt-jogger-grafite', 'spt-cloud-hopper', 'spt-bone-marinho'],
    reward: { coins: 150, xp: 100 },
  },
  {
    id: 'set-onda-futura', name: 'Onda Futura', collectionId: 'future-wave',
    description: 'Prata, neon e visor espelhado.',
    itemIds: ['fut-puffer-cromo', 'fut-cargo-limao', 'fut-neon-butter', 'fut-oculos-visor'],
    reward: { coins: 300, xp: 200 },
  },
  {
    id: 'set-fim-de-tarde', name: 'Fim de Tarde', collectionId: 'sunset-run',
    description: 'Treino depois do trabalho, em laranja.',
    itemIds: ['sun-corta-vento', 'sun-jogger-terracota', 'sun-cloud-brasa', 'sun-bone-sol'],
    reward: { coins: 150, xp: 100 },
  },
];

export const MISSIONS: Mission[] = [
  { id: 'd-1km', name: 'Caminhe 1 km hoje', type: 'diaria', metric: 'distancia', target: 1000, reward: { coins: 20, xp: 20 } },
  { id: 'd-1ativ', name: 'Complete uma atividade hoje', type: 'diaria', metric: 'atividades', target: 1, reward: { coins: 15 } },
  { id: 's-3ativ', name: '3 atividades na semana', type: 'semanal', metric: 'atividades', target: 3, reward: { coins: 80, xp: 60 } },
  { id: 's-10km', name: 'Acumule 10 km na semana', type: 'semanal', metric: 'distancia', target: 10000, reward: { itemId: 'cnd-cargo-chiclete' } },
  { id: 'p-primeira', name: 'Primeira atividade', type: 'permanente', metric: 'atividades', target: 1, reward: { itemId: 'cnd-bone-bala', xp: 50 } },
  { id: 'p-5km', name: 'Primeiros 5 km', type: 'permanente', metric: 'distancia', target: 5000, reward: { itemId: 'spt-cloud-hopper' } },
  { id: 'p-10km', name: 'Primeiros 10 km', type: 'permanente', metric: 'distancia', target: 10000, reward: { itemId: 'spt-corta-vento', coins: 100 } },
  { id: 'p-50km', name: '50 km acumulados', type: 'permanente', metric: 'distancia', target: 50000, reward: { coins: 300, xp: 300 } },
  { id: 'c-candy-3', name: 'Tenha 3 peças da Candy Pop', type: 'colecao', metric: 'itens_colecao', target: 3, collectionId: 'candy-pop', reward: { itemId: 'cnd-sugar-rush' } },
];

export const STARTER_EQUIPMENT = {
  superior: 'urb-moletom-menta',
  inferior: 'urb-cargo-lavanda',
  calcado: 'urb-runner-coral',
  acessorio: 'urb-bone-pessego',
} as const;

export const itemById = (id: string): Item | undefined => ITEMS.find((i) => i.id === id);
export const collectionById = (id: string): Collection | undefined => COLLECTIONS.find((c) => c.id === id);
export const setById = (id: string): ItemSet | undefined => SETS.find((s) => s.id === id);
export const missionById = (id: string): Mission | undefined => MISSIONS.find((m) => m.id === id);
