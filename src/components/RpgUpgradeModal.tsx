import React from 'react';
import { Award, ShieldCheck, Wrench, X, Zap } from 'lucide-react';
import { getPilotRank, UPGRADE_INFO, xpForNextLevel } from '../game/questSystem';
import { PilotProgress, UpgradeKey } from '../game/types';

interface RpgUpgradeModalProps {
  progress: PilotProgress;
  onUpgradeStat: (key: UpgradeKey, cost: number) => void;
  onUnlockPerk: (perk: keyof PilotProgress['perks'], cost: number) => void;
  onClose: () => void;
}

const PERKS: Array<{
  key: keyof PilotProgress['perks'];
  label: string;
  desc: string;
  cost: number;
  minLevel: number;
}> = [
  {
    key: 'thermalMastery',
    label: 'Thermal Mastery',
    desc: '+30% XP & Credits bonus when resolving sky scenarios and thermals.',
    cost: 320,
    minLevel: 2,
  },
  {
    key: 'crosswindStability',
    label: 'Crosswind Stability',
    desc: 'Reduces Nairobi squall turbulence buffeting by 58%.',
    cost: 380,
    minLevel: 3,
  },
  {
    key: 'precisionGimbal',
    label: 'Precision Gimbal Lock',
    desc: '+30% wider wildlife & rescue scan capture radius.',
    cost: 420,
    minLevel: 3,
  },
];

export const RpgUpgradeModal: React.FC<RpgUpgradeModalProps> = ({
  progress,
  onUpgradeStat,
  onUnlockPerk,
  onClose,
}) => {
  const nextXp = xpForNextLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / nextXp) * 100));

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/IMG_20251225_111021_0f06488c.jpg"
              alt="Pilot rank portrait"
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-xl border border-amber-400/40 object-cover"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                {getPilotRank(progress.level)} · Level {progress.level}
              </h2>
              <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                <span className="font-mono-tabular text-amber-300">{progress.credits} Credits</span>
                <span>·</span>
                <span className="font-mono-tabular">
                  {progress.xp}/{nextXp} XP
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800"
            aria-label="Close Pilot Upgrades"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 pt-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        <div className="sky-scroll flex-1 space-y-6 overflow-y-auto p-6">
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Wrench className="h-4 w-4 text-amber-400" />
              <span>Aircraft Engineering Upgrades</span>
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(Object.keys(UPGRADE_INFO) as UpgradeKey[]).map((key) => {
                const info = UPGRADE_INFO[key];
                const tier = progress.upgrades[key];
                const maxed = tier >= 5;
                const cost = info.baseCost * tier;
                const canAfford = progress.credits >= cost;
                return (
                  <div
                    key={key}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-slate-900/75 p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{info.label}</span>
                        <span className="font-mono-tabular text-xs font-semibold text-amber-300">
                          Tier {tier}/5
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        {info.description}
                      </p>
                      <div className="mt-2 flex gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            className={`h-1.5 flex-1 rounded-sm ${
                              n <= tier ? 'bg-amber-400' : 'bg-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={maxed || !canAfford}
                      onClick={() => onUpgradeStat(key, cost)}
                      className="mt-3 flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>{maxed ? 'Max Tier' : `Upgrade · ${cost} CR`}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Award className="h-4 w-4 text-sky-400" />
              <span>Pilot Skill Perks</span>
            </h3>
            <div className="space-y-2.5">
              {PERKS.map((perk) => {
                const unlocked = progress.perks[perk.key];
                const levelOk = progress.level >= perk.minLevel;
                const canBuy = !unlocked && levelOk && progress.credits >= perk.cost;
                return (
                  <div
                    key={perk.key}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/75 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-white">
                        <ShieldCheck className="h-4 w-4 text-sky-400" />
                        <span>{perk.label}</span>
                        <span className="font-mono-tabular text-[11px] font-normal text-slate-400">
                          Req. Lv {perk.minLevel}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{perk.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onUnlockPerk(perk.key, perk.cost)}
                      className={`min-h-[38px] shrink-0 rounded-lg px-4 text-xs font-bold ${
                        unlocked
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500'
                      }`}
                    >
                      {unlocked ? 'Active' : `Unlock · ${perk.cost} CR`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
