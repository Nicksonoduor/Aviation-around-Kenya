import React, { useEffect, useState } from 'react';
import { Check, Gauge, Palette, Plane, Shield, Sparkles, User, X } from 'lucide-react';
import { LIVERY_PALETTES } from '../game/aircraftBuilder';
import { AIRCRAFT_VEHICLES } from '../game/questSystem';
import {
  AircraftConfig,
  LiveryId,
  PayloadType,
  PilotConfig,
  PilotGoggleMode,
  PilotScaleMode,
  PropellerType,
  WingTipType,
} from '../game/types';

export type HangarTab = 'fleet' | 'airframe' | 'pilot';

interface HangarModalProps {
  aircraft: AircraftConfig;
  pilot: PilotConfig;
  initialTab?: HangarTab;
  onChangeAircraft: (next: AircraftConfig) => void;
  onChangePilot: (next: PilotConfig) => void;
  onClose: () => void;
}

const LIVERY_OPTIONS: Array<{ id: LiveryId; label: string; note: string }> = [
  { id: 'signature_slate', label: 'Signature Slate', note: 'Original grey & white prototype' },
  { id: 'search_rescue', label: 'Search & Rescue', note: 'High-vis orange wildlife survey' },
  { id: 'pearl_prototype', label: 'Pearl Studio', note: 'Clean bright composite finish' },
  { id: 'savannah_gold', label: 'Savannah Gold', note: 'Rift bush-ranger olive & amber' },
  { id: 'nairobi_cobalt', label: 'Nairobi Cobalt', note: 'Skyline blue & crisp white' },
  { id: 'crimson_aerobatic', label: 'Crimson Aero', note: 'Stunt wing red & silver' },
];

const ACCENT_SWATCHES = ['#f97316', '#0ea5e9', '#eab308', '#10b981', '#ef4444', '#334155'];

const PAYLOAD_OPTIONS: Array<{ id: PayloadType; label: string; desc: string }> = [
  { id: 'gimbal_camera', label: 'Gimbal Optics Pod', desc: 'Rotating survey camera dome' },
  { id: 'supply_crate', label: 'Rescue Drop Pod', desc: 'High-vis air-drop cargo rack' },
  { id: 'turbo_scoop', label: 'Boxer Intercooler', desc: 'Twin-intake belly scoop' },
  { id: 'clean_belly', label: 'Clean Aero Belly', desc: 'Sleek low-drag fairing' },
];

const StatBar: React.FC<{ label: string; pct: number; colorClass: string }> = ({
  label,
  pct,
  colorClass,
}) => (
  <div className="space-y-0.5">
    <div className="flex justify-between text-[10px] text-slate-400">
      <span>{label}</span>
      <span className="font-mono-tabular text-slate-300">{Math.round(pct)}%</span>
    </div>
    <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
      <div
        className={`h-full rounded-full ${colorClass}`}
        style={{ width: `${Math.min(100, Math.max(15, pct))}%` }}
      />
    </div>
  </div>
);

export const HangarModal: React.FC<HangarModalProps> = ({
  aircraft,
  pilot,
  initialTab = 'fleet',
  onChangeAircraft,
  onChangePilot,
  onClose,
}) => {
  const [tab, setTab] = useState<HangarTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  return (
    <div className="pointer-events-auto fixed inset-y-3 left-3 z-40 flex w-[min(410px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/92 shadow-2xl sm:inset-y-4 sm:left-4">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-wide text-white">
            Aircraft Fleet &amp; Hangar
          </h2>
          <p className="text-xs text-slate-400">Live 3D inspection · Orbit active</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
          aria-label="Close Hangar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* 3-Tab Switcher: Fleet, Paint & Parts, Pilot */}
      <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-slate-900/60 p-2">
        <button
          type="button"
          onClick={() => setTab('fleet')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'fleet'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Plane className="h-4 w-4" />
          <span>Fleet (5)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('airframe')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'airframe'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Palette className="h-4 w-4" />
          <span>Customize</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('pilot')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'pilot'
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <User className="h-4 w-4" />
          <span>Pilot</span>
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="sky-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {tab === 'fleet' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-300">
              Select Flight Vehicle ({AIRCRAFT_VEHICLES.length} Kenyan Airframes)
            </div>
            {AIRCRAFT_VEHICLES.map((v) => {
              const selected = aircraft.vehicleModel === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onChangeAircraft({ ...aircraft, vehicleModel: v.id })}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-amber-400 bg-amber-500/12'
                      : 'border-white/10 bg-slate-900/75 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-white">{v.name}</span>
                        {selected && <Check className="h-4 w-4 text-amber-400" />}
                      </div>
                      <div className="text-[11px] font-medium text-amber-300">{v.role}</div>
                    </div>
                    <span className="font-mono-tabular shrink-0 rounded-lg bg-slate-950/75 px-2 py-1 text-[11px] font-semibold text-sky-300">
                      {v.cruiseKts} KT
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{v.tagline}</p>
                  <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
                    <StatBar label="Speed" pct={(v.speedMult / 1.5) * 100} colorClass="bg-sky-400" />
                    <StatBar label="Climb" pct={(v.climbMult / 1.45) * 100} colorClass="bg-emerald-400" />
                    <StatBar label="Agility" pct={(v.agilityMult / 1.3) * 100} colorClass="bg-amber-400" />
                    <StatBar label="Hull Armor" pct={(v.hullMult / 1.4) * 100} colorClass="bg-orange-400" />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Gauge className="h-3 w-3 text-sky-400" />
                      Stall {Math.round(v.stallSpeedMult * 40)} KT
                    </span>
                    <span className="flex items-center gap-1">
                      <Shield className="h-3 w-3 text-emerald-400" />
                      Sound: {v.soundProfile.replace('_', ' ')}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-amber-300">
                      <Sparkles className="h-3 w-3" />
                      {selected ? 'Active Airframe' : 'Tap to Board'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'airframe' && (
          <>
            <div>
              <h3 className="mb-2.5 text-xs font-semibold text-slate-300">Livery Paint Scheme</h3>
              <div className="grid grid-cols-2 gap-2">
                {LIVERY_OPTIONS.map((item) => {
                  const pal = LIVERY_PALETTES[item.id];
                  const active = aircraft.livery === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeAircraft({ ...aircraft, livery: item.id })}
                      className={`flex min-h-[66px] flex-col items-start rounded-xl border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/12'
                          : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                      }`}
                    >
                      <div className="mb-1.5 flex w-full items-center justify-between">
                        <div className="flex items-center gap-1">
                          <span
                            className="h-3.5 w-3.5 rounded-sm border border-white/20"
                            style={{ backgroundColor: pal.fuselageUpper }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-sm border border-white/20"
                            style={{ backgroundColor: pal.stripeColor }}
                          />
                        </div>
                        {active && <Check className="h-3.5 w-3.5 text-amber-400" />}
                      </div>
                      <span className="text-xs font-semibold text-white">{item.label}</span>
                      <span className="text-[11px] leading-tight text-slate-400">{item.note}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <Palette className="h-3.5 w-3.5 text-amber-400" />
                  <span>Wingtip &amp; Trim Accent</span>
                </h3>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  {aircraft.customAccent}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onChangeAircraft({ ...aircraft, customAccent: hex })}
                    className={`h-11 w-11 rounded-lg border-2 transition-transform ${
                      aircraft.customAccent === hex ? 'scale-105 border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select accent color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-300">Wingtip Geometry</h3>
              <div className="grid grid-cols-2 gap-2">
                {(['winglets', 'standard'] as WingTipType[]).map((wt) => (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => onChangeAircraft({ ...aircraft, wingTips: wt })}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold ${
                      aircraft.wingTips === wt
                        ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {wt === 'winglets' ? 'Upturned Winglets' : 'Flat Classic Tips'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-300">Propeller Assembly</h3>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'carved_wood', label: 'Carved Wood' },
                    { id: 'carbon_blade', label: 'Carbon Blade' },
                    { id: 'racing_red', label: 'Racing Tip' },
                  ] as Array<{ id: PropellerType; label: string }>
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onChangeAircraft({ ...aircraft, propeller: p.id })}
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold ${
                      aircraft.propeller === p.id
                        ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-300">Belly Payload Mount</h3>
              <div className="space-y-1.5">
                {PAYLOAD_OPTIONS.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onChangeAircraft({ ...aircraft, payload: pl.id })}
                    className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                      aircraft.payload === pl.id
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{pl.label}</div>
                      <div className="text-[11px] text-slate-400">{pl.desc}</div>
                    </div>
                    {aircraft.payload === pl.id && <Check className="h-4 w-4 text-amber-400" />}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'pilot' && (
          <>
            <div className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-slate-900/80 p-3">
              <img
                src="/assets/aistudio/IMG_20251225_111021_0f06488c.jpg"
                alt="Pilot character portrait reference"
                referrerPolicy="no-referrer"
                className="h-16 w-16 shrink-0 rounded-xl border border-white/15 object-cover"
              />
              <div>
                <div className="text-sm font-bold text-white">Captain Pilot</div>
                <div className="text-xs text-slate-400">
                  Stylized semi-realistic miniature aviator seated inside your bubble canopy
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-300">Pilot Scale Gimmick</h3>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'hero_gimmick', label: 'Hero Mini-Pilot', desc: 'Playful visible cockpit gimmick' },
                    { id: 'cockpit_fit', label: 'Cockpit Scale', desc: 'True-to-airframe size' },
                  ] as Array<{ id: PilotScaleMode; label: string; desc: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChangePilot({ ...pilot, scaleMode: s.id })}
                    className={`min-h-[54px] rounded-xl border p-2.5 text-left ${
                      pilot.scaleMode === s.id
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white">{s.label}</div>
                    <div className="text-[11px] text-slate-400">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-300">Signature Outfit</h3>
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'pinwheel_classic', label: 'Pinwheel Button-Up (Original)', desc: 'Crisp white shirt with black swirl pattern' },
                    { id: 'pinwheel_sky', label: 'Skyline Pinwheel Edition', desc: 'Pale blue tinted swirl shirt' },
                    { id: 'aviator_jacket', label: 'Leather Bush Jacket', desc: 'Shearling collar & brass zip' },
                  ] as Array<{ id: PilotConfig['shirtVariant']; label: string; desc: string }>
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onChangePilot({ ...pilot, shirtVariant: o.id })}
                    className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                      pilot.shirtVariant === o.id
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{o.label}</div>
                      <div className="text-[11px] text-slate-400">{o.desc}</div>
                    </div>
                    {pilot.shirtVariant === o.id && <Check className="h-4 w-4 text-amber-400" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-300">Aviator Goggles</h3>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'forehead', label: 'Forehead' },
                    { id: 'eyes', label: 'Over Eyes' },
                    { id: 'off', label: 'No Goggles' },
                  ] as Array<{ id: PilotGoggleMode; label: string }>
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onChangePilot({ ...pilot, goggles: g.id })}
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold ${
                      pilot.goggles === g.id
                        ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="border-t border-white/10 p-4">
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-amber-500 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          Launch Back Into Sky
        </button>
      </div>
    </div>
  );
};
