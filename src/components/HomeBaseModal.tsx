import React from 'react';
import {
  Award,
  CheckCircle2,
  Coffee,
  Home,
  Moon,
  PlaneTakeoff,
  Sun,
  Sunrise,
  Sunset,
  Wrench,
  X,
} from 'lucide-react';
import { KENYAN_AIRPORTS, LANDMARKS } from '../game/questSystem';
import { PilotProgress, TelemetryState, TimeOfDay } from '../game/types';

interface HomeBaseModalProps {
  progress: PilotProgress;
  telemetry: TelemetryState;
  timeOfDay: TimeOfDay;
  onEatChaiMeal: () => void;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onFreeService: () => void;
  onLaunchFromHome: () => void;
  onClose: () => void;
}

const TIME_OPTIONS: Array<{ id: TimeOfDay; label: string; icon: React.ReactNode }> = [
  { id: 'dawn', label: 'Dawn', icon: <Sunrise className="h-4 w-4 text-amber-300" /> },
  { id: 'day', label: 'Midday', icon: <Sun className="h-4 w-4 text-yellow-300" /> },
  { id: 'golden', label: 'Golden', icon: <Sunset className="h-4 w-4 text-orange-400" /> },
  { id: 'night', label: 'Night', icon: <Moon className="h-4 w-4 text-sky-300" /> },
];

export const HomeBaseModal: React.FC<HomeBaseModalProps> = ({
  progress,
  telemetry,
  timeOfDay,
  onEatChaiMeal,
  onSetTimeOfDay,
  onFreeService,
  onLaunchFromHome,
  onClose,
}) => {
  const chaiBuffActive = progress.chaiBuffUntilMs > Date.now();

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Home className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-white">
                Karen Homestead &amp; Personal Strip
              </h2>
              <p className="text-xs text-slate-400">
                Aunty Akinyi&apos;s Kitchen · Private Murram Runway (HOME)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Close Home Base"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="sky-scroll flex-1 space-y-5 overflow-y-auto p-5">
          {/* Status Strip */}
          {!telemetry.atHome && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5">
              <div className="text-xs text-amber-200">
                You are currently flying near <span className="font-bold">{telemetry.biomeName}</span>. Park at Karen Homestead to service or launch directly from home!
              </div>
              <button
                type="button"
                onClick={() => {
                  onLaunchFromHome();
                  onClose();
                }}
                className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <PlaneTakeoff className="h-4 w-4" />
                <span>Fly to / Park at Home Strip</span>
              </button>
            </div>
          )}

          {/* Kitchen & Stamina Buff */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Veranda Kitchen
                </span>
                <span className="font-mono-tabular text-xs text-slate-400">
                  Stamina {progress.stamina}%
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Enjoy spiced Kenyan Chai, mandazi, and Nyama Choma with Aunty Akinyi to restore stamina and earn <span className="font-semibold text-emerald-300">+15% XP</span> on all flights for 3 minutes.
              </p>
              <button
                type="button"
                onClick={onEatChaiMeal}
                className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400 active:scale-95"
              >
                <Coffee className="h-4 w-4" />
                <span>{chaiBuffActive ? 'Refresh Chai & Nyama Choma' : 'Drink Chai & Eat Nyama Choma'}</span>
              </button>
            </div>

            {/* Private Hangar Service */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Home Hangar Bay
                </span>
                <span className="font-mono-tabular text-xs text-slate-400">
                  Hull {telemetry.hull}% · Fuel {telemetry.fuel}%
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Wash red murram dust off the wings, patch any rough landing scrapes, and top off avgas tanks completely free at your homestead.
              </p>
              <button
                type="button"
                onClick={onFreeService}
                className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/20 px-4 text-xs font-bold text-sky-200 hover:bg-sky-500/30 active:scale-95"
              >
                <Wrench className="h-4 w-4" />
                <span>Free Wash, Hull Repair &amp; Full Avgas</span>
              </button>
            </div>
          </div>

          {/* Rest & Time of Day Selector */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Rest at Home · Choose Sky Time
              </span>
              <span className="text-xs capitalize text-amber-300">{timeOfDay} Sky</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetTimeOfDay(opt.id)}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors ${
                    timeOfDay === opt.id
                      ? 'border-amber-400 bg-amber-500/20 text-white'
                      : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Kenyan Pilot Logbook */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Award className="h-4 w-4" />
                <span>Kenyan Pilot Logbook</span>
              </div>
              <span className="font-mono-tabular text-xs text-slate-400">
                {progress.airportsVisited.length}/{KENYAN_AIRPORTS.length} Airfields · {progress.smoothLandings} Smooth Touchdowns
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {KENYAN_AIRPORTS.map((ap) => {
                const visited = progress.airportsVisited.includes(ap.id);
                return (
                  <div
                    key={ap.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                      visited
                        ? 'border-emerald-400/35 bg-emerald-500/10 text-white'
                        : 'border-white/10 bg-slate-950/60 text-slate-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">
                        {ap.icao} · {ap.shortName}
                      </div>
                      <div className="truncate text-[10px] text-slate-400">{ap.region}</div>
                    </div>
                    {visited ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <span className="text-[10px] text-slate-500">Unvisited</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-400">
              <span>Landmarks Mapped: {progress.landmarksDiscovered.length}/{LANDMARKS.length}</span>
              <span>Homestead Meals Shared: {progress.homeMealsEaten}</span>
            </div>

            {/* Live Captured Flight Stats */}
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-2 text-center">
                <div className="text-[10px] text-slate-400">Flown</div>
                <div className="font-mono-tabular text-xs font-bold text-emerald-300">
                  {progress.distanceFlownKm.toFixed(1)} km
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-2 text-center">
                <div className="text-[10px] text-slate-400">Air Time</div>
                <div className="font-mono-tabular text-xs font-bold text-sky-300">
                  {Math.floor(progress.flightTimeSec / 60)}m {Math.round(progress.flightTimeSec % 60)}s
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-2 text-center">
                <div className="text-[10px] text-slate-400">Top Speed</div>
                <div className="font-mono-tabular text-xs font-bold text-amber-300">
                  {progress.maxSpeedKts} kt
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-2 text-center">
                <div className="text-[10px] text-slate-400">Peak Alt</div>
                <div className="font-mono-tabular text-xs font-bold text-white">
                  {progress.maxAltitudeM} m
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-2 text-center">
                <div className="text-[10px] text-slate-400">Regions</div>
                <div className="font-mono-tabular text-xs font-bold text-emerald-300">
                  {progress.biomesVisited.length}/8
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-2 text-center">
                <div className="text-[10px] text-slate-400">Low Passes</div>
                <div className="font-mono-tabular text-xs font-bold text-cyan-300">
                  {progress.lowPassesCount}
                </div>
              </div>
            </div>

            {/* Captured Milestones Log */}
            <div className="mt-3 border-t border-white/10 pt-3">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Captured Flight Milestones ({progress.capturedLog.length})
              </div>
              {progress.capturedLog.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Take off, explore Kenya&apos;s regions, fly low over landmarks, or complete missions to capture milestones automatically.
                </p>
              ) : (
                <div className="sky-scroll max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {progress.capturedLog.slice(0, 12).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-white">{entry.title}</div>
                        <div className="truncate text-[10px] text-slate-400">{entry.detail}</div>
                      </div>
                      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-amber-300">
                        {entry.category}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
