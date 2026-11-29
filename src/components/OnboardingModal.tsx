import React, { useState } from 'react';
import { Compass, Flame, MapPin, PlaneTakeoff, Sparkles, UserCheck } from 'lucide-react';
import { KENYA_47_COUNTIES } from '../game/questSystem';
import { PilotVibe, PlayerProfile } from '../game/types';

interface OnboardingModalProps {
  initialProfile: PlayerProfile;
  onComplete: (profile: PlayerProfile) => void;
}

const CALLSIGN_PRESETS = ['Simba 254', 'Nganya Sky', 'Rift Hawk', 'Nyali Ace', 'Kilima One'];

const VIBE_OPTIONS: Array<{ id: PilotVibe; label: string; desc: string }> = [
  { id: 'explorer', label: 'County Explorer', desc: 'Tour all 47 counties, craters & hidden strips' },
  { id: 'stunt', label: 'Sky Stunt Maverick', desc: 'Fast low passes, loops & wild weather runs' },
  { id: 'hustler', label: '254 Hustler', desc: 'Stack credits, missions & beat every street spar' },
  { id: 'chiller', label: 'Coastal Chiller', desc: 'Gengetone/Benga beats, chai vibes & free flight' },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  initialProfile,
  onComplete,
}) => {
  const [name, setName] = useState(initialProfile.name || '');
  const [callsign, setCallsign] = useState(initialProfile.callsign || 'Simba 254');
  const [homeCounty, setHomeCounty] = useState(initialProfile.homeCounty || 'Nairobi County');
  const [favoriteVibe, setFavoriteVibe] = useState<PilotVibe>(initialProfile.favoriteVibe || 'explorer');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setErrorMsg('Drop your name or nickname first so the Kenyan crew knows who is flying.');
      return;
    }
    onComplete({
      name: cleanName,
      callsign: callsign.trim() || 'Simba 254',
      homeCounty,
      favoriteVibe,
      onboarded: true,
    });
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-amber-400/35 bg-slate-950 shadow-2xl">
        {/* Kenyan tricolor top accent */}
        <div className="flex h-1.5 w-full shrink-0">
          <div className="flex-1 bg-neutral-950" />
          <div className="flex-1 bg-red-600" />
          <div className="flex-1 bg-emerald-600" />
        </div>

        <form onSubmit={handleSubmit} className="sky-scroll flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Wilson Airport · Flight Clearance
              </p>
              <h1 className="font-display text-xl font-bold text-white">
                Sema Pilot! Set Up Your Kenyan ID
              </h1>
              <p className="mt-0.5 text-xs text-slate-300">
                Your name, callsign, and county are used in spoken radio banter and NPC encounters. Change anytime in Settings.
              </p>
            </div>
          </div>

          {/* Name Input */}
          <div>
            <label htmlFor="pilot-name-input" className="mb-1.5 block text-xs font-semibold text-slate-200">
              Your Name or Nickname
            </label>
            <input
              id="pilot-name-input"
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="e.g. Brian, Amina, Jaymo, Wanjiru..."
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            {errorMsg && <p className="mt-1 text-xs font-medium text-rose-400">{errorMsg}</p>}
          </div>

          {/* Radio Callsign */}
          <div>
            <label htmlFor="pilot-callsign-input" className="mb-1.5 block text-xs font-semibold text-slate-200">
              Radio Callsign
            </label>
            <input
              id="pilot-callsign-input"
              type="text"
              maxLength={18}
              value={callsign}
              onChange={(e) => setCallsign(e.target.value)}
              placeholder="Simba 254"
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CALLSIGN_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCallsign(preset)}
                  className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold ${
                    callsign === preset
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Home County */}
          <div>
            <label htmlFor="pilot-county-select" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <MapPin className="h-3.5 w-3.5 text-emerald-400" />
              <span>Home County (Rep Your 254)</span>
            </label>
            <select
              id="pilot-county-select"
              value={homeCounty}
              onChange={(e) => setHomeCounty(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
            >
              {KENYA_47_COUNTIES.map((ct) => (
                <option key={ct.countyId} value={ct.countyName}>
                  {String(ct.countyNumber).padStart(2, '0')} · {ct.countyName} ({ct.capitalTown})
                </option>
              ))}
            </select>
          </div>

          {/* Squad Vibe */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-200">
              Choose Your Vibe
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {VIBE_OPTIONS.map((v) => {
                const active = favoriteVibe === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setFavoriteVibe(v.id)}
                    className={`flex min-h-[54px] flex-col justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {v.id === 'stunt' ? (
                        <Flame className="h-3.5 w-3.5 text-amber-400" />
                      ) : v.id === 'explorer' ? (
                        <Compass className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                      )}
                      <span>{v.label}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{v.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-slate-950 shadow-lg hover:bg-amber-400 active:scale-[0.99]"
          >
            <PlaneTakeoff className="h-4 w-4" />
            <span>Step Onto Wilson Runway</span>
          </button>
        </form>
      </div>
    </div>
  );
};
