import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createNpcCharacterMesh } from './characterBuilder';
import {
  ABERDARE_FOREST_CENTER,
  AMBOSELI_CENTER,
  ARABUKO_FOREST_CENTER,
  BiomeId,
  CBD_CENTER,
  CHYULU_CENTER,
  DIANI_UKUNDA_CENTER,
  ELDORET_CENTER,
  EMBU_CENTER,
  fbm2D,
  FOURTEEN_FALLS_CENTER,
  GARISSA_CENTER,
  getBiomeAt,
  getTerrainHeight,
  HELLS_GATE_CENTER,
  HOMABAY_CENTER,
  HOME_CENTER,
  isCoastalOcean,
  isInsideUhuruLake,
  isLakeNaivasha,
  isLakeNakuru,
  isLakeTurkana,
  isLakeVictoria,
  ISIOLO_CENTER,
  JKIA_CENTER,
  KAKAMEGA_CENTER,
  KAKAMEGA_FOREST_CENTER,
  KARURA_CENTER,
  KENYAN_CRATERS_HOLES,
  KERICHO_CENTER,
  KISUMU_CENTER,
  KIT_MIKAYI_CENTER,
  KITALE_CENTER,
  KITUI_CENTER,
  LAKE_CENTER,
  LAKE_NAIVASHA_CENTER,
  LAKE_NAKURU_CENTER,
  LAMU_CENTER,
  LODWAR_CENTER,
  MACHAKOS_CENTER,
  MALINDI_CENTER,
  MANDERA_CENTER,
  MARA_CENTER,
  MARSABIT_CENTER,
  MAU_FOREST_CENTER,
  MERU_CENTER,
  MOMBASA_CENTER,
  MOYALE_CENTER,
  MT_ELGON_CENTER,
  MT_KENYA_CENTER,
  NAIROBI_PARK_CENTER,
  NAKURU_CENTER,
  NANYUKI_CENTER,
  NGONG_FOREST_CENTER,
  NGONG_HILLS_CENTER,
  NYERI_CENTER,
  RUNWAY_CENTER,
  SAMBURU_CENTER,
  SBLOCK_CENTER,
  THIKA_CENTER,
  TURKANA_CENTER,
  VOI_CENTER,
  WAJIR_CENTER,
  WATER_LEVEL,
  WESTLANDS_CENTER,
  WORLD_HALF,
} from './noise';
import { KENYAN_AIRPORTS, NPC_CHARACTERS } from './questSystem';
import {
  AiAircraftBlip,
  CollisionVolume,
  CrowdPersonHandle,
  DynamicCollisionObstacle,
  DynamicScenario,
  TimeOfDay,
  WeatherMode,
} from './types';

function createBuildingFacadeTexture(
  bgHex: string,
  windowHex: string,
  cols: number,
  rows: number,
  frameHex = '#cbd5e1'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 512);

  const cellW = 512 / cols;
  const cellH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = frameHex;
      ctx.fillRect(c * cellW + 3, r * cellH + 4, cellW - 6, cellH - 8);
      ctx.fillStyle = windowHex;
      ctx.fillRect(c * cellW + 6, r * cellH + 7, cellW - 12, cellH - 14);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(c * cellW + 8, r * cellH + 9, (cellW - 16) * 0.45, (cellH - 18) * 0.6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSignTexture(text: string, bg = '#cbd5e1', fg = '#0f172a'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = fg;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRunwayTexture(surface: 'tarmac' | 'murram', icao: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = surface === 'tarmac' ? '#272c35' : '#8d5336';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = surface === 'tarmac' ? 'rgba(255,255,255,0.035)' : 'rgba(60,25,10,0.14)';
  for (let i = 0; i < 650; i++) {
    ctx.fillRect(Math.random() * 1024, Math.random() * 256, 5, 2.5);
  }

  ctx.fillStyle = surface === 'tarmac' ? '#e2e8f0' : '#f5deb3';
  ctx.fillRect(0, 12, 1024, 6);
  ctx.fillRect(0, 238, 1024, 6);

  for (let x = 110; x < 910; x += 72) {
    ctx.fillRect(x, 124, 38, 8);
  }

  if (surface === 'tarmac') {
    for (let y = 32; y < 220; y += 26) {
      ctx.fillRect(24, y, 42, 14);
      ctx.fillRect(958, y, 42, 14);
    }
  }

  ctx.fillStyle = surface === 'tarmac' ? 'rgba(248,250,252,0.82)' : 'rgba(255,245,220,0.85)';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icao, 130, 128);
  ctx.fillText(icao, 894, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CloudNode {
  group: THREE.Group;
  layer: 'low' | 'mid' | 'high';
  baseY: number;
  baseScale: number;
  speedMult: number;
  phase: number;
}

interface AiFlightUnit {
  id: string;
  callsign: string;
  kind: 'jet' | 'twin_prop' | 'bush' | 'chopper' | 'glider';
  group: THREE.Group;
  prop?: THREE.Group;
  extraProps?: THREE.Object3D[];
  mainRotor?: THREE.Object3D;
  tailRotor?: THREE.Object3D;
  waypoints: Array<{ x: number; y: number; z: number }>;
  progress: number;
  speed: number;
  headingDeg: number;
}

interface CrowdUnit {
  id: string;
  label: string;
  role: string;
  activity: string;
  locationName: string;
  group: THREE.Group;
  originX: number;
  originZ: number;
  curX: number;
  curZ: number;
  baseY: number;
  walkRadius: number;
  speed: number;
  phase: number;
  isRunner?: boolean;
  panicTimer: number;
  panicDx: number;
  panicDz: number;
}

interface RoadVehicle {
  group: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  angle: number;
  t: number;
  speed: number;
  dir: 1 | -1;
  elevatedY?: number;
  isBusOrTruck: boolean;
}

export interface WorldHandles {
  group: THREE.Group;
  colliders: CollisionVolume[];
  queryCollidersNear: (x: number, z: number) => CollisionVolume[];
  getDynamicObstaclesNear: (x: number, z: number) => DynamicCollisionObstacle[];
  getAiTraffic: () => AiAircraftBlip[];
  getCrowdPeople: () => CrowdPersonHandle[];
  getNearestCrowdPerson: (px: number, pz: number, maxDist: number) => CrowdPersonHandle | null;
  scatterCrowdNear: (x: number, z: number, radius?: number) => void;
  update: (
    elapsed: number,
    dt: number,
    biomeId: BiomeId,
    scenario: DynamicScenario | null,
    windX: number,
    windZ: number,
    timeOfDay: TimeOfDay,
    playerX?: number,
    playerZ?: number,
    weatherMode?: WeatherMode
  ) => void;
  dispose: () => void;
}

export function buildNairobiWorld(maxAnisotropy: number): WorldHandles {
  const world = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: CollisionVolume[] = [];
  const COLLIDER_CELL_SIZE = 300;
  const colliderGrid = new Map<string, CollisionVolume[]>();

  const registerBoxCollider = (
    id: string,
    label: string,
    kind: CollisionVolume['kind'],
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number
  ) => {
    const vol: CollisionVolume = {
      id,
      label,
      kind,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY: cy - h / 2,
      maxY: cy + h / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    };
    colliders.push(vol);
    const gx0 = Math.floor(vol.minX / COLLIDER_CELL_SIZE);
    const gx1 = Math.floor(vol.maxX / COLLIDER_CELL_SIZE);
    const gz0 = Math.floor(vol.minZ / COLLIDER_CELL_SIZE);
    const gz1 = Math.floor(vol.maxZ / COLLIDER_CELL_SIZE);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const key = `${gx},${gz}`;
        let bucket = colliderGrid.get(key);
        if (!bucket) {
          bucket = [];
          colliderGrid.set(key, bucket);
        }
        bucket.push(vol);
      }
    }
  };

  const nearbyColliderScratch: CollisionVolume[] = [];
  const seenColliderIds = new Set<string>();
  const queryCollidersNear = (x: number, z: number): CollisionVolume[] => {
    nearbyColliderScratch.length = 0;
    seenColliderIds.clear();
    const gx0 = Math.floor((x - 8) / COLLIDER_CELL_SIZE);
    const gx1 = Math.floor((x + 8) / COLLIDER_CELL_SIZE);
    const gz0 = Math.floor((z - 8) / COLLIDER_CELL_SIZE);
    const gz1 = Math.floor((z + 8) / COLLIDER_CELL_SIZE);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const bucket = colliderGrid.get(`${gx},${gz}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const c = bucket[i];
          if (!seenColliderIds.has(c.id)) {
            seenColliderIds.add(c.id);
            nearbyColliderScratch.push(c);
          }
        }
      }
    }
    return nearbyColliderScratch;
  };

  // Shared Geometries & Materials for Crowds
  const crowdLegGeo = new THREE.CapsuleGeometry(0.09, 0.45, 4, 6);
  const crowdTorsoGeo = new THREE.CylinderGeometry(0.2, 0.17, 0.54, 8);
  const crowdHeadGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const crowdArmGeo = new THREE.CapsuleGeometry(0.065, 0.36, 4, 5);
  const suitcaseGeo = new THREE.BoxGeometry(0.26, 0.42, 0.18);
  const wandGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6);
  const skinTones = [0x4b2c1b, 0x5d3924, 0x6f452d, 0x8d5b3e, 0xd8a484];
  const shirtColors = [0xf8fafc, 0x0284c7, 0xe11d48, 0x16a34a, 0xf59e0b, 0x7c3aed, 0x334155, 0xec4899];
  const pantsMatDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const hiVisMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x65a30d, emissiveIntensity: 0.25, roughness: 0.5 });
  const wandMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.7 });
  const luggageMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const hairDarkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  disposables.push(
    crowdLegGeo,
    crowdTorsoGeo,
    crowdHeadGeo,
    crowdArmGeo,
    suitcaseGeo,
    wandGeo,
    pantsMatDark,
    hiVisMat,
    wandMat,
    luggageMat,
    hairDarkMat
  );

  const skinMats = skinTones.map((c) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });
    disposables.push(m);
    return m;
  });
  const shirtMats = shirtColors.map((c) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 });
    disposables.push(m);
    return m;
  });

  const basketGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.28, 8);
  const rodGeo = new THREE.CylinderGeometry(0.02, 0.03, 1.5, 5);
  const hatGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 10);
  const basketMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const khakiMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.82 });
  const runnerRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  disposables.push(basketGeo, rodGeo, hatGeo, basketMat, rodMat, khakiMat, runnerRedMat);

  const crowdUnits: CrowdUnit[] = [];
  const kenyanFirstNames = [
    'Wambui', 'Otieno', 'Kamau', 'Achieng', 'Kipchoge', 'Halima', 'Njoroge', 'Chebet',
    'Hassan', 'Muthoni', 'Omondi', 'Faith', 'Kiprop', 'Mutua', 'Akoth', 'Mwangi',
  ];

  type CrowdVariant =
    | 'visitor'
    | 'passenger'
    | 'marshaller'
    | 'vendor'
    | 'fisherman'
    | 'runner'
    | 'farmer'
    | 'ranger'
    | 'carver'
    | 'researcher';

  const spawnCrowdPerson = (
    x: number,
    z: number,
    variant: CrowdVariant,
    walkRadius: number,
    seed: number,
    locationName: string,
    customActivity?: string
  ) => {
    const g = new THREE.Group();
    const sMat = skinMats[seed % skinMats.length];
    const topMat =
      variant === 'marshaller'
        ? hiVisMat
        : variant === 'runner'
          ? runnerRedMat
          : variant === 'ranger'
            ? khakiMat
            : shirtMats[(seed * 3) % shirtMats.length];

    const lLeg = new THREE.Mesh(crowdLegGeo, pantsMatDark);
    lLeg.position.set(-0.11, 0.31, 0);
    const rLeg = new THREE.Mesh(crowdLegGeo, pantsMatDark);
    rLeg.position.set(0.11, 0.31, 0);
    const torso = new THREE.Mesh(crowdTorsoGeo, topMat);
    torso.position.y = 0.82;
    const head = new THREE.Mesh(crowdHeadGeo, sMat);
    head.position.y = 1.28;
    const hair = new THREE.Mesh(crowdHeadGeo, hairDarkMat);
    hair.scale.set(1.03, 0.6, 1.03);
    hair.position.set(0, 1.33, -0.02);

    const lArm = new THREE.Mesh(crowdArmGeo, topMat);
    lArm.position.set(-0.24, 0.84, 0);
    lArm.rotation.z = variant === 'marshaller' ? 0.8 : 0.14;
    const rArm = new THREE.Mesh(crowdArmGeo, topMat);
    rArm.position.set(0.24, 0.84, 0);
    rArm.rotation.z = variant === 'marshaller' ? -0.8 : -0.14;

    g.add(lLeg, rLeg, torso, head, hair, lArm, rArm);

    if (variant === 'passenger') {
      const bag = new THREE.Mesh(suitcaseGeo, luggageMat);
      bag.position.set(0.32, 0.25, 0.08);
      g.add(bag);
    } else if (variant === 'marshaller') {
      const w1 = new THREE.Mesh(wandGeo, wandMat);
      w1.position.set(-0.38, 1.12, 0);
      w1.rotation.z = 0.45;
      const w2 = new THREE.Mesh(wandGeo, wandMat);
      w2.position.set(0.38, 1.12, 0);
      w2.rotation.z = -0.45;
      g.add(w1, w2);
    } else if (variant === 'farmer' || variant === 'vendor') {
      const basket = new THREE.Mesh(basketGeo, basketMat);
      basket.position.set(0.28, 0.72, 0.12);
      g.add(basket);
    } else if (variant === 'fisherman') {
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.position.set(0.28, 1.05, -0.35);
      rod.rotation.x = -0.85;
      g.add(rod);
    } else if (variant === 'ranger' || variant === 'researcher') {
      const hat = new THREE.Mesh(hatGeo, variant === 'ranger' ? khakiMat : luggageMat);
      hat.position.set(0, 1.43, 0);
      g.add(hat);
    }

    const by = Math.max(0.1, getTerrainHeight(x, z));
    g.position.set(x, by, z);
    g.scale.setScalar(1.22);
    world.add(g);

    const roleMeta: Record<CrowdVariant, { role: string; defaultActivity: string }> = {
      marshaller: { role: 'Marshaller', defaultActivity: 'guiding aircraft along the yellow apron line' },
      passenger: { role: 'Passenger', defaultActivity: 'boarding Kenyan regional flights with luggage' },
      vendor: { role: 'Vendor', defaultActivity: 'selling fresh fruit, roasted maize, and spices' },
      fisherman: { role: 'Fisherman', defaultActivity: 'hauling tilapia & Nile perch nets along the pier' },
      runner: { role: 'Runner', defaultActivity: 'training high-altitude marathon intervals on the clay track' },
      farmer: { role: 'Farmer', defaultActivity: 'harvesting fresh green tea & sweet pineapples' },
      ranger: { role: 'Ranger', defaultActivity: 'tracking wildlife herds across the savannah plains' },
      carver: { role: 'Carver', defaultActivity: 'carving wooden acacia giraffes at the roadside stalls' },
      researcher: { role: 'Researcher', defaultActivity: 'monitoring Turkana wind turbines & fossil digs' },
      visitor: { role: 'Visitor', defaultActivity: 'strolling outdoors and watching aircraft fly low' },
    };

    const meta = roleMeta[variant];
    const firstName = kenyanFirstNames[seed % kenyanFirstNames.length];
    crowdUnits.push({
      id: `crowd_${crowdUnits.length}`,
      label: `${firstName} (${meta.role})`,
      role: meta.role,
      activity: customActivity ?? meta.defaultActivity,
      locationName,
      group: g,
      originX: x,
      originZ: z,
      curX: x,
      curZ: z,
      baseY: by,
      walkRadius,
      speed: variant === 'runner' ? 2.15 : variant === 'marshaller' ? 0.22 : 0.42 + (seed % 5) * 0.1,
      phase: seed * 1.37,
      isRunner: variant === 'runner',
      panicTimer: 0,
      panicDx: 0,
      panicDz: 0,
    });
  };

  // 1. Wide Sky Gradient Dome (6400m radius for 9600m Kenya)
  const skyGeo = new THREE.SphereGeometry(6600, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2563eb) },
      midColor: { value: new THREE.Color(0x7dd3fc) },
      horizonColor: { value: new THREE.Color(0xe0f2fe) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.02, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  world.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // Subtle glowing Sun Disc tracking player sky hemisphere
  const sunDiscGeo = new THREE.SphereGeometry(210, 14, 10);
  const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7, fog: false });
  const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
  sunDisc.position.set(2200, 2600, -1800);
  world.add(sunDisc);
  disposables.push(sunDiscGeo, sunDiscMat);

  // Outer Horizon Earth & Ocean Skirt (prevents any black edge void beyond WORLD_HALF)
  const horizonSkirtGeo = new THREE.PlaneGeometry(24000, 24000, 1, 1);
  horizonSkirtGeo.rotateX(-Math.PI / 2);
  const horizonSkirtMat = new THREE.MeshBasicMaterial({ color: 0x0b4f71 });
  const horizonSkirt = new THREE.Mesh(horizonSkirtGeo, horizonSkirtMat);
  horizonSkirt.position.y = -3.4;
  world.add(horizonSkirt);
  disposables.push(horizonSkirtGeo, horizonSkirtMat);

  // 2. Continuous 9600m x 9600m Kenyan National Terrain
  const terrainSize = WORLD_HALF * 2;
  const segments = 210;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segments, segments);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();
  const blendCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = getTerrainHeight(x, z);
    posAttr.setY(i, h);

    const lake = isInsideUhuruLake(x, z);
    const nakuruLake = isLakeNakuru(x, z);
    const turkanaLake = isLakeTurkana(x, z);
    const naivashaLake = isLakeNaivasha(x, z);
    const ocean = isCoastalOcean(x, z);
    const vic = isLakeVictoria(x, z);
    const biome = getBiomeAt(x, z);
    const distFromHub = Math.hypot(x, z);

    const inNaturalForest =
      Math.hypot(x - ABERDARE_FOREST_CENTER.x, z - ABERDARE_FOREST_CENTER.z) < 280 ||
      Math.hypot(x - MAU_FOREST_CENTER.x, z - MAU_FOREST_CENTER.z) < 310 ||
      Math.hypot(x - KAKAMEGA_FOREST_CENTER.x, z - KAKAMEGA_FOREST_CENTER.z) < 220 ||
      Math.hypot(x - ARABUKO_FOREST_CENTER.x, z - ARABUKO_FOREST_CENTER.z) < 190 ||
      Math.hypot(x - KARURA_CENTER.x, z - KARURA_CENTER.z) < 120 ||
      Math.hypot(x - NGONG_FOREST_CENTER.x, z - NGONG_FOREST_CENTER.z) < 125;

    if (h > 170) {
      const snowMix = Math.min(1, (h - 170) / 48);
      tmpColor.setHex(0x57534e).lerp(blendCol.setHex(0xf8fafc), snowMix);
    } else if (lake > 0.05 || ocean || vic || nakuruLake > 0.05 || turkanaLake > 0.05 || naivashaLake > 0.05) {
      tmpColor.setHex(ocean ? 0xe7cfa1 : nakuruLake > 0.05 ? 0xf9a8d4 : 0x8c7355);
    } else if (inNaturalForest) {
      tmpColor.setHex(0x14532d).lerp(blendCol.setHex(0x166534), 0.45);
    } else if (biome.id === 'karen_homestead') {
      const stripDist = Math.hypot(x - HOME_CENTER.x, z - HOME_CENTER.z);
      tmpColor.setHex(stripDist < 105 ? 0x3b7a34 : 0x4d7c2b);
    } else if (distFromHub < 520) {
      const parkDist = Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z);
      tmpColor.setHex(parkDist < 185 ? 0x558b2f : 0x64748b);
    } else if (biome.id === 'mombasa_coast' || biome.id === 'malindi_coast') {
      const beachMix = x > 3650 ? Math.min(1, (x - 3650) / 300) : 0;
      tmpColor.setHex(0x3f8f45).lerp(blendCol.setHex(0xe7cfa1), beachMix);
    } else if (biome.id === 'turkana_north') {
      tmpColor.setHex(0xc2935b).lerp(blendCol.setHex(0xa16207), Math.min(1, h / 45));
    } else if (biome.id === 'tsavo_voi') {
      tmpColor.setHex(0x9a4a2a).lerp(blendCol.setHex(0x846c2e), 0.35);
    } else if (biome.id === 'kisumu_lake') {
      tmpColor.setHex(0x3a8436).lerp(blendCol.setHex(0x65a30d), 0.35);
    } else if (biome.id === 'amboseli_kili') {
      const slopeMix = Math.min(1, Math.max(0, (h - 28) / 115));
      tmpColor.setHex(0xb8864b).lerp(blendCol.setHex(0x57534e), slopeMix);
    } else if (biome.id === 'mt_kenya' || biome.id === 'tea_highlands') {
      tmpColor.setHex(0x1f7a38).lerp(blendCol.setHex(0x4d9243), Math.min(1, h / 65));
    } else if (biome.id === 'rift_escarpment' || biome.id === 'nakuru_rift') {
      const cliffMix = Math.min(1, Math.max(0, (h - 24) / 58));
      tmpColor.setHex(0x5c7a38).lerp(blendCol.setHex(0x8d5b3c), cliffMix);
    } else {
      const grassMix = Math.min(1, Math.max(0, h / 35));
      tmpColor.setHex(0x9c8b3e).lerp(blendCol.setHex(0x6b7c32), 0.35 + grassMix * 0.4);
    }

    // Subtle procedural micro-contrast for richer natural earth/vegetation tone
    const microShade = 1.0 + fbm2D(x * 0.008, z * 0.008, 2) * 0.07;
    colors[i * 3] = Math.min(1, tmpColor.r * microShade);
    colors[i * 3 + 1] = Math.min(1, tmpColor.g * microShade);
    colors[i * 3 + 2] = Math.min(1, tmpColor.b * microShade);
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  world.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // 3. Water Bodies (Uhuru Lake, Lake Nakuru, Lake Turkana, Lake Victoria, Indian Ocean)
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b6e5c,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.9,
  });
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.88,
  });
  const turkanaMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d9488,
    roughness: 0.18,
    metalness: 0.14,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.88,
  });
  disposables.push(waterMat, oceanMat, turkanaMat);

  const uhuruWaterGeo = new THREE.PlaneGeometry(230, 155, 20, 16);
  uhuruWaterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(uhuruWaterGeo, waterMat);
  waterMesh.position.set(LAKE_CENTER.x, WATER_LEVEL, LAKE_CENTER.z);
  world.add(waterMesh);
  disposables.push(uhuruWaterGeo);

  const nakuruWaterGeo = new THREE.CircleGeometry(185, 28);
  nakuruWaterGeo.rotateX(-Math.PI / 2);
  const nakuruWater = new THREE.Mesh(nakuruWaterGeo, turkanaMat);
  nakuruWater.scale.set(1, 1, 0.68);
  nakuruWater.position.set(LAKE_NAKURU_CENTER.x, 11.2, LAKE_NAKURU_CENTER.z);
  world.add(nakuruWater);
  disposables.push(nakuruWaterGeo);

  const turkanaGeo = new THREE.PlaneGeometry(460, 1650, 10, 14);
  turkanaGeo.rotateX(-Math.PI / 2);
  const turkanaMesh = new THREE.Mesh(turkanaGeo, turkanaMat);
  turkanaMesh.position.set(TURKANA_CENTER.x, 2.2, TURKANA_CENTER.z - 190);
  world.add(turkanaMesh);
  disposables.push(turkanaGeo);

  const vicGeo = new THREE.PlaneGeometry(1400, 2100, 10, 10);
  vicGeo.rotateX(-Math.PI / 2);
  const vicMesh = new THREE.Mesh(vicGeo, oceanMat);
  vicMesh.position.set(-3250, WATER_LEVEL + 0.1, 200);
  world.add(vicMesh);
  disposables.push(vicGeo);

  const momGeo = new THREE.PlaneGeometry(1450, 7400, 12, 12);
  momGeo.rotateX(-Math.PI / 2);
  const momMesh = new THREE.Mesh(momGeo, oceanMat);
  momMesh.position.set(3560, WATER_LEVEL + 0.1, 0);
  world.add(momMesh);
  disposables.push(momGeo);

  // Lake Naivasha Freshwater Basin (Rift Valley)
  const naivashaWaterGeo = new THREE.CircleGeometry(116, 24);
  naivashaWaterGeo.rotateX(-Math.PI / 2);
  const naivashaWater = new THREE.Mesh(naivashaWaterGeo, turkanaMat);
  naivashaWater.scale.set(1, 1, 0.74);
  naivashaWater.position.set(LAKE_NAIVASHA_CENTER.x, 7.4, LAKE_NAIVASHA_CENTER.z);
  world.add(naivashaWater);
  disposables.push(naivashaWaterGeo);

  // Iconic Kenyan Rivers (Tana, Athi-Galana-Sabaki, Ewaso Ng'iro)
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.25,
    metalness: 0.12,
    transparent: true,
    opacity: 0.82,
  });
  disposables.push(riverMat);

  const riverGeos: THREE.BufferGeometry[] = [];
  const riverMatMatrix = new THREE.Matrix4();
  const riverQuat = new THREE.Quaternion();
  const riverEuler = new THREE.Euler();
  const riverPos = new THREE.Vector3();
  const riverScale = new THREE.Vector3(1, 1, 1);

  const addRiverPath = (points: Array<{ x: number; z: number }>, width: number) => {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const subSteps = 6;
      for (let s = 0; s < subSteps; s++) {
        const t0 = s / subSteps;
        const t1 = (s + 1) / subSteps;
        const x0 = THREE.MathUtils.lerp(a.x, b.x, t0);
        const z0 = THREE.MathUtils.lerp(a.z, b.z, t0);
        const x1 = THREE.MathUtils.lerp(a.x, b.x, t1);
        const z1 = THREE.MathUtils.lerp(a.z, b.z, t1);
        const mx = (x0 + x1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        const my = Math.max(WATER_LEVEL + 0.18, getTerrainHeight(mx, mz) + 0.25);
        const segLen = Math.hypot(x1 - x0, z1 - z0) + 6;
        const ang = Math.atan2(x1 - x0, z1 - z0);
        const rGeo = new THREE.PlaneGeometry(width, segLen);
        rGeo.rotateX(-Math.PI / 2);
        riverPos.set(mx, my, mz);
        riverEuler.set(0, ang, 0);
        riverQuat.setFromEuler(riverEuler);
        riverMatMatrix.compose(riverPos, riverQuat, riverScale);
        rGeo.applyMatrix4(riverMatMatrix);
        riverGeos.push(rGeo);
      }
    }
  };

  // Tana River: Mt. Kenya slopes -> Fourteen Falls / Thika -> Tana Delta near Lamu/Malindi
  addRiverPath(
    [
      { x: MT_KENYA_CENTER.x - 110, z: MT_KENYA_CENTER.z + 210 },
      { x: FOURTEEN_FALLS_CENTER.x, z: FOURTEEN_FALLS_CENTER.z },
      { x: 1420, z: -920 },
      { x: 2350, z: -1240 },
      { x: 2980, z: -1150 },
    ],
    22
  );

  // Athi-Galana-Sabaki River: Nairobi Park -> Fourteen Falls/Machakos -> Tsavo/Voi -> Malindi Estuary
  addRiverPath(
    [
      { x: NAIROBI_PARK_CENTER.x + 80, z: NAIROBI_PARK_CENTER.z },
      { x: MACHAKOS_CENTER.x + 160, z: MACHAKOS_CENTER.z + 240 },
      { x: VOI_CENTER.x + 120, z: VOI_CENTER.z - 280 },
      { x: MALINDI_CENTER.x - 20, z: MALINDI_CENTER.z - 220 },
    ],
    20
  );

  // Ewaso Ng'iro River: Aberdares/Nanyuki north into Samburu Palm Sanctuary
  addRiverPath(
    [
      { x: ABERDARE_FOREST_CENTER.x + 120, z: ABERDARE_FOREST_CENTER.z - 120 },
      { x: NANYUKI_CENTER.x - 40, z: NANYUKI_CENTER.z - 140 },
      { x: SAMBURU_CENTER.x, z: SAMBURU_CENTER.z },
      { x: 760, z: -2320 },
    ],
    18
  );

  if (riverGeos.length > 0) {
    const mergedRivers = mergeGeometries(riverGeos, false);
    riverGeos.forEach((g) => g.dispose());
    if (mergedRivers) {
      const riverMesh = new THREE.Mesh(mergedRivers, riverMat);
      world.add(riverMesh);
      disposables.push(mergedRivers);
    }
  }

  // Pink Flamingo Clusters on Lake Nakuru shore!
  const flamingoMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 });
  const flamingoGeo = new THREE.SphereGeometry(0.42, 6, 6);
  const flamingoInst = new THREE.InstancedMesh(flamingoGeo, flamingoMat, 96);
  const dummy = new THREE.Object3D();
  for (let f = 0; f < 96; f++) {
    const a = (f / 96) * Math.PI * 2;
    const r = 132 + (f % 5) * 6;
    dummy.position.set(
      LAKE_NAKURU_CENTER.x + Math.cos(a) * r,
      11.75,
      LAKE_NAKURU_CENTER.z + Math.sin(a) * r * 0.68
    );
    dummy.scale.set(0.8, 1.8, 0.8);
    dummy.updateMatrix();
    flamingoInst.setMatrixAt(f, dummy.matrix);
  }
  flamingoInst.instanceMatrix.needsUpdate = true;
  world.add(flamingoInst);
  disposables.push(flamingoMat, flamingoGeo);

  // 4. Uhuru Park Promenade, Nyayo Monument, Benches, Pedal Boats & Visitors
  const walkwayMat = new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.88 });
  const walkwayGeo = new THREE.RingGeometry(64, 72, 36, 1, -Math.PI * 0.1, Math.PI * 1.15);
  walkwayGeo.rotateX(-Math.PI / 2);
  const walkway = new THREE.Mesh(walkwayGeo, walkwayMat);
  walkway.position.set(LAKE_CENTER.x + 12, 0.25, LAKE_CENTER.z + 4);
  walkway.scale.set(1.28, 1, 0.84);
  world.add(walkway);

  const dockMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.82 });
  const dock = new THREE.Mesh(new THREE.BoxGeometry(12, 0.4, 5), dockMat);
  dock.position.set(LAKE_CENTER.x - 42, WATER_LEVEL + 0.45, LAKE_CENTER.z - 22);
  world.add(dock);
  registerBoxCollider('uhuru_dock', 'Uhuru Lake Timber Dock', 'building', LAKE_CENTER.x - 42, WATER_LEVEL + 0.65, LAKE_CENTER.z - 22, 12, 1.4, 5);

  const stonePlinthMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const monumentPlinth = new THREE.Mesh(new THREE.BoxGeometry(10, 2.2, 10), stonePlinthMat);
  monumentPlinth.position.set(LAKE_CENTER.x + 64, 1.1, LAKE_CENTER.z - 45);
  const monumentObelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.8, 16, 4), stonePlinthMat);
  monumentObelisk.rotation.y = Math.PI / 4;
  monumentObelisk.position.set(LAKE_CENTER.x + 64, 10, LAKE_CENTER.z - 45);
  world.add(monumentPlinth, monumentObelisk);
  registerBoxCollider('uhuru_monument', 'Uhuru Peace Monument', 'tower', LAKE_CENTER.x + 64, 9, LAKE_CENTER.z - 45, 6, 18, 6);

  const umbrellaColors = [0xef4444, 0xfacc15, 0x0ea5e9, 0x16a34a];
  const umbrellaMats = umbrellaColors.map((c) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });
    disposables.push(m);
    return m;
  });
  const sharedBenchGeo = new THREE.BoxGeometry(3.2, 0.65, 1.1);
  const sharedPoleGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6);
  const sharedUmbrellaGeo = new THREE.ConeGeometry(2.2, 1.0, 6);
  disposables.push(sharedBenchGeo, sharedPoleGeo, sharedUmbrellaGeo);

  for (let b = 0; b < 6; b++) {
    const bx = LAKE_CENTER.x - 52 + b * 22;
    const bz = LAKE_CENTER.z + 52 - Math.abs(b - 2.5) * 8;
    const bench = new THREE.Mesh(sharedBenchGeo, dockMat);
    bench.position.set(bx, 0.4, bz);
    const pole = new THREE.Mesh(sharedPoleGeo, stonePlinthMat);
    pole.position.set(bx, 1.4, bz + 0.8);
    const umb = new THREE.Mesh(sharedUmbrellaGeo, umbrellaMats[b % umbrellaMats.length]);
    umb.position.set(bx, 2.9, bz + 0.8);
    world.add(bench, pole, umb);
    registerBoxCollider(`uhuru_umb_${b}`, 'Uhuru Park Picnic Umbrella', 'building', bx, 1.8, bz + 0.4, 4.0, 3.6, 4.0);
  }
  disposables.push(walkwayMat, walkwayGeo, dockMat, stonePlinthMat);

  for (let v = 0; v < 24; v++) {
    const ang = -0.3 + (v / 24) * Math.PI * 1.3;
    const rad = 74 + (v % 3) * 7;
    const px = LAKE_CENTER.x + 10 + Math.cos(ang) * rad;
    const pz = LAKE_CENTER.z + 4 + Math.sin(ang) * (rad * 0.65);
    spawnCrowdPerson(px, pz, v % 5 === 0 ? 'vendor' : 'visitor', 4.5, v + 10, 'Uhuru Park');
  }

  const pedalBoats: THREE.Group[] = [];
  const boatYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const boatCanopyMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
  disposables.push(boatYellowMat, boatCanopyMat);

  [
    { x: LAKE_CENTER.x - 32, z: LAKE_CENTER.z - 16, rot: 0.4 },
    { x: LAKE_CENTER.x - 10, z: LAKE_CENTER.z + 12, rot: -0.9 },
    { x: LAKE_CENTER.x + 28, z: LAKE_CENTER.z - 6, rot: 2.1 },
  ].forEach((b) => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 1.8), boatYellowMat);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.15, 1.6), boatCanopyMat);
    roof.position.y = 1.25;
    boat.add(hull, roof);
    boat.position.set(b.x, WATER_LEVEL + 0.3, b.z);
    boat.rotation.y = b.rot;
    world.add(boat);
    pedalBoats.push(boat);
  });

  const funnelMat = new THREE.MeshStandardMaterial({ color: 0x5c3a2e, roughness: 0.78 });
  const whiteRoofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  disposables.push(funnelMat, whiteRoofMat);

  [
    { x: LAKE_CENTER.x - 24, z: LAKE_CENTER.z - 54, s: 1.15 },
    { x: LAKE_CENTER.x + 12, z: LAKE_CENTER.z - 58, s: 0.9 },
    { x: LAKE_CENTER.x + 36, z: LAKE_CENTER.z - 52, s: 0.95 },
  ].forEach((p, idx) => {
    const pav = new THREE.Group();
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2 * p.s, 1.6 * p.s, 6.2 * p.s, 14, 1, true),
      funnelMat
    );
    cone.material.side = THREE.DoubleSide;
    cone.position.y = 6.5 * p.s;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * p.s, 1.4 * p.s, 4.2 * p.s, 10), funnelMat);
    stem.position.y = 2.1 * p.s;
    pav.add(cone, stem);
    pav.position.set(p.x, 0, p.z);
    world.add(pav);
    registerBoxCollider(`pav_${idx}`, 'Uhuru Funnel Pavilion', 'building', p.x, 5 * p.s, p.z, 12 * p.s, 10 * p.s, 12 * p.s);
  });

  const wingCanopy = new THREE.Mesh(new THREE.BoxGeometry(26, 0.8, 7), whiteRoofMat);
  wingCanopy.position.set(LAKE_CENTER.x - 42, 4.2, LAKE_CENTER.z - 48);
  wingCanopy.rotation.z = 0.06;
  world.add(wingCanopy);
  registerBoxCollider('uhuru_wing_canopy', 'Uhuru Park Wing Canopy', 'building', LAKE_CENTER.x - 42, 4.2, LAKE_CENTER.z - 48, 26, 2.4, 7);

  // 5. S-Block & Event Courtyard
  const sBlockGroup = new THREE.Group();
  sBlockGroup.position.set(SBLOCK_CENTER.x, 0, SBLOCK_CENTER.z);
  world.add(sBlockGroup);

  const sBlockTex = createBuildingFacadeTexture('#e2e8f0', '#1e3a5f', 12, 4, '#cbd5e1');
  sBlockTex.anisotropy = maxAnisotropy;
  const sBlockMat = new THREE.MeshStandardMaterial({ map: sBlockTex, roughness: 0.72 });
  const sBlockMain = new THREE.Mesh(new THREE.BoxGeometry(58, 22, 18), sBlockMat);
  sBlockMain.position.set(0, 11, -18);
  sBlockGroup.add(sBlockMain);
  registerBoxCollider('sblock_main', 'S-Block Campus Building', 'building', SBLOCK_CENTER.x, 11, SBLOCK_CENTER.z - 18, 58, 22, 18);

  const chromeColMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.85, roughness: 0.22 });
  const redAwningMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
  const porticoSignTex = createSignTexture('S-BLOCK', '#cbd5e1', '#0f172a');
  const porticoSignMat = new THREE.MeshStandardMaterial({ map: porticoSignTex, roughness: 0.5 });
  disposables.push(sBlockTex, sBlockMat, chromeColMat, redAwningMat, porticoSignTex, porticoSignMat);

  [-6, 6].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 10, 16), chromeColMat);
    col.position.set(cx, 5, -5);
    sBlockGroup.add(col);
  });
  const porticoHeader = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 5.5), porticoSignMat);
  porticoHeader.position.set(0, 10.6, -5.5);
  sBlockGroup.add(porticoHeader);

  const porticoAwning = new THREE.Mesh(new THREE.BoxGeometry(11, 0.6, 5), redAwningMat);
  porticoAwning.position.set(0, 12.1, -6.5);
  porticoAwning.rotation.x = 0.14;
  sBlockGroup.add(porticoAwning);
  registerBoxCollider('sblock_portico', 'S-Block Portico & Pillars', 'building', SBLOCK_CENTER.x, 6.4, SBLOCK_CENTER.z - 5.5, 16, 12.8, 6.5);

  const carpetMat = new THREE.MeshStandardMaterial({ color: 0xc82828, roughness: 0.9 });
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(46, 54), carpetMat);
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.08, 22);
  sBlockGroup.add(carpet);

  const tentMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
  const marqueeRoof = new THREE.Mesh(new THREE.ConeGeometry(25, 8, 4), tentMat);
  marqueeRoof.rotation.y = Math.PI / 4;
  marqueeRoof.scale.set(1.2, 0.7, 1.0);
  marqueeRoof.position.set(14, 9.5, 22);
  sBlockGroup.add(marqueeRoof);
  registerBoxCollider('sblock_marquee', 'S-Block Marquee Tent', 'building', SBLOCK_CENTER.x + 14, 6.5, SBLOCK_CENTER.z + 22, 26, 13, 24);

  for (let i = 0; i < 6; i++) {
    const pagoda = new THREE.Mesh(new THREE.ConeGeometry(5.6, 4.4, 4), tentMat);
    pagoda.rotation.y = Math.PI / 4;
    pagoda.position.set(-14, 6.2, 4 + i * 9.5);
    sBlockGroup.add(pagoda);
    registerBoxCollider(`sblock_pagoda_${i}`, 'S-Block Pagoda Tent', 'building', SBLOCK_CENTER.x - 14, 4.2, SBLOCK_CENTER.z + 4 + i * 9.5, 8.2, 8.4, 8.2);
  }

  const blueGlassTex = createBuildingFacadeTexture('#f1f5f9', '#0284c7', 10, 6, '#e2e8f0');
  blueGlassTex.anisotropy = maxAnisotropy;
  const blueOfficeMat = new THREE.MeshStandardMaterial({ map: blueGlassTex, roughness: 0.45, metalness: 0.2 });
  const blueOffice = new THREE.Mesh(new THREE.BoxGeometry(44, 24, 18), blueOfficeMat);
  blueOffice.position.set(58, 12, -45);
  sBlockGroup.add(blueOffice);
  registerBoxCollider('sblock_blue', 'Campus Blue-Glass Annex', 'building', SBLOCK_CENTER.x + 58, 12, SBLOCK_CENTER.z - 45, 44, 24, 18);
  disposables.push(carpetMat, tentMat, blueGlassTex, blueOfficeMat);

  for (let s = 0; s < 16; s++) {
    spawnCrowdPerson(
      SBLOCK_CENTER.x - 14 + (s % 4) * 9,
      SBLOCK_CENTER.z + 4 + Math.floor(s / 4) * 10,
      'visitor',
      2.6,
      s + 30,
      'S-Block Courtyard'
    );
  }

  // 6. Nairobi CBD & Westlands Skylines + GTC Tower
  const cbdGroup = new THREE.Group();
  cbdGroup.position.set(CBD_CENTER.x, 0, CBD_CENTER.z);
  world.add(cbdGroup);

  const cbkGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.1,
    metalness: 0.45,
    roughness: 0.14,
    clearcoat: 1.0,
  });
  const cbkSailGeo = new THREE.CylinderGeometry(13, 18, 86, 16, 1, false, 0, Math.PI * 1.15);
  const cbkSail = new THREE.Mesh(cbkSailGeo, cbkGlassMat);
  cbkSail.position.set(-32, 43, 10);
  cbkSail.scale.set(0.75, 1, 1.35);
  cbdGroup.add(cbkSail);
  registerBoxCollider('cbk_sail', 'CBK Sail Tower', 'tower', CBD_CENTER.x - 32, 43, CBD_CENTER.z + 10, 22, 86, 36);

  const towerTex = createBuildingFacadeTexture('#e2e8f0', '#334155', 6, 18, '#f1f5f9');
  towerTex.anisotropy = maxAnisotropy;
  const towerMat = new THREE.MeshStandardMaterial({
    map: towerTex,
    emissive: 0xfef08a,
    emissiveMap: towerTex,
    emissiveIntensity: 0.05,
    roughness: 0.55,
  });
  const cbkWing = new THREE.Mesh(new THREE.BoxGeometry(18, 98, 16), towerMat);
  cbkWing.position.set(-14, 49, 4);
  cbdGroup.add(cbkWing);
  registerBoxCollider('cbk_wing', 'CBK Pension Tower', 'tower', CBD_CENTER.x - 14, 49, CBD_CENTER.z + 4, 18, 98, 16);

  const kiccMat = new THREE.MeshStandardMaterial({ color: 0xc29b7a, roughness: 0.78 });
  const kiccShaft = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.2, 82, 24), kiccMat);
  kiccShaft.position.set(36, 41, -18);
  const kiccCrown = new THREE.Mesh(new THREE.CylinderGeometry(18, 12, 6.5, 28), whiteRoofMat);
  kiccCrown.position.set(36, 84, -18);
  const kiccSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.8, 14, 8), chromeColMat);
  kiccSpire.position.set(36, 94, -18);
  const kiccAmphitheater = new THREE.Mesh(new THREE.ConeGeometry(22, 16, 20), kiccMat);
  kiccAmphitheater.position.set(16, 8, -32);
  cbdGroup.add(kiccShaft, kiccCrown, kiccSpire, kiccAmphitheater);
  registerBoxCollider('kicc_tower', 'KICC Tower & Helipad', 'tower', CBD_CENTER.x + 36, 46, CBD_CENTER.z - 18, 28, 92, 28);

  const timesBase = new THREE.Mesh(new THREE.BoxGeometry(20, 72, 18), towerMat);
  timesBase.position.set(66, 36, 22);
  const timesUpper = new THREE.Mesh(new THREE.BoxGeometry(14, 34, 14), towerMat);
  timesUpper.position.set(66, 89, 22);
  cbdGroup.add(timesBase, timesUpper);
  registerBoxCollider('times_tower', 'Times Tower Nairobi', 'tower', CBD_CENTER.x + 66, 53, CBD_CENTER.z + 22, 20, 106, 18);

  const britamSpire = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 14, 108, 4), cbkGlassMat);
  britamSpire.position.set(-68, 54, -26);
  britamSpire.rotation.y = Math.PI / 4;
  cbdGroup.add(britamSpire);
  registerBoxCollider('britam_tower', 'Upper Hill Britam Spire', 'tower', CBD_CENTER.x - 68, 54, CBD_CENTER.z - 26, 20, 108, 20);

  // Westlands GTC Glass Tower & Commercial Hub
  const gtcTower = new THREE.Mesh(new THREE.BoxGeometry(24, 118, 22), cbkGlassMat);
  gtcTower.position.set(WESTLANDS_CENTER.x, 59, WESTLANDS_CENTER.z);
  const gtcCrown = new THREE.Mesh(new THREE.CylinderGeometry(4, 10, 14, 6), whiteRoofMat);
  gtcCrown.position.set(WESTLANDS_CENTER.x, 125, WESTLANDS_CENTER.z);
  world.add(gtcTower, gtcCrown);
  registerBoxCollider('westlands_gtc', 'Westlands GTC Tower', 'tower', WESTLANDS_CENTER.x, 62, WESTLANDS_CENTER.z, 24, 124, 22);

  disposables.push(cbkGlassMat, cbkSailGeo, towerTex, towerMat, kiccMat);

  // 7. Instanced Urban City Blocks Across ALL Kenyan Cities & Towns!
  const cityBlockGeo = new THREE.BoxGeometry(1, 1, 1);
  const cityBlockMat = new THREE.MeshStandardMaterial({
    map: towerTex,
    roughness: 0.65,
    metalness: 0.12,
  });
  const roofCapGeo = new THREE.BoxGeometry(1.02, 0.12, 1.02);
  const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });

  const cityHubs = [
    { name: 'Nairobi CBD & Upper Hill', cx: CBD_CENTER.x + 15, cz: CBD_CENTER.z - 25, count: 48, spread: 210, minH: 18, maxH: 58, minW: 14, maxW: 26 },
    { name: 'Westlands & Kilimani', cx: WESTLANDS_CENTER.x, cz: WESTLANDS_CENTER.z, count: 30, spread: 175, minH: 16, maxH: 54, minW: 14, maxW: 24 },
    { name: 'Embakasi & Industrial Area', cx: 480, cz: 190, count: 24, spread: 190, minH: 10, maxH: 22, minW: 18, maxW: 34 },
    { name: 'Thika Town', cx: THIKA_CENTER.x, cz: THIKA_CENTER.z, count: 22, spread: 150, minH: 8, maxH: 24, minW: 12, maxW: 24 },
    { name: 'Nakuru City', cx: NAKURU_CENTER.x - 10, cz: NAKURU_CENTER.z + 95, count: 28, spread: 170, minH: 9, maxH: 28, minW: 12, maxW: 22 },
    { name: 'Eldoret City', cx: ELDORET_CENTER.x + 15, cz: ELDORET_CENTER.z + 95, count: 26, spread: 170, minH: 10, maxH: 30, minW: 12, maxW: 22 },
    { name: 'Kisumu City', cx: KISUMU_CENTER.x + 70, cz: KISUMU_CENTER.z + 100, count: 30, spread: 180, minH: 9, maxH: 32, minW: 12, maxW: 22 },
    { name: 'Nanyuki Town', cx: NANYUKI_CENTER.x - 20, cz: NANYUKI_CENTER.z + 90, count: 16, spread: 130, minH: 7, maxH: 16, minW: 10, maxW: 18 },
    { name: 'Machakos Town', cx: MACHAKOS_CENTER.x, cz: MACHAKOS_CENTER.z, count: 18, spread: 130, minH: 8, maxH: 18, minW: 11, maxW: 20 },
    { name: 'Voi Town', cx: VOI_CENTER.x, cz: VOI_CENTER.z, count: 16, spread: 125, minH: 7, maxH: 16, minW: 11, maxW: 19 },
    { name: 'Mombasa Island', cx: MOMBASA_CENTER.x + 185, cz: MOMBASA_CENTER.z + 110, count: 34, spread: 185, minH: 11, maxH: 38, minW: 12, maxW: 22 },
    { name: 'Malindi Coastal Town', cx: MALINDI_CENTER.x - 15, cz: MALINDI_CENTER.z + 95, count: 20, spread: 140, minH: 7, maxH: 18, minW: 10, maxW: 18 },
    { name: 'Lodwar Town', cx: LODWAR_CENTER.x, cz: LODWAR_CENTER.z + 85, count: 16, spread: 120, minH: 6, maxH: 14, minW: 10, maxW: 18 },
    { name: 'Garissa Town', cx: GARISSA_CENTER.x, cz: GARISSA_CENTER.z + 85, count: 16, spread: 125, minH: 6, maxH: 15, minW: 10, maxW: 18 },
    { name: 'Wajir Town', cx: WAJIR_CENTER.x, cz: WAJIR_CENTER.z + 85, count: 14, spread: 115, minH: 6, maxH: 13, minW: 10, maxW: 17 },
    { name: 'Mandera Town', cx: MANDERA_CENTER.x, cz: MANDERA_CENTER.z + 85, count: 14, spread: 110, minH: 6, maxH: 13, minW: 10, maxW: 17 },
    { name: 'Marsabit Town', cx: MARSABIT_CENTER.x, cz: MARSABIT_CENTER.z + 85, count: 14, spread: 115, minH: 6, maxH: 14, minW: 10, maxW: 18 },
    { name: 'Moyale Border Town', cx: MOYALE_CENTER.x, cz: MOYALE_CENTER.z + 80, count: 12, spread: 105, minH: 6, maxH: 13, minW: 10, maxW: 17 },
    { name: 'Isiolo Town', cx: ISIOLO_CENTER.x, cz: ISIOLO_CENTER.z + 90, count: 18, spread: 130, minH: 7, maxH: 17, minW: 10, maxW: 18 },
    { name: 'Meru Town', cx: MERU_CENTER.x, cz: MERU_CENTER.z + 85, count: 18, spread: 130, minH: 7, maxH: 18, minW: 10, maxW: 18 },
    { name: 'Embu Town', cx: EMBU_CENTER.x, cz: EMBU_CENTER.z + 85, count: 16, spread: 120, minH: 7, maxH: 16, minW: 10, maxW: 18 },
    { name: 'Nyeri Town', cx: NYERI_CENTER.x, cz: NYERI_CENTER.z + 85, count: 18, spread: 130, minH: 8, maxH: 20, minW: 10, maxW: 19 },
    { name: 'Kitui Town', cx: KITUI_CENTER.x, cz: KITUI_CENTER.z + 85, count: 15, spread: 120, minH: 6, maxH: 15, minW: 10, maxW: 18 },
    { name: 'Kakamega Town', cx: KAKAMEGA_CENTER.x, cz: KAKAMEGA_CENTER.z + 85, count: 18, spread: 130, minH: 7, maxH: 18, minW: 10, maxW: 18 },
    { name: 'Kitale Town', cx: KITALE_CENTER.x, cz: KITALE_CENTER.z + 85, count: 18, spread: 135, minH: 7, maxH: 19, minW: 10, maxW: 19 },
    { name: 'Kericho Town', cx: KERICHO_CENTER.x, cz: KERICHO_CENTER.z + 85, count: 18, spread: 130, minH: 7, maxH: 19, minW: 10, maxW: 19 },
    { name: 'Homa Bay Town', cx: HOMABAY_CENTER.x + 65, cz: HOMABAY_CENTER.z + 75, count: 15, spread: 120, minH: 6, maxH: 15, minW: 10, maxW: 18 },
    { name: 'Ukunda & Diani', cx: DIANI_UKUNDA_CENTER.x, cz: DIANI_UKUNDA_CENTER.z + 85, count: 16, spread: 125, minH: 6, maxH: 15, minW: 10, maxW: 18 },
    { name: 'Narok & Mara Gate', cx: MARA_CENTER.x + 120, cz: MARA_CENTER.z - 120, count: 14, spread: 115, minH: 6, maxH: 14, minW: 10, maxW: 17 },
  ];

  const totalCityBlocks = cityHubs.reduce((acc, h) => acc + h.count, 0);
  const cityInst = new THREE.InstancedMesh(cityBlockGeo, cityBlockMat, totalCityBlocks);
  const roofInst = new THREE.InstancedMesh(roofCapGeo, roofCapMat, totalCityBlocks);
  const blockTint = new THREE.Color();
  const blockPalette = [0xf8fafc, 0xe2e8f0, 0xfef3c7, 0xdbeafe, 0xfecdd3, 0xd9f99d];

  let bIdx = 0;
  cityHubs.forEach((hub, hSeed) => {
    for (let i = 0; i < hub.count; i++) {
      const ang = i * 2.39996 + hSeed;
      const rad = 26 + Math.sqrt((i + 1) / hub.count) * hub.spread;
      const bx = hub.cx + Math.cos(ang) * rad;
      const bz = hub.cz + Math.sin(ang) * rad;

      if (isInsideUhuruLake(bx, bz) > 0.01 || isCoastalOcean(bx, bz) || isLakeVictoria(bx, bz)) continue;
      if (Math.hypot(bx - SBLOCK_CENTER.x, bz - SBLOCK_CENTER.z) < 75) continue;
      if (KENYAN_AIRPORTS.some((ap) => Math.abs(bx - ap.x) < ap.length * 0.6 && Math.abs(bz - ap.z) < ap.width * 1.9)) continue;

      const by = getTerrainHeight(bx, bz);
      if (by < WATER_LEVEL + 0.6) continue;

      const w = hub.minW + ((i * 19 + hSeed * 7) % 100) / 100 * (hub.maxW - hub.minW);
      const d = hub.minW + ((i * 31 + hSeed * 11) % 100) / 100 * (hub.maxW - hub.minW);
      const h = hub.minH + ((i * 43 + hSeed * 17) % 100) / 100 * (hub.maxH - hub.minH);

      dummy.position.set(bx, by + h / 2, bz);
      dummy.rotation.set(0, ((i + hSeed) % 4) * (Math.PI / 2), 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      cityInst.setMatrixAt(bIdx, dummy.matrix);

      blockTint.setHex(blockPalette[(i + hSeed) % blockPalette.length]);
      cityInst.setColorAt(bIdx, blockTint);

      dummy.position.set(bx, by + h + 0.5, bz);
      dummy.scale.set(w, 1.0, d);
      dummy.updateMatrix();
      roofInst.setMatrixAt(bIdx, dummy.matrix);
      blockTint.setHex((i + hSeed) % 3 === 0 ? 0x9a3412 : 0x334155);
      roofInst.setColorAt(bIdx, blockTint);

      registerBoxCollider(`city_${bIdx}`, `${hub.name} Building`, h > 32 ? 'tower' : 'building', bx, by + h / 2, bz, w, h, d);
      bIdx++;
    }

    // Populate region-authentic Kenyan crowds & local activities in every city hub!
    const crowdCountForHub = hub.name.includes('Nairobi') || hub.name.includes('Mombasa') || hub.name.includes('Kisumu') ? 16 : 11;
    for (let c = 0; c < crowdCountForHub; c++) {
      const ang = (c / crowdCountForHub) * Math.PI * 2 + hSeed;
      const px = hub.cx + Math.cos(ang) * (24 + (c % 3) * 8);
      const pz = hub.cz + Math.sin(ang) * (24 + (c % 3) * 8);
      if (isCoastalOcean(px, pz) || isLakeVictoria(px, pz)) continue;

      let variant: CrowdVariant = c % 3 === 0 ? 'vendor' : 'visitor';
      let activity: string | undefined;
      if (hub.name.includes('Thika')) {
        variant = c % 2 === 0 ? 'farmer' : 'vendor';
        activity = 'sorting sweet Thika pineapples and green tea crates';
      } else if (hub.name.includes('Machakos')) {
        variant = c % 2 === 0 ? 'carver' : 'vendor';
        activity = 'carving acacia wildlife sculptures along Machakos ridge';
      } else if (hub.name.includes('Voi')) {
        variant = c % 2 === 0 ? 'ranger' : 'vendor';
        activity = 'tracking red-dusted Tsavo elephants beside the SGR line';
      } else if (hub.name.includes('Eldoret')) {
        variant = c % 3 === 0 ? 'runner' : 'vendor';
        activity = variant === 'runner' ? 'jogging high-altitude endurance splits' : 'trading Uasin Gishu grain bags';
      } else if (hub.name.includes('Lodwar')) {
        variant = c % 3 === 0 ? 'researcher' : 'vendor';
      } else if (hub.name.includes('Nairobi CBD')) {
        variant = c % 2 === 0 ? 'vendor' : 'visitor';
        activity = 'boarding colorful nganya matatus around CBD stages';
      }
      spawnCrowdPerson(px, pz, variant, 3.8, c + hSeed * 29 + 300, hub.name, activity);
    }

    // Colorful Kenyan market umbrellas in regional towns (reusing shared materials/geometry)
    for (let u = 0; u < 4; u++) {
      const ux = hub.cx - 12 + u * 8;
      const uz = hub.cz + 6;
      const uy = getTerrainHeight(ux, uz);
      if (uy < WATER_LEVEL + 0.5) continue;
      const umb = new THREE.Mesh(sharedUmbrellaGeo, umbrellaMats[(u + hSeed) % umbrellaMats.length]);
      umb.position.set(ux, uy + 2.8, uz);
      world.add(umb);
    }
  });

  cityInst.count = bIdx;
  roofInst.count = bIdx;
  cityInst.instanceMatrix.needsUpdate = true;
  roofInst.instanceMatrix.needsUpdate = true;
  if (cityInst.instanceColor) cityInst.instanceColor.needsUpdate = true;
  if (roofInst.instanceColor) roofInst.instanceColor.needsUpdate = true;
  cityInst.computeBoundingSphere();
  roofInst.computeBoundingSphere();
  world.add(cityInst, roofInst);
  disposables.push(cityBlockGeo, cityBlockMat, roofCapGeo, roofCapMat);

  // Iconic Low-Altitude Scenic Landmarks & Regional Activity Zones!
  const coralStoneMat = new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.88 });
  const craneRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const trackClayMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 });
  const cropGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  disposables.push(coralStoneMat, craneRedMat, trackClayMat, cropGreenMat);

  // 1) Mombasa Island: Fort Jesus, Nyali Bridge & Kilindini Port Cranes
  const fortJesus = new THREE.Mesh(new THREE.BoxGeometry(36, 11, 30), coralStoneMat);
  fortJesus.position.set(MOMBASA_CENTER.x + 240, 5.5, MOMBASA_CENTER.z + 150);
  world.add(fortJesus);
  registerBoxCollider('fort_jesus', 'Fort Jesus Mombasa', 'building', MOMBASA_CENTER.x + 240, 5.5, MOMBASA_CENTER.z + 150, 36, 11, 30);

  const nyaliBridge = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 190), whiteRoofMat);
  nyaliBridge.position.set(MOMBASA_CENTER.x + 225, 8.5, MOMBASA_CENTER.z - 65);
  nyaliBridge.rotation.y = 0.28;
  world.add(nyaliBridge);
  registerBoxCollider('nyali_bridge', 'Nyali Bridge Mombasa', 'building', MOMBASA_CENTER.x + 225, 8.5, MOMBASA_CENTER.z - 65, 36, 4, 185);

  [0, 1, 2].forEach((ci) => {
    const cx = MOMBASA_CENTER.x + 195 + ci * 28;
    const cz = MOMBASA_CENTER.z + 25;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 28, 3.2), craneRedMat);
    tower.position.set(cx, 14, cz);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(24, 2.4, 2.6), craneRedMat);
    boom.position.set(cx + 8, 26, cz);
    world.add(tower, boom);
    registerBoxCollider(`mombasa_crane_${ci}`, 'Kilindini Port Crane', 'tower', cx, 14, cz, 8, 28, 8);
  });

  // 2) Malindi Vasco da Gama Whitewashed Coral Pillar
  const vascoPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.6, 15, 10), whiteRoofMat);
  const vascoY = Math.max(0.5, getTerrainHeight(MALINDI_CENTER.x + 115, MALINDI_CENTER.z + 12));
  vascoPillar.position.set(MALINDI_CENTER.x + 115, vascoY + 7.5, MALINDI_CENTER.z + 12);
  world.add(vascoPillar);
  registerBoxCollider('vasco_pillar', 'Vasco da Gama Pillar', 'tower', MALINDI_CENTER.x + 115, vascoY + 7.5, MALINDI_CENTER.z + 12, 4.8, 15, 4.8);

  // 3) Eldoret Red Clay Athletics Track & 14 Marathon Runners!
  const trackY = getTerrainHeight(ELDORET_CENTER.x + 15, ELDORET_CENTER.z + 82) + 0.15;
  const trackRingGeo = new THREE.RingGeometry(24, 34, 32);
  trackRingGeo.rotateX(-Math.PI / 2);
  const trackMesh = new THREE.Mesh(trackRingGeo, trackClayMat);
  trackMesh.scale.set(1.45, 1, 0.9);
  trackMesh.position.set(ELDORET_CENTER.x + 15, trackY, ELDORET_CENTER.z + 82);
  world.add(trackMesh);
  disposables.push(trackRingGeo);

  for (let r = 0; r < 14; r++) {
    const a = (r / 14) * Math.PI * 2;
    spawnCrowdPerson(
      ELDORET_CENTER.x + 15 + Math.cos(a) * 39,
      ELDORET_CENTER.z + 82 + Math.sin(a) * 25,
      'runner',
      11,
      r + 700,
      'Eldoret Athletics Track',
      'running 2,100m altitude marathon intervals'
    );
  }

  // 4) Kisumu Dunga Wooden Pier & Fishermen
  const pierY = WATER_LEVEL + 0.7;
  const dungaPier = new THREE.Mesh(new THREE.BoxGeometry(82, 0.6, 8), trackClayMat);
  dungaPier.position.set(KISUMU_CENTER.x - 165, pierY, KISUMU_CENTER.z + 18);
  world.add(dungaPier);
  registerBoxCollider('dunga_pier', 'Kisumu Dunga Pier', 'building', KISUMU_CENTER.x - 165, pierY, KISUMU_CENTER.z + 18, 82, 1.5, 8);

  // 5) Thika Pineapple & Tea Rows + Pickers
  const thikaBaseY = getTerrainHeight(THIKA_CENTER.x - 55, THIKA_CENTER.z + 45);
  for (let row = 0; row < 6; row++) {
    const hedgeRow = new THREE.Mesh(new THREE.BoxGeometry(58, 1.4, 3.2), cropGreenMat);
    hedgeRow.position.set(THIKA_CENTER.x - 58, thikaBaseY + 0.7, THIKA_CENTER.z + 32 + row * 9);
    world.add(hedgeRow);
    if (row % 2 === 0) {
      spawnCrowdPerson(
        THIKA_CENTER.x - 72 + row * 8,
        THIKA_CENTER.z + 36 + row * 9,
        'farmer',
        4.2,
        row + 760,
        'Thika Estates',
        'harvesting green tea & pineapples'
      );
    }
  }

  // 6) Lake Turkana Giant Wind Power Turbines + Researchers!
  const turbineRotors: THREE.Group[] = [];
  const turbineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  disposables.push(turbineMat);
  for (let wt = 0; wt < 5; wt++) {
    const wx = TURKANA_CENTER.x - 270 - (wt % 2) * 48;
    const wz = TURKANA_CENTER.z - 120 + wt * 75;
    const wy = Math.max(2, getTerrainHeight(wx, wz));
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.7, 36, 10), turbineMat);
    mast.position.set(wx, wy + 18, wz);
    const rotor = new THREE.Group();
    rotor.position.set(wx, wy + 35, wz + 1.4);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.1, 14, 0.35), turbineMat);
      blade.position.y = 7;
      const pivot = new THREE.Group();
      pivot.rotation.z = (b / 3) * Math.PI * 2;
      pivot.add(blade);
      rotor.add(pivot);
    }
    world.add(mast, rotor);
    turbineRotors.push(rotor);
    registerBoxCollider(`turkana_wt_${wt}`, 'Turkana Wind Turbine', 'tower', wx, wy + 18, wz, 5, 38, 5);
  }
  for (let rs = 0; rs < 6; rs++) {
    spawnCrowdPerson(
      TURKANA_CENTER.x - 245 + (rs % 3) * 14,
      TURKANA_CENTER.z + 25 + Math.floor(rs / 3) * 18,
      rs % 2 === 0 ? 'researcher' : 'fisherman',
      4.5,
      rs + 810,
      'Lake Turkana Shore'
    );
  }

  // 7) Lake Nakuru Rangers & Wildlife Spotters
  for (let nr = 0; nr < 6; nr++) {
    const ang = (nr / 6) * Math.PI;
    spawnCrowdPerson(
      LAKE_NAKURU_CENTER.x + Math.cos(ang) * 155,
      LAKE_NAKURU_CENTER.z + Math.sin(ang) * 105,
      'ranger',
      5.0,
      nr + 840,
      'Lake Nakuru Shore',
      'counting pink flamingo flocks along the soda shore'
    );
  }

  // 7b) 6 New Scenic Kenyan Places of Interest with Close-Up 3D Features!
  const animatedMistPuffs: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }> = [];
  const obsidianCliffMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.92 });
  const geothermalPipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 });
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.48, depthWrite: false });
  const cascadeWaterMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.14, clearcoat: 0.9, transparent: true, opacity: 0.88 });
  const cascadeFoamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const basaltRockMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.92 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.45 });
  const rhinoMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  const forestCanopyMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.86 });
  disposables.push(
    obsidianCliffMat,
    geothermalPipeMat,
    steamMat,
    cascadeWaterMat,
    cascadeFoamMat,
    basaltRockMat,
    ivoryMat,
    rhinoMat,
    forestCanopyMat
  );

  // A. Hell's Gate Geothermal Gorge & Fischer's Tower
  {
    const hgY = Math.max(1, getTerrainHeight(HELLS_GATE_CENTER.x, HELLS_GATE_CENTER.z));
    // Fischer's Tower needle
    const fischer = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 7.5, 42, 7), obsidianCliffMat);
    fischer.position.set(HELLS_GATE_CENTER.x, hgY + 21, HELLS_GATE_CENTER.z);
    world.add(fischer);
    registerBoxCollider('hells_fischer', "Fischer's Tower Spire", 'tower', HELLS_GATE_CENTER.x, hgY + 21, HELLS_GATE_CENTER.z, 11, 42, 11);

    // Canyon walls flanking the gorge
    [-28, 30].forEach((ox, idx) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 26 + idx * 4, 86), obsidianCliffMat);
      wall.position.set(HELLS_GATE_CENTER.x + ox, hgY + 12, HELLS_GATE_CENTER.z - 12);
      world.add(wall);
      registerBoxCollider(`hg_wall_${idx}`, "Hell's Gate Cliff", 'building', HELLS_GATE_CENTER.x + ox, hgY + 12, HELLS_GATE_CENTER.z - 12, 16, 28, 86);
    });

    // Geothermal steam vents & rising white plumes
    for (let v = 0; v < 4; v++) {
      const vx = HELLS_GATE_CENTER.x - 12 + v * 10;
      const vz = HELLS_GATE_CENTER.z + 32 - (v % 2) * 18;
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 9, 10), geothermalPipeMat);
      stack.position.set(vx, hgY + 4.5, vz);
      world.add(stack);
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(2.6 + p * 0.9, 8, 8), steamMat);
        puff.position.set(vx, hgY + 10 + p * 6, vz);
        world.add(puff);
        animatedMistPuffs.push({ mesh: puff, baseY: hgY + 10, phase: v * 1.4 + p * 0.9, speed: 1.4 });
      }
    }
    for (let h = 0; h < 6; h++) {
      spawnCrowdPerson(HELLS_GATE_CENTER.x - 10 + h * 5, HELLS_GATE_CENTER.z + 18, h % 2 === 0 ? 'ranger' : 'visitor', 3.4, h + 880, "Hell's Gate Gorge", 'exploring geothermal steam vents & red cliffs');
    }
  }

  // B. Lamu Old Town & Swahili Dhow Harbor
  {
    const lamuY = Math.max(0.5, getTerrainHeight(LAMU_CENTER.x, LAMU_CENTER.z));
    for (let b = 0; b < 10; b++) {
      const bx = LAMU_CENTER.x - 42 + (b % 5) * 19;
      const bz = LAMU_CENTER.z - 22 + Math.floor(b / 5) * 26;
      const h = 7 + (b % 3) * 3;
      const house = new THREE.Mesh(new THREE.BoxGeometry(13, h, 11), coralStoneMat);
      house.position.set(bx, lamuY + h / 2, bz);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.1, 11.6), whiteRoofMat);
      parapet.position.set(bx, lamuY + h + 0.5, bz);
      world.add(house, parapet);
      registerBoxCollider(`lamu_bldg_${b}`, 'Lamu Coral-Stone House', 'building', bx, lamuY + h / 2, bz, 13, h, 11);
    }
    const seafrontQuay = new THREE.Mesh(new THREE.BoxGeometry(110, 1.4, 10), coralStoneMat);
    seafrontQuay.position.set(LAMU_CENTER.x + 8, WATER_LEVEL + 1.2, LAMU_CENTER.z + 32);
    world.add(seafrontQuay);
    registerBoxCollider('lamu_quay', 'Lamu Seafront Quay', 'building', LAMU_CENTER.x + 8, WATER_LEVEL + 1.2, LAMU_CENTER.z + 32, 110, 2.0, 10);
    for (let d = 0; d < 4; d++) {
      const lx = LAMU_CENTER.x - 28 + d * 24;
      const lz = LAMU_CENTER.z + 52 + (d % 2) * 16;
      const dhowHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 7.6), basaltRockMat);
      dhowHull.position.set(lx, WATER_LEVEL + 0.35, lz);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(2.9, 6.2, 3), whiteRoofMat);
      sail.scale.set(0.1, 1, 1);
      sail.position.set(lx, WATER_LEVEL + 4.4, lz);
      world.add(dhowHull, sail);
      registerBoxCollider(`lamu_dhow_${d}`, 'Moored Lamu Dhow', 'vehicle', lx, WATER_LEVEL + 3.4, lz, 3.2, 7.4, 7.6);
    }
    for (let c = 0; c < 8; c++) {
      spawnCrowdPerson(LAMU_CENTER.x - 32 + c * 9, LAMU_CENTER.z + 28, c % 2 === 0 ? 'fisherman' : 'vendor', 2.8, c + 910, 'Lamu Seafront', 'loading lateen-sail dhows along Lamu Old Town');
    }
  }

  // C. Karura Forest Canopy & Waterfall
  {
    const karY = Math.max(0.6, getTerrainHeight(KARURA_CENTER.x, KARURA_CENTER.z));
    for (let t = 0; t < 24; t++) {
      const ang = (t / 24) * Math.PI * 2;
      const rad = 24 + (t % 3) * 16;
      const cx = KARURA_CENTER.x + Math.cos(ang) * rad;
      const cz = KARURA_CENTER.z + Math.sin(ang) * rad;
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(6.8, 9, 7), forestCanopyMat);
      canopy.scale.set(1.2, 0.75, 1.2);
      canopy.position.set(cx, karY + 7.5, cz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 7, 7), basaltRockMat);
      trunk.position.set(cx, karY + 3.5, cz);
      world.add(trunk, canopy);
      registerBoxCollider(`karura_tree_${t}`, 'Karura Forest Canopy', 'tree', cx, karY + 5.6, cz, 9.5, 11.2, 9.5);
    }
    const cliffLedge = new THREE.Mesh(new THREE.BoxGeometry(34, 14, 14), basaltRockMat);
    cliffLedge.position.set(KARURA_CENTER.x, karY + 7, KARURA_CENTER.z - 12);
    const waterfallCurtain = new THREE.Mesh(new THREE.BoxGeometry(18, 13.5, 2.2), cascadeWaterMat);
    waterfallCurtain.position.set(KARURA_CENTER.x, karY + 6.8, KARURA_CENTER.z - 4);
    const plungePool = new THREE.Mesh(new THREE.CircleGeometry(19, 20), cascadeWaterMat);
    plungePool.rotation.x = -Math.PI / 2;
    plungePool.position.set(KARURA_CENTER.x, karY + 0.25, KARURA_CENTER.z + 10);
    const footBridge = new THREE.Mesh(new THREE.BoxGeometry(28, 0.7, 3.2), basaltRockMat);
    footBridge.position.set(KARURA_CENTER.x, karY + 2.4, KARURA_CENTER.z + 24);
    world.add(cliffLedge, waterfallCurtain, plungePool, footBridge);
    registerBoxCollider('karura_cliff', 'Karura Waterfall Cliff', 'building', KARURA_CENTER.x, karY + 7, KARURA_CENTER.z - 12, 34, 14, 14);
    registerBoxCollider('karura_bridge', 'Karura Timber Footbridge', 'building', KARURA_CENTER.x, karY + 2.4, KARURA_CENTER.z + 24, 28, 2.2, 3.4);
    for (let p = 0; p < 4; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(3.2, 8, 8), cascadeFoamMat);
      puff.position.set(KARURA_CENTER.x - 6 + p * 4, karY + 1.8, KARURA_CENTER.z + 2);
      world.add(puff);
      animatedMistPuffs.push({ mesh: puff, baseY: karY + 1.6, phase: p * 1.1, speed: 2.0 });
    }
    for (let h = 0; h < 6; h++) {
      spawnCrowdPerson(KARURA_CENTER.x - 10 + h * 4, KARURA_CENTER.z + 24, 'visitor', 3.0, h + 930, 'Karura Falls', 'walking the Karura timber bridge beside the waterfall');
    }
  }

  // D. Nairobi National Park & Safari Walk Boardwalk
  {
    const npY = Math.max(0.5, getTerrainHeight(NAIROBI_PARK_CENTER.x, NAIROBI_PARK_CENTER.z));
    // Elevated wooden Safari Walk boardwalk
    const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(92, 1.0, 4.5), basaltRockMat);
    boardwalk.position.set(NAIROBI_PARK_CENTER.x, npY + 3.2, NAIROBI_PARK_CENTER.z - 22);
    world.add(boardwalk);
    registerBoxCollider('np_boardwalk', 'Nairobi Safari Walk Boardwalk', 'building', NAIROBI_PARK_CENTER.x, npY + 2.2, NAIROBI_PARK_CENTER.z - 22, 92, 3.4, 4.6);
    // Ivory Burning Site Conservation Monument
    const monumentBase = new THREE.Mesh(new THREE.CylinderGeometry(5, 6.5, 2.2, 12), basaltRockMat);
    monumentBase.position.set(NAIROBI_PARK_CENTER.x - 36, npY + 1.1, NAIROBI_PARK_CENTER.z + 18);
    const tuskArchL = new THREE.Mesh(new THREE.ConeGeometry(0.9, 12, 8), ivoryMat);
    tuskArchL.position.set(NAIROBI_PARK_CENTER.x - 38.5, npY + 6.5, NAIROBI_PARK_CENTER.z + 18);
    tuskArchL.rotation.z = -0.25;
    const tuskArchR = tuskArchL.clone();
    tuskArchR.position.x = NAIROBI_PARK_CENTER.x - 33.5;
    tuskArchR.rotation.z = 0.25;
    world.add(monumentBase, tuskArchL, tuskArchR);
    registerBoxCollider('np_ivory_monument', 'Ivory Monument', 'tower', NAIROBI_PARK_CENTER.x - 36, npY + 6.0, NAIROBI_PARK_CENTER.z + 18, 12, 12, 12);
    // Rhinos in Nairobi National Park
    for (let r = 0; r < 5; r++) {
      const rx = NAIROBI_PARK_CENTER.x - 15 + r * 14;
      const rz = NAIROBI_PARK_CENTER.z + 10 + (r % 2) * 18;
      const ry = Math.max(0.5, getTerrainHeight(rx, rz));
      const rhinoBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 3.4), rhinoMat);
      rhinoBody.position.set(rx, ry + 1.2, rz);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.0, 6), ivoryMat);
      horn.rotation.x = -Math.PI / 3;
      horn.position.set(rx, ry + 1.8, rz - 1.9);
      world.add(rhinoBody, horn);
      registerBoxCollider(`np_rhino_${r}`, 'Nairobi Park Black Rhino', 'vehicle', rx, ry + 1.3, rz, 2.6, 2.6, 4.2);
    }
    for (let v = 0; v < 6; v++) {
      spawnCrowdPerson(NAIROBI_PARK_CENTER.x - 24 + v * 10, NAIROBI_PARK_CENTER.z - 22, v % 2 === 0 ? 'ranger' : 'visitor', 3.0, v + 950, 'Nairobi Safari Walk', 'spotting black rhinos & giraffes from the boardwalk');
    }
  }

  // E. Samburu Ewaso Palms Sanctuary
  {
    const samY = Math.max(1, getTerrainHeight(SAMBURU_CENTER.x, SAMBURU_CENTER.z));
    const riverStrip = new THREE.Mesh(new THREE.PlaneGeometry(180, 36), cascadeWaterMat);
    riverStrip.rotation.x = -Math.PI / 2;
    riverStrip.rotation.z = 0.22;
    riverStrip.position.set(SAMBURU_CENTER.x, samY + 0.22, SAMBURU_CENTER.z);
    world.add(riverStrip);
    for (let t = 0; t < 4; t++) {
      const tx = SAMBURU_CENTER.x - 45 + t * 24;
      const tz = SAMBURU_CENTER.z - 34;
      const tent = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.6, 4), cascadeFoamMat);
      tent.rotation.y = Math.PI / 4;
      tent.position.set(tx, samY + 2.0, tz);
      world.add(tent);
      registerBoxCollider(`samburu_tent_${t}`, 'Samburu Safari Tent', 'building', tx, samY + 2.0, tz, 6.8, 4.0, 6.8);
    }
    for (let p = 0; p < 10; p++) {
      const px = SAMBURU_CENTER.x - 68 + p * 15;
      const pz = SAMBURU_CENTER.z + (p % 2 === 0 ? 22 : -18);
      const py = Math.max(1, getTerrainHeight(px, pz));
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 8.8, 7), basaltRockMat);
      trunk.position.set(px, py + 4.4, pz);
      const fronds = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.2, 6), forestCanopyMat);
      fronds.position.set(px, py + 9.2, pz);
      world.add(trunk, fronds);
      registerBoxCollider(`samburu_palm_${p}`, 'Samburu Doum Palm', 'tree', px, py + 5.2, pz, 4.8, 10.6, 4.8);
    }
    for (let r = 0; r < 5; r++) {
      spawnCrowdPerson(SAMBURU_CENTER.x - 30 + r * 15, SAMBURU_CENTER.z - 24, 'ranger', 3.5, r + 970, 'Samburu Oasis', 'guiding wildlife tracks along the Ewaso palms');
    }
  }

  // F. Fourteen Falls Chania Cascade
  {
    const ffY = Math.max(1, getTerrainHeight(FOURTEEN_FALLS_CENTER.x, FOURTEEN_FALLS_CENTER.z));
    for (let step = 0; step < 3; step++) {
      const ly = ffY + (2 - step) * 3.5 + 1.8;
      const lz = FOURTEEN_FALLS_CENTER.z - step * 11;
      const lw = 68 - step * 8;
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(lw, 3.6, 16), basaltRockMat);
      ledge.position.set(FOURTEEN_FALLS_CENTER.x, ly, lz);
      const fallSheet = new THREE.Mesh(new THREE.BoxGeometry(64 - step * 8, 3.8, 2.2), cascadeWaterMat);
      fallSheet.position.set(FOURTEEN_FALLS_CENTER.x, ly, lz + 8.5);
      world.add(ledge, fallSheet);
      registerBoxCollider(`ff_ledge_${step}`, 'Fourteen Falls Basalt Ledge', 'building', FOURTEEN_FALLS_CENTER.x, ly, lz, lw, 3.8, 16);
    }
    const pool = new THREE.Mesh(new THREE.CircleGeometry(34, 22), cascadeWaterMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(FOURTEEN_FALLS_CENTER.x, ffY + 0.25, FOURTEEN_FALLS_CENTER.z + 24);
    world.add(pool);
    for (let m = 0; m < 5; m++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(3.5, 8, 8), cascadeFoamMat);
      puff.position.set(FOURTEEN_FALLS_CENTER.x - 22 + m * 11, ffY + 2.2, FOURTEEN_FALLS_CENTER.z + 8);
      world.add(puff);
      animatedMistPuffs.push({ mesh: puff, baseY: ffY + 2.0, phase: m * 0.85, speed: 2.2 });
    }
  }

  // G. Ngong Hills Wind Farm & Ridge Towers (West of Karen Homestead)
  for (let k = 0; k < 5; k++) {
    const nx = NGONG_HILLS_CENTER.x - (k % 2) * 14;
    const nz = NGONG_HILLS_CENTER.z - 68 + k * 34;
    const ny = getTerrainHeight(nx, nz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.5, 32, 9), turbineMat);
    mast.position.set(nx, ny + 16, nz);
    const rotor = new THREE.Group();
    rotor.position.set(nx + 1.2, ny + 31, nz);
    rotor.rotation.y = Math.PI / 2;
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 12.5, 0.3), turbineMat);
      blade.position.y = 6.2;
      const pivot = new THREE.Group();
      pivot.rotation.z = (b / 3) * Math.PI * 2;
      pivot.add(blade);
      rotor.add(pivot);
    }
    world.add(mast, rotor);
    turbineRotors.push(rotor);
    registerBoxCollider(`ngong_wt_${k}`, 'Ngong Hills Wind Turbine', 'tower', nx, ny + 16, nz, 4.5, 34, 4.5);
  }

  // H. Kericho Terraced Tea Estates & Kit Mikayi Rock Tor
  {
    const kerY = getTerrainHeight(KERICHO_CENTER.x - 60, KERICHO_CENTER.z - 55);
    for (let r = 0; r < 8; r++) {
      const rx = KERICHO_CENTER.x - 85 + (r % 2) * 12;
      const rz = KERICHO_CENTER.z - 90 + r * 11;
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(68, 1.5, 4.2), cropGreenMat);
      hedge.position.set(rx, kerY + 0.75, rz);
      world.add(hedge);
    }
    const kmY = getTerrainHeight(KIT_MIKAYI_CENTER.x, KIT_MIKAYI_CENTER.z);
    const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(11, 0), basaltRockMat);
    baseRock.scale.set(1.1, 1.5, 1.0);
    baseRock.position.set(KIT_MIKAYI_CENTER.x, kmY + 12, KIT_MIKAYI_CENTER.z);
    const capRock = new THREE.Mesh(new THREE.DodecahedronGeometry(7.5, 0), obsidianCliffMat);
    capRock.scale.set(1.2, 0.85, 1.1);
    capRock.position.set(KIT_MIKAYI_CENTER.x + 1.5, kmY + 25, KIT_MIKAYI_CENTER.z - 1);
    world.add(baseRock, capRock);
    registerBoxCollider('kit_mikayi_tor', 'Kit Mikayi Balancing Rock', 'tower', KIT_MIKAYI_CENTER.x, kmY + 14, KIT_MIKAYI_CENTER.z, 20, 30, 20);
  }

  // I. Volcanic Craters & Sinkholes Rim Formations + Geothermal Crater Plumes
  const craterRimGeo = new THREE.DodecahedronGeometry(3.2, 0);
  const craterRimInst = new THREE.InstancedMesh(craterRimGeo, basaltRockMat, KENYAN_CRATERS_HOLES.length * 10);
  let crRimCount = 0;
  KENYAN_CRATERS_HOLES.forEach((cr, cIdx) => {
    const rimRocks = cr.kind === 'sinkhole' ? 7 : 10;
    for (let r = 0; r < rimRocks; r++) {
      const ang = (r / rimRocks) * Math.PI * 2 + cIdx * 0.4;
      const rad = cr.innerRadius + (cr.outerRadius - cr.innerRadius) * 0.42;
      const rx = cr.x + Math.cos(ang) * rad;
      const rz = cr.z + Math.sin(ang) * rad;
      const ry = getTerrainHeight(rx, rz);
      const sc = cr.kind === 'sinkhole' ? 0.9 + (r % 3) * 0.35 : 1.3 + (r % 3) * 0.55;
      dummy.position.set(rx, ry + sc * 0.8, rz);
      dummy.rotation.set(r * 0.5, ang, cIdx * 0.3);
      dummy.scale.set(sc * 1.1, sc * 0.85, sc);
      dummy.updateMatrix();
      craterRimInst.setMatrixAt(crRimCount, dummy.matrix);
      registerBoxCollider(`crater_rim_${crRimCount}`, `${cr.name} Rim Rock`, 'building', rx, ry + sc, rz, sc * 4.5, sc * 4.0, sc * 4.5);
      crRimCount++;
    }
    if (cr.id === 'longonot_crater' || cr.id === 'menengai_caldera' || cr.id === 'suswa_crater') {
      const ventY = getTerrainHeight(cr.x, cr.z);
      for (let p = 0; p < 2; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(5.5 + p * 2.0, 8, 8), steamMat);
        puff.position.set(cr.x + (p - 0.5) * 14, ventY + 6 + p * 8, cr.z);
        world.add(puff);
        animatedMistPuffs.push({ mesh: puff, baseY: ventY + 5, phase: cIdx + p * 1.5, speed: 0.95 });
      }
    }
  });
  craterRimInst.count = crRimCount;
  craterRimInst.instanceMatrix.needsUpdate = true;
  craterRimInst.computeBoundingSphere();
  world.add(craterRimInst);
  disposables.push(craterRimGeo);

  // J. Rural Kenyan Homesteads, Mabati Compounds, Farm Silos & Telecom Masts Filling Open Land!
  const ruralWallGeo = new THREE.BoxGeometry(1, 1, 1);
  const ruralRoofGeo = new THREE.ConeGeometry(0.78, 0.55, 4);
  const ruralWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
  const ruralRoofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.25 });
  const ruralMax = 440;
  const ruralWallsInst = new THREE.InstancedMesh(ruralWallGeo, ruralWallMat, ruralMax);
  const ruralRoofsInst = new THREE.InstancedMesh(ruralRoofGeo, ruralRoofMat, ruralMax);
  const rWallColors = [0xfef3c7, 0xe2e8f0, 0xfde68a, 0xd6d3d1, 0xe7e5e4, 0xfed7aa];
  const rRoofColors = [0x9a3412, 0x0f766e, 0x1d4ed8, 0x475569, 0xb91c1c, 0x15803d];
  const rColorTmp = new THREE.Color();
  let ruralPlaced = 0;

  for (let i = 0; i < 720 && ruralPlaced < ruralMax; i++) {
    const ang = i * 2.39996 + 0.8;
    const rad = 320 + Math.sqrt(i / 720) * (WORLD_HALF - 430);
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;

    if (
      isInsideUhuruLake(bx, bz) > 0.01 ||
      isCoastalOcean(bx, bz) ||
      isLakeVictoria(bx, bz) ||
      isLakeNakuru(bx, bz) > 0.01 ||
      isLakeTurkana(bx, bz) > 0.01 ||
      isLakeNaivasha(bx, bz) > 0.01
    ) {
      continue;
    }
    if (KENYAN_AIRPORTS.some((ap) => Math.abs(bx - ap.x) < ap.length * 0.72 && Math.abs(bz - ap.z) < ap.width * 2.6)) {
      continue;
    }
    if (KENYAN_CRATERS_HOLES.some((cr) => Math.hypot(bx - cr.x, bz - cr.z) < cr.outerRadius + 16)) {
      continue;
    }

    const by = getTerrainHeight(bx, bz);
    if (by < WATER_LEVEL + 0.6 || by > 132) continue;

    const isCompoundTower = i % 13 === 0;
    const w = isCompoundTower ? 4.2 : 8.5 + (i % 5) * 2.2;
    const d = isCompoundTower ? 4.2 : 7.5 + ((i * 3) % 4) * 2.1;
    const h = isCompoundTower ? 18 + (i % 3) * 5 : 4.2 + (i % 4) * 1.6;

    dummy.position.set(bx, by + h / 2, bz);
    dummy.rotation.set(0, (i * 0.73) % Math.PI, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    ruralWallsInst.setMatrixAt(ruralPlaced, dummy.matrix);
    rColorTmp.setHex(isCompoundTower ? 0xdc2626 : rWallColors[i % rWallColors.length]);
    ruralWallsInst.setColorAt(ruralPlaced, rColorTmp);

    dummy.position.set(bx, by + h + (isCompoundTower ? 1.2 : 1.7), bz);
    dummy.rotation.set(0, ((i * 0.73) % Math.PI) + Math.PI / 4, 0);
    dummy.scale.set(w * 1.15, isCompoundTower ? 2.4 : 3.4, d * 1.15);
    dummy.updateMatrix();
    ruralRoofsInst.setMatrixAt(ruralPlaced, dummy.matrix);
    rColorTmp.setHex(isCompoundTower ? 0xf8fafc : rRoofColors[i % rRoofColors.length]);
    ruralRoofsInst.setColorAt(ruralPlaced, rColorTmp);

    registerBoxCollider(
      `rural_bldg_${ruralPlaced}`,
      isCompoundTower ? 'Rural Telecom / Water Tower' : 'Kenyan Homestead & Mabati House',
      isCompoundTower ? 'tower' : 'building',
      bx,
      by + h / 2,
      bz,
      w + 1.2,
      h + 2.4,
      d + 1.2
    );
    ruralPlaced++;
  }
  ruralWallsInst.count = ruralPlaced;
  ruralRoofsInst.count = ruralPlaced;
  ruralWallsInst.instanceMatrix.needsUpdate = true;
  ruralRoofsInst.instanceMatrix.needsUpdate = true;
  if (ruralWallsInst.instanceColor) ruralWallsInst.instanceColor.needsUpdate = true;
  if (ruralRoofsInst.instanceColor) ruralRoofsInst.instanceColor.needsUpdate = true;
  ruralWallsInst.computeBoundingSphere();
  ruralRoofsInst.computeBoundingSphere();
  world.add(ruralWallsInst, ruralRoofsInst);
  disposables.push(ruralWallGeo, ruralRoofGeo, ruralWallMat, ruralRoofMat);

  // 8. Kenyan Highways, Nairobi Expressway, SGR Madaraka Express & 24 Moving Vehicles!
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const sgrTrackMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.8 });
  const runwayLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const lightGeo = new THREE.SphereGeometry(0.45, 6, 6);
  disposables.push(roadMat, railMat, sgrTrackMat, runwayLightMat, lightGeo);

  const vehicles: RoadVehicle[] = [];
  const vehicleColors = [0xfacc15, 0xec4899, 0x06b6d4, 0xf97316, 0x84cc16, 0xa855f7, 0xef4444, 0xf8fafc];

  const roadGeos: THREE.BufferGeometry[] = [];
  const pillarGeos: THREE.BufferGeometry[] = [];
  const lampGeos: THREE.BufferGeometry[] = [];
  const hwMatrix = new THREE.Matrix4();
  const hwQuat = new THREE.Quaternion();
  const hwEuler = new THREE.Euler();
  const hwPos = new THREE.Vector3();
  const hwScale = new THREE.Vector3(1, 1, 1);

  const addHighwayCorridor = (
    pStart: THREE.Vector3,
    pEnd: THREE.Vector3,
    width: number,
    elevatedY: number | undefined,
    vehicleCount: number,
    withStreetlamps: boolean
  ) => {
    const dir = new THREE.Vector3().subVectors(pEnd, pStart);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);
    const angle = Math.atan2(dir.x, dir.z);

    if (elevatedY !== undefined) {
      const deckGeo = new THREE.BoxGeometry(width, 1.2, len);
      hwPos.set(mid.x, elevatedY, mid.z);
      hwEuler.set(0, angle, 0);
      hwQuat.setFromEuler(hwEuler);
      hwMatrix.compose(hwPos, hwQuat, hwScale);
      deckGeo.applyMatrix4(hwMatrix);
      roadGeos.push(deckGeo);

      const segs = Math.min(28, Math.max(8, Math.floor(len / 95)));
      for (let p = 0; p < segs; p++) {
        const t = p / Math.max(1, segs - 1);
        const px = THREE.MathUtils.lerp(pStart.x, pEnd.x, t);
        const pz = THREE.MathUtils.lerp(pStart.z, pEnd.z, t);
        const py = getTerrainHeight(px, pz);
        const pillarH = Math.max(3, elevatedY - py + 1);
        const pillarGeo = new THREE.BoxGeometry(2.8, pillarH, 2.8);
        hwPos.set(px, py + pillarH / 2 - 0.5, pz);
        hwEuler.set(0, angle, 0);
        hwQuat.setFromEuler(hwEuler);
        hwMatrix.compose(hwPos, hwQuat, hwScale);
        pillarGeo.applyMatrix4(hwMatrix);
        pillarGeos.push(pillarGeo);
        registerBoxCollider(`exp_pillar_${p}_${Math.round(px)}`, 'Nairobi Expressway Pillar', 'tower', px, py + pillarH / 2 - 0.5, pz, 3.2, pillarH, 3.2);
        if (p < segs - 1) {
          const tNext = (p + 1) / Math.max(1, segs - 1);
          const nx = THREE.MathUtils.lerp(pStart.x, pEnd.x, tNext);
          const nz = THREE.MathUtils.lerp(pStart.z, pEnd.z, tNext);
          const spanLen = Math.hypot(nx - px, nz - pz) + 4;
          registerBoxCollider(
            `exp_deck_${p}_${Math.round(px)}`,
            'Nairobi Expressway Viaduct',
            'building',
            (px + nx) * 0.5,
            elevatedY,
            (pz + nz) * 0.5,
            Math.max(width, Math.abs(nx - px) + 8),
            2.4,
            Math.max(width, Math.abs(nz - pz) + 8)
          );
          void spanLen;
        }
        if (withStreetlamps && p % 2 === 0) {
          const lampGeo = lightGeo.clone();
          hwPos.set(px, elevatedY + 4.8, pz);
          hwEuler.set(0, 0, 0);
          hwQuat.setFromEuler(hwEuler);
          hwMatrix.compose(hwPos, hwQuat, hwScale);
          lampGeo.applyMatrix4(hwMatrix);
          lampGeos.push(lampGeo);
        }
      }
    } else {
      // Ground highway strip following rough elevation average
      const steps = Math.max(6, Math.floor(len / 260));
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        const x0 = THREE.MathUtils.lerp(pStart.x, pEnd.x, t0);
        const z0 = THREE.MathUtils.lerp(pStart.z, pEnd.z, t0);
        const x1 = THREE.MathUtils.lerp(pStart.x, pEnd.x, t1);
        const z1 = THREE.MathUtils.lerp(pStart.z, pEnd.z, t1);
        const mx = (x0 + x1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        const my = getTerrainHeight(mx, mz) + 0.35;
        const segLen = Math.hypot(x1 - x0, z1 - z0) + 4;
        const roadGeo = new THREE.BoxGeometry(width, 0.4, segLen);
        hwPos.set(mx, my, mz);
        hwEuler.set(0, angle, 0);
        hwQuat.setFromEuler(hwEuler);
        hwMatrix.compose(hwPos, hwQuat, hwScale);
        roadGeo.applyMatrix4(hwMatrix);
        roadGeos.push(roadGeo);
      }
    }

    for (let m = 0; m < vehicleCount; m++) {
      const g = new THREE.Group();
      const isBusOrTruck = m % 3 === 1;
      const bMat = new THREE.MeshStandardMaterial({ color: vehicleColors[(m + vehicleCount) % vehicleColors.length], roughness: 0.35 });
      const sMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
      disposables.push(bMat, sMat);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(isBusOrTruck ? 2.6 : 2.2, isBusOrTruck ? 2.5 : 1.9, isBusOrTruck ? 8.2 : 5.2),
        bMat
      );
      body.position.y = isBusOrTruck ? 1.4 : 1.1;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.25, isBusOrTruck ? 7.4 : 4.5), sMat);
      roof.position.y = isBusOrTruck ? 2.75 : 2.15;
      g.add(body, roof);
      world.add(g);
      vehicles.push({
        group: g,
        start: pStart,
        end: pEnd,
        angle,
        t: m / Math.max(1, vehicleCount),
        speed: (0.015 + (m % 3) * 0.005) * (900 / Math.max(400, len)),
        dir: m % 2 === 0 ? 1 : -1,
        elevatedY,
        isBusOrTruck,
      });
    }
  };

  // Nairobi Expressway (CBD -> JKIA)
  addHighwayCorridor(
    new THREE.Vector3(CBD_CENTER.x - 95, 6.5, CBD_CENTER.z + 55),
    new THREE.Vector3(JKIA_CENTER.x - 45, 6.5, JKIA_CENTER.z - 95),
    11.5,
    6.5,
    6,
    true
  );

  // Helper for authentic multi-segment Kenyan national highways (A109, A2, A104, B1, A1, B8)
  const addMultiSegmentHighway = (
    waypoints: Array<{ x: number; z: number }>,
    width: number,
    vehiclesPerLeg: number
  ) => {
    for (let i = 0; i < waypoints.length - 1; i++) {
      addHighwayCorridor(
        new THREE.Vector3(waypoints[i].x, 0, waypoints[i].z),
        new THREE.Vector3(waypoints[i + 1].x, 0, waypoints[i + 1].z),
        width,
        undefined,
        vehiclesPerLeg,
        false
      );
    }
  };

  // A109 Mombasa Highway (JKIA -> Machakos Turnoff -> Voi -> Mombasa Island)
  addMultiSegmentHighway(
    [
      { x: JKIA_CENTER.x + 120, z: JKIA_CENTER.z + 80 },
      { x: MACHAKOS_CENTER.x - 50, z: MACHAKOS_CENTER.z + 40 },
      { x: VOI_CENTER.x - 20, z: VOI_CENTER.z },
      { x: MOMBASA_CENTER.x + 80, z: MOMBASA_CENTER.z + 40 },
    ],
    10,
    3
  );

  // A2 Great North Road (CBD -> Thika -> Aberdare flank -> Nanyuki -> Samburu)
  addMultiSegmentHighway(
    [
      { x: CBD_CENTER.x + 25, z: CBD_CENTER.z - 55 },
      { x: THIKA_CENTER.x, z: THIKA_CENTER.z + 35 },
      { x: ABERDARE_FOREST_CENTER.x + 190, z: ABERDARE_FOREST_CENTER.z },
      { x: NANYUKI_CENTER.x, z: NANYUKI_CENTER.z + 45 },
      { x: SAMBURU_CENTER.x, z: SAMBURU_CENTER.z + 55 },
    ],
    9.5,
    2
  );

  // A104 Trans-African Rift Highway (Westlands -> Lake Naivasha -> Nakuru -> Eldoret)
  addMultiSegmentHighway(
    [
      { x: WESTLANDS_CENTER.x - 30, z: WESTLANDS_CENTER.z - 30 },
      { x: LAKE_NAIVASHA_CENTER.x + 95, z: LAKE_NAIVASHA_CENTER.z - 45 },
      { x: NAKURU_CENTER.x, z: NAKURU_CENTER.z + 45 },
      { x: ELDORET_CENTER.x, z: ELDORET_CENTER.z + 45 },
    ],
    9.5,
    3
  );

  // B1 Western Highway (Nakuru -> Mau Edge -> Kisumu Winam Gulf)
  addMultiSegmentHighway(
    [
      { x: NAKURU_CENTER.x - 25, z: NAKURU_CENTER.z + 50 },
      { x: MAU_FOREST_CENTER.x, z: MAU_FOREST_CENTER.z - 180 },
      { x: KISUMU_CENTER.x + 55, z: KISUMU_CENTER.z + 45 },
    ],
    8.5,
    2
  );

  // A1 Northern Frontier Road (Eldoret -> Lodwar)
  addMultiSegmentHighway(
    [
      { x: ELDORET_CENTER.x, z: ELDORET_CENTER.z - 40 },
      { x: LODWAR_CENTER.x, z: LODWAR_CENTER.z + 40 },
    ],
    8,
    2
  );

  // B8 Coastal Highway (Mombasa -> Arabuko/Malindi -> Lamu)
  addMultiSegmentHighway(
    [
      { x: MOMBASA_CENTER.x + 120, z: MOMBASA_CENTER.z - 45 },
      { x: MALINDI_CENTER.x - 20, z: MALINDI_CENTER.z + 40 },
      { x: LAMU_CENTER.x - 35, z: LAMU_CENTER.z + 30 },
    ],
    8.5,
    2
  );

  // Lang'ata–Karen Link (Wilson HKNW -> Karen Homestead -> Nairobi National Park)
  addMultiSegmentHighway(
    [
      { x: RUNWAY_CENTER.x - 10, z: RUNWAY_CENTER.z + 35 },
      { x: HOME_CENTER.x + 40, z: HOME_CENTER.z - 35 },
    ],
    7.5,
    2
  );
  addMultiSegmentHighway(
    [
      { x: RUNWAY_CENTER.x + 25, z: RUNWAY_CENTER.z + 40 },
      { x: NAIROBI_PARK_CENTER.x, z: NAIROBI_PARK_CENTER.z - 30 },
    ],
    7.5,
    1
  );

  // Merge static road, pillar & lamp geometries into 3 draw calls for smooth budget Android FPS
  if (roadGeos.length > 0) {
    const mergedRoads = mergeGeometries(roadGeos, false);
    roadGeos.forEach((g) => g.dispose());
    if (mergedRoads) {
      world.add(new THREE.Mesh(mergedRoads, roadMat));
      disposables.push(mergedRoads);
    }
  }
  if (pillarGeos.length > 0) {
    const mergedPillars = mergeGeometries(pillarGeos, false);
    pillarGeos.forEach((g) => g.dispose());
    if (mergedPillars) {
      world.add(new THREE.Mesh(mergedPillars, railMat));
      disposables.push(mergedPillars);
    }
  }
  if (lampGeos.length > 0) {
    const mergedLamps = mergeGeometries(lampGeos, false);
    lampGeos.forEach((g) => g.dispose());
    if (mergedLamps) {
      world.add(new THREE.Mesh(mergedLamps, runwayLightMat));
      disposables.push(mergedLamps);
    }
  }

  // SGR Madaraka Express Viaduct & Moving Kenyan Train (JKIA -> Voi -> Mombasa)!
  const sgrStart = new THREE.Vector3(JKIA_CENTER.x + 40, 11, JKIA_CENTER.z + 110);
  const sgrEnd = new THREE.Vector3(MOMBASA_CENTER.x + 40, 11, MOMBASA_CENTER.z + 90);
  const sgrDir = new THREE.Vector3().subVectors(sgrEnd, sgrStart);
  const sgrLen = sgrDir.length();
  const sgrMid = new THREE.Vector3().addVectors(sgrStart, sgrEnd).multiplyScalar(0.5);
  const sgrAngle = Math.atan2(sgrDir.x, sgrDir.z);
  const sgrTrack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, sgrLen), sgrTrackMat);
  sgrTrack.position.set(sgrMid.x, 11, sgrMid.z);
  sgrTrack.rotation.y = sgrAngle;
  world.add(sgrTrack);
  const sgrSegs = 28;
  for (let s = 0; s < sgrSegs; s++) {
    const t0 = s / sgrSegs;
    const t1 = (s + 1) / sgrSegs;
    const sx = THREE.MathUtils.lerp(sgrStart.x, sgrEnd.x, (t0 + t1) * 0.5);
    const sz = THREE.MathUtils.lerp(sgrStart.z, sgrEnd.z, (t0 + t1) * 0.5);
    const dxSeg = Math.abs(THREE.MathUtils.lerp(sgrStart.x, sgrEnd.x, t1) - THREE.MathUtils.lerp(sgrStart.x, sgrEnd.x, t0));
    const dzSeg = Math.abs(THREE.MathUtils.lerp(sgrStart.z, sgrEnd.z, t1) - THREE.MathUtils.lerp(sgrStart.z, sgrEnd.z, t0));
    registerBoxCollider(`sgr_viaduct_${s}`, 'SGR Madaraka Viaduct', 'building', sx, 11, sz, Math.max(6, dxSeg + 4), 2.4, Math.max(6, dzSeg + 4));
  }

  const sgrTrain = new THREE.Group();
  const locoRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const coachWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const stripeGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 });
  disposables.push(locoRedMat, coachWhiteMat, stripeGreenMat);
  const loco = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 12), locoRedMat);
  loco.position.set(0, 2.4, -18);
  sgrTrain.add(loco);
  for (let c = 0; c < 4; c++) {
    const coach = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.4, 11), coachWhiteMat);
    coach.position.set(0, 2.3, -4 + c * 12.5);
    const band = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 11), stripeGreenMat);
    band.position.set(0, 2.2, -4 + c * 12.5);
    sgrTrain.add(coach, band);
  }
  world.add(sgrTrain);
  let sgrProgress = 0.15;

  // Helper to build parked/flying Aircraft Models (shared geometry for budget Android speed)
  const sharedAiDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const sharedAiWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.18 });
  const sharedGlassMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.18, metalness: 0.5 });
  disposables.push(sharedAiDarkMat, sharedAiWhiteMat, sharedGlassMat);

  const buildJetMesh = (accentHex: number, withGear = false) => {
    const g = new THREE.Group();
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4 });
    disposables.push(accentMat);

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.0, 14, 12), sharedAiWhiteMat);
    fuse.rotation.x = Math.PI / 2;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 12), sharedAiWhiteMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -8.4;
    const cockpitGlass = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.55, 1.4), sharedAiDarkMat);
    cockpitGlass.position.set(0, 0.55, -6.9);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.26, 2.4), sharedAiWhiteMat);
    wing.position.set(0, -0.25, -0.5);
    const engL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 2.2, 10), sharedAiDarkMat);
    engL.rotation.x = Math.PI / 2;
    engL.position.set(-3.4, -0.75, -1.2);
    const engR = engL.clone();
    engR.position.x = 3.4;

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 2.4), accentMat);
    tailFin.position.set(0, 1.8, 5.6);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 1.3), sharedAiWhiteMat);
    hStab.position.set(0, 0.5, 6.0);

    const strobeL = new THREE.Mesh(lightGeo, wandMat);
    strobeL.position.set(-7.8, -0.15, -0.4);
    const strobeR = new THREE.Mesh(lightGeo, hiVisMat);
    strobeR.position.set(7.8, -0.15, -0.4);

    g.add(fuse, nose, cockpitGlass, wing, engL, engR, tailFin, hStab, strobeL, strobeR);

    if (withGear) {
      const gearStrutGeo = new THREE.BoxGeometry(0.22, 0.85, 0.22);
      const gearWheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10);
      gearWheelGeo.rotateZ(Math.PI / 2);
      disposables.push(gearStrutGeo, gearWheelGeo);
      [
        { x: 0, z: -5.2 },
        { x: -1.8, z: 0.4 },
        { x: 1.8, z: 0.4 },
      ].forEach((gp) => {
        const st = new THREE.Mesh(gearStrutGeo, sharedAiDarkMat);
        st.position.set(gp.x, -1.05, gp.z);
        const wh = new THREE.Mesh(gearWheelGeo, sharedAiDarkMat);
        wh.position.set(gp.x, -1.45, gp.z);
        g.add(st, wh);
      });
    }
    return g;
  };

  const buildBushPropMesh = (bodyHex: number, stripeHex: number) => {
    const g = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.45 });
    const sMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.4 });
    disposables.push(bMat, sMat);

    const fuse = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 6.2), bMat);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.18, 1.5), bMat);
    wing.position.set(0, 0.65, -0.3);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.6, 1.2), sMat);
    tail.position.set(0, 0.9, 2.6);
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.8), sMat);
    hTail.position.set(0, 0.2, 2.7);
    const gear = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 0.3), sharedAiDarkMat);
    gear.position.set(0, -0.7, -0.8);

    const propGroup = new THREE.Group();
    propGroup.position.set(0, 0, -3.25);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.06), sharedAiDarkMat);
    propGroup.add(blade);

    g.add(fuse, wing, tail, hTail, gear, propGroup);
    return { group: g, prop: propGroup };
  };

  const buildTwinPropMesh = (accentHex: number) => {
    const g = new THREE.Group();
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.42 });
    disposables.push(accentMat);

    const fuse = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.45, 9.2), sharedAiWhiteMat);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.0, 10), accentMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -5.6;
    const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.42, 4.8), sharedAiDarkMat);
    cabinWin.position.set(0, 0.25, -0.8);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.22, 1.9), sharedAiWhiteMat);
    wing.position.set(0, 0.85, -0.6);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 1.8), accentMat);
    tail.position.set(0, 1.45, 3.8);
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 1.0), sharedAiWhiteMat);
    hTail.position.set(0, 0.4, 4.0);

    const extraProps: THREE.Object3D[] = [];
    const nacGeo = new THREE.CylinderGeometry(0.36, 0.34, 1.9, 8);
    nacGeo.rotateX(Math.PI / 2);
    const bladeGeo = new THREE.BoxGeometry(2.1, 0.16, 0.06);
    disposables.push(nacGeo, bladeGeo);

    [-2.7, 2.7].forEach((nx) => {
      const nac = new THREE.Mesh(nacGeo, accentMat);
      nac.position.set(nx, 0.72, -1.3);
      const sp = new THREE.Group();
      sp.position.set(nx, 0.72, -2.35);
      sp.add(new THREE.Mesh(bladeGeo, sharedAiDarkMat));
      g.add(nac, sp);
      extraProps.push(sp);
    });

    g.add(fuse, nose, cabinWin, wing, tail, hTail);
    return { group: g, extraProps };
  };

  const buildChopperMesh = (accentHex: number) => {
    const g = new THREE.Group();
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4 });
    disposables.push(accentMat);

    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.45, 3.6), accentMat);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.3), sharedGlassMat);
    glass.position.set(0, 0.15, -1.6);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 4.4, 8), accentMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 0.25, 3.8);
    const skidL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 3.8), sharedAiDarkMat);
    skidL.position.set(-0.85, -1.0, -0.2);
    const skidR = skidL.clone();
    skidR.position.x = 0.85;

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 1.05, -0.1);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.06, 0.26), sharedAiDarkMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 8.4), sharedAiDarkMat);
    mainRotor.add(b1, b2);

    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.26, 0.45, 5.8);
    tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.16), sharedAiDarkMat));

    g.add(pod, glass, boom, skidL, skidR, mainRotor, tailRotor);
    return { group: g, mainRotor, tailRotor };
  };

  const buildGliderMesh = (accentHex: number) => {
    const g = new THREE.Group();
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35 });
    disposables.push(accentMat);

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 7.6, 10), sharedAiWhiteMat);
    fuse.rotation.x = Math.PI / 2;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 1.8), sharedGlassMat);
    canopy.position.set(0, 0.26, -1.6);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.12, 0.85), sharedAiWhiteMat);
    wing.position.set(0, 0.14, -0.5);
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.7), accentMat);
    tipL.position.set(-7.8, 0.35, -0.5);
    const tipR = tipL.clone();
    tipR.position.x = 7.8;
    const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.9), accentMat);
    vTail.position.set(0, 0.75, 3.4);
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.55), sharedAiWhiteMat);
    hTail.position.set(0, 1.35, 3.45);

    g.add(fuse, canopy, wing, tipL, tipR, vTail, hTail);
    return g;
  };

  // 9. Build All 11 Kenyan Airports + Karen Homestead + Marshallers + Passengers + Parked Vehicles
  const hangarMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.5 });
  const windsockMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
  const simbaTankMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 });
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.65, roughness: 0.25 });
  const avgasPadMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 });
  const avgasPumpMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const avgasSignTex = createSignTexture('AVGAS FUEL', '#facc15', '#0f172a');
  const avgasSignMat = new THREE.MeshStandardMaterial({ map: avgasSignTex, roughness: 0.5 });
  const avgasPadGeo = new THREE.BoxGeometry(12, 0.2, 8);
  const avgasTankGeo = new THREE.CylinderGeometry(1.7, 1.7, 5.2, 12);
  avgasTankGeo.rotateZ(Math.PI / 2);
  const avgasPumpGeo = new THREE.BoxGeometry(1.4, 2.4, 1.1);
  const avgasSignGeo = new THREE.BoxGeometry(7.2, 1.8, 0.35);
  disposables.push(
    hangarMat,
    windsockMat,
    simbaTankMat,
    solarMat,
    avgasPadMat,
    avgasPumpMat,
    avgasSignTex,
    avgasSignMat,
    avgasPadGeo,
    avgasTankGeo,
    avgasPumpGeo,
    avgasSignGeo
  );

  const windsocks: THREE.Mesh[] = [];

  KENYAN_AIRPORTS.forEach((ap, apIdx) => {
    const apGroup = new THREE.Group();
    const baseY = ap.elevationOffset;
    apGroup.position.set(ap.x, baseY, ap.z);
    world.add(apGroup);

    const rTex = createRunwayTexture(ap.surface, ap.icao);
    rTex.anisotropy = maxAnisotropy;
    const rMat = new THREE.MeshStandardMaterial({
      map: rTex,
      roughness: ap.surface === 'tarmac' ? 0.86 : 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(ap.length, ap.width), rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = 0.09;
    rMesh.receiveShadow = true;
    apGroup.add(rMesh);
    disposables.push(rTex, rMat);

    const lightSpacing = Math.max(24, ap.length / 8);
    for (let lx = -ap.length / 2 + 10; lx <= ap.length / 2 - 10; lx += lightSpacing) {
      [-ap.width / 2 - 1.2, ap.width / 2 + 1.2].forEach((lz) => {
        const lOrb = new THREE.Mesh(lightGeo, runwayLightMat);
        lOrb.position.set(lx, 0.45, lz);
        apGroup.add(lOrb);
      });
    }

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 8.5, 8), chromeColMat);
    pole.position.set(ap.length * 0.36, 4.25, -ap.width * 0.85);
    apGroup.add(pole);
    registerBoxCollider(`${ap.id}_windsock`, `${ap.shortName} Windsock Mast`, 'tower', ap.x + ap.length * 0.36, baseY + 4.3, ap.z - ap.width * 0.85, 2.2, 8.6, 2.2);
    const sock = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.0, 10, 1, true), windsockMat);
    sock.material.side = THREE.DoubleSide;
    sock.rotation.z = Math.PI / 2;
    sock.position.set(ap.length * 0.36 + 2.1, 8.1, -ap.width * 0.85);
    apGroup.add(sock);
    windsocks.push(sock);

    // Visible AVGAS Fuel Depot Bay beside every runway apron
    const fuelBayX = ap.length * 0.24;
    const fuelBayZ = -ap.width * 0.78;
    const fuelPad = new THREE.Mesh(avgasPadGeo, avgasPadMat);
    fuelPad.position.set(fuelBayX, 0.14, fuelBayZ);
    const fuelTank = new THREE.Mesh(avgasTankGeo, whiteRoofMat);
    fuelTank.position.set(fuelBayX - 2.2, 2.0, fuelBayZ - 1.4);
    const fuelPump = new THREE.Mesh(avgasPumpGeo, avgasPumpMat);
    fuelPump.position.set(fuelBayX + 2.8, 1.35, fuelBayZ - 0.8);
    const fuelSign = new THREE.Mesh(avgasSignGeo, avgasSignMat);
    fuelSign.position.set(fuelBayX, 4.6, fuelBayZ - 2.2);
    apGroup.add(fuelPad, fuelTank, fuelPump, fuelSign);
    registerBoxCollider(`${ap.id}_avgas`, `${ap.shortName} AVGAS Fuel Bay`, 'building', ap.x + fuelBayX, baseY + 2.6, ap.z + fuelBayZ - 1.2, 8.5, 5.4, 5.5);

    // Pair of Marshallers at every Kenyan runway apron
    spawnCrowdPerson(ap.x - ap.length * 0.16, ap.z - ap.width * 0.72, 'marshaller', 0.45, apIdx * 17 + 1, ap.shortName);
    spawnCrowdPerson(ap.x + ap.length * 0.12, ap.z - ap.width * 0.72, 'marshaller', 0.45, apIdx * 17 + 2, ap.shortName);

    if (ap.id === 'home') {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc7, roughness: 0.88 });
      const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 });
      const suvMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.4, metalness: 0.25 });
      const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });
      disposables.push(stoneMat, tileRoofMat, suvMat, hedgeMat);

      const houseBody = new THREE.Mesh(new THREE.BoxGeometry(18, 6.2, 13), stoneMat);
      houseBody.position.set(-22, 3.1, -44);
      const houseRoof = new THREE.Mesh(new THREE.ConeGeometry(14.5, 4.8, 4), tileRoofMat);
      houseRoof.rotation.y = Math.PI / 4;
      houseRoof.scale.set(1.25, 1, 0.95);
      houseRoof.position.set(-22, 8.4, -44);
      const porchLight = new THREE.Mesh(lightGeo, runwayLightMat);
      porchLight.position.set(-14, 3.6, -37.2);
      apGroup.add(houseBody, houseRoof, porchLight);
      registerBoxCollider('home_house', 'Karen Homestead House', 'building', ap.x - 22, baseY + 5, ap.z - 44, 18, 10, 13);

      const tankStand = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.2, 3.2), chromeColMat);
      tankStand.position.set(-35, 2.6, -46);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 3.1, 14), simbaTankMat);
      tank.position.set(-35, 6.7, -46);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(72, 1.8, 2.2), hedgeMat);
      hedge.position.set(-4, 0.9, -56);
      apGroup.add(tankStand, tank, hedge);
      registerBoxCollider('home_water_tank', 'Karen Simba Water Tower', 'tower', ap.x - 35, baseY + 4.3, ap.z - 46, 4.2, 8.6, 4.2);

      const pHangar = new THREE.Mesh(
        new THREE.CylinderGeometry(8.5, 8.5, 17, 14, 1, false, 0, Math.PI),
        hangarMat
      );
      pHangar.rotation.z = Math.PI / 2;
      pHangar.rotation.y = Math.PI / 2;
      pHangar.position.set(20, 0, -28);
      const solar = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 5), solarMat);
      solar.position.set(20, 8.6, -28);
      apGroup.add(pHangar, solar);
      registerBoxCollider('home_hangar', 'Private Home Hangar', 'building', ap.x + 20, baseY + 4.2, ap.z - 28, 17, 8.5, 17);

      const suv = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.8, 4.8), suvMat);
      suv.position.set(-7, 0.9, -37);
      apGroup.add(suv);
      registerBoxCollider('home_suv', 'Karen Land Cruiser', 'vehicle', ap.x - 7, baseY + 1, ap.z - 37, 2.5, 2, 5);
    } else if (ap.id === 'hkjk') {
      const terminal = new THREE.Mesh(new THREE.BoxGeometry(124, 15, 28), blueOfficeMat);
      terminal.position.set(0, 7.5, -46);
      apGroup.add(terminal);
      registerBoxCollider('jkia_terminal', 'JKIA Terminal Concourse', 'building', ap.x, baseY + 7.5, ap.z - 46, 124, 15, 28);

      [-34, 0, 34].forEach((jx, idx) => {
        const jb = new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.2, 14), chromeColMat);
        jb.position.set(jx, 5.2, -26);
        apGroup.add(jb);
        registerBoxCollider(`jkia_jb_${idx}`, 'JKIA Jetbridge', 'building', ap.x + jx, baseY + 5.2, ap.z - 26, 4.0, 3.6, 14.5);
      });
      [0, 1, 2].forEach((tIdx) => {
        const fTank = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 9, 14), whiteRoofMat);
        fTank.position.set(84 + tIdx * 15, 4.5, -44);
        apGroup.add(fTank);
        registerBoxCollider(`jkia_fuel_tank_${tIdx}`, 'JKIA Jet-A1 Fuel Tank', 'building', ap.x + 84 + tIdx * 15, baseY + 4.5, ap.z - 44, 12.2, 9.2, 12.2);
      });

      const atcStem = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 34, 12), whiteRoofMat);
      atcStem.position.set(-74, 17, -42);
      const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 4.8, 6, 14), cbkGlassMat);
      atcCab.position.set(-74, 36, -42);
      apGroup.add(atcStem, atcCab);
      registerBoxCollider('jkia_atc', 'JKIA Control Tower', 'tower', ap.x - 74, baseY + 19, ap.z - 42, 12, 39, 12);

      const j1 = buildJetMesh(0xdc2626, true);
      j1.position.set(-34, 1.65, -22);
      const j2 = buildJetMesh(0x16a34a, true);
      j2.position.set(34, 1.65, -22);
      apGroup.add(j1, j2);
      registerBoxCollider('jkia_jet1', 'Parked KQ Jet', 'vehicle', ap.x - 34, baseY + 2.0, ap.z - 22, 15, 5, 16);
      registerBoxCollider('jkia_jet2', 'Parked Safari Jet', 'vehicle', ap.x + 34, baseY + 2.0, ap.z - 22, 15, 5, 16);

      for (let p = 0; p < 10; p++) {
        spawnCrowdPerson(ap.x - 46 + p * 10, ap.z - 28, 'passenger', 2.6, p + 50, 'JKIA Concourse');
      }
    } else {
      const hangar = new THREE.Mesh(
        new THREE.CylinderGeometry(10, 10, 20, 14, 1, false, 0, Math.PI),
        hangarMat
      );
      hangar.rotation.z = Math.PI / 2;
      hangar.rotation.y = Math.PI / 2;
      hangar.position.set(-ap.length * 0.25, 0, -ap.width * 0.95);
      apGroup.add(hangar);
      registerBoxCollider(`${ap.id}_hangar`, `${ap.shortName} Hangar`, 'building', ap.x - ap.length * 0.25, baseY + 5, ap.z - ap.width * 0.95, 20, 10, 20);

      const towerH = ap.id === 'hknw' || ap.id === 'hkmo' || ap.id === 'hkki' ? 24 : 16;
      const tStem = new THREE.Mesh(new THREE.BoxGeometry(5, towerH, 5), whiteRoofMat);
      tStem.position.set(16, towerH / 2, -ap.width * 1.1);
      const tCab = new THREE.Mesh(new THREE.BoxGeometry(8, 4.5, 8), cbkGlassMat);
      tCab.position.set(16, towerH + 2.2, -ap.width * 1.1);
      apGroup.add(tStem, tCab);
      registerBoxCollider(`${ap.id}_atc`, `${ap.shortName} ATC Tower`, 'tower', ap.x + 16, baseY + (towerH + 4) / 2, ap.z - ap.width * 1.1, 8, towerH + 4, 8);

      const parked = buildBushPropMesh(0xf8fafc, apIdx % 2 === 0 ? 0xdc2626 : 0x0284c7).group;
      parked.position.set(-14, 1.0, -24);
      parked.rotation.y = 0.35;
      apGroup.add(parked);
      registerBoxCollider(`${ap.id}_parked_plane`, `Parked ${ap.shortName} Bush Plane`, 'vehicle', ap.x - 14, baseY + 1.5, ap.z - 24, 10.5, 3.6, 8.0);

      for (let p = 0; p < 5; p++) {
        spawnCrowdPerson(
          ap.x - 24 + p * 10,
          ap.z - 22,
          p % 2 === 0 ? 'passenger' : 'visitor',
          2.2,
          p + apIdx * 23 + 100,
          `${ap.shortName} Apron`
        );
      }

      if (ap.id === 'hkel') {
        for (let s = 0; s < 3; s++) {
          const silo = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 22, 14), whiteRoofMat);
          silo.position.set(-60 + s * 11, 11, -38);
          apGroup.add(silo);
          registerBoxCollider(`eldoret_silo_${s}`, 'Eldoret Grain Silo', 'tower', ap.x - 60 + s * 11, baseY + 11, ap.z - 38, 9.4, 22, 9.4);
        }
      } else if (ap.id === 'hkam') {
        const thatchMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.92 });
        disposables.push(thatchMat);
        for (let b = 0; b < 3; b++) {
          const hut = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2.8, 12), whiteRoofMat);
          hut.position.set(-40 + b * 14, 1.4, -36);
          const thatch = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 12), thatchMat);
          thatch.position.set(-40 + b * 14, 3.8, -36);
          apGroup.add(hut, thatch);
          registerBoxCollider(`amboseli_hut_${b}`, 'Amboseli Safari Banda', 'building', ap.x - 40 + b * 14, baseY + 2.6, ap.z - 36, 7.6, 5.2, 7.6);
        }
      } else if (ap.id === 'hkmo') {
        const cColors = [0xdc2626, 0x0284c7, 0xf59e0b, 0x16a34a];
        for (let c = 0; c < 6; c++) {
          const cMat = new THREE.MeshStandardMaterial({ color: cColors[c % cColors.length], roughness: 0.7 });
          const cx = 145 + (c % 2) * 12;
          const cz = 55 + Math.floor(c / 2) * 6;
          const cont = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 3.2), cMat);
          cont.position.set(cx, 1.6, cz);
          apGroup.add(cont);
          disposables.push(cMat);
          registerBoxCollider(`hkmo_container_${c}`, 'Mombasa Port Container', 'building', ap.x + cx, baseY + 1.6, ap.z + cz, 8.2, 3.4, 3.4);
        }
      }
    }
  });

  // 10. 24 Live Airborne AI Aircraft Across All 5 Airframe Classes Across Kenya!
  const aiFlights: AiFlightUnit[] = [];

  const registerAiFlight = (
    id: string,
    callsign: string,
    kind: AiFlightUnit['kind'],
    accentHex: number,
    waypoints: Array<{ x: number; y: number; z: number }>,
    speed: number,
    initialProgress: number
  ) => {
    let group: THREE.Group;
    let prop: THREE.Group | undefined;
    let extraProps: THREE.Object3D[] | undefined;
    let mainRotor: THREE.Object3D | undefined;
    let tailRotor: THREE.Object3D | undefined;

    if (kind === 'jet') {
      group = buildJetMesh(accentHex, false);
      group.scale.setScalar(1.22);
    } else if (kind === 'twin_prop') {
      const built = buildTwinPropMesh(accentHex);
      group = built.group;
      extraProps = built.extraProps;
      group.scale.setScalar(1.08);
    } else if (kind === 'chopper') {
      const built = buildChopperMesh(accentHex);
      group = built.group;
      mainRotor = built.mainRotor;
      tailRotor = built.tailRotor;
      group.scale.setScalar(1.15);
    } else if (kind === 'glider') {
      group = buildGliderMesh(accentHex);
      group.scale.setScalar(1.12);
    } else {
      const built = buildBushPropMesh(0xf8fafc, accentHex);
      group = built.group;
      prop = built.prop;
    }

    world.add(group);
    aiFlights.push({
      id,
      callsign,
      kind,
      group,
      prop,
      extraProps,
      mainRotor,
      tailRotor,
      waypoints,
      progress: initialProgress,
      speed,
      headingDeg: 0,
    });
  };

  registerAiFlight('kq412', 'KQ-412 Mombasa Express', 'jet', 0xdc2626, [
    { x: JKIA_CENTER.x, y: 122, z: JKIA_CENTER.z },
    { x: VOI_CENTER.x, y: 155, z: VOI_CENTER.z },
    { x: MOMBASA_CENTER.x + 120, y: 118, z: MOMBASA_CENTER.z },
    { x: MALINDI_CENTER.x, y: 126, z: MALINDI_CENTER.z },
  ], 64, 0.1);

  registerAiFlight('kq708', 'KQ-708 Rift & Lake', 'jet', 0x16a34a, [
    { x: JKIA_CENTER.x - 100, y: 145, z: JKIA_CENTER.z - 120 },
    { x: NAKURU_CENTER.x, y: 165, z: NAKURU_CENTER.z },
    { x: ELDORET_CENTER.x, y: 175, z: ELDORET_CENTER.z },
    { x: KISUMU_CENTER.x, y: 135, z: KISUMU_CENTER.z },
  ], 62, 0.45);

  registerAiFlight('jmb901', 'Jambo-901 Coastline Jet', 'jet', 0xf97316, [
    { x: JKIA_CENTER.x + 60, y: 150, z: JKIA_CENTER.z + 40 },
    { x: AMBOSELI_CENTER.x, y: 160, z: AMBOSELI_CENTER.z },
    { x: MOMBASA_CENTER.x, y: 140, z: MOMBASA_CENTER.z },
    { x: LAMU_CENTER.x - 150, y: 130, z: LAMU_CENTER.z },
  ], 66, 0.72);

  registerAiFlight('kq214', 'KQ-214 Northern Jet', 'jet', 0x0ea5e9, [
    { x: JKIA_CENTER.x, y: 155, z: JKIA_CENTER.z },
    { x: NANYUKI_CENTER.x, y: 172, z: NANYUKI_CENTER.z },
    { x: LODWAR_CENTER.x, y: 158, z: LODWAR_CENTER.z },
    { x: ELDORET_CENTER.x, y: 168, z: ELDORET_CENTER.z },
  ], 65, 0.32);

  registerAiFlight('eak550', '5Y-EAK Nairobi–Kisumu Jet', 'jet', 0xec4899, [
    { x: JKIA_CENTER.x - 40, y: 138, z: JKIA_CENTER.z },
    { x: LAKE_NAIVASHA_CENTER.x, y: 146, z: LAKE_NAIVASHA_CENTER.z },
    { x: KISUMU_CENTER.x - 60, y: 132, z: KISUMU_CENTER.z },
    { x: NAKURU_CENTER.x, y: 150, z: NAKURU_CENTER.z },
  ], 61, 0.84);

  registerAiFlight('tw_rift', '5Y-KFW Rift Twin-Otter', 'twin_prop', 0x0284c7, [
    { x: RUNWAY_CENTER.x, y: 74, z: RUNWAY_CENTER.z },
    { x: NAKURU_CENTER.x, y: 92, z: NAKURU_CENTER.z },
    { x: ELDORET_CENTER.x, y: 112, z: ELDORET_CENTER.z },
    { x: LODWAR_CENTER.x, y: 96, z: LODWAR_CENTER.z },
  ], 48, 0.22);

  registerAiFlight('tw_coast', '5Y-PWZ Lamu Express Twin', 'twin_prop', 0x0d9488, [
    { x: MOMBASA_CENTER.x, y: 76, z: MOMBASA_CENTER.z },
    { x: MALINDI_CENTER.x, y: 72, z: MALINDI_CENTER.z },
    { x: LAMU_CENTER.x, y: 70, z: LAMU_CENTER.z },
    { x: VOI_CENTER.x, y: 94, z: VOI_CENTER.z },
  ], 46, 0.55);

  registerAiFlight('tw_lake', '5Y-VIC Winam Twin', 'twin_prop', 0x7c3aed, [
    { x: KISUMU_CENTER.x, y: 78, z: KISUMU_CENTER.z },
    { x: NAKURU_CENTER.x, y: 96, z: NAKURU_CENTER.z },
    { x: HOME_CENTER.x, y: 72, z: HOME_CENTER.z },
  ], 47, 0.8);

  registerAiFlight('tw_tsavo', '5Y-TSV Tsavo Safari Twin', 'twin_prop', 0xea580c, [
    { x: RUNWAY_CENTER.x, y: 84, z: RUNWAY_CENTER.z },
    { x: AMBOSELI_CENTER.x, y: 86, z: AMBOSELI_CENTER.z },
    { x: VOI_CENTER.x, y: 88, z: VOI_CENTER.z },
    { x: MACHAKOS_CENTER.x, y: 90, z: MACHAKOS_CENTER.z },
  ], 47, 0.14);

  registerAiFlight('tw_eldoret', '5Y-ELD Highland Dash', 'twin_prop', 0x16a34a, [
    { x: ELDORET_CENTER.x, y: 108, z: ELDORET_CENTER.z },
    { x: KAKAMEGA_FOREST_CENTER.x, y: 94, z: KAKAMEGA_FOREST_CENTER.z },
    { x: KISUMU_CENTER.x, y: 82, z: KISUMU_CENTER.z },
  ], 45, 0.63);

  registerAiFlight('amref1', '5Y-AMF Flying Doctors', 'bush', 0xdc2626, [
    { x: RUNWAY_CENTER.x, y: 58, z: RUNWAY_CENTER.z },
    { x: MACHAKOS_CENTER.x, y: 82, z: MACHAKOS_CENTER.z },
    { x: AMBOSELI_CENTER.x, y: 65, z: AMBOSELI_CENTER.z },
    { x: HOME_CENTER.x, y: 65, z: HOME_CENTER.z },
  ], 38, 0.25);

  registerAiFlight('safari2', '5Y-SAF Nairobi Tour', 'bush', 0xf59e0b, [
    { x: RUNWAY_CENTER.x - 80, y: 48, z: RUNWAY_CENTER.z - 60 },
    { x: LAKE_CENTER.x - 40, y: 52, z: LAKE_CENTER.z },
    { x: WESTLANDS_CENTER.x, y: 110, z: WESTLANDS_CENTER.z },
    { x: CBD_CENTER.x - 60, y: 95, z: CBD_CENTER.z + 40 },
  ], 32, 0.6);

  registerAiFlight('mtk1', '5Y-MTK Alpine Hopper', 'bush', 0x0284c7, [
    { x: THIKA_CENTER.x, y: 85, z: THIKA_CENTER.z },
    { x: NANYUKI_CENTER.x, y: 135, z: NANYUKI_CENTER.z },
    { x: MT_KENYA_CENTER.x - 280, y: 210, z: MT_KENYA_CENTER.z + 240 },
    { x: SAMBURU_CENTER.x, y: 115, z: SAMBURU_CENTER.z },
  ], 40, 0.3);

  registerAiFlight('turk1', '5Y-TRK Jade Frontier', 'bush', 0x14b8a6, [
    { x: ELDORET_CENTER.x, y: 120, z: ELDORET_CENTER.z },
    { x: LODWAR_CENTER.x, y: 95, z: LODWAR_CENTER.z },
    { x: TURKANA_CENTER.x - 160, y: 105, z: TURKANA_CENTER.z },
  ], 44, 0.5);

  registerAiFlight('bush_amb', '5Y-AMB Kilimanjaro Bush', 'bush', 0x84cc16, [
    { x: AMBOSELI_CENTER.x - 80, y: 74, z: AMBOSELI_CENTER.z },
    { x: VOI_CENTER.x, y: 78, z: VOI_CENTER.z },
    { x: NAIROBI_PARK_CENTER.x, y: 66, z: NAIROBI_PARK_CENTER.z },
  ], 39, 0.77);

  registerAiFlight('bush_rift', '5Y-RFT Naivasha Flyer', 'bush', 0x2563eb, [
    { x: LAKE_NAIVASHA_CENTER.x, y: 68, z: LAKE_NAIVASHA_CENTER.z },
    { x: LAKE_NAKURU_CENTER.x, y: 74, z: LAKE_NAKURU_CENTER.z },
    { x: MAU_FOREST_CENTER.x, y: 88, z: MAU_FOREST_CENTER.z },
  ], 37, 0.12);

  registerAiFlight('bush_nbo', '5Y-NBO Wilson Pattern', 'bush', 0xe11d48, [
    { x: RUNWAY_CENTER.x + 120, y: 52, z: RUNWAY_CENTER.z + 110 },
    { x: JKIA_CENTER.x - 140, y: 64, z: JKIA_CENTER.z + 80 },
    { x: THIKA_CENTER.x, y: 76, z: THIKA_CENTER.z },
    { x: KARURA_CENTER.x, y: 62, z: KARURA_CENTER.z },
  ], 36, 0.44);

  registerAiFlight('heli_wilson', '5Y-KPS Nairobi Heli-1', 'chopper', 0x2563eb, [
    { x: RUNWAY_CENTER.x + 25, y: 42, z: RUNWAY_CENTER.z - 35 },
    { x: CBD_CENTER.x + 38, y: 108, z: CBD_CENTER.z - 20 },
    { x: KARURA_CENTER.x, y: 56, z: KARURA_CENTER.z },
    { x: NAIROBI_PARK_CENTER.x, y: 44, z: NAIROBI_PARK_CENTER.z },
  ], 28, 0.15);

  registerAiFlight('heli_tsavo', '5Y-KWS Ranger Chopper', 'chopper', 0x15803d, [
    { x: VOI_CENTER.x - 40, y: 54, z: VOI_CENTER.z },
    { x: AMBOSELI_CENTER.x, y: 58, z: AMBOSELI_CENTER.z },
    { x: MACHAKOS_CENTER.x, y: 66, z: MACHAKOS_CENTER.z },
  ], 29, 0.42);

  registerAiFlight('heli_coast', '5Y-CGD Coastguard Heli', 'chopper', 0xf97316, [
    { x: MOMBASA_CENTER.x + 160, y: 48, z: MOMBASA_CENTER.z },
    { x: ARABUKO_FOREST_CENTER.x, y: 54, z: ARABUKO_FOREST_CENTER.z },
    { x: MALINDI_CENTER.x, y: 48, z: MALINDI_CENTER.z },
    { x: LAMU_CENTER.x, y: 50, z: LAMU_CENTER.z },
  ], 30, 0.68);

  registerAiFlight('heli_mtk', '5Y-RES Alpine Rescue Heli', 'chopper', 0xdc2626, [
    { x: NANYUKI_CENTER.x, y: 98, z: NANYUKI_CENTER.z },
    { x: ABERDARE_FOREST_CENTER.x, y: 104, z: ABERDARE_FOREST_CENTER.z },
    { x: FOURTEEN_FALLS_CENTER.x, y: 78, z: FOURTEEN_FALLS_CENTER.z },
  ], 29, 0.91);

  registerAiFlight('glider_rift', '5Y-GLD Rift Ridge Soarer', 'glider', 0xfacc15, [
    { x: HELLS_GATE_CENTER.x - 120, y: 104, z: HELLS_GATE_CENTER.z - 120 },
    { x: LAKE_NAIVASHA_CENTER.x + 90, y: 112, z: LAKE_NAIVASHA_CENTER.z },
    { x: LAKE_NAKURU_CENTER.x, y: 102, z: LAKE_NAKURU_CENTER.z },
  ], 26, 0.35);

  registerAiFlight('glider_mtk', '5Y-SOL Mt. Kenya Sailplane', 'glider', 0x38bdf8, [
    { x: NANYUKI_CENTER.x, y: 145, z: NANYUKI_CENTER.z },
    { x: FOURTEEN_FALLS_CENTER.x, y: 120, z: FOURTEEN_FALLS_CENTER.z },
    { x: MT_KENYA_CENTER.x - 240, y: 195, z: MT_KENYA_CENTER.z + 160 },
  ], 27, 0.68);

  registerAiFlight('glider_aberdare', '5Y-ABD Aberdare Thermal', 'glider', 0x34d399, [
    { x: ABERDARE_FOREST_CENTER.x - 140, y: 132, z: ABERDARE_FOREST_CENTER.z },
    { x: THIKA_CENTER.x, y: 108, z: THIKA_CENTER.z },
    { x: NGONG_FOREST_CENTER.x, y: 96, z: NGONG_FOREST_CENTER.z },
  ], 26, 0.18);

  // 11. Lake Victoria, Lake Turkana & Indian Ocean Dhows + Fishermen
  const dhows: Array<{ group: THREE.Group; bx: number; bz: number; phase: number }> = [];
  const dhowWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, side: THREE.DoubleSide, roughness: 0.6 });
  disposables.push(dhowWoodMat, sailMat);

  [
    { x: KISUMU_CENTER.x - 280, z: KISUMU_CENTER.z - 40 },
    { x: KISUMU_CENTER.x - 320, z: KISUMU_CENTER.z + 90 },
    { x: MOMBASA_CENTER.x + 380, z: MOMBASA_CENTER.z - 50 },
    { x: MALINDI_CENTER.x + 280, z: MALINDI_CENTER.z + 30 },
    { x: TURKANA_CENTER.x - 50, z: TURKANA_CENTER.z },
  ].forEach((d, idx) => {
    const dg = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 7.2), dhowWoodMat);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.8, 6), dhowWoodMat);
    mast.position.y = 3.5;
    const sail = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.4, 3), sailMat);
    sail.position.set(0.4, 4.0, 0);
    sail.scale.set(0.1, 1, 1);
    dg.add(hull, mast, sail);
    dg.position.set(d.x, idx === 4 ? 2.6 : WATER_LEVEL + 0.35, d.z);
    world.add(dg);
    dhows.push({ group: dg, bx: d.x, bz: d.z, phase: idx * 1.7 });
  });

  // Lakeside, Pier & Beach Fishermen
  [
    { x: KISUMU_CENTER.x - 140, z: KISUMU_CENTER.z + 20, name: 'Kisumu Dunga Pier' },
    { x: KISUMU_CENTER.x - 138, z: KISUMU_CENTER.z - 18, name: 'Kisumu Dunga Pier' },
    { x: KISUMU_CENTER.x - 150, z: KISUMU_CENTER.z + 55, name: 'Kisumu Waterfront' },
    { x: MALINDI_CENTER.x + 125, z: MALINDI_CENTER.z + 24, name: 'Malindi Coral Reef' },
    { x: MALINDI_CENTER.x + 120, z: MALINDI_CENTER.z - 22, name: 'Malindi Coral Reef' },
    { x: MOMBASA_CENTER.x + 270, z: MOMBASA_CENTER.z + 115, name: 'Fort Jesus & Old Town' },
    { x: MOMBASA_CENTER.x + 265, z: MOMBASA_CENTER.z + 165, name: 'Nyali Channel' },
  ].forEach((f, idx) => {
    spawnCrowdPerson(f.x, f.z, 'fisherman', 2.8, idx + 450, f.name);
  });

  // 12. Authentic Kenyan Ecological Forests (Aberdare, Mt. Kenya, Mau, Kakamega, Karura, Ngong, Arabuko-Sokoke) + Savannah Acacias
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
  const acaciaLeafMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 });
  const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.94 });
  disposables.push(trunkMat, acaciaLeafMat, palmLeafMat, rockMat);

  const treeCount = 1350;
  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.65, 5.5, 7);
  const crownGeo = new THREE.CylinderGeometry(5.2, 2.2, 2.2, 9);
  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crownsInst = new THREE.InstancedMesh(crownGeo, acaciaLeafMat, treeCount);

  const cTmp = new THREE.Color();
  let placed = 0;

  const tryPlaceTree = (tx: number, tz: number, hexColor: number, scaleBase: number, idxSeed: number, addCollider: boolean) => {
    if (placed >= treeCount) return;
    if (
      isInsideUhuruLake(tx, tz) > 0.01 ||
      isCoastalOcean(tx, tz) ||
      isLakeVictoria(tx, tz) ||
      isLakeNakuru(tx, tz) > 0.01 ||
      isLakeTurkana(tx, tz) > 0.01 ||
      isLakeNaivasha(tx, tz) > 0.01
    ) {
      return;
    }
    if (Math.hypot(tx - SBLOCK_CENTER.x, tz - SBLOCK_CENTER.z) < 95) return;
    if (Math.hypot(tx - CBD_CENTER.x, tz - CBD_CENTER.z) < 160) return;
    if (Math.hypot(tx - WESTLANDS_CENTER.x, tz - WESTLANDS_CENTER.z) < 130) return;
    if (KENYAN_AIRPORTS.some((ap) => Math.abs(tx - ap.x) < ap.length * 0.72 && Math.abs(tz - ap.z) < ap.width * 2.5)) return;
    if (KENYAN_CRATERS_HOLES.some((cr) => Math.hypot(tx - cr.x, tz - cr.z) < cr.innerRadius + 6)) return;

    const ty = getTerrainHeight(tx, tz);
    if (ty < WATER_LEVEL + 0.5 || ty > 142) return;

    const scale = scaleBase + ((idxSeed * 37) % 100) / 170;
    dummy.position.set(tx, ty + 2.6 * scale, tz);
    dummy.rotation.set(0, (idxSeed * 1.1) % Math.PI, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunksInst.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(tx, ty + 5.8 * scale, tz);
    dummy.scale.set(scale * 1.12, scale * 0.9, scale * 1.12);
    dummy.updateMatrix();
    crownsInst.setMatrixAt(placed, dummy.matrix);

    cTmp.setHex(hexColor).offsetHSL(0, 0, ((idxSeed % 5) - 2) * 0.03);
    crownsInst.setColorAt(placed, cTmp);

    if (addCollider) {
      registerBoxCollider(`tree_${placed}`, 'Kenyan Forest / Acacia Tree', 'tree', tx, ty + 4.2 * scale, tz, 6.2 * scale, 7.5 * scale, 6.2 * scale);
    }
    placed++;
  };

  // Real Kenyan Forest Reserves (dense clusters matching Kenya's water towers & rainforests)
  const kenyanForestZones = [
    { cx: ABERDARE_FOREST_CENTER.x, cz: ABERDARE_FOREST_CENTER.z, radius: 265, count: 130, color: 0x166534, scale: 1.05 },
    { cx: MT_KENYA_CENTER.x - 160, cz: MT_KENYA_CENTER.z + 180, radius: 290, count: 115, color: 0x14532d, scale: 1.05 },
    { cx: MAU_FOREST_CENTER.x, cz: MAU_FOREST_CENTER.z, radius: 295, count: 145, color: 0x15803d, scale: 1.08 },
    { cx: KAKAMEGA_FOREST_CENTER.x, cz: KAKAMEGA_FOREST_CENTER.z, radius: 215, count: 105, color: 0x16a34a, scale: 1.12 },
    { cx: ARABUKO_FOREST_CENTER.x, cz: ARABUKO_FOREST_CENTER.z, radius: 185, count: 85, color: 0x15803d, scale: 1.0 },
    { cx: NGONG_FOREST_CENTER.x, cz: NGONG_FOREST_CENTER.z, radius: 120, count: 55, color: 0x166534, scale: 0.95 },
    { cx: KARURA_CENTER.x, cz: KARURA_CENTER.z, radius: 115, count: 48, color: 0x15803d, scale: 0.95 },
    { cx: NAIROBI_PARK_CENTER.x + 120, cz: NAIROBI_PARK_CENTER.z + 60, radius: 220, count: 55, color: 0x65a30d, scale: 0.85 },
    { cx: AMBOSELI_CENTER.x - 180, cz: AMBOSELI_CENTER.z - 90, radius: 240, count: 50, color: 0x65a30d, scale: 0.85 },
    { cx: CHYULU_CENTER.x, cz: CHYULU_CENTER.z, radius: 220, count: 60, color: 0x15803d, scale: 0.92 },
    { cx: MT_ELGON_CENTER.x + 190, cz: MT_ELGON_CENTER.z + 140, radius: 240, count: 75, color: 0x166534, scale: 1.04 },
  ];

  kenyanForestZones.forEach((fz, fIdx) => {
    for (let i = 0; i < fz.count && placed < treeCount; i++) {
      const ang = i * 2.39996 + fIdx * 1.7;
      const rad = 18 + Math.sqrt((i + 1) / fz.count) * fz.radius;
      tryPlaceTree(
        fz.cx + Math.cos(ang) * rad,
        fz.cz + Math.sin(ang) * rad,
        fz.color,
        fz.scale,
        i + fIdx * 131,
        true
      );
    }
  });

  // Scattered Savannah Acacias, Nairobi Jacarandas & Rift Scrub across remaining Kenya
  for (let i = 0; i < 950 && placed < treeCount; i++) {
    const angle = i * 2.39996;
    const rad = 150 + Math.sqrt(i / 950) * 3300;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    const biome = getBiomeAt(tx, tz);
    // Keep arid Turkana desert mostly sparse
    if (biome.id === 'turkana_north' && i % 4 !== 0) continue;
    const hex =
      (biome.id === 'nairobi_hub' || biome.id === 'karen_homestead') && i % 3 === 0
        ? 0x9333ea
        : biome.id === 'athi_savannah' || biome.id === 'amboseli_kili' || biome.id === 'tsavo_voi' || biome.id === 'turkana_north'
          ? 0x65a30d
          : 0x15803d;
    tryPlaceTree(tx, tz, hex, 0.82, i, true);
  }

  trunksInst.count = placed;
  crownsInst.count = placed;
  trunksInst.instanceMatrix.needsUpdate = true;
  crownsInst.instanceMatrix.needsUpdate = true;
  if (crownsInst.instanceColor) crownsInst.instanceColor.needsUpdate = true;
  trunksInst.computeBoundingSphere();
  crownsInst.computeBoundingSphere();
  world.add(trunksInst, crownsInst);
  disposables.push(trunkGeo, crownGeo);

  // Coastal & Lakeside Palms
  [
    { x: LAKE_CENTER.x + 88, z: LAKE_CENTER.z - 12 },
    { x: LAKE_CENTER.x + 92, z: LAKE_CENTER.z + 8 },
    { x: LAKE_CENTER.x - 86, z: LAKE_CENTER.z - 18 },
    { x: MOMBASA_CENTER.x + 190, z: MOMBASA_CENTER.z - 65 },
    { x: MOMBASA_CENTER.x + 250, z: MOMBASA_CENTER.z + 45 },
    { x: MALINDI_CENTER.x + 120, z: MALINDI_CENTER.z - 45 },
    { x: MALINDI_CENTER.x + 130, z: MALINDI_CENTER.z + 55 },
    { x: KISUMU_CENTER.x - 95, z: KISUMU_CENTER.z + 45 },
    { x: DIANI_UKUNDA_CENTER.x + 110, z: DIANI_UKUNDA_CENTER.z + 25 },
  ].forEach((pp, pIdx) => {
    const py = getTerrainHeight(pp.x, pp.z);
    const palm = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 9.5, 8), trunkMat);
    stem.position.y = 4.7;
    stem.rotation.z = 0.08;
    palm.add(stem);
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.2, 5), palmLeafMat);
      frond.position.y = 9.3;
      frond.rotation.z = Math.PI / 2.6;
      frond.rotation.y = (f / 6) * Math.PI * 2;
      palm.add(frond);
    }
    palm.position.set(pp.x, py, pp.z);
    world.add(palm);
    registerBoxCollider(`coastal_palm_${pIdx}`, 'Kenyan Coconut Palm', 'tree', pp.x, py + 5.4, pp.z, 5.4, 11.0, 5.4);
  });

  // Procedural Rift, Tsavo & Northern Kopje Boulders
  const rockGeo = new THREE.DodecahedronGeometry(4.4, 0);
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, 260);
  let rPlaced = 0;
  for (let i = 0; i < 260; i++) {
    const ang = i * 1.77;
    const dist = 480 + (i % 28) * 112;
    const rx = Math.cos(ang) * dist;
    const rz = Math.sin(ang) * dist;
    const ry = getTerrainHeight(rx, rz);
    if (ry < WATER_LEVEL + 0.5) continue;
    if (KENYAN_AIRPORTS.some((ap) => Math.abs(rx - ap.x) < ap.length * 0.7 && Math.abs(rz - ap.z) < ap.width * 2.4)) continue;
    const sx = 0.8 + (i % 4) * 0.45;
    const sy = 0.6 + (i % 3) * 0.35;
    const sz = 0.8 + (i % 5) * 0.3;
    dummy.position.set(rx, ry + 1.1, rz);
    dummy.rotation.set(i * 0.4, i * 0.9, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockInst.setMatrixAt(rPlaced, dummy.matrix);
    registerBoxCollider(`boulder_${rPlaced}`, 'Rift Valley Boulder', 'building', rx, ry + 1.1 + 1.8 * sy, rz, 6.8 * sx, 6.4 * sy, 6.8 * sz);
    rPlaced++;
  }
  rockInst.count = rPlaced;
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.computeBoundingSphere();
  world.add(rockInst);
  disposables.push(rockGeo);

  // 13. Roaming Savannah Giraffes & Amboseli Elephants
  const wildlife: Array<{ group: THREE.Group; originX: number; originZ: number; phase: number; speed: number; isGiraffe: boolean }> = [];
  const giraffeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const elephantMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 });
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  disposables.push(giraffeMat, spotMat, elephantMat, tuskMat);

  for (let g = 0; g < 10; g++) {
    const gx = 540 + (g % 5) * 72;
    const gz = 460 + Math.floor(g / 5) * 85;
    const gGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 2.4), giraffeMat);
    body.position.y = 2.6;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 3.2, 8), giraffeMat);
    neck.position.set(0, 4.4, -0.9);
    neck.rotation.x = 0.22;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.85), spotMat);
    head.position.set(0, 6.0, -1.3);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 1.8), spotMat);
    legs.position.y = 1.05;
    gGroup.add(body, neck, head, legs);
    gGroup.position.set(gx, getTerrainHeight(gx, gz), gz);
    world.add(gGroup);
    wildlife.push({ group: gGroup, originX: gx, originZ: gz, phase: g * 1.4, speed: 0.26, isGiraffe: true });
  }

  for (let e = 0; e < 8; e++) {
    const ex = AMBOSELI_CENTER.x - 145 + (e % 4) * 72;
    const ez = AMBOSELI_CENTER.z - 100 + Math.floor(e / 4) * 85;
    const eGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 3.6), elephantMat);
    body.position.y = 2.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.5), elephantMat);
    head.position.set(0, 2.5, -2.1);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.16, 1.8, 8), elephantMat);
    trunk.position.set(0, 1.6, -2.9);
    trunk.rotation.x = 0.25;
    const tuskL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 6), tuskMat);
    tuskL.rotation.x = -Math.PI / 2.2;
    tuskL.position.set(-0.5, 2.0, -2.9);
    const tuskR = tuskL.clone();
    tuskR.position.x = 0.5;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 2.8), elephantMat);
    legs.position.y = 0.6;
    eGroup.add(body, head, trunk, tuskL, tuskR, legs);
    eGroup.position.set(ex, getTerrainHeight(ex, ez), ez);
    world.add(eGroup);
    wildlife.push({ group: eGroup, originX: ex, originZ: ez, phase: e * 2.1, speed: 0.18, isGiraffe: false });
  }

  // 14. 12 Named Kenyan NPCs
  const npcBeacons: THREE.Object3D[] = [];
  NPC_CHARACTERS.forEach((npc) => {
    const npcMesh = createNpcCharacterMesh(npc);
    const ny = Math.max(0.2, getTerrainHeight(npc.x, npc.z));
    npcMesh.position.set(npc.x, ny, npc.z);
    world.add(npcMesh);
    const beacon = npcMesh.getObjectByName('npc_beacon');
    if (beacon) npcBeacons.push(beacon);
  });

  // 15. Dynamic Multi-Layer Procedural Clouds Across All Kenya
  const clouds = new THREE.Group();
  const lowCloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
  });
  const midCloudMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
  });
  const highCloudMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.98,
    metalness: 0.0,
    transparent: true,
    opacity: 0.48,
  });
  const puffGeo = new THREE.SphereGeometry(18, 10, 8);
  disposables.push(lowCloudMat, midCloudMat, highCloudMat, puffGeo);

  const cloudNodes: CloudNode[] = [];
  for (let c = 0; c < 68; c++) {
    const layer: CloudNode['layer'] = c < 36 ? 'low' : c < 56 ? 'mid' : 'high';
    const mat = layer === 'low' ? lowCloudMat : layer === 'mid' ? midCloudMat : highCloudMat;
    const cluster = new THREE.Group();
    const ang = (c / 68) * Math.PI * 2 + (c % 3) * 0.4;
    const rad = 260 + ((c * 317) % 4100);
    const baseY =
      layer === 'low'
        ? 125 + (c % 5) * 18
        : layer === 'mid'
          ? 205 + (c % 4) * 26
          : 295 + (c % 3) * 28;

    cluster.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
    const puffCount = layer === 'high' ? 3 : 4;
    for (let p = 0; p < puffCount; p++) {
      const puff = new THREE.Mesh(puffGeo, mat);
      puff.position.set((p - 1.5) * 18, (p % 2) * 4, ((p * 7) % 3) * 7);
      if (layer === 'high') {
        puff.scale.set(2.5, 0.35, 1.35);
      } else if (layer === 'mid') {
        puff.scale.set(1.85, 0.65, 1.4);
      } else {
        puff.scale.set(1.35, 0.8, 1.1);
      }
      cluster.add(puff);
    }
    clouds.add(cluster);
    cloudNodes.push({
      group: cluster,
      layer,
      baseY,
      baseScale: 0.9 + (c % 4) * 0.24,
      speedMult: layer === 'low' ? 0.9 : layer === 'mid' ? 1.15 : 1.45,
      phase: c * 0.7,
    });
  }
  world.add(clouds);

  const targetLowCol = new THREE.Color(0xffffff);
  const targetMidCol = new THREE.Color(0xf1f5f9);
  const targetSkyTop = new THREE.Color(0x2563eb);
  const targetSkyMid = new THREE.Color(0x7dd3fc);
  const targetSkyHor = new THREE.Color(0xe0f2fe);
  const stormSky1 = new THREE.Color(0x1e293b);
  const stormSky2 = new THREE.Color(0x475569);
  const stormSky3 = new THREE.Color(0x64748b);

  const dynamicObstacleScratch: DynamicCollisionObstacle[] = [];
  const getDynamicObstaclesNear = (px: number, pz: number): DynamicCollisionObstacle[] => {
    dynamicObstacleScratch.length = 0;

    // 1. Moving Kenyan matatus, buses & highway lorries (dual segments for long buses/trucks)
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (!v.group.visible) continue;
      const vx = v.group.position.x;
      const vz = v.group.position.z;
      if (Math.abs(vx - px) > 35 || Math.abs(vz - pz) > 35) continue;
      const vy = v.group.position.y;
      const rot = v.group.rotation.y;
      if (v.isBusOrTruck) {
        const fwdX = Math.sin(rot);
        const fwdZ = Math.cos(rot);
        dynamicObstacleScratch.push(
          {
            id: `veh_${i}_f`,
            label: 'Kenyan Bus / Lorry',
            kind: 'vehicle',
            x: vx + fwdX * 2.1,
            y: vy + 1.4,
            z: vz + fwdZ * 2.1,
            halfX: 1.75,
            halfY: 1.5,
            halfZ: 2.2,
          },
          {
            id: `veh_${i}_r`,
            label: 'Kenyan Bus / Lorry',
            kind: 'vehicle',
            x: vx - fwdX * 2.1,
            y: vy + 1.4,
            z: vz - fwdZ * 2.1,
            halfX: 1.75,
            halfY: 1.5,
            halfZ: 2.2,
          }
        );
      } else {
        dynamicObstacleScratch.push({
          id: `veh_${i}`,
          label: 'Kenyan Matatu',
          kind: 'vehicle',
          x: vx,
          y: vy + 1.1,
          z: vz,
          halfX: 1.9,
          halfY: 1.3,
          halfZ: 2.3,
        });
      }
    }

    // 2. Moving SGR Madaraka Express Train (sampled along locomotive + 4 passenger coaches)
    const tx = sgrTrain.position.x;
    const tz = sgrTrain.position.z;
    if (Math.abs(tx - px) < 75 && Math.abs(tz - pz) < 75) {
      const sgrSin = Math.sin(sgrTrain.rotation.y);
      const sgrCos = Math.cos(sgrTrain.rotation.y);
      const coachOffsets = [-18, -4, 8.5, 21, 33.5];
      for (let c = 0; c < coachOffsets.length; c++) {
        const off = coachOffsets[c];
        dynamicObstacleScratch.push({
          id: `sgr_car_${c}`,
          label: 'SGR Madaraka Express Train',
          kind: 'train',
          x: tx + sgrSin * off,
          y: sgrTrain.position.y + 2.3,
          z: tz + sgrCos * off,
          halfX: 3.4,
          halfY: 2.1,
          halfZ: 5.8,
        });
      }
    }

    // 3. Roaming Wildlife (Giraffes & Elephants)
    for (let i = 0; i < wildlife.length; i++) {
      const w = wildlife[i];
      if (!w.group.visible) continue;
      const wx = w.group.position.x;
      const wz = w.group.position.z;
      if (Math.abs(wx - px) > 25 || Math.abs(wz - pz) > 25) continue;
      dynamicObstacleScratch.push({
        id: `wild_${i}`,
        label: w.isGiraffe ? 'Savannah Giraffe' : 'Amboseli Elephant',
        kind: 'wildlife',
        x: wx,
        y: w.group.position.y + (w.isGiraffe ? 3.1 : 2.0),
        z: wz,
        halfX: w.isGiraffe ? 1.5 : 2.0,
        halfY: w.isGiraffe ? 3.2 : 2.1,
        halfZ: w.isGiraffe ? 1.7 : 2.3,
      });
    }

    // 4. Lake Victoria, Turkana & Coastal Dhows + Uhuru Pedal Boats
    for (let i = 0; i < dhows.length; i++) {
      const d = dhows[i];
      if (!d.group.visible) continue;
      const dx = d.group.position.x;
      const dz = d.group.position.z;
      if (Math.abs(dx - px) > 25 || Math.abs(dz - pz) > 25) continue;
      dynamicObstacleScratch.push({
        id: `dhow_${i}`,
        label: 'Kenyan Sailing Dhow',
        kind: 'vessel',
        x: dx,
        y: d.group.position.y + 3.2,
        z: dz,
        halfX: 2.4,
        halfY: 3.6,
        halfZ: 3.8,
      });
    }
    for (let i = 0; i < pedalBoats.length; i++) {
      const pb = pedalBoats[i];
      if (Math.abs(pb.position.x - px) > 20 || Math.abs(pb.position.z - pz) > 20) continue;
      dynamicObstacleScratch.push({
        id: `pboat_${i}`,
        label: 'Uhuru Park Pedal Boat',
        kind: 'vessel',
        x: pb.position.x,
        y: pb.position.y + 0.7,
        z: pb.position.z,
        halfX: 1.8,
        halfY: 1.1,
        halfZ: 1.8,
      });
    }

    return dynamicObstacleScratch;
  };

  return {
    group: world,
    colliders,
    queryCollidersNear,
    getDynamicObstaclesNear,
    getAiTraffic: () =>
      aiFlights.map((a) => ({
        id: a.id,
        callsign: a.callsign,
        kind: a.kind,
        x: a.group.position.x,
        y: a.group.position.y,
        z: a.group.position.z,
        headingDeg: a.headingDeg,
      })),
    getCrowdPeople: () =>
      crowdUnits.map((cu) => ({
        id: cu.id,
        label: cu.label,
        role: cu.role,
        activity: cu.activity,
        locationName: cu.locationName,
        x: cu.curX,
        y: cu.baseY,
        z: cu.curZ,
      })),
    getNearestCrowdPerson: (px, pz, maxDist) => {
      let best: CrowdUnit | null = null;
      let bestD2 = maxDist * maxDist;
      for (let i = 0; i < crowdUnits.length; i++) {
        const cu = crowdUnits[i];
        const dx = cu.curX - px;
        const dz = cu.curZ - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = cu;
        }
      }
      if (!best) return null;
      return {
        id: best.id,
        label: best.label,
        role: best.role,
        activity: best.activity,
        locationName: best.locationName,
        x: best.curX,
        y: best.baseY,
        z: best.curZ,
      };
    },
    scatterCrowdNear: (px, pz, radius = 26) => {
      for (const cu of crowdUnits) {
        const dx = cu.curX - px;
        const dz = cu.curZ - pz;
        const dist = Math.hypot(dx, dz);
        if (dist < radius) {
          const ang = Math.atan2(dz, dx) + (Math.random() - 0.5) * 0.5;
          cu.panicTimer = 3.2;
          cu.panicDx = Math.cos(ang) * 7.5;
          cu.panicDz = Math.sin(ang) * 7.5;
        }
      }
    },
    update: (elapsed, dt, biomeId, scenario, windX, windZ, timeOfDay, playerX = 0, playerZ = 0, weatherMode = 'auto') => {
      // Keep sky dome & sun centered on player so horizon never clips to black anywhere in Kenya
      skyDome.position.set(playerX, 0, playerZ);
      const sunHeight = timeOfDay === 'dawn' ? 680 : timeOfDay === 'golden' ? 620 : timeOfDay === 'night' ? -1800 : 2500;
      sunDisc.visible = timeOfDay !== 'night' && weatherMode !== 'squall' && weatherMode !== 'mist';
      sunDisc.position.set(
        playerX + (timeOfDay === 'golden' ? -2800 : 2400),
        sunHeight,
        playerZ - 1900
      );
      sunDiscMat.color.setHex(timeOfDay === 'golden' || timeOfDay === 'dawn' ? 0xfdba74 : 0xfef3c7);

      const scenarioStorm =
        Boolean(scenario && !scenario.resolved && (scenario.type === 'nairobi_squall' || scenario.type === 'rift_windshear'));
      const stormActive = weatherMode === 'squall' || weatherMode === 'windshear' || (weatherMode === 'auto' && scenarioStorm);
      const mistActive = weatherMode === 'mist';
      const thermalActive = weatherMode === 'thermal' || (weatherMode === 'auto' && Boolean(scenario && !scenario.resolved && scenario.type === 'thermal_surge'));

      if (timeOfDay === 'dawn') {
        targetSkyTop.setHex(0x1e3a8a);
        targetSkyMid.setHex(0xf97316);
        targetSkyHor.setHex(0xfde68a);
      } else if (timeOfDay === 'golden') {
        targetSkyTop.setHex(0x1d4ed8);
        targetSkyMid.setHex(0xfb923c);
        targetSkyHor.setHex(0xfef08a);
      } else if (timeOfDay === 'night') {
        targetSkyTop.setHex(0x020617);
        targetSkyMid.setHex(0x0f172a);
        targetSkyHor.setHex(0x1e293b);
      } else {
        targetSkyTop.setHex(0x2563eb);
        targetSkyMid.setHex(0x7dd3fc);
        targetSkyHor.setHex(0xe0f2fe);
      }

      if (stormActive) {
        targetSkyTop.lerp(stormSky1, 0.68);
        targetSkyMid.lerp(stormSky2, 0.65);
        targetSkyHor.lerp(stormSky3, 0.55);
      } else if (mistActive) {
        targetSkyTop.lerp(stormSky2, 0.45);
        targetSkyMid.lerp(stormSky3, 0.55);
        targetSkyHor.setHex(0xcbd5e1);
      }

      skyMat.uniforms.topColor.value.lerp(targetSkyTop, 1 - Math.exp(-2.5 * dt));
      skyMat.uniforms.midColor.value.lerp(targetSkyMid, 1 - Math.exp(-2.5 * dt));
      skyMat.uniforms.horizonColor.value.lerp(targetSkyHor, 1 - Math.exp(-2.5 * dt));
      horizonSkirtMat.color.copy(skyMat.uniforms.horizonColor.value).multiplyScalar(0.58);

      const nightStrength = timeOfDay === 'night' ? 1 : timeOfDay === 'golden' || timeOfDay === 'dawn' ? 0.5 : 0.08;
      runwayLightMat.emissiveIntensity = 0.25 + nightStrength * 2.1 + (stormActive || mistActive ? 0.65 : 0);
      towerMat.emissiveIntensity = 0.04 + nightStrength * 0.72;
      cbkGlassMat.emissiveIntensity = 0.08 + nightStrength * 0.42;

      let biomeDensity = 1.0;
      let biomeAltOffset = 0;
      let biomeOpacity = 0.86;
      if (biomeId === 'tea_highlands' || biomeId === 'rift_escarpment' || biomeId === 'mt_kenya') {
        biomeDensity = 1.25;
        biomeAltOffset = -20;
        biomeOpacity = 0.92;
      } else if (biomeId === 'amboseli_kili' || biomeId === 'athi_savannah' || biomeId === 'turkana_north') {
        biomeDensity = 0.76;
        biomeAltOffset = 22;
        biomeOpacity = 0.65;
      } else if (biomeId === 'mombasa_coast' || biomeId === 'malindi_coast' || biomeId === 'kisumu_lake') {
        biomeDensity = 1.1;
        biomeAltOffset = -8;
        biomeOpacity = 0.84;
      }

      if (weatherMode === 'clear') {
        biomeDensity = 0.68;
        biomeAltOffset = 32;
        biomeOpacity = 0.55;
      } else if (mistActive) {
        biomeDensity *= 1.38;
        biomeAltOffset -= 48;
        biomeOpacity = 0.95;
      }

      if (stormActive) {
        biomeDensity *= 1.45;
        biomeAltOffset -= 32;
        biomeOpacity = 0.96;
        const flash = weatherMode === 'squall' || scenario?.type === 'nairobi_squall' ? (Math.sin(elapsed * 19) > 0.97 ? 0.45 : 0) : 0;
        targetLowCol.setHex(0x475569).offsetHSL(0, 0, flash);
        targetMidCol.setHex(0x334155).offsetHSL(0, 0, flash);
      } else if (mistActive) {
        targetLowCol.setHex(0xe2e8f0);
        targetMidCol.setHex(0xcbd5e1);
      } else if (thermalActive) {
        targetLowCol.setHex(0xfef3c7);
        targetMidCol.setHex(0xfde68a);
      } else if (timeOfDay === 'golden' || timeOfDay === 'dawn') {
        targetLowCol.setHex(0xfed7aa);
        targetMidCol.setHex(0xfdba74);
      } else if (timeOfDay === 'night') {
        targetLowCol.setHex(0x334155);
        targetMidCol.setHex(0x1e293b);
      } else {
        targetLowCol.setHex(0xffffff);
        targetMidCol.setHex(0xf1f5f9);
      }

      lowCloudMat.color.lerp(targetLowCol, 1 - Math.exp(-2.2 * dt));
      midCloudMat.color.lerp(targetMidCol, 1 - Math.exp(-2.2 * dt));
      lowCloudMat.opacity = THREE.MathUtils.damp(lowCloudMat.opacity, biomeOpacity, 2.2, dt);
      midCloudMat.opacity = THREE.MathUtils.damp(midCloudMat.opacity, biomeOpacity * 0.84, 2.2, dt);

      cloudNodes.forEach((cn) => {
        cn.group.position.x += (windX * 0.65 + 1.8) * cn.speedMult * dt;
        cn.group.position.z += windZ * 0.65 * cn.speedMult * dt;
        if (cn.group.position.x > 3450) cn.group.position.x = -3450;
        if (cn.group.position.x < -3450) cn.group.position.x = 3450;
        if (cn.group.position.z > 3450) cn.group.position.z = -3450;
        if (cn.group.position.z < -3450) cn.group.position.z = 3450;

        const targetY = cn.baseY + biomeAltOffset + Math.sin(elapsed * 0.4 + cn.phase) * 2.5;
        cn.group.position.y = THREE.MathUtils.damp(cn.group.position.y, targetY, 1.5, dt);
        const s = THREE.MathUtils.damp(cn.group.scale.x, cn.baseScale * biomeDensity, 1.5, dt);
        cn.group.scale.setScalar(s);
      });

      turbineRotors.forEach((rot, idx) => {
        rot.rotation.z -= (1.9 + (idx % 3) * 0.35) * dt;
      });

      aiFlights.forEach((ai) => {
        const count = ai.waypoints.length;
        const curIdx = Math.floor(ai.progress) % count;
        const nextIdx = (curIdx + 1) % count;
        const pA = ai.waypoints[curIdx];
        const pB = ai.waypoints[nextIdx];
        const segLen = Math.max(40, Math.hypot(pB.x - pA.x, pB.z - pA.z));
        ai.progress = (ai.progress + (ai.speed * dt) / segLen) % count;

        const localT = ai.progress - Math.floor(ai.progress);
        ai.group.position.set(
          THREE.MathUtils.lerp(pA.x, pB.x, localT),
          THREE.MathUtils.lerp(pA.y, pB.y, localT),
          THREE.MathUtils.lerp(pA.z, pB.z, localT)
        );
        const yaw = Math.atan2(-(pB.x - pA.x), -(pB.z - pA.z));
        ai.group.rotation.y = yaw;
        ai.group.rotation.z = ai.kind === 'chopper' ? 0 : Math.sin(elapsed * 0.5 + curIdx) * 0.08;
        ai.headingDeg = Math.round((((-yaw * 180) / Math.PI) + 360) % 360);
        if (ai.prop) ai.prop.rotation.z += dt * 36;
        if (ai.extraProps) {
          for (const ep of ai.extraProps) ep.rotation.z += dt * 38;
        }
        if (ai.mainRotor) ai.mainRotor.rotation.y += dt * 28;
        if (ai.tailRotor) ai.tailRotor.rotation.x += dt * 36;
      });

      // Animate nearby crowd people (true .visible GPU culling beyond 1200m keeps budget Android blazingly fast)
      crowdUnits.forEach((cu) => {
        if (cu.panicTimer > 0) {
          cu.group.visible = true;
          cu.panicTimer = Math.max(0, cu.panicTimer - dt);
          cu.curX += cu.panicDx * dt;
          cu.curZ += cu.panicDz * dt;
          cu.baseY = Math.max(0.1, getTerrainHeight(cu.curX, cu.curZ));
          cu.group.position.set(cu.curX, cu.baseY + Math.abs(Math.sin(elapsed * 14 + cu.phase)) * 0.16, cu.curZ);
          cu.group.rotation.y = Math.atan2(cu.panicDx, cu.panicDz);
          return;
        }
        const inRange = Math.abs(cu.originX - playerX) <= 1200 && Math.abs(cu.originZ - playerZ) <= 1200;
        cu.group.visible = inRange;
        if (!inRange) return;

        const t = elapsed * cu.speed + cu.phase;
        if (cu.isRunner) {
          cu.curX = cu.originX + Math.sin(t) * cu.walkRadius;
          cu.curZ = cu.originZ + Math.cos(t) * (cu.walkRadius * 0.65);
          cu.group.position.set(cu.curX, cu.baseY + Math.abs(Math.sin(t * 5.2)) * 0.14, cu.curZ);
          cu.group.rotation.y = Math.atan2(Math.cos(t), -Math.sin(t));
        } else {
          cu.curX = cu.originX + Math.sin(t) * cu.walkRadius;
          cu.curZ = cu.originZ + Math.cos(t * 0.8) * cu.walkRadius;
          cu.group.position.set(cu.curX, cu.baseY + Math.abs(Math.sin(t * 3.5)) * 0.06, cu.curZ);
          cu.group.rotation.y = Math.cos(t) >= 0 ? Math.PI / 2 : -Math.PI / 2;
        }
      });

      pedalBoats.forEach((boat, idx) => {
        boat.position.y = WATER_LEVEL + 0.3 + Math.sin(elapsed * 1.6 + idx * 1.9) * 0.08;
        boat.rotation.z = Math.sin(elapsed * 1.2 + idx) * 0.04;
      });

      dhows.forEach((d, idx) => {
        const inRange = Math.abs(d.bx - playerX) <= 2200 && Math.abs(d.bz - playerZ) <= 2200;
        d.group.visible = inRange;
        if (!inRange) return;
        d.group.position.x = d.bx + Math.sin(elapsed * 0.14 + d.phase) * 24;
        d.group.position.z = d.bz + Math.cos(elapsed * 0.11 + d.phase) * 28;
        d.group.rotation.y = Math.sin(elapsed * 0.14 + d.phase) * 0.5;
        if (idx === 4) d.group.position.y = 2.6;
      });

      const windHeading = Math.atan2(windX, windZ);
      windsocks.forEach((sock, idx) => {
        sock.rotation.y = windHeading + Math.sin(elapsed * 4.5 + idx) * 0.12;
      });

      npcBeacons.forEach((b, idx) => {
        b.rotation.y = elapsed * 1.8 + idx;
        b.position.y = 3.2 + Math.sin(elapsed * 2.5 + idx) * 0.25;
      });

      wildlife.forEach((w) => {
        const inRange = Math.abs(w.originX - playerX) <= 1800 && Math.abs(w.originZ - playerZ) <= 1800;
        w.group.visible = inRange;
        if (!inRange) return;
        const t = elapsed * w.speed + w.phase;
        const nx = w.originX + Math.cos(t) * 28;
        const nz = w.originZ + Math.sin(t * 0.7) * 28;
        w.group.position.set(nx, getTerrainHeight(nx, nz), nz);
        w.group.rotation.y = -t + Math.PI / 2;
      });

      // Animate nearby highway vehicles (matatus, buses, lorries) with .visible culling for mobile FPS
      vehicles.forEach((v) => {
        v.t = (v.t + v.dir * v.speed * dt + 1) % 1;
        const vx = THREE.MathUtils.lerp(v.start.x, v.end.x, v.t);
        const vz = THREE.MathUtils.lerp(v.start.z, v.end.z, v.t);
        const inRange = Math.abs(vx - playerX) <= 1700 && Math.abs(vz - playerZ) <= 1700;
        v.group.visible = inRange;
        if (!inRange) return;
        const laneOffset = v.dir > 0 ? 2.4 : -2.4;
        const perpX = Math.cos(v.angle) * laneOffset;
        const perpZ = -Math.sin(v.angle) * laneOffset;
        const wx = vx + perpX;
        const wz = vz + perpZ;
        const vy = v.elevatedY !== undefined ? v.elevatedY + 0.65 : getTerrainHeight(wx, wz) + 0.55;
        v.group.position.set(wx, vy, wz);
        v.group.rotation.y = v.dir > 0 ? v.angle : v.angle + Math.PI;
      });

      // Animate SGR Madaraka Express Train
      sgrProgress = (sgrProgress + dt * 0.014) % 1;
      const trT = sgrProgress < 0.5 ? sgrProgress * 2 : (1 - sgrProgress) * 2;
      sgrTrain.position.set(
        THREE.MathUtils.lerp(sgrStart.x, sgrEnd.x, trT),
        11.6,
        THREE.MathUtils.lerp(sgrStart.z, sgrEnd.z, trT)
      );
      sgrTrain.rotation.y = sgrProgress < 0.5 ? sgrAngle : sgrAngle + Math.PI;

      // Animate geothermal steam & waterfall spray mist puffs
      animatedMistPuffs.forEach((mp) => {
        const inRange = Math.abs(mp.mesh.position.x - playerX) <= 1700 && Math.abs(mp.mesh.position.z - playerZ) <= 1700;
        mp.mesh.visible = inRange;
        if (!inRange) return;
        const cycle = ((elapsed * mp.speed + mp.phase) % 3.0) / 3.0;
        mp.mesh.position.y = mp.baseY + cycle * 12;
        const sc = 0.75 + cycle * 1.15;
        mp.mesh.scale.setScalar(sc);
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
