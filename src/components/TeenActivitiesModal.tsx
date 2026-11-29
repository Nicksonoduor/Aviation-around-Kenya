import React, { useEffect, useRef, useState } from 'react';
import { Award, Flame, HelpCircle, Music, Play, Utensils, X } from 'lucide-react';
import { PilotProgress, PlayerProfile } from '../game/types';

interface TeenActivitiesModalProps {
  playerProfile: PlayerProfile;
  progress: PilotProgress;
  onPlayTap: (lane: number, hit: boolean) => void;
  onPlayClick: () => void;
  onCompleteActivity: (xp: number, credits: number, staminaDelta: number, label: string) => void;
  onClose: () => void;
}

type ActivityTab = 'beat' | 'mutura' | 'trivia';

// --- Mini-Game 2: Mutura & Chai Rush ---
interface StreetOrder {
  id: number;
  item: 'mutura' | 'chai' | 'smokie' | 'mandazi';
  label: string;
  customer: string;
}

const FOOD_MENU: Array<{ id: StreetOrder['item']; label: string; tip: string }> = [
  { id: 'mutura', label: 'Hot Mutura', tip: 'Kachumbari + spice' },
  { id: 'smokie', label: 'Smokie Pasua', tip: 'Sauce + kachumbari' },
  { id: 'chai', label: 'Kenyan Chai', tip: 'Ginger & cardamom' },
  { id: 'mandazi', label: 'Warm Mandazi', tip: 'Fresh coconut puff' },
];

const CUSTOMERS = ['Kamau', 'Wanjiku', 'Kevin', 'Achieng', 'Shiro', 'Oti', 'Njoro', 'Faith'];

// --- Mini-Game 3: Sheng & 254 Squad Trivia ---
interface TriviaQuestion {
  q: string;
  options: string[];
  answerIdx: number;
  fact: string;
}

const TRIVIA_BANK: TriviaQuestion[] = [
  {
    q: 'In Kenyan Sheng slang, what does "Niaje wasee" mean?',
    options: ['Goodbye strangers', 'What is up, squad / people', 'Where is the airport', 'Watch the engine temp'],
    answerIdx: 1,
    fact: '"Niaje wasee" is everyday Kenyan youth greeting meaning "How is it going, guys?"',
  },
  {
    q: 'Which Kenyan airport shares the ICAO code HKNW right beside Nairobi National Park?',
    options: ['Eldoret International', 'Wilson Airport', 'Kisumu International', 'Malindi Airfield'],
    answerIdx: 1,
    fact: 'Wilson Airport (HKNW) is East Africa’s busiest light-aircraft & safari hub.',
  },
  {
    q: 'What does a Kenyan teen mean when they call a matatu a "Nganya"?',
    options: [
      'An old bicycle',
      'A tricked-out matatu with loud art & sound',
      'A cargo freight train',
      'A quiet library bus',
    ],
    answerIdx: 1,
    fact: 'Nganyas are Nairobi’s famous graffiti-painted matatus packed with DJ screens and subwoofers.',
  },
  {
    q: 'How many counties make up the Republic of Kenya?',
    options: ['38', '42', '47', '54'],
    answerIdx: 2,
    fact: 'Kenya has 47 counties, from County 001 (Mombasa) to County 047 (Nairobi).',
  },
  {
    q: 'If someone asks for "Smokie Pasua" at a street trolley, what is inside?',
    options: [
      'Grilled sausage split open with kachumbari',
      'Boiled egg with honey',
      'Fried fish stew',
      'Cold mango juice',
    ],
    answerIdx: 0,
    fact: 'Smokie Pasua is Kenya’s undefeated evening street snack—split sausage loaded with tomato-onion kachumbari!',
  },
  {
    q: 'Which caldera in Nakuru County is famous for vast geothermal steam vents nearby?',
    options: ['Mt. Elgon', 'Menengai & Hell’s Gate', 'Tsavo Ridge', 'Lamu Dunes'],
    answerIdx: 1,
    fact: 'Nakuru County hosts both Menengai Caldera and Hell’s Gate / Olkaria geothermal valleys.',
  },
];

// --- Mini-Game 1: 254 Beat Drop (4-lane Rhythm) ---
interface BeatNote {
  id: number;
  lane: number; // 0..3
  y: number; // 0..100
  hit?: boolean;
}

export const TeenActivitiesModal: React.FC<TeenActivitiesModalProps> = ({
  playerProfile,
  progress,
  onPlayTap,
  onPlayClick,
  onCompleteActivity,
  onClose,
}) => {
  const [tab, setTab] = useState<ActivityTab>('beat');
  const playerName = playerProfile.name.trim() || 'Captain';

  // --- State for 254 Beat Drop ---
  const [beatActive, setBeatActive] = useState(false);
  const [beatTimeLeft, setBeatTimeLeft] = useState(25);
  const [beatScore, setBeatScore] = useState(0);
  const [beatCombo, setBeatCombo] = useState(0);
  const [beatJudge, setBeatJudge] = useState('Tap pads when notes enter the amber zone!');
  const [beatNotes, setBeatNotes] = useState<BeatNote[]>([]);
  const noteIdRef = useRef(1);

  useEffect(() => {
    if (!beatActive) return;
    const tickId = window.setInterval(() => {
      setBeatNotes((prev) =>
        prev
          .map((n) => ({ ...n, y: n.y + 5.6 }))
          .filter((n) => n.y <= 104 && !n.hit)
      );
    }, 50);

    const spawnId = window.setInterval(() => {
      const lane = Math.floor(Math.random() * 4);
      noteIdRef.current += 1;
      setBeatNotes((prev) => [...prev, { id: noteIdRef.current, lane, y: 2 }]);
    }, 440);

    const timerId = window.setInterval(() => {
      setBeatTimeLeft((sec) => {
        if (sec <= 1) {
          setBeatActive(false);
          return 0;
        }
        return sec - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(tickId);
      window.clearInterval(spawnId);
      window.clearInterval(timerId);
    };
  }, [beatActive]);

  // Reward once Beat round finishes
  const beatPrevActive = useRef(false);
  useEffect(() => {
    if (beatPrevActive.current && !beatActive && beatTimeLeft === 0) {
      const xp = Math.max(30, Math.round(beatScore * 0.45));
      const credits = Math.max(40, Math.round(beatScore * 0.65));
      onCompleteActivity(xp, credits, 6, `254 Beat Drop (${beatScore} pts)`);
      setBeatJudge(`Set complete! ${beatScore} pts banked!`);
    }
    beatPrevActive.current = beatActive;
  }, [beatActive, beatTimeLeft, beatScore, onCompleteActivity]);

  const handleBeatTap = (lane: number) => {
    if (!beatActive) return;
    setBeatNotes((prev) => {
      const target = prev.find((n) => !n.hit && n.lane === lane && n.y >= 62 && n.y <= 98);
      if (!target) {
        onPlayTap(lane, false);
        setBeatCombo(0);
        setBeatJudge('Early / Miss — watch the beat line!');
        return prev;
      }
      const perfect = target.y >= 74 && target.y <= 90;
      onPlayTap(lane, true);
      setBeatCombo((c) => {
        const nextC = c + 1;
        setBeatScore((s) => s + (perfect ? 20 : 12) + Math.min(20, nextC * 2));
        return nextC;
      });
      setBeatJudge(perfect ? 'SAFI!! Perfect Drop!' : 'POA! Clean Beat!');
      return prev.map((n) => (n.id === target.id ? { ...n, hit: true } : n));
    });
  };

  useEffect(() => {
    if (tab !== 'beat' || !beatActive) return;
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, number> = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
      if (e.code in map) handleBeatTap(map[e.code]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // --- State for Mutura & Chai Rush ---
  const [rushActive, setRushActive] = useState(false);
  const [rushTimeLeft, setRushTimeLeft] = useState(25);
  const [rushScore, setRushScore] = useState(0);
  const [rushOrders, setRushOrders] = useState<StreetOrder[]>([]);
  const orderIdRef = useRef(1);

  const makeRandomOrder = (): StreetOrder => {
    orderIdRef.current += 1;
    const item = FOOD_MENU[Math.floor(Math.random() * FOOD_MENU.length)];
    const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    return { id: orderIdRef.current, item: item.id, label: item.label, customer };
  };

  useEffect(() => {
    if (!rushActive) return;
    const timer = window.setInterval(() => {
      setRushTimeLeft((t) => {
        if (t <= 1) {
          setRushActive(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rushActive]);

  const rushPrevActive = useRef(false);
  useEffect(() => {
    if (rushPrevActive.current && !rushActive && rushTimeLeft === 0) {
      const xp = Math.max(25, rushScore * 6);
      const credits = Math.max(35, rushScore * 10);
      onCompleteActivity(xp, credits, 15, `Mutura & Chai Rush (${rushScore} served)`);
    }
    rushPrevActive.current = rushActive;
  }, [rushActive, rushTimeLeft, rushScore, onCompleteActivity]);

  const handleServeFood = (foodId: StreetOrder['item']) => {
    if (!rushActive || rushOrders.length === 0) return;
    const first = rushOrders[0];
    if (first.item === foodId) {
      onPlayTap(2, true);
      setRushScore((s) => s + 1);
      setRushOrders((prev) => [...prev.slice(1), makeRandomOrder()]);
    } else {
      onPlayTap(0, false);
      setRushScore((s) => Math.max(0, s - 1));
    }
  };

  // --- State for Sheng & 254 Trivia ---
  const [triviaIdx, setTriviaIdx] = useState(0);
  const [triviaStreak, setTriviaStreak] = useState(0);
  const [triviaResultMsg, setTriviaResultMsg] = useState<string | null>(null);
  const currentTrivia = TRIVIA_BANK[triviaIdx % TRIVIA_BANK.length];

  const handleTriviaPick = (idx: number) => {
    if (triviaResultMsg) return;
    const correct = idx === currentTrivia.answerIdx;
    onPlayTap(idx, correct);
    if (correct) {
      const nextStreak = triviaStreak + 1;
      setTriviaStreak(nextStreak);
      setTriviaResultMsg(`Safi! ${currentTrivia.fact}`);
      onCompleteActivity(35 + nextStreak * 8, 50 + nextStreak * 12, 4, '254 Trivia Correct');
    } else {
      setTriviaStreak(0);
      setTriviaResultMsg(`Karibu! Answer: ${currentTrivia.options[currentTrivia.answerIdx]}. ${currentTrivia.fact}`);
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/84 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                254 Squad Hangout &amp; Games
              </h2>
              <p className="text-xs text-slate-400">
                {playerName} · {progress.activitiesCompleted} activities played · {progress.credits} CR
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Close Squad Hangout"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Activity Switcher */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-slate-900/60 p-2">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setTab('beat');
            }}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'beat' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Music className="h-4 w-4" />
            <span>Beat Drop</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setTab('mutura');
            }}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'mutura' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Utensils className="h-4 w-4" />
            <span>Mutura Rush</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setTab('trivia');
            }}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'trivia' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            <span>Sheng Trivia</span>
          </button>
        </div>

        <div className="sky-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {tab === 'beat' && (
            <>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/75 px-4 py-3">
                <div>
                  <div className="text-xs font-bold text-white">Afro-Benga 4-Lane Drop</div>
                  <div className="text-[11px] text-amber-300">{beatJudge}</div>
                </div>
                <div className="text-right font-mono-tabular">
                  <div className="text-sm font-bold text-white">{beatScore} PTS</div>
                  <div className="text-[11px] text-slate-400">
                    {beatCombo}x · {beatTimeLeft}s
                  </div>
                </div>
              </div>

              {/* 4-Lane Track */}
              <div className="relative h-56 overflow-hidden rounded-xl border border-white/12 bg-slate-900">
                <div className="grid h-full grid-cols-4 divide-x divide-white/10">
                  {[0, 1, 2, 3].map((lane) => (
                    <div key={lane} className="relative h-full">
                      {beatNotes
                        .filter((n) => n.lane === lane)
                        .map((n) => (
                          <div
                            key={n.id}
                            className="absolute inset-x-3 h-4 rounded-md bg-amber-400 shadow"
                            style={{ top: `${n.y}%` }}
                          />
                        ))}
                    </div>
                  ))}
                </div>
                {/* Target hit zone line */}
                <div className="pointer-events-none absolute inset-x-0 top-[76%] h-7 border-y border-amber-400/60 bg-amber-500/12" />
              </div>

              <div className="grid grid-cols-4 gap-2">
                {['D · Bass', 'F · Snare', 'J · Guitar', 'K · Horn'].map((lbl, lane) => (
                  <button
                    key={lbl}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleBeatTap(lane);
                    }}
                    className="flex min-h-[52px] items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-xs font-bold text-amber-200 active:scale-95 active:bg-amber-500 active:text-slate-950"
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {!beatActive && (
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    setBeatScore(0);
                    setBeatCombo(0);
                    setBeatNotes([]);
                    setBeatTimeLeft(25);
                    setBeatJudge('Live! Tap notes when they hit the amber band!');
                    setBeatActive(true);
                  }}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <Play className="h-4 w-4" />
                  <span>{beatTimeLeft === 0 ? 'Play Another Set' : 'Start Beat Drop (25s)'}</span>
                </button>
              )}
            </>
          )}

          {tab === 'mutura' && (
            <>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/75 px-4 py-3">
                <div>
                  <div className="text-xs font-bold text-white">Kibanda Evening Rush</div>
                  <div className="text-[11px] text-emerald-300">
                    Serve the front customer’s exact order! (+Stamina &amp; Credits)
                  </div>
                </div>
                <div className="text-right font-mono-tabular">
                  <div className="text-sm font-bold text-white">{rushScore} Served</div>
                  <div className="text-[11px] text-slate-400">{rushTimeLeft}s left</div>
                </div>
              </div>

              {/* Active Queue */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-slate-900/60 p-3">
                {rushOrders.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    Press Start Kibanda Shift below to open evening orders!
                  </p>
                ) : (
                  rushOrders.slice(0, 3).map((ord, idx) => (
                    <div
                      key={ord.id}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                        idx === 0
                          ? 'border-emerald-400 bg-emerald-500/15 text-white'
                          : 'border-white/10 bg-slate-950/60 text-slate-400'
                      }`}
                    >
                      <span className="text-xs font-semibold">
                        {idx === 0 ? 'NEXT UP: ' : ''}
                        {ord.customer} wants <strong>{ord.label}</strong>
                      </span>
                      <span className="font-mono-tabular text-[11px]">#{idx + 1}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {FOOD_MENU.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!rushActive}
                    onClick={() => handleServeFood(item.id)}
                    className="flex min-h-[54px] flex-col justify-center rounded-xl border border-white/15 bg-slate-900 px-3.5 text-left hover:bg-emerald-500/20 disabled:opacity-45 active:scale-[0.98]"
                  >
                    <span className="text-xs font-bold text-white">{item.label}</span>
                    <span className="text-[11px] text-slate-400">{item.tip}</span>
                  </button>
                ))}
              </div>

              {!rushActive && (
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    setRushScore(0);
                    setRushTimeLeft(25);
                    setRushOrders([makeRandomOrder(), makeRandomOrder(), makeRandomOrder()]);
                    setRushActive(true);
                  }}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <Play className="h-4 w-4" />
                  <span>{rushTimeLeft === 0 ? 'Open Another Shift' : 'Start Kibanda Shift (25s)'}</span>
                </button>
              )}
            </>
          )}

          {tab === 'trivia' && (
            <>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/75 px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Award className="h-4 w-4 text-sky-300" />
                  <span>254 Slang, Counties &amp; Skies Quiz</span>
                </div>
                <span className="font-mono-tabular text-xs font-bold text-amber-300">
                  Streak: {triviaStreak}x
                </span>
              </div>

              <div className="space-y-3 rounded-xl border border-white/12 bg-slate-900/80 p-4">
                <p className="text-sm font-bold leading-snug text-white">{currentTrivia.q}</p>

                <div className="space-y-2">
                  {currentTrivia.options.map((opt, idx) => {
                    const isRight = triviaResultMsg && idx === currentTrivia.answerIdx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleTriviaPick(idx)}
                        className={`flex min-h-[46px] w-full items-center rounded-xl border px-3.5 text-left text-xs font-semibold ${
                          isRight
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                            : 'border-white/12 bg-slate-950/75 text-slate-100 hover:bg-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {triviaResultMsg && (
                  <div className="space-y-2.5 pt-1">
                    <p className="rounded-xl border border-sky-400/35 bg-sky-500/12 p-3 text-xs text-sky-100">
                      {triviaResultMsg}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onPlayClick();
                        setTriviaIdx((i) => (i + 1) % TRIVIA_BANK.length);
                        setTriviaResultMsg(null);
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-sky-500 text-xs font-bold text-slate-950 hover:bg-sky-400"
                    >
                      Next Question
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
