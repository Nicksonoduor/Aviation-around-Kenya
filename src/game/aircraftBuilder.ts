import * as THREE from 'three';
import { createPilotCharacter, PilotRig } from './characterBuilder';
import { AircraftConfig, LiveryId, PilotConfig } from './types';

interface LiveryPalette {
  fuselageUpper: string;
  fuselageBelly: string;
  wing: string;
  tailTop: string;
  rudder: string;
  stripeColor: string;
  noseCap: string;
  hasRescueText: boolean;
}

export const LIVERY_PALETTES: Record<LiveryId, LiveryPalette> = {
  signature_slate: {
    fuselageUpper: '#5f6770',
    fuselageBelly: '#d8dde3',
    wing: '#f1f4f7',
    tailTop: '#f1f4f7',
    rudder: '#f4f6f8',
    stripeColor: '#1e293b',
    noseCap: '#5f6770',
    hasRescueText: false,
  },
  search_rescue: {
    fuselageUpper: '#5c646d',
    fuselageBelly: '#e2e8f0',
    wing: '#f8fafc',
    tailTop: '#f97316',
    rudder: '#f97316',
    stripeColor: '#f97316',
    noseCap: '#ea580c',
    hasRescueText: true,
  },
  pearl_prototype: {
    fuselageUpper: '#cbd5e1',
    fuselageBelly: '#f8fafc',
    wing: '#ffffff',
    tailTop: '#ffffff',
    rudder: '#f1f5f9',
    stripeColor: '#475569',
    noseCap: '#cbd5e1',
    hasRescueText: false,
  },
  savannah_gold: {
    fuselageUpper: '#3f4a3c',
    fuselageBelly: '#e7e5e4',
    wing: '#f5f0e1',
    tailTop: '#d97706',
    rudder: '#f59e0b',
    stripeColor: '#d97706',
    noseCap: '#d97706',
    hasRescueText: true,
  },
  nairobi_cobalt: {
    fuselageUpper: '#1e3a8a',
    fuselageBelly: '#e2e8f0',
    wing: '#f8fafc',
    tailTop: '#0284c7',
    rudder: '#38bdf8',
    stripeColor: '#0ea5e9',
    noseCap: '#1d4ed8',
    hasRescueText: false,
  },
  crimson_aerobatic: {
    fuselageUpper: '#991b1b',
    fuselageBelly: '#f1f5f9',
    wing: '#f8fafc',
    tailTop: '#dc2626',
    rudder: '#ef4444',
    stripeColor: '#ef4444',
    noseCap: '#b91c1c',
    hasRescueText: false,
  },
};

function createWingLiveryTexture(palette: LiveryPalette, customAccent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = palette.wing;
  ctx.fillRect(0, 0, 512, 512);

  const accent = palette.hasRescueText ? palette.stripeColor : customAccent;
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 72, 512);
  ctx.fillStyle = '#334155';
  ctx.fillRect(72, 0, 16, 512);

  ctx.save();
  ctx.translate(320, 260);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-28, 36);
  ctx.lineTo(0, -38);
  ctx.lineTo(28, 36);
  ctx.moveTo(-20, 12);
  ctx.lineTo(20, 12);
  ctx.stroke();
  ctx.restore();

  if (palette.hasRescueText) {
    ctx.save();
    ctx.translate(220, 340);
    ctx.fillStyle = palette.stripeColor;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SEARCH & RESCUE', 0, 0);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('KENYA AIRWAYS SURVEY', 0, 32);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodPropTexture(propType: AircraftConfig['propeller']): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  if (propType === 'carved_wood') {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#c69354');
    grad.addColorStop(0.5, '#dfba84');
    grad.addColorStop(1, '#b78244');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = 'rgba(92, 54, 18, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 6; y < 64; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(80, y + 4, 170, y - 4, 256, y);
      ctx.stroke();
    }
  } else if (propType === 'carbon_blade') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 18, 64);
    ctx.fillRect(238, 0, 18, 64);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, 0, 32, 64);
    ctx.fillRect(224, 0, 32, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface AircraftRig {
  group: THREE.Group;
  canopy: THREE.Mesh;
  propellerGroup: THREE.Group;
  propBlurDisc: THREE.Mesh;
  extraSpinners: THREE.Object3D[];
  rotorSpinners: THREE.Object3D[];
  jetFlames: THREE.Mesh[];
  leftAileron: THREE.Mesh;
  rightAileron: THREE.Mesh;
  elevator: THREE.Mesh;
  rudder: THREE.Mesh;
  gimbalTurret: THREE.Group | null;
  pilotRig: PilotRig;
  dispose: () => void;
}

// Forward direction of aircraft is -Z, Right wing is +X, Up is +Y
export function buildCustomAircraft(
  config: AircraftConfig,
  pilotConfig: PilotConfig
): AircraftRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const palette = LIVERY_PALETTES[config.livery];
  const model = config.vehicleModel ?? 'savannah_scout';

  const upperMat = new THREE.MeshPhysicalMaterial({
    color: palette.fuselageUpper,
    roughness: 0.34,
    metalness: 0.18,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: palette.fuselageBelly,
    roughness: 0.42,
    metalness: 0.08,
  });
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: palette.noseCap,
    roughness: 0.3,
    metalness: 0.2,
    clearcoat: 0.7,
  });
  const wingTex = createWingLiveryTexture(palette, config.customAccent);
  const wingMat = new THREE.MeshPhysicalMaterial({
    map: wingTex,
    roughness: 0.35,
    metalness: 0.1,
    clearcoat: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: config.livery === 'search_rescue' ? '#f97316' : config.customAccent,
    roughness: 0.35,
    metalness: 0.15,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.22,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.42,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.9,
    metalness: 0.05,
  });
  const tailTopMat = new THREE.MeshPhysicalMaterial({
    color: palette.tailTop,
    roughness: 0.34,
    metalness: 0.12,
    clearcoat: 0.5,
  });
  const rudderMat = new THREE.MeshStandardMaterial({
    color: palette.rudder,
    roughness: 0.38,
  });
  const propTex = createWoodPropTexture(config.propeller);
  const propMat = new THREE.MeshStandardMaterial({
    map: propTex,
    roughness: config.propeller === 'carved_wood' ? 0.42 : 0.28,
    metalness: config.propeller === 'carved_wood' ? 0.05 : 0.35,
  });

  disposables.push(
    upperMat,
    bellyMat,
    noseMat,
    wingTex,
    wingMat,
    accentMat,
    metalMat,
    darkMetalMat,
    tireMat,
    tailTopMat,
    rudderMat,
    propTex,
    propMat
  );

  const extraSpinners: THREE.Object3D[] = [];
  const rotorSpinners: THREE.Object3D[] = [];
  const jetFlames: THREE.Mesh[] = [];

  const isTwin = model === 'kifaru_twin';
  const isGlider = model === 'maasai_glider';
  const isJet = model === 'jambo_jet';
  const isVtol = model === 'harambee_vtol';

  // 1. Sculpted Fuselage tailored per vehicle
  if (isTwin) {
    // Boxy rugged Kenyan bush utility cabin
    const cabinGeo = new THREE.BoxGeometry(0.98, 0.96, 2.75);
    const cabin = new THREE.Mesh(cabinGeo, upperMat);
    cabin.position.set(0, 0.04, -0.2);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    root.add(cabin);
    disposables.push(cabinGeo);

    const noseGeo = new THREE.BoxGeometry(0.84, 0.66, 0.92);
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.position.set(0, -0.06, -1.96);
    nose.castShadow = true;
    root.add(nose);
    disposables.push(noseGeo);

    const boomGeo = new THREE.CylinderGeometry(0.16, 0.42, 1.85, 16);
    boomGeo.rotateX(Math.PI / 2);
    const boom = new THREE.Mesh(boomGeo, upperMat);
    boom.position.set(0, 0.14, 1.98);
    boom.castShadow = true;
    root.add(boom);
    disposables.push(boomGeo);

    const bellyGeo = new THREE.BoxGeometry(0.96, 0.22, 2.8);
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, -0.42, -0.2);
    root.add(belly);
    disposables.push(bellyGeo);
  } else {
    const lathePoints: THREE.Vector2[] = isGlider
      ? [
          new THREE.Vector2(0.01, -2.25),
          new THREE.Vector2(0.19, -2.05),
          new THREE.Vector2(0.32, -1.6),
          new THREE.Vector2(0.38, -0.95),
          new THREE.Vector2(0.4, -0.35),
          new THREE.Vector2(0.32, 0.4),
          new THREE.Vector2(0.2, 1.15),
          new THREE.Vector2(0.12, 1.95),
          new THREE.Vector2(0.07, 2.65),
          new THREE.Vector2(0.02, 2.85),
        ]
      : isJet
        ? [
            new THREE.Vector2(0.01, -2.55),
            new THREE.Vector2(0.2, -2.2),
            new THREE.Vector2(0.38, -1.65),
            new THREE.Vector2(0.47, -1.0),
            new THREE.Vector2(0.49, -0.3),
            new THREE.Vector2(0.46, 0.45),
            new THREE.Vector2(0.38, 1.25),
            new THREE.Vector2(0.26, 2.05),
            new THREE.Vector2(0.14, 2.55),
            new THREE.Vector2(0.03, 2.75),
          ]
        : [
            new THREE.Vector2(0.01, -2.1),
            new THREE.Vector2(0.24, -1.95),
            new THREE.Vector2(0.38, -1.55),
            new THREE.Vector2(0.46, -0.95),
            new THREE.Vector2(0.49, -0.35),
            new THREE.Vector2(0.45, 0.35),
            new THREE.Vector2(0.34, 1.05),
            new THREE.Vector2(0.21, 1.75),
            new THREE.Vector2(0.11, 2.35),
            new THREE.Vector2(0.02, 2.55),
          ];

    const fuselageGeo = new THREE.LatheGeometry(lathePoints, 22);
    fuselageGeo.rotateX(Math.PI / 2);
    fuselageGeo.scale(isVtol ? 1.12 : 1.0, isVtol ? 1.06 : 0.96, 1.0);
    const fuselage = new THREE.Mesh(fuselageGeo, upperMat);
    fuselage.castShadow = true;
    fuselage.receiveShadow = true;
    root.add(fuselage);
    disposables.push(fuselageGeo);

    const noseGeo = new THREE.LatheGeometry(lathePoints.slice(0, 4), 20);
    noseGeo.rotateX(Math.PI / 2);
    noseGeo.scale(isVtol ? 1.135 : 1.015, isVtol ? 1.075 : 0.975, 1.0);
    const noseCowling = new THREE.Mesh(noseGeo, noseMat);
    noseCowling.castShadow = true;
    root.add(noseCowling);
    disposables.push(noseGeo);

    const bellyGeo = new THREE.CapsuleGeometry(isGlider ? 0.28 : 0.34, 1.75, 8, 18);
    bellyGeo.rotateX(Math.PI / 2);
    bellyGeo.scale(0.96, 0.55, 1.0);
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, -0.24, -0.22);
    belly.castShadow = true;
    root.add(belly);
    disposables.push(bellyGeo);
  }

  // Side accent stripe
  const stripeGeo = new THREE.BoxGeometry(isTwin ? 1.01 : isGlider ? 0.82 : 1.02, 0.1, 2.7);
  const stripe = new THREE.Mesh(stripeGeo, accentMat);
  stripe.position.set(0, -0.04, 0.02);
  root.add(stripe);
  disposables.push(stripeGeo);

  // 2. Cockpit Interior + Miniature Pilot + Translucent Bubble Canopy
  const seatGeo = new THREE.BoxGeometry(0.42, 0.36, 0.38);
  const seat = new THREE.Mesh(seatGeo, darkMetalMat);
  seat.position.set(0, isTwin ? 0.14 : 0.06, -0.26);
  root.add(seat);
  disposables.push(seatGeo);

  const dashGeo = new THREE.BoxGeometry(0.46, 0.18, 0.2);
  const dash = new THREE.Mesh(dashGeo, darkMetalMat);
  dash.position.set(0, isTwin ? 0.28 : 0.2, -0.82);
  root.add(dash);
  disposables.push(dashGeo);

  const pilotRig = createPilotCharacter(pilotConfig);
  pilotRig.group.position.set(0, isTwin ? 0.22 : 0.12, isTwin ? -0.45 : -0.34);
  pilotRig.group.rotation.y = Math.PI; // face -Z (forward)
  root.add(pilotRig.group);

  const canopyGeo = new THREE.SphereGeometry(0.45, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58);
  canopyGeo.scale(isGlider ? 0.78 : 0.88, 0.85, isJet ? 2.35 : 2.15);
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.15,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, isTwin ? 0.42 : 0.25, isTwin ? -0.42 : -0.28);
  canopy.renderOrder = 3;
  root.add(canopy);
  disposables.push(canopyGeo, canopyMat);

  // 3. Wings tailored per vehicle
  const wingSpanEach = isGlider ? 4.35 : isTwin ? 3.25 : isJet ? 2.55 : isVtol ? 2.65 : 2.75;
  const wingSweepBack = isJet ? 0.92 : isGlider ? 0.18 : 0.08;
  const wingChordRoot = isJet ? 1.12 : isTwin ? 1.06 : isGlider ? 0.68 : 0.96;
  const wingChordTip = isGlider ? 0.34 : isJet ? 0.56 : 0.62;
  const wingMountY = isTwin || isVtol ? 0.44 : isGlider ? 0.12 : -0.06;
  const wingMountZ = isJet ? 0.15 : -0.28;

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -wingChordRoot * 0.52);
  wingShape.lineTo(wingSpanEach, wingSweepBack - wingChordTip * 0.5);
  wingShape.lineTo(wingSpanEach, wingSweepBack + wingChordTip * 0.5);
  wingShape.lineTo(0, wingChordRoot * 0.48);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    steps: 2,
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  const posAttr = wingGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const pz = posAttr.getZ(i);
    uvArr[i * 2] = 1 - Math.min(1, Math.max(0, px / wingSpanEach));
    uvArr[i * 2 + 1] = Math.min(1, Math.max(0, (pz + 0.6) / 1.4));
  }
  wingGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  disposables.push(wingGeo);

  const dihedral = isGlider ? 0.075 : isTwin ? 0.015 : 0.035;
  const wingOffsetX = isTwin ? 0.46 : 0.32;

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(wingOffsetX, wingMountY, wingMountZ);
  rightWing.rotation.z = dihedral;
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  root.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;
  leftWing.position.set(-wingOffsetX, wingMountY, wingMountZ);
  leftWing.rotation.z = -dihedral;
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  root.add(leftWing);

  // High-wing strut braces for Kifaru Twin Bush
  if (isTwin) {
    const braceGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.28, 8);
    disposables.push(braceGeo);
    [-1, 1].forEach((side) => {
      const brace = new THREE.Mesh(braceGeo, darkMetalMat);
      brace.position.set(side * 1.15, 0.06, -0.25);
      brace.rotation.z = side * -0.95;
      root.add(brace);
    });
  }

  // Wing-top actuator rails on Savannah Scout & Glider
  if (!isJet && !isVtol) {
    const railGeo = new THREE.BoxGeometry(1.15, 0.04, 0.11);
    const railPinGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.05, 10);
    railPinGeo.rotateZ(Math.PI / 2);
    disposables.push(railGeo, railPinGeo);
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(railGeo, darkMetalMat);
      rail.position.set(side * 1.58, wingMountY + 0.1, wingMountZ);
      rail.rotation.z = side * dihedral;
      root.add(rail);

      const rod = new THREE.Mesh(railPinGeo, metalMat);
      rod.position.set(side * 1.58, wingMountY + 0.115, wingMountZ);
      rod.rotation.z = side * dihedral;
      root.add(rod);
    });
  }

  // Animated Ailerons
  const aileronGeo = new THREE.BoxGeometry(1.05, 0.045, 0.16);
  disposables.push(aileronGeo);
  const aileronX = wingOffsetX + wingSpanEach * 0.68;
  const aileronY = wingMountY + Math.sin(dihedral) * (wingSpanEach * 0.68);
  const aileronZ = wingMountZ + wingSweepBack * 0.68 + 0.34;

  const leftAileron = new THREE.Mesh(aileronGeo, wingMat);
  leftAileron.position.set(-aileronX, aileronY, aileronZ);
  root.add(leftAileron);

  const rightAileron = new THREE.Mesh(aileronGeo, wingMat);
  rightAileron.position.set(aileronX, aileronY, aileronZ);
  root.add(rightAileron);

  // Wingtips (Upturned Winglets or Flat Caps)
  const tipX = wingOffsetX + wingSpanEach;
  const tipY = wingMountY + Math.sin(dihedral) * wingSpanEach;
  const tipZ = wingMountZ + wingSweepBack;

  if (config.wingTips === 'winglets' && !isVtol) {
    const wingletShape = new THREE.Shape();
    wingletShape.moveTo(0, 0);
    wingletShape.lineTo(0.24, 0.42);
    wingletShape.lineTo(0.42, 0.42);
    wingletShape.lineTo(0.32, 0);
    wingletShape.closePath();

    const wingletGeo = new THREE.ExtrudeGeometry(wingletShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    wingletGeo.rotateY(Math.PI / 2);
    disposables.push(wingletGeo);

    [-1, 1].forEach((side) => {
      const wlet = new THREE.Mesh(wingletGeo, accentMat);
      wlet.position.set(side * (tipX - 0.04), tipY + 0.04, tipZ + 0.14);
      wlet.rotation.z = side * -0.28;
      wlet.castShadow = true;
      root.add(wlet);
    });
  } else if (!isVtol) {
    const tipCapGeo = new THREE.BoxGeometry(0.16, 0.085, wingChordTip);
    disposables.push(tipCapGeo);
    [-1, 1].forEach((side) => {
      const cap = new THREE.Mesh(tipCapGeo, accentMat);
      cap.position.set(side * (tipX + 0.02), tipY, tipZ);
      cap.rotation.z = side * dihedral;
      root.add(cap);
    });
  }

  // 4. Tail Assembly (Swept T-Tail or Twin Fin)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.75, 0);
  finShape.lineTo(1.02, isJet ? 1.18 : 1.06);
  finShape.lineTo(0.56, isJet ? 1.18 : 1.06);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  finGeo.rotateY(-Math.PI / 2);
  finGeo.translate(0.035, 0, isTwin ? 1.85 : 1.65);
  const verticalFin = new THREE.Mesh(finGeo, upperMat);
  verticalFin.castShadow = true;
  root.add(verticalFin);
  disposables.push(finGeo);

  const rudderGeo = new THREE.BoxGeometry(0.055, 0.96, 0.24);
  const rudder = new THREE.Mesh(rudderGeo, rudderMat);
  rudder.position.set(0, 0.56, isTwin ? 2.74 : 2.54);
  rudder.rotation.x = -0.22;
  root.add(rudder);
  disposables.push(rudderGeo);

  const hStabGeo = new THREE.BoxGeometry(isTwin ? 2.25 : 1.95, 0.06, 0.44);
  const hStab = new THREE.Mesh(hStabGeo, tailTopMat);
  hStab.position.set(0, isJet ? 1.16 : 1.08, isTwin ? 2.56 : 2.38);
  hStab.castShadow = true;
  root.add(hStab);
  disposables.push(hStabGeo);

  const elevatorGeo = new THREE.BoxGeometry(isTwin ? 2.15 : 1.88, 0.045, 0.16);
  const elevator = new THREE.Mesh(elevatorGeo, tailTopMat);
  elevator.position.set(0, isJet ? 1.16 : 1.08, isTwin ? 2.84 : 2.66);
  root.add(elevator);
  disposables.push(elevatorGeo);

  // 5. Vehicle-Specific Propulsion Assemblies
  const propellerGroup = new THREE.Group();
  propellerGroup.position.set(0, -0.02, isTwin ? -2.44 : isGlider ? -2.3 : -2.22);
  root.add(propellerGroup);

  const discGeo = new THREE.CircleGeometry(isGlider ? 0.56 : 0.75, 28);
  const discMat = new THREE.MeshBasicMaterial({
    color: config.propeller === 'carved_wood' ? 0xd9a86c : 0x94a3b8,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const propBlurDisc = new THREE.Mesh(discGeo, discMat);
  propBlurDisc.position.copy(propellerGroup.position);
  root.add(propBlurDisc);
  disposables.push(discGeo, discMat);

  const bladeGeo = new THREE.BoxGeometry(isGlider ? 1.1 : 1.48, 0.11, 0.025);
  const spinnerGeo = new THREE.ConeGeometry(0.08, 0.16, 16);
  spinnerGeo.rotateX(-Math.PI / 2);
  disposables.push(bladeGeo, spinnerGeo);

  if (isTwin) {
    // Twin wing-mounted engine nacelles + twin spinning props (hide nose spinner)
    propellerGroup.visible = false;
    propBlurDisc.visible = false;

    const nacGeo = new THREE.CylinderGeometry(0.21, 0.24, 1.12, 16);
    nacGeo.rotateX(Math.PI / 2);
    const twinBladeGeo = new THREE.BoxGeometry(1.28, 0.1, 0.025);
    disposables.push(nacGeo, twinBladeGeo);

    [-1.42, 1.42].forEach((nx) => {
      const nac = new THREE.Mesh(nacGeo, noseMat);
      nac.position.set(nx, 0.36, -0.52);
      nac.castShadow = true;
      root.add(nac);

      const pGrp = new THREE.Group();
      pGrp.position.set(nx, 0.36, -1.12);
      const b = new THREE.Mesh(twinBladeGeo, propMat);
      b.castShadow = true;
      const sp = new THREE.Mesh(spinnerGeo, metalMat);
      sp.position.z = -0.05;
      pGrp.add(b, sp);
      root.add(pGrp);
      extraSpinners.push(pGrp);
    });
  } else if (isJet) {
    // Twin rear turbofan pods + glowing exhaust cones (no nose propeller!)
    propellerGroup.visible = false;
    propBlurDisc.visible = false;

    const podGeo = new THREE.CylinderGeometry(0.24, 0.21, 1.48, 18);
    podGeo.rotateX(Math.PI / 2);
    const intakeRingGeo = new THREE.TorusGeometry(0.23, 0.035, 10, 20);
    const flameGeo = new THREE.ConeGeometry(0.16, 0.65, 14);
    flameGeo.rotateX(Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.78,
    });
    disposables.push(podGeo, intakeRingGeo, flameGeo, flameMat);

    [-0.68, 0.68].forEach((jx) => {
      const pod = new THREE.Mesh(podGeo, upperMat);
      pod.position.set(jx, 0.18, 1.15);
      pod.castShadow = true;
      root.add(pod);

      const intake = new THREE.Mesh(intakeRingGeo, metalMat);
      intake.position.set(jx, 0.18, 0.42);
      root.add(intake);

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(jx, 0.18, 2.08);
      root.add(flame);
      jetFlames.push(flame);
    });
  } else if (isVtol) {
    // Nose sustainer + Dual wingtip tilt-rotor nacelles & overhead spinning 3-blade rotors
    const blade = new THREE.Mesh(bladeGeo, propMat);
    blade.scale.setScalar(0.7);
    const spinner = new THREE.Mesh(spinnerGeo, metalMat);
    spinner.position.z = -0.05;
    propellerGroup.add(blade, spinner);

    const vtolPodGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.92, 14);
    const rotorBladeGeo = new THREE.BoxGeometry(2.15, 0.025, 0.12);
    const rotorHubGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.16, 12);
    const rotorDiscGeo = new THREE.CircleGeometry(1.12, 24);
    rotorDiscGeo.rotateX(-Math.PI / 2);
    const rotorDiscMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(vtolPodGeo, rotorBladeGeo, rotorHubGeo, rotorDiscGeo, rotorDiscMat);

    [-1, 1].forEach((side) => {
      const px = side * (tipX - 0.05);
      const py = tipY + 0.06;
      const pz = tipZ;

      const pod = new THREE.Mesh(vtolPodGeo, accentMat);
      pod.position.set(px, py, pz);
      pod.rotation.x = 0.28; // tilted forward-upward for hybrid cruise
      pod.castShadow = true;
      root.add(pod);

      const rGroup = new THREE.Group();
      rGroup.position.set(px, py + 0.48, pz - 0.14);
      rGroup.rotation.x = 0.28;
      for (let k = 0; k < 3; k++) {
        const rb = new THREE.Mesh(rotorBladeGeo, darkMetalMat);
        rb.rotation.y = (k * Math.PI) / 3;
        rGroup.add(rb);
      }
      const rh = new THREE.Mesh(rotorHubGeo, metalMat);
      const rd = new THREE.Mesh(rotorDiscGeo, rotorDiscMat);
      rGroup.add(rh, rd);
      root.add(rGroup);
      rotorSpinners.push(rGroup);
    });
  } else {
    // Savannah Scout or Maasai Glider: exposed boxer engine (on Scout) + nose prop
    if (!isGlider) {
      const engineGroup = new THREE.Group();
      engineGroup.position.set(0, -0.02, -2.02);
      root.add(engineGroup);

      const crankcaseGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.26, 14);
      crankcaseGeo.rotateX(Math.PI / 2);
      const crankcase = new THREE.Mesh(crankcaseGeo, metalMat);
      engineGroup.add(crankcase);
      disposables.push(crankcaseGeo);

      const cylGeo = new THREE.BoxGeometry(0.24, 0.17, 0.19);
      const finRingGeo = new THREE.BoxGeometry(0.26, 0.19, 0.02);
      const exhaustGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8);
      disposables.push(cylGeo, finRingGeo, exhaustGeo);

      [-1, 1].forEach((side) => {
        const cyl = new THREE.Mesh(cylGeo, metalMat);
        cyl.position.set(side * 0.24, 0.01, 0.02);
        cyl.castShadow = true;
        engineGroup.add(cyl);

        for (let f = -2; f <= 2; f++) {
          const fin = new THREE.Mesh(finRingGeo, darkMetalMat);
          fin.position.set(side * 0.24, 0.01, 0.02 + f * 0.034);
          engineGroup.add(fin);
        }

        const exhaust = new THREE.Mesh(exhaustGeo, darkMetalMat);
        exhaust.position.set(side * 0.26, -0.14, 0.08);
        exhaust.rotation.x = 0.35;
        engineGroup.add(exhaust);
      });
    }

    const blade = new THREE.Mesh(bladeGeo, propMat);
    blade.castShadow = true;
    const spinner = new THREE.Mesh(spinnerGeo, metalMat);
    spinner.position.z = -0.05;
    propellerGroup.add(blade, spinner);
  }

  // 6. Tricycle Fixed Landing Gear
  const strutGeo = new THREE.CylinderGeometry(0.026, 0.022, 0.56, 8);
  const wheelGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.09, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12);
  hubGeo.rotateZ(Math.PI / 2);
  disposables.push(strutGeo, wheelGeo, hubGeo);

  const noseStrut = new THREE.Mesh(strutGeo, metalMat);
  noseStrut.position.set(0, -0.46, isJet ? -1.85 : -1.52);
  noseStrut.rotation.x = -0.18;
  root.add(noseStrut);
  const noseWheel = new THREE.Mesh(wheelGeo, tireMat);
  noseWheel.position.set(0, -0.72, isJet ? -1.89 : -1.56);
  noseWheel.scale.setScalar(0.82);
  root.add(noseWheel);
  const noseHub = new THREE.Mesh(hubGeo, metalMat);
  noseHub.position.copy(noseWheel.position);
  noseHub.scale.setScalar(0.82);
  root.add(noseHub);

  [-0.58, 0.58].forEach((mx) => {
    const mainStrut = new THREE.Mesh(strutGeo, darkMetalMat);
    mainStrut.position.set(mx * 0.72, -0.44, -0.2);
    mainStrut.rotation.z = mx > 0 ? 0.36 : -0.36;
    root.add(mainStrut);

    const mWheel = new THREE.Mesh(wheelGeo, tireMat);
    mWheel.position.set(mx, -0.68, -0.2);
    mWheel.castShadow = true;
    root.add(mWheel);

    const mHub = new THREE.Mesh(hubGeo, metalMat);
    mHub.position.copy(mWheel.position);
    root.add(mHub);
  });

  // 7. Customizable Belly Payload
  let gimbalTurret: THREE.Group | null = null;
  if (config.payload === 'gimbal_camera') {
    gimbalTurret = new THREE.Group();
    gimbalTurret.position.set(0, -0.42, -1.15);

    const mountGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.14, 12);
    const ballGeo = new THREE.SphereGeometry(0.14, 16, 14);
    const lensGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.05, 14);
    lensGeo.rotateX(Math.PI / 2);
    const glassLensMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      metalness: 0.3,
      roughness: 0.05,
      clearcoat: 1.0,
    });
    const mount = new THREE.Mesh(mountGeo, darkMetalMat);
    mount.position.y = 0.1;
    const ball = new THREE.Mesh(ballGeo, upperMat);
    const lens = new THREE.Mesh(lensGeo, glassLensMat);
    lens.position.set(0, -0.02, -0.12);
    gimbalTurret.add(mount, ball, lens);
    root.add(gimbalTurret);
    disposables.push(mountGeo, ballGeo, lensGeo, glassLensMat);
  } else if (config.payload === 'supply_crate') {
    const crateGeo = new THREE.BoxGeometry(0.36, 0.22, 0.56);
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    const crate = new THREE.Mesh(crateGeo, crateMat);
    crate.position.set(0, -0.44, -0.35);
    root.add(crate);
    disposables.push(crateGeo, crateMat);
  } else if (config.payload === 'turbo_scoop') {
    const scoopGeo = new THREE.CapsuleGeometry(0.13, 0.55, 6, 12);
    scoopGeo.rotateX(Math.PI / 2);
    const scoop = new THREE.Mesh(scoopGeo, accentMat);
    scoop.position.set(0, -0.38, -0.82);
    root.add(scoop);
    disposables.push(scoopGeo);
  }

  return {
    group: root,
    canopy,
    propellerGroup,
    propBlurDisc,
    extraSpinners,
    rotorSpinners,
    jetFlames,
    leftAileron,
    rightAileron,
    elevator,
    rudder,
    gimbalTurret,
    pilotRig,
    dispose: () => {
      pilotRig.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
