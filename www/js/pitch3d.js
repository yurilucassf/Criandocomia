import * as THREE from '../vendor/three.module.min.js';
import { buildPlayerModel, buildScoutModel, animatePlayerPose } from './player-model.js';
import { getKitPreset, POSITIONS } from './peneira-career.js';

const GOAL_WIDTH = 7.32;
const GOAL_HEIGHT = 2.44;
const GOAL_DEPTH = 2.1;
const GOAL_Z = -18;
const BALL_RADIUS = 0.22;

function createPitchTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Base emerald turf
  ctx.fillStyle = '#1f6a34';
  ctx.fillRect(0, 0, 1024, 1024);

  // Alternating mowed grass stripes
  const stripeCount = 12;
  const stripeH = 1024 / stripeCount;
  for (let i = 0; i < stripeCount; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.065)';
    ctx.fillRect(0, i * stripeH, 1024, stripeH);
  }

  // Organic fine blade grain noise
  for (let i = 0; i < 14000; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(5,25,10,0.09)';
    ctx.fillRect(x, y, 2, 4);
  }

  // Subtle goalmouth wear patch
  const wear = ctx.createRadialGradient(512, 220, 12, 512, 220, 120);
  wear.addColorStop(0, 'rgba(130, 102, 54, 0.26)');
  wear.addColorStop(1, 'rgba(130, 102, 54, 0)');
  ctx.fillStyle = wear;
  ctx.fillRect(360, 120, 304, 210);

  // Crisp chalk white pitch lines (mapping matches pitch plane Z range)
  // Pitch mesh: width 54, depth 56 centered at (0, 0, -4) -> z from -32 (y=0) to +24 (y=1024)
  // Goal line at z = -18 -> y = (-18 - (-32)) / 56 * 1024 = 256
  const toX = (wx) => 512 + (wx / 54) * 1024;
  const toY = (wz) => ((wz + 32) / 56) * 1024;
  const pxPerMeter = 1024 / 54;

  ctx.strokeStyle = 'rgba(248, 245, 232, 0.9)';
  ctx.lineWidth = 5;

  // Goal line & side touchlines
  ctx.strokeRect(toX(-23), toY(-18), 46 * pxPerMeter, 40 * (1024 / 56));

  // Penalty box (40.3m x 16.5m)
  ctx.strokeRect(toX(-20.16), toY(-18), 40.32 * pxPerMeter, 16.5 * (1024 / 56));

  // 6-yard box (18.3m x 5.5m)
  ctx.strokeRect(toX(-9.16), toY(-18), 18.32 * pxPerMeter, 5.5 * (1024 / 56));

  // Penalty spot (11m from goal line -> z = -7)
  ctx.fillStyle = 'rgba(248, 245, 232, 0.95)';
  ctx.beginPath();
  ctx.arc(toX(0), toY(-7), 6, 0, Math.PI * 2);
  ctx.fill();

  // Penalty arc
  ctx.beginPath();
  ctx.arc(toX(0), toY(-7), 9.15 * pxPerMeter, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5f2e8';
  ctx.fillRect(0, 0, 512, 256);

  // Clean classic + golden Brazilian flair panels so spin is visibly awesome
  ctx.fillStyle = '#18241d';
  const dots = [
    [64, 64], [192, 64], [320, 64], [448, 64],
    [0, 128], [128, 128], [256, 128], [384, 128], [512, 128],
    [64, 192], [192, 192], [320, 192], [448, 192]
  ];
  dots.forEach(([x, y], idx) => {
    ctx.fillStyle = idx % 3 === 0 ? '#15803d' : idx % 3 === 1 ? '#18201b' : '#eab308';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d6d1c4';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(248, 245, 236, 0.78)';
  ctx.lineWidth = 4;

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
  tex.repeat.set(4, 2);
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
    this.scene.fog = new THREE.Fog('#09160f', 28, 76);

    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 140);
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
    this.renderer.toneMappingExposure = 1.12;

    this.mode = 'title'; // 'title' | 'creator' | 'matchIdle' | 'play'
    this.playState = 'ready'; // 'ready' | 'flight' | 'resolved'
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
    this.creatorYaw = Math.PI - 0.35; // Starts facing camera showing front & shirt tucked/untucked clearly
    this.isDraggingCreator = false;
    this.lastDragX = 0;

    // Swipe drawing state
    this.isDrawing = false;
    this.swipePoints = [];
    this.swipeStartTime = 0;

    // Ball physics
    this.ballPos = new THREE.Vector3(0, BALL_RADIUS, -2);
    this.ballVel = new THREE.Vector3();
    this.ballSpin = new THREE.Vector3();
    this.ballCurved = 0;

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

    // Active play timers/actors
    this.kickAnimTimer = 0;
    this.playClock = 0;
    this.tackleWindow = { progress: 0, triggered: false, attackerStartZ: -12, hitDone: false };
    this.passTarget = new THREE.Vector3();
    this.runner = null;
    this.gkDiveSide = null;
    this.gkTargetX = 0;
    this.gkTargetY = 0.8;
    this.gkDelay = 0.1;
    this.postHitOnce = false;
    this.goalTriggered = false;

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
    const hemi = new THREE.HemisphereLight('#d9f5e3', '#1c3b23', 0.88);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff6df', 2.05);
    key.position.set(14, 24, 16);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 68;
    const d = 22;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#7ce3a8', 0.65);
    rim.position.set(-16, 12, -26);
    this.scene.add(rim);

    // Subtle warm stadium glow behind the goal
    const goalSpot = new THREE.PointLight('#ffe8ad', 1.4, 28, 1.4);
    goalSpot.position.set(0, 7, GOAL_Z + 3);
    this.scene.add(goalSpot);
  }

  buildStadium() {
    const pitchTex = createPitchTexture();
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 56),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.92, metalness: 0.02 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(0, 0, -4);
    pitch.receiveShadow = true;
    this.scene.add(pitch);

    // Outer dark apron turf
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: '#102918', roughness: 0.98 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.02;
    this.scene.add(apron);

    // Advertising boards behind goal
    const boardMat = new THREE.MeshStandardMaterial({ color: '#12241a', roughness: 0.72 });
    const boardStripe = new THREE.MeshStandardMaterial({ color: '#1d6f42', roughness: 0.65 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(36, 0.95, 0.28), boardMat);
    board.position.set(0, 0.48, GOAL_Z - 4.4);
    this.scene.add(board);
    for (let x = -14; x <= 14; x += 7) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.3), boardStripe);
      strip.position.set(x, 0.48, GOAL_Z - 4.38);
      this.scene.add(strip);
    }

    // Low stands + crowd bokeh dots
    const standMat = new THREE.MeshStandardMaterial({ color: '#141f19', roughness: 0.95 });
    const backStand = new THREE.Mesh(new THREE.BoxGeometry(62, 6.5, 9), standMat);
    backStand.position.set(0, 3.0, GOAL_Z - 11.5);
    this.scene.add(backStand);

    const crowdGeo = new THREE.BufferGeometry();
    const count = 420;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#f5f2e8'),
      new THREE.Color('#eab308'),
      new THREE.Color('#22c55e'),
      new THREE.Color('#3b82f6'),
      new THREE.Color('#d1d5db')
    ];
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 48;
      positions[i * 3 + 1] = 1.6 + Math.random() * 4.2;
      positions[i * 3 + 2] = GOAL_Z - 6.8 - Math.random() * 4.2;
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const bokehCanvas = document.createElement('canvas');
    bokehCanvas.width = 64;
    bokehCanvas.height = 64;
    const bCtx = bokehCanvas.getContext('2d');
    const bGrad = bCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    bGrad.addColorStop(0, 'rgba(255,255,255,1)');
    bGrad.addColorStop(0.5, 'rgba(255,255,255,0.65)');
    bGrad.addColorStop(1, 'rgba(255,255,255,0)');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(0, 0, 64, 64);
    const bokehTex = new THREE.CanvasTexture(bokehCanvas);

    crowdGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    crowdGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const crowdPoints = new THREE.Points(
      crowdGeo,
      new THREE.PointsMaterial({
        size: 0.68,
        map: bokehTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false
      })
    );
    this.scene.add(crowdPoints);

    // Floodlight towers
    const poleMat = new THREE.MeshStandardMaterial({ color: '#39453e', metalness: 0.5, roughness: 0.5 });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fff4d2' });
    [[-21, GOAL_Z - 6], [21, GOAL_Z - 6]].forEach(([x, z]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 17, 8), poleMat);
      pole.position.set(x, 8.5, z);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.5, 0.45), lampMat);
      bank.position.set(x, 16.5, z);
      bank.lookAt(0, 0, -6);
      this.scene.add(pole, bank);
    });

    // Scout "Seu Valdir" standing near the touchline watching the player
    this.scout = buildScoutModel();
    this.scout.position.set(10.5, 0, -9);
    this.scout.rotation.y = -Math.PI * 0.58;
    this.scene.add(this.scout);
  }

  buildGoalAndNet() {
    const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.25 });
    const postRadius = 0.085;

    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(postRadius, postRadius, GOAL_HEIGHT, 14), postMat);
    leftPost.position.set(-GOAL_WIDTH / 2, GOAL_HEIGHT / 2, GOAL_Z);
    leftPost.castShadow = true;

    const rightPost = leftPost.clone();
    rightPost.position.x = GOAL_WIDTH / 2;

    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(postRadius, postRadius, GOAL_WIDTH + postRadius * 2, 14), postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, GOAL_HEIGHT, GOAL_Z);
    crossbar.castShadow = true;

    // Rear support frame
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

    // Subdivided deformable rear net!
    const netTex = createNetTexture();
    const netMat = new THREE.MeshBasicMaterial({
      map: netTex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.netBackGeo = new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_HEIGHT, 20, 10);
    this.netBackBasePos = new Float32Array(this.netBackGeo.attributes.position.array);
    this.netBack = new THREE.Mesh(this.netBackGeo, netMat);
    this.netBack.position.set(0, GOAL_HEIGHT / 2, GOAL_Z - GOAL_DEPTH);
    this.scene.add(this.netBack);

    // Roof + side nets
    const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_DEPTH, 8, 4), netMat);
    netTop.rotation.x = Math.PI / 2;
    netTop.position.set(0, GOAL_HEIGHT, GOAL_Z - GOAL_DEPTH / 2);

    const netLeft = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT, 4, 6), netMat);
    netLeft.rotation.y = Math.PI / 2;
    netLeft.position.set(-GOAL_WIDTH / 2, GOAL_HEIGHT / 2, GOAL_Z - GOAL_DEPTH / 2);

    const netRight = netLeft.clone();
    netRight.position.x = GOAL_WIDTH / 2;

    this.scene.add(netTop, netLeft, netRight);
  }

  buildBall() {
    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 24, 20);
    const ballMat = new THREE.MeshStandardMaterial({
      map: createBallTexture(),
      roughness: 0.42,
      metalness: 0.06
    });
    this.ball = new THREE.Mesh(ballGeo, ballMat);
    this.ball.castShadow = true;
    this.ball.position.copy(this.ballPos);
    this.scene.add(this.ball);
  }

  buildHelpers() {
    // 3D curve preview dots shown while drawing a shot or pass
    const dotGeo = new THREE.SphereGeometry(0.11, 10, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: '#eab308', transparent: true, opacity: 0.9 });
    for (let i = 0; i < 14; i += 1) {
      const dot = new THREE.Mesh(dotGeo, dotMat.clone());
      dot.visible = false;
      this.scene.add(dot);
      this.previewDots.push(dot);
    }

    // Tackle timing pulse ring on the grass
    this.tackleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.15, 36),
      new THREE.MeshBasicMaterial({ color: '#22c55e', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.tackleRing.rotation.x = -Math.PI / 2;
    this.tackleRing.position.y = 0.04;
    this.tackleRing.visible = false;
    this.scene.add(this.tackleRing);

    // Pass target halo on the grass (matches blue pass curve & instruction)
    this.targetHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.12, 32),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    this.targetHalo.rotation.x = -Math.PI / 2;
    this.targetHalo.position.y = 0.04;
    this.targetHalo.visible = false;
    this.scene.add(this.targetHalo);

    // Default goalkeeper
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
    this.goalkeeper.rotation.y = Math.PI; // Faces +Z (towards shooters)
    this.scene.add(this.goalkeeper);
  }

  setPlayerConfig(player) {
    this.playerConfig = { ...player };
    const kit = getKitPreset(player.kitId);

    if (this.hero) {
      const oldPos = this.hero.position.clone();
      const oldRotY = this.hero.rotation.y;
      const oldVis = this.hero.visible;
      this.scene.remove(this.hero);
      this.hero.userData.dispose?.();

      this.hero = buildPlayerModel({
        ...player,
        shirtColor: kit.shirt,
        trimColor: kit.trim,
        shortsColor: kit.shorts,
        socksColor: kit.socks,
        numberColor: kit.numberColor
      });
      this.hero.position.copy(oldPos);
      this.hero.rotation.y = oldRotY;
      this.hero.visible = oldVis;
      this.scene.add(this.hero);
      return;
    }

    this.hero = buildPlayerModel({
      ...player,
      shirtColor: kit.shirt,
      trimColor: kit.trim,
      shortsColor: kit.shorts,
      socksColor: kit.socks,
      numberColor: kit.numberColor
    });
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
    this.hidePreviewDots();
  }

  setMode(newMode) {
    this.mode = newMode;
    this.isDrawing = false;
    this.swipePoints = [];
    this.clearGestureCanvas();
    this.hidePreviewDots();

    if (newMode === 'title') {
      this.clearDynamicActors();
      this.hero.visible = true;
      this.hero.position.set(0, 0, -2.2);
      this.hero.rotation.y = 0;
      this.ball.visible = true;
      this.ballPos.set(0, BALL_RADIUS, -3.2);
      this.goalkeeper.visible = true;
      this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
      this.camPosGoal.set(4.5, 4.2, 6.2);
      this.camLookGoal.set(0, 1.3, -15.5);
    } else if (newMode === 'creator') {
      this.clearDynamicActors();
      this.hero.visible = true;
      this.hero.position.set(0, 0, -1.0);
      this.hero.rotation.y = this.creatorYaw;
      this.ball.visible = true;
      this.ballPos.set(0.68, BALL_RADIUS, -1.35);
      this.goalkeeper.visible = false;
      this.updateCreatorCamera();
    } else if (newMode === 'matchIdle') {
      this.clearDynamicActors();
      this.hero.visible = true;
      this.hero.position.set(-0.5, 0, -3.0);
      this.hero.rotation.y = 0;
      this.goalkeeper.visible = true;
      this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
      this.camPosGoal.set(9.5, 7.2, 5.2);
      this.camLookGoal.set(0, 1.0, -12.5);
    }
  }

  updateCreatorCamera() {
    // Frame entire hero (head to boots, socks, and ball) cleanly in the top 41% viewport band
    this.camPosGoal.set(0, 1.45, 6.2);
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
    this.gkDiveSide = null;
    this.isDrawing = false;
    this.swipePoints = [];
    this.clearGestureCanvas();
    this.ballVel.set(0, 0, 0);
    this.ballSpin.set(0, 0, 0);
    this.ballCurved = 0;
    this.ball.visible = true;
    this.hero.visible = true;
    this.goalkeeper.visible = true;
    this.goalkeeper.position.set(0, 0, GOAL_Z + 0.55);
    this.goalkeeper.rotation.set(0, Math.PI, 0);

    const oppKit = {
      shirtColor: '#e2e8f0',
      trimColor: '#1e3a8a',
      shortsColor: '#1e3a8a',
      socksColor: '#e2e8f0',
      numberColor: '#1e3a8a'
    };

    if (play.type === 'shot') {
      const sideX = (Math.random() - 0.5) * 3.8;
      const distZ = -4.2 - Math.random() * 2.2;
      this.ballPos.set(sideX, BALL_RADIUS, distZ);
      this.hero.position.set(sideX - 0.25, 0, distZ + 0.85);
      this.hero.rotation.y = Math.atan2(sideX, -GOAL_Z - (-distZ)) * 0.25;

      // 1-2 defenders trying to close space without blocking completely
      [-2.1, 2.3].forEach((dx, i) => {
        const def = buildPlayerModel({ ...oppKit, jerseyNumber: i + 3, skinTone: i === 0 ? '#be7d52' : '#f2c9a8' });
        def.position.set(sideX * 0.45 + dx, 0, GOAL_Z + 5.6 + i * 1.4);
        def.rotation.y = Math.PI;
        this.scene.add(def);
        this.opponents.push(def);
      });

      this.camPosGoal.set(sideX * 0.72, 2.65, distZ + 5.8);
      this.camLookGoal.set(sideX * 0.15, 1.15, GOAL_Z);
    } else if (play.type === 'freekick') {
      const sideX = (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.8);
      this.ballPos.set(sideX, BALL_RADIUS, -0.8);
      this.hero.position.set(sideX - (sideX > 0 ? -0.35 : 0.35), 0, 0.2);
      this.hero.rotation.y = 0;

      // 3-man wall blocking direct line to one corner
      const wallBaseX = sideX * 0.52;
      [-0.78, 0, 0.78].forEach((offset, idx) => {
        const man = buildPlayerModel({ ...oppKit, jerseyNumber: idx + 5, skinTone: idx === 1 ? '#8e5531' : '#dfa97f' });
        man.position.set(wallBaseX + offset, 0, -9.2);
        man.rotation.y = Math.PI;
        this.scene.add(man);
        this.opponents.push(man);
      });

      this.goalkeeper.position.set(-Math.sign(sideX) * 1.35, 0, GOAL_Z + 0.55);
      this.camPosGoal.set(sideX * 0.92, 2.45, 5.2);
      this.camLookGoal.set(sideX * 0.2, 1.35, GOAL_Z + 1.0);
    } else if (play.type === 'penalty') {
      this.ballPos.set(0, BALL_RADIUS, -7.0);
      this.hero.position.set(-0.28, 0, -5.8);
      this.hero.rotation.y = 0;
      this.camPosGoal.set(0.35, 2.35, -1.0);
      this.camLookGoal.set(0, 1.15, GOAL_Z);
    } else if (play.type === 'pass') {
      const kit = getKitPreset(this.playerConfig?.kitId);
      this.ballPos.set(-0.6, BALL_RADIUS, -0.8);
      this.hero.position.set(-0.8, 0, 0.1);
      this.hero.rotation.y = 0;

      // Teammate making a forward diagonal run!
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

      // Two defenders guarding the middle lane
      [-0.2, side * 1.9].forEach((x, idx) => {
        const def = buildPlayerModel({ ...oppKit, jerseyNumber: idx + 4, skinTone: idx === 0 ? '#59331d' : '#f2c9a8' });
        def.position.set(x, 0, -7.8 - idx * 1.2);
        def.rotation.y = Math.PI;
        this.scene.add(def);
        this.opponents.push(def);
      });

      this.camPosGoal.set(-side * 1.5, 9.2, 6.8);
      this.camLookGoal.set(side * 0.9, 0.5, -11.4);
    } else if (play.type === 'tackle') {
      // 1v1 Defensive duel: opponent dribbles toward our hero!
      this.hero.position.set(0, 0, -2.5);
      this.hero.rotation.y = Math.PI; // Facing attacker coming from -Z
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
        attackerStartZ: -12.5,
        hitDone: false
      };

      this.ballPos.set(attacker.position.x, BALL_RADIUS, attacker.position.z + 0.72);
      this.tackleRing.visible = true;
      this.tackleRing.position.set(0, 0.04, -3.5);

      this.camPosGoal.set(2.4, 3.3, 3.4);
      this.camLookGoal.set(0, 0.9, -6.5);
    }

    this.ball.position.copy(this.ballPos);
    this.audio?.setCrowdTension(0.42);
  }

  hidePreviewDots() {
    this.previewDots.forEach((d) => {
      d.visible = false;
    });
  }

  updatePreviewDots(swipeData) {
    if (!this.currentPlay || this.currentPlay.type === 'tackle') return;
    const traj = this.computeTrajectory(swipeData);
    for (let i = 0; i < this.previewDots.length; i += 1) {
      const t = (i + 1) * 0.075;
      const p = this.sampleTrajectoryPoint(this.ballPos, traj.vel, traj.spinX, t);
      const dot = this.previewDots[i];
      if (p.y < 0.08 || p.z < GOAL_Z - 0.5) {
        dot.visible = false;
      } else {
        dot.visible = true;
        dot.position.copy(p);
        const s = 1 - i * 0.045;
        dot.scale.setScalar(Math.max(0.45, s));
        dot.material.opacity = Math.max(0.2, 0.9 - i * 0.055);
        dot.material.color.set(this.currentPlay.type === 'pass' ? '#38bdf8' : '#eab308');
      }
    }
  }

  sampleTrajectoryPoint(start, vel, spinX, t) {
    const g = 13.8;
    const x = start.x + vel.x * t + 0.5 * spinX * t * t;
    const y = start.y + vel.y * t - 0.5 * g * t * t;
    const z = start.z + vel.z * t;
    return new THREE.Vector3(x, y, z);
  }

  computeSwipeMetrics(points, durationMs) {
    const first = points[0];
    const last = points[points.length - 1];
    const dx = last.x - first.x;
    const dy = last.y - first.y;
    const dist = Math.hypot(dx, dy);

    // Measure signed perpendicular deviation from straight line = curl/curve!
    let maxDev = 0;
    const lineLen = Math.max(1, dist);
    const nx = -dy / lineLen;
    const ny = dx / lineLen;
    for (let i = 1; i < points.length - 1; i += 1) {
      const px = points[i].x - first.x;
      const py = points[i].y - first.y;
      const dev = px * nx + py * ny;
      if (Math.abs(dev) > Math.abs(maxDev)) {
        maxDev = dev;
      }
    }

    const w = this.canvas.clientWidth || 390;
    const h = this.canvas.clientHeight || 780;
    const normDx = dx / w;
    const normDy = Math.max(0.1, -dy / h); // Upward swipe magnitude
    const normCurve = maxDev / w;
    const speedFactor = Math.max(0.55, Math.min(1.25, (dist / Math.max(140, durationMs)) * 0.72));

    return { dist, normDx, normDy, normCurve, speedFactor };
  }

  computeTrajectory(metrics) {
    const attrs = (POSITIONS[this.playerConfig?.position]?.attrs) || POSITIONS.CA.attrs;
    const finishBoost = 0.92 + (attrs.finish - 40) * 0.004;
    const curveBoost = 0.85 + (attrs.curve - 40) * 0.015;
    const passBoost = 0.92 + (attrs.pass - 40) * 0.004;

    if (this.currentPlay?.type === 'pass') {
      const vz = -(15.5 + metrics.normDy * 13 * metrics.speedFactor * passBoost);
      const vx = metrics.normDx * 14.5;
      const spinX = -metrics.normCurve * 26 * curveBoost;
      const vy = 2.6 + Math.min(3.5, metrics.normDy * 4.8);
      return {
        vel: new THREE.Vector3(vx, vy, vz),
        spinX,
        speedKmh: Math.round(Math.hypot(vx, vz) * 3.1),
        curvePct: Math.min(100, Math.round(Math.abs(metrics.normCurve) * 360))
      };
    }

    const baseVz = this.currentPlay?.type === 'penalty' ? 21.5 : 18.8;
    const vz = -(baseVz + Math.min(12.5, metrics.normDy * 18.5 * metrics.speedFactor * finishBoost));
    const vx = metrics.normDx * 13.8;
    // Curve bends back toward the inside of the drawn arc!
    const spinX = -metrics.normCurve * 34 * curveBoost;
    const liftBase = this.currentPlay?.type === 'freekick' ? 5.6 : 4.2;
    const vy = Math.max(2.1, Math.min(10.6, liftBase + metrics.normDy * 9.8));

    return {
      vel: new THREE.Vector3(vx, vy, vz),
      spinX,
      speedKmh: Math.round(Math.hypot(vx, vy * 0.6, vz) * 3.55),
      curvePct: Math.min(100, Math.round(Math.abs(metrics.normCurve) * 410))
    };
  }

  executeSwipe(points, durationMs) {
    if (!this.currentPlay || this.playState !== 'ready') return;
    const metrics = this.computeSwipeMetrics(points, durationMs);
    if (metrics.dist < 28) return;

    this.hidePreviewDots();
    this.audio?.unlock();

    if (this.currentPlay.type === 'tackle') {
      this.executeTackleAttempt(metrics);
      return;
    }

    const traj = this.computeTrajectory(metrics);
    this.ballVel.copy(traj.vel);
    this.ballSpin.set(traj.spinX, 0, 0);
    this.ballCurved = traj.curvePct;
    this.playState = 'flight';
    this.kickAnimTimer = 0.001;
    this.playClock = 0;

    // Predict GK dive target with human reaction delay
    const timeToGoal = Math.abs((GOAL_Z - this.ballPos.z) / Math.min(-6, this.ballVel.z));
    const predX = this.ballPos.x + this.ballVel.x * timeToGoal + 0.5 * traj.spinX * timeToGoal * timeToGoal;
    const predY = this.ballPos.y + this.ballVel.y * timeToGoal - 0.5 * 13.8 * timeToGoal * timeToGoal;
    const mistake = (Math.random() - 0.5) * (this.currentPlay.type === 'penalty' ? 3.8 : 2.3);
    this.gkTargetX = Math.max(-GOAL_WIDTH * 0.48, Math.min(GOAL_WIDTH * 0.48, predX * 0.78 + mistake));
    this.gkTargetY = Math.max(0.5, Math.min(2.1, predY));
    this.gkDelay = this.currentPlay.type === 'freekick' ? 0.14 : 0.08 + Math.random() * 0.08;

    this.audio?.playKick(Math.min(1.15, traj.speedKmh / 98));
    this.audio?.setCrowdTension(0.76);
    this.spawnTurfBurst(this.ballPos.clone(), 12);
    this.callbacks.onKickTelemetry?.({ speedKmh: traj.speedKmh, curvePct: traj.curvePct });
  }

  executeTackleAttempt(metrics) {
    if (this.tackleWindow.triggered) return;
    this.tackleWindow.triggered = true;
    this.playState = 'resolved';
    this.tackleRing.visible = false;

    const p = this.tackleWindow.progress; // ideal window ~ 0.62 - 0.90
    const attrs = (POSITIONS[this.playerConfig?.position]?.attrs) || POSITIONS.ZAG.attrs;
    const forgiving = (attrs.tackle - 40) * 0.003;
    const low = 0.52 - forgiving;
    const high = 0.96 + forgiving;

    const attacker = this.opponents[0];
    this.audio?.playTackle();
    this.spawnTurfBurst(this.hero.position.clone(), 16);

    if (p >= low && p <= high) {
      // Clean tackle!
      this.audio?.setCrowdTension(0.6);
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
      // Early slide -> foul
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
      // Late -> dribbled past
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

  spawnTurfBurst(origin, count = 12) {
    const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const mat = new THREE.MeshBasicMaterial({ color: '#3b8c40' });
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(origin.x, 0.14, origin.z);
      m.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 4.5,
        1.8 + Math.random() * 2.8,
        (Math.random() - 0.5) * 4.5
      );
      m.userData.life = 0.7;
      this.scene.add(m);
      this.particles.push(m);
    }
  }

  spawnGoalSparks(origin) {
    const geo = new THREE.SphereGeometry(0.09, 6, 6);
    for (let i = 0; i < 30; i += 1) {
      const col = i % 2 === 0 ? '#eab308' : '#22c55e';
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col }));
      m.position.copy(origin);
      m.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 9,
        2.5 + Math.random() * 6.5,
        (Math.random() - 0.5) * 7
      );
      m.userData.life = 1.4;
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
    const decay = Math.exp(-this.netWave.time * 2.3);

    for (let i = 0; i < arr.length; i += 3) {
      const bx = base[i];
      const by = base[i + 1];
      const dist = Math.hypot(bx - localHitX, by - localHitY);
      const wave = Math.exp(-dist * 0.65) * Math.sin(this.netWave.time * 16 - dist * 2.2) * 0.62 * decay;
      arr[i + 2] = -Math.abs(wave * 1.15) - wave * 0.35;
    }
    posAttr.needsUpdate = true;

    if (this.netWave.time > 2.2) {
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
      p.userData.vel.y -= 11.5 * dt;
      p.position.addScaledVector(p.userData.vel, dt);
      p.scale.setScalar(Math.max(0.15, p.userData.life));
    }
  }

  updateFlight(dt) {
    this.playClock += dt;
    const g = 13.8;
    const prevZ = this.ballPos.z;

    // Magnus curve + gravity
    this.ballVel.x += this.ballSpin.x * dt;
    this.ballVel.y -= g * dt;
    this.ballPos.addScaledVector(this.ballVel, dt);

    // Visibly spin ball according to forward velocity + side curl
    this.ball.rotation.x -= this.ballVel.z * dt * 2.3;
    this.ball.rotation.y += this.ballSpin.x * dt * 1.4;

    // Ground bounce
    if (this.ballPos.y < BALL_RADIUS) {
      this.ballPos.y = BALL_RADIUS;
      this.ballVel.y = Math.abs(this.ballVel.y) * 0.42;
      this.ballVel.x *= 0.88;
      this.ballVel.z *= 0.9;
    }

    // Check Pass resolution
    if (this.currentPlay?.type === 'pass') {
      if (this.runner) {
        this.runner.position.lerp(this.passTarget, dt * 1.9);
        animatePlayerPose(this.runner, 'run', this.time);
      }

      // Interception check
      for (const def of this.opponents) {
        if (Math.hypot(this.ballPos.x - def.position.x, this.ballPos.z - def.position.z) < 0.72 && this.ballPos.y < 1.85) {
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
      if (distToTarget < 1.85 || (this.runner && Math.hypot(this.ballPos.x - this.runner.position.x, this.ballPos.z - this.runner.position.z) < 1.45)) {
        this.audio?.playGoalRoar(false);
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

      if (this.playClock > 2.2 || this.ballPos.z < GOAL_Z - 1) {
        this.audio?.playCrowdGroan();
        this.resolvePlayOutcome({
          outcome: 'miss',
          title: 'PASSE FORTE DEMAIS',
          subtitle: 'A bola fugiu do alcance do atacante',
          ratingDelta: -0.25,
          scoutDelta: -4,
          energyDelta: -5,
          variant: 'miss'
        });
      }
      return;
    }

    // Move Goalkeeper
    if (this.playClock > this.gkDelay && this.goalkeeper) {
      const gkSpeed = this.currentPlay.type === 'penalty' ? 3.8 : 4.6;
      const diffX = this.gkTargetX - this.goalkeeper.position.x;
      this.goalkeeper.position.x += Math.sign(diffX) * Math.min(Math.abs(diffX), gkSpeed * dt);
      if (Math.abs(diffX) > 0.35) {
        this.gkDiveSide = diffX < 0 ? 'gkDiveLeft' : 'gkDiveRight';
      }
    }

    // Wall block check (free kick)
    if (this.currentPlay.type === 'freekick') {
      for (const man of this.opponents) {
        if (Math.hypot(this.ballPos.x - man.position.x, this.ballPos.z - man.position.z) < 0.56 && this.ballPos.y < 2.02) {
          this.ballVel.z = Math.abs(this.ballVel.z) * 0.45;
          this.ballVel.x += (Math.random() - 0.5) * 3;
          this.audio?.playKick(0.5);
          this.audio?.playCrowdGroan();
          this.resolvePlayOutcome({
            outcome: 'blocked',
            title: 'NA BARREIRA!',
            subtitle: 'Tente arquear mais ou elevar o traço',
            ratingDelta: -0.2,
            scoutDelta: -3,
            energyDelta: -6,
            variant: 'miss'
          });
          return;
        }
      }
    }

    // Goalkeeper save check right in front of goal line
    if (
      prevZ > GOAL_Z + 0.55 &&
      this.ballPos.z <= GOAL_Z + 0.55 &&
      Math.abs(this.ballPos.x - this.goalkeeper.position.x) < 0.92 &&
      this.ballPos.y < 2.15 &&
      this.ballPos.y > 0.05
    ) {
      this.ballVel.z = Math.abs(this.ballVel.z) * 0.42;
      this.ballVel.x = Math.sign(this.ballPos.x - this.goalkeeper.position.x || 1) * 4.5;
      this.ballVel.y = 2.6;
      this.audio?.playKick(0.65);
      this.audio?.playCrowdGroan();
      this.resolvePlayOutcome({
        outcome: 'saved',
        title: 'DEFENDEU!',
        subtitle: 'O goleiro buscou no limite!',
        ratingDelta: 0.1,
        scoutDelta: 2,
        energyDelta: -6,
        variant: 'miss'
      });
      return;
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
      // Exciting 45% chance of "bar-and-in" golaço!
      if (Math.random() < 0.45) {
        this.ballVel.x *= 0.8;
        this.ballVel.y *= 0.7;
      } else {
        this.ballVel.z = Math.abs(this.ballVel.z) * 0.55;
        this.ballVel.x += (Math.random() - 0.5) * 4;
        this.audio?.playCrowdGroan();
        this.resolvePlayOutcome({
          outcome: 'post',
          title: 'NA TRAVE!',
          subtitle: 'Bola explodiu no ferro! Que susto!',
          ratingDelta: 0.2,
          scoutDelta: 5,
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
        const isTopCorner = this.ballPos.y > 1.5 && Math.abs(this.ballPos.x) > 1.9;
        const isGolaco = isTopCorner || this.ballCurved >= 38 || this.postHitOnce;

        this.netWave = {
          active: true,
          time: 0,
          point: this.ballPos.clone()
        };
        this.audio?.playNetSwish();
        this.audio?.playGoalRoar(isGolaco);
        this.shakeAmount = isGolaco ? 0.34 : 0.18;
        this.slowMoTimer = isGolaco ? 1.05 : 0.35;
        this.timeScale = isGolaco ? 0.28 : 0.65;
        this.spawnGoalSparks(this.ballPos.clone().setZ(GOAL_Z - 0.6));

        // Slow ball inside net
        this.ballVel.multiplyScalar(0.32);

        this.resolvePlayOutcome({
          outcome: isGolaco ? 'golaco' : 'goal',
          title: isGolaco ? 'GOLAÇO!' : 'GOOOOL!',
          subtitle: this.postHitOnce
            ? 'Bateu na trave e morreu lá dentro!'
            : isTopCorner
              ? 'Na gaveta! Sem chance para o goleiro!'
              : this.ballCurved >= 38
                ? `Curva absurda (${this.ballCurved}% de efeito)!`
                : 'Belo chute no fundo da rede!',
          ratingDelta: isGolaco ? 1.2 : 0.85,
          scoutDelta: isGolaco ? 24 : 17,
          energyDelta: -7,
          variant: isGolaco ? 'golaco' : 'success'
        });
        return;
      }

      // Missed wide or over crossbar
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
    }

    // Safety clamp if ball travels behind net
    if (this.ballPos.z < GOAL_Z - GOAL_DEPTH + BALL_RADIUS) {
      this.ballPos.z = GOAL_Z - GOAL_DEPTH + BALL_RADIUS;
      this.ballVel.z = -Math.abs(this.ballVel.z) * 0.2;
    }

    if (this.playClock > 2.8 && !this.goalTriggered) {
      this.resolvePlayOutcome({
        outcome: 'miss',
        title: 'PERDEU O TEMPO',
        subtitle: 'Finalize com mais velocidade',
        ratingDelta: -0.2,
        scoutDelta: -3,
        energyDelta: -5,
        variant: 'miss'
      });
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
      this.camLookGoal.set(0, 1.1, -14.5);
    } else if (this.mode === 'play' && this.playState === 'flight' && this.currentPlay?.type !== 'pass') {
      this.camPosGoal.set(this.ballPos.x * 0.45, Math.max(1.8, this.ballPos.y + 1.25), this.ballPos.z + 6.4);
      this.camLookGoal.set(this.ballPos.x * 0.65, Math.max(0.8, this.ballPos.y * 0.8), GOAL_Z);
    } else if (this.mode === 'play' && this.playState === 'resolved' && this.goalTriggered) {
      const orbit = Math.sin(this.time * 0.9) * 2.5;
      this.camPosGoal.set(this.hero.position.x + orbit, 2.3, this.hero.position.z + 4.8);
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

    // Hero pose updates
    if (this.hero) {
      if (this.mode === 'creator') {
        this.hero.rotation.y += (this.creatorYaw - this.hero.rotation.y) * Math.min(1, rawDt * 12);
        animatePlayerPose(this.hero, 'idle', this.time);
      } else if (this.mode === 'play' && this.playState === 'resolved' && this.goalTriggered) {
        animatePlayerPose(this.hero, 'celebrate', this.time);
      } else if (this.kickAnimTimer > 0) {
        this.kickAnimTimer += rawDt * 3.4;
        animatePlayerPose(this.hero, 'kick', this.time, Math.min(1, this.kickAnimTimer));
        if (this.kickAnimTimer >= 1.2) this.kickAnimTimer = 0;
      } else if (this.currentPlay?.type === 'tackle' && this.tackleWindow.triggered && this.playState === 'resolved') {
        animatePlayerPose(this.hero, 'tackle', this.time);
      } else {
        animatePlayerPose(this.hero, 'idle', this.time);
      }
    }

    // GK pose
    if (this.goalkeeper && this.goalkeeper.visible) {
      if (this.gkDiveSide && this.playState !== 'ready') {
        animatePlayerPose(this.goalkeeper, this.gkDiveSide, this.time);
      } else {
        animatePlayerPose(this.goalkeeper, 'readyGk', this.time);
      }
    }

    if (this.mode === 'play' && this.playState === 'flight') {
      this.updateFlight(dt);
    } else if (this.mode === 'play' && this.currentPlay?.type === 'tackle') {
      this.updateTackleSequence(dt);
    }

    if (this.ball) {
      this.ball.position.copy(this.ballPos);
    }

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
    ctx.lineWidth = 6;
    ctx.stroke();

    const last = this.swipePoints[this.swipePoints.length - 1];
    ctx.fillStyle = '#f5f2e8';
    ctx.beginPath();
    ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  bindEvents() {
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);

    // Creator 360 rotation drag
    this.onPointerDown = (e) => {
      this.audio?.unlock();
      if (this.mode === 'creator') {
        this.isDraggingCreator = true;
        this.lastDragX = e.clientX;
        return;
      }
      if (this.mode === 'play' && this.playState === 'ready') {
        this.isDrawing = true;
        this.swipeStartTime = performance.now();
        this.swipePoints = [{ x: e.clientX, y: e.clientY }];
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
      if (!this.isDrawing || this.mode !== 'play' || this.playState !== 'ready') return;
      this.swipePoints.push({ x: e.clientX, y: e.clientY });
      this.drawGestureTrail();
      if (this.swipePoints.length >= 4 && this.currentPlay?.type !== 'tackle') {
        const metrics = this.computeSwipeMetrics(this.swipePoints, performance.now() - this.swipeStartTime);
        this.updatePreviewDots(metrics);
      }
    };

    this.onPointerUp = () => {
      if (this.isDraggingCreator) {
        this.isDraggingCreator = false;
        return;
      }
      if (!this.isDrawing) return;
      this.isDrawing = false;
      const pts = [...this.swipePoints];
      const dur = performance.now() - this.swipeStartTime;
      this.swipePoints = [];
      this.clearGestureCanvas();
      this.executeSwipe(pts, dur);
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
