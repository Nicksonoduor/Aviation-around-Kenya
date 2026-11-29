import React, { useMemo } from 'react';
import {
  BookOpen,
  Briefcase,
  Compass,
  Landmark,
  MapPin,
  MessageCircle,
  Mountain,
  Navigation,
  PlaneLanding,
  Sparkles,
  Trees,
  X,
} from 'lucide-react';
import { worldToKenyaLatLng } from '../game/noise';
import {
  findPlaceEducation,
  KENYAN_AIRPORTS,
  LANDMARKS,
} from '../game/questSystem';
import { AutopilotTarget, CustomDestination } from '../game/types';

interface PlaceInfoModalProps {
  placeId: string | null;
  onClose: () => void;
  onPinDestination: (dest: CustomDestination) => void;
  onStartAutopilot: (target: AutopilotTarget) => void;
  onStageAirport: (airportId: string) => void;
}

function formatGpsPair(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(3)}°${latDir}, ${Math.abs(lng).toFixed(3)}°${lngDir}`;
}

export const PlaceInfoModal: React.FC<PlaceInfoModalProps> = ({
  placeId,
  onClose,
  onPinDestination,
  onStartAutopilot,
  onStageAirport,
}) => {
  const resolved = useMemo(() => {
    if (!placeId) return null;
    const cleanId = placeId.replace(/^(ap_|lm_)/, '');
    const ed = findPlaceEducation(placeId);
    if (!ed) return null;

    const ap = KENYAN_AIRPORTS.find((a) => a.id === cleanId);
    const lm = LANDMARKS.find((l) => l.id === cleanId);

    const x = ap ? ap.x : lm ? lm.x : ed.x;
    const z = ap ? ap.z : lm ? lm.z : ed.z;
    const fallbackGps = worldToKenyaLatLng(x, z);
    const gpsLat = ap?.gpsLat ?? lm?.gpsLat ?? ed.gpsLat ?? fallbackGps.lat;
    const gpsLng = ap?.gpsLng ?? lm?.gpsLng ?? ed.gpsLng ?? fallbackGps.lng;

    return {
      ...ed,
      cleanId,
      x,
      z,
      gpsLat,
      gpsLng,
      displayTitle: ap ? `${ap.name} (${ap.icao})` : lm ? lm.name : ed.title,
      airportId: ap ? ap.id : ed.airportId,
    };
  }, [placeId]);

  if (!placeId || !resolved) return null;

  const { education } = resolved;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-emerald-400/35 bg-slate-950/96 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-emerald-950/50 via-slate-950 to-amber-950/35 px-4 py-3.5 sm:px-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                {resolved.region}
              </div>
              <h2 className="font-display text-base font-bold leading-snug text-white sm:text-lg">
                {resolved.displayTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">{resolved.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Close place information"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Kenya Educational Brief */}
        <div className="sky-scroll flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
          {/* Quick Geo Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                <Landmark className="h-3 w-3 text-amber-300" />
                <span>HUB / CAPITAL</span>
              </div>
              <div className="mt-0.5 truncate text-xs font-bold text-white">
                {education.capital ?? resolved.region}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                <Mountain className="h-3 w-3 text-sky-300" />
                <span>ELEVATION</span>
              </div>
              <div className="font-mono-tabular mt-0.5 text-xs font-bold text-sky-300">
                {education.elevationM.toLocaleString()} m MSL
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                <MapPin className="h-3 w-3 text-emerald-300" />
                <span>GPS COORDS</span>
              </div>
              <div className="font-mono-tabular mt-0.5 truncate text-[11px] font-bold text-emerald-300">
                {formatGpsPair(resolved.gpsLat, resolved.gpsLng)}
              </div>
            </div>
          </div>

          {/* Local Greeting Banner */}
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3.5 py-2.5">
            <MessageCircle className="h-4 w-4 shrink-0 text-amber-300" />
            <div className="text-xs font-semibold text-amber-100">
              “{education.greeting}”
            </div>
          </div>

          {/* Geography & Overview */}
          <div className="rounded-xl border border-white/10 bg-slate-900/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
              <Compass className="h-3.5 w-3.5" />
              <span>Geography &amp; Overview</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{education.summary}</p>
          </div>

          {/* Economy & Livelihoods */}
          <div className="rounded-xl border border-white/10 bg-slate-900/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Briefcase className="h-3.5 w-3.5" />
              <span>Economy &amp; Livelihoods</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{education.economy}</p>
          </div>

          {/* Ecology & Nature */}
          <div className="rounded-xl border border-white/10 bg-slate-900/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Trees className="h-3.5 w-3.5" />
              <span>Ecology &amp; Natural Heritage</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{education.ecology}</p>
          </div>

          {/* Culture & History */}
          <div className="rounded-xl border border-white/10 bg-slate-900/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-300">
              <Landmark className="h-3.5 w-3.5" />
              <span>Culture &amp; History</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{education.heritage}</p>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex flex-wrap gap-2 border-t border-white/10 bg-slate-950 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => {
              onStartAutopilot({
                id: resolved.cleanId,
                label: resolved.displayTitle,
                region: resolved.region,
                x: resolved.x,
                z: resolved.z,
                orbitRadius: 145,
                orbitAgl: 82,
              });
              onClose();
            }}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            <Sparkles className="h-4 w-4" />
            <span>Autopilot Scenic Tour</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onPinDestination({
                id: resolved.cleanId,
                label: resolved.displayTitle,
                region: resolved.region,
                x: resolved.x,
                z: resolved.z,
              });
              onClose();
            }}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500 hover:text-slate-950"
          >
            <Navigation className="h-4 w-4" />
            <span>Pin GPS</span>
          </button>

          {resolved.airportId && (
            <button
              type="button"
              onClick={() => {
                onStageAirport(resolved.airportId!);
                onClose();
              }}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 px-3.5 text-xs font-bold text-amber-200 hover:bg-amber-500 hover:text-slate-950"
            >
              <PlaneLanding className="h-4 w-4" />
              <span>Stage Here</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
