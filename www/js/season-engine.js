/**
 * Etapa 2 — Motor de Carreira:
 * - Ligas do Brasil (Sub-20 -> Série C -> Série B -> Série A), 8 clubes, 14 rodadas + Mata-Mata
 * - Calendário semanal com recuperação natural de energia por passagem de dias
 * - Treinos de evolução de atributos (1 dia ou no Campo 3D com bônus de XP)
 * - Sistema do Treinador (Prof. Marcos): confiança, titularidade, conversas e metas
 */

import { POSITIONS } from './peneira-career.js';
import {
  EUROPEAN_DIVISIONS,
  getEffectiveAttrs,
  ensureEtapa3Fields,
  calculateMatchPayout,
  generateMarketOffers,
  getTransferWindowStatus,
  generateSingleIncomingOffer,
  rejectMarketOffer,
  acceptMarketOffer,
  updateSelecaoAndAwards,
  formatMoneyBRL
} from './career-etapa3.js';
import {
  ensureLifestyleFields,
  getLifestyleBonuses
} from './lifestyle-3d.js';
import {
  ensureStoryFields,
  checkAndUnlockStoryEpisodes
} from './story-chapters.js';
import {
  getDifficultyConfig,
  getAgentById,
  ensureWorldCareerFields,
  recordPartnerChemistry,
  simulateRoundLeaders,
  getLeagueLeaderboards,
  isFixtureDerby,
  getUpcomingWeather,
  collectWeeklyInvestments,
  getFollowerImageMult,
  generatePostMatchSocialAndPress,
  checkMatchFatigueInjury,
  archiveCompletedSeason,
  pushSocialPost
} from './world-career.js';

export const DAYS_OF_WEEK = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

export const ATTR_KEYS = ['finish', 'curve', 'pass', 'tackle', 'physical'];

export const ATTR_META = {
  finish: { key: 'finish', code: 'FIN', label: 'Finalização', trainType: 'attack' },
  curve: { key: 'curve', code: 'CUR', label: 'Curva / Falta', trainType: 'freekick' },
  pass: { key: 'pass', code: 'PAS', label: 'Passe / Visão', trainType: 'playmaker' },
  tackle: { key: 'tackle', code: 'DES', label: 'Desarme', trainType: 'tackle' },
  physical: { key: 'physical', code: 'FIS', label: 'Ritmo / Físico', trainType: 'buildup' }
};

export const DIVISION_ORDER = ['sub20', 'serieC', 'serieB', 'serieA', 'europaLiga', 'championsElite'];

export const DIVISIONS = {
  sub20: {
    id: 'sub20',
    name: 'Brasileiro Sub-20',
    shortName: 'Sub-20',
    difficulty: 0.96,
    next: 'serieC',
    clubs: [
      { id: 'rubro-rj', code: 'RUB', name: 'Rubro-Negro RJ', strength: 74 },
      { id: 'alvinegro-sp', code: 'ALV', name: 'Alvinegro SP', strength: 72 },
      { id: 'tricolor-sul', code: 'TRS', name: 'Tricolor do Sul', strength: 68 },
      { id: 'verdao-base', code: 'VER', name: 'Palestra Base', strength: 73 },
      { id: 'santos-vila', code: 'VIL', name: 'Peixe da Vila', strength: 71 },
      { id: 'raposa-mg', code: 'RAP', name: 'Celeste MG', strength: 67 },
      { id: 'bahia-aço', code: 'ESQ', name: 'Esquadrão BA', strength: 66 },
      { id: 'leao-ne', code: 'LEA', name: 'Leão do Norte', strength: 65 }
    ]
  },
  serieC: {
    id: 'serieC',
    name: 'Brasileirão Série C',
    shortName: 'Série C',
    difficulty: 1.05,
    next: 'serieB',
    clubs: [
      { id: 'remo-pa', code: 'AZL', name: 'Azulino do Norte', strength: 72 },
      { id: 'figueira-sc', code: 'FIG', name: 'Furacão da Ilha', strength: 70 },
      { id: 'nautico-pe', code: 'ALR', name: 'Alvirrubro PE', strength: 71 },
      { id: 'volta-rj', code: 'VOL', name: 'Aço do Vale', strength: 69 },
      { id: 'botafogo-pb', code: 'BEL', name: 'Belo da Paraíba', strength: 68 },
      { id: 'caxias-rs', code: 'GRE', name: 'Grená da Serra', strength: 68 },
      { id: 'londrina-pr', code: 'TUB', name: 'Tubarão PR', strength: 69 },
      { id: 'ferroviaria-sp', code: 'AFE', name: 'Locomotiva SP', strength: 70 }
    ]
  },
  serieB: {
    id: 'serieB',
    name: 'Brasileirão Série B',
    shortName: 'Série B',
    difficulty: 1.13,
    next: 'serieA',
    clubs: [
      { id: 'coxa-pr', code: 'COX', name: 'Alviverde PR', strength: 76 },
      { id: 'goias-go', code: 'ESM', name: 'Esmeraldino GO', strength: 75 },
      { id: 'ceara-ce', code: 'VOZ', name: 'Vozão CE', strength: 75 },
      { id: 'sport-pe', code: 'SPT', name: 'Leão da Ilha', strength: 76 },
      { id: 'america-mg', code: 'COE', name: 'Coelho MG', strength: 74 },
      { id: 'guarani-sp', code: 'BUG', name: 'Bugre Campinas', strength: 72 },
      { id: 'avai-sc', code: 'AVA', name: 'Azurra da Ilha', strength: 73 },
      { id: 'crb-al', code: 'GAL', name: 'Galo Alagoano', strength: 71 }
    ]
  },
  serieA: {
    id: 'serieA',
    name: 'Brasileirão Série A',
    shortName: 'Série A',
    difficulty: 1.22,
    next: 'europaLiga',
    clubs: [
      { id: 'rubro-rj', code: 'RUB', name: 'Rubro-Negro RJ', strength: 86 },
      { id: 'alvinegro-sp', code: 'ALV', name: 'Alvinegro SP', strength: 83 },
      { id: 'palestra-sp', code: 'PAL', name: 'Palestra Verde', strength: 85 },
      { id: 'tricolor-sp', code: 'TRP', name: 'Tricolor SP', strength: 82 },
      { id: 'imortal-sul', code: 'IMO', name: 'Imortal Sul', strength: 81 },
      { id: 'galo-mg', code: 'CAM', name: 'Galo Forte MG', strength: 82 },
      { id: 'cruzmaltino-rj', code: 'CRZ', name: 'Cruzmaltino RJ', strength: 79 },
      { id: 'esquadrao-ba', code: 'BAH', name: 'Esquadrão BA', strength: 80 }
    ]
  },
  ...EUROPEAN_DIVISIONS
};

export function makeCodeFromName(name) {
  const clean = (name || 'CLB').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return (clean.slice(0, 3) || 'CLB').padEnd(3, 'X');
}

export function calcOvr(attrs, positionCode, equippedBootId = null) {
  const base = attrs || POSITIONS.CA.attrs;
  const a = equippedBootId ? getEffectiveAttrs(base, equippedBootId) : base;
  if (positionCode === 'CA' || positionCode === 'PON') {
    return Math.round(a.finish * 0.32 + a.curve * 0.2 + a.pass * 0.16 + a.physical * 0.24 + a.tackle * 0.08);
  }
  if (positionCode === 'MEI' || positionCode === 'MC') {
    return Math.round(a.pass * 0.3 + a.curve * 0.22 + a.finish * 0.18 + a.physical * 0.16 + a.tackle * 0.14);
  }
  return Math.round(a.tackle * 0.34 + a.physical * 0.24 + a.pass * 0.2 + a.curve * 0.12 + a.finish * 0.1);
}

export function getEffectiveCareerOvr(career) {
  if (!career) return 55;
  return calcOvr(career.attrs, career.player?.position, career.equippedBootId);
}

export function willNextPointBoostOvr(career, attrKey) {
  if (!career?.attrs || typeof career.attrs[attrKey] !== 'number') return false;
  const cur = getEffectiveCareerOvr(career);
  const nextAttrs = { ...career.attrs, [attrKey]: Math.min(99, career.attrs[attrKey] + 1) };
  return calcOvr(nextAttrs, career.player?.position, career.equippedBootId) > cur;
}

function maybeArriveTransferOffer(career, trigger = 'day') {
  const win = getTransferWindowStatus(career);
  if (!win.isOpen) return null;
  if ((career.marketOffers?.length || 0) >= 3) return null;
  const listed = career.transferStatus?.listedKind;
  const ovr = getEffectiveCareerOvr(career);
  const autoPostSeason = trigger === 'match' && career.season?.phase === 'complete' && ovr >= 68;
  if (!listed && !autoPostSeason) return null;
  const chance = trigger === 'match' ? 0.9 : 0.58;
  if (Math.random() > chance) return null;
  const kind = listed === 'loan' ? 'loan' : 'transfer';
  const agent = getAgentById(career.agentId);
  const { arrived } = generateSingleIncomingOffer(career, ovr, kind, DIVISIONS, agent);
  if (arrived) {
    pushSocialPost(career, {
      handle: '@FabrizioGinga',
      badge: arrived.kind === 'loan' ? 'EMPRÉSTIMO' : 'PROPOSTA',
      text: `🚨 ${arrived.clubName} (${arrived.divisionShort}) enviou proposta oficial por ${career.player?.name || 'craque'}! Salário de ${formatMoneyBRL(arrived.weeklySalary)}/sem.`,
      likes: 11200 + Math.floor(Math.random() * 9000),
      tone: 'hype'
    });
  }
  return arrived;
}

/**
 * Gerador round-robin Berger para 8 clubes = 14 rodadas exatas (turno e returno).
 */
export function generateDoubleRoundRobin(clubIds) {
  const list = [...clubIds];
  const n = list.length;
  const half = n / 2;
  const firstLeg = [];

  for (let r = 0; r < n - 1; r += 1) {
    const matches = [];
    for (let i = 0; i < half; i += 1) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (r % 2 === 0 && i === 0) {
        matches.push({ home: b, away: a });
      } else {
        matches.push({ home: a, away: b });
      }
    }
    firstLeg.push(matches);
    // Rotate all except index 0
    list.splice(1, 0, list.pop());
  }

  const secondLeg = firstLeg.map((round) => round.map((m) => ({ home: m.away, away: m.home })));
  return [...firstLeg, ...secondLeg];
}

export function buildNewSeason(divisionId, playerClub, year) {
  const div = DIVISIONS[divisionId] || DIVISIONS.sub20;
  const clubs = div.clubs.map((c) => ({ ...c }));

  // Ensure the player's chosen club name/id replaces the matching slot (or slot 0)
  const existingIdx = clubs.findIndex((c) => c.id === playerClub?.id);
  const slotIdx = existingIdx >= 0 ? existingIdx : 0;
  const cleanClubName = (playerClub?.name || clubs[slotIdx].name).replace(/\s*\(Sub-20\)\s*/i, '').trim();
  clubs[slotIdx] = {
    ...clubs[slotIdx],
    id: playerClub?.id || clubs[slotIdx].id,
    name: cleanClubName,
    code: makeCodeFromName(cleanClubName)
  };

  const standings = clubs.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    strength: c.strength,
    pts: 0,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    gf: 0,
    ga: 0
  }));

  const schedule = generateDoubleRoundRobin(clubs.map((c) => c.id));
  return {
    divisionId: div.id,
    divisionName: div.name,
    year,
    playerClubId: clubs[slotIdx].id,
    phase: 'league', // 'league' | 'semi' | 'final' | 'complete'
    round: 1, // 1..14
    schedule,
    standings,
    knockout: null,
    lastResult: null,
    champion: null,
    stats: { matches: 0, goals: 0, assists: 0, tackles: 0, dribbles: 0, ratings: [] }
  };
}

function createInitialObjectives(positionCode) {
  const isDef = positionCode === 'ZAG' || positionCode === 'LAT' || positionCode === 'VOL';
  return [
    {
      id: 'obj-form',
      title: 'Conquistar confiança do professor',
      desc: 'Tirar nota ≥ 7.2 em 2 jogos da liga',
      current: 0,
      target: 2,
      done: false,
      rewardTrust: 10
    },
    {
      id: 'obj-pos',
      title: isDef ? 'Xerife da Defesa' : 'Decisivo na Frente',
      desc: isDef ? 'Somar 4 desarmes limpos na temporada' : 'Somar 4 gols ou assistências na liga',
      current: 0,
      target: 4,
      done: false,
      rewardTrust: 12
    }
  ];
}

export function ensureCareerInitialized(career) {
  if (!career || !career.player) return null;
  const pos = POSITIONS[career.player.position] || POSITIONS.CA;

  if (!career.attrs) {
    career.attrs = { ...pos.attrs };
  }
  if (!career.xp) {
    career.xp = { finish: 0, curve: 0, pass: 0, tackle: 0, physical: 0 };
  }
  if (!career.calendar) {
    career.calendar = { year: 2027, week: 1, dayIndex: 0 };
  }
  if (typeof career.energy !== 'number') {
    career.energy = 100;
  }
  if (typeof career.coachTrust !== 'number') {
    career.coachTrust = 54;
  }
  if (typeof career.squadMorale !== 'number') {
    career.squadMorale = 58;
  }
  if (typeof career.fanSupport !== 'number') {
    career.fanSupport = 32;
  }
  if (!Array.isArray(career.objectives) || career.objectives.length === 0) {
    career.objectives = createInitialObjectives(career.player.position);
  }
  if (!career.careerTotals) {
    career.careerTotals = {
      matches: 0,
      goals: career.peneiraStats?.goals || 0,
      assists: career.peneiraStats?.assists || 0,
      tackles: career.peneiraStats?.tackles || 0,
      titles: 0,
      ballonDor: 0
    };
  }
  if (!career.season) {
    career.season = buildNewSeason('sub20', career.club, career.calendar.year);
  } else {
    const s = career.season;
    if (!DIVISIONS[s.divisionId]) s.divisionId = 'sub20';
    const div = DIVISIONS[s.divisionId];
    if (!s.divisionName) s.divisionName = div.name;
    if (!s.stats || typeof s.stats !== 'object') {
      s.stats = { matches: 0, goals: 0, assists: 0, tackles: 0, dribbles: 0, ratings: [] };
    } else {
      ['matches', 'goals', 'assists', 'tackles', 'dribbles'].forEach((k) => {
        if (typeof s.stats[k] !== 'number' || Number.isNaN(s.stats[k])) s.stats[k] = 0;
      });
      if (!Array.isArray(s.stats.ratings)) s.stats.ratings = [];
    }
    if (!Array.isArray(s.standings)) s.standings = [];
    if (s.standings.length < 8) {
      const existingIds = new Set(s.standings.map((c) => c.id));
      for (const tpl of div.clubs) {
        if (s.standings.length >= 8) break;
        if (existingIds.has(tpl.id)) continue;
        s.standings.push({
          id: tpl.id,
          code: tpl.code,
          name: tpl.name,
          strength: tpl.strength,
          pts: 0,
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          gf: 0,
          ga: 0
        });
        existingIds.add(tpl.id);
      }
    }
    if (!s.playerClubId || !s.standings.some((c) => c.id === s.playerClubId)) {
      const byCareerClub = career.club?.id ? s.standings.find((c) => c.id === career.club.id) : null;
      if (byCareerClub) {
        s.playerClubId = byCareerClub.id;
      } else if (s.standings[0]) {
        if (career.club?.id) s.standings[0].id = career.club.id;
        if (career.club?.name) s.standings[0].name = career.club.name;
        if (career.club?.code) s.standings[0].code = career.club.code;
        s.playerClubId = s.standings[0].id;
      }
    }
    const clampedRoundIdx = Array.isArray(s.schedule) && s.schedule.length
      ? Math.max(0, Math.min(s.schedule.length - 1, (s.round || 1) - 1))
      : 0;
    const roundHasPlayer = Array.isArray(s.schedule) && s.schedule.length >= 2
      ? (s.schedule[clampedRoundIdx] || []).some((fx) => fx.home === s.playerClubId || fx.away === s.playerClubId)
      : false;
    if (!Array.isArray(s.schedule) || s.schedule.length < 2 || !roundHasPlayer) {
      s.schedule = generateDoubleRoundRobin(s.standings.map((c) => c.id));
    }
    s.round = Math.max(1, Math.min(s.schedule.length, s.round || 1));
    if (
      (s.phase === 'semi' && (!s.knockout?.semiPair || !s.knockout?.otherSemi)) ||
      (s.phase === 'final' && !s.knockout?.finalPair)
    ) {
      s.phase = 'complete';
      if (!s.champion) s.champion = getSortedStandings(s)[0]?.name || career.club?.name || 'Campeão';
    }
    if (typeof career.calendar?.year === 'number') {
      s.year = career.calendar.year;
    }
  }
  if (typeof career.coachTalkedThisWeek !== 'boolean') {
    career.coachTalkedThisWeek = false;
  }
  if (!career.lastCoachReply) {
    career.lastCoachReply = '“Bem-vindo ao CT! Cuida da energia durante a semana, treina firme e ganha sua vaga no time titular.”';
  }
  ensureEtapa3Fields(career);
  ensureLifestyleFields(career);
  ensureStoryFields(career, career.seedStory || null);
  ensureWorldCareerFields(career);
  if (career.seedStory) delete career.seedStory;
  career.stage = career.season.divisionId === 'sub20' ? 'base-sub20' : `pro-${career.season.divisionId}`;
  return career;
}

export function getSortedStandings(season) {
  return [...season.standings].sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    const sgA = a.gf - a.ga;
    const sgB = b.gf - b.ga;
    if (sgB !== sgA) return sgB - sgA;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.gf - a.gf;
  });
}

export function getSquadStatus(coachTrust) {
  if (coachTrust >= 85) {
    return { id: 'star', label: 'Titular Absoluto', moments: 6, startMinute: 1 };
  }
  if (coachTrust >= 65) {
    return { id: 'starter', label: 'Titular', moments: 5, startMinute: 1 };
  }
  if (coachTrust >= 35) {
    return { id: 'rotation', label: 'Rotação (2º Tempo)', moments: 4, startMinute: 46 };
  }
  return { id: 'bench', label: 'Reserva', moments: 3, startMinute: 62 };
}

export function getNextFixture(career) {
  const s = career.season;
  const byId = (id) => s.standings.find((c) => c.id === id) || s.standings[0];
  const weather = getUpcomingWeather(career);

  if (s.phase === 'league') {
    const roundMatches = s.schedule[s.round - 1] || [];
    const m = roundMatches.find((fx) => fx.home === s.playerClubId || fx.away === s.playerClubId);
    if (!m) return null;
    const home = byId(m.home);
    const away = byId(m.away);
    const isHome = m.home === s.playerClubId;
    const fx = {
      label: `Rodada ${s.round}/${s.schedule.length}`,
      home,
      away,
      isHome,
      opponent: isHome ? away : home,
      weather
    };
    const derby = isFixtureDerby(career, fx);
    return { ...fx, isDerby: derby.isDerby, derbyTitle: derby.title };
  }

  if (s.phase === 'semi' && s.knockout?.semiPair) {
    const home = byId(s.knockout.semiPair.home);
    const away = byId(s.knockout.semiPair.away);
    const isHome = home.id === s.playerClubId;
    const fx = {
      label: 'Semifinal (Mata-Mata)',
      home,
      away,
      isHome,
      opponent: isHome ? away : home,
      weather
    };
    const derby = isFixtureDerby(career, fx);
    return { ...fx, isDerby: derby.isDerby, derbyTitle: derby.title };
  }

  if (s.phase === 'final' && s.knockout?.finalPair) {
    const home = byId(s.knockout.finalPair.home);
    const away = byId(s.knockout.finalPair.away);
    const isHome = home.id === s.playerClubId;
    const fx = {
      label: 'GRANDE FINAL',
      home,
      away,
      isHome,
      opponent: isHome ? away : home,
      weather: 'night'
    };
    const derby = isFixtureDerby(career, fx);
    return { ...fx, isDerby: derby.isDerby, derbyTitle: derby.title };
  }

  return null;
}

export function restOneDay(career) {
  if (career.calendar.dayIndex >= 6) {
    return { ok: false, message: 'Hoje já é domingo — dia de jogo!' };
  }
  const bonuses = getLifestyleBonuses(career);
  career.calendar.dayIndex += 1;
  const before = career.energy;
  const recovery = 22 + bonuses.dailyEnergyBonus;
  career.energy = Math.min(100, career.energy + recovery);
  const gained = career.energy - before;
  const extraTxt = bonuses.dailyEnergyBonus > 0 ? ` (+${bonuses.dailyEnergyBonus} Casa)` : '';
  const arrivedOffer = maybeArriveTransferOffer(career, 'day');
  return {
    ok: true,
    gained,
    houseBonus: bonuses.dailyEnergyBonus,
    arrivedOffer,
    message: gained > 0
      ? `Dia de descanso! Energia +${gained}${extraTxt} (${career.energy}%).`
      : 'Você descansou bem e está com 100% de energia!'
  };
}

export function advanceToMatchday(career) {
  const daysLeft = Math.max(0, 6 - career.calendar.dayIndex);
  if (daysLeft === 0) return { daysLeft: 0, gained: 0 };
  const bonuses = getLifestyleBonuses(career);
  const before = career.energy;
  const perDay = 20 + Math.round(bonuses.dailyEnergyBonus * 0.6);
  career.energy = Math.min(100, career.energy + daysLeft * perDay);
  career.calendar.dayIndex = 6;
  return { daysLeft, gained: career.energy - before };
}

export function trainAttribute(career, attrKey, bonusMultiplier = 1) {
  if (career.calendar.dayIndex >= 6) {
    return { ok: false, message: 'Domingo é dia de jogo! Vá para a partida.' };
  }
  if (career.energy < 20) {
    return { ok: false, message: 'Energia baixa! Descanse um dia para evitar lesão.' };
  }
  if (!ATTR_META[attrKey]) {
    return { ok: false, message: 'Atributo inválido.' };
  }

  const bonuses = getLifestyleBonuses(career);
  career.calendar.dayIndex += 1;
  career.energy = Math.max(12, career.energy - 16);
  const gainXp = Math.round(28 * bonusMultiplier * bonuses.trainXpMult);
  career.xp[attrKey] = (career.xp[attrKey] || 0) + gainXp;

  let leveledUp = false;
  while (career.xp[attrKey] >= 100 && career.attrs[attrKey] < 99) {
    career.xp[attrKey] -= 100;
    career.attrs[attrKey] += 1;
    leveledUp = true;
  }

  career.coachTrust = Math.min(100, career.coachTrust + (bonusMultiplier > 1 ? 3 : 2));
  career.squadMorale = Math.min(100, career.squadMorale + 1);
  career.player.attrs = getEffectiveAttrs(career.attrs, career.equippedBootId);

  const meta = ATTR_META[attrKey];
  const casaNote = bonuses.trainXpMult > 1 ? ` (Casa ×${bonuses.trainXpMult.toFixed(2)})` : '';
  const arrivedOffer = maybeArriveTransferOffer(career, 'day');
  return {
    ok: true,
    gainXp,
    leveledUp,
    newValue: career.attrs[attrKey],
    arrivedOffer,
    message: leveledUp
      ? `Evolução! ${meta.label} subiu para ${career.attrs[attrKey]} (+${gainXp} XP${casaNote})!`
      : `Treino concluído: ${meta.label} +${gainXp} XP${casaNote}.`
  };
}

export function talkToCoach(career, topicId) {
  if (career.coachTalkedThisWeek) {
    return { ok: false, message: 'Você já conversou com o Prof. Marcos nesta semana.' };
  }

  career.coachTalkedThisWeek = true;
  const attrs = career.attrs;
  let reply = '';
  let trustDelta = 0;

  if (topicId === 'ask_chance') {
    trustDelta = 3;
    reply = '“Gosto dessa fome de bola! Se você entregar nota ≥ 7.3 no próximo jogo, sobe na fila da titularidade.”';
    career.bigPromiseActive = { type: 'chance', minRating: 7.3, reward: 9, penalty: -4 };
  } else if (topicId === 'ask_focus') {
    const lowestKey = ATTR_KEYS.reduce((low, k) => (attrs[k] < attrs[low] ? k : low), 'finish');
    const meta = ATTR_META[lowestKey];
    trustDelta = 4;
    reply = `“Seu ponto que mais dá espaço para crescer agora é ${meta.label} (${attrs[lowestKey]}). Faz um treino no Campo 3D essa semana!”`;
  } else if (topicId === 'promise_big') {
    trustDelta = 2;
    reply = '“Palavra de jogador! Então eu conto com você contra o próximo adversário. Nota ≥ 7.5 te dá muita moral comigo!”';
    career.bigPromiseActive = { type: 'promise', minRating: 7.5, reward: 12, penalty: -7 };
  } else {
    if (career.energy < 60) {
      career.energy = Math.min(100, career.energy + 12);
      trustDelta = 2;
      reply = '“Valeu pela sinceridade, garoto. Aliviei sua carga física hoje para chegar inteiro no domingo.”';
    } else {
      trustDelta = -3;
      reply = '“Você está inteiro fisicamente! Quero ver intensidade nos treinos antes de pedir folga.”';
    }
  }

  career.coachTrust = Math.max(5, Math.min(100, career.coachTrust + trustDelta));
  career.lastCoachReply = reply;
  return { ok: true, reply, trustDelta };
}

export function buildMatchSequenceForCareer(career, opponent) {
  const status = getSquadStatus(career.coachTrust);
  const div = DIVISIONS[career.season.divisionId] || DIVISIONS.sub20;
  const oppStrength = opponent?.strength || 72;
  const diffCfg = getDifficultyConfig(career.difficultyMode);
  const difficulty = Math.max(0.8, Math.min(1.42, div.difficulty * (0.88 + (oppStrength - 68) * 0.008) * diffCfg.aiMult));

  const pos = career.player.position;
  const isDef = pos === 'ZAG' || pos === 'LAT' || pos === 'VOL';
  const isMid = pos === 'MEI' || pos === 'MC';

  const pool = isDef
    ? [
        { type: 'tackle', label: 'Duelo 1x1 na Defesa', intro: 'Roube a bola e já arme o contra-ataque!' },
        { type: 'buildup', label: 'Saída de Pressão', intro: 'Deslize até a zona verde ou arme tabela!', startAt: 'hero' },
        { type: 'corner', label: 'Escanteio na Área', intro: 'Deslize para cruzar na cabeça do colega!' },
        { type: 'counter', label: 'Contra-Ataque 2×1', intro: 'Deslize p/ assistência ou encubra o goleiro!' },
        { type: 'freekick', label: 'Subida na Bola Parada', intro: 'Falta boa na entrada da área adversária!' },
        { type: 'attack', label: 'Sobra na Entrada da Área', intro: 'Deslize pro colega marcar ou bata colocado!', startAt: 'hero' }
      ]
    : isMid
      ? [
          { type: 'playmaker', label: 'Passe Entrelinhas', intro: 'Deslize até o colega para ele finalizar!', startAt: 'hero' },
          { type: 'corner', label: 'Escanteio Decisivo', intro: 'Cobrança fechada: deslize pro cabeceio!' },
          { type: 'counter', label: 'Contra-Ataque 2×1', intro: 'Goleiro saiu! Cavadinha ou deslize p/ lado!' },
          { type: 'buildup', label: 'Construção sob Pressão', intro: 'Deslize até a zona verde ou tabele!', startAt: 'hero' },
          { type: 'freekick', label: 'Falta Frontal', intro: 'Chance de bater por fora da barreira!' },
          { type: 'penalty', label: 'Pênalti Decisivo', intro: 'Olho no goleiro! Decide o jogo!' }
        ]
      : [
          { type: 'attack', label: 'Ataque Combinado', intro: 'Deslize até o colega livre ou bata pro gol!', startAt: 'hero' },
          { type: 'counter', label: 'Contra-Ataque 2×1', intro: 'Velocidade! Cavadinha ou deslize p/ assistência!' },
          { type: 'corner', label: 'Escanteio na Área', intro: 'Subida perigosa! Deslize fechado na área!' },
          { type: 'playmaker', label: 'Pivô e Assistência', intro: 'Deslize pro companheiro livre balançar a rede!', startAt: 'hero' },
          { type: 'freekick', label: 'Falta Perigosa', intro: 'Capricha na curva!' },
          { type: 'penalty', label: 'Pênalti', intro: 'Estádio em silêncio — é só você e o goleiro!' }
        ];

  const count = status.moments;
  const startMin = status.startMinute;
  const step = Math.floor((88 - startMin) / Math.max(1, count));

  const sequence = [];
  for (let i = 0; i < count; i += 1) {
    const template = pool[i % pool.length];
    const minute = Math.min(90, Math.max(6, startMin + step * i + 4));
    sequence.push({ ...template, minute, difficulty });
  }
  return sequence;
}

function simulateClubGoals(strength) {
  const lambda = Math.max(0.45, Math.min(2.6, 0.9 + (strength - 70) * 0.045));
  let goals = 0;
  for (let i = 0; i < 4; i += 1) {
    if (Math.random() < lambda / 4) goals += 1;
  }
  return goals;
}

function applyStandingResult(standings, homeId, awayId, hg, ag) {
  const home = standings.find((c) => c.id === homeId);
  const away = standings.find((c) => c.id === awayId);
  if (!home || !away) return;

  home.played += 1;
  away.played += 1;
  home.gf += hg;
  home.ga += ag;
  away.gf += ag;
  away.ga += hg;

  if (hg > ag) {
    home.wins += 1;
    home.pts += 3;
    away.losses += 1;
  } else if (ag > hg) {
    away.wins += 1;
    away.pts += 3;
    home.losses += 1;
  } else {
    home.draws += 1;
    away.draws += 1;
    home.pts += 1;
    away.pts += 1;
  }
}

export function recordMatchAndAdvance(career, summary) {
  const s = career.season;
  const fixture = getNextFixture(career);
  if (!fixture) return { headline: 'Temporada concluída', notes: [] };

  const notes = [];
  const hg = summary.scoreHome;
  const ag = summary.scoreAway;
  const playerGoals = fixture.isHome ? hg : ag;
  const oppGoals = fixture.isHome ? ag : hg;
  const won = playerGoals > oppGoals;
  const draw = playerGoals === oppGoals;

  // Update season & career stats
  s.stats.matches += 1;
  s.stats.goals += summary.goals;
  s.stats.assists += summary.assists;
  s.stats.tackles += summary.tackles;
  s.stats.ratings.push(summary.rating);

  career.careerTotals.matches += 1;
  career.careerTotals.goals += summary.goals;
  career.careerTotals.assists += summary.assists;
  career.careerTotals.tackles += summary.tackles;

  // Energy used during match
  career.energy = Math.max(20, summary.endEnergy);

  // Coach trust, morale, fan support
  let trustDelta = Math.round((summary.rating - 6.6) * 6);
  if (won) trustDelta += 2;
  career.squadMorale = Math.max(10, Math.min(100, career.squadMorale + (won ? 5 : draw ? 1 : -4)));
  career.fanSupport = Math.max(5, Math.min(100, career.fanSupport + summary.goals * 4 + summary.assists * 3 + (won ? 3 : 0)));

  // Check active coach promise
  if (career.bigPromiseActive) {
    const p = career.bigPromiseActive;
    if (summary.rating >= p.minRating) {
      trustDelta += p.reward;
      notes.push(`Promessa cumprida! +${p.reward} confiança com o treinador.`);
    } else {
      trustDelta += p.penalty;
      notes.push(`Promessa não cumprida (${summary.rating.toFixed(1)} < ${p.minRating.toFixed(1)}).`);
    }
    career.bigPromiseActive = null;
  }

  // Update objectives
  career.objectives.forEach((obj) => {
    if (obj.done) return;
    if (obj.id === 'obj-form' && summary.rating >= 7.2) {
      obj.current += 1;
    } else if (obj.id === 'obj-pos') {
      const isDef = career.player.position === 'ZAG' || career.player.position === 'LAT' || career.player.position === 'VOL';
      obj.current += isDef ? summary.tackles : (summary.goals + summary.assists);
    }
    if (obj.current >= obj.target) {
      obj.done = true;
      trustDelta += obj.rewardTrust;
      notes.push(`Meta batida: "${obj.title}" (+${obj.rewardTrust} confiança)!`);
    }
  });

  career.coachTrust = Math.max(5, Math.min(100, career.coachTrust + trustDelta));

  s.lastResult = {
    label: fixture.label,
    homeCode: fixture.home.code,
    awayCode: fixture.away.code,
    scoreHome: hg,
    scoreAway: ag,
    rating: summary.rating
  };

  let promotedTo = null;
  let becameChampion = false;

  if (s.phase === 'league') {
    const roundMatches = s.schedule[s.round - 1] || [];
    roundMatches.forEach((m) => {
      if (m.home === s.playerClubId || m.away === s.playerClubId) {
        applyStandingResult(s.standings, m.home, m.away, hg, ag);
      } else {
        const hClub = s.standings.find((c) => c.id === m.home);
        const aClub = s.standings.find((c) => c.id === m.away);
        applyStandingResult(
          s.standings,
          m.home,
          m.away,
          simulateClubGoals((hClub?.strength || 72) + 3),
          simulateClubGoals((aClub?.strength || 72) - 2)
        );
      }
    });

    if (s.round >= s.schedule.length) {
      simulateRoundLeaders(career);
      const table = getSortedStandings(s);
      const playerRank = table.findIndex((c) => c.id === s.playerClubId);
      if (playerRank >= 0 && playerRank < 4 && table.length >= 4) {
        // Qualified for G4 Semifinals!
        const otherPair = playerRank === 0 || playerRank === 3
          ? { home: table[1].id, away: table[2].id }
          : { home: table[0].id, away: table[3].id };
        const playerSemi = playerRank === 0 || playerRank === 3
          ? { home: table[0].id, away: table[3].id }
          : { home: table[1].id, away: table[2].id };
        s.phase = 'semi';
        s.knockout = { semiPair: playerSemi, otherSemi: otherPair, finalPair: null };
        notes.push('Classificado para a Semifinal do G4!');
      } else if (playerRank >= 0 && playerRank < 2 && table.length >= 2) {
        const oppFinal = table.find((c) => c.id !== s.playerClubId) || table[0];
        s.phase = 'final';
        s.knockout = { semiPair: null, otherSemi: null, finalPair: { home: s.playerClubId, away: oppFinal.id } };
        notes.push('Classificado direto para a Grande Final!');
      } else {
        s.phase = 'complete';
        s.champion = table[0]?.name || career.club?.name || 'Campeão';
        notes.push(`Fim de temporada (${playerRank + 1}º lugar). Inicie a próxima!`);
      }
    } else {
      simulateRoundLeaders(career);
      s.round += 1;
    }
  } else if (s.phase === 'semi') {
    const advanced = won || (draw && Math.random() < 0.65);
    if (advanced) {
      const other = s.knockout.otherSemi;
      const otherWinner = Math.random() < 0.55 ? other.home : other.away;
      s.phase = 'final';
      s.knockout.finalPair = { home: s.playerClubId, away: otherWinner };
      notes.push('VITÓRIA! Você está na Grande Final!');
    } else {
      s.phase = 'complete';
      notes.push('Eliminado na semifinal. Preparar próxima temporada!');
    }
  } else if (s.phase === 'final') {
    const wonFinal = won || (draw && Math.random() < 0.6);
    if (wonFinal) {
      becameChampion = true;
      career.careerTotals.titles += 1;
      career.fanSupport = Math.min(100, career.fanSupport + 18);
      notes.push(`CAMPEÃO! Título histórico de ${s.divisionName}!`);
      const nextDivId = DIVISIONS[s.divisionId]?.next;
      if (nextDivId) {
        promotedTo = DIVISIONS[nextDivId].name;
        notes.push(`Acesso conquistado para o ${promotedTo}!`);
      }
    } else {
      notes.push('Vice-campeão na final. Grande campanha!');
    }
    s.phase = 'complete';
  }

  // Advance calendar to Monday of next week
  career.calendar.week += 1;
  career.calendar.dayIndex = 0;
  career.coachTalkedThisWeek = false;

  // Etapa 3, 4 & 5: financial payout + passive investments + agent sponsorBoost + followers + difficulty reward
  const lifeBonuses = getLifestyleBonuses(career);
  const agent = getAgentById(career.agentId);
  const diffCfg = getDifficultyConfig(career.difficultyMode);
  const extraImageMult = agent.sponsorBoost * getFollowerImageMult(career) * diffCfg.rewardMult;
  const payout = calculateMatchPayout(career, summary, won, lifeBonuses.sponsorMult, extraImageMult);
  career.wallet = (career.wallet || 0) + payout.total;
  const invIncome = collectWeeklyInvestments(career);
  if (payout.sponsorPay > 0) {
    notes.push(`Pagamento: +${formatMoneyBRL(payout.total)} (Clube ${formatMoneyBRL(payout.clubPay)} + Patrocínio ${formatMoneyBRL(payout.sponsorPay)} · ×${payout.imageMult.toFixed(2)}).`);
  } else {
    notes.push(`Pagamento: +${formatMoneyBRL(payout.total)} (salário e bônus do clube).`);
  }
  if (invIncome > 0) {
    notes.push(`Projetos & Investimentos: +${formatMoneyBRL(invIncome)} na conta.`);
  }
  if (career.contract && career.contract.cooldownWeeks > 0) {
    career.contract.cooldownWeeks = Math.max(0, career.contract.cooldownWeeks - 1);
  }

  // Etapa 5: Duo chemistry, GingaGram feed, press dilemma & light injury check
  recordPartnerChemistry(career, summary.assists, playerGoals);
  const followerGain = generatePostMatchSocialAndPress(career, summary, won, Boolean(fixture.isDerby));
  if (followerGain > 0) {
    notes.push(`GingaGram: +${followerGain.toLocaleString('pt-BR')} novos seguidores.`);
  }
  const injuryNote = checkMatchFatigueInjury(career, summary.endEnergy);
  if (injuryNote) notes.push(injuryNote);

  // Etapa 3: Seleção call-up score, trophies & Bola de Ouro Superstar
  const avgSeasonRating = s.stats.ratings.length
    ? s.stats.ratings.reduce((acc, r) => acc + r, 0) / s.stats.ratings.length
    : summary.rating;
  const awardNotes = updateSelecaoAndAwards(
    career,
    getEffectiveCareerOvr(career),
    summary,
    becameChampion,
    avgSeasonRating
  );
  notes.push(...awardNotes);

  // Etapa 5: Season Golden Boot / Top Playmaker awards
  if (s.phase === 'complete') {
    const boards = getLeagueLeaderboards(career);
    if (boards.scorers[0]?.isPlayer && (s.stats.goals || 0) >= 3) {
      const lbl = `Artilheiro · ${s.divisionName} (${career.calendar.year})`;
      if (!career.trophies.some((t) => t.label === lbl)) {
        career.trophies.push({ id: `gb-${Date.now()}`, kind: 'goldenBoot', label: lbl, club: career.club?.name || '' });
        notes.push(`CHUTEIRA DE OURO! ${lbl}!`);
      }
    }
    if (boards.assisters[0]?.isPlayer && (s.stats.assists || 0) >= 3) {
      const lbl = `Garçom · ${s.divisionName} (${career.calendar.year})`;
      if (!career.trophies.some((t) => t.label === lbl)) {
        career.trophies.push({ id: `ap-${Date.now()}`, kind: 'playmaker', label: lbl, club: career.club?.name || '' });
        notes.push(`REI DAS ASSISTÊNCIAS! ${lbl}!`);
      }
    }
  }

  // Etapa 4: check & unlock story chapters / life episodes
  if (!won && !draw && career.story && !(career.story.completedEpisodes || []).includes('ep_tough_loss')) {
    career.story.pendingToughLoss = true;
  }
  const unlockedEp = checkAndUnlockStoryEpisodes(career);
  if (unlockedEp) {
    notes.push('Novo capítulo da história disponível na aba Jornada!');
  }

  // Gradual transfer offer arrival only during open transfer windows (when listed or post-season high OVR)
  const arrivedOffer = maybeArriveTransferOffer(career, 'match');
  if (arrivedOffer) {
    notes.push(`📩 Proposta chegou do ${arrivedOffer.clubName} (${arrivedOffer.divisionShort}) na aba Mercado!`);
  }

  // Natural rest overnight after matchday
  career.energy = Math.min(100, career.energy + 18 + Math.round(lifeBonuses.dailyEnergyBonus * 0.6));

  return {
    won,
    draw,
    becameChampion,
    promotedTo,
    trustDelta,
    payout,
    invIncome,
    followerGain,
    notes,
    headline: becameChampion
      ? 'É CAMPEÃO!'
      : won
        ? 'Vitória!'
        : draw
          ? 'Empate'
          : 'Derrota'
  };
}

function findDivisionForTier(tierLabel, fallbackId) {
  const match = Object.values(DIVISIONS).find(
    (d) => d.shortName === tierLabel || d.name === tierLabel
  );
  return match ? match.id : fallbackId;
}

export function startNextSeason(career) {
  const curDiv = DIVISIONS[career.season.divisionId] || DIVISIONS.sub20;
  const rankIdx = getSortedStandings(career.season).findIndex((c) => c.id === career.season.playerClubId);
  const rank = rankIdx >= 0 ? rankIdx + 1 : 1;
  const wonFinal = career.season.phase === 'complete' && career.season.knockout?.finalPair && career.season.lastResult && career.season.lastResult.scoreHome >= career.season.lastResult.scoreAway;
  archiveCompletedSeason(career, rank, Boolean(wonFinal));

  const shouldPromote = Boolean(curDiv.next && (wonFinal || rankIdx <= 1));
  let nextDivId = shouldPromote ? curDiv.next : curDiv.id;

  // Handle loan return to parent club at end of season
  if (career.contract?.isLoan && career.contract.parentClub) {
    const parent = career.contract.parentClub;
    career.club = { ...parent };
    career.contract.isLoan = false;
    career.contract.parentClub = null;
    career.contract.seasonsLeft = Math.max(1, career.contract.seasonsLeft || 1);
    nextDivId = findDivisionForTier(parent.tier, nextDivId);
  } else if (career.contract) {
    career.contract.seasonsLeft = Math.max(1, (career.contract.seasonsLeft || 1) - 1);
  }

  career.calendar.year += 1;
  career.calendar.week = 1;
  career.calendar.dayIndex = 0;
  career.energy = 100;
  career.injury = { active: false, weeksLeft: 0, label: '' };
  career.coachTalkedThisWeek = false;
  career.objectives = createInitialObjectives(career.player.position);
  career.season = buildNewSeason(nextDivId, career.club, career.calendar.year);
  career.stage = nextDivId === 'sub20' ? 'base-sub20' : `pro-${nextDivId}`;
  ensureWorldCareerFields(career);
  checkAndUnlockStoryEpisodes(career);
  return career.season;
}

export function requestMarketOffers(career, preferredKind = 'all') {
  const agent = getAgentById(career.agentId);
  return generateMarketOffers(career, getEffectiveCareerOvr(career), preferredKind, DIVISIONS, agent);
}

export function acceptCareerOffer(career, offerId, customName) {
  if (!getTransferWindowStatus(career).isOpen) {
    return { ok: false, message: 'A Janela de Transferências está fechada neste momento!' };
  }
  const res = acceptMarketOffer(career, offerId, customName, buildNewSeason);
  if (res.ok) {
    career.objectives = createInitialObjectives(career.player.position);
    if (career.story) career.story.pendingTransferClub = res.clubName;
    ensureWorldCareerFields(career);
    pushSocialPost(career, {
      handle: '@FabrizioGinga',
      badge: 'HERE WE GO',
      text: `BOMBA! ${career.player?.name || 'Craque'} assinou com ${res.clubName}! Novo capítulo começou.`,
      likes: 28000 + Math.floor(Math.random() * 24000),
      tone: 'hype'
    });
    checkAndUnlockStoryEpisodes(career);
  }
  return res;
}

export function rejectCareerOffer(career, offerId) {
  const res = rejectMarketOffer(career, offerId);
  if (res.ok && res.offer) {
    pushSocialPost(career, {
      handle: '@ArquibancadaFC',
      badge: 'LEALDADE',
      text: `${career.player?.name || 'Craque'} recusou oferta de ${res.offer.clubName} e segue firme no ${career.club?.name || 'clube'}!`,
      likes: 15200 + Math.floor(Math.random() * 11000),
      tone: 'positive'
    });
  }
  return res;
}

export function buildSelecaoMatchSequence(career, opponent) {
  const oppStrength = opponent?.strength || 86;
  const diffCfg = getDifficultyConfig(career.difficultyMode);
  const difficulty = Math.max(1.12, Math.min(1.44, (1.2 + (oppStrength - 82) * 0.018) * diffCfg.aiMult));
  const pos = career.player.position;
  const isDef = pos === 'ZAG' || pos === 'LAT' || pos === 'VOL';

  const templates = isDef
    ? [
        { type: 'tackle', label: 'Duelo pela Seleção', intro: 'Roube a bola e lance o contra-ataque!' },
        { type: 'buildup', label: 'Saída de Bola Canarinho', intro: 'Deslize até a zona verde ou arme tabela!', startAt: 'hero' },
        { type: 'corner', label: 'Escanteio do Brasil', intro: 'Deslize fechado na área para o cabeceio!' },
        { type: 'counter', label: 'Contra-Ataque da Seleção', intro: '2×1 na cara do goleiro — passe ou cavadinha!' },
        { type: 'freekick', label: 'Falta da Amarelinha', intro: 'Você subiu para bater com categoria!' },
        { type: 'attack', label: 'Sobra na Grande Área', intro: 'Deslize pro colega ou finalize pro gol!', startAt: 'hero' }
      ]
    : [
        { type: 'buildup', label: 'Tiki-Taka da Seleção', intro: 'Deslize até a zona verde ou tabele!', startAt: 'hero' },
        { type: 'counter', label: 'Contra-Ataque Canarinho', intro: 'Goleiro saiu! Cavadinha ou deslize p/ lado!' },
        { type: 'corner', label: 'Escanteio na Área', intro: 'Deslize fechado buscando o cabeceio ou bicicleta!' },
        { type: 'freekick', label: 'Falta na Meia-Lua', intro: 'O estádio inteiro canta o hino — capricha na curva!' },
        { type: 'playmaker', label: 'Assistência de Craque', intro: 'Deslize até o colega livre para marcar!', startAt: 'hero' },
        { type: 'penalty', label: 'Pênalti pelo Brasil', intro: 'Coração na mão — só você e o goleiro!' }
      ];

  const minutes = [14, 29, 44, 58, 74, 87];
  return templates.map((tpl, idx) => ({
    ...tpl,
    minute: minutes[idx],
    difficulty
  }));
}

export function renameClubInDivision(career, clubId, newName) {
  const trimmed = (newName || '').trim();
  if (!trimmed) return;
  const club = career.season.standings.find((c) => c.id === clubId);
  if (club) {
    club.name = trimmed;
    club.code = makeCodeFromName(trimmed);
  }
  if (clubId === career.season.playerClubId && career.club) {
    career.club.name = trimmed;
  }
}
