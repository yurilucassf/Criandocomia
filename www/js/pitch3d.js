import * as THREE from '../vendor/three.module.min.js';
import {
  buildPlayerModel,
  buildScoutModel,
  animatePlayerPose,
  animateGoalkeeperDive
} from './player-model.js';
import { getKitPreset, POSITIONS } from './peneira-career.js';

const GOAL_WIDTH = 7.32;
const GOAL_HEIGHT = 2.44;
const GOAL_DEPTH = 2.15;
const GOAL_Z = -18;
const BALL_RADIUS = 0.22;
const GRAVITY = 10.6; // Realistic broadcast gravity scaled for expressive curved flight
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
  const t = clamp(
    ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / lenSq,
    0,
    1
  );
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  const cz = a.z + abz * t;
  const dx = p.x - cx;
  const dy = p.y - cy;
  const dz = p.z - cz;
  return dx * dx + dy * dy + dz * dz;
}

function createPitchTextures() {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rich deep PES-style emerald base
  ctx.fillStyle = '#1b5f2f';
  ctx.fillRect(0, 0, size, size);

  // Horizontal mowed grass bands
  const rows = 14;
  const rowH = size / rows;
  for (let i = 0; i < rows; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.075)';
    ctx.fillRect(0, i * rowH, size, rowH);
  }

  // Subtle stadium cross-hatch checkerboard sheen
  const cols = 12;
  const colW = size / cols;
  for (let j = 0; j < cols; j += 1) {
    ctx.fillStyle = j % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.032)';
    ctx.fillRect(j * colW, 0, colW, size);
  }

  // Fine organic blade micro-texture
  for (let i = 0; i < 42000; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = Math.random();
    if (shade > 0.56) {
      ctx.fillStyle = 'rgba(130, 210, 120, 0.08)';
    } else if (shade > 0.24) {
      ctx.fillStyle = 'rgba(8, 32, 14, 0.11)';
    } else {
      ctx.fillStyle = 'rgba(215, 232, 175, 0.045)';
    }
    ctx.fillRect(x, y, 2, 5);
  }

  // Realistic worn soil/grass patches in goalmouth and penalty spot
  const toX = (wx) => size * 0.5 + (wx / 54) * size;
  const toY = (wz) => ((wz + 32) / 56) * size;
  const pxPerMeter = size / 54;

  const drawWear = (wx, wz, rx, alpha) => {
    const g = ctx.createRadialGradient(toX(wx), toY(wz), 8, toX(wx), toY(wz), rx);
    g.addColorStop(0, `rgba(116, 94, 52, ${alpha})`);
    g.addColorStop(0.65, `rgba(88, 78, 42, ${alpha * 0.45})`);
    g.addColorStop(1, 'rgba(88, 78, 42, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(toX(wx), toY(wz), rx, 0, Math.PI * 2);
    ctx.fill();
  };
  drawWear(0, -17.3, 120, 0.34);
  drawWear(-2.2, -17.4, 70, 0.18);
  drawWear(2.2, -17.4, 70, 0.18);
  drawWear(0, -7, 36, 0.22);

  // Crisp chalk lines with subtle soft edge
  ctx.strokeStyle = 'rgba(246, 244, 234, 0.92)';
  ctx.lineWidth = 8;

  // Pitch boundary
  ctx.strokeRect(toX(-23), toY(-18), 46 * pxPerMeter, 40 * (size / 56));
  // Penalty box
  ctx.strokeRect(toX(-20.16), toY(-18), 40.32 * pxPerMeter, 16.5 * (size / 56));
  // 6-yard box
  ctx.strokeRect(toX(-9.16), toY(-18), 18.32 * pxPerMeter, 5.5 * (size / 56));

  // Corner arcs
  ctx.beginPath();
  ctx.arc(toX(-23), toY(-18), 1.4 * pxPerMeter, 0, Math.PI * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(23), toY(-18), 1.4 * pxPerMeter, Math.PI * 0.5, Math.PI);
  ctx.stroke();

  // Penalty spot
  ctx.fillStyle = 'rgba(248, 246, 236, 0.96)';
  ctx.beginPath();
  ctx.arc(toX(0), toY(-7), 10, 0, Math.PI * 2);
  ctx.fill();

  // Penalty arc
  ctx.beginPath();
  ctx.arc(toX(0), toY(-7), 9.15 * pxPerMeter, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  const colorTex = new THREE.CanvasTexture(canvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = 8;

  // Grass micro-grain bump map
  const bumpSize = 1024;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = bumpSize;
  bCanvas.height = bumpSize;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, bumpSize, bumpSize);
  for (let i = 0; i < 65000; i += 1) {
    const x = Math.random() * bumpSize;
    const y = Math.random() * bumpSize;
    const lum = 90 + Math.floor(Math.random() * 88);
    bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bCtx.fillRect(x, y, 2, 3);
  }
  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(3, 3);

  return { colorTex, bumpTex };
}

function createBallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8f6f0';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle leather dimples
  ctx.fillStyle = 'rgba(0,0,0,0.035)';
  for (let i = 0; i < 3200; i += 1) {
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }

  // Distinct high-contrast geometric panels so spin/Magnus rotation reads clearly in flight
  const panels = [
    { x: 64, y: 64, c: '#111827' }, { x: 192, y: 64, c: '#15803d' }, { x: 320, y: 64, c: '#111827' }, { x: 448, y: 64, c: '#eab308' },
    { x: 0, y: 128, c: '#eab308' }, { x: 128, y: 128, c: '#111827' }, { x: 256, y: 128, c: '#15803d' }, { x: 384, y: 128, c: '#111827' }, { x: 512, y: 128, c: '#eab308' },
    { x: 64, y: 192, c: '#15803d' }, { x: 192, y: 192, c: '#111827' }, { x: 320, y: 192, c: '#eab308' }, { x: 448, y: 192, c: '#111827' }
  ];

  panels.forEach(({ x, y, c }) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * 24;
      const py = y + Math.sin(a) * 24;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  // Curved swoosh equator line for obvious rolling/spin feedback
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.bezierCurveTo(128, 86, 384, 170, 512, 128);
  ctx.stroke();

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
  ctx.strokeStyle = 'rgba(248, 246, 238, 0.85)';
  ctx.lineWidth = 3.5;

  const step = 32;
  for (let i = 0; i <= 256; i += step) {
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
  g.addColorStop(0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createSkyDomeTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#040a10');
  g.addColorStop(0.42, '#0b1c1f');
  g.addColorStop(0.68, '#163129');
  g.addColorStop(1.0, '#0a1610');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Faint stadium horizon glow haze
  const haze = ctx.createRadialGradient(256, 152, 10, 256, 152, 210);
  haze.addColorStop(0, 'rgba(255, 232, 173, 0.16)');
  haze.addColorStop(1, 'rgba(255, 232, 173, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 80, 512, 150);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBannerTexture(text, bg, stripe, fg) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 112, 512, 16);
  ctx.fillRect(0, 16, 22, 96);
  ctx.fillRect(490, 16, 22, 96);

  // Subtle fabric creases
  for (let x = 0; x < 512; x += 48) {
    const grad = ctx.createLinearGradient(x, 0, x + 48, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.08)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 48, 128);
  }

  ctx.fillStyle = fg;
  ctx.font = '900 36px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.strokeText(text, 256, 66);
  ctx.fillText(text, 256, 66);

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
    // Brazil green/gold/blue diamond
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(128, 18);
    ctx.lineTo(234, 80);
    ctx.lineTo(128, 142);
    ctx.lineTo(22, 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(128, 80, 34, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    // Rubro-negro stripes
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#111827';
      ctx.fillRect(0, i * (160 / 6), 256, 160 / 6 + 1);
    }
  } else if (variant === 2) {
    // Alvinegro diagonal
    ctx.fillStyle = '#f5f2e8';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(0, 160);
    ctx.closePath();
    ctx.fill();
  } else if (variant === 3) {
    // Green & White vertical quarters
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 80);
    ctx.fillRect(128, 80, 128, 80);
  } else {
    // Tricolor horizontal
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 54);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 54, 256, 52);
    ctx.fillStyle = '#111827';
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
  const items = [
    { bg: '#0c2617', fg: '#eab308', text: 'GINGASWIPE' },
    { bg: '#15803d', fg: '#f8fafc', text: 'PENEIRA SUB-20' },
    { bg: '#0f172a', fg: '#38bdf8', text: 'FUTEBOL ARTE' },
    { bg: '#7f1d1d', fg: '#f8fafc', text: 'SEJA CRAQUE' }
  ];
  const segW = 256;
  items.forEach((it, idx) => {
    ctx.fillStyle = it.bg;
    ctx.fillRect(idx * segW, 0, segW, 96);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(idx * segW, 0, 4, 96);
    ctx.fillStyle = it.fg;
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.text, idx * segW + segW * 0.5, 48);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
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
    this.scene.background = new THREE.Color('#09160f');
    this.scene.fog = new THREE.FogExp2('#091713', 0.0115);

    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 180);
    this.camera.position.set(0, 3.2, 6.2);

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
    this.renderer.toneMappingExposure = 1.15;

    this.mode = 'title';
    this.playState = 'ready';
    this.currentPlay = null;
    this.playerConfig = null;

    this.time = 0;
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.shakeAmount = 0;

    // Camera smooth target
    this.camPosGoal = new THREE.Vector3(0, 4, 8);
    this.camLookGoal = new THREE.Vector3(0, 1.2, -16);
    this.camLookCurrent = new THREE.Vector3(0, 1.2, -16);

    // Creator 360 rotation
    this.creatorYaw = Math.PI - 0.32;
    this.isDraggingCreator = false;
    this.lastDragX = 0;

    // Swipe drawing state (timestamps included for REAL swipe speed!)
    this.isDrawing = false;
    this.swipePoints = [];
    this.lastLiveMetrics = null;

    // Ball physics
    this.ballPos = new THREE.Vector3(0, BALL_RADIUS, -2);
    this.ballVel = new THREE.Vector3();
    this.ballOmega = new THREE.Vector3(); // Real angular velocity (rad/s) for Magnus omega × v!
    this.magnusCoeff = 0.048;
    this.ballCurved = 0;
    this.ballTrailPts = [];
    this.ballTrailLine = null;
    this.ballShadow = null;

    // Crowd animation state
    this.crowdTorsos = null;
    this.crowdHeads = null;
    this.crowdArms = null;
    this.crowdData = [];
    this.crowdExcitement = 0.25;
    this.flags = [];
    this.cornerFlags = [];
    this._dummy = new THREE.Object3D();

    // Net deformation impulse
    this.netWave = { active: false, time: 0, point: new THREE.Vector3(0, 1.2, GOAL_Z - GOAL_DEPTH) };

    // Dynamic entities
    this.hero = null;
    this.goalkeeper = null;
    this.opponents = [];
    this.teammates = [];
    this.previewDots = [];
    this.particles = [];
    this.tackleRing = null;
    this.targetHalo = null;
    this.presserRing = null;
    this.reboundRing = null;

    // Active play state
    this.kickAnimTimer = 0;
    this.playClock = 0;
    this.carryInput = { x: 0, y: 0 };
    this.carryGraceTimer = 0;
    this.dribbleCut = { active: false, timer: 0, dirX: 1, cooldown: 0 };
    this.reboundCount = 0;
    this.reboundInfo = { active: false, source: 'gk', gkRecoverTimer: 0, label: '' };
    this.matchEnergy = 100;
    this.tackleWindow = { progress: 0, triggered: false, attackerStartX: 0, attackerStartZ: -12 };
    this.passTarget = new THREE.Vector3();
    this.runner = null;
    this.gkState = {
      active: false,
      startX: 0,
      targetX: 0,
      targetY: 1.0,
      delay: 0.12,
      elapsed: 0,
      duration: 0.72,
      diveDirX: 0,
      heightFactor: 0.4,
      deflected: false
    };
    this.postHitOnce = false;
    this.goalTriggered = false;

    // Raycast helper vectors
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._goalPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -GOAL_Z);
    this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BALL_RADIUS);
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._tmpC = new THREE.Vector3();
    this._tmpHit = new THREE.Vector3();

    this.buildLights();
    this.buildStadium();
    this.buildGoalAndNet();
    this.buildBall();
    this.buildHelpers();
    this.bindEvents();
    this.resize();

    this.rafId = 0;
    this.lastFrame = performance.now();
    this.loop = this.loop.bind(this);
    this.rafId = requestAnimationFrame(this.loop);
  }

  buildLights() {
    // Rich stadium night lighting (PES atmosphere)
    const hemi = new THREE.HemisphereLight('#d6f3e4', '#173822', 0.92);
    this.scene.add(hemi);

    // Primary broadcast floodlight key casting crisp 2048x2048 shadows
    const key = new THREE.DirectionalLight('#fff5dc', 2.25);
    key.position.set(16, 26, 18);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 78;
    const d = 24;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.00045;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);

    // Cool night rim light behind stands for crisp human silhouette separation
    const rim = new THREE.DirectionalLight('#8adcc0', 0.85);
    rim.position.set(-18, 14, -30);
    this.scene.add(rim);

    // Side fill to illuminate tucked/untucked shirt & faces naturally
    const sideFill = new THREE.DirectionalLight('#dbeafe', 0.42);
    sideFill.position.set(-14, 10, 12);
    this.scene.add(sideFill);

    // Warm goalmouth spotlight
    const goalSpot = new THREE.PointLight('#ffe8ad', 1.8, 34, 1.3);
    goalSpot.position.set(0, 8.5, GOAL_Z + 3.5);
    this.scene.add(goalSpot);
  }

  buildStadium() {
    // Night sky gradient dome
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(125, 24, 16),
      new THREE.MeshBasicMaterial({ map: createSkyDomeTexture(), side: THREE.BackSide, fog: false })
    );
    this.scene.add(sky);

    // HD cross-cut pitch with bump micro-grain
    const { colorTex, bumpTex } = createPitchTextures();
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 56),
      new THREE.MeshStandardMaterial({
        map: colorTex,
        bumpMap: bumpTex,
        bumpScale: 0.028,
        roughness: 0.86,
        metalness: 0.03
      })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(0, 0, -4);
    pitch.receiveShadow = true;
    this.scene.add(pitch);

    // Outer stadium apron track
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(170, 170),
      new THREE.MeshStandardMaterial({ color: '#0d2115', roughness: 0.96 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.02;
    this.scene.add(apron);

    // Illuminated advertising boards around back & sides
    const adTex = createAdBoardTexture();
    const adMat = new THREE.MeshStandardMaterial({
      map: adTex,
      emissive: '#102418',
      emissiveMap: adTex,
      emissiveIntensity: 0.35,
      roughness: 0.45
    });
    const backAd = new THREE.Mesh(new THREE.BoxGeometry(48, 0.98, 0.35), adMat);
    backAd.position.set(0, 0.49, GOAL_Z - 4.4);
    this.scene.add(backAd);

    [-25.5, 25.5].forEach((sx) => {
      const sideAd = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.98, 36), adMat);
      sideAd.position.set(sx, 0.49, -4.0);
      this.scene.add(sideAd);
    });

    // Corner flags
    const poleMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.4 });
    const cornerFlagMat = new THREE.MeshStandardMaterial({ color: '#ef4444', side: THREE.DoubleSide });
    [[-23, -18], [23, -18]].forEach(([cx, cz], i) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), poleMat);
      p.position.set(cx, 0.75, cz);
      const geo = new THREE.PlaneGeometry(0.55, 0.36, 4, 2);
      geo.translate(0.275, 0, 0);
      const flag = new THREE.Mesh(geo, cornerFlagMat);
      flag.position.set(cx, 1.3, cz);
      flag.userData.base = new Float32Array(geo.attributes.position.array);
      flag.userData.phase = i * 1.9;
      this.scene.add(p, flag);
      this.cornerFlags.push(flag);
    });

    // Dugout / team bench on right sideline
    const benchGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.9, 5.2),
      new THREE.MeshStandardMaterial({ color: '#64748b', transparent: true, opacity: 0.4, roughness: 0.2 })
    );
    benchGlass.position.set(14.5, 0.95, -9.5);
    const benchRoof = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.14, 5.4),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 })
    );
    benchRoof.position.set(15.2, 1.92, -9.5);
    this.scene.add(benchGlass, benchRoof);

    // Tiered Concrete Stands (Back behind goal + Left + Right) + Roof + Crowd!
    this.buildStandsAndCrowd();

    // Floodlight Towers + soft volumetric light cones
    const towerMat = new THREE.MeshStandardMaterial({ color: '#334139', metalness: 0.6, roughness: 0.45 });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fff4d4' });
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fff4d4',
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    [[-24, GOAL_Z - 7], [24, GOAL_Z - 7], [-29, 4], [29, 4]].forEach(([x, z]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 19, 8), towerMat);
      pole.position.set(x, 9.5, z);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.7, 0.5), lampMat);
      bank.position.set(x, 18.8, z);
      bank.lookAt(0, 0, -8);

      const beam = new THREE.Mesh(new THREE.ConeGeometry(8.5, 28, 12, 1, true), beamMat);
      beam.position.set(x * 0.72, 11.2, z * 0.62 - 3);
      beam.lookAt(0, 0, -10);
      beam.rotateX(Math.PI / 2);

      this.scene.add(pole, bank, beam);
    });

    // Scout "Seu Valdir" near right sideline
    this.scout = buildScoutModel();
    this.scout.position.set(11.8, 0, -9.2);
    this.scout.rotation.y = -Math.PI * 0.58;
    this.scene.add(this.scout);
  }

  buildStandsAndCrowd() {
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#1b241f', roughness: 0.92 });
    const parapetMat = new THREE.MeshStandardMaterial({ color: '#27342d', roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#161e1a', roughness: 0.72, metalness: 0.35 });
    const ledMat = new THREE.MeshBasicMaterial({ color: '#fff3cf' });

    const tierCount = 10;
    const stepH = 0.62;
    const stepD = 0.88;

    // Back stand tiers (z from GOAL_Z - 6.6 backwards)
    const backWidth = 60;
    const backBaseZ = GOAL_Z - 6.4;
    const backParapet = new THREE.Mesh(new THREE.BoxGeometry(backWidth, 1.4, 0.45), parapetMat);
    backParapet.position.set(0, 0.7, backBaseZ + 0.5);
    this.scene.add(backParapet);

    for (let r = 0; r < tierCount; r += 1) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(backWidth, stepH, stepD), concreteMat);
      tier.position.set(0, 1.0 + r * stepH, backBaseZ - r * stepD);
      tier.receiveShadow = true;
      this.scene.add(tier);
    }

    // Back canopy roof with LED light strip
    const backRoof = new THREE.Mesh(new THREE.BoxGeometry(backWidth + 4, 0.45, 11.5), roofMat);
    backRoof.position.set(0, 1.0 + tierCount * stepH + 4.4, backBaseZ - 4.2);
    backRoof.rotation.x = 0.08;
    const backLed = new THREE.Mesh(new THREE.BoxGeometry(backWidth - 4, 0.25, 0.28), ledMat);
    backLed.position.set(0, 1.0 + tierCount * stepH + 3.8, backBaseZ + 1.1);
    this.scene.add(backRoof, backLed);

    // Side stands (Left x=-28, Right x=+28)
    [-1, 1].forEach((side) => {
      const sideParapet = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 38), parapetMat);
      sideParapet.position.set(side * 27.6, 0.7, -5.0);
      this.scene.add(sideParapet);

      for (let r = 0; r < 8; r += 1) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(stepD, stepH, 38), concreteMat);
        tier.position.set(side * (28.4 + r * stepD), 1.0 + r * stepH, -5.0);
        this.scene.add(tier);
      }

      const sideRoof = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.4, 39), roofMat);
      sideRoof.position.set(side * 31.8, 1.0 + 8 * stepH + 3.6, -5.0);
      sideRoof.rotation.z = side * -0.08;
      this.scene.add(sideRoof);
    });

    // === 8 Crisp Torcida Banners (Faixas na Mureta — 100% visíveis acima das placas!) ===
    const banners = [
      { text: 'RAÇA, SUOR E GINGA', bg: '#15803d', st: '#eab308', fg: '#f8fafc', x: -16.5, y: 1.68, z: backBaseZ + 0.85, w: 9.2 },
      { text: 'DA VÁRZEA AO TOPO', bg: '#b91c1c', st: '#111827', fg: '#f8fafc', x: -5.8, y: 1.68, z: backBaseZ + 0.85, w: 9.0 },
      { text: 'A BASE VEM FORTE', bg: '#eab308', st: '#14532d', fg: '#14532d', x: 5.8, y: 1.68, z: backBaseZ + 0.85, w: 9.0 },
      { text: 'FUTEBOL ARTE', bg: '#111827', st: '#f5f2e8', fg: '#eab308', x: 16.5, y: 1.68, z: backBaseZ + 0.85, w: 8.6 },
      { text: 'TORCIDA QUE VIBRA', bg: '#1d4ed8', st: '#f8fafc', fg: '#f8fafc', x: -12.0, y: 5.35, z: backBaseZ - 3.6, w: 9.6 },
      { text: 'JOGA COM ALMA', bg: '#14532d', st: '#f5f2e8', fg: '#eab308', x: 12.0, y: 5.35, z: backBaseZ - 3.6, w: 8.8 }
    ];
    banners.forEach((b) => {
      const tex = createBannerTexture(b.text, b.bg, b.st, b.fg);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(b.w, 1.15),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, side: THREE.DoubleSide })
      );
      mesh.position.set(b.x, b.y, b.z);
      this.scene.add(mesh);
    });

    // Side stand banners
    [
      { text: 'CHUTA DE CURVA!', bg: '#eab308', st: '#111827', fg: '#111827', side: -1, z: -10 },
      { text: 'CRAQUE DA BASE', bg: '#15803d', st: '#f5f2e8', fg: '#f8fafc', side: 1, z: -10 }
    ].forEach((b) => {
      const tex = createBannerTexture(b.text, b.bg, b.st, b.fg);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(10.5, 1.15),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, side: THREE.DoubleSide })
      );
      mesh.position.set(b.side * 27.32, 0.92, b.z);
      mesh.rotation.y = b.side === -1 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(mesh);
    });

    // === Real 3D Crowd People (InstancedMesh: Torso + Head + Raised Arms!) ===
    const spots = [];
    // Back stand (~1,050 spectators)
    for (let r = 0; r < tierCount; r += 1) {
      const z = backBaseZ - r * stepD;
      const y = 1.0 + stepH * 0.5 + r * stepH;
      for (let x = -27.5; x <= 27.5; x += 0.76) {
        // Leave narrow concrete stair aisles
        if (Math.abs(x % 12) < 0.75) continue;
        if (Math.random() < 0.12) continue;
        spots.push({
          x: x + (Math.random() - 0.5) * 0.28,
          y,
          z: z + (Math.random() - 0.5) * 0.22,
          rotY: Math.random() * 0.35 - 0.175
        });
      }
    }
    // Side stands (~360 spectators)
    [-1, 1].forEach((side) => {
      for (let r = 0; r < 6; r += 1) {
        const x = side * (28.4 + r * stepD);
        const y = 1.0 + stepH * 0.5 + r * stepH;
        for (let z = -22; z <= 4; z += 0.92) {
          if (Math.random() < 0.18) continue;
          spots.push({
            x: x + (Math.random() - 0.5) * 0.2,
            y,
            z: z + (Math.random() - 0.5) * 0.3,
            rotY: side === -1 ? Math.PI / 2 : -Math.PI / 2
          });
        }
      }
    });

    const total = spots.length;
    const torsoGeo = new THREE.CapsuleGeometry(0.18, 0.36, 4, 8);
    const headGeo = new THREE.SphereGeometry(0.115, 8, 6);
    const armGeo = new THREE.CapsuleGeometry(0.048, 0.28, 3, 6);

    const torsoMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 });
    const headMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.02 });
    const armMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.02 });

    this.crowdTorsos = new THREE.InstancedMesh(torsoGeo, torsoMat, total);
    this.crowdHeads = new THREE.InstancedMesh(headGeo, headMat, total);
    this.crowdArms = new THREE.InstancedMesh(armGeo, armMat, total * 2);

    const shirtPalette = [
      '#eab308', '#15803d', '#f5f2e8', '#1f2937', '#dc2626',
      '#2563eb', '#facc15', '#16a34a', '#e2e8f0', '#b91c1c'
    ];
    const skinPalette = ['#f2c9a8', '#dfa97f', '#be7d52', '#8e5531', '#59331d'];
    const cTmp = new THREE.Color();

    this.crowdData = spots.map((s, i) => {
      const shirtHex = shirtPalette[Math.floor(Math.random() * shirtPalette.length)];
      const skinHex = skinPalette[Math.floor(Math.random() * skinPalette.length)];
      const scaleH = 0.88 + Math.random() * 0.24;
      const phase = Math.random() * Math.PI * 2;
      const cheer = Math.random() < 0.34 ? 1 : 0;

      cTmp.set(shirtHex);
      this.crowdTorsos.setColorAt(i, cTmp);
      this.crowdArms.setColorAt(i * 2, cTmp);
      this.crowdArms.setColorAt(i * 2 + 1, cTmp);

      cTmp.set(skinHex);
      this.crowdHeads.setColorAt(i, cTmp);

      return { ...s, scaleH, phase, cheer };
    });

    this.crowdTorsos.instanceColor.needsUpdate = true;
    this.crowdHeads.instanceColor.needsUpdate = true;
    this.crowdArms.instanceColor.needsUpdate = true;
    this.crowdTorsos.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.crowdHeads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.crowdArms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.scene.add(this.crowdTorsos, this.crowdHeads, this.crowdArms);
    this.updateCrowdAnimation(0);

    // === 14 Waving 3D Stadium Flags (Bandeirões de Mastro) ===
    const flagPoleMat = new THREE.MeshStandardMaterial({ color: '#d4d4d8', metalness: 0.45, roughness: 0.5 });
    const flagDefs = [
      [-21, 2], [-15, 4], [-10, 1], [-5, 6], [0, 7], [5, 5], [10, 2], [15, 6], [21, 3],
      [-18, 8], [-8, 8], [8, 8], [18, 8], [2, 3]
    ];
    flagDefs.forEach(([fx, row], idx) => {
      const fz = backBaseZ - row * stepD + 0.2;
      const fy = 1.15 + row * stepH;

      const group = new THREE.Group();
      group.position.set(fx, fy, fz);
      group.rotation.z = (idx % 2 === 0 ? 1 : -1) * (0.14 + Math.random() * 0.14);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 4.2, 6), flagPoleMat);
      pole.position.y = 2.1;
      group.add(pole);

      const clothGeo = new THREE.PlaneGeometry(2.15, 1.32, 9, 4);
      clothGeo.translate(1.075, 0, 0);
      const clothMat = new THREE.MeshStandardMaterial({
        map: createFlagTexture(idx % 5),
        side: THREE.DoubleSide,
        roughness: 0.72
      });
      const cloth = new THREE.Mesh(clothGeo, clothMat);
      cloth.position.y = 3.55;
      cloth.userData.base = new Float32Array(clothGeo.attributes.position.array);
      cloth.userData.phase = Math.random() * Math.PI * 2;
      cloth.userData.baseRotZ = group.rotation.z;
      group.add(cloth);

      this.scene.add(group);
      this.flags.push({ group, cloth });
    });
  }

  updateCrowdAnimation(t) {
    if (!this.crowdTorsos) return;
    const d = this._dummy;
    const excite = this.crowdExcitement;

    for (let i = 0; i < this.crowdData.length; i += 1) {
      const s = this.crowdData[i];
      const wave = Math.sin(t * (2.6 + excite * 6.5) + s.x * 0.22 + s.phase);
      const bounce = Math.max(0, wave) * (0.04 + excite * 0.28);
      const yBase = s.y + bounce;

      // Torso
      d.position.set(s.x, yBase + 0.36 * s.scaleH, s.z);
      d.rotation.set(0, s.rotY, Math.sin(t * 2.2 + s.phase) * (0.03 + excite * 0.09));
      d.scale.set(1, s.scaleH, 1);
      d.updateMatrix();
      this.crowdTorsos.setMatrixAt(i, d.matrix);

      // Head
      d.position.set(s.x, yBase + 0.76 * s.scaleH, s.z);
      d.rotation.set(0, s.rotY, 0);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      this.crowdHeads.setMatrixAt(i, d.matrix);

      // Arms (raised higher when cheering or during goals!)
      const armRaise = (s.cheer || excite > 0.55) ? (2.35 + Math.sin(t * 9 + s.phase) * 0.26) : 0.25 + excite * 1.45;
      [-1, 1].forEach((side, k) => {
        const ax = s.x + Math.cos(s.rotY) * side * 0.22;
        const az = s.z - Math.sin(s.rotY) * side * 0.22;
        const upOff = armRaise > 1.3 ? 0.66 : 0.42;
        d.position.set(ax, yBase + upOff * s.scaleH, az);
        d.rotation.set(0, s.rotY, side * -armRaise * 0.25);
        d.scale.set(1, 1, 1);
        d.updateMatrix();
        this.crowdArms.setMatrixAt(i * 2 + k, d.matrix);
      });
    }

    this.crowdTorsos.instanceMatrix.needsUpdate = true;
    this.crowdHeads.instanceMatrix.needsUpdate = true;
    this.crowdArms.instanceMatrix.needsUpdate = true;

    // Animate waving stadium flags
    for (let i = 0; i < this.flags.length; i += 1) {
      const { group, cloth } = this.flags[i];
      const base = cloth.userData.base;
      const pos = cloth.geometry.attributes.position;
      const arr = pos.array;
      const ph = cloth.userData.phase;
      const speed = 5.4 + excite * 4.5;

      group.rotation.z = cloth.userData.baseRotZ + Math.sin(t * (1.8 + excite * 2.5) + ph) * (0.09 + excite * 0.14);

      for (let j = 0; j < arr.length; j += 3) {
        const bx = base[j];
        const by = base[j + 1];
        const swayAmp = (bx / 2.15) * (0.18 + excite * 0.12);
        arr[j + 2] = Math.sin(t * speed - bx * 2.9 + by * 0.6 + ph) * swayAmp;
      }
      pos.needsUpdate = true;
    }

    // Animate corner flags softly
    this.cornerFlags.forEach((flag) => {
      const base = flag.userData.base;
      const pos = flag.geometry.attributes.position;
      const arr = pos.array;
      const ph = flag.userData.phase;
      for (let j = 0; j < arr.length; j += 3) {
        const bx = base[j];
        arr[j + 2] = Math.sin(t * 6.5 - bx * 5.0 + ph) * (bx * 0.16);
      }
      pos.needsUpdate = true;
    });
  }

  buildGoalAndNet() {
    const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.3 });
    const postRadius = 0.08;

    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(postRadius, postRadius, GOAL_HEIGHT, 16), postMat);
    leftPost.position.set(-GOAL_WIDTH / 2, GOAL_HEIGHT / 2, GOAL_Z);
    leftPost.castShadow = true;

    const rightPost = leftPost.clone();
    rightPost.position.x = GOAL_WIDTH / 2;

    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(postRadius, postRadius, GOAL_WIDTH + postRadius * 2, 16), postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, GOAL_HEIGHT, GOAL_Z);
    crossbar.castShadow = true;

    const rearMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.45, metalness: 0.4 });
    [-GOAL_WIDTH / 2, GOAL_WIDTH / 2].forEach((x) => {
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, GOAL_DEPTH, 8), rearMat);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(x, GOAL_HEIGHT, GOAL_Z - GOAL_DEPTH / 2);

      const backPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, GOAL_HEIGHT, 8), rearMat);
      backPole.position.set(x, GOAL_HEIGHT / 2, GOAL_Z - GOAL_DEPTH);
      this.scene.add(topBar, backPole);
    });

    this.scene.add(leftPost, rightPost, crossbar);

    const netTex = createNetTexture();
    const netMat = new THREE.MeshBasicMaterial({
      map: netTex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.netBackGeo = new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_HEIGHT, 24, 12);
    this.netBackBasePos = new Float32Array(this.netBackGeo.attributes.position.array);
    this.netBack = new THREE.Mesh(this.netBackGeo, netMat);
    this.netBack.position.set(0, GOAL_HEIGHT / 2, GOAL_Z - GOAL_DEPTH);
    this.scene.add(this.netBack);

    const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_DEPTH, 10, 5), netMat);
    netTop.rotation.x = Math.PI / 2;
    netTop.position.set(0, GOAL_HEIGHT, GOAL_Z - GOAL_DEPTH / 2);

    const netLeft = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT, 5, 8), netMat);
    netLeft.rotation.y = Math.PI / 2;
    netLeft.position.set(-GOAL_WIDTH / 2, GOAL_HEIGHT / 2, GOAL_Z - GOAL_DEPTH / 2);

    const netRight = netLeft.clone();
    netRight.position.x = GOAL_WIDTH / 2;
    this.scene.add(netTop, netLeft, netRight);
  }

  buildBall() {
    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 28, 22);
    const ballMat = new THREE.MeshStandardMaterial({
      map: createBallTexture(),
      roughness: 0.34,
      metalness: 0.08
    });
    this.ball = new THREE.Mesh(ballGeo, ballMat);
    this.ball.castShadow = true;
    this.ball.position.copy(this.ballPos);
    this.scene.add(this.ball);

    // Ground contact shadow giving immediate 3D height perception
    this.ballShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.85),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.015;
    this.scene.add(this.ballShadow);

    // Subtle 3D aerodynamic trail line behind curving ball
    const trailGeo = new THREE.BufferGeometry();
    const maxPts = 22;
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(maxPts * 3), 3));
    trailGeo.setDrawRange(0, 0);
    this.ballTrailLine = new THREE.Line(
      trailGeo,
      new THREE.LineBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.65 })
    );
    this.scene.add(this.ballTrailLine);
  }

  buildHelpers() {
    // 3D curve preview dots matched to exact physics integrator!
    const dotGeo = new THREE.SphereGeometry(0.095, 10, 8);
    for (let i = 0; i < 18; i += 1) {
      const dot = new THREE.Mesh(
        dotGeo,
        new THREE.MeshBasicMaterial({ color: '#eab308', transparent: true, opacity: 0.9 })
      );
      dot.visible = false;
      this.scene.add(dot);
      this.previewDots.push(dot);
    }

    // Tackle timing pulse ring
    this.tackleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.15, 36),
      new THREE.MeshBasicMaterial({ color: '#22c55e', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.tackleRing.rotation.x = -Math.PI / 2;
    this.tackleRing.position.y = 0.04;
    this.tackleRing.visible = false;
    this.scene.add(this.tackleRing);

    // Pass target halo (sky-blue matching blue pass curve & instruction)
    this.targetHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.14, 36),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    this.targetHalo.rotation.x = -Math.PI / 2;
    this.targetHalo.position.y = 0.04;
    this.targetHalo.visible = false;
    this.scene.add(this.targetHalo);

    // Subtle turf ring under the nearest pressing opponent
    this.presserRing = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.72, 28),
      new THREE.MeshBasicMaterial({ color: '#eab308', side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    this.presserRing.rotation.x = -Math.PI / 2;
    this.presserRing.position.y = 0.035;
    this.presserRing.visible = false;
    this.scene.add(this.presserRing);

    // Pulsing golden ring under loose ball during rebound race
    this.reboundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 32),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    this.reboundRing.rotation.x = -Math.PI / 2;
    this.reboundRing.position.y = 0.045;
    this.reboundRing.visible = false;
    this.scene.add(this.reboundRing);

    // Articulated human Goalkeeper with real gloves and colliders!
    this.goalkeeper = buildPlayerModel({
      skinTone: '#dfa97f',
      hairStyle: 'short',
      hairColor: '#1c1816',
      shirtColor: '#38bdf8',
      trimColor: '#0c4a6e',
      shortsColor: '#0f172a',
      socksColor: '#38bdf8',
      bootColor: '#f5f2e8',
      numberColor: '#0c4a6e',
      jerseyNumber: 1,
      shirtStyle: 'tucked',
      sleeve: 'long',
      sockHeight: 'high',
      isGoalkeeper: true
    });
    this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
    this.goalkeeper.rotation.y = Math.PI;
    this.scene.add(this.goalkeeper);
  }

  getActiveAttrs() {
    return this.playerConfig?.attrs || POSITIONS[this.playerConfig?.position]?.attrs || POSITIONS.CA.attrs;
  }

  setMatchEnergy(energy) {
    this.matchEnergy = clamp(Number.isFinite(energy) ? energy : 100, 15, 100);
  }

  setCarryInput(nx, ny) {
    this.carryInput.x = clamp(Number(nx) || 0, -1, 1);
    this.carryInput.y = clamp(Number(ny) || 0, -1, 1);
  }

  triggerSkillDribble(dirX = 0) {
    if (this.mode !== 'play' || (this.playState !== 'carry' && this.playState !== 'rebound')) return false;
    if (this.dribbleCut.cooldown > 0 || this.dribbleCut.active) return false;

    let chosenDir = dirX;
    if (Math.abs(chosenDir) < 0.1) {
      // Auto-pick the side away from the closest pressing defender
      let nearest = null;
      let bestDist = Infinity;
      for (const def of this.opponents) {
        const d = Math.hypot(def.position.x - this.hero.position.x, def.position.z - this.hero.position.z);
        if (d < bestDist) {
          bestDist = d;
          nearest = def;
        }
      }
      if (nearest) {
        chosenDir = nearest.position.x >= this.hero.position.x ? -1 : 1;
      } else {
        chosenDir = this.playerConfig?.foot === 'left' ? -1 : 1;
      }
    }

    this.dribbleCut = {
      active: true,
      timer: 0.36,
      dirX: Math.sign(chosenDir) || 1,
      cooldown: 0.72
    };
    this.audio?.playTackle();
    this.spawnTurfBurst(this.hero.position.clone(), 10);

    // Check if we broke an encroaching defender's ankles ("Olé!")
    let beatCount = 0;
    for (const def of this.opponents) {
      if ((def.userData.stunTimer || 0) > 0) continue;
      const dist = Math.hypot(def.position.x - this.hero.position.x, def.position.z - this.hero.position.z);
      if (dist > 0.35 && dist < 3.1) {
        def.userData.stunTimer = 1.3;
        beatCount += 1;
      }
    }
    if (beatCount > 0) {
      this.crowdExcitement = Math.max(this.crowdExcitement, 0.74);
      this.audio?.setCrowdTension(0.72);
      this.callbacks.onPlayEvent?.({
        type: 'dribbleSuccess',
        text: 'OLÉ! Que drible desconcertante!'
      });
    } else {
      this.callbacks.onPlayEvent?.({
        type: 'dribbleMove',
        text: 'Corte rápido!'
      });
    }
    return true;
  }

  setPlayerConfig(player) {
    this.playerConfig = { ...player };
    const kit = getKitPreset(player.kitId);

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
      this.scene.remove(this.hero);
      this.hero.userData.dispose?.();
      this.hero = buildHero();
      this.hero.position.copy(oldPos);
      this.hero.rotation.y = oldRotY;
      this.hero.visible = oldVis;
      this.scene.add(this.hero);
      return;
    }

    this.hero = buildHero();
    this.scene.add(this.hero);
  }

  clearDynamicActors() {
    this.opponents.forEach((m) => {
      this.scene.remove(m);
      m.userData.dispose?.();
    });
    this.opponents = [];
    this.teammates.forEach((m) => {
      this.scene.remove(m);
      m.userData.dispose?.();
    });
    this.teammates = [];
    this.runner = null;
    this.tackleRing.visible = false;
    this.targetHalo.visible = false;
    if (this.presserRing) this.presserRing.visible = false;
    if (this.reboundRing) this.reboundRing.visible = false;
    this.carryInput = { x: 0, y: 0 };
    this.dribbleCut = { active: false, timer: 0, dirX: 1, cooldown: 0 };
    this.reboundCount = 0;
    this.reboundInfo = { active: false, source: 'gk', gkRecoverTimer: 0, label: '' };
    this.hidePreviewDots();
    this.clearBallTrail();
  }

  clearBallTrail() {
    this.ballTrailPts = [];
    if (this.ballTrailLine) {
      this.ballTrailLine.geometry.setDrawRange(0, 0);
    }
  }

  setMode(newMode) {
    this.mode = newMode;
    this.isDrawing = false;
    this.swipePoints = [];
    this.lastLiveMetrics = null;
    this.clearGestureCanvas();
    this.hidePreviewDots();
    this.clearBallTrail();

    if (newMode === 'title') {
      this.clearDynamicActors();
      this.hero.visible = true;
      this.hero.position.set(0, 0, -2.2);
      this.hero.rotation.y = 0;
      this.ball.visible = true;
      this.ballPos.set(0, BALL_RADIUS, -3.2);
      this.goalkeeper.visible = true;
      this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
      this.crowdExcitement = 0.25;
      this.camPosGoal.set(4.5, 4.1, 6.2);
      this.camLookGoal.set(0, 1.4, -16);
    } else if (newMode === 'creator') {
      this.clearDynamicActors();
      this.hero.visible = true;
      this.hero.position.set(0, 0, -1.0);
      this.hero.rotation.y = this.creatorYaw;
      this.ball.visible = true;
      this.ballPos.set(0.68, BALL_RADIUS, -1.15);
      this.goalkeeper.visible = false;
      this.crowdExcitement = 0.16;
      this.updateCreatorCamera();
    } else if (newMode === 'matchIdle') {
      this.clearDynamicActors();
      this.hero.visible = true;
      this.hero.position.set(-0.5, 0, -3.0);
      this.hero.rotation.y = 0;
      this.goalkeeper.visible = true;
      this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
      this.crowdExcitement = 0.34;
      this.camPosGoal.set(9.5, 7.2, 5.4);
      this.camLookGoal.set(0, 1.2, -13.5);
    }
  }

  updateCreatorCamera() {
    this.camPosGoal.set(0, 1.42, 6.0);
    this.camLookGoal.set(0, -0.78, -1.0);
  }

  setupPlay(play) {
    this.clearDynamicActors();
    this.mode = 'play';
    this.playState = 'ready';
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
    this.gkState = {
      active: false,
      startX: 0,
      targetX: 0,
      targetY: 1.0,
      delay: 0.14,
      elapsed: 0,
      duration: 0.72,
      diveDirX: 0,
      heightFactor: 0.4,
      deflected: false
    };
    this.crowdExcitement = 0.32;

    const oppKit = {
      shirtColor: '#f1f5f9',
      trimColor: '#1e3a8a',
      shortsColor: '#1e3a8a',
      socksColor: '#f1f5f9',
      numberColor: '#1e3a8a'
    };

    if (play.type === 'shot') {
      const sideX = (Math.random() - 0.5) * 3.8;
      const distZ = -4.2 - Math.random() * 1.8;
      this.ballPos.set(sideX, BALL_RADIUS, distZ);
      this.hero.position.set(sideX - 0.22, 0, distZ + 0.85);
      this.hero.rotation.y = Math.atan2(sideX, -GOAL_Z - (-distZ)) * 0.22;

      [-2.1, 2.2].forEach((dx, i) => {
        const def = buildPlayerModel({ ...oppKit, jerseyNumber: i + 3, skinTone: i === 0 ? '#be7d52' : '#f2c9a8' });
        def.position.set(sideX * 0.48 + dx, 0, GOAL_Z + 6.4 + i * 1.2);
        def.rotation.y = Math.PI;
        def.userData.stunTimer = 0;
        def.userData.role = i === 0 ? 'presser' : 'cover';
        this.scene.add(def);
        this.opponents.push(def);
      });

      this.playState = 'carry';
      this.carryGraceTimer = 0.58;
      this.camPosGoal.set(sideX * 0.72, 2.85, distZ + 7.6);
      this.camLookGoal.set(sideX * 0.15, 0.78, GOAL_Z);
    } else if (play.type === 'dribble') {
      const sideX = (Math.random() - 0.5) * 2.8;
      this.ballPos.set(sideX, BALL_RADIUS, -1.2);
      this.hero.position.set(sideX, 0, -0.35);
      this.hero.rotation.y = 0;

      // Two staggered defenders ready to press!
      const d1 = buildPlayerModel({ ...oppKit, jerseyNumber: 5, skinTone: '#8e5531' });
      d1.position.set(sideX + (sideX >= 0 ? -0.9 : 0.9), 0, -6.4);
      d1.rotation.y = Math.PI;
      d1.userData.stunTimer = 0;
      d1.userData.role = 'presser';
      const d2 = buildPlayerModel({ ...oppKit, jerseyNumber: 4, skinTone: '#f2c9a8' });
      d2.position.set(sideX * 0.3 + (sideX >= 0 ? 1.8 : -1.8), 0, -11.2);
      d2.rotation.y = Math.PI;
      d2.userData.stunTimer = 0;
      d2.userData.role = 'cover';
      this.scene.add(d1, d2);
      this.opponents.push(d1, d2);

      this.playState = 'carry';
      this.carryGraceTimer = 0.65;
      this.camPosGoal.set(sideX * 0.7, 3.05, 6.2);
      this.camLookGoal.set(sideX * 0.25, 0.85, GOAL_Z + 1.5);
    } else if (play.type === 'freekick') {
      const sideX = (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.8);
      this.ballPos.set(sideX, BALL_RADIUS, -0.8);
      this.hero.position.set(sideX - (sideX > 0 ? -0.35 : 0.35), 0, 0.2);
      this.hero.rotation.y = 0;

      // 3-man wall blocking direct line to near corner
      const wallBaseX = sideX * 0.52;
      [-0.74, 0, 0.74].forEach((offset, idx) => {
        const man = buildPlayerModel({ ...oppKit, jerseyNumber: idx + 5, skinTone: idx === 1 ? '#8e5531' : '#dfa97f' });
        man.position.set(wallBaseX + offset, 0, -9.2);
        man.rotation.y = Math.PI;
        this.scene.add(man);
        this.opponents.push(man);
      });

      this.goalkeeper.position.set(-Math.sign(sideX) * 1.35, 0, GOAL_Z + 0.55);
      this.gkState.startX = this.goalkeeper.position.x;
      this.camPosGoal.set(sideX * 0.9, 2.65, 6.4);
      this.camLookGoal.set(sideX * 0.18, 1.05, GOAL_Z + 1.0);
    } else if (play.type === 'penalty') {
      this.ballPos.set(0, BALL_RADIUS, -7.0);
      this.hero.position.set(-0.28, 0, -5.8);
      this.hero.rotation.y = 0;
      this.camPosGoal.set(0.32, 2.55, 0.1);
      this.camLookGoal.set(0, 0.95, GOAL_Z);
    } else if (play.type === 'pass') {
      const kit = getKitPreset(this.playerConfig?.kitId);
      this.ballPos.set(-0.6, BALL_RADIUS, -0.8);
      this.hero.position.set(-0.8, 0, 0.1);
      this.hero.rotation.y = 0;

      const side = Math.random() > 0.5 ? 1 : -1;
      const runner = buildPlayerModel({
        shirtColor: kit.shirt,
        trimColor: kit.trim,
        shortsColor: kit.shorts,
        socksColor: kit.socks,
        numberColor: kit.numberColor,
        jerseyNumber: 9,
        skinTone: '#be7d52',
        hairStyle: 'short'
      });
      runner.position.set(side * 4.4, 0, -10.8);
      runner.rotation.y = Math.atan2(-side * 0.6, -1);
      this.scene.add(runner);
      this.teammates.push(runner);
      this.runner = runner;

      this.passTarget.set(side * 2.3, 0, -12.6);
      this.targetHalo.position.set(this.passTarget.x, 0.04, this.passTarget.z);
      this.targetHalo.visible = true;

      [-0.2, side * 1.9].forEach((x, idx) => {
        const def = buildPlayerModel({ ...oppKit, jerseyNumber: idx + 4, skinTone: idx === 0 ? '#59331d' : '#f2c9a8' });
        def.position.set(x, 0, -7.8 - idx * 1.2);
        def.rotation.y = Math.PI;
        def.userData.stunTimer = 0;
        def.userData.role = idx === 0 ? 'presser' : 'cover';
        this.scene.add(def);
        this.opponents.push(def);
      });

      this.playState = 'carry';
      this.carryGraceTimer = 0.72;
      this.camPosGoal.set(-side * 1.5, 9.6, 9.3);
      this.camLookGoal.set(side * 0.9, -0.1, -10.4);
    } else if (play.type === 'tackle') {
      this.hero.position.set(0, 0, -2.5);
      this.hero.rotation.y = Math.PI;
      this.goalkeeper.visible = false;

      const attacker = buildPlayerModel({
        ...oppKit,
        jerseyNumber: 9,
        skinTone: '#be7d52',
        hairStyle: 'mohawk',
        bootColor: '#e11d48'
      });
      attacker.position.set((Math.random() - 0.5) * 2.2, 0, -12.5);
      attacker.rotation.y = 0;
      this.scene.add(attacker);
      this.opponents.push(attacker);

      this.tackleWindow = {
        progress: 0,
        triggered: false,
        attackerStartX: attacker.position.x,
        attackerStartZ: -12.5
      };

      this.ballPos.set(attacker.position.x, BALL_RADIUS, attacker.position.z + 0.72);
      this.tackleRing.visible = true;
      this.tackleRing.position.set(0, 0.04, -3.5);

      this.camPosGoal.set(2.4, 3.25, 3.4);
      this.camLookGoal.set(0, 0.9, -6.5);
    }

    this.ball.position.copy(this.ballPos);
    this.audio?.setCrowdTension(0.42);
    this.callbacks.onPlayStateChange?.(this.playState);
  }

  hidePreviewDots() {
    this.previewDots.forEach((d) => {
      d.visible = false;
    });
  }

  /**
   * Converte ponto de tela (px) em alvo 3D real no plano do gol ou do gramado.
   */
  raycastScreenPoint(clientX, clientY, plane) {
    const rect = this.canvas.getBoundingClientRect();
    this._ndc.x = ((clientX - rect.left) / (rect.width || 1)) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / (rect.height || 1)) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const out = new THREE.Vector3();
    return this._raycaster.ray.intersectPlane(plane, out) ? out : null;
  }

  /**
   * Mede a VELOCIDADE REAL do risco (força) e o arqueamento lateral (curva Magnus).
   * Ignora pausas iniciais antes do dedo começar a deslizar.
   */
  computeSwipeMetrics(points) {
    const first = points[0];
    const last = points[points.length - 1];

    // Find first index where finger actually started moving (>= 8px)
    let moveStartIdx = 0;
    for (let i = 1; i < points.length; i += 1) {
      if (Math.hypot(points[i].x - first.x, points[i].y - first.y) >= 8) {
        moveStartIdx = Math.max(0, i - 1);
        break;
      }
    }

    const activePts = points.slice(moveStartIdx);
    const aFirst = activePts[0];
    const aLast = activePts[activePts.length - 1];

    let arcLength = 0;
    for (let i = 1; i < activePts.length; i += 1) {
      arcLength += Math.hypot(
        activePts[i].x - activePts[i - 1].x,
        activePts[i].y - activePts[i - 1].y
      );
    }

    const activeDurationSec = Math.max(0.055, (aLast.t - aFirst.t) / 1000);
    const avgPxPerSec = arcLength / activeDurationSec;

    // Also measure recent flick speed (last ~140ms) for snappy whip shots
    const cutoff = aLast.t - 140;
    let tailIdx = 0;
    for (let i = activePts.length - 2; i >= 0; i -= 1) {
      if (activePts[i].t <= cutoff) {
        tailIdx = i;
        break;
      }
    }
    let tailLen = 0;
    for (let i = tailIdx + 1; i < activePts.length; i += 1) {
      tailLen += Math.hypot(
        activePts[i].x - activePts[i - 1].x,
        activePts[i].y - activePts[i - 1].y
      );
    }
    const tailDurSec = Math.max(0.045, (aLast.t - activePts[tailIdx].t) / 1000);
    const tailPxPerSec = tailLen / tailDurSec;

    const screenH = this.canvas.clientHeight || 780;
    const screenW = this.canvas.clientWidth || 390;
    const combinedPxPerSec = avgPxPerSec * 0.65 + tailPxPerSec * 0.35;
    const screensPerSec = combinedPxPerSec / screenH;

    // Direct speed-to-power mapping:
    // Slow careful curve (0.6 scr/s) -> power01 ~ 0.08 (gentle placed shot)
    // Medium stroke (1.9 scr/s)      -> power01 ~ 0.42 (crisp bending shot)
    // Fast whip (4.0+ scr/s)         -> power01 ~ 0.96 (thunderbolt!)
    const power01 = clamp((screensPerSec - 0.38) / 3.65, 0.06, 1.0);

    // Signed perpendicular bow deviation from straight chord first->last = CURL!
    const dx = last.x - first.x;
    const dy = last.y - first.y;
    const chordDist = Math.hypot(dx, dy);
    const nx = -dy / Math.max(1, chordDist);
    const ny = dx / Math.max(1, chordDist);

    let maxSignedDev = 0;
    for (let i = 1; i < activePts.length - 1; i += 1) {
      const px = activePts[i].x - first.x;
      const py = activePts[i].y - first.y;
      const dev = px * nx + py * ny;
      if (Math.abs(dev) > Math.abs(maxSignedDev)) {
        maxSignedDev = dev;
      }
    }

    // Normalize curve intensity against viewport width (clamped safely)
    // Check screen right vs left bow direction:
    // Drawing an arc that bulges to the RIGHT (+X) curves back LEFT (-X), so world omegaY > 0!
    // Wait: let's measure horizontal deviation relative to chord midpoint explicitly!
    const midX = (first.x + last.x) * 0.5;
    const midY = (first.y + last.y) * 0.5;
    let bulgeX = 0;
    for (let i = 1; i < activePts.length - 1; i += 1) {
      // Interpolated chord point at same vertical progress tY
      const denom = last.y - first.y;
      const frac = Math.abs(denom) > 8 ? clamp((activePts[i].y - first.y) / denom, 0, 1) : 0.5;
      const chordX = first.x + (last.x - first.x) * frac;
      const offX = activePts[i].x - chordX;
      if (Math.abs(offX) > Math.abs(bulgeX)) {
        bulgeX = offX;
      }
    }
    const signedBow = clamp(bulgeX / (screenW * 0.24), -1.0, 1.0);
    const normCurveMag = clamp(Math.max(Math.abs(signedBow), Math.abs(maxSignedDev) / (screenW * 0.28)), 0, 1);

    return {
      first,
      last,
      dist: chordDist,
      arcLength,
      activeDurationSec,
      screensPerSec,
      power01,
      signedBow, // +1 = bowed RIGHT on screen (curves LEFT in air!), -1 = bowed LEFT (curves RIGHT!)
      normCurveMag,
      midX,
      midY
    };
  }

  /**
   * Calcula velocidade inicial 3D e spin angular ω usando projeção real da câmera no gol
   * para que a bola saia aberta na direção inicial do arco e CURVE para o ponto final!
   */
  computeTrajectory(metrics) {
    const attrs = this.getActiveAttrs();
    const curveStat = 0.8 + (attrs.curve - 40) * 0.016; // 0.8 to 1.25+
    const finishStat = 0.94 + (attrs.finish - 40) * 0.004;

    if (this.currentPlay?.type === 'pass') {
      const hitGround = this.raycastScreenPoint(metrics.last.x, metrics.last.y, this._groundPlane);
      const targetX = hitGround ? clamp(hitGround.x, -11, 11) : 0;
      const targetZ = hitGround ? clamp(hitGround.z, GOAL_Z + 1.5, -2.5) : -12;

      const dz = Math.min(-3, targetZ - this.ballPos.z);
      const dist = Math.hypot(targetX - this.ballPos.x, dz);
      // Pass speed strictly driven by swipe speed!
      const horizSpeed = 9.5 + metrics.power01 * 11.0; // 9.5 -> 20.5 m/s
      const flightT = clamp(dist / horizSpeed, 0.55, 1.9);

      // Compensate drag so ball actually arrives at desired target
      const dragComp = 1 + 0.5 * AIR_DRAG * flightT;
      // Lateral Magnus spin: right bulge (+signedBow) -> bend LEFT (accelX < 0)
      const omegaY = metrics.signedBow * 15.5 * curveStat;
      const avgAccelX = -omegaY * this.magnusCoeff * Math.abs(dz / flightT);
      const vx = ((targetX - this.ballPos.x) / flightT) * dragComp - 0.46 * avgAccelX * flightT;
      const vz = (dz / flightT) * dragComp;
      const vy = clamp(1.8 + 0.5 * GRAVITY * flightT * 0.42 + metrics.power01 * 1.4, 2.0, 6.2);

      return {
        vel: new THREE.Vector3(vx, vy, vz),
        omega: new THREE.Vector3(0.8 + metrics.power01 * 2.2, omegaY, 0),
        speedKmh: Math.round(Math.hypot(vx, vy * 0.5, vz) * 3.6),
        curvePct: Math.round(metrics.normCurveMag * 100),
        powerPct: Math.round(metrics.power01 * 100),
        flightTimeEst: flightT
      };
    }

    // SHOTS / DRIBBLE / FREE KICKS / PENALTIES
    const hitGoal = this.raycastScreenPoint(metrics.last.x, metrics.last.y, this._goalPlane);
    let targetX = hitGoal ? clamp(hitGoal.x, -GOAL_WIDTH * 0.92, GOAL_WIDTH * 0.92) : 0;
    let targetY = hitGoal ? clamp(hitGoal.y, 0.25, GOAL_HEIGHT + 2.2) : 1.3;

    if (!hitGoal) {
      targetY = 1.2 + metrics.power01 * 0.8;
    }

    const dz = Math.min(-2.5, GOAL_Z - this.ballPos.z);
    const distZ = Math.abs(dz);

    const forwardSpeed = (10.6 + metrics.power01 * 12.2) * finishStat;
    const flightT = clamp(distZ / forwardSpeed, 0.36, 1.95);

    const dragFactor = (AIR_DRAG * flightT) / Math.max(0.001, 1 - Math.exp(-AIR_DRAG * flightT));

    const maxOmegaY = 19.5 * curveStat;
    const omegaY = metrics.signedBow * maxOmegaY;
    const approxMagnusAx = -omegaY * this.magnusCoeff * forwardSpeed;

    const vx = ((targetX - this.ballPos.x) / flightT) * dragFactor - 0.51 * approxMagnusAx * flightT;
    const vz = (dz / flightT) * dragFactor;

    const topspinX = metrics.power01 > 0.55 ? (metrics.power01 - 0.45) * 6.5 : 0.6;
    const vy = ((targetY - this.ballPos.y) * (1 + 0.35 * AIR_DRAG * flightT) + 0.5 * (GRAVITY + topspinX * 0.22) * flightT * flightT) / flightT;

    const totalSpeedMs = Math.hypot(vx, vy * 0.65, vz);
    return {
      vel: new THREE.Vector3(vx, clamp(vy, 1.4, 12.2), vz),
      omega: new THREE.Vector3(topspinX, omegaY, -omegaY * 0.25),
      speedKmh: Math.round(totalSpeedMs * 3.6 * 1.18),
      curvePct: Math.round(metrics.normCurveMag * 100),
      powerPct: Math.round(metrics.power01 * 100),
      flightTimeEst: flightT
    };
  }

  /**
   * Integrador físico único (usado tanto na prévia pontilhada quanto no voo real)
   * com arrasto aerodinâmico, força Magnus (omega × vel) e gravidade.
   */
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

  updatePreviewDots(metrics) {
    if (!this.currentPlay || this.currentPlay.type === 'tackle') return;
    const traj = this.computeTrajectory(metrics);
    const p = this.ballPos.clone();
    const v = traj.vel.clone();
    const w = traj.omega.clone();
    const subDt = 0.02;
    const dotEvery = 4;

    let dotIdx = 0;
    for (let step = 1; step <= 85 && dotIdx < this.previewDots.length; step += 1) {
      this.stepBallState(p, v, w, subDt);
      if (step % dotEvery === 0) {
        const dot = this.previewDots[dotIdx];
        if (p.y < 0.06 || p.z < GOAL_Z - 0.3) {
          dot.visible = false;
        } else {
          dot.visible = true;
          dot.position.copy(p);
          const s = 1 - dotIdx * 0.038;
          dot.scale.setScalar(Math.max(0.42, s));
          dot.material.opacity = Math.max(0.22, 0.92 - dotIdx * 0.045);
          dot.material.color.set(this.currentPlay.type === 'pass' ? '#38bdf8' : '#eab308');
        }
        dotIdx += 1;
      }
    }
    for (let i = dotIdx; i < this.previewDots.length; i += 1) {
      this.previewDots[i].visible = false;
    }
  }

  executeSwipe(points) {
    if (!this.currentPlay || points.length < 2) return;
    if (this.playState !== 'ready' && this.playState !== 'carry') return;

    const first = points[0];
    const last = points[points.length - 1];
    const rawDx = last.x - first.x;
    const rawDy = last.y - first.y;

    // Quick predominantly lateral swipe while carrying triggers skill dribble cut!
    if (
      this.playState === 'carry' &&
      Math.abs(rawDx) > 34 &&
      Math.abs(rawDx) > Math.abs(rawDy) * 1.4 &&
      rawDy > -45
    ) {
      this.hidePreviewDots();
      this.audio?.unlock();
      this.triggerSkillDribble(Math.sign(rawDx));
      return;
    }

    const metrics = this.computeSwipeMetrics(points);
    if (metrics.arcLength < 26) return;

    this.hidePreviewDots();
    this.audio?.unlock();

    if (this.currentPlay.type === 'tackle') {
      this.executeTackleAttempt();
      return;
    }

    const traj = this.computeTrajectory(metrics);
    this.ballVel.copy(traj.vel);
    this.ballOmega.copy(traj.omega);
    this.ballCurved = traj.curvePct;
    this.playState = 'flight';
    this.carryInput = { x: 0, y: 0 };
    if (this.presserRing) this.presserRing.visible = false;
    this.kickAnimTimer = 0.001;
    this.playClock = 0;
    this.clearBallTrail();
    this.callbacks.onPlayStateChange?.('flight');

    // Predict GK dive target using ACTUAL physics rollout (with human misread on high curve!)
    if (this.currentPlay.type !== 'pass') {
      const sp = this.ballPos.clone();
      const sv = this.ballVel.clone();
      const sw = this.ballOmega.clone();
      let predX = this.goalkeeper.position.x;
      let predY = 1.0;
      let arrivalT = 0.9;
      for (let k = 1; k <= 140; k += 1) {
        this.stepBallState(sp, sv, sw, 0.02);
        if (sp.z <= GOAL_Z + 0.55) {
          predX = sp.x;
          predY = clamp(sp.y, 0.35, 2.35);
          arrivalT = k * 0.02;
          break;
        }
      }
      const curveTrick = (this.ballCurved / 100) * 1.15;
      const mistake = (Math.random() - 0.5) * ((this.currentPlay.type === 'penalty' ? 2.8 : 1.55) + curveTrick);
      const tgtX = clamp(predX + mistake, -GOAL_WIDTH * 0.48, GOAL_WIDTH * 0.48);

      this.gkState = {
        active: true,
        startX: this.goalkeeper.position.x,
        targetX: tgtX,
        targetY: predY,
        delay: (this.currentPlay.type === 'freekick' ? 0.16 : 0.12) + (this.ballCurved / 100) * 0.08,
        elapsed: 0,
        duration: Math.max(0.36, arrivalT * 0.92),
        diveDirX: tgtX - this.goalkeeper.position.x,
        heightFactor: clamp((predY - 0.45) / 1.85, 0.05, 1.0),
        deflected: false
      };
    }

    this.audio?.playKick(clamp(metrics.power01 * 0.95 + 0.25, 0.28, 1.15));
    this.audio?.setCrowdTension(0.76);
    this.crowdExcitement = 0.52;
    this.spawnTurfBurst(this.ballPos.clone(), 12);
    this.callbacks.onKickTelemetry?.({ speedKmh: traj.speedKmh, curvePct: traj.curvePct });
  }

  executeTackleAttempt() {
    if (this.tackleWindow.triggered) return;
    this.tackleWindow.triggered = true;
    this.playState = 'resolved';
    this.tackleRing.visible = false;

    const p = this.tackleWindow.progress;
    const attrs = this.getActiveAttrs();
    const forgiving = (attrs.tackle - 40) * 0.003;
    const low = 0.52 - forgiving;
    const high = 0.96 + forgiving;

    const attacker = this.opponents[0];
    this.audio?.playTackle();
    this.spawnTurfBurst(this.hero.position.clone(), 16);

    if (p >= low && p <= high) {
      this.audio?.setCrowdTension(0.65);
      this.crowdExcitement = 0.72;
      this.ballVel.set((Math.random() - 0.5) * 4, 2.2, -10.5);
      if (attacker) {
        attacker.position.x += 0.65;
        attacker.rotation.z = 0.35;
      }
      this.callbacks.onPlayResult?.({
        outcome: 'tackle',
        title: 'DESARME LIMPO!',
        subtitle: 'Tempo exato na bola — aplausos da arquibancada!',
        ratingDelta: 0.7,
        scoutDelta: 15,
        energyDelta: -7,
        variant: 'success'
      });
    } else if (p < low) {
      this.audio?.playWhistle('foul');
      this.audio?.playCrowdGroan();
      this.callbacks.onPlayResult?.({
        outcome: 'foul',
        title: 'FALTA MARCADA',
        subtitle: 'Entrou cedo demais no lance',
        ratingDelta: -0.45,
        scoutDelta: -6,
        energyDelta: -8,
        variant: 'foul'
      });
    } else {
      this.audio?.playCrowdGroan();
      this.callbacks.onPlayResult?.({
        outcome: 'dribbled',
        title: 'PASSOU BATIDO',
        subtitle: 'Bote atrasado — atacante levou na corrida',
        ratingDelta: -0.5,
        scoutDelta: -8,
        energyDelta: -6,
        variant: 'miss'
      });
    }
  }

  /**
   * Teste de contato FÍSICO 3D REAL entre a esfera da bola e os segmentos/articulações
   * do goleiro ou jogador da barreira (zero caixas invisíveis!).
   */
  checkActorPhysicalContact(actor, ballCenter, includeGloves = false) {
    const col = actor?.userData?.colliders;
    if (!col) return null;
    actor.updateMatrixWorld(true);

    const wp = (node, target) => node.getWorldPosition(target);
    const hitSphere = (node, radius, partName) => {
      wp(node, this._tmpA);
      const dist = ballCenter.distanceTo(this._tmpA);
      const threshold = BALL_RADIUS + radius;
      if (dist <= threshold) {
        return { part: partName, point: this._tmpA.clone(), dist };
      }
      return null;
    };
    const hitCapsule = (n1, n2, radius, partName) => {
      wp(n1, this._tmpA);
      wp(n2, this._tmpB);
      const distSq = pointToSegmentDistSq(ballCenter, this._tmpA, this._tmpB);
      const threshold = BALL_RADIUS + radius;
      if (distSq <= threshold * threshold) {
        this._tmpC.copy(this._tmpA).lerp(this._tmpB, 0.5);
        return { part: partName, point: this._tmpC.clone(), dist: Math.sqrt(distSq) };
      }
      return null;
    };

    const handR = includeGloves ? 0.145 : 0.065;
    // Check extremities (gloves/arms) first for realistic fingertip deflections
    return (
      hitSphere(col.leftHand, handR, 'luva esquerda') ||
      hitSphere(col.rightHand, handR, 'luva direita') ||
      hitCapsule(col.leftElbow, col.leftHand, 0.068, 'braço') ||
      hitCapsule(col.rightElbow, col.rightHand, 0.068, 'braço') ||
      hitCapsule(col.leftShoulder, col.leftElbow, 0.072, 'ombro') ||
      hitCapsule(col.rightShoulder, col.rightElbow, 0.072, 'ombro') ||
      hitSphere(col.head, 0.125, 'cabeça') ||
      hitCapsule(col.pelvis, col.torso, 0.165, 'peito') ||
      hitCapsule(col.leftHip, col.leftKnee, 0.095, 'perna') ||
      hitCapsule(col.rightHip, col.rightKnee, 0.095, 'perna') ||
      hitCapsule(col.leftKnee, col.leftFoot, 0.078, 'pé') ||
      hitCapsule(col.rightKnee, col.rightFoot, 0.078, 'pé')
    );
  }

  spawnTurfBurst(origin, count = 12) {
    const geo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    const mat = new THREE.MeshBasicMaterial({ color: '#3b8c40' });
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(origin.x, 0.12, origin.z);
      m.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 4.2,
        1.7 + Math.random() * 2.5,
        (Math.random() - 0.5) * 4.2
      );
      m.userData.life = 0.68;
      this.scene.add(m);
      this.particles.push(m);
    }
  }

  spawnGoalSparks(origin) {
    const geo = new THREE.SphereGeometry(0.085, 6, 6);
    for (let i = 0; i < 34; i += 1) {
      const col = i % 2 === 0 ? '#eab308' : '#22c55e';
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col }));
      m.position.copy(origin);
      m.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 9,
        2.5 + Math.random() * 6.5,
        (Math.random() - 0.5) * 7
      );
      m.userData.life = 1.45;
      this.scene.add(m);
      this.particles.push(m);
    }
  }

  resolvePlayOutcome(payload) {
    if (this.playState === 'resolved') return;
    this.playState = 'resolved';
    this.callbacks.onPlayResult?.(payload);
  }

  updateNetWave(dt) {
    if (!this.netWave.active) return;
    this.netWave.time += dt;
    const posAttr = this.netBackGeo.attributes.position;
    const arr = posAttr.array;
    const base = this.netBackBasePos;
    const localHitX = this.netWave.point.x;
    const localHitY = this.netWave.point.y - GOAL_HEIGHT / 2;
    const decay = Math.exp(-this.netWave.time * 2.2);

    for (let i = 0; i < arr.length; i += 3) {
      const bx = base[i];
      const by = base[i + 1];
      const dist = Math.hypot(bx - localHitX, by - localHitY);
      const wave = Math.exp(-dist * 0.6) * Math.sin(this.netWave.time * 16 - dist * 2.1) * 0.66 * decay;
      arr[i + 2] = -Math.abs(wave * 1.15) - wave * 0.35;
    }
    posAttr.needsUpdate = true;

    if (this.netWave.time > 2.3) {
      this.netWave.active = false;
      arr.set(base);
      posAttr.needsUpdate = true;
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.userData.life -= dt;
      if (p.userData.life <= 0) {
        this.scene.remove(p);
        this.particles.splice(i, 1);
        continue;
      }
      p.userData.vel.y -= 11.2 * dt;
      p.position.addScaledVector(p.userData.vel, dt);
      p.scale.setScalar(Math.max(0.15, p.userData.life));
    }
  }

  updateBallTrail() {
    if (this.ballCurved < 16 && this.playState !== 'flight') return;
    this.ballTrailPts.push(this.ballPos.clone());
    const maxPts = 22;
    if (this.ballTrailPts.length > maxPts) {
      this.ballTrailPts.shift();
    }
    const pos = this.ballTrailLine.geometry.attributes.position.array;
    for (let i = 0; i < this.ballTrailPts.length; i += 1) {
      pos[i * 3] = this.ballTrailPts[i].x;
      pos[i * 3 + 1] = this.ballTrailPts[i].y;
      pos[i * 3 + 2] = this.ballTrailPts[i].z;
    }
    this.ballTrailLine.geometry.attributes.position.needsUpdate = true;
    this.ballTrailLine.geometry.setDrawRange(0, this.ballTrailPts.length);
  }

  updateFlight(dt) {
    this.playClock += dt;
    const subSteps = 4;
    const subDt = dt / subSteps;

    // Update goalkeeper movement & diving pose cleanly
    if (this.gkState.active && this.playClock > this.gkState.delay && this.goalkeeper) {
      this.gkState.elapsed += dt;
      const p = clamp(this.gkState.elapsed / this.gkState.duration, 0, 1);
      const ease = 1 - Math.pow(1 - p, 2.1);
      this.goalkeeper.position.x = this.gkState.startX + (this.gkState.targetX - this.gkState.startX) * ease;
      animateGoalkeeperDive(this.goalkeeper, this.gkState.diveDirX, p, this.gkState.heightFactor);
    }

    for (let s = 0; s < subSteps; s += 1) {
      const prevZ = this.ballPos.z;
      this.stepBallState(this.ballPos, this.ballVel, this.ballOmega, subDt);

      // Rotate ball visibly according to velocity + Magnus spin
      this.ball.rotation.x -= this.ballVel.z * subDt * 2.25;
      this.ball.rotation.y += this.ballOmega.y * subDt * 0.55;
      this.ball.rotation.z -= this.ballOmega.z * subDt * 0.55;

      // Ground bounce
      if (this.ballPos.y < BALL_RADIUS) {
        this.ballPos.y = BALL_RADIUS;
        this.ballVel.y = Math.abs(this.ballVel.y) * 0.45;
        this.ballVel.x *= 0.88;
        this.ballVel.z *= 0.9;
      }

      // PASS mode resolution
      if (this.currentPlay?.type === 'pass') {
        if (this.runner) {
          this.runner.position.lerp(this.passTarget, subDt * 1.9);
          animatePlayerPose(this.runner, 'run', this.time);
        }
        for (const def of this.opponents) {
          if (this.checkActorPhysicalContact(def, this.ballPos, false)) {
            this.audio?.playCrowdGroan();
            this.resolvePlayOutcome({
              outcome: 'intercepted',
              title: 'INTERCEPTADO',
              subtitle: 'O zagueiro cortou a trajetória do passe',
              ratingDelta: -0.35,
              scoutDelta: -5,
              energyDelta: -5,
              variant: 'miss'
            });
            return;
          }
        }
        const distToTarget = Math.hypot(this.ballPos.x - this.passTarget.x, this.ballPos.z - this.passTarget.z);
        if (distToTarget < 1.8 || (this.runner && Math.hypot(this.ballPos.x - this.runner.position.x, this.ballPos.z - this.runner.position.z) < 1.45)) {
          this.audio?.playGoalRoar(false);
          this.crowdExcitement = 0.82;
          this.spawnGoalSparks(this.passTarget.clone().setY(1.2));
          this.resolvePlayOutcome({
            outcome: 'assist',
            title: 'PASSE DECISIVO!',
            subtitle: 'Deixou o companheiro na cara do gol!',
            ratingDelta: 0.75,
            scoutDelta: 16,
            energyDelta: -5,
            variant: 'success'
          });
          return;
        }
        continue;
      }

      // Physical 3D wall / defender block collision (free kick & open play shots!)
      if (this.currentPlay.type === 'freekick' || this.currentPlay.type === 'shot' || this.currentPlay.type === 'dribble') {
        for (const man of this.opponents) {
          if (this.currentPlay.type !== 'freekick' && this.playClock < 0.08) continue;
          const hit = this.checkActorPhysicalContact(man, this.ballPos, false);
          if (hit) {
            const normal = this.ballPos.clone().sub(hit.point).normalize();
            if (normal.lengthSq() < 1e-5) normal.set(0, 0.2, 1);
            this.ballVel.reflect(normal).multiplyScalar(0.45);
            this.audio?.playKick(0.52);
            if (this.currentPlay.type !== 'freekick' && this.ballVel.z > 0 && this.reboundCount < 2) {
              this.startReboundRace('block', 'TRAVADO! Bola viva na área!');
              return;
            }
            this.audio?.playCrowdGroan();
            this.resolvePlayOutcome({
              outcome: 'blocked',
              title: this.currentPlay.type === 'freekick' ? 'NA BARREIRA!' : 'BLOQUEADO!',
              subtitle: this.currentPlay.type === 'freekick'
                ? 'Desenhe um arco mais aberto ou mais alto!'
                : 'Drible o marcador para abrir o ângulo!',
              ratingDelta: -0.2,
              scoutDelta: -3,
              energyDelta: -6,
              variant: 'miss'
            });
            return;
          }
        }
      }

      // Physical 3D GOALKEEPER contact check (NO invisible boxes!)
      if (!this.gkState.deflected && this.ballPos.z <= GOAL_Z + 1.4 && this.ballPos.z >= GOAL_Z - 0.35) {
        const hit = this.checkActorPhysicalContact(this.goalkeeper, this.ballPos, true);
        if (hit) {
          this.gkState.deflected = true;
          const speed = this.ballVel.length();
          const distCenter = Math.abs(this.ballPos.x - this.goalkeeper.position.x);
          const isFirmCatch =
            speed < 12.6 &&
            this.ballCurved < 42 &&
            (hit.part === 'peito' || distCenter < 0.34);

          if (isFirmCatch) {
            this.ballVel.set(0, 0, 0);
            this.ballOmega.set(0, 0, 0);
            this.audio?.playKick(0.55);
            this.audio?.playCrowdGroan();
            this.resolvePlayOutcome({
              outcome: 'saved',
              title: 'ENCAIXOU!',
              subtitle: `Defesa firme no ${hit.part} sem dar rebote!`,
              ratingDelta: 0.15,
              scoutDelta: 3,
              energyDelta: -6,
              variant: 'miss'
            });
            return;
          }

          const normal = this.ballPos.clone().sub(hit.point);
          if (normal.lengthSq() < 1e-5) normal.set((Math.random() - 0.5) * 0.4, 0.25, 1);
          normal.normalize();

          const parryOutWide = Math.abs(this.ballPos.x) > 2.4 && Math.abs(normal.x) > 0.65;
          if (parryOutWide || this.reboundCount >= 2) {
            normal.z = 0.25;
            normal.x = Math.sign(this.ballPos.x || 1) * 0.9;
            normal.normalize();
            this.ballVel.copy(normal).multiplyScalar(Math.max(5.5, speed * 0.48));
            this.ballOmega.multiplyScalar(0.3);
            this.audio?.playKick(0.7);
            this.audio?.playCrowdGroan();
            this.crowdExcitement = 0.55;
            this.resolvePlayOutcome({
              outcome: 'saved',
              title: 'ESPALMOU!',
              subtitle: `Goleiro mandou pra escanteio com a ${hit.part}!`,
              ratingDelta: 0.2,
              scoutDelta: 4,
              energyDelta: -6,
              variant: 'miss'
            });
            return;
          }

          // Rebound back into the penalty box! Ball stays ALIVE!
          normal.z = Math.max(0.68, Math.abs(normal.z));
          normal.x = clamp((this.hero.position.x - this.ballPos.x) * 0.08 + normal.x * 0.55, -0.58, 0.58);
          normal.y = clamp(Math.max(0.18, normal.y * 0.5), 0.15, 0.45);
          normal.normalize();
          const reboundSpeed = clamp(speed * 0.44, 5.2, 8.6);
          this.ballVel.copy(normal).multiplyScalar(reboundSpeed);
          this.ballOmega.multiplyScalar(0.25);
          this.audio?.playKick(0.72);
          this.startReboundRace('gk', `REBOTE! Goleiro espalmou (${hit.part})!`);
          return;
        }
      }

      // Goalposts / Crossbar collision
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
        if (Math.random() < 0.38) {
          this.ballVel.x *= 0.8;
          this.ballVel.y *= 0.7;
        } else {
          this.ballVel.z = Math.max(4.6, Math.abs(this.ballVel.z) * 0.46);
          this.ballVel.x = clamp(-Math.sign(this.ballPos.x || 1) * (1.8 + Math.random() * 2.2), -4.2, 4.2);
          this.ballVel.y = Math.max(2.0, Math.abs(this.ballVel.y) * 0.45);
          this.ballOmega.multiplyScalar(0.2);

          if (this.reboundCount < 2) {
            this.startReboundRace('post', 'NA TRAVE! Corre pro rebote!');
            return;
          }

          this.audio?.playCrowdGroan();
          this.resolvePlayOutcome({
            outcome: 'post',
            title: 'NA TRAVE!',
            subtitle: 'Bola explodiu no ferro!',
            ratingDelta: 0.25,
            scoutDelta: 6,
            energyDelta: -6,
            variant: 'miss'
          });
          return;
        }
      }

      // Goal line crossed!
      if (prevZ > GOAL_Z && this.ballPos.z <= GOAL_Z && !this.goalTriggered) {
        if (insideWidth && this.ballPos.y < GOAL_HEIGHT) {
          this.goalTriggered = true;
          const isTopCorner = this.ballPos.y > 1.48 && Math.abs(this.ballPos.x) > 1.85;
          const isGolaco = isTopCorner || this.ballCurved >= 35 || this.postHitOnce || this.reboundCount > 0;

          this.netWave = {
            active: true,
            time: 0,
            point: this.ballPos.clone()
          };
          this.audio?.playNetSwish();
          this.audio?.playGoalRoar(isGolaco);
          this.crowdExcitement = 1.0;
          this.shakeAmount = isGolaco ? 0.34 : 0.18;
          this.slowMoTimer = isGolaco ? 1.1 : 0.38;
          this.timeScale = isGolaco ? 0.28 : 0.65;
          this.spawnGoalSparks(this.ballPos.clone().setZ(GOAL_Z - 0.6));
          this.ballVel.multiplyScalar(0.32);

          this.resolvePlayOutcome({
            outcome: isGolaco ? 'golaco' : 'goal',
            title: this.reboundCount > 0 ? 'GOL NO REBOTE!' : isGolaco ? 'GOLAÇO!' : 'GOOOOL!',
            subtitle: this.reboundCount > 0
              ? 'Oportunismo puro! Conferiu na sobra!'
              : this.postHitOnce
                ? 'Na trave e lá dentro!'
                : isTopCorner
                  ? 'Na gaveta! Goleiro nem achou!'
                  : this.ballCurved >= 35
                    ? `Curva absurda (${this.ballCurved}% de efeito)!`
                    : 'Belo chute no fundo da rede!',
            ratingDelta: isGolaco ? 1.2 : 0.85,
            scoutDelta: isGolaco ? 24 : 17,
            energyDelta: -7,
            variant: isGolaco ? 'golaco' : 'success'
          });
          return;
        }

        this.audio?.playCrowdGroan();
        this.resolvePlayOutcome({
          outcome: 'miss',
          title: this.ballPos.y >= GOAL_HEIGHT ? 'POR CIMA!' : 'PARA FORA!',
          subtitle: 'Ajuste o final do traço dentro da trave',
          ratingDelta: -0.25,
          scoutDelta: -4,
          energyDelta: -6,
          variant: 'miss'
        });
        return;
      }

      if (this.ballPos.z < GOAL_Z - GOAL_DEPTH + BALL_RADIUS) {
        this.ballPos.z = GOAL_Z - GOAL_DEPTH + BALL_RADIUS;
        this.ballVel.z = -Math.abs(this.ballVel.z) * 0.22;
      }
    }

    if (this.currentPlay?.type === 'pass' && (this.playClock > 2.8 || this.ballPos.z < GOAL_Z - 1)) {
      this.audio?.playCrowdGroan();
      this.resolvePlayOutcome({
        outcome: 'miss',
        title: 'PASSE LONGO',
        subtitle: 'A bola fugiu do alcance do atacante',
        ratingDelta: -0.25,
        scoutDelta: -4,
        energyDelta: -5,
        variant: 'miss'
      });
    } else if (this.playClock > 3.6 && !this.goalTriggered) {
      this.resolvePlayOutcome({
        outcome: 'miss',
        title: 'SEM FORÇA',
        subtitle: 'Faça o risco um pouco mais rápido!',
        ratingDelta: -0.2,
        scoutDelta: -3,
        energyDelta: -5,
        variant: 'miss'
      });
    }

    this.updateBallTrail();
  }

  startReboundRace(source, labelText) {
    this.reboundCount += 1;
    this.playState = 'rebound';
    this.reboundInfo = {
      active: true,
      source,
      gkRecoverTimer: source === 'gk' ? 0.92 : 0.45,
      label: labelText,
      elapsed: 0
    };
    this.gkState.active = false;
    this.gkState.deflected = false;
    this.postHitOnce = false;
    this.hidePreviewDots();
    this.clearBallTrail();
    if (this.reboundRing) {
      this.reboundRing.visible = true;
      this.reboundRing.position.set(this.ballPos.x, 0.045, this.ballPos.z);
    }
    this.crowdExcitement = 0.85;
    this.audio?.setCrowdTension(0.92);
    this.callbacks.onPlayStateChange?.('rebound');
    this.callbacks.onPlayEvent?.({
      type: 'reboundStart',
      text: labelText
    });
  }

  updateCarryState(dt) {
    const attrs = this.getActiveAttrs();
    const energyFactor = 0.86 + (this.matchEnergy / 100) * 0.14;
    const heroSpeed = (4.6 + (attrs.physical - 40) * 0.025) * energyFactor;
    const difficulty = this.currentPlay?.difficulty || 1.0;

    if (this.carryGraceTimer > 0) this.carryGraceTimer -= dt;
    if (this.dribbleCut.cooldown > 0) this.dribbleCut.cooldown -= dt;

    // Move hero with carry joystick or skill dribble cut!
    let moveX = this.carryInput.x;
    let moveZ = -this.carryInput.y; // stick UP = ny > 0 -> move toward goal (-Z)!

    if (this.dribbleCut.active) {
      this.dribbleCut.timer -= dt;
      this.hero.position.x = clamp(this.hero.position.x + this.dribbleCut.dirX * 6.4 * dt, -17.5, 17.5);
      this.hero.position.z = clamp(this.hero.position.z - 2.4 * dt, GOAL_Z + 1.85, 3.2);
      const targetYaw = Math.atan2(-this.dribbleCut.dirX, 0.5);
      this.hero.rotation.y += (targetYaw - this.hero.rotation.y) * Math.min(1, dt * 10);
      animatePlayerPose(this.hero, 'dribbleCut', this.time, this.dribbleCut.dirX);
      if (this.dribbleCut.timer <= 0) {
        this.dribbleCut.active = false;
      }
    } else if (Math.hypot(moveX, moveZ) > 0.08) {
      const mag = Math.min(1, Math.hypot(moveX, moveZ));
      const nx = moveX / Math.max(0.001, Math.hypot(moveX, moveZ));
      const nz = moveZ / Math.max(0.001, Math.hypot(moveX, moveZ));
      this.hero.position.x = clamp(this.hero.position.x + nx * heroSpeed * mag * dt, -17.5, 17.5);
      this.hero.position.z = clamp(this.hero.position.z + nz * heroSpeed * mag * dt, GOAL_Z + 1.85, 3.2);
      // Hero front faces -Z -> atan2(-nx, -nz) aligns face with velocity!
      const yaw = Math.atan2(-nx, -nz);
      let diff = yaw - this.hero.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.hero.rotation.y += diff * Math.min(1, dt * 10);
      animatePlayerPose(this.hero, 'carry', this.time);
    } else {
      animatePlayerPose(this.hero, 'idle', this.time);
    }

    // Keep ball tightly dribbled in front of hero's preferred foot
    const footSign = this.playerConfig?.foot === 'left' ? -0.18 : 0.18;
    const fx = -Math.sin(this.hero.rotation.y);
    const fz = -Math.cos(this.hero.rotation.y);
    const rx = Math.cos(this.hero.rotation.y);
    const rz = -Math.sin(this.hero.rotation.y);
    const tap = (Math.hypot(moveX, moveZ) > 0.08 || this.dribbleCut.active) ? (0.82 + Math.abs(Math.sin(this.time * 12)) * 0.22) : 0.85;
    const targetBallX = this.hero.position.x + fx * tap + rx * footSign;
    const targetBallZ = this.hero.position.z + fz * tap + rz * footSign;
    this.ballPos.x += (targetBallX - this.ballPos.x) * Math.min(1, dt * 14);
    this.ballPos.z += (targetBallZ - this.ballPos.z) * Math.min(1, dt * 14);
    this.ballPos.y = BALL_RADIUS;
    if (Math.hypot(moveX, moveZ) > 0.08 || this.dribbleCut.active) {
      this.ball.rotation.x += dt * 7.5;
    }

    // Slightly ease defender pressure while user is actively drawing a curved shot/pass
    const pressScale = this.isDrawing ? 0.62 : 1.0;

    // Update pressing opponents!
    let closest = null;
    let closestDist = Infinity;
    for (const def of this.opponents) {
      if ((def.userData.stunTimer || 0) > 0) {
        def.userData.stunTimer -= dt;
        animatePlayerPose(def, 'stumble', this.time);
        continue;
      }
      const d = Math.hypot(this.ballPos.x - def.position.x, this.ballPos.z - def.position.z);
      if (d < closestDist) {
        closestDist = d;
        closest = def;
      }
    }

    for (const def of this.opponents) {
      if ((def.userData.stunTimer || 0) > 0) continue;
      let tx = this.ballPos.x;
      let tz = this.ballPos.z;
      let speed = 3.65 * difficulty * pressScale;

      if (def !== closest && this.opponents.length > 1) {
        // Cover defender guards the lane between ball and goal/pass target
        if (this.currentPlay?.type === 'pass') {
          tx = this.passTarget.x * 0.65 + this.ballPos.x * 0.35;
          tz = Math.min(-6.5, this.passTarget.z * 0.5 + this.ballPos.z * 0.5);
        } else {
          tx = this.ballPos.x * 0.45 + (def.position.x >= 0 ? 1.4 : -1.4);
          tz = Math.max(GOAL_Z + 3.8, (this.ballPos.z + GOAL_Z) * 0.52);
        }
        speed = 2.75 * difficulty * pressScale;
      }

      const dx = tx - def.position.x;
      const dz = tz - def.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.25) {
        def.position.x += (dx / dist) * speed * dt;
        def.position.z += (dz / dist) * speed * dt;
        // Face target (model front is -Z)
        def.rotation.y = Math.atan2(-dx, -dz);
        animatePlayerPose(def, 'run', this.time);
      } else {
        animatePlayerPose(def, 'idle', this.time);
      }

      // Steal ball if non-stunned defender reaches within 0.78m (unless hero is mid dribbleCut!)
      const ballDist = Math.hypot(this.ballPos.x - def.position.x, this.ballPos.z - def.position.z);
      if (this.carryGraceTimer <= 0 && !this.dribbleCut.active && ballDist < 0.78) {
        this.audio?.playTackle();
        this.audio?.playCrowdGroan();
        this.spawnTurfBurst(this.ballPos.clone(), 16);
        if (this.presserRing) this.presserRing.visible = false;
        this.carryInput = { x: 0, y: 0 };
        this.resolvePlayOutcome({
          outcome: 'dispossessed',
          title: 'DESARMADO!',
          subtitle: 'A marcação fechou e roubou a bola!',
          ratingDelta: -0.45,
          scoutDelta: -7,
          energyDelta: -7,
          variant: 'foul'
        });
        return;
      }
    }

    // Update pressure ring beneath closest defender
    if (this.presserRing) {
      if (closest) {
        this.presserRing.visible = true;
        this.presserRing.position.set(closest.position.x, 0.035, closest.position.z);
        const ringColor = closestDist < 1.9 ? '#ef4444' : closestDist < 3.4 ? '#eab308' : '#22c55e';
        this.presserRing.material.color.set(ringColor);
        const pulse = closestDist < 2.2 ? 1 + Math.sin(this.time * 14) * 0.12 : 1;
        this.presserRing.scale.setScalar(pulse);
      } else {
        this.presserRing.visible = false;
      }
    }

    // Keep runner jogging ahead during pass play
    if (this.currentPlay?.type === 'pass' && this.runner) {
      this.runner.position.lerp(this.passTarget, dt * 0.65);
      animatePlayerPose(this.runner, 'run', this.time);
    }

    // Follow camera smoothly behind ball carrier (except tactical high view for pass!)
    if (this.currentPlay?.type !== 'pass') {
      this.camPosGoal.set(
        this.hero.position.x * 0.68,
        2.85,
        this.hero.position.z + 6.9
      );
      this.camLookGoal.set(
        this.hero.position.x * 0.28,
        0.82,
        GOAL_Z + 0.5
      );
    }
  }

  updateReboundState(dt) {
    this.reboundInfo.elapsed += dt;
    if (this.reboundInfo.gkRecoverTimer > 0) {
      this.reboundInfo.gkRecoverTimer -= dt;
    }

    // Integrate loose bouncing ball with gravity + turf friction
    this.ballVel.y -= GRAVITY * dt;
    this.ballPos.addScaledVector(this.ballVel, dt);
    this.ball.rotation.x -= this.ballVel.z * dt * 2.2;
    this.ball.rotation.z += this.ballVel.x * dt * 2.0;

    if (this.ballPos.y < BALL_RADIUS) {
      this.ballPos.y = BALL_RADIUS;
      this.ballVel.y = Math.abs(this.ballVel.y) * 0.46;
      this.ballVel.x *= 0.84;
      this.ballVel.z *= 0.84;
    } else {
      this.ballVel.x *= Math.max(0.95, 1 - dt * 0.35);
      this.ballVel.z *= Math.max(0.95, 1 - dt * 0.35);
    }

    if (this.reboundRing) {
      this.reboundRing.visible = true;
      this.reboundRing.position.set(this.ballPos.x, 0.045, this.ballPos.z);
      this.reboundRing.scale.setScalar(1 + Math.sin(this.time * 16) * 0.16);
    }

    // Hero sprints automatically toward loose ball (+16% boost if player pushes joystick toward it!)
    const attrs = this.getActiveAttrs();
    const energyFactor = 0.86 + (this.matchEnergy / 100) * 0.14;
    const hdx = this.ballPos.x - this.hero.position.x;
    const hdz = this.ballPos.z - this.hero.position.z;
    const hDist = Math.hypot(hdx, hdz);
    let boost = 1.0;
    if (Math.hypot(this.carryInput.x, this.carryInput.y) > 0.2 && hDist > 0.1) {
      const dot = (this.carryInput.x * hdx - this.carryInput.y * hdz) / hDist;
      if (dot > 0.25) boost = 1.16;
    }
    const heroSpeed = (5.05 + (attrs.physical - 40) * 0.025) * energyFactor * boost;
    if (hDist > 0.2) {
      this.hero.position.x += (hdx / hDist) * heroSpeed * dt;
      this.hero.position.z += (hdz / hDist) * heroSpeed * dt;
      this.hero.rotation.y = Math.atan2(-hdx, -hdz);
      animatePlayerPose(this.hero, 'run', this.time);
    }

    // Defenders sprint to clear the rebound
    const difficulty = this.currentPlay?.difficulty || 1.0;
    for (const def of this.opponents) {
      if ((def.userData.stunTimer || 0) > 0) {
        def.userData.stunTimer -= dt;
        animatePlayerPose(def, 'stumble', this.time);
        continue;
      }
      const ddx = this.ballPos.x - def.position.x;
      const ddz = this.ballPos.z - def.position.z;
      const dDist = Math.hypot(ddx, ddz);
      const defSpeed = 4.0 * difficulty;
      if (dDist > 0.2) {
        def.position.x += (ddx / dDist) * defSpeed * dt;
        def.position.z += (ddz / dDist) * defSpeed * dt;
        def.rotation.y = Math.atan2(-ddx, -ddz);
        animatePlayerPose(def, 'run', this.time);
      }
      if (dDist < 0.92 && this.ballPos.y < 1.38 && this.reboundInfo.elapsed > 0.22) {
        if (this.reboundRing) this.reboundRing.visible = false;
        this.audio?.playKick(0.75);
        this.audio?.playCrowdGroan();
        this.resolvePlayOutcome({
          outcome: this.reboundInfo.source === 'post' ? 'post' : 'saved',
          title: 'AFASTA A ZAGA!',
          subtitle: 'O defensor chegou antes no rebote!',
          ratingDelta: 0.15,
          scoutDelta: 4,
          energyDelta: -7,
          variant: 'miss'
        });
        return;
      }
    }

    // Goalkeeper recovers and chases loose ball inside 6-yard box
    if (this.goalkeeper && this.goalkeeper.visible) {
      if (this.reboundInfo.gkRecoverTimer > 0) {
        animatePlayerPose(this.goalkeeper, 'gkRecover', this.time);
      } else {
        const gdx = this.ballPos.x - this.goalkeeper.position.x;
        const gdz = this.ballPos.z - this.goalkeeper.position.z;
        const gDist = Math.hypot(gdx, gdz);
        if (this.ballPos.z < GOAL_Z + 5.8 && gDist > 0.2) {
          this.goalkeeper.position.x += (gdx / gDist) * 3.8 * dt;
          this.goalkeeper.position.z += (gdz / gDist) * 3.2 * dt;
          this.goalkeeper.rotation.y = Math.atan2(-gdx, -gdz);
          animatePlayerPose(this.goalkeeper, 'run', this.time);
        }
        if (gDist < 0.88 && this.ballPos.y < 1.35) {
          if (this.reboundRing) this.reboundRing.visible = false;
          this.audio?.playKick(0.5);
          this.audio?.playCrowdGroan();
          this.resolvePlayOutcome({
            outcome: 'saved',
            title: 'ABAFOU!',
            subtitle: 'O goleiro se recuperou e segurou no rebote!',
            ratingDelta: 0.15,
            scoutDelta: 4,
            energyDelta: -7,
            variant: 'miss'
          });
          return;
        }
      }
    }

    // Hero wins the rebound race!
    if (hDist < 1.02 && this.ballPos.y < 1.45 && this.reboundInfo.elapsed > 0.2) {
      if (this.reboundRing) this.reboundRing.visible = false;
      this.reboundInfo.active = false;
      this.playState = 'carry';
      this.carryGraceTimer = 0.55;
      this.slowMoTimer = 0.45;
      this.timeScale = 0.55;
      this.ballVel.set(0, 0, 0);
      this.ballOmega.set(0, 0, 0);
      this.audio?.playKick(0.35);
      this.callbacks.onPlayStateChange?.('carry');
      this.callbacks.onPlayEvent?.({
        type: 'reboundWon',
        text: 'SOBROU NO SEU PÉ! Finalize pro gol!'
      });
      return;
    }

    // Out of bounds safety check
    if (this.ballPos.z < GOAL_Z - 0.5 || Math.abs(this.ballPos.x) > 19 || this.reboundInfo.elapsed > 3.6) {
      if (this.reboundRing) this.reboundRing.visible = false;
      this.audio?.playCrowdGroan();
      this.resolvePlayOutcome({
        outcome: this.reboundInfo.source === 'post' ? 'post' : 'saved',
        title: 'BOLA PRA FORA',
        subtitle: 'O rebote escapou pela linha de fundo!',
        ratingDelta: 0.1,
        scoutDelta: 2,
        energyDelta: -6,
        variant: 'miss'
      });
      return;
    }

    // Camera tracks rebound chase tightly
    this.camPosGoal.set(
      (this.hero.position.x + this.ballPos.x) * 0.42,
      3.3,
      Math.max(this.hero.position.z, this.ballPos.z) + 6.4
    );
    this.camLookGoal.set(this.ballPos.x * 0.65, 0.8, (this.ballPos.z + GOAL_Z) * 0.5);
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
    animatePlayerPose(attacker, 'run', this.time);

    this.ballPos.set(curX, BALL_RADIUS, curZ + 0.72);
    this.tackleRing.position.set(this.hero.position.x, 0.04, this.hero.position.z - 0.85);
    const inSweetSpot = p >= 0.52 && p <= 0.96;
    const pulse = 1 + Math.sin(this.time * 12) * 0.1;
    this.tackleRing.scale.setScalar(inSweetSpot ? pulse * 1.15 : 0.95);
    this.tackleRing.material.color.set(inSweetSpot ? '#eab308' : '#22c55e');

    if (p >= 1.12 && !this.tackleWindow.triggered) {
      this.tackleWindow.triggered = true;
      this.tackleRing.visible = false;
      this.audio?.playCrowdGroan();
      this.resolvePlayOutcome({
        outcome: 'dribbled',
        title: 'DRIBLADO!',
        subtitle: 'Você não deu o bote a tempo',
        ratingDelta: -0.5,
        scoutDelta: -8,
        energyDelta: -5,
        variant: 'miss'
      });
    }
  }

  updateCamera(dt) {
    if (this.mode === 'title') {
      const sway = Math.sin(this.time * 0.28) * 3.8;
      this.camPosGoal.set(sway, 4.1, 6.2);
      this.camLookGoal.set(0, 1.4, -15.5);
    } else if (this.mode === 'play' && this.playState === 'flight' && this.currentPlay?.type !== 'pass') {
      this.camPosGoal.set(this.ballPos.x * 0.42, Math.max(1.85, this.ballPos.y + 1.25), this.ballPos.z + 6.4);
      this.camLookGoal.set(this.ballPos.x * 0.65, Math.max(0.8, this.ballPos.y * 0.8), GOAL_Z);
    } else if (this.mode === 'play' && this.playState === 'resolved' && this.goalTriggered) {
      const orbit = Math.sin(this.time * 0.9) * 2.4;
      this.camPosGoal.set(this.hero.position.x + orbit, 2.2, this.hero.position.z + 4.8);
      this.camLookGoal.set(this.hero.position.x, 1.25, this.hero.position.z);
    }

    const lerpRate = Math.min(1, dt * 4.8);
    this.camera.position.lerp(this.camPosGoal, lerpRate);
    this.camLookCurrent.lerp(this.camLookGoal, lerpRate);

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
      if (this.slowMoTimer <= 0) {
        this.timeScale = 1;
      }
    }
    const dt = rawDt * this.timeScale;
    this.time += dt;

    // Hero biomechanics (carry & rebound manage their own running/cut poses!)
    if (this.hero) {
      if (this.mode === 'creator') {
        this.hero.rotation.y += (this.creatorYaw - this.hero.rotation.y) * Math.min(1, rawDt * 12);
        animatePlayerPose(this.hero, 'idle', this.time);
      } else if (this.mode === 'play' && this.playState === 'resolved' && this.goalTriggered) {
        animatePlayerPose(this.hero, 'celebrate', this.time);
      } else if (this.kickAnimTimer > 0) {
        this.kickAnimTimer += rawDt * 3.1;
        animatePlayerPose(this.hero, 'kick', this.time, Math.min(1, this.kickAnimTimer));
        if (this.kickAnimTimer >= 1.2) this.kickAnimTimer = 0;
      } else if (this.currentPlay?.type === 'tackle' && this.tackleWindow.triggered && this.playState === 'resolved') {
        animatePlayerPose(this.hero, 'tackle', this.time);
      } else if (this.playState !== 'carry' && this.playState !== 'rebound') {
        animatePlayerPose(this.hero, 'idle', this.time);
      }
    }

    // GK ready pose when waiting
    if (this.goalkeeper && this.goalkeeper.visible && !this.gkState.active && this.playState !== 'rebound') {
      animatePlayerPose(this.goalkeeper, 'readyGk', this.time);
    }

    if (this.mode === 'play' && this.playState === 'carry') {
      this.updateCarryState(dt);
    } else if (this.mode === 'play' && this.playState === 'rebound') {
      this.updateReboundState(dt);
    } else if (this.mode === 'play' && this.playState === 'flight') {
      this.updateFlight(dt);
    } else if (this.mode === 'play' && this.currentPlay?.type === 'tackle') {
      this.updateTackleSequence(dt);
    }

    if (this.ball) {
      this.ball.position.copy(this.ballPos);
    }
    if (this.ballShadow) {
      const h = Math.max(0, this.ballPos.y - BALL_RADIUS);
      this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);
      const scale = clamp(1 + h * 0.25, 0.85, 2.2);
      this.ballShadow.scale.setScalar(scale);
      this.ballShadow.material.opacity = clamp(0.72 - h * 0.16, 0.1, 0.72);
    }

    if (this.crowdExcitement > 0.28 && !this.goalTriggered) {
      this.crowdExcitement = Math.max(0.28, this.crowdExcitement - rawDt * 0.12);
    }

    this.updateCrowdAnimation(this.time);
    this.updateNetWave(rawDt);
    this.updateParticles(dt);
    this.updateCamera(rawDt);

    this.renderer.render(this.scene, this.camera);
  }

  clearGestureCanvas() {
    this.gCtx.clearRect(0, 0, this.gestureCanvas.width, this.gestureCanvas.height);
  }

  drawGestureTrail() {
    this.clearGestureCanvas();
    if (this.swipePoints.length < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = this.gCtx;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const color = this.currentPlay?.type === 'tackle'
      ? '#22c55e'
      : this.currentPlay?.type === 'pass'
        ? '#38bdf8'
        : '#eab308';

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(this.swipePoints[0].x, this.swipePoints[0].y);
    for (let i = 1; i < this.swipePoints.length; i += 1) {
      ctx.lineTo(this.swipePoints[i].x, this.swipePoints[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 5.5;
    ctx.stroke();

    const last = this.swipePoints[this.swipePoints.length - 1];
    ctx.fillStyle = '#f5f2e8';
    ctx.beginPath();
    ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
    ctx.fill();

    if (this.lastLiveMetrics && this.currentPlay?.type !== 'tackle') {
      const pPct = Math.round(this.lastLiveMetrics.power01 * 100);
      const cPct = Math.round(this.lastLiveMetrics.normCurveMag * 100);
      const label = `Força ${pPct}% · Curva ${cPct}%`;
      const bx = clamp(last.x + 14, 16, (this.canvas.clientWidth || 390) - 160);
      const by = clamp(last.y - 34, 60, (this.canvas.clientHeight || 780) - 60);

      ctx.font = '700 12px system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(label).width + 18;
      ctx.fillStyle = 'rgba(10, 22, 16, 0.86)';
      ctx.beginPath();
      ctx.roundRect(bx, by - 14, tw, 26, 13);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f5f2e8';
      ctx.fillText(label, bx + 9, by + 3);
    }

    ctx.restore();
  }

  bindEvents() {
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);

    this.onPointerDown = (e) => {
      this.audio?.unlock();
      if (this.mode === 'creator') {
        this.isDraggingCreator = true;
        this.lastDragX = e.clientX;
        return;
      }
      if (this.mode === 'play' && (this.playState === 'ready' || this.playState === 'carry')) {
        this.isDrawing = true;
        this.swipePoints = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
        this.lastLiveMetrics = null;
        this.canvas.setPointerCapture?.(e.pointerId);
      }
    };

    this.onPointerMove = (e) => {
      if (this.mode === 'creator' && this.isDraggingCreator) {
        const dx = e.clientX - this.lastDragX;
        this.lastDragX = e.clientX;
        this.creatorYaw += dx * 0.012;
        return;
      }
      if (!this.isDrawing || this.mode !== 'play') return;
      if (this.playState !== 'ready' && this.playState !== 'carry') return;
      this.swipePoints.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      const first = this.swipePoints[0];
      const dy = e.clientY - first.y;
      const dx = e.clientX - first.x;
      const isLateralDribble =
        this.playState === 'carry' &&
        Math.abs(dx) > 28 &&
        Math.abs(dx) > Math.abs(dy) * 1.4 &&
        dy > -45;

      if (!isLateralDribble && this.swipePoints.length >= 3 && this.currentPlay?.type !== 'tackle') {
        this.lastLiveMetrics = this.computeSwipeMetrics(this.swipePoints);
        this.updatePreviewDots(this.lastLiveMetrics);
      } else if (isLateralDribble) {
        this.hidePreviewDots();
        this.lastLiveMetrics = null;
      }
      this.drawGestureTrail();
    };

    this.onPointerUp = () => {
      if (this.isDraggingCreator) {
        this.isDraggingCreator = false;
        return;
      }
      if (!this.isDrawing) return;
      this.isDrawing = false;
      const pts = [...this.swipePoints];
      this.swipePoints = [];
      this.lastLiveMetrics = null;
      this.clearGestureCanvas();
      this.executeSwipe(pts);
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
