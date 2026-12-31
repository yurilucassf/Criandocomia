import * as THREE from '../vendor/three.module.min.js';
import {
  buildPlayerModel,
  buildScoutModel,
  animatePlayerPose,
  animateGoalkeeperDive,
  getClubKitPattern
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
    ctx.fillStyle = '#3b4048';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 38000; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const lum = 48 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgba(${lum},${lum + 2},${lum + 6},0.22)`;
      ctx.fillRect(x, y, 2, 2);
    }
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
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 128, size);
    ctx.fillRect(size - 128, 0, 128, size);
    drawPitchLines(ctx, size, 'rgba(250,204,21,0.72)', 7);
  } else if (venueId === 'terrao') {
    ctx.fillStyle = '#9e562f';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 40000; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = Math.random();
      ctx.fillStyle = r > 0.55 ? 'rgba(205,126,72,0.18)' : r > 0.2 ? 'rgba(92,45,22,0.18)' : 'rgba(130,115,65,0.12)';
      ctx.fillRect(x, y, 3, 3);
    }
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
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(180,240,110,0.11)' : 'rgba(20,60,16,0.12)';
      ctx.fillRect(x, y, 2, 4);
    }
    drawPitchLines(ctx, size, 'rgba(255,255,255,0.92)', 7);
  } else {
    // EA FC27 Next-Gen Broadcast Stadium: deep emerald-olive mowed turf + subtle box wear!
    ctx.fillStyle = '#1b4718';
    ctx.fillRect(0, 0, size, size);
    const rows = 18;
    const rowH = size / rows;
    for (let i = 0; i < rows; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#275b21' : '#1b4718';
      ctx.fillRect(0, i * rowH, size, rowH);
    }
    const cols = 10;
    const colW = size / cols;
    for (let j = 0; j < cols; j += 1) {
      ctx.fillStyle = j % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(j * colW, 0, colW, size);
    }
    for (let i = 0; i < 42000; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const s = Math.random();
      ctx.fillStyle = s > 0.62 ? 'rgba(148,225,112,0.10)' : s > 0.25 ? 'rgba(10,32,8,0.16)' : 'rgba(220,245,190,0.06)';
      ctx.fillRect(x, y, 2, 4);
    }
    // Goalmouth & penalty spot wear patches
    [
      [size * 0.5, ((-17.3 + 32) / 56) * size, 66, 0.26],
      [size * 0.5, ((-7.0 + 32) / 56) * size, 28, 0.18]
    ].forEach(([wx, wy, rad, op]) => {
      const g = ctx.createRadialGradient(wx, wy, 5, wx, wy, rad);
      g.addColorStop(0, `rgba(92,74,40,${op})`);
      g.addColorStop(1, 'rgba(92,74,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(wx, wy, rad, 0, Math.PI * 2);
      ctx.fill();
    });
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
  for (let i = 0; i < 36000; i += 1) {
    const lum = 76 + Math.floor(Math.random() * 116);
    bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 3);
  }
  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(3.5, 3.5);
  return { colorTex, bumpTex };
}

function createSkyTexture(key) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);

  if (key === 'rain') {
    g.addColorStop(0.0, '#0f172a');
    g.addColorStop(0.48, '#1e293b');
    g.addColorStop(0.84, '#334155');
    g.addColorStop(1.0, '#475569');
  } else if (key === 'sunset' || key === 'terrao') {
    g.addColorStop(0.0, '#1e3a8a');
    g.addColorStop(0.38, '#ea580c');
    g.addColorStop(0.72, '#f59e0b');
    g.addColorStop(1.0, '#fef3c7');
  } else if (key === 'stadium' || key === 'night') {
    g.addColorStop(0.0, '#070e1d');
    g.addColorStop(0.42, '#112544');
    g.addColorStop(0.76, '#1c3c66');
    g.addColorStop(1.0, '#38bdf8');
  } else {
    g.addColorStop(0.0, '#1d4ed8');
    g.addColorStop(0.48, '#60a5fa');
    g.addColorStop(0.82, '#dbeafe');
    g.addColorStop(1.0, '#eff6ff');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = key === 'stadium' || key === 'night' ? 'rgba(186,230,253,0.08)' : key === 'rain' ? 'rgba(148,163,184,0.16)' : 'rgba(255,255,255,0.28)';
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
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);
  const panels = [
    { x: 64, y: 58 }, { x: 192, y: 58 }, { x: 320, y: 58 }, { x: 448, y: 58 },
    { x: 0, y: 128 }, { x: 128, y: 128 }, { x: 256, y: 128 }, { x: 384, y: 128 }, { x: 512, y: 128 },
    { x: 64, y: 198 }, { x: 192, y: 198 }, { x: 320, y: 198 }, { x: 448, y: 198 }
  ];
  // Championship dynamic seams so Magnus spin reads clearly mid-air!
  ctx.strokeStyle = 'rgba(15,23,42,0.45)';
  ctx.lineWidth = 3;
  panels.forEach(({ x, y }) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.moveTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24);
      ctx.lineTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58);
    }
    ctx.stroke();
  });
  panels.forEach(({ x, y }, idx) => {
    ctx.fillStyle = idx % 3 === 0 ? '#0f172a' : idx % 3 === 1 ? '#1e293b' : '#14532d';
    ctx.beginPath();
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * 26;
      const py = y + Math.sin(a) * 26;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = idx % 2 === 0 ? '#a3e635' : '#facc15';
    ctx.lineWidth = 2.6;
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
    this.weatherId = 'night'; // 'night' | 'sunset' | 'rain'
    this.houseNightMode = false;
    this.venueTexCache = new Map();
    this.skyTexCache = new Map();
    this.adBoardTex = null;
    this.floodBeams = [];
    this.flashSprites = [];
    this.rainLines = null;
    this.rainData = null;

    this.mode = 'title'; // 'title' | 'creator' | 'matchIdle' | 'play' | 'house'
    this.playState = 'aiming'; // 'aiming' | 'flight' | 'rebound' | 'ready' | 'resolved'
    this.currentPlay = null;
    this.lastPlaySnapshot = null;
    this.playerConfig = null;
    this.matchEnergy = 100;
    this.partnersConfig = [];
    this.partnerChemistryMult = 1.0;
    this.isDerbyMatch = false;
    this.homeKitPattern = 'solid';
    this.oppKitPattern = 'stripes';

    this.time = 0;
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.shakeAmount = 0;
    this.aimingElapsed = 0;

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
    this.pointerDownTime = 0;
    this.swipePoints = [];
    this.lastLiveMetrics = null;
    this.queuedOneTouch = null; // { kind: 'pass'|'shot', targetActor?, metrics?, forceLoft? }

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

    // Action-cam replay buffer (max 150 frames during flight!)
    this.goalReplayFrames = [];
    this.lastGoalReplay = [];
    this.replayState = { active: false, index: 0, accum: 0, goalSide: 1 };

    // Entities & Score! Hero chain tracking
    this.hero = null;
    this.controlledActor = null;
    this.lastKickerActor = null;
    this.previousPasserActor = null;
    this.passTargetActor = null;
    this.teamActors = [];
    this.teammates = [];
    this.opponents = [];
    this.gkState = { active: false, startX: 0, targetX: 0, finalPredX: 0, targetY: 1.0, delay: 0.2, elapsed: 0, duration: 0.65, diveDirX: 0, heightFactor: 0.4, deflected: false, maxDiveSpeed: 5.15 };
    this.gkLateralVel = 0;
    this.tackleWindow = { progress: 0, triggered: false, attackerStartX: 0, attackerStartZ: -12 };
    this.tackleWonInPlay = false;

    this.chainPasses = 0;
    this.activeKickKind = 'shot';
    this.kickAnimKind = 'kick';
    this.kickAnimTimer = 0;
    this.kickAnimActor = null;
    this.aiActionState = null;
    this.previewPassTarget = null;
    this.houseFocus = 'overview';
    this.creatorPreviewTimer = 0;
    this.creatorPreviewPose = 'idle';
    this.creatorZoomFace = false;
    this.nextShotAirborne = null; // null | 'volley' | 'header' | 'chestTrap' | 'bicycle'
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
    this.buildWeatherFX();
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
    this.houseHemi = new THREE.HemisphereLight('#f8fafc', '#1e293b', 1.25);
    this.houseKey = new THREE.DirectionalLight('#fffbeb', 1.85);
    this.houseKey.position.set(10, 16, 12);
    this.houseKey.castShadow = true;
    this.houseKey.shadow.mapSize.set(1024, 1024);
    this.houseRim = new THREE.DirectionalLight('#38bdf8', 0.65);
    this.houseRim.position.set(-10, 8, -10);
    this.houseRootGroup.add(this.houseHemi, this.houseKey, this.houseRim);
  }

  setHouseNightMode(night) {
    this.houseNightMode = Boolean(night);
    if (this.houseHemi && this.houseKey && this.houseRim) {
      if (this.houseNightMode) {
        this.houseHemi.color.set('#38bdf8');
        this.houseHemi.groundColor.set('#0f172a');
        this.houseHemi.intensity = 0.45;
        this.houseKey.color.set('#fed7aa');
        this.houseKey.intensity = 0.52;
        this.houseRim.color.set('#a3e635');
        this.houseRim.intensity = 0.85;
      } else {
        this.houseHemi.color.set('#e0f2fe');
        this.houseHemi.groundColor.set('#4d7c0f');
        this.houseHemi.intensity = 1.65;
        this.houseKey.color.set('#fffbeb');
        this.houseKey.intensity = 2.25;
        this.houseRim.color.set('#7dd3fc');
        this.houseRim.intensity = 0.9;
      }
    }
    if (this.mode === 'house') {
      const bg = this.houseNightMode ? '#050814' : '#1e5b8f';
      this.scene.background.set(bg);
      this.scene.fog.color.set(bg);
      this.scene.fog.near = 60;
      this.scene.fog.far = 160;
    }
  }

  setHouseFocus(focus = 'overview') {
    this.houseFocus = focus || 'overview';
    if (this.houseFocus === 'avatar') this.houseYaw = 0.05;
    else if (this.houseFocus === 'garage') this.houseYaw = -0.28;
    else if (this.houseFocus === 'interior') this.houseYaw = -0.18;
    else this.houseYaw = -0.35;
    if (this.mode === 'house') this.updateHouseCameraFraming(false);
  }

  updateHouseCameraFraming(snap = false) {
    if (this.mode !== 'house') {
      this.camera.clearViewOffset?.();
      this.camera.aspect = (window.innerWidth || 390) / Math.max(1, window.innerHeight || 780);
      this.camera.updateProjectionMatrix();
      return;
    }
    const fullW = window.innerWidth || 390;
    const fullH = window.innerHeight || 844;
    const vpEl = typeof document !== 'undefined' ? document.getElementById('house-3d-viewport') : null;
    const rect = vpEl?.getBoundingClientRect?.();

    let vpAspect = fullW / Math.max(1, fullH);
    if (rect && rect.width > 40 && rect.height > 40) {
      vpAspect = rect.width / rect.height;
      this.camera.aspect = vpAspect;
      this.camera.setViewOffset?.(rect.width, rect.height, -rect.left, -rect.top, fullW, fullH);
    } else {
      this.camera.clearViewOffset?.();
      this.camera.aspect = vpAspect;
      this.camera.updateProjectionMatrix();
    }

    if (this.houseFocus === 'avatar') {
      this.camPosGoal.set(-2.15, 1.65, 4.35);
      this.camLookGoal.set(-2.15, 1.1, 0.25);
    } else if (this.houseFocus === 'garage') {
      this.camPosGoal.set(3.4, 4.3, 10.2);
      this.camLookGoal.set(3.2, 0.55, 0.2);
    } else if (this.houseFocus === 'interior') {
      this.camPosGoal.set(-1.5, 6.4, 10.6);
      this.camLookGoal.set(-1.5, 0.65, -0.5);
    } else {
      const vHalfRad = THREE.MathUtils.degToRad((this.camera.fov || 44) * 0.5);
      const hHalfRad = Math.atan(Math.tan(vHalfRad) * vpAspect);
      const dist = clamp(Math.max(8.6 / Math.max(0.18, Math.tan(hHalfRad)), 7.6 / Math.max(0.18, Math.tan(vHalfRad))), 17.5, 36.0);
      this.camPosGoal.set(0, dist * 0.54, dist * 0.84);
      this.camLookGoal.set(0, 0.15, 0.25);
    }

    if (snap) {
      this.camera.position.copy(this.camPosGoal);
      this.camLookCurrent.copy(this.camLookGoal);
      this.camera.lookAt(this.camLookCurrent);
    }
  }

  setHouseDiorama(lifestyle, trophyCount = 0, options = {}) {
    if (this.houseDiorama) {
      this.houseRootGroup.remove(this.houseDiorama);
      this.houseDiorama.userData.dispose?.();
      this.houseDiorama = null;
    }
    const mergedOpts = {
      playerConfig: options.playerConfig || this.playerConfig,
      nightMode: typeof options.nightMode === 'boolean' ? options.nightMode : this.houseNightMode,
      jerseys: options.jerseys || [],
      hasRecentEvent: Boolean(options.hasRecentEvent)
    };
    this.setHouseNightMode(mergedOpts.nightMode);
    this.houseDiorama = buildLifestyleDiorama(lifestyle, trophyCount, mergedOpts);
    this.houseDiorama.rotation.y = this.houseYaw;
    this.houseRootGroup.add(this.houseDiorama);
    if (this.mode === 'house') this.updateHouseCameraFraming(false);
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

    this.adBoardTex = createAdBoardTexture();
    const adMat = new THREE.MeshStandardMaterial({ map: this.adBoardTex, emissive: '#0f172a', emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.2 });
    const backAd = new THREE.Mesh(new THREE.BoxGeometry(48, 1.04, 0.35), adMat);
    backAd.position.set(0, 0.52, GOAL_Z - 4.4);
    this.standsGroup.add(backAd);
    [-25.5, 25.5].forEach((sx) => {
      const sideAd = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.04, 36), adMat);
      sideAd.position.set(sx, 0.52, -4.0);
      this.standsGroup.add(sideAd);
    });

    // Sideline photographers behind the goal adboards (broadcast realism)
    const phMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.72 });
    const vestMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.68 });
    [-6.2, -3.6, 3.8, 6.4].forEach((px) => {
      const ph = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.36), vestMat);
      body.position.y = 0.42;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), phMat);
      head.position.y = 0.92;
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 8), phMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.68, 0.26);
      ph.position.set(px, 0, GOAL_Z - 3.0);
      ph.add(body, head, lens);
      this.standsGroup.add(ph);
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

    // Denser home-tinted stadium crowd (InstancedMesh)
    const spots = [];
    for (let r = 0; r < tierCount; r += 1) {
      const z = backBaseZ - r * stepD;
      const y = 1.0 + stepH * 0.5 + r * stepH;
      for (let x = -27.5; x <= 27.5; x += 0.64) {
        if ([-18, -6, 6, 18].some((ax) => Math.abs(x - ax) < 0.72)) continue;
        if (Math.random() < 0.08) continue;
        spots.push({ x: x + (Math.random() - 0.5) * 0.24, y, z: z + (Math.random() - 0.5) * 0.18, rotY: Math.random() * 0.35 - 0.175 });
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
      return { ...s, scaleH: 0.88 + Math.random() * 0.24, phase: Math.random() * Math.PI * 2, cheer: Math.random() < 0.38 ? 1 : 0 };
    });
    this.crowdTorsos.instanceColor.needsUpdate = true;
    this.crowdHeads.instanceColor.needsUpdate = true;
    this.crowdArms.instanceColor.needsUpdate = true;
    this.standsGroup.add(this.crowdTorsos, this.crowdHeads, this.crowdArms);

    // Camera flash bursts in stands (visible during free kicks, penalties & goals!)
    const flashGeo = new THREE.PlaneGeometry(0.45, 0.45);
    for (let i = 0; i < 14; i += 1) {
      const fMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const fm = new THREE.Mesh(flashGeo, fMat);
      const row = Math.floor(Math.random() * tierCount);
      fm.position.set((Math.random() - 0.5) * 34, 1.8 + row * stepH, backBaseZ - row * stepD + 0.55);
      fm.userData.timer = Math.random() * 2.5;
      this.standsGroup.add(fm);
      this.flashSprites.push(fm);
    }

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

    // Floodlight towers + subtle volumetric light beams for Night Champions atmosphere!
    const towerMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.065,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    [[-24, GOAL_Z - 7], [24, GOAL_Z - 7], [-29, 4], [29, 4]].forEach(([x, z]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 20, 8), towerMat);
      pole.position.set(x, 10, z);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.8, 0.5), lampMat);
      bank.position.set(x, 19.6, z);
      bank.lookAt(0, 0, -8);

      const beam = new THREE.Mesh(new THREE.ConeGeometry(8.5, 28, 16, 1, true), beamMat);
      beam.position.set(x * 0.65, 11.5, z * 0.65 - 3.5);
      beam.rotation.z = x > 0 ? 0.55 : -0.55;
      beam.rotation.x = z < -10 ? -0.32 : 0.32;
      this.standsGroup.add(pole, bank, beam);
      this.floodBeams.push(beam);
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

  getSkyTexture(key) {
    if (!this.skyTexCache.has(key)) {
      this.skyTexCache.set(key, createSkyTexture(key));
    }
    return this.skyTexCache.get(key);
  }

  buildWeatherFX() {
    // Reusable zero-allocation rain streak system (150 streaks)
    const count = 150;
    const positions = new Float32Array(count * 6);
    const data = [];
    for (let i = 0; i < count; i += 1) {
      const x = (Math.random() - 0.5) * 36;
      const y = Math.random() * 18;
      const z = -22 + Math.random() * 34;
      const spd = 16 + Math.random() * 8;
      data.push({ x, y, z, spd });
      const k = i * 6;
      positions[k] = x; positions[k + 1] = y; positions[k + 2] = z;
      positions[k + 3] = x + 0.08; positions[k + 4] = y - 0.95; positions[k + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainLines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.42 })
    );
    this.rainLines.visible = false;
    this.rainData = data;
    this.pitchRootGroup.add(this.rainLines);
  }

  setWeather(weatherId) {
    const w = ['night', 'sunset', 'rain'].includes(weatherId) ? weatherId : 'night';
    this.weatherId = w;
    if (this.mode !== 'house') {
      this.setVenue(this.venueId);
    }
  }

  setMatchAtmosphere(opts = {}) {
    if (opts.weather) this.weatherId = opts.weather;
    if (typeof opts.isDerby === 'boolean') this.isDerbyMatch = opts.isDerby;
    if (Array.isArray(opts.partners)) this.partnersConfig = opts.partners;
    if (typeof opts.partnerChemistryMult === 'number') this.partnerChemistryMult = opts.partnerChemistryMult;
    if (opts.homeKitPattern) this.homeKitPattern = opts.homeKitPattern;
    if (opts.oppKitPattern) this.oppKitPattern = opts.oppKitPattern;

    // Recolor ~68% of stadium crowd to home club colors!
    if (this.crowdTorsos && this.crowdArms && opts.homeColor) {
      const homeC = new THREE.Color(opts.homeColor);
      const trimC = new THREE.Color(opts.trimColor || '#f8fafc');
      const neutral = ['#e2e8f0', '#1e293b', '#334155', '#475569'];
      const oppC = opts.oppColor ? new THREE.Color(opts.oppColor) : null;
      const tmp = new THREE.Color();
      for (let i = 0; i < this.crowdData.length; i += 1) {
        const r = Math.random();
        if (r < 0.56) tmp.copy(homeC);
        else if (r < 0.72) tmp.copy(trimC);
        else if (oppC && r < 0.84 && this.isDerbyMatch) tmp.copy(oppC);
        else tmp.set(neutral[i % neutral.length]);
        this.crowdTorsos.setColorAt(i, tmp);
        this.crowdArms.setColorAt(i * 2, tmp);
        this.crowdArms.setColorAt(i * 2 + 1, tmp);
      }
      this.crowdTorsos.instanceColor.needsUpdate = true;
      this.crowdArms.instanceColor.needsUpdate = true;
    }
    this.setVenue(this.venueId);
  }

  setVenue(venueId) {
    const v = ['street', 'terrao', 'academy', 'stadium'].includes(venueId) ? venueId : 'stadium';
    this.venueId = v;

    const tex = this.getVenueTextures(v);
    const isRain = this.weatherId === 'rain';
    const isSunset = this.weatherId === 'sunset' || (v === 'terrao' && this.weatherId !== 'rain');
    const isNight = v === 'stadium' && this.weatherId === 'night';

    this.pitchMat.map = tex.colorTex;
    this.pitchMat.bumpMap = tex.bumpTex;
    this.pitchMat.roughness = isRain ? 0.42 : v === 'street' ? 0.92 : v === 'terrao' ? 0.95 : 0.82;
    this.pitchMat.metalness = isRain ? 0.14 : 0.04;
    this.pitchMat.needsUpdate = true;

    const skyKey = isRain ? 'rain' : isSunset ? 'sunset' : isNight ? 'night' : v === 'academy' || v === 'street' ? 'academy' : 'stadium';
    this.skyMat.map = this.getSkyTexture(skyKey);
    this.skyMat.needsUpdate = true;

    this.standsGroup.visible = v === 'stadium' || v === 'academy';
    this.terraoGroup.visible = v === 'terrao';
    this.streetGroup.visible = v === 'street';
    if (this.scout) this.scout.visible = v !== 'street';
    if (this.rainLines) this.rainLines.visible = isRain;
    this.floodBeams.forEach((b) => { b.visible = (isNight || isRain) && v === 'stadium'; });

    if (isRain) {
      this.scene.background.set('#0e1726');
      this.scene.fog.color.set('#1e293b');
      this.apronMat.color.set(v === 'street' ? '#1f2937' : v === 'terrao' ? '#4a2c17' : '#0f2918');
      this.hemiLight.color.set('#cbd5e1');
      this.hemiLight.groundColor.set('#0f172a');
      this.hemiLight.intensity = 0.82;
      this.sunLight.color.set('#e2e8f0');
      this.sunLight.intensity = 1.65;
      this.rimLight.color.set('#38bdf8');
      this.rimLight.intensity = 0.95;
    } else if (isSunset) {
      this.scene.background.set('#f59e0b');
      this.scene.fog.color.set('#d97706');
      this.apronMat.color.set(v === 'terrao' ? '#6c3b1f' : v === 'street' ? '#334155' : '#1b3e1b');
      this.hemiLight.color.set('#ffedd5');
      this.hemiLight.groundColor.set('#5a3019');
      this.hemiLight.intensity = 1.02;
      this.sunLight.color.set('#fb923c');
      this.sunLight.intensity = 2.35;
      this.rimLight.color.set('#fde68a');
      this.rimLight.intensity = 0.72;
    } else if (v === 'stadium') {
      this.scene.background.set('#0b1426');
      this.scene.fog.color.set('#0b1426');
      this.apronMat.color.set('#143018');
      this.hemiLight.color.set('#dbeafe');
      this.hemiLight.groundColor.set('#162e19');
      this.hemiLight.intensity = 0.92;
      this.sunLight.color.set('#f8fafc');
      this.sunLight.intensity = 2.08;
      this.rimLight.color.set('#a3e635');
      this.rimLight.intensity = 0.74;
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

    this.netTopGeo = new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_DEPTH, 14, 6);
    this.netTopBasePos = new Float32Array(this.netTopGeo.attributes.position.array);
    const netTop = new THREE.Mesh(this.netTopGeo, netMat);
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
      new THREE.MeshStandardMaterial({ map: createBallTexture(), roughness: 0.3, metalness: 0.12 })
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
    this.ballTrailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#a3e635', transparent: true, opacity: 0.78 }));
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

    // Subtle ground shadow beneath 3D trajectory preview ribbon for depth clarity
    const shGeo = new THREE.BufferGeometry();
    shGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 3), 3));
    shGeo.setDrawRange(0, 0);
    this.trajectoryShadowLine = new THREE.Line(
      shGeo,
      new THREE.LineBasicMaterial({ color: '#020617', transparent: true, opacity: 0.48 })
    );
    this.trajectoryShadowLine.visible = false;
    this.pitchRootGroup.add(this.trajectoryShadowLine);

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
    const kitPattern = player.kitPattern || this.homeKitPattern || getClubKitPattern(player.clubCode || kit.id);

    const buildHero = () =>
      buildPlayerModel({
        ...player,
        jerseyName: player.name || '',
        kitPattern,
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
    this.queuedOneTouch = null;
    this.kickAnimActor = null;
    this.aiActionState = null;
    this.heroTouchedInPlay = false;
    this.tackleWonInPlay = false;
    this.aimingElapsed = 0;
    this.goalReplayFrames = [];
    this.replayState = { active: false, index: 0, accum: 0, goalSide: 1 };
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
    this.previewPassTarget = null;
    if (this.trajectoryRibbon) this.trajectoryRibbon.visible = false;
    if (this.trajectoryShadowLine) this.trajectoryShadowLine.visible = false;
    if (this.goalStar) this.goalStar.visible = false;
  }

  triggerCreatorPreview(pose = null, zoomFace = null) {
    if (pose) {
      this.creatorPreviewPose = pose;
      this.creatorPreviewTimer = 1.65;
    }
    if (typeof zoomFace === 'boolean') {
      this.creatorZoomFace = zoomFace;
    }
    if (this.mode === 'creator') {
      if (this.creatorZoomFace) {
        this.camPosGoal.set(0, 1.52, 5.85);
        this.camLookGoal.set(0, 0.12, -1.0);
      } else {
        this.camPosGoal.set(0, 1.35, 9.0);
        this.camLookGoal.set(0, -1.42, -1.0);
      }
    }
  }

  setMode(newMode) {
    this.mode = newMode;
    this.isDrawing = false;
    this.swipePoints = [];
    this.lastLiveMetrics = null;
    this.queuedOneTouch = null;
    this.kickAnimActor = null;
    this.aiActionState = null;
    this.previewPassTarget = null;
    this.replayState.active = false;
    this.clearGestureCanvas();
    this.hideTrajectoryRibbon();
    this.clearBallTrail();

    if (newMode === 'house') {
      this.pitchRootGroup.visible = false;
      this.houseRootGroup.visible = true;
      this.setHouseNightMode(this.houseNightMode);
      this.updateHouseCameraFraming(true);
      return;
    }

    // ALWAYS restore full viewport projection when leaving Casa 3D!
    this.camera.clearViewOffset?.();
    this.camera.aspect = (window.innerWidth || 390) / Math.max(1, window.innerHeight || 780);
    this.camera.updateProjectionMatrix();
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
      this.creatorPreviewTimer = 0;
      this.creatorPreviewPose = 'idle';
      this.creatorZoomFace = false;
      if (this.hero) {
        this.hero.visible = true;
        this.hero.position.set(0, 0, -1.0);
        this.hero.rotation.y = this.creatorYaw;
      }
      this.ball.visible = true;
      this.ballPos.set(0.68, BALL_RADIUS, -1.15);
      this.goalkeeper.visible = false;
      this.crowdExcitement = 0.16;
      this.camPosGoal.set(0, 1.35, 9.0);
      this.camLookGoal.set(0, -1.42, -1.0);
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

  getPartnerMeta(jerseyNumber) {
    return (this.partnersConfig || []).find((p) => Number(p.number) === Number(jerseyNumber)) || null;
  }

  spawnTeammate(kit, jerseyNumber, skinTone, hairStyle, x, z, runTargetX, runTargetZ, overrideName = '') {
    const partner = this.getPartnerMeta(jerseyNumber);
    const displayName = overrideName || partner?.name || '';
    const kitPattern = this.homeKitPattern || getClubKitPattern(kit.id);
    const mate = buildPlayerModel({
      shirtColor: kit.shirt,
      trimColor: kit.trim,
      shortsColor: kit.shorts,
      socksColor: kit.socks,
      numberColor: kit.numberColor,
      jerseyNumber,
      jerseyName: displayName,
      kitPattern,
      skinTone: partner?.skinTone || skinTone,
      hairStyle: partner?.hairStyle || hairStyle,
      position: jerseyNumber === 9 ? 'CA' : jerseyNumber === 4 ? 'ZAG' : 'MC'
    });
    mate.position.set(x, 0, z);
    mate.userData.isHero = false;
    mate.userData.label = jerseyNumber;
    mate.userData.partnerName = displayName;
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

  rewindCurrentPlay() {
    if (!this.lastPlaySnapshot) return false;
    this.setupPlay({ ...this.lastPlaySnapshot, isRewind: true });
    return true;
  }

  setupPlay(playInput) {
    this.clearDynamicActors();
    const normalizedType =
      playInput.type === 'shot' ? 'attack'
        : playInput.type === 'pass' ? 'playmaker'
          : playInput.type === 'dribble' ? 'attack'
            : (playInput.type || 'attack');
    const play = { ...playInput, type: normalizedType };
    if (!playInput.isRewind) {
      this.lastPlaySnapshot = { ...play };
    }

    if (play.weather) this.weatherId = play.weather;
    if (play.venue) {
      this.setVenue(play.venue);
    } else {
      this.setVenue(this.venueId);
    }
    this.camera.clearViewOffset?.();
    this.camera.aspect = (window.innerWidth || 390) / Math.max(1, window.innerHeight || 780);
    this.camera.updateProjectionMatrix();
    this.pitchRootGroup.visible = true;
    this.houseRootGroup.visible = false;

    this.mode = 'play';
    this.currentPlay = play;
    this.playClock = 0;
    this.aimingElapsed = 0;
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
    const oppPattern = this.oppKitPattern || getClubKitPattern(oppKit.shirtColor);

    const makeOpp = (num, skin, x, z, role = 'cover') => {
      const def = buildPlayerModel({ ...oppKit, jerseyNumber: num, skinTone: skin, kitPattern: oppPattern, position: num <= 5 ? 'ZAG' : 'MC' });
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
      play.objective = 'zone';
      play.minPasses = 1;
      play.zoneBounds = play.zoneBounds || { minX: -10.5, maxX: 10.5, minZ: -15.5, maxZ: -10.5 };
      this.tacticalZoneGroup.visible = true;
      this.tacticalZoneGroup.position.set(0, 0, -13.0);

      this.hero.position.set(0, 0, 1.2);
      this.hero.rotation.y = 0;
      this.hero.userData.runTargetX = -1.2;
      this.hero.userData.runTargetZ = -11.4;

      const m8 = this.spawnTeammate(kit, 8, '#be7d52', 'short', -2.7, -5.0, -2.4, -8.4);
      const m7 = this.spawnTeammate(kit, 7, '#f2c9a8', 'fade', 2.7, -5.4, 2.4, -8.8);
      const m9 = this.spawnTeammate(kit, 9, '#8e5531', 'mohawk', 0.2, -10.8, 0.0, -13.4);
      this.teamActors = [this.hero, m8, m7, m9];

      makeOpp(6, '#dfa97f', -0.7, -3.6, 'presser');
      makeOpp(5, '#59331d', 1.1, -6.8, 'cover');
      makeOpp(4, '#be7d52', -1.9, -9.6, 'cover');
      makeOpp(3, '#f2c9a8', 2.1, -10.0, 'cover');

      this.controlledActor = this.hero;
      this.heroTouchedInPlay = true;
      this.playState = 'aiming';
    } else if (play.type === 'playmaker') {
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
    } else if (play.type === 'corner') {
      // Corner Kick: YOU (this.hero) take the corner and cross to teammates who finish automatically!
      const side = Math.random() > 0.5 ? 1 : -1;
      this.hero.position.set(side * 12.6, 0, -15.6);
      this.hero.rotation.y = Math.atan2(side * 12.6, -1.8);
      this.hero.userData.runTargetX = side * 10.6;
      this.hero.userData.runTargetZ = -14.2;

      const m9 = this.spawnTeammate(kit, 9, '#be7d52', 'short', side * 1.2, -11.6, side * 0.7, -14.4);
      const m8 = this.spawnTeammate(kit, 8, '#dfa97f', 'short', side * -1.1, -10.8, side * -0.5, -13.9);
      const m4 = this.spawnTeammate(kit, 4, '#8e5531', 'fade', -side * 2.4, -12.2, -side * 1.6, -14.5);
      this.teamActors = [this.hero, m9, m8, m4];

      makeOpp(3, '#be7d52', side * -0.1, -13.0, 'cover');
      makeOpp(4, '#f2c9a8', side * 2.2, -13.8, 'cover');
      makeOpp(5, '#59331d', -side * 1.9, -13.6, 'cover');

      this.controlledActor = this.hero;
      this.heroTouchedInPlay = true;
      this.playState = 'aiming';
      this.ballPos.set(side * 12.1, BALL_RADIUS, -15.3);
      this.camPosGoal.set(side * 15.8, 6.2, -11.2);
      this.camLookGoal.set(0, 1.0, -14.4);
      this.ball.position.copy(this.ballPos);
      this.syncTacticalRingsAndArrows();
      this.audio?.setCrowdTension(0.62);
      this.callbacks.onPlayStateChange?.(this.playState);
      return;
    } else if (play.type === 'counter') {
      // Fast-break 2v1 Counter-Attack! GK rushes out begging for Chip Shot or tap-to-pass assist!
      const side = Math.random() > 0.5 ? 1 : -1;
      this.hero.position.set(side * -1.4, 0, -5.6);
      this.hero.rotation.y = 0;
      this.hero.userData.runTargetX = side * -1.1;
      this.hero.userData.runTargetZ = -12.2;

      const m9 = this.spawnTeammate(kit, 9, '#be7d52', 'short', side * 2.4, -7.2, side * 1.8, -13.4);
      this.teamActors = [this.hero, m9];

      makeOpp(4, '#59331d', side * 0.5, -9.8, 'presser');
      this.goalkeeper.position.set(side * -0.2, 0, GOAL_Z + 2.8);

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

      const attacker = buildPlayerModel({ ...oppKit, jerseyNumber: 9, skinTone: '#be7d52', hairStyle: 'mohawk', bootColor: '#facc15', kitPattern: oppPattern, position: 'CA' });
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
      // Hero ALWAYS starts in control! Tap a teammate for an instant AI finish (assist!).
      const side = Math.random() > 0.5 ? 1 : -1;
      this.hero.position.set(side * -0.9, 0, -4.4);
      this.hero.rotation.y = 0;
      this.hero.userData.runTargetX = 0;
      this.hero.userData.runTargetZ = -12.2;

      const m9 = this.spawnTeammate(kit, 9, '#be7d52', 'short', side * 2.4, -8.6, side * 1.5, -13.4);
      const m7 = this.spawnTeammate(kit, 7, '#f2c9a8', 'fade', side * -2.6, -8.0, side * -1.8, -13.1);
      const m8 = this.spawnTeammate(kit, 8, '#dfa97f', 'short', side * 0.8, -6.2, side * 0.4, -11.8);
      this.teamActors = [this.hero, m9, m7, m8];
      this.controlledActor = this.hero;
      this.heroTouchedInPlay = true;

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
    const isCounter = this.currentPlay?.type === 'counter';
    this.camPosGoal.set(
      actor.position.x * 0.22,
      isPen ? 4.4 : isBuildup ? 9.0 : isCounter ? 7.2 : 7.8,
      actor.position.z + (isPen ? 8.2 : isBuildup ? 14.5 : isCounter ? 12.2 : 13.4)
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
    let bestPx = 68;
    for (const actor of this.teamActors) {
      if (actor === this.controlledActor) continue;
      const spTorso = this.projectWorldToScreen(new THREE.Vector3(actor.position.x, 1.05, actor.position.z));
      const spBadge = this.projectWorldToScreen(new THREE.Vector3(actor.position.x, 2.15, actor.position.z));
      let d = Infinity;
      if (spTorso) d = Math.min(d, Math.hypot(clientX - spTorso.x, clientY - spTorso.y));
      if (spBadge) d = Math.min(d, Math.hypot(clientX - spBadge.x, clientY - spBadge.y));
      if (d < bestPx) {
        bestPx = d;
        best = actor;
      }
    }
    if (best) return best;

    const hitGround = this.raycastScreenPoint(clientX, clientY, this._groundPlane);
    if (hitGround) {
      let bestM = 2.8;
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

  launchSmartPassToActor(targetActor, forceLoft = false) {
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

    const highCross = forceLoft || dist > 12.5 || (Math.abs(this.ballPos.x) > 7.2 && targetActor.position.z < -11.5);
    const lofted = highCross || blockedLane;
    const horizSpeed = clamp(12.6 + dist * 0.35, 11.8, 18.8);
    const flightT = lofted
      ? clamp(dist / (forceLoft ? 6.8 : 7.4), 1.12, 1.42)
      : clamp(dist / horizSpeed, 0.32, 1.05);

    const vx = ((tx - this.ballPos.x) / flightT) * (1 + 0.5 * AIR_DRAG * flightT);
    const vz = ((tz - this.ballPos.z) / flightT) * (1 + 0.5 * AIR_DRAG * flightT);
    const vy = lofted
      ? 0.5 * GRAVITY * flightT * (1 + 0.5 * AIR_DRAG * flightT) + (forceLoft ? 0.95 : 0.62)
      : clamp(0.5 * GRAVITY * flightT * 0.28, 1.25, 3.2);

    this.fireBall(
      new THREE.Vector3(vx, vy, vz),
      new THREE.Vector3(forceLoft ? 2.4 : 1.2, 0, 0),
      'pass',
      targetActor,
      new THREE.Vector3(tx, 0, tz),
      Math.round(Math.hypot(vx, vy * 0.4, vz) * 3.6),
      forceLoft ? 22 : 0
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
    const isBuildupOnly = this.currentPlay?.type === 'buildup';
    const isPenalty = this.currentPlay?.type === 'penalty';

    const aimInGoalMouth =
      !isBuildupOnly &&
      dy < -24 &&
      (
        (hitGoal && hitGoal.y >= 0.0 && hitGoal.y <= GOAL_HEIGHT + 2.8 && Math.abs(hitGoal.x) <= GOAL_WIDTH * 1.18) ||
        (hitGround && hitGround.z <= GOAL_Z + 1.5 && Math.abs(hitGround.x) <= GOAL_WIDTH * 1.18)
      );

    // 1. Swipe ends near teammate (world ground OR screen-space) OR points along swipe vector toward teammate
    if (!isPenalty && this.teamActors.length > 1) {
      const sdx = metrics.last.x - metrics.first.x;
      const sdy = metrics.last.y - metrics.first.y;
      const sLen = Math.hypot(sdx, sdy);
      const sux = sLen > 1 ? sdx / sLen : 0;
      const suy = sLen > 1 ? sdy / sLen : -1;

      let bestMate = null;
      let bestScore = Infinity;
      let bestLead = null;

      for (const actor of this.teamActors) {
        if (actor === this.controlledActor) continue;
        const leadX = actor.userData.runTargetX != null
          ? actor.position.x + (actor.userData.runTargetX - actor.position.x) * 0.2
          : actor.position.x;
        const leadZ = actor.userData.runTargetZ != null
          ? actor.position.z + (actor.userData.runTargetZ - actor.position.z) * 0.2
          : actor.position.z;

        // Ground-plane match
        if (hitGround && hitGround.z > GOAL_Z + 1.0) {
          const gd = Math.min(
            Math.hypot(hitGround.x - actor.position.x, hitGround.z - actor.position.z),
            Math.hypot(hitGround.x - leadX, hitGround.z - leadZ)
          );
          const gThresh = isBuildupOnly ? 4.8 : 4.0;
          if (gd < gThresh && gd * 16 < bestScore) {
            bestScore = gd * 16;
            bestMate = actor;
            bestLead = new THREE.Vector3(clamp(leadX, -15, 15), 0, clamp(leadZ, GOAL_Z + 2.0, 2.5));
          }
        }

        // Screen-space endpoint & directional cone match
        const sp = this.projectWorldToScreen(new THREE.Vector3(actor.position.x, 1.05, actor.position.z));
        if (sp) {
          const endPx = Math.hypot(metrics.last.x - sp.x, metrics.last.y - sp.y);
          if (endPx <= 72 && endPx < bestScore) {
            bestScore = endPx;
            bestMate = actor;
            bestLead = new THREE.Vector3(clamp(leadX, -15, 15), 0, clamp(leadZ, GOAL_Z + 2.0, 2.5));
          } else if (sLen >= 24 && (!aimInGoalMouth || isBuildupOnly || this.currentPlay?.type === 'corner' || this.currentPlay?.type === 'playmaker')) {
            const vx = sp.x - metrics.first.x;
            const vy = sp.y - metrics.first.y;
            const vLen = Math.hypot(vx, vy);
            if (vLen >= 18) {
              const dot = (vx * sux + vy * suy) / vLen;
              const segDist = Math.abs(vx * (-suy) + vy * sux);
              if (dot >= 0.88 && segDist <= 58 && segDist + 20 < bestScore) {
                bestScore = segDist + 20;
                bestMate = actor;
                bestLead = new THREE.Vector3(clamp(leadX, -15, 15), 0, clamp(leadZ, GOAL_Z + 2.0, 2.5));
              }
            }
          }
        }
      }

      if (bestMate) {
        return { kind: 'pass', targetActor: bestMate, hitGround: bestLead || hitGround, hitGoal };
      }
    }

    // 2. Shot toward goal!
    if (aimInGoalMouth || isPenalty || (this.currentPlay?.type === 'freekick' && dy < -28 && (!hitGround || hitGround.z < -11))) {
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
    const wetBoost = this.weatherId === 'rain' ? 1.05 : 1.0;

    if (intent.kind === 'pass') {
      const t = intent.hitGround || intent.targetActor?.position || new THREE.Vector3(0, 0, -10);
      const targetX = clamp(t.x, -15, 15);
      const targetZ = clamp(t.z, GOAL_Z + 2.0, 2.5);
      const dx = targetX - this.ballPos.x;
      const dz = targetZ - this.ballPos.z;
      const dist = Math.max(2.0, Math.hypot(dx, dz));
      const highCross = dist > 12.5 || (Math.abs(this.ballPos.x) > 7.2 && targetZ < -11.5);
      const horizSpeed = (10.5 + metrics.power01 * 9.5) * wetBoost;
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
        target: new THREE.Vector3(targetX, 0, targetZ),
        style: highCross ? 'loft' : 'pass'
      };
    }

    const hitGoal = intent.hitGoal;
    const targetX = hitGoal ? clamp(hitGoal.x, -GOAL_WIDTH * 0.9, GOAL_WIDTH * 0.9) : 0;
    let targetY = hitGoal ? clamp(hitGoal.y, 0.24, GOAL_HEIGHT + 2.0) : 1.35;
    const gkOffLine = this.goalkeeper?.visible && this.goalkeeper.position.z > GOAL_Z + 1.5;
    const isChip = Boolean(
      (gkOffLine && metrics.power01 < 0.64 && targetY > 1.05) ||
      (metrics.arcLength < 155 && metrics.normCurveMag > 0.24 && targetY > 1.35)
    );
    const isTrivela = !isChip && metrics.normCurveMag > 0.46;

    const dz = Math.min(-2.0, GOAL_Z - this.ballPos.z);
    if (isChip) {
      const flightT = clamp(Math.abs(dz) / 8.2, 0.85, 1.45);
      const dragComp = 1 + 0.5 * AIR_DRAG * flightT;
      const vx = ((targetX - this.ballPos.x) / flightT) * dragComp;
      const vz = (dz / flightT) * dragComp;
      const vy = 0.5 * GRAVITY * flightT * (1 + 0.3 * AIR_DRAG * flightT) + (targetY - this.ballPos.y) / flightT + 0.42;
      return {
        vel: new THREE.Vector3(vx, clamp(vy, 4.6, 10.2), vz),
        omega: new THREE.Vector3(-4.2, metrics.signedBow * 4.5, 0),
        speedKmh: Math.round(Math.hypot(vx, vy * 0.55, vz) * 3.6),
        curvePct: Math.round(metrics.normCurveMag * 100),
        target: new THREE.Vector3(targetX, targetY, GOAL_Z),
        style: 'chip'
      };
    }

    // Realistic shot physics: ~55..106 km/h, curve trade-off, low-driven grass-skimmer, & power dispersion
    const rawPowerSpeed = 15.2 + Math.pow(metrics.power01, 0.92) * 14.2;
    const styleSpeedMult = isTrivela ? 0.94 : metrics.normCurveMag > 0.24 ? 0.90 : 1.0;
    const forwardSpeed = rawPowerSpeed * styleSpeedMult * finishStat * wetBoost;

    if (metrics.power01 > 0.88 && metrics.normCurveMag < 0.16) {
      const dispAmp = (100 - attrs.finish) * 0.007 * (metrics.power01 - 0.85) * 6;
      targetY = clamp(targetY + (Math.random() - 0.32) * dispAmp, 0.24, GOAL_HEIGHT + 1.6);
    }

    const flightT = clamp(Math.abs(dz) / forwardSpeed, 0.28, 1.75);
    const dragFactor = (AIR_DRAG * flightT) / Math.max(0.001, 1 - Math.exp(-AIR_DRAG * flightT));
    const omegaY = metrics.signedBow * 20.5 * curveStat;
    const approxAx = -omegaY * this.magnusCoeff * forwardSpeed;
    const vx = ((targetX - this.ballPos.x) / flightT) * dragFactor - 0.51 * approxAx * flightT;
    const vz = (dz / flightT) * dragFactor;
    const topspinX = metrics.power01 > 0.55 ? (metrics.power01 - 0.45) * 6.8 : 0.6;
    let vy = ((targetY - this.ballPos.y) * (1 + 0.35 * AIR_DRAG * flightT) + 0.5 * (GRAVITY + topspinX * 0.22) * flightT * flightT) / flightT;
    vy = targetY < 0.72 ? clamp(vy, 0.42, 3.8) : clamp(vy, 0.9, 11.4);
    return {
      vel: new THREE.Vector3(vx, vy, vz),
      omega: new THREE.Vector3(topspinX, omegaY, -omegaY * 0.25),
      speedKmh: Math.round(Math.hypot(vx, vy * 0.5, vz) * 3.6),
      curvePct: Math.round(metrics.normCurveMag * 100),
      target: new THREE.Vector3(targetX, targetY, GOAL_Z),
      style: isTrivela ? 'trivela' : 'shot'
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

    // Projected ground shadow beneath the arc!
    if (this.trajectoryShadowLine) {
      const shArr = this.trajectoryShadowLine.geometry.attributes.position.array;
      const shCount = Math.min(40, count);
      for (let i = 0; i < shCount; i += 1) {
        shArr[i * 3] = pts3D[i].x;
        shArr[i * 3 + 1] = 0.04;
        shArr[i * 3 + 2] = pts3D[i].z;
      }
      this.trajectoryShadowLine.geometry.attributes.position.needsUpdate = true;
      this.trajectoryShadowLine.geometry.setDrawRange(0, shCount);
      this.trajectoryShadowLine.visible = shCount >= 2;
    }
  }

  updatePreviewRibbon(metrics) {
    const intent = this.resolveSwipeIntent(metrics);
    this.previewPassTarget = intent.kind === 'pass' ? intent.targetActor : null;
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
    const color =
      traj.style === 'chip' || traj.style === 'loft' ? '#38bdf8'
        : traj.style === 'trivela' ? '#facc15'
          : intent.kind === 'pass' ? '#a3e635' : '#ffffff';
    this.updateTrajectoryRibbon(pts, color);
    if (intent.kind === 'shot' && goalHit && Math.abs(goalHit.x) <= GOAL_WIDTH * 0.56 && goalHit.y >= 0.08 && goalHit.y <= GOAL_HEIGHT + 0.1) {
      this.goalStar.visible = true;
      this.goalStar.position.set(goalHit.x, goalHit.y, GOAL_Z + 0.08);
    } else {
      this.goalStar.visible = false;
    }
  }

  fireBall(vel, omega, kind, targetActor, passTargetVec, speedKmh, curvePct, styleTag = 'shot', isOneTouch = false, kickerOverride = null) {
    const kicker = kickerOverride || this.controlledActor || this.hero;
    this.lastKickerActor = kicker;
    this.kickAnimActor = kicker;
    if (kicker === this.hero) this.heroTouchedInPlay = true;
    this.activeKickKind = kind;
    this.passTargetActor = targetActor;
    if (passTargetVec) this.passTarget.copy(passTargetVec);
    this.ballVel.copy(vel);
    if (isOneTouch && kind === 'shot') this.ballVel.multiplyScalar(1.09);
    this.ballOmega.copy(omega);
    this.ballCurved = curvePct;
    this.playState = 'flight';
    this.playClock = 0;
    this.aimingElapsed = 0;
    this.kickAnimTimer = 0.001;
    this.kickAnimKind =
      kind === 'pass' ? 'passPush'
        : this.nextShotAirborne === 'bicycle' ? 'bicycle'
          : this.nextShotAirborne === 'header' ? 'header'
            : this.nextShotAirborne === 'volley' ? 'volley'
              : styleTag === 'chip' ? 'chipShot'
                : styleTag === 'trivela' ? 'trivela'
                  : 'kick';
    this.nextShotAirborne = null;
    this.goalReplayFrames = [];
    this.teamRings.forEach((r) => { r.visible = false; });
    this.teamArrows.forEach((a) => { a.visible = false; });
    this.hideTrajectoryRibbon();
    this.clearBallTrail();
    this.callbacks.onPlayStateChange?.('flight');

    // Realistic human goalkeeper reaction & dive physics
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
        const isAssistedFinish = kicker !== this.hero && this.previousPasserActor === this.hero;
        // Straight-line initial read (fooled temporarily by heavy Magnus curve!)
        const straightX = this.ballPos.x + (this.ballVel.x / Math.max(4, Math.abs(this.ballVel.z))) * Math.abs((GOAL_Z + 0.55) - this.ballPos.z);
        const initialReadX = straightX * 0.58 + predX * 0.42;

        let spread = (this.currentPlay?.type === 'penalty' ? 2.4 : 1.32 / Math.max(0.85, diff * 0.95)) + (curvePct / 100) * 0.95;
        if (isAssistedFinish) spread *= 1.45;
        const errOffset = (Math.random() - 0.5) * spread;
        const tgtX = clamp(initialReadX + errOffset, -GOAL_WIDTH * 0.48, GOAL_WIDTH * 0.48);
        const finalPredX = clamp(predX + errOffset * 0.55, -GOAL_WIDTH * 0.48, GOAL_WIDTH * 0.48);

        const wrongFoot =
          Math.sign(predX - this.goalkeeper.position.x) !== 0 &&
          Math.sign(this.gkLateralVel) === -Math.sign(predX - this.goalkeeper.position.x) &&
          Math.abs(this.gkLateralVel) > 0.4;
        const baseDelay = clamp(0.22 - (diff - 1.0) * 0.05, 0.16, 0.29);
        const delay =
          baseDelay +
          (this.currentPlay?.type === 'freekick' ? 0.055 : 0) +
          (isAssistedFinish ? 0.085 : 0) +
          (wrongFoot ? 0.065 : 0);

        const maxDiveSpeed = 5.15 * clamp(diff, 0.86, 1.2);
        const diveDist = Math.abs(tgtX - this.goalkeeper.position.x);
        const duration = Math.max(diveDist / maxDiveSpeed, clamp((arrivalT - delay) * 0.94, 0.30, 0.86));

        this.gkState = {
          active: true,
          startX: this.goalkeeper.position.x,
          targetX: tgtX,
          finalPredX,
          targetY: predY,
          delay,
          elapsed: 0,
          duration,
          maxDiveSpeed,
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

  executeTeammateAiFinish(shooter, aerialType = null) {
    if (!shooter) return;
    // User ALWAYS stays locked to their own created athlete!
    this.controlledActor = this.hero;
    this.previousPasserActor = this.hero;

    const launchY = aerialType === 'header' ? 1.55 : (aerialType === 'bicycle' || aerialType === 'volley') ? 1.15 : BALL_RADIUS;
    this.ballPos.set(shooter.position.x, launchY, shooter.position.z - 0.55);

    const gkX = this.goalkeeper?.position.x || 0;
    const gkZ = this.goalkeeper?.position.z ?? (GOAL_Z + 0.55);
    const aimSide = Math.abs(gkX) > 0.25 ? -Math.sign(gkX) : (shooter.position.x >= 0 ? -1 : 1);
    const isGkOut = gkZ > GOAL_Z + 1.85 && shooter.position.z > -12.5;
    const targetX = clamp(aimSide * (2.05 + Math.random() * 0.65), -2.85, 2.85);
    const targetY = isGkOut
      ? 1.95
      : aerialType === 'header'
        ? 1.28
        : (aerialType === 'bicycle' || aerialType === 'volley')
          ? 1.58
          : (0.95 + Math.random() * 0.95);

    const dx = targetX - this.ballPos.x;
    const dz = (GOAL_Z - 0.25) - this.ballPos.z;
    const dist = Math.hypot(dx, dz);
    const flightT = isGkOut ? clamp(dist / 12.5, 0.62, 1.05) : clamp(dist / 23.5, 0.28, 0.68);
    const vx = (dx / flightT) * (1 + 0.5 * AIR_DRAG * flightT);
    const vz = (dz / flightT) * (1 + 0.5 * AIR_DRAG * flightT);
    const vy = ((targetY - this.ballPos.y) + 0.5 * GRAVITY * flightT * flightT) / flightT;

    this.nextShotAirborne = (aerialType && aerialType !== 'chestTrap') ? aerialType : null;
    shooter.rotation.y = Math.atan2(-dx, -dz);
    const speedKmh = Math.round(Math.hypot(vx, vy * 0.4, vz) * 3.6);
    this.fireBall(
      new THREE.Vector3(vx, vy, vz),
      new THREE.Vector3(isGkOut ? 2.5 : 0.6, aimSide * 2.2, 0),
      'shot',
      null,
      new THREE.Vector3(targetX, targetY, GOAL_Z),
      speedKmh,
      18,
      isGkOut ? 'chip' : 'shot',
      true,
      shooter
    );
  }

  executeTeammateWallPass(passer) {
    if (!passer || !this.hero) return;
    this.controlledActor = this.hero;
    this.previousPasserActor = passer;

    const tx = clamp(this.hero.position.x * 0.7, -6.5, 6.5);
    const tz = clamp(Math.min(this.hero.position.z - 2.6, passer.position.z - 1.8), GOAL_Z + 3.2, -3.5);
    this.hero.userData.runTargetX = tx;
    this.hero.userData.runTargetZ = tz;

    this.ballPos.set(passer.position.x, BALL_RADIUS, passer.position.z - 0.5);
    const dx = tx - this.ballPos.x;
    const dz = tz - this.ballPos.z;
    const dist = Math.hypot(dx, dz);

    const segA = { x: this.ballPos.x, y: 0, z: this.ballPos.z };
    const segB = { x: tx, y: 0, z: tz };
    const blocked = this.opponents.some((def) => {
      const p = { x: def.position.x, y: 0, z: def.position.z };
      if (Math.hypot(p.x - segA.x, p.z - segA.z) < 0.7) return false;
      return pointToSegmentDistSq(p, segA, segB) < 1.65 * 1.65;
    });

    const flightT = blocked ? clamp(dist / 7.8, 0.92, 1.32) : clamp(dist / 13.5, 0.36, 0.92);
    const vx = (dx / flightT) * (1 + 0.5 * AIR_DRAG * flightT);
    const vz = (dz / flightT) * (1 + 0.5 * AIR_DRAG * flightT);
    const vy = blocked
      ? 0.5 * GRAVITY * flightT * (1 + 0.5 * AIR_DRAG * flightT) + 0.65
      : clamp(0.5 * GRAVITY * flightT * 0.3, 1.25, 2.8);

    passer.rotation.y = Math.atan2(-dx, -dz);
    const speedKmh = Math.round(Math.hypot(vx, vy * 0.4, vz) * 3.6);
    this.fireBall(
      new THREE.Vector3(vx, vy, vz),
      new THREE.Vector3(1.2, 0, 0),
      'pass',
      this.hero,
      new THREE.Vector3(tx, 0, tz),
      speedKmh,
      12,
      'pass',
      true,
      passer
    );
    this.callbacks.onPlayEvent?.({ type: 'wallPass', text: `TABELA! #${passer.userData.label} devolveu pra você!` });
  }

  advanceTacticalRunsAfterPass(receiver) {
    const baseZ = Math.max(GOAL_Z + 3.2, receiver.position.z - 5.2);
    let laneIdx = 0;
    const laneXs = [-4.0, 0.0, 4.0];
    for (const actor of this.teamActors) {
      if (actor === receiver) continue;
      actor.userData.runTargetX = clamp(laneXs[laneIdx % laneXs.length] + (Math.random() - 0.5) * 1.4, -10.5, 10.5);
      actor.userData.runTargetZ = clamp(baseZ - (actor.userData.isHero ? 1.2 : 0), GOAL_Z + 2.6, -4.0);
      laneIdx += 1;
    }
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
    this.tackleRing.visible = false;
    const p = this.tackleWindow.progress;
    const forgiving = (this.getActiveAttrs().tackle - 40) * 0.003;
    const attacker = this.opponents[0];
    this.audio?.playTackle();
    this.spawnTurfBurst(this.hero.position.clone(), 14);
    if (p >= 0.5 - forgiving && p <= 0.96 + forgiving) {
      // Score! Hero 2.0: Winning a tackle transitions straight into a live 2v1 Counter-Attack!
      this.tackleWonInPlay = true;
      if (attacker) {
        this.pitchRootGroup.remove(attacker);
        attacker.userData.dispose?.();
      }
      this.opponents = [];
      const kit = this.playerConfig?.customKit || getKitPreset(this.playerConfig?.kitId);
      const oppKit = this.computeOppKit(kit, this.currentPlay || {});
      const oppPattern = this.oppKitPattern || getClubKitPattern(oppKit.shirtColor);

      this.currentPlay = { ...this.currentPlay, type: 'counter' };
      this.hero.position.set(-0.9, 0, -4.2);
      this.hero.rotation.y = 0;
      const m9 = this.spawnTeammate(kit, 9, '#be7d52', 'short', 2.4, -7.8, 1.8, -13.4);
      this.teamActors = [this.hero, m9];

      const lastDef = buildPlayerModel({ ...oppKit, jerseyNumber: 4, skinTone: '#59331d', kitPattern: oppPattern, position: 'ZAG' });
      lastDef.position.set(0.6, 0, -10.8);
      lastDef.rotation.y = Math.PI;
      this.pitchRootGroup.add(lastDef);
      this.opponents.push(lastDef);

      this.goalkeeper.visible = true;
      this.goalkeeper.position.set(0, 0, GOAL_Z + 2.5);
      this.controlledActor = this.hero;
      this.placeBallAtActor(this.hero);
      this.frameCameraBehindActor(this.hero);
      this.playState = 'aiming';
      this.syncTacticalRingsAndArrows();
      this.callbacks.onPlayStateChange?.('aiming');
      this.callbacks.onPlayEvent?.({ type: 'tackleCounter', text: 'ROUBOU! Contra-ataque 2×1 — passe ou cavadinha!' });
    } else if (p < 0.5 - forgiving) {
      this.playState = 'resolved';
      this.audio?.playWhistle('foul');
      this.callbacks.onPlayResult?.({ outcome: 'foul', tackleWon: false, title: 'FALTA MARCADA', subtitle: 'Entrou cedo demais no lance', ratingDelta: -0.4, scoutDelta: -6, energyDelta: -7, variant: 'foul' });
    } else {
      this.playState = 'resolved';
      this.callbacks.onPlayResult?.({ outcome: 'dribbled', tackleWon: false, title: 'PASSOU BATIDO', subtitle: 'Bote atrasado', ratingDelta: -0.45, scoutDelta: -7, energyDelta: -6, variant: 'miss' });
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
    const color = this.weatherId === 'rain' ? '#bae6fd' : this.venueId === 'street' ? '#94a3b8' : this.venueId === 'terrao' ? '#a05d34' : '#2e6b27';
    const geo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: this.weatherId === 'rain', opacity: this.weatherId === 'rain' ? 0.72 : 1 });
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
    const extraConfetti = this.isDerbyMatch ? 24 : 0;
    const total = 32 + extraConfetti;
    const kit = this.playerConfig?.customKit || getKitPreset(this.playerConfig?.kitId);
    const c1 = this.isDerbyMatch ? (kit?.shirt || '#a3e635') : '#a3e635';
    const c2 = this.isDerbyMatch ? (kit?.trim || '#facc15') : '#facc15';
    for (let i = 0; i < total; i += 1) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : '#ffffff' }));
      m.position.copy(origin);
      m.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 10, 2.5 + Math.random() * 7, (Math.random() - 0.5) * 7.5);
      m.userData.life = this.isDerbyMatch ? 1.85 : 1.4;
      this.pitchRootGroup.add(m);
      this.particles.push(m);
    }
  }

  triggerCelebration(styleId) {
    const valid = ['cel_slide', 'cel_sky', 'cel_arms', 'cel_dance'].includes(styleId) ? styleId : 'cel_slide';
    const scorer = this.lastKickerActor || this.controlledActor || this.hero;
    if (scorer) {
      scorer.userData.celebrationStyle = valid;
      scorer.userData.lastPose = null;
    }
    if (this.hero) {
      this.hero.userData.celebrationStyle = valid;
    }
    this.crowdExcitement = 1.0;
    this.spawnGoalSparks(new THREE.Vector3(scorer?.position.x || 0, 1.4, scorer?.position.z || GOAL_Z));
  }

  playGoalReplay() {
    if (!this.lastGoalReplay || this.lastGoalReplay.length < 8) return false;
    this.replayState = {
      active: true,
      index: 0,
      accum: 0,
      goalSide: (this.lastGoalReplay[this.lastGoalReplay.length - 1]?.ball?.x || 0) >= 0 ? -1 : 1
    };
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.netWave = { active: true, time: 0, point: new THREE.Vector3(0, 1.2, GOAL_Z - GOAL_DEPTH) };
    return true;
  }

  resolvePlayOutcome(payload) {
    if (this.playState === 'resolved') return;
    this.playState = 'resolved';
    this.queuedOneTouch = null;
    this.teamRings.forEach((r) => { r.visible = false; });
    this.teamArrows.forEach((a) => { a.visible = false; });
    this.tacticalZoneGroup.visible = false;
    if (this.goalTriggered && this.goalReplayFrames.length >= 8) {
      this.lastGoalReplay = [...this.goalReplayFrames];
    }
    this.callbacks.onPlayResult?.({
      ...payload,
      tackleWon: Boolean(payload.tackleWon || this.tackleWonInPlay)
    });
  }

  updateFlight(dt) {
    this.playClock += dt;
    const subSteps = 4;
    const subDt = dt / subSteps;

    // Record compact Action-Cam replay snapshot!
    if (this.goalReplayFrames.length < 150) {
      this.goalReplayFrames.push({
        ball: this.ballPos.clone(),
        gkX: this.goalkeeper?.position.x || 0,
        gkZ: this.goalkeeper?.position.z || GOAL_Z + 0.55,
        gkActive: this.gkState.active,
        gkDir: this.gkState.diveDirX,
        gkProg: clamp(this.gkState.elapsed / Math.max(0.1, this.gkState.duration), 0, 1),
        gkH: this.gkState.heightFactor
      });
    }

    if (this.gkState.active && this.playClock > this.gkState.delay && this.goalkeeper) {
      this.gkState.elapsed += dt;
      if (this.playClock > this.gkState.delay + 0.14 && typeof this.gkState.finalPredX === 'number') {
        const adjMax = (this.gkState.maxDiveSpeed || 5.15) * 0.72 * dt;
        const delta = this.gkState.finalPredX - this.gkState.targetX;
        this.gkState.targetX += Math.sign(delta) * Math.min(Math.abs(delta), adjMax);
      }
      const prevGkX = this.goalkeeper.position.x;
      const p = clamp(this.gkState.elapsed / this.gkState.duration, 0, 1);
      this.goalkeeper.position.x = this.gkState.startX + (this.gkState.targetX - this.gkState.startX) * (1 - Math.pow(1 - p, 2.1));
      this.gkLateralVel = dt > 0.0001 ? (this.goalkeeper.position.x - prevGkX) / dt : 0;
      animateGoalkeeperDive(this.goalkeeper, this.gkState.diveDirX, p, this.gkState.heightFactor);
    } else if (this.goalkeeper?.visible && this.activeKickKind === 'pass') {
      // Goalkeeper shuffles laterally tracking the pass (real contrapé physics!)
      const prevGkX = this.goalkeeper.position.x;
      const desiredX = clamp(this.ballPos.x * 0.34, -1.75, 1.75);
      const dx = desiredX - this.goalkeeper.position.x;
      this.goalkeeper.position.x += Math.sign(dx) * Math.min(Math.abs(dx), 3.0 * dt);
      this.gkLateralVel = dt > 0.0001 ? (this.goalkeeper.position.x - prevGkX) / dt : 0;
      animatePlayerPose(this.goalkeeper, 'readyGk', this.time, dx);
    }

    // Move teammates & intended pass receiver dynamically toward the ball (boosted by duo chemistry!)
    const chemMult = this.partnerChemistryMult || 1.0;
    for (const actor of this.teamActors) {
      if (actor === this.lastKickerActor) continue;
      const tx = actor === this.passTargetActor && this.activeKickKind === 'pass' ? this.passTarget.x : (actor.userData.runTargetX ?? actor.position.x);
      const tz = actor === this.passTargetActor && this.activeKickKind === 'pass' ? this.passTarget.z : (actor.userData.runTargetZ ?? actor.position.z);
      const dx = tx - actor.position.x;
      const dz = tz - actor.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) {
        const spd = (actor === this.passTargetActor ? 5.6 : 2.4) * chemMult;
        actor.position.x += (dx / d) * spd * dt;
        actor.position.z += (dz / d) * spd * dt;
        actor.rotation.y = Math.atan2(-dx, -dz);
        actor.userData.stridePhase = (actor.userData.stridePhase || 0) + spd * dt * 3.5;
        animatePlayerPose(actor, 'run', this.time);
      } else {
        animatePlayerPose(actor, 'callForBall', this.time);
      }
    }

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
        this.ballVel.x *= this.weatherId === 'rain' ? 0.94 : 0.88;
        this.ballVel.z *= this.weatherId === 'rain' ? 0.96 : 0.9;
        if (this.weatherId === 'rain' && Math.abs(this.ballVel.y) > 1.2) {
          this.spawnTurfBurst(this.ballPos.clone(), 4);
        }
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
        // Pass reception check (user ONLY ever controls this.hero!)
        for (const receiver of this.teamActors) {
          if (receiver === this.lastKickerActor) continue;
          const dist = Math.hypot(this.ballPos.x - receiver.position.x, this.ballPos.z - receiver.position.z);
          if (dist < 1.48 && this.ballPos.y < 2.25) {
            this.chainPasses += 1;
            this.previousPasserActor = this.lastKickerActor;
            this.controlledActor = this.hero;

            const ballY = this.ballPos.y;
            const inBox = receiver.position.z < -9.5;
            const aerialType =
              ballY > 1.5 && inBox ? (Math.random() < 0.25 ? 'bicycle' : 'header')
                : ballY > 0.9 && inBox ? 'volley'
                  : ballY > 1.15 ? 'chestTrap'
                    : null;
            receiver.userData.trapTimer = 0.28;
            receiver.userData.trapPose = aerialType === 'chestTrap' ? 'chestTrap' : 'trap';
            this.passTargetActor = null;
            this.ballVel.set(0, 0, 0);
            this.ballOmega.set(0, 0, 0);
            this.audio?.playKick(0.35);

            // Check NON-GOAL tactical buildup objective!
            const zb = this.currentPlay?.zoneBounds;
            if (
              this.currentPlay?.objective === 'zone' &&
              this.chainPasses >= (this.currentPlay.minPasses || 1) &&
              zb &&
              receiver.position.x >= zb.minX && receiver.position.x <= zb.maxX &&
              receiver.position.z >= zb.minZ && receiver.position.z <= zb.maxZ
            ) {
              this.audio?.playGoalRoar(false);
              this.crowdExcitement = 0.85;
              this.resolvePlayOutcome({
                outcome: 'buildup',
                title: 'LINHA QUEBRADA!',
                subtitle: `Saída de pressão perfeita (${this.chainPasses} passe${this.chainPasses > 1 ? 's' : ''})!`,
                ratingDelta: 0.75,
                scoutDelta: 15,
                energyDelta: -5,
                variant: 'success'
              });
              return;
            }

            if (receiver === this.hero) {
              // Hero receives a 1-2 wall-pass return!
              this.heroTouchedInPlay = true;
              this.nextShotAirborne = aerialType === 'chestTrap' ? null : aerialType;
              this.placeBallAtActor(receiver);
              this.advanceTacticalRunsAfterPass(receiver);

              if (this.queuedOneTouch) {
                const q = this.queuedOneTouch;
                this.queuedOneTouch = null;
                this.playState = 'aiming';
                if (q.kind === 'pass' && q.targetActor && q.targetActor !== receiver) {
                  this.callbacks.onPlayEvent?.({ type: 'oneTouch', text: 'TOQUE DE PRIMEIRA!' });
                  this.launchSmartPassToActor(q.targetActor, Boolean(q.forceLoft));
                  return;
                }
                if (q.metrics) {
                  const intent = this.resolveSwipeIntent(q.metrics);
                  const traj = this.computeTrajectory(q.metrics, intent);
                  this.callbacks.onPlayEvent?.({ type: 'oneTouch', text: intent.kind === 'shot' ? 'BATEU DE PRIMEIRA!' : 'TOQUE DE PRIMEIRA!' });
                  this.fireBall(traj.vel, traj.omega, intent.kind, intent.targetActor, traj.target, traj.speedKmh, traj.curvePct, traj.style, true);
                  return;
                }
              }

              this.frameCameraBehindActor(receiver);
              this.playState = 'aiming';
              this.aimingElapsed = 0;
              this.syncTacticalRingsAndArrows();
              this.callbacks.onPlayStateChange?.('aiming');
              this.callbacks.onPlayEvent?.({
                type: 'passReceived',
                text: 'DOMINOU NA TABELA! Passe ou chute!'
              });
              return;
            }

            // Teammate received YOUR pass! Control stays on this.hero while teammate acts autonomously!
            this.queuedOneTouch = null;
            this.teamRings.forEach((r) => { r.visible = false; });
            this.teamArrows.forEach((a) => { a.visible = false; });
            this.hideTrajectoryRibbon();

            const mateTag = receiver.userData.partnerName ? `#${receiver.userData.label} ${receiver.userData.partnerName}` : `#${receiver.userData.label}`;
            if (this.currentPlay?.objective === 'zone') {
              this.hero.userData.runTargetX = clamp(this.hero.position.x * 0.65, -5.5, 5.5);
              this.hero.userData.runTargetZ = clamp(this.hero.position.z - 5.4, -11.5, -4.0);
              this.placeBallAtActor(receiver);
              this.playState = 'ai_action';
              this.aiActionState = { actor: receiver, kind: 'wall_pass', timer: 0.22, aerialType };
              this.callbacks.onPlayEvent?.({ type: 'wallPassSetup', text: `${mateTag} prepara a tabela!` });
              return;
            }

            const isImmediateAir = aerialType === 'bicycle' || aerialType === 'header' || aerialType === 'volley';
            if (!isImmediateAir) this.placeBallAtActor(receiver);
            this.playState = 'ai_action';
            this.aiActionState = { actor: receiver, kind: 'finish', timer: isImmediateAir ? 0.04 : 0.16, aerialType };
            this.callbacks.onPlayEvent?.({ type: 'teammateFinish', text: `${mateTag} VAI FINALIZAR!` });
            return;
          }
        }
      }

      // Shot block by defender / wall (triggers 'defBlock' lunge animation!)
      if (this.activeKickKind === 'shot' && this.currentPlay?.type !== 'penalty' && this.playClock > 0.08) {
        for (const man of this.opponents) {
          const hit = this.checkActorPhysicalContact(man, this.ballPos, false);
          if (hit) {
            animatePlayerPose(man, 'defBlock', this.time);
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
        this.slowMoTimer = 0.35;
        this.timeScale = 0.52;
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

      // Goal line crossed!
      if (prevZ > GOAL_Z && this.ballPos.z <= GOAL_Z && !this.goalTriggered) {
        if (insideWidth && this.ballPos.y < GOAL_HEIGHT) {
          this.goalTriggered = true;
          const shooter = this.lastKickerActor || this.controlledActor;
          const heroScored = shooter === this.hero;
          const heroAssisted = !heroScored && this.previousPasserActor === this.hero;
          const specialShot = ['volley', 'header', 'bicycle', 'chipShot', 'trivela'].includes(this.kickAnimKind);
          const isGolaco = (this.ballPos.y > 1.48 && Math.abs(this.ballPos.x) > 1.85) || this.ballCurved >= 35 || this.postHitOnce || specialShot;

          this.netWave = { active: true, time: 0, point: this.ballPos.clone() };
          this.audio?.playNetSwish();
          this.audio?.playGoalRoar(isGolaco || heroAssisted);
          this.crowdExcitement = 1.0;
          this.shakeAmount = isGolaco ? 0.34 : 0.18;
          this.slowMoTimer = isGolaco ? 1.05 : 0.42;
          this.timeScale = isGolaco ? 0.3 : 0.65;
          this.spawnGoalSparks(this.ballPos.clone().setZ(GOAL_Z - 0.6));
          this.ballVel.multiplyScalar(0.32);

          const specialLabel =
            this.kickAnimKind === 'bicycle' ? 'GOLAÇO DE BICICLETA!'
              : this.kickAnimKind === 'header' ? 'GOLAÇO DE CABEÇA!'
                : this.kickAnimKind === 'volley' ? 'GOLAÇO DE VOLEIO!'
                  : this.kickAnimKind === 'chipShot' ? 'GOLAÇO DE CAVADINHA!'
                    : this.kickAnimKind === 'trivela' ? 'GOLAÇO DE TRIVELA!'
                      : isGolaco ? 'GOLAÇO!' : 'GOOOOL!';

          if (heroScored) {
            this.resolvePlayOutcome({
              outcome: isGolaco ? 'golaco' : 'goal',
              heroScored: true,
              assistCredited: false,
              title: specialLabel,
              subtitle: this.chainPasses > 0 ? `Jogada de ${this.chainPasses} passe(s) concluída por você!` : 'Belo chute no fundo da rede!',
              ratingDelta: isGolaco ? 1.2 : 0.9,
              scoutDelta: isGolaco ? 22 : 16,
              energyDelta: -6,
              variant: isGolaco ? 'golaco' : 'success'
            });
          } else if (heroAssisted) {
            const mateLbl = shooter?.userData?.partnerName ? `#${shooter.userData.label} ${shooter.userData.partnerName}` : `#${shooter?.userData?.label || 9}`;
            this.resolvePlayOutcome({
              outcome: 'assist_goal',
              heroScored: false,
              assistCredited: true,
              title: 'GOL! ASSISTÊNCIA SUA!',
              subtitle: `Passe mágico para ${mateLbl} balançar a rede!`,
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
      this.controlledActor = this.hero;
      if (winner === this.hero) {
        this.heroTouchedInPlay = true;
        this.placeBallAtActor(winner);
        this.advanceTacticalRunsAfterPass(winner);
        this.frameCameraBehindActor(winner);
        this.playState = 'aiming';
        this.syncTacticalRingsAndArrows();
        this.callbacks.onPlayStateChange?.('aiming');
        this.callbacks.onPlayEvent?.({ type: 'reboundWon', text: 'SOBROU PRA VOCÊ! Chute ou passe!' });
      } else {
        if (this.lastKickerActor === this.hero) this.previousPasserActor = this.hero;
        const mateTag = winner.userData.partnerName ? `#${winner.userData.label} ${winner.userData.partnerName}` : `#${winner.userData.label}`;
        this.callbacks.onPlayEvent?.({ type: 'reboundFinish', text: `${mateTag} PEGOU O REBOTE!` });
        this.executeTeammateAiFinish(winner, this.ballPos.y > 0.85 ? 'volley' : null);
      }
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

  updateCrowdAnimation(t, rawDt = 0.016) {
    if (this.adBoardTex) {
      this.adBoardTex.offset.x = (t * 0.045) % 1;
    }

    if (this.rainLines?.visible && this.rainData) {
      const posAttr = this.rainLines.geometry.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < this.rainData.length; i += 1) {
        const r = this.rainData[i];
        r.y -= r.spd * rawDt;
        r.x += 1.4 * rawDt;
        if (r.y < 0) {
          r.y = 14 + Math.random() * 6;
          r.x = (Math.random() - 0.5) * 36;
          r.z = -22 + Math.random() * 34;
        }
        const k = i * 6;
        arr[k] = r.x; arr[k + 1] = r.y; arr[k + 2] = r.z;
        arr[k + 3] = r.x + 0.08; arr[k + 4] = r.y - 0.95; arr[k + 5] = r.z;
      }
      posAttr.needsUpdate = true;
    }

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

    const flashBoost = (this.goalTriggered || this.currentPlay?.type === 'penalty' || this.currentPlay?.type === 'freekick') ? 2.6 : 1.0;
    for (let i = 0; i < this.flashSprites.length; i += 1) {
      const fm = this.flashSprites[i];
      fm.userData.timer -= rawDt * flashBoost;
      if (fm.userData.timer <= 0) {
        fm.material.opacity = 0.85;
        fm.userData.timer = 0.55 + Math.random() * 2.4;
      } else {
        fm.material.opacity = Math.max(0, fm.material.opacity - rawDt * 4.8);
      }
    }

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
    const decay = Math.exp(-this.netWave.time * 2.0);
    for (let i = 0; i < arr.length; i += 3) {
      const dist = Math.hypot(base[i] - this.netWave.point.x, base[i + 1] - (this.netWave.point.y - GOAL_HEIGHT / 2));
      const wave = Math.exp(-dist * 0.52) * Math.sin(this.netWave.time * 15 - dist * 2.0) * 0.95 * decay;
      arr[i + 2] = -Math.abs(wave * 1.15) - wave * 0.32;
    }
    this.netBackGeo.attributes.position.needsUpdate = true;

    if (this.netTopGeo && this.netTopBasePos) {
      const tArr = this.netTopGeo.attributes.position.array;
      const tBase = this.netTopBasePos;
      for (let i = 0; i < tArr.length; i += 3) {
        const dist = Math.hypot(tBase[i] - this.netWave.point.x, tBase[i + 1]);
        tArr[i + 2] = Math.exp(-dist * 0.55) * Math.sin(this.netWave.time * 13 - dist * 2.2) * 0.28 * decay;
      }
      this.netTopGeo.attributes.position.needsUpdate = true;
    }

    if (this.netWave.time > 2.4) {
      this.netWave.active = false;
      arr.set(base);
      this.netBackGeo.attributes.position.needsUpdate = true;
      if (this.netTopGeo && this.netTopBasePos) {
        this.netTopGeo.attributes.position.array.set(this.netTopBasePos);
        this.netTopGeo.attributes.position.needsUpdate = true;
      }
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
    } else if (this.mode === 'play' && this.replayState?.active) {
      const side = this.replayState.goalSide || 1;
      this.camPosGoal.set(side * 5.2, 1.8, GOAL_Z - 3.6);
      this.camLookGoal.set(this.ballPos.x * 0.4, Math.max(1.0, this.ballPos.y * 0.7), -12);
    } else if (this.mode === 'play' && this.playState === 'ai_action') {
      this.camPosGoal.set(this.ballPos.x * 0.42, 4.4, this.ballPos.z + 9.2);
      this.camLookGoal.set(this.ballPos.x * 0.45, 0.8, GOAL_Z);
    } else if (this.mode === 'play' && this.playState === 'flight') {
      this.camPosGoal.set(this.ballPos.x * 0.42, Math.max(3.8, this.ballPos.y + 2.6), this.ballPos.z + 8.6);
      this.camLookGoal.set(this.ballPos.x * 0.52, Math.max(0.6, this.ballPos.y * 0.55), GOAL_Z);
    } else if (this.mode === 'play' && this.playState === 'resolved' && this.goalTriggered && actor) {
      const mate = this.lastKickerActor && this.lastKickerActor !== actor ? this.lastKickerActor : null;
      const fx = mate ? (actor.position.x + mate.position.x) * 0.5 : actor.position.x;
      const fz = mate ? (actor.position.z + mate.position.z) * 0.5 : actor.position.z;
      const dist = mate ? Math.max(5.8, actor.position.distanceTo(mate.position) + 3.4) : 5.2;
      this.camPosGoal.set(fx + Math.sin(this.time * 0.9) * 2.6, 2.55, fz + dist);
      this.camLookGoal.set(fx, 1.25, fz);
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

    // Action-Cam goal replay playback
    if (this.mode === 'play' && this.replayState?.active && this.lastGoalReplay?.length) {
      this.replayState.accum += rawDt;
      const frameStep = 1 / 30;
      while (this.replayState.accum >= frameStep && this.replayState.active) {
        this.replayState.accum -= frameStep;
        const fr = this.lastGoalReplay[this.replayState.index];
        if (fr) {
          this.ballPos.copy(fr.ball);
          if (this.goalkeeper) {
            this.goalkeeper.position.x = fr.gkX;
            this.goalkeeper.position.z = fr.gkZ;
            if (fr.gkActive) animateGoalkeeperDive(this.goalkeeper, fr.gkDir, fr.gkProg, fr.gkH);
            else animatePlayerPose(this.goalkeeper, 'readyGk', this.time, 0);
          }
        }
        this.replayState.index += 1;
        if (this.replayState.index >= this.lastGoalReplay.length) {
          this.replayState.active = false;
          this.frameCameraBehindActor(this.controlledActor || this.hero);
        }
      }
      if (this.ball) this.ball.position.copy(this.ballPos);
      if (this.ballShadow) {
        const h = Math.max(0, this.ballPos.y - BALL_RADIUS);
        this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);
        this.ballShadow.scale.setScalar(clamp(1 + h * 0.25, 0.85, 2.2));
        this.ballShadow.material.opacity = clamp(0.68 - h * 0.14, 0.12, 0.68);
      }
      this.updateCrowdAnimation(this.time, rawDt);
      this.updateNetWave(rawDt);
      this.updateParticles(rawDt);
      this.updateCamera(rawDt);
      this.clearGestureCanvas();
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const actor = this.controlledActor || this.hero;
    if (actor) {
      if (this.mode === 'creator') {
        actor.rotation.y += (this.creatorYaw - actor.rotation.y) * Math.min(1, rawDt * 12);
        if (this.creatorPreviewTimer > 0) {
          this.creatorPreviewTimer -= rawDt;
          animatePlayerPose(actor, this.creatorPreviewPose || 'celebrate', this.time, 0.65);
        } else {
          animatePlayerPose(actor, 'idle', this.time);
        }
      } else if (this.mode === 'play' && this.playState === 'resolved' && this.goalTriggered) {
        animatePlayerPose(actor, 'celebrate', this.time);
        if (this.lastKickerActor && this.lastKickerActor !== actor) {
          animatePlayerPose(this.lastKickerActor, 'celebrate', this.time);
        }
      } else if (this.kickAnimTimer > 0) {
        this.kickAnimTimer += rawDt * 3.1;
        animatePlayerPose(this.kickAnimActor || actor, this.kickAnimKind, this.time, Math.min(1, this.kickAnimTimer));
        if (this.kickAnimTimer >= 1.2) {
          this.kickAnimTimer = 0;
          this.kickAnimActor = null;
        }
      } else if (this.playState === 'aiming') {
        if ((actor.userData.trapTimer || 0) > 0) {
          actor.userData.trapTimer -= rawDt;
          animatePlayerPose(actor, actor.userData.trapPose || 'trap', this.time, 1 - Math.max(0, actor.userData.trapTimer) / 0.28);
        } else {
          animatePlayerPose(actor, 'aimReady', this.time);
        }
      } else if (this.currentPlay?.type === 'tackle' && this.tackleWindow.triggered && this.playState === 'resolved') {
        animatePlayerPose(actor, 'tackle', this.time);
      } else {
        animatePlayerPose(actor, 'idle', this.time);
      }
    }

    // Autonomous teammate AI trap -> finish or 1-2 wall-pass!
    if (this.mode === 'play' && this.playState === 'ai_action' && this.aiActionState) {
      this.aiActionState.timer -= dt;
      const aiActor = this.aiActionState.actor;
      if (aiActor) {
        const dx = -aiActor.position.x;
        const dz = GOAL_Z - aiActor.position.z;
        const tgtYaw = Math.atan2(-dx, -dz);
        aiActor.rotation.y += (tgtYaw - aiActor.rotation.y) * Math.min(1, rawDt * 12);
        animatePlayerPose(aiActor, aiActor.userData.trapPose || 'trap', this.time, 0.5);
      }
      if (this.aiActionState.kind === 'wall_pass' && this.hero) {
        const tx = this.hero.userData.runTargetX ?? this.hero.position.x;
        const tz = this.hero.userData.runTargetZ ?? (this.hero.position.z - 4);
        const hdx = tx - this.hero.position.x;
        const hdz = tz - this.hero.position.z;
        const hd = Math.hypot(hdx, hdz);
        if (hd > 0.2) {
          const step = Math.min(5.4 * dt, hd);
          this.hero.position.x += (hdx / hd) * step;
          this.hero.position.z += (hdz / hd) * step;
          this.hero.rotation.y = Math.atan2(-hdx, -hdz);
          this.hero.userData.stridePhase = (this.hero.userData.stridePhase || 0) + step * 3.5;
          animatePlayerPose(this.hero, 'run', this.time);
        }
      }
      if (this.aiActionState.timer <= 0) {
        const act = this.aiActionState;
        this.aiActionState = null;
        if (act.kind === 'wall_pass') this.executeTeammateWallPass(act.actor);
        else this.executeTeammateAiFinish(act.actor, act.aerialType);
      }
    }

    // Living Pitch tactical slow-motion (0.18x) while aiming open play!
    if (this.mode === 'play' && this.playState === 'aiming') {
      this.aimingElapsed += rawDt;
      const playType = this.currentPlay?.type;
      const livingActive = playType !== 'penalty' && playType !== 'freekick' && playType !== 'corner' && playType !== 'tackle' && this.aimingElapsed > 0.3;
      const chemMult = this.partnerChemistryMult || 1.0;
      const diff = this.currentPlay?.difficulty || 1.0;

      for (const mate of this.teamActors) {
        if (mate === this.controlledActor) continue;
        if (livingActive && mate.userData.runTargetX !== undefined && mate.userData.runTargetZ !== undefined) {
          const dx = mate.userData.runTargetX - mate.position.x;
          const dz = mate.userData.runTargetZ - mate.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.35) {
            const step = 0.52 * chemMult * rawDt;
            mate.position.x += (dx / dist) * Math.min(step, dist);
            mate.position.z += (dz / dist) * Math.min(step, dist);
            mate.rotation.y = Math.atan2(-dx, -dz);
            mate.userData.stridePhase = (mate.userData.stridePhase || 0) + step * 3.2;
            animatePlayerPose(mate, 'run', this.time);
            continue;
          }
        }
        animatePlayerPose(mate, 'callForBall', this.time);
      }

      let nearestDef = null;
      let nearestDist = Infinity;
      if (livingActive && actor) {
        for (const def of this.opponents) {
          if (def.userData?.isWall) continue;
          const d = Math.hypot(actor.position.x - def.position.x, actor.position.z - def.position.z);
          if (d < nearestDist) {
            nearestDist = d;
            nearestDef = def;
          }
        }
      }
      for (const def of this.opponents) {
        if (livingActive && def === nearestDef && actor && nearestDist > 1.65) {
          const dx = actor.position.x - def.position.x;
          const dz = actor.position.z - def.position.z;
          const step = Math.min(0.34 * diff * rawDt, nearestDist - 1.65);
          def.position.x += (dx / nearestDist) * step;
          def.position.z += (dz / nearestDist) * step;
          def.rotation.y = Math.atan2(-dx, -dz);
          def.userData.stridePhase = (def.userData.stridePhase || 0) + step * 3.5;
          animatePlayerPose(def, 'run', this.time);
        } else {
          animatePlayerPose(def, 'idle', this.time);
        }
      }

      if (livingActive && this.goalkeeper?.visible && !this.gkState.active) {
        const desiredX = clamp(this.ballPos.x * 0.34, -1.75, 1.75);
        const dx = desiredX - this.goalkeeper.position.x;
        this.goalkeeper.position.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.2 * rawDt);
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

    this.updateCrowdAnimation(this.time, rawDt);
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
    if (this.mode !== 'play' || this.replayState?.active) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = this.gCtx;
    ctx.save();
    ctx.scale(dpr, dpr);
    const screenW = this.canvas.clientWidth || 390;

    // 1. Role-aware clickable teammate badges (tap to assist AI finish or 1-2 wall-pass!)
    const canQueueHere = this.playState === 'flight' && this.activeKickKind === 'pass' && this.passTargetActor === this.hero;
    if ((this.playState === 'aiming' || canQueueHere) && this.currentPlay?.type !== 'tackle') {
      ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const isZone = this.currentPlay?.objective === 'zone';
      for (const actor of this.teamActors) {
        if (actor === this.controlledActor) continue;
        if (this.playState === 'flight' && actor === this.passTargetActor) continue;
        const headPt = new THREE.Vector3(actor.position.x, 2.15, actor.position.z);
        const sp = this.projectWorldToScreen(headPt);
        if (!sp) continue;
        const shortName = actor.userData.partnerName ? ` ${String(actor.userData.partnerName).slice(0, 7).toUpperCase()}` : '';
        const icon = isZone ? (actor.position.z <= -9.2 ? '🎯' : '⇄') : '⚽';
        const isLocked = actor === this.previewPassTarget;
        const txt = actor.userData.isHero
          ? `★ VOCÊ #${actor.userData.label}`
          : isLocked
            ? `PASSE → #${actor.userData.label}${shortName}`
            : `${icon} #${actor.userData.label}${shortName}`;
        const tw = ctx.measureText(txt).width + 14;
        const bx = clamp(sp.x, tw * 0.5 + 8, screenW - tw * 0.5 - 8);
        const inZone = isZone && actor.position.z <= -9.2;
        ctx.fillStyle = actor.userData.isHero || isLocked ? 'rgba(250, 204, 21, 0.96)' : inZone ? 'rgba(20, 83, 45, 0.92)' : 'rgba(11, 18, 32, 0.9)';
        ctx.strokeStyle = actor.userData.isHero ? '#0f172a' : isLocked ? '#a3e635' : inZone ? '#a3e635' : isZone ? '#38bdf8' : '#a3e635';
        ctx.lineWidth = isLocked ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.roundRect(bx - tw * 0.5, sp.y - 11.5, tw, 23, 11.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = actor.userData.isHero || isLocked ? '#0f172a' : '#f8fafc';
        ctx.fillText(txt, bx, sp.y + 0.5);
      }

      if (this.playState === 'aiming' && isZone) {
        const zp = this.projectWorldToScreen(new THREE.Vector3(0, 0.4, -13.0));
        if (zp) {
          const zTxt = `ZONA ALVO · DESLIZE 🎯 OU TABELA ⇄`;
          const zw = ctx.measureText(zTxt).width + 18;
          const zx = clamp(zp.x, zw * 0.5 + 8, screenW - zw * 0.5 - 8);
          ctx.fillStyle = 'rgba(11, 18, 32, 0.88)';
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

    // 1b. Queued one-touch badge during return wall-pass flight to Hero
    if (this.queuedOneTouch && this.playState === 'flight' && this.passTargetActor === this.hero) {
      const qTxt = this.queuedOneTouch.kind === 'shot' ? '⚡ CHUTE DE PRIMEIRA' : '⚡ PASSE DE PRIMEIRA';
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      const qw = ctx.measureText(qTxt).width + 18;
      const qx = screenW * 0.5;
      const qy = 114;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.96)';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(qx - qw * 0.5, qy - 12, qw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(qTxt, qx, qy + 0.5);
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
          const bx = clamp(last.x + 12, 12, screenW - tw - 12);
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
      const canQueueOneTouch = this.playState === 'flight' && this.activeKickKind === 'pass' && this.passTargetActor === this.hero && this.currentPlay?.type !== 'tackle';
      if (this.mode === 'play' && (this.playState === 'aiming' || this.playState === 'ready' || canQueueOneTouch)) {
        this.isDrawing = true;
        this.pointerDownTime = performance.now();
        this.swipePoints = [{ x: e.clientX, y: e.clientY, t: this.pointerDownTime }];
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
      const canQueueOneTouch = this.playState === 'flight' && this.activeKickKind === 'pass' && this.passTargetActor === this.hero && this.currentPlay?.type !== 'tackle';
      if (this.playState !== 'aiming' && this.playState !== 'ready' && !canQueueOneTouch) return;
      this.swipePoints.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (this.currentPlay?.type !== 'tackle' && this.swipePoints.length >= 3) {
        this.lastLiveMetrics = this.computeSwipeMetrics(this.swipePoints);
        if (this.lastLiveMetrics.arcLength >= 20 && this.playState === 'aiming') {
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

      const metrics = pts.length >= 2 ? this.computeSwipeMetrics(pts) : { arcLength: 0, last: { x: e.clientX, y: e.clientY } };

      // One-touch queuing strictly via SWIPE >= 24px (no short tap pass!)
      if (this.playState === 'flight' && this.activeKickKind === 'pass' && this.passTargetActor === this.hero) {
        if (metrics.arcLength >= 24) {
          const intent = this.resolveSwipeIntent(metrics);
          if (intent.kind === 'pass' && intent.targetActor && intent.targetActor !== this.hero) {
            this.queuedOneTouch = { kind: 'pass', targetActor: intent.targetActor, metrics };
          } else {
            this.queuedOneTouch = { kind: 'shot', metrics };
          }
          this.callbacks.onPlayEvent?.({ type: 'oneTouchQueued', text: 'DE PRIMEIRA ENGATILHADO!' });
        } else if (this.findTappedTeammate(e.clientX, e.clientY)) {
          this.callbacks.onPlayEvent?.({ type: 'swipeHint', text: 'Deslize o dedo até o colega para passar!' });
        }
        return;
      }

      if (this.playState !== 'aiming') return;

      // NO click-to-pass! Short taps show a helpful hint without wasting the play.
      if (metrics.arcLength < 24) {
        if (this.findTappedTeammate(e.clientX, e.clientY)) {
          this.callbacks.onPlayEvent?.({ type: 'swipeHint', text: 'Deslize o dedo até o colega para passar!' });
        }
        return;
      }

      // CURVED SWIPE -> Pass / Through-ball / Shot (with trivela / chip style tag)!
      const intent = this.resolveSwipeIntent(metrics);
      const traj = this.computeTrajectory(metrics, intent);
      this.fireBall(traj.vel, traj.omega, intent.kind, intent.targetActor, traj.target, traj.speedKmh, traj.curvePct, traj.style);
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
    if (this.mode === 'house') {
      this.updateHouseCameraFraming(true);
    }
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
