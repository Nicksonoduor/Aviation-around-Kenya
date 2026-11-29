export type VehicleModelId =
  | 'savannah_scout'
  | 'kifaru_twin'
  | 'maasai_glider'
  | 'jambo_jet'
  | 'harambee_vtol';

export interface AircraftVehicleSpec {
  id: VehicleModelId;
  name: string;
  role: string;
  tagline: string;
  cruiseKts: number;
  speedMult: number;
  climbMult: number;
  agilityMult: number;
  stallSpeedMult: number;
  hullMult: number;
  soundProfile: 'prop' | 'twin_prop' | 'glider' | 'jet' | 'rotor';
}

export type LiveryId =
  | 'signature_slate'
  | 'search_rescue'
  | 'pearl_prototype'
  | 'savannah_gold'
  | 'nairobi_cobalt'
  | 'crimson_aerobatic';

export type WingTipType = 'standard' | 'winglets';
export type PayloadType = 'gimbal_camera' | 'supply_crate' | 'clean_belly' | 'turbo_scoop';
export type PropellerType = 'carved_wood' | 'carbon_blade' | 'racing_red';
export type PilotGoggleMode = 'forehead' | 'eyes' | 'off';
export type PilotScaleMode = 'cockpit_fit' | 'hero_gimmick';
export type TimeOfDay = 'dawn' | 'day' | 'golden' | 'night';
export type WeatherMode = 'auto' | 'clear' | 'squall' | 'windshear' | 'thermal' | 'mist';
export type GraphicsQuality = 'low' | 'balanced' | 'high';

export type MusicStationId =
  | 'ada_cheta'
  | 'ada_congrats'
  | 'ada_olodumare'
  | 'amb_mbega_ubuntu'
  | 'amb_kazi_ya_mikono'
  | 'amb_mureke_mukunde'
  | 'amb_nirehemu'
  | 'amb_tunezerwe'
  | 'amb_yandihiriye'
  | 'christina_intro'
  | 'afro_benga'
  | 'savannah_lofi'
  | 'mombasa_taarab'
  | 'rift_synth'
  | 'off';

export type MusicPlayMode = 'always' | 'flight_only';
export type MusicSequenceMode = 'sequential' | 'repeat_one' | 'custom_list';

export interface MusicSettings {
  station: MusicStationId;
  playMode: MusicPlayMode;
  sequenceMode: MusicSequenceMode;
  customPlaylist: MusicStationId[];
  autoCycle: boolean;
  volume: number; // 0..1
}

export interface CustomDestination {
  id: string;
  label: string;
  region: string;
  x: number;
  z: number;
  isCustomPin?: boolean;
}

export interface AutopilotTarget {
  id: string;
  label: string;
  region: string;
  x: number;
  z: number;
  orbitRadius: number;
  orbitAgl: number;
}

export interface CrowdSpeechEvent {
  id: number;
  speaker: string;
  role: string;
  location: string;
  line: string;
  tone: 'greeting' | 'cheer' | 'warn';
}

export interface SkyHighlightEvent {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  lowViewTip: string;
  aglM: number;
  isLowView: boolean;
  expiresAtMs: number;
}

export interface CrowdPersonHandle {
  id: string;
  label: string;
  role: string;
  activity: string;
  locationName: string;
  x: number;
  y: number;
  z: number;
}

export interface AiAircraftBlip {
  id: string;
  callsign: string;
  kind: 'jet' | 'twin_prop' | 'bush' | 'chopper' | 'glider';
  x: number;
  y: number;
  z: number;
  headingDeg: number;
}

export interface AircraftConfig {
  vehicleModel: VehicleModelId;
  livery: LiveryId;
  customAccent: string;
  wingTips: WingTipType;
  payload: PayloadType;
  propeller: PropellerType;
  twinFinTrim: boolean;
  tailNumber: string;
}

export interface PilotConfig {
  goggles: PilotGoggleMode;
  scaleMode: PilotScaleMode;
  shirtVariant: 'pinwheel_classic' | 'pinwheel_sky' | 'aviator_jacket';
}

export type ControlScheme = 'joystick' | 'tilt' | 'buttons' | 'keyboard';
export type CameraMode = 'chase' | 'cinematic' | 'cockpit';

export type UpgradeKey = 'engine' | 'aero' | 'hull' | 'scanner' | 'battery';

export interface UpgradeState {
  engine: number; // 1..5
  aero: number; // 1..5
  hull: number; // 1..5
  scanner: number; // 1..5
  battery: number; // 1..5
}

export interface FlightCaptureEntry {
  id: string;
  title: string;
  detail: string;
  category: 'milestone' | 'discovery' | 'landing' | 'mission' | 'record';
  timestampMs: number;
}

export type FlightMode = 'free' | 'mission';

export interface PilotJokeEvent {
  id: number;
  line: string;
  tag: string;
}

export type PilotVibe = 'explorer' | 'stunt' | 'hustler' | 'chiller';

export interface PlayerProfile {
  name: string;
  callsign: string;
  homeCounty: string;
  favoriteVibe: PilotVibe;
  onboarded: boolean;
}

export interface PilotProgress {
  xp: number;
  level: number;
  credits: number;
  questsCompleted: number;
  completedMissionIds: string[];
  landmarksDiscovered: string[];
  airportsVisited: string[];
  biomesVisited: string[];
  smoothLandings: number;
  homeMealsEaten: number;
  flightTimeSec: number;
  distanceFlownKm: number;
  maxSpeedKts: number;
  maxAltitudeM: number;
  lowPassesCount: number;
  fightsWon: number;
  weirdEncounters: number;
  activitiesCompleted: number;
  npcBondPoints: number;
  capturedLog: FlightCaptureEntry[];
  stamina: number; // 0..100
  chaiBuffUntilMs: number;
  upgrades: UpgradeState;
  perks: {
    thermalMastery: boolean;
    crosswindStability: boolean;
    precisionGimbal: boolean;
  };
}

export type QuestCategory = 'survey' | 'rescue' | 'courier' | 'slalom' | 'discovery';

export interface QuestWaypoint {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  completed: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: QuestCategory;
  region?: string;
  difficulty?: 'cadet' | 'captain' | 'ace';
  giverNpcId: string;
  rewardXp: number;
  rewardCredits: number;
  waypoints: QuestWaypoint[];
  requiresScan?: boolean;
  requiresDrop?: boolean;
  timeLimitSec?: number;
  elapsedSec?: number;
}

export type ScenarioType =
  | 'nairobi_squall'
  | 'lost_boater'
  | 'thermal_surge'
  | 'weather_balloon'
  | 'engine_heat'
  | 'rift_windshear'
  | 'medevac_relay'
  | 'wildlife_census'
  | 'fuel_diversion';

export interface DynamicScenario {
  id: string;
  type: ScenarioType;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  durationSec: number;
  remainingSec: number;
  rewardXp: number;
  rewardCredits: number;
  resolved: boolean;
}

export interface NpcCharacter {
  id: string;
  name: string;
  role: string;
  locationName: string;
  x: number;
  z: number;
  shirtColor: string;
  accentColor: string;
  skinTone: string;
  greeting: string;
  advice: string;
  questHook: string;
}

export interface PlaceEducation {
  capital?: string;
  elevationM: number;
  summary: string;
  economy: string;
  ecology: string;
  heritage: string;
  greeting: string;
}

export interface LandmarkInfo {
  id: string;
  name: string;
  subtitle: string;
  category: 'Attraction' | 'City' | 'Natural Wonder' | 'Heritage' | 'Homestead';
  lowViewTip: string;
  x: number;
  z: number;
  discoveryRadius: number;
  gpsLat?: number;
  gpsLng?: number;
  county?: string;
  education?: PlaceEducation;
}

export interface AirportInfo {
  id: string;
  icao: string;
  name: string;
  shortName: string;
  region: string;
  x: number;
  z: number;
  length: number;
  width: number;
  rotationY: number;
  elevationOffset: number;
  surface: 'tarmac' | 'murram';
  description: string;
  gpsLat?: number;
  gpsLng?: number;
  county?: string;
  education?: PlaceEducation;
}

export interface CountyPlaceInfo {
  countyId: string;
  countyNumber: number; // 1..47
  countyName: string;
  capitalTown: string;
  region:
    | 'Coastal'
    | 'Rift Valley'
    | 'Central Highlands'
    | 'Nairobi Metro'
    | 'Eastern'
    | 'North Eastern'
    | 'Western'
    | 'Nyanza';
  x: number;
  z: number;
  gpsLat: number;
  gpsLng: number;
  elevationM: number;
  subtitle: string;
  education: PlaceEducation;
  linkedAirportId?: string;
  linkedLandmarkId?: string;
}

export interface CollisionVolume {
  id: string;
  label: string;
  kind: 'building' | 'tower' | 'tree' | 'vehicle';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface DynamicCollisionObstacle {
  id: string;
  label: string;
  kind: 'vehicle' | 'train' | 'wildlife' | 'vessel';
  x: number;
  y: number;
  z: number;
  halfX: number;
  halfY: number;
  halfZ: number;
}

export interface TelemetryState {
  airspeedKts: number;
  altitudeM: number;
  aglM: number;
  sinkRateMs: number;
  headingDeg: number;
  pitchDeg: number;
  rollDeg: number;
  throttle: number; // 0..1
  flaps: boolean;
  hull: number; // 0..100
  fuel: number; // 0..100
  boostEnergy: number; // 0..100
  engineTemp: number; // 0..100
  windSpeedKts: number;
  windDirDeg: number;
  ambientTempC: number;
  airDensityPct: number;
  climateZone: string;
  biomeId: string;
  biomeName: string;
  grounded: boolean;
  stalling: boolean;
  crashed: boolean;
  crashReason: string | null;
  posX: number;
  posZ: number;
  gpsLat: number;
  gpsLng: number;
  activeWeatherLabel: string;
  renderScalePct?: number;
  atHome: boolean;
  atAirportId: string | null;
  nearestAirportId: string;
  nearestAirportDist: number;
  nearestAirportBearingDeg: number;
  isRefueling: boolean;
  fuelLeak: boolean;
  nearbyNpcId: string | null;
  nearbyNpcDistance: number;
  nearbyCrowdPerson?: CrowdPersonHandle | null;
  activeTargetLabel: string | null;
  activeTargetDist: number | null;
  activeTargetBearingDeg: number | null;
  customTargetLabel: string | null;
  customTargetDist: number | null;
  customTargetBearingDeg: number | null;
  autopilotPhase: 'off' | 'enroute' | 'orbiting';
  autopilotTargetLabel: string | null;
  onFoot: boolean;
  distToAircraftM: number;
  aiTraffic: AiAircraftBlip[];
}

export interface FlightInputState {
  pitch: number; // -1..1
  roll: number; // -1..1
  yaw: number; // -1..1
  throttleDelta: number; // -1..1
  boost: boolean;
  brake: boolean;
  jump?: boolean;
}
