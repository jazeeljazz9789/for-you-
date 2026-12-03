import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export async function loadOptionalGLB(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return null;
    const loader = new GLTFLoader();
    return await loader.loadAsync(url);
  } catch {
    return null;
  }
}

function createSkinBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = 114 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createFabricBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(200,200,200,0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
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
  tex.repeat.set(6, 6);
  return tex;
}

const SHARED_SKIN_BUMP = createSkinBumpTexture();
const SHARED_FABRIC_BUMP = createFabricBumpTexture();

function makeSkinMat(hex) {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.56,
    metalness: 0.0,
    bumpMap: SHARED_SKIN_BUMP,
    bumpScale: 0.0022,
    sheen: 0.42,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xf49d84),
    clearcoat: 0.06,
    clearcoatRoughness: 0.72,
  });
}

function makeClothMat(color, map = null, sheenColor = 0xffffff, sheen = 0.45, roughness = 0.82) {
  return new THREE.MeshPhysicalMaterial({
    color,
    map,
    roughness,
    metalness: 0.02,
    bumpMap: SHARED_FABRIC_BUMP,
    bumpScale: 0.004,
    sheen,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(sheenColor),
  });
}

function makeLathe(points, scaleX, scaleZ, mat) {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, 32);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(scaleX, 1, scaleZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * High-res realistic skin & facial shading map (no cartoon outlines or oversized eyes).
 */
function createRealisticFaceMap({ skinHex, beard = false, blush = false }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  // Subtle realistic cheek/eye/temple ambient shading
  const shade = ctx.createRadialGradient(cx, cy + 10, 40, cx, cy, 220);
  shade.addColorStop(0, 'rgba(255, 240, 230, 0.08)');
  shade.addColorStop(1, 'rgba(95, 55, 40, 0.14)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 512, 512);

  if (blush) {
    [-46, 46].forEach((bx) => {
      const grad = ctx.createRadialGradient(cx + bx, cy + 16, 4, cx + bx, cy + 16, 30);
      grad.addColorStop(0, 'rgba(218, 118, 126, 0.25)');
      grad.addColorStop(1, 'rgba(218, 118, 126, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx + bx - 32, cy - 16, 64, 64);
    });
  }

  if (beard) {
    // Soft feathered beard & mustache stubble foundation under 3D hair layers
    const beardGrad = ctx.createRadialGradient(cx, cy + 88, 12, cx, cy + 84, 125);
    beardGrad.addColorStop(0, 'rgba(22, 18, 18, 0.94)');
    beardGrad.addColorStop(0.75, 'rgba(22, 18, 18, 0.86)');
    beardGrad.addColorStop(1, 'rgba(22, 18, 18, 0)');
    ctx.fillStyle = beardGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 112, cy + 10);
    ctx.quadraticCurveTo(cx - 108, cy + 146, cx, cy + 166);
    ctx.quadraticCurveTo(cx + 108, cy + 146, cx + 112, cy + 10);
    ctx.lineTo(cx + 88, cy + 12);
    ctx.quadraticCurveTo(cx + 70, cy + 80, cx, cy + 84);
    ctx.quadraticCurveTo(cx - 70, cy + 80, cx - 88, cy + 12);
    ctx.closePath();
    ctx.fill();

    // Mustache texture strokes
    ctx.strokeStyle = '#181414';
    ctx.lineWidth = 2;
    for (let x = -34; x <= 34; x += 2.2) {
      ctx.beginPath();
      ctx.moveTo(cx + x, cy + 31 + Math.abs(x) * 0.14);
      ctx.lineTo(cx + x * 1.06, cy + 44 + Math.abs(x) * 0.16);
      ctx.stroke();
    }
  }

  // Realistic feathered eyebrows (individual hair strokes)
  [-30, 30].forEach((dx) => {
    const dir = Math.sign(dx);
    ctx.strokeStyle = '#1a1514';
    ctx.lineWidth = beard ? 2.1 : 1.5;
    for (let i = -16; i <= 16; i += 2) {
      const bx = cx + dx + i;
      const by = cy - 26 + (i * i) * 0.018;
      ctx.beginPath();
      ctx.moveTo(bx, by + 3);
      ctx.lineTo(bx + dir * 2.2, by - 4);
      ctx.stroke();
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFloralDressTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#17181b';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 360; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1.6 + Math.random() * 2.2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(222, 220, 214, 0.36)' : 'rgba(164, 168, 162, 0.25)';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaidShirtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#561825';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(17, 16, 19, 0.74)';
  for (let i = 0; i < 512; i += 96) {
    ctx.fillRect(i, 0, 38, 512);
    ctx.fillRect(0, i, 512, 38);
  }

  ctx.fillStyle = 'rgba(232, 214, 210, 0.44)';
  for (let i = 48; i < 512; i += 96) {
    ctx.fillRect(i, 0, 3.5, 512);
    ctx.fillRect(0, i, 512, 3.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Detailed anatomical head with recessed orbital eyes, glossy corneas, blinking eyelids,
 * sculpted nose bridge/tip, sculpted upper & lower lips, defined jaw, and ears.
 */
function buildRealisticHead({ skinHex, beard = false, blush = false }) {
  const head = new THREE.Group();
  const skinMat = makeSkinMat(skinHex);
  const faceTex = createRealisticFaceMap({ skinHex, beard, blush });
  const headFaceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    roughness: 0.55,
    metalness: 0.0,
    bumpMap: SHARED_SKIN_BUMP,
    bumpScale: 0.002,
    sheen: 0.42,
    sheenColor: new THREE.Color(0xf49d84),
    sheenRoughness: 0.65,
  });

  // Cranium + sculpted jaw proportions (~21cm tall, ~14.5cm wide)
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.098, 36, 28), headFaceMat);
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.95, 1.1, 0.88);
  skull.castShadow = true;
  head.add(skull);

  // Sculpted cheekbones & jawline taper
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.044, 0.075, 20), skinMat);
  jaw.position.set(0, -0.056, 0.018);
  jaw.scale.set(1.02, 1.0, 1.08);
  head.add(jaw);

  // Realistic recessed eyes (sclera + dark brown iris + glossy clearcoat cornea + blinking eyelids)
  const scleraMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f1ec, roughness: 0.2, clearcoat: 0.9 });
  const irisMat = new THREE.MeshPhysicalMaterial({ color: 0x261812, roughness: 0.12, clearcoat: 1.0 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090707 });
  const eyelids = [];

  [-0.029, 0.029].forEach((ex) => {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(ex, 0.014, 0.082);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 14), scleraMat);
    eyeball.scale.set(1.05, 0.85, 0.72);
    eyeSocket.add(eyeball);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 16), irisMat);
    iris.position.z = 0.0078;
    eyeSocket.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 12), pupilMat);
    pupil.position.z = 0.0081;
    eyeSocket.add(pupil);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0122, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      skinMat
    );
    lid.rotation.x = -0.55;
    lid.scale.set(1.08, 0.9, 0.78);
    eyeSocket.add(lid);
    eyelids.push(lid);

    head.add(eyeSocket);
  });

  // Sculpted anatomical nose (bridge + tip + alar wings)
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.028, 6, 10), skinMat);
  noseBridge.position.set(0, 0.001, 0.091);
  noseBridge.rotation.x = -0.24;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 10), skinMat);
  noseTip.position.set(0, -0.014, 0.097);
  noseTip.scale.set(1.05, 0.85, 1.0);
  head.add(noseTip);

  [-0.0075, 0.0075].forEach((nx) => {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), skinMat);
    wing.position.set(nx, -0.016, 0.091);
    head.add(wing);
  });

  // Sculpted upper & lower lips with realistic natural lip tone
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: beard ? 0x9b645c : 0xa85f60,
    roughness: 0.42,
    sheen: 0.3,
    clearcoat: 0.14,
  });
  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.02, 6, 10), lipMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, -0.036, 0.088);
  head.add(upperLip);

  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0048, 0.016, 6, 10), lipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, -0.043, 0.086);
  head.add(lowerLip);

  // Sculpted ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 12), skinMat);
    ear.position.set(side * 0.088, -0.004, -0.004);
    ear.scale.set(0.38, 1.08, 0.68);
    ear.rotation.y = side * 0.25;
    head.add(ear);
  });

  if (beard) {
    // 3D textured beard volume wrapping tightly along the jawline & chin
    const hairMat = makeClothMat(0x161313, null, 0x3a3232, 0.25, 0.72);
    const beardJaw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.048, 0.074, 22, 1, false, -Math.PI * 0.56, Math.PI * 1.12),
      hairMat
    );
    beardJaw.position.set(0, -0.058, 0.02);
    beardJaw.scale.set(1.03, 1.0, 1.11);
    head.add(beardJaw);
  }

  return { head, eyelids };
}

/**
 * Detailed 5-finger articulated hand (palm + thumb + 4 fingers) that curls naturally on clasp.
 */
function buildArticulatedHand(sideSign, skinMat) {
  const handGroup = new THREE.Group();

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.056, 0.016), skinMat);
  palm.position.y = -0.028;
  palm.castShadow = true;
  handGroup.add(palm);

  const fingers = [];
  const offsets = [-0.012, -0.004, 0.004, 0.012];
  const lengths = [0.036, 0.042, 0.039, 0.031];

  offsets.forEach((fx, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(fx, -0.055, 0);
    const fMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, lengths[idx], 4, 8), skinMat);
    fMesh.position.y = -lengths[idx] / 2 - 0.004;
    pivot.add(fMesh);
    handGroup.add(pivot);
    fingers.push(pivot);
  });

  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(-sideSign * 0.018, -0.02, 0.006);
  thumbPivot.rotation.z = sideSign * 0.55;
  const thumbMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0046, 0.026, 4, 8), skinMat);
  thumbMesh.position.y = -0.014;
  thumbPivot.add(thumbMesh);
  handGroup.add(thumbPivot);

  return { handGroup, fingers, thumbPivot };
}

/**
 * Analytical Two-Bone Inverse Kinematics solver in world space.
 * Aligns shoulder -> elbow -> wrist cleanly to reach worldTarget with poleDir elbow hint.
 */
const _sPos = new THREE.Vector3();
const _tDir = new THREE.Vector3();
const _elbowWorld = new THREE.Vector3();
const _invParentQuat = new THREE.Quaternion();
const _rotMatrix = new THREE.Matrix4();
const _upVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _fwdVec = new THREE.Vector3();

function solveTwoBoneIK(shoulder, elbow, upperLen, lowerLen, worldTarget, worldPoleDir, weight = 1.0) {
  if (weight <= 0.001) return;

  shoulder.updateWorldMatrix(true, false);
  shoulder.getWorldPosition(_sPos);

  _tDir.subVectors(worldTarget, _sPos);
  const maxReach = (upperLen + lowerLen) * 0.992;
  const minReach = Math.abs(upperLen - lowerLen) + 0.02;
  const dist = THREE.MathUtils.clamp(_tDir.length(), minReach, maxReach);
  _tDir.normalize();

  // Law of cosines for elbow bend angle
  const cosShoulder = THREE.MathUtils.clamp(
    (upperLen * upperLen + dist * dist - lowerLen * lowerLen) / (2 * upperLen * dist),
    -1,
    1
  );
  const shoulderAngle = Math.acos(cosShoulder);

  const cosElbow = THREE.MathUtils.clamp(
    (upperLen * upperLen + lowerLen * lowerLen - dist * dist) / (2 * upperLen * lowerLen),
    -1,
    1
  );
  const elbowBend = Math.PI - Math.acos(cosElbow); // 0 = straight, +PI = folded forward

  // Compute bend plane basis using worldPoleDir
  const orthoPole = worldPoleDir.clone().addScaledVector(_tDir, -worldPoleDir.dot(_tDir));
  if (orthoPole.lengthSq() < 0.0001) orthoPole.set(0, 0, -1);
  orthoPole.normalize();

  _elbowWorld
    .copy(_sPos)
    .addScaledVector(_tDir, Math.cos(shoulderAngle) * upperLen)
    .addScaledVector(orthoPole, Math.sin(shoulderAngle) * upperLen);

  // Align shoulder local -Y axis along (elbowWorld - sPos)
  _upVec.subVectors(_sPos, _elbowWorld).normalize(); // +Y points from elbow to shoulder
  _rightVec.crossVectors(_tDir, orthoPole).normalize();
  _fwdVec.crossVectors(_rightVec, _upVec).normalize();
  _rotMatrix.makeBasis(_rightVec, _upVec, _fwdVec);

  const desiredWorldQuat = new THREE.Quaternion().setFromRotationMatrix(_rotMatrix);
  shoulder.parent.getWorldQuaternion(_invParentQuat).invert();
  const desiredLocalQuat = _invParentQuat.multiply(desiredWorldQuat);

  shoulder.quaternion.slerp(desiredLocalQuat, weight);

  // Set elbow hinge toward wrist
  const targetElbowQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-elbowBend, 0, 0));
  elbow.quaternion.slerp(targetElbowQuat, weight);
}

function createRoundedBadgeTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');

  ctx.font = '600 28px Inter, system-ui, sans-serif';
  const metrics = ctx.measureText(text);
  const boxW = Math.min(480, Math.max(160, metrics.width + 88));
  const boxH = 64;
  const x = (512 - boxW) / 2;
  const y = 22;

  ctx.fillStyle = 'rgba(20, 20, 24, 0.8)';
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, boxH / 2);
  ctx.fill();

  ctx.fillStyle = '#7be3a6';
  ctx.beginPath();
  ctx.arc(x + 32, y + boxH / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 48, y + boxH / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

class HumanoidBase {
  constructor() {
    this.root = new THREE.Group();
    this.upperArmLen = 0.24;
    this.lowerArmLen = 0.24;
    this.blinkTimer = 2.0 + Math.random() * 2.5;
    this.blinkAmount = 0;
    this.lookWorldPos = null;
  }

  setLookTarget(worldPos) {
    this.lookWorldPos = worldPos;
  }

  updateBlinkAndGaze(dt, head, eyelids) {
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkAmount = 1;
      this.blinkTimer = 2.6 + Math.random() * 3.0;
    }
    this.blinkAmount = Math.max(0, this.blinkAmount - dt * 9);
    const lidPitch = -0.55 + Math.sin(this.blinkAmount * Math.PI) * 0.65;
    eyelids.forEach((lid) => {
      lid.rotation.x = lidPitch;
    });

    // Natural head gaze toward paintings or partner
    if (this.lookWorldPos) {
      const headWorld = new THREE.Vector3();
      head.getWorldPosition(headWorld);
      const dir = this.lookWorldPos.clone().sub(headWorld);
      const localDir = dir.applyQuaternion(this.root.quaternion.clone().invert());
      const yaw = THREE.MathUtils.clamp(Math.atan2(localDir.x, localDir.z), -0.55, 0.55);
      const pitch = THREE.MathUtils.clamp(-Math.atan2(localDir.y, Math.hypot(localDir.x, localDir.z)), -0.3, 0.3);
      head.rotation.y += (yaw - head.rotation.y) * Math.min(1, dt * 5);
      head.rotation.x += (pitch - head.rotation.x) * Math.min(1, dt * 5);
    }
  }
}

export class FemalePlayerAvatar extends HumanoidBase {
  constructor() {
    super();
    const skinHex = '#dfa784';
    const skinMat = makeSkinMat(skinHex);
    const hijabMat = makeClothMat(0xcfd4ce, null, 0xffffff, 0.52, 0.78);
    const undercapMat = makeClothMat(0x202225, null, 0x444444, 0.2, 0.88);
    const dressMat = makeClothMat(0xffffff, createFloralDressTexture(), 0x9aa0a8, 0.35, 0.8);
    const shoeMat = makeClothMat(0x212226, null, 0x555555, 0.2, 0.55);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xdcb464, roughness: 0.25, metalness: 0.85 });

    const buildLeg = (xOffset) => {
      const hip = new THREE.Group();
      hip.position.set(xOffset, 0.82, 0);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.35, 10, 16), dressMat);
      thigh.position.y = -0.19;
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.39, 0);
      hip.add(knee);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.34, 10, 16), makeClothMat(0x16171a));
      shin.position.y = -0.19;
      shin.castShadow = true;
      knee.add(shin);

      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.08, 8, 12), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.395, 0.03);
      shoe.scale.set(0.9, 1.0, 0.65);
      shoe.castShadow = true;
      knee.add(shoe);

      return { hip, knee };
    };

    this.leftLeg = buildLeg(-0.075);
    this.rightLeg = buildLeg(0.075);
    this.root.add(this.leftLeg.hip, this.rightLeg.hip);

    this.body = new THREE.Group();
    this.body.position.set(0, 0.82, 0);
    this.root.add(this.body);

    // Modest floral dress with natural skirt silhouette
    this.torso = makeLathe(
      [
        [0.0, -0.38],
        [0.215, -0.37],
        [0.175, -0.14],
        [0.135, 0.05],
        [0.108, 0.19],
        [0.128, 0.37],
        [0.122, 0.45],
        [0.048, 0.47],
        [0.0, 0.47],
      ],
      1.04,
      0.74,
      dressMat
    );
    this.body.add(this.torso);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.039, 0.08, 16), skinMat);
    neck.position.set(0, 0.50, 0);
    this.body.add(neck);

    const { head, eyelids } = buildRealisticHead({ skinHex, blush: true });
    this.head = head;
    this.eyelids = eyelids;
    this.head.position.set(0, 0.625, 0);
    this.body.add(this.head);

    // Layered light-grey hijab with sculpted cloth folds
    const hijabCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.114, 30, 24, 0, Math.PI * 2, 0, Math.PI * 0.75),
      hijabMat
    );
    hijabCrown.rotation.x = -0.35;
    hijabCrown.position.set(0, 0.01, -0.014);
    hijabCrown.castShadow = true;
    this.head.add(hijabCrown);

    const undercap = new THREE.Mesh(
      new THREE.SphereGeometry(0.101, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.38),
      undercapMat
    );
    undercap.rotation.x = 0.24;
    undercap.position.set(0, 0.008, 0.004);
    this.head.add(undercap);

    const shawl = makeLathe(
      [
        [0.0, 0.18],
        [0.148, 0.28],
        [0.152, 0.41],
        [0.098, 0.52],
        [0.084, 0.59],
        [0.0, 0.59],
      ],
      1.08,
      0.92,
      hijabMat
    );
    shawl.position.set(0, 0, -0.004);
    this.body.add(shawl);

    // Sculpted layered hijab fabric fold across chest
    const drapeFold = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.25, 10, 14), hijabMat);
    drapeFold.position.set(-0.084, 0.34, 0.036);
    drapeFold.rotation.z = -0.2;
    drapeFold.scale.set(1.0, 1.0, 0.42);
    drapeFold.castShadow = true;
    this.body.add(drapeFold);

    const buildArm = (xOffset, sideSign, withBangle) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(xOffset, 0.41, 0);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.19, 10, 14), dressMat);
      upper.position.y = -0.12;
      upper.castShadow = true;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.24, 0);
      shoulder.add(elbow);

      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.19, 10, 14), dressMat);
      lower.position.y = -0.11;
      lower.castShadow = true;
      elbow.add(lower);

      if (withBangle) {
        const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.004, 8, 16), goldMat);
        bangle.rotation.x = Math.PI / 2;
        bangle.position.y = -0.205;
        elbow.add(bangle);
      }

      const handRig = buildArticulatedHand(sideSign, skinMat);
      handRig.handGroup.position.y = -0.235;
      elbow.add(handRig.handGroup);

      return { shoulder, elbow, handRig };
    };

    // Note: +X is her LEFT arm (when facing +Z), -X is her RIGHT arm!
    this.rightArm = buildArm(-0.145, -1, true);
    this.leftArm = buildArm(0.145, 1, false);
    this.body.add(this.rightArm.shoulder, this.leftArm.shoulder);

    this.state = 'idle';
    this.phase = 0;
    this.moveBlend = 0;
    this.runBlend = 0;
    this.hugBlend = 0;
    this.handHoldBlend = 1;
    this.handTargetWorld = null;
    this.hugHandTargets = null;
  }

  setState(state) {
    this.state = state;
  }

  setHandHold(active, worldTarget) {
    this.handHoldActive = active;
    this.handTargetWorld = worldTarget;
  }

  setHugTargets(leftTarget, rightTarget) {
    this.hugHandTargets = { leftTarget, rightTarget };
  }

  update(dt, elapsed) {
    const lerp = (a, b, t) => a + (b - a) * Math.min(1, t);

    const isMoving = this.state === 'walk' || this.state === 'run';
    const isRunning = this.state === 'run';
    const isHugging = this.state === 'hug' || this.state === 'kiss';
    const isKissing = this.state === 'kiss';

    this.moveBlend = lerp(this.moveBlend, isMoving ? 1 : 0, dt * 10);
    this.runBlend = lerp(this.runBlend, isRunning ? 1 : 0, dt * 8);
    this.hugBlend = lerp(this.hugBlend, isHugging ? 1 : 0, dt * 4);
    this.handHoldBlend = lerp(this.handHoldBlend, this.handHoldActive && !isHugging ? 1 : 0, dt * 7);

    if (isMoving) {
      this.phase += dt * lerp(7.0, 11.2, this.runBlend);
    } else {
      this.phase = lerp(this.phase, Math.round(this.phase / Math.PI) * Math.PI, dt * 8);
    }

    const strideAmp = lerp(0.42, 0.72, this.runBlend) * this.moveBlend * (1 - this.hugBlend);
    const stride = Math.sin(this.phase) * strideAmp;
    const kneeL = Math.max(0, Math.sin(this.phase + 0.4)) * lerp(0.42, 0.9, this.runBlend) * this.moveBlend;
    const kneeR = Math.max(0, -Math.sin(this.phase + 0.4)) * lerp(0.42, 0.9, this.runBlend) * this.moveBlend;

    this.leftLeg.hip.rotation.x = lerp(stride, -0.05, this.hugBlend);
    this.leftLeg.knee.rotation.x = lerp(kneeL, 0.12, this.hugBlend);
    this.rightLeg.hip.rotation.x = lerp(-stride, 0.04, this.hugBlend);
    this.rightLeg.knee.rotation.x = lerp(kneeR, 0.08, this.hugBlend);

    const idleBreath = Math.sin(elapsed * 2.1) * 0.005;
    const walkBob = Math.abs(Math.sin(this.phase)) * lerp(0.022, 0.048, this.runBlend) * this.moveBlend;
    this.body.position.y = lerp(0.82 + idleBreath + walkBob, 0.80, this.hugBlend);
    this.body.rotation.x = lerp(lerp(0, 0.12, this.runBlend) * this.moveBlend, isKissing ? 0.14 : 0.09, this.hugBlend);
    this.body.rotation.y = Math.sin(this.phase) * 0.04 * this.moveBlend * (1 - this.hugBlend);

    // Default procedural arm swing
    const armSwing = stride * 0.8;
    const baseElbow = lerp(-0.14, -0.78, this.runBlend * this.moveBlend);

    this.rightArm.shoulder.rotation.set(-armSwing, 0, -0.06);
    this.rightArm.elbow.rotation.set(baseElbow, 0, 0);
    this.leftArm.shoulder.rotation.set(armSwing, 0, 0.06);
    this.leftArm.elbow.rotation.set(baseElbow, 0, 0);

    // Curl fingers gently when holding hands
    const curl = 0.15 + this.handHoldBlend * 0.65;
    this.leftArm.handRig.fingers.forEach((f) => {
      f.rotation.x = -curl;
    });
    this.rightArm.handRig.fingers.forEach((f) => {
      f.rotation.x = -0.18;
    });

    // Analytical Two-Bone IK for Hand-Holding (Left hand reaches shared couple midpoint)
    if (this.handHoldBlend > 0.01 && this.handTargetWorld) {
      const backPole = new THREE.Vector3(0, -0.2, -1).applyQuaternion(this.root.quaternion);
      solveTwoBoneIK(
        this.leftArm.shoulder,
        this.leftArm.elbow,
        this.upperArmLen,
        this.lowerArmLen,
        this.handTargetWorld,
        backPole,
        this.handHoldBlend
      );
    }

    // Analytical Two-Bone IK for Hugging
    if (this.hugBlend > 0.01 && this.hugHandTargets) {
      const poleL = new THREE.Vector3(0.4, -0.3, 0.6).applyQuaternion(this.root.quaternion);
      const poleR = new THREE.Vector3(-0.4, -0.3, 0.6).applyQuaternion(this.root.quaternion);
      solveTwoBoneIK(
        this.leftArm.shoulder,
        this.leftArm.elbow,
        this.upperArmLen,
        this.lowerArmLen,
        this.hugHandTargets.leftTarget,
        poleL,
        this.hugBlend
      );
      solveTwoBoneIK(
        this.rightArm.shoulder,
        this.rightArm.elbow,
        this.upperArmLen,
        this.lowerArmLen,
        this.hugHandTargets.rightTarget,
        poleR,
        this.hugBlend
      );
    }

    if (isHugging) {
      this.head.rotation.z = lerp(this.head.rotation.z, isKissing ? -0.12 : -0.08, dt * 5);
      this.head.rotation.x = lerp(this.head.rotation.x, isKissing ? -0.14 : -0.04, dt * 5);
      this.head.rotation.y = lerp(this.head.rotation.y, 0, dt * 5);
    } else {
      this.head.rotation.z = lerp(this.head.rotation.z, 0, dt * 5);
      if (!this.lookWorldPos) {
        this.head.rotation.y = lerp(this.head.rotation.y, 0, dt * 5);
        this.head.rotation.x = lerp(this.head.rotation.x, 0, dt * 5);
      }
    }

    this.updateBlinkAndGaze(dt, this.head, this.eyelids);
  }
}

export class MalePartnerAvatar extends HumanoidBase {
  constructor(name = 'Your Forever') {
    super();
    this.upperArmLen = 0.25;
    this.lowerArmLen = 0.25;

    const skinHex = '#d89b76';
    const skinMat = makeSkinMat(skinHex);
    const shirtMat = makeClothMat(0xffffff, createPlaidShirtTexture(), 0xd8a8aa, 0.28, 0.8);
    const pantsMat = makeClothMat(0x16181e, null, 0x383c44, 0.22, 0.85);
    const shoeMat = makeClothMat(0xf4f2ed, null, 0xffffff, 0.25, 0.55);
    const hairMat = makeClothMat(0x161313, null, 0x3a3232, 0.28, 0.72);
    const capMat = makeClothMat(0x141518, null, 0x45454a, 0.25, 0.78);

    const buildLeg = (xOffset) => {
      const hip = new THREE.Group();
      hip.position.set(xOffset, 0.88, 0);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.37, 10, 16), pantsMat);
      thigh.position.y = -0.21;
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.43, 0);
      hip.add(knee);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 10, 16), pantsMat);
      shin.position.y = -0.20;
      shin.castShadow = true;
      knee.add(shin);

      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.088, 8, 14), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.40, 0.034);
      shoe.scale.set(0.95, 1.0, 0.68);
      shoe.castShadow = true;
      knee.add(shoe);

      return { hip, knee };
    };

    this.leftLeg = buildLeg(-0.086);
    this.rightLeg = buildLeg(0.086);
    this.root.add(this.leftLeg.hip, this.rightLeg.hip);

    this.body = new THREE.Group();
    this.body.position.set(0, 0.88, 0);
    this.root.add(this.body);

    const torso = makeLathe(
      [
        [0.0, 0.0],
        [0.122, 0.01],
        [0.13, 0.09],
        [0.122, 0.23],
        [0.154, 0.42],
        [0.14, 0.49],
        [0.055, 0.51],
        [0.0, 0.51],
      ],
      1.08,
      0.7,
      shirtMat
    );
    this.body.add(torso);

    // Subtle collar & pocket details
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.014, 10, 20), shirtMat);
    collar.rotation.x = Math.PI / 2 + 0.16;
    collar.position.set(0, 0.505, -0.004);
    this.body.add(collar);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.08, 16), skinMat);
    neck.position.set(0, 0.54, 0);
    this.body.add(neck);

    const { head, eyelids } = buildRealisticHead({ skinHex, beard: true });
    this.head = head;
    this.eyelids = eyelids;
    this.head.position.set(0, 0.67, 0);
    this.body.add(this.head);

    // Realistic layered dark hair + optional cap aesthetic from photo
    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.104, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairBack.rotation.x = -0.35;
    hairBack.position.set(0, 0.015, -0.014);
    this.head.add(hairBack);

    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.106, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capMat
    );
    capDome.position.set(0, 0.025, -0.004);
    capDome.rotation.x = -0.14;
    capDome.castShadow = true;
    this.head.add(capDome);

    const capBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.105, 0.011, 22, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
      capMat
    );
    capBrim.position.set(0, 0.026, 0.068);
    capBrim.rotation.x = 0.08;
    capBrim.castShadow = true;
    this.head.add(capBrim);

    const buildArm = (xOffset, sideSign) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(xOffset, 0.44, 0);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.041, 0.20, 10, 14), shirtMat);
      upper.position.y = -0.125;
      upper.castShadow = true;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.25, 0);
      shoulder.add(elbow);

      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.20, 10, 14), shirtMat);
      lower.position.y = -0.115;
      lower.castShadow = true;
      elbow.add(lower);

      const handRig = buildArticulatedHand(sideSign, skinMat);
      handRig.handGroup.position.y = -0.245;
      elbow.add(handRig.handGroup);

      return { shoulder, elbow, handRig };
    };

    // +X is LEFT arm, -X is RIGHT arm when facing +Z
    this.rightArm = buildArm(-0.165, -1);
    this.leftArm = buildArm(0.165, 1);
    this.body.add(this.rightArm.shoulder, this.leftArm.shoulder);

    // Velvet ring box held during kneeling proposal
    this.ringBox = new THREE.Group();
    const boxBottom = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.025, 0.066), makeClothMat(0x7c1229));
    const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.012, 0.066), makeClothMat(0x7c1229));
    boxLid.position.set(0, 0.027, -0.024);
    boxLid.rotation.x = -Math.PI * 0.36;
    const ringBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.013, 0.003, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0xf5d477, roughness: 0.2, metalness: 0.85 })
    );
    ringBand.position.set(0, 0.018, 0);
    this.diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.0095, 0),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xdff5ff, emissiveIntensity: 0.8, roughness: 0.05 })
    );
    this.diamond.position.set(0, 0.033, 0);
    this.ringBox.add(boxBottom, boxLid, ringBand, this.diamond);
    this.ringBox.position.set(0, -0.265, 0.038);
    this.ringBox.rotation.x = 1.48;
    this.ringBox.visible = false;
    this.rightArm.elbow.add(this.ringBox);

    this.nameSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: createRoundedBadgeTexture(name), transparent: true, depthTest: false })
    );
    this.nameSprite.scale.set(0.72, 0.16, 1);
    this.nameSprite.position.set(0, 1.80, 0);
    this.nameSprite.renderOrder = 20;
    this.root.add(this.nameSprite);

    this.state = 'idle'; // 'idle' | 'walk' | 'run' | 'kneel' | 'stand' | 'hug' | 'kiss'
    this.phase = 0;
    this.moveBlend = 0;
    this.runBlend = 0;
    this.kneelBlend = 0;
    this.hugBlend = 0;
    this.handHoldActive = false;
    this.handHoldBlend = 0;
    this.handTargetWorld = null;
    this.hugHandTargets = null;
  }

  setState(state) {
    this.state = state;
  }

  setHandHold(active, worldTarget) {
    this.handHoldActive = active;
    this.handTargetWorld = worldTarget;
  }

  setHugTargets(leftTarget, rightTarget) {
    this.hugHandTargets = { leftTarget, rightTarget };
  }

  update(dt, elapsed) {
    const lerp = (a, b, t) => a + (b - a) * Math.min(1, t);

    const isMoving = this.state === 'walk' || this.state === 'run';
    const isRunning = this.state === 'run';
    const isKneeling = this.state === 'kneel';
    const isHugging = this.state === 'hug' || this.state === 'kiss';
    const isKissing = this.state === 'kiss';

    this.moveBlend = lerp(this.moveBlend, isMoving ? 1 : 0, dt * 10);
    this.runBlend = lerp(this.runBlend, isRunning ? 1 : 0, dt * 8);
    this.kneelBlend = lerp(this.kneelBlend, isKneeling ? 1 : 0, dt * 3.8);
    this.hugBlend = lerp(this.hugBlend, isHugging ? 1 : 0, dt * 4);
    this.handHoldBlend = lerp(this.handHoldBlend, this.handHoldActive && !isKneeling && !isHugging ? 1 : 0, dt * 7);

    if (isMoving) {
      this.phase += dt * lerp(7.0, 11.2, this.runBlend);
    } else {
      this.phase = lerp(this.phase, Math.round(this.phase / Math.PI) * Math.PI, dt * 8);
    }

    const strideAmp = lerp(0.42, 0.72, this.runBlend) * this.moveBlend * (1 - this.kneelBlend) * (1 - this.hugBlend);
    const stride = Math.sin(this.phase) * strideAmp;
    const kneeL = Math.max(0, Math.sin(this.phase + 0.4)) * lerp(0.42, 0.9, this.runBlend) * this.moveBlend;
    const kneeR = Math.max(0, -Math.sin(this.phase + 0.4)) * lerp(0.42, 0.9, this.runBlend) * this.moveBlend;

    this.leftLeg.hip.rotation.x = lerp(lerp(stride, -1.35, this.kneelBlend), -0.14, this.hugBlend);
    this.leftLeg.knee.rotation.x = lerp(lerp(kneeL, 1.48, this.kneelBlend), 0.24, this.hugBlend);

    this.rightLeg.hip.rotation.x = lerp(lerp(-stride, 0.22, this.kneelBlend), -0.08, this.hugBlend);
    this.rightLeg.knee.rotation.x = lerp(lerp(kneeR, 1.32, this.kneelBlend), 0.18, this.hugBlend);

    const idleBreath = Math.sin(elapsed * 2.0) * 0.005;
    const walkBob = Math.abs(Math.sin(this.phase)) * lerp(0.022, 0.048, this.runBlend) * this.moveBlend;
    this.body.position.y = lerp(lerp(0.88 + idleBreath + walkBob, 0.49, this.kneelBlend), 0.84, this.hugBlend);
    this.body.rotation.x = lerp(lerp(0, 0.12, this.runBlend) * this.moveBlend, isKissing ? 0.14 : 0.09, this.hugBlend);

    const armSwing = stride * 0.8;
    const baseElbow = lerp(-0.14, -0.78, this.runBlend * this.moveBlend);

    // Default procedural arms
    this.leftArm.shoulder.rotation.set(
      lerp(armSwing, -0.25, this.kneelBlend),
      0,
      lerp(0.06, 0.08, this.kneelBlend)
    );
    this.leftArm.elbow.rotation.set(lerp(baseElbow, -0.42, this.kneelBlend), 0, 0);

    this.rightArm.shoulder.rotation.set(
      lerp(-armSwing, -1.22, this.kneelBlend),
      0,
      lerp(-0.06, -0.08, this.kneelBlend)
    );
    this.rightArm.elbow.rotation.set(lerp(baseElbow, -0.32, this.kneelBlend), 0, 0);

    // Finger curl
    const curl = 0.15 + this.handHoldBlend * 0.65;
    this.rightArm.handRig.fingers.forEach((f) => {
      f.rotation.x = -curl;
    });
    this.leftArm.handRig.fingers.forEach((f) => {
      f.rotation.x = -0.18;
    });

    // Analytical Two-Bone IK for Hand-Holding (Right hand reaches shared couple midpoint)
    if (this.handHoldBlend > 0.01 && this.handTargetWorld) {
      const backPole = new THREE.Vector3(0, -0.2, -1).applyQuaternion(this.root.quaternion);
      solveTwoBoneIK(
        this.rightArm.shoulder,
        this.rightArm.elbow,
        this.upperArmLen,
        this.lowerArmLen,
        this.handTargetWorld,
        backPole,
        this.handHoldBlend
      );
    }

    // Analytical Two-Bone IK for Hugging
    if (this.hugBlend > 0.01 && this.hugHandTargets) {
      const poleL = new THREE.Vector3(0.4, -0.3, 0.6).applyQuaternion(this.root.quaternion);
      const poleR = new THREE.Vector3(-0.4, -0.3, 0.6).applyQuaternion(this.root.quaternion);
      solveTwoBoneIK(
        this.leftArm.shoulder,
        this.leftArm.elbow,
        this.upperArmLen,
        this.lowerArmLen,
        this.hugHandTargets.leftTarget,
        poleL,
        this.hugBlend
      );
      solveTwoBoneIK(
        this.rightArm.shoulder,
        this.rightArm.elbow,
        this.upperArmLen,
        this.lowerArmLen,
        this.hugHandTargets.rightTarget,
        poleR,
        this.hugBlend
      );
    }

    const showBox = this.kneelBlend > 0.5 && this.hugBlend < 0.25;
    this.ringBox.visible = showBox;
    this.nameSprite.position.y = lerp(1.80, 1.38, this.kneelBlend);
    if (showBox) {
      this.diamond.rotation.y += dt * 2.4;
    }

    if (isHugging) {
      this.head.rotation.z = lerp(this.head.rotation.z, isKissing ? 0.11 : 0.08, dt * 5);
      this.head.rotation.x = lerp(this.head.rotation.x, isKissing ? 0.09 : 0.04, dt * 5);
      this.head.rotation.y = lerp(this.head.rotation.y, 0, dt * 5);
    } else if (isKneeling) {
      this.head.rotation.z = lerp(this.head.rotation.z, 0, dt * 5);
      this.head.rotation.x = lerp(this.head.rotation.x, -0.22, dt * 5);
      this.head.rotation.y = lerp(this.head.rotation.y, 0, dt * 5);
    } else {
      this.head.rotation.z = lerp(this.head.rotation.z, 0, dt * 5);
      if (!this.lookWorldPos) {
        this.head.rotation.y = lerp(this.head.rotation.y, 0, dt * 5);
        this.head.rotation.x = lerp(this.head.rotation.x, 0, dt * 5);
      }
    }

    this.updateBlinkAndGaze(dt, this.head, this.eyelids);
  }
}
