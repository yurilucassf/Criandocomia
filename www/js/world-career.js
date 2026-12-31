/**
 * Etapa 5 — Mundo Vivo, Agentes, Investimentos, Química de Dupla,
 * Artilharia/Assistências da Liga, Clássicos, GingaGram, Imprensa, Lesão Leve & Museu.
 */

import { formatMoneyBRL } from './career-etapa3.js';

export const DIFFICULTY_MODES = {
  casual: { id: 'casual', label: 'Casual', aiMult: 0.86, rewardMult: 0.95 },
  craque: { id: 'craque', label: 'Craque', aiMult: 1.0, rewardMult: 1.0 },
  lenda: { id: 'lenda', label: 'Lenda', aiMult: 1.16, rewardMult: 1.22 }
};

export const AGENTS_CATALOG = [
  {
    id: 'tio-zeca',
    name: 'Tio Zeca (Família)',
    fee: 0,
    minOvr: 0,
    salaryMult: 1.0,
    bonusMult: 1.0,
    sponsorBoost: 1.0,
    unlockEurope: false,
    unlockChampions: false,
    cooldownCut: 0,
    desc: 'Conselheiro fiel desde o Terrão. Sem taxa.'
  },
  {
    id: 'camila-br',
    name: 'Camila Ribeiro · BR Sports',
    fee: 4500,
    minOvr: 60,
    salaryMult: 1.16,
    bonusMult: 1.15,
    sponsorBoost: 1.08,
    unlockEurope: false,
    unlockChampions: false,
    cooldownCut: 1,
    desc: '+16% salários/luvas e acesso fácil à Série A.'
  },
  {
    id: 'mendes-euro',
    name: 'Vítor Mendes · EuroPrime',
    fee: 22000,
    minOvr: 69,
    salaryMult: 1.32,
    bonusMult: 1.3,
    sponsorBoost: 1.16,
    unlockEurope: true,
    unlockChampions: false,
    cooldownCut: 1,
    desc: '+32% salários/luvas e garante propostas da Europa!'
  },
  {
    id: 'global-icon',
    name: 'Valência Global Icons',
    fee: 65000,
    minOvr: 77,
    salaryMult: 1.52,
    bonusMult: 1.5,
    sponsorBoost: 1.26,
    unlockEurope: true,
    unlockChampions: true,
    cooldownCut: 2,
    desc: '+52% contratos, gigantes da Champions e +26% imagem.'
  }
];

export const INVESTMENTS_CATALOG = [
  {
    id: 'quadra-vila',
    name: 'Reformar Quadra da Vila Esperança',
    price: 8500,
    weeklyIncome: 380,
    fanBonus: 8,
    familyBonus: 14,
    humilityBonus: 10,
    desc: 'Refletores e pintura na rua onde tudo começou (+R$ 380/sem).'
  },
  {
    id: 'instituto-terrao',
    name: 'Instituto Terrão São Jorge',
    price: 28000,
    weeklyIncome: 1250,
    fanBonus: 12,
    familyBonus: 16,
    humilityBonus: 14,
    desc: 'Escolinha gratuita para 120 jovens da várzea (+R$ 1.250/sem).'
  },
  {
    id: 'marca-ginga10',
    name: 'Marca Streetwear Ginga10',
    price: 75000,
    weeklyIncome: 3400,
    prestigeBonus: 18,
    stardomBonus: 14,
    followersBonus: 25000,
    desc: 'Linha própria de roupas e chuteiras casuais (+R$ 3.400/sem).'
  },
  {
    id: 'arenas-imoveis',
    name: 'Rede de Arenas & Imóveis VIP',
    price: 195000,
    weeklyIncome: 8800,
    prestigeBonus: 32,
    stardomBonus: 18,
    followersBonus: 60000,
    desc: 'Renda passiva de superstar para o pós-carreira (+R$ 8.800/sem).'
  }
];

const PARTNER_NAMES_BR = ['Cauã', 'Matheus', 'Rayan', 'Enzo', 'Vitor', 'Guilherme', 'Igor', 'Gabriel'];
const PARTNER_NAMES_EU = ['Luka', 'Theo', 'Marco', 'Niko', 'Dani', 'Santi', 'Hugo', 'Alex'];

const RIVAL_STAR_NAMES = {
  sub20: ['Pedrinho', 'Davi Lucas', 'Thalles', 'Kaio', 'Luizinho', 'Riquelme', 'Breno', 'Natan'],
  serieC: ['Alemão', 'Robinho', 'Yago', 'Cleber', 'Marquinhos', 'Júnior', 'Ruan', 'Bruno Silva'],
  serieB: ['Léo Gamalho', 'Gustavo', 'Aloísio', 'Vina', 'Borges', 'Chay', 'Ferreira', 'Diego'],
  serieA: ['Pedro Jr.', 'Estêvão B.', 'Arrasca', 'Paulinho', 'Veiga', 'Hulk M.', 'Luciano', 'Gerson'],
  europaLiga: ['Rafael L.', 'Kvarat', 'Gyökeres', 'Dybala', 'Nico W.', 'Lookman', 'Xavi S.', 'Frimpong'],
  championsElite: ['Mbappé J.', 'Vini Jr.', 'Belling.', 'Haaland', 'Yamal', 'Musiala', 'Wirtz', 'Saka']
};

export function getDifficultyConfig(modeId) {
  return DIFFICULTY_MODES[modeId] || DIFFICULTY_MODES.craque;
}

export function getAgentById(agentId) {
  return AGENTS_CATALOG.find((a) => a.id === agentId) || AGENTS_CATALOG[0];
}

export function formatFollowers(n) {
  const v = Math.max(0, Math.round(Number(n) || 0));
  if (v >= 1000000) return `${(v / 1000000).toFixed(1).replace('.', ',')} mi`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace('.', ',')} mil`;
  return String(v);
}

export function ensureSquadPartners(career) {
  if (!career) return [];
  const divId = career.season?.divisionId || 'sub20';
  const clubId = career.club?.id || career.season?.playerClubId || 'club';
  const isEuro = divId === 'europaLiga' || divId === 'championsElite';
  const needReset = !Array.isArray(career.squadPartners) || !career.squadPartners.length || career.squadPartnersClubId !== clubId;

  if (needReset) {
    const pool = isEuro ? PARTNER_NAMES_EU : PARTNER_NAMES_BR;
    const hash = Array.from(String(clubId)).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const n9 = pool[hash % pool.length];
    const n8 = pool[(hash + 3) % pool.length];
    career.squadPartners = [
      { id: 'p9', number: 9, name: n9, role: 'Artilheiro', skinTone: '#be7d52', hairStyle: 'short', chemistry: 48 },
      { id: 'p8', number: 8, name: n8, role: 'Armador', skinTone: '#dfa97f', hairStyle: 'fade', chemistry: 45 }
    ];
    career.squadPartnersClubId = clubId;
  }

  // Reunion with Biel (childhood street friend!) in Série A or Europe!
  const hasBiel = career.squadPartners.some((p) => p.id === 'p7-biel');
  if ((divId === 'serieA' || divId === 'europaLiga') && !hasBiel) {
    career.squadPartners.push({
      id: 'p7-biel',
      number: 7,
      name: 'Biel',
      role: 'Amigo da Rua',
      skinTone: '#8e5531',
      hairStyle: 'braids',
      chemistry: 72
    });
  }
  return career.squadPartners;
}

export function getPartnerChemistryMult(career) {
  const list = ensureSquadPartners(career);
  if (!list.length) return 1.0;
  const avg = list.reduce((acc, p) => acc + (p.chemistry || 45), 0) / list.length;
  return Number((0.95 + (avg / 100) * 0.25).toFixed(3));
}

export function recordPartnerChemistry(career, assists = 0, teamGoals = 0) {
  const list = ensureSquadPartners(career);
  const delta = Math.max(0, assists * 6 + teamGoals * 2);
  if (delta <= 0) return;
  list.forEach((p, idx) => {
    const bonus = idx === 0 && assists > 0 ? 2 : 0;
    p.chemistry = Math.min(100, Math.round((p.chemistry || 45) + delta + bonus));
  });
}

export function ensureSeasonLeaders(season) {
  if (!season || !Array.isArray(season.standings)) return [];
  const others = season.standings.filter((c) => c.id !== season.playerClubId);
  const poolClubs = others.length ? others : season.standings;

  if (Array.isArray(season.leaders) && season.leaders.length >= 6) {
    const uniqueCodes = new Set(season.leaders.map((l) => l.clubCode));
    if (uniqueCodes.size <= 1 && poolClubs.length > 1) {
      season.leaders.forEach((l, i) => {
        const club = poolClubs[i % poolClubs.length];
        if (club) {
          l.clubCode = club.code || 'RIV';
          l.clubName = club.name || 'Rival';
          l.strength = club.strength || l.strength || 72;
        }
      });
    }
    return season.leaders;
  }

  const divId = season.divisionId || 'sub20';
  const namePool = RIVAL_STAR_NAMES[divId] || RIVAL_STAR_NAMES.sub20;
  const leaders = [];

  for (let i = 0; i < 8; i += 1) {
    const club = poolClubs[i % Math.max(1, poolClubs.length)] || season.standings[0];
    leaders.push({
      id: `star-${divId}-${i}`,
      name: namePool[i % namePool.length],
      clubCode: club?.code || 'RIV',
      clubName: club?.name || 'Rival',
      strength: club?.strength || 72,
      goals: Math.max(0, (season.round || 1) > 1 ? Math.floor(Math.random() * (season.round - 1) * 0.55) : 0),
      assists: Math.max(0, (season.round || 1) > 1 ? Math.floor(Math.random() * (season.round - 1) * 0.42) : 0)
    });
  }
  season.leaders = leaders;
  return leaders;
}

export function simulateRoundLeaders(career) {
  const s = career?.season;
  if (!s) return;
  const leaders = ensureSeasonLeaders(s);
  const diff = getDifficultyConfig(career.difficultyMode);
  const goalRate = 0.42 * diff.aiMult;
  const assistRate = 0.31 * diff.aiMult;

  leaders.forEach((st) => {
    const strengthBoost = ((st.strength || 72) - 70) * 0.014;
    if (Math.random() < goalRate + strengthBoost) st.goals += 1;
    if (Math.random() < 0.16 * diff.aiMult) st.goals += 1;
    if (Math.random() < assistRate + strengthBoost * 0.5) st.assists += 1;
  });
}

export function getLeagueLeaderboards(career) {
  const s = career?.season;
  if (!s) return { scorers: [], assisters: [] };
  const leaders = ensureSeasonLeaders(s);
  const me = {
    id: 'player',
    name: `${career.player?.name || 'Você'} ★`,
    clubCode: career.club?.code || 'VOC',
    clubName: career.club?.name || 'Seu Clube',
    goals: s.stats?.goals || 0,
    assists: s.stats?.assists || 0,
    isPlayer: true
  };
  const all = [...leaders, me];
  const pickTop6WithPlayer = (sorted) => {
    const ranked = sorted.map((p, idx) => ({ ...p, rank: idx + 1 }));
    const top6 = ranked.slice(0, 6);
    if (!top6.some((p) => p.isPlayer)) {
      const meRow = ranked.find((p) => p.isPlayer);
      if (meRow) top6[top6.length - 1] = meRow;
    }
    return top6;
  };
  return {
    scorers: pickTop6WithPlayer([...all].sort((a, b) => b.goals - a.goals || b.assists - a.assists || (a.isPlayer ? -1 : 1))),
    assisters: pickTop6WithPlayer([...all].sort((a, b) => b.assists - a.assists || b.goals - a.goals || (a.isPlayer ? -1 : 1)))
  };
}

export function isFixtureDerby(career, fixture) {
  if (!fixture || !career?.season) return { isDerby: false, title: null };
  const s = career.season;
  if (s.phase === 'final') return { isDerby: true, title: 'FINAL DO CAMPEONATO' };
  if (s.phase === 'semi') return { isDerby: true, title: 'CLÁSSICO DA SEMIFINAL' };

  const opp = fixture.opponent;
  const others = (s.standings || []).filter((c) => c.id !== s.playerClubId);
  const topTwoIds = [...others].sort((a, b) => b.strength - a.strength).slice(0, 2).map((c) => c.id);
  const roundNum = s.round || 1;
  if ((opp && topTwoIds.includes(opp.id)) || roundNum === 4 || roundNum === 9 || roundNum === 14) {
    return { isDerby: true, title: roundNum === 14 ? 'DERBY DECISIVO' : 'CLÁSSICO REGIONAL' };
  }
  return { isDerby: false, title: null };
}

export function getUpcomingWeather(career) {
  const s = career?.season;
  if (!s) return 'night';
  const divId = s.divisionId || 'sub20';
  if (divId === 'sub20') return (s.round || 1) % 3 === 0 ? 'rain' : 'sunset';
  const mod = ((s.round || 1) + (career.calendar?.week || 1)) % 5;
  if (mod === 0) return 'rain';
  if (mod === 2) return 'sunset';
  return 'night';
}

export function pushSocialPost(career, post) {
  if (!career) return;
  if (!Array.isArray(career.socialFeed)) career.socialFeed = [];
  const entry = {
    id: `post-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    handle: post.handle || '@ArquibancadaFC',
    badge: post.badge || 'TORCIDA',
    text: post.text || '',
    likes: post.likes || Math.floor(800 + Math.random() * 8000),
    timeLabel: post.timeLabel || `Sem. ${career.calendar?.week || 1}`,
    tone: post.tone || 'neutral'
  };
  career.socialFeed.unshift(entry);
  if (career.socialFeed.length > 10) career.socialFeed.length = 10;
}

export function ensureWorldCareerFields(career) {
  if (!career) return career;
  if (!DIFFICULTY_MODES[career.difficultyMode]) career.difficultyMode = 'craque';
  if (!career.agentId) career.agentId = 'tio-zeca';
  if (!Array.isArray(career.investments)) career.investments = [];
  if (!career.reputation) {
    career.reputation = {
      humility: 55,
      stardom: 45,
      followers: 1500
    };
  }
  if (!Array.isArray(career.socialFeed) || !career.socialFeed.length) {
    career.socialFeed = [
      {
        id: 'welcome-gingagram',
        handle: '@BielDaVila',
        badge: 'AMIGO',
        text: `Do golzinho de chinelo pra bola oficial! Arrebenta nessa temporada, ${career.player?.name || 'craque'}!`,
        likes: 412,
        timeLabel: 'Agora',
        tone: 'positive'
      },
      {
        id: 'welcome-scout',
        handle: '@ArquibancadaFC',
        badge: 'TORCIDA',
        text: `Olho no jovem #${career.player?.jerseyNumber || 10} do ${career.club?.name || 'clube'}! Dizem que a batida colocada dele é diferente.`,
        likes: 1290,
        timeLabel: 'Sem. 1',
        tone: 'positive'
      }
    ];
  }
  if (!('pendingPressDilemma' in career)) career.pendingPressDilemma = null;
  if (!career.injury) career.injury = { active: false, weeksLeft: 0, label: '' };
  if (!Array.isArray(career.seasonHistory)) career.seasonHistory = [];
  if (!career.player.beardStyle) career.player.beardStyle = 'none';
  if (!career.player.accessory) career.player.accessory = 'none';
  if (!career.player.celebrationStyle) career.player.celebrationStyle = 'cel_slide';

  ensureSquadPartners(career);
  if (career.season) ensureSeasonLeaders(career.season);
  return career;
}

export function hireAgent(career, agentId, ovr = 55) {
  ensureWorldCareerFields(career);
  const agent = AGENTS_CATALOG.find((a) => a.id === agentId);
  if (!agent) return { ok: false, message: 'Empresário não encontrado.' };
  if (career.agentId === agent.id) return { ok: false, message: 'Você já trabalha com este empresário.' };
  if (ovr < agent.minOvr) return { ok: false, message: `Exige OVR ${agent.minOvr}+ para fechar com ${agent.name}.` };
  if ((career.wallet || 0) < agent.fee) {
    return { ok: false, message: `Saldo insuficiente. Taxa de representação: ${formatMoneyBRL(agent.fee)}.` };
  }

  career.wallet -= agent.fee;
  career.agentId = agent.id;
  career.reputation.followers += agent.id === 'global-icon' ? 18000 : agent.id === 'mendes-euro' ? 6500 : 1200;
  pushSocialPost(career, {
    handle: '@FabrizioGinga',
    badge: 'HERE WE GO',
    text: `OFICIAL! ${career.player?.name || 'Craque'} fechou com ${agent.name}. Vem bomba no mercado de transferências!`,
    likes: 18500 + Math.floor(Math.random() * 14000),
    tone: 'hype'
  });
  return { ok: true, agent, message: `${agent.name} agora agencia sua carreira!` };
}

export function buyInvestment(career, invId) {
  ensureWorldCareerFields(career);
  const inv = INVESTMENTS_CATALOG.find((i) => i.id === invId);
  if (!inv) return { ok: false, message: 'Investimento inválido.' };
  if (career.investments.includes(inv.id)) return { ok: false, message: 'Você já possui este projeto.' };
  if ((career.wallet || 0) < inv.price) {
    return { ok: false, message: `Saldo insuficiente. Necessário ${formatMoneyBRL(inv.price)}.` };
  }

  career.wallet -= inv.price;
  career.investments.push(inv.id);
  if (inv.fanBonus) career.fanSupport = Math.min(100, (career.fanSupport || 0) + inv.fanBonus);
  if (inv.familyBonus && career.lifestyle) career.lifestyle.familyJoy = Math.min(100, (career.lifestyle.familyJoy || 50) + inv.familyBonus);
  if (inv.humilityBonus) career.reputation.humility = Math.min(100, (career.reputation.humility || 55) + inv.humilityBonus);
  if (inv.stardomBonus) career.reputation.stardom = Math.min(100, (career.reputation.stardom || 45) + inv.stardomBonus);
  if (inv.followersBonus) career.reputation.followers += inv.followersBonus;
  if (inv.prestigeBonus && career.lifestyle) {
    career.lifestyle.activityPrestige = (career.lifestyle.activityPrestige || 0) + inv.prestigeBonus;
  }

  pushSocialPost(career, {
    handle: '@ResenhaTV',
    badge: 'NOTÍCIA',
    text: `Bela atitude! ${career.player?.name || 'O camisa 10'} anunciou: ${inv.name}. Torcida aplaude de pé!`,
    likes: 12000 + Math.floor(Math.random() * 19000),
    tone: 'positive'
  });

  return { ok: true, inv, message: `${inv.name} inaugurado! +${formatMoneyBRL(inv.weeklyIncome)}/semana.` };
}

export function collectWeeklyInvestments(career) {
  if (!career?.investments?.length) return 0;
  let total = 0;
  career.investments.forEach((id) => {
    const item = INVESTMENTS_CATALOG.find((x) => x.id === id);
    if (item) total += item.weeklyIncome;
  });
  if (total > 0) career.wallet = (career.wallet || 0) + total;
  return total;
}

export function getFollowerImageMult(career) {
  const f = career?.reputation?.followers || 0;
  if (f >= 500000) return 1.24;
  if (f >= 150000) return 1.15;
  if (f >= 40000) return 1.08;
  if (f >= 10000) return 1.04;
  return 1.0;
}

export function getImageMultiplierBreakdown(career, idolMult = 1.0, houseMult = 1.0) {
  const followerMult = getFollowerImageMult(career);
  const agentMult = getAgentById(career?.agentId)?.sponsorBoost || 1.0;
  const totalMult = Number((idolMult * houseMult * followerMult * agentMult).toFixed(2));
  return { idolMult, houseMult, followerMult, agentMult, totalMult };
}

export function toggleLikeSocialPost(career, postId) {
  ensureWorldCareerFields(career);
  const post = (career.socialFeed || []).find((p) => p.id === postId);
  if (!post) return { ok: false };
  post.liked = !post.liked;
  post.likes = Math.max(0, (post.likes || 0) + (post.liked ? 1 : -1));
  if (post.liked) career.reputation.followers = (career.reputation.followers || 0) + 12;
  return { ok: true, liked: post.liked, likes: post.likes };
}

export function replyToSocialPost(career, postId, stance = 'humble') {
  ensureWorldCareerFields(career);
  const post = (career.socialFeed || []).find((p) => p.id === postId);
  if (!post || post.reply) return { ok: false, message: 'Você já respondeu este post.' };
  const isHumble = stance === 'humble';
  post.reply = isHumble
    ? '🙏 “Obrigado pelo carinho! Vamos seguir trabalhando duro pelo time.”'
    : '😎 “O trabalho tá em dia — vem muito mais bola na rede!”';
  post.replyTone = stance;
  if (isHumble) {
    career.reputation.humility = Math.min(100, (career.reputation.humility || 55) + 4);
    career.coachTrust = Math.min(100, (career.coachTrust || 50) + 1);
    career.reputation.followers = (career.reputation.followers || 0) + 180;
    return { ok: true, message: 'Resposta humilde postada (+4 Humildade, +180 seg.).' };
  }
  career.reputation.stardom = Math.min(100, (career.reputation.stardom || 45) + 5);
  career.fanSupport = Math.min(100, (career.fanSupport || 30) + 1);
  career.reputation.followers = (career.reputation.followers || 0) + 420;
  return { ok: true, message: 'Resposta de estrela viralizou (+5 Estrelato, +420 seg.).' };
}

const PRESS_DILEMMAS = [
  {
    id: 'flash_hattrick',
    chapterTag: 'Coletiva Pós-Jogo',
    speakerAvatar: 'RC',
    speakerName: 'Repórter Carla',
    speakerRole: 'Transmissão ao Vivo',
    text: '“Que atuação brilhante! A torcida já canta seu nome fora do estádio. Como você explica essa fase?”',
    choices: [
      { label: '“Sem o time e o professor eu não seria nada.”', effect: { humility: 10, coachTrust: 5, squadMorale: 5, followers: 2800 }, feedback: 'Humildade exaltada! (+5 Técnico, +5 Moral, +2,8 mil seguidores).' },
      { label: '“É o fruto da minha confiança — quero a artilharia!”', effect: { stardom: 10, fanSupport: 6, followers: 6500 }, feedback: 'Declaração viralizou! (+6 Torcida, +6,5 mil seguidores).' },
      { label: '“Dedico tudo à Dona Helena e à Vila Esperança.”', effect: { humility: 6, fanSupport: 5, familyJoy: 8, followers: 4200 }, feedback: 'O Brasil inteiro se emocionou! (+8 Família, +4,2 mil seguidores).' }
    ]
  },
  {
    id: 'vip_party',
    chapterTag: 'Dilema Fora de Campo',
    speakerAvatar: 'BI',
    speakerName: 'Biel',
    speakerRole: 'Convite Exclusivo',
    text: '“Irmão, rolou convite pra festa VIP dos atletas hoje! Todo mundo vai… mas o técnico quer treino cedo amanhã. Qual a boa?”',
    choices: [
      { label: '“Vou ficar em casa e descansar pra decidir o jogo.”', effect: { humility: 10, energy: 14, coachTrust: 6 }, feedback: 'Profissionalismo exemplar! (+14 Energia, +6 Técnico).' },
      { label: '“Passo lá só pra aparecer nas fotos e volto cedo.”', effect: { stardom: 8, followers: 5500, energy: -4, coachTrust: -1 }, feedback: 'Repercussão boa nas redes (+5,5 mil seg., -4 Energia).' },
      { label: '“Bora curtir a noite inteira, a gente tá no auge!”', effect: { stardom: 14, followers: 12000, energy: -14, coachTrust: -6, squadMorale: 4 }, feedback: 'Viralizou na festa, mas o treinador fechou a cara (-14 Energia, -6 Técnico).' }
    ]
  },
  {
    id: 'charity_visit',
    chapterTag: 'Ação Social · Vila',
    speakerAvatar: 'DH',
    speakerName: 'Dona Helena',
    speakerRole: 'Chamada de Vídeo',
    text: '“Filho, as crianças do campinho da Vila estão pedindo chuteiras novas pra escolinha do domingo. Quer mandar uma força?”',
    choices: [
      { label: '“Mando R$ 1.500 em chuteiras e bolas novas!”', effect: { wallet: -1500, humility: 14, fanSupport: 10, familyJoy: 12, followers: 9000 }, feedback: 'Gesto gigante! (+10 Torcida, +12 Família, +9 mil seguidores).' },
      { label: '“Faço um vídeo de incentivo e marco a escolinha.”', effect: { humility: 5, followers: 3500, familyJoy: 4 }, feedback: 'As crianças vibraram com a mensagem! (+3,5 mil seguidores).' }
    ]
  },
  {
    id: 'rival_provocation',
    chapterTag: 'Esquenta do Clássico',
    speakerAvatar: 'FG',
    speakerName: 'Fabrizio Ginga',
    speakerRole: 'Live de Mercado',
    text: '“O zagueiro rival disse que vai te colocar no bolso no próximo jogo. Qual a resposta?”',
    choices: [
      { label: '“Respondo dentro das quatro linhas com bola na rede.”', effect: { humility: 8, coachTrust: 5, fanSupport: 4, followers: 3200 }, feedback: 'Frio e calculista! (+5 Técnico, +3,2 mil seguidores).' },
      { label: '“Diz pra ele treinar o fôlego que vai correr muito atrás!”', effect: { stardom: 12, fanSupport: 9, followers: 10500, coachTrust: -2 }, feedback: 'Incendiou o clássico! (+9 Torcida, +10,5 mil seguidores).' }
    ]
  }
];

export function generatePostMatchSocialAndPress(career, summary, won, isDerby) {
  ensureWorldCareerFields(career);
  const name = career.player?.name || 'Craque';
  const ga = (summary.goals || 0) + (summary.assists || 0);
  const followerGain = Math.round(
    (won ? 900 : 250) +
    (summary.goals || 0) * 1400 +
    (summary.assists || 0) * 1000 +
    (isDerby ? 1800 : 0) +
    (summary.rating >= 8.2 ? 2200 : 0)
  );
  career.reputation.followers += followerGain;

  if (summary.goals >= 2) {
    pushSocialPost(career, {
      handle: '@ResenhaTV',
      badge: 'CRAQUE',
      text: `NOITE MÁGICA! ${name} guardou ${summary.goals} gol(s) e deu aula no gramado (nota ${summary.rating.toFixed(1)}). Já merece Seleção?`,
      likes: 22000 + followerGain * 3,
      tone: 'hype'
    });
  } else if (summary.assists >= 1) {
    pushSocialPost(career, {
      handle: '@ArquibancadaFC',
      badge: 'GARÇOM',
      text: `Que visão de jogo de ${name}! ${summary.assists} assistência(s) na conta e sintonia absurda com o ataque.`,
      likes: 8500 + followerGain * 2,
      tone: 'positive'
    });
  } else if (!won && summary.rating < 6.4) {
    pushSocialPost(career, {
      handle: '@CornetaFC',
      badge: 'PRESSÃO',
      text: `Dia abaixo de ${name} hoje (${summary.rating.toFixed(1)}). Torcida cobra resposta na próxima rodada!`,
      likes: 4200,
      tone: 'critical'
    });
  } else if (isDerby && won) {
    pushSocialPost(career, {
      handle: '@FabrizioGinga',
      badge: 'CLÁSSICO',
      text: `Olheiros da Europa anotaram o nome de ${name} após a vitória no clássico! Valor de mercado disparando.`,
      likes: 34000 + followerGain * 4,
      tone: 'hype'
    });
  } else {
    pushSocialPost(career, {
      handle: '@ArquibancadaFC',
      badge: 'PÓS-JOGO',
      text: won
        ? `Mais 3 pontos na conta! ${name} terminou com nota ${summary.rating.toFixed(1)}.`
        : `Fim de jogo difícil (${summary.rating.toFixed(1)}), foco total no próximo confronto!`,
      likes: 3100 + followerGain,
      tone: won ? 'positive' : 'neutral'
    });
  }

  // Trigger a fresh press interview / lifestyle dilemma when notable or every ~2-3 weeks
  if (!career.pendingPressDilemma && (isDerby || ga >= 2 || (career.calendar?.week || 1) % 3 === 0)) {
    const pick = isDerby
      ? PRESS_DILEMMAS[3]
      : ga >= 2
        ? PRESS_DILEMMAS[0]
        : (career.wallet || 0) >= 3500 && Math.random() < 0.5
          ? PRESS_DILEMMAS[2]
          : PRESS_DILEMMAS[1];
    career.pendingPressDilemma = { ...pick };
  }

  return followerGain;
}

export function applyPressOrDilemmaChoice(career, choiceIdx) {
  ensureWorldCareerFields(career);
  const ep = career.pendingPressDilemma;
  if (!ep) return { ok: false, message: 'Nenhum evento pendente.' };
  const choice = ep.choices[choiceIdx] || ep.choices[0];
  const ef = choice.effect || {};

  if (ef.wallet) career.wallet = Math.max(0, (career.wallet || 0) + ef.wallet);
  if (ef.energy) career.energy = Math.max(18, Math.min(100, (career.energy || 100) + ef.energy));
  if (ef.coachTrust) career.coachTrust = Math.max(5, Math.min(100, (career.coachTrust || 50) + ef.coachTrust));
  if (ef.squadMorale) career.squadMorale = Math.max(10, Math.min(100, (career.squadMorale || 50) + ef.squadMorale));
  if (ef.fanSupport) career.fanSupport = Math.max(5, Math.min(100, (career.fanSupport || 30) + ef.fanSupport));
  if (ef.familyJoy && career.lifestyle) career.lifestyle.familyJoy = Math.max(0, Math.min(100, (career.lifestyle.familyJoy || 50) + ef.familyJoy));
  if (ef.humility) career.reputation.humility = Math.max(0, Math.min(100, (career.reputation.humility || 55) + ef.humility));
  if (ef.stardom) career.reputation.stardom = Math.max(0, Math.min(100, (career.reputation.stardom || 45) + ef.stardom));
  if (ef.followers) career.reputation.followers += ef.followers;

  career.pendingPressDilemma = null;
  pushSocialPost(career, {
    handle: `@${ep.speakerName.replace(/[^a-zA-Z]/g, '').slice(0, 14)}`,
    badge: 'RESPOSTA',
    text: `${career.player?.name || 'Craque'}: ${choice.label}`,
    likes: 7600 + Math.floor(Math.random() * 14000),
    tone: 'positive'
  });

  return { ok: true, feedback: choice.feedback };
}

export function checkMatchFatigueInjury(career, endEnergy) {
  ensureWorldCareerFields(career);
  if (career.injury?.active) {
    career.injury.weeksLeft = Math.max(0, career.injury.weeksLeft - 1);
    if (career.injury.weeksLeft <= 0) {
      career.injury = { active: false, weeksLeft: 0, label: '' };
      return 'Recuperado! Departamento médico liberou você 100%.';
    }
    return null;
  }
  if (endEnergy < 26 && Math.random() < 0.38) {
    career.injury = { active: true, weeksLeft: 1, label: 'Desgaste Muscular Leve' };
    return 'Alerta médico: desgaste muscular leve! Use o Spa/Crioterapia ou descanse.';
  }
  return null;
}

export function healInjuryWithSpa(career) {
  ensureWorldCareerFields(career);
  if (!career.injury?.active) return { ok: false, message: 'Você está 100% fisicamente!' };
  const eqGym = career.lifestyle?.equippedFurniture?.gym;
  const hasSpa = eqGym === 'banheira-crio' || eqGym === 'ct-privado';
  const cost = hasSpa ? 0 : 1200;
  if ((career.wallet || 0) < cost) {
    return { ok: false, message: `Saldo insuficiente para fisioterapia particular (${formatMoneyBRL(cost)}).` };
  }
  career.wallet -= cost;
  career.injury = { active: false, weeksLeft: 0, label: '' };
  career.energy = Math.min(100, (career.energy || 50) + (hasSpa ? 32 : 20));
  return {
    ok: true,
    message: hasSpa
      ? 'Recuperação VIP no Spa/Crioterapia da sua Casa 3D! 100% pronto.'
      : `Sessão de fisioterapia concluída (-${formatMoneyBRL(cost)}). Liberado pro jogo!`
  };
}

export function archiveCompletedSeason(career, rank = 0, becameChampion = false) {
  ensureWorldCareerFields(career);
  const s = career.season;
  if (!s) return;
  const avg = s.stats?.ratings?.length
    ? Number((s.stats.ratings.reduce((a, b) => a + b, 0) / s.stats.ratings.length).toFixed(1))
    : 6.5;

  career.seasonHistory.push({
    year: career.calendar?.year || 2026,
    age: career.player?.age || 14,
    clubName: career.club?.name || 'Clube',
    divisionName: s.divisionName || s.divisionId,
    matches: s.stats?.matches || 0,
    goals: s.stats?.goals || 0,
    assists: s.stats?.assists || 0,
    tackles: s.stats?.tackles || 0,
    avgRating: avg,
    rank: rank > 0 ? rank : 1,
    champion: Boolean(becameChampion)
  });

  if (career.player) {
    career.player.age = Math.min(40, (career.player.age || 14) + 1);
  }
}
