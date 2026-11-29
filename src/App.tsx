import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CloudSun,
  Compass,
  Eye,
  Footprints,
  Fuel,
  Gamepad2,
  Home,
  Map,
  Menu,
  MessageSquare,
  Music,
  Navigation,
  Pause,
  Plane,
  PlaneLanding,
  Play,
  RotateCcw,
  Settings,
  SkipForward,
  Smile,
  Sparkles,
  UserCheck,
  Wind,
  X,
} from 'lucide-react';
import { CreditsGuideModal } from './components/CreditsGuideModal';
import { FlightRadar } from './components/FlightRadar';
import { GameActionHandle, GameCanvas } from './components/GameCanvas';
import { HangarModal, HangarTab } from './components/HangarModal';
import { HomeBaseModal } from './components/HomeBaseModal';
import { KenyaMapModal } from './components/KenyaMapModal';
import { MusicRadioModal } from './components/MusicRadioModal';
import { NpcInteractionModal, NpcInteractionTarget } from './components/NpcInteractionModal';
import { OnboardingModal } from './components/OnboardingModal';
import { PlaceInfoModal } from './components/PlaceInfoModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAStatusUI';
import { QuestNpcDrawer } from './components/QuestNpcDrawer';
import { RpgUpgradeModal } from './components/RpgUpgradeModal';
import { HudDensity, SettingsModal } from './components/SettingsModal';
import { TeenActivitiesModal } from './components/TeenActivitiesModal';
import { TouchControls } from './components/TouchControls';
import { DEFAULT_CUSTOM_PLAYLIST, MUSIC_TRACKS, SkyAudioEngine } from './game/audioEngine';
import { pickPilotJoke, PilotJokeContext } from './game/pilotHumor';
import {
  createStarterQuests,
  generateDynamicQuest,
  generateUnexpectedScenario,
  getPilotRank,
  KENYA_MISSIONS_CATALOG,
  KENYAN_AIRPORTS,
  LANDMARKS,
  loadSavedState,
  NPC_CHARACTERS,
  saveGameState,
  xpForNextLevel,
} from './game/questSystem';
import {
  AircraftConfig,
  AutopilotTarget,
  CameraMode,
  ControlScheme,
  CrowdPersonHandle,
  CrowdSpeechEvent,
  CustomDestination,
  DynamicScenario,
  FlightCaptureEntry,
  FlightInputState,
  FlightMode,
  GraphicsQuality,
  MusicPlayMode,
  MusicSequenceMode,
  MusicSettings,
  MusicStationId,
  PilotConfig,
  PilotJokeEvent,
  PilotProgress,
  PlayerProfile,
  Quest,
  SkyHighlightEvent,
  TelemetryState,
  TimeOfDay,
  UpgradeKey,
  WeatherMode,
} from './game/types';
import { buildContextualCrowdSpeech, CrowdVoiceEngine } from './game/voiceEngine';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warn';
}

export default function App() {
  const initialSave = useMemo(() => loadSavedState(), []);

  const [aircraftConfig, setAircraftConfig] = useState<AircraftConfig>(initialSave.aircraft);
  const [pilotConfig, setPilotConfig] = useState<PilotConfig>(initialSave.pilot);
  const [progress, setProgress] = useState<PilotProgress>(initialSave.progress);
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(initialSave.playerProfile);

  const [quests, setQuests] = useState<Quest[]>(() => createStarterQuests());
  const [flightMode, setFlightMode] = useState<FlightMode>('free');
  const [activeQuestId, setActiveQuestId] = useState<string | null>(() => createStarterQuests()[0]?.id ?? null);
  const [activeScenario, setActiveScenario] = useState<DynamicScenario | null>(null);

  const [controlScheme, setControlScheme] = useState<ControlScheme>(() => {
    const hasTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    return hasTouch ? 'joystick' : 'keyboard';
  });
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [weatherMode, setWeatherMode] = useState<WeatherMode>(() => {
    try {
      const raw = localStorage.getItem('nairobi_sky_weather_v1') as WeatherMode | null;
      return raw && ['auto', 'clear', 'squall', 'windshear', 'thermal', 'mist'].includes(raw) ? raw : 'auto';
    } catch {
      return 'auto';
    }
  });
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => {
    try {
      const raw = localStorage.getItem('nairobi_sky_gfx_v1') as GraphicsQuality | null;
      if (raw && ['low', 'balanced', 'high'].includes(raw)) return raw;
      const isBudget =
        /Android/i.test(navigator.userAgent) &&
        typeof navigator.hardwareConcurrency === 'number' &&
        navigator.hardwareConcurrency <= 4;
      return isBudget ? 'low' : 'balanced';
    } catch {
      return 'balanced';
    }
  });
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [hangarOpen, setHangarOpen] = useState(false);
  const [hangarInitialTab, setHangarInitialTab] = useState<HangarTab>('fleet');
  const [homeOpen, setHomeOpen] = useState(false);
  const [questDrawerOpen, setQuestDrawerOpen] = useState(false);
  const [questDrawerTab, setQuestDrawerTab] = useState<'quests' | 'npcs' | 'airports' | 'landmarks' | 'counties'>('quests');
  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);
  const [upgradesOpen, setUpgradesOpen] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creditsGuideOpen, setCreditsGuideOpen] = useState(false);
  const [learnMorePlaceId, setLearnMorePlaceId] = useState<string | null>(null);
  const [npcInteractTarget, setNpcInteractTarget] = useState<NpcInteractionTarget | null>(null);
  const [activitiesOpen, setActivitiesOpen] = useState(false);
  const [gamePaused, setGamePaused] = useState(false);
  const [hudDensity, setHudDensity] = useState<HudDensity>('standard');
  const [autoLevelAssist, setAutoLevelAssist] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('nairobi_sky_autolevel_v1');
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  });
  const [impactFlash, setImpactFlash] = useState(false);

  const [customDestination, setCustomDestination] = useState<CustomDestination | null>(null);
  const [autopilotTarget, setAutopilotTarget] = useState<AutopilotTarget | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [pilotAudioEnabled, setPilotAudioEnabled] = useState(true);
  const [jokesEnabled, setJokesEnabled] = useState(true);
  const [pilotJoke, setPilotJoke] = useState<PilotJokeEvent | null>(null);
  const [crowdSpeech, setCrowdSpeech] = useState<CrowdSpeechEvent | null>(null);
  const [skyHighlight, setSkyHighlight] = useState<SkyHighlightEvent | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicSettings, setMusicSettings] = useState<MusicSettings>(() => {
    const defaults: MusicSettings = {
      station: 'ada_cheta',
      playMode: 'always',
      sequenceMode: 'sequential',
      customPlaylist: [...DEFAULT_CUSTOM_PLAYLIST],
      autoCycle: true,
      volume: 0.42,
    };
    try {
      const raw = localStorage.getItem('nairobi_sky_music_v2');
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<MusicSettings>;
      const validStation =
        parsed.station && MUSIC_TRACKS.some((t) => t.id === parsed.station)
          ? parsed.station
          : defaults.station;
      const validCustom = Array.isArray(parsed.customPlaylist)
        ? parsed.customPlaylist.filter((id) => MUSIC_TRACKS.some((t) => t.id === id && t.id !== 'off'))
        : defaults.customPlaylist;
      return {
        station: validStation,
        playMode: parsed.playMode === 'flight_only' ? 'flight_only' : 'always',
        sequenceMode:
          parsed.sequenceMode === 'repeat_one' || parsed.sequenceMode === 'custom_list'
            ? parsed.sequenceMode
            : 'sequential',
        customPlaylist: validCustom.length > 0 ? validCustom : defaults.customPlaylist,
        autoCycle: parsed.autoCycle ?? true,
        volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : defaults.volume,
      };
    } catch {
      return defaults;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [telemetry, setTelemetry] = useState<TelemetryState>({
    airspeedKts: 0,
    altitudeM: 1675,
    aglM: 0,
    sinkRateMs: 0,
    headingDeg: 90,
    pitchDeg: 0,
    rollDeg: 0,
    throttle: 0,
    flaps: false,
    hull: 100,
    fuel: 100,
    boostEnergy: 100,
    engineTemp: 34,
    windSpeedKts: 5,
    windDirDeg: 120,
    ambientTempC: 23,
    airDensityPct: 84,
    climateZone: 'Nairobi Highland Plateau',
    biomeId: 'nairobi_hub',
    biomeName: 'Nairobi CBD & Uhuru Park',
    grounded: true,
    stalling: false,
    crashed: false,
    crashReason: null,
    posX: KENYAN_AIRPORTS[0].x - KENYAN_AIRPORTS[0].length * 0.28,
    posZ: KENYAN_AIRPORTS[0].z,
    gpsLat: -1.3217,
    gpsLng: 36.8148,
    activeWeatherLabel: 'Fair Kenyan Skies',
    renderScalePct: 100,
    atHome: false,
    atAirportId: 'hknw',
    nearestAirportId: 'hknw',
    nearestAirportDist: 10,
    nearestAirportBearingDeg: 90,
    isRefueling: false,
    fuelLeak: false,
    nearbyNpcId: null,
    nearbyNpcDistance: 999,
    activeTargetLabel: null,
    activeTargetDist: null,
    activeTargetBearingDeg: null,
    customTargetLabel: null,
    customTargetDist: null,
    customTargetBearingDeg: null,
    autopilotPhase: 'off',
    autopilotTargetLabel: null,
    onFoot: false,
    distToAircraftM: 0,
    aiTraffic: [],
  });

  const audioEngine = useMemo(() => new SkyAudioEngine(), []);
  const voiceEngine = useMemo(() => new CrowdVoiceEngine(), []);
  const touchInputRef = useRef<FlightInputState>({
    pitch: 0,
    roll: 0,
    yaw: 0,
    throttleDelta: 0,
    boost: false,
    brake: false,
  });
  const actionHandleRef = useRef<GameActionHandle | null>(null);
  const scenarioCounterRef = useRef(0);
  const questCounterRef = useRef(1);
  const speechSeedRef = useRef(0);
  const jokeSeedRef = useRef(0);
  const speechTimeoutRef = useRef<number | null>(null);
  const jokeTimeoutRef = useRef<number | null>(null);
  const skyHighlightTimeoutRef = useRef<number | null>(null);
  const lowViewBonusRef = useRef<Set<string>>(new Set());
  const lastProgressSampleRef = useRef<{ timeMs: number; x: number; z: number } | null>(null);
  const prevGroundedRef = useRef(true);
  const prevOnFootRef = useRef(false);
  const lowFuelJokedRef = useRef(false);
  const lastJokeAtRef = useRef(0);
  const telemetryRef = useRef(telemetry);
  telemetryRef.current = telemetry;

  useEffect(() => {
    saveGameState({ aircraft: aircraftConfig, pilot: pilotConfig, progress, playerProfile });
  }, [aircraftConfig, pilotConfig, progress, playerProfile]);

  useEffect(() => {
    try {
      localStorage.setItem('nairobi_sky_autolevel_v1', String(autoLevelAssist));
    } catch {
      // Ignore storage errors
    }
  }, [autoLevelAssist]);

  useEffect(() => {
    try {
      localStorage.setItem('nairobi_sky_music_v2', JSON.stringify(musicSettings));
    } catch {
      // Ignore storage errors
    }
  }, [musicSettings]);

  useEffect(() => {
    try {
      localStorage.setItem('nairobi_sky_weather_v1', weatherMode);
    } catch {
      // Ignore storage errors
    }
  }, [weatherMode]);

  useEffect(() => {
    try {
      localStorage.setItem('nairobi_sky_gfx_v1', graphicsQuality);
    } catch {
      // Ignore storage errors
    }
  }, [graphicsQuality]);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    audioEngine.setStation(musicSettings.station);
    audioEngine.setPlayMode(musicSettings.playMode);
    audioEngine.setSequenceMode(musicSettings.sequenceMode);
    audioEngine.setCustomPlaylist(musicSettings.customPlaylist);
    audioEngine.setMusicVolume(musicSettings.volume);
    // Sync initial music settings once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioEngine]);

  useEffect(() => {
    audioEngine.setOnStationAutoChanged((nextStation) => {
      setMusicSettings((prev) => ({ ...prev, station: nextStation }));
    });
    voiceEngine.setOnSpeakingChange((speaking) => {
      audioEngine.setSpeechDucking(speaking, 4500);
    });
    return () => {
      audioEngine.setOnStationAutoChanged(null);
      voiceEngine.setOnSpeakingChange(null);
      audioEngine.dispose();
      voiceEngine.stop();
      if (speechTimeoutRef.current !== null) {
        window.clearTimeout(speechTimeoutRef.current);
      }
      if (jokeTimeoutRef.current !== null) {
        window.clearTimeout(jokeTimeoutRef.current);
      }
      if (skyHighlightTimeoutRef.current !== null) {
        window.clearTimeout(skyHighlightTimeoutRef.current);
      }
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
    };
  }, [audioEngine, voiceEngine]);

  const toastTimeoutRef = useRef<number | null>(null);

  const pushToast = useCallback((text: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts([{ id, text, tone }]);
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2400);
  }, []);

  const awardProgress = useCallback(
    (xpGain: number, creditGain: number, label: string) => {
      setProgress((prev) => {
        const chaiMult = prev.chaiBuffUntilMs > Date.now() ? 1.15 : 1;
        const finalXp = Math.round(xpGain * chaiMult);
        let xp = prev.xp + finalXp;
        let level = prev.level;
        let leveledUp = false;
        while (xp >= xpForNextLevel(level)) {
          xp -= xpForNextLevel(level);
          level += 1;
          leveledUp = true;
        }
        if (leveledUp) {
          pushToast(`Promoted to ${getPilotRank(level)} (Lv ${level})`, 'success');
        } else {
          pushToast(`${label} · +${finalXp} XP · +${creditGain} CR`, 'success');
        }
        return {
          ...prev,
          xp,
          level,
          credits: prev.credits + creditGain,
        };
      });
    },
    [pushToast]
  );

  const appendCapture = useCallback(
    (log: FlightCaptureEntry[], entry: Omit<FlightCaptureEntry, 'timestampMs'>): FlightCaptureEntry[] => {
      if (log.some((e) => e.id === entry.id)) return log;
      return [{ ...entry, timestampMs: Date.now() }, ...log].slice(0, 30);
    },
    []
  );

  // Periodic unexpected scenario generator (~48s intervals during active flight)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (hangarOpen || upgradesOpen || questDrawerOpen || homeOpen || mapOpen || settingsOpen || creditsGuideOpen || gamePaused || telemetry.crashed) return;
      setActiveScenario((curr) => {
        if (curr && !curr.resolved) return curr;
        scenarioCounterRef.current += 1;
        const next = generateUnexpectedScenario(
          telemetry.posX,
          telemetry.posZ,
          scenarioCounterRef.current
        );
        audioEngine.playAlertChirp();
        return next;
      });
    }, 48000);
    return () => window.clearInterval(timer);
  }, [hangarOpen, upgradesOpen, questDrawerOpen, homeOpen, mapOpen, settingsOpen, creditsGuideOpen, gamePaused, telemetry.crashed, telemetry.posX, telemetry.posZ, audioEngine]);

  useEffect(() => {
    if (!activeScenario || activeScenario.resolved || hangarOpen || upgradesOpen || homeOpen || gamePaused) return;
    const interval = window.setInterval(() => {
      setActiveScenario((curr) => {
        if (!curr || curr.resolved) return curr;
        if (curr.remainingSec <= 1) {
          if (
            curr.type === 'nairobi_squall' ||
            curr.type === 'engine_heat' ||
            curr.type === 'rift_windshear'
          ) {
            awardProgress(curr.rewardXp, curr.rewardCredits, `${curr.title} Survived`);
          } else {
            pushToast(`Event expired: ${curr.title}`, 'warn');
          }
          return null;
        }
        return { ...curr, remainingSec: curr.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeScenario, hangarOpen, upgradesOpen, homeOpen, gamePaused, awardProgress, pushToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyC') {
        setCameraMode((prev) =>
          prev === 'chase' ? 'cinematic' : prev === 'cinematic' ? 'cockpit' : 'chase'
        );
      } else if (e.code === 'KeyH') {
        setHudDensity((prev) => (prev === 'standard' ? 'clean' : 'standard'));
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        setGamePaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleTouchInput = useCallback(
    (partial: Partial<FlightInputState>) => {
      audioEngine.init();
      touchInputRef.current = { ...touchInputRef.current, ...partial };
    },
    [audioEngine]
  );

  const activeQuest = useMemo(
    () => quests.find((q) => q.id === activeQuestId) ?? null,
    [quests, activeQuestId]
  );

  const triggerPilotJoke = useCallback(
    (
      eventType: PilotJokeContext['eventType'],
      force = false,
      landmarkName?: string,
      questOverride?: Quest | null
    ) => {
      if (!jokesEnabled && !force) return;
      const now = Date.now();
      if (!force && now - lastJokeAtRef.current < 8500) return;
      lastJokeAtRef.current = now;
      jokeSeedRef.current += 1;
      const picked = pickPilotJoke(
        {
          eventType,
          telemetry: telemetryRef.current,
          flightMode,
          activeQuest: questOverride !== undefined ? questOverride : activeQuest,
          weatherMode,
          landmarkName,
          playerProfile,
        },
        jokeSeedRef.current
      );
      setPilotJoke({ id: jokeSeedRef.current, line: picked.line, tag: picked.tag });
      if (pilotAudioEnabled && !muted) {
        audioEngine.playPilotMicChime(picked.mood);
        voiceEngine.speakPilotComment(picked.line, picked.mood, jokeSeedRef.current, force);
      }
      if (jokeTimeoutRef.current !== null) {
        window.clearTimeout(jokeTimeoutRef.current);
      }
      jokeTimeoutRef.current = window.setTimeout(() => {
        setPilotJoke(null);
      }, 5800);
    },
    [
      jokesEnabled,
      flightMode,
      activeQuest,
      weatherMode,
      playerProfile,
      pilotAudioEnabled,
      muted,
      audioEngine,
      voiceEngine,
    ]
  );

  // Welcome zero-throttle joke shortly after loading parked on Wilson tarmac, plus periodic 26s banter
  useEffect(() => {
    if (!playerProfile.onboarded) return;
    const bootTimer = window.setTimeout(() => {
      triggerPilotJoke('periodic', true);
    }, 2200);
    const banterInterval = window.setInterval(() => {
      if (
        hangarOpen ||
        upgradesOpen ||
        questDrawerOpen ||
        homeOpen ||
        mapOpen ||
        settingsOpen ||
        creditsGuideOpen ||
        Boolean(npcInteractTarget) ||
        activitiesOpen ||
        gamePaused ||
        telemetryRef.current.crashed
      ) {
        return;
      }
      triggerPilotJoke('periodic');
    }, 26000);
    return () => {
      window.clearTimeout(bootTimer);
      window.clearInterval(banterInterval);
    };
  }, [
    playerProfile.onboarded,
    triggerPilotJoke,
    hangarOpen,
    upgradesOpen,
    questDrawerOpen,
    homeOpen,
    mapOpen,
    settingsOpen,
    creditsGuideOpen,
    npcInteractTarget,
    activitiesOpen,
    gamePaused,
  ]);

  const handleWaypointReached = useCallback(
    (questId: string, waypointId: string) => {
      audioEngine.playRingChime();
      setQuests((prev) => {
        let completedQuest: Quest | null = null;
        const nextList = prev.map((q) => {
          if (q.id !== questId) return q;
          const updatedWps = q.waypoints.map((w) =>
            w.id === waypointId ? { ...w, completed: true } : w
          );
          const allDone = updatedWps.every((w) => w.completed);
          const updatedQ = { ...q, waypoints: updatedWps };
          if (allDone) completedQuest = updatedQ;
          return updatedQ;
        });

        if (completedQuest) {
          const cq: Quest = completedQuest;
          audioEngine.playQuestComplete();
          setProgress((p) => {
            const nextDoneIds = p.completedMissionIds.includes(cq.id)
              ? p.completedMissionIds
              : [...p.completedMissionIds, cq.id];
            let nextLog = appendCapture(p.capturedLog, {
              id: `mission_${cq.id}`,
              title: `Mission: ${cq.title}`,
              detail: `Completed flight contract (+${cq.rewardXp} XP)`,
              category: 'mission',
            });
            if (nextDoneIds.length >= 10) {
              nextLog = appendCapture(nextLog, {
                id: 'milestone_10_missions',
                title: '10 Kenyan Contracts Cleared',
                detail: `Completed 10+ of ${KENYA_MISSIONS_CATALOG.length} national missions`,
                category: 'milestone',
              });
            }
            if (nextDoneIds.length >= 50) {
              nextLog = appendCapture(nextLog, {
                id: 'milestone_50_missions',
                title: '50 Missions · Chief Kenyan Aviator',
                detail: 'Cleared half the national aviation contracts!',
                category: 'milestone',
              });
            }
            if (nextDoneIds.length >= 100) {
              nextLog = appendCapture(nextLog, {
                id: 'milestone_100_missions',
                title: '100 Missions · Republic Sky Legend',
                detail: 'Completed 100+ Kenyan missions across all counties!',
                category: 'milestone',
              });
            }
            return {
              ...p,
              questsCompleted: p.questsCompleted + 1,
              completedMissionIds: nextDoneIds,
              capturedLog: nextLog,
            };
          });
          awardProgress(cq.rewardXp, cq.rewardCredits, `Mission Complete: ${cq.title}`);
          triggerPilotJoke('mission_complete', true, undefined, cq);
          questCounterRef.current += 1;
          const replacement = generateDynamicQuest(progress.level, questCounterRef.current);
          const filtered = nextList.filter((q) => q.id !== cq.id);
          const finalQuests = [...filtered, replacement];
          setActiveQuestId(finalQuests[0]?.id ?? null);
          return finalQuests;
        }

        pushToast('Checkpoint Cleared!', 'info');
        return nextList;
      });
    },
    [appendCapture, audioEngine, awardProgress, progress.level, pushToast, triggerPilotJoke]
  );

  const handleScenarioResolved = useCallback(
    (scenarioId: string, success: boolean) => {
      setActiveScenario((curr) => {
        if (!curr || curr.id !== scenarioId || curr.resolved) return curr;
        if (success) {
          audioEngine.playQuestComplete();
          const mult = progress.perks.thermalMastery ? 1.3 : 1;
          awardProgress(
            Math.round(curr.rewardXp * mult),
            Math.round(curr.rewardCredits * mult),
            curr.title
          );
        }
        return null;
      });
    },
    [audioEngine, awardProgress, progress.perks.thermalMastery]
  );

  const handleLandmarkDiscovered = useCallback(
    (landmarkId: string) => {
      const lm = LANDMARKS.find((l) => l.id === landmarkId);
      if (!lm) return;
      setProgress((prev) => {
        if (prev.landmarksDiscovered.includes(landmarkId)) return prev;
        audioEngine.playRingChime();
        return {
          ...prev,
          landmarksDiscovered: [...prev.landmarksDiscovered, landmarkId],
          capturedLog: appendCapture(prev.capturedLog, {
            id: `lm_${landmarkId}`,
            title: `Mapped ${lm.name}`,
            detail: lm.subtitle,
            category: 'discovery',
          }),
        };
      });
      awardProgress(75, 110, `Discovered: ${lm.name}`);
    },
    [appendCapture, audioEngine, awardProgress]
  );

  const handleAirportVisited = useCallback(
    (airportId: string) => {
      const ap = KENYAN_AIRPORTS.find((a) => a.id === airportId);
      if (!ap) return;
      setProgress((prev) => {
        if (prev.airportsVisited.includes(airportId)) return prev;
        audioEngine.playRingChime();
        awardProgress(95, 150, `Airfield Stamped: ${ap.icao} (${ap.shortName})`);
        return {
          ...prev,
          airportsVisited: [...prev.airportsVisited, airportId],
          capturedLog: appendCapture(prev.capturedLog, {
            id: `ap_${airportId}`,
            title: `Stamped ${ap.icao} · ${ap.shortName}`,
            detail: `${ap.region} (${ap.surface} strip)`,
            category: 'landing',
          }),
        };
      });
    },
    [appendCapture, audioEngine, awardProgress]
  );

  const handleSmoothLanding = useCallback(
    (airportId: string) => {
      const ap = KENYAN_AIRPORTS.find((a) => a.id === airportId);
      audioEngine.playRingChime();
      setProgress((prev) => {
        const nextSmooth = prev.smoothLandings + 1;
        let nextLog = appendCapture(prev.capturedLog, {
          id: `touchdown_${airportId}`,
          title: `Butter Touchdown · ${ap?.shortName ?? 'Runway'}`,
          detail: 'Smooth flare & vertical sink rate (<2.8 m/s)',
          category: 'landing',
        });
        if (nextSmooth >= 3) {
          nextLog = appendCapture(nextLog, {
            id: 'milestone_3_landings',
            title: 'Precision Touchdown Ace',
            detail: 'Recorded 3+ smooth Kenyan runway landings',
            category: 'milestone',
          });
        }
        return {
          ...prev,
          smoothLandings: nextSmooth,
          capturedLog: nextLog,
        };
      });
      awardProgress(85, 130, `Butter Touchdown at ${ap?.shortName ?? 'Runway'}!`);
    },
    [appendCapture, audioEngine, awardProgress]
  );

  const handleCrash = useCallback(
    (reason: string) => {
      pushToast(`AIRFRAME DOWN · ${reason}`, 'warn');
    },
    [pushToast]
  );

  const handleEatChaiMeal = () => {
    audioEngine.init();
    audioEngine.playQuestComplete();
    setProgress((prev) => ({
      ...prev,
      stamina: 100,
      homeMealsEaten: prev.homeMealsEaten + 1,
      chaiBuffUntilMs: Date.now() + 180000,
    }));
    pushToast('Chai & Nyama Choma Served! +15% XP Buff Active (3m)', 'success');
  };

  const handleUpgradeStat = (key: UpgradeKey, cost: number) => {
    audioEngine.init();
    audioEngine.playUiClick();
    setProgress((prev) => {
      if (prev.credits < cost || prev.upgrades[key] >= 5) return prev;
      return {
        ...prev,
        credits: prev.credits - cost,
        upgrades: { ...prev.upgrades, [key]: prev.upgrades[key] + 1 },
      };
    });
  };

  const handleUnlockPerk = (perk: keyof PilotProgress['perks'], cost: number) => {
    audioEngine.init();
    audioEngine.playQuestComplete();
    setProgress((prev) => {
      if (prev.credits < cost || prev.perks[perk]) return prev;
      return {
        ...prev,
        credits: prev.credits - cost,
        perks: { ...prev.perks, [perk]: true },
      };
    });
  };

  const cycleCamera = () => {
    audioEngine.init();
    audioEngine.playUiClick();
    setCameraMode((prev) =>
      prev === 'chase' ? 'cinematic' : prev === 'cinematic' ? 'cockpit' : 'chase'
    );
  };

  const toggleMute = () => {
    audioEngine.init();
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
    voiceEngine.setMuted(next);
  };

  const toggleVoices = () => {
    audioEngine.init();
    audioEngine.playUiClick();
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceEngine.setEnabled(next);
  };

  const togglePilotAudio = () => {
    audioEngine.init();
    audioEngine.playUiClick();
    const next = !pilotAudioEnabled;
    setPilotAudioEnabled(next);
    voiceEngine.setPilotAudioEnabled(next);
  };

  const handleCrowdSpeak = useCallback(
    (person: CrowdPersonHandle, collisionAlert: boolean, stormActive: boolean) => {
      speechSeedRef.current += 1;
      const ev = buildContextualCrowdSpeech(
        person,
        telemetryRef.current,
        timeOfDay,
        stormActive,
        collisionAlert,
        speechSeedRef.current,
        aircraftConfig.vehicleModel,
        playerProfile
      );
      setCrowdSpeech(ev);
      if (speechTimeoutRef.current !== null) {
        window.clearTimeout(speechTimeoutRef.current);
      }
      speechTimeoutRef.current = window.setTimeout(() => {
        setCrowdSpeech(null);
      }, 2800);
      audioEngine.setSpeechDucking(true, 2900);
      voiceEngine.speak(ev.line, ev.tone, speechSeedRef.current);
    },
    [audioEngine, timeOfDay, voiceEngine, aircraftConfig.vehicleModel, playerProfile]
  );

  const handleCustomDestinationReached = useCallback(
    (dest: CustomDestination) => {
      audioEngine.playRingChime();
      awardProgress(60, 90, `Arrived at ${dest.label}`);
      setCustomDestination(null);
    },
    [audioEngine, awardProgress]
  );

  const handleSkyHighlight = useCallback(
    (ev: SkyHighlightEvent | null) => {
      if (skyHighlightTimeoutRef.current !== null) {
        window.clearTimeout(skyHighlightTimeoutRef.current);
        skyHighlightTimeoutRef.current = null;
      }
      setSkyHighlight(ev);
      if (ev) {
        const ms = Math.min(3600, Math.max(1200, ev.expiresAtMs - Date.now()));
        skyHighlightTimeoutRef.current = window.setTimeout(() => {
          setSkyHighlight(null);
        }, ms);
        if (ev.isLowView && !lowViewBonusRef.current.has(ev.id)) {
          lowViewBonusRef.current.add(ev.id);
          audioEngine.playRingChime();
          setProgress((prev) => {
            const nextPasses = prev.lowPassesCount + 1;
            let nextLog = appendCapture(prev.capturedLog, {
              id: `lowpass_${ev.id}`,
              title: `Scenic Pass: ${ev.name}`,
              detail: `Low-level flyby at ${ev.aglM}m AGL`,
              category: 'record',
            });
            if (nextPasses >= 5) {
              nextLog = appendCapture(nextLog, {
                id: 'milestone_5_lowpasses',
                title: 'Sightseeing Photographer',
                detail: 'Completed 5+ low scenic flybys across Kenya',
                category: 'milestone',
              });
            }
            return {
              ...prev,
              lowPassesCount: nextPasses,
              capturedLog: nextLog,
            };
          });
          awardProgress(25, 35, `Scenic View: ${ev.name}`);
        }
      }
    },
    [appendCapture, audioEngine, awardProgress]
  );

  const handleSelectStation = (station: MusicStationId) => {
    audioEngine.init();
    audioEngine.playUiClick();
    audioEngine.setStation(station);
    setMusicSettings((prev) => ({ ...prev, station }));
  };

  const handleSetPlayMode = (playMode: MusicPlayMode) => {
    audioEngine.init();
    audioEngine.playUiClick();
    audioEngine.setPlayMode(playMode);
    setMusicSettings((prev) => ({ ...prev, playMode }));
  };

  const handleSetSequenceMode = (sequenceMode: MusicSequenceMode) => {
    audioEngine.init();
    audioEngine.playUiClick();
    audioEngine.setSequenceMode(sequenceMode);
    setMusicSettings((prev) => ({
      ...prev,
      sequenceMode,
      autoCycle: sequenceMode !== 'repeat_one',
    }));
  };

  const handleToggleCustomTrack = (station: MusicStationId) => {
    audioEngine.init();
    audioEngine.playUiClick();
    setMusicSettings((prev) => {
      const exists = prev.customPlaylist.includes(station);
      const nextList = exists
        ? prev.customPlaylist.filter((id) => id !== station)
        : [...prev.customPlaylist, station];
      const safeList = nextList.length > 0 ? nextList : [station];
      audioEngine.setCustomPlaylist(safeList);
      return { ...prev, customPlaylist: safeList };
    });
  };

  const handleSetMusicVolume = (volume: number) => {
    audioEngine.init();
    audioEngine.setMusicVolume(volume);
    setMusicSettings((prev) => ({ ...prev, volume }));
  };

  const handlePrevTrack = () => {
    audioEngine.init();
    const prevTrack = audioEngine.prevTrack();
    setMusicSettings((prev) => ({ ...prev, station: prevTrack }));
  };

  const handleNextTrack = () => {
    audioEngine.init();
    const next = audioEngine.nextTrack();
    setMusicSettings((prev) => ({ ...prev, station: next }));
  };

  const handleStartAutopilotTour = useCallback(
    (target: AutopilotTarget) => {
      audioEngine.init();
      audioEngine.playRadioChirp();
      setAutopilotTarget(target);
      setCustomDestination({
        id: target.id,
        label: target.label,
        region: target.region,
        x: target.x,
        z: target.z,
      });
      pushToast(`Scenic Autopilot Tour: ${target.label}`, 'success');
    },
    [audioEngine, pushToast]
  );

  const handleStopAutopilot = useCallback(
    (reason?: string) => {
      setAutopilotTarget(null);
      pushToast(reason ? `Autopilot Off (${reason})` : 'Autopilot Disengaged', 'info');
    },
    [pushToast]
  );

  const handleSelectCatalogMission = useCallback(
    (mission: Quest) => {
      audioEngine.playUiClick();
      const freshQuest: Quest = {
        ...mission,
        waypoints: mission.waypoints.map((w) => ({ ...w, completed: false })),
      };
      setQuests((prev) => {
        const without = prev.filter((q) => q.id !== freshQuest.id);
        return [freshQuest, ...without].slice(0, 8);
      });
      setActiveQuestId(freshQuest.id);
      setFlightMode('mission');
      pushToast(`Mission Started: ${freshQuest.title}`, 'success');
      triggerPilotJoke('mission_start', true, undefined, freshQuest);
    },
    [audioEngine, pushToast, triggerPilotJoke]
  );

  const triggerImpactFlash = useCallback(() => {
    setImpactFlash(true);
    window.setTimeout(() => setImpactFlash(false), 320);
  }, []);

  const nearbyNpc = useMemo(
    () => NPC_CHARACTERS.find((n) => n.id === telemetry.nearbyNpcId) ?? null,
    [telemetry.nearbyNpcId]
  );

  const nearestAirport = useMemo(
    () => KENYAN_AIRPORTS.find((a) => a.id === telemetry.nearestAirportId) ?? KENYAN_AIRPORTS[0],
    [telemetry.nearestAirportId]
  );

  const anyModalOpen =
    !playerProfile.onboarded ||
    hangarOpen ||
    upgradesOpen ||
    questDrawerOpen ||
    homeOpen ||
    radioOpen ||
    mapOpen ||
    settingsOpen ||
    creditsGuideOpen ||
    Boolean(npcInteractTarget) ||
    activitiesOpen ||
    Boolean(learnMorePlaceId);
  const activeToast = toasts[toasts.length - 1] ?? null;

  const handleTelemetryUpdate = useCallback(
    (next: TelemetryState) => {
      setTelemetry(next);

      if (next.onFoot !== prevOnFootRef.current) {
        prevOnFootRef.current = next.onFoot;
        triggerPilotJoke(next.onFoot ? 'disembark' : 'board', true);
      } else if (next.grounded !== prevGroundedRef.current && !next.onFoot) {
        const wasGrounded = prevGroundedRef.current;
        prevGroundedRef.current = next.grounded;
        if (wasGrounded && !next.grounded) {
          triggerPilotJoke('takeoff', true);
        } else if (!wasGrounded && next.grounded) {
          triggerPilotJoke(next.sinkRateMs > 5.5 ? 'landing_hard' : 'landing_smooth', true);
        }
      }

      if (next.fuel <= 24 && !lowFuelJokedRef.current) {
        lowFuelJokedRef.current = true;
        triggerPilotJoke('low_fuel', true);
      } else if (next.fuel > 40) {
        lowFuelJokedRef.current = false;
      }

      if (anyModalOpen || gamePaused || next.crashed) {
        lastProgressSampleRef.current = null;
        return;
      }
      const now = Date.now();
      const prevSample = lastProgressSampleRef.current;
      if (!prevSample) {
        lastProgressSampleRef.current = { timeMs: now, x: next.posX, z: next.posZ };
        return;
      }
      if (now - prevSample.timeMs < 2000) return;

      const dtSec = Math.min(4, (now - prevSample.timeMs) / 1000);
      const stepUnits = Math.hypot(next.posX - prevSample.x, next.posZ - prevSample.z);
      const stepKm = !next.grounded && !next.onFoot && stepUnits < 420 ? stepUnits / 100 : 0;
      lastProgressSampleRef.current = { timeMs: now, x: next.posX, z: next.posZ };

      setProgress((prev) => {
        const nextFlightTime = prev.flightTimeSec + (next.grounded || next.onFoot ? 0 : dtSec);
        const nextDist = prev.distanceFlownKm + stepKm;
        const nextMaxSpd = Math.max(prev.maxSpeedKts, next.onFoot ? 0 : next.airspeedKts);
        const nextMaxAlt = Math.max(prev.maxAltitudeM, next.altitudeM);
        const newBiome = next.biomeId && !prev.biomesVisited.includes(next.biomeId);
        const nextBiomes = newBiome
          ? [...prev.biomesVisited, next.biomeId]
          : prev.biomesVisited;

        let nextLog = prev.capturedLog;
        if (newBiome) {
          nextLog = appendCapture(nextLog, {
            id: `biome_${next.biomeId}`,
            title: `Entered ${next.biomeName}`,
            detail: next.climateZone,
            category: 'discovery',
          });
        }
        if (nextMaxSpd >= 150) {
          nextLog = appendCapture(nextLog, {
            id: 'record_speed_150',
            title: 'High-Speed Dash (150+ KT)',
            detail: `Reached ${nextMaxSpd} KT airspeed over Kenya`,
            category: 'record',
          });
        }
        if (nextMaxAlt >= 2500) {
          nextLog = appendCapture(nextLog, {
            id: 'record_alt_2500',
            title: 'Highland Eagle (2,500m+ MSL)',
            detail: `Climbed to ${nextMaxAlt}m above sea level`,
            category: 'record',
          });
        }
        if (nextDist >= 10) {
          nextLog = appendCapture(nextLog, {
            id: 'milestone_dist_10',
            title: '10 km Cross-Country Wings',
            detail: 'Logged 10 km of active Kenyan flight',
            category: 'milestone',
          });
        }
        if (nextDist >= 25) {
          nextLog = appendCapture(nextLog, {
            id: 'milestone_dist_25',
            title: '25 km Rift Navigator',
            detail: 'Logged 25 km across Kenyan airways',
            category: 'milestone',
          });
        }
        if (nextDist >= 50) {
          nextLog = appendCapture(nextLog, {
            id: 'milestone_dist_50',
            title: '50 km Republic Aviator',
            detail: 'Logged 50 km across the Republic of Kenya',
            category: 'milestone',
          });
        }

        if (
          nextFlightTime === prev.flightTimeSec &&
          nextDist === prev.distanceFlownKm &&
          nextMaxSpd === prev.maxSpeedKts &&
          nextMaxAlt === prev.maxAltitudeM &&
          !newBiome &&
          nextLog === prev.capturedLog
        ) {
          return prev;
        }

        return {
          ...prev,
          flightTimeSec: nextFlightTime,
          distanceFlownKm: nextDist,
          maxSpeedKts: nextMaxSpd,
          maxAltitudeM: nextMaxAlt,
          biomesVisited: nextBiomes,
          capturedLog: nextLog,
        };
      });
    },
    [anyModalOpen, gamePaused, appendCapture]
  );

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-slate-950 text-slate-100"
      onPointerDown={() => {
        audioEngine.init();
        voiceEngine.unlock();
      }}
    >
      {/* Subtle Red Impact Flash Overlay on Real Collisions */}
      {impactFlash && (
        <div className="pointer-events-none fixed inset-0 z-40 border-[10px] border-rose-500/75 bg-rose-600/20 transition-opacity" />
      )}

      {/* Google Maps Client-Side Quota Banner (Case A) */}
      {mapsQuotaExceeded && (
        <div className="pointer-events-auto fixed inset-x-0 top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/40 bg-amber-950/95 px-4 py-2 text-xs text-amber-100 shadow-lg">
          <span>
            This app has exceeded its Google Maps Platform API quota. See{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-300 underline hover:text-white"
            >
              Google Maps Platform Quota Limits
            </a>{' '}
            for details (Radar view remains active).
          </span>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            className="rounded-lg bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/35"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Full-Viewport 3D WebGL Flight Scene */}
      <GameCanvas
        aircraftConfig={aircraftConfig}
        pilotConfig={pilotConfig}
        progress={progress}
        cameraMode={cameraMode}
        timeOfDay={timeOfDay}
        weatherMode={weatherMode}
        graphicsQuality={graphicsQuality}
        hangarOpen={hangarOpen}
        paused={anyModalOpen || gamePaused}
        activeQuest={flightMode === 'mission' ? activeQuest : null}
        activeScenario={activeScenario}
        customDestination={customDestination}
        autopilotTarget={autopilotTarget}
        autoLevelAssist={autoLevelAssist}
        touchInputRef={touchInputRef}
        actionHandleRef={actionHandleRef}
        audioEngine={audioEngine}
        onTelemetry={handleTelemetryUpdate}
        onWaypointReached={handleWaypointReached}
        onScenarioResolved={handleScenarioResolved}
        onLandmarkDiscovered={handleLandmarkDiscovered}
        onAirportVisited={handleAirportVisited}
        onSmoothLanding={handleSmoothLanding}
        onCustomDestinationReached={handleCustomDestinationReached}
        onAutopilotCancelled={handleStopAutopilot}
        onCrowdSpeak={handleCrowdSpeak}
        onSkyHighlight={handleSkyHighlight}
        onCrash={handleCrash}
        onImpactFlash={triggerImpactFlash}
        onNotify={pushToast}
      />

      {/* COMPACT IN-FLIGHT HEADER (MAX VIEWPORT FOR ANDROID) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-2 pt-1.5 sm:px-4 sm:pt-2.5">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/12 bg-slate-950/68 px-2 py-1 shadow-md backdrop-blur-sm">
          <img
            src="/assets/aistudio/IMG_20251225_111021_0f06488c.jpg"
            alt="Captain Nickson avatar"
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-lg border border-amber-400/50 object-cover"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-display text-[11px] font-bold tracking-wide text-white whitespace-nowrap">
              <span>{playerProfile.onboarded ? playerProfile.callsign : 'Nairobi Skybound'}</span>
              <OfflineIndicator />
            </div>
            <div className="flex items-center gap-1 text-[10px] text-slate-300 whitespace-nowrap">
              <span className="font-semibold text-amber-300">Lv {progress.level}</span>
              <span>·</span>
              <span className="font-mono-tabular text-sky-300">{progress.credits} CR</span>
            </div>
          </div>
        </div>

        {/* Single-line Flight Nav, Autopilot & Inline Event Chip */}
        {!hangarOpen && hudDensity !== 'clean' && (
          <div className="hidden md:flex flex-col items-center gap-1">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-slate-950/68 px-3 py-1 text-[11px] font-semibold text-white shadow-md backdrop-blur-sm">
              {autopilotTarget ? (
                <div className="pointer-events-auto flex items-center gap-2 text-cyan-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {telemetry.autopilotPhase === 'orbiting' ? 'AP Orbit' : 'AP'}: {autopilotTarget.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStopAutopilot()}
                    className="flex h-5 w-5 items-center justify-center rounded bg-slate-800 text-slate-200 hover:bg-rose-500 hover:text-white"
                    title="Disengage Autopilot"
                    aria-label="Disengage Autopilot"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : telemetry.customTargetLabel && telemetry.customTargetDist !== null ? (
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  className="pointer-events-auto flex items-center gap-1 text-emerald-300 hover:text-emerald-200"
                >
                  <Navigation className="h-3 w-3" />
                  <span>{telemetry.customTargetLabel}</span>
                  <span className="font-mono-tabular">{telemetry.customTargetDist}m</span>
                </button>
              ) : telemetry.activeTargetLabel ? (
                <span className="flex items-center gap-1">
                  <Compass className="h-3 w-3 text-sky-400" />
                  <span>{telemetry.activeTargetLabel}</span>
                  <span className="font-mono-tabular text-sky-300">{telemetry.activeTargetDist}m</span>
                </span>
              ) : (
                <span className="text-emerald-300">
                  {nearestAirport.icao} · {telemetry.nearestAirportDist}m
                </span>
              )}
              <span className="text-slate-500">·</span>
              <span className="text-[10px] font-medium text-slate-300">{telemetry.biomeName}</span>
              {activeScenario && !activeScenario.resolved && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="flex items-center gap-1 text-[10px] font-bold text-orange-300">
                    <AlertTriangle className="h-3 w-3" />
                    <span>{activeScenario.title}</span>
                    <span className="font-mono-tabular">{activeScenario.remainingSec}s</span>
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Compact Right Controls + Radar */}
        <div className="pointer-events-auto flex items-start gap-1.5">
          <div className="flex items-center gap-1 rounded-xl border border-white/12 bg-slate-950/68 p-1 shadow-md backdrop-blur-sm">
            <button
              type="button"
              onClick={() => {
                audioEngine.init();
                audioEngine.playUiClick();
                const nextMode: FlightMode = flightMode === 'free' ? 'mission' : 'free';
                setFlightMode(nextMode);
                pushToast(
                  nextMode === 'free'
                    ? 'Free Flight Mode · No forced gates'
                    : `Mission Mode · ${activeQuest?.title ?? 'Select a contract'}`,
                  'info'
                );
              }}
              className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold transition-colors ${
                flightMode === 'mission'
                  ? 'bg-sky-500/25 text-sky-200 hover:bg-sky-500/35'
                  : 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/35'
              }`}
              title="Toggle Free Flight vs Mission Mode"
              aria-label="Toggle Free Flight or Mission Mode"
            >
              <Compass className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">{flightMode === 'free' ? 'Free' : 'Mission'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.init();
                audioEngine.playUiClick();
                setMapOpen((v) => !v);
              }}
              className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                customDestination
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-slate-200 hover:bg-slate-800'
              }`}
              title="Open 47-County Kenya Atlas"
              aria-label="Open Kenya Atlas"
            >
              <Map className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden lg:inline whitespace-nowrap">Atlas</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.init();
                audioEngine.playUiClick();
                setSettingsOpen(true);
              }}
              className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                settingsOpen ? 'bg-amber-500 text-slate-950' : 'text-slate-200 hover:bg-slate-800'
              }`}
              title="Settings, Weather & Sound"
              aria-label="Open Settings"
            >
              <Settings className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden lg:inline whitespace-nowrap">Settings</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.init();
                audioEngine.playUiClick();
                setGamePaused((v) => !v);
              }}
              className={`flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition-colors ${
                gamePaused ? 'bg-amber-500 text-slate-950' : 'bg-sky-500/20 text-sky-200 hover:bg-sky-500/35'
              }`}
              title={gamePaused ? 'Resume Flight (P)' : 'Menu & Pause (P)'}
              aria-label={gamePaused ? 'Resume Flight' : 'Open Flight Menu'}
            >
              {gamePaused ? <Play className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
              <span>{gamePaused ? 'Resume' : 'Menu'}</span>
            </button>
          </div>

          {!hangarOpen && hudDensity !== 'clean' && (
            <div className="hidden sm:block">
              <FlightRadar
                posX={telemetry.posX}
                posZ={telemetry.posZ}
                headingDeg={telemetry.headingDeg}
                activeQuest={flightMode === 'mission' ? activeQuest : null}
                activeScenario={activeScenario}
                customDestination={customDestination}
                aiTraffic={telemetry.aiTraffic}
                onOpenMap={() => {
                  audioEngine.playUiClick();
                  setMapOpen(true);
                }}
              />
            </div>
          )}
        </div>
      </header>

      {/* SINGLE NON-INTERFERING TOP EDGE TICKER (NEVER STACKS OR BLOCKS SKY) */}
      {!anyModalOpen && !telemetry.crashed && hudDensity !== 'clean' && (
        <div className="pointer-events-none fixed inset-x-0 top-12 z-20 flex justify-center px-3">
          {activeToast ? (
            <div
              className={`max-w-md truncate rounded-xl border px-3 py-1 text-[11px] font-semibold shadow-md ${
                activeToast.tone === 'success'
                  ? 'border-emerald-400/45 bg-slate-950/78 text-emerald-300'
                  : activeToast.tone === 'warn'
                    ? 'border-orange-400/45 bg-slate-950/78 text-orange-300'
                    : 'border-white/15 bg-slate-950/78 text-slate-100'
              }`}
            >
              {activeToast.text}
            </div>
          ) : crowdSpeech ? (
            <div
              className={`flex max-w-md items-center gap-2 rounded-xl border px-3 py-1 text-[11px] shadow-md ${
                crowdSpeech.tone === 'warn'
                  ? 'border-rose-400/50 bg-slate-950/82 text-rose-100'
                  : 'border-emerald-400/40 bg-slate-950/78 text-emerald-50'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span className="truncate">
                <strong className="text-white">{crowdSpeech.speaker}:</strong> “{crowdSpeech.line}”
              </span>
            </div>
          ) : skyHighlight ? (
            <div
              className={`pointer-events-auto flex max-w-lg items-center gap-2 rounded-xl border px-2.5 py-1 text-[11px] shadow-md ${
                skyHighlight.isLowView
                  ? 'border-cyan-400/50 bg-slate-950/82 text-cyan-100'
                  : 'border-amber-400/45 bg-slate-950/78 text-amber-100'
              }`}
            >
              <Eye
                className={`h-3.5 w-3.5 shrink-0 ${
                  skyHighlight.isLowView ? 'text-cyan-300' : 'text-amber-300'
                }`}
              />
              <span className="truncate">
                <strong className="text-white">{skyHighlight.name}</strong> · {skyHighlight.aglM}m AGL
              </span>
              <button
                type="button"
                onClick={() => setLearnMorePlaceId(skyHighlight.id)}
                className="flex shrink-0 items-center gap-1 rounded-md bg-sky-500/25 px-2 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-500 hover:text-slate-950"
              >
                <BookOpen className="h-3 w-3" />
                <span>Info</span>
              </button>
            </div>
          ) : pilotJoke ? (
            <div className="pointer-events-auto flex max-w-xl items-center gap-2 rounded-xl border border-amber-400/40 bg-slate-950/82 px-3 py-1 text-[11px] text-amber-50 shadow-md">
              <Smile className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="line-clamp-2 leading-snug">
                <strong className="text-amber-300">{pilotJoke.tag}:</strong> “{pilotJoke.line}”
              </span>
              <button
                type="button"
                onClick={() => setPilotJoke(null)}
                className="shrink-0 rounded p-0.5 text-slate-400 hover:text-white"
                aria-label="Dismiss Pilot Quip"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : null}
        </div>
      )}

      {/* ULTRA-COMPACT TELEMETRY STRIP (KEEPS ANDROID VIEWPORT WIDE OPEN) */}
      {!hangarOpen && (
        <div className="pointer-events-none fixed left-2 top-13 z-20 flex flex-col gap-1.5 sm:left-4 sm:top-14">
          {hudDensity !== 'clean' && (
            <div className="w-28 rounded-xl border border-white/10 bg-slate-950/52 px-2 py-1.5 text-[10px] shadow backdrop-blur-xs">
              <div className="flex items-baseline justify-between">
                <span className="text-[9px] text-slate-400">{telemetry.onFoot ? 'WALK' : 'SPD'}</span>
                <span className="font-mono-tabular text-xs font-bold text-white">
                  {telemetry.airspeedKts} <span className="text-[9px] font-normal text-slate-400">KT</span>
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[9px] text-slate-400">{telemetry.onFoot ? 'PLANE' : 'AGL'}</span>
                <span className="font-mono-tabular text-[11px] font-bold text-sky-300">
                  {telemetry.onFoot ? `${telemetry.distToAircraftM}m` : `${telemetry.aglM}m`}{' '}
                  <span className="text-[9px] font-normal text-slate-400">/ {telemetry.altitudeM}</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-[9px] text-slate-400">
                <span className="flex items-center gap-0.5">
                  <Wind className="h-2.5 w-2.5 text-sky-400" />
                  {telemetry.windSpeedKts}k
                </span>
                <span className="font-mono-tabular text-emerald-300">
                  {Math.abs(telemetry.gpsLat).toFixed(1)}°,{Math.abs(telemetry.gpsLng).toFixed(1)}°
                </span>
              </div>

              <div className="mt-1 space-y-1">
                <div>
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span>HULL</span>
                    <span className={`font-mono-tabular ${telemetry.hull < 40 ? 'text-rose-400' : 'text-emerald-300'}`}>
                      {telemetry.hull}%
                    </span>
                  </div>
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-slate-800/80">
                    <div
                      className={`h-full ${telemetry.hull < 40 ? 'bg-rose-500' : 'bg-emerald-400'}`}
                      style={{ width: `${telemetry.hull}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span>{telemetry.isRefueling ? 'REFUEL' : 'FUEL'}</span>
                    <span
                      className={`font-mono-tabular ${
                        telemetry.isRefueling
                          ? 'text-emerald-300'
                          : telemetry.fuel < 25
                            ? 'text-orange-400'
                            : 'text-sky-300'
                      }`}
                    >
                      {telemetry.fuel}%
                    </span>
                  </div>
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-slate-800/80">
                    <div
                      className={`h-full ${
                        telemetry.isRefueling
                          ? 'bg-emerald-400'
                          : telemetry.fuel < 25
                            ? 'bg-orange-500'
                            : 'bg-sky-400'
                      }`}
                      style={{ width: `${telemetry.fuel}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span>BOOST</span>
                    <span className="font-mono-tabular text-amber-300">{telemetry.boostEnergy}%</span>
                  </div>
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-slate-800/80">
                    <div className="h-full bg-amber-400" style={{ width: `${telemetry.boostEnergy}%` }} />
                  </div>
                </div>
              </div>

              {(telemetry.flaps || telemetry.stalling || telemetry.fuelLeak) && (
                <div className="mt-1 flex items-center justify-between gap-1 text-[9px] font-bold">
                  {telemetry.flaps && <span className="text-emerald-300">FLAPS</span>}
                  {telemetry.fuelLeak && <span className="text-amber-300">LEAK</span>}
                  {telemetry.stalling && <span className="text-rose-400">STALL</span>}
                </div>
              )}
            </div>
          )}

          {/* CLEAR REFUELING DIRECTION CARD WHEN FUEL IS LOW OR LEAKING */}
          {(telemetry.fuel <= 28 || telemetry.fuelLeak) && !telemetry.isRefueling && (
            <div className="pointer-events-auto w-38 rounded-xl border border-amber-400/45 bg-slate-950/88 p-2 text-[10px] shadow-xl">
              <div className="flex items-center gap-1 font-bold text-amber-300">
                <Fuel className="h-3 w-3 shrink-0" />
                <span>{telemetry.fuel <= 1 ? 'Avgas Empty' : 'Refuel Strip'}</span>
              </div>
              <div className="mt-0.5 truncate font-semibold text-white">
                {nearestAirport.shortName} ({nearestAirport.icao})
              </div>
              <div className="font-mono-tabular text-[10px] text-sky-300">
                HDG {telemetry.nearestAirportBearingDeg}° · {telemetry.nearestAirportDist}m
              </div>
              <div className="mt-1.5 flex flex-col gap-1">
                {customDestination?.id !== `ap_${nearestAirport.id}` && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.init();
                      audioEngine.playUiClick();
                      setCustomDestination({
                        id: `ap_${nearestAirport.id}`,
                        label: `${nearestAirport.shortName} (${nearestAirport.icao})`,
                        region: nearestAirport.region,
                        x: nearestAirport.x,
                        z: nearestAirport.z,
                      });
                      pushToast(`GPS pinned to ${nearestAirport.shortName} Avgas Bay`, 'info');
                    }}
                    className="flex min-h-[28px] items-center justify-center gap-1 rounded-lg bg-amber-500 px-2 text-[10px] font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Navigation className="h-3 w-3" />
                    <span>Pin Strip</span>
                  </button>
                )}
                {telemetry.fuel <= 1 && telemetry.grounded && !telemetry.atAirportId && (
                  <button
                    type="button"
                    onClick={() => actionHandleRef.current?.emergencyRefuel()}
                    className="flex min-h-[28px] items-center justify-center gap-1 rounded-lg bg-emerald-500 px-2 text-[10px] font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <Fuel className="h-3 w-3" />
                    <span>Mobile Bowzer</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* UNIFIED FLIGHT MENU & PAUSE HUB (ALL SEPARATED SCREENS WITHOUT CROWDING FLYING VIEW) */}
      {gamePaused && !anyModalOpen && !telemetry.crashed && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/76 p-3 sm:p-4">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-400/35 bg-slate-950/95 p-4 text-center shadow-2xl sm:p-5">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Pause className="h-5 w-5" />
            </div>
            <h2 className="mt-2 font-display text-lg font-bold text-white">
              Flight Menu · {playerProfile.name || 'Captain'} ({playerProfile.callsign})
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {playerProfile.homeCounty} · {telemetry.biomeName} · {telemetry.fuel}% Avgas
            </p>

            {/* Continuous Background Radio Mini-Bar */}
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-slate-900/75 px-3 py-2 text-left">
              <div className="min-w-0">
                <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  Background Music Playing
                </div>
                <div className="truncate text-[11px] font-semibold text-white">
                  {MUSIC_TRACKS.find((t) => t.id === musicSettings.station)?.name ?? 'Radio Off'}
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setRadioOpen(true);
                  }}
                  className="flex h-8 items-center gap-1 rounded-lg bg-slate-800 px-2 text-[10px] font-bold text-slate-200 hover:bg-slate-700"
                >
                  <Music className="h-3 w-3 text-amber-300" />
                  <span>Playlist</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNextTrack()}
                  className="flex h-8 items-center gap-1 rounded-lg bg-amber-500/20 px-2 text-[10px] font-bold text-amber-200 hover:bg-amber-500 hover:text-slate-950"
                >
                  <span>Next</span>
                  <SkipForward className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Weather Toggle Row */}
            <div className="mt-2.5 text-left">
              <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <CloudSun className="h-3 w-3 text-sky-300" />
                <span>Weather Conditions Toggle</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'auto', label: 'Dynamic' },
                    { id: 'clear', label: 'Clear' },
                    { id: 'squall', label: 'Squall' },
                    { id: 'windshear', label: 'Shear' },
                    { id: 'thermal', label: 'Thermal' },
                    { id: 'mist', label: 'Mist' },
                  ] as Array<{ id: WeatherMode; label: string }>
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick();
                      setWeatherMode(w.id);
                    }}
                    className={`min-h-[30px] rounded-lg text-[10px] font-semibold ${
                      weatherMode === w.id
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setGamePaused(false);
                }}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <Play className="h-4 w-4" />
                <span>Resume Flight (P)</span>
              </button>

              {/* Separated Screens Grid */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setHangarInitialTab('fleet');
                    setHangarOpen(true);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Plane className="h-3.5 w-3.5 text-amber-300" />
                  <span>Fleet &amp; Hangar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setMapOpen(true);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Map className="h-3.5 w-3.5 text-emerald-400" />
                  <span>47-County Atlas</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setQuestDrawerTab('counties');
                    setQuestDrawerOpen(true);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Compass className="h-3.5 w-3.5 text-sky-300" />
                  <span>Missions &amp; Sites</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setUpgradesOpen(true);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Award className="h-3.5 w-3.5 text-amber-400" />
                  <span>RPG Upgrades</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setHomeOpen(true);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Home className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Karen Home</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setActivitiesOpen(true);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                >
                  <Gamepad2 className="h-3.5 w-3.5 text-amber-300" />
                  <span>254 Squad Games</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setSettingsOpen(true);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <UserCheck className="h-3.5 w-3.5 text-amber-300" />
                  <span>Settings &amp; ID</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setGamePaused(false);
                    setCreditsGuideOpen(true);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 px-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <BookOpen className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Guide &amp; Credits</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    actionHandleRef.current?.resetToRunway();
                    setGamePaused(false);
                  }}
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 px-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-sky-300" />
                  <span>Reset Wilson</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setFlightMode((m) => (m === 'free' ? 'mission' : 'free'));
                  }}
                  className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold ${
                    flightMode === 'mission'
                      ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                      : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>{flightMode === 'free' ? 'Mode: Free Flight' : 'Mode: Mission'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setJokesEnabled((v) => !v);
                  }}
                  className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold ${
                    jokesEnabled
                      ? 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-slate-900 text-slate-400'
                  }`}
                >
                  <Smile className="h-3.5 w-3.5" />
                  <span>{jokesEnabled ? 'Pilot Quips: On' : 'Pilot Quips: Off'}</span>
                </button>
                {telemetry.grounded && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick();
                      setGamePaused(false);
                      actionHandleRef.current?.toggleWalkMode();
                    }}
                    className="col-span-2 flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/20 px-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500 hover:text-slate-950"
                  >
                    <Footprints className="h-3.5 w-3.5" />
                    <span>{telemetry.onFoot ? 'Board Aircraft' : 'Disembark & Walk Around (X)'}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center justify-center pt-1">
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CRASH RECOVERY MODAL */}
      {telemetry.crashed && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/45 bg-slate-950 p-6 text-center shadow-2xl">
            <AlertTriangle className="mx-auto h-10 w-10 text-rose-400" />
            <h2 className="mt-3 font-display text-xl font-bold text-white">
              Airframe Impact · Emergency Tow
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              {telemetry.crashReason ?? 'Structural damage exceeded safe flight limits.'}
            </p>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => actionHandleRef.current?.warpToAirport(nearestAirport.id)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <PlaneLanding className="h-4 w-4" />
                <span>Tow to {nearestAirport.shortName}</span>
              </button>
              <button
                type="button"
                onClick={() => actionHandleRef.current?.warpToAirport('home')}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Home className="h-4 w-4 text-amber-300" />
                <span>Recover to Home Strip</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOUCH / TILT / JOYSTICK CONTROLS OVERLAY */}
      {!anyModalOpen && !gamePaused && !telemetry.crashed && (
        <TouchControls
          scheme={controlScheme}
          throttle={telemetry.throttle}
          boostEnergy={telemetry.boostEnergy}
          flaps={telemetry.flaps}
          atHome={telemetry.atHome}
          grounded={telemetry.grounded}
          onFoot={telemetry.onFoot}
          distToAircraftM={telemetry.distToAircraftM}
          airspeedKts={telemetry.airspeedKts}
          hasNearbyNpc={Boolean(nearbyNpc || telemetry.nearbyCrowdPerson)}
          nearbyLabel={nearbyNpc?.name ?? telemetry.nearbyCrowdPerson?.label ?? null}
          pitchDeg={telemetry.pitchDeg}
          rollDeg={telemetry.rollDeg}
          hudClean={hudDensity === 'clean'}
          autopilotPhase={telemetry.autopilotPhase}
          autopilotTargetLabel={telemetry.autopilotTargetLabel}
          onStopAutopilot={() => handleStopAutopilot()}
          onQuickTakeoff={() => actionHandleRef.current?.quickTakeoff()}
          onToggleWalk={() => actionHandleRef.current?.toggleWalkMode()}
          onJumpWalk={() => actionHandleRef.current?.jumpOnFoot()}
          onQuickJoke={() => {
            audioEngine.init();
            voiceEngine.unlock();
            triggerPilotJoke('manual', true);
          }}
          onOpenActivities={() => {
            audioEngine.init();
            audioEngine.playUiClick();
            setActivitiesOpen(true);
          }}
          onInputChange={handleTouchInput}
          onSetThrottle={(v) => actionHandleRef.current?.setThrottle(v)}
          onToggleFlaps={() => actionHandleRef.current?.toggleFlaps()}
          onScan={() => actionHandleRef.current?.triggerScan()}
          onDrop={() => actionHandleRef.current?.triggerDrop()}
          onCycleCamera={cycleCamera}
          onHailNpc={() => {
            audioEngine.init();
            voiceEngine.unlock();
            audioEngine.playRadioChirp();
            if (nearbyNpc) {
              setNpcInteractTarget({ kind: 'named', npc: nearbyNpc });
            } else if (telemetry.nearbyCrowdPerson) {
              setNpcInteractTarget({ kind: 'crowd', person: telemetry.nearbyCrowdPerson });
            }
          }}
          onOpenHome={() => {
            audioEngine.playUiClick();
            setHomeOpen(true);
          }}
        />
      )}

      {/* Persistent bottom dock removed for unobstructed Android cockpit visibility; all screens open via Menu or top header */}

      {/* DEDICATED SETTINGS, CONTROLS, AUDIO & HANGAR HUB MODAL */}
      {settingsOpen && (
        <SettingsModal
          playerProfile={playerProfile}
          controlScheme={controlScheme}
          cameraMode={cameraMode}
          timeOfDay={timeOfDay}
          weatherMode={weatherMode}
          graphicsQuality={graphicsQuality}
          hudDensity={hudDensity}
          autoLevelAssist={autoLevelAssist}
          muted={muted}
          voiceEnabled={voiceEnabled}
          pilotAudioEnabled={pilotAudioEnabled}
          musicSettings={musicSettings}
          grounded={telemetry.grounded}
          onUpdateProfile={(next) => {
            audioEngine.init();
            audioEngine.playUiClick();
            setPlayerProfile(next);
            pushToast(`Identity Updated: ${next.name} (${next.callsign})`, 'success');
          }}
          onChangeControlScheme={(scheme) => {
            audioEngine.playUiClick();
            setControlScheme(scheme);
          }}
          onChangeCameraMode={(mode) => {
            audioEngine.playUiClick();
            setCameraMode(mode);
          }}
          onChangeTimeOfDay={(tod) => {
            audioEngine.playUiClick();
            setTimeOfDay(tod);
          }}
          onChangeWeatherMode={(w) => {
            audioEngine.playUiClick();
            setWeatherMode(w);
          }}
          onChangeGraphicsQuality={(q) => {
            audioEngine.playUiClick();
            setGraphicsQuality(q);
          }}
          onChangeHudDensity={(density) => {
            audioEngine.playUiClick();
            setHudDensity(density);
          }}
          onToggleAutoLevelAssist={() => {
            audioEngine.playUiClick();
            setAutoLevelAssist((v) => !v);
          }}
          onToggleMute={toggleMute}
          onToggleVoices={toggleVoices}
          onTogglePilotAudio={togglePilotAudio}
          onSetPlayMode={handleSetPlayMode}
          onSetSequenceMode={handleSetSequenceMode}
          onSetMusicVolume={handleSetMusicVolume}
          onNextTrack={handleNextTrack}
          onResetToRunway={() => actionHandleRef.current?.resetToRunway()}
          onOpenFleet={() => {
            setHangarInitialTab('fleet');
            setHangarOpen(true);
          }}
          onOpenHangar={() => {
            setHangarInitialTab('airframe');
            setHangarOpen(true);
          }}
          onOpenMusicScreen={() => setRadioOpen(true)}
          onOpenHome={() => setHomeOpen(true)}
          onOpenUpgrades={() => setUpgradesOpen(true)}
          onOpenAirports={() => {
            setQuestDrawerTab('landmarks');
            setQuestDrawerOpen(true);
          }}
          onOpenActivities={() => setActivitiesOpen(true)}
          onOpenCreditsGuide={() => setCreditsGuideOpen(true)}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* FLEET, HANGAR & PILOT CUSTOMIZER */}
      {hangarOpen && (
        <HangarModal
          aircraft={aircraftConfig}
          pilot={pilotConfig}
          initialTab={hangarInitialTab}
          onChangeAircraft={(next) => {
            audioEngine.playUiClick();
            setAircraftConfig(next);
          }}
          onChangePilot={(next) => {
            audioEngine.playUiClick();
            setPilotConfig(next);
          }}
          onClose={() => setHangarOpen(false)}
        />
      )}

      {/* KAREN HOMESTEAD & PILOT HOME BASE */}
      {homeOpen && (
        <HomeBaseModal
          progress={progress}
          telemetry={telemetry}
          timeOfDay={timeOfDay}
          onEatChaiMeal={handleEatChaiMeal}
          onSetTimeOfDay={(tod) => {
            audioEngine.playUiClick();
            setTimeOfDay(tod);
          }}
          onFreeService={() => {
            audioEngine.playQuestComplete();
            actionHandleRef.current?.repairAndRefuel(true);
          }}
          onLaunchFromHome={() => actionHandleRef.current?.warpToAirport('home')}
          onClose={() => setHomeOpen(false)}
        />
      )}

      {/* QUESTS, CHARACTERS, AIRPORTS & KENYA DRAWER */}
      {questDrawerOpen && (
        <QuestNpcDrawer
          quests={quests}
          activeQuestId={activeQuestId}
          flightMode={flightMode}
          progress={progress}
          playerProfile={playerProfile}
          telemetry={telemetry}
          aircraft={aircraftConfig}
          activeScenario={activeScenario}
          timeOfDay={timeOfDay}
          selectedNpcId={selectedNpcId}
          initialTab={questDrawerTab}
          onSetFlightMode={(mode) => {
            audioEngine.playUiClick();
            setFlightMode(mode);
            pushToast(
              mode === 'free' ? 'Free Flight Mode · No forced gates' : 'Mission Mode Activated',
              'info'
            );
          }}
          onSelectQuest={(qid) => {
            audioEngine.playUiClick();
            const q = quests.find((item) => item.id === qid) ?? null;
            setActiveQuestId(qid);
            setFlightMode('mission');
            if (q) triggerPilotJoke('mission_start', true, undefined, q);
          }}
          onSelectCatalogMission={handleSelectCatalogMission}
          onGenerateQuest={() => {
            audioEngine.playUiClick();
            questCounterRef.current += 1;
            const nq = generateDynamicQuest(progress.level, questCounterRef.current);
            setQuests((prev) => [nq, ...prev.slice(0, 6)]);
            setActiveQuestId(nq.id);
            setFlightMode('mission');
            pushToast(`New Mission: ${nq.title}`, 'info');
            triggerPilotJoke('mission_start', true, undefined, nq);
          }}
          onTriggerScenario={() => {
            scenarioCounterRef.current += 1;
            const sc = generateUnexpectedScenario(
              telemetry.posX,
              telemetry.posZ,
              scenarioCounterRef.current
            );
            audioEngine.playAlertChirp();
            setActiveScenario(sc);
          }}
          onDepartAirport={(airportId) => actionHandleRef.current?.warpToAirport(airportId)}
          onStartAutopilotTour={handleStartAutopilotTour}
          onLearnMore={(placeId) => setLearnMorePlaceId(placeId)}
          onInteractNpc={(npc) => {
            audioEngine.init();
            voiceEngine.unlock();
            audioEngine.playRadioChirp();
            setNpcInteractTarget({ kind: 'named', npc });
          }}
          onRequestService={() => actionHandleRef.current?.repairAndRefuel(false)}
          onWeatherBrief={(msg) => {
            audioEngine.playRadioChirp();
            pushToast(msg, 'info');
          }}
          onClose={() => setQuestDrawerOpen(false)}
        />
      )}

      {/* RPG PROGRESSION & UPGRADES MODAL */}
      {upgradesOpen && (
        <RpgUpgradeModal
          progress={progress}
          onUpgradeStat={handleUpgradeStat}
          onUnlockPerk={handleUnlockPerk}
          onClose={() => setUpgradesOpen(false)}
        />
      )}

      {/* DEDICATED MUSIC & PLAYLIST SCREEN */}
      {radioOpen && (
        <MusicRadioModal
          settings={musicSettings}
          grounded={telemetry.grounded}
          onSelectStation={handleSelectStation}
          onSetPlayMode={handleSetPlayMode}
          onSetSequenceMode={handleSetSequenceMode}
          onToggleCustomTrack={handleToggleCustomTrack}
          onSetVolume={handleSetMusicVolume}
          onPrevTrack={handlePrevTrack}
          onNextTrack={handleNextTrack}
          onClose={() => setRadioOpen(false)}
        />
      )}

      {/* FULL REPUBLIC OF KENYA MAP, CUSTOM PIN & AUTOPILOT TOURS */}
      {mapOpen && (
        <KenyaMapModal
          posX={telemetry.posX}
          posZ={telemetry.posZ}
          headingDeg={telemetry.headingDeg}
          customDestination={customDestination}
          autopilotTarget={autopilotTarget}
          activeQuest={flightMode === 'mission' ? activeQuest : null}
          aiTraffic={telemetry.aiTraffic}
          visitedAirports={progress.airportsVisited}
          onSetCustomDestination={(dest) => {
            audioEngine.playUiClick();
            setCustomDestination(dest);
            if (dest) {
              pushToast(`Destination Set: ${dest.label}`, 'success');
            } else {
              pushToast('Custom destination cleared', 'info');
            }
          }}
          onStartAutopilotTour={handleStartAutopilotTour}
          onStopAutopilot={() => handleStopAutopilot()}
          onDepartAirport={(airportId) => actionHandleRef.current?.warpToAirport(airportId)}
          onLearnMore={(placeId) => setLearnMorePlaceId(placeId)}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* EDUCATIONAL PLACE INFORMATION MODAL (COUNTIES / AIRFIELDS / LANDMARKS) */}
      <PlaceInfoModal
        placeId={learnMorePlaceId}
        onClose={() => setLearnMorePlaceId(null)}
        onPinDestination={(dest) => {
          audioEngine.playUiClick();
          setCustomDestination(dest);
          pushToast(`Destination Set: ${dest.label}`, 'success');
        }}
        onStartAutopilot={(target) => {
          setMapOpen(false);
          setQuestDrawerOpen(false);
          handleStartAutopilotTour(target);
        }}
        onStageAirport={(airportId) => {
          setMapOpen(false);
          setQuestDrawerOpen(false);
          actionHandleRef.current?.warpToAirport(airportId);
        }}
      />

      {/* FULL-SCREEN KENYAN USER GUIDE, TECHNICAL WRITEUPS & CREDITS */}
      {creditsGuideOpen && (
        <CreditsGuideModal
          initialTab="credits"
          onClose={() => setCreditsGuideOpen(false)}
        />
      )}

      {/* STARTUP PLAYER PROFILE ONBOARDING */}
      {!playerProfile.onboarded && (
        <OnboardingModal
          initialProfile={playerProfile}
          onComplete={(profile) => {
            audioEngine.init();
            voiceEngine.unlock();
            audioEngine.playQuestComplete();
            setPlayerProfile(profile);
            window.setTimeout(() => {
              triggerPilotJoke('welcome', true);
            }, 350);
          }}
        />
      )}

      {/* NPC INTERACTION: TALK, GREAT VIBES, WEIRD 254 MOMENTS & FIGHT/SPAR */}
      {npcInteractTarget && (
        <NpcInteractionModal
          target={npcInteractTarget}
          playerProfile={playerProfile}
          telemetry={telemetry}
          aircraft={aircraftConfig}
          progress={progress}
          activeScenario={activeScenario}
          timeOfDay={timeOfDay}
          onSpeakLine={(text, tone, seed) => {
            audioEngine.init();
            voiceEngine.unlock();
            audioEngine.setSpeechDucking(true, 4500);
            voiceEngine.speak(text, tone, seed, true);
          }}
          onPlaySparSfx={(kind) => {
            audioEngine.init();
            audioEngine.playSparHit(kind);
          }}
          onPlayClick={() => {
            audioEngine.init();
            audioEngine.playUiClick();
          }}
          onRewardOutcome={({ xp, credits, staminaDelta = 0, bondDelta = 0, kind, label }) => {
            setProgress((prev) => ({
              ...prev,
              stamina: Math.max(10, Math.min(100, prev.stamina + staminaDelta)),
              npcBondPoints: prev.npcBondPoints + bondDelta,
              fightsWon: prev.fightsWon + (kind === 'fight_win' ? 1 : 0),
              weirdEncounters: prev.weirdEncounters + (kind === 'weird' ? 1 : 0),
            }));
            awardProgress(xp, credits, label);
            if (kind === 'fight_win') {
              triggerPilotJoke('fight_win', true);
            } else if (kind === 'fight_loss') {
              triggerPilotJoke('fight_loss', true);
            } else if (kind === 'weird') {
              triggerPilotJoke('weird', true);
            }
          }}
          onTrackNpcMission={(npcId) => {
            const match = quests.find((q) => q.giverNpcId === npcId);
            if (match) {
              setActiveQuestId(match.id);
              setFlightMode('mission');
              pushToast(`Mission Tracked: ${match.title}`, 'success');
              triggerPilotJoke('mission_start', true, undefined, match);
            } else {
              setSelectedNpcId(npcId);
              setQuestDrawerTab('quests');
              setQuestDrawerOpen(true);
            }
          }}
          onClose={() => setNpcInteractTarget(null)}
        />
      )}

      {/* 254 TEEN FUN ACTIVITIES & HANGOUT MINI-GAMES */}
      {activitiesOpen && (
        <TeenActivitiesModal
          playerProfile={playerProfile}
          progress={progress}
          onPlayTap={(lane, hit) => {
            audioEngine.init();
            audioEngine.playArcadeTap(lane, hit);
          }}
          onPlayClick={() => {
            audioEngine.init();
            audioEngine.playUiClick();
          }}
          onCompleteActivity={(xp, credits, staminaDelta, label) => {
            setProgress((prev) => ({
              ...prev,
              activitiesCompleted: prev.activitiesCompleted + 1,
              stamina: Math.max(10, Math.min(100, prev.stamina + staminaDelta)),
            }));
            awardProgress(xp, credits, label);
            triggerPilotJoke('activity', false);
          }}
          onClose={() => setActivitiesOpen(false)}
        />
      )}
    </div>
  );
}
