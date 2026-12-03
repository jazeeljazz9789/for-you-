import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getNames } from './config.js';
import { MuseumAudio } from './audio.js';
import { FemalePlayerAvatar, MalePartnerAvatar } from './avatars.js';
import { tryLoadGLTFCharacter } from './characterSystem.js';
import { MuseumScene } from './museum.js';

const { from: fromName } = getNames();
const audio = new MuseumAudio();

const canvas = document.getElementById('museum-canvas');
const zoneLabel = document.getElementById('zone-label');
const progressLabel = document.getElementById('progress-label');
const soundBtn = document.getElementById('sound-btn');
const soundText = document.getElementById('sound-text');
const fullscreenBtn = document.getElementById('fullscreen-btn');

const interactPrompt = document.getElementById('interact-prompt');
const interactBtn = document.getElementById('interact-btn');
const interactLabel = document.getElementById('interact-label');
const finalBanner = document.getElementById('final-banner');
const continueExploreBtn = document.getElementById('continue-explore-btn');

// Mobile controls
const joystickZone = document.getElementById('joystick-zone');
const joystickKnob = document.getElementById('joystick-knob');
const mobileRunBtn = document.getElementById('mobile-run-btn');
const mobileInteractBtn = document.getElementById('mobile-interact-btn');

// Dialogs
const inspectDialog = document.getElementById('inspect-dialog');
const closeInspectBtn = document.getElementById('close-inspect-btn');
const inspectImg = document.getElementById('inspect-img');
const inspectWing = document.getElementById('inspect-wing');
const inspectTitle = document.getElementById('inspect-title');
const inspectDesc = document.getElementById('inspect-desc');

const noteDialog = document.getElementById('note-dialog');
const closeNoteBtn = document.getElementById('close-note-btn');
const noteSymbol = document.getElementById('note-symbol');
const noteTitle = document.getElementById('note-title');
const noteBody = document.getElementById('note-body');

const proposalDialog = document.getElementById('proposal-dialog');
const closeProposalBtn = document.getElementById('close-proposal-btn');
const proposalTitle = document.getElementById('proposal-title');
const proposalSubtitle = document.getElementById('proposal-subtitle');
const proposalSignature = document.getElementById('proposal-signature');
const proposalButtons = document.getElementById('proposal-buttons');
const yesBtn = document.getElementById('yes-btn');
const noBtn = document.getElementById('no-btn');
const catEyesAsk = document.getElementById('cat-eyes-ask');
const catEyesHappy = document.getElementById('cat-eyes-happy');
const catSparkles = document.getElementById('cat-sparkles');

// Modern Web Guidance light-dismiss fallback & clean close state
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });
}

// --- Three.js Setup ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc7c6c2);

// Physically based global illumination & reflection environment
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.58;

// Wide-angle architectural perspective + human eye-level framing
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 80);

const museum = new MuseumScene(scene, fromName);

// Synchronized Couple Entering & Exploring Together Holding Hands (Fallback active until GLB models load)
let player = new FemalePlayerAvatar();
player.root.position.set(0.28, 0, 2.2);
player.root.rotation.y = Math.PI;
scene.add(player.root);

let partner = new MalePartnerAvatar(fromName);
partner.root.position.set(-0.24, 0, 2.2);
partner.root.rotation.y = Math.PI;
scene.add(partner.root);

// Attempt to load replacement realistic GLB character models from /models/female.glb and /models/male.glb
Promise.all([
  tryLoadGLTFCharacter('/models/female.glb', { targetHeight: 1.63, isMale: false }),
  tryLoadGLTFCharacter('/models/male.glb', { targetHeight: 1.75, isMale: true, nameBadge: partner.nameSprite }),
]).then(([loadedFemale, loadedMale]) => {
  if (loadedFemale) {
    loadedFemale.root.position.copy(player.root.position);
    loadedFemale.root.rotation.copy(player.root.rotation);
    scene.remove(player.root);
    player = loadedFemale;
    scene.add(player.root);
  }
  if (loadedMale) {
    loadedMale.root.position.copy(partner.root.position);
    loadedMale.root.rotation.copy(partner.root.rotation);
    scene.remove(partner.root);
    partner = loadedMale;
    scene.add(partner.root);
  }
});

// Game State
const state = {
  musicStarted: false,
  camYaw: 0,
  camPitch: 0.03,
  camDist: 4.3,
  mobileRun: false,
  joyX: 0,
  joyY: 0,
  activeTarget: null,
  viewedExhibits: new Set(),
  viewedNotes: new Set(),
  proposalPhase: 'explore', // 'explore' | 'staging' | 'kneeling' | 'standing' | 'hugging' | 'kissing' | 'after_kiss'
  phaseTimer: 0,
  proposalAccepted: false,
  noClicks: 0,
};

const NO_SUBTITLES = [
  'are you sure? 👀',
  'think again ❤️',
  'pretty please 🥺',
  'pretty please 🥺',
];

function startAudioOnce() {
  if (!state.musicStarted) {
    state.musicStarted = true;
    audio.startMusic();
  }
}

soundBtn.addEventListener('click', () => {
  startAudioOnce();
  const muted = audio.toggleMute();
  soundText.textContent = muted ? 'Muted' : 'Music';
});

fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

function updateProgressUI() {
  progressLabel.textContent = `Memories ${state.viewedExhibits.size}/12 · Notes ${state.viewedNotes.size}/4`;
}

function anyDialogOpen() {
  return inspectDialog.open || noteDialog.open || proposalDialog.open;
}

// --- Interaction Handler (E key / Button) ---
function triggerInteraction() {
  if (anyDialogOpen() || !state.activeTarget || state.proposalPhase !== 'explore') return;
  startAudioOnce();
  audio.playPop();
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock?.();
  }

  const target = state.activeTarget;
  if (target.type === 'exhibit') {
    const ex = target.data;
    state.viewedExhibits.add(ex.id);
    updateProgressUI();
    inspectImg.src = `/images/${encodeURIComponent(ex.file)}`;
    inspectImg.alt = ex.title;
    inspectWing.textContent = ex.wing;
    inspectTitle.textContent = ex.title;
    inspectDesc.textContent = ex.description;
    inspectDialog.showModal();
  } else if (target.type === 'pedestal') {
    const ped = target.data;
    state.viewedNotes.add(ped.id);
    updateProgressUI();
    noteSymbol.textContent = ped.symbol;
    noteTitle.textContent = ped.title;
    noteBody.textContent = ped.message;
    noteDialog.showModal();
  } else if (target.type === 'proposal') {
    // Stage 6: Begin staged proposal sequence (release hands -> step in front -> kneel -> show question)
    state.proposalPhase = 'staging';
    state.phaseTimer = 0;
    interactPrompt.hidden = true;
    mobileInteractBtn.disabled = true;
  }
}

interactBtn.addEventListener('click', triggerInteraction);
mobileInteractBtn.addEventListener('click', triggerInteraction);
closeInspectBtn.addEventListener('click', () => inspectDialog.close());
closeNoteBtn.addEventListener('click', () => noteDialog.close());
closeProposalBtn.addEventListener('click', () => {
  proposalDialog.close();
  if (!state.proposalAccepted) {
    state.proposalPhase = 'explore';
    partner.setState('idle');
  }
});

// Stage 7: YES / NO Interactions
noBtn.addEventListener('click', () => {
  audio.playPop();
  state.noClicks += 1;
  const msg = NO_SUBTITLES[Math.min(state.noClicks - 1, NO_SUBTITLES.length - 1)];
  proposalSubtitle.textContent = msg;

  const step = Math.min(state.noClicks, 4);
  const yesSizes = [
    { font: '1.45rem', px: '3.2rem', py: '0.88rem', minW: '12rem', flex: '1 1 auto' },
    { font: '2.05rem', px: '4rem', py: '1.0rem', minW: '16rem', flex: '1 1 auto' },
    { font: '2.7rem', px: '4.5rem', py: '1.15rem', minW: '20rem', flex: '1 1 auto' },
    { font: '3.1rem', px: '5rem', py: '1.25rem', minW: '24rem', flex: '1 1 auto' },
  ][step - 1];

  yesBtn.style.setProperty('--yes-font', yesSizes.font);
  yesBtn.style.setProperty('--yes-px', yesSizes.px);
  yesBtn.style.setProperty('--yes-py', yesSizes.py);
  yesBtn.style.setProperty('--yes-min-w', yesSizes.minW);
  yesBtn.style.setProperty('--yes-flex', yesSizes.flex);

  const noFont = Math.max(0.58, 0.98 - step * 0.1);
  const noPx = Math.max(0.65, 2.1 - step * 0.36);
  const noPy = Math.max(0.28, 0.72 - step * 0.11);
  const noMinW = Math.max(2.6, 7 - step * 1.1);
  noBtn.style.setProperty('--no-font', `${noFont}rem`);
  noBtn.style.setProperty('--no-px', `${noPx}rem`);
  noBtn.style.setProperty('--no-py', `${noPy}rem`);
  noBtn.style.setProperty('--no-min-w', `${noMinW}rem`);

  museum.updateProposalScreen({ accepted: false, subtitle: msg });
});

yesBtn.addEventListener('click', () => {
  if (state.proposalAccepted) return;
  state.proposalAccepted = true;
  audio.playCelebration();

  // Expand YES button smoothly on click before transitioning
  yesBtn.style.setProperty('--yes-font', '2.4rem');
  yesBtn.style.setProperty('--yes-px', '4.8rem');

  catEyesAsk.setAttribute('hidden', '');
  catEyesHappy.removeAttribute('hidden');
  catSparkles.removeAttribute('hidden');

  museum.updateProposalScreen({ accepted: true, subtitle: '' });
  museum.triggerHeartBurst(44);

  window.setTimeout(() => {
    proposalTitle.textContent = 'Forever Starts Now ❤️';
    proposalSubtitle.hidden = true;
    proposalSignature.textContent = fromName;
    proposalSignature.hidden = false;
    proposalButtons.hidden = true;
  }, 400);

  window.setTimeout(() => {
    if (proposalDialog.open) proposalDialog.close();
    beginAcceptanceSequence();
  }, 1800);
});

if (continueExploreBtn) {
  continueExploreBtn.addEventListener('click', () => {
    finalBanner.hidden = true;
    state.proposalPhase = 'explore';
    state.phaseTimer = 0;
  });
}

proposalDialog.addEventListener('close', () => {
  if (state.proposalAccepted && state.proposalPhase === 'kneeling') {
    beginAcceptanceSequence();
  }
});

function beginAcceptanceSequence() {
  state.proposalPhase = 'standing';
  state.phaseTimer = 0;
  interactPrompt.hidden = true;
  audio.playKissSwell();
  museum.triggerHeartBurst(40);
}

// --- Desktop Keyboard Input ---
const keys = new Set();
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'e') {
    triggerInteraction();
    return;
  }
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
    startAudioOnce();
    keys.add(k);
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
});

// --- Mouse & Touch Camera Rotation ---
let draggingCam = false;
let camTouchId = null;
let lastPointer = { x: 0, y: 0 };

canvas.addEventListener('pointerdown', (e) => {
  startAudioOnce();
  if (anyDialogOpen()) return;

  if (e.pointerType === 'mouse') {
    draggingCam = true;
    lastPointer = { x: e.clientX, y: e.clientY };
  } else {
    camTouchId = e.pointerId;
    lastPointer = { x: e.clientX, y: e.clientY };
  }
});

let downAt = { x: 0, y: 0 };
canvas.addEventListener('mousedown', (e) => {
  downAt = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('mouseup', (e) => {
  if (anyDialogOpen()) return;
  if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 4 && document.pointerLockElement !== canvas) {
    canvas.requestPointerLock?.();
  }
});

window.addEventListener('pointermove', (e) => {
  if (anyDialogOpen()) return;
  if (document.pointerLockElement === canvas) {
    state.camYaw -= e.movementX * 0.0032;
    state.camPitch = THREE.MathUtils.clamp(state.camPitch + e.movementY * 0.0026, -0.05, 0.72);
    return;
  }
  if (draggingCam && e.pointerType === 'mouse') {
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };
    state.camYaw -= dx * 0.0055;
    state.camPitch = THREE.MathUtils.clamp(state.camPitch + dy * 0.004, -0.05, 0.72);
  } else if (e.pointerId === camTouchId) {
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };
    state.camYaw -= dx * 0.0065;
    state.camPitch = THREE.MathUtils.clamp(state.camPitch + dy * 0.0045, -0.05, 0.72);
  }
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') draggingCam = false;
  if (e.pointerId === camTouchId) camTouchId = null;
});

canvas.addEventListener(
  'wheel',
  (e) => {
    if (anyDialogOpen()) return;
    e.preventDefault();
    state.camDist = THREE.MathUtils.clamp(state.camDist + e.deltaY * 0.0025, 2.0, 6.8);
  },
  { passive: false }
);

// --- Mobile Virtual Joystick & Run Button ---
let joyTouchId = null;
const maxJoyRadius = 38;

function updateJoystick(clientX, clientY) {
  const rect = joystickZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const len = Math.hypot(dx, dy);
  if (len > maxJoyRadius) {
    dx = (dx / len) * maxJoyRadius;
    dy = (dy / len) * maxJoyRadius;
  }
  joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  state.joyX = dx / maxJoyRadius;
  state.joyY = -dy / maxJoyRadius;
}

joystickZone.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  startAudioOnce();
  document.documentElement.classList.add('is-touch-device');
  joyTouchId = e.pointerId;
  joystickZone.setPointerCapture?.(e.pointerId);
  updateJoystick(e.clientX, e.clientY);
});

joystickZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyTouchId) return;
  updateJoystick(e.clientX, e.clientY);
});

const resetJoystick = (e) => {
  if (e.pointerId !== joyTouchId) return;
  joyTouchId = null;
  state.joyX = 0;
  state.joyY = 0;
  joystickKnob.style.transform = 'translate(-50%, -50%)';
};
joystickZone.addEventListener('pointerup', resetJoystick);
joystickZone.addEventListener('pointercancel', resetJoystick);

mobileRunBtn.addEventListener('click', () => {
  state.mobileRun = !state.mobileRun;
  mobileRunBtn.setAttribute('aria-pressed', String(state.mobileRun));
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});

// --- Physics & Collision Helpers ---
function resolveCollisions(pos, radius = 0.4) {
  for (const box of museum.colliders) {
    const closestX = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
    const closestZ = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        pos.x += (dx / dist) * overlap;
        pos.z += (dz / dist) * overlap;
      } else {
        const dL = Math.abs(pos.x - box.minX);
        const dR = Math.abs(box.maxX - pos.x);
        const dB = Math.abs(pos.z - box.minZ);
        const dF = Math.abs(box.maxZ - pos.z);
        const min = Math.min(dL, dR, dB, dF);
        if (min === dL) pos.x = box.minX - radius;
        else if (min === dR) pos.x = box.maxX + radius;
        else if (min === dB) pos.z = box.minZ - radius;
        else pos.z = box.maxZ + radius;
      }
    }
  }
}

function shortestAngleLerp(current, target, alpha) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, alpha);
}

function updateZoneLabel(pos) {
  if (pos.z < -20.5) zoneLabel.textContent = 'North Sanctuary · Proposal Exhibition';
  else if (pos.x < -3.0 && pos.z < -5.5) zoneLabel.textContent = 'West Wing · Early Chapters';
  else if (pos.x > 3.0 && pos.z < -5.5) zoneLabel.textContent = 'East Wing · Moments & Grace';
  else if (pos.z < -5.5) zoneLabel.textContent = 'Central Hall · Our Story';
  else zoneLabel.textContent = 'Main Atrium';
}

function updateProximityInteractable(pos) {
  if (state.proposalPhase !== 'explore') {
    interactPrompt.hidden = true;
    mobileInteractBtn.disabled = true;
    museum.setHighlightedExhibit(null);
    return;
  }

  let closest = null;
  let bestDist = Infinity;

  for (const item of museum.interactables) {
    if (item.type === 'proposal' && state.proposalAccepted) continue;
    const d = pos.distanceTo(item.pos);
    if (d <= item.radius && d < bestDist) {
      bestDist = d;
      closest = item;
    }
  }

  state.activeTarget = closest;
  museum.setHighlightedExhibit(closest?.type === 'exhibit' ? closest.id : null);

  if (closest && !anyDialogOpen()) {
    interactLabel.textContent = closest.type === 'proposal' ? 'Step Forward Together' : closest.label;
    interactPrompt.hidden = false;
    mobileInteractBtn.disabled = false;
    mobileInteractBtn.textContent = closest.type === 'proposal' ? 'Proposal' : 'Inspect';
  } else {
    interactPrompt.hidden = true;
    mobileInteractBtn.disabled = true;
    mobileInteractBtn.textContent = 'Interact';
  }
}

// --- Shared IK Hand-Holding Point Between Couple ---
const _handMid = new THREE.Vector3();
const _femaleShoulderW = new THREE.Vector3();
const _maleShoulderW = new THREE.Vector3();
const _coupleFwd = new THREE.Vector3();

function updateCoupleHandHoldingIK() {
  if (state.proposalPhase !== 'explore') {
    player.setHandHold(false, null);
    partner.setHandHold(false, null);
    return;
  }
  player.leftArm.shoulder.getWorldPosition(_femaleShoulderW);
  partner.rightArm.shoulder.getWorldPosition(_maleShoulderW);
  _coupleFwd.set(Math.sin(player.root.rotation.y), 0, Math.cos(player.root.rotation.y));

  _handMid
    .copy(_femaleShoulderW)
    .add(_maleShoulderW)
    .multiplyScalar(0.5)
    .addScaledVector(_coupleFwd, 0.14);
  _handMid.y = 0.80;

  player.setHandHold(true, _handMid);
  partner.setHandHold(true, _handMid);
}

// --- Third-Person Camera with Wall-Clipping Prevention & Special Framing ---
const camRaycaster = new THREE.Raycaster();
const desiredCamPos = new THREE.Vector3();
const currentCamPos = new THREE.Vector3(0, 2.2, 6.2);
const currentLookAt = new THREE.Vector3(0, 1.4, 0);

function updateCamera(dt) {
  const p = player.root.position;
  const m = partner.root.position;

  if (state.proposalPhase === 'staging' || state.proposalPhase === 'kneeling') {
    // Cinematic side-three-quarter proposal framing showing both + "Will You Marry Me?" screen
    desiredCamPos.set(0.05, 1.48, -22.55);
    currentLookAt.lerp(new THREE.Vector3(0.05, 1.46, -27.2), Math.min(1, dt * 3.8));
    currentCamPos.lerp(desiredCamPos, Math.min(1, dt * 3.8));
    camera.position.copy(currentCamPos);
    camera.lookAt(currentLookAt);
    return;
  }

  if (state.proposalPhase === 'standing') {
    // Cinematic romantic transition as he rises to his feet
    desiredCamPos.set(0.25, 1.45, -22.9);
    currentLookAt.lerp(new THREE.Vector3(0.0, 1.45, -27.4), Math.min(1, dt * 3.5));
    currentCamPos.lerp(desiredCamPos, Math.min(1, dt * 3.5));
    camera.position.copy(currentCamPos);
    camera.lookAt(currentLookAt);
    return;
  }

  if (state.proposalPhase === 'hugging' || state.proposalPhase === 'kissing' || state.proposalPhase === 'after_kiss') {
    // Closer romantic framing keeping both faces and bodies clearly visible without clipping
    desiredCamPos.set(0.22, 1.44, -23.65);
    currentLookAt.lerp(new THREE.Vector3(0.0, 1.42, -26.2), Math.min(1, dt * 2.8));
    currentCamPos.lerp(desiredCamPos, Math.min(1, dt * 2.8));
    camera.position.copy(currentCamPos);
    camera.lookAt(currentLookAt);
    return;
  }

  // Follow midpoint between the couple during exploration
  const coupleCenter = new THREE.Vector3().addVectors(p, m).multiplyScalar(0.5);
  const lookOrigin = new THREE.Vector3(coupleCenter.x, 1.54, coupleCenter.z);

  const horizDist = Math.cos(state.camPitch) * state.camDist;
  const vertOffset = Math.sin(state.camPitch) * state.camDist;
  const offset = new THREE.Vector3(
    Math.sin(state.camYaw) * horizDist,
    vertOffset,
    Math.cos(state.camYaw) * horizDist
  );

  const dir = offset.clone().normalize();
  const maxDist = offset.length();

  camRaycaster.set(lookOrigin, dir);
  camRaycaster.near = 0.1;
  camRaycaster.far = maxDist;
  const wallHits = camRaycaster.intersectObjects(museum.cameraOccluders, false);

  const safeDist = wallHits.length > 0 ? Math.max(0.6, wallHits[0].distance - 0.3) : maxDist;
  desiredCamPos.copy(lookOrigin).addScaledVector(dir, safeDist);
  desiredCamPos.y = THREE.MathUtils.clamp(desiredCamPos.y, 0.45, 4.3);

  currentCamPos.lerp(desiredCamPos, Math.min(1, dt * 10));
  currentLookAt.lerp(lookOrigin, Math.min(1, dt * 12));

  camera.position.copy(currentCamPos);
  camera.lookAt(currentLookAt);
}

// --- Main Game Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  const pPos = player.root.position;
  const mPos = partner.root.position;

  if (state.proposalPhase === 'explore') {
    if (!anyDialogOpen()) {
      let moveFwd = state.joyY;
      let moveRight = state.joyX;

      if (keys.has('w') || keys.has('arrowup')) moveFwd += 1;
      if (keys.has('s') || keys.has('arrowdown')) moveFwd -= 1;
      if (keys.has('d') || keys.has('arrowright')) moveRight += 1;
      if (keys.has('a') || keys.has('arrowleft')) moveRight -= 1;

      const inputMag = Math.hypot(moveFwd, moveRight);

      if (inputMag > 0.08) {
        const fwd = new THREE.Vector3(-Math.sin(state.camYaw), 0, -Math.cos(state.camYaw));
        const right = new THREE.Vector3(Math.cos(state.camYaw), 0, -Math.sin(state.camYaw));
        const dir = new THREE.Vector3()
          .addScaledVector(fwd, moveFwd)
          .addScaledVector(right, moveRight)
          .normalize();

        const joyRun = Math.hypot(state.joyX, state.joyY) > 0.82;
        const isRunning = keys.has('shift') || state.mobileRun || joyRun;
        const speed = isRunning ? 4.6 : 2.55;

        pPos.addScaledVector(dir, speed * dt);
        resolveCollisions(pPos, 0.42);

        const targetYaw = Math.atan2(dir.x, dir.z);
        player.root.rotation.y = shortestAngleLerp(player.root.rotation.y, targetYaw, dt * 10);
        player.setState(isRunning ? 'run' : 'walk');

        // Synchronized partner walks smoothly beside her on her left side (+X local)
        const playerLeft = new THREE.Vector3(
          Math.cos(player.root.rotation.y),
          0,
          -Math.sin(player.root.rotation.y)
        );
        const desiredPartnerPos = pPos.clone().addScaledVector(playerLeft, 0.52);
        mPos.lerp(desiredPartnerPos, Math.min(1, dt * 9));
        resolveCollisions(mPos, 0.36);

        partner.root.rotation.y = shortestAngleLerp(partner.root.rotation.y, player.root.rotation.y, dt * 10);
        partner.setState(isRunning ? 'run' : 'walk');
      } else {
        player.setState('idle');
        // Keep partner cleanly beside her when stopped
        const playerLeft = new THREE.Vector3(
          Math.cos(player.root.rotation.y),
          0,
          -Math.sin(player.root.rotation.y)
        );
        const desiredPartnerPos = pPos.clone().addScaledVector(playerLeft, 0.52);
        const partnerGap = mPos.distanceTo(desiredPartnerPos);
        if (partnerGap > 0.06) {
          mPos.lerp(desiredPartnerPos, Math.min(1, dt * 5));
          partner.setState('walk');
        } else {
          partner.setState('idle');
        }
        partner.root.rotation.y = shortestAngleLerp(partner.root.rotation.y, player.root.rotation.y, dt * 6);
      }

      updateZoneLabel(pPos);
      updateProximityInteractable(pPos);

      // Subtle head-turn to admire nearby framed photographs while standing/walking slowly
      const lookExhibit = state.activeTarget?.type === 'exhibit' ? state.activeTarget.worldPos : null;
      player.setLookTarget(lookExhibit);
      partner.setLookTarget(lookExhibit);
    } else {
      player.setState('idle');
      partner.setState('idle');
    }
  } else if (state.proposalPhase === 'staging') {
    // Stage 6: Release hands, male walks in front of her, both face each other
    state.phaseTimer += dt;
    const femaleSpot = new THREE.Vector3(0.55, 0, -26.2);
    const maleSpot = new THREE.Vector3(-0.45, 0, -26.2);

    pPos.lerp(femaleSpot, Math.min(1, dt * 4));
    mPos.lerp(maleSpot, Math.min(1, dt * 3.5));

    player.root.rotation.y = shortestAngleLerp(player.root.rotation.y, -Math.PI / 2, dt * 6);
    partner.root.rotation.y = shortestAngleLerp(partner.root.rotation.y, Math.PI / 2, dt * 6);

    player.setState(pPos.distanceTo(femaleSpot) > 0.08 ? 'walk' : 'idle');
    partner.setState(mPos.distanceTo(maleSpot) > 0.08 ? 'walk' : 'idle');

    const femaleEye = new THREE.Vector3(pPos.x, 1.44, pPos.z);
    const maleEye = new THREE.Vector3(mPos.x, 1.50, mPos.z);
    player.setLookTarget(maleEye);
    partner.setLookTarget(femaleEye);

    if (state.phaseTimer > 0.85) {
      state.proposalPhase = 'kneeling';
      state.phaseTimer = 0;
      partner.setState('kneel');
    }
  } else if (state.proposalPhase === 'kneeling') {
    state.phaseTimer += dt;
    player.setState('idle');
    partner.setState('kneel');
    player.setLookTarget(new THREE.Vector3(mPos.x, 1.12, mPos.z));
    partner.setLookTarget(null);

    if (state.phaseTimer > 0.85 && !proposalDialog.open && !state.proposalAccepted) {
      proposalDialog.showModal();
    }
  } else if (state.proposalPhase === 'standing') {
    // Stage 8 step 1: Male slowly stands up before approaching
    state.phaseTimer += dt;
    player.setState('idle');
    partner.setState('idle');
    player.setLookTarget(new THREE.Vector3(mPos.x, 1.50, mPos.z));
    partner.setLookTarget(new THREE.Vector3(pPos.x, 1.44, pPos.z));

    if (state.phaseTimer > 0.85) {
      state.proposalPhase = 'hugging';
      state.phaseTimer = 0;
    }
  } else if (state.proposalPhase === 'hugging' || state.proposalPhase === 'kissing' || state.proposalPhase === 'after_kiss') {
    // Phase 2 (0-1.4s): Embrace -> Phase 3 (1.4-3.6s): Kiss -> Phase 4 (3.6s+): Gentle separation in embrace
    state.phaseTimer += dt;
    let halfSpacing = 0.21;
    let targetSubPhase = 'hugging';
    if (state.phaseTimer >= 3.6) {
      targetSubPhase = 'after_kiss';
      halfSpacing = 0.22;
    } else if (state.phaseTimer >= 1.4) {
      targetSubPhase = 'kissing';
      halfSpacing = 0.205;
    }

    if (state.proposalPhase !== targetSubPhase) {
      state.proposalPhase = targetSubPhase;
      if (targetSubPhase === 'after_kiss') {
        finalBanner.hidden = false;
        museum.triggerHeartBurst(36);
      }
    }

    const hugRight = new THREE.Vector3(halfSpacing, 0, -26.2);
    const hugLeft = new THREE.Vector3(-halfSpacing, 0, -26.2);

    pPos.lerp(hugRight, Math.min(1, dt * 3.8));
    mPos.lerp(hugLeft, Math.min(1, dt * 3.8));

    player.root.rotation.y = shortestAngleLerp(player.root.rotation.y, -Math.PI / 2, dt * 6);
    partner.root.rotation.y = shortestAngleLerp(partner.root.rotation.y, Math.PI / 2, dt * 6);

    // Paired Two-Bone IK embrace targets (natural bent-elbow wrap around back & waist)
    const maleBackL = new THREE.Vector3(mPos.x - 0.02, 1.22, mPos.z + 0.13);
    const maleBackR = new THREE.Vector3(mPos.x - 0.02, 1.22, mPos.z - 0.13);
    player.setHugTargets(maleBackR, maleBackL);

    const femaleWaistL = new THREE.Vector3(pPos.x + 0.02, 1.04, pPos.z + 0.12);
    const femaleWaistR = new THREE.Vector3(pPos.x + 0.02, 1.04, pPos.z - 0.12);
    partner.setHugTargets(femaleWaistL, femaleWaistR);

    const animState = targetSubPhase === 'kissing' ? 'kiss' : 'hug';
    player.setLookTarget(null);
    partner.setLookTarget(null);
    player.setState(animState);
    partner.setState(animState);
  }

  updateCoupleHandHoldingIK();

  player.update(dt, elapsed);
  partner.update(dt, elapsed);
  museum.update(dt, elapsed);

  if (!preview) {
    updateCamera(dt);
  } else {
    camera.position.copy(currentCamPos);
    camera.lookAt(currentLookAt);
  }

  renderer.render(scene, camera);
}

// Optional ?preview=couple|monolith|kneel|hug for deterministic verification screenshots
const preview = new URLSearchParams(window.location.search).get('preview');
if (preview === 'couple') {
  player.root.position.set(0.28, 0, -2.0);
  partner.root.position.set(-0.24, 0, -2.0);
  player.root.rotation.y = Math.PI;
  partner.root.rotation.y = Math.PI;
  updateCoupleHandHoldingIK();
  player.handHoldBlend = 1;
  partner.handHoldBlend = 1;
  currentCamPos.set(0.45, 1.65, 2.1);
  currentLookAt.set(0, 1.45, -4.5);
} else if (preview === 'monolith') {
  player.root.position.set(0.28, 0, -8.5);
  partner.root.position.set(-0.24, 0, -8.5);
  player.root.rotation.y = Math.PI;
  partner.root.rotation.y = Math.PI;
  updateCoupleHandHoldingIK();
  player.handHoldBlend = 1;
  partner.handHoldBlend = 1;
  currentCamPos.set(0.2, 1.65, -4.2);
  currentLookAt.set(0, 1.55, -11.5);
} else if (preview === 'kneel') {
  state.proposalPhase = 'kneeling';
  player.root.position.set(0.55, 0, -26.2);
  partner.root.position.set(-0.45, 0, -26.2);
  player.root.rotation.y = -Math.PI / 2;
  partner.root.rotation.y = Math.PI / 2;
  partner.setState('kneel');
  partner.kneelBlend = 1;
  currentCamPos.set(0.05, 1.48, -22.55);
  currentLookAt.set(0.05, 1.46, -27.2);
} else if (preview === 'hug') {
  state.proposalPhase = 'kissing';
  state.proposalAccepted = true;
  player.root.position.set(0.19, 0, -26.2);
  partner.root.position.set(-0.19, 0, -26.2);
  player.root.rotation.y = -Math.PI / 2;
  partner.root.rotation.y = Math.PI / 2;
  player.setState('kiss');
  partner.setState('kiss');
  player.hugBlend = 1;
  partner.hugBlend = 1;
  player.setHugTargets(new THREE.Vector3(-0.21, 1.22, -26.33), new THREE.Vector3(-0.21, 1.22, -26.07));
  partner.setHugTargets(new THREE.Vector3(0.21, 1.04, -26.08), new THREE.Vector3(0.21, 1.04, -26.32));
  museum.updateProposalScreen({ accepted: true, subtitle: '' });
  museum.triggerHeartBurst(44);
  finalBanner.hidden = false;
  currentCamPos.set(0.25, 1.45, -22.9);
  currentLookAt.set(0.0, 1.45, -27.4);
} else if (preview === 'west') {
  currentCamPos.set(-2.5, 1.8, -9.2);
  currentLookAt.set(-8.825, 2.0, -9.2);
} else if (preview === 'east') {
  currentCamPos.set(2.5, 1.8, -9.2);
  currentLookAt.set(8.825, 2.0, -9.2);
} else if (preview === 'north') {
  currentCamPos.set(0, 1.85, -13.2);
  currentLookAt.set(0, 1.9, -20.14);
}

animate();
