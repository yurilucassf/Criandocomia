/**
 * Etapa 3 — Sistemas Avançados da Carreira:
 * - Contratos, salários semanais, bônus e negociação com o Diretor Rodrigo
 * - Mercado de transferências e empréstimos (incluindo Europa e Champions)
 * - Níveis de idolatria da torcida com bônus de imagem e faixa 3D no estádio
 * - Patrocinadores oficiais e loja de chuteiras 3D com bônus reais de atributo
 * - Seleção Brasileira (Copa das Nações), galeria de troféus e Bola de Ouro
 */

export const BOOTS_CATALOG = [
  {
    id: 'raiz-preta',
    name: 'Raiz Clássica',
    desc: 'Couro tradicional da base. Visual limpo e firmeza no toque.',
    color: '#1e293b',
    trim: '#f8fafc',
    price: 0,
    bonuses: {}
  },
  {
    id: 'vento-esmeralda',
    name: 'Vento Esmeralda',
    desc: 'Leve para arrancadas e condução curta no 1×1.',
    color: '#22c55e',
    trim: '#064e3b',
    price: 2200,
    bonuses: { physical: 3, pass: 1 }
  },
  {
    id: 'curva-imperial',
    name: 'Curva Imperial',
    desc: 'Ranhuras de efeito Magnus para faltas e chapadas.',
    color: '#2563eb',
    trim: '#f8fafc',
    price: 4500,
    bonuses: { curve: 4, pass: 2 }
  },
  {
    id: 'artilheiro-rubi',
    name: 'Artilheiro Rubi',
    desc: 'Biqueira firme para bombas no ângulo e contra-ataques.',
    color: '#e11d48',
    trim: '#facc15',
    price: 7200,
    bonuses: { finish: 4, physical: 2 }
  },
  {
    id: 'maestro-platina',
    name: 'Maestro Platina',
    desc: 'Equilíbrio total de passe, efeito e recuperação.',
    color: '#f1f5f9',
    trim: '#0f172a',
    price: 11500,
    bonuses: { pass: 4, curve: 3, tackle: 3 }
  },
  {
    id: 'ouro-supremo',
    name: 'Ouro Supremo',
    desc: 'Edição de craque mundial. Bônus de elite em campo.',
    color: '#facc15',
    trim: '#14532d',
    price: 18500,
    bonuses: { finish: 5, curve: 5, pass: 4, physical: 4 }
  }
];

export const SPONSORS_CATALOG = [
  {
    id: 'ginga-sport',
    name: 'GingaSport Brasil',
    tier: 'Regional',
    minOvr: 55,
    minFan: 15,
    weeklyPay: 450,
    goalBonus: 180,
    winBonus: 200
  },
  {
    id: 'aerokick',
    name: 'AeroKick Pro',
    tier: 'Nacional',
    minOvr: 63,
    minFan: 38,
    weeklyPay: 1200,
    goalBonus: 420,
    winBonus: 500
  },
  {
    id: 'titan-euro',
    name: 'Titan Football Europe',
    tier: 'Continental',
    minOvr: 71,
    minFan: 60,
    weeklyPay: 2800,
    goalBonus: 950,
    winBonus: 1100
  },
  {
    id: 'aurum-icon',
    name: 'Aurum Global Icon',
    tier: 'Mundial',
    minOvr: 79,
    minFan: 82,
    weeklyPay: 6200,
    goalBonus: 2000,
    winBonus: 2400
  }
];

export const IDOLATRY_TIERS = [
  { min: 90, id: 'legend', label: 'Lenda Eterna', imageMult: 1.45, bannerPrefix: 'LENDA' },
  { min: 75, id: 'idol', label: 'Ídolo do Clube', imageMult: 1.30, bannerPrefix: 'ÍDOLO' },
  { min: 50, id: 'favorite', label: 'Xodó da Arquibancada', imageMult: 1.18, bannerPrefix: 'XODÓ' },
  { min: 25, id: 'prospect', label: 'Promessa da Torcida', imageMult: 1.08, bannerPrefix: null },
  { min: 0, id: 'unknown', label: 'Desconhecido', imageMult: 1.0, bannerPrefix: null }
];

export const EUROPEAN_DIVISIONS = {
  europaLiga: {
    id: 'europaLiga',
    name: 'Liga Europa Elite',
    shortName: 'Europa',
    difficulty: 1.28,
    next: 'championsElite',
    clubs: [
      { id: 'porto-dragao', code: 'DRG', name: 'Dragão do Porto', strength: 84 },
      { id: 'lisboa-aguias', code: 'AGL', name: 'Águias de Lisboa', strength: 83 },
      { id: 'amsterda-leoes', code: 'AMS', name: 'Leões de Amsterdã', strength: 82 },
      { id: 'sevilha-furia', code: 'SEV', name: 'Fúria de Sevilha', strength: 83 },
      { id: 'roma-lobos', code: 'ROM', name: 'Lobos de Roma', strength: 84 },
      { id: 'lyon-leao', code: 'LYO', name: 'Leão de Lyon', strength: 81 },
      { id: 'muralha-amarela', code: 'BVB', name: 'Muralha Amarela', strength: 86 },
      { id: 'madrid-atletas', code: 'ATM', name: 'Atletas de Madrid', strength: 86 }
    ]
  },
  championsElite: {
    id: 'championsElite',
    name: 'Superliga Europeia',
    shortName: 'Champions',
    difficulty: 1.35,
    next: null,
    clubs: [
      { id: 'real-galacticos', code: 'RGL', name: 'Real Galácticos', strength: 93 },
      { id: 'blaugrana-cat', code: 'BLG', name: 'Blaugrana Catalão', strength: 91 },
      { id: 'citizens-blue', code: 'CTZ', name: 'Citizens Blue', strength: 92 },
      { id: 'reds-anfield', code: 'ANF', name: 'Reds de Anfield', strength: 90 },
      { id: 'bavaros-munique', code: 'BAV', name: 'Bávaros Munique', strength: 91 },
      { id: 'paris-etoile', code: 'PET', name: 'Paris Étoile', strength: 89 },
      { id: 'rossoneri-milao', code: 'ROS', name: 'Rossoneri Milão', strength: 87 },
      { id: 'nerazzurri-inter', code: 'NER', name: 'Nerazzurri Inter', strength: 88 }
    ]
  }
};

export const CLUB_KITS = {
  // Brasil (Sub-20 / C / B / A)
  'rubro-rj': { id: 'rubro-rj', shirt: '#b91c1c', trim: '#111827', shorts: '#111827', socks: '#b91c1c', numberColor: '#f8fafc' },
  'alvinegro-sp': { id: 'alvinegro-sp', shirt: '#f8fafc', trim: '#111827', shorts: '#111827', socks: '#f8fafc', numberColor: '#111827' },
  'tricolor-sul': { id: 'tricolor-sul', shirt: '#dc2626', trim: '#1d4ed8', shorts: '#f8fafc', socks: '#111827', numberColor: '#f8fafc' },
  'verdao-base': { id: 'verdao-base', shirt: '#15803d', trim: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', numberColor: '#f8fafc' },
  'palestra-sp': { id: 'palestra-sp', shirt: '#15803d', trim: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', numberColor: '#f8fafc' },
  'santos-vila': { id: 'santos-vila', shirt: '#f8fafc', trim: '#111827', shorts: '#f8fafc', socks: '#f8fafc', numberColor: '#111827' },
  'raposa-mg': { id: 'raposa-mg', shirt: '#1d4ed8', trim: '#f8fafc', shorts: '#f8fafc', socks: '#1d4ed8', numberColor: '#f8fafc' },
  'bahia-aço': { id: 'bahia-aço', shirt: '#2563eb', trim: '#dc2626', shorts: '#f8fafc', socks: '#dc2626', numberColor: '#f8fafc' },
  'esquadrao-ba': { id: 'esquadrao-ba', shirt: '#2563eb', trim: '#dc2626', shorts: '#f8fafc', socks: '#dc2626', numberColor: '#f8fafc' },
  'leao-ne': { id: 'leao-ne', shirt: '#1d4ed8', trim: '#dc2626', shorts: '#1e3a8a', socks: '#dc2626', numberColor: '#facc15' },
  'remo-pa': { id: 'remo-pa', shirt: '#1e3a8a', trim: '#f8fafc', shorts: '#f8fafc', socks: '#1e3a8a', numberColor: '#f8fafc' },
  'figueira-sc': { id: 'figueira-sc', shirt: '#111827', trim: '#f8fafc', shorts: '#111827', socks: '#f8fafc', numberColor: '#f8fafc' },
  'nautico-pe': { id: 'nautico-pe', shirt: '#dc2626', trim: '#f8fafc', shorts: '#f8fafc', socks: '#dc2626', numberColor: '#f8fafc' },
  'volta-rj': { id: 'volta-rj', shirt: '#eab308', trim: '#111827', shorts: '#111827', socks: '#eab308', numberColor: '#111827' },
  'botafogo-pb': { id: 'botafogo-pb', shirt: '#f8fafc', trim: '#111827', shorts: '#111827', socks: '#111827', numberColor: '#111827' },
  'caxias-rs': { id: 'caxias-rs', shirt: '#7f1d1d', trim: '#1d4ed8', shorts: '#f8fafc', socks: '#7f1d1d', numberColor: '#f8fafc' },
  'londrina-pr': { id: 'londrina-pr', shirt: '#38bdf8', trim: '#f8fafc', shorts: '#f8fafc', socks: '#38bdf8', numberColor: '#0f172a' },
  'ferroviaria-sp': { id: 'ferroviaria-sp', shirt: '#881337', trim: '#f8fafc', shorts: '#f8fafc', socks: '#881337', numberColor: '#f8fafc' },
  'coxa-pr': { id: 'coxa-pr', shirt: '#15803d', trim: '#f8fafc', shorts: '#111827', socks: '#f8fafc', numberColor: '#f8fafc' },
  'goias-go': { id: 'goias-go', shirt: '#166534', trim: '#f8fafc', shorts: '#f8fafc', socks: '#166534', numberColor: '#f8fafc' },
  'ceara-ce': { id: 'ceara-ce', shirt: '#111827', trim: '#f8fafc', shorts: '#111827', socks: '#f8fafc', numberColor: '#f8fafc' },
  'sport-pe': { id: 'sport-pe', shirt: '#b91c1c', trim: '#111827', shorts: '#111827', socks: '#b91c1c', numberColor: '#facc15' },
  'america-mg': { id: 'america-mg', shirt: '#15803d', trim: '#111827', shorts: '#111827', socks: '#15803d', numberColor: '#f8fafc' },
  'guarani-sp': { id: 'guarani-sp', shirt: '#15803d', trim: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', numberColor: '#f8fafc' },
  'avai-sc': { id: 'avai-sc', shirt: '#2563eb', trim: '#f8fafc', shorts: '#f8fafc', socks: '#2563eb', numberColor: '#f8fafc' },
  'crb-al': { id: 'crb-al', shirt: '#dc2626', trim: '#f8fafc', shorts: '#f8fafc', socks: '#dc2626', numberColor: '#f8fafc' },
  'tricolor-sp': { id: 'tricolor-sp', shirt: '#f8fafc', trim: '#dc2626', shorts: '#f8fafc', socks: '#f8fafc', numberColor: '#111827' },
  'imortal-sul': { id: 'imortal-sul', shirt: '#38bdf8', trim: '#111827', shorts: '#111827', socks: '#f8fafc', numberColor: '#0f172a' },
  'galo-mg': { id: 'galo-mg', shirt: '#111827', trim: '#f8fafc', shorts: '#111827', socks: '#f8fafc', numberColor: '#f8fafc' },
  'cruzmaltino-rj': { id: 'cruzmaltino-rj', shirt: '#111827', trim: '#f8fafc', shorts: '#111827', socks: '#111827', numberColor: '#f8fafc' },

  // Europa Liga Elite
  'porto-dragao': { id: 'porto-dragao', shirt: '#1d4ed8', trim: '#f8fafc', shorts: '#1d4ed8', socks: '#f8fafc', numberColor: '#f8fafc' },
  'lisboa-aguias': { id: 'lisboa-aguias', shirt: '#dc2626', trim: '#f8fafc', shorts: '#f8fafc', socks: '#dc2626', numberColor: '#f8fafc' },
  'amsterda-leoes': { id: 'amsterda-leoes', shirt: '#f8fafc', trim: '#dc2626', shorts: '#f8fafc', socks: '#f8fafc', numberColor: '#dc2626' },
  'sevilha-furia': { id: 'sevilha-furia', shirt: '#f8fafc', trim: '#dc2626', shorts: '#f8fafc', socks: '#111827', numberColor: '#dc2626' },
  'roma-lobos': { id: 'roma-lobos', shirt: '#991b1b', trim: '#facc15', shorts: '#991b1b', socks: '#991b1b', numberColor: '#facc15' },
  'lyon-leao': { id: 'lyon-leao', shirt: '#f8fafc', trim: '#2563eb', shorts: '#f8fafc', socks: '#f8fafc', numberColor: '#1d4ed8' },
  'muralha-amarela': { id: 'muralha-amarela', shirt: '#facc15', trim: '#111827', shorts: '#111827', socks: '#facc15', numberColor: '#111827' },
  'madrid-atletas': { id: 'madrid-atletas', shirt: '#dc2626', trim: '#1e3a8a', shorts: '#1e3a8a', socks: '#dc2626', numberColor: '#f8fafc' },

  // Superliga Europeia (Champions)
  'real-galacticos': { id: 'real-galacticos', shirt: '#f8fafc', trim: '#facc15', shorts: '#f8fafc', socks: '#f8fafc', numberColor: '#1e3a8a' },
  'blaugrana-cat': { id: 'blaugrana-cat', shirt: '#1d4ed8', trim: '#b91c1c', shorts: '#1e3a8a', socks: '#1d4ed8', numberColor: '#facc15' },
  'citizens-blue': { id: 'citizens-blue', shirt: '#38bdf8', trim: '#f8fafc', shorts: '#f8fafc', socks: '#38bdf8', numberColor: '#0f172a' },
  'reds-anfield': { id: 'reds-anfield', shirt: '#b91c1c', trim: '#f8fafc', shorts: '#b91c1c', socks: '#b91c1c', numberColor: '#f8fafc' },
  'bavaros-munique': { id: 'bavaros-munique', shirt: '#dc2626', trim: '#f8fafc', shorts: '#dc2626', socks: '#dc2626', numberColor: '#f8fafc' },
  'paris-etoile': { id: 'paris-etoile', shirt: '#0f172a', trim: '#dc2626', shorts: '#0f172a', socks: '#0f172a', numberColor: '#f8fafc' },
  'rossoneri-milao': { id: 'rossoneri-milao', shirt: '#dc2626', trim: '#111827', shorts: '#111827', socks: '#111827', numberColor: '#f8fafc' },
  'nerazzurri-inter': { id: 'nerazzurri-inter', shirt: '#1d4ed8', trim: '#111827', shorts: '#111827', socks: '#111827', numberColor: '#f8fafc' }
};

export const SELECAO_KIT = {
  id: 'selecao-br',
  name: 'Seleção Brasileira',
  shirt: '#facc15',
  trim: '#15803d',
  shorts: '#1d4ed8',
  socks: '#f8fafc',
  numberColor: '#15803d'
};

export const NATIONAL_OPPONENTS = [
  {
    id: 'uru',
    code: 'URU',
    name: 'Celeste URU',
    strength: 84,
    kit: { shirtColor: '#38bdf8', trimColor: '#111827', shortsColor: '#111827', socksColor: '#111827', numberColor: '#111827' }
  },
  {
    id: 'por',
    code: 'POR',
    name: 'Navegadores POR',
    strength: 86,
    kit: { shirtColor: '#b91c1c', trimColor: '#15803d', shortsColor: '#15803d', socksColor: '#b91c1c', numberColor: '#facc15' }
  },
  {
    id: 'esp',
    code: 'ESP',
    name: 'Fúria ESP',
    strength: 88,
    kit: { shirtColor: '#dc2626', trimColor: '#1e3a8a', shortsColor: '#1e3a8a', socksColor: '#dc2626', numberColor: '#facc15' }
  },
  {
    id: 'ale',
    code: 'ALE',
    name: 'Mannschaft ALE',
    strength: 88,
    kit: { shirtColor: '#f8fafc', trimColor: '#111827', shortsColor: '#111827', socksColor: '#f8fafc', numberColor: '#111827' }
  },
  {
    id: 'fra',
    code: 'FRA',
    name: 'Les Bleus FRA',
    strength: 90,
    kit: { shirtColor: '#1e3a8a', trimColor: '#dc2626', shortsColor: '#f8fafc', socksColor: '#dc2626', numberColor: '#f8fafc' }
  },
  {
    id: 'arg',
    code: 'ARG',
    name: 'Albiceleste ARG',
    strength: 90,
    kit: { shirtColor: '#7dd3fc', trimColor: '#f8fafc', shortsColor: '#0f172a', socksColor: '#f8fafc', numberColor: '#0f172a' }
  }
];

export function formatMoneyBRL(val) {
  return `R$ ${Math.round(Number(val) || 0).toLocaleString('pt-BR')}`;
}

export function getBootById(id) {
  return BOOTS_CATALOG.find((b) => b.id === id) || BOOTS_CATALOG[0];
}

export function getSponsorById(id) {
  return SPONSORS_CATALOG.find((s) => s.id === id) || null;
}

export function getClubKit(clubId) {
  return CLUB_KITS[clubId] || null;
}

export function getEffectiveAttrs(baseAttrs, equippedBootId) {
  const boot = getBootById(equippedBootId);
  const src = baseAttrs || { finish: 55, curve: 55, pass: 55, tackle: 40, physical: 55 };
  const bonuses = boot?.bonuses || {};
  return {
    finish: Math.min(99, (src.finish || 40) + (bonuses.finish || 0)),
    curve: Math.min(99, (src.curve || 40) + (bonuses.curve || 0)),
    pass: Math.min(99, (src.pass || 40) + (bonuses.pass || 0)),
    tackle: Math.min(99, (src.tackle || 40) + (bonuses.tackle || 0)),
    physical: Math.min(99, (src.physical || 40) + (bonuses.physical || 0))
  };
}

export function getIdolatryTier(fanSupport = 0) {
  const val = Number(fanSupport) || 0;
  return IDOLATRY_TIERS.find((t) => val >= t.min) || IDOLATRY_TIERS[IDOLATRY_TIERS.length - 1];
}

export function getBaseWeeklySalaryForDivision(divisionId) {
  switch (divisionId) {
    case 'championsElite': return 14500;
    case 'europaLiga': return 7800;
    case 'serieA': return 3800;
    case 'serieB': return 1900;
    case 'serieC': return 950;
    default: return 450;
  }
}

export function ensureEtapa3Fields(career) {
  if (!career) return career;
  const divId = career.season?.divisionId || 'sub20';
  const baseWeekly = career.club?.salary ? Math.max(400, Math.round(career.club.salary / 4)) : getBaseWeeklySalaryForDivision(divId);

  if (typeof career.wallet !== 'number') {
    career.wallet = 1500;
  }
  if (!career.contract) {
    career.contract = {
      salary: baseWeekly,
      goalBonus: Math.round(baseWeekly * 0.32),
      winBonus: Math.round(baseWeekly * 0.25),
      seasonsLeft: 2,
      isLoan: false,
      parentClub: null,
      cooldownWeeks: 0
    };
  }
  if (!Array.isArray(career.ownedBoots) || career.ownedBoots.length === 0) {
    career.ownedBoots = ['raiz-preta'];
  }
  if (!career.equippedBootId || !career.ownedBoots.includes(career.equippedBootId)) {
    career.equippedBootId = 'raiz-preta';
  }
  if (typeof career.sponsorId === 'undefined') {
    career.sponsorId = null;
  }
  if (!Array.isArray(career.marketOffers)) {
    career.marketOffers = [];
  }
  if (!career.nationalTeam) {
    career.nationalTeam = {
      callUpScore: 18,
      caps: 0,
      goals: 0,
      assists: 0,
      titles: 0,
      tournament: null
    };
  }
  if (!Array.isArray(career.trophies)) {
    career.trophies = [];
  }
  if (!career.careerTotals) {
    career.careerTotals = { matches: 0, goals: 0, assists: 0, tackles: 0, titles: 0, ballonDor: 0 };
  } else if (typeof career.careerTotals.ballonDor !== 'number') {
    career.careerTotals.ballonDor = 0;
  }
  const boTrophies = (career.trophies || []).filter((t) => t.kind === 'ballonDor').length;
  career.careerTotals.ballonDor = Math.max(career.careerTotals.ballonDor || 0, boTrophies);
  if (!career.transferStatus || typeof career.transferStatus !== 'object') {
    career.transferStatus = { listedKind: null, requestedWeek: 0, rejectedCount: 0 };
  }

  // Sync effective boot bonuses & color into player model config
  const boot = getBootById(career.equippedBootId);
  career.player.bootColor = boot.color;
  career.player.attrs = getEffectiveAttrs(career.attrs, career.equippedBootId);
  return career;
}

export function buyOrEquipBoot(career, bootId) {
  const boot = BOOTS_CATALOG.find((b) => b.id === bootId);
  if (!boot) return { ok: false, message: 'Chuteira não encontrada.' };

  const alreadyOwned = career.ownedBoots.includes(bootId);
  if (!alreadyOwned) {
    if (career.wallet < boot.price) {
      return {
        ok: false,
        message: `Saldo insuficiente! Faltam ${formatMoneyBRL(boot.price - career.wallet)}.`
      };
    }
    career.wallet -= boot.price;
    career.ownedBoots.push(bootId);
  }

  career.equippedBootId = bootId;
  career.player.bootColor = boot.color;
  career.player.attrs = getEffectiveAttrs(career.attrs, bootId);

  return {
    ok: true,
    purchased: !alreadyOwned,
    boot,
    message: alreadyOwned
      ? `Chuteira ${boot.name} equipada no 3D!`
      : `Comprou e equipou ${boot.name} (-${formatMoneyBRL(boot.price)})!`
  };
}

export function signSponsor(career, sponsorId, currentOvr) {
  const sponsor = SPONSORS_CATALOG.find((s) => s.id === sponsorId);
  if (!sponsor) return { ok: false, message: 'Patrocinador inválido.' };
  if (career.sponsorId === sponsorId) {
    return { ok: false, message: `Você já representa a ${sponsor.name}.` };
  }
  if (currentOvr < sponsor.minOvr) {
    return { ok: false, message: `Exige OVR ${sponsor.minOvr}+ (seu atual: ${currentOvr}).` };
  }
  if ((career.fanSupport || 0) < sponsor.minFan) {
    return { ok: false, message: `Exige Apoio da Torcida ${sponsor.minFan}%+.` };
  }

  career.sponsorId = sponsor.id;
  career.wallet += sponsor.weeklyPay;
  return {
    ok: true,
    sponsor,
    message: `Contrato assinado com ${sponsor.name}! Adiantamento +${formatMoneyBRL(sponsor.weeklyPay)}.`
  };
}

export function negotiateContract(career, stance, currentOvr, agentMods = null) {
  const c = career.contract;
  if (c.cooldownWeeks > 0) {
    return {
      ok: false,
      message: `Diretor Rodrigo pediu para aguardar ${c.cooldownWeeks} semana(s) antes de nova proposta.`
    };
  }

  const trust = career.coachTrust || 50;
  const fans = career.fanSupport || 30;
  const divId = career.season?.divisionId || 'sub20';
  const baseDivPay = getBaseWeeklySalaryForDivision(divId);
  const salaryMult = agentMods?.salaryMult || 1;
  const bonusMult = agentMods?.bonusMult || 1;
  const cooldownCut = agentMods?.cooldownCut || 0;

  let raisePct = 0.15;
  let luvasMult = 0;
  let reqPower = 0;

  if (stance === 'ambitious') {
    raisePct = 0.35;
    luvasMult = 2;
    reqPower = 62;
  } else if (stance === 'star') {
    raisePct = 0.60;
    luvasMult = 4;
    reqPower = 76;
  } else {
    raisePct = 0.15;
    luvasMult = 0;
    reqPower = 0;
  }

  const playerPower = currentOvr * 0.52 + trust * 0.28 + fans * 0.20 + (salaryMult > 1 ? 4 : 0);
  c.cooldownWeeks = Math.max(1, 4 - cooldownCut);

  if (playerPower >= reqPower) {
    const newSalary = Math.max(
      Math.round(c.salary * (1 + raisePct) * (salaryMult > 1 ? 1 + (salaryMult - 1) * 0.45 : 1)),
      Math.round(baseDivPay * (1 + raisePct * 0.3) * salaryMult)
    );
    const luvas = Math.round(newSalary * luvasMult * bonusMult);
    c.salary = newSalary;
    c.goalBonus = Math.round(newSalary * 0.34);
    c.winBonus = Math.round(newSalary * 0.26);
    c.seasonsLeft = Math.max(c.seasonsLeft, 2);
    career.wallet += luvas;
    if (career.club) career.club.salary = newSalary * 4;
    return {
      ok: true,
      accepted: true,
      newSalary,
      luvas,
      message: luvas > 0
        ? `Aceito! Salário ${formatMoneyBRL(newSalary)}/sem + luvas ${formatMoneyBRL(luvas)}!`
        : `Renovação fechada! Novo salário: ${formatMoneyBRL(newSalary)}/sem.`
    };
  }

  career.coachTrust = Math.max(5, career.coachTrust - 3);
  return {
    ok: true,
    accepted: false,
    message: 'Diretor Rodrigo recusou o pedido: mostre mais gols e OVR antes de cobrar esse patamar.'
  };
}

function pickRandom(list, count, excludeId = null) {
  const pool = list.filter((x) => x.id !== excludeId);
  const copy = [...pool];
  const out = [];
  while (out.length < count && copy.length > 0) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

export function generateMarketOffers(career, currentOvr, preferredKind = 'all', divisionsMap = {}, agentMods = null) {
  const curDivId = career.season?.divisionId || 'sub20';
  const curClubId = career.season?.playerClubId;
  const salaryMult = agentMods?.salaryMult || 1;
  const bonusMult = agentMods?.bonusMult || 1;
  const offers = [];

  // 1. Loan offer (guarantees starter minutes!)
  const loanDivId = curDivId === 'sub20' ? 'serieC' : curDivId;
  const loanDiv = divisionsMap[loanDivId] || EUROPEAN_DIVISIONS.europaLiga;
  const loanClub = pickRandom(loanDiv.clubs, 1, curClubId)[0] || loanDiv.clubs[0];
  const loanSalary = Math.round(getBaseWeeklySalaryForDivision(loanDiv.id) * 1.05 * salaryMult);
  offers.push({
    id: `loan-${Date.now()}-1`,
    kind: 'loan',
    clubId: loanClub.id,
    clubName: loanClub.name,
    divisionId: loanDiv.id,
    divisionName: loanDiv.name,
    divisionShort: loanDiv.shortName,
    weeklySalary: loanSalary,
    signingBonus: Math.round(loanSalary * 2 * bonusMult),
    role: 'Empréstimo · Titular Garantido'
  });

  // 2. Permanent Transfer target divisions based on OVR, progress & active Agent!
  let targetDiv1Id = 'serieC';
  let targetDiv2Id = 'serieB';
  if (currentOvr >= 74 || agentMods?.unlockChampions) {
    targetDiv1Id = 'championsElite';
    targetDiv2Id = 'europaLiga';
  } else if (currentOvr >= 66 || agentMods?.unlockEurope) {
    targetDiv1Id = 'europaLiga';
    targetDiv2Id = 'serieA';
  } else if (curDivId === 'serieA') {
    targetDiv1Id = 'serieA';
    targetDiv2Id = 'europaLiga';
  } else if (curDivId === 'serieB') {
    targetDiv1Id = 'serieA';
    targetDiv2Id = 'serieB';
  } else if (curDivId === 'serieC') {
    targetDiv1Id = 'serieB';
    targetDiv2Id = 'serieA';
  }

  const pickTransfer = (divId, idx) => {
    const div = divisionsMap[divId] || EUROPEAN_DIVISIONS[divId] || EUROPEAN_DIVISIONS.europaLiga;
    const club = pickRandom(div.clubs, 1, curClubId)[0] || div.clubs[0];
    const base = getBaseWeeklySalaryForDivision(div.id);
    const mult = (1.08 + Math.max(0, currentOvr - 60) * 0.015) * salaryMult;
    const salary = Math.round(base * mult);
    return {
      id: `tr-${Date.now()}-${idx}`,
      kind: 'transfer',
      clubId: club.id,
      clubName: club.name,
      divisionId: div.id,
      divisionName: div.name,
      divisionShort: div.shortName,
      weeklySalary: salary,
      signingBonus: Math.round(salary * (div.id === 'championsElite' ? 6 : div.id === 'europaLiga' ? 5 : 3.5) * bonusMult),
      role: div.id === 'championsElite' || div.id === 'europaLiga' ? 'Contrato Europeu' : 'Transferência Definitiva'
    };
  };

  if (preferredKind === 'loan') {
    const secondLoan = pickRandom((divisionsMap[targetDiv1Id] || EUROPEAN_DIVISIONS.europaLiga).clubs, 1, loanClub.id)[0];
    const d1 = divisionsMap[targetDiv1Id] || EUROPEAN_DIVISIONS.europaLiga;
    const sal2 = Math.round(getBaseWeeklySalaryForDivision(d1.id) * 0.95 * salaryMult);
    offers.push({
      id: `loan-${Date.now()}-2`,
      kind: 'loan',
      clubId: secondLoan.id,
      clubName: secondLoan.name,
      divisionId: d1.id,
      divisionName: d1.name,
      divisionShort: d1.shortName,
      weeklySalary: sal2,
      signingBonus: Math.round(sal2 * bonusMult),
      role: 'Empréstimo · Titular Garantido'
    });
  } else {
    offers.push(pickTransfer(targetDiv1Id, 2));
    offers.push(pickTransfer(targetDiv2Id, 3));
  }

  career.marketOffers = offers;
  return offers;
}

export function getTransferWindowStatus(career) {
  const phase = career?.season?.phase || 'league';
  const round = career?.season?.round || 1;
  if (phase === 'complete') {
    return { isOpen: true, id: 'post', badge: '🟢 Janela Aberta', detail: 'Janela Pós-Temporada · Aberta' };
  }
  if (phase === 'league' && round <= 2) {
    return { isOpen: true, id: 'start', badge: '🟢 Janela Aberta', detail: 'Início de Temporada · Aberta até Rodada 2' };
  }
  if (phase === 'league' && round >= 7 && round <= 9) {
    return { isOpen: true, id: 'mid', badge: '🟢 Janela Aberta', detail: 'Meio de Temporada · Aberta (Rodadas 7–9)' };
  }
  const nextOpen = phase === 'league' && round < 7
    ? `Abre na Rodada 7 (atual: ${round})`
    : 'Abre ao final da temporada';
  return { isOpen: false, id: 'closed', badge: '🔒 Janela Fechada', detail: nextOpen };
}

export function setTransferListingRequest(career, kind) {
  ensureEtapa3Fields(career);
  if (kind !== null && !getTransferWindowStatus(career).isOpen) {
    return {
      ok: false,
      message: 'Pedidos de venda ou empréstimo só podem ser feitos com a Janela de Transferências aberta!'
    };
  }
  career.transferStatus.listedKind = kind;
  career.transferStatus.requestedWeek = kind ? (career.calendar?.week || 1) : 0;
  if (!kind) {
    return { ok: true, message: 'Você retirou o pedido de saída. Foco total no clube atual!' };
  }
  return {
    ok: true,
    message: kind === 'loan'
      ? 'Pedido de empréstimo registrado! Propostas chegarão nos próximos dias e jogos.'
      : 'Você foi colocado à venda! Propostas de clubes chegarão nos próximos dias e jogos.'
  };
}

export function generateSingleIncomingOffer(career, currentOvr, kind = 'transfer', divisionsMap = {}, agentMods = null) {
  ensureEtapa3Fields(career);
  if ((career.marketOffers || []).length >= 3) return { arrived: null };
  const curDivId = career.season?.divisionId || 'sub20';
  const curClubId = career.season?.playerClubId;
  const existingClubIds = new Set((career.marketOffers || []).map((o) => o.clubId));
  const salaryMult = agentMods?.salaryMult || 1;
  const bonusMult = agentMods?.bonusMult || 1;

  let targetDivId = 'serieC';
  if (kind === 'loan') {
    targetDivId = curDivId === 'sub20' ? 'serieC' : curDivId;
  } else if (currentOvr >= 74 || agentMods?.unlockChampions) {
    targetDivId = Math.random() < 0.6 ? 'championsElite' : 'europaLiga';
  } else if (currentOvr >= 66 || agentMods?.unlockEurope) {
    targetDivId = Math.random() < 0.62 ? 'europaLiga' : 'serieA';
  } else if (curDivId === 'serieA') {
    targetDivId = Math.random() < 0.45 ? 'europaLiga' : 'serieA';
  } else if (curDivId === 'serieB') {
    targetDivId = Math.random() < 0.65 ? 'serieA' : 'serieB';
  } else if (curDivId === 'serieC') {
    targetDivId = Math.random() < 0.65 ? 'serieB' : 'serieA';
  } else {
    targetDivId = Math.random() < 0.55 ? 'serieC' : 'serieB';
  }

  const div = divisionsMap[targetDivId] || EUROPEAN_DIVISIONS[targetDivId] || EUROPEAN_DIVISIONS.europaLiga;
  const candidates = (div.clubs || []).filter((c) => c.id !== curClubId && !existingClubIds.has(c.id));
  const fallback = (div.clubs || []).filter((c) => c.id !== curClubId);
  const pool = candidates.length ? candidates : fallback.length ? fallback : (div.clubs || []);
  const club = pool[Math.floor(Math.random() * pool.length)];
  if (!club) return { arrived: null };

  const base = getBaseWeeklySalaryForDivision(div.id);
  const isLoan = kind === 'loan';
  const mult = isLoan ? (1.02 * salaryMult) : ((1.08 + Math.max(0, currentOvr - 60) * 0.015) * salaryMult);
  const weeklySalary = Math.round(base * mult);
  const offer = {
    id: `${isLoan ? 'loan' : 'tr'}-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    kind: isLoan ? 'loan' : 'transfer',
    clubId: club.id,
    clubName: club.name,
    divisionId: div.id,
    divisionName: div.name,
    divisionShort: div.shortName,
    weeklySalary,
    signingBonus: Math.round(weeklySalary * (isLoan ? 2 : div.id === 'championsElite' ? 6 : div.id === 'europaLiga' ? 5 : 3.5) * bonusMult),
    role: isLoan
      ? 'Empréstimo · Titular Garantido'
      : div.id === 'championsElite' || div.id === 'europaLiga'
        ? 'Contrato Europeu'
        : 'Transferência Definitiva'
  };
  career.marketOffers.push(offer);
  return { arrived: offer };
}

export function rejectMarketOffer(career, offerId) {
  ensureEtapa3Fields(career);
  const idx = (career.marketOffers || []).findIndex((o) => o.id === offerId);
  if (idx < 0) return { ok: false, message: 'Proposta não encontrada.' };
  const [offer] = career.marketOffers.splice(idx, 1);
  career.coachTrust = Math.min(100, (career.coachTrust || 50) + 2);
  career.fanSupport = Math.min(100, (career.fanSupport || 30) + 3);
  career.transferStatus.rejectedCount = (career.transferStatus.rejectedCount || 0) + 1;
  return {
    ok: true,
    offer,
    message: `Proposta do ${offer.clubName} recusada! Torcida aplaudiu sua lealdade.`
  };
}

export function acceptMarketOffer(career, offerId, customName, buildSeasonFn) {
  const offer = career.marketOffers.find((o) => o.id === offerId);
  if (!offer) return { ok: false, message: 'Proposta expirada.' };

  const chosenName = (customName || '').trim() || offer.clubName;
  const previousClub = career.club ? { ...career.club } : null;

  career.wallet += offer.signingBonus;
  career.club = {
    id: offer.clubId,
    name: chosenName,
    tier: offer.divisionShort,
    role: offer.kind === 'loan' ? 'Titular (Empréstimo)' : 'Reforço Principal',
    salary: offer.weeklySalary * 4
  };
  career.contract = {
    salary: offer.weeklySalary,
    goalBonus: Math.round(offer.weeklySalary * 0.34),
    winBonus: Math.round(offer.weeklySalary * 0.26),
    seasonsLeft: offer.kind === 'loan' ? 1 : 2,
    isLoan: offer.kind === 'loan',
    parentClub: offer.kind === 'loan' ? previousClub : null,
    cooldownWeeks: 2
  };
  career.coachTrust = offer.kind === 'loan' ? 72 : 62;
  career.fanSupport = offer.kind === 'loan' ? Math.max(25, Math.round(career.fanSupport * 0.65)) : Math.max(30, Math.round(career.fanSupport * 0.55));
  career.marketOffers = [];
  if (career.transferStatus) career.transferStatus.listedKind = null;
  career.calendar.week = 1;
  career.calendar.dayIndex = 0;
  career.energy = 100;
  career.coachTalkedThisWeek = false;
  career.season = buildSeasonFn(offer.divisionId, career.club, career.calendar.year);
  career.stage = offer.divisionId === 'sub20' ? 'base-sub20' : `pro-${offer.divisionId}`;

  return {
    ok: true,
    offer,
    clubName: chosenName,
    message: offer.kind === 'loan'
      ? `Empréstimo fechado com ${chosenName}! Luvas +${formatMoneyBRL(offer.signingBonus)} e vaga garantida de titular.`
      : `Bem-vindo ao ${chosenName} (${offer.divisionShort})! Luvas +${formatMoneyBRL(offer.signingBonus)}.`
  };
}

export function calculateMatchPayout(career, summary, won, lifestyleMult = 1, extraImageMult = 1) {
  const c = career.contract;
  const sponsor = getSponsorById(career.sponsorId);
  const idol = getIdolatryTier(career.fanSupport);

  const clubPay = c.salary + summary.goals * c.goalBonus + summary.assists * Math.round(c.goalBonus * 0.5) + summary.tackles * 80 + (won ? c.winBonus : 0);
  const sponsorRaw = sponsor
    ? (sponsor.weeklyPay + summary.goals * sponsor.goalBonus + (won ? sponsor.winBonus : 0))
    : 0;
  const totalMult = Number((idol.imageMult * (Number(lifestyleMult) || 1) * (Number(extraImageMult) || 1)).toFixed(2));
  const sponsorPay = Math.round(sponsorRaw * totalMult);
  const total = clubPay + sponsorPay;

  return { clubPay, sponsorPay, imageMult: totalMult, total };
}

function buildSelecaoTournament(year) {
  const picks = pickRandom(NATIONAL_OPPONENTS, 3);
  return {
    year,
    stage: 'qf', // 'qf' | 'sf' | 'final' | 'complete'
    opponents: {
      qf: picks[0],
      sf: picks[1],
      final: picks[2]
    },
    champion: false
  };
}

export function updateSelecaoAndAwards(career, currentOvr, summary, becameChampion, avgSeasonRating = 0) {
  const notes = [];
  const nt = career.nationalTeam;
  const divId = career.season?.divisionId || 'sub20';

  const divPrestige =
    divId === 'championsElite' ? 18 :
    divId === 'europaLiga' ? 13 :
    divId === 'serieA' ? 8 :
    divId === 'serieB' ? 3 : 0;

  // Update Seleção call-up score gradually
  const perfBonus = summary.rating >= 7.5 ? 11 : summary.rating >= 7.0 ? 6 : 2;
  const ovrFactor = Math.max(0, (currentOvr - 62) * 0.65);
  nt.callUpScore = Math.max(10, Math.min(100, Math.round(nt.callUpScore + perfBonus + (divPrestige * 0.35) + ovrFactor * 0.35)));

  // Trigger Copa das Nações call-up!
  if (!nt.tournament && nt.callUpScore >= 100) {
    nt.tournament = buildSelecaoTournament(career.calendar.year);
    notes.push('CONVOCADO! A Seleção Brasileira te chamou para a Copa das Nações!');
  }

  // Record League / European Trophy
  if (becameChampion) {
    const label = `${career.season.divisionName} (${career.calendar.year})`;
    if (!career.trophies.some((t) => t.label === label)) {
      career.trophies.push({ id: `cup-${Date.now()}`, kind: 'league', label, club: career.club?.name || '' });
    }
  }

  // Award Bola de Ouro Superstar at end of elite season!
  if (
    career.season?.phase === 'complete' &&
    (divId === 'championsElite' || divId === 'europaLiga' || divId === 'serieA') &&
    currentOvr >= 72 &&
    avgSeasonRating >= 7.4 &&
    (career.season.stats?.goals + career.season.stats?.assists) >= 6
  ) {
    const boLabel = `Bola de Ouro (${career.calendar.year})`;
    if (!career.trophies.some((t) => t.label === boLabel)) {
      career.trophies.push({ id: `bo-${Date.now()}`, kind: 'ballonDor', label: boLabel, club: career.club?.name || '' });
      career.careerTotals.ballonDor = (career.careerTotals.ballonDor || 0) + 1;
      career.wallet += 25000;
      career.fanSupport = Math.min(100, career.fanSupport + 15);
      notes.push('BOLA DE OURO SUPERSTAR! Prêmio de R$ 25.000!');
    }
  }

  return notes;
}

export function getNextSelecaoFixture(career) {
  const t = career.nationalTeam?.tournament;
  if (!t || t.stage === 'complete') return null;
  const opp = t.opponents[t.stage];
  const stageLabel =
    t.stage === 'qf' ? 'Copa das Nações · Quartas' :
    t.stage === 'sf' ? 'Copa das Nações · Semifinal' :
    'Copa das Nações · GRANDE FINAL';
  return {
    label: stageLabel,
    stage: t.stage,
    home: { id: 'bra', code: 'BRA', name: 'Brasil', strength: 90 },
    away: { id: opp.id, code: opp.code, name: opp.name, strength: opp.strength },
    isHome: true,
    opponent: opp
  };
}

export function recordSelecaoMatch(career, summary) {
  const t = career.nationalTeam?.tournament;
  const fx = getNextSelecaoFixture(career);
  if (!t || !fx) return { headline: 'Convocação encerrada', notes: [] };

  const won = summary.scoreHome > summary.scoreAway || (summary.scoreHome === summary.scoreAway && Math.random() < 0.65);
  const nt = career.nationalTeam;
  nt.caps += 1;
  nt.goals += summary.goals;
  nt.assists += summary.assists;

  const notes = [];
  let becameChampion = false;

  const bonusPay = (won ? 5000 : 1800) + summary.goals * 1500;
  career.wallet += bonusPay;
  notes.push(`Premiação CBF: +${formatMoneyBRL(bonusPay)}.`);

  if (won) {
    if (t.stage === 'qf') {
      t.stage = 'sf';
      notes.push('Classificado para a Semifinal da Copa das Nações!');
    } else if (t.stage === 'sf') {
      t.stage = 'final';
      notes.push('VITÓRIA! O Brasil está na Grande Final Mundial!');
    } else {
      becameChampion = true;
      nt.titles += 1;
      nt.tournament = null;
      nt.callUpScore = 35;
      career.careerTotals.titles += 1;
      career.fanSupport = Math.min(100, career.fanSupport + 20);
      const label = `Copa das Nações (${career.calendar.year})`;
      career.trophies.push({ id: `wc-${Date.now()}`, kind: 'world', label, club: 'Brasil' });
      career.wallet += 30000;
      notes.push('CAMPEÃO COM A SELEÇÃO! Bônus histórico +R$ 30.000!');
    }
  } else {
    nt.tournament = null;
    nt.callUpScore = 30;
    notes.push('Brasil eliminado na Copa das Nações. Volte a brilhar no clube!');
  }

  career.energy = Math.max(25, summary.endEnergy);
  return {
    won,
    becameChampion,
    trustDelta: won ? 4 : 0,
    notes,
    headline: becameChampion ? 'BRASIL CAMPEÃO!' : won ? 'Classificado!' : 'Eliminado'
  };
}
