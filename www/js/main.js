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
  evaluateGoals,
  buildScoutVerdict
} from './peneira-career.js';
import { saveCareer, loadCareer, exportBackupCode, importBackupCode } from './storage.js';
import { configureNativeShell, hapticImpact, hapticGoal } from './native-bridge.js';

const $ = (id) => document.getElementById(id);

const screens = {
  title: $('screen-title'),
  creator: $('screen-creator'),
  match: $('screen-match'),
  verdict: $('screen-verdict')
};

const state = {
  player: createDefaultPlayer(),
  savedCareer: null,
  mode: 'title', // 'title' | 'creator' | 'match' | 'training' | 'verdict'
  trainingType: 'shot',
  match: null,
  narrationTimer: null,
  toastTimer: null
};

const audio = new StadiumAudio();
let engine = null;

function showToast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function setActiveScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
  });
  $('btn-home-quick').classList.toggle('hidden', name === 'title');
  $('hud-play').classList.add('hidden');
  $('hud-play').classList.remove('training-active');
  $('training-toolbar').classList.add('hidden');
  $('play-banner').classList.add('hidden');
  $('play-retry-row').classList.add('hidden');
  $('play-telemetry').classList.add('hidden');
}

function refreshTitleSaveStrip() {
  state.savedCareer = loadCareer();
  const strip = $('saved-career-summary');
  const contBtn = $('btn-continue-career');

  if (state.savedCareer) {
    strip.classList.remove('hidden');
    contBtn.classList.remove('hidden');
    $('saved-career-name').textContent = state.savedCareer.player.name;
    const clubLabel = state.savedCareer.club?.name || 'Sem clube';
    $('saved-career-meta').textContent = `${state.savedCareer.player.position} · ${clubLabel}`;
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
  setActiveScreen('creator');
  $('input-player-name').value = state.player.name;
  $('input-jersey-number').value = String(state.player.jerseyNumber);
  renderCreatorAttributes();
  engine?.setPlayerConfig(state.player);
  engine?.setMode('creator');

  // Allow dragging anywhere in the transparent upper viewport to rotate the 3D hero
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

function startPeneiraMatch() {
  clearInterval(state.narrationTimer);
  const rawName = $('input-player-name').value.trim();
  state.player.name = rawName || 'Craque';
  const rawNum = Number($('input-jersey-number').value);
  state.player.jerseyNumber = Number.isFinite(rawNum) ? Math.max(1, Math.min(99, Math.round(rawNum))) : 10;

  const pos = POSITIONS[state.player.position] || POSITIONS.CA;
  state.match = {
    clock: 0,
    scoreHome: 0,
    scoreAway: 0,
    rating: 6.5,
    energy: 100,
    scoutInterest: 24,
    momentIndex: 0,
    sequence: pos.sequence.map((s) => ({ ...s })),
    stats: { goals: 0, assists: 0, tackles: 0, golacos: 0 },
    log: [],
    inPlay: false
  };

  state.mode = 'match';
  setActiveScreen('match');
  $('panel-briefing').classList.remove('hidden');
  $('panel-narration').classList.add('hidden');
  $('briefing-quote').textContent = pos.quote;
  $('briefing-goals').innerHTML = pos.goals
    .map((g) => `<li><span>${g.label}</span><span class="goal-status pending">0/${g.target}</span></li>`)
    .join('');

  updateMatchHud();
  engine?.setPlayerConfig(state.player);
  engine?.setMode('matchIdle');
}

function updateMatchHud() {
  const m = state.match;
  if (!m) return;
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
  audio.setCrowdTension(0.28);
  $('panel-briefing').classList.add('hidden');
  $('panel-narration').classList.remove('hidden');
  $('narration-log').innerHTML = '';
  appendLog(0, 'Apito inicial! A peneira começou sob os olhos de Seu Valdir.', true);
  resumeNarration();
}

function resumeNarration() {
  clearInterval(state.narrationTimer);
  const m = state.match;
  if (!m) return;

  if (m.momentIndex >= m.sequence.length) {
    // Advance smoothly to 90' and finish
    $('narration-status').textContent = 'Minutos finais…';
    $('btn-fast-moment').textContent = 'Encerrar Partida (90\')';
    $('btn-fast-moment').onclick = finishPeneira;
    state.narrationTimer = setInterval(() => {
      if (m.clock >= 90) {
        clearInterval(state.narrationTimer);
        finishPeneira();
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

function getPlayInstruction(type) {
  if (type === 'pass') return 'Deslize fazendo a curva até o alvo azul do companheiro';
  if (type === 'tackle') return 'Quando o anel ficar DOURADO, deslize rápido para dar o bote!';
  if (type === 'freekick') return 'Desenhe um arco por fora ou por cima da barreira!';
  if (type === 'penalty') return 'Escolha o canto e deslize na direção do gol';
  return 'Deslize para o gol e curve o traço para enganar o goleiro';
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
    freekick: 'FALTA',
    penalty: 'PÊNALTI',
    pass: 'PASSE',
    tackle: 'DESARME 1x1'
  };
  $('play-type-badge').textContent = typeLabels[moment.type] || 'LANCE';
  $('play-context-text').textContent = `Peneira · ${moment.minute}'`;
  $('play-instruction').textContent = getPlayInstruction(moment.type);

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

  if (res.variant === 'golaco' || res.variant === 'success') {
    hapticGoal();
  } else {
    hapticImpact('heavy');
  }

  if (state.mode === 'training') {
    $('play-retry-row').classList.remove('hidden');
    $('btn-play-continue').textContent = 'Novo Lance';
    $('btn-play-continue').onclick = () => startTrainingPlay(state.trainingType);
    return;
  }

  const m = state.match;
  if (!m) return;
  m.momentIndex += 1;
  m.rating = Math.max(4.5, Math.min(10, m.rating + res.ratingDelta));
  m.scoutInterest = Math.max(5, Math.min(100, m.scoutInterest + res.scoutDelta));
  m.energy = Math.max(18, Math.min(100, m.energy + res.energyDelta));

  if (res.outcome === 'goal' || res.outcome === 'golaco') {
    m.stats.goals += 1;
    m.scoreHome += 1;
    if (res.outcome === 'golaco') m.stats.golacos += 1;
  } else if (res.outcome === 'assist') {
    m.stats.assists += 1;
    if (Math.random() < 0.72) m.scoreHome += 1;
  } else if (res.outcome === 'tackle') {
    m.stats.tackles += 1;
  } else if (res.outcome === 'dribbled' || res.outcome === 'foul') {
    if (Math.random() < 0.35) m.scoreAway += 1;
  }

  updateMatchHud();
  appendLog(m.clock, `${res.title} — ${res.subtitle}`, true);

  $('play-retry-row').classList.remove('hidden');
  $('btn-play-continue').textContent = m.momentIndex >= m.sequence.length ? 'Ver Relatório do Olheiro' : 'Continuar Partida';
  $('btn-play-continue').onclick = () => {
    $('hud-play').classList.add('hidden');
    $('play-banner').classList.add('hidden');
    $('play-retry-row').classList.add('hidden');
    $('play-telemetry').classList.add('hidden');
    if (m.momentIndex >= m.sequence.length) {
      finishPeneira();
    } else {
      $('panel-narration').classList.remove('hidden');
      engine?.setMode('matchIdle');
      audio.setCrowdTension(0.28);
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
      const careerData = {
        player: { ...state.player },
        club: { ...offer, name: chosenName },
        stage: 'base-sub20',
        peneiraStats: { ...m.stats, rating: Number(m.rating.toFixed(1)), scoutInterest: Math.round(m.scoutInterest) },
        energy: 100,
        day: 1
      };
      saveCareer(careerData);
      refreshTitleSaveStrip();
      offersList.querySelectorAll('.offer-sign-btn').forEach((b) => {
        b.classList.remove('signed');
        b.textContent = 'Assinar';
      });
      btn.classList.add('signed');
      btn.textContent = 'Assinado!';
      hapticGoal();
      showToast(`Carreira salva! Você assinou com ${chosenName}.`);
    });
    offersList.appendChild(row);
  });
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
  engine?.setPlayerConfig(state.player);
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
    tackle: 'TREINO · DESARME'
  };
  $('play-type-badge').textContent = labels[type] || 'TREINO';
  $('play-context-text').textContent = `${state.player.position} #${state.player.jerseyNumber}`;
  $('play-instruction').textContent = getPlayInstruction(type);
  engine?.setupPlay({ type, label: labels[type] });
}

function goHome() {
  clearInterval(state.narrationTimer);
  state.mode = 'title';
  refreshTitleSaveStrip();
  setActiveScreen('title');
  engine?.setPlayerConfig(state.player);
  engine?.setMode('title');
  audio.setCrowdTension(0.18);
}

function bindUI() {
  // Audio toggle
  $('btn-sound-toggle').addEventListener('click', () => {
    audio.unlock();
    const next = !audio.enabled;
    audio.setEnabled(next);
    $('icon-sound-on').classList.toggle('hidden', !next);
    $('icon-sound-off').classList.toggle('hidden', next);
    $('btn-sound-toggle').setAttribute('aria-pressed', String(next));
  });

  $('btn-home-quick').addEventListener('click', goHome);
  $('btn-start-career').addEventListener('click', () => {
    audio.unlock();
    openCreator();
  });

  $('btn-continue-career').addEventListener('click', () => {
    const saved = loadCareer();
    if (!saved) return;
    state.player = { ...saved.player };
    showToast(`Bem-vindo de volta, ${saved.player.name}! (${saved.club?.name || 'Base'})`);
    startTraining('shot');
  });

  $('btn-free-training').addEventListener('click', () => {
    audio.unlock();
    startTraining('shot');
  });

  // Creator tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('aria-controls');
      document.querySelectorAll('.tab-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === targetId);
      });
    });
  });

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

  // Kit & Shirt tucked vs untucked!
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

  // Training controls
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => startTrainingPlay(btn.dataset.train));
  });
  $('btn-training-reset').addEventListener('click', () => startTrainingPlay(state.trainingType));

  // Verdict actions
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
    const code = exportBackupCode();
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
    state.player = { ...res.career.player };
    refreshTitleSaveStrip();
    $('backup-feedback').textContent = `Carreira restaurada: ${res.career.player.name}!`;
    showToast('Backup importado com sucesso!');
  });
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
        onPlayResult: handlePlayResult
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
