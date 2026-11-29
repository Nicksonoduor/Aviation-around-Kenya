import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AircraftRig, buildCustomAircraft } from '../game/aircraftBuilder';
import { SkyAudioEngine } from '../game/audioEngine';
import { createWalkingPilotCharacter, WalkingPilotRig } from '../game/characterBuilder';
import {
  getBiomeAt,
  getKenyaClimateAt,
  getTerrainHeight,
  WATER_LEVEL,
  WORLD_HALF,
  worldToKenyaLatLng,
} from '../game/noise';
import { KENYAN_AIRPORTS, LANDMARKS, NPC_CHARACTERS, getVehicleSpec } from '../game/questSystem';
import {
  AircraftConfig,
  AirportInfo,
  AutopilotTarget,
  CameraMode,
  CrowdPersonHandle,
  CustomDestination,
  DynamicScenario,
  FlightInputState,
  GraphicsQuality,
  PilotConfig,
  PilotProgress,
  Quest,
  SkyHighlightEvent,
  TelemetryState,
  TimeOfDay,
  WeatherMode,
} from '../game/types';
import { buildNairobiWorld } from '../game/worldBuilder';

export interface GameActionHandle {
  triggerScan: () => void;
  triggerDrop: () => void;
  toggleFlaps: () => void;
  warpToAirport: (airportId: string) => void;
  repairAndRefuel: (free?: boolean) => void;
  emergencyRefuel: () => void;
  resetToRunway: () => void;
  setThrottle: (val: number) => void;
  quickTakeoff: () => void;
  toggleWalkMode: () => void;
  jumpOnFoot: () => void;
}

interface GameCanvasProps {
  aircraftConfig: AircraftConfig;
  pilotConfig: PilotConfig;
  progress: PilotProgress;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  weatherMode: WeatherMode;
  graphicsQuality: GraphicsQuality;
  hangarOpen: boolean;
  paused: boolean;
  activeQuest: Quest | null;
  activeScenario: DynamicScenario | null;
  customDestination: CustomDestination | null;
  autopilotTarget: AutopilotTarget | null;
  autoLevelAssist: boolean;
  touchInputRef: React.MutableRefObject<FlightInputState>;
  actionHandleRef: React.MutableRefObject<GameActionHandle | null>;
  audioEngine: SkyAudioEngine;
  onTelemetry: (telemetry: TelemetryState) => void;
  onWaypointReached: (questId: string, waypointId: string) => void;
  onScenarioResolved: (scenarioId: string, success: boolean) => void;
  onLandmarkDiscovered: (landmarkId: string) => void;
  onAirportVisited: (airportId: string) => void;
  onSmoothLanding: (airportId: string) => void;
  onCustomDestinationReached?: (dest: CustomDestination) => void;
  onAutopilotCancelled?: (reason?: string) => void;
  onCrowdSpeak?: (person: CrowdPersonHandle, collisionAlert: boolean, stormActive: boolean) => void;
  onSkyHighlight?: (highlight: SkyHighlightEvent | null) => void;
  onCrash: (reason: string) => void;
  onImpactFlash?: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _eulerA = new THREE.Euler(0, 0, 0, 'YXZ');
const _colA = new THREE.Color();

export const GameCanvas: React.FC<GameCanvasProps> = ({
  aircraftConfig,
  pilotConfig,
  progress,
  cameraMode,
  timeOfDay,
  weatherMode,
  graphicsQuality,
  hangarOpen,
  paused,
  activeQuest,
  activeScenario,
  customDestination,
  autopilotTarget,
  autoLevelAssist,
  touchInputRef,
  actionHandleRef,
  audioEngine,
  onTelemetry,
  onWaypointReached,
  onScenarioResolved,
  onLandmarkDiscovered,
  onAirportVisited,
  onSmoothLanding,
  onCustomDestinationReached,
  onAutopilotCancelled,
  onCrowdSpeak,
  onSkyHighlight,
  onCrash,
  onImpactFlash,
  onNotify,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    aircraftConfig,
    progress,
    cameraMode,
    timeOfDay,
    weatherMode,
    graphicsQuality,
    hangarOpen,
    paused,
    activeQuest,
    activeScenario,
    customDestination,
    autopilotTarget,
    autoLevelAssist,
    onTelemetry,
    onWaypointReached,
    onScenarioResolved,
    onLandmarkDiscovered,
    onAirportVisited,
    onSmoothLanding,
    onCustomDestinationReached,
    onAutopilotCancelled,
    onCrowdSpeak,
    onSkyHighlight,
    onCrash,
    onImpactFlash,
    onNotify,
  });
  propsRef.current = {
    aircraftConfig,
    progress,
    cameraMode,
    timeOfDay,
    weatherMode,
    graphicsQuality,
    hangarOpen,
    paused,
    activeQuest,
    activeScenario,
    customDestination,
    autopilotTarget,
    autoLevelAssist,
    onTelemetry,
    onWaypointReached,
    onScenarioResolved,
    onLandmarkDiscovered,
    onAirportVisited,
    onSmoothLanding,
    onCustomDestinationReached,
    onAutopilotCancelled,
    onCrowdSpeak,
    onSkyHighlight,
    onCrash,
    onImpactFlash,
    onNotify,
  };

  const sceneRef = useRef<THREE.Scene | null>(null);
  const aircraftRootRef = useRef<THREE.Group | null>(null);
  const aircraftRigRef = useRef<AircraftRig | null>(null);
  const walkingRigRef = useRef<WalkingPilotRig | null>(null);
  const walkStateRef = useRef({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    vy: 0,
    grounded: true,
    speed: 0,
    phase: 0,
  });

  useEffect(() => {
    const spec = getVehicleSpec(aircraftConfig.vehicleModel);
    audioEngine.setVehicleSoundProfile(spec.soundProfile);

    const parent = aircraftRootRef.current;
    if (!parent) return;
    if (aircraftRigRef.current) {
      parent.remove(aircraftRigRef.current.group);
      aircraftRigRef.current.dispose();
    }
    const nextRig = buildCustomAircraft(aircraftConfig, pilotConfig);
    parent.add(nextRig.group);
    aircraftRigRef.current = nextRig;

    const sc = sceneRef.current;
    if (sc) {
      if (walkingRigRef.current) {
        sc.remove(walkingRigRef.current.group);
        walkingRigRef.current.dispose();
      }
      const nextWalk = createWalkingPilotCharacter(pilotConfig);
      nextWalk.group.visible = walkStateRef.current.active;
      nextWalk.group.position.set(
        walkStateRef.current.x,
        walkStateRef.current.y,
        walkStateRef.current.z
      );
      nextWalk.group.rotation.y = walkStateRef.current.yaw;
      sc.add(nextWalk.group);
      walkingRigRef.current = nextWalk;
    }
  }, [aircraftConfig, pilotConfig, audioEngine]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const isMobileOrBudget =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
      (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !isMobileOrBudget,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : isMobileOrBudget ? Math.min(window.devicePixelRatio, 1.35) : Math.min(window.devicePixelRatio, 1.75)
    );
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = isMobileOrBudget ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc7e5f8);
    scene.fog = new THREE.FogExp2(0xc7e5f8, 0.00021);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x7c5e3c, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    sunLight.position.set(160, 240, 120);
    sunLight.castShadow = true;
    const shadowSize = isMobileOrBudget ? 1024 : 1536;
    sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 750;
    const d = 180;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.45);
    rimLight.position.set(-120, 90, -160);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(
      62,
      container.clientWidth / container.clientHeight,
      0.45,
      9500
    );

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = buildNairobiWorld(maxAniso);
    scene.add(world.group);

    // Aircraft Root + Night Landing Light (positioned stationary on Wilson runway below)
    const aircraftRoot = new THREE.Group();
    scene.add(aircraftRoot);
    aircraftRootRef.current = aircraftRoot;

    const landingSpot = new THREE.SpotLight(0xfef3c7, 0, 120, Math.PI / 5, 0.45, 1.2);
    landingSpot.position.set(0, -0.2, -1.5);
    const landingTarget = new THREE.Object3D();
    landingTarget.position.set(0, -3.5, -24);
    aircraftRoot.add(landingSpot, landingTarget);
    landingSpot.target = landingTarget;

    const initialRig = buildCustomAircraft(aircraftConfig, pilotConfig);
    aircraftRoot.add(initialRig.group);
    aircraftRigRef.current = initialRig;

    const initialWalkRig = createWalkingPilotCharacter(pilotConfig);
    initialWalkRig.group.visible = false;
    scene.add(initialWalkRig.group);
    walkingRigRef.current = initialWalkRig;

    // Quest Waypoint & Scenario Beacons
    const waypointGroup = new THREE.Group();
    const wpRingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const wpRing = new THREE.Mesh(new THREE.TorusGeometry(11, 0.8, 12, 32), wpRingMat);
    const wpPillarMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wpPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 180, 12, 1, true), wpPillarMat);
    waypointGroup.add(wpRing, wpPillar);
    waypointGroup.visible = false;
    scene.add(waypointGroup);

    // Custom Destination Emerald Beacon
    const customDestGroup = new THREE.Group();
    const cdMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });
    const cdRing = new THREE.Mesh(new THREE.TorusGeometry(15, 1.1, 12, 32), cdMat);
    const cdPillarMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cdPillar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 360, 12, 1, true), cdPillarMat);
    cdPillar.position.y = 140;
    customDestGroup.add(cdRing, cdPillar);
    customDestGroup.visible = false;
    scene.add(customDestGroup);

    const scenarioGroup = new THREE.Group();
    const scMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });
    const scRing = new THREE.Mesh(new THREE.TorusGeometry(13, 1.0, 12, 32), scMat);
    const scOrb = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), scMat);
    scenarioGroup.add(scRing, scOrb);
    scenarioGroup.visible = false;
    scene.add(scenarioGroup);

    // Temporary Sky Attraction Marker (appears briefly when passing over Kenyan tourist/famous spots)
    const skyMarkerGroup = new THREE.Group();
    const skyMarkerMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const skyBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const skyRing = new THREE.Mesh(new THREE.TorusGeometry(18, 0.9, 10, 32), skyMarkerMat);
    skyRing.rotation.x = Math.PI / 2;
    const skyDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), skyMarkerMat);
    skyDiamond.position.y = 14;
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 4.5, 160, 12, 1, true), skyBeamMat);
    skyBeam.position.y = -45;
    skyMarkerGroup.add(skyRing, skyDiamond, skyBeam);
    skyMarkerGroup.visible = false;
    scene.add(skyMarkerGroup);

    const landmarkCooldowns = new Map<string, number>();
    let activeSkyLandmarkId: string | null = null;
    let skyMarkerTimer = 0;
    let skyMarkerWasLow = false;

    // Scan Pulse Ring & Supply Drop Crate
    const scanPulseMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scanPulseMesh = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.8, 32), scanPulseMat);
    scanPulseMesh.rotation.x = -Math.PI / 2;
    scanPulseMesh.visible = false;
    scene.add(scanPulseMesh);
    let scanPulseTimer = 0;

    const crateGroup = new THREE.Group();
    const crateBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.85, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
    );
    const chute = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.7 })
    );
    chute.position.y = 2.8;
    crateGroup.add(crateBox, chute);
    crateGroup.visible = false;
    scene.add(crateGroup);
    let crateActive = false;
    let crateVelY = 0;

    // Collision VFX: Shockwave Ring + Fireball Flash + 20 Shards + 52 Sparks + 26 Persistent Smoke Puffs
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shockwaveMesh = new THREE.Mesh(new THREE.RingGeometry(1.0, 2.1, 24), shockwaveMat);
    shockwaveMesh.visible = false;
    scene.add(shockwaveMesh);

    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
    });
    const flashSphere = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), flashMat);
    flashSphere.visible = false;
    scene.add(flashSphere);
    let shockTimer = 0;

    const shardCount = 20;
    const shardGeo = new THREE.BoxGeometry(0.45, 0.14, 0.65);
    const shardMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.6 });
    const shardMeshes: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; rx: number; ry: number }> = [];
    for (let i = 0; i < shardCount; i++) {
      const m = new THREE.Mesh(shardGeo, shardMat);
      m.visible = false;
      scene.add(m);
      shardMeshes.push({ mesh: m, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0 });
    }
    let shardTimer = 0;

    const sparkCount = 52;
    const sparkPositions = new Float32Array(sparkCount * 3);
    const sparkVels: Array<{ vx: number; vy: number; vz: number }> = [];
    for (let i = 0; i < sparkCount; i++) {
      sparkVels.push({ vx: 0, vy: 0, vz: 0 });
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfb923c,
      size: 1.65,
      transparent: true,
      opacity: 0.95,
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.visible = false;
    scene.add(sparkPoints);
    let sparkTimer = 0;

    const smokeGeo = new THREE.SphereGeometry(0.95, 8, 8);
    const smokePool: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      life: number;
      maxLife: number;
      vy: number;
    }> = [];
    for (let i = 0; i < 26; i++) {
      const smMat = new THREE.MeshBasicMaterial({
        color: 0x334155,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sm = new THREE.Mesh(smokeGeo, smMat);
      sm.visible = false;
      scene.add(sm);
      smokePool.push({ mesh: sm, mat: smMat, life: 0, maxLife: 1.2, vy: 1.6 });
    }
    let smokeCursor = 0;
    let smokeSpawnAcc = 0;

    const triggerCollisionBurst = (
      px: number,
      py: number,
      pz: number,
      kind: 'building' | 'tower' | 'tree' | 'ground' | 'water' | 'aircraft' | 'person' | 'vehicle',
      severity = 1
    ) => {
      shockTimer = 0.52;
      shockwaveMesh.visible = true;
      shockwaveMesh.position.set(px, py, pz);
      shockwaveMesh.lookAt(camera.position);
      shockwaveMesh.scale.setScalar(0.8);
      shockwaveMat.color.setHex(
        kind === 'water' ? 0xe0f2fe : kind === 'tree' ? 0xa3e635 : kind === 'person' ? 0xfbbf24 : 0xf97316
      );

      flashSphere.visible = kind !== 'water' && kind !== 'person';
      flashSphere.position.set(px, py, pz);
      flashSphere.scale.setScalar(0.9 * severity);
      flashMat.opacity = 0.92;

      shardTimer = 1.45;
      shardMat.color.setHex(kind === 'tree' ? 0x5c4033 : kind === 'water' ? 0xbae6fd : 0x64748b);
      for (let i = 0; i < shardCount; i++) {
        const s = shardMeshes[i];
        s.mesh.visible = true;
        s.mesh.position.set(px, py, pz);
        s.mesh.scale.setScalar(0.6 + Math.random() * 0.9);
        const ang = Math.random() * Math.PI * 2;
        const spd = (5 + Math.random() * 14) * severity;
        s.vx = Math.cos(ang) * spd;
        s.vy = 4 + Math.random() * 12;
        s.vz = Math.sin(ang) * spd;
        s.rx = (Math.random() - 0.5) * 14;
        s.ry = (Math.random() - 0.5) * 14;
      }

      sparkTimer = 0.9;
      sparkPoints.visible = true;
      sparkMat.color.setHex(
        kind === 'water' ? 0xe0f2fe : kind === 'tree' ? 0x84cc16 : kind === 'person' ? 0xfef08a : 0xfb923c
      );
      for (let i = 0; i < sparkCount; i++) {
        sparkPositions[i * 3] = px;
        sparkPositions[i * 3 + 1] = py;
        sparkPositions[i * 3 + 2] = pz;
        const ang = Math.random() * Math.PI * 2;
        const spd = (8 + Math.random() * 20) * severity;
        sparkVels[i].vx = Math.cos(ang) * spd;
        sparkVels[i].vy = 3 + Math.random() * 13;
        sparkVels[i].vz = Math.sin(ang) * spd;
      }
      sparkGeo.attributes.position.needsUpdate = true;
    };

    // Rain Streaks
    const rainCount = 260;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 80;
      rainPositions[i * 3 + 1] = (Math.random() - 0.5) * 50;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.45, transparent: true, opacity: 0.7 });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    // Responsive, Connected Flight Physics State (starts stationary on Wilson Runway)
    const flight = {
      yaw: -Math.PI / 2,
      pitch: 0,
      roll: 0,
      ctrlPitch: 0,
      ctrlRoll: 0,
      ctrlYaw: 0,
      rollVel: 0,
      pitchVel: 0,
      yawVel: 0,
      speed: 0,
      throttle: 0,
      flaps: false,
      hull: 100,
      fuel: 100,
      boostEnergy: 100,
      engineTemp: 34,
      grounded: true,
      crashed: false,
      crashTumbleActive: false,
      crashModalSent: false,
      crashReason: null as string | null,
      prevY: 0,
      sinkRateMs: 0,
      cameraShake: 0,
      collisionCooldown: 0,
      personCollisionCooldown: 0,
      aiNearMissCooldown: 0,
      crowdChatterCooldown: 3.5,
      engineStumbleTimer: 0,
      fuelLeak: false,
      isRefueling: false,
      smoothLandingAwarded: true,
      propAngle: 0,
      hangarOrbit: 0.55,
      lastTelemetryPush: 0,
      lastPausedRender: 0,
      lowFuelWarned: false,
      manualOverrideTimer: 0,
      autopilotPhase: 'off' as 'off' | 'enroute' | 'orbiting',
    };

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keys.add(e.code);
      if (e.code === 'KeyF') actionHandleRef.current?.triggerScan();
      if (e.code === 'KeyG') actionHandleRef.current?.triggerDrop();
      if (e.code === 'KeyB') actionHandleRef.current?.toggleFlaps();
      if (e.code === 'KeyX') actionHandleRef.current?.toggleWalkMode();
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const placeAtAirport = (ap: AirportInfo, airborne = false) => {
      const groundH = getTerrainHeight(ap.x, ap.z);
      aircraftRoot.position.set(ap.x - ap.length * 0.28, groundH + (airborne ? 24 : 0.88), ap.z);
      flight.prevY = aircraftRoot.position.y;
      flight.yaw = -Math.PI / 2;
      flight.pitch = airborne ? 0.02 : 0;
      flight.roll = 0;
      flight.ctrlPitch = 0;
      flight.ctrlRoll = 0;
      flight.ctrlYaw = 0;
      flight.rollVel = 0;
      flight.pitchVel = 0;
      flight.yawVel = 0;
      flight.speed = airborne ? 42 : 0;
      flight.throttle = airborne ? 0.62 : 0;
      flight.grounded = !airborne;
      flight.crashed = false;
      flight.crashTumbleActive = false;
      flight.crashModalSent = false;
      flight.crashReason = null;
      flight.hull = 100;
      flight.fuel = 100;
      flight.engineTemp = 34;
      flight.engineStumbleTimer = 0;
      flight.fuelLeak = false;
      flight.smoothLandingAwarded = true;
      walkStateRef.current.active = false;
      walkStateRef.current.speed = 0;
      if (walkingRigRef.current) walkingRigRef.current.group.visible = false;
      _eulerA.set(flight.pitch, flight.yaw, -flight.roll, 'YXZ');
      aircraftRoot.quaternion.setFromEuler(_eulerA);
    };

    // Start stationary on Wilson Airport (HKNW) runway so the pilot decides when to roll or step out
    placeAtAirport(KENYAN_AIRPORTS[0], false);
    camera.position.set(
      aircraftRoot.position.x - 8.2,
      aircraftRoot.position.y + 2.6,
      aircraftRoot.position.z
    );
    camera.lookAt(aircraftRoot.position.x + 8, aircraftRoot.position.y + 0.6, aircraftRoot.position.z);

    actionHandleRef.current = {
      setThrottle: (val: number) => {
        if (walkStateRef.current.active) return;
        flight.throttle = Math.max(0, Math.min(1, val));
      },
      quickTakeoff: () => {
        audioEngine.init();
        audioEngine.playUiClick();
        if (walkStateRef.current.active) {
          walkStateRef.current.active = false;
          if (walkingRigRef.current) walkingRigRef.current.group.visible = false;
        }
        flight.throttle = 0.92;
        if (flight.grounded) {
          flight.grounded = false;
          flight.smoothLandingAwarded = false;
          flight.speed = Math.max(flight.speed, 26);
          flight.pitch = 0.16;
          aircraftRoot.position.y += 1.6;
        }
        propsRef.current.onNotify('Takeoff Climb Engaged!', 'success');
      },
      toggleWalkMode: () => {
        audioEngine.init();
        const walk = walkStateRef.current;
        if (flight.crashed || flight.crashTumbleActive) return;
        if (!walk.active) {
          if (!flight.grounded || flight.speed >= 3.8) {
            propsRef.current.onNotify('Land and stop your aircraft (<8 KT) before stepping out!', 'warn');
            return;
          }
          const sideX = Math.cos(flight.yaw) * -3.2;
          const sideZ = -Math.sin(flight.yaw) * -3.2;
          walk.x = aircraftRoot.position.x + sideX;
          walk.z = aircraftRoot.position.z + sideZ;
          walk.y = Math.max(WATER_LEVEL - 0.05, getTerrainHeight(walk.x, walk.z));
          walk.yaw = flight.yaw;
          walk.vy = 0;
          walk.speed = 0;
          walk.phase = 0;
          walk.grounded = true;
          walk.active = true;
          flight.throttle = 0;
          flight.speed = 0;
          if (walkingRigRef.current) {
            walkingRigRef.current.group.visible = true;
            walkingRigRef.current.group.position.set(walk.x, walk.y, walk.z);
            walkingRigRef.current.group.rotation.y = walk.yaw;
          }
          audioEngine.playUiClick();
          propsRef.current.onNotify('Stepped out on foot! Press X or tap Board Plane near aircraft.', 'success');
        } else {
          const dist = Math.hypot(walk.x - aircraftRoot.position.x, walk.z - aircraftRoot.position.z);
          if (dist > 10.5) {
            propsRef.current.onNotify(`Walk closer to your plane (${Math.round(dist)}m away) to board!`, 'warn');
            return;
          }
          walk.active = false;
          walk.speed = 0;
          if (walkingRigRef.current) walkingRigRef.current.group.visible = false;
          audioEngine.playUiClick();
          propsRef.current.onNotify('Back inside cockpit · Ready for takeoff!', 'info');
        }
      },
      jumpOnFoot: () => {
        const walk = walkStateRef.current;
        if (!walk.active || !walk.grounded) return;
        walk.vy = 7.4;
        walk.grounded = false;
        audioEngine.playUiClick();
      },
      toggleFlaps: () => {
        flight.flaps = !flight.flaps;
        audioEngine.playUiClick();
        propsRef.current.onNotify(
          flight.flaps ? 'Flaps Extended · Lower Stall Speed & Extra Lift' : 'Flaps Retracted · Clean Cruise',
          'info'
        );
      },
      warpToAirport: (airportId: string) => {
        const ap = KENYAN_AIRPORTS.find((a) => a.id === airportId) ?? KENYAN_AIRPORTS[0];
        placeAtAirport(ap, false);
        propsRef.current.onAirportVisited(ap.id);
        propsRef.current.onNotify(`Positioned at ${ap.name} (${ap.icao})`, 'info');
      },
      repairAndRefuel: (free = false) => {
        flight.hull = 100;
        flight.fuel = 100;
        flight.engineTemp = 34;
        flight.crashed = false;
        flight.crashTumbleActive = false;
        flight.crashModalSent = false;
        flight.crashReason = null;
        flight.fuelLeak = false;
        flight.lowFuelWarned = false;
        propsRef.current.onNotify(
          free ? 'Homestead Service Complete · 100% Hull & Full Avgas!' : 'Airframe Repaired & Refueled!',
          'success'
        );
      },
      emergencyRefuel: () => {
        audioEngine.init();
        audioEngine.playRingChime();
        flight.fuel = Math.max(flight.fuel, 55);
        flight.fuelLeak = false;
        flight.lowFuelWarned = false;
        propsRef.current.onNotify('Mobile Avgas Bowzer arrived · Tank topped to 55%! Fly to nearest strip.', 'success');
      },
      resetToRunway: () => {
        const wilson = KENYAN_AIRPORTS[0];
        placeAtAirport(wilson, false);
        propsRef.current.onNotify('Returned to Wilson Airport (HKNW) · Restored', 'info');
      },
      triggerScan: () => {
        audioEngine.init();
        audioEngine.playScanPulse();
        scanPulseTimer = 0.85;
        scanPulseMesh.position.set(aircraftRoot.position.x, aircraftRoot.position.y - 1.5, aircraftRoot.position.z);
        scanPulseMesh.scale.setScalar(1);
        scanPulseMesh.visible = true;

        const scanBoost =
          (1 + (propsRef.current.progress.upgrades.scanner - 1) * 0.25) *
          (propsRef.current.progress.perks.precisionGimbal ? 1.3 : 1);
        const sc = propsRef.current.activeScenario;
        if (sc && !sc.resolved && (sc.type === 'lost_boater' || sc.type === 'wildlife_census')) {
          const dist = Math.hypot(aircraftRoot.position.x - sc.x, aircraftRoot.position.z - sc.z);
          if (dist < sc.radius * 1.5 * scanBoost) {
            propsRef.current.onScenarioResolved(sc.id, true);
            return;
          }
        }
        const q = propsRef.current.activeQuest;
        if (q) {
          const nextWp = q.waypoints.find((w) => !w.completed);
          if (nextWp) {
            const dist = Math.hypot(aircraftRoot.position.x - nextWp.x, aircraftRoot.position.z - nextWp.z);
            if (dist < nextWp.radius * 1.5 * scanBoost) {
              propsRef.current.onWaypointReached(q.id, nextWp.id);
              return;
            }
          }
        }
        propsRef.current.onNotify('Gimbal Optics Sweep Complete', 'info');
      },
      triggerDrop: () => {
        audioEngine.init();
        audioEngine.playDropCrate();
        crateActive = true;
        crateVelY = -4;
        crateGroup.position.copy(aircraftRoot.position).add(_vec3A.set(0, -1.4, 0));
        crateGroup.visible = true;

        const sc = propsRef.current.activeScenario;
        if (sc && !sc.resolved && (sc.type === 'lost_boater' || sc.type === 'medevac_relay')) {
          const dist = Math.hypot(aircraftRoot.position.x - sc.x, aircraftRoot.position.z - sc.z);
          if (dist < sc.radius * 1.6) {
            propsRef.current.onScenarioResolved(sc.id, true);
            return;
          }
        }
        const q = propsRef.current.activeQuest;
        if (q?.requiresDrop) {
          const nextWp = q.waypoints.find((w) => !w.completed);
          if (nextWp) {
            const dist = Math.hypot(aircraftRoot.position.x - nextWp.x, aircraftRoot.position.z - nextWp.z);
            if (dist < nextWp.radius * 1.6) {
              propsRef.current.onWaypointReached(q.id, nextWp.id);
              return;
            }
          }
        }
        propsRef.current.onNotify('Supply Crate Released!', 'info');
      },
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const computeWindVector = (
      biomeId: string,
      elapsed: number,
      scenario: DynamicScenario | null,
      wMode: WeatherMode
    ) => {
      let wx = -2.2;
      let wz = 1.4;
      if (biomeId === 'rift_escarpment' || biomeId === 'nakuru_rift') {
        wx = -7.5 + Math.sin(elapsed * 0.4) * 2.5;
        wz = 4.2;
      } else if (biomeId === 'mombasa_coast' || biomeId === 'malindi_coast') {
        wx = -6.8;
        wz = -1.6;
      } else if (biomeId === 'kisumu_lake') {
        wx = 4.2;
        wz = 2.0;
      } else if (biomeId === 'amboseli_kili') {
        wx = -4.5;
        wz = -2.8;
      } else if (biomeId === 'mt_kenya') {
        wx = -5.2;
        wz = 3.2;
      }

      if (wMode === 'clear') {
        wx *= 0.45;
        wz *= 0.45;
      } else if (wMode === 'windshear') {
        wx += Math.sin(elapsed * 2.1) * 11.5 - 4.5;
        wz += Math.cos(elapsed * 1.7) * 9.0;
      } else if (wMode === 'squall') {
        wx += Math.sin(elapsed * 1.9) * 9.5;
        wz += Math.cos(elapsed * 1.5) * 7.5;
      } else if (
        wMode === 'auto' &&
        scenario &&
        !scenario.resolved &&
        (scenario.type === 'nairobi_squall' || scenario.type === 'rift_windshear')
      ) {
        wx += Math.sin(elapsed * 1.9) * 8.5;
        wz += Math.cos(elapsed * 1.5) * 6.5;
      }
      return { wx, wz };
    };

    let lastQuality: GraphicsQuality | null = null;
    let adaptiveScale = 1.0;
    let perfAccumMs = 0;
    let perfFrames = 0;
    let prevWallMs = performance.now();

    const applyRendererQuality = (q: GraphicsQuality, scale: number) => {
      const dpr = window.devicePixelRatio || 1;
      const cap = q === 'low' ? 1.0 : q === 'balanced' ? 1.35 : 1.75;
      const effectivePr = isSoftwareGl ? 1 : Math.max(0.65, Math.min(dpr, cap) * scale);
      renderer.setPixelRatio(effectivePr);
      const wantShadows = !isSoftwareGl && q !== 'low';
      if (renderer.shadowMap.enabled !== wantShadows) {
        renderer.shadowMap.enabled = wantShadows;
        sunLight.castShadow = wantShadows;
        renderer.shadowMap.needsUpdate = true;
      }
    };

    const tick = () => {
      if (disposed) return;
      const nowWallMs = performance.now();
      const rawWallDtMs = Math.min(120, Math.max(1, nowWallMs - prevWallMs));
      prevWallMs = nowWallMs;

      const dt = Math.min(clock.getDelta(), 0.06);
      const elapsed = clock.getElapsedTime();
      const {
        aircraftConfig: acConfig,
        progress: prog,
        cameraMode: camMode,
        timeOfDay: tod,
        weatherMode: wMode,
        graphicsQuality: gQuality,
        hangarOpen: inHangar,
        paused: isPaused,
        activeQuest: quest,
        activeScenario: scenario,
        customDestination: customDest,
        autopilotTarget: apTarget,
        autoLevelAssist: autoLevel,
      } = propsRef.current;
      const vehicleSpec = getVehicleSpec(acConfig.vehicleModel);

      if (lastQuality !== gQuality) {
        lastQuality = gQuality;
        adaptiveScale = 1.0;
        applyRendererQuality(gQuality, adaptiveScale);
      }

      const shouldPauseSim = Boolean(isPaused) && !inHangar;
      audioEngine.setPaused(shouldPauseSim);

      if (!shouldPauseSim && !isSoftwareGl) {
        perfAccumMs += rawWallDtMs;
        perfFrames += 1;
        if (perfAccumMs >= 2200) {
          const avgMs = perfAccumMs / Math.max(1, perfFrames);
          let changed = false;
          if (avgMs > 38 && adaptiveScale > 0.7) {
            adaptiveScale = Math.max(0.68, Number((adaptiveScale - 0.14).toFixed(2)));
            changed = true;
          } else if (avgMs < 19 && adaptiveScale < 1.0) {
            adaptiveScale = Math.min(1.0, Number((adaptiveScale + 0.1).toFixed(2)));
            changed = true;
          }
          if (changed) {
            applyRendererQuality(gQuality, adaptiveScale);
          }
          perfAccumMs = 0;
          perfFrames = 0;
        }
      }

      if (shouldPauseSim) {
        if (elapsed - flight.lastPausedRender > 0.25) {
          flight.lastPausedRender = elapsed;
          renderer.render(scene, camera);
        }
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
        return;
      }

      const walk = walkStateRef.current;
      const focusX = walk.active ? walk.x : aircraftRoot.position.x;
      const focusY = walk.active ? walk.y + 1.5 : aircraftRoot.position.y;
      const focusZ = walk.active ? walk.z : aircraftRoot.position.z;
      const curBiome = getBiomeAt(focusX, focusZ);
      const climate = getKenyaClimateAt(focusX, focusZ, focusY, tod);
      const { wx: windX, wz: windZ } = computeWindVector(curBiome.id, elapsed, scenario, wMode);
      world.update(elapsed, dt, curBiome.id, scenario, windX, windZ, tod, focusX, focusZ, wMode);
      const aiTraffic = world.getAiTraffic();

      const scenarioStorm =
        Boolean(scenario && !scenario.resolved && (scenario.type === 'nairobi_squall' || scenario.type === 'rift_windshear'));
      const stormActive = wMode === 'squall' || wMode === 'windshear' || (wMode === 'auto' && scenarioStorm);
      const mistActive = wMode === 'mist';
      const thermalActive =
        wMode === 'thermal' || (wMode === 'auto' && Boolean(scenario && !scenario.resolved && scenario.type === 'thermal_surge'));
      const rainActive = wMode === 'squall' || (wMode === 'auto' && scenarioStorm);

      const activeWeatherLabel =
        wMode === 'clear'
          ? 'Clear Kenyan Skies'
          : wMode === 'squall'
            ? 'Squall & Rain'
            : wMode === 'windshear'
              ? 'Rift Windshear'
              : wMode === 'thermal'
                ? 'Thermal Soaring'
                : wMode === 'mist'
                  ? 'Highland Mist'
                  : stormActive
                    ? 'Dynamic Squall'
                    : thermalActive
                      ? 'Thermal Lift'
                      : 'Fair Kenyan Skies';

      if (tod === 'dawn') {
        sunLight.color.setHex(0xfdba74);
        sunLight.intensity = 1.15;
        hemiLight.intensity = 0.58;
        _colA.setHex(0xfed7aa);
        landingSpot.intensity = 1.2;
      } else if (tod === 'golden') {
        sunLight.color.setHex(0xfb923c);
        sunLight.intensity = 1.35;
        hemiLight.intensity = 0.62;
        _colA.setHex(0xfde68a);
        landingSpot.intensity = 1.8;
      } else if (tod === 'night') {
        sunLight.color.setHex(0x93c5fd);
        sunLight.intensity = 0.36;
        hemiLight.intensity = 0.28;
        _colA.setHex(0x0f172a);
        landingSpot.intensity = 5.5;
      } else {
        sunLight.color.setHex(0xfff1d6);
        sunLight.intensity = stormActive ? 0.95 : mistActive ? 1.1 : 1.55;
        hemiLight.intensity = 0.72;
        _colA.setHex(stormActive ? 0x64748b : mistActive ? 0xcbd5e1 : 0xc7e5f8);
        landingSpot.intensity = stormActive || mistActive ? 1.0 : 0;
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_colA, 1 - Math.exp(-2 * dt));
        scene.fog.density = mistActive
          ? 0.00072
          : stormActive
            ? 0.00056
            : wMode === 'clear'
              ? 0.00014
              : tod === 'night'
                ? 0.00038
                : 0.00021;
        if (scene.background instanceof THREE.Color) {
          scene.background.copy(scene.fog.color);
        }
      }

      const rig = aircraftRigRef.current;

      if (shockTimer > 0) {
        shockTimer -= dt;
        const p = 1 - shockTimer / 0.52;
        shockwaveMesh.scale.setScalar(0.8 + p * 12);
        shockwaveMat.opacity = Math.max(0, (1 - p) * 0.85);
        flashSphere.scale.setScalar(0.9 + p * 3.8);
        flashMat.opacity = Math.max(0, 1 - p * 1.6);
        if (shockTimer <= 0) {
          shockwaveMesh.visible = false;
          flashSphere.visible = false;
        }
      }

      if (shardTimer > 0) {
        shardTimer -= dt;
        for (let i = 0; i < shardCount; i++) {
          const s = shardMeshes[i];
          s.vy -= 22 * dt;
          s.mesh.position.x += s.vx * dt;
          s.mesh.position.y += s.vy * dt;
          s.mesh.position.z += s.vz * dt;
          s.mesh.rotation.x += s.rx * dt;
          s.mesh.rotation.y += s.ry * dt;
          const gy = getTerrainHeight(s.mesh.position.x, s.mesh.position.z);
          if (s.mesh.position.y < gy + 0.15) {
            s.mesh.position.y = gy + 0.15;
            s.vy *= -0.35;
            s.vx *= 0.65;
            s.vz *= 0.65;
          }
          if (shardTimer <= 0) s.mesh.visible = false;
        }
      }

      if (sparkTimer > 0) {
        sparkTimer -= dt;
        for (let i = 0; i < sparkCount; i++) {
          sparkVels[i].vy -= 18 * dt;
          sparkPositions[i * 3] += sparkVels[i].vx * dt;
          sparkPositions[i * 3 + 1] += sparkVels[i].vy * dt;
          sparkPositions[i * 3 + 2] += sparkVels[i].vz * dt;
        }
        sparkGeo.attributes.position.needsUpdate = true;
        sparkMat.opacity = Math.max(0, sparkTimer * 1.15);
        if (sparkTimer <= 0) sparkPoints.visible = false;
      }

      const shouldSmoke = flight.hull < 65 || flight.crashed || flight.crashTumbleActive;
      if (shouldSmoke && !inHangar) {
        smokeSpawnAcc += dt;
        const spawnRate = flight.hull < 35 || flight.crashed ? 0.045 : 0.09;
        if (smokeSpawnAcc >= spawnRate) {
          smokeSpawnAcc = 0;
          const puff = smokePool[smokeCursor];
          smokeCursor = (smokeCursor + 1) % smokePool.length;
          puff.life = puff.maxLife;
          puff.mesh.visible = true;
          puff.mesh.position.set(
            aircraftRoot.position.x + (Math.random() - 0.5) * 0.6,
            aircraftRoot.position.y + 0.3,
            aircraftRoot.position.z + (Math.random() - 0.5) * 0.6
          );
          puff.mesh.scale.setScalar(flight.hull < 35 ? 1.1 : 0.75);
          puff.mat.color.setHex(
            flight.hull < 30 && Math.random() > 0.62 ? 0xf97316 : flight.hull < 40 ? 0x1e293b : 0x64748b
          );
        }
      }
      for (const puff of smokePool) {
        if (puff.life > 0) {
          puff.life -= dt;
          const t = 1 - puff.life / puff.maxLife;
          puff.mesh.position.y += puff.vy * dt;
          puff.mesh.position.x += windX * 0.15 * dt;
          puff.mesh.scale.setScalar(0.8 + t * 2.8);
          puff.mat.opacity = Math.max(0, (1 - t) * 0.58);
          if (puff.life <= 0) puff.mesh.visible = false;
        }
      }

      if (inHangar) {
        flight.hangarOrbit += dt * 0.45;
        if (rig) {
          rig.propellerGroup.rotation.z += dt * 9;
          rig.propBlurDisc.visible = false;
          rig.pilotRig.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.25;
        }
        const camR = 5.4;
        _vec3A.set(
          aircraftRoot.position.x + Math.sin(flight.hangarOrbit) * camR,
          aircraftRoot.position.y + 1.9,
          aircraftRoot.position.z + Math.cos(flight.hangarOrbit) * camR
        );
        camera.position.lerp(_vec3A, 1 - Math.exp(-6 * dt));
        camera.lookAt(aircraftRoot.position.x, aircraftRoot.position.y + 0.35, aircraftRoot.position.z);
        audioEngine.updateFlightAudio(0.15, 0, true, false);
      } else if (flight.crashTumbleActive) {
        flight.roll += 4.2 * dt;
        flight.pitch = THREE.MathUtils.clamp(flight.pitch - 0.85 * dt, -0.9, 0.4);
        flight.yaw += 1.4 * dt;
        flight.speed = Math.max(6, flight.speed * (1 - 0.6 * dt));
        _eulerA.set(flight.pitch, flight.yaw, -flight.roll, 'YXZ');
        _quatA.setFromEuler(_eulerA);
        aircraftRoot.quaternion.copy(_quatA);
        _vec3A.set(0, 0, -1).applyQuaternion(_quatA);
        aircraftRoot.position.addScaledVector(_vec3A, flight.speed * dt);
        aircraftRoot.position.y -= 15 * dt;

        const gY = Math.max(WATER_LEVEL - 0.3, getTerrainHeight(aircraftRoot.position.x, aircraftRoot.position.z));
        if (aircraftRoot.position.y <= gY + 0.75) {
          aircraftRoot.position.y = gY + 0.75;
          flight.crashTumbleActive = false;
          flight.crashed = true;
          flight.cameraShake = 0.85;
          triggerCollisionBurst(aircraftRoot.position.x, gY + 0.8, aircraftRoot.position.z, 'ground', 1.35);
          audioEngine.playCollisionImpact('ground', 1.35);
          if (!flight.crashModalSent) {
            flight.crashModalSent = true;
            propsRef.current.onCrash(flight.crashReason ?? 'Airframe Down');
          }
        }
        _vec3B.set(0, 4.5, 13).applyAxisAngle(_vec3C.set(0, 1, 0), flight.yaw).add(aircraftRoot.position);
        _vec3B.y = Math.max(_vec3B.y, getTerrainHeight(_vec3B.x, _vec3B.z) + 2.2);
        camera.position.lerp(_vec3B, 1 - Math.exp(-6 * dt));
        camera.lookAt(aircraftRoot.position);
        audioEngine.updateFlightAudio(0, 10, true, false, true);
      } else if (!isPaused && !flight.crashed && walk.active) {
        // ON-FOOT THIRD-PERSON / FIRST-PERSON PILOT EXPLORATION MODE
        const ti = touchInputRef.current;
        const fwdInput = THREE.MathUtils.clamp(
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) +
            ti.pitch,
          -1,
          1
        );
        const turnInput = THREE.MathUtils.clamp(
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) +
            ti.roll,
          -1,
          1
        );
        const strafeInput = THREE.MathUtils.clamp(
          (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0),
          -1,
          1
        );
        const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || ti.boost;
        if ((keys.has('Space') || ti.jump) && walk.grounded) {
          walk.vy = 7.4;
          walk.grounded = false;
        }
        if (ti.jump) ti.jump = false;

        walk.yaw -= turnInput * 2.55 * dt;
        const fwdX = -Math.sin(walk.yaw);
        const fwdZ = -Math.cos(walk.yaw);
        const rightX = Math.cos(walk.yaw);
        const rightZ = -Math.sin(walk.yaw);

        const moveMag = Math.hypot(fwdInput, strafeInput);
        const maxWalkSpd = sprinting ? 14.2 : 7.4;
        if (moveMag > 0.06) {
          const inv = 1 / Math.max(1, moveMag);
          const vx = (fwdX * fwdInput + rightX * strafeInput) * inv * maxWalkSpd * Math.min(1, moveMag);
          const vz = (fwdZ * fwdInput + rightZ * strafeInput) * inv * maxWalkSpd * Math.min(1, moveMag);
          walk.x = THREE.MathUtils.clamp(walk.x + vx * dt, -WORLD_HALF + 180, WORLD_HALF - 180);
          walk.z = THREE.MathUtils.clamp(walk.z + vz * dt, -WORLD_HALF + 180, WORLD_HALF - 180);
          walk.speed = Math.hypot(vx, vz);
        } else {
          walk.speed = THREE.MathUtils.damp(walk.speed, 0, 12, dt);
        }

        // Physical collision push-out against buildings, boulders, rim rocks, trees, vehicles, and parked plane
        const nearCols = world.queryCollidersNear(walk.x, walk.z);
        for (let i = 0; i < nearCols.length; i++) {
          const c = nearCols[i];
          if (walk.y >= c.maxY - 0.15 || walk.y + 1.75 <= c.minY) continue;
          const cx = (c.minX + c.maxX) * 0.5;
          const cz = (c.minZ + c.maxZ) * 0.5;
          const halfW = (c.maxX - c.minX) * 0.5;
          const halfD = (c.maxZ - c.minZ) * 0.5;
          const dx = walk.x - cx;
          const dz = walk.z - cz;
          const ox = halfW + 0.45 - Math.abs(dx);
          const oz = halfD + 0.45 - Math.abs(dz);
          if (ox > 0 && oz > 0) {
            if (ox < oz) {
              walk.x += dx >= 0 ? ox : -ox;
            } else {
              walk.z += dz >= 0 ? oz : -oz;
            }
          }
        }
        const planeDx = walk.x - aircraftRoot.position.x;
        const planeDz = walk.z - aircraftRoot.position.z;
        const distToPlane = Math.hypot(planeDx, planeDz);
        if (distToPlane < 2.45 && distToPlane > 0.001) {
          const push = (2.45 - distToPlane) / distToPlane;
          walk.x += planeDx * push;
          walk.z += planeDz * push;
        }
        const dynCols = world.getDynamicObstaclesNear(walk.x, walk.z);
        for (let i = 0; i < dynCols.length; i++) {
          const d = dynCols[i];
          if (walk.y >= d.y + d.halfY || walk.y + 1.75 <= d.y - d.halfY) continue;
          const dx = walk.x - d.x;
          const dz = walk.z - d.z;
          const ox = d.halfX + 0.42 - Math.abs(dx);
          const oz = d.halfZ + 0.42 - Math.abs(dz);
          if (ox > 0 && oz > 0) {
            if (ox < oz) {
              walk.x += dx >= 0 ? ox : -ox;
            } else {
              walk.z += dz >= 0 ? oz : -oz;
            }
          }
        }

        const walkGroundY = Math.max(WATER_LEVEL - 0.05, getTerrainHeight(walk.x, walk.z));
        walk.vy -= 21 * dt;
        walk.y += walk.vy * dt;
        if (walk.y <= walkGroundY) {
          walk.y = walkGroundY;
          walk.vy = 0;
          walk.grounded = true;
        }

        // Keep parked aircraft quiet & visible while walking
        if (rig) {
          rig.pilotRig.group.visible = false;
          rig.canopy.visible = true;
          rig.propBlurDisc.visible = false;
          for (const fl of rig.jetFlames) fl.visible = false;
        }
        const wRig = walkingRigRef.current;
        if (wRig) {
          wRig.group.visible = true;
          wRig.group.position.set(walk.x, walk.y, walk.z);
          wRig.group.rotation.y = walk.yaw;
          wRig.headGroup.visible = camMode !== 'cockpit';
          if (walk.speed > 0.4 && walk.grounded) {
            walk.phase += dt * (sprinting ? 13 : 8.5);
            const swing = sprinting ? 0.72 : 0.48;
            wRig.leftLeg.rotation.x = Math.sin(walk.phase) * swing;
            wRig.rightLeg.rotation.x = -Math.sin(walk.phase) * swing;
            wRig.leftArm.rotation.x = -Math.sin(walk.phase) * swing * 0.85;
            wRig.rightArm.rotation.x = Math.sin(walk.phase) * swing * 0.85;
          } else {
            wRig.leftLeg.rotation.x = THREE.MathUtils.damp(wRig.leftLeg.rotation.x, 0, 10, dt);
            wRig.rightLeg.rotation.x = THREE.MathUtils.damp(wRig.rightLeg.rotation.x, 0, 10, dt);
            wRig.leftArm.rotation.x = THREE.MathUtils.damp(wRig.leftArm.rotation.x, 0, 10, dt);
            wRig.rightArm.rotation.x = THREE.MathUtils.damp(wRig.rightArm.rotation.x, 0, 10, dt);
          }
        }

        sunLight.position.set(walk.x + 120, walk.y + 190, walk.z + 100);
        sunLight.target.position.set(walk.x, walk.y, walk.z);

        // Camera for walking pilot
        if (camMode === 'cockpit') {
          _vec3B.set(walk.x, walk.y + 1.66, walk.z);
          _vec3C.set(walk.x + fwdX * 22, walk.y + 1.5, walk.z + fwdZ * 22);
          camera.position.lerp(_vec3B, 1 - Math.exp(-20 * dt));
          camera.lookAt(_vec3C);
          camera.fov = THREE.MathUtils.damp(camera.fov, sprinting ? 70 : 64, 6, dt);
          camera.updateProjectionMatrix();
        } else {
          const distBack = camMode === 'cinematic' ? 6.8 : 4.2;
          const heightUp = camMode === 'cinematic' ? 2.8 : 2.1;
          _vec3B.set(walk.x - fwdX * distBack, walk.y + heightUp, walk.z - fwdZ * distBack);
          const camGround = Math.max(getTerrainHeight(_vec3B.x, _vec3B.z) + 1.0, WATER_LEVEL + 0.9);
          if (_vec3B.y < camGround) _vec3B.y = camGround;
          camera.position.lerp(_vec3B, 1 - Math.exp(-12 * dt));
          camera.lookAt(walk.x, walk.y + 1.38, walk.z);
          camera.fov = THREE.MathUtils.damp(camera.fov, sprinting ? 68 : 62, 5, dt);
          camera.updateProjectionMatrix();
        }

        rainPoints.visible = rainActive || climate.isAlpineCold;
        if (rainPoints.visible) {
          rainPoints.position.set(walk.x, walk.y + 8, walk.z);
        }

        if (elapsed - flight.lastTelemetryPush > 0.065) {
          flight.lastTelemetryPush = elapsed;
          for (const lm of LANDMARKS) {
            if (!prog.landmarksDiscovered.includes(lm.id)) {
              const dl = Math.hypot(walk.x - lm.x, walk.z - lm.z);
              if (dl < lm.discoveryRadius) {
                propsRef.current.onLandmarkDiscovered(lm.id);
              }
            }
          }
          let nearNpcId: string | null = null;
          let nearNpcDist = Infinity;
          for (const npc of NPC_CHARACTERS) {
            const dn = Math.hypot(walk.x - npc.x, walk.z - npc.z);
            if (dn < nearNpcDist) {
              nearNpcDist = dn;
              nearNpcId = npc.id;
            }
          }
          let nearestAp = KENYAN_AIRPORTS[0];
          let nearestApDist = Infinity;
          for (const ap of KENYAN_AIRPORTS) {
            const dAp = Math.hypot(walk.x - ap.x, walk.z - ap.z);
            if (dAp < nearestApDist) {
              nearestApDist = dAp;
              nearestAp = ap;
            }
          }
          const nearestApBearingDeg = Math.round(
            ((Math.atan2(nearestAp.x - walk.x, -(nearestAp.z - walk.z)) * 180) / Math.PI + 360) % 360
          );
          const headingDeg = ((-walk.yaw * 180) / Math.PI + 360) % 360;
          const windSpeedKts = Math.round(Math.hypot(windX, windZ) * 1.94384);
          const windDirDeg = Math.round(((Math.atan2(windX, -windZ) * 180) / Math.PI + 360) % 360);
          const atHome =
            Math.hypot(walk.x - KENYAN_AIRPORTS[1].x, walk.z - KENYAN_AIRPORTS[1].z) < 120;
          const gps = worldToKenyaLatLng(walk.x, walk.z);
          audioEngine.updateFlightAudio(0, 0, true, false, false);

          const nearbyCrowdPerson = world.getNearestCrowdPerson(walk.x, walk.z, 26);

          propsRef.current.onTelemetry({
            airspeedKts: Math.round(walk.speed * 1.94384),
            altitudeM: climate.mslAltitudeM,
            aglM: Math.round(Math.max(0, walk.y - walkGroundY)),
            sinkRateMs: 0,
            headingDeg: Math.round(headingDeg),
            pitchDeg: 0,
            rollDeg: 0,
            throttle: 0,
            flaps: flight.flaps,
            hull: Math.round(flight.hull),
            fuel: Math.round(flight.fuel),
            boostEnergy: Math.round(flight.boostEnergy),
            engineTemp: Math.round(flight.engineTemp),
            windSpeedKts,
            windDirDeg,
            ambientTempC: climate.ambientTempC,
            airDensityPct: climate.airDensityPct,
            climateZone: climate.climateZone,
            biomeId: curBiome.id,
            biomeName: curBiome.name,
            grounded: true,
            stalling: false,
            crashed: false,
            crashReason: null,
            posX: walk.x,
            posZ: walk.z,
            gpsLat: gps.lat,
            gpsLng: gps.lng,
            activeWeatherLabel,
            renderScalePct: Math.round(adaptiveScale * 100),
            atHome,
            atAirportId: null,
            nearestAirportId: nearestAp.id,
            nearestAirportDist: Math.round(nearestApDist),
            nearestAirportBearingDeg: nearestApBearingDeg,
            isRefueling: false,
            fuelLeak: flight.fuelLeak,
            nearbyNpcId: nearNpcDist < 55 ? nearNpcId : null,
            nearbyNpcDistance: Math.round(nearNpcDist),
            nearbyCrowdPerson,
            activeTargetLabel: null,
            activeTargetDist: null,
            activeTargetBearingDeg: null,
            customTargetLabel: customDest?.label ?? null,
            customTargetDist: customDest ? Math.round(Math.hypot(customDest.x - walk.x, customDest.z - walk.z)) : null,
            customTargetBearingDeg: customDest
              ? Math.round(((Math.atan2(customDest.x - walk.x, -(customDest.z - walk.z)) * 180) / Math.PI + 360) % 360)
              : null,
            autopilotPhase: 'off',
            autopilotTargetLabel: null,
            onFoot: true,
            distToAircraftM: Math.round(Math.hypot(walk.x - aircraftRoot.position.x, walk.z - aircraftRoot.position.z)),
            aiTraffic,
          });
        }
      } else if (!isPaused && !flight.crashed) {
        if (walkingRigRef.current) walkingRigRef.current.group.visible = false;
        const ti = touchInputRef.current;
        const kPitch = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const kRoll = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        const kYaw = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);
        const kThr = (keys.has('KeyR') ? 1 : 0) - (keys.has('KeyV') ? 1 : 0);
        const kBoost = keys.has('ShiftLeft') || keys.has('ShiftRight');
        const kBrake = keys.has('Space');

        if (kThr !== 0) {
          flight.throttle = THREE.MathUtils.clamp(flight.throttle + kThr * dt * 0.55, 0, 1);
        }

        let rawPitch = THREE.MathUtils.clamp(kPitch + ti.pitch, -1, 1);
        let rawRoll = THREE.MathUtils.clamp(kRoll + ti.roll, -1, 1);
        let rawYaw = THREE.MathUtils.clamp(kYaw + ti.yaw, -1, 1);

        // Scenic Autopilot Adventure Mode
        let autopilotEngaged = Boolean(apTarget);
        if (apTarget) {
          if (Math.abs(rawPitch) > 0.38 || Math.abs(rawRoll) > 0.38) {
            flight.manualOverrideTimer += dt;
            if (flight.manualOverrideTimer > 0.25) {
              autopilotEngaged = false;
              flight.manualOverrideTimer = 0;
              flight.autopilotPhase = 'off';
              propsRef.current.onAutopilotCancelled?.('Manual control override');
            }
          } else {
            flight.manualOverrideTimer = 0;
          }
        } else {
          flight.manualOverrideTimer = 0;
          flight.autopilotPhase = 'off';
        }

        const hasFuel = flight.fuel > 0.2;
        flight.engineStumbleTimer = Math.max(0, flight.engineStumbleTimer - dt);
        const stumbling = flight.engineStumbleTimer > 0;
        const effectiveThrottle = hasFuel ? (stumbling ? flight.throttle * 0.45 : flight.throttle) : 0;
        const boosting = hasFuel && !stumbling && (kBoost || ti.boost) && flight.boostEnergy > 4;
        const braking = kBrake || ti.brake;

        const engineMult = (1 + (prog.upgrades.engine - 1) * 0.12) * vehicleSpec.speedMult;
        const aeroMult = (1 + (prog.upgrades.aero - 1) * 0.14) * vehicleSpec.agilityMult;
        const hullRes = (1 + (prog.upgrades.hull - 1) * 0.2) * vehicleSpec.hullMult;
        const batCap = 1 + (prog.upgrades.battery - 1) * 0.22;

        if (!flight.grounded && hasFuel) {
          const leakRate = flight.fuelLeak ? 0.42 : 0;
          const glideFuelMult = acConfig.vehicleModel === 'maasai_glider' && effectiveThrottle < 0.45 ? 0.5 : 1;
          const fuelRate =
            ((0.032 + effectiveThrottle * 0.082 + (boosting ? 0.11 : 0)) * glideFuelMult) /
              (1 + (prog.upgrades.battery - 1) * 0.12) +
            leakRate;
          flight.fuel = Math.max(0, flight.fuel - fuelRate * dt);
          if (flight.fuel < 22 && !flight.lowFuelWarned) {
            flight.lowFuelWarned = true;
            audioEngine.playAlertChirp();
            propsRef.current.onNotify('Low Avgas Fuel (<22%)! Follow the yellow Refuel Guide to the nearest strip.', 'warn');
          }
        }

        if (boosting) {
          flight.boostEnergy = Math.max(0, flight.boostEnergy - (22 / batCap) * dt);
        } else {
          flight.boostEnergy = Math.min(100, flight.boostEnergy + ((thermalActive ? 15 : 10) * batCap) * dt);
        }

        const climateHeatOffset = (climate.ambientTempC - 22) * 0.72;
        const targetTemp = THREE.MathUtils.clamp(
          30 + climateHeatOffset + effectiveThrottle * 44 + (boosting ? 24 : 0),
          12,
          100
        );
        flight.engineTemp = THREE.MathUtils.damp(flight.engineTemp, targetTemp, 0.75, dt);

        rainPoints.visible = rainActive || climate.isAlpineCold;
        if (rainActive || climate.isAlpineCold) {
          rainPoints.position.copy(aircraftRoot.position);
          rainMat.color.setHex(climate.isAlpineCold && !rainActive ? 0xf8fafc : 0xdbeafe);
          rainMat.size = climate.isAlpineCold && !rainActive ? 0.65 : 0.45;
        }
        if (stormActive) {
          const stabFactor = prog.perks.crosswindStability ? 0.42 : 1.0;
          const gustAmp = wMode === 'windshear' ? 0.7 : 0.52;
          flight.roll += Math.sin(elapsed * 5.2) * gustAmp * stabFactor * dt;
          flight.pitch += Math.cos(elapsed * 4.1) * 0.28 * stabFactor * dt;
        }
        audioEngine.setTension(Boolean(scenario && !scenario.resolved) || wMode === 'squall' || wMode === 'windshear');

        flight.roll += flight.rollVel * dt;
        flight.pitch += flight.pitchVel * dt;
        flight.yaw += flight.yawVel * dt;
        flight.rollVel = THREE.MathUtils.damp(flight.rollVel, 0, 4.5, dt);
        flight.pitchVel = THREE.MathUtils.damp(flight.pitchVel, 0, 4.5, dt);
        flight.yawVel = THREE.MathUtils.damp(flight.yawVel, 0, 4.5, dt);

        // Upgraded Aerodynamic Authority & Real Air-Density / Altitude Accountability
        const densityLift = THREE.MathUtils.clamp(climate.airDensity, 0.58, 1.06);
        const pitchRate = 1.95 * aeroMult * (0.86 + densityLift * 0.14);
        const rollRate = 3.1 * aeroMult * (0.86 + densityLift * 0.14);
        const baseStall = (flight.flaps ? 14.5 : 20.5) * vehicleSpec.stallSpeedMult;
        const stallThreshold = baseStall / Math.sqrt(densityLift);
        const takeoffSpeed = ((flight.flaps ? 14.5 : 18.5) * vehicleSpec.stallSpeedMult) / Math.sqrt(densityLift);

        // Compute Autopilot guidance when engaged
        if (autopilotEngaged && apTarget) {
          const dxTarget = apTarget.x - aircraftRoot.position.x;
          const dzTarget = apTarget.z - aircraftRoot.position.z;
          const distTarget = Math.hypot(dxTarget, dzTarget);
          const isOrbiting = distTarget <= apTarget.orbitRadius * 1.45;
          flight.autopilotPhase = isOrbiting ? 'orbiting' : 'enroute';

          let aimX = apTarget.x;
          let aimZ = apTarget.z;
          if (isOrbiting) {
            const curAng = Math.atan2(
              aircraftRoot.position.z - apTarget.z,
              aircraftRoot.position.x - apTarget.x
            );
            const leadAng = curAng + 0.52;
            aimX = apTarget.x + Math.cos(leadAng) * apTarget.orbitRadius;
            aimZ = apTarget.z + Math.sin(leadAng) * apTarget.orbitRadius;
          }

          const desiredYaw = Math.atan2(-(aimX - aircraftRoot.position.x), -(aimZ - aircraftRoot.position.z));
          const yawErr = Math.atan2(
            Math.sin(desiredYaw - flight.yaw),
            Math.cos(desiredYaw - flight.yaw)
          );
          const desiredRoll = THREE.MathUtils.clamp(-yawErr * 1.35, -0.58, 0.58);

          const fx = -Math.sin(flight.yaw);
          const fz = -Math.cos(flight.yaw);
          const aheadTerrain = Math.max(
            WATER_LEVEL,
            getTerrainHeight(aircraftRoot.position.x, aircraftRoot.position.z),
            getTerrainHeight(aircraftRoot.position.x + fx * 45, aircraftRoot.position.z + fz * 45),
            getTerrainHeight(aircraftRoot.position.x + fx * 95, aircraftRoot.position.z + fz * 95),
            getTerrainHeight(aircraftRoot.position.x + fx * 150, aircraftRoot.position.z + fz * 150)
          );
          const targetAlt = isOrbiting
            ? aheadTerrain + Math.max(60, apTarget.orbitAgl)
            : aheadTerrain + 92;
          const altErr = targetAlt - aircraftRoot.position.y;
          const desiredPitch = THREE.MathUtils.clamp(altErr * 0.015, -0.24, 0.34);

          if (flight.grounded) {
            flight.throttle = 0.92;
            if (flight.speed > takeoffSpeed * 0.78) {
              flight.grounded = false;
              flight.pitch = 0.16;
              aircraftRoot.position.y += 1.4;
            }
            rawRoll = 0;
            rawPitch = 0.25;
            rawYaw = THREE.MathUtils.clamp(-yawErr * 0.8, -0.6, 0.6);
          } else {
            flight.throttle = THREE.MathUtils.damp(
              flight.throttle,
              isOrbiting ? 0.58 : 0.78,
              2.5,
              dt
            );
            flight.roll = THREE.MathUtils.damp(flight.roll, desiredRoll, 3.8, dt);
            flight.pitch = THREE.MathUtils.damp(flight.pitch, desiredPitch, 3.2, dt);
            flight.yaw -= Math.sin(flight.roll) * 1.48 * dt;
            rawRoll = THREE.MathUtils.clamp((desiredRoll - flight.roll) * 2.2, -0.7, 0.7);
            rawPitch = THREE.MathUtils.clamp((desiredPitch - flight.pitch) * 2.5, -0.6, 0.6);
            rawYaw = 0;
          }
        }

        // Crisp high-response control surface servo so stick & keys feel locked-in and tactile!
        flight.ctrlPitch = THREE.MathUtils.damp(flight.ctrlPitch, rawPitch, 16, dt);
        flight.ctrlRoll = THREE.MathUtils.damp(flight.ctrlRoll, rawRoll, 16, dt);
        flight.ctrlYaw = THREE.MathUtils.damp(flight.ctrlYaw, rawYaw, 15, dt);
        const inPitch = flight.ctrlPitch;
        const inRoll = flight.ctrlRoll;
        const inYaw = flight.ctrlYaw;

        if (!autopilotEngaged || flight.grounded) {
          if (flight.grounded) {
            flight.roll = THREE.MathUtils.damp(flight.roll, 0, 7, dt);
            flight.yaw -= (inRoll * 1.15 + inYaw * 1.35) * dt * Math.min(1, flight.speed / 10 + 0.35);
            if (flight.speed > takeoffSpeed && inPitch > 0.08) {
              flight.pitch = THREE.MathUtils.clamp(flight.pitch + inPitch * pitchRate * dt, -0.1, 0.4);
              flight.grounded = false;
              flight.smoothLandingAwarded = false;
            } else {
              flight.pitch = THREE.MathUtils.damp(flight.pitch, 0.02, 5, dt);
            }
          } else {
            flight.pitch = THREE.MathUtils.clamp(flight.pitch + inPitch * pitchRate * dt, -1.02, 1.02);
            if (Math.abs(rawPitch) < 0.04) {
              flight.pitch = THREE.MathUtils.damp(flight.pitch, 0.0, autoLevel ? 1.15 : 0.42, dt);
            }
            flight.roll = THREE.MathUtils.clamp(flight.roll + inRoll * rollRate * dt, -1.38, 1.38);
            if (Math.abs(rawRoll) < 0.04) {
              flight.roll = THREE.MathUtils.damp(flight.roll, 0.0, autoLevel ? 3.1 : 1.75, dt);
            }
            flight.yaw -= (Math.sin(flight.roll) * 1.48 + inYaw * 1.15) * dt;
          }
        }

        // Fast, enjoyable cross-Kenya cruise speed tailored by selected vehicle
        const flapDrag = flight.flaps ? 0.72 : 1.0;
        const altitudeThrustScale = 0.78 + densityLift * 0.24;
        const topCruise = 96 * engineMult * flapDrag * altitudeThrustScale + (boosting ? 42 : 0);
        const targetSpeed = flight.grounded
          ? braking
            ? 0
            : effectiveThrottle * 44 * engineMult
          : Math.max(15, effectiveThrottle * topCruise - Math.sin(flight.pitch) * 22);
        flight.speed = THREE.MathUtils.damp(flight.speed, targetSpeed, braking && flight.grounded ? 3.5 : 2.1, dt);

        _eulerA.set(flight.pitch, flight.yaw, -flight.roll, 'YXZ');
        _quatA.setFromEuler(_eulerA);
        aircraftRoot.quaternion.copy(_quatA);

        _vec3A.set(0, 0, -1).applyQuaternion(_quatA);
        const stalling = !flight.grounded && flight.speed < stallThreshold;

        const groundRaw = Math.max(WATER_LEVEL - 0.5, getTerrainHeight(aircraftRoot.position.x, aircraftRoot.position.z));
        const aglNow = Math.max(0, aircraftRoot.position.y - groundRaw);
        const groundEffect = !flight.grounded && aglNow < 4.5 ? (1 - aglNow / 4.5) * 2.2 : 0;
        const flapLift = flight.flaps && !stalling ? 2.6 * densityLift : 0;
        const liftFactor = flight.grounded
          ? 0
          : THREE.MathUtils.clamp(((flight.speed - 18) / 14) * densityLift, -0.45, 0.1);

        flight.prevY = aircraftRoot.position.y;
        aircraftRoot.position.addScaledVector(_vec3A, flight.speed * dt);
        const thermalLiftBonus = !flight.grounded && thermalActive ? 1.65 : 0;
        aircraftRoot.position.y +=
          (liftFactor * 3.8 * vehicleSpec.climbMult + flapLift + groundEffect + thermalLiftBonus - (stalling ? 6.8 : 0)) * dt;

        if (!flight.grounded) {
          const stab = prog.perks.crosswindStability ? 0.45 : 0.85;
          aircraftRoot.position.x += windX * 0.2 * stab * dt;
          aircraftRoot.position.z += windZ * 0.2 * stab * dt;
        }

        flight.sinkRateMs = Math.max(0, (flight.prevY - aircraftRoot.position.y) / Math.max(0.001, dt));

        // 7200m x 7200m Kenyan National Boundary Turnback
        const bound = WORLD_HALF - 200;
        if (Math.abs(aircraftRoot.position.x) > bound) {
          aircraftRoot.position.x = THREE.MathUtils.clamp(aircraftRoot.position.x, -bound, bound);
          flight.yaw += 1.2 * dt;
        }
        if (Math.abs(aircraftRoot.position.z) > bound) {
          aircraftRoot.position.z = THREE.MathUtils.clamp(aircraftRoot.position.z, -bound, bound);
          flight.yaw += 1.2 * dt;
        }
        aircraftRoot.position.y = Math.min(460, aircraftRoot.position.y);

        const applyImpactConsequence = (
          label: string,
          kind: 'building' | 'tower' | 'tree' | 'ground' | 'water' | 'aircraft' | 'person' | 'vehicle',
          damage: number,
          px: number,
          py: number,
          pz: number
        ) => {
          const prevHull = flight.hull;
          flight.hull = Math.max(0, flight.hull - damage);
          flight.cameraShake = Math.min(1.0, 0.42 + damage * 0.015);
          flight.engineStumbleTimer = damage > 16 ? 1.45 : 0.75;
          if (flight.hull < 40) flight.fuelLeak = true;
          triggerCollisionBurst(px, py, pz, kind, Math.min(1.4, 0.75 + damage / 40));
          audioEngine.playCollisionImpact(kind, Math.min(1.4, 0.7 + damage / 38));
          propsRef.current.onImpactFlash?.();

          if (flight.hull <= 0) {
            flight.crashReason = `Destroyed: ${label}`;
            if (flight.grounded) {
              flight.crashed = true;
              if (!flight.crashModalSent) {
                flight.crashModalSent = true;
                propsRef.current.onCrash(flight.crashReason);
              }
            } else {
              flight.crashTumbleActive = true;
              audioEngine.playMasterCaution();
            }
          } else {
            if (prevHull >= 40 && flight.hull < 40) {
              audioEngine.playMasterCaution();
              propsRef.current.onNotify('MASTER CAUTION: Fuel Leak & Smoke Trail! Land immediately!', 'warn');
            } else {
              propsRef.current.onNotify(`Collision (${label}) · -${Math.round(damage)}% Hull`, 'warn');
            }
          }
        };

        // 1. REAL STATIC & DYNAMIC COLLISIONS (Buildings, Towers, Trees, Viaducts, Vehicles, SGR Train, Wildlife, Vessels)
        _vec3B.set(-3.8, 0, 0).applyQuaternion(_quatA).add(aircraftRoot.position);
        _vec3C.set(3.8, 0, 0).applyQuaternion(_quatA).add(aircraftRoot.position);
        const px = aircraftRoot.position.x;
        const py = aircraftRoot.position.y;
        const pz = aircraftRoot.position.z;
        const hitSamples = [
          { x: px, y: py, z: pz, rad: 1.6 },
          { x: _vec3B.x, y: _vec3B.y, z: _vec3B.z, rad: 0.9 },
          { x: _vec3C.x, y: _vec3C.y, z: _vec3C.z, rad: 0.9 },
        ];

        flight.collisionCooldown = Math.max(0, flight.collisionCooldown - dt);
        if (flight.collisionCooldown <= 0) {
          let collided = false;
          for (const col of world.queryCollidersNear(px, pz)) {
            for (const pt of hitSamples) {
              if (
                pt.x + pt.rad > col.minX &&
                pt.x - pt.rad < col.maxX &&
                pt.y + pt.rad > col.minY &&
                pt.y - pt.rad < col.maxY &&
                pt.z + pt.rad > col.minZ &&
                pt.z - pt.rad < col.maxZ
              ) {
                flight.collisionCooldown = 0.75;
                const baseDmg = col.kind === 'tower' ? 38 : col.kind === 'building' ? 30 : col.kind === 'vehicle' ? 24 : 18;
                const impactDmg = (baseDmg + flight.speed * 0.42) / hullRes;

                const cx = (col.minX + col.maxX) * 0.5;
                const cz = (col.minZ + col.maxZ) * 0.5;
                const pushAngle = Math.atan2(px - cx, pz - cz);
                aircraftRoot.position.x += Math.sin(pushAngle) * 6.5;
                aircraftRoot.position.z += Math.cos(pushAngle) * 6.5;
                aircraftRoot.position.y = Math.max(py + 2.5, col.kind === 'tree' ? col.maxY + 2 : py + 2.5);
                flight.speed = Math.max(12, flight.speed * 0.42);
                flight.rollVel = (Math.random() > 0.5 ? 1 : -1) * 3.4;
                flight.pitchVel = 1.1;
                flight.yawVel = (Math.random() - 0.5) * 2.2;
                flight.engineTemp = Math.min(100, flight.engineTemp + 20);

                applyImpactConsequence(col.label, col.kind, impactDmg, pt.x, pt.y, pt.z);
                collided = true;
                break;
              }
            }
            if (collided) break;
          }

          if (!collided) {
            for (const obs of world.getDynamicObstaclesNear(px, pz)) {
              for (const pt of hitSamples) {
                if (
                  pt.x + pt.rad > obs.x - obs.halfX &&
                  pt.x - pt.rad < obs.x + obs.halfX &&
                  pt.y + pt.rad > obs.y - obs.halfY &&
                  pt.y - pt.rad < obs.y + obs.halfY &&
                  pt.z + pt.rad > obs.z - obs.halfZ &&
                  pt.z - pt.rad < obs.z + obs.halfZ
                ) {
                  flight.collisionCooldown = 0.75;
                  const baseDmg = obs.kind === 'train' ? 34 : obs.kind === 'vessel' ? 22 : obs.kind === 'wildlife' ? 20 : 25;
                  const impactDmg = (baseDmg + flight.speed * 0.4) / hullRes;

                  const pushAngle = Math.atan2(px - obs.x, pz - obs.z);
                  aircraftRoot.position.x += Math.sin(pushAngle) * 6.8;
                  aircraftRoot.position.z += Math.cos(pushAngle) * 6.8;
                  aircraftRoot.position.y = Math.max(py + 2.5, obs.y + obs.halfY + 1.8);
                  flight.speed = Math.max(12, flight.speed * 0.44);
                  flight.rollVel = (Math.random() > 0.5 ? 1 : -1) * 3.2;
                  flight.pitchVel = 1.0;
                  flight.yawVel = (Math.random() - 0.5) * 2.2;
                  flight.engineTemp = Math.min(100, flight.engineTemp + 18);

                  applyImpactConsequence(obs.label, 'vehicle', impactDmg, pt.x, pt.y, pt.z);
                  collided = true;
                  break;
                }
              }
              if (collided) break;
            }
          }
        }

        // 2. REAL COLLISIONS WITH PEOPLE (Crowd Citizens + Named NPCs) & PROXIMITY CHATTER!
        const crowdPeople = world.getCrowdPeople();
        flight.personCollisionCooldown = Math.max(0, flight.personCollisionCooldown - dt);
        flight.crowdChatterCooldown = Math.max(0, flight.crowdChatterCooldown - dt);

        let nearestCrowd: CrowdPersonHandle | null = null;
        let nearestCrowdDist = Infinity;

        if (aglNow < 90) {
          for (const person of crowdPeople) {
            const dx = px - person.x;
            const dz = pz - person.z;
            const horiz = Math.hypot(dx, dz);
            if (horiz < nearestCrowdDist) {
              nearestCrowdDist = horiz;
              nearestCrowd = person;
            }

            if (flight.personCollisionCooldown <= 0 && horiz < 2.9 && py >= person.y - 0.5 && py <= person.y + 3.2) {
              flight.personCollisionCooldown = 1.1;
              world.scatterCrowdNear(px, pz, 32);
              const hitAngle = Math.atan2(dx, dz);
              aircraftRoot.position.x += Math.sin(hitAngle) * 4.2;
              aircraftRoot.position.z += Math.cos(hitAngle) * 4.2;
              if (!flight.grounded) aircraftRoot.position.y += 2.2;
              flight.speed = Math.max(8, flight.speed * 0.52);
              flight.rollVel = (Math.random() > 0.5 ? 1 : -1) * 2.6;
              flight.pitchVel = 0.8;
              applyImpactConsequence(
                person.label,
                'person',
                (14 + flight.speed * 0.25) / hullRes,
                person.x,
                person.y + 1.2,
                person.z
              );
              propsRef.current.onCrowdSpeak?.(person, true, stormActive);
              flight.crowdChatterCooldown = 6.5;
              break;
            }
          }

          // Scatter nearby apron/ground crowd smoothly during very low fast flybys
          if (aglNow < 16 && flight.speed > 18 && nearestCrowdDist < 28) {
            world.scatterCrowdNear(px, pz, 28);
          }

          // Also collide with Named NPCs!
          if (flight.personCollisionCooldown <= 0) {
            for (const npc of NPC_CHARACTERS) {
              const ny = Math.max(0.2, getTerrainHeight(npc.x, npc.z));
              const dx = px - npc.x;
              const dz = pz - npc.z;
              const horiz = Math.hypot(dx, dz);
              if (horiz < 2.9 && py >= ny - 0.5 && py <= ny + 3.4) {
                flight.personCollisionCooldown = 1.2;
                world.scatterCrowdNear(npc.x, npc.z, 30);
                flight.speed = Math.max(8, flight.speed * 0.5);
                flight.rollVel = (Math.random() > 0.5 ? 1 : -1) * 2.8;
                applyImpactConsequence(npc.name, 'person', (16 + flight.speed * 0.25) / hullRes, npc.x, ny + 1.3, npc.z);
                propsRef.current.onCrowdSpeak?.(
                  {
                    id: npc.id,
                    label: npc.name,
                    role: npc.role,
                    activity: npc.role,
                    locationName: npc.locationName,
                    x: npc.x,
                    y: ny,
                    z: npc.z,
                  },
                  true,
                  stormActive
                );
                flight.crowdChatterCooldown = 6.5;
                break;
              }
            }
          }
        }

        // Trigger natural spoken voice & speech caption when flying low or taxiing near people
        if (nearestCrowd && nearestCrowdDist < 85 && aglNow < 65 && flight.crowdChatterCooldown <= 0) {
          flight.crowdChatterCooldown = 8.5;
          propsRef.current.onCrowdSpeak?.(nearestCrowd, false, stormActive);
        }

        // 3. AI AIRCRAFT TRAFFIC NEAR-MISS & PHYSICAL COLLISION (AIRBORNE OR GROUNDED)
        flight.aiNearMissCooldown = Math.max(0, flight.aiNearMissCooldown - dt);
        if (flight.aiNearMissCooldown <= 0) {
          for (const ai of aiTraffic) {
            const aiHoriz =
              ai.kind === 'jet' ? 9.4 : ai.kind === 'twin_prop' || ai.kind === 'glider' ? 7.4 : 5.6;
            const aiVert =
              ai.kind === 'jet' ? 3.4 : ai.kind === 'twin_prop' || ai.kind === 'glider' ? 2.8 : 2.7;

            let struck = false;
            for (const pt of hitSamples) {
              const dxz = Math.hypot(pt.x - ai.x, pt.z - ai.z);
              const dy = Math.abs(pt.y - ai.y);
              if (dxz < aiHoriz + pt.rad && dy < aiVert + pt.rad) {
                flight.aiNearMissCooldown = 1.8;
                const pushAng = Math.atan2(px - ai.x, pz - ai.z);
                aircraftRoot.position.x += Math.sin(pushAng) * 7.5;
                aircraftRoot.position.z += Math.cos(pushAng) * 7.5;
                flight.rollVel = (Math.random() > 0.5 ? 1 : -1) * 4.2;
                flight.pitchVel = -0.9;
                flight.speed = Math.max(14, flight.speed * 0.48);
                applyImpactConsequence(
                  `Traffic Impact (${ai.callsign})`,
                  'aircraft',
                  (ai.kind === 'jet' ? 46 : 38) / hullRes,
                  pt.x,
                  pt.y,
                  pt.z
                );
                struck = true;
                break;
              }
            }
            if (struck) break;

            const dist3D = Math.hypot(px - ai.x, py - ai.y, pz - ai.z);
            if (!flight.grounded && dist3D < 26) {
              flight.aiNearMissCooldown = 3.2;
              flight.cameraShake = 0.25;
              flight.rollVel = (Math.random() - 0.5) * 1.6;
              audioEngine.playAlertChirp();
              propsRef.current.onNotify(`TCAS Wake Turbulence near ${ai.callsign}!`, 'warn');
              break;
            }
          }
        }

        // Nearest Kenyan Airport & Refuel Apron Check
        let nearestAp = KENYAN_AIRPORTS[0];
        let nearestApDist = Infinity;
        let onAnyRunway: AirportInfo | null = null;
        let onRefuelApron: AirportInfo | null = null;
        for (const ap of KENYAN_AIRPORTS) {
          const dist = Math.hypot(aircraftRoot.position.x - ap.x, aircraftRoot.position.z - ap.z);
          if (dist < nearestApDist) {
            nearestApDist = dist;
            nearestAp = ap;
          }
          if (
            Math.abs(aircraftRoot.position.x - ap.x) < ap.length * 0.56 &&
            Math.abs(aircraftRoot.position.z - ap.z) < ap.width * 0.85
          ) {
            onAnyRunway = ap;
          }
          if (
            Math.abs(aircraftRoot.position.x - ap.x) < ap.length * 0.64 &&
            Math.abs(aircraftRoot.position.z - ap.z) < ap.width * 1.75
          ) {
            onRefuelApron = ap;
          }
        }

        // 4. GROUND, WATER & RUNWAY TOUCHDOWN
        const groundY = Math.max(WATER_LEVEL - 0.5, getTerrainHeight(aircraftRoot.position.x, aircraftRoot.position.z));
        const clearance = 0.88;
        let refuelingNow = false;
        if (!flight.crashed && !flight.crashTumbleActive && aircraftRoot.position.y <= groundY + clearance) {
          const overWater = groundY < WATER_LEVEL + 0.15;
          if (overWater) {
            aircraftRoot.position.y = WATER_LEVEL + 2.2;
            flight.pitch = 0.22;
            flight.rollVel = (Math.random() - 0.5) * 2.2;
            applyImpactConsequence(
              'Water Splashdown',
              'water',
              18 / hullRes,
              aircraftRoot.position.x,
              WATER_LEVEL + 0.4,
              aircraftRoot.position.z
            );
          } else if (Math.abs(flight.roll) < 0.44 && flight.pitch > -0.38 && flight.sinkRateMs < 9.5) {
            const wasAirborne = !flight.grounded;
            aircraftRoot.position.y = groundY + clearance;
            flight.grounded = true;

            if (wasAirborne && flight.sinkRateMs > 6.4) {
              const hardDmg = ((flight.sinkRateMs - 5.5) * 5.6) / hullRes;
              applyImpactConsequence(
                `Hard Touchdown (${flight.sinkRateMs.toFixed(1)} m/s)`,
                'ground',
                hardDmg,
                aircraftRoot.position.x,
                groundY + 0.4,
                aircraftRoot.position.z
              );
            } else if (wasAirborne && onAnyRunway && !flight.smoothLandingAwarded) {
              flight.smoothLandingAwarded = true;
              propsRef.current.onSmoothLanding(onAnyRunway.id);
              propsRef.current.onAirportVisited(onAnyRunway.id);
            }

            const serviceAp = onAnyRunway ?? onRefuelApron;
            if (serviceAp) {
              if (!prog.airportsVisited.includes(serviceAp.id)) {
                propsRef.current.onAirportVisited(serviceAp.id);
              }
              if (flight.hull < 100) flight.hull = Math.min(100, flight.hull + 20 * dt);
              if (flight.hull >= 40) flight.fuelLeak = false;
              if (flight.fuel < 99.8) {
                refuelingNow = true;
                if (!flight.isRefueling) {
                  propsRef.current.onNotify(`Refueling Avgas at ${serviceAp.shortName} (${serviceAp.icao})...`, 'info');
                }
                const prevFuel = flight.fuel;
                flight.fuel = Math.min(100, flight.fuel + 26 * dt);
                flight.lowFuelWarned = false;
                if (prevFuel < 100 && flight.fuel >= 100) {
                  audioEngine.playRingChime();
                  propsRef.current.onNotify(`Avgas Tank 100% Full at ${serviceAp.shortName} · Ready for Takeoff!`, 'success');
                }
              }
            }
          } else {
            const crashDmg = (30 + flight.speed * 0.45) / hullRes;
            aircraftRoot.position.y = groundY + 3.8;
            flight.pitch = 0.24;
            flight.rollVel = (Math.random() - 0.5) * 3.0;
            flight.speed *= 0.58;
            applyImpactConsequence(
              'Steep Terrain Impact',
              'ground',
              crashDmg,
              aircraftRoot.position.x,
              groundY + 0.8,
              aircraftRoot.position.z
            );
          }
        } else if (aircraftRoot.position.y > groundY + clearance + 1.1) {
          flight.grounded = false;
        }
        flight.isRefueling = refuelingNow;

        // Animate Aircraft Control Surfaces & Vehicle Propulsion
        if (rig) {
          const rpm = hasFuel ? (stumbling ? 9 : 14 + effectiveThrottle * 42 + (boosting ? 24 : 0)) : 4;
          flight.propAngle += rpm * dt;
          rig.propellerGroup.rotation.z = flight.propAngle;
          rig.propBlurDisc.visible = rig.propellerGroup.visible && rpm > 26;
          for (const sp of rig.extraSpinners) {
            sp.rotation.z = flight.propAngle;
          }
          for (const rt of rig.rotorSpinners) {
            rt.rotation.y = flight.propAngle * 1.15;
          }
          const flameScale = Math.max(0.15, effectiveThrottle * 1.15 + (boosting ? 0.7 : 0));
          for (const fl of rig.jetFlames) {
            fl.scale.set(0.85 + effectiveThrottle * 0.3, 0.85 + effectiveThrottle * 0.3, flameScale);
            fl.visible = hasFuel && effectiveThrottle > 0.05;
          }
          const flapDroop = flight.flaps ? 0.28 : 0;
          rig.leftAileron.rotation.x = inRoll * 0.45 + flapDroop;
          rig.rightAileron.rotation.x = -inRoll * 0.45 + flapDroop;
          rig.elevator.rotation.x = -inPitch * 0.48;
          rig.rudder.rotation.y = inYaw * 0.45;
          if (rig.gimbalTurret) {
            rig.gimbalTurret.rotation.y = Math.sin(elapsed * 0.9) * 0.45;
          }
          rig.pilotRig.headGroup.rotation.z = THREE.MathUtils.damp(rig.pilotRig.headGroup.rotation.z, -inRoll * 0.24, 6, dt);
          rig.pilotRig.headGroup.rotation.y = THREE.MathUtils.damp(rig.pilotRig.headGroup.rotation.y, -inYaw * 0.35 - inRoll * 0.2, 6, dt);
        }

        sunLight.position.set(
          aircraftRoot.position.x + (tod === 'golden' ? -180 : 140),
          aircraftRoot.position.y + (tod === 'dawn' || tod === 'golden' ? 95 : 210),
          aircraftRoot.position.z + 110
        );
        sunLight.target.position.copy(aircraftRoot.position);

        // Hide pilot hair/head & canopy only during cockpit view so nothing black ever blocks the view
        if (rig) {
          const showCockpitOccupant = camMode !== 'cockpit' || inHangar;
          rig.pilotRig.group.visible = showCockpitOccupant;
          rig.canopy.visible = showCockpitOccupant;
        }

        // Connected, Tighter Chase Camera with Subtle Roll Coupling + Post-Lerp Terrain Clamp
        flight.cameraShake = Math.max(0, flight.cameraShake - dt * 1.35);
        const shakeAmp = flight.cameraShake * 0.9;

        if (camMode === 'cockpit') {
          _vec3B.set(0, 0.72, -0.58).applyQuaternion(_quatA).add(aircraftRoot.position);
          _vec3C.set(0, 0.52, -24).applyQuaternion(_quatA).add(aircraftRoot.position);
          if (shakeAmp > 0.01) {
            _vec3B.x += (Math.random() - 0.5) * shakeAmp * 0.35;
            _vec3B.y += (Math.random() - 0.5) * shakeAmp * 0.35;
          }
          camera.position.lerp(_vec3B, 1 - Math.exp(-22 * dt));
          const minCamY = Math.max(getTerrainHeight(camera.position.x, camera.position.z) + 1.2, WATER_LEVEL + 1.2);
          if (camera.position.y < minCamY) camera.position.y = minCamY;
          camera.lookAt(_vec3C);
          camera.fov = THREE.MathUtils.damp(camera.fov, boosting ? 76 : 66, 5, dt);
          camera.updateProjectionMatrix();
        } else {
          const distBack = camMode === 'cinematic' ? 14.5 : 8.2;
          const heightUp = camMode === 'cinematic' ? 4.2 : 2.55;
          _vec3B
            .set(0, heightUp, distBack)
            .applyAxisAngle(_vec3C.set(0, 1, 0), flight.yaw)
            .add(aircraftRoot.position);
          const terrainAtCam = getTerrainHeight(_vec3B.x, _vec3B.z);
          _vec3B.y = Math.max(_vec3B.y, terrainAtCam + 2.0, WATER_LEVEL + 1.8);
          if (shakeAmp > 0.01) {
            _vec3B.x += (Math.random() - 0.5) * shakeAmp;
            _vec3B.y += (Math.random() - 0.5) * shakeAmp;
          }

          camera.position.lerp(_vec3B, 1 - Math.exp(-11.5 * dt));
          const camGround = Math.max(getTerrainHeight(camera.position.x, camera.position.z) + 2.0, WATER_LEVEL + 1.8);
          if (camera.position.y < camGround) camera.position.y = camGround;
          _vec3C.set(0, 0.65, -9).applyQuaternion(_quatA).add(aircraftRoot.position);
          camera.lookAt(_vec3C);
          // Subtle horizon tilt feel when banking so turns feel direct and responsive
          camera.rotateZ(-flight.roll * (camMode === 'cinematic' ? 0.1 : 0.16));

          const targetFov = (camMode === 'cinematic' ? 56 : 63) + (boosting ? 11 : 0) + (flight.speed / 95) * 6;
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4, dt);
          camera.updateProjectionMatrix();
        }

        if (scanPulseTimer > 0) {
          scanPulseTimer -= dt;
          const s = 1 + (0.85 - scanPulseTimer) * 44;
          scanPulseMesh.scale.setScalar(s);
          scanPulseMat.opacity = Math.max(0, scanPulseTimer * 0.85);
          if (scanPulseTimer <= 0) scanPulseMesh.visible = false;
        }
        if (crateActive) {
          crateVelY = Math.max(-11, crateVelY - 9 * dt);
          crateGroup.position.y += crateVelY * dt;
          const cy = getTerrainHeight(crateGroup.position.x, crateGroup.position.z);
          if (crateGroup.position.y <= cy + 0.5) {
            crateActive = false;
            crateGroup.visible = false;
          }
        }

        // Custom Destination Beacon
        if (customDest) {
          const cdGround = Math.max(1, getTerrainHeight(customDest.x, customDest.z));
          customDestGroup.visible = true;
          customDestGroup.position.set(customDest.x, cdGround + 26, customDest.z);
          cdRing.rotation.y = -elapsed * 1.6;
          const dCd = Math.hypot(aircraftRoot.position.x - customDest.x, aircraftRoot.position.z - customDest.z);
          if (dCd < 62) {
            propsRef.current.onCustomDestinationReached?.(customDest);
          }
        } else {
          customDestGroup.visible = false;
        }

        const nextWp = quest?.waypoints.find((w) => !w.completed) ?? null;
        if (nextWp) {
          waypointGroup.visible = true;
          waypointGroup.position.set(nextWp.x, nextWp.y, nextWp.z);
          wpRing.rotation.y = elapsed * 1.4;
          const dWp = Math.hypot(
            aircraftRoot.position.x - nextWp.x,
            aircraftRoot.position.y - nextWp.y,
            aircraftRoot.position.z - nextWp.z
          );
          if (!quest?.requiresScan && !quest?.requiresDrop && dWp < nextWp.radius) {
            propsRef.current.onWaypointReached(quest!.id, nextWp.id);
          }
        } else {
          waypointGroup.visible = false;
        }

        if (scenario && !scenario.resolved) {
          scenarioGroup.visible = true;
          scenarioGroup.position.set(scenario.x, scenario.y, scenario.z);
          scRing.rotation.y = elapsed * 2.2;
          scOrb.rotation.x = elapsed * 1.6;
          const dSc = Math.hypot(
            aircraftRoot.position.x - scenario.x,
            aircraftRoot.position.y - scenario.y,
            aircraftRoot.position.z - scenario.z
          );
          if (scenario.type === 'thermal_surge' && dSc < scenario.radius) {
            flight.boostEnergy = 100;
            aircraftRoot.position.y += 14;
            propsRef.current.onScenarioResolved(scenario.id, true);
          } else if (
            (scenario.type === 'weather_balloon' ||
              scenario.type === 'nairobi_squall' ||
              scenario.type === 'rift_windshear') &&
            dSc < scenario.radius
          ) {
            propsRef.current.onScenarioResolved(scenario.id, true);
          } else if (scenario.type === 'engine_heat') {
            if (flight.throttle < 0.58 || dSc < scenario.radius) {
              flight.engineTemp = Math.max(35, flight.engineTemp - 22 * dt);
              if (dSc < scenario.radius) {
                propsRef.current.onScenarioResolved(scenario.id, true);
              }
            }
          }
        } else {
          scenarioGroup.visible = false;
        }

        // Temporary 3D Sky Marker over Landmark / Tourist Attraction
        let passingLandmark = null as (typeof LANDMARKS)[number] | null;
        let passingDist = Infinity;
        for (const lm of LANDMARKS) {
          const dl = Math.hypot(aircraftRoot.position.x - lm.x, aircraftRoot.position.z - lm.z);
          if (dl < lm.discoveryRadius * 1.45 && dl < passingDist) {
            passingDist = dl;
            passingLandmark = lm;
          }
        }

        if (passingLandmark && !flight.grounded) {
          const cdUntil = landmarkCooldowns.get(passingLandmark.id) ?? 0;
          const isLow = aglNow <= 105;
          if (passingLandmark.id !== activeSkyLandmarkId && elapsed > cdUntil) {
            activeSkyLandmarkId = passingLandmark.id;
            skyMarkerTimer = 7.5;
            skyMarkerWasLow = isLow;
            landmarkCooldowns.set(passingLandmark.id, elapsed + 28);
            const lmY = Math.max(4, getTerrainHeight(passingLandmark.x, passingLandmark.z));
            skyMarkerGroup.position.set(passingLandmark.x, lmY + 68, passingLandmark.z);
            skyMarkerGroup.visible = true;
            propsRef.current.onSkyHighlight?.({
              id: passingLandmark.id,
              name: passingLandmark.name,
              subtitle: passingLandmark.subtitle,
              category: passingLandmark.category,
              lowViewTip: passingLandmark.lowViewTip,
              aglM: Math.round(aglNow),
              isLowView: isLow,
              expiresAtMs: Date.now() + 7500,
            });
          } else if (passingLandmark.id === activeSkyLandmarkId && skyMarkerTimer > 0 && isLow && !skyMarkerWasLow) {
            // Player descended low enough to get a crisp scenic view of the landmark!
            skyMarkerWasLow = true;
            skyMarkerTimer = Math.max(skyMarkerTimer, 5.0);
            propsRef.current.onSkyHighlight?.({
              id: passingLandmark.id,
              name: passingLandmark.name,
              subtitle: passingLandmark.subtitle,
              category: passingLandmark.category,
              lowViewTip: passingLandmark.lowViewTip,
              aglM: Math.round(aglNow),
              isLowView: true,
              expiresAtMs: Date.now() + 5500,
            });
          }
        }

        if (skyMarkerTimer > 0) {
          skyMarkerTimer -= dt;
          skyRing.rotation.z = elapsed * 1.2;
          skyDiamond.rotation.y = elapsed * 2.0;
          skyMarkerMat.color.setHex(skyMarkerWasLow ? 0x38bdf8 : 0xfacc15);
          skyBeamMat.color.setHex(skyMarkerWasLow ? 0x38bdf8 : 0xfde047);
          const fade = Math.min(1, skyMarkerTimer / 1.4);
          skyMarkerMat.opacity = 0.75 * fade;
          skyBeamMat.opacity = 0.15 * fade;
          if (skyMarkerTimer <= 0) {
            skyMarkerGroup.visible = false;
            activeSkyLandmarkId = null;
          }
        }

        // Push Telemetry (~15Hz)
        if (elapsed - flight.lastTelemetryPush > 0.065) {
          flight.lastTelemetryPush = elapsed;

          for (const lm of LANDMARKS) {
            if (!prog.landmarksDiscovered.includes(lm.id)) {
              const dl = Math.hypot(aircraftRoot.position.x - lm.x, aircraftRoot.position.z - lm.z);
              if (dl < lm.discoveryRadius) {
                propsRef.current.onLandmarkDiscovered(lm.id);
              }
            }
          }

          let nearNpcId: string | null = null;
          let nearNpcDist = Infinity;
          for (const npc of NPC_CHARACTERS) {
            const dn = Math.hypot(aircraftRoot.position.x - npc.x, aircraftRoot.position.z - npc.z);
            if (dn < nearNpcDist) {
              nearNpcDist = dn;
              nearNpcId = npc.id;
            }
          }

          const targetObj =
            scenario && !scenario.resolved
              ? { label: scenario.title, x: scenario.x, z: scenario.z }
              : customDest
                ? { label: customDest.label, x: customDest.x, z: customDest.z }
                : nextWp
                  ? { label: nextWp.label, x: nextWp.x, z: nextWp.z }
                  : null;

          let targetDist: number | null = null;
          let targetBearing: number | null = null;
          if (targetObj) {
            const dx = targetObj.x - aircraftRoot.position.x;
            const dz = targetObj.z - aircraftRoot.position.z;
            targetDist = Math.round(Math.hypot(dx, dz));
            targetBearing = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
          }

          let customDist: number | null = null;
          let customBearing: number | null = null;
          if (customDest) {
            const dx = customDest.x - aircraftRoot.position.x;
            const dz = customDest.z - aircraftRoot.position.z;
            customDist = Math.round(Math.hypot(dx, dz));
            customBearing = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
          }

          const headingDeg = ((-flight.yaw * 180) / Math.PI + 360) % 360;
          const airspeedKts = Math.round(flight.speed * 1.94384);
          const agl = Math.max(0, aircraftRoot.position.y - groundY);
          const windSpeedKts = Math.round(Math.hypot(windX, windZ) * 1.94384);
          const windDirDeg = Math.round(((Math.atan2(windX, -windZ) * 180) / Math.PI + 360) % 360);
          const atHome =
            Math.hypot(aircraftRoot.position.x - KENYAN_AIRPORTS[1].x, aircraftRoot.position.z - KENYAN_AIRPORTS[1].z) < 120;

          const nearestApBearingDeg = Math.round(
            ((Math.atan2(nearestAp.x - aircraftRoot.position.x, -(nearestAp.z - aircraftRoot.position.z)) * 180) /
              Math.PI +
              360) %
              360
          );

          audioEngine.updateFlightAudio(effectiveThrottle, airspeedKts, flight.grounded, boosting, stumbling);

          const gps = worldToKenyaLatLng(aircraftRoot.position.x, aircraftRoot.position.z);

          const nearbyCrowdPerson = flight.grounded
            ? world.getNearestCrowdPerson(aircraftRoot.position.x, aircraftRoot.position.z, 48)
            : null;

          propsRef.current.onTelemetry({
            airspeedKts,
            altitudeM: climate.mslAltitudeM,
            aglM: Math.round(agl),
            sinkRateMs: Number(flight.sinkRateMs.toFixed(1)),
            headingDeg: Math.round(headingDeg),
            pitchDeg: Math.round((flight.pitch * 180) / Math.PI),
            rollDeg: Math.round((flight.roll * 180) / Math.PI),
            throttle: flight.throttle,
            flaps: flight.flaps,
            hull: Math.round(flight.hull),
            fuel: Math.round(flight.fuel),
            boostEnergy: Math.round(flight.boostEnergy),
            engineTemp: Math.round(flight.engineTemp),
            windSpeedKts,
            windDirDeg,
            ambientTempC: climate.ambientTempC,
            airDensityPct: climate.airDensityPct,
            climateZone: climate.climateZone,
            biomeId: curBiome.id,
            biomeName: curBiome.name,
            grounded: flight.grounded,
            stalling,
            crashed: flight.crashed,
            crashReason: flight.crashReason,
            posX: aircraftRoot.position.x,
            posZ: aircraftRoot.position.z,
            gpsLat: gps.lat,
            gpsLng: gps.lng,
            activeWeatherLabel,
            renderScalePct: Math.round(adaptiveScale * 100),
            atHome,
            atAirportId: (onAnyRunway ?? onRefuelApron)?.id ?? null,
            nearestAirportId: nearestAp.id,
            nearestAirportDist: Math.round(nearestApDist),
            nearestAirportBearingDeg: nearestApBearingDeg,
            isRefueling: flight.isRefueling,
            fuelLeak: flight.fuelLeak,
            nearbyNpcId: nearNpcDist < 115 ? nearNpcId : null,
            nearbyNpcDistance: Math.round(nearNpcDist),
            nearbyCrowdPerson,
            activeTargetLabel: targetObj?.label ?? null,
            activeTargetDist: targetDist,
            activeTargetBearingDeg: targetBearing,
            customTargetLabel: customDest?.label ?? null,
            customTargetDist: customDist,
            customTargetBearingDeg: customBearing,
            autopilotPhase: flight.autopilotPhase,
            autopilotTargetLabel: apTarget ? apTarget.label : null,
            onFoot: false,
            distToAircraftM: 0,
            aiTraffic,
          });
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      if (aircraftRigRef.current) {
        aircraftRigRef.current.dispose();
        aircraftRigRef.current = null;
      }
      if (walkingRigRef.current) {
        walkingRigRef.current.dispose();
        walkingRigRef.current = null;
      }
      world.dispose();
      wpRingMat.dispose();
      wpPillarMat.dispose();
      cdMat.dispose();
      cdPillarMat.dispose();
      scMat.dispose();
      skyMarkerMat.dispose();
      skyBeamMat.dispose();
      scanPulseMat.dispose();
      shockwaveMesh.geometry.dispose();
      shockwaveMat.dispose();
      flashSphere.geometry.dispose();
      flashMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      smokeGeo.dispose();
      smokePool.forEach((p) => p.mat.dispose());
      sparkGeo.dispose();
      sparkMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [audioEngine, touchInputRef, actionHandleRef]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <div ref={mountRef} className="h-full w-full" />
      {contextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center">
          <h2 className="font-display text-2xl font-bold text-white">Graphics Context Interrupted</h2>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            WebGL lost focus on this device. Restoring aircraft telemetry and Kenyan terrain automatically.
          </p>
        </div>
      )}
    </div>
  );
};
