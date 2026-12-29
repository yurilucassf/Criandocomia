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

const state = {
  player: createDefaultPlayer(),
  career: null,
  savedCareer: null,
  mode: 'title', // 'title' | 'creator' | 'match' | 'training' | 'drill' | 'verdict' | 'career' | 'matchSummary'
  trainingType: 'shot',
  drill: null, // { attrKey, rep, maxReps, hits }
  match: null, // { kind: 'peneira' | 'league' | 'selecao', fixture, ... }
  narrationTimer: null,
  toastTimer: null,
  eventPillTimer: null
};

const audio = new StadiumAudio();
let engine = null;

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
    const bg = kit?.shirt || '#1d4ed8';
    const st = kit?.trim && kit.trim !== bg ? kit.trim : '#facc15';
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
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function showEventPill(text) {
  const pill = $('play-event-pill');
  pill.textContent = text;
  pill.classList.remove('hidden');
  clearTimeout(state.eventPillTimer);
  state.eventPillTimer = setTimeout(() => pill.classList.add('hidden'), 2200);
}

function setActiveScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    if (el) el.classList.toggle('active', key === name);
  });
  $('btn-home-quick').classList.toggle('hidden', name === 'title');
  $('hud-play').classList.add('hidden');
  $('hud-play').classList.remove('training-active');
  $('training-toolbar').classList.add('hidden');
  $('carry-controls').classList.add('hidden');
  $('play-event-pill').classList.add('hidden');
  $('play-banner').classList.add('hidden');
  $('play-retry-row').classList.add('hidden');
  $('play-telemetry').classList.add('hidden');
}

function refreshTitleSaveStrip() {
  state.savedCareer = loadCareer();
  if (state.savedCareer) {
    ensureCareerInitialized(state.savedCareer);
  }
  const strip = $('saved-career-summary');
  const contBtn = $('btn-continue-career');

  if (state.savedCareer) {
    strip.classList.remove('hidden');
    contBtn.classList.remove('hidden');
    $('saved-career-name').textContent = state.savedCareer.player.name;
    const clubLabel = state.savedCareer.club?.name || 'Base Sub-20';
    const ovr = getEffectiveCareerOvr(state.savedCareer);
    $('saved-career-meta').textContent = `${state.savedCareer.player.position} · OVR ${ovr} · ${clubLabel}`;
  } else {
    strip.classList.add('hidden');
    contBtn.classList.add('hidden');
  }
}

function buildSwatches(containerId, items, activeHex, onPick) {
  const container = $(containerId);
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

function openCreator() {
  state.mode = 'creator';
  state.player.attrs = null;
  setActiveScreen('creator');
  $('input-player-name').value = state.player.name;
  $('input-jersey-number').value = String(state.player.jerseyNumber);
  renderCreatorAttributes();
  engine?.setPlayerConfig(state.player);
  engine?.setMode('creator');

  const vp = $('creator-viewport');
  if (!vp.dataset.bound) {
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
  if (type === 'pass') return 'Passe pro colega (#9/#11) ou chute no gol';
  if (type === 'dribble') return 'Deslize p/ driblar · Puxe pro gol p/ chutar';
  if (type === 'tackle') return 'Anel DOURADO: deslize rápido p/ dar o bote!';
  if (type === 'freekick') return 'Desenhe um arco por fora da barreira!';
  if (type === 'penalty') return 'Escolha o canto e deslize na força certa';
  return 'Deslize p/ driblar, passar ou chutar no gol';
}

function handlePlayStateChange(playState) {
  // Pure Star-Soccer / Soccer-Superstar slide-dribble: keep virtual joystick hidden!
  $('carry-controls').classList.add('hidden');
  if (playState === 'rebound') {
    $('play-instruction').textContent = 'Bola viva no rebote! Chegue antes da zaga!';
  } else if (playState === 'carry' && engine?.currentPlay?.type) {
    $('play-instruction').textContent = getPlayInstruction(engine.currentPlay.type);
  }
}

function handlePlayEvent(ev) {
  if (!ev?.text) return;
  showEventPill(ev.text);
  if (ev.type === 'dribbleSuccess' || ev.type === 'reboundWon') {
    hapticImpact('medium');
  }
}

function startPeneiraMatch() {
  clearInterval(state.narrationTimer);
  const rawName = $('input-player-name').value.trim();
  state.player.name = rawName || 'Craque';
  const rawNum = Number($('input-jersey-number').value);
  state.player.jerseyNumber = Number.isFinite(rawNum) ? Math.max(1, Math.min(99, Math.round(rawNum))) : 10;

  const pos = POSITIONS[state.player.position] || POSITIONS.CA;
  state.match = {
    kind: 'peneira',
    homeCode: 'VAR',
    awayCode: 'SEL',
    contextLabel: 'Peneira',
    clock: 0,
    scoreHome: 0,
    scoreAway: 0,
    rating: 6.5,
    energy: 100,
    scoutInterest: 24,
    momentIndex: 0,
    sequence: pos.sequence.map((s) => ({ ...s, difficulty: 0.9 })),
    stats: { goals: 0, assists: 0, tackles: 0, golacos: 0 },
    inPlay: false
  };

  state.mode = 'match';
  setActiveScreen('match');
  $('panel-briefing').classList.remove('hidden');
  $('panel-narration').classList.add('hidden');
  $('briefing-avatar').textContent = 'SV';
  $('briefing-role').textContent = 'Olheiro Regional · Sub-20';
  $('briefing-title').textContent = 'Seu Valdir está na arquibancada';
  $('hud-meter-label').textContent = 'Olheiro';
  $('briefing-quote').textContent = pos.quote;
  $('briefing-goals').innerHTML = pos.goals
    .map((g) => `<li><span>${g.label}</span><span class="goal-status pending">0/${g.target}</span></li>`)
    .join('');

  updateMatchHud();
  engine?.setHeroBanner(null);
  engine?.setPlayerConfig(state.player);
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

  const status = getSquadStatus(state.career.coachTrust);
  const seq = buildMatchSequenceForCareer(state.career, fixture.opponent);

  state.match = {
    kind: 'league',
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
    sequence: seq,
    stats: { goals: 0, assists: 0, tackles: 0, golacos: 0 },
    inPlay: false
  };

  state.mode = 'match';
  state.player = buildCareerPlayerConfig(state.career);
  setActiveScreen('match');
  $('panel-briefing').classList.remove('hidden');
  $('panel-narration').classList.add('hidden');
  $('briefing-avatar').textContent = 'PM';
  $('briefing-role').textContent = `${state.career.season.divisionName} · ${fixture.label}`;
  $('briefing-title').textContent = `${fixture.home.name} × ${fixture.away.name}`;
  $('hud-meter-label').textContent = 'Técnico';
  $('briefing-quote').textContent = status.id === 'bench'
    ? '“Você começa no banco hoje, mas vai entrar no 2º tempo. Aproveite cada toque!”'
    : status.id === 'rotation'
      ? '“Fica ligado no aquecimento: você entra no intervalo para mudar o jogo.”'
      : '“Camisa de titular na sua mão! Pressiona, cria jogadas e decide!”';

  $('briefing-goals').innerHTML = `
    <li><span>Status na partida</span><span class="goal-status done">${status.label}</span></li>
    <li><span>Lances decisivos</span><span class="goal-status pending">${seq.length} lances</span></li>
    <li><span>Energia inicial</span><span class="goal-status done">${Math.round(state.career.energy)}%</span></li>
  `;

  updateMatchHud();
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
    oppKit: fixture.opponent.kit
  }));

  state.match = {
    kind: 'selecao',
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
    sequence: seq,
    stats: { goals: 0, assists: 0, tackles: 0, golacos: 0 },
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
  $('briefing-quote').textContent = '“Você veste a Amarelinha hoje! O Brasil inteiro confia no seu talento no mata-mata.”';

  $('briefing-goals').innerHTML = `
    <li><span>Competição</span><span class="goal-status done">Copa das Nações</span></li>
    <li><span>Adversário</span><span class="goal-status pending">${fixture.opponent.name} (${fixture.opponent.strength})</span></li>
    <li><span>Lances decisivos</span><span class="goal-status done">${seq.length} lances</span></li>
  `;

  updateMatchHud();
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
  const div = document.createElement('div');
  div.className = `log-line${isEvent ? ' event' : ''}`;
  div.innerHTML = `<strong>${String(minute).padStart(2, '0')}'</strong><span>${text}</span>`;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function kickoffMatch() {
  audio.unlock();
  audio.playWhistle('short');
  audio.setCrowdTension(0.32);
  $('panel-briefing').classList.add('hidden');
  $('panel-narration').classList.remove('hidden');
  $('narration-log').innerHTML = '';
  const intro = state.match?.kind === 'selecao'
    ? `Hino cantado! Bola rolando para Brasil × ${state.match.awayCode}!`
    : state.match?.kind === 'league'
      ? `Bola rolando para ${state.match.homeCode} × ${state.match.awayCode}!`
      : 'Apito inicial! A peneira começou sob os olhos de Seu Valdir.';
  appendLog(state.match?.clock || 0, intro, true);
  resumeNarration();
}

function resumeNarration() {
  clearInterval(state.narrationTimer);
  const m = state.match;
  if (!m) return;

  if (m.momentIndex >= m.sequence.length) {
    $('narration-status').textContent = 'Minutos finais…';
    $('btn-fast-moment').textContent = 'Encerrar Partida (90\')';
    const endMatch = () => {
      if (m.kind === 'selecao') finishSelecaoMatch();
      else if (m.kind === 'league') finishLeagueMatch();
      else finishPeneira();
    };
    $('btn-fast-moment').onclick = endMatch;
    state.narrationTimer = setInterval(() => {
      if (m.clock >= 90) {
        clearInterval(state.narrationTimer);
        endMatch();
        return;
      }
      m.clock = Math.min(90, m.clock + 2);
      updateMatchHud();
    }, 320);
    return;
  }

  const nextMoment = m.sequence[m.momentIndex];
  $('narration-status').textContent = 'Rolando a bola…';
  $('btn-fast-moment').textContent = `Ir para lance (${nextMoment.minute}')`;
  $('btn-fast-moment').onclick = () => triggerMoment(nextMoment);

  state.narrationTimer = setInterval(() => {
    m.clock = Math.min(nextMoment.minute, m.clock + 2);
    if (m.clock % 8 === 0 && m.clock < nextMoment.minute) {
      const filler = NARRATION_FILLERS[Math.floor(Math.random() * NARRATION_FILLERS.length)];
      appendLog(m.clock, filler, false);
    }
    updateMatchHud();
    if (m.clock >= nextMoment.minute) {
      clearInterval(state.narrationTimer);
      triggerMoment(nextMoment);
    }
  }, 420);
}

function triggerMoment(moment) {
  clearInterval(state.narrationTimer);
  const m = state.match;
  m.clock = moment.minute;
  m.inPlay = true;
  appendLog(moment.minute, `${moment.label}: ${moment.intro}`, true);
  updateMatchHud();

  $('panel-narration').classList.add('hidden');
  $('hud-play').classList.remove('hidden');
  $('hud-play').classList.remove('training-active');
  $('training-toolbar').classList.add('hidden');
  $('play-banner').classList.add('hidden');
  $('play-retry-row').classList.add('hidden');
  $('play-telemetry').classList.add('hidden');

  const typeLabels = {
    shot: 'FINALIZAÇÃO',
    dribble: 'DRIBLE & ATAQUE',
    freekick: 'FALTA',
    penalty: 'PÊNALTI',
    pass: 'PASSE',
    tackle: 'DESARME 1x1'
  };
  $('play-type-badge').textContent = typeLabels[moment.type] || 'LANCE';
  $('play-context-text').textContent = `${m.contextLabel} · ${moment.minute}'`;
  $('play-instruction').textContent = getPlayInstruction(moment.type);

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
  $('carry-controls').classList.add('hidden');
  const banner = $('play-banner');
  banner.className = `play-banner ${res.variant || 'miss'}`;
  $('banner-title').textContent = res.title;
  $('banner-sub').textContent = res.subtitle;
  banner.classList.remove('hidden');

  if (res.variant === 'golaco' || res.variant === 'success') {
    hapticGoal();
  } else {
    hapticImpact('heavy');
  }

  // Training free play
  if (state.mode === 'training') {
    $('play-retry-row').classList.remove('hidden');
    $('btn-play-continue').textContent = 'Novo Lance';
    $('btn-play-continue').onclick = () => startTrainingPlay(state.trainingType);
    return;
  }

  // Stage 2: 3-rep Interactive 3D Drill!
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
  m.momentIndex += 1;
  m.rating = Math.max(4.5, Math.min(10, m.rating + res.ratingDelta));
  m.scoutInterest = Math.max(5, Math.min(100, m.scoutInterest + res.scoutDelta));
  m.energy = Math.max(18, Math.min(100, m.energy + res.energyDelta));

  const isPlayerHome = m.kind !== 'league' || m.fixture?.isHome;
  const addPlayerGoal = () => { if (isPlayerHome) m.scoreHome += 1; else m.scoreAway += 1; };
  const addOppGoal = () => { if (isPlayerHome) m.scoreAway += 1; else m.scoreHome += 1; };

  if (res.assistCredited) {
    m.stats.assists += 1;
  }

  if (res.outcome === 'goal' || res.outcome === 'golaco') {
    m.stats.goals += 1;
    addPlayerGoal();
    if (res.outcome === 'golaco') m.stats.golacos += 1;
  } else if (res.outcome === 'assist') {
    m.stats.assists += 1;
    if (Math.random() < 0.72) addPlayerGoal();
  } else if (res.outcome === 'tackle') {
    m.stats.tackles += 1;
  } else if (res.outcome === 'dribbled' || res.outcome === 'foul' || res.outcome === 'dispossessed') {
    if (Math.random() < 0.32) addOppGoal();
  }

  updateMatchHud();
  appendLog(m.clock, `${res.title} — ${res.subtitle}`, true);

  $('play-retry-row').classList.remove('hidden');
  $('btn-play-continue').textContent = m.momentIndex >= m.sequence.length
    ? (m.kind === 'selecao'
        ? 'Ver Resumo da Seleção'
        : m.kind === 'league'
          ? 'Ver Resumo do Jogo'
          : 'Ver Relatório do Olheiro')
    : 'Continuar Partida';
  $('btn-play-continue').onclick = () => {
    $('hud-play').classList.add('hidden');
    $('play-banner').classList.add('hidden');
    $('play-retry-row').classList.add('hidden');
    $('play-telemetry').classList.add('hidden');
    if (m.momentIndex >= m.sequence.length) {
      if (m.kind === 'selecao') finishSelecaoMatch();
      else if (m.kind === 'league') finishLeagueMatch();
      else finishPeneira();
    } else {
      $('panel-narration').classList.remove('hidden');
      engine?.setMode('matchIdle');
      audio.setCrowdTension(0.3);
      resumeNarration();
    }
  };
}

function finishPeneira() {
  clearInterval(state.narrationTimer);
  audio.playWhistle('fulltime');
  audio.setCrowdTension(0.32);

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
    .map((g) => {
      const displayVal = g.stat === 'rating' ? g.current.toFixed(1) : g.current;
      return `<li><span>${g.label}</span><span class="goal-status ${g.achieved ? 'done' : 'missed'}">${g.achieved ? '✓ ' : ''}${displayVal}/${g.target}</span></li>`;
    })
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
    const btn = row.querySelector('.offer-sign-btn');
    btn.addEventListener('click', () => {
      const chosenName = input.value.trim() || offer.name;
      const careerData = ensureCareerInitialized({
        player: { ...state.player },
        club: { ...offer, name: chosenName },
        stage: 'base-sub20',
        peneiraStats: { ...m.stats, rating: Number(m.rating.toFixed(1)), scoutInterest: Math.round(m.scoutInterest) },
        energy: 100
      });
      requestMarketOffers(careerData, 'all');
      state.career = careerData;
      saveCareer(careerData);
      refreshTitleSaveStrip();
      hapticGoal();
      showToast(`Bem-vindo ao ${chosenName}!`);
      openCareerHub('agenda');
    });
    offersList.appendChild(row);
  });
}

function finishLeagueMatch() {
  clearInterval(state.narrationTimer);
  audio.playWhistle('fulltime');
  audio.setCrowdTension(0.32);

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

  const notes = result.notes.length
    ? result.notes
    : ['Mais uma rodada disputada. Descanse e prepare os treinos da semana!'];
  $('summary-notes').innerHTML = notes.map((n) => `<li><span>${n}</span><span class="goal-status done">OK</span></li>`).join('');
}

function finishSelecaoMatch() {
  clearInterval(state.narrationTimer);
  audio.playWhistle('fulltime');
  audio.setCrowdTension(0.36);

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
}

/* === Career Hub (Etapas 2 & 3) === */
function setCareerTab(tabName) {
  const map = {
    agenda: 'ctab-agenda',
    train: 'ctab-train',
    market: 'ctab-market',
    shop: 'ctab-shop',
    coach: 'ctab-coach',
    table: 'ctab-table'
  };
  Object.entries(map).forEach(([k, id]) => {
    const btn = $(id);
    if (!btn) return;
    const active = k === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
    $(`cpanel-${k}`)?.classList.toggle('active', active);
  });
}

function renderCareerHub() {
  const c = state.career;
  if (!c) return;
  ensureCareerInitialized(c);
  const ovr = getEffectiveCareerOvr(c);
  const effectiveAttrs = getEffectiveAttrs(c.attrs, c.equippedBootId);
  const equippedBoot = getBootById(c.equippedBootId);
  const idol = getIdolatryTier(c.fanSupport);
  const activeSponsor = getSponsorById(c.sponsorId);
  const selecaoFx = getNextSelecaoFixture(c);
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

  // Agenda
  const selecaoAgendaCard = $('selecao-agenda-card');
  if (selecaoFx) {
    selecaoAgendaCard.classList.remove('hidden');
    $('selecao-agenda-label').textContent = `${selecaoFx.label}: BRA × ${selecaoFx.opponent.code}`;
  } else {
    selecaoAgendaCard.classList.add('hidden');
  }

  $('career-div-badge').textContent = div.shortName;
  if (fixture) {
    $('career-fixture-label').textContent = fixture.label;
    $('fx-home-name').textContent = fixture.home.name;
    $('fx-away-name').textContent = fixture.away.name;
    $('btn-go-match').classList.remove('hidden');
    $('btn-rest-day').disabled = c.calendar.dayIndex >= 6;
    $('btn-rest-day').classList.remove('hidden');
    $('btn-next-season').classList.add('hidden');
  } else {
    $('career-fixture-label').textContent = 'Temporada Encerrada';
    $('fx-home-name').textContent = c.season.champion || c.club?.name || '—';
    $('fx-away-name').textContent = `${c.calendar.year}`;
    $('btn-go-match').classList.add('hidden');
    $('btn-rest-day').classList.add('hidden');
    $('btn-next-season').classList.remove('hidden');
  }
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
        <div class="train-row-title">
          <strong>${meta.label}</strong>
          <span>${meta.code} · XP ${xp}/100</span>
        </div>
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
    row.querySelector(`[data-drill-train="${key}"]`).addEventListener('click', () => {
      startInteractiveDrill(key);
    });
    trainList.appendChild(row);
  });

  // Mercado (Etapa 3)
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
  document.querySelectorAll('[data-negotiate]').forEach((btn) => {
    btn.disabled = ct.cooldownWeeks > 0;
  });

  const marketList = $('market-offers-list');
  marketList.innerHTML = '';
  if (!c.marketOffers || c.marketOffers.length === 0) {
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
            <input class="offer-name-input" type="text" maxlength="26" value="${offer.clubName}" aria-label="Editar clube da proposta ${idx + 1}" />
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

  // Seleção Brasileira
  const nt = c.nationalTeam;
  $('val-selecao').textContent = selecaoFx ? 'CONVOCADO!' : `${Math.round(nt.callUpScore)}%`;
  $('bar-selecao').style.width = `${selecaoFx ? 100 : Math.min(100, Math.round(nt.callUpScore))}%`;
  $('selecao-stats-row').innerHTML = `
    <div class="stat-cell"><span>Jogos BR</span><strong>${nt.caps}</strong></div>
    <div class="stat-cell"><span>Gols</span><strong>${nt.goals}</strong></div>
    <div class="stat-cell"><span>Assists</span><strong>${nt.assists}</strong></div>
    <div class="stat-cell"><span>Copas</span><strong>${nt.titles}</strong></div>
  `;
  const btnMarketSel = $('btn-market-selecao');
  if (selecaoFx) {
    $('selecao-market-status').textContent = `Convocado! Próximo duelo: Brasil × ${selecaoFx.opponent.name} (${selecaoFx.label}).`;
    btnMarketSel.classList.remove('hidden');
  } else {
    $('selecao-market-status').textContent = 'Brilhe em campo, suba seu OVR e chegue à elite europeia para acelerar a convocação!';
    btnMarketSel.classList.add('hidden');
  }

  // Galeria de Troféus
  $('ballon-dor-count').textContent = `${c.careerTotals?.ballonDor || 0} Bola(s) de Ouro`;
  const trophiesList = $('career-trophies-list');
  if (!c.trophies || c.trophies.length === 0) {
    trophiesList.innerHTML = '<p class="energy-tip">Vença ligas, a Copa das Nações ou conquiste a Bola de Ouro Superstar para preencher a sala.</p>';
  } else {
    trophiesList.innerHTML = c.trophies
      .map((t) => `<span class="trophy-pill ${t.kind === 'ballonDor' ? 'ballon' : t.kind === 'world' ? 'world' : ''}">${t.kind === 'ballonDor' ? '★ ' : t.kind === 'world' ? 'BR ' : ''}${t.label}</span>`)
      .join('');
  }

  // Loja (Etapa 3)
  $('shop-wallet-val').textContent = formatMoneyBRL(c.wallet);
  $('shop-sponsor-val').textContent = activeSponsor ? activeSponsor.name : 'Nenhum';
  $('shop-image-mult').textContent = `Imagem ×${idol.imageMult.toFixed(2)}`;

  const sponsorsList = $('sponsors-list');
  sponsorsList.innerHTML = '';
  SPONSORS_CATALOG.forEach((sp) => {
    const isActive = c.sponsorId === sp.id;
    const meetsOvr = ovr >= sp.minOvr;
    const meetsFan = (c.fanSupport || 0) >= sp.minFan;
    const eligible = meetsOvr && meetsFan;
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
      if (res.ok) {
        saveCareer(c);
        renderCareerHub();
        hapticImpact('medium');
      }
      showToast(res.message);
    });
    sponsorsList.appendChild(row);
  });

  const bootsList = $('boots-list');
  bootsList.innerHTML = '';
  BOOTS_CATALOG.forEach((boot) => {
    const owned = c.ownedBoots.includes(boot.id);
    const equipped = c.equippedBootId === boot.id;
    const bonusEntries = Object.entries(boot.bonuses || {});
    const bonusHtml = bonusEntries.length
      ? bonusEntries.map(([k, v]) => `<span class="boot-bonus-tag">${ATTR_META[k]?.code || k} +${v}</span>`).join('')
      : '<span class="boot-bonus-tag">Padrão</span>';
    const row = document.createElement('div');
    row.className = `boot-row${equipped ? ' active' : ''}`;
    row.innerHTML = `
      <span class="boot-swatch" style="background:linear-gradient(135deg, ${boot.color} 68%, ${boot.trim} 68%)"></span>
      <div class="boot-info">
        <strong>${boot.name}</strong>
        <span>${boot.desc}</span>
        <div class="boot-bonus-tags">${bonusHtml}</div>
      </div>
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

  // Técnico & Idolatria
  $('coach-reply-box').textContent = c.lastCoachReply;
  $('val-trust').textContent = `${Math.round(c.coachTrust)}%`;
  $('bar-trust').style.width = `${Math.round(c.coachTrust)}%`;
  $('val-morale').textContent = `${Math.round(c.squadMorale)}%`;
  $('bar-morale').style.width = `${Math.round(c.squadMorale)}%`;
  $('val-fans').textContent = `${Math.round(c.fanSupport)}%`;
  $('bar-fans').style.width = `${Math.round(c.fanSupport)}%`;
  $('val-idolatry-tier').textContent = idol.label;
  $('val-idolatry-mult').textContent = `Imagem ×${idol.imageMult.toFixed(2)}${idol.bannerPrefix ? ' · Faixa 3D!' : ''}`;

  $('coach-objectives').innerHTML = c.objectives
    .map((o) => `<li><span>${o.title}<br/><small style="color:var(--chalk-dim)">${o.desc}</small></span><span class="goal-status ${o.done ? 'done' : 'pending'}">${o.done ? '✓ ' : ''}${o.current}/${o.target}</span></li>`)
    .join('');

  document.querySelectorAll('[data-talk]').forEach((btn) => {
    btn.disabled = c.coachTalkedThisWeek;
  });

  // Tabela
  $('table-div-title').textContent = `${c.season.divisionName} · ${c.calendar.year}`;
  const tbody = $('career-standings-body');
  tbody.innerHTML = '';
  const sorted = getSortedStandings(c.season);
  sorted.forEach((team, idx) => {
    const tr = document.createElement('tr');
    const isPlayer = team.id === c.season.playerClubId;
    if (isPlayer) tr.classList.add('is-player');
    if (idx < 4) tr.classList.add('g4');
    const sg = team.gf - team.ga;
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><input class="table-club-input" type="text" maxlength="24" value="${team.name}" aria-label="Editar clube ${team.name}" /></td>
      <td><strong>${team.pts}</strong></td>
      <td>${team.played}</td>
      <td>${team.wins}</td>
      <td>${sg >= 0 ? `+${sg}` : sg}</td>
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

  // Keep equipped boot visual in preview title backdrop
  if (equippedBoot && state.mode === 'career') {
    engine?.setPlayerConfig(buildCareerPlayerConfig(c));
  }
}

function openCareerHub(tab = 'agenda') {
  clearInterval(state.narrationTimer);
  if (!state.career) {
    state.career = loadCareer();
  }
  if (!state.career) {
    openCreator();
    return;
  }
  ensureCareerInitialized(state.career);
  state.player = buildCareerPlayerConfig(state.career);
  state.mode = 'career';
  setActiveScreen('career');
  setCareerTab(tab);
  renderCareerHub();
  applyHeroBannerForCareer(state.career, false);
  engine?.setPlayerConfig(state.player);
  engine?.setMode('title');
}

function startInteractiveDrill(attrKey) {
  const meta = ATTR_META[attrKey];
  if (!meta) return;
  state.mode = 'drill';
  state.drill = { attrKey, rep: 0, maxReps: 3, hits: 0 };
  Object.values(screens).forEach((el) => el.classList.remove('active'));
  $('btn-home-quick').classList.remove('hidden');
  $('hud-play').classList.remove('hidden');
  $('hud-play').classList.remove('training-active');
  $('training-toolbar').classList.add('hidden');
  state.player = buildCareerPlayerConfig(state.career);
  applyHeroBannerForCareer(state.career, false);
  engine?.setPlayerConfig(state.player);
  engine?.setMatchEnergy(state.career.energy);
  launchNextDrillRep();
}

function launchNextDrillRep() {
  if (!state.drill) return;
  const meta = ATTR_META[state.drill.attrKey];
  $('play-banner').classList.add('hidden');
  $('play-retry-row').classList.add('hidden');
  $('play-telemetry').classList.add('hidden');
  $('play-type-badge').textContent = `TREINO CT · ${meta.code}`;
  $('play-context-text').textContent = `Rep. ${state.drill.rep + 1}/${state.drill.maxReps} · Acertos ${state.drill.hits}`;
  $('play-instruction').textContent = getPlayInstruction(meta.trainType);
  engine?.setupPlay({ type: meta.trainType, difficulty: 0.92 });
}

function startTraining(type = 'shot') {
  clearInterval(state.narrationTimer);
  state.mode = 'training';
  state.trainingType = type;
  Object.values(screens).forEach((el) => el.classList.remove('active'));
  $('btn-home-quick').classList.remove('hidden');
  $('hud-play').classList.remove('hidden');
  $('hud-play').classList.add('training-active');
  $('training-toolbar').classList.remove('hidden');
  engine?.setHeroBanner(null);
  engine?.setPlayerConfig(state.player);
  engine?.setMatchEnergy(100);
  startTrainingPlay(type);
}

function startTrainingPlay(type) {
  state.trainingType = type;
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.train === type));
  $('play-banner').classList.add('hidden');
  $('play-retry-row').classList.add('hidden');
  $('play-telemetry').classList.add('hidden');

  const labels = {
    shot: 'TREINO · CHUTE',
    freekick: 'TREINO · FALTA',
    pass: 'TREINO · PASSE',
    dribble: 'TREINO · DRIBLE',
    tackle: 'TREINO · DESARME'
  };
  $('play-type-badge').textContent = labels[type] || 'TREINO';
  $('play-context-text').textContent = `${state.player.position} #${state.player.jerseyNumber}`;
  $('play-instruction').textContent = getPlayInstruction(type);
  engine?.setupPlay({ type, label: labels[type], difficulty: 0.95 });
}

function goHome() {
  clearInterval(state.narrationTimer);
  state.drill = null;
  state.mode = 'title';
  refreshTitleSaveStrip();
  setActiveScreen('title');
  engine?.setHeroBanner(null);
  engine?.setPlayerConfig(state.player);
  engine?.setMode('title');
  audio.setCrowdTension(0.18);
}

function bindCarryStick() {
  const stick = $('carry-stick');
  const knob = $('carry-knob');
  const skillBtn = $('btn-skill-cut');
  if (!stick || !knob || !skillBtn) return;

  let activeId = null;
  const maxR = 28;

  const updateStick = (clientX, clientY) => {
    const rect = stick.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine?.setCarryInput(dx / maxR, -dy / maxR);
  };

  const resetStick = () => {
    activeId = null;
    knob.style.transform = 'translate(0, 0)';
    engine?.setCarryInput(0, 0);
  };

  stick.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    audio.unlock();
    activeId = e.pointerId;
    stick.setPointerCapture?.(e.pointerId);
    updateStick(e.clientX, e.clientY);
  });

  stick.addEventListener('pointermove', (e) => {
    if (activeId !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  });

  stick.addEventListener('pointerup', (e) => {
    if (activeId !== e.pointerId) return;
    e.stopPropagation();
    resetStick();
  });
  stick.addEventListener('pointercancel', resetStick);

  skillBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    audio.unlock();
    engine?.triggerSkillDribble();
  });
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
    if (state.mode === 'drill') {
      openCareerHub('train');
      return;
    }
    goHome();
  });

  $('btn-start-career').addEventListener('click', () => {
    audio.unlock();
    openCreator();
  });

  $('btn-continue-career').addEventListener('click', () => {
    audio.unlock();
    state.career = loadCareer();
    if (!state.career) return;
    openCareerHub('agenda');
  });

  $('btn-free-training').addEventListener('click', () => {
    audio.unlock();
    startTraining('shot');
  });

  // Creator tabs
  document.querySelectorAll('#screen-creator .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('aria-controls');
      document.querySelectorAll('#screen-creator .tab-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('#screen-creator .tab-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === targetId);
      });
    });
  });

  // Career Hub tabs
  document.querySelectorAll('#screen-career .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('aria-controls').replace('cpanel-', '');
      setCareerTab(id);
    });
  });

  // Career Agenda actions
  $('btn-rest-day').addEventListener('click', () => {
    if (!state.career) return;
    const res = restOneDay(state.career);
    saveCareer(state.career);
    renderCareerHub();
    showToast(res.message);
  });
  $('btn-go-match').addEventListener('click', () => {
    audio.unlock();
    startLeagueMatch();
  });
  $('btn-go-selecao').addEventListener('click', () => {
    audio.unlock();
    startSelecaoMatch();
  });
  $('btn-market-selecao').addEventListener('click', () => {
    audio.unlock();
    startSelecaoMatch();
  });
  $('btn-next-season').addEventListener('click', () => {
    if (!state.career) return;
    const newSeason = startNextSeason(state.career);
    saveCareer(state.career);
    renderCareerHub();
    showToast(`Temporada ${newSeason.year}: ${newSeason.divisionName}!`);
  });

  // Etapa 3: Contract negotiation & transfer/loan market
  document.querySelectorAll('[data-negotiate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.career) return;
      const res = negotiateContract(state.career, btn.dataset.negotiate, getEffectiveCareerOvr(state.career));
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

  // Coach talk buttons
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

  // Profile fields
  $('input-player-name').addEventListener('input', (e) => {
    state.player.name = e.target.value;
  });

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

  // Appearance
  buildSwatches('skin-swatches', SKIN_TONES, state.player.skinTone, (hex) => {
    state.player.skinTone = hex;
    engine?.setPlayerConfig(state.player);
  });
  buildSwatches('hair-colors', HAIR_COLORS, state.player.hairColor, (hex) => {
    state.player.hairColor = hex;
    engine?.setPlayerConfig(state.player);
  });
  document.querySelectorAll('[data-hair]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-hair]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.hairStyle = btn.dataset.hair;
      engine?.setPlayerConfig(state.player);
    });
  });

  // Kit
  document.querySelectorAll('[data-shirt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-shirt]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.player.shirtStyle = btn.dataset.shirt;
      engine?.setPlayerConfig(state.player);
      showToast(btn.dataset.shirt === 'tucked' ? 'Camisa por dentro do calção' : 'Camisa por fora do calção');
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

  buildSwatches('boot-swatches', BOOT_COLORS, state.player.bootColor, (hex) => {
    state.player.bootColor = hex;
    engine?.setPlayerConfig(state.player);
  });
  buildKitButtons();

  $('btn-creator-back').addEventListener('click', goHome);
  $('btn-go-peneira').addEventListener('click', startPeneiraMatch);
  $('btn-kickoff').addEventListener('click', kickoffMatch);

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => startTrainingPlay(btn.dataset.train));
  });
  $('btn-training-reset').addEventListener('click', () => startTrainingPlay(state.trainingType));

  $('btn-verdict-replay').addEventListener('click', startPeneiraMatch);
  $('btn-verdict-training').addEventListener('click', () => startTraining('shot'));

  // Install / Backup Modal
  $('btn-open-install').addEventListener('click', () => {
    $('modal-install').classList.remove('hidden');
    $('backup-feedback').textContent = '';
  });
  $('btn-close-install').addEventListener('click', () => $('modal-install').classList.add('hidden'));
  $('modal-install').addEventListener('click', (e) => {
    if (e.target === $('modal-install')) $('modal-install').classList.add('hidden');
  });

  $('btn-export-backup').addEventListener('click', async () => {
    const code = exportBackupCode(state.career);
    if (!code) {
      $('backup-feedback').textContent = 'Conclua e assine na Peneira para gerar um save primeiro.';
      return;
    }
    $('textarea-backup').value = code;
    try {
      await navigator.clipboard.writeText(code);
      $('backup-feedback').textContent = 'Código copiado! Guarde em local seguro.';
    } catch {
      $('backup-feedback').textContent = 'Código gerado acima. Selecione e copie.';
    }
  });

  $('btn-import-backup').addEventListener('click', () => {
    const res = importBackupCode($('textarea-backup').value);
    if (!res.ok) {
      $('backup-feedback').textContent = res.error;
      return;
    }
    state.career = ensureCareerInitialized(res.career);
    state.player = { ...state.career.player };
    refreshTitleSaveStrip();
    $('backup-feedback').textContent = `Carreira restaurada: ${state.career.player.name}!`;
    showToast('Backup importado com sucesso!');
  });

  bindCarryStick();
}

function boot() {
  configureNativeShell();
  refreshTitleSaveStrip();
  bindUI();

  try {
    engine = new Pitch3DEngine(
      $('pitch-canvas'),
      $('gesture-canvas'),
      audio,
      {
        onKickTelemetry: handleKickTelemetry,
        onPlayResult: handlePlayResult,
        onPlayStateChange: handlePlayStateChange,
        onPlayEvent: handlePlayEvent
      }
    );
    engine.setPlayerConfig(state.player);
    engine.setMode('title');
  } catch (err) {
    console.error('WebGL boot failed:', err);
    $('webgl-error').classList.remove('hidden');
  }
}

boot();
