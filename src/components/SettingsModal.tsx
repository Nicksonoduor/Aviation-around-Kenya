import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  CloudLightning,
  CloudRain,
  CloudSun,
  Compass,
  Cpu,
  Disc3,
  Eye,
  EyeOff,
  Gamepad2,
  Home,
  ListMusic,
  MessageSquare,
  Music,
  Plane,
  PlaneLanding,
  Repeat,
  Repeat1,
  RotateCcw,
  Settings,
  SkipForward,
  Sliders,
  Smartphone,
  Smile,
  Sun,
  UserCheck,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { MUSIC_TRACKS } from '../game/audioEngine';
import { KENYA_47_COUNTIES } from '../game/questSystem';
import { PWAInstallButton } from './PWAStatusUI';
import {
  CameraMode,
  ControlScheme,
  GraphicsQuality,
  MusicPlayMode,
  MusicSequenceMode,
  MusicSettings,
  PilotVibe,
  PlayerProfile,
  TimeOfDay,
  WeatherMode,
} from '../game/types';

export type HudDensity = 'standard' | 'clean';

interface SettingsModalProps {
  playerProfile: PlayerProfile;
  controlScheme: ControlScheme;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  weatherMode: WeatherMode;
  graphicsQuality: GraphicsQuality;
  hudDensity: HudDensity;
  autoLevelAssist: boolean;
  muted: boolean;
  voiceEnabled: boolean;
  pilotAudioEnabled: boolean;
  musicSettings: MusicSettings;
  grounded: boolean;
  onUpdateProfile: (next: PlayerProfile) => void;
  onChangeControlScheme: (scheme: ControlScheme) => void;
  onChangeCameraMode: (mode: CameraMode) => void;
  onChangeTimeOfDay: (tod: TimeOfDay) => void;
  onChangeWeatherMode: (weather: WeatherMode) => void;
  onChangeGraphicsQuality: (quality: GraphicsQuality) => void;
  onChangeHudDensity: (density: HudDensity) => void;
  onToggleAutoLevelAssist: () => void;
  onToggleMute: () => void;
  onToggleVoices: () => void;
  onTogglePilotAudio: () => void;
  onSetPlayMode: (mode: MusicPlayMode) => void;
  onSetSequenceMode: (mode: MusicSequenceMode) => void;
  onSetMusicVolume: (vol: number) => void;
  onNextTrack: () => void;
  onResetToRunway: () => void;
  onOpenFleet: () => void;
  onOpenHangar: () => void;
  onOpenMusicScreen: () => void;
  onOpenHome: () => void;
  onOpenUpgrades: () => void;
  onOpenAirports: () => void;
  onOpenActivities: () => void;
  onOpenCreditsGuide: () => void;
  onClose: () => void;
}

type SettingsTab = 'profile' | 'flight' | 'audio' | 'hangar';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  playerProfile,
  controlScheme,
  cameraMode,
  timeOfDay,
  weatherMode,
  graphicsQuality,
  hudDensity,
  autoLevelAssist,
  muted,
  voiceEnabled,
  pilotAudioEnabled,
  musicSettings,
  grounded,
  onUpdateProfile,
  onChangeControlScheme,
  onChangeCameraMode,
  onChangeTimeOfDay,
  onChangeWeatherMode,
  onChangeGraphicsQuality,
  onChangeHudDensity,
  onToggleAutoLevelAssist,
  onToggleMute,
  onToggleVoices,
  onTogglePilotAudio,
  onSetPlayMode,
  onSetSequenceMode,
  onSetMusicVolume,
  onNextTrack,
  onResetToRunway,
  onOpenFleet,
  onOpenHangar,
  onOpenMusicScreen,
  onOpenHome,
  onOpenUpgrades,
  onOpenAirports,
  onOpenActivities,
  onOpenCreditsGuide,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [draftName, setDraftName] = useState(playerProfile.name);
  const [draftCallsign, setDraftCallsign] = useState(playerProfile.callsign);
  const [draftCounty, setDraftCounty] = useState(playerProfile.homeCounty);
  const [draftVibe, setDraftVibe] = useState<PilotVibe>(playerProfile.favoriteVibe);
  const [profileSavedFlash, setProfileSavedFlash] = useState(false);

  const activeTrack =
    MUSIC_TRACKS.find((t) => t.id === musicSettings.station) ?? MUSIC_TRACKS[0];

  const controlOptions: Array<{ id: ControlScheme; label: string; desc: string }> = [
    { id: 'joystick', label: 'Virtual Joystick', desc: 'Thumb yoke & throttle slider' },
    { id: 'tilt', label: 'Gyro Tilt', desc: 'Android tilt pitch & roll' },
    { id: 'buttons', label: 'Tap Buttons', desc: 'Directional flight pad' },
    { id: 'keyboard', label: 'Keyboard', desc: 'WASD / Q-E / Space / B' },
  ];

  const cameraOptions: Array<{ id: CameraMode; label: string }> = [
    { id: 'chase', label: 'Chase Cam' },
    { id: 'cinematic', label: 'Cinematic' },
    { id: 'cockpit', label: 'Cockpit View' },
  ];

  const timeOptions: Array<{ id: TimeOfDay; label: string }> = [
    { id: 'dawn', label: 'Dawn' },
    { id: 'day', label: 'Midday' },
    { id: 'golden', label: 'Golden Hour' },
    { id: 'night', label: 'Night Sky' },
  ];

  const weatherOptions: Array<{ id: WeatherMode; label: string; desc: string }> = [
    { id: 'auto', label: 'Dynamic Kenya', desc: 'Follows regional weather & events' },
    { id: 'clear', label: 'Clear Skies', desc: 'Calm sunny cruising & high visibility' },
    { id: 'squall', label: 'Nairobi Squall', desc: 'Rain streaks, dark clouds & gusts' },
    { id: 'windshear', label: 'Rift Windshear', desc: 'Strong Rift Valley crosswinds' },
    { id: 'thermal', label: 'Thermal Lift', desc: 'Warm updrafts + faster boost charge' },
    { id: 'mist', label: 'Highland Mist', desc: 'Dense highland fog & cool air' },
  ];

  const qualityOptions: Array<{ id: GraphicsQuality; label: string; desc: string }> = [
    { id: 'low', label: 'Battery Saver', desc: 'Best for budget Android · No shadows' },
    { id: 'balanced', label: 'Balanced (Recommended)', desc: 'Auto-scales DPR for smooth FPS' },
    { id: 'high', label: 'Crisp High', desc: 'Full resolution & dynamic shadows' },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-white">
                Settings &amp; Flight Systems
              </h2>
              <p className="text-xs text-slate-400">
                Flight paused · Configure controls, HUD popups, music, and fleet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <span>Resume Flight</span>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-4 gap-1.5 border-b border-white/10 bg-slate-900/60 p-2">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'profile' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>Pilot ID</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('flight')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'flight' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>Controls</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('audio')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'audio' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Music className="h-4 w-4" />
            <span>Audio</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('hangar')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'hangar' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Plane className="h-4 w-4" />
            <span>World</span>
          </button>
        </div>

        {/* Body */}
        <div className="sky-scroll flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-slate-900/75 p-4">
                <h3 className="text-sm font-bold text-white">Your Kenyan Pilot Identity</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Used live across radio callouts, NPC greetings, and spoken Kenyan banter.
                </p>

                <div className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="settings-name-input" className="mb-1 block text-xs font-semibold text-slate-300">
                      Pilot Name
                    </label>
                    <input
                      id="settings-name-input"
                      type="text"
                      maxLength={24}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder="Your name"
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-callsign-input" className="mb-1 block text-xs font-semibold text-slate-300">
                      Callsign
                    </label>
                    <input
                      id="settings-callsign-input"
                      type="text"
                      maxLength={18}
                      value={draftCallsign}
                      onChange={(e) => setDraftCallsign(e.target.value)}
                      placeholder="Simba 254"
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-county-select" className="mb-1 block text-xs font-semibold text-slate-300">
                      Home County
                    </label>
                    <select
                      id="settings-county-select"
                      value={draftCounty}
                      onChange={(e) => setDraftCounty(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-sm text-white focus:border-emerald-400 focus:outline-none"
                    >
                      {KENYA_47_COUNTIES.map((ct) => (
                        <option key={ct.countyId} value={ct.countyName}>
                          {String(ct.countyNumber).padStart(2, '0')} · {ct.countyName} ({ct.capitalTown})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-slate-300">Squad Vibe</span>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'explorer', label: 'County Explorer' },
                          { id: 'stunt', label: 'Stunt Maverick' },
                          { id: 'hustler', label: '254 Hustler' },
                          { id: 'chiller', label: 'Coastal Chiller' },
                        ] as Array<{ id: PilotVibe; label: string }>
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setDraftVibe(v.id)}
                          className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold ${
                            draftVibe === v.id
                              ? 'border-sky-400 bg-sky-500/20 text-white'
                              : 'border-white/10 bg-slate-950 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateProfile({
                      name: draftName.trim() || 'Captain',
                      callsign: draftCallsign.trim() || 'Simba 254',
                      homeCounty: draftCounty,
                      favoriteVibe: draftVibe,
                      onboarded: true,
                    });
                    setProfileSavedFlash(true);
                    window.setTimeout(() => setProfileSavedFlash(false), 1800);
                  }}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-amber-500 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  {profileSavedFlash ? 'Profile Updated!' : 'Save Pilot Identity'}
                </button>
              </div>
            </div>
          )}

          {tab === 'flight' && (
            <>
              {/* Android Easy-Play Auto-Level Assist */}
              <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                      <Compass className="h-4 w-4 text-emerald-300" />
                      <span>Auto-Level Flight Assist (Android Friendly)</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Smoothly stabilizes wings &amp; centers pitch when you release the stick or tilt
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAutoLevelAssist}
                    className={`min-h-[42px] shrink-0 rounded-xl px-4 text-xs font-bold ${
                      autoLevelAssist
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-white/15 bg-slate-800 text-slate-300'
                    }`}
                  >
                    {autoLevelAssist ? 'On' : 'Off'}
                  </button>
                </div>
              </div>

              {/* HUD Popup Mode */}
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  In-Flight Screen &amp; Popups
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => onChangeHudDensity('clean')}
                    className={`flex min-h-[54px] items-start gap-3 rounded-xl border p-3.5 text-left ${
                      hudDensity === 'clean'
                        ? 'border-emerald-400 bg-emerald-500/15 text-white'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                    <div>
                      <div className="text-xs font-bold">Clean Flight HUD</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Hides chatter &amp; landmark popups for pure unobstructed flying
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeHudDensity('standard')}
                    className={`flex min-h-[54px] items-start gap-3 rounded-xl border p-3.5 text-left ${
                      hudDensity === 'standard'
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <Eye className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                    <div>
                      <div className="text-xs font-bold">Standard Edge Ticker</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Shows 1 brief single-line edge caption at a time without blocking sky
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Control Scheme */}
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Flight Control Input
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {controlOptions.map((opt) => {
                    const active = controlScheme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeControlScheme(opt.id)}
                        className={`flex min-h-[54px] items-center gap-2.5 rounded-xl border p-3 text-left ${
                          active
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {opt.id === 'tilt' ? (
                          <Smartphone className="h-4 w-4 shrink-0 text-amber-300" />
                        ) : (
                          <Gamepad2 className="h-4 w-4 shrink-0 text-sky-300" />
                        )}
                        <div>
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[11px] text-slate-400">{opt.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Camera Mode */}
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Camera View
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {cameraOptions.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onChangeCameraMode(cam.id)}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold ${
                        cameraMode === cam.id
                          ? 'border-sky-400 bg-sky-500/15 text-white'
                          : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>{cam.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Graphics Quality & Android FPS */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <Cpu className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Graphics Quality &amp; Adaptive Resolution</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {qualityOptions.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onChangeGraphicsQuality(q.id)}
                      className={`flex min-h-[54px] flex-col justify-center rounded-xl border p-3 text-left ${
                        graphicsQuality === q.id
                          ? 'border-emerald-400 bg-emerald-500/15 text-white'
                          : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold">{q.label}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400">{q.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Android App Install & Offline Cache */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-500/8 p-3.5">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-emerald-200">
                    Offline-Ready PWA &amp; Android APK Prep
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    47 Kenyan counties, 28 airfields, terrain &amp; music run offline. Only live Google Satellite tiles &amp; online OS TTS voices require internet.
                  </p>
                </div>
                <PWAInstallButton />
              </div>

              {/* Quick Recovery */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onResetToRunway();
                    onClose();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <RotateCcw className="h-4 w-4 text-amber-300" />
                  <span>Reset Aircraft to Wilson Airport (HKNW)</span>
                </button>
              </div>
            </>
          )}

          {tab === 'audio' && (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${
                    !muted
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  <span>{muted ? 'Muted' : 'Sound On'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleVoices}
                  className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${
                    voiceEnabled && !muted
                      ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                      : 'border-white/10 bg-slate-900/70 text-slate-400'
                  }`}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Crowd Voices: {voiceEnabled ? 'On' : 'Off'}</span>
                </button>
                <button
                  type="button"
                  onClick={onTogglePilotAudio}
                  className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${
                    pilotAudioEnabled && !muted
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-slate-900/70 text-slate-400'
                  }`}
                >
                  <Smile className="h-4 w-4" />
                  <span>Pilot Audio Quips: {pilotAudioEnabled ? 'On' : 'Off'}</span>
                </button>
              </div>

              {/* Now Playing Summary + Open Dedicated Music Screen */}
              <div className="space-y-3 rounded-2xl border border-amber-400/30 bg-slate-900/80 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Disc3 className="h-7 w-7 shrink-0 text-amber-300" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{activeTrack.name}</div>
                      <div className="truncate text-xs text-slate-400">
                        {musicSettings.playMode === 'flight_only' && grounded && musicSettings.station !== 'off'
                          ? 'Paused while parked'
                          : `${activeTrack.artist} · Plays Continuously When Paused`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onNextTrack}
                    className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-800 px-3 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    <span>Next</span>
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMusicScreen();
                  }}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <ListMusic className="h-4 w-4" />
                  <span>Open Full Music &amp; Playlist Screen (14 Tracks)</span>
                </button>
              </div>

              <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-900/75 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">Playback Trigger</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSetPlayMode('always')}
                      className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold ${
                        musicSettings.playMode === 'always'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Always
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetPlayMode('flight_only')}
                      className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold ${
                        musicSettings.playMode === 'flight_only'
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      In Flight Only
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetSequenceMode('sequential')}
                    className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl text-xs font-semibold ${
                      musicSettings.sequenceMode === 'sequential'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    <span>In Order</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetSequenceMode('repeat_one')}
                    className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl text-xs font-semibold ${
                      musicSettings.sequenceMode === 'repeat_one'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Repeat1 className="h-3.5 w-3.5" />
                    <span>Repeat 1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetSequenceMode('custom_list')}
                    className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl text-xs font-semibold ${
                      musicSettings.sequenceMode === 'custom_list'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <ListMusic className="h-3.5 w-3.5" />
                    <span>My List</span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <Volume2 className="h-4 w-4 text-slate-400" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(musicSettings.volume * 100)}
                    onChange={(e) => onSetMusicVolume(Number(e.target.value) / 100)}
                    className="h-2 flex-1 cursor-pointer accent-amber-500"
                    aria-label="Music Volume"
                  />
                  <span className="font-mono-tabular w-10 text-right text-xs text-amber-300">
                    {Math.round(musicSettings.volume * 100)}%
                  </span>
                </div>
              </div>
            </>
          )}

          {tab === 'hangar' && (
            <>
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Sky &amp; Time of Day
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {timeOptions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChangeTimeOfDay(t.id)}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold ${
                        timeOfDay === t.id
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5 text-amber-300" />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Kenyan Weather Conditions Toggle */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <CloudSun className="h-3.5 w-3.5 text-sky-300" />
                  <span>Weather Conditions Toggle</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {weatherOptions.map((w) => {
                    const active = weatherMode === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onChangeWeatherMode(w.id)}
                        className={`flex min-h-[54px] items-start gap-2 rounded-xl border p-2.5 text-left ${
                          active
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {w.id === 'squall' ? (
                          <CloudRain className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                        ) : w.id === 'windshear' ? (
                          <Wind className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                        ) : w.id === 'thermal' ? (
                          <CloudLightning className="mt-0.5 h-4 w-4 shrink-0 text-orange-300" />
                        ) : (
                          <CloudSun className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">{w.label}</div>
                          <div className="text-[10px] leading-tight text-slate-400">{w.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Dedicated Fleet, Hangar &amp; Operations Screens
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFleet();
                    }}
                    className="flex min-h-[60px] items-center gap-3 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-left hover:border-amber-400"
                  >
                    <Plane className="h-5 w-5 text-amber-300" />
                    <div>
                      <div className="text-xs font-bold text-white">Aircraft Fleet (5 Vehicles)</div>
                      <div className="text-[11px] text-slate-400">Bush twin, glider, jet &amp; tilt-rotor</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenHangar();
                    }}
                    className="flex min-h-[60px] items-center gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-3.5 text-left hover:border-amber-400/50"
                  >
                    <Plane className="h-5 w-5 text-sky-300" />
                    <div>
                      <div className="text-xs font-bold text-white">Paint, Parts &amp; Pilot</div>
                      <div className="text-[11px] text-slate-400">Livery, wings, prop &amp; character</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUpgrades();
                    }}
                    className="flex min-h-[60px] items-center gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-3.5 text-left hover:border-amber-400/50"
                  >
                    <Award className="h-5 w-5 text-amber-400" />
                    <div>
                      <div className="text-xs font-bold text-white">Pilot RPG Upgrades</div>
                      <div className="text-[11px] text-slate-400">Engine, aero, hull &amp; flight perks</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenHome();
                    }}
                    className="flex min-h-[60px] items-center gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-3.5 text-left hover:border-emerald-400/50"
                  >
                    <Home className="h-5 w-5 text-emerald-300" />
                    <div>
                      <div className="text-xs font-bold text-white">Karen Homestead Strip</div>
                      <div className="text-[11px] text-slate-400">Chai buff, rest, free service &amp; strip</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenActivities();
                    }}
                    className="flex min-h-[60px] items-center gap-3 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-left hover:border-amber-400 sm:col-span-2"
                  >
                    <Gamepad2 className="h-5 w-5 text-amber-300" />
                    <div>
                      <div className="text-xs font-bold text-white">254 Squad Games &amp; Hangout</div>
                      <div className="text-[11px] text-slate-400">Afro-Benga Beat Drop, Mutura Rush &amp; Sheng Trivia</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAirports();
                    }}
                    className="flex min-h-[60px] items-center gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-3.5 text-left hover:border-sky-400/50 sm:col-span-2"
                  >
                    <PlaneLanding className="h-5 w-5 text-sky-300" />
                    <div>
                      <div className="text-xs font-bold text-white">47 Counties, Airfields &amp; Scenic Tours</div>
                      <div className="text-[11px] text-slate-400">28 Kenyan airfields, 47 counties &amp; 25 sites with Autopilot</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreditsGuide();
                    }}
                    className="flex min-h-[64px] items-center gap-3 rounded-xl border border-red-500/45 bg-gradient-to-r from-neutral-950 via-red-950/35 to-emerald-950/35 p-3.5 text-left hover:border-amber-400 sm:col-span-2"
                  >
                    <BookOpen className="h-5 w-5 shrink-0 text-amber-300" />
                    <div>
                      <div className="text-xs font-bold text-white">
                        User Guide, Technical Writeups &amp; Credits
                      </div>
                      <div className="text-[11px] text-amber-200/90">
                        TUK Aerospace Briefs · Pilot Manual · Honoring Nickson Oduor
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
