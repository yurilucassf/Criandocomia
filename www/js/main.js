import { Pitch3DEngine } from './pitch3d.js';
import { StadiumAudio } from './audio.js';
import {
  SKIN_TONES,
  HAIR_COLORS,
  BOOT_COLORS,
  KIT_PRESETS,
  POSITIONS,
  NARRATION_FILLERS,
  createDefaultPlayer,
  buildScoutVerdict
} from './peneira-career.js';
import {
  DAYS_OF_WEEK,
  ATTR_KEYS,
  ATTR_META,
  DIVISIONS,
  getEffectiveCareerOvr,
  ensureCareerInitialized,
  getSortedStandings,
  getSquadStatus,
  getNextFixture,
  restOneDay,
  advanceToMatchday,
  trainAttribute,
  talkToCoach,
  buildMatchSequenceForCareer,
  recordMatchAndAdvance,
  startNextSeason,
  requestMarketOffers,
  acceptCareerOffer,
  buildSelecaoMatchSequence,
  renameClubInDivision
} from './season-engine.js';
import {
  BOOTS_CATALOG,
  SPONSORS_CATALOG,
  SELECAO_KIT,
  formatMoneyBRL,
  getBootById,
  getSponsorById,
  getClubKit,
  getEffectiveAttrs,
  getIdolatryTier,
  buyOrEquipBoot,
  signSponsor,
  negotiateContract,
  getNextSelecaoFixture,
  recordSelecaoMatch
} from './career-etapa3.js';
import {
  HOMES_CATALOG,
  FURNITURE_SLOTS,
  FURNITURE_CATALOG,
  CARS_CATALOG,
  CAR_COLORS,
  getLifestyleBonuses,
  buyOrSelectHome,
  buyOrEquipFurniture,
  buyOrSelectCar,
  paintSelectedCar,
  doFamilyLifestyleAction
} from './lifestyle-3d.js';
import {
  AGENTS_CATALOG,
  INVESTMENTS_CATALOG,
  getAgentById,
  formatFollowers,
  ensureSquadPartners,
  getPartnerChemistryMult,
  getLeagueLeaderboards,
  hireAgent,
  buyInvestment,
  getFollowerImageMult,
  applyPressOrDilemmaChoice,
  healInjuryWithSpa
} from './world-career.js';
import { getClubKitPattern } from './player-model.js';
import {
  INTRO_EPISODES,
  buildStreetMatch,
  buildTerraoMatch,
  getCurrentChapter,
  getVenueForCareer,
  getPendingStoryEpisode,
  applyStoryEpisodeChoice,
  checkAndUnlockStoryEpisodes
} from './story-chapters.js';
import { saveCareer, loadCareer, exportBackupCode, importBackupCode } from './storage.js';
import { configureNativeShell, hapticImpact, hapticGoal } from './native-bridge.js';

const $ = (id) => document.getElementById(id);

const screens = {
  title: $('screen-title'),
  creator: $('screen-creator'),
  match: $('screen-match'),
  verdict: $('screen-verdict'),
  career: $('screen-career'),
  matchSummary: $('screen-match-summary')
};

const TRAINING_VENUES = [
  { id: 'stadium', label: 'Estádio FC' },
  { id: 'academy', label: 'CT Base' },
  { id: 'terrao', label: 'Terrão' },
  { id: 'street', label: 'Rua' }
];

const TRAINING_WEATHERS = [
  { id: 'night', label: '🌙 Noite' },
  { id: 'sunset', label: '🌅 Sol' },
  { id: 'rain', label: '🌧️ Chuva' }
];

const WEATHER_LABELS = {
  night: '🌙 Noite',
  sunset: '🌅 Fim de Tarde',
  rain: '🌧️ Chuva'
};

const state = {
  player: createDefaultPlayer(),
  career: null,
  savedCareer: null,
  mode: 'title', // 'title' | 'creator' | 'match' | 'training' | 'drill' | 'verdict' | 'career' | 'matchSummary'
  trainingType: 'attack',
  trainingVenueIdx: 0,
  trainingWeatherIdx: 0,
  houseNightMode: false,
  lifeCategory: 'furniture', // 'furniture' | 'homes' | 'cars' | 'family' | 'invest' | 'style'
  clubSubTab: 'coach', // 'coach' | 'table' | 'leaders' | 'history'
  drill: null,
  match: null, // { kind: 'street' | 'terrao' | 'league' | 'selecao', ... }
  rewindSnapshot: null,
  seedStory: { traits: { family: 0, focus: 0, flair: 0 }, journal: [] },
  narrationTimer: null,
  toastTimer: null,
  eventPillTimer: null
};

const audio = new StadiumAudio();
let engine = null;

function buildHistoricJerseys(career) {
  if (!career) return [];
  const jerseys = [];
  const homeKit = getClubKit(career.club?.id);
  if (homeKit) {
    jerseys.push({ color: homeKit.shirt, trim: homeKit.trim || '#f8fafc', label: career.club?.code || 'CLU' });
  }
  (career.seasonHistory || []).slice(-3).forEach((s) => {
    if (s.champion) {
      jerseys.push({ color: '#facc15', trim: '#14532d', label: String(s.year) });
    }
  });
  if ((career.nationalTeam?.titles || 0) > 0) {
    jerseys.push({ color: '#facc15', trim: '#16a34a', label: 'BRA' });
  }
  return jerseys.slice(0, 5);
}

function buildHouseOptions(career) {
  return {
    playerConfig: buildCareerPlayerConfig(career),
    nightMode: Boolean(state.houseNightMode),
    jerseys: buildHistoricJerseys(career)
  };
}

function buildCareerPlayerConfig(career, customKitOverride = null) {
  const boot = getBootById(career.equippedBootId);
  const customKit = customKitOverride || getClubKit(career.club?.id) || null;
  return {
    ...career.player,
    bootColor: boot.color,
    attrs: getEffectiveAttrs(career.attrs, career.equippedBootId),
    customKit
  };
}

function applyHeroBannerForCareer(career, isSelecao = false) {
  if (!engine) return;
  if (!career) {
    engine.setHeroBanner(null);
    return;
  }
  if (isSelecao) {
    engine.setHeroBanner({ text: 'VAI BRASIL! SELEÇÃO', bg: '#16a34a', st: '#facc15', fg: '#ffffff' });
    return;
  }
  const idol = getIdolatryTier(career.fanSupport);
  if (idol.bannerPrefix) {
    const shortName = (career.player?.name || 'CRAQUE').trim().split(/\s+/)[0].toUpperCase().slice(0, 11);
    const kit = getClubKit(career.club?.id);
    const bg = kit?.shirt || '#0f172a';
    const st = kit?.trim && kit.trim !== bg ? kit.trim : '#a3e635';
    const fg = ['#f8fafc', '#facc15', '#eab308', '#7dd3fc'].includes(bg.toLowerCase()) ? '#0f172a' : '#ffffff';
    engine.setHeroBanner({
      text: `${idol.bannerPrefix} ${shortName} #${career.player?.jerseyNumber || 10}`,
      bg,
      st,
      fg
    });
  } else {
    engine.setHeroBanner(null);
  }
}

function showToast(message) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

function showEventPill(text) {
  const pill = $('play-event-pill');
  if (!pill) return;
  pill.textContent = text;
  pill.classList.remove('hidden');
  clearTimeout(state.eventPillTimer);
  state.eventPillTimer = setTimeout(() => pill.classList.add('hidden'), 2400);
}

function setActiveScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    if (el) el.classList.toggle('active', key === name);
  });
  document.body.classList.toggle('career-active', name === 'career');
  $('screen-career')?.classList.remove('house-view-active');
  $('house-3d-viewport')?.classList.add('hidden');
  $('btn-home-quick')?.classList.toggle('hidden', name === 'title');
  $('hud-play')?.classList.add('hidden');
  $('hud-play')?.classList.remove('training-active');
  $('training-toolbar')?.classList.add('hidden');
  $('play-event-pill')?.classList.add('hidden');
  $('play-banner')?.classList.add('hidden');
  $('goal-celebration-bar')?.classList.add('hidden');
  $('btn-play-rewind')?.classList.add('hidden');
  $('play-retry-row')?.classList.add('hidden');
  $('play-telemetry')?.classList.add('hidden');
}

function refreshTitleSaveStrip() {
  state.savedCareer = loadCareer();
  if (state.savedCareer) {
    ensureCareerInitialized(state.savedCareer);
  }
  const strip = $('saved-career-summary');
  const contBtn = $('btn-continue-career');
  const startBtn = $('btn-start-career');

  if (state.savedCareer) {
    strip.classList.remove('hidden');
    contBtn.classList.remove('hidden');
    if (startBtn) {
      startBtn.textContent = 'Nova Carreira (Modo História)';
      startBtn.classList.remove('btn-primary');
      startBtn.classList.add('btn-secondary');
    }
    $('saved-career-name').textContent = state.savedCareer.player.name;
    const clubLabel = state.savedCareer.club?.name || 'Base Sub-20';
    const ovr = getEffectiveCareerOvr(state.savedCareer);
    const ch = getCurrentChapter(state.savedCareer);
    $('saved-career-meta').textContent = `Cap. ${ch.num} · OVR ${ovr} · ${clubLabel}`;
  } else {
    strip.classList.add('hidden');
    contBtn.classList.add('hidden');
    if (startBtn) {
      startBtn.textContent = 'Iniciar Modo História (Da Rua ao Topo)';
      startBtn.classList.add('btn-primary');
      startBtn.classList.remove('btn-secondary');
    }
  }
}

function buildSwatches(containerId, items, activeHex, onPick) {
  const container = $(containerId);
  if (!container) return;
  container.innerHTML = '';
  items.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${item.hex === activeHex ? ' active' : ''}`;
    btn.style.background = item.hex;
    btn.setAttribute('aria-label', item.label);
    btn.addEventListener('click', () => {
      container.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onPick(item.hex);
    });
    container.appendChild(btn);
  });
}

function buildKitButtons() {
  const container = $('kit-swatches');
  if (!container) return;
  container.innerHTML = '';
  KIT_PRESETS.forEach((kit) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `kit-btn${kit.id === state.player.kitId ? ' active' : ''}`;
    btn.innerHTML = `<span class="kit-chip" style="background:linear-gradient(135deg, ${kit.shirt} 55%, ${kit.shorts} 55%)"></span><span>${kit.name}</span>`;
    btn.addEventListener('click', () => {
      container.querySelectorAll('.kit-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.kitId = kit.id;
      engine?.setPlayerConfig(state.player);
    });
    container.appendChild(btn);
  });
}

function renderCreatorAttributes() {
  const pos = POSITIONS[state.player.position] || POSITIONS.CA;
  $('creator-pos-badge').textContent = pos.code;
  const rows = [
    ['FIN', pos.attrs.finish],
    ['CUR', pos.attrs.curve],
    ['PAS', pos.attrs.pass],
    ['DES', pos.attrs.tackle],
    ['FIS', pos.attrs.physical]
  ];
  $('creator-attrs').innerHTML = rows
    .map(([label, val]) => `<div class="attr-item"><span>${label}</span><strong>${val}</strong></div>`)
    .join('');
}

function syncPlayHeroPill(numOverride = null) {
  const pill = $('play-hero-pill');
  if (!pill) return;
  const num = numOverride ?? state.player?.jerseyNumber ?? 10;
  pill.textContent = `★ VOCÊ #${num}`;
}

function syncCreatorStep(activeTabId) {
  const order = ['tab-profile', 'tab-appearance', 'tab-kit'];
  const idx = Math.max(0, order.indexOf(activeTabId));
  const nextBtn = $('btn-creator-next');
  const playBtn = $('btn-go-peneira');
  const isLast = idx >= order.length - 1;
  if (nextBtn) {
    nextBtn.classList.toggle('hidden', isLast);
    nextBtn.textContent = idx === 0 ? '2 · Aparência →' : '3 · Uniforme →';
  }
  if (playBtn) {
    playBtn.classList.toggle('hidden', !isLast);
  }
}

function activateCreatorTab(tabId) {
  const btn = $(tabId);
  if (!btn) return;
  const targetId = btn.getAttribute('aria-controls');
  document.querySelectorAll('#screen-creator .tab-btn').forEach((b) => {
    const active = b === btn;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('#screen-creator .tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === targetId);
  });
  syncCreatorStep(tabId);
}

function openCreator() {
  state.mode = 'creator';
  state.player.attrs = null;
  state.player.customKit = null;
  setActiveScreen('creator');
  activateCreatorTab('tab-profile');
  $('input-player-name').value = state.player.name;
  $('input-jersey-number').value = String(state.player.jerseyNumber);
  renderCreatorAttributes();
  engine?.setVenue('street');
  engine?.setPlayerConfig(state.player);
  engine?.setMode('creator');

  const vp = $('creator-viewport');
  if (vp && !vp.dataset.bound) {
    vp.dataset.bound = '1';
    let dragging = false;
    let lastX = 0;
    vp.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      audio.unlock();
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging || state.mode !== 'creator' || !engine) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      engine.creatorYaw += dx * 0.014;
    });
    window.addEventListener('pointerup', () => { dragging = false; });
  }
}

function getPlayInstruction(type) {
  if (type === 'buildup') return 'Passe na Zona Verde ou tabele (⇄)';
  if (type === 'playmaker') return 'Toque no colega (⚽): ele chuta pro gol!';
  if (type === 'corner') return 'Toque no colega na área p/ cabecear!';
  if (type === 'counter') return '2×1: toque p/ assistência ou cavadinha!';
  if (type === 'tackle') return 'Anel DOURADO: deslize p/ desarmar';
  if (type === 'freekick') return 'Curva pro gol ou toque no colega livre';
  if (type === 'penalty') return 'Escolha o canto e deslize pro gol';
  return 'Toque no colega p/ assistir · Risco chuta';
}

function handlePlayStateChange(playState) {
  if (playState === 'rebound') {
    $('play-instruction').textContent = 'Bola viva no rebote! A jogada continua!';
  } else if (playState === 'aiming' && engine?.currentPlay?.type) {
    $('play-instruction').textContent = getPlayInstruction(engine.currentPlay.type);
  }
}

function handlePlayEvent(ev) {
  if (!ev?.text) return;
  showEventPill(ev.text);
  if (ev.type === 'passReceived' || ev.type === 'reboundWon') {
    hapticImpact('light');
  }
}

/* === Story Cutscene / Episode Modal === */
function openStoryModal(ep, allowClose, onPick) {
  const modal = $('modal-story');
  if (!modal || !ep) return;
  $('story-chapter-tag').textContent = ep.chapterTag;
  $('story-speaker-avatar').textContent = ep.speakerAvatar;
  $('story-speaker-role').textContent = ep.speakerRole;
  $('story-speaker-name').textContent = ep.speakerName;
  $('story-narrative-text').textContent = ep.text;
  $('btn-close-story').classList.toggle('hidden', !allowClose);

  const list = $('story-choices-list');
  list.innerHTML = '';
  ep.choices.forEach((choice, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'story-choice-btn';
    btn.innerHTML = `<span>${choice.label}</span>${choice.tag ? `<span class="story-choice-tag">${choice.tag}</span>` : ''}`;
    btn.addEventListener('click', () => {
      modal.classList.add('hidden');
      onPick(idx, choice);
    });
    list.appendChild(btn);
  });
  modal.classList.remove('hidden');
}

function beginStoryOnboarding() {
  const rawName = $('input-player-name').value.trim();
  state.player.name = rawName || 'Lukinhas';
  const rawNum = Number($('input-jersey-number').value);
  state.player.jerseyNumber = Number.isFinite(rawNum) ? Math.max(1, Math.min(99, Math.round(rawNum))) : 10;
  state.seedStory = { traits: { family: 0, focus: 0, flair: 0 }, journal: [] };

  engine?.setVenue('street');
  openStoryModal(INTRO_EPISODES.intro_rua, false, (idx, choice) => {
    if (choice.trait) state.seedStory.traits[choice.trait] = (state.seedStory.traits[choice.trait] || 0) + 10;
    state.seedStory.journal.push(`Rua da Vila: ${choice.label}`);
    startStreetIntroMatch();
  });
}

function startStreetIntroMatch() {
  clearInterval(state.narrationTimer);
  const spec = buildStreetMatch(state.player);
  state.match = {
    kind: 'street',
    venue: spec.venue,
    homeCode: spec.homeCode,
    awayCode: spec.awayCode,
    contextLabel: spec.contextLabel,
    clock: 0,
    scoreHome: 0,
    scoreAway: 0,
    rating: 6.5,
    energy: 100,
    scoutInterest: 24,
    momentIndex: 0,
    rewindsLeft: 1,
    sequence: spec.sequence.map((s) => ({ ...s, venue: spec.venue, oppKit: spec.oppKit })),
    stats: { goals: 0, assists: 0, tackles: 0, golacos: 0, buildups: 0 },
    inPlay: false
  };
  state.mode = 'match';
  setActiveScreen('match');
  $('panel-briefing').classList.remove('hidden');
  $('panel-narration').classList.add('hidden');
  $('briefing-avatar').textContent = 'BI';
  $('briefing-role').textContent = 'Capítulo 1 · Vila Esperança';
  $('briefing-title').textContent = 'Desafio no Asfalto com o Biel';
  $('hud-meter-label').textContent = 'Moral';
  $('briefing-quote').textContent = '“Toca de primeira! Não precisa correr com a bola sozinho: clica no parceiro pra passar, arma a tabela e faz o golzinho antes de escurecer!”';
  $('briefing-goals').innerHTML = `
    <li><span>Cenário</span><span class="goal-status done">Futebol de Rua 3D</span></li>
    <li><span>Jogadas</span><span class="goal-status pending">${spec.sequence.length} lances encadeados</span></li>
    <li><span>Objetivo</span><span class="goal-status done">Passes, Assistência &amp; Gol</span></li>
  `;
  updateMatchHud();
  engine?.setHeroBanner(null);
  engine?.setVenue('street');
  engine?.setMatchAtmosphere({
    weather: 'sunset',
    isDerby: false,
    homeColor: spec.homeKit?.shirt,
    trimColor: spec.homeKit?.trim,
    oppColor: spec.oppKit?.shirt,
    partners: [
      { number: 7, name: 'Biel', skinTone: '#8e5531', hairStyle: 'braids', chemistry: 65 },
      { number: 9, name: 'Cauã', skinTone: '#be7d52', hairStyle: 'short', chemistry: 55 }
    ],
    partnerChemistryMult: 1.05
  });
  engine?.setPlayerConfig({ ...state.player, customKit: spec.homeKit });
  engine?.setMatchEnergy(100);
  engine?.setMode('matchIdle');
}

function startTerraoIntroMatch() {
  clearInterval(state.narrationTimer);
  const spec = buildTerraoMatch(state.player);
  const pos = POSITIONS[state.player.position] || POSITIONS.CA;
  state.match = {
    kind: 'terrao',
    venue: spec.venue,
    homeCode: spec.homeCode,
    awayCode: spec.awayCode,
    contextLabel: spec.contextLabel,
    clock: 0,
    scoreHome: 0,
    scoreAway: 0,
    rating: 6.6,
    energy: 100,
    scoutInterest: 28,
    momentIndex: 0,
    rewindsLeft: 1,
    sequence: spec.sequence.map((s) => ({ ...s, venue: spec.venue, oppKit: spec.oppKit })),
    stats: { goals: 0, assists: 0, tackles: 0, golacos: 0, buildups: 0 },
    inPlay: false
  };
  state.mode = 'match';
  setActiveScreen('match');
  $('panel-briefing').classList.remove('hidden');
  $('panel-narration').classList.add('hidden');
  $('briefing-avatar').textContent = 'SV';
  $('briefing-role').textContent = 'Capítulo 2 · Terrão São Jorge';
  $('briefing-title').textContent = 'Seu Valdir está no alambrado!';
  $('hud-meter-label').textContent = 'Olheiro';
  $('briefing-quote').textContent = pos.quote;
  $('briefing-goals').innerHTML = pos.goals
    .map((g) => `<li><span>${g.label}</span><span class="goal-status pending">0/${g.target}</span></li>`)
    .join('');
  updateMatchHud();
  engine?.setHeroBanner(null);
  engine?.setVenue('terrao');
  engine?.setMatchAtmosphere({
    weather: 'sunset',
    isDerby: false,
    homeColor: spec.homeKit?.shirt,
    trimColor: spec.homeKit?.trim,
    oppColor: spec.oppKit?.shirt,
    partners: [
      { number: 7, name: 'Biel', skinTone: '#8e5531', hairStyle: 'braids', chemistry: 68 },
      { number: 9, name: 'Cauã', skinTone: '#be7d52', hairStyle: 'short', chemistry: 58 }
    ],
    partnerChemistryMult: 1.06
  });
  engine?.setPlayerConfig({ ...state.player, customKit: spec.homeKit });
  engine?.setMatchEnergy(100);
  engine?.setMode('matchIdle');
}

function startLeagueMatch() {
  if (!state.career) return;
  const fixture = getNextFixture(state.career);
  if (!fixture) {
    showToast('Temporada concluída! Inicie a próxima temporada.');
    return;
  }
  const restInfo = advanceToMatchday(state.career);
  if (restInfo.daysLeft > 0) {
    showToast(`Você descansou ${restInfo.daysLeft}d até domingo (+${restInfo.gained} energia).`);
  }
  saveCareer(state.career);

  const venue = getVenueForCareer(state.career);
  const status = getSquadStatus(state.career.coachTrust);
  const seq = buildMatchSequenceForCareer(state.career, fixture.opponent).map((step) => ({
    ...step,
    venue
  }));

  state.match = {
    kind: 'league',
    venue,
    fixture,
    homeCode: fixture.home.code,
    awayCode: fixture.away.code,
    contextLabel: fixture.label,
    clock: Math.max(0, status.startMinute - 1),
    scoreHome: 0,
    scoreAway: 0,
    rating: 6.5,
    energy: state.career.energy,
    scoutInterest: state.career.coachTrust,
    momentIndex: 0,
    rewindsLeft: 1,
    sequence: seq,
    stats: { goals: 0, assists: 0, tackles: 0, golacos: 0, buildups: 0 },
    inPlay: false
  };

  state.mode = 'match';
  state.player = buildCareerPlayerConfig(state.career);
  setActiveScreen('match');
  $('panel-briefing').classList.remove('hidden');
  $('panel-narration').classList.add('hidden');
  $('briefing-avatar').textContent = 'PM';
  $('briefing-role').textContent = fixture.isDerby
    ? `🔥 ${fixture.derbyTitle || 'CLÁSSICO'} · ${fixture.label}`
    : `${state.career.season.divisionName} · ${fixture.label}`;
  $('briefing-title').textContent = `${fixture.home.name} × ${fixture.away.name}`;
  $('hud-meter-label').textContent = 'Técnico';
  $('briefing-quote').textContent = status.id === 'bench'
    ? '“Você entra no 2º tempo hoje. Jogue pro time, ache o passe livre e decida!”'
    : '“Lembre-se: futebol é coletivo! Clique nos companheiros para tabelar e marque quando surgir a brecha.”';
  $('briefing-goals').innerHTML = `
    <li><span>Status na partida</span><span class="goal-status done">${status.label}</span></li>
    <li><span>Clima &amp; Lances</span><span class="goal-status pending">${WEATHER_LABELS[fixture.weather || 'night']} · ${seq.length} lances</span></li>
    <li><span>Energia inicial</span><span class="goal-status done">${Math.round(state.career.energy)}%</span></li>
  `;

  const homeKit = getClubKit(state.career.club?.id);
  updateMatchHud();
  engine?.setVenue(venue);
  engine?.setMatchAtmosphere({
    weather: fixture.weather || 'night',
    isDerby: Boolean(fixture.isDerby),
    homeColor: homeKit?.shirt,
    trimColor: homeKit?.trim,
    oppColor: fixture.opponent?.kit?.shirt,
    partners: ensureSquadPartners(state.career),
    partnerChemistryMult: getPartnerChemistryMult(state.career),
    homeKitPattern: getClubKitPattern(state.career.club?.id),
    oppKitPattern: getClubKitPattern(fixture.opponent?.id)
  });
  applyHeroBannerForCareer(state.career, false);
  engine?.setPlayerConfig(state.player);
  engine?.setMatchEnergy(state.career.energy);
  engine?.setMode('matchIdle');
}

function startSelecaoMatch() {
  if (!state.career) return;
  const fixture = getNextSelecaoFixture(state.career);
  if (!fixture) {
    showToast('Nenhuma partida da Seleção pendente no momento.');
    return;
  }
  const seq = buildSelecaoMatchSequence(state.career, fixture.opponent).map((step) => ({
    ...step,
    venue: 'stadium',
    oppKit: fixture.opponent.kit
  }));

  state.match = {
    kind: 'selecao',
    venue: 'stadium',
    fixture,
    homeCode: 'BRA',
    awayCode: fixture.opponent.code,
    contextLabel: fixture.label,
    clock: 0,
    scoreHome: 0,
    scoreAway: 0,
    rating: 6.5,
    energy: 100,
    scoutInterest: 85,
    momentIndex: 0,
    rewindsLeft: 1,
    sequence: seq,
    stats: { goals: 0, assists: 0, tackles: 0, golacos: 0, buildups: 0 },
    inPlay: false
  };
  state.mode = 'match';
  state.player = buildCareerPlayerConfig(state.career, SELECAO_KIT);
  setActiveScreen('match');
  $('panel-briefing').classList.remove('hidden');
  $('panel-narration').classList.add('hidden');
  $('briefing-avatar').textContent = 'BR';
  $('briefing-role').textContent = `Seleção Brasileira · ${fixture.label}`;
  $('briefing-title').textContent = `Brasil × ${fixture.opponent.name}`;
  $('hud-meter-label').textContent = 'Nação';
  $('briefing-quote').textContent = '“A Amarelinha pesa — troque passes com classe e traga a taça para o Brasil!”';
  $('briefing-goals').innerHTML = `
    <li><span>Competição</span><span class="goal-status done">Copa das Nações</span></li>
    <li><span>Adversário</span><span class="goal-status pending">${fixture.opponent.name}</span></li>
    <li><span>Lances</span><span class="goal-status done">${seq.length} jogadas</span></li>
  `;
  updateMatchHud();
  engine?.setVenue('stadium');
  engine?.setMatchAtmosphere({
    weather: 'night',
    isDerby: true,
    homeColor: SELECAO_KIT.shirt,
    trimColor: SELECAO_KIT.trim,
    oppColor: fixture.opponent?.kit?.shirt,
    partners: ensureSquadPartners(state.career),
    partnerChemistryMult: getPartnerChemistryMult(state.career),
    homeKitPattern: 'solid',
    oppKitPattern: getClubKitPattern(fixture.opponent?.code)
  });
  applyHeroBannerForCareer(state.career, true);
  engine?.setPlayerConfig(state.player);
  engine?.setMatchEnergy(100);
  engine?.setMode('matchIdle');
}

function updateMatchHud() {
  const m = state.match;
  if (!m) return;
  $('hud-code-home').textContent = m.homeCode;
  $('hud-code-away').textContent = m.awayCode;
  $('hud-score-home').textContent = String(m.scoreHome);
  $('hud-score-away').textContent = String(m.scoreAway);
  $('hud-clock').textContent = `${String(m.clock).padStart(2, '0')}'`;
  $('hud-rating').textContent = m.rating.toFixed(1);
  $('bar-energy').style.width = `${Math.max(0, Math.min(100, m.energy))}%`;
  $('bar-scout').style.width = `${Math.max(0, Math.min(100, m.scoutInterest))}%`;
  $('narration-moment-count').textContent = `Lance ${m.momentIndex}/${m.sequence.length}`;
}

function appendLog(minute, text, isEvent = false) {
  const log = $('narration-log');
  if (!log) return;
  const div = document.createElement('div');
  div.className = `log-line${isEvent ? ' event' : ''}`;
  div.innerHTML = `<strong>${String(minute).padStart(2, '0')}'</strong><span>${text}</span>`;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function kickoffMatch() {
  audio.unlock();
  audio.playWhistle('short');
  audio.setCrowdTension(0.34);
  $('panel-briefing').classList.add('hidden');
  $('panel-narration').classList.remove('hidden');
  $('narration-log').innerHTML = '';
  const intro = state.match?.kind === 'street'
    ? 'Bola no asfalto! Começa o desafio na Vila Esperança!'
    : state.match?.kind === 'terrao'
      ? 'Apita o juiz no Terrão São Jorge! Seu Valdir está observando!'
      : state.match?.kind === 'selecao'
        ? `Hino cantado! Bola rolando para Brasil × ${state.match.awayCode}!`
        : `Bola rolando para ${state.match.homeCode} × ${state.match.awayCode}!`;
  appendLog(state.match?.clock || 0, intro, true);
  resumeNarration();
}

function endCurrentMatch() {
  const m = state.match;
  if (!m) return;
  if (m.kind === 'street') finishStreetMatch();
  else if (m.kind === 'terrao') finishTerraoVerdict();
  else if (m.kind === 'selecao') finishSelecaoMatch();
  else finishLeagueMatch();
}

function resumeNarration() {
  clearInterval(state.narrationTimer);
  const m = state.match;
  if (!m) return;
  if (m.momentIndex >= m.sequence.length) {
    $('narration-status').textContent = 'Minutos finais…';
    $('btn-fast-moment').textContent = "Encerrar Partida (90')";
    $('btn-fast-moment').onclick = endCurrentMatch;
    state.narrationTimer = setInterval(() => {
      if (m.clock >= 90) {
        clearInterval(state.narrationTimer);
        endCurrentMatch();
        return;
      }
      m.clock = Math.min(90, m.clock + 2);
      updateMatchHud();
    }, 300);
    return;
  }

  const nextMoment = m.sequence[m.momentIndex];
  $('narration-status').textContent = 'Rolando a bola…';
  $('btn-fast-moment').textContent = `Ir para lance (${nextMoment.minute}')`;
  $('btn-fast-moment').onclick = () => triggerMoment(nextMoment);
  state.narrationTimer = setInterval(() => {
    m.clock = Math.min(nextMoment.minute, m.clock + 2);
    if (m.clock % 8 === 0 && m.clock < nextMoment.minute) {
      appendLog(m.clock, NARRATION_FILLERS[Math.floor(Math.random() * NARRATION_FILLERS.length)], false);
    }
    updateMatchHud();
    if (m.clock >= nextMoment.minute) {
      clearInterval(state.narrationTimer);
      triggerMoment(nextMoment);
    }
  }, 400);
}

function triggerMoment(moment) {
  clearInterval(state.narrationTimer);
  const m = state.match;
  m.clock = moment.minute;
  m.inPlay = true;
  appendLog(moment.minute, `${moment.label}: ${moment.intro}`, true);
  updateMatchHud();

  $('panel-narration').classList.add('hidden');
  $('hud-play').classList.remove('hidden', 'training-active');
  $('training-toolbar').classList.add('hidden');
  $('play-banner').classList.add('hidden');
  $('goal-celebration-bar').classList.add('hidden');
  $('btn-play-rewind').classList.add('hidden');
  $('play-retry-row').classList.add('hidden');
  $('play-telemetry').classList.add('hidden');

  const typeLabels = {
    attack: 'ATAQUE COMBINADO',
    buildup: 'SAÍDA DE PRESSÃO',
    playmaker: 'ASSISTÊNCIA',
    corner: 'ESCANTEIO NA ÁREA',
    counter: 'CONTRA-ATAQUE 2x1',
    freekick: 'FALTA',
    penalty: 'PÊNALTI',
    tackle: 'DESARME 1x1'
  };
  $('play-type-badge').textContent = typeLabels[moment.type] || 'JOGADA';
  $('play-context-text').textContent = `${m.contextLabel} · ${moment.minute}'`;
  $('play-instruction').textContent = getPlayInstruction(moment.type);
  syncPlayHeroPill(state.player?.jerseyNumber);

  engine?.setMatchEnergy(m.energy);
  engine?.setupPlay(moment);
}

function handleKickTelemetry({ speedKmh, curvePct }) {
  hapticImpact('medium');
  $('play-telemetry').classList.remove('hidden');
  $('telemetry-power').textContent = `Força ${speedKmh} km/h`;
  $('telemetry-curve').textContent = `Curva ${curvePct}%`;
}

function handlePlayResult(res) {
  const banner = $('play-banner');
  banner.className = `play-banner ${res.variant || 'miss'}`;
  $('banner-title').textContent = res.title;
  $('banner-sub').textContent = res.subtitle;
  banner.classList.remove('hidden');

  const isGoalPlay = res.outcome === 'goal' || res.outcome === 'golaco' || res.outcome === 'assist_goal' || res.outcome === 'team_goal';
  const celBar = $('goal-celebration-bar');
  const replayBtn = $('btn-goal-replay');
  const rewindBtn = $('btn-play-rewind');
  if (celBar) celBar.classList.toggle('hidden', !isGoalPlay);
  if (replayBtn) replayBtn.classList.toggle('hidden', !isGoalPlay || !(engine?.lastGoalReplay?.length >= 8));
  if (rewindBtn) rewindBtn.classList.add('hidden');

  if (res.variant === 'golaco' || res.variant === 'success') hapticGoal();
  else hapticImpact('heavy');

  if (state.mode === 'training') {
    $('play-retry-row').classList.remove('hidden');
    $('btn-play-continue').textContent = 'Novo Lance';
    $('btn-play-continue').onclick = () => startTrainingPlay(state.trainingType);
    return;
  }

  if (state.mode === 'drill' && state.drill) {
    const isHit = res.variant === 'success' || res.variant === 'golaco' || Boolean(res.assistCredited);
    if (isHit) state.drill.hits += 1;
    state.drill.rep += 1;
    $('play-retry-row').classList.remove('hidden');
    if (state.drill.rep < state.drill.maxReps) {
      $('btn-play-continue').textContent = `Próxima Repetição (${state.drill.rep + 1}/${state.drill.maxReps})`;
      $('btn-play-continue').onclick = () => launchNextDrillRep();
    } else {
      $('btn-play-continue').textContent = 'Concluir Treino no CT';
      $('btn-play-continue').onclick = () => {
        const mult = 1.45 + state.drill.hits * 0.25;
        const result = trainAttribute(state.career, state.drill.attrKey, mult);
        saveCareer(state.career);
        state.drill = null;
        openCareerHub('train');
        showToast(result.ok ? `${result.message} (Bônus Campo 3D!)` : result.message);
      };
    }
    return;
  }

  const m = state.match;
  if (!m) return;

  // Snapshot before mutating match state so "Visão de Craque" cleanly rewinds!
  const snapshot = {
    momentIndex: m.momentIndex,
    rating: m.rating,
    scoutInterest: m.scoutInterest,
    energy: m.energy,
    scoreHome: m.scoreHome,
    scoreAway: m.scoreAway,
    stats: { ...m.stats }
  };

  m.momentIndex += 1;
  m.rating = Math.max(4.5, Math.min(10, m.rating + res.ratingDelta));
  m.scoutInterest = Math.max(5, Math.min(100, m.scoutInterest + res.scoutDelta));
  m.energy = Math.max(18, Math.min(100, m.energy + res.energyDelta));

  const isPlayerHome = m.kind !== 'league' || m.fixture?.isHome;
  const addPlayerGoal = () => { if (isPlayerHome) m.scoreHome += 1; else m.scoreAway += 1; };
  const addOppGoal = () => { if (isPlayerHome) m.scoreAway += 1; else m.scoreHome += 1; };

  if (res.outcome === 'goal' || res.outcome === 'golaco') {
    m.stats.goals += 1;
    addPlayerGoal();
    if (res.outcome === 'golaco') m.stats.golacos += 1;
  } else if (res.outcome === 'assist_goal') {
    m.stats.assists += 1;
    addPlayerGoal();
  } else if (res.outcome === 'team_goal') {
    addPlayerGoal();
  } else if (res.outcome === 'buildup') {
    m.stats.buildups = (m.stats.buildups || 0) + 1;
  } else if (res.outcome === 'tackle') {
    m.stats.tackles += 1;
  } else if (res.outcome === 'dribbled' || res.outcome === 'foul') {
    if (Math.random() < 0.3) addOppGoal();
  }
  if (res.tackleWon && res.outcome !== 'tackle') {
    m.stats.tackles += 1;
  }
  if (res.assistCredited && res.outcome !== 'assist_goal') {
    m.stats.assists += 1;
  }

  updateMatchHud();
  appendLog(m.clock, `${res.title} — ${res.subtitle}`, true);

  const canRewind = !isGoalPlay && res.outcome !== 'buildup' && res.outcome !== 'tackle' && (m.rewindsLeft || 0) > 0 && Boolean(engine?.lastPlaySnapshot);
  if (rewindBtn && canRewind) {
    state.rewindSnapshot = snapshot;
    rewindBtn.textContent = `⏪ Visão de Craque (${m.rewindsLeft})`;
    rewindBtn.classList.remove('hidden');
    rewindBtn.onclick = () => {
      if (!state.rewindSnapshot || !m || (m.rewindsLeft || 0) <= 0) return;
      const snap = state.rewindSnapshot;
      state.rewindSnapshot = null;
      m.momentIndex = snap.momentIndex;
      m.rating = snap.rating;
      m.scoutInterest = snap.scoutInterest;
      m.energy = snap.energy;
      m.scoreHome = snap.scoreHome;
      m.scoreAway = snap.scoreAway;
      m.stats = { ...snap.stats };
      m.rewindsLeft -= 1;
      updateMatchHud();
      banner.classList.add('hidden');
      celBar?.classList.add('hidden');
      rewindBtn.classList.add('hidden');
      $('play-retry-row').classList.add('hidden');
      $('play-telemetry').classList.add('hidden');
      hapticImpact('medium');
      if (engine?.rewindCurrentPlay()) {
        showEventPill('VISÃO DE CRAQUE! Tente novamente.');
      }
    };
  } else {
    state.rewindSnapshot = null;
  }

  $('play-retry-row').classList.remove('hidden');
  $('btn-play-continue').textContent = m.momentIndex >= m.sequence.length
    ? (m.kind === 'street' ? 'Concluir Capítulo 1' : m.kind === 'terrao' ? 'Ver Veredito do Olheiro' : 'Ver Resumo da Partida')
    : 'Continuar Partida';
  $('btn-play-continue').onclick = () => {
    $('hud-play').classList.add('hidden');
    $('play-banner').classList.add('hidden');
    celBar?.classList.add('hidden');
    rewindBtn?.classList.add('hidden');
    $('play-retry-row').classList.add('hidden');
    $('play-telemetry').classList.add('hidden');
    if (m.momentIndex >= m.sequence.length) {
      endCurrentMatch();
    } else {
      $('panel-narration').classList.remove('hidden');
      engine?.setMode('matchIdle');
      audio.setCrowdTension(0.32);
      resumeNarration();
    }
  };
}

function finishStreetMatch() {
  clearInterval(state.narrationTimer);
  audio.playWhistle('fulltime');
  const m = state.match;
  state.mode = 'matchSummary';
  setActiveScreen('matchSummary');
  engine?.setMode('title');
  $('summary-round-label').textContent = 'Capítulo 1 · Futebol de Rua Concluído';
  $('summary-headline').textContent = 'Lenda da Rua!';
  $('summary-rating').textContent = m.rating.toFixed(1);
  $('summary-scoreboard').textContent = `RUA ${m.scoreHome} × ${m.scoreAway} VIZ`;
  $('summary-stats').innerHTML = `
    <div class="stat-cell"><span>Gols</span><strong>${m.stats.goals}</strong></div>
    <div class="stat-cell"><span>Assists</span><strong>${m.stats.assists}</strong></div>
    <div class="stat-cell"><span>Construção</span><strong>${m.stats.buildups || 0}</strong></div>
    <div class="stat-cell"><span>Moral</span><strong>${Math.round(m.scoutInterest)}%</strong></div>
  `;
  $('summary-notes').innerHTML = `
    <li><span>A rua inteira aplaudiu suas tabelas e passes de primeira!</span><span class="goal-status done">OK</span></li>
    <li><span>Tio Zeca te chamou para jogar a Copa do Terrão São Jorge.</span><span class="goal-status done">CAP. 2</span></li>
  `;
  const btn = $('btn-summary-back-hub');
  btn.textContent = 'Ir para o Terrão (Cap. 2)';
  btn.onclick = () => {
    engine?.setVenue('terrao');
    openStoryModal(INTRO_EPISODES.intro_terrao, false, (idx, choice) => {
      if (choice.trait) state.seedStory.traits[choice.trait] = (state.seedStory.traits[choice.trait] || 0) + 10;
      state.seedStory.journal.push(`Terrão São Jorge: ${choice.label}`);
      startTerraoIntroMatch();
    });
  };
}

function finishTerraoVerdict() {
  clearInterval(state.narrationTimer);
  audio.playWhistle('fulltime');
  const m = state.match;
  const verdict = buildScoutVerdict(state.player.position, m.stats, m.rating, m.scoutInterest);
  state.mode = 'verdict';
  setActiveScreen('verdict');
  engine?.setHeroBanner(null);
  engine?.setMode('title');

  $('verdict-headline').textContent = verdict.headline;
  $('verdict-rating').textContent = m.rating.toFixed(1);
  $('verdict-quote').textContent = verdict.quote;
  $('verdict-stats').innerHTML = `
    <div class="stat-cell"><span>Gols</span><strong>${m.stats.goals}</strong></div>
    <div class="stat-cell"><span>Assists</span><strong>${m.stats.assists}</strong></div>
    <div class="stat-cell"><span>Desarmes</span><strong>${m.stats.tackles}</strong></div>
    <div class="stat-cell"><span>Olheiro</span><strong>${Math.round(m.scoutInterest)}%</strong></div>
  `;
  $('verdict-goals').innerHTML = verdict.goalChecks
    .map((g) => `<li><span>${g.label}</span><span class="goal-status ${g.achieved ? 'done' : 'missed'}">${g.achieved ? '✓ ' : ''}${g.stat === 'rating' ? g.current.toFixed(1) : g.current}/${g.target}</span></li>`)
    .join('');

  const offersList = $('offers-list');
  offersList.innerHTML = '';
  verdict.offers.forEach((offer, idx) => {
    const row = document.createElement('div');
    row.className = 'offer-row';
    row.innerHTML = `
      <div class="offer-info">
        <input class="offer-name-input" type="text" maxlength="28" value="${offer.name}" aria-label="Editar nome do clube ${idx + 1}" />
        <span class="offer-meta">${offer.tier} · ${offer.role} · R$ ${offer.salary.toLocaleString('pt-BR')}/mês</span>
      </div>
      <button type="button" class="btn btn-primary offer-sign-btn">Assinar</button>
    `;
    const input = row.querySelector('.offer-name-input');
    row.querySelector('.offer-sign-btn').addEventListener('click', () => {
      const chosenName = input.value.trim() || offer.name;
      const careerData = ensureCareerInitialized({
        player: { ...state.player, customKit: null },
        club: { ...offer, name: chosenName },
        stage: 'base-sub20',
        seedStory: state.seedStory,
        peneiraStats: { ...m.stats, rating: Number(m.rating.toFixed(1)), scoutInterest: Math.round(m.scoutInterest) },
        energy: 100
      });
      requestMarketOffers(careerData, 'all');
      checkAndUnlockStoryEpisodes(careerData);
      state.career = careerData;
      saveCareer(careerData);
      refreshTitleSaveStrip();
      hapticGoal();
      showToast(`Bem-vindo à Base do ${chosenName}!`);
      openCareerHub('agenda');
    });
    offersList.appendChild(row);
  });
}

function finishLeagueMatch() {
  clearInterval(state.narrationTimer);
  audio.playWhistle('fulltime');
  const m = state.match;
  const result = recordMatchAndAdvance(state.career, {
    scoreHome: m.scoreHome,
    scoreAway: m.scoreAway,
    rating: Number(m.rating.toFixed(1)),
    goals: m.stats.goals,
    assists: m.stats.assists,
    tackles: m.stats.tackles,
    endEnergy: m.energy
  });
  saveCareer(state.career);
  refreshTitleSaveStrip();
  state.mode = 'matchSummary';
  setActiveScreen('matchSummary');
  engine?.setHeroBanner(null);
  engine?.setMode('title');
  $('summary-round-label').textContent = `${m.contextLabel} · Fim de Jogo`;
  $('summary-headline').textContent = result.headline;
  $('summary-rating').textContent = m.rating.toFixed(1);
  $('summary-scoreboard').textContent = `${m.homeCode} ${m.scoreHome} × ${m.scoreAway} ${m.awayCode}`;
  $('summary-stats').innerHTML = `
    <div class="stat-cell"><span>Gols</span><strong>${m.stats.goals}</strong></div>
    <div class="stat-cell"><span>Assists</span><strong>${m.stats.assists}</strong></div>
    <div class="stat-cell"><span>Saldo</span><strong>+${formatMoneyBRL(result.payout?.total || 0).replace('R$ ', '')}</strong></div>
    <div class="stat-cell"><span>Técnico</span><strong>${result.trustDelta >= 0 ? '+' : ''}${result.trustDelta}</strong></div>
  `;
  const notes = result.notes.length ? result.notes : ['Mais uma rodada disputada!'];
  $('summary-notes').innerHTML = notes.map((n) => `<li><span>${n}</span><span class="goal-status done">OK</span></li>`).join('');
  const btn = $('btn-summary-back-hub');
  btn.textContent = 'Voltar à Central da Carreira';
  btn.onclick = () => openCareerHub('agenda');
}

function finishSelecaoMatch() {
  clearInterval(state.narrationTimer);
  audio.playWhistle('fulltime');
  const m = state.match;
  const result = recordSelecaoMatch(state.career, {
    scoreHome: m.scoreHome,
    scoreAway: m.scoreAway,
    rating: Number(m.rating.toFixed(1)),
    goals: m.stats.goals,
    assists: m.stats.assists,
    tackles: m.stats.tackles,
    endEnergy: m.energy
  });
  saveCareer(state.career);
  refreshTitleSaveStrip();
  state.mode = 'matchSummary';
  setActiveScreen('matchSummary');
  engine?.setHeroBanner(null);
  engine?.setMode('title');
  $('summary-round-label').textContent = `${m.contextLabel} · Seleção Brasileira`;
  $('summary-headline').textContent = result.headline;
  $('summary-rating').textContent = m.rating.toFixed(1);
  $('summary-scoreboard').textContent = `BRA ${m.scoreHome} × ${m.scoreAway} ${m.awayCode}`;
  $('summary-stats').innerHTML = `
    <div class="stat-cell"><span>Gols</span><strong>${m.stats.goals}</strong></div>
    <div class="stat-cell"><span>Assists</span><strong>${m.stats.assists}</strong></div>
    <div class="stat-cell"><span>Desarmes</span><strong>${m.stats.tackles}</strong></div>
    <div class="stat-cell"><span>Jogos BR</span><strong>${state.career.nationalTeam.caps}</strong></div>
  `;
  $('summary-notes').innerHTML = result.notes.map((n) => `<li><span>${n}</span><span class="goal-status done">OK</span></li>`).join('');
  const btn = $('btn-summary-back-hub');
  btn.textContent = 'Voltar à Central da Carreira';
  btn.onclick = () => openCareerHub('agenda');
}

/* === Career Hub (6 tabs: Jornada, Treinos, Casa 3D, Mercado, Loja, Clube) === */
function setCareerTab(tabName) {
  const map = {
    agenda: 'ctab-agenda',
    train: 'ctab-train',
    life: 'ctab-life',
    market: 'ctab-market',
    shop: 'ctab-shop',
    coach: 'ctab-coach'
  };
  Object.entries(map).forEach(([k, id]) => {
    const btn = $(id);
    if (!btn) return;
    const active = k === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
    $(`cpanel-${k}`)?.classList.toggle('active', active);
  });

  const isHouse = tabName === 'life';
  $('screen-career').classList.toggle('house-view-active', isHouse);
  $('house-3d-viewport').classList.toggle('hidden', !isHouse);
  const scroller = $('career-scroll');
  if (scroller) scroller.scrollTop = 0;

  if (isHouse && state.career) {
    renderLifestylePanel();
    engine?.setHouseDiorama(state.career.lifestyle, state.career.trophies?.length || 0, buildHouseOptions(state.career));
    engine?.setMode('house');
  } else if (state.mode === 'career' && state.career) {
    engine?.setVenue(getVenueForCareer(state.career));
    engine?.setMode('title');
  }
}

function renderLifestylePanel() {
  const c = state.career;
  if (!c) return;
  const ls = c.lifestyle;
  const b = getLifestyleBonuses(c);
  $('house-level-badge').textContent = `Nível ${b.level} · ${b.title}`;
  const dnBtn = $('btn-house-daynight');
  if (dnBtn) dnBtn.textContent = state.houseNightMode ? '☀️ Dia' : '🌙 Noite';
  $('life-bonus-energy').textContent = `+${b.dailyEnergyBonus}`;
  $('life-bonus-xp').textContent = `×${b.trainXpMult.toFixed(2)}`;
  $('life-bonus-sponsor').textContent = `×${b.sponsorMult.toFixed(2)}`;

  document.querySelectorAll('.life-cat-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lifeCat === state.lifeCategory);
  });

  const colorsRow = $('life-car-colors-row');
  const list = $('lifestyle-items-list');
  list.innerHTML = '';

  if (state.lifeCategory === 'cars') {
    colorsRow.classList.remove('hidden');
    buildSwatches('life-car-colors-row', CAR_COLORS, ls.carColor, (hex) => {
      paintSelectedCar(c, hex);
      saveCareer(c);
      engine?.setHouseDiorama(c.lifestyle, c.trophies?.length || 0, buildHouseOptions(c));
      showToast('Pintura atualizada na garagem 3D!');
    });
    CARS_CATALOG.forEach((car) => {
      const owned = ls.ownedCars.includes(car.id);
      const active = ls.carId === car.id;
      const row = document.createElement('div');
      row.className = `boot-row${active ? ' active' : ''}`;
      row.innerHTML = `
        <div class="boot-info">
          <strong>${car.name}</strong>
          <span>${car.desc}</span>
          <div class="boot-bonus-tags"><span class="boot-bonus-tag">Prestígio +${car.prestige}</span></div>
        </div>
        <div class="shop-action-col">
          <span class="shop-price-tag">${owned ? (active ? 'Garagem' : 'Seu') : formatMoneyBRL(car.price)}</span>
          <button type="button" class="btn ${active ? 'btn-secondary' : owned ? 'btn-gold' : 'btn-primary'} btn-mini" ${active ? 'disabled' : ''}>${active ? 'Em Uso' : owned ? 'Usar' : 'Comprar'}</button>
        </div>
      `;
      row.querySelector('button').addEventListener('click', () => {
        const res = buyOrSelectCar(c, car.id);
        if (res.ok) {
          saveCareer(c);
          engine?.setHouseDiorama(c.lifestyle, c.trophies?.length || 0, buildHouseOptions(c));
          renderCareerHub();
          renderLifestylePanel();
        }
        showToast(res.message);
      });
      list.appendChild(row);
    });
    return;
  }

  colorsRow.classList.add('hidden');

  if (state.lifeCategory === 'homes') {
    HOMES_CATALOG.forEach((home) => {
      const owned = ls.ownedHomes.includes(home.id);
      const active = ls.homeId === home.id;
      const row = document.createElement('div');
      row.className = `boot-row${active ? ' active' : ''}`;
      row.innerHTML = `
        <div class="boot-info">
          <strong>${home.name}</strong>
          <span>${home.desc}</span>
          <div class="boot-bonus-tags">
            <span class="boot-bonus-tag">Energia +${home.energyBonus}/dia</span>
            <span class="boot-bonus-tag">Conforto ${home.comfort}</span>
            <span class="boot-bonus-tag">Prestígio ${home.prestige}</span>
          </div>
        </div>
        <div class="shop-action-col">
          <span class="shop-price-tag">${owned ? (active ? 'Morando' : 'Seu') : formatMoneyBRL(home.price)}</span>
          <button type="button" class="btn ${active ? 'btn-secondary' : owned ? 'btn-gold' : 'btn-primary'} btn-mini" ${active ? 'disabled' : ''}>${active ? 'Atual' : owned ? 'Mudar' : 'Comprar'}</button>
        </div>
      `;
      row.querySelector('button').addEventListener('click', () => {
        const res = buyOrSelectHome(c, home.id);
        if (res.ok) {
          saveCareer(c);
          engine?.setHouseDiorama(c.lifestyle, c.trophies?.length || 0, buildHouseOptions(c));
          renderCareerHub();
          renderLifestylePanel();
        }
        showToast(res.message);
      });
      list.appendChild(row);
    });
    return;
  }

  if (state.lifeCategory === 'invest') {
    INVESTMENTS_CATALOG.forEach((inv) => {
      const owned = (c.investments || []).includes(inv.id);
      const tags = [`+${formatMoneyBRL(inv.weeklyIncome)}/sem`];
      if (inv.fanBonus) tags.push(`+${inv.fanBonus} Torcida`);
      if (inv.familyBonus) tags.push(`+${inv.familyBonus} Família`);
      if (inv.followersBonus) tags.push(`+${formatFollowers(inv.followersBonus)} seg.`);
      const row = document.createElement('div');
      row.className = `boot-row${owned ? ' active' : ''}`;
      row.innerHTML = `
        <div class="boot-info">
          <strong>${inv.name}</strong>
          <span>${inv.desc}</span>
          <div class="boot-bonus-tags">${tags.map((t) => `<span class="boot-bonus-tag">${t}</span>`).join('')}</div>
        </div>
        <div class="shop-action-col">
          <span class="shop-price-tag">${owned ? 'Ativo' : formatMoneyBRL(inv.price)}</span>
          <button type="button" class="btn ${owned ? 'btn-secondary' : 'btn-primary'} btn-mini" ${owned ? 'disabled' : ''}>${owned ? 'Rendendo' : 'Investir'}</button>
        </div>
      `;
      row.querySelector('button').addEventListener('click', () => {
        const res = buyInvestment(c, inv.id);
        if (res.ok) {
          saveCareer(c);
          renderCareerHub();
          renderLifestylePanel();
        }
        showToast(res.message);
      });
      list.appendChild(row);
    });
    return;
  }

  if (state.lifeCategory === 'style') {
    const applyLiveStyle = (msg) => {
      saveCareer(c);
      state.player = buildCareerPlayerConfig(c);
      engine?.setPlayerConfig(state.player);
      engine?.setHouseDiorama(c.lifestyle, c.trophies?.length || 0, buildHouseOptions(c));
      renderLifestylePanel();
      if (msg) showToast(msg);
    };

    const wrap = document.createElement('div');
    wrap.className = 'barber-section';
    const hairOpts = [
      ['short', 'Curto'], ['fade', 'Disfarçado'], ['buzz', 'Raspado'], ['curls', 'Cachos'],
      ['topknot', 'Coque'], ['afro', 'Black Power'], ['mohawk', 'Moicano'], ['braids', 'Tranças']
    ];
    const beardOpts = [['none', 'Sem Barba'], ['stubble', 'Por Fazer'], ['goatee', 'Cavanhaque'], ['full', 'Cheia']];
    const accOpts = [['none', 'Nenhum'], ['headband', 'Faixa'], ['wristbands', 'Munhequeira'], ['captain', 'Capitão']];
    const celOpts = [['cel_slide', '🔥 Joelho'], ['cel_sky', '🙌 Céu'], ['cel_arms', '💪 Braços'], ['cel_dance', '🕺 Ginga']];

    wrap.innerHTML = `
      <div class="field"><label>Corte de Cabelo</label><div class="chip-grid" id="barber-hair">${hairOpts.map(([id, lbl]) => `<button type="button" class="chip-btn${c.player.hairStyle === id ? ' active' : ''}" data-bhair="${id}">${lbl}</button>`).join('')}</div></div>
      <div class="field"><label>Cor do Cabelo</label><div class="swatch-row" id="barber-hair-colors"></div></div>
      <div class="field"><label>Barba</label><div class="chip-grid chip-grid-4" id="barber-beard">${beardOpts.map(([id, lbl]) => `<button type="button" class="chip-btn${(c.player.beardStyle || 'none') === id ? ' active' : ''}" data-bbeard="${id}">${lbl}</button>`).join('')}</div></div>
      <div class="field"><label>Acessório em Campo</label><div class="chip-grid chip-grid-4" id="barber-acc">${accOpts.map(([id, lbl]) => `<button type="button" class="chip-btn${(c.player.accessory || 'none') === id ? ' active' : ''}" data-bacc="${id}">${lbl}</button>`).join('')}</div></div>
      <div class="field"><label>Comemoração Favorita</label><div class="chip-grid chip-grid-4" id="barber-cel">${celOpts.map(([id, lbl]) => `<button type="button" class="chip-btn${(c.player.celebrationStyle || 'cel_slide') === id ? ' active' : ''}" data-bcel="${id}">${lbl}</button>`).join('')}</div></div>
    `;
    list.appendChild(wrap);

    buildSwatches('barber-hair-colors', HAIR_COLORS, c.player.hairColor, (hex) => {
      c.player.hairColor = hex;
      applyLiveStyle('Cor atualizada no seu avatar 3D!');
    });
    wrap.querySelectorAll('[data-bhair]').forEach((btn) => {
      btn.addEventListener('click', () => { c.player.hairStyle = btn.dataset.bhair; applyLiveStyle('Corte atualizado na Casa 3D!'); });
    });
    wrap.querySelectorAll('[data-bbeard]').forEach((btn) => {
      btn.addEventListener('click', () => { c.player.beardStyle = btn.dataset.bbeard; applyLiveStyle('Barba atualizada!'); });
    });
    wrap.querySelectorAll('[data-bacc]').forEach((btn) => {
      btn.addEventListener('click', () => { c.player.accessory = btn.dataset.bacc; applyLiveStyle('Acessório atualizado!'); });
    });
    wrap.querySelectorAll('[data-bcel]').forEach((btn) => {
      btn.addEventListener('click', () => { c.player.celebrationStyle = btn.dataset.bcel; applyLiveStyle('Comemoração salva!'); });
    });
    return;
  }

  if (state.lifeCategory === 'family') {
    const used = ls.activityWeek === (c.calendar?.week || 1);
    const actions = [
      { id: 'family_dinner', title: 'Jantar com Dona Helena', cost: 300, desc: 'Recupera +10 Energia e +8 Bem-Estar Familiar (1x/sem).' },
      { id: 'team_bbq', title: 'Churrasco com o Elenco', cost: 900, desc: 'Aumenta +8 Moral do Elenco e +4 Confiança do Técnico (1x/sem).' }
    ];
    const infoCard = document.createElement('div');
    infoCard.className = 'contract-meta-cell';
    infoCard.innerHTML = `<span>Bem-estar da Família</span><strong>${b.familyJoy}% · Nível ${b.level} (${b.title})</strong>`;
    list.appendChild(infoCard);
    actions.forEach((a) => {
      const row = document.createElement('div');
      row.className = 'boot-row';
      row.innerHTML = `
        <div class="boot-info">
          <strong>${a.title}</strong>
          <span>${a.desc}</span>
        </div>
        <div class="shop-action-col">
          <span class="shop-price-tag">${formatMoneyBRL(a.cost)}</span>
          <button type="button" class="btn btn-primary btn-mini" ${used ? 'disabled' : ''}>${used ? 'Feito' : 'Fazer'}</button>
        </div>
      `;
      row.querySelector('button').addEventListener('click', () => {
        const res = doFamilyLifestyleAction(c, a.id);
        if (res.ok) {
          saveCareer(c);
          engine?.setHouseDiorama(c.lifestyle, c.trophies?.length || 0, buildHouseOptions(c));
          renderCareerHub();
          renderLifestylePanel();
        }
        showToast(res.message);
      });
      list.appendChild(row);
    });
    return;
  }

  // Default: 'furniture' grouped by room slots
  FURNITURE_SLOTS.forEach((slot) => {
    const hdr = document.createElement('div');
    hdr.className = 'offers-head';
    hdr.style.marginTop = '4px';
    hdr.innerHTML = `<h3>${slot.label}</h3><span>3D ao vivo</span>`;
    list.appendChild(hdr);
    FURNITURE_CATALOG.filter((f) => f.slot === slot.id).forEach((item) => {
      const owned = ls.ownedFurniture.includes(item.id);
      const eq = ls.equippedFurniture[item.slot] === item.id;
      const tags = [];
      if (item.energyBonus > 0) tags.push(`+${item.energyBonus} Energia/d`);
      if (item.trainXpPct > 0) tags.push(`+${item.trainXpPct}% XP`);
      if (item.prestige > 0) tags.push(`+${item.prestige} Prest.`);
      if (item.familyBonus > 0) tags.push(`+${item.familyBonus} Família`);
      const row = document.createElement('div');
      row.className = `boot-row${eq ? ' active' : ''}`;
      row.innerHTML = `
        <div class="boot-info">
          <strong>${item.name}</strong>
          <span>${item.desc}</span>
          <div class="boot-bonus-tags">${tags.map((t) => `<span class="boot-bonus-tag">${t}</span>`).join('')}</div>
        </div>
        <div class="shop-action-col">
          <span class="shop-price-tag">${owned ? (eq ? 'Na casa' : 'Seu') : formatMoneyBRL(item.price)}</span>
          <button type="button" class="btn ${eq ? 'btn-secondary' : owned ? 'btn-gold' : 'btn-primary'} btn-mini" ${eq ? 'disabled' : ''}>${eq ? 'Mobiliado' : owned ? 'Colocar' : 'Comprar'}</button>
        </div>
      `;
      row.querySelector('button').addEventListener('click', () => {
        const res = buyOrEquipFurniture(c, item.id);
        if (res.ok) {
          saveCareer(c);
          engine?.setHouseDiorama(c.lifestyle, c.trophies?.length || 0, buildHouseOptions(c));
          renderCareerHub();
          renderLifestylePanel();
        }
        showToast(res.message);
      });
      list.appendChild(row);
    });
  });
}

function renderCareerHub() {
  const c = state.career;
  if (!c) return;
  ensureCareerInitialized(c);
  checkAndUnlockStoryEpisodes(c);
  const ovr = getEffectiveCareerOvr(c);
  const effectiveAttrs = getEffectiveAttrs(c.attrs, c.equippedBootId);
  const idol = getIdolatryTier(c.fanSupport);
  const lifeB = getLifestyleBonuses(c);
  const activeAgent = getAgentById(c.agentId);
  const followerMult = getFollowerImageMult(c);
  const activeSponsor = getSponsorById(c.sponsorId);
  const selecaoFx = getNextSelecaoFixture(c);
  const ch = getCurrentChapter(c);
  const pendingEp = getPendingStoryEpisode(c);
  const dayName = DAYS_OF_WEEK[c.calendar.dayIndex] || 'Segunda';
  const div = DIVISIONS[c.season.divisionId] || DIVISIONS.sub20;
  const status = getSquadStatus(c.coachTrust);
  const fixture = getNextFixture(c);

  $('career-ovr').textContent = String(ovr);
  $('career-player-name').textContent = `${c.player.name} · ${c.player.position} #${c.player.jerseyNumber}`;
  $('career-club-line').textContent = `${c.club?.name || 'Clube'} · ${div.shortName}`;
  $('career-day-label').textContent = `Sem. ${c.calendar.week} · ${dayName.slice(0, 3)}`;
  $('career-energy-val').textContent = `${Math.round(c.energy)}%`;
  $('career-wallet-val').textContent = formatMoneyBRL(c.wallet);

  // Story chapter card on Jornada
  $('story-chapter-badge').textContent = `Cap. ${ch.num}`;
  $('story-chapter-title').textContent = ch.title;
  $('story-chapter-desc').textContent = ch.desc;
  $('btn-open-episode').classList.toggle('hidden', !pendingEp);

  // Injury alert card
  const hasInjury = Boolean(c.injury?.active);
  $('injury-alert-card').classList.toggle('hidden', !hasInjury);
  if (hasInjury) {
    $('injury-alert-label').textContent = `${c.injury.label || 'Desgaste Muscular Leve'} (${c.injury.weeksLeft || 1} sem.)`;
  }

  // Agenda
  $('selecao-agenda-card').classList.toggle('hidden', !selecaoFx);
  if (selecaoFx) {
    $('selecao-agenda-label').textContent = `${selecaoFx.label}: BRA × ${selecaoFx.opponent.code}`;
  }
  $('career-div-badge').textContent = div.shortName;
  const atmoRow = $('fixture-atmo-tags');
  if (fixture) {
    $('career-fixture-label').textContent = fixture.label;
    $('fx-home-name').textContent = fixture.home.name;
    $('fx-away-name').textContent = fixture.away.name;
    if (atmoRow) {
      atmoRow.innerHTML = `<span class="atmo-tag">${WEATHER_LABELS[fixture.weather || 'night']}</span>${fixture.isDerby ? `<span class="derby-tag">🔥 ${fixture.derbyTitle || 'CLÁSSICO'}</span>` : ''}`;
    }
    $('btn-go-match').classList.remove('hidden');
    $('btn-rest-day').disabled = c.calendar.dayIndex >= 6;
    $('btn-rest-day').textContent = `Descansar 1 Dia (+${22 + lifeB.dailyEnergyBonus} Energia)`;
    $('btn-rest-day').classList.remove('hidden');
    $('btn-next-season').classList.add('hidden');
  } else {
    $('career-fixture-label').textContent = 'Temporada Encerrada';
    $('fx-home-name').textContent = c.season.champion || c.club?.name || '—';
    $('fx-away-name').textContent = `${c.calendar.year}`;
    if (atmoRow) atmoRow.innerHTML = '';
    $('btn-go-match').classList.add('hidden');
    $('btn-rest-day').classList.add('hidden');
    $('btn-next-season').classList.remove('hidden');
  }
  document.querySelectorAll('[data-diff]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.diff === (c.difficultyMode || 'craque'));
  });

  $('career-squad-status').textContent = status.label;
  $('career-last-res').textContent = c.season.lastResult
    ? `Último: ${c.season.lastResult.homeCode} ${c.season.lastResult.scoreHome}×${c.season.lastResult.scoreAway} ${c.season.lastResult.awayCode}`
    : 'Estreia na liga';
  $('career-energy-text').textContent = `${Math.round(c.energy)}/100`;
  $('career-energy-bar').style.width = `${Math.max(0, Math.min(100, c.energy))}%`;
  const avgRating = c.season.stats.ratings.length
    ? (c.season.stats.ratings.reduce((a, b) => a + b, 0) / c.season.stats.ratings.length).toFixed(1)
    : '—';
  $('career-mini-stats').innerHTML = `
    <div class="stat-cell"><span>Jogos</span><strong>${c.season.stats.matches}</strong></div>
    <div class="stat-cell"><span>Gols</span><strong>${c.season.stats.goals}</strong></div>
    <div class="stat-cell"><span>Assists</span><strong>${c.season.stats.assists}</strong></div>
    <div class="stat-cell"><span>Média</span><strong>${avgRating}</strong></div>
  `;

  // GingaGram & Imprensa
  $('gingagram-followers').textContent = `${formatFollowers(c.reputation?.followers || 1500)} seg.`;
  $('gingagram-humility').textContent = `Humildade ${Math.round(c.reputation?.humility || 55)}%`;
  $('gingagram-stardom').textContent = `Estrelato ${Math.round(c.reputation?.stardom || 45)}%`;
  $('btn-open-press').classList.toggle('hidden', !c.pendingPressDilemma);
  const feedEl = $('gingagram-feed-list');
  if (feedEl) {
    feedEl.innerHTML = (c.socialFeed || []).slice(0, 3).map((post) => `
      <article class="gingagram-post ${post.tone || 'positive'}">
        <div class="gingagram-post-head">
          <strong>${post.handle}</strong>
          <span>${post.badge || 'FEED'} · ${post.timeLabel || 'Agora'}</span>
        </div>
        <p>${post.text}</p>
        <span class="gingagram-post-likes">❤ ${formatFollowers(post.likes || 0)}</span>
      </article>
    `).join('');
  }

  // Treinos
  const trainList = $('career-train-list');
  trainList.innerHTML = '';
  const canTrain = c.calendar.dayIndex < 6 && c.energy >= 20 && c.season.phase !== 'complete';
  ATTR_KEYS.forEach((key) => {
    const meta = ATTR_META[key];
    const baseVal = c.attrs[key];
    const effVal = effectiveAttrs[key];
    const bonus = effVal - baseVal;
    const xp = c.xp[key] || 0;
    const valText = bonus > 0 ? `${effVal} <small style="font-size:11px;color:var(--emerald)">(+${bonus})</small>` : `${baseVal}`;
    const row = document.createElement('div');
    row.className = 'train-row';
    row.innerHTML = `
      <div class="train-row-top">
        <div class="train-row-title"><strong>${meta.label}</strong><span>${meta.code} · XP ${xp}/100</span></div>
        <strong class="train-row-val">${valText}</strong>
      </div>
      <div class="meter-track"><div class="meter-fill energy" style="width:${xp}%"></div></div>
      <div class="train-row-btns">
        <button type="button" class="btn btn-secondary btn-mini" data-sim-train="${key}" ${canTrain ? '' : 'disabled'}>Treinar (1 Dia)</button>
        <button type="button" class="btn btn-primary btn-mini" data-drill-train="${key}" ${canTrain ? '' : 'disabled'}>Campo 3D (2x XP)</button>
      </div>
    `;
    row.querySelector(`[data-sim-train="${key}"]`).addEventListener('click', () => {
      const res = trainAttribute(c, key, 1);
      saveCareer(c);
      renderCareerHub();
      showToast(res.message);
    });
    row.querySelector(`[data-drill-train="${key}"]`).addEventListener('click', () => startInteractiveDrill(key));
    trainList.appendChild(row);
  });

  // Mercado: Empresário & Agenciamento
  $('active-agent-badge').textContent = activeAgent.name.split(' ')[0];
  const agentsList = $('agents-list');
  if (agentsList) {
    agentsList.innerHTML = '';
    AGENTS_CATALOG.forEach((ag) => {
      const isCurrent = c.agentId === ag.id;
      const eligible = ovr >= ag.minOvr;
      const row = document.createElement('div');
      row.className = `sponsor-row${isCurrent ? ' active' : ''}`;
      row.innerHTML = `
        <div class="sponsor-info">
          <strong>${ag.name}</strong>
          <span>${ag.desc}</span>
          <span style="color:${eligible ? 'var(--emerald)' : 'var(--chalk-dim)'}">Req: OVR ${ag.minOvr}+ · Taxa ${ag.fee > 0 ? formatMoneyBRL(ag.fee) : 'Grátis'}</span>
        </div>
        <div class="shop-action-col">
          <button type="button" class="btn ${isCurrent ? 'btn-secondary' : 'btn-primary'} btn-mini" ${isCurrent || !eligible ? 'disabled' : ''}>${isCurrent ? 'Ativo' : 'Contratar'}</button>
        </div>
      `;
      row.querySelector('button').addEventListener('click', () => {
        const res = hireAgent(c, ag.id, ovr);
        if (res.ok) { saveCareer(c); renderCareerHub(); hapticImpact('medium'); }
        showToast(res.message);
      });
      agentsList.appendChild(row);
    });
  }

  // Mercado: Contrato
  const ct = c.contract;
  $('contract-role-badge').textContent = ct.isLoan ? 'Empréstimo' : `${ct.seasonsLeft} temp.`;
  $('contract-summary').innerHTML = `
    <div class="contract-meta-cell"><span>Salário Semanal</span><strong>${formatMoneyBRL(ct.salary)}</strong></div>
    <div class="contract-meta-cell"><span>Bônus por Gol</span><strong>+${formatMoneyBRL(ct.goalBonus)}</strong></div>
    <div class="contract-meta-cell"><span>Bônus Vitória</span><strong>+${formatMoneyBRL(ct.winBonus)}</strong></div>
    <div class="contract-meta-cell"><span>Vínculo</span><strong>${ct.isLoan && ct.parentClub ? `Empr. (${ct.parentClub.name.slice(0, 12)})` : (c.club?.name || 'Clube')}</strong></div>
  `;
  $('contract-cooldown-note').textContent = ct.cooldownWeeks > 0
    ? `Diretor Rodrigo aguarda ${ct.cooldownWeeks} semana(s) para nova renegociação.`
    : 'Janela aberta para renegociar salário e luvas com o Diretor Rodrigo.';
  document.querySelectorAll('[data-negotiate]').forEach((btn) => { btn.disabled = ct.cooldownWeeks > 0; });

  const marketList = $('market-offers-list');
  marketList.innerHTML = '';
  if (!c.marketOffers?.length) {
    marketList.innerHTML = '<p class="energy-tip">Toque em “Pedir Empréstimo” ou “Buscar Propostas” para abrir negociações.</p>';
  } else {
    c.marketOffers.forEach((offer, idx) => {
      const isEurope = offer.divisionId === 'europaLiga' || offer.divisionId === 'championsElite';
      const badgeClass = offer.kind === 'loan' ? 'loan' : isEurope ? 'europe' : '';
      const row = document.createElement('div');
      row.className = 'market-offer-row';
      row.innerHTML = `
        <div class="market-offer-top">
          <div class="market-offer-info">
            <input class="offer-name-input" type="text" maxlength="26" value="${offer.clubName}" aria-label="Editar clube ${idx + 1}" />
            <div class="market-offer-meta">
              <span class="market-offer-badge ${badgeClass}">${offer.divisionShort} · ${offer.kind === 'loan' ? 'Empréstimo' : isEurope ? 'Europa' : 'Compra'}</span>
              <span>${formatMoneyBRL(offer.weeklySalary)}/sem · Luvas ${formatMoneyBRL(offer.signingBonus)}</span>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-mini">Assinar</button>
        </div>
      `;
      const input = row.querySelector('.offer-name-input');
      row.querySelector('button').addEventListener('click', () => {
        const res = acceptCareerOffer(c, offer.id, input.value);
        if (res.ok) {
          saveCareer(c);
          state.player = buildCareerPlayerConfig(c);
          engine?.setPlayerConfig(state.player);
          refreshTitleSaveStrip();
          renderCareerHub();
          hapticGoal();
        }
        showToast(res.message);
      });
      marketList.appendChild(row);
    });
  }

  // Seleção & Troféus
  const nt = c.nationalTeam;
  $('val-selecao').textContent = selecaoFx ? 'CONVOCADO!' : `${Math.round(nt.callUpScore)}%`;
  $('bar-selecao').style.width = `${selecaoFx ? 100 : Math.min(100, Math.round(nt.callUpScore))}%`;
  $('selecao-stats-row').innerHTML = `
    <div class="stat-cell"><span>Jogos BR</span><strong>${nt.caps}</strong></div>
    <div class="stat-cell"><span>Gols</span><strong>${nt.goals}</strong></div>
    <div class="stat-cell"><span>Assists</span><strong>${nt.assists}</strong></div>
    <div class="stat-cell"><span>Copas</span><strong>${nt.titles}</strong></div>
  `;
  $('btn-market-selecao').classList.toggle('hidden', !selecaoFx);
  $('selecao-market-status').textContent = selecaoFx
    ? `Convocado! Próximo duelo: Brasil × ${selecaoFx.opponent.name} (${selecaoFx.label}).`
    : 'Brilhe em campo, suba seu OVR e chegue à elite europeia para acelerar a convocação!';
  $('ballon-dor-count').textContent = `${c.careerTotals?.ballonDor || 0} Bola(s) de Ouro`;
  $('career-trophies-list').innerHTML = c.trophies?.length
    ? c.trophies.map((t) => `<span class="trophy-pill ${t.kind === 'ballonDor' ? 'ballon' : t.kind === 'world' ? 'world' : ''}">${t.kind === 'ballonDor' ? '★ ' : t.kind === 'world' ? 'BR ' : ''}${t.label}</span>`).join('')
    : '<p class="energy-tip">Vença ligas, a Copa das Nações ou conquiste a Bola de Ouro para encher sua galeria 3D!</p>';

  // Loja
  $('shop-wallet-val').textContent = formatMoneyBRL(c.wallet);
  $('shop-sponsor-val').textContent = activeSponsor ? activeSponsor.name : 'Nenhum';
  $('shop-image-mult').textContent = `Imagem ×${(idol.imageMult * lifeB.sponsorMult * followerMult * (activeAgent?.sponsorBoost || 1)).toFixed(2)}`;
  const sponsorsList = $('sponsors-list');
  sponsorsList.innerHTML = '';
  SPONSORS_CATALOG.forEach((sp) => {
    const isActive = c.sponsorId === sp.id;
    const eligible = ovr >= sp.minOvr && (c.fanSupport || 0) >= sp.minFan;
    const row = document.createElement('div');
    row.className = `sponsor-row${isActive ? ' active' : ''}`;
    row.innerHTML = `
      <div class="sponsor-info">
        <strong>${sp.name} · ${sp.tier}</strong>
        <span>${formatMoneyBRL(sp.weeklyPay)}/sem · Gol +${formatMoneyBRL(sp.goalBonus)} · Vit. +${formatMoneyBRL(sp.winBonus)}</span>
        <span style="color:${eligible ? 'var(--emerald)' : 'var(--chalk-dim)'}">Req: OVR ${sp.minOvr}+ · Torcida ${sp.minFan}%+</span>
      </div>
      <div class="shop-action-col">
        <button type="button" class="btn ${isActive ? 'btn-secondary' : 'btn-primary'} btn-mini" ${isActive || !eligible ? 'disabled' : ''}>${isActive ? 'Ativo' : 'Assinar'}</button>
      </div>
    `;
    row.querySelector('button').addEventListener('click', () => {
      const res = signSponsor(c, sp.id, ovr);
      if (res.ok) { saveCareer(c); renderCareerHub(); hapticImpact('medium'); }
      showToast(res.message);
    });
    sponsorsList.appendChild(row);
  });
  const bootsList = $('boots-list');
  bootsList.innerHTML = '';
  BOOTS_CATALOG.forEach((boot) => {
    const owned = c.ownedBoots.includes(boot.id);
    const equipped = c.equippedBootId === boot.id;
    const bonusHtml = Object.entries(boot.bonuses || {}).length
      ? Object.entries(boot.bonuses).map(([k, v]) => `<span class="boot-bonus-tag">${ATTR_META[k]?.code || k} +${v}</span>`).join('')
      : '<span class="boot-bonus-tag">Padrão</span>';
    const row = document.createElement('div');
    row.className = `boot-row${equipped ? ' active' : ''}`;
    row.innerHTML = `
      <span class="boot-swatch" style="background:linear-gradient(135deg, ${boot.color} 68%, ${boot.trim} 68%)"></span>
      <div class="boot-info"><strong>${boot.name}</strong><span>${boot.desc}</span><div class="boot-bonus-tags">${bonusHtml}</div></div>
      <div class="shop-action-col">
        <span class="shop-price-tag">${owned ? (equipped ? 'No pé' : 'Sua') : formatMoneyBRL(boot.price)}</span>
        <button type="button" class="btn ${equipped ? 'btn-secondary' : owned ? 'btn-gold' : 'btn-primary'} btn-mini" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipada' : owned ? 'Equipar' : 'Comprar'}</button>
      </div>
    `;
    row.querySelector('button').addEventListener('click', () => {
      const res = buyOrEquipBoot(c, boot.id);
      if (res.ok) {
        saveCareer(c);
        state.player = buildCareerPlayerConfig(c);
        engine?.setPlayerConfig(state.player);
        refreshTitleSaveStrip();
        renderCareerHub();
        hapticImpact('medium');
      }
      showToast(res.message);
    });
    bootsList.appendChild(row);
  });

  // Clube (Técnico, Tabela, Artilharia, Histórico)
  $('coach-reply-box').textContent = c.lastCoachReply;
  $('val-trust').textContent = `${Math.round(c.coachTrust)}%`;
  $('bar-trust').style.width = `${Math.round(c.coachTrust)}%`;
  $('val-morale').textContent = `${Math.round(c.squadMorale)}%`;
  $('bar-morale').style.width = `${Math.round(c.squadMorale)}%`;
  $('val-fans').textContent = `${Math.round(c.fanSupport)}%`;
  $('bar-fans').style.width = `${Math.round(c.fanSupport)}%`;
  $('val-idolatry-tier').textContent = idol.label;
  $('val-idolatry-mult').textContent = `Imagem ×${(idol.imageMult * followerMult).toFixed(2)}${idol.bannerPrefix ? ' · Faixa 3D!' : ''}`;

  // Química de Dupla em Campo
  const partners = ensureSquadPartners(c);
  const chemMult = getPartnerChemistryMult(c);
  $('partners-chem-mult').textContent = `Corrida ×${chemMult.toFixed(2)}`;
  $('partners-chemistry-list').innerHTML = partners.map((p) => `
    <div class="partner-chem-row">
      <div class="partner-chem-head"><strong>#${p.number} ${p.name}</strong><span>${p.role} · ${p.chemistry}%</span></div>
      <div class="meter-track"><div class="meter-fill energy" style="width:${p.chemistry}%"></div></div>
    </div>
  `).join('');

  $('coach-objectives').innerHTML = c.objectives
    .map((o) => `<li><span>${o.title}<br/><small style="color:var(--chalk-dim)">${o.desc}</small></span><span class="goal-status ${o.done ? 'done' : 'pending'}">${o.done ? '✓ ' : ''}${o.current}/${o.target}</span></li>`)
    .join('');
  document.querySelectorAll('[data-talk]').forEach((btn) => { btn.disabled = c.coachTalkedThisWeek; });

  $('table-div-title').textContent = `${c.season.divisionName} · ${c.calendar.year}`;
  const tbody = $('career-standings-body');
  tbody.innerHTML = '';
  getSortedStandings(c.season).forEach((team, idx) => {
    const tr = document.createElement('tr');
    if (team.id === c.season.playerClubId) tr.classList.add('is-player');
    if (idx < 4) tr.classList.add('g4');
    const sg = team.gf - team.ga;
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><input class="table-club-input" type="text" maxlength="24" value="${team.name}" aria-label="Editar clube ${team.name}" /></td>
      <td><strong>${team.pts}</strong></td><td>${team.played}</td><td>${team.wins}</td><td>${sg >= 0 ? `+${sg}` : sg}</td>
    `;
    const input = tr.querySelector('.table-club-input');
    input.addEventListener('change', () => {
      renameClubInDivision(c, team.id, input.value);
      saveCareer(c);
      renderCareerHub();
      refreshTitleSaveStrip();
      showToast('Nome do clube atualizado!');
    });
    tbody.appendChild(tr);
  });

  // Artilharia & Garçons
  const boards = getLeagueLeaderboards(c);
  $('leaders-scorers-list').innerHTML = boards.scorers.map((p, idx) => `
    <div class="leader-row${p.isPlayer ? ' is-player' : ''}">
      <span>${idx + 1}</span>
      <div class="leader-meta"><span>${p.name}</span><small>${p.clubName} (${p.clubCode})</small></div>
      <strong>${p.goals} G</strong>
    </div>
  `).join('');
  $('leaders-assists-list').innerHTML = boards.assisters.map((p, idx) => `
    <div class="leader-row${p.isPlayer ? ' is-player' : ''}">
      <span>${idx + 1}</span>
      <div class="leader-meta"><span>${p.name}</span><small>${p.clubName} (${p.clubCode})</small></div>
      <strong>${p.assists} A</strong>
    </div>
  `).join('');

  // Museu & Histórico de Temporadas
  const hist = c.seasonHistory || [];
  const tot = c.careerTotals || {};
  $('history-totals-badge').textContent = `${hist.length} concluída(s)`;
  $('history-totals-grid').innerHTML = `
    <div class="stat-cell"><span>Jogos</span><strong>${tot.matches || 0}</strong></div>
    <div class="stat-cell"><span>Gols</span><strong>${tot.goals || 0}</strong></div>
    <div class="stat-cell"><span>Assists</span><strong>${tot.assists || 0}</strong></div>
    <div class="stat-cell"><span>Taças</span><strong>${(c.trophies || []).length}</strong></div>
  `;
  $('history-seasons-list').innerHTML = hist.length
    ? [...hist].reverse().map((s) => `
      <div class="history-season-card${s.champion ? ' champion' : ''}">
        <div class="history-head">
          <strong>${s.year} · ${s.clubName}</strong>
          <span>${s.champion ? '🏆 Campeão' : `${s.rank}º lugar`}</span>
        </div>
        <span class="history-stats">${s.divisionName} · ${s.age} anos · ${s.matches}J · ${s.goals}G · ${s.assists}A · Nota ${s.avgRating}</span>
      </div>
    `).join('')
    : '<p class="energy-tip">Conclua sua primeira temporada para eternizar seus números e taças no Museu da Carreira!</p>';

  // Sync Club 4-way sub-toggle visibility
  $('btn-club-sub-coach').classList.toggle('active', state.clubSubTab === 'coach');
  $('btn-club-sub-table').classList.toggle('active', state.clubSubTab === 'table');
  $('btn-club-sub-leaders').classList.toggle('active', state.clubSubTab === 'leaders');
  $('btn-club-sub-history').classList.toggle('active', state.clubSubTab === 'history');
  $('club-sub-coach').classList.toggle('hidden', state.clubSubTab !== 'coach');
  $('club-sub-table').classList.toggle('hidden', state.clubSubTab !== 'table');
  $('club-sub-leaders').classList.toggle('hidden', state.clubSubTab !== 'leaders');
  $('club-sub-history').classList.toggle('hidden', state.clubSubTab !== 'history');

  // Bottom navigation live notification dots
  $('nav-dot-agenda')?.classList.toggle('hidden', !(pendingEp || c.pendingPressDilemma || hasInjury || selecaoFx));
  $('nav-dot-train')?.classList.toggle('hidden', !(c.calendar.dayIndex < 6 && c.energy >= 40 && c.season.phase !== 'complete'));
  $('nav-dot-market')?.classList.toggle('hidden', !(ct.cooldownWeeks === 0 && (c.marketOffers?.length || 0) > 0));
}

function openCareerHub(tab = 'agenda') {
  clearInterval(state.narrationTimer);
  if (!state.career) state.career = loadCareer();
  if (!state.career) { openCreator(); return; }
  ensureCareerInitialized(state.career);
  state.player = buildCareerPlayerConfig(state.career);
  state.mode = 'career';
  setActiveScreen('career');
  setCareerTab(tab);
  renderCareerHub();
  if (tab !== 'life') {
    engine?.setVenue(getVenueForCareer(state.career));
    applyHeroBannerForCareer(state.career, false);
    engine?.setPlayerConfig(state.player);
    engine?.setMode('title');
  }
}

function startInteractiveDrill(attrKey) {
  const meta = ATTR_META[attrKey];
  if (!meta) return;
  state.mode = 'drill';
  state.drill = { attrKey, rep: 0, maxReps: 3, hits: 0 };
  Object.values(screens).forEach((el) => el.classList.remove('active'));
  $('btn-home-quick').classList.remove('hidden');
  $('hud-play').classList.remove('hidden', 'training-active');
  $('training-toolbar').classList.add('hidden');
  const venue = getVenueForCareer(state.career);
  state.player = buildCareerPlayerConfig(state.career);
  engine?.setVenue(venue);
  applyHeroBannerForCareer(state.career, false);
  engine?.setPlayerConfig(state.player);
  engine?.setMatchEnergy(state.career.energy);
  launchNextDrillRep();
}

function launchNextDrillRep() {
  if (!state.drill) return;
  const meta = ATTR_META[state.drill.attrKey];
  $('play-banner').classList.add('hidden');
  $('goal-celebration-bar').classList.add('hidden');
  $('btn-play-rewind').classList.add('hidden');
  $('play-retry-row').classList.add('hidden');
  $('play-telemetry').classList.add('hidden');
  $('play-type-badge').textContent = `TREINO CT · ${meta.code}`;
  $('play-context-text').textContent = `Rep. ${state.drill.rep + 1}/${state.drill.maxReps} · Acertos ${state.drill.hits}`;
  $('play-instruction').textContent = getPlayInstruction(meta.trainType);
  syncPlayHeroPill(state.player?.jerseyNumber);
  engine?.setupPlay({ type: meta.trainType, difficulty: 0.92, venue: getVenueForCareer(state.career) });
}

function startTraining(type = 'attack') {
  clearInterval(state.narrationTimer);
  state.mode = 'training';
  state.trainingType = type;
  Object.values(screens).forEach((el) => el.classList.remove('active'));
  $('btn-home-quick').classList.remove('hidden');
  $('hud-play').classList.remove('hidden');
  $('hud-play').classList.add('training-active');
  $('training-toolbar').classList.remove('hidden');
  const v = TRAINING_VENUES[state.trainingVenueIdx];
  const w = TRAINING_WEATHERS[state.trainingWeatherIdx];
  $('btn-training-venue').textContent = v.label;
  $('btn-training-weather').textContent = w.label;
  engine?.setVenue(v.id);
  engine?.setMatchAtmosphere({
    weather: w.id,
    isDerby: false,
    partners: [
      { number: 7, name: 'Biel', skinTone: '#8e5531', hairStyle: 'braids', chemistry: 68 },
      { number: 9, name: 'Cauã', skinTone: '#be7d52', hairStyle: 'short', chemistry: 60 }
    ],
    partnerChemistryMult: 1.05
  });
  engine?.setHeroBanner(null);
  engine?.setPlayerConfig(state.player);
  engine?.setMatchEnergy(100);
  startTrainingPlay(type);
}

function startTrainingPlay(type) {
  state.trainingType = type;
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.train === type));
  $('play-banner').classList.add('hidden');
  $('goal-celebration-bar').classList.add('hidden');
  $('btn-play-rewind').classList.add('hidden');
  $('play-retry-row').classList.add('hidden');
  $('play-telemetry').classList.add('hidden');
  const labels = {
    attack: 'TREINO · ATAQUE',
    buildup: 'TREINO · SAÍDA',
    playmaker: 'TREINO · PASSE',
    freekick: 'TREINO · FALTA',
    corner: 'TREINO · ESCANTEIO',
    counter: 'TREINO · CONTRA 2x1',
    tackle: 'TREINO · DESARME'
  };
  const v = TRAINING_VENUES[state.trainingVenueIdx];
  $('play-type-badge').textContent = labels[type] || 'TREINO';
  $('play-context-text').textContent = `${v.label} · #${state.player.jerseyNumber}`;
  $('play-instruction').textContent = getPlayInstruction(type);
  syncPlayHeroPill(state.player?.jerseyNumber);
  engine?.setupPlay({ type, label: labels[type], difficulty: 0.95, venue: v.id });
}

function goHome() {
  clearInterval(state.narrationTimer);
  state.drill = null;
  state.mode = 'title';
  refreshTitleSaveStrip();
  setActiveScreen('title');
  engine?.setVenue('stadium');
  engine?.setHeroBanner(null);
  engine?.setPlayerConfig(state.player);
  engine?.setMode('title');
  audio.setCrowdTension(0.18);
}

function bindUI() {
  $('btn-sound-toggle').addEventListener('click', () => {
    audio.unlock();
    const next = !audio.enabled;
    audio.setEnabled(next);
    $('icon-sound-on').classList.toggle('hidden', !next);
    $('icon-sound-off').classList.toggle('hidden', next);
    $('btn-sound-toggle').setAttribute('aria-pressed', String(next));
  });
  $('btn-home-quick').addEventListener('click', () => {
    if (state.mode === 'drill') { openCareerHub('train'); return; }
    goHome();
  });
  $('btn-start-career').addEventListener('click', () => { audio.unlock(); openCreator(); });
  const openSavedCareer = () => {
    audio.unlock();
    state.career = loadCareer();
    if (state.career) openCareerHub('agenda');
  };
  $('btn-continue-career').addEventListener('click', openSavedCareer);
  $('saved-career-summary')?.addEventListener('click', openSavedCareer);
  $('saved-career-summary')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openSavedCareer();
    }
  });
  $('btn-free-training').addEventListener('click', () => { audio.unlock(); startTraining('attack'); });

  // Creator tabs (guided stepper 1 → 2 → 3)
  document.querySelectorAll('#screen-creator .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => activateCreatorTab(btn.id));
  });
  $('btn-creator-next')?.addEventListener('click', () => {
    const order = ['tab-profile', 'tab-appearance', 'tab-kit'];
    const cur = order.findIndex((id) => $(id)?.classList.contains('active'));
    const next = order[Math.min(order.length - 1, Math.max(0, cur) + 1)];
    activateCreatorTab(next);
  });

  // Career Hub 6 tabs
  document.querySelectorAll('#screen-career .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setCareerTab(btn.getAttribute('aria-controls').replace('cpanel-', '')));
  });

  // 3D House viewport touch rotation + Day/Night toggle
  const hvp = $('house-3d-viewport');
  if (hvp && !hvp.dataset.bound) {
    hvp.dataset.bound = '1';
    let drag = false;
    let lx = 0;
    hvp.addEventListener('pointerdown', (e) => {
      if (e.target?.closest?.('button')) return;
      drag = true;
      lx = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || !engine || engine.mode !== 'house') return;
      engine.houseYaw += (e.clientX - lx) * 0.012;
      lx = e.clientX;
    });
    window.addEventListener('pointerup', () => { drag = false; });
  }
  $('btn-house-daynight').addEventListener('click', () => {
    state.houseNightMode = !state.houseNightMode;
    $('btn-house-daynight').textContent = state.houseNightMode ? '☀️ Dia' : '🌙 Noite';
    if (state.career) {
      engine?.setHouseDiorama(state.career.lifestyle, state.career.trophies?.length || 0, buildHouseOptions(state.career));
    }
  });

  // Lifestyle category tabs
  document.querySelectorAll('.life-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lifeCategory = btn.dataset.lifeCat;
      renderLifestylePanel();
    });
  });

  // Club 4-way sub-toggle (Técnico / Tabela / Artilharia / Histórico)
  $('btn-club-sub-coach').addEventListener('click', () => { state.clubSubTab = 'coach'; renderCareerHub(); });
  $('btn-club-sub-table').addEventListener('click', () => { state.clubSubTab = 'table'; renderCareerHub(); });
  $('btn-club-sub-leaders').addEventListener('click', () => { state.clubSubTab = 'leaders'; renderCareerHub(); });
  $('btn-club-sub-history').addEventListener('click', () => { state.clubSubTab = 'history'; renderCareerHub(); });

  // Difficulty selector
  document.querySelectorAll('[data-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.career) return;
      state.career.difficultyMode = btn.dataset.diff;
      saveCareer(state.career);
      renderCareerHub();
      showToast(`Dificuldade ajustada para ${btn.textContent}!`);
    });
  });

  // Injury Spa Recovery
  $('btn-heal-spa').addEventListener('click', () => {
    if (!state.career) return;
    const res = healInjuryWithSpa(state.career);
    if (res.ok) {
      saveCareer(state.career);
      renderCareerHub();
      hapticImpact('medium');
    }
    showToast(res.message);
  });

  // GingaGram Press Dilemma Modal
  $('btn-open-press').addEventListener('click', () => {
    if (!state.career?.pendingPressDilemma) return;
    openStoryModal(state.career.pendingPressDilemma, true, (idx) => {
      const res = applyPressOrDilemmaChoice(state.career, idx);
      saveCareer(state.career);
      renderCareerHub();
      showToast(res.feedback || res.message);
    });
  });

  // Story episode button & close
  $('btn-open-episode').addEventListener('click', () => {
    if (!state.career) return;
    const ep = getPendingStoryEpisode(state.career);
    if (!ep) return;
    openStoryModal(ep, true, (idx) => {
      const res = applyStoryEpisodeChoice(state.career, ep.id, idx);
      saveCareer(state.career);
      renderCareerHub();
      showToast(res.message);
    });
  });
  $('btn-close-story').addEventListener('click', () => $('modal-story').classList.add('hidden'));

  // Agenda actions
  $('btn-rest-day').addEventListener('click', () => {
    if (!state.career) return;
    const res = restOneDay(state.career);
    saveCareer(state.career);
    renderCareerHub();
    showToast(res.message);
  });
  $('btn-go-match').addEventListener('click', () => { audio.unlock(); startLeagueMatch(); });
  $('btn-go-selecao').addEventListener('click', () => { audio.unlock(); startSelecaoMatch(); });
  $('btn-market-selecao').addEventListener('click', () => { audio.unlock(); startSelecaoMatch(); });
  $('btn-next-season').addEventListener('click', () => {
    if (!state.career) return;
    const ns = startNextSeason(state.career);
    saveCareer(state.career);
    renderCareerHub();
    showToast(`Temporada ${ns.year}: ${ns.divisionName}!`);
  });

  // Negotiation & market (pass active agent bonuses!)
  document.querySelectorAll('[data-negotiate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.career) return;
      const agent = getAgentById(state.career.agentId);
      const res = negotiateContract(state.career, btn.dataset.negotiate, getEffectiveCareerOvr(state.career), agent);
      saveCareer(state.career);
      renderCareerHub();
      if (res.ok && res.accepted) hapticImpact('medium');
      showToast(res.message);
    });
  });
  $('btn-req-loan').addEventListener('click', () => {
    if (!state.career) return;
    requestMarketOffers(state.career, 'loan');
    saveCareer(state.career);
    renderCareerHub();
    showToast('Propostas de empréstimo atualizadas!');
  });
  $('btn-req-transfer').addEventListener('click', () => {
    if (!state.career) return;
    requestMarketOffers(state.career, 'all');
    saveCareer(state.career);
    renderCareerHub();
    showToast('Novas propostas de transferência chegaram!');
  });

  document.querySelectorAll('[data-talk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.career) return;
      const res = talkToCoach(state.career, btn.dataset.talk);
      saveCareer(state.career);
      renderCareerHub();
      showToast(res.ok ? 'Conversa registrada com o Prof. Marcos!' : res.message);
    });
  });

  $('btn-summary-back-hub').addEventListener('click', () => openCareerHub('agenda'));

  // Goal celebrations & Action-Cam Replay
  document.querySelectorAll('#goal-celebration-bar [data-cel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      engine?.triggerCelebration(btn.dataset.cel);
      hapticImpact('light');
    });
  });
  $('btn-goal-replay').addEventListener('click', () => {
    if (engine?.playGoalReplay()) {
      hapticImpact('medium');
      showEventPill('REPLAY ACTION-CAM');
    }
  });

  // Creator inputs
  $('input-player-name').addEventListener('input', (e) => { state.player.name = e.target.value; });
  $('input-jersey-number').addEventListener('input', (e) => {
    const n = Number(e.target.value);
    if (Number.isFinite(n) && n >= 1 && n <= 99) {
      state.player.jerseyNumber = Math.round(n);
      engine?.setPlayerConfig(state.player);
    }
  });
  document.querySelectorAll('[data-age]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-age]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.age = Number(btn.dataset.age);
    });
  });
  document.querySelectorAll('[data-foot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-foot]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.foot = btn.dataset.foot;
      engine?.setPlayerConfig(state.player);
    });
  });
  document.querySelectorAll('[data-pos]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-pos]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.position = btn.dataset.pos;
      renderCreatorAttributes();
    });
  });
  buildSwatches('skin-swatches', SKIN_TONES, state.player.skinTone, (hex) => { state.player.skinTone = hex; engine?.setPlayerConfig(state.player); });
  buildSwatches('hair-colors', HAIR_COLORS, state.player.hairColor, (hex) => { state.player.hairColor = hex; engine?.setPlayerConfig(state.player); });
  document.querySelectorAll('[data-hair]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-hair]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.hairStyle = btn.dataset.hair;
      engine?.setPlayerConfig(state.player);
    });
  });
  document.querySelectorAll('[data-beard]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-beard]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.beardStyle = btn.dataset.beard;
      engine?.setPlayerConfig(state.player);
    });
  });
  document.querySelectorAll('[data-accessory]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-accessory]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.accessory = btn.dataset.accessory;
      engine?.setPlayerConfig(state.player);
    });
  });
  document.querySelectorAll('[data-celebration]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-celebration]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.celebrationStyle = btn.dataset.celebration;
      engine?.setPlayerConfig(state.player);
    });
  });
  document.querySelectorAll('[data-shirt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-shirt]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.shirtStyle = btn.dataset.shirt;
      engine?.setPlayerConfig(state.player);
    });
  });
  document.querySelectorAll('[data-sleeve]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sleeve]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.sleeve = btn.dataset.sleeve;
      engine?.setPlayerConfig(state.player);
    });
  });
  document.querySelectorAll('[data-sock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sock]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.sockHeight = btn.dataset.sock;
      engine?.setPlayerConfig(state.player);
    });
  });
  buildSwatches('boot-swatches', BOOT_COLORS, state.player.bootColor, (hex) => { state.player.bootColor = hex; engine?.setPlayerConfig(state.player); });
  buildKitButtons();

  $('btn-creator-back').addEventListener('click', goHome);
  $('btn-go-peneira').addEventListener('click', beginStoryOnboarding);
  $('btn-kickoff').addEventListener('click', kickoffMatch);

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => startTrainingPlay(btn.dataset.train));
  });
  $('btn-training-venue').addEventListener('click', () => {
    state.trainingVenueIdx = (state.trainingVenueIdx + 1) % TRAINING_VENUES.length;
    const v = TRAINING_VENUES[state.trainingVenueIdx];
    $('btn-training-venue').textContent = v.label;
    engine?.setVenue(v.id);
    startTrainingPlay(state.trainingType);
  });
  $('btn-training-weather').addEventListener('click', () => {
    state.trainingWeatherIdx = (state.trainingWeatherIdx + 1) % TRAINING_WEATHERS.length;
    const w = TRAINING_WEATHERS[state.trainingWeatherIdx];
    $('btn-training-weather').textContent = w.label;
    engine?.setWeather(w.id);
    startTrainingPlay(state.trainingType);
  });
  $('btn-training-reset').addEventListener('click', () => startTrainingPlay(state.trainingType));

  $('btn-verdict-replay').addEventListener('click', startTerraoIntroMatch);
  $('btn-verdict-training').addEventListener('click', () => startTraining('attack'));

  // Install / Backup Modal
  $('btn-open-install').addEventListener('click', () => { $('modal-install').classList.remove('hidden'); $('backup-feedback').textContent = ''; });
  $('btn-close-install').addEventListener('click', () => $('modal-install').classList.add('hidden'));
  $('modal-install').addEventListener('click', (e) => { if (e.target === $('modal-install')) $('modal-install').classList.add('hidden'); });
  $('btn-export-backup').addEventListener('click', async () => {
    const code = exportBackupCode(state.career);
    if (!code) { $('backup-feedback').textContent = 'Conclua o modo história ou assine na Base para exportar.'; return; }
    $('textarea-backup').value = code;
    try { await navigator.clipboard.writeText(code); $('backup-feedback').textContent = 'Código copiado!'; } catch { $('backup-feedback').textContent = 'Código gerado acima.'; }
  });
  $('btn-import-backup').addEventListener('click', () => {
    const res = importBackupCode($('textarea-backup').value);
    if (!res.ok) { $('backup-feedback').textContent = res.error; return; }
    state.career = ensureCareerInitialized(res.career);
    state.player = buildCareerPlayerConfig(state.career);
    refreshTitleSaveStrip();
    $('backup-feedback').textContent = `Carreira restaurada: ${state.career.player.name}!`;
    showToast('Backup importado com sucesso!');
  });
}

function boot() {
  configureNativeShell();
  refreshTitleSaveStrip();
  bindUI();
  try {
    engine = new Pitch3DEngine($('pitch-canvas'), $('gesture-canvas'), audio, {
      onKickTelemetry: handleKickTelemetry,
      onPlayResult: handlePlayResult,
      onPlayStateChange: handlePlayStateChange,
      onPlayEvent: handlePlayEvent
    });
    engine.setVenue('stadium');
    engine.setPlayerConfig(state.player);
    engine.setMode('title');
  } catch (err) {
    console.error('WebGL boot failed:', err);
    $('webgl-error').classList.remove('hidden');
  }
}

boot();
