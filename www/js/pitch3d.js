import * as THREE from '../vendor/three.module.min.js';
import {
  buildPlayerModel,
  buildScoutModel,
  animatePlayerPose,
  animateGoalkeeperDive
} from './player-model.js';
import { getKitPreset, POSITIONS } from './peneira-career.js';
import { buildLifestyleDiorama } from './lifestyle-3d.js';

const GOAL_WIDTH = 7.32;
const GOAL_HEIGHT = 2.44;
const GOAL_DEPTH = 2.15;
const GOAL_Z = -18;
const BALL_RADIUS = 0.22;
const GRAVITY = 10.6;
const AIR_DRAG = 0.16;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function pointToSegmentDistSq(p, a, b) {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-6) {
    const dx = p.x - a.x;
    const dy = p.y - a.y;
    const dz = p.z - a.z;
    return dx * dx + dy * dy + dz * dz;
  }
  const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / lenSq, 0, 1);
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  const cz = a.z + abz * t;
  return (p.x - cx) ** 2 + (p.y - cy) ** 2 + (p.z - cz) ** 2;
}

function drawPitchLines(ctx, size, lineColor = 'rgba(255,255,255,0.94)', lw = 9) {
  const toX = (wx) => size * 0.5 + (wx / 54) * size;
  const toY = (wz) => ((wz + 32) / 56) * size;
  const pxPerMeter = size / 54;

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = lw;
  ctx.strokeRect(toX(-23), toY(-18), 46 * pxPerMeter, 40 * (size / 56));
  ctx.strokeRect(toX(-20.16), toY(-18), 40.32 * pxPerMeter, 16.5 * (size / 56));
  ctx.strokeRect(toX(-9.16), toY(-18), 18.32 * pxPerMeter, 5.5 * (size / 56));

  ctx.beginPath();
  ctx.arc(toX(-23), toY(-18), 1.4 * pxPerMeter, 0, Math.PI * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(23), toY(-18), 1.4 * pxPerMeter, Math.PI * 0.5, Math.PI);
  ctx.stroke();

  ctx.fillStyle = lineColor;
  ctx.beginPath();
  ctx.arc(toX(0), toY(-7), 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(toX(0), toY(-7), 9.15 * pxPerMeter, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
}

function createVenuePitchTextures(venueId) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (venueId === 'street') {
    // Weathered urban Brazilian asphalt + painted court lines
    ctx.fillStyle = '#3b4048';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 38000; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const lum = 48 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgba(${lum},${lum + 2},${lum + 6},0.22)`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Subtle cracks / asphalt wear patches
    ctx.strokeStyle = 'rgba(20,24,28,0.45)';
    ctx.lineWidth = 2;
    for (let c = 0; c < 12; c += 1) {
      let px = Math.random() * size;
      let py = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let k = 0; k < 5; k += 1) {
        px += (Math.random() - 0.5) * 80;
        py += (Math.random() - 0.5) * 80;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Sidewalk curbs
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 128, size);
    ctx.fillRect(size - 128, 0, 128, size);
    drawPitchLines(ctx, size, 'rgba(250,204,21,0.72)', 7);
  } else if (venueId === 'terrao') {
    // Red-ochre beaten earth (Terrão São Jorge) with chalk lime lines
    ctx.fillStyle = '#9e562f';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 40000; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = Math.random();
      ctx.fillStyle = r > 0.55 ? 'rgba(205,126,72,0.18)' : r > 0.2 ? 'rgba(92,45,22,0.18)' : 'rgba(130,115,65,0.12)';
      ctx.fillRect(x, y, 3, 3);
    }
    // Dry grass edge patches
    [[60, 220, 95], [960, 280, 105], [70, 740, 110], [950, 780, 90]].forEach(([x, y, rad]) => {
      const g = ctx.createRadialGradient(x, y, 12, x, y, rad);
      g.addColorStop(0, 'rgba(90,115,48,0.42)');
      g.addColorStop(1, 'rgba(90,115,48,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    });
    drawPitchLines(ctx, size, 'rgba(248,244,232,0.68)', 8);
  } else if (venueId === 'academy') {
    // Bright afternoon Sub-20 CT turf
    ctx.fillStyle = '#2d7a24';
    ctx.fillRect(0, 0, size, size);
    const rows = 18;
    const rowH = size / rows;
    for (let i = 0; i < rows; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#3a912c' : '#2d7a24';
      ctx.fillRect(0, i * rowH, size, rowH);
    }
    for (let i = 0; i < 32000; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(180,240,110,0.09)' : 'rgba(20,60,16,0.10)';
      ctx.fillRect(x, y, 2, 4);
    }
    drawPitchLines(ctx, size, 'rgba(255,255,255,0.92)', 7);
  } else {
    // EA FC27 Next-Gen Broadcast Stadium: deep emerald-olive mowed turf!
    ctx.fillStyle = '#1f491b';
    ctx.fillRect(0, 0, size, size);
    const rows = 18;
    const rowH = size / rows;
    for (let i = 0; i < rows; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#285922' : '#1f491b';
      ctx.fillRect(0, i * rowH, size, rowH);
    }
    const cols = 10;
    const colW = size / cols;
    for (let j = 0; j < cols; j += 1) {
      ctx.fillStyle = j % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(j * colW, 0, colW, size);
    }
    for (let i = 0; i < 36000; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const s = Math.random();
      ctx.fillStyle = s > 0.6 ? 'rgba(140,210,110,0.08)' : s > 0.25 ? 'rgba(12,35,10,0.14)' : 'rgba(210,235,180,0.05)';
      ctx.fillRect(x, y, 2, 4);
    }
    // Subtle goalmouth wear
    const g = ctx.createRadialGradient(size * 0.5, ((-17.3 + 32) / 56) * size, 6, size * 0.5, ((-17.3 + 32) / 56) * size, 60);
    g.addColorStop(0, 'rgba(90,74,42,0.22)');
    g.addColorStop(1, 'rgba(90,74,42,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(size * 0.5, ((-17.3 + 32) / 56) * size, 60, 0, Math.PI * 2);
    ctx.fill();
    drawPitchLines(ctx, size, 'rgba(248,250,252,0.95)', 7);
  }

  const colorTex = new THREE.CanvasTexture(canvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = 8;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 32000; i += 1) {
    const lum = 88 + Math.floor(Math.random() * 94);
    bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 3);
  }
  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(3, 3);
  return { colorTex, bumpTex };
}

function createSkyTexture(venueId) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);

  if (venueId === 'stadium') {
    // EA FC27 dramatic twilight floodlit arena sky
    g.addColorStop(0.0, '#091124');
    g.addColorStop(0.42, '#132a4a');
    g.addColorStop(0.75, '#1d3f6b');
    g.addColorStop(1.0, '#38bdf8');
  } else if (venueId === 'terrao') {
    // Warm golden-hour Brazilian dusk
    g.addColorStop(0.0, '#1e3a8a');
    g.addColorStop(0.42, '#f97316');
    g.addColorStop(0.76, '#fbbf24');
    g.addColorStop(1.0, '#fef3c7');
  } else {
    // Crisp bright afternoon sky
    g.addColorStop(0.0, '#1d4ed8');
    g.addColorStop(0.48, '#60a5fa');
    g.addColorStop(0.82, '#dbeafe');
    g.addColorStop(1.0, '#eff6ff');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = venueId === 'stadium' ? 'rgba(186,230,253,0.08)' : 'rgba(255,255,255,0.28)';
  [[90, 88, 65, 16], [240, 74, 88, 18], [410, 96, 72, 14]].forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 256);
  const panels = [
    { x: 64, y: 58 }, { x: 192, y: 58 }, { x: 320, y: 58 }, { x: 448, y: 58 },
    { x: 0, y: 128 }, { x: 128, y: 128 }, { x: 256, y: 128 }, { x: 384, y: 128 }, { x: 512, y: 128 },
    { x: 64, y: 198 }, { x: 192, y: 198 }, { x: 320, y: 198 }, { x: 448, y: 198 }
  ];
  ctx.strokeStyle = 'rgba(15,23,42,0.34)';
  ctx.lineWidth = 2.5;
  panels.forEach(({ x, y }) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
      ctx.lineTo(x + Math.cos(a) * 56, y + Math.sin(a) * 56);
    }
    ctx.stroke();
  });
  panels.forEach(({ x, y }) => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * 25;
      const py = y + Math.sin(a) * 25;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a3e635';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createNetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.lineWidth = 3.5;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2.2);
  return tex;
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(6,16,8,0.62)');
  g.addColorStop(0.55, 'rgba(6,16,8,0.24)');
  g.addColorStop(1, 'rgba(6,16,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createBannerTexture(text, bg, stripe, fg) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 114, 1024, 14);
  ctx.fillRect(0, 14, 24, 100);
  ctx.fillRect(1000, 14, 24, 100);

  ctx.fillStyle = fg;
  ctx.font = '900 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.strokeText(text, 512, 66, 920);
  ctx.fillText(text, 512, 66, 920);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFlagTexture(variant) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (variant === 0) {
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(128, 18); ctx.lineTo(234, 80); ctx.lineTo(128, 142); ctx.lineTo(22, 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(128, 80, 34, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#0f172a';
      ctx.fillRect(0, i * 27, 256, 28);
    }
  } else if (variant === 2) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(256, 0); ctx.lineTo(0, 160); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 54);
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(0, 54, 256, 52);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 106, 256, 54);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAdBoardTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 96;
  const ctx = c.getContext('2d');
  // Sleek EA FC27 dark carbon + electric lime + gold LED boards
  const items = [
    { bg: '#0b1220', accent: '#a3e635', fg: '#ffffff', text: 'GINGASWIPE FC' },
    { bg: '#111827', accent: '#facc15', fg: '#a3e635', text: 'SCORE · HERO' },
    { bg: '#0b1220', accent: '#38bdf8', fg: '#ffffff', text: 'NEXT GEN 3D' },
    { bg: '#111827', accent: '#a3e635', fg: '#facc15', text: 'FUTEBOL ARTE' }
  ];
  const segW = 256;
  items.forEach((it, idx) => {
    const x0 = idx * segW;
    ctx.fillStyle = it.bg;
    ctx.fillRect(x0, 0, segW, 96);
    ctx.fillStyle = it.accent;
    ctx.fillRect(x0, 0, segW, 7);
    ctx.fillRect(x0, 89, segW, 7);
    ctx.fillRect(x0 + 8, 16, 6, 64);
    ctx.fillStyle = it.fg;
    ctx.font = 'italic 900 24px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.text, x0 + segW * 0.52, 50);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createFenceTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(203,213,225,0.45)';
  ctx.lineWidth = 2;
  for (let i = -128; i < 256; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + 128, 0); ctx.lineTo(i, 128); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 2);
  return tex;
}

export class Pitch3DEngine {
  constructor(canvas, gestureCanvas, audio, callbacks = {}) {
    this.canvas = canvas;
    this.gestureCanvas = gestureCanvas;
    this.gCtx = gestureCanvas.getContext('2d');
    this.audio = audio;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1522');
    this.scene.fog = new THREE.Fog('#0c1522', 68, 180);

    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 240);
    this.camera.position.set(0, 7.6, 12.2);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    // Scene roots for clean switching between Football Venues & 3D House Diorama
    this.pitchRootGroup = new THREE.Group();
    this.houseRootGroup = new THREE.Group();
    this.houseRootGroup.visible = false;
    this.scene.add(this.pitchRootGroup, this.houseRootGroup);

    this.venueId = 'stadium';
    this.venueTexCache = new Map();
    this.skyTexCache = new Map();

    this.mode = 'title'; // 'title' | 'creator' | 'matchIdle' | 'play' | 'house'
    this.playState = 'aiming'; // 'aiming' | 'flight' | 'rebound' | 'ready' | 'resolved'
    this.currentPlay = null;
    this.playerConfig = null;
    this.matchEnergy = 100;

    this.time = 0;
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.shakeAmount = 0;

    this.camPosGoal = new THREE.Vector3(0, 7.6, 12.2);
    this.camLookGoal = new THREE.Vector3(0, 0.4, -14);
    this.camLookCurrent = new THREE.Vector3(0, 0.4, -14);

    // 360 rotations
    this.creatorYaw = Math.PI - 0.32;
    this.houseYaw = -0.35;
    this.houseDiorama = null;
    this.isDraggingRotate = false;
    this.lastDragX = 0;

    // Input state
    this.isDrawing = false;
    this.swipePoints = [];
    this.lastLiveMetrics = null;

    // Ball physics
    this.ballPos = new THREE.Vector3(0, BALL_RADIUS, -2);
    this.ballVel = new THREE.Vector3();
    this.ballOmega = new THREE.Vector3();
    this.magnusCoeff = 0.048;
    this.ballCurved = 0;
    this.ballTrailPts = [];

    // Crowd / animation
    this.crowdData = [];
    this.crowdExcitement = 0.28;
    this.flags = [];
    this.cornerFlags = [];
    this._dummy = new THREE.Object3D();
    this.netWave = { active: false, time: 0, point: new THREE.Vector3(0, 1.2, GOAL_Z - GOAL_DEPTH) };

    // Entities & Score! Hero chain tracking
    this.hero = null;
    this.controlledActor = null;
    this.lastKickerActor = null;
    this.previousPasserActor = null;
    this.passTargetActor = null;
    this.teamActors = [];
    this.teammates = [];
    this.opponents = [];
    this.gkState = { active: false, startX: 0, targetX: 0, targetY: 1.0, delay: 0.1, elapsed: 0, duration: 0.65, diveDirX: 0, heightFactor: 0.4, deflected: false };
    this.tackleWindow = { progress: 0, triggered: false, attackerStartX: 0, attackerStartZ: -12 };

    this.chainPasses = 0;
    this.activeKickKind = 'shot';
    this.kickAnimKind = 'kick';
    this.kickAnimTimer = 0;
    this.nextShotAirborne = null; // null | 'volley' | 'header'
    this.reboundCount = 0;
    this.reboundInfo = { active: false, source: 'gk', gkRecoverTimer: 0, label: '', elapsed: 0 };
    this.playClock = 0;
    this.postHitOnce = false;
    this.goalTriggered = false;
    this.heroTouchedInPlay = false;

    this.passTarget = new THREE.Vector3();
    this.particles = [];
    this.teamRings = [];
    this.teamArrows = [];

    // Raycast helpers
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._goalPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -GOAL_Z);
    this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BALL_RADIUS);
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._tmpC = new THREE.Vector3();

    this.buildLights();
    this.buildHouseEnvironment();
    this.buildStadiumAndVenues();
    this.buildGoalAndNet();
    this.buildBall();
    this.buildHelpers();
    this.setVenue('stadium');
    this.bindEvents();
    this.resize();

    this.rafId = 0;
    this.lastFrame = performance.now();
    this.loop = this.loop.bind(this);
    this.rafId = requestAnimationFrame(this.loop);
  }

  buildLights() {
    this.hemiLight = new THREE.HemisphereLight('#dbeafe', '#1e3a20', 0.95);
    this.pitchRootGroup.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fffbeb', 2.15);
    this.sunLight.position.set(22, 36, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 95;
    this.sunLight.shadow.camera.left = -24;
    this.sunLight.shadow.camera.right = 24;
    this.sunLight.shadow.camera.top = 26;
    this.sunLight.shadow.camera.bottom = -26;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.025;
    this.pitchRootGroup.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.95);
    this.rimLight.position.set(-18, 16, -28);
    this.pitchRootGroup.add(this.rimLight);

    this.fillLight = new THREE.DirectionalLight('#f8fafc', 0.42);
    this.fillLight.position.set(-14, 12, 16);
    this.pitchRootGroup.add(this.fillLight);
  }

  buildHouseEnvironment() {
    // Dedicated soft architectural lighting for 3D House & Garage showroom
    const hHemi = new THREE.HemisphereLight('#f8fafc', '#1e293b', 1.25);
    const hKey = new THREE.DirectionalLight('#fffbeb', 1.85);
    hKey.position.set(10, 16, 12);
    hKey.castShadow = true;
    hKey.shadow.mapSize.set(1024, 1024);
    const hRim = new THREE.DirectionalLight('#38bdf8', 0.65);
    hRim.position.set(-10, 8, -10);
    this.houseRootGroup.add(hHemi, hKey, hRim);
  }

  setHouseDiorama(lifestyle, trophyCount = 0) {
    if (this.houseDiorama) {
      this.houseRootGroup.remove(this.houseDiorama);
      this.houseDiorama.userData.dispose?.();
      this.houseDiorama = null;
    }
    this.houseDiorama = buildLifestyleDiorama(lifestyle, trophyCount);
    this.houseDiorama.rotation.y = this.houseYaw;
    this.houseRootGroup.add(this.houseDiorama);
  }

  buildStadiumAndVenues() {
    this.skyMat = new THREE.MeshBasicMaterial({ map: this.getSkyTexture('stadium'), side: THREE.BackSide, fog: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 16), this.skyMat);
    this.pitchRootGroup.add(sky);

    const initTex = this.getVenueTextures('stadium');
    this.pitchMat = new THREE.MeshStandardMaterial({
      map: initTex.colorTex,
      bumpMap: initTex.bumpTex,
      bumpScale: 0.025,
      roughness: 0.84,
      metalness: 0.04
    });
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(54, 56), this.pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(0, 0, -4);
    pitch.receiveShadow = true;
    this.pitchRootGroup.add(pitch);

    this.apronMat = new THREE.MeshStandardMaterial({ color: '#143018', roughness: 0.94 });
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), this.apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.03;
    this.pitchRootGroup.add(apron);

    // === Venue Groups ===
    this.standsGroup = new THREE.Group();
    this.pitchRootGroup.add(this.standsGroup);
    this.buildFC27StandsAndCrowd();

    this.terraoGroup = new THREE.Group();
    this.terraoGroup.visible = false;
    this.pitchRootGroup.add(this.terraoGroup);
    this.buildTerraoScenery();

    this.streetGroup = new THREE.Group();
    this.streetGroup.visible = false;
    this.pitchRootGroup.add(this.streetGroup);
    this.buildStreetScenery();

    // Scout Seu Valdir (visible on terrao, academy, stadium)
    this.scout = buildScoutModel();
    this.scout.position.set(11.8, 0, -9.2);
    this.scout.rotation.y = -Math.PI * 0.58;
    this.pitchRootGroup.add(this.scout);
  }

  buildFC27StandsAndCrowd() {
    // Dark slate/carbon arena surround + LED perimeter boards (EA FC27 vibe)
    const surround = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 5.2),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72 })
    );
    surround.rotation.x = -Math.PI / 2;
    surround.position.set(0, -0.014, GOAL_Z - 2.6);
    this.standsGroup.add(surround);

    const adTex = createAdBoardTexture();
    const adMat = new THREE.MeshStandardMaterial({ map: adTex, emissive: '#0b1220', emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.2 });
    const backAd = new THREE.Mesh(new THREE.BoxGeometry(48, 1.04, 0.35), adMat);
    backAd.position.set(0, 0.52, GOAL_Z - 4.4);
    this.standsGroup.add(backAd);
    [-25.5, 25.5].forEach((sx) => {
      const sideAd = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.04, 36), adMat);
      sideAd.position.set(sx, 0.52, -4.0);
      this.standsGroup.add(sideAd);
    });

    // Multi-tier dark charcoal stands
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
    const stairMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 });
    const parapetMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#0b1220', roughness: 0.5, metalness: 0.4 });

    const tierCount = 10;
    const stepH = 0.62;
    const stepD = 0.88;
    const backWidth = 60;
    const backBaseZ = GOAL_Z - 6.4;

    const backParapet = new THREE.Mesh(new THREE.BoxGeometry(backWidth, 1.4, 0.45), parapetMat);
    backParapet.position.set(0, 0.7, backBaseZ + 0.5);
    this.standsGroup.add(backParapet);

    for (let r = 0; r < tierCount; r += 1) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(backWidth, stepH, stepD), concreteMat);
      tier.position.set(0, 1.0 + r * stepH, backBaseZ - r * stepD);
      this.standsGroup.add(tier);
    }

    [-18, -6, 6, 18].forEach((ax) => {
      for (let r = 0; r < tierCount; r += 1) {
        const stair = new THREE.Mesh(new THREE.BoxGeometry(1.15, stepH + 0.04, stepD + 0.05), stairMat);
        stair.position.set(ax, 1.02 + r * stepH, backBaseZ - r * stepD + 0.02);
        this.standsGroup.add(stair);
      }
    });

    const backRoof = new THREE.Mesh(new THREE.BoxGeometry(backWidth + 4, 0.45, 11.5), roofMat);
    backRoof.position.set(0, 1.0 + tierCount * stepH + 4.4, backBaseZ - 4.2);
    backRoof.rotation.x = 0.08;
    this.standsGroup.add(backRoof);

    // Side stands
    [-1, 1].forEach((side) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 38), parapetMat);
      p.position.set(side * 27.6, 0.7, -5.0);
      this.standsGroup.add(p);
      for (let r = 0; r < 8; r += 1) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(stepD, stepH, 38), concreteMat);
        t.position.set(side * (28.4 + r * stepD), 1.0 + r * stepH, -5.0);
        this.standsGroup.add(t);
      }
    });

    // Centered Hero Banner directly ABOVE the goal crossbar so portrait 390px ALWAYS frames it!
    const banners = [
      { text: 'GINGASWIPE FC', bg: '#0b1220', st: '#a3e635', fg: '#ffffff', x: -13.5, y: 1.85, z: backBaseZ + 0.85, w: 9.2 },
      { text: 'GOOOOL!', bg: '#0f172a', st: '#a3e635', fg: '#facc15', x: 0, y: 2.95, z: backBaseZ + 0.85, w: 10.6 },
      { text: 'NOITES DE GLÓRIA', bg: '#0b1220', st: '#38bdf8', fg: '#ffffff', x: 13.5, y: 1.85, z: backBaseZ + 0.85, w: 9.2 }
    ];
    banners.forEach((b, idx) => {
      const tex = createBannerTexture(b.text, b.bg, b.st, b.fg);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(b.w, 1.2),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide })
      );
      mesh.position.set(b.x, b.y, b.z);
      this.standsGroup.add(mesh);
      if (idx === 1) {
        this.heroBannerMesh = mesh;
        this.heroBannerDefault = { text: b.text, bg: b.bg, st: b.st, fg: b.fg };
        this.heroBannerDefaultMap = tex;
      }
    });

    // Realistic stadium crowd (InstancedMesh)
    const spots = [];
    for (let r = 0; r < tierCount; r += 1) {
      const z = backBaseZ - r * stepD;
      const y = 1.0 + stepH * 0.5 + r * stepH;
      for (let x = -27.5; x <= 27.5; x += 0.82) {
        if ([-18, -6, 6, 18].some((ax) => Math.abs(x - ax) < 0.85)) continue;
        if (Math.random() < 0.14) continue;
        spots.push({ x: x + (Math.random() - 0.5) * 0.28, y, z: z + (Math.random() - 0.5) * 0.22, rotY: Math.random() * 0.35 - 0.175 });
      }
    }
    const total = spots.length;
    this.crowdTorsos = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.18, 0.36, 4, 6), new THREE.MeshStandardMaterial({ roughness: 0.78 }), total);
    this.crowdHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 7, 6), new THREE.MeshStandardMaterial({ roughness: 0.68 }), total);
    this.crowdArms = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.048, 0.28, 3, 5), new THREE.MeshStandardMaterial({ roughness: 0.76 }), total * 2);

    const shirts = ['#e2e8f0', '#1e293b', '#dc2626', '#1d4ed8', '#0f172a', '#facc15', '#15803d', '#334155', '#475569'];
    const skins = ['#f2c9a8', '#dfa97f', '#be7d52', '#8e5531', '#59331d'];
    const cTmp = new THREE.Color();
    this.crowdData = spots.map((s, i) => {
      cTmp.set(shirts[Math.floor(Math.random() * shirts.length)]);
      this.crowdTorsos.setColorAt(i, cTmp);
      this.crowdArms.setColorAt(i * 2, cTmp);
      this.crowdArms.setColorAt(i * 2 + 1, cTmp);
      cTmp.set(skins[Math.floor(Math.random() * skins.length)]);
      this.crowdHeads.setColorAt(i, cTmp);
      return { ...s, scaleH: 0.88 + Math.random() * 0.24, phase: Math.random() * Math.PI * 2, cheer: Math.random() < 0.34 ? 1 : 0 };
    });
    this.crowdTorsos.instanceColor.needsUpdate = true;
    this.crowdHeads.instanceColor.needsUpdate = true;
    this.crowdArms.instanceColor.needsUpdate = true;
    this.standsGroup.add(this.crowdTorsos, this.crowdHeads, this.crowdArms);

    // Waving stadium flags
    const flagPoleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.5, roughness: 0.4 });
    [[-19, 3], [-11, 5], [-4, 7], [5, 6], [12, 3], [19, 5]].forEach(([fx, row], idx) => {
      const fz = backBaseZ - row * stepD + 0.2;
      const fy = 1.15 + row * stepH;
      const group = new THREE.Group();
      group.position.set(fx, fy, fz);
      group.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.16;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 4.0, 6), flagPoleMat);
      pole.position.y = 2.0;
      const clothGeo = new THREE.PlaneGeometry(2.05, 1.25, 8, 3);
      clothGeo.translate(1.025, 0, 0);
      const cloth = new THREE.Mesh(clothGeo, new THREE.MeshStandardMaterial({ map: createFlagTexture(idx % 4), side: THREE.DoubleSide, roughness: 0.65 }));
      cloth.position.y = 3.4;
      cloth.userData.base = new Float32Array(clothGeo.attributes.position.array);
      cloth.userData.phase = Math.random() * Math.PI * 2;
      cloth.userData.baseRotZ = group.rotation.z;
      group.add(pole, cloth);
      this.standsGroup.add(group);
      this.flags.push({ group, cloth });
    });

    // Floodlight towers
    const towerMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    [[-24, GOAL_Z - 7], [24, GOAL_Z - 7], [-29, 4], [29, 4]].forEach(([x, z]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 20, 8), towerMat);
      pole.position.set(x, 10, z);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.8, 0.5), lampMat);
      bank.position.set(x, 19.6, z);
      bank.lookAt(0, 0, -8);
      this.standsGroup.add(pole, bank);
    });

    // Corner flags
    const poleC = new THREE.MeshStandardMaterial({ color: '#a3e635', roughness: 0.35 });
    const flagC = new THREE.MeshStandardMaterial({ color: '#ef4444', side: THREE.DoubleSide });
    [[-23, -18], [23, -18]].forEach(([cx, cz], i) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), poleC);
      p.position.set(cx, 0.75, cz);
      const geo = new THREE.PlaneGeometry(0.55, 0.36, 4, 2);
      geo.translate(0.275, 0, 0);
      const f = new THREE.Mesh(geo, flagC);
      f.position.set(cx, 1.3, cz);
      f.userData.base = new Float32Array(geo.attributes.position.array);
      f.userData.phase = i * 1.9;
      this.standsGroup.add(p, f);
      this.cornerFlags.push(f);
    });
  }

  buildTerraoScenery() {
    const fenceMat = new THREE.MeshBasicMaterial({ map: createFenceTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const postMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.5, roughness: 0.6 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4a26', roughness: 0.88 });
    const brickMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.9 });

    // Chain-link alambrado behind goal
    const backFence = new THREE.Mesh(new THREE.PlaneGeometry(46, 3.8), fenceMat);
    backFence.position.set(0, 1.9, GOAL_Z - 3.6);
    this.terraoGroup.add(backFence);

    for (let x = -22; x <= 22; x += 4.4) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 4.0, 6), postMat);
      post.position.set(x, 2.0, GOAL_Z - 3.6);
      this.terraoGroup.add(post);
    }

    // Wooden bleachers behind fence
    for (let r = 0; r < 3; r += 1) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(28, 0.45, 0.85), woodMat);
      bench.position.set(0, 0.55 + r * 0.65, GOAL_Z - 6.2 - r * 1.0);
      this.terraoGroup.add(bench);
    }

    // Side community wall & banners
    const bannerTex = createBannerTexture('TERRÃO SÃO JORGE', '#15803d', '#facc15', '#ffffff');
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.15), new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide }));
    banner.position.set(0, 2.8, GOAL_Z - 4.2);
    this.terraoGroup.add(banner);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 38), brickMat);
    wall.position.set(-22.8, 1.2, -4);
    const wallR = wall.clone();
    wallR.position.x = 22.8;
    this.terraoGroup.add(wall, wallR);

    // Distant neighborhood trees
    const treeMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.85 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 });
    [[-16, GOAL_Z - 11], [-9, GOAL_Z - 12], [10, GOAL_Z - 11], [17, GOAL_Z - 12]].forEach(([tx, tz]) => {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.6, 6), trunkMat);
      tr.position.set(tx, 1.3, tz);
      const top = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), treeMat);
      top.position.set(tx, 3.6, tz);
      this.terraoGroup.add(tr, top);
    });
  }

  buildStreetScenery() {
    // Colorful Brazilian 2-story "sobrados", brick mural wall, sidewalks & street poles!
    const housePalette = ['#f97316', '#0ea5e9', '#eab308', '#ec4899', '#22c55e', '#f8fafc', '#fb7185'];
    const winMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.88 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88 });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55 });

    [-16.5, 16.5].forEach((sx) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(8, 0.22, 46), sidewalkMat);
      sw.position.set(sx, 0.11, -4);
      this.streetGroup.add(sw);
    });

    // Back wall with vibrant street football mural
    const muralTex = createBannerTexture('RUA DA VILA ESPERANÇA', '#1d4ed8', '#facc15', '#ffffff');
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(36, 3.2, 0.5),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.9 })
    );
    backWall.position.set(0, 1.6, GOAL_Z - 3.6);
    const mural = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 1.8),
      new THREE.MeshStandardMaterial({ map: muralTex, side: THREE.DoubleSide })
    );
    mural.position.set(0, 2.0, GOAL_Z - 3.3);
    this.streetGroup.add(backWall, mural);

    // Row of 2-story sobrados behind the mural and along sidewalks
    for (let i = 0; i < 6; i += 1) {
      const bx = -18 + i * 7.2;
      const bh = 5.4 + (i % 2) * 1.4;
      const house = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, bh, 5.5),
        new THREE.MeshStandardMaterial({ color: housePalette[i % housePalette.length], roughness: 0.82 })
      );
      house.position.set(bx, bh * 0.5, GOAL_Z - 7.8);
      house.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 6.0), roofMat);
      roof.position.set(bx, bh + 0.15, GOAL_Z - 7.8);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.95), winMat);
      win.position.set(bx - 1.2, 3.6, GOAL_Z - 5.02);
      const win2 = win.clone();
      win2.position.x = bx + 1.2;
      this.streetGroup.add(house, roof, win, win2);
    }

    // Side houses framing the street corridor
    [-1, 1].forEach((side) => {
      for (let z = -15; z <= 5; z += 7.5) {
        const bh = 4.6 + (Math.abs(z) % 3);
        const h = new THREE.Mesh(
          new THREE.BoxGeometry(4.8, bh, 6.4),
          new THREE.MeshStandardMaterial({ color: housePalette[Math.abs(Math.round(z)) % housePalette.length], roughness: 0.85 })
        );
        h.position.set(side * 16.5, bh * 0.5, z);
        this.streetGroup.add(h);
      }
      // Streetlights
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7.2, 6), poleMat);
      pole.position.set(side * 12.6, 3.6, -9);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.35), winMat);
      lamp.position.set(side * 12.2, 7.2, -9);
      this.streetGroup.add(pole, lamp);
    });
  }

  getVenueTextures(venueId) {
    if (!this.venueTexCache.has(venueId)) {
      this.venueTexCache.set(venueId, createVenuePitchTextures(venueId));
    }
    return this.venueTexCache.get(venueId);
  }

  getSkyTexture(venueId) {
    if (!this.skyTexCache.has(venueId)) {
      this.skyTexCache.set(venueId, createSkyTexture(venueId));
    }
    return this.skyTexCache.get(venueId);
  }

  setVenue(venueId) {
    const v = ['street', 'terrao', 'academy', 'stadium'].includes(venueId) ? venueId : 'stadium';
    this.venueId = v;

    const tex = this.getVenueTextures(v);
    this.pitchMat.map = tex.colorTex;
    this.pitchMat.bumpMap = tex.bumpTex;
    this.pitchMat.roughness = v === 'street' ? 0.92 : v === 'terrao' ? 0.95 : 0.84;
    this.pitchMat.needsUpdate = true;

    this.skyMat.map = this.getSkyTexture(v);
    this.skyMat.needsUpdate = true;

    this.standsGroup.visible = v === 'stadium' || v === 'academy';
    this.terraoGroup.visible = v === 'terrao';
    this.streetGroup.visible = v === 'street';
    if (this.scout) this.scout.visible = v !== 'street';

    if (v === 'stadium') {
      this.scene.background.set('#0b1426');
      this.scene.fog.color.set('#0b1426');
      this.apronMat.color.set('#143018');
      this.hemiLight.color.set('#dbeafe');
      this.hemiLight.groundColor.set('#162e19');
      this.hemiLight.intensity = 0.92;
      this.sunLight.color.set('#f8fafc');
      this.sunLight.intensity = 2.05;
      this.rimLight.color.set('#a3e635');
      this.rimLight.intensity = 0.68;
    } else if (v === 'terrao') {
      this.scene.background.set('#f59e0b');
      this.scene.fog.color.set('#d97706');
      this.apronMat.color.set('#6c3b1f');
      this.hemiLight.color.set('#ffedd5');
      this.hemiLight.groundColor.set('#5a3019');
      this.hemiLight.intensity = 1.02;
      this.sunLight.color.set('#fed7aa');
      this.sunLight.intensity = 2.25;
      this.rimLight.color.set('#fde68a');
      this.rimLight.intensity = 0.55;
    } else if (v === 'street') {
      this.scene.background.set('#93c5fd');
      this.scene.fog.color.set('#bfdbfe');
      this.apronMat.color.set('#334155');
      this.hemiLight.color.set('#eff6ff');
      this.hemiLight.groundColor.set('#334155');
      this.hemiLight.intensity = 1.1;
      this.sunLight.color.set('#fffbeb');
      this.sunLight.intensity = 2.2;
      this.rimLight.color.set('#bae6fd');
      this.rimLight.intensity = 0.55;
    } else {
      // academy
      this.scene.background.set('#bfdbfe');
      this.scene.fog.color.set('#bfdbfe');
      this.apronMat.color.set('#225c1e');
      this.hemiLight.color.set('#f0f9ff');
      this.hemiLight.groundColor.set('#2d6b1e');
      this.hemiLight.intensity = 1.05;
      this.sunLight.color.set('#fffbeb');
      this.sunLight.intensity = 2.2;
      this.rimLight.color.set('#bae6fd');
      this.rimLight.intensity = 0.6;
    }
  }

  buildGoalAndNet() {
    const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.35 });
    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, GOAL_HEIGHT, 14), postMat);
    leftPost.position.set(-GOAL_WIDTH / 2, GOAL_HEIGHT / 2, GOAL_Z);
    leftPost.castShadow = true;

    const rightPost = leftPost.clone();
    rightPost.position.x = GOAL_WIDTH / 2;

    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, GOAL_WIDTH + 0.16, 14), postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, GOAL_HEIGHT, GOAL_Z);
    crossbar.castShadow = true;

    const rearMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.45, metalness: 0.4 });
    [-GOAL_WIDTH / 2, GOAL_WIDTH / 2].forEach((x) => {
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, GOAL_DEPTH, 8), rearMat);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(x, GOAL_HEIGHT, GOAL_Z - GOAL_DEPTH / 2);
      const backPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, GOAL_HEIGHT, 8), rearMat);
      backPole.position.set(x, GOAL_HEIGHT / 2, GOAL_Z - GOAL_DEPTH);
      this.pitchRootGroup.add(topBar, backPole);
    });
    this.pitchRootGroup.add(leftPost, rightPost, crossbar);

    const netMat = new THREE.MeshBasicMaterial({ map: createNetTexture(), transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    this.netBackGeo = new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_HEIGHT, 24, 12);
    this.netBackBasePos = new Float32Array(this.netBackGeo.attributes.position.array);
    this.netBack = new THREE.Mesh(this.netBackGeo, netMat);
    this.netBack.position.set(0, GOAL_HEIGHT / 2, GOAL_Z - GOAL_DEPTH);
    this.pitchRootGroup.add(this.netBack);

    const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_DEPTH, 10, 5), netMat);
    netTop.rotation.x = Math.PI / 2;
    netTop.position.set(0, GOAL_HEIGHT, GOAL_Z - GOAL_DEPTH / 2);
    const netLeft = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT, 5, 8), netMat);
    netLeft.rotation.y = Math.PI / 2;
    netLeft.position.set(-GOAL_WIDTH / 2, GOAL_HEIGHT / 2, GOAL_Z - GOAL_DEPTH / 2);
    const netRight = netLeft.clone();
    netRight.position.x = GOAL_WIDTH / 2;
    this.pitchRootGroup.add(netTop, netLeft, netRight);
  }

  buildBall() {
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_RADIUS, 26, 20),
      new THREE.MeshStandardMaterial({ map: createBallTexture(), roughness: 0.32, metalness: 0.1 })
    );
    this.ball.castShadow = true;
    this.ball.position.copy(this.ballPos);
    this.pitchRootGroup.add(this.ball);

    this.ballShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.86),
      new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.72, depthWrite: false })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.015;
    this.pitchRootGroup.add(this.ballShadow);

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(22 * 3), 3));
    trailGeo.setDrawRange(0, 0);
    this.ballTrailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#a3e635', transparent: true, opacity: 0.75 }));
    this.pitchRootGroup.add(this.ballTrailLine);
  }

  buildTrajectoryRibbon() {
    const maxSegs = 36;
    const totalVerts = (maxSegs + 1) * 2 + 3;
    const positions = new Float32Array(totalVerts * 3);
    const indices = [];
    for (let i = 0; i < maxSegs; i += 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const tipBase = (maxSegs + 1) * 2;
    indices.push(tipBase, tipBase + 1, tipBase + 2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#a3e635', transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false }));
    mesh.visible = false;
    mesh.renderOrder = 6;
    mesh.frustumCulled = false;
    mesh.userData.maxSegs = maxSegs;
    return mesh;
  }

  buildHelpers() {
    this.trajectoryRibbon = this.buildTrajectoryRibbon();
    this.pitchRootGroup.add(this.trajectoryRibbon);

    // Goal target star reticle
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 0.42 : 0.18;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    this.goalStar = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.96, depthWrite: false })
    );
    this.goalStar.visible = false;
    this.pitchRootGroup.add(this.goalStar);

    // Pool of 5 clickable teammate target rings & run-direction arrows
    for (let i = 0; i < 5; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.66, 0.92, 32),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      ring.visible = false;
      this.pitchRootGroup.add(ring);
      this.teamRings.push(ring);

      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.65, 4),
        new THREE.MeshBasicMaterial({ color: '#a3e635', transparent: true, opacity: 0.85, depthWrite: false })
      );
      arrow.rotation.x = -Math.PI / 2;
      arrow.visible = false;
      this.pitchRootGroup.add(arrow);
      this.teamArrows.push(arrow);
    }

    // Tactical breakthrough zone (shown in non-goal 'buildup' plays!)
    this.tacticalZoneGroup = new THREE.Group();
    this.tacticalZoneFill = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 5),
      new THREE.MeshBasicMaterial({ color: '#a3e635', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    this.tacticalZoneFill.rotation.x = -Math.PI / 2;
    this.tacticalZoneFill.position.y = 0.03;
    const borderGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(22, 5));
    this.tacticalZoneBorder = new THREE.LineSegments(borderGeo, new THREE.LineBasicMaterial({ color: '#a3e635' }));
    this.tacticalZoneBorder.rotation.x = -Math.PI / 2;
    this.tacticalZoneBorder.position.y = 0.05;
    this.tacticalZoneGroup.add(this.tacticalZoneFill, this.tacticalZoneBorder);
    this.tacticalZoneGroup.visible = false;
    this.pitchRootGroup.add(this.tacticalZoneGroup);

    // Tackle timing ring
    this.tackleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.15, 36),
      new THREE.MeshBasicMaterial({ color: '#a3e635', side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
    );
    this.tackleRing.rotation.x = -Math.PI / 2;
    this.tackleRing.position.y = 0.04;
    this.tackleRing.visible = false;
    this.pitchRootGroup.add(this.tackleRing);

    // Rebound ring
    this.reboundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 32),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.94 })
    );
    this.reboundRing.rotation.x = -Math.PI / 2;
    this.reboundRing.position.y = 0.045;
    this.reboundRing.visible = false;
    this.pitchRootGroup.add(this.reboundRing);

    // Sleek EA FC27 charcoal + electric lime Goalkeeper
    this.goalkeeper = buildPlayerModel({
      skinTone: '#dfa97f',
      hairStyle: 'short',
      hairColor: '#1c1816',
      shirtColor: '#1e293b',
      trimColor: '#a3e635',
      shortsColor: '#0f172a',
      socksColor: '#1e293b',
      bootColor: '#a3e635',
      numberColor: '#a3e635',
      jerseyNumber: 1,
      shirtStyle: 'tucked',
      sleeve: 'long',
      sockHeight: 'high',
      isGoalkeeper: true
    });
    this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
    this.goalkeeper.rotation.y = Math.PI;
    this.pitchRootGroup.add(this.goalkeeper);
  }

  getActiveAttrs() {
    return this.playerConfig?.attrs || POSITIONS[this.playerConfig?.position]?.attrs || POSITIONS.CA.attrs;
  }

  setMatchEnergy(energy) {
    this.matchEnergy = clamp(Number.isFinite(energy) ? energy : 100, 15, 100);
  }

  setHeroBanner(config) {
    if (!this.heroBannerMesh || !this.heroBannerDefault) return;
    const target = config || this.heroBannerDefault;
    const mat = this.heroBannerMesh.material;
    if (mat.map && mat.map !== this.heroBannerDefaultMap) {
      mat.map.dispose();
    }
    if (!config) {
      if (!this.heroBannerDefaultMap) {
        this.heroBannerDefaultMap = createBannerTexture(target.text, target.bg, target.st, target.fg);
      }
      mat.map = this.heroBannerDefaultMap;
    } else {
      mat.map = createBannerTexture(target.text, target.bg, target.st, target.fg);
    }
    mat.needsUpdate = true;
  }

  setPlayerConfig(player) {
    this.playerConfig = { ...player };
    const kit = player.customKit || getKitPreset(player.kitId);

    const buildHero = () =>
      buildPlayerModel({
        ...player,
        shirtColor: kit.shirt,
        trimColor: kit.trim,
        shortsColor: kit.shorts,
        socksColor: kit.socks,
        numberColor: kit.numberColor
      });

    if (this.hero) {
      const oldPos = this.hero.position.clone();
      const oldRotY = this.hero.rotation.y;
      const oldVis = this.hero.visible;
      this.pitchRootGroup.remove(this.hero);
      this.hero.userData.dispose?.();
      this.hero = buildHero();
      this.hero.position.copy(oldPos);
      this.hero.rotation.y = oldRotY;
      this.hero.visible = oldVis;
      this.hero.userData.isHero = true;
      this.hero.userData.label = player.jerseyNumber ?? 10;
      this.pitchRootGroup.add(this.hero);
      return;
    }

    this.hero = buildHero();
    this.hero.userData.isHero = true;
    this.hero.userData.label = player.jerseyNumber ?? 10;
    this.pitchRootGroup.add(this.hero);
  }

  clearDynamicActors() {
    this.opponents.forEach((m) => {
      this.pitchRootGroup.remove(m);
      m.userData.dispose?.();
    });
    this.opponents = [];
    this.teammates.forEach((m) => {
      this.pitchRootGroup.remove(m);
      m.userData.dispose?.();
    });
    this.teammates = [];
    this.teamActors = this.hero ? [this.hero] : [];
    this.controlledActor = this.hero;
    this.lastKickerActor = null;
    this.previousPasserActor = null;
    this.passTargetActor = null;
    this.chainPasses = 0;
    this.nextShotAirborne = null;
    this.heroTouchedInPlay = false;
    this.reboundCount = 0;
    this.reboundInfo = { active: false, source: 'gk', gkRecoverTimer: 0, label: '', elapsed: 0 };
    this.tackleRing.visible = false;
    this.reboundRing.visible = false;
    this.tacticalZoneGroup.visible = false;
    this.teamRings.forEach((r) => { r.visible = false; });
    this.teamArrows.forEach((a) => { a.visible = false; });
    this.hideTrajectoryRibbon();
    this.clearBallTrail();
  }

  clearBallTrail() {
    this.ballTrailPts = [];
    if (this.ballTrailLine) this.ballTrailLine.geometry.setDrawRange(0, 0);
  }

  hideTrajectoryRibbon() {
    if (this.trajectoryRibbon) this.trajectoryRibbon.visible = false;
    if (this.goalStar) this.goalStar.visible = false;
  }

  setMode(newMode) {
    this.mode = newMode;
    this.isDrawing = false;
    this.swipePoints = [];
    this.lastLiveMetrics = null;
    this.clearGestureCanvas();
    this.hideTrajectoryRibbon();
    this.clearBallTrail();

    if (newMode === 'house') {
      this.pitchRootGroup.visible = false;
      this.houseRootGroup.visible = true;
      this.scene.background.set('#0b1220');
      this.scene.fog.color.set('#0b1220');
      // Frames 100% of the 3D House, pool & parked car inside #house-3d-viewport on 390x844
      this.camPosGoal.set(0, 18.5, 30.0);
      this.camLookGoal.set(0, -5.8, 0);
      this.camera.position.copy(this.camPosGoal);
      this.camLookCurrent.copy(this.camLookGoal);
      return;
    }

    this.pitchRootGroup.visible = true;
    this.houseRootGroup.visible = false;
    this.setVenue(this.venueId);

    if (newMode === 'title') {
      this.clearDynamicActors();
      if (this.hero) {
        this.hero.visible = true;
        this.hero.position.set(0, 0, -2.2);
        this.hero.rotation.y = 0;
      }
      this.ball.visible = true;
      this.ballPos.set(0, BALL_RADIUS, -3.2);
      this.goalkeeper.visible = true;
      this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
      this.crowdExcitement = 0.25;
      this.camPosGoal.set(4.5, 4.6, 7.6);
      this.camLookGoal.set(0, 1.1, -16);
    } else if (newMode === 'creator') {
      this.clearDynamicActors();
      if (this.hero) {
        this.hero.visible = true;
        this.hero.position.set(0, 0, -1.0);
        this.hero.rotation.y = this.creatorYaw;
      }
      this.ball.visible = true;
      this.ballPos.set(0.68, BALL_RADIUS, -1.15);
      this.goalkeeper.visible = false;
      this.crowdExcitement = 0.16;
      this.camPosGoal.set(0, 1.42, 6.0);
      this.camLookGoal.set(0, -0.78, -1.0);
    } else if (newMode === 'matchIdle') {
      this.clearDynamicActors();
      if (this.hero) {
        this.hero.visible = true;
        this.hero.position.set(-0.5, 0, -3.0);
        this.hero.rotation.y = 0;
      }
      this.goalkeeper.visible = true;
      this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
      this.crowdExcitement = 0.34;
      this.camPosGoal.set(9.5, 7.2, 5.4);
      this.camLookGoal.set(0, 1.2, -13.5);
    }
  }

  spawnTeammate(kit, jerseyNumber, skinTone, hairStyle, x, z, runTargetX, runTargetZ) {
    const mate = buildPlayerModel({
      shirtColor: kit.shirt,
      trimColor: kit.trim,
      shortsColor: kit.shorts,
      socksColor: kit.socks,
      numberColor: kit.numberColor,
      jerseyNumber,
      skinTone,
      hairStyle
    });
    mate.position.set(x, 0, z);
    mate.userData.isHero = false;
    mate.userData.label = jerseyNumber;
    mate.userData.stridePhase = Math.random() * Math.PI * 2;
    mate.userData.runTargetX = clamp(runTargetX, -11.5, 11.5);
    mate.userData.runTargetZ = clamp(runTargetZ, GOAL_Z + 2.4, 2.0);
    mate.rotation.y = Math.atan2(-(mate.userData.runTargetX - x), -(mate.userData.runTargetZ - z));
    this.pitchRootGroup.add(mate);
    this.teammates.push(mate);
    return mate;
  }

  computeOppKit(kit, play) {
    if (play.oppKit) return play.oppKit;
    const shirtHex = (kit.shirt || '').toLowerCase();
    const heroIsRed =
      kit.id === 'rubro-negro' ||
      ['#b91c1c', '#dc2626', '#c81e1e', '#991b1b', '#881337', '#7f1d1d', '#ef4444'].includes(shirtHex) ||
      (() => {
        const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(shirtHex);
        if (!m) return false;
        const r = parseInt(m[1], 16);
        const g = parseInt(m[2], 16);
        const b = parseInt(m[3], 16);
        return r > 140 && r > g * 1.65 && r > b * 1.65;
      })();
    return heroIsRed
      ? { shirtColor: '#f1f5f9', trimColor: '#1e3a8a', shortsColor: '#1e3a8a', socksColor: '#f1f5f9', numberColor: '#1e3a8a' }
      : { shirtColor: '#dc2626', trimColor: '#f8fafc', shortsColor: '#dc2626', socksColor: '#ef4444', numberColor: '#ffffff' };
  }

  setupPlay(playInput) {
    this.clearDynamicActors();
    const normalizedType =
      playInput.type === 'shot' ? 'attack'
        : playInput.type === 'pass' ? 'playmaker'
          : playInput.type === 'dribble' ? 'attack'
            : (playInput.type || 'attack');
    const play = { ...playInput, type: normalizedType };

    if (play.venue) {
      this.setVenue(play.venue);
    }
    this.pitchRootGroup.visible = true;
    this.houseRootGroup.visible = false;

    this.mode = 'play';
    this.currentPlay = play;
    this.playClock = 0;
    this.kickAnimTimer = 0;
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.goalTriggered = false;
    this.postHitOnce = false;
    this.isDrawing = false;
    this.swipePoints = [];
    this.lastLiveMetrics = null;
    this.clearGestureCanvas();
    this.ballVel.set(0, 0, 0);
    this.ballOmega.set(0, 0, 0);
    this.ballCurved = 0;
    this.ball.visible = true;
    this.hero.visible = true;
    this.goalkeeper.visible = true;
    this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
    this.goalkeeper.rotation.set(0, Math.PI, 0);
    this.gkState = { active: false, startX: 0, targetX: 0, targetY: 1.0, delay: 0.09, elapsed: 0, duration: 0.65, diveDirX: 0, heightFactor: 0.4, deflected: false };

    const kit = this.playerConfig?.customKit || getKitPreset(this.playerConfig?.kitId);
    const oppKit = this.computeOppKit(kit, play);

    const makeOpp = (num, skin, x, z, role = 'cover') => {
      const def = buildPlayerModel({ ...oppKit, jerseyNumber: num, skinTone: skin });
      def.position.set(x, 0, z);
      def.rotation.y = Math.PI;
      def.userData.role = role;
      def.userData.stridePhase = Math.random() * Math.PI * 2;
      this.pitchRootGroup.add(def);
      this.opponents.push(def);
      return def;
    };

    const heroNum = this.playerConfig?.jerseyNumber ?? 10;
    this.hero.userData.label = heroNum;

    if (play.type === 'buildup') {
      // Non-goal tactical build-up objective: complete minPasses reaching the glowing green zone!
      play.objective = 'zone';
      play.minPasses = play.minPasses || 2;
      play.zoneBounds = play.zoneBounds || { minX: -10.5, maxX: 10.5, minZ: -15.5, maxZ: -10.5 };
      this.tacticalZoneGroup.visible = true;
      this.tacticalZoneGroup.position.set(0, 0, -13.0);

      this.hero.position.set(0, 0, 1.2);
      this.hero.rotation.y = 0;
      this.hero.userData.runTargetX = -1.5;
      this.hero.userData.runTargetZ = -11.8;

      const m8 = this.spawnTeammate(kit, 8, '#be7d52', 'short', -2.7, -5.0, -2.4, -11.8);
      const m7 = this.spawnTeammate(kit, 7, '#f2c9a8', 'fade', 2.7, -5.4, 2.4, -12.0);
      const m9 = this.spawnTeammate(kit, 9, '#8e5531', 'mohawk', 0.2, -9.8, 0.0, -13.4);
      this.teamActors = [this.hero, m8, m7, m9];

      makeOpp(6, '#dfa97f', -0.7, -3.6, 'presser');
      makeOpp(5, '#59331d', 1.1, -6.8, 'cover');
      makeOpp(4, '#be7d52', -1.9, -9.6, 'cover');
      makeOpp(3, '#f2c9a8', 2.1, -10.0, 'cover');

      this.controlledActor = this.hero;
      this.heroTouchedInPlay = true;
      this.playState = 'aiming';
    } else if (play.type === 'playmaker') {
      // Hero creates the assist! Play continues after pass so teammate can score!
      const side = Math.random() > 0.5 ? 1 : -1;
      this.hero.position.set(side * -1.8, 0, -3.2);
      this.hero.rotation.y = 0;
      this.hero.userData.runTargetX = side * -1.2;
      this.hero.userData.runTargetZ = -11.5;

      const m9 = this.spawnTeammate(kit, 9, '#be7d52', 'short', side * 2.4, -8.8, side * 1.2, -13.4);
      const m11 = this.spawnTeammate(kit, 11, '#dfa97f', 'fade', side * -2.5, -9.4, side * -2.0, -13.2);
      const m8 = this.spawnTeammate(kit, 8, '#8e5531', 'short', side * 1.0, -5.4, side * 0.3, -11.0);
      this.teamActors = [this.hero, m9, m11, m8];

      makeOpp(4, '#59331d', side * 0.6, -7.8, 'cover');
      makeOpp(3, '#f2c9a8', side * 3.1, -12.2, 'cover');
      makeOpp(5, '#be7d52', side * -2.8, -12.4, 'cover');

      this.controlledActor = this.hero;
      this.heroTouchedInPlay = true;
      this.playState = 'aiming';
    } else if (play.type === 'freekick') {
      const side = Math.random() > 0.5 ? 1 : -1;
      this.hero.position.set(side * 1.8, 0, -4.8);
      this.hero.rotation.y = Math.atan2(side * 1.8, -GOAL_Z - (-4.8)) * 0.25;

      const m9 = this.spawnTeammate(kit, 9, '#be7d52', 'short', -side * 1.8, -12.5, -side * 1.1, -14.8);
      const m4 = this.spawnTeammate(kit, 4, '#dfa97f', 'fade', side * 2.6, -12.2, side * 1.8, -14.6);
      this.teamActors = [this.hero, m9, m4];

      // 3-man wall
      for (let i = 0; i < 3; i += 1) {
        makeOpp(2 + i, '#be7d52', side * 0.4 + (i - 1) * 0.68, -10.8, 'wall');
      }

      this.controlledActor = this.hero;
      this.heroTouchedInPlay = true;
      this.playState = 'aiming';
    } else if (play.type === 'penalty') {
      this.hero.position.set(0, 0, -6.2);
      this.hero.rotation.y = 0;
      this.teamActors = [this.hero];
      this.controlledActor = this.hero;
      this.heroTouchedInPlay = true;
      this.playState = 'aiming';
    } else if (play.type === 'tackle') {
      this.hero.position.set(0, 0, -2.5);
      this.hero.rotation.y = Math.PI;
      this.goalkeeper.visible = false;
      this.teamActors = [this.hero];
      this.controlledActor = this.hero;
      this.playState = 'ready';

      const attacker = buildPlayerModel({ ...oppKit, jerseyNumber: 9, skinTone: '#be7d52', hairStyle: 'mohawk', bootColor: '#facc15' });
      attacker.position.set((Math.random() - 0.5) * 2.2, 0, -12.5);
      attacker.rotation.y = 0;
      attacker.userData.stridePhase = 0;
      this.pitchRootGroup.add(attacker);
      this.opponents.push(attacker);

      this.tackleWindow = { progress: 0, triggered: false, attackerStartX: attacker.position.x, attackerStartZ: -12.5 };
      this.ballPos.set(attacker.position.x, BALL_RADIUS, attacker.position.z + 0.72);
      this.tackleRing.visible = true;
      this.tackleRing.position.set(0, 0.04, -3.5);
      this.camPosGoal.set(2.4, 3.65, 3.8);
      this.camLookGoal.set(0, 0.8, -6.5);
    } else {
      // 'attack': Score! Hero multi-pass attack (40% starts at a teammate so Hero makes the run & finishes!)
      const startAtMate = play.startAt === 'mate' || (play.startAt !== 'hero' && Math.random() < 0.4);
      const side = Math.random() > 0.5 ? 1 : -1;

      if (startAtMate) {
        const m8 = this.spawnTeammate(kit, 8, '#dfa97f', 'short', side * -2.2, -3.0, side * -1.8, -9.2);
        this.hero.position.set(side * 1.2, 0, -8.8);
        this.hero.rotation.y = 0;
        this.hero.userData.runTargetX = side * 0.6;
        this.hero.userData.runTargetZ = -13.2;
        const m7 = this.spawnTeammate(kit, 7, '#f2c9a8', 'fade', side * 2.7, -7.2, side * 2.2, -12.4);
        this.teamActors = [this.hero, m8, m7];
        this.controlledActor = m8;
        this.heroTouchedInPlay = false;
      } else {
        this.hero.position.set(side * -0.9, 0, -4.4);
        this.hero.rotation.y = 0;
        this.hero.userData.runTargetX = 0;
        this.hero.userData.runTargetZ = -12.2;
        const m9 = this.spawnTeammate(kit, 9, '#be7d52', 'short', side * 2.5, -8.6, side * 1.6, -13.2);
        const m11 = this.spawnTeammate(kit, 11, '#dfa97f', 'fade', side * -2.6, -8.2, side * -1.9, -13.0);
        this.teamActors = [this.hero, m9, m11];
        this.controlledActor = this.hero;
        this.heroTouchedInPlay = true;
      }

      makeOpp(3, '#be7d52', side * -1.8, -9.6, 'cover');
      makeOpp(4, '#f2c9a8', side * 2.4, -10.8, 'cover');
      makeOpp(5, '#59331d', 0, -12.8, 'cover');
      this.playState = 'aiming';
    }

    if (play.type !== 'tackle' && this.controlledActor) {
      this.placeBallAtActor(this.controlledActor);
      this.frameCameraBehindActor(this.controlledActor);
    }
    this.ball.position.copy(this.ballPos);
    this.syncTacticalRingsAndArrows();
    this.audio?.setCrowdTension(0.42);
    this.callbacks.onPlayStateChange?.(this.playState);
  }

  placeBallAtActor(actor) {
    const footOff = this.playerConfig?.foot === 'left' ? -0.14 : 0.14;
    this.ballPos.set(actor.position.x + footOff, BALL_RADIUS, actor.position.z - 0.72);
    this.ballVel.set(0, 0, 0);
    this.ballOmega.set(0, 0, 0);
  }

  frameCameraBehindActor(actor) {
    const isPen = this.currentPlay?.type === 'penalty';
    const isBuildup = this.currentPlay?.type === 'buildup';
    this.camPosGoal.set(
      actor.position.x * 0.22,
      isPen ? 4.4 : isBuildup ? 9.0 : 7.8,
      actor.position.z + (isPen ? 8.2 : isBuildup ? 14.5 : 13.4)
    );
    this.camLookGoal.set(
      actor.position.x * 0.08,
      isPen ? 1.0 : 0.35,
      isBuildup ? -11.5 : GOAL_Z + 3.2
    );
  }

  syncTacticalRingsAndArrows() {
    this.teamRings.forEach((r) => { r.visible = false; });
    this.teamArrows.forEach((a) => { a.visible = false; });
    if (this.playState !== 'aiming' || !this.currentPlay || this.currentPlay.type === 'tackle') return;

    this.teamActors.forEach((actor, idx) => {
      if (idx >= this.teamRings.length) return;
      const ring = this.teamRings[idx];
      ring.visible = true;
      ring.position.set(actor.position.x, 0.04, actor.position.z);
      const isCtrl = actor === this.controlledActor;
      ring.material.color.set(isCtrl ? '#ffffff' : actor.userData.isHero ? '#facc15' : '#38bdf8');
      ring.scale.setScalar(isCtrl ? 0.92 : 1.0 + Math.sin(this.time * 6 + idx) * 0.08);

      if (!isCtrl && actor.userData.runTargetX != null) {
        const dx = actor.userData.runTargetX - actor.position.x;
        const dz = actor.userData.runTargetZ - actor.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.9) {
          const arrow = this.teamArrows[idx];
          arrow.visible = true;
          arrow.position.set(actor.position.x + (dx / dist) * 1.25, 0.08, actor.position.z + (dz / dist) * 1.25);
          arrow.rotation.set(-Math.PI / 2, 0, Math.atan2(-dx, -dz));
        }
      }
    });
  }

  raycastScreenPoint(clientX, clientY, plane) {
    const rect = this.canvas.getBoundingClientRect();
    this._ndc.x = ((clientX - rect.left) / (rect.width || 1)) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / (rect.height || 1)) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const out = new THREE.Vector3();
    return this._raycaster.ray.intersectPlane(plane, out) ? out : null;
  }

  projectWorldToScreen(vec3) {
    const rect = this.canvas.getBoundingClientRect();
    const p = vec3.clone().project(this.camera);
    if (p.z < -1 || p.z > 1) return null;
    return {
      x: rect.left + (p.x * 0.5 + 0.5) * (rect.width || 390),
      y: rect.top + (-p.y * 0.5 + 0.5) * (rect.height || 780)
    };
  }

  findTappedTeammate(clientX, clientY) {
    let best = null;
    let bestPx = 58;
    for (const actor of this.teamActors) {
      if (actor === this.controlledActor) continue;
      const headPt = new THREE.Vector3(actor.position.x, 1.0, actor.position.z);
      const sp = this.projectWorldToScreen(headPt);
      if (!sp) continue;
      const d = Math.hypot(clientX - sp.x, clientY - sp.y);
      if (d < bestPx) {
        bestPx = d;
        best = actor;
      }
    }
    if (best) return best;

    const hitGround = this.raycastScreenPoint(clientX, clientY, this._groundPlane);
    if (hitGround) {
      let bestM = 2.4;
      for (const actor of this.teamActors) {
        if (actor === this.controlledActor) continue;
        const d = Math.hypot(hitGround.x - actor.position.x, hitGround.z - actor.position.z);
        if (d < bestM) {
          bestM = d;
          best = actor;
        }
      }
    }
    return best;
  }

  launchSmartPassToActor(targetActor) {
    if (!targetActor || this.playState !== 'aiming') return;
    const leadX = targetActor.userData.runTargetX != null
      ? targetActor.position.x + (targetActor.userData.runTargetX - targetActor.position.x) * 0.22
      : targetActor.position.x;
    const leadZ = targetActor.userData.runTargetZ != null
      ? targetActor.position.z + (targetActor.userData.runTargetZ - targetActor.position.z) * 0.22
      : targetActor.position.z;

    const tx = clamp(leadX, -15, 15);
    const tz = clamp(leadZ, GOAL_Z + 2.2, 2.5);
    const dx = tx - this.ballPos.x;
    const dz = tz - this.ballPos.z;
    const dist = Math.hypot(dx, dz);

    const segA = { x: this.ballPos.x, y: 0, z: this.ballPos.z };
    const segB = { x: tx, y: 0, z: tz };
    const blockedLane = this.opponents.some((def) => {
      const p = { x: def.position.x, y: 0, z: def.position.z };
      if (Math.hypot(p.x - segA.x, p.z - segA.z) < 0.65) return false;
      return pointToSegmentDistSq(p, segA, segB) < 1.85 * 1.85;
    });

    const highCross = dist > 12.5 || (Math.abs(this.ballPos.x) > 7.2 && targetActor.position.z < -11.5);
    const lofted = highCross || blockedLane;
    const horizSpeed = clamp(12.6 + dist * 0.35, 11.8, 18.8);
    const flightT = lofted
      ? clamp(dist / 7.4, 1.12, 1.34)
      : clamp(dist / horizSpeed, 0.32, 1.05);

    const vx = ((tx - this.ballPos.x) / flightT) * (1 + 0.5 * AIR_DRAG * flightT);
    const vz = ((tz - this.ballPos.z) / flightT) * (1 + 0.5 * AIR_DRAG * flightT);
    const vy = lofted
      ? 0.5 * GRAVITY * flightT * (1 + 0.5 * AIR_DRAG * flightT) + 0.62
      : clamp(0.5 * GRAVITY * flightT * 0.28, 1.25, 3.2);

    this.fireBall(
      new THREE.Vector3(vx, vy, vz),
      new THREE.Vector3(1.2, 0, 0),
      'pass',
      targetActor,
      new THREE.Vector3(tx, 0, tz),
      Math.round(Math.hypot(vx, vy * 0.4, vz) * 3.6),
      0
    );
  }

  computeSwipeMetrics(points) {
    const first = points[0];
    const last = points[points.length - 1];
    let arcLength = 0;
    for (let i = 1; i < points.length; i += 1) {
      arcLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }
    const dur = Math.max(0.06, (last.t - first.t) / 1000);
    const screenH = this.canvas.clientHeight || 780;
    const screenW = this.canvas.clientWidth || 390;
    const power01 = clamp((arcLength / dur / screenH - 0.35) / 3.4, 0.14, 1.0);

    let bulgeX = 0;
    const denom = last.y - first.y;
    for (let i = 1; i < points.length - 1; i += 1) {
      const frac = Math.abs(denom) > 8 ? clamp((points[i].y - first.y) / denom, 0, 1) : 0.5;
      const chordX = first.x + (last.x - first.x) * frac;
      const offX = points[i].x - chordX;
      if (Math.abs(offX) > Math.abs(bulgeX)) bulgeX = offX;
    }
    const signedBow = clamp(bulgeX / (screenW * 0.24), -1, 1);
    return { first, last, arcLength, power01, signedBow, normCurveMag: Math.abs(signedBow) };
  }

  resolveSwipeIntent(metrics) {
    const hitGoal = this.raycastScreenPoint(metrics.last.x, metrics.last.y, this._goalPlane);
    const hitGround = this.raycastScreenPoint(metrics.last.x, metrics.last.y, this._groundPlane);
    const dy = metrics.last.y - metrics.first.y;

    // 1. Check if swipe ends near a teammate (pass or cross!)
    if (hitGround && hitGround.z > GOAL_Z + 1.4 && this.currentPlay?.type !== 'penalty') {
      let bestMate = null;
      let bestDist = this.currentPlay?.type === 'buildup' ? 4.4 : 3.2;
      for (const actor of this.teamActors) {
        if (actor === this.controlledActor) continue;
        const d = Math.hypot(hitGround.x - actor.position.x, hitGround.z - actor.position.z);
        if (d < bestDist) {
          bestDist = d;
          bestMate = actor;
        }
      }
      if (bestMate) return { kind: 'pass', targetActor: bestMate, hitGround, hitGoal };
    }

    // 2. Shot toward goal!
    const isBuildupOnly = this.currentPlay?.type === 'buildup';
    const isGoalAim =
      !isBuildupOnly &&
      dy < -24 &&
      (
        (hitGoal && hitGoal.y >= 0.0 && hitGoal.y <= GOAL_HEIGHT + 2.8 && Math.abs(hitGoal.x) <= GOAL_WIDTH * 1.25) ||
        (hitGround && hitGround.z <= GOAL_Z + 1.8 && Math.abs(hitGround.x) <= GOAL_WIDTH * 1.25)
      );
    if (isGoalAim || this.currentPlay?.type === 'penalty' || (this.currentPlay?.type === 'freekick' && dy < -28 && (!hitGround || hitGround.z < -11))) {
      return { kind: 'shot', targetActor: null, hitGround, hitGoal };
    }

    // 3. Through-ball into open space -> nearest teammate sprints onto it!
    if (hitGround && this.teamActors.length > 1) {
      const clampedZ = clamp(hitGround.z, GOAL_Z + 2.0, 2.5);
      const clampedX = clamp(hitGround.x, -16, 16);
      let nearest = null;
      let best = Infinity;
      for (const actor of this.teamActors) {
        if (actor === this.controlledActor) continue;
        const d = Math.hypot(clampedX - actor.position.x, clampedZ - actor.position.z);
        if (d < best) {
          best = d;
          nearest = actor;
        }
      }
      if (nearest) {
        return { kind: 'pass', targetActor: nearest, hitGround: new THREE.Vector3(clampedX, 0, clampedZ), hitGoal };
      }
    }

    return { kind: 'shot', targetActor: null, hitGround, hitGoal };
  }

  computeTrajectory(metrics, intent) {
    const attrs = this.getActiveAttrs();
    const curveStat = 0.82 + (attrs.curve - 40) * 0.015;
    const finishStat = 0.94 + (attrs.finish - 40) * 0.004;

    if (intent.kind === 'pass') {
      const t = intent.hitGround || intent.targetActor?.position || new THREE.Vector3(0, 0, -10);
      const targetX = clamp(t.x, -15, 15);
      const targetZ = clamp(t.z, GOAL_Z + 2.0, 2.5);
      const dx = targetX - this.ballPos.x;
      const dz = targetZ - this.ballPos.z;
      const dist = Math.max(2.0, Math.hypot(dx, dz));
      const highCross = dist > 12.5 || (Math.abs(this.ballPos.x) > 7.2 && targetZ < -11.5);
      const horizSpeed = 10.5 + metrics.power01 * 9.5;
      const flightT = clamp(dist / horizSpeed, 0.32, 1.55);
      const dragComp = 1 + 0.5 * AIR_DRAG * flightT;
      const omegaY = metrics.signedBow * 15.0 * curveStat;
      const avgAx = -omegaY * this.magnusCoeff * Math.abs(dz / flightT);
      const vx = (dx / flightT) * dragComp - 0.45 * avgAx * flightT;
      const vz = (dz / flightT) * dragComp;
      const vy = highCross ? clamp(0.5 * GRAVITY * flightT * 0.58, 3.5, 7.2) : clamp(1.1 + 0.5 * GRAVITY * flightT * 0.28 + metrics.power01 * 0.65, 1.2, 4.4);
      return {
        vel: new THREE.Vector3(vx, vy, vz),
        omega: new THREE.Vector3(0.8 + metrics.power01 * 1.4, omegaY, 0),
        speedKmh: Math.round(Math.hypot(vx, vy * 0.4, vz) * 3.6),
        curvePct: Math.round(metrics.normCurveMag * 100),
        target: new THREE.Vector3(targetX, 0, targetZ)
      };
    }

    const hitGoal = intent.hitGoal;
    const targetX = hitGoal ? clamp(hitGoal.x, -GOAL_WIDTH * 0.9, GOAL_WIDTH * 0.9) : 0;
    const targetY = hitGoal ? clamp(hitGoal.y, 0.28, GOAL_HEIGHT + 2.0) : 1.35;
    const dz = Math.min(-2.0, GOAL_Z - this.ballPos.z);
    const forwardSpeed = (11.2 + metrics.power01 * 11.8) * finishStat;
    const flightT = clamp(Math.abs(dz) / forwardSpeed, 0.32, 1.85);
    const dragFactor = (AIR_DRAG * flightT) / Math.max(0.001, 1 - Math.exp(-AIR_DRAG * flightT));
    const omegaY = metrics.signedBow * 19.5 * curveStat;
    const approxAx = -omegaY * this.magnusCoeff * forwardSpeed;
    const vx = ((targetX - this.ballPos.x) / flightT) * dragFactor - 0.51 * approxAx * flightT;
    const vz = (dz / flightT) * dragFactor;
    const topspinX = metrics.power01 > 0.55 ? (metrics.power01 - 0.45) * 6.5 : 0.6;
    const vy = ((targetY - this.ballPos.y) * (1 + 0.35 * AIR_DRAG * flightT) + 0.5 * (GRAVITY + topspinX * 0.22) * flightT * flightT) / flightT;
    return {
      vel: new THREE.Vector3(vx, clamp(vy, 1.2, 12.2), vz),
      omega: new THREE.Vector3(topspinX, omegaY, -omegaY * 0.25),
      speedKmh: Math.round(Math.hypot(vx, vy * 0.65, vz) * 3.6 * 1.18),
      curvePct: Math.round(metrics.normCurveMag * 100),
      target: new THREE.Vector3(targetX, targetY, GOAL_Z)
    };
  }

  stepBallState(pos, vel, omega, dt) {
    const mx = omega.y * vel.z - omega.z * vel.y;
    const my = omega.z * vel.x - omega.x * vel.z;
    const mz = omega.x * vel.y - omega.y * vel.x;
    vel.x += (mx * this.magnusCoeff - vel.x * AIR_DRAG) * dt;
    vel.y += (my * this.magnusCoeff * 0.55 - GRAVITY - vel.y * AIR_DRAG) * dt;
    vel.z += (mz * this.magnusCoeff - vel.z * AIR_DRAG) * dt;
    pos.addScaledVector(vel, dt);
    omega.multiplyScalar(Math.max(0.92, 1 - dt * 0.14));
  }

  updateTrajectoryRibbon(pts3D, colorHex = '#a3e635') {
    if (!this.trajectoryRibbon || !pts3D || pts3D.length < 2) {
      this.hideTrajectoryRibbon();
      return;
    }
    const maxSegs = this.trajectoryRibbon.userData.maxSegs;
    const count = Math.min(maxSegs + 1, pts3D.length);
    const pos = this.trajectoryRibbon.geometry.attributes.position.array;
    const camPos = this.camera.position;
    const tangent = new THREE.Vector3();
    const viewDir = new THREE.Vector3();
    const side = new THREE.Vector3();
    const tipPt = pts3D[count - 1];
    const prevPt = pts3D[Math.max(0, count - 2)];
    const tipDir = tangent.copy(tipPt).sub(prevPt);
    if (tipDir.lengthSq() < 1e-6) tipDir.set(0, 0, -1);
    tipDir.normalize();

    for (let i = 0; i < count; i += 1) {
      const p = pts3D[i];
      tangent.copy(pts3D[Math.min(count - 1, i + 1)]).sub(pts3D[Math.max(0, i - 1)]);
      if (tangent.lengthSq() < 1e-6) tangent.copy(tipDir);
      tangent.normalize();
      viewDir.copy(camPos).sub(p).normalize();
      side.crossVectors(tangent, viewDir);
      if (side.lengthSq() < 1e-5) side.set(1, 0, 0);
      side.normalize();
      const t = i / Math.max(1, count - 1);
      const halfW = 0.055 + Math.pow(t, 0.85) * 0.19;
      const idx = i * 6;
      pos[idx] = p.x - side.x * halfW;
      pos[idx + 1] = p.y - side.y * halfW;
      pos[idx + 2] = p.z - side.z * halfW;
      pos[idx + 3] = p.x + side.x * halfW;
      pos[idx + 4] = p.y + side.y * halfW;
      pos[idx + 5] = p.z + side.z * halfW;
    }
    for (let i = count; i <= maxSegs; i += 1) {
      const idx = i * 6;
      pos[idx] = tipPt.x; pos[idx + 1] = tipPt.y; pos[idx + 2] = tipPt.z;
      pos[idx + 3] = tipPt.x; pos[idx + 4] = tipPt.y; pos[idx + 5] = tipPt.z;
    }
    viewDir.copy(camPos).sub(tipPt).normalize();
    side.crossVectors(tipDir, viewDir);
    if (side.lengthSq() < 1e-5) side.set(1, 0, 0);
    side.normalize();
    const bi = (maxSegs + 1) * 6;
    pos[bi] = tipPt.x - side.x * 0.36 - tipDir.x * 0.12;
    pos[bi + 1] = tipPt.y - side.y * 0.36 - tipDir.y * 0.12;
    pos[bi + 2] = tipPt.z - side.z * 0.36 - tipDir.z * 0.12;
    pos[bi + 3] = tipPt.x + side.x * 0.36 - tipDir.x * 0.12;
    pos[bi + 4] = tipPt.y + side.y * 0.36 - tipDir.y * 0.12;
    pos[bi + 5] = tipPt.z + side.z * 0.36 - tipDir.z * 0.12;
    pos[bi + 6] = tipPt.x + tipDir.x * 0.56;
    pos[bi + 7] = tipPt.y + tipDir.y * 0.56;
    pos[bi + 8] = tipPt.z + tipDir.z * 0.56;

    this.trajectoryRibbon.geometry.attributes.position.needsUpdate = true;
    this.trajectoryRibbon.material.color.set(colorHex);
    this.trajectoryRibbon.visible = true;
  }

  updatePreviewRibbon(metrics) {
    const intent = this.resolveSwipeIntent(metrics);
    const traj = this.computeTrajectory(metrics, intent);
    const p = this.ballPos.clone();
    const v = traj.vel.clone();
    const w = traj.omega.clone();
    const pts = [p.clone()];
    let goalHit = null;
    for (let step = 1; step <= 68; step += 1) {
      const prevZ = p.z;
      this.stepBallState(p, v, w, 0.025);
      if (step % 2 === 0 || p.z <= GOAL_Z) pts.push(new THREE.Vector3(p.x, Math.max(0.1, p.y), p.z));
      if (intent.kind === 'shot' && prevZ > GOAL_Z && p.z <= GOAL_Z) {
        goalHit = p.clone();
        break;
      }
      if (intent.kind === 'pass' && p.distanceTo(traj.target) < 1.1) break;
      if (p.y < 0.08 && step > 6) break;
    }
    this.updateTrajectoryRibbon(pts, intent.kind === 'pass' ? '#a3e635' : '#ffffff');
    if (intent.kind === 'shot' && goalHit && Math.abs(goalHit.x) <= GOAL_WIDTH * 0.56 && goalHit.y >= 0.08 && goalHit.y <= GOAL_HEIGHT + 0.1) {
      this.goalStar.visible = true;
      this.goalStar.position.set(goalHit.x, goalHit.y, GOAL_Z + 0.08);
    } else {
      this.goalStar.visible = false;
    }
  }

  fireBall(vel, omega, kind, targetActor, passTargetVec, speedKmh, curvePct) {
    this.lastKickerActor = this.controlledActor;
    if (this.controlledActor === this.hero) this.heroTouchedInPlay = true;
    this.activeKickKind = kind;
    this.passTargetActor = targetActor;
    if (passTargetVec) this.passTarget.copy(passTargetVec);
    this.ballVel.copy(vel);
    this.ballOmega.copy(omega);
    this.ballCurved = curvePct;
    this.playState = 'flight';
    this.playClock = 0;
    this.kickAnimTimer = 0.001;
    this.kickAnimKind =
      kind === 'pass' ? 'passPush'
        : this.nextShotAirborne === 'header' ? 'header'
          : this.nextShotAirborne === 'volley' ? 'volley'
            : 'kick';
    this.nextShotAirborne = null;
    this.teamRings.forEach((r) => { r.visible = false; });
    this.teamArrows.forEach((a) => { a.visible = false; });
    this.hideTrajectoryRibbon();
    this.clearBallTrail();
    this.callbacks.onPlayStateChange?.('flight');

    // Predict GK dive target using real physics rollout
    if (this.goalkeeper?.visible && (kind === 'shot' || passTargetVec?.z < -12)) {
      const sp = this.ballPos.clone();
      const sv = this.ballVel.clone();
      const sw = this.ballOmega.clone();
      let predX = this.goalkeeper.position.x;
      let predY = 1.0;
      let arrivalT = 0.9;
      let reaches = false;
      for (let k = 1; k <= 140; k += 1) {
        this.stepBallState(sp, sv, sw, 0.02);
        if (sp.z <= GOAL_Z + 0.55) {
          predX = sp.x;
          predY = clamp(sp.y, 0.35, 2.35);
          arrivalT = Math.max(0.22, k * 0.02);
          reaches = true;
          break;
        }
      }
      if (reaches || kind === 'shot') {
        const diff = this.currentPlay?.difficulty || 1.0;
        const spread = (this.currentPlay?.type === 'penalty' ? 2.2 : 1.25 / Math.max(0.85, diff * 0.95)) + (curvePct / 100) * 0.9;
        const tgtX = clamp(predX + (Math.random() - 0.5) * spread, -GOAL_WIDTH * 0.48, GOAL_WIDTH * 0.48);
        this.gkState = {
          active: true,
          startX: this.goalkeeper.position.x,
          targetX: tgtX,
          targetY: predY,
          delay: Math.min(0.11, arrivalT * 0.16),
          elapsed: 0,
          duration: clamp(arrivalT * 0.84, 0.22, 0.85),
          diveDirX: tgtX - this.goalkeeper.position.x,
          heightFactor: clamp((predY - 0.42) / 1.85, 0.05, 1.0),
          deflected: false
        };
      }
    }

    this.audio?.playKick(clamp(speedKmh / 105, 0.35, 1.15));
    this.audio?.setCrowdTension(kind === 'shot' ? 0.84 : 0.62);
    this.spawnTurfBurst(this.ballPos.clone(), 10);
    this.callbacks.onKickTelemetry?.({ speedKmh, curvePct });
  }

  advanceTacticalRunsAfterPass(receiver) {
    // Push non-controlling teammates (including Hero!) into smart forward lanes
    const baseZ = Math.max(GOAL_Z + 3.2, receiver.position.z - 5.2);
    let laneIdx = 0;
    const laneXs = [-4.2, 0.0, 4.2];
    for (const actor of this.teamActors) {
      if (actor === receiver) continue;
      actor.userData.runTargetX = clamp(laneXs[laneIdx % laneXs.length] + (Math.random() - 0.5) * 1.4, -10.5, 10.5);
      actor.userData.runTargetZ = clamp(baseZ - (actor.userData.isHero ? 1.2 : 0), GOAL_Z + 2.6, -4.0);
      laneIdx += 1;
    }
    // Give receiver a brief realistic cushion so no defender sits inside their jersey
    for (const def of this.opponents) {
      const dx = def.position.x - receiver.position.x;
      const dz = def.position.z - receiver.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.75) {
        const nx = d > 0.05 ? dx / d : 0;
        const nz = d > 0.05 ? dz / d : -1;
        def.position.x = receiver.position.x + nx * 1.95;
        def.position.z = Math.max(GOAL_Z + 2.2, receiver.position.z + nz * 1.95);
      }
    }
  }

  executeTackleAttempt() {
    if (this.tackleWindow.triggered) return;
    this.tackleWindow.triggered = true;
    this.playState = 'resolved';
    this.tackleRing.visible = false;
    const p = this.tackleWindow.progress;
    const forgiving = (this.getActiveAttrs().tackle - 40) * 0.003;
    const attacker = this.opponents[0];
    this.audio?.playTackle();
    this.spawnTurfBurst(this.hero.position.clone(), 14);
    if (p >= 0.5 - forgiving && p <= 0.96 + forgiving) {
      this.ballVel.set((Math.random() - 0.5) * 4, 2.2, -10.5);
      if (attacker) attacker.rotation.z = 0.35;
      this.callbacks.onPlayResult?.({ outcome: 'tackle', title: 'DESARME LIMPO!', subtitle: 'Tempo exato na bola!', ratingDelta: 0.7, scoutDelta: 15, energyDelta: -6, variant: 'success' });
    } else if (p < 0.5 - forgiving) {
      this.audio?.playWhistle('foul');
      this.callbacks.onPlayResult?.({ outcome: 'foul', title: 'FALTA MARCADA', subtitle: 'Entrou cedo demais no lance', ratingDelta: -0.4, scoutDelta: -6, energyDelta: -7, variant: 'foul' });
    } else {
      this.callbacks.onPlayResult?.({ outcome: 'dribbled', title: 'PASSOU BATIDO', subtitle: 'Bote atrasado', ratingDelta: -0.45, scoutDelta: -7, energyDelta: -6, variant: 'miss' });
    }
  }

  checkActorPhysicalContact(actor, ballCenter, includeGloves = false) {
    const col = actor?.userData?.colliders;
    if (!col) return null;
    actor.updateMatrixWorld(true);
    const wp = (node, target) => node.getWorldPosition(target);
    const hitSphere = (node, radius, partName) => {
      wp(node, this._tmpA);
      const dist = ballCenter.distanceTo(this._tmpA);
      return dist <= BALL_RADIUS + radius ? { part: partName, point: this._tmpA.clone(), dist } : null;
    };
    const hitCapsule = (n1, n2, radius, partName) => {
      wp(n1, this._tmpA);
      wp(n2, this._tmpB);
      const distSq = pointToSegmentDistSq(ballCenter, this._tmpA, this._tmpB);
      const th = BALL_RADIUS + radius;
      if (distSq <= th * th) {
        this._tmpC.copy(this._tmpA).lerp(this._tmpB, 0.5);
        return { part: partName, point: this._tmpC.clone(), dist: Math.sqrt(distSq) };
      }
      return null;
    };
    const handR = includeGloves ? 0.15 : 0.065;
    return (
      hitSphere(col.leftHand, handR, 'luva') ||
      hitSphere(col.rightHand, handR, 'luva') ||
      hitCapsule(col.leftElbow, col.leftHand, 0.068, 'braço') ||
      hitCapsule(col.rightElbow, col.rightHand, 0.068, 'braço') ||
      hitSphere(col.head, 0.12, 'cabeça') ||
      hitCapsule(col.pelvis, col.torso, 0.165, 'peito') ||
      hitCapsule(col.leftHip, col.leftKnee, 0.095, 'perna') ||
      hitCapsule(col.rightHip, col.rightKnee, 0.095, 'perna') ||
      hitCapsule(col.leftKnee, col.leftFoot, 0.078, 'pé') ||
      hitCapsule(col.rightKnee, col.rightFoot, 0.078, 'pé')
    );
  }

  spawnTurfBurst(origin, count = 10) {
    const color = this.venueId === 'street' ? '#94a3b8' : this.venueId === 'terrao' ? '#a05d34' : '#2e6b27';
    const geo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(origin.x, 0.12, origin.z);
      m.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 4, 1.6 + Math.random() * 2.2, (Math.random() - 0.5) * 4);
      m.userData.life = 0.65;
      this.pitchRootGroup.add(m);
      this.particles.push(m);
    }
  }

  spawnGoalSparks(origin) {
    const geo = new THREE.SphereGeometry(0.085, 6, 6);
    for (let i = 0; i < 32; i += 1) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#a3e635' : '#facc15' }));
      m.position.copy(origin);
      m.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 9, 2.5 + Math.random() * 6, (Math.random() - 0.5) * 7);
      m.userData.life = 1.4;
      this.pitchRootGroup.add(m);
      this.particles.push(m);
    }
  }

  resolvePlayOutcome(payload) {
    if (this.playState === 'resolved') return;
    this.playState = 'resolved';
    this.teamRings.forEach((r) => { r.visible = false; });
    this.teamArrows.forEach((a) => { a.visible = false; });
    this.tacticalZoneGroup.visible = false;
    this.callbacks.onPlayResult?.(payload);
  }

  updateFlight(dt) {
    this.playClock += dt;
    const subSteps = 4;
    const subDt = dt / subSteps;

    if (this.gkState.active && this.playClock > this.gkState.delay && this.goalkeeper) {
      this.gkState.elapsed += dt;
      const p = clamp(this.gkState.elapsed / this.gkState.duration, 0, 1);
      this.goalkeeper.position.x = this.gkState.startX + (this.gkState.targetX - this.gkState.startX) * (1 - Math.pow(1 - p, 2.1));
      animateGoalkeeperDive(this.goalkeeper, this.gkState.diveDirX, p, this.gkState.heightFactor);
    }

    // Move teammates & intended pass receiver dynamically toward the ball!
    for (const actor of this.teamActors) {
      if (actor === this.lastKickerActor) continue;
      const tx = actor === this.passTargetActor && this.activeKickKind === 'pass' ? this.passTarget.x : (actor.userData.runTargetX ?? actor.position.x);
      const tz = actor === this.passTargetActor && this.activeKickKind === 'pass' ? this.passTarget.z : (actor.userData.runTargetZ ?? actor.position.z);
      const dx = tx - actor.position.x;
      const dz = tz - actor.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) {
        const spd = actor === this.passTargetActor ? 5.6 : 2.3;
        actor.position.x += (dx / d) * spd * dt;
        actor.position.z += (dz / d) * spd * dt;
        actor.rotation.y = Math.atan2(-dx, -dz);
        actor.userData.stridePhase = (actor.userData.stridePhase || 0) + spd * dt * 3.5;
        animatePlayerPose(actor, 'run', this.time);
      } else {
        animatePlayerPose(actor, 'callForBall', this.time);
      }
    }

    // Move defenders actively to try to intercept passes!
    const diff = this.currentPlay?.difficulty || 1.0;
    if (this.activeKickKind === 'pass') {
      for (const def of this.opponents) {
        const dx = this.ballPos.x - def.position.x;
        const dz = this.ballPos.z - def.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.25 && d < 6.8) {
          const spd = 2.8 * diff;
          def.position.x += (dx / d) * spd * dt;
          def.position.z += (dz / d) * spd * dt;
          def.rotation.y = Math.atan2(-dx, -dz);
          def.userData.stridePhase = (def.userData.stridePhase || 0) + spd * dt * 3.4;
          animatePlayerPose(def, 'run', this.time);
        }
      }
    }

    const assistReady = this.previousPasserActor === this.hero || this.lastKickerActor === this.hero;

    for (let s = 0; s < subSteps; s += 1) {
      const prevZ = this.ballPos.z;
      this.stepBallState(this.ballPos, this.ballVel, this.ballOmega, subDt);
      this.ball.rotation.x -= this.ballVel.z * subDt * 2.25;
      this.ball.rotation.y += this.ballOmega.y * subDt * 0.55;

      if (this.ballPos.y < BALL_RADIUS) {
        this.ballPos.y = BALL_RADIUS;
        this.ballVel.y = Math.abs(this.ballVel.y) * 0.45;
        this.ballVel.x *= 0.88;
        this.ballVel.z *= 0.9;
      }

      // Pass interception check
      if (this.activeKickKind === 'pass' && this.playClock > 0.14) {
        for (const def of this.opponents) {
          if (this.checkActorPhysicalContact(def, this.ballPos, false)) {
            this.audio?.playCrowdGroan();
            this.resolvePlayOutcome({
              outcome: 'intercepted',
              title: 'INTERCEPTADO',
              subtitle: 'A defesa cortou o passe — tente outro ângulo ou curva!',
              ratingDelta: -0.35,
              scoutDelta: -5,
              energyDelta: -5,
              variant: 'miss'
            });
            return;
          }
        }
        // Pass reception check (ANY team actor except kicker!)
        for (const receiver of this.teamActors) {
          if (receiver === this.lastKickerActor) continue;
          const dist = Math.hypot(this.ballPos.x - receiver.position.x, this.ballPos.z - receiver.position.z);
          if (dist < 1.48 && this.ballPos.y < 2.25) {
            this.chainPasses += 1;
            this.previousPasserActor = this.lastKickerActor;
            this.controlledActor = receiver;
            if (receiver === this.hero) this.heroTouchedInPlay = true;
            receiver.userData.trapTimer = 0.28;
            this.nextShotAirborne = this.ballPos.y > 1.35 && receiver.position.z < -10 ? 'header' : this.ballPos.y > 0.72 && receiver.position.z < -10 ? 'volley' : null;
            this.passTargetActor = null;
            this.ballVel.set(0, 0, 0);
            this.ballOmega.set(0, 0, 0);
            this.audio?.playKick(0.35);

            // Check NON-GOAL tactical buildup objective!
            const zb = this.currentPlay?.zoneBounds;
            if (
              this.currentPlay?.objective === 'zone' &&
              this.chainPasses >= (this.currentPlay.minPasses || 2) &&
              zb &&
              receiver.position.x >= zb.minX && receiver.position.x <= zb.maxX &&
              receiver.position.z >= zb.minZ && receiver.position.z <= zb.maxZ
            ) {
              this.audio?.playGoalRoar(false);
              this.crowdExcitement = 0.85;
              this.resolvePlayOutcome({
                outcome: 'buildup',
                title: 'LINHA QUEBRADA!',
                subtitle: `Saída de pressão perfeita (${this.chainPasses} passes)!`,
                ratingDelta: 0.75,
                scoutDelta: 15,
                energyDelta: -5,
                variant: 'success'
              });
              return;
            }

            this.placeBallAtActor(receiver);
            this.advanceTacticalRunsAfterPass(receiver);
            this.frameCameraBehindActor(receiver);
            this.playState = 'aiming';
            this.syncTacticalRingsAndArrows();
            this.callbacks.onPlayStateChange?.('aiming');
            this.callbacks.onPlayEvent?.({
              type: 'passReceived',
              text: receiver.userData.isHero
                ? 'DOMINOU! Finalize ou passe!'
                : `#${receiver.userData.label} recebeu! Chute (assistência!) ou toque!`
            });
            return;
          }
        }
      }

      // Shot block by defender / wall
      if (this.activeKickKind === 'shot' && this.currentPlay?.type !== 'penalty' && this.playClock > 0.1) {
        for (const man of this.opponents) {
          const hit = this.checkActorPhysicalContact(man, this.ballPos, false);
          if (hit) {
            const normal = this.ballPos.clone().sub(hit.point).normalize();
            if (normal.lengthSq() < 1e-5) normal.set(0, 0.2, 1);
            this.ballVel.reflect(normal).multiplyScalar(0.45);
            this.audio?.playKick(0.55);
            if (this.currentPlay.type !== 'freekick' && this.ballVel.z > 0 && this.reboundCount < 2) {
              this.startReboundRace('block', 'TRAVADO! Bola viva na área!');
              return;
            }
            this.audio?.playCrowdGroan();
            this.resolvePlayOutcome({
              outcome: 'blocked',
              title: this.currentPlay.type === 'freekick' ? 'NA BARREIRA!' : 'BLOQUEADO!',
              subtitle: 'Passe para um companheiro livre ou curve o chute!',
              ratingDelta: -0.2,
              scoutDelta: -3,
              energyDelta: -5,
              variant: 'miss'
            });
            return;
          }
        }
      }

      // Goalkeeper physical 3D collision
      if (!this.gkState.deflected && this.goalkeeper?.visible && this.ballPos.z <= GOAL_Z + 1.4 && this.ballPos.z >= GOAL_Z - 0.35) {
        const hit = this.checkActorPhysicalContact(this.goalkeeper, this.ballPos, true);
        if (hit) {
          this.gkState.deflected = true;
          const speed = this.ballVel.length();
          if (speed < 12.6 && this.ballCurved < 42 && (hit.part === 'peito' || Math.abs(this.ballPos.x - this.goalkeeper.position.x) < 0.34)) {
            this.audio?.playKick(0.55);
            this.audio?.playCrowdGroan();
            this.resolvePlayOutcome({ outcome: 'saved', title: 'ENCAIXOU!', subtitle: 'O goleiro segurou firme!', ratingDelta: 0.15, scoutDelta: 3, energyDelta: -5, variant: 'miss' });
            return;
          }
          const normal = this.ballPos.clone().sub(hit.point);
          if (normal.lengthSq() < 1e-5) normal.set(0.2, 0.25, 1);
          normal.z = Math.max(0.68, Math.abs(normal.z));
          normal.y = clamp(Math.max(0.18, normal.y * 0.5), 0.15, 0.45);
          normal.normalize();
          this.ballVel.copy(normal).multiplyScalar(clamp(speed * 0.44, 5.2, 8.6));
          this.ballOmega.multiplyScalar(0.25);
          this.audio?.playKick(0.72);
          if (this.reboundCount < 2) {
            this.startReboundRace('gk', 'REBOTE! A jogada continua viva!');
            return;
          }
          this.resolvePlayOutcome({ outcome: 'saved', title: 'ESPALMOU!', subtitle: 'Grande defesa do goleiro!', ratingDelta: 0.2, scoutDelta: 5, energyDelta: -5, variant: 'miss' });
          return;
        }
      }

      // Goalposts / crossbar
      const insideWidth = Math.abs(this.ballPos.x) < GOAL_WIDTH / 2 - 0.1;
      const hitPost =
        prevZ > GOAL_Z &&
        this.ballPos.z <= GOAL_Z &&
        !this.postHitOnce &&
        (
          (Math.abs(Math.abs(this.ballPos.x) - GOAL_WIDTH / 2) < 0.24 && this.ballPos.y < GOAL_HEIGHT + 0.18) ||
          (Math.abs(this.ballPos.y - GOAL_HEIGHT) < 0.22 && Math.abs(this.ballPos.x) < GOAL_WIDTH / 2 + 0.2)
        );
      if (hitPost) {
        this.postHitOnce = true;
        this.audio?.playPostClang();
        this.shakeAmount = 0.26;
        this.ballVel.z = Math.max(4.6, Math.abs(this.ballVel.z) * 0.46);
        this.ballVel.x = clamp(-Math.sign(this.ballPos.x || 1) * (1.8 + Math.random() * 2.2), -4.2, 4.2);
        this.ballVel.y = Math.max(2.0, Math.abs(this.ballVel.y) * 0.45);
        if (this.reboundCount < 2) {
          this.startReboundRace('post', 'NA TRAVE! Corre pro rebote!');
          return;
        }
        this.resolvePlayOutcome({ outcome: 'post', title: 'NA TRAVE!', subtitle: 'Explodiu no ferro!', ratingDelta: 0.25, scoutDelta: 6, energyDelta: -5, variant: 'miss' });
        return;
      }

      // Goal line crossed! (Attribute goal / Hero assist / team goal accurately!)
      if (prevZ > GOAL_Z && this.ballPos.z <= GOAL_Z && !this.goalTriggered) {
        if (insideWidth && this.ballPos.y < GOAL_HEIGHT) {
          this.goalTriggered = true;
          const shooter = this.lastKickerActor || this.controlledActor;
          const heroScored = shooter === this.hero;
          const heroAssisted = !heroScored && this.previousPasserActor === this.hero;
          const isGolaco = (this.ballPos.y > 1.48 && Math.abs(this.ballPos.x) > 1.85) || this.ballCurved >= 35 || this.postHitOnce || this.kickAnimKind === 'volley' || this.kickAnimKind === 'header';

          this.netWave = { active: true, time: 0, point: this.ballPos.clone() };
          this.audio?.playNetSwish();
          this.audio?.playGoalRoar(isGolaco || heroAssisted);
          this.crowdExcitement = 1.0;
          this.shakeAmount = isGolaco ? 0.34 : 0.18;
          this.slowMoTimer = isGolaco ? 1.05 : 0.42;
          this.timeScale = isGolaco ? 0.3 : 0.65;
          this.spawnGoalSparks(this.ballPos.clone().setZ(GOAL_Z - 0.6));
          this.ballVel.multiplyScalar(0.32);

          if (heroScored) {
            this.resolvePlayOutcome({
              outcome: isGolaco ? 'golaco' : 'goal',
              heroScored: true,
              assistCredited: false,
              title: this.kickAnimKind === 'header' ? 'GOLAÇO DE CABEÇA!' : this.kickAnimKind === 'volley' ? 'GOLAÇO DE VOLEIO!' : isGolaco ? 'GOLAÇO!' : 'GOOOOL!',
              subtitle: this.chainPasses > 0 ? `Jogada de ${this.chainPasses} passe(s) concluída por você!` : 'Belo chute no fundo da rede!',
              ratingDelta: isGolaco ? 1.2 : 0.9,
              scoutDelta: isGolaco ? 22 : 16,
              energyDelta: -6,
              variant: isGolaco ? 'golaco' : 'success'
            });
          } else if (heroAssisted) {
            this.resolvePlayOutcome({
              outcome: 'assist_goal',
              heroScored: false,
              assistCredited: true,
              title: 'GOL! ASSISTÊNCIA SUA!',
              subtitle: `Passe mágico para #${shooter?.userData?.label || 9} balançar a rede!`,
              ratingDelta: 1.05,
              scoutDelta: 20,
              energyDelta: -5,
              variant: 'golaco'
            });
          } else {
            this.resolvePlayOutcome({
              outcome: 'team_goal',
              heroScored: false,
              assistCredited: false,
              title: 'GOL COLETIVO!',
              subtitle: `Jogada trabalhada (${this.chainPasses} passes) até o gol!`,
              ratingDelta: 0.65,
              scoutDelta: 12,
              energyDelta: -5,
              variant: 'success'
            });
          }
          return;
        }
        this.audio?.playCrowdGroan();
        this.resolvePlayOutcome({ outcome: 'miss', title: this.ballPos.y >= GOAL_HEIGHT ? 'POR CIMA!' : 'PARA FORA!', subtitle: 'Ajuste o risco dentro das traves', ratingDelta: assistReady ? 0.05 : -0.25, scoutDelta: -4, energyDelta: -5, variant: 'miss' });
        return;
      }

      if (this.ballPos.z < GOAL_Z - GOAL_DEPTH + BALL_RADIUS) {
        this.ballPos.z = GOAL_Z - GOAL_DEPTH + BALL_RADIUS;
        this.ballVel.z = -Math.abs(this.ballVel.z) * 0.22;
      }
    }

    if (this.playClock > 2.9 && !this.goalTriggered) {
      this.audio?.playCrowdGroan();
      this.resolvePlayOutcome({
        outcome: 'miss',
        title: this.activeKickKind === 'pass' ? 'PASSE LONGO' : 'SEM FORÇA',
        subtitle: 'A bola fugiu do alcance da jogada',
        ratingDelta: -0.25,
        scoutDelta: -4,
        energyDelta: -5,
        variant: 'miss'
      });
    }
    this.updateBallTrail();
  }

  startReboundRace(source, labelText) {
    this.reboundCount += 1;
    this.playState = 'rebound';
    this.reboundInfo = { active: true, source, gkRecoverTimer: source === 'gk' ? 0.92 : 0.45, label: labelText, elapsed: 0 };
    this.gkState.active = false;
    this.gkState.deflected = false;
    this.postHitOnce = false;
    this.clearBallTrail();
    this.reboundRing.visible = true;
    this.reboundRing.position.set(this.ballPos.x, 0.045, this.ballPos.z);
    this.crowdExcitement = 0.85;
    this.callbacks.onPlayStateChange?.('rebound');
    this.callbacks.onPlayEvent?.({ type: 'reboundStart', text: labelText });
  }

  updateReboundState(dt) {
    this.reboundInfo.elapsed += dt;
    if (this.reboundInfo.gkRecoverTimer > 0) this.reboundInfo.gkRecoverTimer -= dt;
    this.ballVel.y -= GRAVITY * dt;
    this.ballPos.addScaledVector(this.ballVel, dt);
    if (this.ballPos.y < BALL_RADIUS) {
      this.ballPos.y = BALL_RADIUS;
      this.ballVel.y = Math.abs(this.ballVel.y) * 0.46;
      this.ballVel.x *= 0.84;
      this.ballVel.z *= 0.84;
    }
    this.reboundRing.position.set(this.ballPos.x, 0.045, this.ballPos.z);

    // Nearest team player sprints for rebound
    let winner = this.hero;
    let bestD = Infinity;
    for (const actor of this.teamActors) {
      const dx = this.ballPos.x - actor.position.x;
      const dz = this.ballPos.z - actor.position.z;
      const d = Math.hypot(dx, dz);
      if (d < bestD) { bestD = d; winner = actor; }
      if (d > 0.25) {
        actor.position.x += (dx / d) * 5.2 * dt;
        actor.position.z += (dz / d) * 5.2 * dt;
        actor.rotation.y = Math.atan2(-dx, -dz);
        actor.userData.stridePhase = (actor.userData.stridePhase || 0) + 5.2 * dt * 3.5;
        animatePlayerPose(actor, 'run', this.time);
      }
    }

    const diff = this.currentPlay?.difficulty || 1.0;
    for (const def of this.opponents) {
      const dx = this.ballPos.x - def.position.x;
      const dz = this.ballPos.z - def.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.2) {
        def.position.x += (dx / d) * (3.9 * diff) * dt;
        def.position.z += (dz / d) * (3.9 * diff) * dt;
        def.rotation.y = Math.atan2(-dx, -dz);
        def.userData.stridePhase = (def.userData.stridePhase || 0) + 3.9 * diff * dt * 3.5;
        animatePlayerPose(def, 'run', this.time);
      }
      if (d < 0.9 && this.ballPos.y < 1.35 && this.reboundInfo.elapsed > 0.22) {
        this.reboundRing.visible = false;
        this.audio?.playKick(0.7);
        this.resolvePlayOutcome({ outcome: 'saved', title: 'AFASTA A ZAGA!', subtitle: 'A defesa chegou primeiro no rebote', ratingDelta: 0.1, scoutDelta: 3, energyDelta: -6, variant: 'miss' });
        return;
      }
    }

    if (bestD < 1.08 && this.ballPos.y < 1.45 && this.reboundInfo.elapsed > 0.2) {
      this.reboundRing.visible = false;
      this.controlledActor = winner;
      if (winner === this.hero) this.heroTouchedInPlay = true;
      this.placeBallAtActor(winner);
      this.advanceTacticalRunsAfterPass(winner);
      this.frameCameraBehindActor(winner);
      this.playState = 'aiming';
      this.syncTacticalRingsAndArrows();
      this.callbacks.onPlayStateChange?.('aiming');
      this.callbacks.onPlayEvent?.({ type: 'reboundWon', text: 'SOBROU! Defina o passe ou chute!' });
      return;
    }

    if (this.ballPos.z < GOAL_Z - 0.5 || Math.abs(this.ballPos.x) > 19 || this.reboundInfo.elapsed > 3.2) {
      this.reboundRing.visible = false;
      this.resolvePlayOutcome({ outcome: 'saved', title: 'BOLA PRA FORA', subtitle: 'O rebote escapou pela linha de fundo', ratingDelta: 0.1, scoutDelta: 2, energyDelta: -5, variant: 'miss' });
    }
  }

  updateTackleSequence(dt) {
    if (this.currentPlay?.type !== 'tackle' || this.playState !== 'ready') return;
    const attacker = this.opponents[0];
    if (!attacker) return;
    this.tackleWindow.progress += dt * 0.48;
    const p = Math.min(1.15, this.tackleWindow.progress);
    const curZ = this.tackleWindow.attackerStartZ + p * 10.6;
    const curX = this.tackleWindow.attackerStartX * (1 - Math.min(1, p)) + Math.sin(p * 6) * 0.45;
    attacker.position.set(curX, 0, curZ);
    attacker.userData.stridePhase = (attacker.userData.stridePhase || 0) + 5.0 * dt * 3.5;
    animatePlayerPose(attacker, 'run', this.time);
    this.ballPos.set(curX, BALL_RADIUS, curZ + 0.72);
    this.tackleRing.position.set(this.hero.position.x, 0.04, this.hero.position.z - 0.85);
    const sweet = p >= 0.5 && p <= 0.96;
    this.tackleRing.material.color.set(sweet ? '#facc15' : '#a3e635');
    if (p >= 1.12 && !this.tackleWindow.triggered) {
      this.tackleWindow.triggered = true;
      this.tackleRing.visible = false;
      this.resolvePlayOutcome({ outcome: 'dribbled', title: 'DRIBLADO!', subtitle: 'Você não deu o bote a tempo', ratingDelta: -0.45, scoutDelta: -7, energyDelta: -5, variant: 'miss' });
    }
  }

  updateBallTrail() {
    if (this.playState !== 'flight') return;
    this.ballTrailPts.push(this.ballPos.clone());
    if (this.ballTrailPts.length > 22) this.ballTrailPts.shift();
    const pos = this.ballTrailLine.geometry.attributes.position.array;
    for (let i = 0; i < this.ballTrailPts.length; i += 1) {
      pos[i * 3] = this.ballTrailPts[i].x;
      pos[i * 3 + 1] = this.ballTrailPts[i].y;
      pos[i * 3 + 2] = this.ballTrailPts[i].z;
    }
    this.ballTrailLine.geometry.attributes.position.needsUpdate = true;
    this.ballTrailLine.geometry.setDrawRange(0, this.ballTrailPts.length);
  }

  updateCrowdAnimation(t) {
    if (!this.crowdTorsos || !this.standsGroup.visible) return;
    const d = this._dummy;
    const excite = this.crowdExcitement;
    for (let i = 0; i < this.crowdData.length; i += 1) {
      const s = this.crowdData[i];
      const bounce = Math.max(0, Math.sin(t * (2.6 + excite * 6) + s.x * 0.22 + s.phase)) * (0.04 + excite * 0.25);
      d.position.set(s.x, s.y + bounce + 0.36 * s.scaleH, s.z);
      d.rotation.set(0, s.rotY, 0);
      d.scale.set(1, s.scaleH, 1);
      d.updateMatrix();
      this.crowdTorsos.setMatrixAt(i, d.matrix);
      d.position.set(s.x, s.y + bounce + 0.76 * s.scaleH, s.z);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      this.crowdHeads.setMatrixAt(i, d.matrix);
      const up = (s.cheer || excite > 0.55) ? 0.65 : 0.44;
      [-1, 1].forEach((side, k) => {
        d.position.set(s.x + side * 0.22, s.y + bounce + up * s.scaleH, s.z);
        d.rotation.set(0, s.rotY, side * -(s.cheer ? 0.6 : 0.15));
        d.updateMatrix();
        this.crowdArms.setMatrixAt(i * 2 + k, d.matrix);
      });
    }
    this.crowdTorsos.instanceMatrix.needsUpdate = true;
    this.crowdHeads.instanceMatrix.needsUpdate = true;
    this.crowdArms.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.flags.length; i += 1) {
      const { group, cloth } = this.flags[i];
      const base = cloth.userData.base;
      const arr = cloth.geometry.attributes.position.array;
      group.rotation.z = cloth.userData.baseRotZ + Math.sin(t * 2.0 + cloth.userData.phase) * 0.1;
      for (let j = 0; j < arr.length; j += 3) {
        arr[j + 2] = Math.sin(t * 5.6 - base[j] * 2.8 + cloth.userData.phase) * (base[j] / 2.05) * 0.2;
      }
      cloth.geometry.attributes.position.needsUpdate = true;
    }
  }

  updateNetWave(dt) {
    if (!this.netWave.active) return;
    this.netWave.time += dt;
    const arr = this.netBackGeo.attributes.position.array;
    const base = this.netBackBasePos;
    const decay = Math.exp(-this.netWave.time * 2.2);
    for (let i = 0; i < arr.length; i += 3) {
      const dist = Math.hypot(base[i] - this.netWave.point.x, base[i + 1] - (this.netWave.point.y - GOAL_HEIGHT / 2));
      const wave = Math.exp(-dist * 0.6) * Math.sin(this.netWave.time * 16 - dist * 2.1) * 0.66 * decay;
      arr[i + 2] = -Math.abs(wave * 1.15) - wave * 0.35;
    }
    this.netBackGeo.attributes.position.needsUpdate = true;
    if (this.netWave.time > 2.2) {
      this.netWave.active = false;
      arr.set(base);
      this.netBackGeo.attributes.position.needsUpdate = true;
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.userData.life -= dt;
      if (p.userData.life <= 0) {
        this.pitchRootGroup.remove(p);
        this.particles.splice(i, 1);
        continue;
      }
      p.userData.vel.y -= 11.2 * dt;
      p.position.addScaledVector(p.userData.vel, dt);
      p.scale.setScalar(Math.max(0.15, p.userData.life));
    }
  }

  updateCamera(dt) {
    const actor = this.controlledActor || this.hero;
    if (this.mode === 'title') {
      this.camPosGoal.set(Math.sin(this.time * 0.28) * 3.8, 4.6, 7.6);
      this.camLookGoal.set(0, 1.1, -16);
    } else if (this.mode === 'play' && this.playState === 'flight') {
      this.camPosGoal.set(this.ballPos.x * 0.42, Math.max(3.8, this.ballPos.y + 2.6), this.ballPos.z + 8.6);
      this.camLookGoal.set(this.ballPos.x * 0.52, Math.max(0.6, this.ballPos.y * 0.55), GOAL_Z);
    } else if (this.mode === 'play' && this.playState === 'resolved' && this.goalTriggered && actor) {
      this.camPosGoal.set(actor.position.x + Math.sin(this.time * 0.9) * 2.6, 2.5, actor.position.z + 5.2);
      this.camLookGoal.set(actor.position.x, 1.25, actor.position.z);
    }
    const rate = Math.min(1, dt * 4.8);
    this.camera.position.lerp(this.camPosGoal, rate);
    this.camLookCurrent.lerp(this.camLookGoal, rate);
    if (this.shakeAmount > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmount;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount *= 0.88;
    }
    this.camera.lookAt(this.camLookCurrent);
  }

  loop(now) {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      if (this.slowMoTimer <= 0) this.timeScale = 1;
    }
    const dt = rawDt * this.timeScale;
    this.time += dt;

    if (this.mode === 'house') {
      if (this.houseDiorama) {
        this.houseDiorama.rotation.y += (this.houseYaw - this.houseDiorama.rotation.y) * Math.min(1, rawDt * 10);
      }
      this.updateCamera(rawDt);
      this.clearGestureCanvas();
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const actor = this.controlledActor || this.hero;
    if (actor) {
      if (this.mode === 'creator') {
        actor.rotation.y += (this.creatorYaw - actor.rotation.y) * Math.min(1, rawDt * 12);
        animatePlayerPose(actor, 'idle', this.time);
      } else if (this.mode === 'play' && this.playState === 'resolved' && this.goalTriggered) {
        animatePlayerPose(actor, 'celebrate', this.time);
      } else if (this.kickAnimTimer > 0) {
        this.kickAnimTimer += rawDt * 3.1;
        animatePlayerPose(actor, this.kickAnimKind, this.time, Math.min(1, this.kickAnimTimer));
        if (this.kickAnimTimer >= 1.2) this.kickAnimTimer = 0;
      } else if (this.playState === 'aiming') {
        if ((actor.userData.trapTimer || 0) > 0) {
          actor.userData.trapTimer -= rawDt;
          animatePlayerPose(actor, 'trap', this.time, 1 - actor.userData.trapTimer / 0.28);
        } else {
          animatePlayerPose(actor, 'aimReady', this.time);
        }
      } else if (this.currentPlay?.type === 'tackle' && this.tackleWindow.triggered && this.playState === 'resolved') {
        animatePlayerPose(actor, 'tackle', this.time);
      } else {
        animatePlayerPose(actor, 'idle', this.time);
      }
    }

    if (this.playState === 'aiming') {
      for (const mate of this.teamActors) {
        if (mate === this.controlledActor) continue;
        animatePlayerPose(mate, 'callForBall', this.time);
      }
      for (const def of this.opponents) {
        animatePlayerPose(def, 'idle', this.time);
      }
      this.syncTacticalRingsAndArrows();
    }

    if (this.goalkeeper?.visible && !this.gkState.active && this.playState !== 'rebound') {
      animatePlayerPose(this.goalkeeper, 'readyGk', this.time, 0);
    }

    if (this.mode === 'play' && this.playState === 'flight') this.updateFlight(dt);
    else if (this.mode === 'play' && this.playState === 'rebound') this.updateReboundState(dt);
    else if (this.mode === 'play' && this.currentPlay?.type === 'tackle') this.updateTackleSequence(dt);

    if (this.ball) this.ball.position.copy(this.ballPos);
    if (this.ballShadow) {
      const h = Math.max(0, this.ballPos.y - BALL_RADIUS);
      this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);
      this.ballShadow.scale.setScalar(clamp(1 + h * 0.25, 0.85, 2.2));
      this.ballShadow.material.opacity = clamp(0.68 - h * 0.14, 0.12, 0.68);
    }

    if (this.crowdExcitement > 0.28 && !this.goalTriggered) {
      this.crowdExcitement = Math.max(0.28, this.crowdExcitement - rawDt * 0.12);
    }

    this.updateCrowdAnimation(this.time);
    this.updateNetWave(rawDt);
    this.updateParticles(dt);
    this.updateCamera(rawDt);
    this.drawGestureOverlay();

    this.renderer.render(this.scene, this.camera);
  }

  clearGestureCanvas() {
    this.gCtx.clearRect(0, 0, this.gestureCanvas.width, this.gestureCanvas.height);
  }

  drawGestureOverlay() {
    this.clearGestureCanvas();
    if (this.mode !== 'play') return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = this.gCtx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Draw crisp Score! Hero clickable teammate badges during 'aiming'
    if (this.playState === 'aiming' && this.currentPlay?.type !== 'tackle') {
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const screenW = this.canvas.clientWidth || 390;

      for (const actor of this.teamActors) {
        if (actor === this.controlledActor) continue;
        const headPt = new THREE.Vector3(actor.position.x, 2.15, actor.position.z);
        const sp = this.projectWorldToScreen(headPt);
        if (!sp) continue;
        const txt = actor.userData.isHero ? `★ VOCÊ #${actor.userData.label}` : `#${actor.userData.label}`;
        const tw = ctx.measureText(txt).width + 14;
        const bx = clamp(sp.x, tw * 0.5 + 8, screenW - tw * 0.5 - 8);
        ctx.fillStyle = actor.userData.isHero ? 'rgba(250, 204, 21, 0.94)' : 'rgba(15, 23, 42, 0.86)';
        ctx.strokeStyle = actor.userData.isHero ? '#0f172a' : '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bx - tw * 0.5, sp.y - 11, tw, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = actor.userData.isHero ? '#0f172a' : '#f8fafc';
        ctx.fillText(txt, bx, sp.y + 0.5);
      }

      if (this.currentPlay?.objective === 'zone') {
        const zp = this.projectWorldToScreen(new THREE.Vector3(0, 0.4, -13.0));
        if (zp) {
          const zTxt = `ZONA ALVO · ${this.chainPasses}/${this.currentPlay.minPasses || 2} PASSES`;
          const zw = ctx.measureText(zTxt).width + 18;
          const zx = clamp(zp.x, zw * 0.5 + 8, screenW - zw * 0.5 - 8);
          ctx.fillStyle = 'rgba(11, 18, 32, 0.84)';
          ctx.strokeStyle = '#a3e635';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(zx - zw * 0.5, zp.y - 12, zw, 24, 12);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#a3e635';
          ctx.fillText(zTxt, zx, zp.y + 0.5);
        }
      }
    }

    // 2. Draw swipe touch feedback
    if (this.swipePoints.length >= 2) {
      const last = this.swipePoints[this.swipePoints.length - 1];
      if (this.currentPlay?.type === 'tackle') {
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.swipePoints[0].x, this.swipePoints[0].y);
        for (let i = 1; i < this.swipePoints.length; i += 1) ctx.lineTo(this.swipePoints[i].x, this.swipePoints[i].y);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#a3e635';
        ctx.beginPath();
        ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
        ctx.fill();
        if (this.lastLiveMetrics) {
          const lbl = `Força ${Math.round(this.lastLiveMetrics.power01 * 100)}% · Curva ${Math.round(this.lastLiveMetrics.normCurveMag * 100)}%`;
          ctx.font = '700 12px system-ui, -apple-system, sans-serif';
          const tw = ctx.measureText(lbl).width + 18;
          const bx = clamp(last.x + 12, 12, (this.canvas.clientWidth || 390) - tw - 12);
          const by = clamp(last.y - 36, 56, (this.canvas.clientHeight || 780) - 56);
          ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
          ctx.strokeStyle = '#a3e635';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(bx, by - 13, tw, 26, 13);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'left';
          ctx.fillText(lbl, bx + 9, by + 1);
        }
      }
    }

    ctx.restore();
  }

  bindEvents() {
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);

    this.onPointerDown = (e) => {
      this.audio?.unlock();
      if (this.mode === 'creator' || this.mode === 'house') {
        this.isDraggingRotate = true;
        this.lastDragX = e.clientX;
        return;
      }
      if (this.mode === 'play' && (this.playState === 'aiming' || this.playState === 'ready')) {
        this.isDrawing = true;
        this.swipePoints = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
        this.lastLiveMetrics = null;
        this.canvas.setPointerCapture?.(e.pointerId);
      }
    };

    this.onPointerMove = (e) => {
      if (this.isDraggingRotate) {
        const dx = e.clientX - this.lastDragX;
        this.lastDragX = e.clientX;
        if (this.mode === 'house') this.houseYaw += dx * 0.012;
        else this.creatorYaw += dx * 0.012;
        return;
      }
      if (!this.isDrawing || this.mode !== 'play') return;
      if (this.playState !== 'aiming' && this.playState !== 'ready') return;
      this.swipePoints.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (this.currentPlay?.type !== 'tackle' && this.swipePoints.length >= 3) {
        this.lastLiveMetrics = this.computeSwipeMetrics(this.swipePoints);
        if (this.lastLiveMetrics.arcLength >= 20) {
          this.updatePreviewRibbon(this.lastLiveMetrics);
        }
      }
    };

    this.onPointerUp = (e) => {
      if (this.isDraggingRotate) {
        this.isDraggingRotate = false;
        return;
      }
      if (!this.isDrawing) return;
      this.isDrawing = false;
      const pts = [...this.swipePoints];
      this.swipePoints = [];
      this.lastLiveMetrics = null;
      this.hideTrajectoryRibbon();

      if (this.currentPlay?.type === 'tackle') {
        if (pts.length >= 2 && this.computeSwipeMetrics(pts).arcLength >= 22) {
          this.executeTackleAttempt();
        }
        return;
      }

      if (this.playState !== 'aiming') return;
      const metrics = pts.length >= 2 ? this.computeSwipeMetrics(pts) : { arcLength: 0, last: { x: e.clientX, y: e.clientY } };

      // DIRECT TAP/CLICK ON TEAMMATE -> Pass right to that player!
      if (metrics.arcLength < 22) {
        const tapped = this.findTappedTeammate(e.clientX, e.clientY);
        if (tapped) {
          this.launchSmartPassToActor(tapped);
        }
        return;
      }

      // CURVED SWIPE -> Pass / Through-ball / Shot!
      const intent = this.resolveSwipeIntent(metrics);
      const traj = this.computeTrajectory(metrics, intent);
      this.fireBall(traj.vel, traj.omega, intent.kind, intent.targetActor, traj.target, traj.speedKmh, traj.curvePct);
    };

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  resize() {
    const w = window.innerWidth || 390;
    const h = window.innerHeight || 780;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.gestureCanvas.width = Math.floor(w * dpr);
    this.gestureCanvas.height = Math.floor(h * dpr);
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.renderer.dispose();
  }
}
