import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Globe,
  MapPin,
  PlaneLanding,
  PlusCircle,
  Radio,
  Search,
  Sparkles,
  Swords,
  Wrench,
  X,
} from 'lucide-react';
import {
  buildContextualNpcDialogue,
  KENYA_47_COUNTIES,
  KENYA_MISSIONS_CATALOG,
  KENYAN_AIRPORTS,
  LANDMARKS,
  NPC_CHARACTERS,
} from '../game/questSystem';
import {
  AircraftConfig,
  AutopilotTarget,
  DynamicScenario,
  FlightMode,
  NpcCharacter,
  PilotProgress,
  PlayerProfile,
  Quest,
  TelemetryState,
  TimeOfDay,
} from '../game/types';

interface QuestNpcDrawerProps {
  quests: Quest[];
  activeQuestId: string | null;
  flightMode: FlightMode;
  progress: PilotProgress;
  playerProfile?: PlayerProfile;
  telemetry: TelemetryState;
  aircraft: AircraftConfig;
  activeScenario: DynamicScenario | null;
  timeOfDay: TimeOfDay;
  selectedNpcId: string | null;
  initialTab?: 'quests' | 'npcs' | 'airports' | 'landmarks' | 'counties';
  onSetFlightMode: (mode: FlightMode) => void;
  onSelectQuest: (questId: string) => void;
  onSelectCatalogMission: (quest: Quest) => void;
  onGenerateQuest: () => void;
  onTriggerScenario: () => void;
  onDepartAirport: (airportId: string) => void;
  onStartAutopilotTour: (target: AutopilotTarget) => void;
  onLearnMore: (placeId: string) => void;
  onInteractNpc?: (npc: NpcCharacter) => void;
  onRequestService: () => void;
  onWeatherBrief: (msg: string) => void;
  onClose: () => void;
}

const NpcPortraitBadge: React.FC<{ npc: NpcCharacter }> = ({ npc }) => (
  <div
    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 font-display text-base font-bold text-white"
    style={{
      background: `linear-gradient(135deg, ${npc.shirtColor}, ${npc.skinTone})`,
    }}
  >
    {npc.name
      .split(' ')
      .map((s) => s[0])
      .join('')}
  </div>
);

export const QuestNpcDrawer: React.FC<QuestNpcDrawerProps> = ({
  quests,
  activeQuestId,
  flightMode,
  progress,
  playerProfile,
  telemetry,
  aircraft,
  activeScenario,
  timeOfDay,
  selectedNpcId,
  initialTab = 'quests',
  onSetFlightMode,
  onSelectQuest,
  onSelectCatalogMission,
  onGenerateQuest,
  onTriggerScenario,
  onDepartAirport,
  onStartAutopilotTour,
  onLearnMore,
  onInteractNpc,
  onRequestService,
  onWeatherBrief,
  onClose,
}) => {
  const [tab, setTab] = useState<'quests' | 'npcs' | 'airports' | 'landmarks' | 'counties'>(
    selectedNpcId ? 'npcs' : initialTab
  );
  const [countyQuery, setCountyQuery] = useState('');
  const [missionQuery, setMissionQuery] = useState('');
  const [missionCategory, setMissionCategory] = useState<'all' | Quest['category']>('all');
  const [missionRegion, setMissionRegion] = useState<string>('All');
  const [focusedNpcId, setFocusedNpcId] = useState<string>(
    selectedNpcId ?? NPC_CHARACTERS[0].id
  );

  const activeNpc = NPC_CHARACTERS.find((n) => n.id === focusedNpcId) ?? NPC_CHARACTERS[0];
  const npcDialogue = buildContextualNpcDialogue(
    activeNpc,
    telemetry,
    aircraft,
    progress,
    activeScenario,
    timeOfDay,
    playerProfile
  );
  const npcDist = Math.round(Math.hypot(telemetry.posX - activeNpc.x, telemetry.posZ - activeNpc.z));

  return (
    <div className="pointer-events-auto fixed inset-y-3 right-3 z-40 flex w-[min(450px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/92 shadow-2xl sm:inset-y-4 sm:right-4">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-wide text-white">
            Kenya Airspace &amp; Radio
          </h2>
          <p className="text-xs text-slate-400">
            {progress.airportsVisited.length}/{KENYAN_AIRPORTS.length} airfields · {progress.landmarksDiscovered.length}/{LANDMARKS.length} landmarks
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
          aria-label="Close Missions Drawer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* 5 Tabs */}
      <div className="grid grid-cols-5 gap-1 border-b border-white/10 bg-slate-900/60 p-1.5">
        <button
          type="button"
          onClick={() => setTab('quests')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-semibold ${
            tab === 'quests' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Quests</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('npcs')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-semibold ${
            tab === 'npcs' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Radio className="h-3.5 w-3.5" />
          <span>People</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('airports')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-semibold ${
            tab === 'airports' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <PlaneLanding className="h-3.5 w-3.5" />
          <span>Airfields</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('landmarks')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-semibold ${
            tab === 'landmarks' ? 'bg-purple-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>Sites</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('counties')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-semibold ${
            tab === 'counties' ? 'bg-teal-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          <span>47 Counties</span>
        </button>
      </div>

      <div className="sky-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {tab === 'quests' && (
          <>
            {/* Clear Free Flight vs Mission Mode Selector */}
            <div className="rounded-2xl border border-white/12 bg-slate-900/85 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Flight Style
                </span>
                <span className="font-mono-tabular text-[11px] font-semibold text-emerald-300">
                  {progress.completedMissionIds.length}/{KENYA_MISSIONS_CATALOG.length} Catalog Done
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onSetFlightMode('free');
                  }}
                  className={`min-h-[40px] rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors ${
                    flightMode === 'free'
                      ? 'border border-emerald-300/60 bg-emerald-500 text-slate-950'
                      : 'border border-white/10 bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div>Free Flight</div>
                  <div className={`text-[10px] font-normal ${flightMode === 'free' ? 'text-slate-900' : 'text-slate-400'}`}>
                    No forced beacons · Walk &amp; roam
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetFlightMode('mission');
                  }}
                  className={`min-h-[40px] rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors ${
                    flightMode === 'mission'
                      ? 'border border-sky-300/60 bg-sky-500 text-slate-950'
                      : 'border border-white/10 bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div>Mission Mode</div>
                  <div className={`text-[10px] font-normal ${flightMode === 'mission' ? 'text-slate-900' : 'text-slate-400'}`}>
                    Contracts, XP &amp; 3D gates
                  </div>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onGenerateQuest}
                className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Next Random Mission</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onTriggerScenario();
                  onClose();
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-orange-400/35 bg-orange-500/15 px-3 py-2 text-xs font-semibold text-orange-300 hover:bg-orange-500/25"
              >
                <Sparkles className="h-4 w-4" />
                <span>Sky Event</span>
              </button>
            </div>

            {/* Active Assigned Contracts */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Active Dispatch Board ({quests.length})
              </div>
              {quests.map((q) => {
                const isActive = flightMode === 'mission' && q.id === activeQuestId;
                const doneCount = q.waypoints.filter((w) => w.completed).length;
                const giver = NPC_CHARACTERS.find((n) => n.id === q.giverNpcId);
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      isActive
                        ? 'border-sky-400 bg-sky-500/12'
                        : 'border-white/10 bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{q.title}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {q.category.toUpperCase()} · {q.region ?? 'Kenya'} · {giver?.name ?? 'Control'}
                        </div>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-amber-300">
                        +{q.rewardCredits} CR
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{q.description}</p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="font-mono-tabular text-[11px] text-slate-400">
                        Gates: {doneCount}/{q.waypoints.length} · +{q.rewardXp} XP
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectQuest(q.id);
                          onClose();
                        }}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          isActive
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-800 text-slate-200 hover:bg-sky-500 hover:text-slate-950'
                        }`}
                      >
                        {isActive ? 'Active Mission' : 'Fly Mission'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Full 108+ Republic of Kenya Mission Catalog */}
            <div className="space-y-2.5 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Kenya Contracts Catalog ({KENYA_MISSIONS_CATALOG.length})
                </span>
                <span className="text-[10px] text-slate-400">47 Counties &amp; Craters</span>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-1.5">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={missionQuery}
                  onChange={(e) => setMissionQuery(e.target.value)}
                  placeholder="Search county, crater, airstrip, or mission..."
                  className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {(['all', 'discovery', 'survey', 'rescue', 'courier', 'slalom'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setMissionCategory(cat)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold capitalize ${
                      missionCategory === cat
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <select
                value={missionRegion}
                onChange={(e) => setMissionRegion(e.target.value)}
                aria-label="Filter missions by region"
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
              >
                {[
                  'All',
                  'Nairobi Metro',
                  'Rift Valley',
                  'Central Highlands',
                  'Coastal',
                  'Eastern',
                  'North Eastern',
                  'Nyanza',
                  'Western',
                  'Cross-Kenya',
                ].map((reg) => (
                  <option key={reg} value={reg}>
                    Region: {reg}
                  </option>
                ))}
              </select>

              <div className="space-y-2">
                {KENYA_MISSIONS_CATALOG.filter((m) => {
                  if (missionCategory !== 'all' && m.category !== missionCategory) return false;
                  if (missionRegion !== 'All' && !(m.region ?? '').toLowerCase().includes(missionRegion.toLowerCase())) {
                    return false;
                  }
                  const q = missionQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    m.title.toLowerCase().includes(q) ||
                    m.description.toLowerCase().includes(q) ||
                    (m.region ?? '').toLowerCase().includes(q)
                  );
                }).map((m) => {
                  const isDone = progress.completedMissionIds.includes(m.id);
                  const isTracking = flightMode === 'mission' && activeQuestId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-2.5 ${
                        isTracking
                          ? 'border-sky-400 bg-sky-500/12'
                          : isDone
                            ? 'border-emerald-400/30 bg-emerald-500/8'
                            : 'border-white/10 bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                            {isDone && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                            <span className="truncate">{m.title}</span>
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            {m.region ?? 'Kenya'} · {m.category.toUpperCase()} · {m.difficulty ?? 'cadet'} · {m.waypoints.length} gates
                          </div>
                        </div>
                        <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-amber-300">
                          +{m.rewardCredits} CR
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-300">{m.description}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-mono-tabular text-[10px] text-sky-300">+{m.rewardXp} XP</span>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCatalogMission(m);
                            onClose();
                          }}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            isTracking
                              ? 'bg-sky-500 text-slate-950'
                              : isDone
                                ? 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500 hover:text-slate-950'
                                : 'bg-slate-800 text-white hover:bg-amber-500 hover:text-slate-950'
                          }`}
                        >
                          {isTracking ? 'Active' : isDone ? 'Replay' : 'Start Mission'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'npcs' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {NPC_CHARACTERS.map((npc) => (
                <button
                  key={npc.id}
                  type="button"
                  onClick={() => setFocusedNpcId(npc.id)}
                  className={`flex min-h-[54px] items-center gap-2 rounded-xl border p-2 text-left ${
                    focusedNpcId === npc.id
                      ? 'border-emerald-400 bg-emerald-500/12'
                      : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                  }`}
                >
                  <NpcPortraitBadge npc={npc} />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">{npc.name}</div>
                    <div className="truncate text-[10px] text-slate-400">{npc.locationName}</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-900/80 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <NpcPortraitBadge npc={activeNpc} />
                  <div>
                    <h3 className="text-sm font-bold text-white">{activeNpc.name}</h3>
                    <p className="text-xs text-emerald-400">
                      {activeNpc.role} · {activeNpc.locationName}
                    </p>
                  </div>
                </div>
                <span className="font-mono-tabular text-[11px] text-slate-400">{npcDist}m away</span>
              </div>

              <div className="space-y-2 rounded-xl bg-slate-950/75 p-3">
                <div className="text-[11px] text-slate-400">
                  <span className="font-semibold text-sky-300">Currently doing: </span>
                  {npcDialogue.activityLine}
                </div>
                <p className="text-xs leading-relaxed text-slate-100">
                  “{npcDialogue.reactionLine}”
                </p>
              </div>

              <div className="text-xs text-slate-300">
                <span className="font-semibold text-amber-300">Live Radio Tip: </span>
                {npcDialogue.tipLine}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onWeatherBrief(
                      `${activeNpc.name}: Wind ${telemetry.windSpeedKts} kts from ${telemetry.windDirDeg}° over ${telemetry.biomeName}.`
                    )
                  }
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  <Radio className="h-3.5 w-3.5" />
                  <span>Ask Wind Brief</span>
                </button>
                <button
                  type="button"
                  onClick={onRequestService}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span>Ground Refuel</span>
                </button>
              </div>

              {onInteractNpc && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onInteractNpc(activeNpc);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <Swords className="h-4 w-4" />
                  <span>Talk, Weird Encounter or Spar with {activeNpc.name}</span>
                </button>
              )}

              {quests.some((q) => q.giverNpcId === activeNpc.id) && (
                <button
                  type="button"
                  onClick={() => {
                    const npcQuest = quests.find((q) => q.giverNpcId === activeNpc.id);
                    if (npcQuest) {
                      onSelectQuest(npcQuest.id);
                      onClose();
                    }
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Track {activeNpc.name}&apos;s Mission
                </button>
              )}
            </div>
          </>
        )}

        {tab === 'airports' && (
          <div className="space-y-3">
            {KENYAN_AIRPORTS.map((ap) => {
              const visited = progress.airportsVisited.includes(ap.id);
              const dist = Math.round(Math.hypot(telemetry.posX - ap.x, telemetry.posZ - ap.z));
              return (
                <div
                  key={ap.id}
                  className={`rounded-xl border p-3.5 ${
                    ap.id === 'home'
                      ? 'border-amber-400/45 bg-amber-500/10'
                      : visited
                        ? 'border-emerald-400/35 bg-emerald-500/8'
                        : 'border-white/10 bg-slate-900/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                        <span>{ap.icao}</span>
                        <span className="text-slate-400">·</span>
                        <span>{ap.name}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {ap.region} · {ap.surface.toUpperCase()} ({ap.length}m) · {dist}m away
                      </div>
                    </div>
                    {visited && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{ap.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLearnMore(ap.id)}
                      className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-sky-500/20 px-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-500 hover:text-slate-950"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Learn More</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onStartAutopilotTour({
                          id: `ap_${ap.id}`,
                          label: `${ap.shortName} (${ap.icao})`,
                          region: ap.region,
                          x: ap.x,
                          z: ap.z,
                          orbitRadius: 150,
                          orbitAgl: 82,
                        });
                        onClose();
                      }}
                      className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-cyan-500/20 px-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500 hover:text-slate-950"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Autopilot</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDepartAirport(ap.id);
                        onClose();
                      }}
                      className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-2 text-xs font-semibold text-white hover:bg-amber-500 hover:text-slate-950"
                    >
                      <PlaneLanding className="h-3.5 w-3.5" />
                      <span>Stage {ap.shortName}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'landmarks' && (
          <div className="space-y-2.5">
            {LANDMARKS.map((lm) => {
              const found = progress.landmarksDiscovered.includes(lm.id);
              const dist = Math.round(Math.hypot(telemetry.posX - lm.x, telemetry.posZ - lm.z));
              return (
                <div
                  key={lm.id}
                  className={`rounded-xl border p-3.5 ${
                    found
                      ? 'border-amber-400/35 bg-amber-500/8'
                      : 'border-white/10 bg-slate-900/65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        {found && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                        <span>{lm.name}</span>
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium text-purple-300">
                        {lm.category} · {dist}m away
                      </div>
                    </div>
                    <span className="font-mono-tabular shrink-0 text-[11px] text-slate-400">
                      {found ? 'Mapped' : 'Uncharted'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{lm.subtitle}</p>
                  <div className="mt-2.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLearnMore(lm.id)}
                      className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-sky-500/20 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500 hover:text-slate-950"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Learn More</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onStartAutopilotTour({
                          id: `lm_${lm.id}`,
                          label: lm.name,
                          region: lm.category,
                          x: lm.x,
                          z: lm.z,
                          orbitRadius: 145,
                          orbitAgl: 80,
                        });
                        onClose();
                      }}
                      className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-500/20 px-3 text-xs font-bold text-cyan-200 hover:bg-cyan-500 hover:text-slate-950"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Autopilot Tour</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'counties' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={countyQuery}
                onChange={(e) => setCountyQuery(e.target.value)}
                placeholder="Search any of Kenya's 47 counties or capital..."
                className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            {KENYA_47_COUNTIES.filter((ct) => {
              const q = countyQuery.trim().toLowerCase();
              if (!q) return true;
              return (
                ct.countyName.toLowerCase().includes(q) ||
                ct.capitalTown.toLowerCase().includes(q) ||
                ct.region.toLowerCase().includes(q) ||
                String(ct.countyNumber).includes(q)
              );
            }).map((ct) => {
              const dist = Math.round(Math.hypot(telemetry.posX - ct.x, telemetry.posZ - ct.z));
              return (
                <div
                  key={ct.countyId}
                  className="rounded-xl border border-white/10 bg-slate-900/70 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">
                        {String(ct.countyNumber).padStart(3, '0')} · {ct.countyName}
                      </div>
                      <div className="mt-0.5 text-[10px] text-teal-300">
                        Capital: {ct.capitalTown} · {ct.region} · {ct.elevationM}m MSL
                      </div>
                    </div>
                    <span className="font-mono-tabular shrink-0 text-[11px] text-slate-400">
                      {dist}m
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{ct.subtitle}</p>
                  <div className="mt-2.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLearnMore(ct.countyId)}
                      className="flex min-h-[38px] items-center justify-center gap-1 rounded-xl bg-sky-500/20 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500 hover:text-slate-950"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Learn More</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onStartAutopilotTour({
                          id: ct.countyId,
                          label: `${ct.countyName} (${ct.capitalTown})`,
                          region: ct.region,
                          x: ct.x,
                          z: ct.z,
                          orbitRadius: 150,
                          orbitAgl: 85,
                        });
                        onClose();
                      }}
                      className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-500/20 px-3 text-xs font-bold text-cyan-200 hover:bg-cyan-500 hover:text-slate-950"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Fly Autopilot</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
