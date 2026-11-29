import * as THREE from 'three';
import { NpcCharacter, PilotConfig } from './types';

function createPinwheelShirtTexture(variant: PilotConfig['shirtVariant']): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'aviator_jacket') {
    ctx.fillStyle = '#3b281c';
    ctx.fillRect(0, 0, 512, 512);
    // Shearling collar & zipper accent
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(0, 0, 512, 48);
    ctx.fillStyle = '#d4a359';
    ctx.fillRect(250, 48, 12, 464);
  } else {
    ctx.fillStyle = variant === 'pinwheel_sky' ? '#eef6ff' : '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle pale-blue dots from the reference shirt
    ctx.fillStyle = variant === 'pinwheel_sky' ? '#60a5fa' : '#93c5fd';
    for (let y = 24; y < 512; y += 64) {
      for (let x = 24; x < 512; x += 64) {
        ctx.beginPath();
        ctx.arc(x + ((y / 64) % 2) * 32, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp black pinwheel / spiral motifs matching the photo's button-up shirt
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 7; col++) {
        const cx = 36 + col * 72 + (row % 2) * 36;
        const cy = 36 + row * 72;
        const blades = 8;
        for (let b = 0; b < blades; b++) {
          const ang = (b / blades) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * 3, cy + Math.sin(ang) * 3);
          ctx.quadraticCurveTo(
            cx + Math.cos(ang + 0.55) * 12,
            cy + Math.sin(ang + 0.55) * 12,
            cx + Math.cos(ang + 0.15) * 18,
            cy + Math.sin(ang + 0.15) * 18
          );
          ctx.stroke();
        }
      }
    }

    // Center button placket & dark buttons
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(244, 0, 24, 512);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(244, 0, 24, 512);
    ctx.fillStyle = '#334155';
    for (let by = 40; by < 480; by += 88) {
      ctx.beginPath();
      ctx.arc(256, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createStripedJerseyTexture(primary: string, stripe: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = primary;
  for (let x = 0; x < 256; x += 36) {
    ctx.fillRect(x, 0, 18, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface PilotRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  dispose: () => void;
}

export function createPilotCharacter(config: PilotConfig): PilotRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x5d3924,
    roughness: 0.62,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x151417,
    roughness: 0.92,
    metalness: 0.02,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x1a110b,
    roughness: 0.15,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0x4b2a1e,
    roughness: 0.55,
  });

  const shirtTex = createPinwheelShirtTexture(config.shirtVariant);
  disposables.push(shirtTex);
  const shirtMat = new THREE.MeshStandardMaterial({
    map: shirtTex,
    roughness: 0.72,
    metalness: 0.03,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
  });

  disposables.push(skinMat, hairMat, scleraMat, irisMat, lipMat, shirtMat, pantsMat);

  // Torso (collared shirt)
  const torsoGeo = new THREE.CylinderGeometry(0.165, 0.145, 0.34, 16);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.y = 0.22;
  torso.castShadow = true;
  root.add(torso);
  disposables.push(torsoGeo);

  // Crisp shirt collar flaps
  const collarGeo = new THREE.ConeGeometry(0.055, 0.085, 4);
  const collarMat = new THREE.MeshStandardMaterial({
    color: config.shirtVariant === 'aviator_jacket' ? 0xf5f0e6 : 0xffffff,
    roughness: 0.7,
  });
  disposables.push(collarGeo, collarMat);

  const collarL = new THREE.Mesh(collarGeo, collarMat);
  collarL.position.set(-0.055, 0.385, 0.09);
  collarL.rotation.set(0.55, 0.2, 2.5);
  root.add(collarL);

  const collarR = new THREE.Mesh(collarGeo, collarMat);
  collarR.position.set(0.055, 0.385, 0.09);
  collarR.rotation.set(0.55, -0.2, -2.5);
  root.add(collarR);

  // Seated hips & thighs
  const hipGeo = new THREE.BoxGeometry(0.27, 0.11, 0.2);
  const hips = new THREE.Mesh(hipGeo, pantsMat);
  hips.position.set(0, 0.04, 0.04);
  root.add(hips);
  disposables.push(hipGeo);

  const legGeo = new THREE.CapsuleGeometry(0.055, 0.16, 4, 8);
  disposables.push(legGeo);
  [-0.075, 0.075].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(lx, 0.02, 0.17);
    leg.rotation.x = Math.PI / 2.2;
    root.add(leg);
  });

  // Neck
  const neckGeo = new THREE.CylinderGeometry(0.062, 0.072, 0.1, 12);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 0.41;
  root.add(neck);
  disposables.push(neckGeo);

  // Head Group (stylized cartoon-semi-realistic head matching reference portrait)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0.01);
  root.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.155, 24, 20);
  headGeo.scale(0.95, 1.08, 1.0);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);
  disposables.push(headGeo);

  // Buzzcut hair dome
  const hairGeo = new THREE.SphereGeometry(0.158, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
  hairGeo.scale(0.95, 1.06, 1.01);
  const hairMesh = new THREE.Mesh(hairGeo, hairMat);
  hairMesh.position.set(0, 0.014, -0.008);
  hairMesh.rotation.x = -0.22;
  headGroup.add(hairMesh);
  disposables.push(hairGeo);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.032, 10, 10);
  earGeo.scale(0.45, 1.0, 0.7);
  disposables.push(earGeo);
  [-0.145, 0.145].forEach((ex) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(ex, -0.01, -0.01);
    headGroup.add(ear);
  });

  // Expressive Eyes + Catchlights
  const eyeGeo = new THREE.SphereGeometry(0.025, 12, 12);
  const pupilGeo = new THREE.SphereGeometry(0.014, 10, 10);
  const browGeo = new THREE.BoxGeometry(0.048, 0.011, 0.015);
  disposables.push(eyeGeo, pupilGeo, browGeo);

  [-0.052, 0.052].forEach((ex, idx) => {
    const sclera = new THREE.Mesh(eyeGeo, scleraMat);
    sclera.scale.set(1.15, 0.78, 0.6);
    sclera.position.set(ex, 0.022, 0.132);
    headGroup.add(sclera);

    const pupil = new THREE.Mesh(pupilGeo, irisMat);
    pupil.position.set(ex, 0.022, 0.144);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(ex, 0.055, 0.136);
    brow.rotation.z = idx === 0 ? 0.06 : -0.06;
    headGroup.add(brow);
  });

  // Sculpted Nose
  const noseBridgeGeo = new THREE.BoxGeometry(0.026, 0.046, 0.028);
  const noseBridge = new THREE.Mesh(noseBridgeGeo, skinMat);
  noseBridge.position.set(0, -0.004, 0.148);
  noseBridge.rotation.x = -0.25;
  headGroup.add(noseBridge);

  const noseTipGeo = new THREE.SphereGeometry(0.024, 12, 10);
  noseTipGeo.scale(1.35, 0.75, 0.9);
  const noseTip = new THREE.Mesh(noseTipGeo, skinMat);
  noseTip.position.set(0, -0.022, 0.156);
  headGroup.add(noseTip);
  disposables.push(noseBridgeGeo, noseTipGeo);

  // Lips
  const lipGeo = new THREE.CapsuleGeometry(0.013, 0.036, 4, 8);
  const upperLip = new THREE.Mesh(lipGeo, lipMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, -0.062, 0.142);
  headGroup.add(upperLip);

  const lowerLip = new THREE.Mesh(lipGeo, lipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, -0.078, 0.139);
  headGroup.add(lowerLip);
  disposables.push(lipGeo);

  // Aviator Goggles (forehead or eyes)
  if (config.goggles !== 'off') {
    const goggleGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.75,
      roughness: 0.28,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.25,
      roughness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const ringGeo = new THREE.TorusGeometry(0.038, 0.008, 8, 18);
    const lensGeo = new THREE.CircleGeometry(0.034, 16);
    const strapGeo = new THREE.TorusGeometry(0.154, 0.012, 6, 24);
    disposables.push(frameMat, lensMat, strapMat, ringGeo, lensGeo, strapGeo);

    [-0.052, 0.052].forEach((gx) => {
      const rim = new THREE.Mesh(ringGeo, frameMat);
      rim.position.set(gx, 0, 0.152);
      goggleGroup.add(rim);

      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(gx, 0, 0.153);
      goggleGroup.add(lens);
    });

    const strap = new THREE.Mesh(strapGeo, strapMat);
    strap.rotation.x = Math.PI / 2;
    strap.scale.set(0.98, 1.02, 1.0);
    goggleGroup.add(strap);

    if (config.goggles === 'forehead') {
      goggleGroup.position.set(0, 0.088, 0.008);
      goggleGroup.rotation.x = -0.35;
    } else {
      goggleGroup.position.set(0, 0.022, 0.005);
    }
    headGroup.add(goggleGroup);
  }

  // Arms reaching forward toward flight stick
  const sleeveGeo = new THREE.CapsuleGeometry(0.042, 0.16, 4, 8);
  const handGeo = new THREE.SphereGeometry(0.036, 10, 10);
  disposables.push(sleeveGeo, handGeo);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.185, 0.34, 0.01);
  const lSleeve = new THREE.Mesh(sleeveGeo, shirtMat);
  lSleeve.position.set(0, -0.07, 0.09);
  lSleeve.rotation.x = -0.95;
  lSleeve.rotation.z = -0.22;
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.set(0.06, -0.14, 0.2);
  leftArm.add(lSleeve, lHand);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.185, 0.34, 0.01);
  const rSleeve = new THREE.Mesh(sleeveGeo, shirtMat);
  rSleeve.position.set(0, -0.07, 0.09);
  rSleeve.rotation.x = -0.95;
  rSleeve.rotation.z = 0.22;
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.set(-0.06, -0.14, 0.2);
  rightArm.add(rSleeve, rHand);
  root.add(rightArm);

  // Pilot scale gimmick: cockpit_fit vs slightly oversized hero caricature inside cockpit
  const baseScale = config.scaleMode === 'hero_gimmick' ? 1.18 : 0.92;
  root.scale.setScalar(baseScale);
  if (config.scaleMode === 'hero_gimmick') {
    headGroup.scale.setScalar(1.22);
  }

  return {
    group: root,
    headGroup,
    leftArm,
    rightArm,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export interface WalkingPilotRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  dispose: () => void;
}

export function createWalkingPilotCharacter(config: PilotConfig): WalkingPilotRig {
  const root = new THREE.Group();
  const facing = new THREE.Group();
  facing.rotation.y = Math.PI; // Local +Z features face -Z forward in world space
  root.add(facing);

  const disposables: Array<{ dispose: () => void }> = [];

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x5d3924,
    roughness: 0.62,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x151417,
    roughness: 0.92,
    metalness: 0.02,
  });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x1a110b, roughness: 0.15 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x4b2a1e, roughness: 0.55 });
  const shirtTex = createPinwheelShirtTexture(config.shirtVariant);
  const shirtMat = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.72, metalness: 0.03 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.78 });
  const collarMat = new THREE.MeshStandardMaterial({
    color: config.shirtVariant === 'aviator_jacket' ? 0xf5f0e6 : 0xffffff,
    roughness: 0.7,
  });

  disposables.push(
    skinMat,
    hairMat,
    scleraMat,
    irisMat,
    lipMat,
    shirtTex,
    shirtMat,
    pantsMat,
    bootMat,
    collarMat
  );

  // Articulated Legs (pivot at hip y = 0.82 so boot bottom sits right at y = 0)
  const legGeo = new THREE.CapsuleGeometry(0.085, 0.54, 4, 8);
  const bootGeo = new THREE.BoxGeometry(0.16, 0.13, 0.27);
  disposables.push(legGeo, bootGeo);

  const makeLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.82, 0);
    const legMesh = new THREE.Mesh(legGeo, pantsMat);
    legMesh.position.y = -0.35;
    legMesh.castShadow = true;
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -0.755, 0.05);
    boot.castShadow = true;
    legPivot.add(legMesh, boot);
    facing.add(legPivot);
    return legPivot;
  };
  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);

  // Pelvis & Torso
  const hipGeo = new THREE.BoxGeometry(0.36, 0.16, 0.24);
  const hips = new THREE.Mesh(hipGeo, pantsMat);
  hips.position.y = 0.84;
  facing.add(hips);

  const torsoGeo = new THREE.CylinderGeometry(0.21, 0.185, 0.52, 16);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  facing.add(torso);

  const collarGeo = new THREE.ConeGeometry(0.065, 0.1, 4);
  [-0.065, 0.065].forEach((cx, i) => {
    const col = new THREE.Mesh(collarGeo, collarMat);
    col.position.set(cx, 1.4, 0.11);
    col.rotation.set(0.55, i === 0 ? 0.2 : -0.2, i === 0 ? 2.5 : -2.5);
    facing.add(col);
  });

  const neckGeo = new THREE.CylinderGeometry(0.072, 0.085, 0.12, 12);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 1.44;
  facing.add(neck);
  disposables.push(hipGeo, torsoGeo, collarGeo, neckGeo);

  // Articulated Arms (pivot at shoulders y = 1.36)
  const sleeveGeo = new THREE.CapsuleGeometry(0.062, 0.36, 4, 8);
  const handGeo = new THREE.SphereGeometry(0.056, 10, 10);
  disposables.push(sleeveGeo, handGeo);

  const makeArm = (offsetX: number, tiltZ: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(offsetX, 1.36, 0);
    const sleeve = new THREE.Mesh(sleeveGeo, shirtMat);
    sleeve.position.y = -0.24;
    sleeve.rotation.z = tiltZ;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(tiltZ * -0.18, -0.49, 0.02);
    armPivot.add(sleeve, hand);
    facing.add(armPivot);
    return armPivot;
  };
  const leftArm = makeArm(-0.26, -0.09);
  const rightArm = makeArm(0.26, 0.09);

  // Expressive Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 0.01);
  facing.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.18, 22, 18);
  headGeo.scale(0.95, 1.08, 1.0);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const hairGeo = new THREE.SphereGeometry(0.184, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
  hairGeo.scale(0.95, 1.06, 1.01);
  const hairMesh = new THREE.Mesh(hairGeo, hairMat);
  hairMesh.position.set(0, 0.016, -0.01);
  hairMesh.rotation.x = -0.22;
  headGroup.add(hairMesh);

  const earGeo = new THREE.SphereGeometry(0.036, 10, 10);
  earGeo.scale(0.45, 1.0, 0.7);
  [-0.17, 0.17].forEach((ex) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(ex, -0.01, -0.01);
    headGroup.add(ear);
  });

  const eyeGeo = new THREE.SphereGeometry(0.028, 10, 10);
  const pupilGeo = new THREE.SphereGeometry(0.016, 8, 8);
  const browGeo = new THREE.BoxGeometry(0.056, 0.013, 0.016);
  [-0.06, 0.06].forEach((ex, idx) => {
    const sclera = new THREE.Mesh(eyeGeo, scleraMat);
    sclera.scale.set(1.15, 0.78, 0.6);
    sclera.position.set(ex, 0.025, 0.156);
    headGroup.add(sclera);
    const pupil = new THREE.Mesh(pupilGeo, irisMat);
    pupil.position.set(ex, 0.025, 0.168);
    headGroup.add(pupil);
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(ex, 0.064, 0.16);
    brow.rotation.z = idx === 0 ? 0.06 : -0.06;
    headGroup.add(brow);
  });

  const noseGeo = new THREE.SphereGeometry(0.026, 10, 8);
  noseGeo.scale(1.3, 0.78, 0.95);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, -0.02, 0.18);
  headGroup.add(nose);

  const lipGeo = new THREE.CapsuleGeometry(0.014, 0.042, 4, 8);
  const lip = new THREE.Mesh(lipGeo, lipMat);
  lip.rotation.z = Math.PI / 2;
  lip.position.set(0, -0.078, 0.164);
  headGroup.add(lip);

  disposables.push(headGeo, hairGeo, earGeo, eyeGeo, pupilGeo, browGeo, noseGeo, lipGeo);

  if (config.goggles !== 'off') {
    const goggleGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.75, roughness: 0.28 });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.25,
      roughness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const ringGeo = new THREE.TorusGeometry(0.044, 0.009, 8, 18);
    const lensGeo = new THREE.CircleGeometry(0.04, 16);
    const strapGeo = new THREE.TorusGeometry(0.18, 0.014, 6, 24);
    disposables.push(frameMat, lensMat, strapMat, ringGeo, lensGeo, strapGeo);

    [-0.06, 0.06].forEach((gx) => {
      const rim = new THREE.Mesh(ringGeo, frameMat);
      rim.position.set(gx, 0, 0.178);
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(gx, 0, 0.179);
      goggleGroup.add(rim, lens);
    });
    const strap = new THREE.Mesh(strapGeo, strapMat);
    strap.rotation.x = Math.PI / 2;
    goggleGroup.add(strap);

    if (config.goggles === 'forehead') {
      goggleGroup.position.set(0, 0.102, 0.01);
      goggleGroup.rotation.x = -0.35;
    } else {
      goggleGroup.position.set(0, 0.025, 0.005);
    }
    headGroup.add(goggleGroup);
  }

  root.scale.setScalar(1.05);

  return {
    group: root,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function createNpcCharacterMesh(npc: NpcCharacter): THREE.Group {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: npc.skinTone, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  let shirtMat: THREE.MeshStandardMaterial;
  if (npc.id === 'mama_njeri') {
    const tex = createStripedJerseyTexture(npc.shirtColor, npc.accentColor);
    shirtMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 });
  } else {
    shirtMat = new THREE.MeshStandardMaterial({ color: npc.shirtColor, roughness: 0.72 });
  }

  // Bottom-center grounded legs
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.55, 4, 8);
  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(lx, 0.38, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  // Torso
  const torsoGeo = new THREE.CylinderGeometry(0.24, 0.21, 0.62, 12);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.y = 0.98;
  torso.castShadow = true;
  group.add(torso);

  // Accent vest / coat detail
  if (npc.id === 'capt_wanjiku' || npc.id === 'ranger_kiprop') {
    const vestMat = new THREE.MeshStandardMaterial({ color: npc.accentColor, roughness: 0.6 });
    const vestGeo = new THREE.CylinderGeometry(0.255, 0.225, 0.42, 12, 1, true, -Math.PI * 0.75, Math.PI * 1.5);
    const vest = new THREE.Mesh(vestGeo, vestMat);
    vest.position.y = 1.02;
    group.add(vest);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.08, 0.44, 4, 8);
  [-0.31, 0.31].forEach((ax, i) => {
    const arm = new THREE.Mesh(armGeo, shirtMat);
    arm.position.set(ax, 1.02, i === 1 ? 0.12 : 0);
    arm.rotation.x = i === 1 ? -0.55 : 0.1;
    arm.rotation.z = i === 0 ? 0.14 : -0.14;
    arm.castShadow = true;
    group.add(arm);
  });

  // Head
  const headGeo = new THREE.SphereGeometry(0.22, 18, 16);
  headGeo.scale(0.95, 1.08, 1.0);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 1.52;
  head.castShadow = true;
  group.add(head);

  const hairGeo = new THREE.SphereGeometry(0.226, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 1.54, -0.01);
  group.add(hair);

  // Ranger hat for Kiprop
  if (npc.id === 'ranger_kiprop') {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.85 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.03, 18), hatMat);
    brim.position.y = 1.66;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 16), hatMat);
    crown.position.y = 1.73;
    group.add(brim, crown);
  }

  // Floating beacon ring above NPC so pilots can spot them from the air
  const haloMat = new THREE.MeshStandardMaterial({
    color: npc.id === 'mama_njeri' ? 0x22c55e : 0xf59e0b,
    emissive: npc.id === 'mama_njeri' ? 0x16a34a : 0xd97706,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), haloMat);
  beacon.position.y = 3.2;
  beacon.name = 'npc_beacon';
  group.add(beacon);

  group.scale.setScalar(1.35);
  return group;
}
