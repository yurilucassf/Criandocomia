import * as THREE from '../vendor/three.module.min.js';
import { formatMoneyBRL } from './career-etapa3.js';
import { buildPlayerModel, animatePlayerPose } from './player-model.js';

/**
 * Etapa 4 — Estilo de Vida, Imóveis, Mobiliário, Garagem & Diorama 3D Interativo
 * (Casa 3D girável 360° em tempo real com móveis equipados, troféus e carro na garagem).
 */

export const HOMES_CATALOG = [
  {
    id: 'casa-quebrada',
    name: 'Casa da Família (Vila)',
    price: 0,
    comfort: 10,
    prestige: 5,
    energyBonus: 0,
    floorColor: '#94a3b8',
    wallColor: '#e2e8f0',
    hasPool: false,
    infinityPool: false,
    desc: 'Casa simples e acolhedora de Dona Helena.'
  },
  {
    id: 'studio-ct',
    name: 'Studio Perto do CT',
    price: 8500,
    comfort: 18,
    prestige: 12,
    energyBonus: 1,
    floorColor: '#cbd5e1',
    wallColor: '#f8fafc',
    hasPool: false,
    infinityPool: false,
    desc: 'Compacto e prático para descansar entre treinos duplos.'
  },
  {
    id: 'apto-moderno',
    name: 'Loft Moderno',
    price: 18000,
    comfort: 28,
    prestige: 22,
    energyBonus: 2,
    floorColor: '#8b5a2b',
    wallColor: '#f1f5f9',
    hasPool: false,
    infinityPool: false,
    desc: 'Piso de madeira nobre, varanda de vidro e vaga privativa.'
  },
  {
    id: 'cobertura-mar',
    name: 'Cobertura Beira-Mar',
    price: 52000,
    comfort: 42,
    prestige: 38,
    energyBonus: 3,
    floorColor: '#d4b895',
    wallColor: '#f8fafc',
    hasPool: true,
    infinityPool: false,
    desc: 'Terraço gourmet panorâmico e piscina privativa.'
  },
  {
    id: 'vila-condominio',
    name: 'Casa em Condomínio',
    price: 85000,
    comfort: 55,
    prestige: 50,
    energyBonus: 4,
    floorColor: '#d6cbb5',
    wallColor: '#f8fafc',
    hasPool: true,
    infinityPool: false,
    desc: 'Ampla sala integrada, deck de madeira e piscina iluminada.'
  },
  {
    id: 'mansao-fc',
    name: 'Mansão Superstar',
    price: 320000,
    comfort: 90,
    prestige: 95,
    energyBonus: 7,
    floorColor: '#f1f5f9',
    wallColor: '#e2e8f0',
    hasPool: true,
    infinityPool: true,
    desc: 'Arquitetura em mármore e vidro, piscina infinita e showroom.'
  },
  {
    id: 'palacio-euro',
    name: 'Palácio Europeu VIP',
    price: 720000,
    comfort: 120,
    prestige: 140,
    energyBonus: 10,
    floorColor: '#f8fafc',
    wallColor: '#ffffff',
    hasPool: true,
    infinityPool: true,
    desc: 'Residência de Bola de Ouro com heliponto e piscina infinita.'
  }
];

export const FURNITURE_SLOTS = [
  { id: 'sofa', label: 'Sala / Sofá' },
  { id: 'media', label: 'Cinema & Games' },
  { id: 'bed', label: 'Suíte & Sono' },
  { id: 'gym', label: 'Academia & Spa' },
  { id: 'leisure', label: 'Gourmet & Troféus' }
];

export const FURNITURE_CATALOG = [
  // Sala / Sofá
  {
    id: 'sofa-simples',
    slot: 'sofa',
    name: 'Sofá Simples',
    price: 0,
    comfort: 2,
    prestige: 0,
    energyBonus: 0,
    trainXpPct: 0,
    familyBonus: 0,
    desc: 'Tecido clássico da sala da família.'
  },
  {
    id: 'sofa-couro',
    slot: 'sofa',
    name: 'Sofá de Couro Confort',
    price: 3200,
    comfort: 8,
    prestige: 6,
    energyBonus: 0,
    trainXpPct: 0,
    familyBonus: 2,
    desc: 'Couro caramelo com mesa de centro moderna (+8 conforto, +6 prestígio).'
  },
  {
    id: 'living-italiano',
    slot: 'sofa',
    name: 'Living Italiano Modular',
    price: 14000,
    comfort: 18,
    prestige: 16,
    energyBonus: 1,
    trainXpPct: 0,
    familyBonus: 5,
    desc: 'Sofá em L de alto padrão, tapete persa e mesa em mármore.'
  },

  // Cinema & Games
  {
    id: 'tv-basica',
    slot: 'media',
    name: 'TV 32" da Sala',
    price: 0,
    comfort: 2,
    prestige: 0,
    energyBonus: 0,
    trainXpPct: 0,
    familyBonus: 0,
    desc: 'Para ver os gols da rodada no domingo.'
  },
  {
    id: 'cinema-oled',
    slot: 'media',
    name: 'Home Cinema OLED 75"',
    price: 4800,
    comfort: 10,
    prestige: 10,
    energyBonus: 0,
    trainXpPct: 0,
    familyBonus: 4,
    desc: 'Som surround e tela gigante para relaxar e estudar jogos.'
  },
  {
    id: 'arena-gamer',
    slot: 'media',
    name: 'Arena Gamer & RGB Pro',
    price: 19500,
    comfort: 20,
    prestige: 22,
    energyBonus: 1,
    trainXpPct: 0,
    familyBonus: 6,
    desc: 'Cockpit de simulação, som de estádio e iluminação LED lime.'
  },

  // Suíte & Sono
  {
    id: 'cama-simples',
    slot: 'bed',
    name: 'Cama de Solteiro',
    price: 0,
    comfort: 2,
    prestige: 0,
    energyBonus: 0,
    trainXpPct: 0,
    familyBonus: 0,
    desc: 'Descanso básico entre a escola e o campinho.'
  },
  {
    id: 'cama-queen',
    slot: 'bed',
    name: 'Cama Queen Ortopédica',
    price: 5500,
    comfort: 12,
    prestige: 8,
    energyBonus: 3,
    trainXpPct: 0,
    familyBonus: 2,
    desc: 'Sono de atleta: recupera +3 energia extra por dia.'
  },
  {
    id: 'suite-crio',
    slot: 'bed',
    name: 'Suíte Master + Crioterapia',
    price: 24000,
    comfort: 24,
    prestige: 20,
    energyBonus: 6,
    trainXpPct: 0,
    familyBonus: 6,
    desc: 'Cama king e cápsula de recuperação física (+6 energia/dia).'
  },

  // Academia & Spa
  {
    id: 'kit-treino',
    slot: 'gym',
    name: 'Kit Treino em Casa',
    price: 1800,
    comfort: 4,
    prestige: 2,
    energyBonus: 0,
    trainXpPct: 8,
    familyBonus: 0,
    desc: 'Colchonete e halteres profissionais (+8% XP nos treinos).'
  },
  {
    id: 'academia-pro',
    slot: 'gym',
    name: 'Academia Pro & Supino',
    price: 11000,
    comfort: 10,
    prestige: 12,
    energyBonus: 0,
    trainXpPct: 16,
    familyBonus: 0,
    desc: 'Banco de supino, barra olímpica e estação funcional (+16% XP).'
  },
  {
    id: 'ct-privado',
    slot: 'gym',
    name: 'CT Privado & Recovery',
    price: 38000,
    comfort: 20,
    prestige: 28,
    energyBonus: 2,
    trainXpPct: 28,
    familyBonus: 0,
    desc: 'Performance de astro europeu (+28% XP treino e +2 energia/dia).'
  },

  // Gourmet & Troféus
  {
    id: 'churrasqueira',
    slot: 'leisure',
    name: 'Churrasqueira da Laje',
    price: 2400,
    comfort: 6,
    prestige: 4,
    energyBonus: 0,
    trainXpPct: 0,
    familyBonus: 10,
    desc: 'Reúne família e elenco após as vitórias (+10 família/moral).'
  },
  {
    id: 'espaco-gourmet',
    slot: 'leisure',
    name: 'Espaço Gourmet & Sinuca',
    price: 12500,
    comfort: 14,
    prestige: 14,
    energyBonus: 0,
    trainXpPct: 0,
    familyBonus: 18,
    desc: 'Ilha gourmet em granito e mesa de sinuca profissional.'
  },
  {
    id: 'galeria-trofeus',
    slot: 'leisure',
    name: 'Galeria de Troféus VIP',
    price: 32000,
    comfort: 18,
    prestige: 30,
    energyBonus: 0,
    trainXpPct: 0,
    familyBonus: 22,
    desc: 'Estante iluminada em vidro e ouro exibindo suas taças em 3D!'
  }
];

export const CAR_COLORS = [
  { id: 'red', hex: '#dc2626', label: 'Vermelho Corsa' },
  { id: 'yellow', hex: '#facc15', label: 'Amarelo Modena' },
  { id: 'black', hex: '#111827', label: 'Preto Obsidiana' },
  { id: 'white', hex: '#f8fafc', label: 'Branco Pérola' },
  { id: 'blue', hex: '#2563eb', label: 'Azul Mônaco' },
  { id: 'emerald', hex: '#10b981', label: 'Verde Esmeralda' }
];

export const CARS_CATALOG = [
  {
    id: 'bike-base',
    name: 'Bicicleta da Quebrada',
    price: 0,
    prestige: 2,
    kind: 'bike',
    desc: 'Companheira fiel para ir ao terrão e ao treino.'
  },
  {
    id: 'hatch-10',
    name: 'Hatch Compacto 1.0',
    price: 9500,
    prestige: 12,
    kind: 'hatch',
    desc: 'Primeiro carro próprio — liberdade para ir ao CT!'
  },
  {
    id: 'hatch-gt',
    name: 'Hatch Turbo GT',
    price: 21000,
    prestige: 19,
    kind: 'hatch',
    desc: 'Esportivo compacto ágil e estiloso na saída do treino.'
  },
  {
    id: 'sedan-exec',
    name: 'Sedan Turbo Executivo',
    price: 36000,
    prestige: 26,
    kind: 'sedan',
    desc: 'Conforto e presença de titular profissional.'
  },
  {
    id: 'picape-4x4',
    name: 'Picape 4x4 Luxo',
    price: 64000,
    prestige: 35,
    kind: 'suv',
    desc: 'Força e espaço de sobra para levar a família toda.'
  },
  {
    id: 'suv-blindado',
    name: 'SUV Esportivo Luxo',
    price: 92000,
    prestige: 45,
    kind: 'suv',
    desc: 'Imponente, espaçoso e blindado para a família.'
  },
  {
    id: 'coupe-gt',
    name: 'Coupé Alemão GT',
    price: 210000,
    prestige: 72,
    kind: 'coupe',
    desc: 'Motor biturbo e linhas agressivas de craque europeu.'
  },
  {
    id: 'supercar-v12',
    name: 'Hypercar V12 Carbono',
    price: 490000,
    prestige: 110,
    kind: 'supercar',
    desc: 'Obra de arte sobre rodas — ícone mundial de mídia.'
  },
  {
    id: 'hypercar-lenda',
    name: 'Hypercar Edição Lenda',
    price: 850000,
    prestige: 155,
    kind: 'supercar',
    desc: 'Edição exclusiva para campeões mundiais e Bolas de Ouro.'
  }
];

const LIFESTYLE_TITLES = [
  'Simples da Vila',
  'Jovem Sonhador',
  'Em Ascensão',
  'Estrela da Base',
  'Vida de Titular',
  'Destaque Nacional',
  'Astro de Elite',
  'Ícone Europeu',
  'Magnata da Bola',
  'Superstar Global'
];

export function getHomeById(id) {
  return HOMES_CATALOG.find((h) => h.id === id) || HOMES_CATALOG[0];
}

export function getCarById(id) {
  return CARS_CATALOG.find((c) => c.id === id) || CARS_CATALOG[0];
}

export function getFurnitureById(id) {
  return FURNITURE_CATALOG.find((f) => f.id === id) || null;
}

export function ensureLifestyleFields(career) {
  if (!career) return career;
  if (!career.lifestyle || typeof career.lifestyle !== 'object') {
    career.lifestyle = {
      homeId: 'casa-quebrada',
      ownedHomes: ['casa-quebrada'],
      carId: 'bike-base',
      ownedCars: ['bike-base'],
      carColor: '#dc2626',
      ownedFurniture: ['sofa-simples', 'tv-basica', 'cama-simples'],
      equippedFurniture: {
        sofa: 'sofa-simples',
        media: 'tv-basica',
        bed: 'cama-simples',
        gym: null,
        leisure: null
      },
      familyJoy: 65,
      activityWeek: -1
    };
  }
  const ls = career.lifestyle;
  if (!Array.isArray(ls.ownedHomes) || ls.ownedHomes.length === 0) ls.ownedHomes = ['casa-quebrada'];
  if (!ls.homeId || !ls.ownedHomes.includes(ls.homeId)) ls.homeId = ls.ownedHomes[0];
  if (!Array.isArray(ls.ownedCars) || ls.ownedCars.length === 0) ls.ownedCars = ['bike-base'];
  if (!ls.carId || !ls.ownedCars.includes(ls.carId)) ls.carId = ls.ownedCars[0];
  if (!ls.carColor) ls.carColor = '#dc2626';
  if (!Array.isArray(ls.ownedFurniture) || ls.ownedFurniture.length === 0) {
    ls.ownedFurniture = ['sofa-simples', 'tv-basica', 'cama-simples'];
  }
  if (!ls.equippedFurniture || typeof ls.equippedFurniture !== 'object') {
    ls.equippedFurniture = { sofa: 'sofa-simples', media: 'tv-basica', bed: 'cama-simples', gym: null, leisure: null };
  }
  if (typeof ls.familyJoy !== 'number') ls.familyJoy = 65;
  if (typeof ls.activityWeek !== 'number') ls.activityWeek = -1;
  return career;
}

export function getLifestyleBonuses(career) {
  if (!career) {
    return {
      level: 1,
      title: LIFESTYLE_TITLES[0],
      comfort: 10,
      prestige: 5,
      familyJoy: 65,
      dailyEnergyBonus: 0,
      trainXpMult: 1.0,
      sponsorMult: 1.0
    };
  }
  ensureLifestyleFields(career);
  const ls = career.lifestyle;
  const home = getHomeById(ls.homeId);
  const car = getCarById(ls.carId);

  let comfort = home.comfort;
  let prestige = home.prestige + car.prestige;
  let dailyEnergyBonus = home.energyBonus;
  let trainXpPct = 0;

  Object.values(ls.equippedFurniture).forEach((itemId) => {
    if (!itemId) return;
    const item = getFurnitureById(itemId);
    if (!item) return;
    comfort += item.comfort;
    prestige += item.prestige;
    dailyEnergyBonus += item.energyBonus;
    trainXpPct += item.trainXpPct;
  });

  const clampedEnergy = Math.min(15, dailyEnergyBonus);
  const trainXpMult = Math.min(1.28, Number((1 + trainXpPct / 100).toFixed(2)));
  const sponsorMult = Math.min(1.45, Number((1 + prestige / 650).toFixed(2)));
  const totalScore = comfort + prestige;
  const level = Math.max(1, Math.min(10, 1 + Math.floor(totalScore / 38)));

  return {
    level,
    title: LIFESTYLE_TITLES[level - 1] || LIFESTYLE_TITLES[0],
    comfort,
    prestige,
    familyJoy: Math.round(ls.familyJoy),
    dailyEnergyBonus: clampedEnergy,
    trainXpMult,
    sponsorMult
  };
}

export function calculatePatrimonioTotal(career, investmentsCatalog = []) {
  if (!career) return 0;
  ensureLifestyleFields(career);
  const ls = career.lifestyle;
  let total = Math.max(0, Number(career.wallet) || 0);
  (ls.ownedHomes || []).forEach((id) => {
    total += getHomeById(id)?.price || 0;
  });
  (ls.ownedCars || []).forEach((id) => {
    total += getCarById(id)?.price || 0;
  });
  (ls.ownedFurniture || []).forEach((id) => {
    total += getFurnitureById(id)?.price || 0;
  });
  if (Array.isArray(career.investments) && Array.isArray(investmentsCatalog)) {
    career.investments.forEach((id) => {
      const inv = investmentsCatalog.find((x) => x.id === id);
      if (inv) total += inv.price || 0;
    });
  }
  return Math.round(total);
}

export function buyOrSelectHome(career, homeId) {
  ensureLifestyleFields(career);
  const home = HOMES_CATALOG.find((h) => h.id === homeId);
  if (!home) return { ok: false, message: 'Imóvel não encontrado.' };

  const ls = career.lifestyle;
  const owned = ls.ownedHomes.includes(homeId);
  if (!owned) {
    if ((career.wallet || 0) < home.price) {
      return { ok: false, message: `Saldo insuficiente! Faltam ${formatMoneyBRL(home.price - (career.wallet || 0))}.` };
    }
    career.wallet -= home.price;
    ls.ownedHomes.push(homeId);
    ls.familyJoy = Math.min(100, ls.familyJoy + 12);
    career.fanSupport = Math.min(100, (career.fanSupport || 0) + 4);
  }
  ls.homeId = homeId;
  return {
    ok: true,
    purchased: !owned,
    home,
    message: owned ? `Agora você está morando em: ${home.name}!` : `Imóvel comprado! Bem-vindo a ${home.name}!`
  };
}

export function buyOrEquipFurniture(career, itemId) {
  ensureLifestyleFields(career);
  const item = getFurnitureById(itemId);
  if (!item) return { ok: false, message: 'Móvel não encontrado.' };

  const ls = career.lifestyle;
  const owned = ls.ownedFurniture.includes(itemId);
  if (!owned) {
    if ((career.wallet || 0) < item.price) {
      return { ok: false, message: `Saldo insuficiente! Faltam ${formatMoneyBRL(item.price - (career.wallet || 0))}.` };
    }
    career.wallet -= item.price;
    ls.ownedFurniture.push(itemId);
    if (item.familyBonus > 0) {
      ls.familyJoy = Math.min(100, ls.familyJoy + Math.round(item.familyBonus * 0.6));
    }
  }
  ls.equippedFurniture[item.slot] = itemId;
  return {
    ok: true,
    purchased: !owned,
    item,
    message: owned ? `${item.name} equipado na sua Casa 3D!` : `Comprou e mobiliou: ${item.name}!`
  };
}

export function buyOrSelectCar(career, carId) {
  ensureLifestyleFields(career);
  const car = CARS_CATALOG.find((c) => c.id === carId);
  if (!car) return { ok: false, message: 'Veículo não encontrado.' };

  const ls = career.lifestyle;
  const owned = ls.ownedCars.includes(carId);
  if (!owned) {
    if ((career.wallet || 0) < car.price) {
      return { ok: false, message: `Saldo insuficiente! Faltam ${formatMoneyBRL(car.price - (career.wallet || 0))}.` };
    }
    career.wallet -= car.price;
    ls.ownedCars.push(carId);
    career.fanSupport = Math.min(100, (career.fanSupport || 0) + 3);
  }
  ls.carId = carId;
  return {
    ok: true,
    purchased: !owned,
    car,
    message: owned ? `${car.name} estacionado na garagem 3D!` : `Comprou ${car.name}! Já está na sua garagem 3D!`
  };
}

export function paintSelectedCar(career, hex) {
  ensureLifestyleFields(career);
  career.lifestyle.carColor = hex;
  return { ok: true, color: hex, message: 'Pintura do veículo atualizada na garagem 3D!' };
}

export function doFamilyLifestyleAction(career, actionId) {
  ensureLifestyleFields(career);
  const ls = career.lifestyle;
  const curWeek = career.calendar?.week || 1;
  if (ls.activityWeek === curWeek) {
    return { ok: false, message: 'Você já realizou um evento de estilo de vida nesta semana.' };
  }

  if (actionId === 'family_dinner') {
    const cost = 300;
    if ((career.wallet || 0) < cost) {
      return { ok: false, message: `Jantar em família custa ${formatMoneyBRL(cost)}.` };
    }
    career.wallet -= cost;
    ls.activityWeek = curWeek;
    ls.familyJoy = Math.min(100, ls.familyJoy + 8);
    career.energy = Math.min(100, (career.energy || 50) + 10);
    return { ok: true, message: 'Jantar com Dona Helena! Família +8 e Energia +10.' };
  }

  if (actionId === 'team_bbq') {
    const cost = 900;
    if ((career.wallet || 0) < cost) {
      return { ok: false, message: `Churrasco com o elenco custa ${formatMoneyBRL(cost)}.` };
    }
    career.wallet -= cost;
    ls.activityWeek = curWeek;
    career.squadMorale = Math.min(100, (career.squadMorale || 50) + 8);
    career.coachTrust = Math.min(100, (career.coachTrust || 50) + 4);
    ls.familyJoy = Math.min(100, ls.familyJoy + 4);
    return { ok: true, message: 'Resenha em casa! Moral do elenco +8 e Técnico +4.' };
  }

  return { ok: false, message: 'Ação inválida.' };
}

/* =====================================================================
 * Construtor do Diorama 3D Interativo (Casa + Móveis + Troféus + Carro)
 * ===================================================================== */

function makeFloorTexture(hex, kind) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 256, 256);

  if (kind === 'wood') {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, 256, 32);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  } else if (kind === 'marble') {
    ctx.strokeStyle = 'rgba(148,163,184,0.34)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 42, 0);
      ctx.bezierCurveTo(i * 42 + 24, 90, i * 42 - 22, 170, i * 42 + 12, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(212,175,55,0.22)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g <= 256; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(256, g);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= 256; g += 32) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(256, g);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function buildSofa3D(variantId, mat) {
  const g = new THREE.Group();
  const isItalian = variantId === 'living-italiano';
  const isLeather = variantId === 'sofa-couro';

  const upholstery = mat(
    new THREE.MeshStandardMaterial({
      color: isItalian ? '#f8fafc' : isLeather ? '#9a5b32' : '#475569',
      roughness: isLeather ? 0.42 : 0.78,
      metalness: isLeather ? 0.08 : 0.02
    })
  );
  const accent = mat(
    new THREE.MeshStandardMaterial({
      color: isItalian ? '#a3e635' : isLeather ? '#facc15' : '#94a3b8',
      roughness: 0.65
    })
  );
  const wood = mat(new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.6 }));

  // Area rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(isItalian ? 2.5 : 2.0, 0.03, isItalian ? 1.85 : 1.45),
    mat(new THREE.MeshStandardMaterial({ color: isItalian ? '#1e293b' : '#334155', roughness: 0.92 }))
  );
  rug.position.set(0, 0.015, 0.35);
  rug.receiveShadow = true;
  g.add(rug);

  // Sofa main seat & backrest
  const seatW = isItalian ? 2.15 : isLeather ? 1.8 : 1.55;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(seatW, 0.32, 0.78), upholstery);
  seat.position.set(0, 0.24, 0);
  seat.castShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(seatW, 0.56, 0.18), upholstery);
  back.position.set(0, 0.56, 0.32);
  back.castShadow = true;
  g.add(back);

  [-seatW * 0.5 + 0.09, seatW * 0.5 - 0.09].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.8), upholstery);
    arm.position.set(ax, 0.34, 0);
    arm.castShadow = true;
    g.add(arm);
  });

  // L-shaped chaise for Italian living set
  if (isItalian) {
    const chaise = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.95), upholstery);
    chaise.position.set(0.7, 0.24, -0.78);
    chaise.castShadow = true;
    g.add(chaise);
  }

  // Throw pillows
  [-0.5, 0.5].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.12), accent);
    p.position.set(px, 0.5, 0.18);
    p.rotation.x = -0.22;
    g.add(p);
  });

  // Coffee table
  if (isLeather || isItalian) {
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(isItalian ? 1.1 : 0.85, 0.06, 0.52),
      isItalian
        ? mat(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.18, metalness: 0.22 }))
        : wood
    );
    tableTop.position.set(-0.15, 0.28, -0.82);
    tableTop.castShadow = true;
    const legs = new THREE.Mesh(
      new THREE.BoxGeometry(isItalian ? 0.72 : 0.55, 0.26, 0.34),
      mat(new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.6, roughness: 0.35 }))
    );
    legs.position.set(-0.15, 0.13, -0.82);
    g.add(tableTop, legs);
  }

  return g;
}

function buildMedia3D(variantId, mat, nightMode = false) {
  const g = new THREE.Group();
  const isGamer = variantId === 'arena-gamer';
  const isOled = variantId === 'cinema-oled';

  const rackMat = mat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.25 }));
  const rack = new THREE.Mesh(new THREE.BoxGeometry(isGamer ? 2.4 : isOled ? 2.0 : 1.3, 0.42, 0.42), rackMat);
  rack.position.set(0, 0.21, 0);
  rack.castShadow = true;
  g.add(rack);

  const screenW = isGamer ? 2.1 : isOled ? 1.85 : 1.0;
  const screenH = isGamer ? 1.02 : isOled ? 0.96 : 0.58;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.08, screenH + 0.08, 0.07),
    mat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 }))
  );
  frame.position.set(0, 0.92, -0.06);
  const screenColor = isGamer ? '#0284c7' : isOled ? '#1e3a8a' : '#334155';
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(screenW, screenH),
    mat(new THREE.MeshStandardMaterial({
      color: screenColor,
      emissive: isGamer ? '#0ea5e9' : isOled ? '#3b82f6' : '#475569',
      emissiveIntensity: nightMode ? (isGamer ? 0.95 : 0.8) : 0.3,
      roughness: 0.2
    }))
  );
  screen.position.set(0, 0.92, -0.02);
  g.add(frame, screen);

  // Subtle green football pitch glow inside TV screen
  const fieldStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(screenW * 0.88, screenH * 0.45),
    mat(new THREE.MeshStandardMaterial({
      color: isGamer ? '#a3e635' : '#22c55e',
      emissive: isGamer ? '#84cc16' : '#16a34a',
      emissiveIntensity: nightMode ? 0.88 : 0.35,
      roughness: 0.25
    }))
  );
  fieldStrip.position.set(0, 0.78, -0.015);
  g.add(fieldStrip);

  if (isOled || isGamer) {
    const spkMat = mat(new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.35, metalness: 0.5 }));
    const ledMat = mat(new THREE.MeshBasicMaterial({ color: isGamer ? '#a3e635' : '#facc15' }));
    [-screenW * 0.58, screenW * 0.58].forEach((sx) => {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.22), spkMat);
      tower.position.set(sx, 0.52, 0.02);
      tower.castShadow = true;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.82, 0.02), ledMat);
      strip.position.set(sx, 0.55, 0.14);
      g.add(tower, strip);
    });
  }

  if (isGamer) {
    // Racing / gaming chair facing screen
    const chair = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.72, 0.42),
      mat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 }))
    );
    chair.position.set(0.1, 0.38, 1.05);
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.12, 0.05),
      mat(new THREE.MeshBasicMaterial({ color: '#a3e635' }))
    );
    rim.position.set(0.1, 0.68, 1.24);
    g.add(chair, rim);
  }

  return g;
}

function buildBed3D(variantId, mat) {
  const g = new THREE.Group();
  const isCrio = variantId === 'suite-crio';
  const isQueen = variantId === 'cama-queen';
  const bw = isCrio ? 1.85 : isQueen ? 1.55 : 1.05;
  const bd = isCrio ? 2.0 : 1.85;

  const frameMat = mat(new THREE.MeshStandardMaterial({ color: isCrio ? '#1e293b' : '#4a2e1d', roughness: 0.5 }));
  const frame = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.1, 0.24, bd + 0.1), frameMat);
  frame.position.y = 0.14;
  frame.castShadow = true;
  g.add(frame);

  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(bw, 0.22, bd),
    mat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }))
  );
  mattress.position.y = 0.35;
  g.add(mattress);

  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(bw + 0.02, 0.23, bd * 0.62),
    mat(new THREE.MeshStandardMaterial({ color: isCrio ? '#0f172a' : isQueen ? '#1d4ed8' : '#16a34a', roughness: 0.78 }))
  );
  blanket.position.set(0, 0.36, bd * 0.19);
  g.add(blanket);

  const headb = new THREE.Mesh(
    new THREE.BoxGeometry(bw + 0.12, 0.82, 0.12),
    mat(new THREE.MeshStandardMaterial({ color: isCrio ? '#334155' : '#6b4226', roughness: 0.55 }))
  );
  headb.position.set(0, 0.48, -bd * 0.5);
  g.add(headb);

  const pillowXs = isCrio || isQueen ? [-bw * 0.24, bw * 0.24] : [0];
  pillowXs.forEach((px) => {
    const pil = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.11, 0.28),
      mat(new THREE.MeshStandardMaterial({ color: isCrio ? '#a3e635' : '#e2e8f0', roughness: 0.85 }))
    );
    pil.position.set(px, 0.5, -bd * 0.31);
    g.add(pil);
  });

  if (isCrio) {
    // Sleek vertical cryo-recovery pod next to bed
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.4, 1.55, 16),
      mat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.55, roughness: 0.2 }))
    );
    pod.position.set(1.28, 0.78, -0.45);
    pod.castShadow = true;
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.39, 0.18, 16),
      mat(new THREE.MeshBasicMaterial({ color: '#38bdf8' }))
    );
    glow.position.set(1.28, 1.12, -0.45);
    g.add(pod, glow);
  }

  return g;
}

function buildGym3D(variantId, mat) {
  const g = new THREE.Group();
  const darkMetal = mat(new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.7, roughness: 0.3 }));
  const matColor = variantId === 'ct-privado' ? '#a3e635' : variantId === 'academia-pro' ? '#2563eb' : '#22c55e';

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.04, 1.35),
    mat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.92 }))
  );
  pad.position.y = 0.02;
  g.add(pad);

  const yoga = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.03, 1.05),
    mat(new THREE.MeshStandardMaterial({ color: matColor, roughness: 0.8 }))
  );
  yoga.position.set(-0.35, 0.05, 0);
  g.add(yoga);

  if (variantId === 'kit-treino') {
    [-0.1, 0.18].forEach((dz) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), darkMetal);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0.35, 0.09, dz);
      g.add(bar);
    });
  } else {
    // Bench press & barbell rack
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 1.0), darkMetal);
    bench.position.set(0.28, 0.38, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 10), darkMetal);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0.28, 0.86, -0.3);
    [-0.58, 0.58].forEach((wx) => {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14),
        mat(new THREE.MeshStandardMaterial({ color: matColor, roughness: 0.45 }))
      );
      plate.rotation.z = Math.PI / 2;
      plate.position.set(0.28 + wx, 0.86, -0.3);
      g.add(plate);
    });
    g.add(bench, bar);

    if (variantId === 'ct-privado') {
      const bike = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.62), darkMetal);
      bike.position.set(-0.42, 0.4, -0.2);
      g.add(bike);
    }
  }

  return g;
}

function buildLeisure3D(variantId, trophyCount, mat) {
  const g = new THREE.Group();
  const brick = mat(new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.88 }));
  const metal = mat(new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.35 }));
  const gold = mat(new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.88, roughness: 0.18 }));

  if (variantId === 'churrasqueira') {
    const grill = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.62), brick);
    grill.position.set(0, 0.68, 0);
    grill.castShadow = true;
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.45), metal);
    grate.position.set(0, 0.86, 0.14);
    g.add(grill, grate);
    return g;
  }

  if (variantId === 'espaco-gourmet') {
    // Pool table with crisp emerald felt
    const tableBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.52, 0.92), metal);
    tableBase.position.set(0, 0.28, 0);
    tableBase.castShadow = true;
    const felt = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.05, 0.76),
      mat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.88 }))
    );
    felt.position.set(0, 0.56, 0);
    g.add(tableBase, felt);
    return g;
  }

  // Galeria de Troféus VIP with real 3D golden trophy cups!
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.36, 0.52), metal);
  cabinet.position.set(0, 0.18, 0);
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 1.15, 0.44),
    mat(new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.26, roughness: 0.12, metalness: 0.3 }))
  );
  shelf.position.set(0, 0.92, -0.02);
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.52), gold);
  topTrim.position.set(0, 1.52, 0);
  g.add(cabinet, shelf, topTrim);

  const cupCount = Math.max(1, Math.min(8, Number(trophyCount) || 1));
  for (let i = 0; i < cupCount; i += 1) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const cx = -0.62 + col * 0.41;
    const cy = 0.46 + row * 0.48;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), metal);
    base.position.set(cx, cy, 0);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.04, 0.22, 10), gold);
    cup.position.set(cx, cy + 0.14, 0);
    cup.castShadow = true;
    g.add(base, cup);
  }
  return g;
}

function buildVehicle3D(car, paintHex, mat, nightMode = false) {
  const g = new THREE.Group();
  const tireMat = mat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.88 }));
  const rimMat = mat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.8, roughness: 0.25 }));

  if (car.kind === 'bike') {
    const frameMat = mat(new THREE.MeshStandardMaterial({ color: paintHex, metalness: 0.65, roughness: 0.28 }));
    [-0.58, 0.58].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 20), tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(0, 0.36, wz);
      wheel.castShadow = true;
      g.add(wheel);
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.15), frameMat);
    frame.position.set(0, 0.56, 0);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), frameMat);
    stem.position.set(0, 0.72, -0.45);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.05), tireMat);
    bar.position.set(0, 0.94, -0.45);
    g.add(frame, stem, bar);
    return g;
  }

  const paintMat = mat(new THREE.MeshStandardMaterial({ color: paintHex, metalness: 0.68, roughness: 0.22 }));
  const glassMat = mat(new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.9, roughness: 0.08 }));
  const carbonMat = mat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.4 }));
  const headMat = mat(nightMode
    ? new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fef08a', emissiveIntensity: 1.4, roughness: 0.1 })
    : new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
  const tailMat = mat(nightMode
    ? new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.2, roughness: 0.15 })
    : new THREE.MeshBasicMaterial({ color: '#ef4444' }));

  const dims =
    car.kind === 'hatch'
      ? { w: 1.62, l: 3.1, h: 0.52, cabH: 0.56, cabL: 1.75, cabZ: 0.15, r: 0.29 }
      : car.kind === 'sedan'
        ? { w: 1.76, l: 3.85, h: 0.52, cabH: 0.5, cabL: 1.85, cabZ: 0.08, r: 0.31 }
        : car.kind === 'suv'
          ? { w: 1.92, l: 4.1, h: 0.68, cabH: 0.66, cabL: 2.45, cabZ: 0.25, r: 0.38 }
          : car.kind === 'coupe'
            ? { w: 1.88, l: 3.9, h: 0.46, cabH: 0.42, cabL: 1.55, cabZ: 0.2, r: 0.32 }
            : { w: 1.98, l: 4.15, h: 0.38, cabH: 0.36, cabL: 1.55, cabZ: 0.12, r: 0.33 };

  const body = new THREE.Mesh(new THREE.BoxGeometry(dims.w, dims.h, dims.l), paintMat);
  body.position.y = dims.r + dims.h * 0.42;
  body.castShadow = true;
  g.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.84, dims.cabH, dims.cabL), glassMat);
  cabin.position.set(0, body.position.y + dims.h * 0.5 + dims.cabH * 0.42, dims.cabZ);
  cabin.castShadow = true;
  g.add(cabin);

  // Roof cap painted
  const roof = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.8, 0.06, dims.cabL * 0.72), paintMat);
  roof.position.set(0, cabin.position.y + dims.cabH * 0.5, dims.cabZ + 0.06);
  g.add(roof);

  // Carbon splitter & rear wing for GT / Hypercar
  if (car.kind === 'coupe' || car.kind === 'supercar') {
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(dims.w + 0.06, 0.08, 0.38), carbonMat);
    splitter.position.set(0, dims.r * 0.58, -dims.l * 0.5);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.96, 0.06, 0.32), carbonMat);
    wing.position.set(0, body.position.y + dims.h * 0.5 + (car.kind === 'supercar' ? 0.36 : 0.2), dims.l * 0.44);
    g.add(splitter, wing);
  }

  // Headlights & taillights (+ night beams)
  [-dims.w * 0.34, dims.w * 0.34].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.04), headMat);
    hl.position.set(lx, body.position.y + 0.08, -dims.l * 0.5 - 0.01);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.04), tailMat);
    tl.position.set(lx, body.position.y + 0.1, dims.l * 0.5 + 0.01);
    g.add(hl, tl);
    if (nightMode) {
      const beam = new THREE.PointLight('#fef9c3', 0.55, 4.2);
      beam.position.set(lx, body.position.y + 0.12, -dims.l * 0.5 - 0.35);
      g.add(beam);
    }
  });

  // 4 Wheels + alloy rims
  const wheelZ = dims.l * 0.32;
  [-dims.w * 0.48, dims.w * 0.48].forEach((wx) => {
    [-wheelZ, wheelZ].forEach((wz) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(dims.r, dims.r, 0.24, 18), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, dims.r, wz);
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(dims.r * 0.6, dims.r * 0.6, 0.26, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx, dims.r, wz);
      g.add(tire, rim);
    });
  });

  return g;
}

function buildFramedJersey3D(jersey, mat) {
  const g = new THREE.Group();
  const goldMat = mat(new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.82, roughness: 0.22 }));
  const backingMat = mat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72 }));
  const shirtMat = mat(new THREE.MeshStandardMaterial({ color: jersey.color || '#16a34a', roughness: 0.6 }));
  const trimMat = mat(new THREE.MeshStandardMaterial({ color: jersey.trim || '#f8fafc', roughness: 0.5 }));

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.04), goldMat);
  const backing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.54, 0.045), backingMat);
  backing.position.z = 0.005;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.03), shirtMat);
  torso.position.set(0, -0.02, 0.025);
  const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.028), shirtMat);
  sleeveL.position.set(-0.17, 0.08, 0.025);
  sleeveL.rotation.z = 0.32;
  const sleeveR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.028), shirtMat);
  sleeveR.position.set(0.17, 0.08, 0.025);
  sleeveR.rotation.z = -0.32;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.034), trimMat);
  stripe.position.set(0, 0.04, 0.026);

  g.add(frame, backing, torso, sleeveL, sleeveR, stripe);
  return g;
}

export function buildLifestyleDiorama(lifestyle, trophyCount = 0, options = {}) {
  const root = new THREE.Group();
  const disposables = { textures: [], materials: [], geometries: [] };
  const trackMat = (m) => {
    disposables.materials.push(m);
    return m;
  };
  const trackTex = (t) => {
    disposables.textures.push(t);
    return t;
  };

  const nightMode = Boolean(options.nightMode);
  const playerCfg = options.playerConfig || null;
  const jerseys = Array.isArray(options.jerseys) ? options.jerseys : [];

  const home = getHomeById(lifestyle?.homeId);
  const car = getCarById(lifestyle?.carId);
  const eq = lifestyle?.equippedFurniture || {};

  // Architectural base plinth
  const grassBase = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.34, 8.2),
    trackMat(new THREE.MeshStandardMaterial({ color: nightMode ? '#0f2916' : '#2e7d32', roughness: 0.9 }))
  );
  grassBase.position.set(0, -0.17, 0);
  grassBase.receiveShadow = true;
  root.add(grassBase);

  // Cutaway interior home floor (x: -4.9..+1.7, z: -3.2..+2.2)
  const floorKind = home.id === 'mansao-fc' || home.id === 'palacio-euro' ? 'marble' : home.id === 'apto-moderno' || home.id === 'vila-condominio' || home.id === 'cobertura-mar' ? 'wood' : 'tile';
  const floorTex = trackTex(makeFloorTexture(home.floorColor, floorKind));
  const floorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.14, 5.4),
    trackMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: floorKind === 'marble' ? 0.24 : 0.72, metalness: floorKind === 'marble' ? 0.15 : 0.04 }))
  );
  floorMesh.position.set(-1.6, 0.07, -0.5);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Back & Left cutaway walls
  const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: nightMode ? home.wallColor : '#ffffff', roughness: 0.75 }));
  const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: home.id === 'mansao-fc' || home.id === 'palacio-euro' ? '#a3e635' : '#334155', roughness: 0.45 }));

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.55, 0.18), wallMat);
  backWall.position.set(-1.6, 1.38, -3.2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 5.4), wallMat);
  leftWall.position.set(-4.95, 1.38, -0.5);
  leftWall.castShadow = true;
  root.add(leftWall);

  // Accent crown trim along cutaway top
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(6.86, 0.1, 0.24), trimMat);
  backTrim.position.set(-1.6, 2.66, -3.2);
  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 5.46), trimMat);
  leftTrim.position.set(-4.95, 2.66, -0.5);
  root.add(backTrim, leftTrim);

  // Interior window on left wall (dark sky at night, sky blue by day)
  const windowGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.15),
    trackMat(new THREE.MeshBasicMaterial({ color: nightMode ? '#0f172a' : '#7dd3fc' }))
  );
  windowGlass.rotation.y = Math.PI / 2;
  windowGlass.position.set(-4.85, 1.55, -0.6);
  root.add(windowGlass);

  // Subtle room divider strip between living & bedroom
  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 2.1), wallMat);
  divider.position.set(-1.35, 0.72, -2.1);
  root.add(divider);

  // Night Mode warm interior lights & garage accent
  if (nightMode) {
    const livingLight = new THREE.PointLight('#fde68a', 0.95, 7.5);
    livingLight.position.set(-2.8, 2.2, -1.2);
    const bedLight = new THREE.PointLight('#fde68a', 0.95, 7.5);
    bedLight.position.set(0.2, 2.2, -1.2);
    const garageLight = new THREE.PointLight('#38bdf8', 0.65, 6.0);
    garageLight.position.set(3.65, 2.3, -0.2);
    root.add(livingLight, bedLight, garageLight);
  }

  // Up to 5 gold-framed historic championship jerseys on back cutaway wall
  const fallbackPalette = [
    { color: '#16a34a', trim: '#facc15' },
    { color: '#2563eb', trim: '#f8fafc' },
    { color: '#dc2626', trim: '#0f172a' },
    { color: '#facc15', trim: '#14532d' },
    { color: '#0f172a', trim: '#a3e635' }
  ];
  const jerseyList = jerseys.length
    ? jerseys.slice(0, 5)
    : Array.from({ length: Math.min(5, Math.max(0, Number(trophyCount) || 0)) }, (_, idx) => fallbackPalette[idx % fallbackPalette.length]);
  const wallSlotsX = [-4.1, -3.3, -2.5, -0.5, 0.3];
  jerseyList.forEach((j, idx) => {
    const frameObj = buildFramedJersey3D(j, trackMat);
    frameObj.position.set(wallSlotsX[idx], 1.82, -3.09);
    root.add(frameObj);
  });

  // Pool courtyard for Condo Villa & Mansion!
  if (home.hasPool) {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.08, 1.65),
      trackMat(new THREE.MeshStandardMaterial({ color: home.infinityPool ? '#e2e8f0' : '#a16207', roughness: 0.7 }))
    );
    deck.position.set(-1.6, 0.05, 3.05);
    const poolWater = new THREE.Mesh(
      new THREE.BoxGeometry(home.infinityPool ? 3.5 : 3.0, 0.11, 1.2),
      trackMat(new THREE.MeshStandardMaterial({
        color: nightMode ? '#06b6d4' : '#22d3ee',
        emissive: nightMode ? '#0284c7' : '#06b6d4',
        emissiveIntensity: nightMode ? 0.82 : 0.45,
        roughness: 0.1,
        metalness: 0.15
      }))
    );
    poolWater.position.set(-1.6, 0.08, 3.08);
    root.add(deck, poolWater);
  }

  // Place equipped 3D furniture in each room zone!
  if (eq.sofa) {
    const sofa = buildSofa3D(eq.sofa, trackMat);
    sofa.position.set(-3.1, 0.14, -0.65);
    root.add(sofa);
  }
  if (eq.media) {
    const media = buildMedia3D(eq.media, trackMat, nightMode);
    media.position.set(-3.1, 0.14, -2.85);
    root.add(media);
  }
  if (eq.bed) {
    const bed = buildBed3D(eq.bed, trackMat);
    bed.position.set(0.05, 0.14, -1.8);
    root.add(bed);
  }
  if (eq.gym) {
    const gym = buildGym3D(eq.gym, trackMat);
    gym.position.set(-3.65, 0.14, 1.28);
    root.add(gym);
  }
  if (eq.leisure) {
    const leisure = buildLeisure3D(eq.leisure, trophyCount, trackMat);
    leisure.position.set(0.45, 0.14, 1.1);
    root.add(leisure);
  }

  // Living 3D Avatars inside the house (scaled 0.78 to fit cutaway walls)
  try {
    const heroAvatar = buildPlayerModel({
      ...(playerCfg || {}),
      shirtColor: '#1e293b',
      trimColor: '#a3e635',
      shortsColor: '#0f172a',
      socksColor: '#f8fafc',
      bootColor: '#f8fafc',
      jerseyNumber: playerCfg?.jerseyNumber || 10,
      jerseyName: '',
      customKit: null
    });
    heroAvatar.scale.setScalar(0.78);
    heroAvatar.position.set(-2.15, 0.14, 0.25);
    heroAvatar.rotation.y = 0.25;
    animatePlayerPose(heroAvatar, 'cel_arms', 0.6);
    root.add(heroAvatar);

    if ((lifestyle?.familyJoy ?? 65) >= 65 || trophyCount >= 1 || Boolean(options.hasRecentEvent)) {
      const visitorAvatar = buildPlayerModel({
        shirtColor: trophyCount >= 1 ? '#facc15' : '#7c3aed',
        trimColor: '#f8fafc',
        shortsColor: '#1e293b',
        socksColor: '#1e293b',
        skinTone: '#8e5531',
        hairStyle: trophyCount >= 1 ? 'braids' : 'curls',
        hairColor: '#1c1816',
        jerseyNumber: 7,
        jerseyName: '',
        customKit: null
      });
      visitorAvatar.scale.setScalar(0.76);
      visitorAvatar.position.set(-0.95, 0.14, 0.42);
      visitorAvatar.rotation.y = -0.35;
      animatePlayerPose(visitorAvatar, 'callForBall', 1.1);
      root.add(visitorAvatar);
    }
  } catch {
    // Headless environments without canvas/texture support safely skip avatar build
  }

  // Paved garage/driveway pad + 3D Vehicle
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.12, 5.4),
    trackMat(new THREE.MeshStandardMaterial({ color: home.id === 'mansao-fc' ? '#0f172a' : '#475569', roughness: home.id === 'mansao-fc' ? 0.28 : 0.85 }))
  );
  pad.position.set(3.65, 0.06, -0.4);
  pad.receiveShadow = true;
  root.add(pad);

  const vehicle = buildVehicle3D(car, lifestyle?.carColor || '#dc2626', trackMat, nightMode);
  vehicle.position.set(3.65, 0.12, -0.2);
  vehicle.rotation.y = -0.35;
  root.add(vehicle);

  // Subtle decorative potted palm / bush on right corner
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.34, 10),
    trackMat(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 }))
  );
  pot.position.set(1.65, 0.31, -2.75);
  const foliage = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.4, 0),
    trackMat(new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 }))
  );
  foliage.position.set(1.65, 0.82, -2.75);
  root.add(pot, foliage);

  root.userData.dispose = () => {
    const disposedMats = new Set();
    const disposedTexs = new Set();
    disposables.textures.forEach((t) => {
      if (t && !disposedTexs.has(t)) {
        t.dispose?.();
        disposedTexs.add(t);
      }
    });
    disposables.materials.forEach((m) => {
      if (m && !disposedMats.has(m)) {
        m.map?.dispose?.();
        m.dispose?.();
        disposedMats.add(m);
      }
    });
    root.traverse((obj) => {
      obj.geometry?.dispose?.();
      const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
      mats.forEach((m) => {
        if (!m || disposedMats.has(m)) return;
        if (m.map && !disposedTexs.has(m.map)) {
          m.map.dispose?.();
          disposedTexs.add(m.map);
        }
        m.dispose?.();
        disposedMats.add(m);
      });
    });
  };

  return root;
}
