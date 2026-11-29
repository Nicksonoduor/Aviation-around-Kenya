// Deterministic 2D procedural noise & full Kenyan regional elevation model (9600m x 9600m)

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fz = smoothstep(z - iz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  const ab = a + (b - a) * fx;
  const cd = c + (d - c) * fx;
  return (ab + (cd - ab) * fz) * 2 - 1;
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise2D(x * frequency, z * frequency);
    frequency *= 2.05;
    amplitude *= 0.5;
  }
  return value;
}

export const WORLD_HALF = 3600;
export const WATER_LEVEL = -1.4;

// Key Kenyan Cities, Towns, Landmarks & Airport Anchor Coordinates (North = -Z, South = +Z, East = +X, West = -X)
export const LAKE_CENTER = { x: -135, z: 75 }; // Uhuru Park Lake
export const RUNWAY_CENTER = { x: -35, z: 265 }; // Wilson Airport (HKNW)
export const SBLOCK_CENTER = { x: 95, z: -35 }; // S-Block Campus Courtyard
export const CBD_CENTER = { x: 225, z: -135 }; // Nairobi CBD (KICC, CBK, Times Tower)
export const WESTLANDS_CENTER = { x: -245, z: -265 }; // Westlands & GTC Tower
export const HOME_CENTER = { x: -460, z: 290 }; // Karen Homestead & Private Strip (HOME)
export const JKIA_CENTER = { x: 760, z: 290 }; // Jomo Kenyatta Intl (HKJK)

export const THIKA_CENTER = { x: 510, z: -680 }; // Thika Industrial & Pineapple Town
export const NANYUKI_CENTER = { x: 260, z: -1540 }; // Nanyuki Laikipia Airstrip (HKNY)
export const MT_KENYA_CENTER = { x: 620, z: -1720 }; // Snow-capped Mt. Kenya Peak
export const NAKURU_CENTER = { x: -1080, z: -660 }; // Nakuru City & Lanet Strip (HKNK)
export const LAKE_NAKURU_CENTER = { x: -1180, z: -470 }; // Lake Nakuru Flamingo Basin
export const ELDORET_CENTER = { x: -1820, z: -1290 }; // Eldoret Highland Strip (HKEL)
export const KISUMU_CENTER = { x: -2480, z: -140 }; // Kisumu City & Lake Victoria (HKKI)
export const LODWAR_CENTER = { x: -1620, z: -2560 }; // Lodwar & Turkana Strip (HKLO)
export const TURKANA_CENTER = { x: -1080, z: -2620 }; // Lake Turkana Jade Sea

export const MACHAKOS_CENTER = { x: 1020, z: 560 }; // Machakos Hills & Konza
export const AMBOSELI_CENTER = { x: 920, z: 1850 }; // Amboseli Safari Strip (HKAM)
export const KILIMANJARO_CENTER = { x: 1360, z: 2420 }; // Mt. Kilimanjaro Border Massif
export const VOI_CENTER = { x: 1840, z: 1120 }; // Voi & Tsavo Red-Soil Hub
export const MOMBASA_CENTER = { x: 2680, z: 1720 }; // Mombasa Moi Intl & Island (HKMO)
export const MALINDI_CENTER = { x: 2860, z: -140 }; // Malindi Indian Ocean Town (HKML)

// Additional Scenic Attractions Across Kenya
export const HELLS_GATE_CENTER = { x: -780, z: -380 }; // Hell's Gate Geothermal Gorge & Fischer's Tower
export const LAMU_CENTER = { x: 2940, z: -1450 }; // Lamu Old Town & Swahili Dhow Harbor
export const KARURA_CENTER = { x: -45, z: -435 }; // Karura Forest Waterfall & Canopy Bridge
export const NAIROBI_PARK_CENTER = { x: 185, z: 540 }; // Nairobi National Park & Safari Walk
export const SAMBURU_CENTER = { x: 180, z: -2220 }; // Samburu Ewaso Nyiro Doum Palms Sanctuary
export const FOURTEEN_FALLS_CENTER = { x: 760, z: -690 }; // Fourteen Falls Chania Cascade

// Major Kenyan Natural Forests & Lake Naivasha
export const LAKE_NAIVASHA_CENTER = { x: -720, z: -290 }; // Lake Naivasha north of Hell's Gate
export const ABERDARE_FOREST_CENTER = { x: 80, z: -1060 }; // Aberdare Range Montane Forest
export const MAU_FOREST_CENTER = { x: -1460, z: -360 }; // Mau Complex Water-Tower Forest
export const KAKAMEGA_FOREST_CENTER = { x: -2140, z: -620 }; // Kakamega Tropical Rainforest
export const ARABUKO_FOREST_CENTER = { x: 2660, z: -240 }; // Arabuko-Sokoke Coastal Forest
export const NGONG_FOREST_CENTER = { x: -340, z: 185 }; // Ngong Road & Oloolua Forest

// Expanded Regional Kenyan Airports & County Capitals (47-County Coverage)
export const DIANI_UKUNDA_CENTER = { x: 2560, z: 2220 }; // Kwale / Ukunda Diani Strip (HKUK)
export const GARISSA_CENTER = { x: 2020, z: -560 }; // Garissa Strip (HKGA)
export const WAJIR_CENTER = { x: 2040, z: -2680 }; // Wajir Airport (HKWJ)
export const MANDERA_CENTER = { x: 2920, z: -3220 }; // Mandera Airstrip (HKMA)
export const MARSABIT_CENTER = { x: 520, z: -2740 }; // Marsabit Airstrip (HKMB)
export const MOYALE_CENTER = { x: 1120, z: -3220 }; // Moyale Border Strip (HKMY)
export const ISIOLO_CENTER = { x: 760, z: -1880 }; // Isiolo International (HKIS)
export const MERU_CENTER = { x: 1180, z: -1460 }; // Meru Kinna / Mulika Strip (HKMK)
export const EMBU_CENTER = { x: 960, z: -980 }; // Embu Don Bosco Strip (HKEM)
export const NYERI_CENTER = { x: 120, z: -1160 }; // Nyeri / Mweiga Strip (HKNYR)
export const KITUI_CENTER = { x: 1360, z: 180 }; // Kitui Airstrip (HKKTU)
export const KAKAMEGA_CENTER = { x: -2280, z: -760 }; // Kakamega Airstrip (HKKG)
export const KITALE_CENTER = { x: -2060, z: -1780 }; // Kitale Airport (HKKT)
export const KERICHO_CENTER = { x: -1740, z: -340 }; // Kericho Tea Strip (HKKR)
export const MARA_CENTER = { x: -1620, z: 740 }; // Maasai Mara Keekorok Strip (HKKE)
export const HOMABAY_CENTER = { x: -2360, z: 360 }; // Kabunde Homa Bay Strip (HKHB)

// Iconic Kenyan Physical Geography Landmarks & Volcanic Craters
export const LONGONOT_CENTER = { x: -640, z: -210 }; // Mt. Longonot Volcanic Cone & Crater
export const MENENGAI_CENTER = { x: -1080, z: -840 }; // Menengai Caldera
export const SUSWA_CENTER = { x: -720, z: 220 }; // Mt. Suswa Crater
export const NGONG_HILLS_CENTER = { x: -585, z: 185 }; // Ngong Hills Knuckle Ridge
export const CHYULU_CENTER = { x: 1420, z: 1380 }; // Chyulu Hills Volcanic Chain
export const KIT_MIKAYI_CENTER = { x: -2380, z: -280 }; // Kit Mikayi Rock Tor
export const MT_ELGON_CENTER = { x: -2420, z: -1860 }; // Mt. Elgon Western Massif

export interface TerrainCraterHole {
  id: string;
  name: string;
  kind: 'caldera' | 'crater' | 'sinkhole' | 'gorge';
  x: number;
  z: number;
  outerRadius: number;
  innerRadius: number;
  depth: number;
  rimHeight: number;
}

export const KENYAN_CRATERS_HOLES: TerrainCraterHole[] = [
  { id: 'menengai_caldera', name: 'Menengai Caldera', kind: 'caldera', x: MENENGAI_CENTER.x, z: MENENGAI_CENTER.z, outerRadius: 138, innerRadius: 94, depth: 22, rimHeight: 24 },
  { id: 'longonot_crater', name: 'Mt. Longonot Crater', kind: 'crater', x: LONGONOT_CENTER.x, z: LONGONOT_CENTER.z, outerRadius: 112, innerRadius: 56, depth: 26, rimHeight: 38 },
  { id: 'suswa_crater', name: 'Mt. Suswa Outer Crater', kind: 'crater', x: SUSWA_CENTER.x, z: SUSWA_CENTER.z, outerRadius: 102, innerRadius: 54, depth: 20, rimHeight: 26 },
  { id: 'marsabit_crater', name: 'Marsabit Gof Bongole Crater', kind: 'caldera', x: 740, z: -2590, outerRadius: 92, innerRadius: 50, depth: 18, rimHeight: 24 },
  { id: 'turkana_central_island', name: 'Turkana Central Island Crater', kind: 'crater', x: -1080, z: -2740, outerRadius: 76, innerRadius: 42, depth: 12, rimHeight: 21 },
  { id: 'chyulu_shetani', name: 'Chyulu Shetani Lava Crater', kind: 'crater', x: 1460, z: 1430, outerRadius: 84, innerRadius: 44, depth: 15, rimHeight: 26 },
  { id: 'hells_gate_sink', name: "Hell's Gate Ol Njorowa Gorge Pit", kind: 'gorge', x: -835, z: -455, outerRadius: 62, innerRadius: 36, depth: 13, rimHeight: 9 },
  { id: 'kerio_gorge_hole', name: 'Kerio Escarpment Gorge Hollow', kind: 'gorge', x: -1510, z: -1190, outerRadius: 68, innerRadius: 40, depth: 15, rimHeight: 11 },
  { id: 'athi_quarry_hole', name: 'Athi Kapiti Sinkhole', kind: 'sinkhole', x: 430, z: 540, outerRadius: 42, innerRadius: 28, depth: 8.5, rimHeight: 3.0 },
  { id: 'kajiado_pan', name: 'Kajiado Magadi Depression', kind: 'sinkhole', x: -190, z: 960, outerRadius: 56, innerRadius: 36, depth: 9.5, rimHeight: 3.5 },
  { id: 'magadi_soda_pit', name: 'Lake Magadi Trona Basin', kind: 'sinkhole', x: -640, z: 1080, outerRadius: 74, innerRadius: 50, depth: 10.5, rimHeight: 4.5 },
  { id: 'tsavo_waterhole_1', name: 'Tsavo Mudanda Rock Pan', kind: 'sinkhole', x: 1560, z: 860, outerRadius: 48, innerRadius: 31, depth: 8.0, rimHeight: 3.2 },
  { id: 'tsavo_waterhole_2', name: 'Tsavo Galana Sink Hollow', kind: 'sinkhole', x: 2140, z: 920, outerRadius: 46, innerRadius: 30, depth: 7.5, rimHeight: 2.8 },
  { id: 'amboseli_sink', name: 'Amboseli Lava Vent Pit', kind: 'sinkhole', x: 640, z: 1580, outerRadius: 44, innerRadius: 28, depth: 8.2, rimHeight: 4.0 },
  { id: 'laikipia_sink', name: 'Laikipia Thomson Gorge Pit', kind: 'sinkhole', x: -190, z: -1380, outerRadius: 50, innerRadius: 32, depth: 9.2, rimHeight: 4.5 },
  { id: 'chalbi_pan', name: 'Chalbi Desert Salt Crater', kind: 'sinkhole', x: 180, z: -2860, outerRadius: 64, innerRadius: 42, depth: 9.0, rimHeight: 3.6 },
  { id: 'turkana_west_pit', name: 'Lokichar Rift Depression', kind: 'sinkhole', x: -1580, z: -2180, outerRadius: 52, innerRadius: 34, depth: 8.5, rimHeight: 3.2 },
  { id: 'mara_crater_pan', name: 'Mara Oloololo Salt Lick Hollow', kind: 'sinkhole', x: -1340, z: 540, outerRadius: 46, innerRadius: 30, depth: 7.8, rimHeight: 3.2 },
  { id: 'kitui_sink', name: 'Nzambani Rock Hollow', kind: 'sinkhole', x: 1580, z: 220, outerRadius: 44, innerRadius: 28, depth: 8.0, rimHeight: 4.0 },
  { id: 'garissa_pan', name: 'Tana Oxbow Waterhole', kind: 'sinkhole', x: 1790, z: -320, outerRadius: 48, innerRadius: 32, depth: 7.2, rimHeight: 2.4 },
  { id: 'wajir_wells_pit', name: 'Wajir Limestone Sink Well', kind: 'sinkhole', x: 1780, z: -2340, outerRadius: 46, innerRadius: 30, depth: 8.8, rimHeight: 3.0 },
  { id: 'meru_crater', name: 'Nyambene Volcanic Vent', kind: 'crater', x: 1380, z: -1680, outerRadius: 72, innerRadius: 38, depth: 14, rimHeight: 19 },
];

const FLAT_AIRSTRIP_ZONES = [
  { x: RUNWAY_CENTER.x, z: RUNWAY_CENTER.z, rx: 175, rz: 55, elev: 0 },
  { x: HOME_CENTER.x, z: HOME_CENTER.z, rx: 130, rz: 66, elev: 1.5 },
  { x: JKIA_CENTER.x, z: JKIA_CENTER.z, rx: 255, rz: 78, elev: 2.0 },
  { x: NAKURU_CENTER.x, z: NAKURU_CENTER.z, rx: 175, rz: 75, elev: 14.0 },
  { x: NANYUKI_CENTER.x, z: NANYUKI_CENTER.z, rx: 175, rz: 75, elev: 24.0 },
  { x: ELDORET_CENTER.x, z: ELDORET_CENTER.z, rx: 185, rz: 78, elev: 34.0 },
  { x: KISUMU_CENTER.x, z: KISUMU_CENTER.z, rx: 175, rz: 72, elev: 1.2 },
  { x: LODWAR_CENTER.x, z: LODWAR_CENTER.z, rx: 170, rz: 70, elev: 4.5 },
  { x: AMBOSELI_CENTER.x, z: AMBOSELI_CENTER.z, rx: 165, rz: 65, elev: 4.2 },
  { x: MOMBASA_CENTER.x, z: MOMBASA_CENTER.z, rx: 185, rz: 76, elev: 1.4 },
  { x: MALINDI_CENTER.x, z: MALINDI_CENTER.z, rx: 170, rz: 68, elev: 1.1 },
  { x: LAMU_CENTER.x, z: LAMU_CENTER.z, rx: 155, rz: 95, elev: 1.4 },
  { x: DIANI_UKUNDA_CENTER.x, z: DIANI_UKUNDA_CENTER.z, rx: 150, rz: 65, elev: 1.2 },
  { x: GARISSA_CENTER.x, z: GARISSA_CENTER.z, rx: 150, rz: 65, elev: 4.0 },
  { x: WAJIR_CENTER.x, z: WAJIR_CENTER.z, rx: 160, rz: 68, elev: 5.5 },
  { x: MANDERA_CENTER.x, z: MANDERA_CENTER.z, rx: 145, rz: 65, elev: 6.0 },
  { x: MARSABIT_CENTER.x, z: MARSABIT_CENTER.z, rx: 145, rz: 65, elev: 18.0 },
  { x: MOYALE_CENTER.x, z: MOYALE_CENTER.z, rx: 140, rz: 65, elev: 15.0 },
  { x: ISIOLO_CENTER.x, z: ISIOLO_CENTER.z, rx: 165, rz: 70, elev: 11.0 },
  { x: MERU_CENTER.x, z: MERU_CENTER.z, rx: 145, rz: 65, elev: 16.0 },
  { x: EMBU_CENTER.x, z: EMBU_CENTER.z, rx: 140, rz: 64, elev: 14.0 },
  { x: NYERI_CENTER.x, z: NYERI_CENTER.z, rx: 145, rz: 65, elev: 20.0 },
  { x: KITUI_CENTER.x, z: KITUI_CENTER.z, rx: 140, rz: 64, elev: 9.0 },
  { x: KAKAMEGA_CENTER.x, z: KAKAMEGA_CENTER.z, rx: 145, rz: 64, elev: 13.0 },
  { x: KITALE_CENTER.x, z: KITALE_CENTER.z, rx: 155, rz: 66, elev: 26.0 },
  { x: KERICHO_CENTER.x, z: KERICHO_CENTER.z, rx: 145, rz: 64, elev: 22.0 },
  { x: MARA_CENTER.x, z: MARA_CENTER.z, rx: 150, rz: 65, elev: 12.0 },
  { x: HOMABAY_CENTER.x, z: HOMABAY_CENTER.z, rx: 140, rz: 64, elev: 2.2 },
  { x: THIKA_CENTER.x, z: THIKA_CENTER.z, rx: 150, rz: 130, elev: 6.0 },
  { x: VOI_CENTER.x, z: VOI_CENTER.z, rx: 150, rz: 130, elev: 5.5 },
  { x: MACHAKOS_CENTER.x, z: MACHAKOS_CENTER.z, rx: 140, rz: 120, elev: 12.0 },
  { x: WESTLANDS_CENTER.x, z: WESTLANDS_CENTER.z, rx: 140, rz: 120, elev: 1.0 },
  { x: HELLS_GATE_CENTER.x, z: HELLS_GATE_CENTER.z, rx: 85, rz: 75, elev: 10.5 },
  { x: KARURA_CENTER.x, z: KARURA_CENTER.z, rx: 85, rz: 75, elev: 2.2 },
  { x: NAIROBI_PARK_CENTER.x, z: NAIROBI_PARK_CENTER.z, rx: 120, rz: 100, elev: 3.0 },
  { x: SAMBURU_CENTER.x, z: SAMBURU_CENTER.z, rx: 100, rz: 90, elev: 7.5 },
  { x: FOURTEEN_FALLS_CENTER.x, z: FOURTEEN_FALLS_CENTER.z, rx: 85, rz: 75, elev: 8.5 },
];

export function isInsideUhuruLake(x: number, z: number): number {
  const dx = (x - LAKE_CENTER.x) / 92;
  const dz = (z - LAKE_CENTER.z) / 56;
  const curveShift = Math.sin((x - LAKE_CENTER.x) * 0.028) * 0.28;
  const dist = Math.sqrt(dx * dx + (dz + curveShift) * (dz + curveShift));
  if (dist >= 1.0) return 0;
  return smoothstep(1.0 - dist);
}

export function isLakeNakuru(x: number, z: number): number {
  const dx = (x - LAKE_NAKURU_CENTER.x) / 185;
  const dz = (z - LAKE_NAKURU_CENTER.z) / 128;
  const dist = Math.hypot(dx, dz);
  if (dist >= 1.0) return 0;
  return smoothstep(1.0 - dist);
}

export function isLakeTurkana(x: number, z: number): number {
  const curveX = TURKANA_CENTER.x + Math.sin(z * 0.0022) * 115;
  const dx = (x - curveX) / 205;
  const dz = (z - (TURKANA_CENTER.z - 190)) / 820;
  const dist = Math.hypot(dx, dz);
  if (dist >= 1.0) return 0;
  return smoothstep(1.0 - dist);
}

export function isLakeNaivasha(x: number, z: number): number {
  const dx = (x - LAKE_NAIVASHA_CENTER.x) / 118;
  const dz = (z - LAKE_NAIVASHA_CENTER.z) / 88;
  const dist = Math.hypot(dx, dz);
  if (dist >= 1.0) return 0;
  return smoothstep(1.0 - dist);
}

export function isCoastalOcean(x: number, z: number): boolean {
  const coastX = 3100 - z * 0.14 - Math.sin(z * 0.0022) * 120;
  return x > coastX;
}

export function isLakeVictoria(x: number, z: number): boolean {
  const vicCoast = -2660 + Math.cos(z * 0.0026) * 95 + (z > -150 ? -95 * Math.exp(-Math.pow((z + 150) / 190, 2)) : 0);
  return x < vicCoast && z > -780 && z < 1200;
}

export function getTerrainHeight(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);

  // Lake Victoria Western Basin (Kisumu Winam Gulf)
  const vicCoast = -2660 + Math.cos(z * 0.0026) * 95 + (z > -150 ? -95 * Math.exp(-Math.pow((z + 150) / 190, 2)) : 0);
  if (x < vicCoast && z > -780 && z < 1200) {
    const depth = Math.min(1, (vicCoast - x) / 150);
    return -3.0 * smoothstep(depth);
  }

  // Indian Ocean Eastern Coastline (Malindi -> Mombasa shoreline)
  const momCoast = 3100 - z * 0.14 - Math.sin(z * 0.0022) * 120;
  if (x > momCoast) {
    const depth = Math.min(1, (x - momCoast) / 135);
    return -3.0 * smoothstep(depth);
  }

  // Nairobi Metro Central Basin flattening
  const urbanFlatMask =
    distFromCenter < 480
      ? 0
      : distFromCenter < 880
        ? smoothstep((distFromCenter - 480) / 400)
        : 1;

  // Procedural Rift & Highland noise across Kenya
  const macro = fbm2D(x * 0.00046 + 4.2, z * 0.00046 - 1.9, 4);
  const ridgeRaw = 1.0 - Math.abs(fbm2D(x * 0.0009 - 7.1, z * 0.0009 + 3.4, 3));
  const ridges = Math.pow(Math.max(0, ridgeRaw), 2.15) * 105;

  const escarpmentMask = smoothstep(Math.max(0, Math.min(1, (-x * 0.52 - z * 0.35 + 360) / 1200)));
  const highlandHills = Math.max(0, macro * 46) + ridges * escarpmentMask;

  // Coastal plain taper toward Malindi & Mombasa
  const coastTaper = x > 2100 ? 1 - smoothstep((x - 2100) / 760) : 1;

  // Snow-capped Mt. Kenya (Central North)
  const mtKenyaDist = Math.hypot(x - MT_KENYA_CENTER.x, z - MT_KENYA_CENTER.z);
  const mtKenyaPeak = mtKenyaDist < 540 ? Math.pow(1 - mtKenyaDist / 540, 1.45) * 255 : 0;

  // Distant Mt. Kilimanjaro massif (Southern Amboseli border)
  const kiliDist = Math.hypot(x - KILIMANJARO_CENTER.x, z - KILIMANJARO_CENTER.z);
  const kiliPeak = kiliDist < 590 ? Math.pow(1 - kiliDist / 590, 1.48) * 275 : 0;

  // Mt. Elgon Western Border Massif near Kitale
  const elgonDist = Math.hypot(x - MT_ELGON_CENTER.x, z - MT_ELGON_CENTER.z);
  const elgonPeak = elgonDist < 420 ? Math.pow(1 - elgonDist / 420, 1.45) * 165 : 0;

  // Ngong Hills 4-knuckle green ridge west of Karen
  let ngongLift = 0;
  for (let k = 0; k < 4; k++) {
    const kx = NGONG_HILLS_CENTER.x - k * 14;
    const kz = NGONG_HILLS_CENTER.z - 65 + k * 48;
    const kd = Math.hypot((x - kx) / 58, (z - kz) / 48);
    if (kd < 1.0) {
      ngongLift = Math.max(ngongLift, Math.pow(1 - kd, 1.3) * (46 + (k % 2) * 12));
    }
  }

  // Chyulu Hills volcanic ridge chain between Amboseli & Voi
  let chyuluLift = 0;
  for (let c = 0; c < 4; c++) {
    const cx = CHYULU_CENTER.x - 90 + c * 62;
    const cz = CHYULU_CENTER.z - 55 + c * 42;
    const cd = Math.hypot(x - cx, z - cz);
    if (cd < 130) {
      chyuluLift = Math.max(chyuluLift, Math.pow(1 - cd / 130, 1.4) * (42 + (c % 2) * 14));
    }
  }

  // Rift Valley floor depression running along Nakuru -> Naivasha -> Magadi corridor
  const riftAxisX = -960 + z * 0.12 + Math.sin(z * 0.0018) * 90;
  const riftDist = Math.abs(x - riftAxisX);
  const riftDrop =
    distFromCenter > 420 && riftDist < 220
      ? smoothstep(1 - riftDist / 220) * 10.5
      : 0;

  // Meandering Athi / Tana river valley
  const riverCurve = Math.sin(z * 0.0018) * 260 + 1280;
  const riverDist = Math.abs(x - riverCurve);
  const riverCarve = distFromCenter > 850 && riverDist < 75 ? smoothstep(1 - riverDist / 75) * 9 : 0;

  let h =
    Math.max(0.25, (highlandHills + macro * 15 - riverCarve - riftDrop) * urbanFlatMask * coastTaper) +
    mtKenyaPeak +
    kiliPeak +
    elgonPeak +
    ngongLift +
    chyuluLift;

  // Carve Kenyan Volcanic Craters, Calderas & Geological Sinkholes
  for (const cr of KENYAN_CRATERS_HOLES) {
    const d = Math.hypot(x - cr.x, z - cr.z);
    if (d < cr.outerRadius) {
      if (d > cr.innerRadius) {
        const tRim = (d - cr.innerRadius) / Math.max(1, cr.outerRadius - cr.innerRadius);
        const rimProfile = Math.sin(tRim * Math.PI);
        h += rimProfile * cr.rimHeight;
      } else {
        const tBowl = d / Math.max(1, cr.innerRadius);
        const bowl = Math.cos(tBowl * (Math.PI * 0.5));
        h = h + (cr.rimHeight * 0.25 * (1 - bowl)) - bowl * cr.depth;
      }
    }
  }

  // Smoothly blend flat airport & town plateaus
  for (const zone of FLAT_AIRSTRIP_ZONES) {
    const dx = Math.abs(x - zone.x);
    const dz = Math.abs(z - zone.z);
    const radial = Math.max(dx / zone.rx, dz / zone.rz);
    if (radial < 1.38) {
      const blend = radial <= 1.0 ? 1 : 1 - smoothstep((radial - 1.0) / 0.38);
      h = h * (1 - blend) + zone.elev * blend;
    }
  }

  // Smoothly blend Uhuru Park, Lake Nakuru, and Lake Turkana basins with zero rim tears
  const lakeFactor = isInsideUhuruLake(x, z);
  if (lakeFactor > 0.001) {
    const f = Math.min(1, lakeFactor * 1.25);
    h = h * (1 - f) + -3.2 * f;
  }

  const nakuruFactor = isLakeNakuru(x, z);
  if (nakuruFactor > 0.001) {
    const f = Math.min(1, nakuruFactor * 1.35);
    h = h * (1 - f) + -2.6 * f;
  }

  const turkanaFactor = isLakeTurkana(x, z);
  if (turkanaFactor > 0.001) {
    const f = Math.min(1, turkanaFactor * 1.35);
    h = h * (1 - f) + -3.2 * f;
  }

  const naivashaFactor = isLakeNaivasha(x, z);
  if (naivashaFactor > 0.001) {
    const f = Math.min(1, naivashaFactor * 1.3);
    h = h * (1 - f) + 6.8 * f;
  }

  return Math.max(-2.6, h);
}

export type BiomeId =
  | 'nairobi_hub'
  | 'karen_homestead'
  | 'athi_savannah'
  | 'amboseli_kili'
  | 'rift_escarpment'
  | 'nakuru_rift'
  | 'mt_kenya'
  | 'tea_highlands'
  | 'turkana_north'
  | 'tsavo_voi'
  | 'kisumu_lake'
  | 'mombasa_coast'
  | 'malindi_coast';

export interface BiomeInfo {
  id: BiomeId;
  name: string;
}

export function getBiomeAt(x: number, z: number): BiomeInfo {
  if (Math.hypot(x - HOME_CENTER.x, z - HOME_CENTER.z) < 250) {
    return { id: 'karen_homestead', name: 'Karen Homestead & Strip' };
  }
  if (Math.hypot(x, z) < 580) {
    return { id: 'nairobi_hub', name: 'Nairobi CBD, Westlands & Uhuru Park' };
  }
  if (Math.hypot(x - MT_KENYA_CENTER.x, z - MT_KENYA_CENTER.z) < 760 || Math.hypot(x - NANYUKI_CENTER.x, z - NANYUKI_CENTER.z) < 520) {
    return { id: 'mt_kenya', name: 'Nanyuki & Mt. Kenya Highlands' };
  }
  if (z < -1920) {
    return { id: 'turkana_north', name: 'Lodwar & Lake Turkana Frontier' };
  }
  if (x > 2280 && z < 560) {
    return { id: 'malindi_coast', name: 'Malindi & North Reef Coast' };
  }
  if (x > 2180) {
    return { id: 'mombasa_coast', name: 'Mombasa Island & Indian Ocean' };
  }
  if (x > 1480 && z > 620) {
    return { id: 'tsavo_voi', name: 'Voi & Tsavo Red-Earth Corridor' };
  }
  if (x < -2020 && z > -850) {
    return { id: 'kisumu_lake', name: 'Kisumu & Lake Victoria Gulf' };
  }
  if (Math.hypot(x - NAKURU_CENTER.x, z - NAKURU_CENTER.z) < 540) {
    return { id: 'nakuru_rift', name: 'Nakuru & Lake Nakuru Basin' };
  }
  if (x > 640 && z > 1360) {
    return { id: 'amboseli_kili', name: 'Amboseli Plains & Mt. Kilimanjaro' };
  }
  if (x < -940 && z < -180) {
    return { id: 'rift_escarpment', name: 'Rift Valley & Eldoret Highlands' };
  }
  if (z < -430 && x >= -340 && x < 1400) {
    return { id: 'tea_highlands', name: 'Thika, Murang’a & Tea Ridges' };
  }
  return { id: 'athi_savannah', name: 'JKIA, Machakos & Athi Plains' };
}

export interface KenyaClimateSnapshot {
  mslAltitudeM: number;
  ambientTempC: number;
  airDensity: number; // ~0.58 to 1.05 relative to sea level ISA
  airDensityPct: number;
  climateZone: string;
  isAlpineCold: boolean;
}

export function getKenyaClimateAt(
  x: number,
  z: number,
  worldY: number,
  timeOfDay: 'dawn' | 'day' | 'golden' | 'night'
): KenyaClimateSnapshot {
  const biome = getBiomeAt(x, z);
  const groundH = Math.max(0, getTerrainHeight(x, z));

  // Real Kenyan base elevation (MSL) & ground surface temperature per climate region
  let baseMsl = 1660;
  let surfaceTempC = 23;
  let climateZone = 'Highland Temperate';

  switch (biome.id) {
    case 'mombasa_coast':
    case 'malindi_coast':
      baseMsl = 15;
      surfaceTempC = 31;
      climateZone = 'Humid Tropical Coast';
      break;
    case 'turkana_north':
      baseMsl = 410;
      surfaceTempC = 37;
      climateZone = 'Arid Desert Rift';
      break;
    case 'tsavo_voi':
      baseMsl = 580;
      surfaceTempC = 32;
      climateZone = 'Semi-Arid Red Savannah';
      break;
    case 'kisumu_lake':
      baseMsl = 1135;
      surfaceTempC = 28;
      climateZone = 'Equatorial Lake Basin';
      break;
    case 'amboseli_kili':
      baseMsl = 1150;
      surfaceTempC = 27;
      climateZone = 'Savannah & Kili Slopes';
      break;
    case 'nakuru_rift':
      baseMsl = 1780;
      surfaceTempC = 22;
      climateZone = 'Rift Soda Lake Basin';
      break;
    case 'rift_escarpment':
      baseMsl = 2120;
      surfaceTempC = 19;
      climateZone = 'Cool Highland Plateau';
      break;
    case 'mt_kenya':
      baseMsl = 1960;
      surfaceTempC = 17;
      climateZone = 'Equatorial Alpine Peaks';
      break;
    case 'tea_highlands':
      baseMsl = 1620;
      surfaceTempC = 21;
      climateZone = 'Misty Tea & Coffee Ridges';
      break;
    case 'athi_savannah':
      baseMsl = 1580;
      surfaceTempC = 25;
      climateZone = 'Warm Athi Savannah';
      break;
    default:
      baseMsl = 1675;
      surfaceTempC = 23;
      climateZone = 'Nairobi Highland Plateau';
      break;
  }

  // Dramatic elevation lapse on Mt. Kenya / Kilimanjaro & vertical climb
  const mountainBoost = groundH > 40 ? (groundH - 40) * 11.5 : 0;
  const climbM = Math.max(0, worldY - groundH) * 5.2;
  const mslAltitudeM = Math.round(baseMsl + mountainBoost + climbM);

  // Diurnal temperature shift + standard atmospheric lapse rate (~6.5°C per 1000m above base)
  const todShift = timeOfDay === 'dawn' ? -4 : timeOfDay === 'night' ? -6 : timeOfDay === 'golden' ? -1 : 1;
  const lapseDrop = ((mslAltitudeM - baseMsl) / 1000) * 6.5;
  const ambientTempC = Math.round(surfaceTempC + todShift - lapseDrop);

  // If high up in alpine cold (>3300m MSL or <=6°C), label it clearly
  if (mslAltitudeM > 3200 || ambientTempC <= 6) {
    climateZone = 'High Alpine Frost Zone';
  }

  // Real density altitude: decreases with MSL altitude AND hot air (density altitude effect)
  const altFactor = Math.exp(-mslAltitudeM / 9200);
  const tempFactor = 288.15 / (273.15 + Math.max(-15, ambientTempC));
  const airDensity = Math.max(0.56, Math.min(1.06, altFactor * tempFactor));
  const airDensityPct = Math.round(airDensity * 100);

  return {
    mslAltitudeM,
    ambientTempC,
    airDensity,
    airDensityPct,
    climateZone,
    isAlpineCold: ambientTempC <= 6 || mslAltitudeM >= 3250,
  };
}

interface KenyaGpsAnchor {
  x: number;
  z: number;
  lat: number;
  lng: number;
}

const KENYA_GPS_ANCHORS: KenyaGpsAnchor[] = [
  { x: RUNWAY_CENTER.x, z: RUNWAY_CENTER.z, lat: -1.3217, lng: 36.8148 }, // Wilson Airport HKNW
  { x: CBD_CENTER.x, z: CBD_CENTER.z, lat: -1.2886, lng: 36.8231 }, // Nairobi CBD / KICC
  { x: HOME_CENTER.x, z: HOME_CENTER.z, lat: -1.3285, lng: 36.7062 }, // Karen Homestead
  { x: JKIA_CENTER.x, z: JKIA_CENTER.z, lat: -1.3192, lng: 36.9278 }, // JKIA HKJK
  { x: THIKA_CENTER.x, z: THIKA_CENTER.z, lat: -1.0332, lng: 37.0693 }, // Thika
  { x: NANYUKI_CENTER.x, z: NANYUKI_CENTER.z, lat: -0.0258, lng: 37.0378 }, // Nanyuki HKNY
  { x: MT_KENYA_CENTER.x, z: MT_KENYA_CENTER.z, lat: -0.1521, lng: 37.3084 }, // Mt Kenya Peak
  { x: NAKURU_CENTER.x, z: NAKURU_CENTER.z, lat: -0.3031, lng: 36.1544 }, // Nakuru Lanet HKNK
  { x: ELDORET_CENTER.x, z: ELDORET_CENTER.z, lat: 0.4045, lng: 35.2389 }, // Eldoret HKEL
  { x: KISUMU_CENTER.x, z: KISUMU_CENTER.z, lat: -0.0861, lng: 34.7289 }, // Kisumu HKKI
  { x: LODWAR_CENTER.x, z: LODWAR_CENTER.z, lat: 3.1220, lng: 35.6087 }, // Lodwar HKLO
  { x: SAMBURU_CENTER.x, z: SAMBURU_CENTER.z, lat: 0.5692, lng: 37.5342 }, // Samburu Reserve
  { x: MACHAKOS_CENTER.x, z: MACHAKOS_CENTER.z, lat: -1.5177, lng: 37.2634 }, // Machakos
  { x: AMBOSELI_CENTER.x, z: AMBOSELI_CENTER.z, lat: -2.6448, lng: 37.2531 }, // Amboseli HKAM
  { x: KILIMANJARO_CENTER.x, z: KILIMANJARO_CENTER.z, lat: -3.0674, lng: 37.3556 }, // Mt Kilimanjaro
  { x: VOI_CENTER.x, z: VOI_CENTER.z, lat: -3.3961, lng: 38.5561 }, // Voi / Tsavo
  { x: MOMBASA_CENTER.x, z: MOMBASA_CENTER.z, lat: -4.0348, lng: 39.5942 }, // Mombasa Moi HKMO
  { x: DIANI_UKUNDA_CENTER.x, z: DIANI_UKUNDA_CENTER.z, lat: -4.2974, lng: 39.5712 }, // Ukunda Diani HKUK
  { x: MALINDI_CENTER.x, z: MALINDI_CENTER.z, lat: -3.2293, lng: 40.1017 }, // Malindi HKML
  { x: LAMU_CENTER.x, z: LAMU_CENTER.z, lat: -2.2717, lng: 40.9020 }, // Lamu Manda HKLU
  { x: GARISSA_CENTER.x, z: GARISSA_CENTER.z, lat: -0.4532, lng: 39.6461 }, // Garissa HKGA
  { x: WAJIR_CENTER.x, z: WAJIR_CENTER.z, lat: 1.7471, lng: 40.0573 }, // Wajir HKWJ
  { x: MANDERA_CENTER.x, z: MANDERA_CENTER.z, lat: 3.9373, lng: 41.8569 }, // Mandera HKMA
  { x: MARSABIT_CENTER.x, z: MARSABIT_CENTER.z, lat: 2.3284, lng: 37.9899 }, // Marsabit HKMB
  { x: MOYALE_CENTER.x, z: MOYALE_CENTER.z, lat: 3.5266, lng: 39.0561 }, // Moyale HKMY
  { x: ISIOLO_CENTER.x, z: ISIOLO_CENTER.z, lat: 0.3556, lng: 37.5833 }, // Isiolo HKIS
  { x: KITALE_CENTER.x, z: KITALE_CENTER.z, lat: 1.0157, lng: 35.0062 }, // Kitale HKKT
  { x: KAKAMEGA_CENTER.x, z: KAKAMEGA_CENTER.z, lat: 0.2827, lng: 34.7519 }, // Kakamega HKKG
  { x: MARA_CENTER.x, z: MARA_CENTER.z, lat: -1.4945, lng: 35.1439 }, // Maasai Mara HKKE
];

export function worldToKenyaLatLng(x: number, z: number): { lat: number; lng: number } {
  let wSum = 0;
  let latSum = 0;
  let lngSum = 0;

  for (const a of KENYA_GPS_ANCHORS) {
    const d2 = (x - a.x) * (x - a.x) + (z - a.z) * (z - a.z);
    if (d2 < 1) {
      return { lat: Number(a.lat.toFixed(5)), lng: Number(a.lng.toFixed(5)) };
    }
    const w = 1 / (d2 + 12000);
    wSum += w;
    latSum += a.lat * w;
    lngSum += a.lng * w;
  }

  return {
    lat: Number((latSum / wSum).toFixed(5)),
    lng: Number((lngSum / wSum).toFixed(5)),
  };
}

export function kenyaLatLngToWorld(lat: number, lng: number): { x: number; z: number } {
  let wSum = 0;
  let xSum = 0;
  let zSum = 0;

  for (const a of KENYA_GPS_ANCHORS) {
    const d2 = (lat - a.lat) * (lat - a.lat) + (lng - a.lng) * (lng - a.lng);
    if (d2 < 1e-8) {
      return { x: Math.round(a.x), z: Math.round(a.z) };
    }
    const w = 1 / (d2 + 0.045);
    wSum += w;
    xSum += a.x * w;
    zSum += a.z * w;
  }

  const limit = WORLD_HALF - 260;
  return {
    x: Math.round(Math.max(-limit, Math.min(limit, xSum / wSum))),
    z: Math.round(Math.max(-limit, Math.min(limit, zSum / wSum))),
  };
}

