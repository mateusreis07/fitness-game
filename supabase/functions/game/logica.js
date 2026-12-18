// GERADO por tools/servidor/build.mjs a partir de src/. Não edite à mão.
// deno-lint-ignore-file

// src/server/data-brasil.ts
var OFFSET_MS = -3 * 36e5;
var Real = globalThis.Date;
var DataBR = class extends Real {
  constructor(...args) {
    if (args.length >= 2) {
      const [y, m, d = 1, h = 0, mi = 0, s = 0, ms = 0] = args;
      super(Real.UTC(y, m, d, h, mi, s, ms) - OFFSET_MS);
    } else if (args.length === 1) {
      const v = args[0];
      super(v instanceof Real ? v.getTime() : v);
    } else {
      super();
    }
  }
  /** Data "deslocada": seus campos UTC são os campos locais de Brasília. */
  local() {
    return new Real(this.getTime() + OFFSET_MS);
  }
  aplicar(l) {
    this.setTime(l.getTime() - OFFSET_MS);
    return this.getTime();
  }
  getFullYear() {
    return this.local().getUTCFullYear();
  }
  getMonth() {
    return this.local().getUTCMonth();
  }
  getDate() {
    return this.local().getUTCDate();
  }
  getDay() {
    return this.local().getUTCDay();
  }
  getHours() {
    return this.local().getUTCHours();
  }
  getMinutes() {
    return this.local().getUTCMinutes();
  }
  getSeconds() {
    return this.local().getUTCSeconds();
  }
  getMilliseconds() {
    return this.local().getUTCMilliseconds();
  }
  getTimezoneOffset() {
    return -OFFSET_MS / 6e4;
  }
  setFullYear(y, m, d) {
    const l = this.local();
    l.setUTCFullYear(y, m ?? l.getUTCMonth(), d ?? l.getUTCDate());
    return this.aplicar(l);
  }
  setMonth(m, d) {
    const l = this.local();
    l.setUTCMonth(m, d ?? l.getUTCDate());
    return this.aplicar(l);
  }
  setDate(d) {
    const l = this.local();
    l.setUTCDate(d);
    return this.aplicar(l);
  }
  setHours(h, mi, s, ms) {
    const l = this.local();
    l.setUTCHours(h, mi ?? l.getUTCMinutes(), s ?? l.getUTCSeconds(), ms ?? l.getUTCMilliseconds());
    return this.aplicar(l);
  }
};

// src/modules/catalog/data.ts
var BASE_MODELS = [
  { id: "base-01", name: "Base 01" },
  { id: "base-02", name: "Base 02" },
  { id: "base-03", name: "Base 03" }
];
var ALL = BASE_MODELS.map((b) => b.id);
var R = { type: "rotativa" };
var ITEMS = [
  // Urban
  { id: "urb-moletom-menta", name: "Moletom Menta", description: "Moletom oversized com punhos lil\xE1s.", slot: "superior", rarity: "comum", collectionId: "urban", color: "#8FE3CF", forma: "moletom", unlock: { type: "inicial" }, compatibleBases: ALL },
  { id: "urb-tee-butter", name: "Camiseta Manteiga", description: "Camiseta boxy amarelo-manteiga.", slot: "superior", rarity: "comum", collectionId: "urban", color: "#FFE08A", accent: "#FF8A5C", forma: "camiseta", unlock: { type: "inicial" }, compatibleBases: ALL },
  { id: "urb-cargo-lavanda", name: "Cargo Lavanda", description: "Cal\xE7a cargo de bolsos grandes.", slot: "inferior", rarity: "comum", collectionId: "urban", color: "#C9B8F5", forma: "cargo", unlock: { type: "inicial" }, compatibleBases: ALL },
  { id: "urb-runner-coral", name: "Runner Coral", description: "T\xEAnis de solado alto para o primeiro passo.", slot: "calcado", rarity: "comum", collectionId: "urban", color: "#FF8A7A", forma: "runner", unlock: { type: "inicial" }, compatibleBases: ALL },
  { id: "urb-runner-menta", name: "Runner Menta", description: "O mesmo solado alto, em menta.", slot: "calcado", rarity: "comum", collectionId: "urban", color: "#8FE3CF", forma: "runner", unlock: { type: "inicial" }, compatibleBases: ALL },
  { id: "urb-sem-acessorio", name: "Sem acess\xF3rio", description: "Visual limpo.", slot: "acessorio", rarity: "comum", collectionId: "urban", color: "#FFFFFF", accessory: "nenhum", unlock: { type: "inicial" }, compatibleBases: ALL },
  { id: "urb-bone-pessego", name: "Bon\xE9 P\xEAssego", description: "Bon\xE9 de aba lateral.", slot: "acessorio", rarity: "comum", collectionId: "urban", color: "#FFB38A", accessory: "bone", unlock: { type: "inicial" }, compatibleBases: ALL },
  { id: "urb-cargo-ceu", name: "Cargo C\xE9u", description: "Cargo azul-claro com recortes.", slot: "inferior", rarity: "raro", collectionId: "urban", color: "#9CC9FF", forma: "cargo", unlock: { type: "loja", price: 180 }, compatibleBases: ALL },
  { id: "urb-puffer-lilas", name: "Puffer Lil\xE1s", description: "Jaqueta puffer volumosa.", slot: "superior", rarity: "raro", collectionId: "urban", color: "#B79CF2", forma: "puffer", unlock: { type: "loja", price: 240 }, compatibleBases: ALL },
  // Candy Pop
  { id: "cnd-puffer-algodao", name: "Puffer Algod\xE3o", description: "Rosa algod\xE3o-doce.", slot: "superior", rarity: "comum", collectionId: "candy-pop", color: "#FFC9D4", accent: "#FF5F7E", forma: "puffer", unlock: { type: "loja", price: 120 }, compatibleBases: ALL },
  { id: "cnd-bone-bala", name: "Bon\xE9 Bala", description: "Lil\xE1s com bot\xE3o amarelo.", slot: "acessorio", rarity: "raro", collectionId: "candy-pop", color: "#B79CF2", accent: "#FFD25E", accessory: "bone", unlock: { type: "missao", missionId: "p-primeira" }, compatibleBases: ALL },
  { id: "cnd-cargo-chiclete", name: "Cargo Chiclete", description: "Cargo rosa-chiclete.", slot: "inferior", rarity: "epico", collectionId: "candy-pop", color: "#FF8FA3", forma: "cargo", unlock: { type: "missao", missionId: "s-10km" }, compatibleBases: ALL },
  { id: "cnd-sugar-rush", name: "Sugar Rush", description: "O t\xEAnis que fecha a cole\xE7\xE3o.", slot: "calcado", rarity: "lendario", collectionId: "candy-pop", color: "#FFD25E", accent: "#FF5F7E", forma: "sugar", unlock: { type: "missao", missionId: "c-candy-3" }, compatibleBases: ALL },
  // Sport Club
  { id: "spt-cloud-hopper", name: "Cloud Hopper", description: "Amortecimento de nuvem.", slot: "calcado", rarity: "raro", collectionId: "sport-club", color: "#9CC9FF", forma: "cloud", unlock: { type: "missao", missionId: "p-5km" }, compatibleBases: ALL },
  { id: "spt-corta-vento", name: "Corta-vento P\xEAssego", description: "Leve, com faixa refletiva.", slot: "superior", rarity: "epico", collectionId: "sport-club", color: "#FFB38A", forma: "corta-vento", unlock: { type: "missao", missionId: "p-10km" }, compatibleBases: ALL },
  { id: "spt-jogger-grafite", name: "Jogger Grafite", description: "Jogger escuro de treino.", slot: "inferior", rarity: "comum", collectionId: "sport-club", color: "#4A4160", forma: "jogger", unlock: { type: "loja", price: 150 }, compatibleBases: ["base-01", "base-02"] },
  // Future Wave
  { id: "fut-oculos-visor", name: "\xD3culos Visor", description: "Visor espelhado em menta.", slot: "acessorio", rarity: "epico", collectionId: "future-wave", color: "#2A2140", accessory: "oculos", unlock: { type: "nivel", level: 3 }, compatibleBases: ALL },
  { id: "fut-neon-butter", name: "Neon Butter", description: "Solado transl\xFAcido e cabedal neon.", slot: "calcado", rarity: "lendario", collectionId: "future-wave", color: "#FFE08A", accent: "#7A5AE0", forma: "neon", unlock: { type: "loja", price: 900 }, compatibleBases: ALL },
  // Peças da loja do dia (aparecem em rodízio; só compráveis nos dias em que estão na vitrine)
  { id: "urb-tee-lilas", name: "Camiseta Lil\xE1s", description: "Camiseta boxy lil\xE1s com gola menta.", slot: "superior", rarity: "comum", collectionId: "urban", color: "#C9B8F5", accent: "#8FE3CF", forma: "camiseta", unlock: R, compatibleBases: ALL },
  { id: "urb-jogger-areia", name: "Jogger Areia", description: "Jogger leve cor de areia.", slot: "inferior", rarity: "comum", collectionId: "urban", color: "#E8D8B8", accent: "#B57A52", forma: "jogger", unlock: R, compatibleBases: ALL },
  { id: "cnd-tee-menta-bala", name: "Camiseta Bala de Menta", description: "Menta com detalhes chiclete.", slot: "superior", rarity: "comum", collectionId: "candy-pop", color: "#8FE3CF", accent: "#FF8FA3", forma: "camiseta", unlock: R, compatibleBases: ALL },
  { id: "cnd-runner-chiclete", name: "Runner Chiclete", description: "Solado alto rosa com cadar\xE7o lil\xE1s.", slot: "calcado", rarity: "raro", collectionId: "candy-pop", color: "#FF8FA3", accent: "#B79CF2", forma: "runner", unlock: R, compatibleBases: ALL },
  { id: "spt-tee-time", name: "Camiseta do Time", description: "Azul-celeste com gola marinho.", slot: "superior", rarity: "comum", collectionId: "sport-club", color: "#9CC9FF", accent: "#1F5BAF", forma: "camiseta", unlock: R, compatibleBases: ALL },
  { id: "spt-bone-marinho", name: "Bon\xE9 Marinho", description: "Bon\xE9 de treino azul-marinho.", slot: "acessorio", rarity: "comum", collectionId: "sport-club", color: "#1F5BAF", accent: "#FFFFFF", accessory: "bone", unlock: R, compatibleBases: ALL },
  { id: "spt-runner-pista", name: "Runner Pista", description: "T\xEAnis de pista branco e azul.", slot: "calcado", rarity: "raro", collectionId: "sport-club", color: "#F4F7FF", accent: "#1F5BAF", forma: "runner", unlock: R, compatibleBases: ALL },
  { id: "fut-puffer-cromo", name: "Puffer Cromo", description: "Puffer prateado com reflexo lil\xE1s.", slot: "superior", rarity: "epico", collectionId: "future-wave", color: "#C9D1E8", accent: "#7A5AE0", forma: "puffer", unlock: R, compatibleBases: ALL },
  { id: "fut-cargo-limao", name: "Cargo Lim\xE3o Neon", description: "Cargo verde-lim\xE3o com bolsos pretos.", slot: "inferior", rarity: "raro", collectionId: "future-wave", color: "#C8F56A", accent: "#2A2140", forma: "cargo", unlock: R, compatibleBases: ALL },
  { id: "fut-moletom-holo", name: "Moletom Hologr\xE1fico", description: "Muda de lil\xE1s para menta conforme a luz.", slot: "superior", rarity: "lendario", collectionId: "future-wave", color: "#E6DAFB", accent: "#8FE3CF", forma: "moletom", unlock: R, compatibleBases: ALL },
  { id: "sun-corta-vento", name: "Corta-vento P\xF4r do Sol", description: "Degrad\xEA laranja com faixa amarela.", slot: "superior", rarity: "raro", collectionId: "sunset-run", color: "#FF8A5C", accent: "#FFD25E", forma: "corta-vento", unlock: R, compatibleBases: ALL },
  { id: "sun-jogger-terracota", name: "Jogger Terracota", description: "Jogger terracota de tecido leve.", slot: "inferior", rarity: "comum", collectionId: "sunset-run", color: "#C8664A", accent: "#FFB38A", forma: "jogger", unlock: R, compatibleBases: ALL },
  { id: "sun-cloud-brasa", name: "Cloud Brasa", description: "Amortecimento de nuvem em laranja-brasa.", slot: "calcado", rarity: "epico", collectionId: "sunset-run", color: "#FFB38A", accent: "#FF5F7E", forma: "cloud", unlock: R, compatibleBases: ALL },
  { id: "sun-bone-sol", name: "Bon\xE9 Sol", description: "Amarelo-sol com aba coral.", slot: "acessorio", rarity: "comum", collectionId: "sunset-run", color: "#FFD25E", accent: "#FF8A5C", accessory: "bone", unlock: R, compatibleBases: ALL },
  { id: "sun-sugar-ouro", name: "Sugar Dourado", description: "O t\xEAnis mais raro do fim de tarde.", slot: "calcado", rarity: "lendario", collectionId: "sunset-run", color: "#FFC24A", accent: "#A3441C", forma: "sugar", unlock: R, compatibleBases: ALL }
];
var SETS = [
  {
    id: "set-doce-de-rua",
    name: "Doce de Rua",
    collectionId: "candy-pop",
    description: "O visual completo da Candy Pop.",
    itemIds: ["cnd-puffer-algodao", "cnd-cargo-chiclete", "cnd-sugar-rush", "cnd-bone-bala"],
    reward: { coins: 200, xp: 150 }
  },
  {
    id: "set-time-da-casa",
    name: "Time da Casa",
    collectionId: "sport-club",
    description: "Uniforme de treino do Sport Club.",
    itemIds: ["spt-tee-time", "spt-jogger-grafite", "spt-cloud-hopper", "spt-bone-marinho"],
    reward: { coins: 150, xp: 100 }
  },
  {
    id: "set-onda-futura",
    name: "Onda Futura",
    collectionId: "future-wave",
    description: "Prata, neon e visor espelhado.",
    itemIds: ["fut-puffer-cromo", "fut-cargo-limao", "fut-neon-butter", "fut-oculos-visor"],
    reward: { coins: 300, xp: 200 }
  },
  {
    id: "set-fim-de-tarde",
    name: "Fim de Tarde",
    collectionId: "sunset-run",
    description: "Treino depois do trabalho, em laranja.",
    itemIds: ["sun-corta-vento", "sun-jogger-terracota", "sun-cloud-brasa", "sun-bone-sol"],
    reward: { coins: 150, xp: 100 }
  }
];
var MISSIONS = [
  { id: "d-1km", name: "Caminhe 1 km hoje", type: "diaria", metric: "distancia", target: 1e3, reward: { coins: 20, xp: 20 } },
  { id: "d-1ativ", name: "Complete uma atividade hoje", type: "diaria", metric: "atividades", target: 1, reward: { coins: 15 } },
  { id: "s-3ativ", name: "3 atividades na semana", type: "semanal", metric: "atividades", target: 3, reward: { coins: 80, xp: 60 } },
  { id: "s-10km", name: "Acumule 10 km na semana", type: "semanal", metric: "distancia", target: 1e4, reward: { itemId: "cnd-cargo-chiclete" } },
  { id: "p-primeira", name: "Primeira atividade", type: "permanente", metric: "atividades", target: 1, reward: { itemId: "cnd-bone-bala", xp: 50 } },
  { id: "p-5km", name: "Primeiros 5 km", type: "permanente", metric: "distancia", target: 5e3, reward: { itemId: "spt-cloud-hopper" } },
  { id: "p-10km", name: "Primeiros 10 km", type: "permanente", metric: "distancia", target: 1e4, reward: { itemId: "spt-corta-vento", coins: 100 } },
  { id: "p-50km", name: "50 km acumulados", type: "permanente", metric: "distancia", target: 5e4, reward: { coins: 300, xp: 300 } },
  { id: "c-candy-3", name: "Tenha 3 pe\xE7as da Candy Pop", type: "colecao", metric: "itens_colecao", target: 3, collectionId: "candy-pop", reward: { itemId: "cnd-sugar-rush" } }
];
var STARTER_EQUIPMENT = {
  superior: "urb-moletom-menta",
  inferior: "urb-cargo-lavanda",
  calcado: "urb-runner-coral",
  acessorio: "urb-bone-pessego"
};
var itemById = (id) => ITEMS.find((i) => i.id === id);

// src/modules/avatar/equip.ts
function checkEquip(db, baseId, slot, itemId) {
  const item = itemById(itemId);
  if (!item) return "nao_encontrado";
  if (item.slot !== slot) return "slot_errado";
  if (!db.inventory.some((u) => u.itemId === itemId)) return "nao_possui";
  if (!item.compatibleBases.includes(baseId)) return "incompativel";
  return null;
}
function validateAppearance(db, a) {
  for (const slot of Object.keys(a.equipped)) {
    const err = checkEquip(db, a.baseId, slot, a.equipped[slot]);
    if (err) return err;
  }
  return null;
}
function lookFromAppearance(a) {
  const top = itemById(a.equipped.superior);
  const bottom = itemById(a.equipped.inferior);
  const shoe = itemById(a.equipped.calcado);
  const acc = itemById(a.equipped.acessorio);
  return {
    jacket: top?.color ?? "#8FE3CF",
    pants: bottom?.color ?? "#C9B8F5",
    shoe: shoe?.color ?? "#FF8A7A",
    accent: top?.accent ?? "#7A5AE0",
    accessory: acc?.accessory ?? "nenhum",
    cap: acc?.color ?? "#FFB38A",
    topForma: top?.forma ?? "corta-vento",
    bottomForma: bottom?.forma ?? "cargo",
    shoeForma: shoe?.forma ?? "runner",
    shoeAccent: shoe?.accent ?? "#7A5AE0"
  };
}

// src/utils/id.ts
var uid = () => DataBR.now().toString(36) + Math.random().toString(36).slice(2, 10);

// src/modules/economy/ledger.ts
var balance = (ledger, kind) => ledger.reduce((sum, e) => e.kind === kind ? sum + e.amount : sum, 0);
var hasKey = (ledger, key) => ledger.some((e) => e.idempotencyKey === key);
function post(ledger, entry, now) {
  if (entry.amount === 0 || hasKey(ledger, entry.idempotencyKey)) return ledger;
  return [...ledger, { ...entry, id: uid(), createdAt: now.toISOString() }];
}

// src/utils/dates.ts
var pad = (n) => String(n).padStart(2, "0");
var dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function weekKey(d) {
  const monday = new DataBR(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - dow);
  return `S${dayKey(monday)}`;
}

// src/modules/activities/validation.ts
var VALIDATION_RULES = {
  speedKmh: {
    caminhada: { min: 1.5, max: 9 },
    corrida: { min: 4.5, max: 22 }
  },
  minDistanceM: 100,
  maxDurationS: 6 * 3600,
  /** Folga para pequenas imprecisões de GPS antes de rejeitar por velocidade. */
  tolerance: 0.1,
  /** Atividades com GPS: mínimo de leituras boas e proporção máxima de saltos impossíveis. */
  gpsMinPoints: 10,
  gpsMaxJumpRatio: 0.15,
  /** O app lê o GPS a cada 2 s; menos de 1 leitura boa por minuto não confirma o trajeto. */
  gpsMinPointsPerMin: 1,
  /** O app só aceita leituras com precisão até 25 m; média pior que isso indica dados forjados. */
  gpsMaxAvgAccuracyM: 30,
  /** A duração em movimento não pode passar do tempo entre início e fim (folga de 1 min). */
  elapsedToleranceS: 60,
  /** Limites por conta e por dia (soma das atividades aprovadas). */
  maxKmPerDay: 80,
  maxActivitiesPerDay: 15
};
var ORIGENS_RELOGIO = {
  "com.garmin.android.apps.connectmobile": "Garmin Connect",
  "com.sec.android.app.shealth": "Samsung Health",
  "com.google.android.apps.fitness": "Google Fit",
  "com.fitbit.FitbitMobile": "Fitbit",
  "com.strava": "Strava",
  "com.yf.smart.coros.dist": "COROS",
  "fi.polar.polarflow": "Polar Flow",
  "com.huami.watch.hmwatchmanager": "Zepp (Amazfit)",
  "com.xiaomi.wearable": "Mi Fitness",
  "com.mi.health": "Mi Fitness",
  "com.huawei.health": "Huawei Sa\xFAde",
  "com.stt.android.suunto": "Suunto",
  "com.withings.wiscale2": "Withings"
};
function validateActivity(input, history) {
  const r = VALIDATION_RULES;
  if (!Number.isFinite(input.distanceM) || !Number.isFinite(input.durationS) || input.durationS <= 0) {
    return { ok: false, reason: "Dados da atividade inv\xE1lidos." };
  }
  if (input.distanceM < r.minDistanceM) {
    return { ok: false, reason: `Dist\xE2ncia m\xEDnima de ${r.minDistanceM} m n\xE3o atingida.` };
  }
  if (input.durationS > r.maxDurationS) {
    return { ok: false, reason: "Dura\xE7\xE3o acima do limite de 6 horas." };
  }
  const start = new DataBR(input.startedAt).getTime();
  const end = new DataBR(input.finishedAt).getTime();
  if (!(end >= start) || input.durationS > (end - start) / 1e3 + r.elapsedToleranceS) {
    return { ok: false, reason: "Dura\xE7\xE3o maior que o tempo entre o in\xEDcio e o fim." };
  }
  if (input.source === "gps") {
    const g = input.gps;
    if (!g || g.points < r.gpsMinPoints) {
      return { ok: false, reason: "Sinal de GPS insuficiente para confirmar o trajeto." };
    }
    if (g.jumps / g.points > r.gpsMaxJumpRatio) {
      return { ok: false, reason: "Trajeto com saltos de GPS demais." };
    }
    if (g.points < input.durationS / 60 * r.gpsMinPointsPerMin) {
      return { ok: false, reason: "Poucas leituras de GPS para a dura\xE7\xE3o da atividade." };
    }
    if (!(g.avgAccuracyM >= 0) || g.avgAccuracyM > r.gpsMaxAvgAccuracyM) {
      return { ok: false, reason: "Precis\xE3o do GPS incompat\xEDvel com o trajeto." };
    }
    if (g.origem != null && !Object.hasOwn(ORIGENS_RELOGIO, g.origem)) {
      return { ok: false, reason: "Treino importado de um app de rel\xF3gio n\xE3o aceito." };
    }
  }
  const kmh = input.distanceM / 1e3 / (input.durationS / 3600);
  const lim = r.speedKmh[input.type];
  if (kmh > lim.max * (1 + r.tolerance)) {
    return { ok: false, reason: `Velocidade m\xE9dia de ${kmh.toFixed(1).replace(".", ",")} km/h incompat\xEDvel com ${input.type}.` };
  }
  if (kmh < lim.min * (1 - r.tolerance)) {
    return { ok: false, reason: `Velocidade m\xE9dia de ${kmh.toFixed(1).replace(".", ",")} km/h baixa demais para ${input.type}.` };
  }
  const aprovadas2 = history.filter((a) => a.status === "aprovada");
  const overlap = aprovadas2.some((a) => {
    const s = new DataBR(a.startedAt).getTime();
    const e = new DataBR(a.finishedAt).getTime();
    return start < e && s < end;
  });
  if (overlap) return { ok: false, reason: "Sobrep\xF5e outra atividade j\xE1 registrada." };
  const dia = dayKey(new DataBR(input.finishedAt));
  const doDia = aprovadas2.filter((a) => dayKey(new DataBR(a.finishedAt)) === dia);
  if (doDia.length >= r.maxActivitiesPerDay) {
    return { ok: false, reason: `Limite de ${r.maxActivitiesPerDay} atividades por dia atingido.` };
  }
  const kmDia = doDia.reduce((t, a) => t + a.distanceM, input.distanceM) / 1e3;
  if (kmDia > r.maxKmPerDay) {
    return { ok: false, reason: `Limite de ${r.maxKmPerDay} km por dia ultrapassado.` };
  }
  return { ok: true };
}

// src/modules/habits/habits.ts
var DEFAULT_GOAL = { metric: "dias", target: 3 };
var GOAL_OPTIONS = {
  dias: [2, 3, 4, 5, 6],
  km: [5, 10, 15, 20, 30]
};
var MARCOS_OFENSIVA = [
  { dias: 3, coins: 30, xp: 20 },
  { dias: 7, coins: 80, xp: 50 },
  { dias: 14, coins: 150, xp: 100 },
  { dias: 30, coins: 300, xp: 200 }
];
function goalReward(g) {
  return g.metric === "dias" ? { coins: 20 * g.target, xp: 15 * g.target } : { coins: 8 * g.target, xp: 6 * g.target };
}
function isValidGoal(g) {
  return GOAL_OPTIONS[g.metric]?.includes(g.target) ?? false;
}
var aprovadas = (activities) => activities.filter((a) => a.status === "aprovada");
function diaAnterior(d) {
  return new DataBR(d.getFullYear(), d.getMonth(), d.getDate() - 1);
}
function ofensiva(activities, now = new DataBR()) {
  const dias = new Set(aprovadas(activities).map((a) => dayKey(new DataBR(a.finishedAt))));
  const hojeFeito = dias.has(dayKey(now));
  let cursor = hojeFeito ? now : diaAnterior(now);
  let atual = 0;
  let inicio = null;
  while (dias.has(dayKey(cursor))) {
    atual += 1;
    inicio = dayKey(cursor);
    cursor = diaAnterior(cursor);
  }
  let recorde = 0;
  for (const k of dias) {
    const [y, m, d] = k.split("-").map(Number);
    if (dias.has(dayKey(new DataBR(y, m - 1, d - 1)))) continue;
    let n = 0;
    let c = new DataBR(y, m - 1, d);
    while (dias.has(dayKey(c))) {
      n += 1;
      c = new DataBR(c.getFullYear(), c.getMonth(), c.getDate() + 1);
    }
    recorde = Math.max(recorde, n);
  }
  const proximoMarco = MARCOS_OFENSIVA.find((mk) => mk.dias > atual)?.dias ?? null;
  return { atual, recorde, hojeFeito, emRisco: !hojeFeito && atual > 0, inicio, proximoMarco };
}
function metaSemanal(db, now = new DataBR()) {
  const goal = db.weeklyGoal ?? DEFAULT_GOAL;
  const wk = weekKey(now);
  const daSemana = aprovadas(db.activities).filter((a) => weekKey(new DataBR(a.finishedAt)) === wk);
  const progress = goal.metric === "dias" ? new Set(daSemana.map((a) => dayKey(new DataBR(a.finishedAt)))).size : daSemana.reduce((s, a) => s + a.distanceM, 0) / 1e3;
  const claimed = db.claims.some((c) => c.missionId === "meta-semanal" && c.periodKey === wk);
  return { goal, progress, ratio: Math.min(1, progress / goal.target), done: progress >= goal.target, claimed, reward: goalReward(goal) };
}
function descreverMeta(g) {
  return g.metric === "dias" ? `${g.target} dias ativos na semana` : `${g.target} km na semana`;
}
function premiar(db, id, periodKey2, reward, now) {
  const key = `${id}:${periodKey2}`;
  let ledger = post(db.ledger, { kind: "xp", amount: reward.xp, source: "missao", sourceId: id, idempotencyKey: `${key}:xp` }, now);
  ledger = post(ledger, { kind: "moedas", amount: reward.coins, source: "missao", sourceId: id, idempotencyKey: `${key}:moedas` }, now);
  return { ...db, ledger, claims: [...db.claims, { missionId: id, periodKey: periodKey2, idempotencyKey: key, claimedAt: now.toISOString() }] };
}
function settleHabits(db, now, completed) {
  const of = ofensiva(db.activities, now);
  if (of.inicio) {
    for (const mk of MARCOS_OFENSIVA) {
      if (mk.dias > of.atual) break;
      const id = `ofensiva-${mk.dias}`;
      if (db.claims.some((c) => c.missionId === id && c.periodKey === of.inicio)) continue;
      db = premiar(db, id, of.inicio, mk, now);
      completed.push({ id, name: `Ofensiva de ${mk.dias} dias`, type: "permanente", metric: "atividades", target: mk.dias, reward: mk });
    }
  }
  const meta = metaSemanal(db, now);
  if (meta.done && !meta.claimed) {
    db = premiar(db, "meta-semanal", weekKey(now), meta.reward, now);
    completed.push({ id: "meta-semanal", name: `Meta da semana: ${descreverMeta(meta.goal)}`, type: "semanal", metric: "atividades", target: meta.goal.target, reward: meta.reward });
  }
  return db;
}

// src/modules/missions/progress.ts
function periodKey(m, now) {
  if (m.type === "diaria") return dayKey(now);
  if (m.type === "semanal") return weekKey(now);
  return "sempre";
}
function inPeriod(m, iso2, now) {
  const d = new DataBR(iso2);
  if (m.type === "diaria") return dayKey(d) === dayKey(now);
  if (m.type === "semanal") return weekKey(d) === weekKey(now);
  return true;
}
function missionProgress(m, activities, inventory, now) {
  if (m.metric === "itens_colecao") {
    const ids = new Set(inventory.map((u) => u.itemId));
    return ITEMS.filter((i) => i.collectionId === m.collectionId && ids.has(i.id)).length;
  }
  const valid = activities.filter((a) => a.status === "aprovada" && inPeriod(m, a.finishedAt, now));
  if (m.metric === "atividades") return valid.length;
  return valid.reduce((s, a) => s + a.distanceM, 0);
}

// src/modules/progression/levels.ts
var XP_BASE = 200;
var XP_STEP = 100;
var xpToNext = (level) => XP_BASE + (level - 1) * XP_STEP;
function levelFromXp(totalXp) {
  let level = 1;
  let rest = Math.max(0, Math.floor(totalXp));
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level += 1;
  }
  return { level, current: rest, needed: xpToNext(level), total: Math.max(0, Math.floor(totalXp)) };
}

// src/modules/sets/sets.ts
var claimIdConjunto = (setId) => `conjunto-${setId}`;
var PERIODO = "sempre";
function conjuntos(inventory, claims) {
  const owned = new Set(inventory.map((u) => u.itemId));
  return SETS.map((set) => {
    const itens = set.itemIds.map((id) => itemById(id)).filter((i) => !!i).map((item) => ({ item, tem: owned.has(item.id) }));
    const tem = itens.filter((i) => i.tem).length;
    return {
      set,
      itens,
      tem,
      completo: tem === itens.length,
      recebido: claims.some((c) => c.missionId === claimIdConjunto(set.id))
    };
  });
}
function settleSets(db, now, completed) {
  for (const v of conjuntos(db.inventory, db.claims)) {
    if (!v.completo || v.recebido) continue;
    const id = claimIdConjunto(v.set.id);
    const key = `${id}:${PERIODO}`;
    let ledger = db.ledger;
    if (v.set.reward.xp) ledger = post(ledger, { kind: "xp", amount: v.set.reward.xp, source: "missao", sourceId: id, idempotencyKey: `${key}:xp` }, now);
    if (v.set.reward.coins) ledger = post(ledger, { kind: "moedas", amount: v.set.reward.coins, source: "missao", sourceId: id, idempotencyKey: `${key}:moedas` }, now);
    db = { ...db, ledger, claims: [...db.claims, { missionId: id, periodKey: PERIODO, idempotencyKey: key, claimedAt: now.toISOString() }] };
    completed.push({ id, name: `Conjunto ${v.set.name} completo`, type: "colecao", metric: "itens_colecao", target: v.itens.length, collectionId: v.set.collectionId, reward: v.set.reward });
  }
  return db;
}

// src/modules/shop/shop.ts
var PRECO_RARIDADE = { comum: 120, raro: 240, epico: 450, lendario: 900 };
var PESO_RARIDADE = { comum: 55, raro: 28, epico: 13, lendario: 4 };
var LOJA_RULES = {
  vagas: 4,
  /** Desconto da peça em destaque (sempre rara ou melhor). */
  descontoDestaque: 0.25,
  presenteMin: 10,
  presenteMax: 30
};
function gerador(semente) {
  let h = 1779033703 ^ semente.length;
  for (let i = 0; i < semente.length; i++) {
    h = Math.imul(h ^ semente.charCodeAt(i), 3432918353);
    h = h << 13 | h >>> 19;
  }
  let a = h >>> 0;
  return () => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var POOL_ROTATIVO = ITEMS.filter((i) => i.unlock.type === "rotativa");
function sortear(pool, rnd) {
  const total = pool.reduce((s, i) => s + PESO_RARIDADE[i.rarity], 0);
  if (total <= 0) return null;
  let x = rnd() * total;
  for (const i of pool) {
    x -= PESO_RARIDADE[i.rarity];
    if (x < 0) return i;
  }
  return pool[pool.length - 1];
}
function lojaDoDia(now = new DataBR(), pool = POOL_ROTATIVO) {
  const dia = dayKey(now);
  const rnd = gerador(`loja:${dia}`);
  const restantes = [...pool];
  const escolhidas = [];
  const destaque = sortear(restantes.filter((i) => i.rarity !== "comum"), rnd);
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
    const preco = ehDestaque ? Math.round(precoCheio * (1 - LOJA_RULES.descontoDestaque) / 10) * 10 : precoCheio;
    return { item, preco, precoCheio, destaque: ehDestaque };
  });
  const meiaNoite = new DataBR(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { dia, ofertas, renovaEmMs: meiaNoite.getTime() - now.getTime() };
}
function precoHoje(itemId, now = new DataBR()) {
  const item = itemById(itemId);
  if (!item) return null;
  if (item.unlock.type === "loja") return item.unlock.price;
  if (item.unlock.type === "rotativa") return lojaDoDia(now).ofertas.find((o) => o.item.id === itemId)?.preco ?? null;
  return null;
}
var chavePresente = (dia) => `presente:${dia}`;
function valorPresente(dia) {
  const rnd = gerador(`presente:${dia}`);
  const { presenteMin: a, presenteMax: b } = LOJA_RULES;
  return a + Math.floor(rnd() * ((b - a) / 5 + 1)) * 5;
}
function presenteDisponivel(db, now = new DataBR()) {
  return !hasKey(db.ledger, chavePresente(dayKey(now)));
}

// src/modules/economy/rewards.ts
var REWARD_RULES = {
  xpPerKm: 100,
  coinsPerKm: 30,
  completionXp: 20,
  /** Acima disso no mesmo dia a atividade conta para missões, mas não rende XP/moedas. */
  dailyRewardedKmCap: 15
};
var owns = (db, itemId) => db.inventory.some((u) => u.itemId === itemId);
function grantItem(db, itemId, acquisition, now, out) {
  const item = itemById(itemId);
  if (!item || owns(db, itemId)) return db;
  out.push(item);
  return { ...db, inventory: [...db.inventory, { itemId, acquisition, acquiredAt: now.toISOString() }] };
}
function settleProgress(db, now, completed, unlocked) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const m of MISSIONS) {
      const pk = periodKey(m, now);
      if (db.claims.some((c) => c.missionId === m.id && c.periodKey === pk)) continue;
      if (missionProgress(m, db.activities, db.inventory, now) < m.target) continue;
      const key = `missao:${m.id}:${pk}`;
      let ledger = db.ledger;
      if (m.reward.xp) ledger = post(ledger, { kind: "xp", amount: m.reward.xp, source: "missao", sourceId: m.id, idempotencyKey: `${key}:xp` }, now);
      if (m.reward.coins) ledger = post(ledger, { kind: "moedas", amount: m.reward.coins, source: "missao", sourceId: m.id, idempotencyKey: `${key}:moedas` }, now);
      db = { ...db, ledger, claims: [...db.claims, { missionId: m.id, periodKey: pk, idempotencyKey: key, claimedAt: now.toISOString() }] };
      if (m.reward.itemId) db = grantItem(db, m.reward.itemId, "missao", now, unlocked);
      completed.push(m);
      changed = true;
    }
    const antes = completed.length;
    db = settleHabits(db, now, completed);
    db = settleSets(db, now, completed);
    if (completed.length > antes) changed = true;
    const level = levelFromXp(balance(db.ledger, "xp")).level;
    for (const it of ITEMS) {
      if (it.unlock.type === "nivel" && it.unlock.level <= level && !owns(db, it.id)) {
        db = grantItem(db, it.id, "nivel", now, unlocked);
        changed = true;
      }
    }
  }
  return db;
}
function processActivity(db, input, now = new DataBR()) {
  const levelBefore = levelFromXp(balance(db.ledger, "xp")).level;
  const existing = db.activities.find((a) => a.clientId === input.clientId);
  if (existing) {
    return {
      db,
      result: { activity: existing, duplicate: true, xpGained: 0, coinsGained: 0, levelBefore, levelAfter: levelBefore, completedMissions: [], unlockedItems: [], cappedKm: 0 }
    };
  }
  const check = validateActivity(input, db.activities);
  const base = { ...input, id: uid(), status: check.ok ? "aprovada" : "rejeitada", reason: check.reason, xp: 0, coins: 0, createdAt: now.toISOString() };
  if (!check.ok) {
    return {
      db: { ...db, activities: [base, ...db.activities] },
      result: { activity: base, duplicate: false, xpGained: 0, coinsGained: 0, levelBefore, levelAfter: levelBefore, completedMissions: [], unlockedItems: [], cappedKm: 0 }
    };
  }
  const today = dayKey(new DataBR(input.finishedAt));
  const rewardedToday = db.activities.filter((a) => a.status === "aprovada" && dayKey(new DataBR(a.finishedAt)) === today && a.xp > 0).reduce((s, a) => s + a.distanceM / 1e3, 0);
  const km2 = input.distanceM / 1e3;
  const rewardableKm = Math.max(0, Math.min(km2, REWARD_RULES.dailyRewardedKmCap - rewardedToday));
  const xp = rewardableKm > 0 ? Math.round(rewardableKm * REWARD_RULES.xpPerKm) + REWARD_RULES.completionXp : 0;
  const coins = Math.round(rewardableKm * REWARD_RULES.coinsPerKm);
  const activity = { ...base, xp, coins };
  const key = `atividade:${activity.clientId}`;
  let ledger = post(db.ledger, { kind: "xp", amount: xp, source: "atividade", sourceId: activity.id, idempotencyKey: `${key}:xp` }, now);
  ledger = post(ledger, { kind: "moedas", amount: coins, source: "atividade", sourceId: activity.id, idempotencyKey: `${key}:moedas` }, now);
  let next = { ...db, ledger, activities: [activity, ...db.activities] };
  const completed = [];
  const unlocked = [];
  next = settleProgress(next, now, completed, unlocked);
  const xpGained = balance(next.ledger, "xp") - balance(db.ledger, "xp");
  const coinsGained = balance(next.ledger, "moedas") - balance(db.ledger, "moedas");
  return {
    db: next,
    result: {
      activity,
      duplicate: false,
      xpGained,
      coinsGained,
      levelBefore,
      levelAfter: levelFromXp(balance(next.ledger, "xp")).level,
      completedMissions: completed,
      unlockedItems: unlocked,
      cappedKm: Math.max(0, km2 - rewardableKm)
    }
  };
}
function purchaseItem(db, itemId, now = new DataBR()) {
  const fail = (error) => ({ db, error, unlocked: [], completed: [] });
  const item = itemById(itemId);
  if (!item) return fail("nao_encontrado");
  if (item.unlock.type !== "loja" && item.unlock.type !== "rotativa") return fail("nao_vendido");
  if (owns(db, itemId)) return fail("ja_possui");
  const price = precoHoje(itemId, now);
  if (price == null) return fail("fora_da_loja");
  if (balance(db.ledger, "moedas") < price) return fail("saldo_insuficiente");
  const unlocked = [];
  let next = {
    ...db,
    ledger: post(db.ledger, { kind: "moedas", amount: -price, source: "compra", sourceId: itemId, idempotencyKey: `compra:${itemId}` }, now)
  };
  next = grantItem(next, itemId, "loja", now, unlocked);
  const completed = [];
  next = settleProgress(next, now, completed, unlocked);
  return { db: next, unlocked, completed };
}
function claimDailyGift(db, now = new DataBR()) {
  if (!presenteDisponivel(db, now)) return { db, amount: 0, error: "ja_recebido" };
  const dia = dayKey(now);
  const amount = valorPresente(dia);
  const ledger = post(db.ledger, { kind: "moedas", amount, source: "presente", sourceId: dia, idempotencyKey: chavePresente(dia) }, now);
  return { db: { ...db, ledger }, amount };
}

// src/modules/profile/validation.ts
var USERNAME_RULES = { min: 3, max: 20, pattern: /^[a-z0-9._]+$/ };
var RESERVED = ["admin", "suporte", "moderacao", "oficial"];
function normalizeUsername(raw) {
  return raw.trim().toLowerCase().replace(/^@/, "");
}
function usernameError(raw) {
  const u = normalizeUsername(raw);
  if (u.length < USERNAME_RULES.min) return `Use pelo menos ${USERNAME_RULES.min} caracteres.`;
  if (u.length > USERNAME_RULES.max) return `Use no m\xE1ximo ${USERNAME_RULES.max} caracteres.`;
  if (!USERNAME_RULES.pattern.test(u)) return "Use s\xF3 letras min\xFAsculas, n\xFAmeros, ponto e sublinhado.";
  if (/^[._]|[._]$/.test(u)) return "N\xE3o comece nem termine com ponto ou sublinhado.";
  if (RESERVED.includes(u)) return "Este nome \xE9 reservado.";
  return null;
}
function displayNameError(raw) {
  const n = raw.trim();
  if (n.length < 1) return "Diga como quer ser chamado.";
  if (n.length > 30) return "Use no m\xE1ximo 30 caracteres.";
  return null;
}

// src/services/backend/ops.ts
function lookAtual(db) {
  const look = lookFromAppearance(db.avatar);
  return { base: db.avatar.baseId, jacket: look.jacket, pants: look.pants, shoe: look.shoe, accent: look.accent, hair: db.avatar.hair, accessory: look.accessory };
}
var km = (m) => (m / 1e3).toFixed(2).replace(".", ",");
function duracao(s) {
  const min = Math.max(1, Math.round(s / 60));
  return min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min` : `${min} min`;
}
function storyDaAtividade(db, r, now) {
  const a = r.activity;
  const verbo = a.type === "corrida" ? "Corri" : "Caminhei";
  const extras = [
    r.levelAfter > r.levelBefore ? `Subi para o n\xEDvel ${r.levelAfter}!` : "",
    r.unlockedItems.length ? `Desbloqueei ${r.unlockedItems.map((i) => i.name).join(", ")}.` : ""
  ].filter(Boolean);
  return {
    id: uid(),
    author: db.profile.username,
    authorLevel: r.levelAfter,
    createdAt: now.toISOString(),
    text: [`${verbo} ${km(a.distanceM)} km em ${duracao(a.durationS)}.`, ...extras].join(" "),
    tag: `${a.type === "corrida" ? "Corrida" : "Caminhada"} \xB7 ${km(a.distanceM)} km`,
    kind: "atividade",
    look: lookAtual(db),
    likes: 0,
    comments: 0
  };
}
function checkProfile(p) {
  const error = usernameError(p.username) ?? displayNameError(p.displayName) ?? (p.bio.length > 120 ? "Bio com no m\xE1ximo 120 caracteres." : null);
  if (error) return { error };
  return { profile: { ...p, username: normalizeUsername(p.username), displayName: p.displayName.trim(), bio: p.bio.trim() } };
}
var ops = {
  completeOnboarding(db, input, avatar, now = new DataBR()) {
    const { profile, error } = checkProfile(input);
    if (!profile) return { db, error };
    const at = now.toISOString();
    const missing = ITEMS.filter((i) => i.unlock.type === "inicial" && !db.inventory.some((u) => u.itemId === i.id));
    db = { ...db, inventory: [...db.inventory, ...missing.map((i) => ({ itemId: i.id, acquisition: "inicial", acquiredAt: at }))] };
    if (validateAppearance(db, avatar)) return { db, error: "H\xE1 uma pe\xE7a que n\xE3o serve neste modelo-base." };
    return { db: { ...db, avatar, profile: { ...db.profile, ...profile, onboardedAt: db.profile.onboardedAt ?? at } } };
  },
  updateProfile(db, input) {
    const { profile, error } = checkProfile(input);
    if (!profile) return { db, error };
    return { db: { ...db, profile: { ...db.profile, ...profile } } };
  },
  saveAvatar(db, a) {
    const error = validateAppearance(db, a);
    if (error) return { db, error };
    return { db: { ...db, avatar: a } };
  },
  submitActivity(db, input, now = new DataBR()) {
    const out = processActivity(db, input, now);
    const r = out.result;
    if (!input.compartilhar || r.duplicate || r.activity.status !== "aprovada") return out;
    return { ...out, db: { ...out.db, posts: [storyDaAtividade(out.db, r, now), ...out.db.posts] } };
  },
  buyItem(db, itemId, now = new DataBR()) {
    return purchaseItem(db, itemId, now);
  },
  claimDailyGift(db, now = new DataBR()) {
    return claimDailyGift(db, now);
  },
  toggleLike(db, postId) {
    const liked = db.likedPostIds.includes(postId);
    return {
      db: {
        ...db,
        likedPostIds: liked ? db.likedPostIds.filter((id) => id !== postId) : [...db.likedPostIds, postId],
        posts: db.posts.map((p) => p.id === postId ? { ...p, likes: p.likes + (liked ? -1 : 1) } : p)
      }
    };
  },
  publishLook(db, text, now = new DataBR()) {
    const t = text.trim().slice(0, 280);
    if (!t) return { db, error: "Escreva algo para publicar." };
    return {
      db: {
        ...db,
        posts: [
          {
            id: uid(),
            author: db.profile.username,
            authorLevel: levelFromXp(balance(db.ledger, "xp")).level,
            createdAt: now.toISOString(),
            text: t,
            tag: "Look do dia",
            kind: "look",
            look: lookAtual(db),
            likes: 0,
            comments: 0
          },
          ...db.posts
        ]
      }
    };
  },
  setWeeklyGoal(db, goal) {
    if (!isValidGoal(goal)) return { db, error: "Meta inv\xE1lida." };
    return { db: { ...db, weeklyGoal: goal } };
  }
};

// src/server/jogo.ts
var iso = (s) => new DataBR(s).toISOString();
function estadoInicial() {
  const at = new DataBR().toISOString();
  return {
    version: 1,
    profile: { username: "", displayName: "", bio: "", visibility: "publico" },
    avatar: { baseId: "base-02", skin: "#F2C7A5", hair: "#3B2E5A", equipped: { ...STARTER_EQUIPMENT } },
    inventory: ITEMS.filter((i) => i.unlock.type === "inicial").map((i) => ({ itemId: i.id, acquisition: "inicial", acquiredAt: at })),
    ledger: [{ id: "boas-vindas", kind: "moedas", amount: 150, source: "inicial", sourceId: "boas-vindas", idempotencyKey: "inicial:moedas", createdAt: at }],
    activities: [],
    claims: [],
    posts: [],
    likedPostIds: []
  };
}
var vazio = () => ({ ...estadoInicial(), inventory: [], ledger: [] });
function montarDb(l) {
  const posts = l.feed.map((p2) => ({
    id: p2.id,
    author: p2.author,
    authorLevel: p2.author_level,
    createdAt: iso(p2.created_at),
    text: p2.text,
    tag: p2.tag ?? void 0,
    look: p2.look ?? void 0,
    kind: p2.kind ?? "look",
    likes: p2.likes,
    comments: p2.comments
  }));
  if (!l.profile) return { db: { ...vazio(), posts, likedPostIds: l.myLikes }, version: 0 };
  const p = l.profile;
  const db = {
    version: 1,
    profile: { username: p.username ?? "", displayName: p.display_name, bio: p.bio, visibility: p.visibility, onboardedAt: p.onboarded_at ? iso(p.onboarded_at) : void 0 },
    avatar: p.avatar,
    weeklyGoal: p.weekly_goal ?? void 0,
    inventory: l.inventory.map((r) => ({ itemId: r.item_id, acquisition: r.acquisition, acquiredAt: iso(r.acquired_at) })),
    ledger: l.ledger.map((r) => ({ id: r.id, kind: r.kind, amount: r.amount, source: r.source, sourceId: r.source_id, idempotencyKey: r.idempotency_key, createdAt: iso(r.created_at) })),
    activities: l.activities.map((r) => ({
      id: r.id,
      clientId: r.client_id,
      type: r.type,
      status: r.status,
      reason: r.reason ?? void 0,
      distanceM: r.distance_m,
      durationS: r.duration_s,
      startedAt: iso(r.started_at),
      finishedAt: iso(r.finished_at),
      source: r.source ?? void 0,
      gps: r.gps ?? void 0,
      xp: r.xp,
      coins: r.coins,
      createdAt: iso(r.created_at)
    })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    claims: l.claims.map((r) => ({ missionId: r.mission_id, periodKey: r.period_key, idempotencyKey: r.idempotency_key, claimedAt: iso(r.claimed_at) })),
    posts,
    likedPostIds: l.myLikes
  };
  return { db, version: p.state_version };
}
var novos = (antes, depois, chave) => {
  const ja = new Set(antes.map(chave));
  return depois.filter((x) => !ja.has(chave(x)));
};
function mudancas(antes, depois, opts = {}) {
  const perfilAntes = JSON.stringify([antes.profile, antes.avatar, antes.weeklyGoal ?? null]);
  const perfilDepois = JSON.stringify([depois.profile, depois.avatar, depois.weeklyGoal ?? null]);
  const base = opts.reset ? vazio() : antes;
  const m = {
    inventory: novos(base.inventory, depois.inventory, (x) => x.itemId),
    ledger: novos(base.ledger, depois.ledger, (x) => x.idempotencyKey),
    activities: novos(base.activities, depois.activities, (x) => x.id),
    claims: novos(base.claims, depois.claims, (x) => `${x.missionId}|${x.periodKey}`),
    posts: novos(antes.posts, depois.posts, (x) => x.id),
    likes_add: depois.likedPostIds.filter((id) => !antes.likedPostIds.includes(id)),
    likes_remove: antes.likedPostIds.filter((id) => !depois.likedPostIds.includes(id))
  };
  if (opts.reset) m.reset = true;
  if (opts.novo || opts.reset || perfilAntes !== perfilDepois) {
    const p = depois.profile;
    m.profile = { username: p.username, displayName: p.displayName, bio: p.bio, visibility: p.visibility, onboardedAt: p.onboardedAt ?? null, avatar: depois.avatar, weeklyGoal: depois.weeklyGoal ?? null };
  }
  return m;
}
var semMudancas = (m) => !m.reset && !m.profile && !m.inventory.length && !m.ledger.length && !m.activities.length && !m.claims.length && !m.posts.length && !m.likes_add.length && !m.likes_remove.length;
var texto = (v, max = 200) => typeof v === "string" ? v.slice(0, max) : "";
var numero = (v) => typeof v === "number" && Number.isFinite(v) ? v : NaN;
function lerAtividade(v, agora) {
  if (!v || typeof v !== "object") return "Atividade inv\xE1lida.";
  const a = v;
  const type = a.type === "corrida" ? "corrida" : a.type === "caminhada" ? "caminhada" : null;
  const distanceM = Math.round(numero(a.distanceM));
  const durationS = Math.round(numero(a.durationS));
  const inicio = DataBR.parse(texto(a.startedAt, 40));
  const fim = DataBR.parse(texto(a.finishedAt, 40));
  if (!type || !texto(a.clientId, 64) || !(distanceM >= 0) || !(durationS > 0) || Number.isNaN(inicio) || Number.isNaN(fim)) return "Atividade inv\xE1lida.";
  if (fim > agora.getTime() + 5 * 6e4 || fim < agora.getTime() - 7 * 864e5 || inicio > fim) return "Data da atividade fora do permitido.";
  const gps = a.gps && typeof a.gps === "object" ? a.gps : null;
  return {
    clientId: texto(a.clientId, 64),
    type,
    distanceM,
    durationS,
    startedAt: new DataBR(inicio).toISOString(),
    finishedAt: new DataBR(fim).toISOString(),
    source: a.source === "gps" ? "gps" : a.source === "simulado" ? "simulado" : void 0,
    gps: gps ? {
      points: Math.round(numero(gps.points)) || 0,
      jumps: Math.round(numero(gps.jumps)) || 0,
      avgAccuracyM: numero(gps.avgAccuracyM) || 0,
      ...typeof gps.origem === "string" ? { origem: texto(gps.origem, 80) } : {}
    } : void 0,
    compartilhar: a.compartilhar === true
  };
}
var lerPerfil = (v) => {
  const p = v && typeof v === "object" ? v : {};
  return { username: texto(p.username, 40), displayName: texto(p.displayName, 60), bio: texto(p.bio, 200), visibility: p.visibility === "privado" ? "privado" : "publico" };
};
var lerAvatar = (v) => {
  const a = v && typeof v === "object" ? v : {};
  const e = a.equipped && typeof a.equipped === "object" ? a.equipped : {};
  return {
    baseId: texto(a.baseId, 40),
    skin: texto(a.skin, 16),
    hair: texto(a.hair, 16),
    equipped: { superior: texto(e.superior, 60), inferior: texto(e.inferior, 60), calcado: texto(e.calcado, 60), acessorio: texto(e.acessorio, 60) }
  };
};
function executar(acao, db, args, instante = DataBR.now()) {
  const agora = new DataBR(typeof instante === "number" ? instante : instante.getTime());
  switch (acao) {
    case "completeOnboarding":
      return ops.completeOnboarding(db, lerPerfil(args.profile), lerAvatar(args.avatar), agora);
    case "updateProfile":
      return ops.updateProfile(db, lerPerfil(args.profile));
    case "saveAvatar":
      return ops.saveAvatar(db, lerAvatar(args.avatar));
    case "submitActivity": {
      const input = lerAtividade(args.input, agora);
      if (typeof input === "string") return { db, error: input };
      const out = ops.submitActivity(db, input, agora);
      return { db: out.db, result: out.result };
    }
    case "buyItem":
      return { ...ops.buyItem(db, texto(args.itemId, 60), agora) };
    case "claimDailyGift":
      return ops.claimDailyGift(db, agora);
    case "toggleLike":
      return ops.toggleLike(db, texto(args.postId, 64));
    case "publishLook":
      return ops.publishLook(db, texto(args.text, 280), agora);
    case "setWeeklyGoal": {
      const g = args.goal && typeof args.goal === "object" ? args.goal : {};
      return ops.setWeeklyGoal(db, { metric: g.metric === "km" ? "km" : "dias", target: numero(g.target) });
    }
    case "reset": {
      const ini = estadoInicial();
      return { db: { ...ini, profile: db.profile, posts: db.posts, likedPostIds: db.likedPostIds, weeklyGoal: db.weeklyGoal } };
    }
    default:
      return { db, error: "A\xE7\xE3o desconhecida." };
  }
}
export {
  executar,
  montarDb,
  mudancas,
  semMudancas
};
