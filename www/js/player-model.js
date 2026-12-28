import * as THREE from '../vendor/three.module.min.js';

function createBackNumberTexture(shirtHex, trimHex, numberText, numColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = shirtHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric vertical knit lines
  ctx.fillStyle = 'rgba(0,0,0,0.035)';
  for (let x = 0; x < 256; x += 8) {
    ctx.fillRect(x, 0, 2, 256);
  }

  // Collar trim band at top
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, 256, 18);
  // Subtle shoulder accent side stripes
  ctx.fillRect(0, 0, 14, 256);
  ctx.fillRect(242, 0, 14, 256);

  // Crisp jersey number on back
  ctx.fillStyle = numColor;
  ctx.font = '900 132px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(numberText), 128, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFrontShirtTexture(shirtHex, trimHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = shirtHex;
  ctx.fillRect(0, 0, 256, 256);

  // Fabric texture lines
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let x = 0; x < 256; x += 10) {
    ctx.fillRect(x, 0, 3, 256);
  }

  // Neck collar V-accent
  ctx.fillStyle = trimHex;
  ctx.beginPath();
  ctx.moveTo(86, 0);
  ctx.lineTo(170, 0);
  ctx.lineTo(128, 42);
  ctx.closePath();
  ctx.fill();

  // Side accent stripes
  ctx.fillRect(0, 0, 14, 256);
  ctx.fillRect(242, 0, 14, 256);

  // Minimal chest crest emblem
  ctx.fillStyle = trimHex;
  ctx.beginPath();
  ctx.arc(170, 82, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5f2e8';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Diagonal subtle sponsor stripe suggestion
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(46, 126, 164, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createShortsNumberTexture(shortsHex, numberText) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = shortsHex;
  ctx.fillRect(0, 0, 128, 128);

  const isLight = shortsHex.toLowerCase().startsWith('#f') || shortsHex.toLowerCase().startsWith('#e');
  ctx.fillStyle = isLight ? '#18181b' : '#f5f2e8';
  ctx.font = '800 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(numberText), 88, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHairGroup(style, colorHex) {
  const hair = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.78,
    metalness: 0.04
  });

  if (style === 'afro') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), mat);
    crown.position.set(0, 0.075, -0.015);
    crown.scale.set(1.06, 0.96, 1.06);
    crown.castShadow = true;
    hair.add(crown);
  } else if (style === 'mohawk') {
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), mat);
    base.position.set(0, 0.04, 0);
    base.material = mat.clone();
    base.material.opacity = 0.35;
    base.material.transparent = true;
    hair.add(base);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.25), mat);
    crest.position.set(0, 0.155, -0.01);
    crest.castShadow = true;
    hair.add(crest);
  } else if (style === 'braids') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
    cap.position.set(0, 0.03, -0.005);
    cap.castShadow = true;
    hair.add(cap);
    for (let i = -3; i <= 3; i += 1) {
      const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.22, 6), mat);
      braid.position.set(i * 0.038, -0.05, -0.105 - Math.abs(i) * -0.006);
      braid.rotation.x = 0.22;
      braid.castShadow = true;
      hair.add(braid);
    }
  } else if (style === 'fade') {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.148, 0.085, 16), mat);
    top.position.set(0, 0.115, 0.002);
    top.castShadow = true;
    hair.add(top);
    const fadeBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.144, 0.14, 0.055, 16),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85, transparent: true, opacity: 0.55 })
    );
    fadeBand.position.set(0, 0.06, -0.005);
    hair.add(fadeBand);
  } else {
    // short classic
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), mat);
    cap.position.set(0, 0.032, -0.006);
    cap.scale.set(1.02, 0.94, 1.04);
    cap.castShadow = true;
    hair.add(cap);
  }

  return hair;
}

/**
 * Constrói um jogador 3D articulado completo com uniforme personalizável.
 * Por padrão o jogador olha para -Z (em direção ao gol no campo 3D).
 */
export function buildPlayerModel(config = {}) {
  const {
    skinTone = '#be7d52',
    hairStyle = 'fade',
    hairColor = '#1c1816',
    shirtColor = '#eab308',
    trimColor = '#14532d',
    shortsColor = '#1d4ed8',
    socksColor = '#f5f2e8',
    bootColor = '#eab308',
    numberColor = '#14532d',
    jerseyNumber = 10,
    shirtStyle = 'untucked', // 'untucked' | 'tucked'
    sleeve = 'short', // 'short' | 'long'
    sockHeight = 'mid', // 'low' | 'mid' | 'high'
    isGoalkeeper = false,
    foot = 'right'
  } = config;

  const root = new THREE.Group();
  root.userData.foot = foot;
  root.userData.isGoalkeeper = isGoalkeeper;

  const textures = [];
  const registerTex = (tex) => {
    textures.push(tex);
    return tex;
  };

  const skinMat = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.62, metalness: 0.02 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.72, metalness: 0.03 });
  const shirtPlainMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.68, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.65 });
  const sockMat = new THREE.MeshStandardMaterial({ color: socksColor, roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: bootColor, roughness: 0.36, metalness: 0.16 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#111613', roughness: 0.5 });

  const frontTex = registerTex(createFrontShirtTexture(shirtColor, trimColor));
  const backTex = registerTex(createBackNumberTexture(shirtColor, trimColor, jerseyNumber, numberColor));
  const shortsNumTex = registerTex(createShortsNumberTexture(shortsColor, jerseyNumber));

  const torsoMaterials = [
    shirtPlainMat, // +X
    shirtPlainMat, // -X
    trimMat, // +Y collar
    shirtPlainMat, // -Y
    new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.68 }), // +Z (back, facing camera!)
    new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.68 }) // -Z (chest facing goal)
  ];

  // Pelvis / Shorts hip pivot
  const body = new THREE.Group();
  body.position.y = 0.94;
  root.add(body);

  // Shorts pelvis block
  const shortsPelvis = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.22), shortsMat);
  shortsPelvis.position.y = -0.02;
  shortsPelvis.castShadow = true;
  shortsPelvis.receiveShadow = true;
  body.add(shortsPelvis);

  // Waistband ring (clearly visible when shirt is TUCKED in!)
  const waistband = new THREE.Mesh(
    new THREE.BoxGeometry(0.372, 0.052, 0.232),
    new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.6
    })
  );
  waistband.position.y = 0.075;
  waistband.visible = shirtStyle === 'tucked';
  body.add(waistband);

  // Upper Torso
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  body.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.44, 0.23), torsoMaterials);
  chestMesh.position.y = 0.24;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Distinct UNTUCKED shirt hem overlapping over top of the shorts!
  if (shirtStyle === 'untucked') {
    const hem = new THREE.Mesh(
      new THREE.BoxGeometry(0.415, 0.145, 0.258),
      [
        shirtPlainMat,
        shirtPlainMat,
        shirtPlainMat,
        trimMat,
        shirtPlainMat,
        shirtPlainMat
      ]
    );
    hem.position.set(0, -0.012, 0);
    hem.castShadow = true;
    torso.add(hem);

    // Subtle fabric fold trim line along bottom edge
    const hemLip = new THREE.Mesh(new THREE.BoxGeometry(0.422, 0.02, 0.264), trimMat);
    hemLip.position.set(0, -0.08, 0);
    torso.add(hemLip);
  }

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skinMat);
  neck.position.y = 0.5;
  neck.castShadow = true;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.142, 18, 16), skinMat);
  skull.scale.set(0.95, 1.06, 1.0);
  skull.castShadow = true;
  head.add(skull);

  // Eyes facing -Z (towards goal)
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#111111' });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeMat);
  eyeL.position.set(-0.048, 0.012, -0.128);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.048;
  head.add(eyeL, eyeR);

  const hair = createHairGroup(hairStyle, hairColor);
  head.add(hair);

  // Arms
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.255, 0.41, 0);

    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.058, 0.24, 10), shirtPlainMat);
    upperSleeve.position.y = -0.11;
    upperSleeve.castShadow = true;
    pivot.add(upperSleeve);

    const forearmMat = sleeve === 'long' ? shirtPlainMat : skinMat;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.046, 0.26, 10), forearmMat);
    forearm.position.y = -0.34;
    forearm.castShadow = true;
    pivot.add(forearm);

    if (sleeve === 'long') {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.047, 0.032, 10), trimMat);
      cuff.position.y = -0.46;
      pivot.add(cuff);
    }

    const handMat = isGoalkeeper
      ? new THREE.MeshStandardMaterial({ color: '#f5f2e8', roughness: 0.5 })
      : skinMat;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(isGoalkeeper ? 0.062 : 0.048, 10, 8), handMat);
    hand.position.y = -0.49;
    hand.castShadow = true;
    pivot.add(hand);

    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Legs
  const sockRatio = sockHeight === 'high' ? 0.36 : sockHeight === 'low' ? 0.16 : 0.27;
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.08, 0);

    // Shorts leg cuff
    const thighShortsMat = side === 1
      ? [
          shortsMat,
          shortsMat,
          shortsMat,
          shortsMat,
          shortsMat,
          new THREE.MeshStandardMaterial({ map: shortsNumTex, roughness: 0.72 })
        ]
      : shortsMat;
    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.26, 12), thighShortsMat);
    shortLeg.position.y = -0.12;
    shortLeg.castShadow = true;
    hip.add(shortLeg);

    // Exposed thigh / knee
    const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.066, 0.2, 10), skinMat);
    knee.position.y = -0.32;
    knee.castShadow = true;
    hip.add(knee);

    // Lower leg shin base (skin) + adjustable sock overlay
    const shinBase = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.36, 10), skinMat);
    shinBase.position.y = -0.58;
    shinBase.castShadow = true;
    hip.add(shinBase);

    const sockMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, sockRatio, 12), sockMat);
    sockMesh.position.y = -0.76 + sockRatio * 0.5;
    sockMesh.castShadow = true;
    hip.add(sockMesh);

    const sockBand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.069, 0.036, 12), trimMat);
    sockBand.position.y = -0.76 + sockRatio - 0.02;
    hip.add(sockBand);

    // Football boot pointing toward -Z
    const boot = new THREE.Group();
    boot.position.set(0, -0.81, -0.045);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.082, 0.24), bootMat);
    upper.castShadow = true;
    boot.add(upper);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.026, 0.14), new THREE.MeshStandardMaterial({ color: '#f5f2e8', roughness: 0.4 }));
    stripe.position.set(0, 0.004, -0.02);
    boot.add(stripe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.245), soleMat);
    sole.position.y = -0.048;
    boot.add(sole);

    hip.add(boot);
    return hip;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  root.userData.parts = { body, torso, head, leftArm, rightArm, leftLeg, rightLeg };
  root.userData.dispose = () => {
    textures.forEach((t) => t.dispose());
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return root;
}

/**
 * Constrói o Olheiro "Seu Valdir" na lateral do gramado com prancheta.
 */
export function buildScoutModel() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#c48d67', roughness: 0.68 });
  const polo = new THREE.MeshStandardMaterial({ color: '#1b3b2b', roughness: 0.72 });
  const pants = new THREE.MeshStandardMaterial({ color: '#272a28', roughness: 0.8 });
  const cap = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.65 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.22), polo);
  body.position.y = 1.18;
  body.castShadow = true;
  g.add(body);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.86, 0.16), pants);
  legL.position.set(-0.1, 0.43, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.1;
  g.add(legL, legR);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 12), skin);
  head.position.y = 1.62;
  head.castShadow = true;
  g.add(head);

  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.08, 12), cap);
  capCrown.position.y = 1.72;
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.15), cap);
  brim.position.set(0, 1.69, 0.12);
  g.add(capCrown, brim);

  // Clipboard held in front
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.025), new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.7 }));
  board.position.set(0.24, 1.18, 0.22);
  board.rotation.x = -0.7;
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.22, 0.01), new THREE.MeshStandardMaterial({ color: '#f5f2e8', roughness: 0.9 }));
  paper.position.set(0.24, 1.195, 0.235);
  paper.rotation.x = -0.7;
  g.add(board, paper);

  return g;
}

/**
 * Aplica pose procedural fluida ao boneco.
 */
export function animatePlayerPose(player, pose, t, kickPhase = 0) {
  const parts = player?.userData?.parts;
  if (!parts) return;
  const { body, torso, leftArm, rightArm, leftLeg, rightLeg } = parts;
  const isLeft = player.userData.foot === 'left';

  // Smooth reset baseline
  body.position.y = 0.94;
  body.rotation.set(0, 0, 0);
  torso.rotation.set(0, 0, 0);
  leftArm.rotation.set(0, 0, 0.12);
  rightArm.rotation.set(0, 0, -0.12);
  leftLeg.rotation.set(0, 0, 0);
  rightLeg.rotation.set(0, 0, 0);

  if (pose === 'idle') {
    body.position.y = 0.94 + Math.sin(t * 2.2) * 0.012;
    torso.rotation.x = Math.sin(t * 2.2) * 0.025;
    leftArm.rotation.z = 0.16 + Math.sin(t * 2.0) * 0.03;
    rightArm.rotation.z = -0.16 - Math.sin(t * 2.0) * 0.03;
  } else if (pose === 'run') {
    const s = Math.sin(t * 11);
    body.position.y = 0.94 + Math.abs(Math.cos(t * 11)) * 0.065;
    torso.rotation.x = 0.16;
    leftLeg.rotation.x = s * 0.65;
    rightLeg.rotation.x = -s * 0.65;
    leftArm.rotation.x = -s * 0.55;
    rightArm.rotation.x = s * 0.55;
  } else if (pose === 'readyGk') {
    body.position.y = 0.87 + Math.sin(t * 4.5) * 0.018;
    torso.rotation.x = 0.22;
    leftArm.rotation.set(-0.25, 0, 0.65);
    rightArm.rotation.set(-0.25, 0, -0.65);
    leftLeg.rotation.set(-0.18, 0, 0.12);
    rightLeg.rotation.set(-0.18, 0, -0.12);
  } else if (pose === 'kick') {
    // kickPhase goes 0 -> 1
    const swing = kickPhase < 0.4 ? -kickPhase * 2.0 : -0.8 + (kickPhase - 0.4) * 2.6;
    const kickLeg = isLeft ? leftLeg : rightLeg;
    const plantLeg = isLeft ? rightLeg : leftLeg;
    kickLeg.rotation.x = Math.max(-0.9, Math.min(1.05, swing));
    plantLeg.rotation.x = -0.12;
    torso.rotation.x = kickPhase < 0.4 ? -0.14 : 0.22;
    leftArm.rotation.z = 0.42;
    rightArm.rotation.z = -0.42;
    leftArm.rotation.x = isLeft ? 0.3 : -0.45;
    rightArm.rotation.x = isLeft ? -0.45 : 0.3;
  } else if (pose === 'tackle') {
    body.position.y = 0.46;
    body.rotation.x = -0.78;
    torso.rotation.x = 0.32;
    rightLeg.rotation.x = 0.95;
    leftLeg.rotation.x = -0.25;
    leftArm.rotation.z = 0.65;
    rightArm.rotation.z = -0.65;
  } else if (pose === 'celebrate') {
    body.position.y = 0.94 + Math.abs(Math.sin(t * 7)) * 0.14;
    torso.rotation.x = -0.12;
    leftArm.rotation.set(-0.15, 0, 2.35);
    rightArm.rotation.set(-0.15, 0, -2.35);
    leftLeg.rotation.x = Math.sin(t * 7) * 0.2;
    rightLeg.rotation.x = -Math.sin(t * 7) * 0.2;
  } else if (pose === 'gkDiveLeft' || pose === 'gkDiveRight') {
    const dir = pose === 'gkDiveLeft' ? -1 : 1;
    body.position.y = 0.62;
    body.rotation.z = dir * -1.18;
    leftArm.rotation.set(-0.1, 0, dir === -1 ? 2.5 : 1.1);
    rightArm.rotation.set(-0.1, 0, dir === 1 ? -2.5 : -1.1);
  }
}
