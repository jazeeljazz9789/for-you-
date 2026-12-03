import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const BONE_ALIASES = {
  hips: ['mixamorigHips', 'Hips', 'hips', 'pelvis', 'Pelvis', 'Root'],
  spine: ['mixamorigSpine', 'Spine', 'spine', 'spine_01'],
  chest: ['mixamorigSpine2', 'Spine2', 'UpperChest', 'Chest', 'chest', 'spine_03'],
  neck: ['mixamorigNeck', 'Neck', 'neck'],
  head: ['mixamorigHead', 'Head', 'head'],
  leftShoulder: ['mixamorigLeftShoulder', 'LeftShoulder', 'shoulder_L'],
  leftUpperArm: ['mixamorigLeftArm', 'LeftUpperArm', 'LeftArm', 'upperarm_l', 'upper_arm.L'],
  leftForeArm: ['mixamorigLeftForeArm', 'LeftLowerArm', 'LeftForeArm', 'lowerarm_l', 'forearm.L'],
  leftHand: ['mixamorigLeftHand', 'LeftHand', 'hand_l', 'hand.L'],
  rightShoulder: ['mixamorigRightShoulder', 'RightShoulder', 'shoulder_R'],
  rightUpperArm: ['mixamorigRightArm', 'RightUpperArm', 'RightArm', 'upperarm_r', 'upper_arm.R'],
  rightForeArm: ['mixamorigRightForeArm', 'RightLowerArm', 'RightForeArm', 'lowerarm_r', 'forearm.R'],
  rightHand: ['mixamorigRightHand', 'RightHand', 'hand_r', 'hand.R'],
  leftUpLeg: ['mixamorigLeftUpLeg', 'LeftUpperLeg', 'LeftUpLeg', 'thigh_l'],
  leftLeg: ['mixamorigLeftLeg', 'LeftLowerLeg', 'LeftLeg', 'calf_l'],
  rightUpLeg: ['mixamorigRightUpLeg', 'RightUpperLeg', 'RightUpLeg', 'thigh_r'],
  rightLeg: ['mixamorigRightLeg', 'RightLowerLeg', 'RightLeg', 'calf_r'],
};

function findHumanoidBones(root) {
  const byName = new Map();
  root.traverse((obj) => {
    if (obj.isBone || obj.type === 'Bone') {
      byName.set(obj.name, obj);
    }
  });

  const rig = {};
  for (const [key, aliases] of Object.entries(BONE_ALIASES)) {
    for (const alias of aliases) {
      if (byName.has(alias)) {
        rig[key] = byName.get(alias);
        break;
      }
    }
    if (!rig[key]) {
      for (const [bName, bone] of byName.entries()) {
        if (aliases.some((a) => bName.toLowerCase().endsWith(a.toLowerCase()))) {
          rig[key] = bone;
          break;
        }
      }
    }
  }
  return rig;
}

function matchClip(animations, keywords) {
  for (const kw of keywords) {
    const found = animations.find((clip) => clip.name.toLowerCase().includes(kw));
    if (found) return found;
  }
  return null;
}

/**
 * Controller for imported realistic GLB/GLTF humanoid rigs.
 * Supports AnimationMixer clips, automatic missing-clip bone pose overlays,
 * head look-at, and bone-level hand-holding / hugging IK.
 */
export class GLTFCharacterController {
  constructor(gltf, { targetHeight = 1.66, isMale = false, nameBadge = null } = {}) {
    this.root = new THREE.Group();
    this.modelRoot = gltf.scene;
    this.isMale = isMale;

    const box = new THREE.Box3().setFromObject(this.modelRoot);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = size.y > 0.05 ? targetHeight / size.y : 1;
    this.modelRoot.scale.setScalar(scale);

    this.modelRoot.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(this.modelRoot);
    this.modelRoot.position.y -= scaledBox.min.y;

    this.modelRoot.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    this.root.add(this.modelRoot);
    if (nameBadge) {
      nameBadge.position.set(0, targetHeight + 0.14, 0);
      this.root.add(nameBadge);
    }

    this.rig = findHumanoidBones(this.modelRoot);
    this.mixer = new THREE.AnimationMixer(this.modelRoot);
    this.availableClips = gltf.animations.map((c) => c.name);
    this.actions = {};

    const clipMap = {
      idle: matchClip(gltf.animations, ['idle', 'breath', 'stand']),
      walk: matchClip(gltf.animations, ['walk']),
      run: matchClip(gltf.animations, ['run', 'sprint', 'jog']),
      kneel: matchClip(gltf.animations, ['kneel', 'propose']),
      hug: matchClip(gltf.animations, ['hug', 'embrace']),
      kiss: matchClip(gltf.animations, ['kiss']),
    };

    for (const [stateName, clip] of Object.entries(clipMap)) {
      if (clip) {
        const action = this.mixer.clipAction(clip);
        if (stateName === 'kneel') {
          action.setLoop(THREE.LoopOnce);
          action.clampWhenFinished = true;
        }
        this.actions[stateName] = action;
      }
    }

    this.leftArm = { shoulder: this.rig.leftUpperArm || this.modelRoot };
    this.rightArm = { shoulder: this.rig.rightUpperArm || this.modelRoot };

    this.state = 'idle';
    this.activeAction = null;
    this.handHoldActive = false;
    this.handTargetWorld = null;
    this.hugTargets = null;
    this.lookWorldPos = null;
    this.kneelBlend = 0;
    this.hugBlend = 0;
    this.kissBlend = 0;

    if (this.actions.idle) {
      this.activeAction = this.actions.idle;
      this.activeAction.play();
    }
  }

  setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    const clipKey = nextState === 'hug' || nextState === 'kiss' ? (this.actions[nextState] ? nextState : 'idle') : nextState;
    const nextAction = this.actions[clipKey] || this.actions.idle;
    if (nextAction && nextAction !== this.activeAction) {
      nextAction.reset();
      nextAction.fadeIn(0.24).play();
      if (this.activeAction) {
        this.activeAction.fadeOut(0.24);
      }
      this.activeAction = nextAction;
    }
  }

  setHandHold(active, worldTarget) {
    this.handHoldActive = active;
    this.handTargetWorld = worldTarget;
  }

  setHugTargets(leftTarget, rightTarget) {
    this.hugTargets = { leftTarget, rightTarget };
  }

  setLookTarget(worldPos) {
    this.lookWorldPos = worldPos;
  }

  applyFallbackPoseOverlays(dt) {
    const lerp = (a, b, t) => a + (b - a) * Math.min(1, t);
    const hasKneelClip = Boolean(this.actions.kneel);
    const hasHugClip = Boolean(this.actions.hug);
    const hasKissClip = Boolean(this.actions.kiss);

    this.kneelBlend = lerp(this.kneelBlend, this.state === 'kneel' && !hasKneelClip ? 1 : 0, dt * 4);
    this.hugBlend = lerp(this.hugBlend, (this.state === 'hug' || this.state === 'kiss') && !hasHugClip ? 1 : 0, dt * 4);
    this.kissBlend = lerp(this.kissBlend, this.state === 'kiss' && !hasKissClip ? 1 : 0, dt * 3.5);

    if (this.kneelBlend > 0.01 && this.rig.hips) {
      this.rig.hips.position.y -= 0.36 * this.kneelBlend * dt * 5;
      if (this.rig.leftUpLeg) this.rig.leftUpLeg.rotation.x = lerp(this.rig.leftUpLeg.rotation.x, -1.3, this.kneelBlend);
      if (this.rig.leftLeg) this.rig.leftLeg.rotation.x = lerp(this.rig.leftLeg.rotation.x, 1.45, this.kneelBlend);
      if (this.rig.rightUpLeg) this.rig.rightUpLeg.rotation.x = lerp(this.rig.rightUpLeg.rotation.x, 0.25, this.kneelBlend);
      if (this.rig.rightLeg) this.rig.rightLeg.rotation.x = lerp(this.rig.rightLeg.rotation.x, 1.3, this.kneelBlend);
    }

    if (this.hugBlend > 0.01) {
      if (this.rig.leftUpperArm) {
        this.rig.leftUpperArm.rotation.x = lerp(this.rig.leftUpperArm.rotation.x, -0.82, this.hugBlend);
      }
      if (this.rig.rightUpperArm) {
        this.rig.rightUpperArm.rotation.x = lerp(this.rig.rightUpperArm.rotation.x, -0.82, this.hugBlend);
      }
      if (this.rig.leftForeArm) {
        this.rig.leftForeArm.rotation.x = lerp(this.rig.leftForeArm.rotation.x, -0.85, this.hugBlend);
      }
      if (this.rig.rightForeArm) {
        this.rig.rightForeArm.rotation.x = lerp(this.rig.rightForeArm.rotation.x, -0.85, this.hugBlend);
      }
    }

    if (this.kissBlend > 0.01 && this.rig.head) {
      this.rig.head.rotation.z = lerp(this.rig.head.rotation.z, this.isMale ? 0.1 : -0.1, this.kissBlend);
      this.rig.head.rotation.x = lerp(this.rig.head.rotation.x, this.isMale ? 0.07 : -0.09, this.kissBlend);
    }
  }

  update(dt) {
    this.mixer.update(dt);
    this.applyFallbackPoseOverlays(dt);

    if (this.lookWorldPos && this.rig.head) {
      const headWorld = new THREE.Vector3();
      this.rig.head.getWorldPosition(headWorld);
      const dir = this.lookWorldPos.clone().sub(headWorld);
      const localDir = dir.applyQuaternion(this.root.quaternion.clone().invert());
      const yaw = THREE.MathUtils.clamp(Math.atan2(localDir.x, localDir.z), -0.5, 0.5);
      const pitch = THREE.MathUtils.clamp(-Math.atan2(localDir.y, Math.hypot(localDir.x, localDir.z)), -0.25, 0.25);
      this.rig.head.rotation.y += (yaw - this.rig.head.rotation.y) * Math.min(1, dt * 5);
      this.rig.head.rotation.x += (pitch - this.rig.head.rotation.x) * Math.min(1, dt * 5);
    }

    const armBone = this.isMale ? this.rig.rightUpperArm : this.rig.leftUpperArm;
    const handBone = this.isMale ? this.rig.rightHand : this.rig.leftHand;
    if (this.handHoldActive && this.handTargetWorld && armBone && handBone) {
      const handPos = new THREE.Vector3();
      handBone.getWorldPosition(handPos);
      const armPos = new THREE.Vector3();
      armBone.getWorldPosition(armPos);
      const toTarget = this.handTargetWorld.clone().sub(armPos).normalize();
      const toHand = handPos.clone().sub(armPos).normalize();
      const deltaQuat = new THREE.Quaternion().setFromUnitVectors(toHand, toTarget);
      armBone.quaternion.premultiply(
        new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(), deltaQuat, 0.65)
      );
    }
  }
}

export async function tryLoadGLTFCharacter(url, options, onProgress) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return null;
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url, (evt) => {
      if (onProgress && evt.total > 0) {
        onProgress(evt.loaded / evt.total);
      }
    });
    const controller = new GLTFCharacterController(gltf, options);
    console.info(`[CharacterSystem] Loaded ${url}. Clips:`, controller.availableClips);
    return controller;
  } catch (err) {
    console.warn(`[CharacterSystem] Could not load ${url}, using fallback character.`, err);
    return null;
  }
}
