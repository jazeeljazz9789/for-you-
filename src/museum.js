import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { EXHIBITS, PEDESTALS } from './config.js';

function createPolishedConcreteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#b9b7b1';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete troweled tonal patches
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 24 + Math.random() * 64;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const bright = i % 2 === 0;
    g.addColorStop(0, bright ? 'rgba(208, 206, 200, 0.14)' : 'rgba(148, 146, 140, 0.14)');
    g.addColorStop(1, 'rgba(180, 178, 172, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mineral grain
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 0.8 + Math.random() * 1.8;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(230, 228, 222, 0.12)' : 'rgba(128, 126, 120, 0.12)';
    ctx.fillRect(x, y, s, s);
  }

  // Subtle architectural slab control joints
  ctx.strokeStyle = 'rgba(125, 122, 116, 0.24)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 512; i += 256) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 11);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallPlasterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f2f0eb';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(220,218,212,0.14)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactAOTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 126);
  grad.addColorStop(0, 'rgba(18, 18, 20, 0.36)');
  grad.addColorStop(0.6, 'rgba(18, 18, 20, 0.14)');
  grad.addColorStop(1, 'rgba(18, 18, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpotGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 86, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 244, 218, 0.52)');
  grad.addColorStop(0.55, 'rgba(255, 240, 212, 0.18)');
  grad.addColorStop(1, 'rgba(255, 240, 212, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaqueTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1d1c1e';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = '#f5f2eb';
  ctx.font = '600 28px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 66);

  ctx.fillStyle = '#bcb5ab';
  ctx.font = '400 18px Inter, system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function drawProposalScreenCanvas(canvas, { accepted = false, fromName = 'Your Forever', subtitle = '' }) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  const grad = ctx.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.65);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.7, '#f7f2ea');
  grad.addColorStop(1, '#ede4d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(40, 32, 36, 0.08)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const cx = w / 2;
  const catY = accepted ? h * 0.41 : h * 0.34;

  if (accepted) {
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const rx = cx + Math.cos(angle) * 215;
      const ry = catY + Math.sin(angle) * 165;
      const colors = ['#e14968', '#f28ca2', '#f7b267', '#e76f8e'];
      drawMiniHeart(ctx, rx, ry, i % 2 === 0 ? 18 : 13, colors[i % colors.length]);
    }
  }

  ctx.save();
  ctx.translate(cx, catY);
  ctx.fillStyle = '#fffaf7';
  ctx.strokeStyle = '#3b2d30';
  ctx.lineWidth = 6;

  ctx.beginPath();
  ctx.moveTo(-64, -36);
  ctx.lineTo(-76, -102);
  ctx.lineTo(-18, -66);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(64, -36);
  ctx.lineTo(76, -102);
  ctx.lineTo(18, -66);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8b9c6';
  ctx.beginPath();
  ctx.moveTo(-57, -45);
  ctx.lineTo(-66, -86);
  ctx.lineTo(-28, -63);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(57, -45);
  ctx.lineTo(66, -86);
  ctx.lineTo(28, -63);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fffaf7';
  ctx.beginPath();
  ctx.ellipse(0, 68, 56, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, -10, 82, 68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(246, 152, 170, 0.62)';
  ctx.beginPath();
  ctx.ellipse(-48, 2, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(48, 2, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2f2326';
  ctx.fillStyle = '#2f2326';
  ctx.lineWidth = 5;
  if (accepted) {
    [-32, 32].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, -12, 12, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    });
    ctx.fillStyle = '#f27d93';
    ctx.beginPath();
    ctx.moveTo(-9, 3);
    ctx.quadraticCurveTo(0, 22, 9, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    [-32, 32].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, -14, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 3, -17, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f2326';
    });
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-6, 5, 6, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, 5, 6, 0, Math.PI);
    ctx.stroke();
  }

  ctx.lineWidth = 3;
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 66, -12);
    ctx.lineTo(dir * 96, -18);
    ctx.moveTo(dir * 68, 2);
    ctx.lineTo(dir * 98, 4);
    ctx.stroke();
  });

  drawMiniHeart(ctx, 0, 62, 32, '#d83a5c');
  ctx.fillStyle = '#fffaf7';
  ctx.strokeStyle = '#3b2d30';
  ctx.lineWidth = 4.5;
  [-30, 30].forEach((px) => {
    ctx.beginPath();
    ctx.ellipse(px, 56, 15, 11, px < 0 ? 0.35 : -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();

  if (accepted) {
    ctx.fillStyle = '#1f191b';
    ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('forever starts now ❤️', cx, h * 0.72);

    ctx.fillStyle = '#6f6569';
    ctx.font = '500 30px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(fromName, cx, h * 0.81);
  } else {
    ctx.fillStyle = '#1f191b';
    ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Will You Marry Me? 🥺❤️', cx, h * 0.62);

    if (subtitle) {
      ctx.fillStyle = '#776d71';
      ctx.font = '500 28px Inter, system-ui, sans-serif';
      ctx.fillText(subtitle, cx, h * 0.69);
    }

    const btnY = h * 0.79;
    ctx.fillStyle = '#bf2c55';
    ctx.beginPath();
    ctx.roundRect(cx - 215, btnY - 34, 195, 68, 34);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    ctx.fillText('YES', cx - 117, btnY + 10);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d5cec6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx + 20, btnY - 34, 195, 68, 34);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3d3537';
    ctx.fillText('NO', cx + 117, btnY + 10);
  }
}

function drawMiniHeart(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.9, -size * 0.3, -size * 0.65, -size * 0.95, 0, -size * 0.45);
  ctx.bezierCurveTo(size * 0.65, -size * 0.95, size * 0.9, -size * 0.3, 0, size * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function loadCroppedTexture(file, crop) {
  const placeholder = new THREE.DataTexture(new Uint8Array([228, 224, 218, 255]), 1, 1);
  placeholder.colorSpace = THREE.SRGBColorSpace;
  placeholder.needsUpdate = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = `/images/${encodeURIComponent(file)}`;

  return new Promise((resolve) => {
    img.onload = () => {
      const topFrac = crop?.top || 0;
      const bottomFrac = crop?.bottom || 0;
      const sx = 0;
      const sy = Math.round(img.naturalHeight * topFrac);
      const sw = img.naturalWidth;
      const sh = Math.max(1, Math.round(img.naturalHeight * (1 - topFrac - bottomFrac)));

      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(sw, sh));
      const cw = Math.max(1, Math.round(sw * scale));
      const ch = Math.max(1, Math.round(sh * scale));

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = () => resolve(placeholder);
  });
}

function createHeartMesh(color) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.25);
  shape.bezierCurveTo(0, 0.25, -0.05, 0, -0.25, 0);
  shape.bezierCurveTo(-0.55, 0, -0.55, 0.35, -0.55, 0.35);
  shape.bezierCurveTo(-0.55, 0.55, -0.35, 0.77, 0, 0.95);
  shape.bezierCurveTo(0.35, 0.77, 0.55, 0.55, 0.55, 0.35);
  shape.bezierCurveTo(0.55, 0.35, 0.55, 0, 0.25, 0);
  shape.bezierCurveTo(0.1, 0, 0, 0.25, 0, 0.25);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.22,
    roughness: 0.45,
    transparent: true,
    opacity: 0.9,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = Math.PI;
  return mesh;
}

export class MuseumScene {
  constructor(scene, fromName) {
    this.scene = scene;
    this.fromName = fromName;
    this.colliders = [];
    this.cameraOccluders = [];
    this.interactables = [];
    this.exhibitVisuals = new Map();
    this.highlightedExhibitId = null;
    this.ambientMotes = [];
    this.hearts = [];
    this.heartsActive = false;
    this.heartSpawnTimer = 0;
    this.aoTex = createContactAOTexture();

    this.buildLighting();
    this.buildFloor();
    this.buildCeiling();
    this.buildWallsAndPillars();
    this.buildExhibits();
    this.buildPedestals();
    this.buildProposalSanctuary();
    this.buildSanctuaryMotes();
  }

  addContactAO(x, z, w, d) {
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: this.aoTex, transparent: true, depthWrite: false })
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.set(x, 0.008, z);
    this.scene.add(ao);
  }

  addSolidBox(w, h, d, x, y, z, mat, { occludeCamera = true, addCollider = true, shadow = true, ao = false } = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    if (shadow) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    this.scene.add(mesh);

    if (ao) {
      this.addContactAO(x, z, w + 0.55, d + 0.55);
    }
    if (occludeCamera) {
      this.cameraOccluders.push(mesh);
    }
    if (addCollider) {
      this.colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
    return mesh;
  }

  buildLighting() {
    // Global architectural bounce + warm ceiling illumination + soft directional shadows
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x9c9a94, 1.35);
    this.scene.add(hemi);

    const keyDir = new THREE.DirectionalLight(0xfff5e4, 1.05);
    keyDir.position.set(5, 12, -5);
    keyDir.castShadow = true;
    keyDir.shadow.mapSize.set(2048, 2048);
    keyDir.shadow.camera.near = 1;
    keyDir.shadow.camera.far = 44;
    keyDir.shadow.camera.left = -13;
    keyDir.shadow.camera.right = 13;
    keyDir.shadow.camera.top = 24;
    keyDir.shadow.camera.bottom = -24;
    keyDir.shadow.bias = -0.0004;
    keyDir.shadow.radius = 3.5;
    this.scene.add(keyDir);

    const bounceDir = new THREE.DirectionalLight(0xf6f3ee, 0.55);
    bounceDir.position.set(-6, 4.5, 6);
    this.scene.add(bounceDir);

    // Subtle warm ceiling bounce so exposed black industrial trusses show crisp 3D depth
    const ceilingBounce = new THREE.DirectionalLight(0xd9d4ca, 0.35);
    ceilingBounce.position.set(0, -1, 0);
    this.scene.add(ceilingBounce);

    const sanctuaryWarm = new THREE.PointLight(0xfff0d6, 2.2, 16, 1.2);
    sanctuaryWarm.position.set(0, 3.8, -25.6);
    this.scene.add(sanctuaryWarm);
  }

  buildFloor() {
    // Real planar reflector underneath semi-translucent grey polished concrete
    const reflector = new Reflector(new THREE.PlaneGeometry(18.6, 35.2), {
      clipBias: 0.003,
      textureWidth: 1024,
      textureHeight: 1024,
      color: 0x6c6b68,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(0, 0.0, -13.0);
    this.scene.add(reflector);

    const concreteMat = new THREE.MeshPhysicalMaterial({
      map: createPolishedConcreteTexture(),
      roughness: 0.32,
      metalness: 0.04,
      clearcoat: 0.42,
      clearcoatRoughness: 0.34,
      transparent: true,
      opacity: 0.82,
    });
    const concreteTop = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 35.2), concreteMat);
    concreteTop.rotation.x = -Math.PI / 2;
    concreteTop.position.set(0, 0.004, -13.0);
    concreteTop.receiveShadow = true;
    this.scene.add(concreteTop);
  }

  buildCeiling() {
    // Multi-layered black industrial ceiling with recessed coffers, structural girders, and warm spotlights
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.88, metalness: 0.15 });
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x222429, roughness: 0.56, metalness: 0.42 });
    const purlinMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.65, metalness: 0.32 });
    const canMat = new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.45, metalness: 0.5 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfff2d6,
      transparent: true,
      opacity: 0.032,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Upper recessed dark industrial deck
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 35.2), deckMat);
    deck.rotation.x = Math.PI / 2;
    deck.position.set(0, 4.95, -13.0);
    this.scene.add(deck);

    // Primary structural I-beam girders (Z-crossing)
    for (let z = 3.2; z >= -29.2; z -= 2.4) {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.28, 0.16), beamMat);
      girder.position.set(0, 4.66, z);
      this.scene.add(girder);

      const flange = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.05, 0.26), beamMat);
      flange.position.set(0, 4.52, z);
      this.scene.add(flange);
    }

    // Secondary exposed structural beams (X-crossing, creating deep recessed coffers)
    for (let x = -7.2; x <= 7.2; x += 2.4) {
      const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 34.4), purlinMat);
      purlin.position.set(x, 4.74, -13.0);
      this.scene.add(purlin);
    }

    // Warm-white recessed & track spotlights distributed across the ceiling grid
    for (let z = -1.2; z >= -27.8; z -= 4.4) {
      for (let x = -6.0; x <= 6.0; x += 4.0) {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.22, 12), canMat);
        can.position.set(x, 4.44, z);
        this.scene.add(can);

        const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), bulbMat);
        bulb.rotation.x = Math.PI / 2;
        bulb.position.set(x, 4.328, z);
        this.scene.add(bulb);

        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.6, 16, 1, true), coneMat);
        cone.position.set(x, 3.05, z);
        this.scene.add(cone);
      }
    }
  }

  buildWallsAndPillars() {
    const whiteWallMat = new THREE.MeshStandardMaterial({
      map: createWallPlasterTexture(),
      color: 0xf4f2ed,
      roughness: 0.88,
      metalness: 0.02,
    });
    const darkCharcoalMat = new THREE.MeshStandardMaterial({
      color: 0x222327,
      roughness: 0.68,
      metalness: 0.14,
    });
    const revealMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.8 });

    // Large White Perimeter Exhibition Walls (Height 4.95m matching recessed ceiling)
    this.addSolidBox(0.45, 5.0, 35.4, -9.05, 2.5, -13.0, whiteWallMat);
    this.addSolidBox(0.45, 5.0, 35.4, 9.05, 2.5, -13.0, whiteWallMat);
    this.addSolidBox(18.5, 5.0, 0.45, 0, 2.5, 4.35, whiteWallMat);
    this.addSolidBox(18.5, 5.0, 0.45, 0, 2.5, -30.25, whiteWallMat);

    // Subtle dark architectural shadow-gap base reveal along side walls
    [-8.81, 8.81].forEach((bx) => {
      const reveal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 34.4), revealMat);
      reveal.position.set(bx, 0.035, -13.0);
      this.scene.add(reveal);
    });

    // Intersecting Gallery Partition Walls at varied depths
    this.addSolidBox(3.5, 4.5, 0.38, -4.3, 2.25, -5.45, whiteWallMat, { ao: true });
    this.addSolidBox(3.5, 4.5, 0.38, 4.3, 2.25, -5.45, whiteWallMat, { ao: true });

    // Side exhibition bay returns (adds layered wall depth)
    this.addSolidBox(0.42, 4.5, 2.6, -6.9, 2.25, -17.65, whiteWallMat, { ao: true });
    this.addSolidBox(0.42, 4.5, 2.6, 6.9, 2.25, -17.65, whiteWallMat, { ao: true });

    // Large Dark Charcoal Architectural Pillars
    [
      [-5.6, -1.2],
      [5.6, -1.2],
      [-5.6, -10.8],
      [5.6, -10.8],
      [-5.6, -18.2],
      [5.6, -18.2],
    ].forEach(([px, pz]) => {
      this.addSolidBox(0.72, 4.8, 0.72, px, 2.4, pz, darkCharcoalMat, { ao: true });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.8), revealMat);
      plinth.position.set(px, 0.04, pz);
      this.scene.add(plinth);
    });

    // Central Dark Charcoal Feature Monolith with minimal white base platform
    this.addSolidBox(3.85, 4.1, 1.25, 0, 2.05, -12.0, darkCharcoalMat, { ao: true });
    this.addSolidBox(4.2, 0.24, 1.65, 0, 0.12, -12.0, whiteWallMat);

    // North Archway Partition separating Main Museum from Proposal Sanctuary
    this.addSolidBox(6.6, 4.95, 0.52, -5.6, 2.475, -20.4, whiteWallMat, { ao: true });
    this.addSolidBox(6.6, 4.95, 0.52, 5.6, 2.475, -20.4, whiteWallMat, { ao: true });
    this.addSolidBox(4.8, 1.35, 0.58, 0, 4.25, -20.4, darkCharcoalMat, { addCollider: false, occludeCamera: true });

    const archSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.52),
      new THREE.MeshBasicMaterial({ map: createPlaqueTexture('Our Next Chapter', 'Step inside when ready') })
    );
    archSign.position.set(0, 3.85, -20.09);
    this.scene.add(archSign);
  }

  buildExhibits() {
    const matBoardMat = new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.9 });
    const glowTex = createSpotGlowTexture();

    EXHIBITS.forEach((exhibit) => {
      const group = new THREE.Group();
      const baseHeight = exhibit.featured ? 1.72 : 1.48;
      const imgH = baseHeight * (exhibit.scale || 1.0);
      const imgW = imgH * exhibit.aspect;

      const matPad = exhibit.featured ? 0.14 : 0.11;
      const frameBorder = 0.028;

      const glowMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(imgW + 1.3, imgH + 1.55),
        glowMat
      );
      glow.position.set(0, 0.18, 0.002);
      group.add(glow);

      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x1c1d21,
        roughness: 0.28,
        metalness: 0.78,
        emissive: 0xd9738c,
        emissiveIntensity: 0,
      });
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(imgW + matPad * 2 + frameBorder * 2, imgH + matPad * 2 + frameBorder * 2, 0.065),
        frameMat
      );
      frame.position.z = 0.0325;
      frame.castShadow = true;
      group.add(frame);

      const matBoard = new THREE.Mesh(
        new THREE.BoxGeometry(imgW + matPad * 2, imgH + matPad * 2, 0.045),
        matBoardMat
      );
      matBoard.position.z = 0.048;
      group.add(matBoard);

      const photoMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.02 });
      const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(imgW, imgH), photoMat);
      photoPlane.position.z = 0.072;
      group.add(photoPlane);

      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, 0.22),
        new THREE.MeshBasicMaterial({ map: createPlaqueTexture(exhibit.title, `${exhibit.date} · Press E`) })
      );
      plaque.position.set(0, -(imgH / 2 + matPad + 0.22), 0.006);
      group.add(plaque);

      loadCroppedTexture(exhibit.file, exhibit.crop).then((tex) => {
        photoMat.map = tex;
        photoMat.needsUpdate = true;
      });

      group.position.set(exhibit.pos[0], exhibit.pos[1], exhibit.pos[2]);
      group.rotation.y = exhibit.rotY;
      this.scene.add(group);
      this.exhibitVisuals.set(exhibit.id, { frameMat, glowMat, worldPos: new THREE.Vector3(...exhibit.pos) });

      const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), exhibit.rotY);
      const anchor = new THREE.Vector3(...exhibit.pos).addScaledVector(normal, 1.45);
      anchor.y = 0;

      this.interactables.push({
        type: 'exhibit',
        id: exhibit.id,
        pos: anchor,
        worldPos: new THREE.Vector3(...exhibit.pos),
        radius: 2.5,
        label: `Inspect "${exhibit.title}"`,
        data: exhibit,
      });
    });
  }

  setHighlightedExhibit(id) {
    this.highlightedExhibitId = id;
  }

  buildSanctuaryMotes() {
    const moteGeo = new THREE.SphereGeometry(0.022, 8, 8);
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffe4c4 : 0xffc2d1,
        transparent: true,
        opacity: 0.25 + Math.random() * 0.25,
      });
      const mote = new THREE.Mesh(moteGeo, mat);
      mote.position.set(
        (Math.random() - 0.5) * 9.0,
        0.5 + Math.random() * 3.2,
        -22.0 - Math.random() * 7.2
      );
      mote.userData = {
        baseY: mote.position.y,
        speed: 0.5 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
      };
      this.scene.add(mote);
      this.ambientMotes.push(mote);
    }
  }

  buildPedestals() {
    // Minimal white rectangular display platforms of varied heights and dimensions (no unrelated crystals!)
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0xf3f1ec,
      roughness: 0.58,
      metalness: 0.04,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.05,
    });

    PEDESTALS.forEach((ped) => {
      const [x, , z] = ped.pos;
      const [w, h, d] = ped.size;

      this.addSolidBox(w, h, d, x, h / 2, z, pedMat, { occludeCamera: false, ao: true });

      // Crisp architectural top cap bevel
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.03, d + 0.02), capMat);
      cap.position.set(x, h + 0.015, z);
      cap.castShadow = true;
      cap.receiveShadow = true;
      this.scene.add(cap);

      // Clean museum placard mounted on top of the rectangular display platform
      const plaqueCard = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(w * 0.65, 0.44), 0.03, 0.24),
        new THREE.MeshBasicMaterial({ map: createPlaqueTexture(ped.title, 'Press E to read') })
      );
      plaqueCard.position.set(x, h + 0.045, z);
      plaqueCard.rotation.x = 0.28;
      this.scene.add(plaqueCard);

      this.interactables.push({
        type: 'pedestal',
        id: ped.id,
        pos: new THREE.Vector3(x, 0, z),
        radius: 2.0,
        label: `Read "${ped.title}"`,
        data: ped,
      });
    });
  }

  buildProposalSanctuary() {
    const benchMat = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.62 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x222327, roughness: 0.65 });
    this.addSolidBox(2.2, 0.09, 0.52, -2.5, 0.43, -24.2, benchMat, { occludeCamera: false, ao: true });
    this.addSolidBox(0.1, 0.39, 0.42, -3.35, 0.195, -24.2, legMat, { addCollider: false, occludeCamera: false });
    this.addSolidBox(0.1, 0.39, 0.42, -1.65, 0.195, -24.2, legMat, { addCollider: false, occludeCamera: false });

    const zoneRing = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.66, 40),
      new THREE.MeshBasicMaterial({ color: 0xbf2c55, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
    );
    zoneRing.rotation.x = -Math.PI / 2;
    zoneRing.position.set(0, 0.014, -25.8);
    this.scene.add(zoneRing);

    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.width = 1280;
    this.screenCanvas.height = 740;
    drawProposalScreenCanvas(this.screenCanvas, {
      accepted: false,
      fromName: this.fromName,
      subtitle: '',
    });

    this.screenTex = new THREE.CanvasTexture(this.screenCanvas);
    this.screenTex.colorSpace = THREE.SRGBColorSpace;
    this.screenTex.anisotropy = 4;

    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(4.75, 2.78, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x202124, roughness: 0.4, metalness: 0.4 })
    );
    bezel.position.set(0, 2.1, -29.92);
    this.scene.add(bezel);

    this.screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 2.58),
      new THREE.MeshBasicMaterial({ map: this.screenTex })
    );
    this.screenMesh.position.set(0, 2.1, -29.84);
    this.scene.add(this.screenMesh);

    this.interactables.push({
      type: 'proposal',
      id: 'proposal-zone',
      pos: new THREE.Vector3(0, 0, -25.8),
      radius: 2.75,
      label: `Talk to ${this.fromName}`,
      data: {},
    });
  }

  updateProposalScreen({ accepted, subtitle }) {
    drawProposalScreenCanvas(this.screenCanvas, {
      accepted,
      fromName: this.fromName,
      subtitle,
    });
    this.screenTex.needsUpdate = true;
  }

  triggerHeartBurst(count = 36) {
    this.heartsActive = true;
    const palette = [0xe84369, 0xf27994, 0xd82b52, 0xff9eb3, 0xf7b267];
    for (let i = 0; i < count; i++) {
      const heart = createHeartMesh(palette[i % palette.length]);
      const scale = 0.08 + Math.random() * 0.13;
      heart.scale.setScalar(scale);
      heart.position.set(
        (Math.random() - 0.5) * 5.2,
        0.3 + Math.random() * 1.4,
        -26.2 + (Math.random() - 0.5) * 3.4
      );
      heart.userData = {
        vy: 0.45 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.28,
        rotSpeed: (Math.random() - 0.5) * 2.2,
        life: 0,
        maxLife: 4.5 + Math.random() * 3.0,
      };
      this.scene.add(heart);
      this.hearts.push(heart);
    }
  }

  update(dt, elapsed = 0) {
    // Subtle highlight pulse on nearby framed memory
    for (const [id, vis] of this.exhibitVisuals.entries()) {
      const active = id === this.highlightedExhibitId;
      vis.frameMat.emissiveIntensity += ((active ? 0.35 : 0) - vis.frameMat.emissiveIntensity) * Math.min(1, dt * 8);
      vis.glowMat.opacity += ((active ? 1.0 : 0.72) - vis.glowMat.opacity) * Math.min(1, dt * 8);
    }

    // Gentle ambient particles inside Proposal Sanctuary
    for (const m of this.ambientMotes) {
      const u = m.userData;
      m.position.y = u.baseY + Math.sin(elapsed * u.speed + u.phase) * 0.22;
      m.position.x += Math.cos(elapsed * 0.4 + u.phase) * 0.0012;
    }

    if (this.heartsActive) {
      this.heartSpawnTimer += dt;
      if (this.heartSpawnTimer > 0.28 && this.hearts.length < 56) {
        this.heartSpawnTimer = 0;
        this.triggerHeartBurst(2);
      }
    }

    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      const u = h.userData;
      u.life += dt;
      h.position.y += u.vy * dt;
      h.position.x += Math.sin(u.life * 2.4 + i) * 0.12 * dt + u.vx * dt;
      h.rotation.y += u.rotSpeed * dt;

      if (u.life > u.maxLife - 1.0) {
        h.material.opacity = Math.max(0, (u.maxLife - u.life) * 0.9);
      }
      if (u.life >= u.maxLife) {
        this.scene.remove(h);
        h.geometry.dispose();
        h.material.dispose();
        this.hearts.splice(i, 1);
      }
    }
  }
}
