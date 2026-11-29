import React, { useMemo, useState } from 'react';
import {
  Coffee,
  MessageSquare,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { buildContextualNpcDialogue } from '../game/questSystem';
import {
  AircraftConfig,
  CrowdPersonHandle,
  DynamicScenario,
  NpcCharacter,
  PilotProgress,
  PlayerProfile,
  TelemetryState,
  TimeOfDay,
} from '../game/types';

export type NpcInteractionTarget =
  | { kind: 'named'; npc: NpcCharacter }
  | { kind: 'crowd'; person: CrowdPersonHandle };

interface NpcInteractionModalProps {
  target: NpcInteractionTarget;
  playerProfile: PlayerProfile;
  telemetry: TelemetryState;
  aircraft: AircraftConfig;
  progress: PilotProgress;
  activeScenario: DynamicScenario | null;
  timeOfDay: TimeOfDay;
  onSpeakLine: (text: string, tone: 'greeting' | 'cheer' | 'warn', seed: number) => void;
  onPlaySparSfx: (kind: 'jab' | 'heavy' | 'roast' | 'block' | 'ko') => void;
  onPlayClick: () => void;
  onRewardOutcome: (payload: {
    xp: number;
    credits: number;
    staminaDelta?: number;
    bondDelta?: number;
    kind: 'talk' | 'great' | 'weird' | 'fight_win' | 'fight_loss';
    label: string;
  }) => void;
  onTrackNpcMission?: (npcId: string) => void;
  onClose: () => void;
}

type InteractTab = 'talk' | 'great' | 'weird' | 'fight';

interface WeirdScenarioDef {
  id: string;
  title: string;
  prompt: string;
  choices: Array<{
    label: string;
    outcome: string;
    xp: number;
    credits: number;
    staminaDelta: number;
    tone: 'cheer' | 'warn';
  }>;
}

const WEIRD_ENCOUNTERS: WeirdScenarioDef[] = [
  {
    id: 'kanjo_sticker',
    title: 'Mystery Propeller Sticker Fee',
    prompt:
      'Squints at your spinner cone with an official clipboard: "Boss, city council rule 42B says any spinning fan blades parked near a stage owe two hundred bob sticker fee!"',
    choices: [
      {
        label: 'Out-Sheng Them Back',
        outcome: '"Wacha story boss, hii ndege iko na permit ya Anga Kuu!" They laugh and slip you 80 CR for the comedy.',
        xp: 45,
        credits: 80,
        staminaDelta: 4,
        tone: 'cheer',
      },
      {
        label: 'Trade a Mandazi & Smile',
        outcome: 'They accept a warm mandazi instantly and stamp your logbook as VIP Crew!',
        xp: 55,
        credits: 50,
        staminaDelta: 8,
        tone: 'cheer',
      },
      {
        label: 'Do a Backflip Instead',
        outcome: 'Crowd goes wild! Zero fees charged, pure Muthurwa hype!',
        xp: 60,
        credits: 65,
        staminaDelta: -4,
        tone: 'cheer',
      },
    ],
  },
  {
    id: 'ostrich_goggles',
    title: 'Runaway Aviator Goggles Heist',
    prompt:
      'Points frantically toward the bush fence: "Weh!! A tall ostrich just sprinted off wearing someone’s spare aviator shades—help me bargain or distract it!"',
    choices: [
      {
        label: 'Wave Kenyan Chai Cup',
        outcome: 'The ostrich drops the shades cleanly and trots off—owner tips you big!',
        xp: 55,
        credits: 95,
        staminaDelta: 5,
        tone: 'cheer',
      },
      {
        label: 'Mimic Aircraft Engine',
        outcome: 'Your loud propeller impression confuses the bird completely. Weirdest W ever!',
        xp: 70,
        credits: 70,
        staminaDelta: -2,
        tone: 'warn',
      },
    ],
  },
  {
    id: 'boda_takeoff',
    title: 'Air-Stage Matatu Shortcut',
    prompt:
      'Leans in whispering seriously: "Niaje, Mombasa Road traffic is cooked. Can you drop me at Muthurwa stage? I have fifty bob and two ripe mangoes!"',
    choices: [
      {
        label: 'Accept the Two Mangoes',
        outcome: 'You take the sweet coast mangoes (+18 stamina) and share a wild story with the crowd!',
        xp: 50,
        credits: 60,
        staminaDelta: 18,
        tone: 'cheer',
      },
      {
        label: 'Promise a Low Flyby Wave',
        outcome: 'Deal struck! The whole bus stage promises to cheer next time you fly overhead.',
        xp: 65,
        credits: 85,
        staminaDelta: 2,
        tone: 'cheer',
      },
    ],
  },
  {
    id: 'kplc_jumpstart',
    title: 'Transformer Jumpstart Request',
    prompt:
      'Holds two giant jumper cables: "Maze, Kenya Power blinked three times—can we borrow your plane battery just to wake the stereo at our kibanda?"',
    choices: [
      {
        label: 'Teach Avionics Safety First',
        outcome: 'True TUK engineering flex! You wire a safe portable speaker bank instead.',
        xp: 75,
        credits: 100,
        staminaDelta: 4,
        tone: 'cheer',
      },
      {
        label: 'Rev Engine for Bass Beat',
        outcome: 'Your twin exhaust rumbles at 120 BPM—crowd turns it into an impromptu street cypher!',
        xp: 60,
        credits: 80,
        staminaDelta: 6,
        tone: 'cheer',
      },
    ],
  },
];

const ROAST_LINES = [
  '“Your landing flare bounces higher than Matatu suspension on Jogoo Road!”',
  '“Even a sleepy weaverbird checks wind direction better than your left jab!”',
  '“Wait—did you buy your footwork on credit at Gikomba?”',
  '“My grandma’s charcoal jiko heats up faster than your counter-punch!”',
];

export const NpcInteractionModal: React.FC<NpcInteractionModalProps> = ({
  target,
  playerProfile,
  telemetry,
  aircraft,
  progress,
  activeScenario,
  timeOfDay,
  onSpeakLine,
  onPlaySparSfx,
  onPlayClick,
  onRewardOutcome,
  onTrackNpcMission,
  onClose,
}) => {
  const [tab, setTab] = useState<InteractTab>('talk');
  const [dialogueLog, setDialogueLog] = useState<string[]>([]);
  const [greatCooldown, setGreatCooldown] = useState<string | null>(null);

  const playerName = playerProfile.name.trim() || 'Captain';
  const playerCounty = playerProfile.homeCounty || 'Nairobi County';

  const displayInfo = useMemo(() => {
    if (target.kind === 'named') {
      const ctx = buildContextualNpcDialogue(
        target.npc,
        telemetry,
        aircraft,
        progress,
        activeScenario,
        timeOfDay,
        playerProfile
      );
      return {
        name: target.npc.name,
        role: target.npc.role,
        location: target.npc.locationName,
        shirtColor: target.npc.shirtColor,
        skinTone: target.npc.skinTone,
        initialLine: ctx.reactionLine,
        activityLine: ctx.activityLine,
        tipLine: ctx.tipLine,
        namedNpcId: target.npc.id,
      };
    }
    return {
      name: target.person.label,
      role: target.person.role,
      location: target.person.locationName,
      shirtColor: '#0284c7',
      skinTone: '#5a3622',
      initialLine: `Niaje ${playerName} from ${playerCounty}! Seeing you right here at ${target.person.locationName} is elite!`,
      activityLine: target.person.activity || `Hanging out by ${target.person.locationName}.`,
      tipLine: 'Watch out for matatus, herds, and open craters when running around on foot!',
      namedNpcId: null,
    };
  }, [target, telemetry, aircraft, progress, activeScenario, timeOfDay, playerProfile, playerName, playerCounty]);

  // Weird encounter seed per modal open
  const [weirdIdx, setWeirdIdx] = useState(() =>
    Math.abs(displayInfo.name.charCodeAt(0) + Math.round(telemetry.posX)) % WEIRD_ENCOUNTERS.length
  );
  const [weirdResolvedText, setWeirdResolvedText] = useState<string | null>(null);

  // Sparring / Fighting state
  const [playerHp, setPlayerHp] = useState(100);
  const [npcHp, setNpcHp] = useState(100);
  const [hype, setHype] = useState(25);
  const [guardUp, setGuardUp] = useState(false);
  const [npcStunned, setNpcStunned] = useState(false);
  const [fightFeed, setFightFeed] = useState<string[]>([
    `${displayInfo.name} squares up jokingly: "Let’s see if ${playerName} throws hands as clean as you fly!"`,
  ]);
  const [fightResult, setFightResult] = useState<'active' | 'won' | 'lost'>('active');

  const weirdScenario = WEIRD_ENCOUNTERS[weirdIdx % WEIRD_ENCOUNTERS.length];

  const handleTalkChoice = (style: 'salaam' | 'sheng' | 'flex' | 'tea') => {
    onPlayClick();
    let reply = '';
    const seed = Math.round(Date.now() / 100);
    if (style === 'salaam') {
      reply = `“Shikamoo na heshima, ${playerName}! Folks in ${playerCounty} raised a disciplined captain. Stay safe across all 47 counties!”`;
    } else if (style === 'sheng') {
      reply = `“Weh ${playerName}, uko fiti mbaya! ${playerProfile.callsign} ndio kusema hapa ${displayInfo.location} leo!”`;
    } else if (style === 'flex') {
      reply = `“Haha ${playerName}, calm down with that ${aircraft.tailNumber} flex! Though honestly, watching you touch down here gave the whole squad goosebumps!”`;
    } else {
      reply = `“Local tea from ${displayInfo.location}: word is the matatu DJ wants your callsign shouted out on Friday’s mix! Also check nearby craters for hidden views.”`;
    }
    setDialogueLog((prev) => [reply, ...prev].slice(0, 4));
    onSpeakLine(reply.replace(/[“”]/g, ''), 'greeting', seed);
    onRewardOutcome({
      xp: 22,
      credits: 20,
      bondDelta: 2,
      kind: 'talk',
      label: `Vibed with ${displayInfo.name}`,
    });
  };

  const handleGreatAction = (kind: 'chai' | 'selfie' | 'dance' | 'mentorship') => {
    onPlayClick();
    setGreatCooldown(kind);
    let line = '';
    let xp = 45;
    let credits = 60;
    let staminaDelta = 15;
    if (kind === 'chai') {
      line = `Shared piping hot Kenyan Chai & crisp maandazi with ${displayInfo.name}! (+25 Stamina)`;
      staminaDelta = 25;
      credits = 45;
    } else if (kind === 'selfie') {
      line = `Snapped an epic rooftop & wingtip selfie with ${displayInfo.name}—${playerCounty} fans are liking it fast!`;
      xp = 55;
      credits = 75;
      staminaDelta = 8;
    } else if (kind === 'dance') {
      line = `Dropped a 10-second Afro-Benga shoulder shuffle with ${displayInfo.name} while the crowd clapped!`;
      xp = 60;
      credits = 70;
      staminaDelta = 12;
    } else {
      line = `Swapped flight routes and county stories with ${displayInfo.name}—earned solid aviation respect!`;
      xp = 70;
      credits = 90;
      staminaDelta = 5;
    }
    setDialogueLog((prev) => [line, ...prev].slice(0, 4));
    onSpeakLine(line, 'cheer', Math.round(Date.now() / 100));
    onRewardOutcome({
      xp,
      credits,
      staminaDelta,
      bondDelta: 5,
      kind: 'great',
      label: `${displayInfo.name} High-Five`,
    });
  };

  const handleWeirdChoice = (choiceIdx: number) => {
    const chosen = weirdScenario.choices[choiceIdx];
    if (!chosen) return;
    onPlayClick();
    setWeirdResolvedText(chosen.outcome);
    onSpeakLine(chosen.outcome, chosen.tone, choiceIdx + weirdIdx);
    onRewardOutcome({
      xp: chosen.xp,
      credits: chosen.credits,
      staminaDelta: chosen.staminaDelta,
      bondDelta: 3,
      kind: 'weird',
      label: weirdScenario.title,
    });
  };

  const resetFight = () => {
    onPlayClick();
    setPlayerHp(100);
    setNpcHp(100);
    setHype(25);
    setGuardUp(false);
    setNpcStunned(false);
    setFightResult('active');
    setFightFeed([`Rematch! ${displayInfo.name} taps gloves: "Round two, ${playerName}!"`]);
  };

  const executeFightMove = (move: 'jab' | 'heavy' | 'roast' | 'guard') => {
    if (fightResult !== 'active') return;
    const rng = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

    let nextNpcHp = npcHp;
    let nextPlayerHp = playerHp;
    let nextHype = hype;
    let nextStun = npcStunned;
    let nextGuard = false;
    const newFeed: string[] = [];

    if (move === 'jab') {
      const dmg = rng(15, 22);
      nextNpcHp = Math.max(0, npcHp - dmg);
      nextHype = Math.min(100, hype + 22);
      onPlaySparSfx('jab');
      newFeed.push(`You land a clean Quick Jab for -${dmg} HP!`);
    } else if (move === 'heavy') {
      if (hype < 35) {
        onPlaySparSfx('block');
        newFeed.push('Not enough Hype (need 35%) for Flying Kick—land a Jab or Roast first!');
        setFightFeed((prev) => [...newFeed, ...prev].slice(0, 5));
        return;
      }
      const dmg = rng(28, 38);
      nextNpcHp = Math.max(0, npcHp - dmg);
      nextHype = Math.max(0, hype - 35);
      onPlaySparSfx('heavy');
      newFeed.push(`BOOM! Spinning Matatu Kick hits for -${dmg} HP!`);
    } else if (move === 'roast') {
      const roast = ROAST_LINES[Math.floor(Math.random() * ROAST_LINES.length)];
      const dmg = rng(10, 16);
      nextNpcHp = Math.max(0, npcHp - dmg);
      nextHype = Math.min(100, hype + 28);
      nextStun = true;
      onPlaySparSfx('roast');
      onSpeakLine(roast.replace(/[“”]/g, ''), 'cheer', dmg);
      newFeed.push(`Sheng Roast! ${roast} (-${dmg} HP & STUNNED!)`);
    } else {
      nextGuard = true;
      nextHype = Math.min(100, hype + 18);
      onPlaySparSfx('block');
      newFeed.push('Tight Wing-Block ready! Next strike cuts 75% damage and counters.');
    }

    if (nextNpcHp <= 0) {
      setNpcHp(0);
      setHype(nextHype);
      setFightResult('won');
      onPlaySparSfx('ko');
      const winLine = `Referee count done! ${displayInfo.name} laughs and raises your hand: "Sawa ${playerName}, you own this stage!"`;
      onSpeakLine(`${playerName} wins the stage spar! Mambo sawa!`, 'cheer', 99);
      setFightFeed([winLine, ...newFeed, ...fightFeed].slice(0, 6));
      onRewardOutcome({
        xp: 95,
        credits: 140,
        staminaDelta: -8,
        bondDelta: 4,
        kind: 'fight_win',
        label: `Spar Victory vs ${displayInfo.name}`,
      });
      return;
    }

    // NPC Turn
    if (nextStun) {
      nextStun = false;
      newFeed.push(`${displayInfo.name} is still laughing from your roast and misses their swing!`);
    } else {
      const rawNpcDmg = rng(11, 21);
      const actualDmg = nextGuard ? Math.max(3, Math.round(rawNpcDmg * 0.25)) : rawNpcDmg;
      nextPlayerHp = Math.max(0, playerHp - actualDmg);
      if (nextGuard) {
        const counterDmg = rng(7, 12);
        nextNpcHp = Math.max(0, nextNpcHp - counterDmg);
        newFeed.push(
          `Blocked ${displayInfo.name}'s hook (-${actualDmg} HP) and countered for -${counterDmg} HP!`
        );
      } else {
        newFeed.push(`${displayInfo.name} tags you with a cheeky uppercut (-${actualDmg} HP)!`);
      }
    }

    setNpcHp(nextNpcHp);
    setPlayerHp(nextPlayerHp);
    setHype(nextHype);
    setGuardUp(nextGuard);
    setNpcStunned(nextStun);

    if (nextNpcHp <= 0) {
      setFightResult('won');
      onPlaySparSfx('ko');
      setFightFeed([
        `Counter KO! ${displayInfo.name} bows laughing: "Respect, ${playerName}!"`,
        ...newFeed,
        ...fightFeed,
      ].slice(0, 6));
      onRewardOutcome({
        xp: 95,
        credits: 140,
        staminaDelta: -8,
        bondDelta: 4,
        kind: 'fight_win',
        label: `Counter Victory vs ${displayInfo.name}`,
      });
    } else if (nextPlayerHp <= 0) {
      setFightResult('lost');
      onPlaySparSfx('heavy');
      const lossLine = `Dropped next to the kibanda! ${displayInfo.name} helps you up and buys you cold soda.`;
      onSpeakLine(`Haha! Good spar ${playerName}, let us grab soda!`, 'warn', 77);
      setFightFeed([lossLine, ...newFeed, ...fightFeed].slice(0, 6));
      onRewardOutcome({
        xp: 35,
        credits: 30,
        staminaDelta: 12,
        bondDelta: 3,
        kind: 'fight_loss',
        label: `Good-Sport Spar vs ${displayInfo.name}`,
      });
    } else {
      setFightFeed([...newFeed, ...fightFeed].slice(0, 5));
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 font-display text-base font-bold text-white"
              style={{
                background: `linear-gradient(135deg, ${displayInfo.shirtColor}, ${displayInfo.skinTone})`,
              }}
            >
              {displayInfo.name
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(0, 2)}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-white">
                {displayInfo.name}
              </h2>
              <p className="truncate text-xs text-slate-400">
                {displayInfo.role} · {displayInfo.location}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Close Character Interaction"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4 Action Tabs */}
        <div className="grid grid-cols-4 gap-1.5 border-b border-white/10 bg-slate-900/60 p-2">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setTab('talk');
            }}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'talk' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            <span>Talk</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setTab('great');
            }}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'great' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Coffee className="h-4 w-4" />
            <span>Great Vibe</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setTab('weird');
            }}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'weird' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Weird 254</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setTab('fight');
            }}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
              tab === 'fight' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Swords className="h-4 w-4" />
            <span>Spar / Fight</span>
          </button>
        </div>

        {/* Body */}
        <div className="sky-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {tab === 'talk' && (
            <>
              <div className="space-y-2 rounded-xl border border-white/10 bg-slate-900/75 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-sky-300">
                    Doing right now: {displayInfo.activityLine}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSpeakLine(displayInfo.initialLine, 'greeting', 3)}
                    className="flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Speak</span>
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-white">“{displayInfo.initialLine}”</p>
                <p className="text-xs text-amber-300">Tip: {displayInfo.tipLine}</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleTalkChoice('salaam')}
                  className="min-h-[46px] rounded-xl border border-white/12 bg-slate-900 px-3 text-left text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Greet Respectfully
                  <span className="mt-0.5 block text-[11px] font-normal text-slate-400">Warm Kenyan Salaam</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTalkChoice('sheng')}
                  className="min-h-[46px] rounded-xl border border-white/12 bg-slate-900 px-3 text-left text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Drop 254 Sheng
                  <span className="mt-0.5 block text-[11px] font-normal text-slate-400">Youth banter &amp; vibe</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTalkChoice('flex')}
                  className="min-h-[46px] rounded-xl border border-white/12 bg-slate-900 px-3 text-left text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Brag About {aircraft.tailNumber}
                  <span className="mt-0.5 block text-[11px] font-normal text-slate-400">Friendly pilot flex</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTalkChoice('tea')}
                  className="min-h-[46px] rounded-xl border border-white/12 bg-slate-900 px-3 text-left text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Ask Street Gossip
                  <span className="mt-0.5 block text-[11px] font-normal text-slate-400">Latest county buzz</span>
                </button>
              </div>

              {dialogueLog.length > 0 && (
                <div className="space-y-2 rounded-xl border border-white/10 bg-slate-900/50 p-3">
                  {dialogueLog.map((entry, idx) => (
                    <p key={idx} className="text-xs leading-relaxed text-slate-200">
                      {entry}
                    </p>
                  ))}
                </div>
              )}

              {displayInfo.namedNpcId && onTrackNpcMission && (
                <button
                  type="button"
                  onClick={() => {
                    onTrackNpcMission(displayInfo.namedNpcId!);
                    onClose();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Track {displayInfo.name}&apos;s Mission
                </button>
              )}
            </>
          )}

          {tab === 'great' && (
            <>
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/8 p-4">
                <h3 className="text-sm font-bold text-white">Good Kenyan Energy</h3>
                <p className="mt-1 text-xs text-slate-300">
                  Link up with {displayInfo.name} for positive rewards, stamina recovery, and local crew respect.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleGreatAction('chai')}
                  className={`flex min-h-[56px] flex-col justify-center rounded-xl border p-3 text-left ${
                    greatCooldown === 'chai'
                      ? 'border-emerald-400 bg-emerald-500/15'
                      : 'border-white/12 bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs font-bold text-white">Share Hot Chai &amp; Mandazi</span>
                  <span className="mt-0.5 text-[11px] text-emerald-300">+25 Stamina · +45 XP · +45 CR</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGreatAction('selfie')}
                  className={`flex min-h-[56px] flex-col justify-center rounded-xl border p-3 text-left ${
                    greatCooldown === 'selfie'
                      ? 'border-emerald-400 bg-emerald-500/15'
                      : 'border-white/12 bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs font-bold text-white">Squad Wingtip Selfie</span>
                  <span className="mt-0.5 text-[11px] text-sky-300">+55 XP · +75 CR</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGreatAction('dance')}
                  className={`flex min-h-[56px] flex-col justify-center rounded-xl border p-3 text-left ${
                    greatCooldown === 'dance'
                      ? 'border-emerald-400 bg-emerald-500/15'
                      : 'border-white/12 bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs font-bold text-white">Afro-Benga Shoulder Jam</span>
                  <span className="mt-0.5 text-[11px] text-amber-300">+60 XP · +70 CR · +12 Stamina</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGreatAction('mentorship')}
                  className={`flex min-h-[56px] flex-col justify-center rounded-xl border p-3 text-left ${
                    greatCooldown === 'mentorship'
                      ? 'border-emerald-400 bg-emerald-500/15'
                      : 'border-white/12 bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs font-bold text-white">Swap Aviation &amp; County Tips</span>
                  <span className="mt-0.5 text-[11px] text-emerald-300">+70 XP · +90 CR</span>
                </button>
              </div>

              {dialogueLog.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-slate-900/60 p-3 text-xs text-slate-200">
                  {dialogueLog[0]}
                </div>
              )}
            </>
          )}

          {tab === 'weird' && (
            <>
              <div className="space-y-3 rounded-xl border border-amber-400/30 bg-slate-900/80 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-amber-300">{weirdScenario.title}</h3>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setWeirdIdx((v) => (v + 1) % WEIRD_ENCOUNTERS.length);
                      setWeirdResolvedText(null);
                    }}
                    className="min-h-[34px] rounded-lg border border-white/15 bg-slate-800 px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    New Weird Moment
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-100">{weirdScenario.prompt}</p>

                {!weirdResolvedText ? (
                  <div className="space-y-2 pt-1">
                    {weirdScenario.choices.map((ch, idx) => (
                      <button
                        key={ch.label}
                        type="button"
                        onClick={() => handleWeirdChoice(idx)}
                        className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 text-left text-xs font-semibold text-white hover:bg-amber-500/20"
                      >
                        <span>{ch.label}</span>
                        <span className="font-mono-tabular text-[11px] text-amber-300">
                          +{ch.credits} CR
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-100">
                    {weirdResolvedText}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'fight' && (
            <>
              {/* HP & Hype Bars */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-3.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span className="truncate">{playerName}</span>
                    <span className="font-mono-tabular text-emerald-300">{playerHp} HP</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-emerald-400 transition-all"
                      style={{ width: `${playerHp}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-amber-300">
                    <span>Hype Meter</span>
                    <span className="font-mono-tabular">{hype}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${hype}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span className="truncate">{displayInfo.name}</span>
                    <span className="font-mono-tabular text-rose-300">{npcHp} HP</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-rose-500 transition-all"
                      style={{ width: `${npcHp}%` }}
                    />
                  </div>
                  <div className="mt-2 text-[11px] text-slate-400">
                    {npcStunned
                      ? 'Status: Stunned by Sheng Roast!'
                      : guardUp
                        ? 'Your Wing-Guard is raised!'
                        : 'Friendly Airfield Sparring Rules'}
                  </div>
                </div>
              </div>

              {/* Combat Controls */}
              {fightResult === 'active' ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => executeFightMove('jab')}
                    className="flex min-h-[50px] flex-col justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 text-left hover:bg-sky-500/25 active:scale-[0.98]"
                  >
                    <span className="text-xs font-bold text-white">Quick Jab</span>
                    <span className="text-[11px] text-sky-200">15–22 dmg · +22% Hype</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => executeFightMove('roast')}
                    className="flex min-h-[50px] flex-col justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 text-left hover:bg-amber-500/25 active:scale-[0.98]"
                  >
                    <span className="flex items-center gap-1 text-xs font-bold text-white">
                      <Zap className="h-3.5 w-3.5 text-amber-300" />
                      <span>Sheng Roast</span>
                    </span>
                    <span className="text-[11px] text-amber-200">Stuns foe + spoken burn!</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => executeFightMove('heavy')}
                    className={`flex min-h-[50px] flex-col justify-center rounded-xl border px-3 text-left active:scale-[0.98] ${
                      hype >= 35
                        ? 'border-rose-400 bg-rose-600 text-white hover:bg-rose-500'
                        : 'border-white/10 bg-slate-900/60 text-slate-400'
                    }`}
                  >
                    <span className="text-xs font-bold">Spinning Stage Kick</span>
                    <span className="text-[11px] opacity-90">Needs 35% Hype · 28–38 dmg</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => executeFightMove('guard')}
                    className="flex min-h-[50px] flex-col justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 text-left hover:bg-emerald-500/25 active:scale-[0.98]"
                  >
                    <span className="flex items-center gap-1 text-xs font-bold text-white">
                      <Shield className="h-3.5 w-3.5 text-emerald-300" />
                      <span>Guard &amp; Counter</span>
                    </span>
                    <span className="text-[11px] text-emerald-200">Cuts 75% hit + counter-jab</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5">
                  <div className="text-sm font-bold text-white">
                    {fightResult === 'won'
                      ? `Victory! You earned +95 XP & +140 CR!`
                      : `Good Sport Finish! Earned +35 XP & Soda Recovery!`}
                  </div>
                  <button
                    type="button"
                    onClick={resetFight}
                    className="flex min-h-[44px] items-center justify-center rounded-xl bg-amber-500 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Run Back Friendly Rematch
                  </button>
                </div>
              )}

              {/* Play-by-Play Feed */}
              <div className="space-y-1.5 rounded-xl border border-white/10 bg-slate-900/60 p-3">
                {fightFeed.map((entry, idx) => (
                  <p key={idx} className="text-xs leading-snug text-slate-200">
                    {entry}
                  </p>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
