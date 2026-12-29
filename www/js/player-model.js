import * as THREE from '../vendor/three.module.min.js';

/**
 * Cache de geometrias compartilhadas para manter 60 FPS em iOS/Android
 * sem recriar malhas orgânicas a cada jogador.
 */
const GEO_CACHE = new Map();

function getCached(key, factory) {
  if (!GEO_CACHE.has(key)) {
    GEO_CACHE.set(key, factory());
  }
  return GEO_CACHE.get(key);
}

/**
 * Gera malha orgânica suave (loft) a partir de anéis elípticos.
 * Mapeamento UV cilíndrico com costura em +X:
 * - Frente (-Z, olhando para o gol): u = 0.25 (esquerda→direita sem espelhar)
 * - Costas (+Z, virado para a câmera): u = 0.75 (esquerda→direita sem espelhar)
 */
function createEllipticalLoftGeometry(rings, radialSegs = 24) {
  const ringCount = rings.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < ringCount; i += 1) {
    const r = rings[i];
    const v = ringCount > 1 ? i / (ringCount - 1) : 0;
    const zOff = r.zOff || 0;
    const xOff = r.xOff || 0;

    for (let j = 0; j <= radialSegs; j += 1) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2 + Math.PI / 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Subtle anatomical flatten/sculpting option for chest/back realism
      let rx = r.rx;
      let rz = r.rz;
      if (r.chestSculpt && cosT < 0) {
        rz *= 1 + Math.abs(sinT) * 0.08 * r.chestSculpt;
      }

      const x = xOff + sinT * rx;
      const z = zOff + cosT * rz;
      positions.push(x, r.y, z);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < ringCount - 1; i += 1) {
    for (let j = 0; j < radialSegs; j += 1) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      // Outward CCW winding
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function shadeHex(hex, factor) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

function createJerseyTexture(shirtHex, trimHex, numberText, numColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Base cloth
  ctx.fillStyle = shirtHex;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle vertical knit texture
  ctx.fillStyle = 'rgba(0,0,0,0.035)';
  for (let x = 0; x < 512; x += 6) {
    ctx.fillRect(x, 0, 2, 256);
  }

  // Soft anatomical cloth shading (chest contour & waist folds)
  const chestGrad = ctx.createLinearGradient(0, 0, 0, 256);
  chestGrad.addColorStop(0, 'rgba(255,255,255,0.10)');
  chestGrad.addColorStop(0.28, 'rgba(255,255,255,0.02)');
  chestGrad.addColorStop(0.75, 'rgba(0,0,0,0.05)');
  chestGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = chestGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Side accent panels at seams u=0, u=0.5, u=1.0
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, 12, 256);
  ctx.fillRect(244, 0, 24, 256);
  ctx.fillRect(500, 0, 12, 256);

  // Subtle rib fold lines near waist
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    const y = 192 + i * 10;
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.quadraticCurveTo(128, y + (i % 2 ? 5 : -4), 216, y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(296, y);
    ctx.quadraticCurveTo(384, y + (i % 2 ? 5 : -4), 472, y);
    ctx.stroke();
  }

  // === FRONT (u = 0.25 -> x = 128px, facing -Z) ===
  // V-neck collar (Canvas y=0 is top v=1! Wait: flipY=true maps Canvas top y=0 to v=1!)
  ctx.fillStyle = trimHex;
  ctx.beginPath();
  ctx.moveTo(86, 0);
  ctx.lineTo(170, 0);
  ctx.lineTo(128, 44);
  ctx.closePath();
  ctx.fill();

  // Inner subtle pectoral shading line
  ctx.strokeStyle = 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(105, 86, 28, 0.25, Math.PI * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(151, 86, 28, 0.2, Math.PI * 0.75);
  ctx.stroke();

  // Crest emblem on left chest (viewer's right from front = +x from center? x=156)
  ctx.save();
  ctx.fillStyle = trimHex;
  ctx.beginPath();
  ctx.arc(166, 76, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#f5f2e8';
  ctx.stroke();
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(166, 76, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle front chest stripe sponsor bar
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.fillRect(68, 128, 120, 18);

  // Small front jersey number
  ctx.fillStyle = numColor;
  ctx.globalAlpha = 0.88;
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(numberText), 100, 76);
  ctx.globalAlpha = 1;

  // === BACK (u = 0.75 -> x = 384px, facing +Z) ===
  // Rear collar trim
  ctx.fillStyle = trimHex;
  ctx.fillRect(334, 0, 100, 16);

  // Shoulder yoke seam
  ctx.strokeStyle = shadeHex(shirtHex, 0.82);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(270, 42);
  ctx.lineTo(498, 42);
  ctx.stroke();

  // Subtle crisp outline behind jersey number for PES broadcast legibility
  ctx.font = '900 116px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.strokeText(String(numberText), 384, 126);
  ctx.fillStyle = numColor;
  ctx.fillText(String(numberText), 384, 126);

  // Back number base trim band at waist
  ctx.fillStyle = trimHex;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, 244, 512, 12);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createShortsLegTexture(shortsHex, trimHex, numberText, showNumber) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = shortsHex;
  ctx.fillRect(0, 0, 256, 128);

  // Bottom hem trim
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 114, 256, 14);

  // Subtle fold lines
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < 256; x += 28) {
    ctx.fillRect(x, 0, 4, 114);
  }

  if (showNumber) {
    const isLight = shortsHex.toLowerCase().startsWith('#f') || shortsHex.toLowerCase().startsWith('#e');
    ctx.fillStyle = isLight ? '#18181b' : '#f5f2e8';
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Front faces u=0.25 -> x=64px
    ctx.fillText(String(numberText), 64, 72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBootGeometry() {
  return getCached('boot-upper', () => {
    // Sleek sculpted football boot silhouette pointing toward -Z
    const shape = new THREE.Shape();
    shape.moveTo(-0.042, 0.095); // heel back
    shape.quadraticCurveTo(-0.052, 0.02, -0.046, -0.055); // instep
    shape.quadraticCurveTo(-0.044, -0.145, 0.0, -0.165); // toe tip
    shape.quadraticCurveTo(0.048, -0.14, 0.048, -0.05); // outer forefoot
    shape.quadraticCurveTo(0.054, 0.02, 0.042, 0.095); // outer heel
    shape.quadraticCurveTo(0, 0.112, -0.042, 0.095);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.012,
      bevelSegments: 3
    });
    // Shape was drawn in XY with -Y as toe; rotate so -Y -> -Z and +Z depth -> +Y height
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0.042, 0);
    geo.computeVertexNormals();
    return geo;
  });
}

function getTorsoGeometry() {
  return getCached('human-torso', () =>
    createEllipticalLoftGeometry(
      [
        { y: -0.02, rx: 0.142, rz: 0.098, zOff: 0.0 }, // lower waist
        { y: 0.08, rx: 0.152, rz: 0.104, zOff: -0.004 }, // abs
        { y: 0.21, rx: 0.172, rz: 0.118, zOff: -0.008 }, // ribs
        { y: 0.34, rx: 0.204, rz: 0.130, zOff: -0.010, chestSculpt: 0.8 }, // chest/lats
        { y: 0.43, rx: 0.214, rz: 0.120, zOff: 0.0 }, // shoulder line
        { y: 0.485, rx: 0.145, rz: 0.094, zOff: 0.004 }, // trapezius
        { y: 0.505, rx: 0.072, rz: 0.068, zOff: 0.006 } // collar base
      ],
      26
    )
  );
}

function getUntuckedHemGeometry() {
  return getCached('shirt-hem', () =>
    createEllipticalLoftGeometry(
      [
        { y: -0.105, rx: 0.184, rz: 0.128, zOff: 0.005 }, // slightly flared bottom edge
        { y: -0.045, rx: 0.174, rz: 0.118, zOff: 0.003 },
        { y: 0.035, rx: 0.158, rz: 0.106, zOff: 0.0 }
      ],
      24
    )
  );
}

function getShortsPelvisGeometry() {
  return getCached('shorts-pelvis', () =>
    createEllipticalLoftGeometry(
      [
        { y: -0.12, rx: 0.178, rz: 0.122, zOff: 0.008 }, // glutes/hips
        { y: -0.03, rx: 0.174, rz: 0.122, zOff: 0.008 },
        { y: 0.06, rx: 0.160, rz: 0.110, zOff: 0.002 },
        { y: 0.10, rx: 0.148, rz: 0.102, zOff: 0.0 }
      ],
      22
    )
  );
}

function getWaistbandGeometry() {
  return getCached('shorts-waistband', () =>
    createEllipticalLoftGeometry(
      [
        { y: 0.055, rx: 0.164, rz: 0.114, zOff: 0.001 },
        { y: 0.108, rx: 0.153, rz: 0.106, zOff: 0.0 }
      ],
      22
    )
  );
}

function getCalfLatheGeometry(radiusScale = 1, yMin = 0, yMax = 0.40) {
  const key = `calf-${radiusScale}-${yMin}-${yMax}`;
  return getCached(key, () => {
    const pts = [
      new THREE.Vector2(0.038 * radiusScale, yMin), // ankle
      new THREE.Vector2(0.044 * radiusScale, yMin + (yMax - yMin) * 0.22),
      new THREE.Vector2(0.058 * radiusScale, yMin + (yMax - yMin) * 0.52),
      new THREE.Vector2(0.066 * radiusScale, yMin + (yMax - yMin) * 0.72), // gastrocnemius peak
      new THREE.Vector2(0.061 * radiusScale, yMin + (yMax - yMin) * 0.9),
      new THREE.Vector2(0.056 * radiusScale, yMax) // below knee
    ];
    const geo = new THREE.LatheGeometry(pts, 16);
    geo.computeVertexNormals();
    return geo;
  });
}

function getThighGeometry() {
  return getCached('human-thigh', () =>
    createEllipticalLoftGeometry(
      [
        { y: -0.40, rx: 0.056, rz: 0.058 }, // above knee
        { y: -0.28, rx: 0.072, rz: 0.078 }, // lower quad
        { y: -0.14, rx: 0.084, rz: 0.090, zOff: -0.005 }, // mid quad peak
        { y: -0.02, rx: 0.088, rz: 0.092 } // hip socket
      ],
      18
    )
  );
}

function getShortsLegGeometry() {
  return getCached('shorts-leg', () =>
    createEllipticalLoftGeometry(
      [
        { y: -0.26, rx: 0.098, rz: 0.104 },
        { y: -0.12, rx: 0.102, rz: 0.108 },
        { y: 0.01, rx: 0.100, rz: 0.104 }
      ],
      18
    )
  );
}

function getUpperArmGeometry() {
  return getCached('upper-arm', () =>
    createEllipticalLoftGeometry(
      [
        { y: -0.28, rx: 0.044, rz: 0.046 }, // elbow
        { y: -0.18, rx: 0.052, rz: 0.056 }, // bicep
        { y: -0.06, rx: 0.058, rz: 0.060 }, // upper arm
        { y: 0.01, rx: 0.056, rz: 0.058 } // shoulder insertion
      ],
      16
    )
  );
}

function getForearmGeometry() {
  return getCached('forearm', () =>
    createEllipticalLoftGeometry(
      [
        { y: -0.25, rx: 0.032, rz: 0.034 }, // wrist
        { y: -0.15, rx: 0.038, rz: 0.040 },
        { y: -0.05, rx: 0.046, rz: 0.046 }, // forearm peak
        { y: 0.01, rx: 0.042, rz: 0.043 } // elbow
      ],
      14
    )
  );
}

function createHairGroup(style, colorHex) {
  const hair = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.8,
    metalness: 0.03
  });

  if (style === 'afro') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.152, 18, 16), mat);
    crown.position.set(0, 0.052, 0.016);
    crown.scale.set(1.08, 0.96, 1.08);
    crown.castShadow = true;
    hair.add(crown);
  } else if (style === 'mohawk') {
    const sideMat = mat.clone();
    sideMat.transparent = true;
    sideMat.opacity = 0.28;
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), sideMat);
    base.position.set(0, 0.025, 0.008);
    hair.add(base);

    const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.14, 6, 10), mat);
    crest.rotation.x = Math.PI / 2 - 0.18;
    crest.position.set(0, 0.128, 0.005);
    crest.scale.set(0.85, 1, 1.1);
    crest.castShadow = true;
    hair.add(crest);
  } else if (style === 'braids') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.122, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), mat);
    cap.position.set(0, 0.022, 0.012);
    cap.castShadow = true;
    hair.add(cap);
    for (let i = -3; i <= 3; i += 1) {
      const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.17, 4, 8), mat);
      braid.position.set(i * 0.03, -0.045, 0.095 - Math.abs(i) * 0.012);
      braid.rotation.x = -0.22;
      braid.castShadow = true;
      hair.add(braid);
    }
  } else if (style === 'fade') {
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.44), mat);
    top.position.set(0, 0.04, 0.005);
    top.scale.set(0.98, 1.05, 1.08);
    top.castShadow = true;
    hair.add(top);

    const fadeMat = mat.clone();
    fadeMat.transparent = true;
    fadeMat.opacity = 0.52;
    const band = new THREE.Mesh(new THREE.SphereGeometry(0.119, 18, 12, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.28), fadeMat);
    band.position.set(0, 0.024, 0.014);
    hair.add(band);
  } else {
    // Classic short athlete cut
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.121, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
    cap.position.set(0, 0.026, 0.012);
    cap.scale.set(0.98, 1.04, 1.07);
    cap.castShadow = true;
    hair.add(cap);
  }

  return hair;
}

function buildHumanHead(skinMat, hairStyle, hairColor) {
  const head = new THREE.Group();

  // Cranium (slightly elongated front-to-back like real human skull)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.114, 20, 18), skinMat);
  cranium.scale.set(0.91, 1.08, 1.04);
  cranium.position.set(0, 0.02, 0.006);
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted jawline / chin facing -Z
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), skinMat);
  jaw.scale.set(0.86, 1.0, 0.92);
  jaw.position.set(0, -0.055, -0.024);
  jaw.castShadow = true;
  head.add(jaw);

  // Ears
  const earGeo = getCached('ear', () => new THREE.SphereGeometry(0.024, 10, 8));
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.45, 1.15, 0.8);
    ear.position.set(side * 0.102, 0.0, 0.01);
    head.add(ear);
  });

  // 3D Nose bridge & tip facing -Z
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.052, 8), skinMat);
  nose.rotation.x = -Math.PI * 0.42;
  nose.position.set(0, -0.008, -0.109);
  head.add(nose);

  // Eyes (sclera + dark iris/pupil)
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28 });
  const irisMat = new THREE.MeshBasicMaterial({ color: '#1b1614' });
  [-0.036, 0.036].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), scleraMat);
    sclera.scale.set(1.15, 0.72, 0.65);
    sclera.position.set(ex, 0.016, -0.101);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), irisMat);
    iris.position.set(ex, 0.016, -0.109);
    head.add(sclera, iris);
  });

  // Eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.9 });
  [-0.036, 0.036].forEach((ex) => {
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.026, 4, 6), browMat);
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? 0.08 : -0.08);
    brow.position.set(ex, 0.036, -0.102);
    head.add(brow);
  });

  // Subtle mouth line
  const mouth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0045, 0.032, 4, 6),
    new THREE.MeshStandardMaterial({ color: '#6b3a30', roughness: 0.75 })
  );
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.048, -0.095);
  head.add(mouth);

  head.add(createHairGroup(hairStyle, hairColor));
  return head;
}

/**
 * Constrói um jogador 3D com anatomia humana realista, articulações completas
 * (ombro, cotovelo, mão/luva, quadril, joelho, tornozelo, chuteira) e nós de colisão.
 * Frente do jogador olha para -Z (direção do gol). Costas ficam em +Z.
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

  const skinMat = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.48, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.58, metalness: 0.05 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.52, metalness: 0.08 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.66, metalness: 0.04 });
  const sockMat = new THREE.MeshStandardMaterial({ color: socksColor, roughness: 0.72 });
  const bootMat = new THREE.MeshStandardMaterial({ color: bootColor, roughness: 0.28, metalness: 0.28 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#141916', roughness: 0.48 });

  const jerseyTex = registerTex(createJerseyTexture(shirtColor, trimColor, jerseyNumber, numberColor));
  const torsoMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.58, metalness: 0.04 });

  const shortsNumTex = registerTex(createShortsLegTexture(shortsColor, trimColor, jerseyNumber, true));
  const shortsPlainTex = registerTex(createShortsLegTexture(shortsColor, trimColor, jerseyNumber, false));

  // Pelvis / Hips root (feet sit cleanly at y = 0!)
  const body = new THREE.Group();
  body.position.y = 0.94;
  root.add(body);

  const pelvisMesh = new THREE.Mesh(getShortsPelvisGeometry(), shortsMat);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  body.add(pelvisMesh);

  // Waistband clearly shown when shirt is tucked in
  const waistband = new THREE.Mesh(getWaistbandGeometry(), trimMat);
  waistband.visible = shirtStyle === 'tucked';
  body.add(waistband);

  // Torso pivot
  const torso = new THREE.Group();
  torso.position.y = 0.09;
  body.add(torso);

  const chestMesh = new THREE.Mesh(getTorsoGeometry(), torsoMat);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Sculpted UNTUCKED shirt hem draped over the shorts hips
  if (shirtStyle === 'untucked') {
    const hemMesh = new THREE.Mesh(getUntuckedHemGeometry(), shirtMat);
    hemMesh.castShadow = true;
    torso.add(hemMesh);

    const hemTrim = new THREE.Mesh(
      getCached('hem-trim', () => new THREE.TorusGeometry(0.156, 0.008, 8, 24)),
      trimMat
    );
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.scale.set(1.16, 0.80, 1);
    hemTrim.position.set(0, -0.102, 0.004);
    torso.add(hemTrim);
  }

  // Sculpted athletic neck
  const neck = new THREE.Mesh(
    getCached('neck', () => new THREE.CylinderGeometry(0.052, 0.062, 0.11, 14)),
    skinMat
  );
  neck.position.set(0, 0.535, 0.002);
  neck.castShadow = true;
  torso.add(neck);

  // Human Head (sleeker EA FC27 1:7.6 head-to-body ratio)
  const head = buildHumanHead(skinMat, hairStyle, hairColor);
  head.scale.setScalar(0.92);
  head.position.set(0, 0.668, -0.006);
  torso.add(head);

  // Arms with Shoulder + Elbow + Hand / GK Gloves
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.196, 0.392, 0.0);

    // Rounded deltoid shoulder cap blending smoothly into torso
    const deltoid = new THREE.Mesh(
      getCached('deltoid', () => new THREE.SphereGeometry(0.056, 14, 12)),
      shirtMat
    );
    deltoid.scale.set(1.0, 0.96, 0.94);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    // Short sleeve covers upper arm; long sleeve covers forearm too
    const sleeveUpper = new THREE.Mesh(
      getCached('upper-sleeve', () =>
        createEllipticalLoftGeometry(
          [
            { y: -0.19, rx: 0.058, rz: 0.060 },
            { y: -0.08, rx: 0.064, rz: 0.064 },
            { y: 0.01, rx: 0.062, rz: 0.062 }
          ],
          16
        )
      ),
      shirtMat
    );
    sleeveUpper.castShadow = true;
    shoulder.add(sleeveUpper);

    const upperArmMesh = new THREE.Mesh(getUpperArmGeometry(), sleeve === 'long' ? shirtMat : skinMat);
    upperArmMesh.castShadow = true;
    shoulder.add(upperArmMesh);

    if (sleeve === 'short') {
      const band = new THREE.Mesh(
        getCached('sleeve-band', () => new THREE.CylinderGeometry(0.059, 0.058, 0.022, 16)),
        trimMat
      );
      band.position.y = -0.185;
      shoulder.add(band);
    }

    // Elbow pivot (bends forearm forward cleanly!)
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.275, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(
      getCached('elbow-joint', () => new THREE.SphereGeometry(0.043, 12, 10)),
      sleeve === 'long' ? shirtMat : skinMat
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(getForearmGeometry(), sleeve === 'long' ? shirtMat : skinMat);
    forearm.castShadow = true;
    elbow.add(forearm);

    if (sleeve === 'long') {
      const cuff = new THREE.Mesh(
        getCached('cuff', () => new THREE.CylinderGeometry(0.036, 0.034, 0.026, 12)),
        trimMat
      );
      cuff.position.y = -0.24;
      elbow.add(cuff);
    }

    // Hand / Detailed Goalkeeper Glove
    const hand = new THREE.Group();
    hand.position.set(0, -0.275, 0);
    elbow.add(hand);

    if (isGoalkeeper) {
      const gloveMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.48 });
      const palmMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.62 });
      const wristStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.052, 12), trimMat);
      wristStrap.position.y = 0.012;
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.118, 0.088), gloveMat);
      palm.position.set(0, -0.052, -0.008);
      palm.castShadow = true;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.11, 0.018), palmMat);
      grip.position.set(0, -0.054, -0.048);
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.04, 4, 8), gloveMat);
      thumb.position.set(side * -0.032, -0.035, -0.042);
      thumb.rotation.x = 0.6;
      hand.add(wristStrap, palm, grip, thumb);
    } else {
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skinMat);
      palm.scale.set(0.75, 1.32, 0.95);
      palm.position.y = -0.03;
      palm.castShadow = true;
      hand.add(palm);
    }

    return { shoulder, elbow, hand };
  };

  const leftArmRig = makeArm(-1);
  const rightArmRig = makeArm(1);
  torso.add(leftArmRig.shoulder, rightArmRig.shoulder);

  // Legs with Hip + Knee + Calf + Adjustable Sock + Ankle + Sculpted Boot
  const sockTopY = sockHeight === 'high' ? -0.04 : sockHeight === 'low' ? -0.22 : -0.11;
  const sockSpan = sockTopY - (-0.39); // base ankle at -0.39 relative to knee

  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.098, -0.06, 0);

    // Sculpted shorts thigh sleeve (shows jersey number on right front thigh!)
    const sMat = new THREE.MeshStandardMaterial({
      map: side === 1 ? shortsNumTex : shortsPlainTex,
      roughness: 0.72
    });
    const shortLeg = new THREE.Mesh(getShortsLegGeometry(), sMat);
    shortLeg.castShadow = true;
    hip.add(shortLeg);

    // Muscular thigh
    const thigh = new THREE.Mesh(getThighGeometry(), skinMat);
    thigh.castShadow = true;
    hip.add(thigh);

    // Knee Pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.41, 0);
    hip.add(knee);

    const patella = new THREE.Mesh(
      getCached('patella', () => new THREE.SphereGeometry(0.056, 12, 10)),
      skinMat
    );
    patella.scale.set(0.95, 1.0, 1.06);
    knee.add(patella);

    // Calf anatomy (skin underneath)
    const calf = new THREE.Mesh(getCalfLatheGeometry(1.0, -0.39, -0.01), skinMat);
    calf.castShadow = true;
    knee.add(calf);

    // Sock wrap covering ankle to sockTopY
    const sockGeo = getCalfLatheGeometry(1.065, -0.395, sockTopY);
    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.castShadow = true;
    knee.add(sock);

    // Folded sock cuff band
    const topRadius = sockHeight === 'high' ? 0.066 : sockHeight === 'low' ? 0.048 : 0.069;
    const sockBand = new THREE.Mesh(
      getCached(`sockband-${sockHeight}`, () => new THREE.CylinderGeometry(topRadius + 0.005, topRadius + 0.003, 0.032, 16)),
      trimMat
    );
    sockBand.position.y = sockTopY - 0.014;
    knee.add(sockBand);

    // Ankle + Sculpted Football Boot pointing -Z
    const footPivot = new THREE.Group();
    footPivot.position.set(0, -0.415, -0.02);
    knee.add(footPivot);

    const upper = new THREE.Mesh(createBootGeometry(), bootMat);
    upper.castShadow = true;
    footPivot.add(upper);

    // Boot side swoosh accent + soleplate + studs
    const sideAccent = new THREE.Mesh(
      getCached('boot-stripe', () => new THREE.BoxGeometry(0.114, 0.016, 0.12)),
      new THREE.MeshStandardMaterial({ color: '#f5f2e8', roughness: 0.38 })
    );
    sideAccent.position.set(0, 0.016, -0.02);
    footPivot.add(sideAccent);

    const sole = new THREE.Mesh(
      getCached('boot-sole', () => new THREE.BoxGeometry(0.094, 0.014, 0.245)),
      soleMat
    );
    sole.position.set(0, -0.024, -0.032);
    footPivot.add(sole);

    // Studs
    const studGeo = getCached('stud', () => new THREE.CylinderGeometry(0.009, 0.006, 0.014, 6));
    [[-0.032, 0.055], [0.032, 0.055], [-0.032, -0.09], [0.032, -0.09]].forEach(([sx, sz]) => {
      const stud = new THREE.Mesh(studGeo, soleMat);
      stud.position.set(sx, -0.036, sz);
      footPivot.add(stud);
    });

    return { hip, knee, foot: footPivot };
  };

  const leftLegRig = makeLeg(-1);
  const rightLegRig = makeLeg(1);
  body.add(leftLegRig.hip, rightLegRig.hip);

  // Store animation rigs AND exact 3D collider nodes (used by real GK/wall collision!)
  root.userData.parts = {
    body,
    torso,
    head,
    leftArm: leftArmRig.shoulder,
    leftElbow: leftArmRig.elbow,
    leftHand: leftArmRig.hand,
    rightArm: rightArmRig.shoulder,
    rightElbow: rightArmRig.elbow,
    rightHand: rightArmRig.hand,
    leftLeg: leftLegRig.hip,
    leftKnee: leftLegRig.knee,
    leftFoot: leftLegRig.foot,
    rightLeg: rightLegRig.hip,
    rightKnee: rightLegRig.knee,
    rightFoot: rightLegRig.foot
  };

  root.userData.colliders = {
    head,
    torso,
    pelvis: body,
    leftShoulder: leftArmRig.shoulder,
    leftElbow: leftArmRig.elbow,
    leftHand: leftArmRig.hand,
    rightShoulder: rightArmRig.shoulder,
    rightElbow: rightArmRig.elbow,
    rightHand: rightArmRig.hand,
    leftHip: leftLegRig.hip,
    leftKnee: leftLegRig.knee,
    leftFoot: leftLegRig.foot,
    rightHip: rightLegRig.hip,
    rightKnee: rightLegRig.knee,
    rightFoot: rightLegRig.foot
  };

  root.userData.dispose = () => {
    textures.forEach((t) => t.dispose());
    root.traverse((obj) => {
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return root;
}

/**
 * Constrói o Olheiro "Seu Valdir" na lateral do gramado com anatomia humana e prancheta.
 */
export function buildScoutModel() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#c48d67', roughness: 0.62 });
  const poloMat = new THREE.MeshStandardMaterial({ color: '#1b3b2b', roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#272a28', roughness: 0.82 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.62 });

  const torso = new THREE.Mesh(getTorsoGeometry(), poloMat);
  torso.position.y = 0.96;
  torso.scale.set(1.04, 1.0, 1.08);
  torso.castShadow = true;
  g.add(torso);

  [-0.1, 0.1].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.72, 6, 12), pantsMat);
    leg.position.set(lx, 0.48, 0);
    leg.castShadow = true;
    g.add(leg);
    const shoe = new THREE.Mesh(createBootGeometry(), new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.45 }));
    shoe.position.set(lx, 0.03, 0.02);
    shoe.rotation.y = Math.PI;
    g.add(shoe);
  });

  const head = buildHumanHead(skinMat, 'short', '#4b5563');
  head.position.set(0, 1.63, 0.0);
  head.rotation.y = Math.PI;
  g.add(head);

  const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
  capCrown.position.set(0, 1.67, 0);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 0.13), capMat);
  brim.position.set(0, 1.66, 0.11);
  g.add(capCrown, brim);

  // Arms holding clipboard
  [-0.23, 0.23].forEach((ax, i) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.42, 6, 10), i === 0 ? poloMat : skinMat);
    arm.position.set(ax, 1.24, 0.1);
    arm.rotation.x = -0.65;
    arm.castShadow = true;
    g.add(arm);
  });

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.02), new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.68 }));
  board.position.set(0.18, 1.18, 0.26);
  board.rotation.x = -0.7;
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.22, 0.01), new THREE.MeshStandardMaterial({ color: '#f5f2e8', roughness: 0.9 }));
  paper.position.set(0.18, 1.195, 0.275);
  paper.rotation.x = -0.7;
  g.add(board, paper);

  return g;
}

/**
 * Aplica pose biomecânica fluida estilo PES ao esqueleto articulado.
 */
export function animatePlayerPose(player, pose, t, kickPhase = 0) {
  const p = player?.userData?.parts;
  if (!p) return;
  const {
    body,
    torso,
    head,
    leftArm,
    leftElbow,
    rightArm,
    rightElbow,
    leftLeg,
    leftKnee,
    leftFoot,
    rightLeg,
    rightKnee,
    rightFoot
  } = p;
  const isLeft = player.userData.foot === 'left';
  const lean = Math.max(-0.26, Math.min(0.26, -(player.userData.turnLean || 0)));

  // Neutral baseline
  body.position.set(0, 0.94, 0);
  body.rotation.set(0, 0, 0);
  torso.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  leftArm.rotation.set(0, 0, 0.14);
  leftElbow.rotation.set(-0.34, 0, 0);
  rightArm.rotation.set(0, 0, -0.14);
  rightElbow.rotation.set(-0.34, 0, 0);
  leftLeg.rotation.set(-0.05, 0, 0);
  leftKnee.rotation.set(0.1, 0, 0);
  if (leftFoot) leftFoot.rotation.set(0, 0, 0);
  rightLeg.rotation.set(-0.05, 0, 0);
  rightKnee.rotation.set(0.1, 0, 0);
  if (rightFoot) rightFoot.rotation.set(0, 0, 0);

  if (pose === 'idle') {
    const breath = Math.sin(t * 2.1);
    body.position.y = 0.94 + breath * 0.01;
    torso.rotation.x = 0.04 + breath * 0.02;
    leftArm.rotation.set(0.06, 0, 0.18 + breath * 0.02);
    rightArm.rotation.set(0.06, 0, -0.18 - breath * 0.02);
    leftElbow.rotation.x = -0.36;
    rightElbow.rotation.x = -0.36;
    leftLeg.rotation.x = -0.06;
    rightLeg.rotation.x = 0.04;
    leftKnee.rotation.x = 0.12;
    rightKnee.rotation.x = 0.08;
  } else if (pose === 'run' || pose === 'carry') {
    const phase = player.userData.stridePhase ?? (t * 13.0);
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    body.position.y = 0.91 + Math.abs(c) * 0.06;
    body.rotation.set(0, s * 0.09, lean);
    torso.rotation.set(pose === 'carry' ? 0.24 : 0.21, -s * 0.14, 0);
    leftLeg.rotation.x = s * 0.82;
    rightLeg.rotation.x = -s * 0.82;
    // Knees bend sharply on the backswing!
    leftKnee.rotation.x = Math.max(0.14, -s * 1.38);
    rightKnee.rotation.x = Math.max(0.14, s * 1.38);
    if (leftFoot) leftFoot.rotation.x = s > 0 ? -0.18 * s : -0.32 * s;
    if (rightFoot) rightFoot.rotation.x = -s > 0 ? 0.18 * s : 0.32 * s;
    const armSpread = pose === 'carry' ? 0.34 : 0.18;
    const armSwing = pose === 'carry' ? 0.56 : 0.66;
    leftArm.rotation.set(-s * armSwing, 0, armSpread);
    rightArm.rotation.set(s * armSwing, 0, -armSpread);
    leftElbow.rotation.x = pose === 'carry' ? -1.08 : -1.22;
    rightElbow.rotation.x = pose === 'carry' ? -1.08 : -1.22;
  } else if (pose === 'readyGk') {
    const moving = Math.abs(kickPhase) > 0.05;
    const shufflePhase = t * (moving ? 14.5 : 4.2);
    const sway = Math.sin(shufflePhase);
    const shift = moving ? Math.max(-1, Math.min(1, kickPhase / 2.2)) : 0;
    body.position.y = 0.85 + Math.abs(sway) * (moving ? 0.045 : 0.02);
    body.rotation.z = -shift * 0.12;
    torso.rotation.x = 0.28;
    head.rotation.x = -0.22;
    // Athletic low crouch with arms wide and gloves ready forward
    leftLeg.rotation.set(-0.42 + (moving ? sway * 0.26 : 0), 0, -0.18);
    rightLeg.rotation.set(-0.42 - (moving ? sway * 0.26 : 0), 0, 0.18);
    leftKnee.rotation.x = 0.62 + (moving ? Math.max(0, -sway * 0.35) : 0);
    rightKnee.rotation.x = 0.62 + (moving ? Math.max(0, sway * 0.35) : 0);
    leftArm.rotation.set(-0.45, 0, 0.72 + (moving ? sway * 0.1 : 0));
    rightArm.rotation.set(-0.45, 0, -0.72 - (moving ? sway * 0.1 : 0));
    leftElbow.rotation.x = -0.78;
    rightElbow.rotation.x = -0.78;
  } else if (pose === 'volley') {
    // Airborne Soccer-Superstar side volley strike pose
    const k = Math.max(0, Math.min(1, kickPhase));
    const kickLeg = isLeft ? leftLeg : rightLeg;
    const kickKnee = isLeft ? leftKnee : rightKnee;
    const kickFoot = isLeft ? leftFoot : rightFoot;
    const trailLeg = isLeft ? rightLeg : leftLeg;
    const trailKnee = isLeft ? rightKnee : leftKnee;
    const leanSide = isLeft ? 1 : -1;

    body.position.y = 1.08 + Math.sin(k * Math.PI) * 0.12;
    body.rotation.set(-0.25, leanSide * -0.28, leanSide * 0.78);
    torso.rotation.set(0.14, leanSide * 0.2, 0);
    if (k < 0.35) {
      const w = k / 0.35;
      kickLeg.rotation.x = -0.55 * w;
      kickKnee.rotation.x = 1.15 * w;
    } else {
      const s = Math.min(1, (k - 0.35) / 0.65);
      kickLeg.rotation.x = -0.55 + s * 1.92;
      kickKnee.rotation.x = Math.max(0.06, 1.15 * (1 - s * 1.15));
      if (kickFoot) kickFoot.rotation.x = 0.35 * s;
    }
    trailLeg.rotation.x = -0.32;
    trailKnee.rotation.x = 1.15;
    leftArm.rotation.set(-0.25, 0, 1.35);
    rightArm.rotation.set(-0.25, 0, -1.35);
    leftElbow.rotation.x = -0.35;
    rightElbow.rotation.x = -0.35;
  } else if (pose === 'kick') {
    // PES-style finesse/power strike biomechanics
    const kickLeg = isLeft ? leftLeg : rightLeg;
    const kickKnee = isLeft ? leftKnee : rightKnee;
    const plantLeg = isLeft ? rightLeg : leftLeg;
    const plantKnee = isLeft ? rightKnee : leftKnee;
    const balArm = isLeft ? rightArm : leftArm;
    const oppArm = isLeft ? leftArm : rightArm;
    const leanSide = isLeft ? -1 : 1;

    if (kickPhase < 0.42) {
      const k = kickPhase / 0.42;
      body.position.y = 0.92 - k * 0.03;
      torso.rotation.set(-0.14 * k, leanSide * 0.24 * k, leanSide * 0.12 * k);
      kickLeg.rotation.x = -0.78 * k;
      kickKnee.rotation.x = 1.25 * k;
      plantLeg.rotation.x = -0.18 * k;
      plantKnee.rotation.x = 0.28 * k;
      balArm.rotation.set(-0.2, 0, leanSide * -0.95 * k);
      oppArm.rotation.set(0.35 * k, 0, leanSide * 0.42 * k);
    } else {
      const k = Math.min(1, (kickPhase - 0.42) / 0.58);
      body.position.y = 0.89 + k * 0.05;
      torso.rotation.set(0.24 * k, -leanSide * 0.34 * k, leanSide * 0.22);
      kickLeg.rotation.x = -0.78 + k * 1.75;
      kickKnee.rotation.x = Math.max(0.08, 1.25 * (1 - k * 1.2));
      plantLeg.rotation.x = -0.18 + k * 0.08;
      plantKnee.rotation.x = 0.26;
      balArm.rotation.set(-0.5 * k, 0, leanSide * -1.05);
      oppArm.rotation.set(0.55 * k, 0, leanSide * 0.45);
    }
  } else if (pose === 'tackle') {
    body.position.y = 0.42;
    body.rotation.x = -0.95;
    torso.rotation.x = 0.35;
    rightLeg.rotation.x = 0.95;
    rightKnee.rotation.x = 0.18;
    leftLeg.rotation.x = -0.35;
    leftKnee.rotation.x = 1.15;
    leftArm.rotation.set(-0.1, 0, 0.78);
    rightArm.rotation.set(-0.1, 0, -0.78);
  } else if (pose === 'celebrate') {
    const hop = Math.abs(Math.sin(t * 7.5));
    body.position.y = 0.94 + hop * 0.16;
    torso.rotation.x = -0.14;
    leftArm.rotation.set(-0.2, 0, 2.38);
    rightArm.rotation.set(-0.2, 0, -2.38);
    leftElbow.rotation.x = -0.25;
    rightElbow.rotation.x = -0.25;
    leftLeg.rotation.x = Math.sin(t * 7.5) * 0.22;
    rightLeg.rotation.x = -Math.sin(t * 7.5) * 0.22;
    leftKnee.rotation.x = 0.28;
    rightKnee.rotation.x = 0.28;
  } else if (pose === 'dribbleCut') {
    // Active leg-pumping lateral cut so legs never freeze during dribbles!
    const dir = kickPhase >= 0 ? 1 : -1;
    const phase = player.userData.stridePhase ?? (t * 16.5);
    const s = Math.sin(phase);
    body.position.y = 0.87 + Math.abs(Math.cos(phase)) * 0.04;
    body.rotation.set(0.1, dir * 0.18, dir * -0.24);
    torso.rotation.set(0.26, dir * -0.22, dir * -0.14);
    leftLeg.rotation.set(s * 0.78, 0, dir * -0.24);
    rightLeg.rotation.set(-s * 0.78, 0, dir * 0.24);
    leftKnee.rotation.x = Math.max(0.2, -s * 1.32);
    rightKnee.rotation.x = Math.max(0.2, s * 1.32);
    if (leftFoot) leftFoot.rotation.x = s > 0 ? -0.2 * s : -0.34 * s;
    if (rightFoot) rightFoot.rotation.x = -s > 0 ? 0.2 * s : 0.34 * s;
    leftArm.rotation.set(-s * 0.45 - 0.18, 0, dir > 0 ? 0.85 : 0.42);
    rightArm.rotation.set(s * 0.45 - 0.18, 0, dir > 0 ? -0.42 : -0.85);
    leftElbow.rotation.x = -0.85;
    rightElbow.rotation.x = -0.85;
  } else if (pose === 'stumble') {
    const wob = Math.sin(t * 14);
    body.position.y = 0.84;
    body.rotation.set(-0.18, wob * 0.2, wob * 0.34);
    torso.rotation.set(-0.22, 0, -wob * 0.25);
    leftArm.rotation.set(-0.4, 0, 1.35);
    rightArm.rotation.set(-0.4, 0, -1.35);
    leftLeg.rotation.set(0.32, 0, -0.25);
    rightLeg.rotation.set(-0.22, 0, 0.25);
    leftKnee.rotation.x = 0.65;
    rightKnee.rotation.x = 0.45;
  } else if (pose === 'gkRecover') {
    const scr = Math.sin(t * 15);
    body.position.y = 0.68 + Math.abs(scr) * 0.08;
    body.rotation.set(0.42, 0, scr * 0.14);
    torso.rotation.x = 0.35;
    leftArm.rotation.set(-0.85, 0, 0.45);
    rightArm.rotation.set(-0.85, 0, -0.45);
    leftElbow.rotation.x = -0.65;
    rightElbow.rotation.x = -0.65;
    leftLeg.rotation.set(-0.55 + scr * 0.2, 0, -0.18);
    rightLeg.rotation.set(-0.55 - scr * 0.2, 0, 0.18);
    leftKnee.rotation.x = 0.95;
    rightKnee.rotation.x = 0.95;
  } else if (pose === 'aimReady') {
    // Athletic Score! Hero / EA FC27 poised ball-carrier scanning the pitch
    const scan = Math.sin(t * 1.7);
    const breath = Math.sin(t * 2.4);
    body.position.y = 0.92 + breath * 0.009;
    torso.rotation.set(0.11, scan * 0.05, 0);
    head.rotation.set(-0.04, scan * 0.18, 0);
    leftLeg.rotation.set(-0.14, 0, -0.07);
    rightLeg.rotation.set(0.06, 0, 0.07);
    leftKnee.rotation.x = 0.22;
    rightKnee.rotation.x = 0.18;
    leftArm.rotation.set(-0.18, 0, 0.34);
    rightArm.rotation.set(0.08, 0, -0.34);
    leftElbow.rotation.x = -0.58;
    rightElbow.rotation.x = -0.52;
  } else if (pose === 'callForBall') {
    // Teammate pointing forward and asking for the through-ball / pass
    const pulse = Math.sin(t * 5.2);
    body.position.y = 0.92 + Math.abs(pulse) * 0.025;
    torso.rotation.set(0.16, -0.12, 0);
    head.rotation.set(-0.08, 0.12, 0);
    rightArm.rotation.set(-2.15 + pulse * 0.12, 0, -0.32);
    rightElbow.rotation.x = -0.22;
    leftArm.rotation.set(0.18, 0, 0.32);
    leftElbow.rotation.x = -0.62;
    leftLeg.rotation.set(-0.18, 0, -0.05);
    rightLeg.rotation.set(0.14, 0, 0.05);
    leftKnee.rotation.x = 0.24;
    rightKnee.rotation.x = 0.26;
  } else if (pose === 'trap') {
    // Cushioning the ball on first touch
    const k = Math.max(0, Math.min(1, kickPhase));
    const lift = Math.sin(k * Math.PI);
    const recvLeg = isLeft ? leftLeg : rightLeg;
    const recvKnee = isLeft ? leftKnee : rightKnee;
    body.position.y = 0.89;
    torso.rotation.set(0.12, 0, 0);
    recvLeg.rotation.set(0.28 * lift, (isLeft ? 1 : -1) * 0.22 * lift, 0);
    recvKnee.rotation.x = 0.45 * lift + 0.14;
    leftArm.rotation.set(-0.15, 0, 0.56);
    rightArm.rotation.set(-0.15, 0, -0.56);
    leftElbow.rotation.x = -0.65;
    rightElbow.rotation.x = -0.65;
  } else if (pose === 'passPush') {
    // Crisp inside-foot EA FC27 side-foot pass swing
    const k = Math.max(0, Math.min(1, kickPhase));
    const kickLeg = isLeft ? leftLeg : rightLeg;
    const kickKnee = isLeft ? leftKnee : rightKnee;
    const plantLeg = isLeft ? rightLeg : leftLeg;
    const plantKnee = isLeft ? rightKnee : leftKnee;
    const openSign = isLeft ? 1 : -1;
    body.position.y = 0.91;
    torso.rotation.set(0.12, openSign * -0.18 * k, openSign * -0.08);
    if (k < 0.38) {
      const w = k / 0.38;
      kickLeg.rotation.set(-0.42 * w, openSign * 0.34 * w, openSign * -0.12 * w);
      kickKnee.rotation.x = 0.68 * w;
    } else {
      const s = Math.min(1, (k - 0.38) / 0.62);
      kickLeg.rotation.set(-0.42 + s * 1.12, openSign * 0.32, openSign * -0.08);
      kickKnee.rotation.x = Math.max(0.1, 0.68 * (1 - s * 0.85));
    }
    plantLeg.rotation.x = -0.12;
    plantKnee.rotation.x = 0.24;
    leftArm.rotation.set(-0.18, 0, 0.58);
    rightArm.rotation.set(-0.18, 0, -0.58);
    leftElbow.rotation.x = -0.62;
    rightElbow.rotation.x = -0.62;
  } else if (pose === 'header') {
    // Airborne header leap for crosses
    const k = Math.max(0, Math.min(1, kickPhase));
    const arc = Math.sin(k * Math.PI);
    body.position.y = 1.18 + arc * 0.18;
    const snap = k < 0.42 ? -(k / 0.42) * 0.24 : -0.24 + ((k - 0.42) / 0.58) * 0.54;
    torso.rotation.set(snap, 0, 0);
    head.rotation.set(snap * 0.85, 0, 0);
    leftArm.rotation.set(-0.25, 0, 0.92);
    rightArm.rotation.set(-0.25, 0, -0.92);
    leftElbow.rotation.x = -0.55;
    rightElbow.rotation.x = -0.55;
    leftLeg.rotation.set(-0.24, 0, -0.12);
    rightLeg.rotation.set(0.18, 0, 0.12);
    leftKnee.rotation.x = 0.92;
    rightKnee.rotation.x = 0.85;
  }
}

/**
 * Anima o mergulho real do goleiro com correção exata de eixo:
 * Como o goleiro olha para +Z (rotation.y = Math.PI), um salto para +X no MUNDO
 * corresponde a inclinar body.rotation.z POSITIVAMENTE (+tilt).
 */
export function animateGoalkeeperDive(gk, worldDirX, diveProgress, heightFactor = 0.45) {
  const p = gk?.userData?.parts;
  if (!p) return;
  const { body, torso, head, leftArm, leftElbow, rightArm, rightElbow, leftLeg, leftKnee, rightLeg, rightKnee } = p;

  const k = Math.max(0, Math.min(1, diveProgress));
  const ease = 1 - Math.pow(1 - k, 2.2);
  const sign = worldDirX >= 0 ? 1 : -1;

  // Central shot -> explosive vertical/forward 2-hand parry extension!
  if (Math.abs(worldDirX) < 0.38) {
    const jumpY = Math.sin(k * Math.PI * 0.85) * (0.34 + heightFactor * 0.68);
    body.position.set(0, 0.86 + jumpY, 0);
    body.rotation.set(0.12 * ease, 0, sign * 0.22 * ease);
    torso.rotation.set(0.16, 0, 0);
    head.rotation.set(-0.24, 0, 0);
    const reachUp = -Math.PI * (0.52 + heightFactor * 0.46) * ease;
    leftArm.rotation.set(reachUp, 0, 0.42 * ease);
    rightArm.rotation.set(reachUp, 0, -0.42 * ease);
    leftElbow.rotation.x = -0.22;
    rightElbow.rotation.x = -0.22;
    leftLeg.rotation.set(-0.18 * ease, 0, -0.14);
    rightLeg.rotation.set(-0.12 * ease, 0, 0.14);
    leftKnee.rotation.x = 0.42 * ease;
    rightKnee.rotation.x = 0.32 * ease;
    return;
  }

  // Height arc lifts GK off the ground smoothly for high shots!
  const jumpY = Math.sin(k * Math.PI * 0.72) * (0.25 + heightFactor * 0.65);
  body.position.set(0, 0.85 - ease * 0.22 + jumpY, 0);

  // Positive rotation.z rotates head toward world +X when root.rotation.y === Math.PI!
  body.rotation.set(0, 0, sign * ease * (0.85 + (1 - heightFactor) * 0.45));
  torso.rotation.set(0.08, 0, 0);
  head.rotation.set(-0.15, 0, sign * -0.25 * ease);

  // Stretch BOTH arms straight out toward the ball in the dive direction!
  if (sign === 1) {
    // Diving toward world +X = GK's local -X
    leftArm.rotation.set(-0.08, 0, -Math.PI * 0.92 * ease + 0.2);
    rightArm.rotation.set(-0.08, 0, -Math.PI * 0.82 * ease);
  } else {
    rightArm.rotation.set(-0.08, 0, Math.PI * 0.92 * ease - 0.2);
    leftArm.rotation.set(-0.08, 0, Math.PI * 0.82 * ease);
  }
  leftElbow.rotation.x = -0.12;
  rightElbow.rotation.x = -0.12;

  leftLeg.rotation.set(0.08, 0, -sign * 0.14 * ease);
  rightLeg.rotation.set(-0.12, 0, sign * 0.14 * ease);
  leftKnee.rotation.x = 0.18;
  rightKnee.rotation.x = 0.32;
}
