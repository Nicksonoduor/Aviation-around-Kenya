import { FlightMode, PlayerProfile, Quest, TelemetryState, WeatherMode } from './types';

export interface PilotJokeContext {
  eventType:
    | 'welcome'
    | 'periodic'
    | 'manual'
    | 'takeoff'
    | 'disembark'
    | 'board'
    | 'landing_smooth'
    | 'landing_hard'
    | 'mission_start'
    | 'mission_complete'
    | 'low_fuel'
    | 'weather'
    | 'landmark'
    | 'near_miss'
    | 'fight_win'
    | 'fight_loss'
    | 'weird'
    | 'activity';
  telemetry: TelemetryState;
  flightMode: FlightMode;
  activeQuest: Quest | null;
  weatherMode: WeatherMode;
  landmarkName?: string;
  playerProfile?: PlayerProfile;
}

const JOKES_ZERO_THROTTLE_IDLE = [
  'Zero throttle on Wilson tarmac—just vibing while Nairobi matatus below fight for one lane.',
  'Engine still at 0%. Even my campus alarm takes three snoozes before takeoff.',
  'Parked clean! Checking both wingtips like a careful conductor before Thika Road.',
  'Still on the ground—someone tell Mombasa Road traffic we already have the cheat code.',
  'Throttle at zero. Drinking mental Kenyan chai before KQ asks us for flight plan.',
  'Sitting calm on the runway. Fuel prices these days have me negotiating with gravity first.',
];

const JOKES_WALKING = [
  'Stepped out on foot! Honestly feels weird not paying a boda boda 150 bob for this distance.',
  'Walking around Kenya in aviator boots—my FitBit thinks I finally took New Year resolutions seriously.',
  'Out of the cockpit! Let me inspect these Kenyan craters and houses like a proper Chief Engineer.',
  'On foot patrol—at least here nobody is hooting behind me at a green light.',
  'Legs stretched! Better than being stuck three hours behind an overlapping lorry at Mlolongo.',
  'Walking across the runway like I own Wilson Airport—someone bring me smokie pasua!',
  'Foot patrol active. If I fall into a Rift sinkhole, tell Aunty Akinyi to save my chapos.',
  'Walking mode! Even Eldoret marathoners would respect this detour.',
];

const JOKES_TAKEOFF = [
  'V1, rotate! Tumeacha Nairobi jam chini kama bad vibes!',
  'Airborne! Goodbye potholes, goodbye overlapping ma3s, hello Kenyan sky!',
  'Wheels up! Tell my landlord I moved to higher altitude—rent is free up here.',
  'Climbing out smooth! Even KPLC cannot switch off these clouds.',
  'Takeoff clean! SGR passengers down there wondering why we skipped every station.',
];

const JOKES_MISSION_SPECIFIC: Record<string, string[]> = {
  rescue: [
    'AMREF mode activated—flying faster than a boda rider who spotted traffic police ahead!',
    'Emergency rescue run! Zero time for procrastination, this is not an 8am lecture.',
    'Medevac wings locked in. Even Nairobi paramedics are cheering this airspeed!',
  ],
  survey: [
    'Aerial survey mode—counting wildlife, flamingos, and suspiciously big craters from above.',
    'Gimbal camera rolling! Making this look like a National Geographic doc with Gen-Z playlists.',
    'Survey pass! Mapping Kenya better than Google Maps before roadworks begin.',
  ],
  courier: [
    'Special delivery! Same-day Kenyan air courier—no "your parcel is at Muthurwa" stories.',
    'Cargo run live! Faster than sending a parcel via overnight shuttle to Kisumu.',
    'Airborne courier! Holding crates steadier than carrying hot mutura in a polythene bag.',
  ],
  slalom: [
    'Slalom run! Threading towers and hills like weaving through CBD pedestrians at 5pm.',
    'Precision turn mode—bank angle sharper than a campus plot twist!',
    'High-speed slalom! Even Red Bull pilots would ask for our Kenyan ugali recipe.',
  ],
  discovery: [
    'Roadtrip—except it is a skytrip! No fuel-station stops for overpriced mandazi.',
    'Exploring Kenya! Screenshot this skyline before your friends think you travelled abroad.',
    'Discovery flight! Checking out counties we only ever saw in high-school Geography exams.',
  ],
};

const JOKES_BIOME_LANDMARK: Array<{ match: RegExp; lines: string[] }> = [
  {
    match: /nairobi|cbd|westlands|uhuru|karura|s-?block/i,
    lines: [
      'Even from 200 metres up, that matatu on Uhuru Highway still tried to overlap!',
      'Buzzing past KICC and GTC—Nairobi skyline looks rich even when HELB has not landed.',
      'Spot S-Block down there! TUK engineers waving instead of finishing lab reports.',
      'Karura Forest from the sky: the only place in Nairobi where nobody asks uko na change?',
    ],
  },
  {
    match: /karen|homestead|ngong/i,
    lines: [
      'Over Karen and Ngong Hills—where the air smells like eucalyptus and soft life!',
      'Ngong turbines spinning hard! Somebody tell KPLC to take notes from these hills.',
      'Aunty Akinyi is cooking in Karen—I can almost smell the nyama choma from 100m up!',
    ],
  },
  {
    match: /nakuru|naivasha|longonot|menengai|hells|suswa|rift/i,
    lines: [
      'Mt. Longonot crater below! Remember when the squad hiked this and swore never again?',
      'Menengai Caldera looks massive—imagine dropping your phone down that crater rim!',
      'Naivasha weekend vibes from the sky—no Subaru boys traffic jam for us today!',
      'Lake Nakuru flamingos turning the shore pink—better filter than Instagram.',
      "Hell's Gate geothermal steam looking like a giant Kenyan sufuria boiling chai.",
    ],
  },
  {
    match: /eldoret|kitale|elgon|kericho|kakamega|rift_escarpment/i,
    lines: [
      'Careful over Eldoret—those marathoners down there might overtake our plane on foot!',
      'Kericho tea ridges looking greener than a fresh M-Pesa balance notification.',
      'Uasin Gishu air is crisp—two thousand metres up and our engine is panting like me on stairs.',
    ],
  },
  {
    match: /kisumu|victoria|mikayi|homabay/i,
    lines: [
      'Kisumu City and Lake Victoria! Somebody order fresh fried tilapia at Dunga Pier right now.',
      'Look at Kit Mikayi rocks—balancing better than my budget at the end of the month.',
      'Winam Gulf breeze feels elite—Kisumu sunsets never miss!',
    ],
  },
  {
    match: /mombasa|malindi|diani|lamu|coast|nyali/i,
    lines: [
      'Mombasa humidity just entered the cockpit—craving biryani and chilled madafu immediately!',
      'Diani and Malindi beaches below—boss, do we really have to fly back to Nairobi?',
      'Nyali Bridge clear from the sky! Zero ferry queue trauma for pilots.',
      'Lamu Old Town dhows cruising smooth—no engine noise, pure Swahili coastal flex.',
    ],
  },
  {
    match: /mt\.?\s*kenya|nanyuki|aberdare|nyeri|meru|embu/i,
    lines: [
      'Baridi ya Mt. Kenya hapa inaweza freeze hata chai moto ya Aunty Akinyi!',
      'Crossing the Equator at Nanyuki! Does water swirl backwards in our coffee mug now?',
      'Mt. Kenya snow peaks looking majestic—glad I wore the aviator jacket today.',
    ],
  },
  {
    match: /turkana|lodwar|marsabit|wajir|mandera|samburu|isiolo/i,
    lines: [
      'Turkana heat is no joke—engine gauge climbing faster than afternoon temperatures in Lodwar!',
      'Lake Turkana Jade Sea! Worth every single drop of avgas getting up north.',
      'Spinning desert turbines near Turkana—free AC if you fly slightly close, please do not.',
    ],
  },
  {
    match: /amboseli|kili|tsavo|voi|machakos|chyulu/i,
    lines: [
      'Elephants under Mt. Kilimanjaro! Kenya gets the best postcard view—respectfully.',
      'Racing the Madaraka Express SGR across Tsavo! Spoiler: wings still beat rails.',
      'Chyulu volcanic cones look unreal—like giant green anthills sculpted for giants.',
    ],
  },
];

const JOKES_WEATHER = [
  'Hii upepo ni kama KPLC power blackout—comes out of nowhere and shakes the whole squad!',
  'Turbulence hitting like a speed bump you did not see on Mombasa Road!',
  'Nairobi rain squall! Windshield wipers? Who needs them when you have pure vibes and instruments.',
  'Rift windshear trying to test our engineering degree right now—stay sharp!',
  'Highland mist everywhere—visibility lower than my GPA after Calculus Three!',
];

const JOKES_LOW_FUEL = [
  'Fuel below 25%! Even my boda guy knows when to coast downhill in neutral.',
  'Avgas getting low! Check the yellow strip arrow—no M-Pesa fuel credit in mid-air!',
  'Tanking fumes right now—let us find an airstrip before we turn into a glider!',
];

const JOKES_SMOOTH_LANDING = [
  'BUTTER touchdown! Smoother than fresh Blue Band on warm maandazi!',
  'Touchdown 10 out of 10! Even Nairobi passengers would clap on that landing!',
  'Clean grease-job landing! Suspension didn’t even feel a single Kenyan pothole.',
];

const JOKES_HARD_LANDING = [
  'Eish!! That landing bounced twice—our landing gear just filed an HR complaint.',
  'Heavy touchdown! Good thing TUK taught us structural factor of safety.',
  'We arrived! Not gracefully, just decisively. Mechanics are already staring.',
];

const JOKES_FIGHT_WIN = [
  'Eish!! Clean knockout! Tell the whole stage nobody messes with Nairobi Skybound crew!',
  'Mambo sawa! Handshake after the spar—we settle scores with Kenyan respect and chai!',
  'Undefeated on tarmac and in the clouds! Even Eldoret boxers just nodded!',
];

const JOKES_FIGHT_LOSS = [
  'Aiya! Caught a solid hook—time to grab hot chai and blame crosswinds for my footwork!',
  'Haha fair play! That local legend had faster hands than a Muthurwa conductor!',
  'Down for a second, never out! Next rematch I am warming up with mandazi first.',
];

const JOKES_WEIRD = [
  'Wait—did a random Kanjo officer just ask our propeller for a CBD parking receipt?!',
  'Only in Kenya: an ostrich nearly stole my sunglasses while a matatu bumped Gengetone!',
  'Weirdest encounter of the week—someone offered to trade two mangoes for my flight log!',
];

const JOKES_ACTIVITY = [
  'Teen squad vibes unlocked! Nothing beats music, mutura, and open Kenyan skies!',
  'High score mode! Tell the mbogi we are winning both in the air and at the stage arcade!',
];

const JOKES_FREE_FLIGHT = [
  'Free Flight mode: zero deadlines, zero bosses, just pure Kenyan horizon therapy.',
  'Cruising free across 47 counties! Even birds are jealous of this fuel budget.',
  'If you spot a deep crater or hole down there, land nearby and walk up to inspect it!',
  'SGR train down there doing 120 km/h while we casually overtake in third gear.',
  'Kenyan sky check: sun shining, playlist slapping, zero traffic cops in the clouds.',
];

const recentLines: string[] = [];

function pickNonRepeating(pool: string[], seed: number): string {
  const fresh = pool.filter((l) => !recentLines.includes(l));
  const candidates = fresh.length > 0 ? fresh : pool;
  const chosen = candidates[Math.abs(seed) % candidates.length];
  recentLines.push(chosen);
  if (recentLines.length > 14) recentLines.shift();
  return chosen;
}

export function pickPilotJoke(
  ctx: PilotJokeContext,
  seed: number
): { line: string; tag: string; mood: 'hype' | 'chill' | 'warn' | 'laugh' } {
  const { eventType, telemetry, flightMode, activeQuest, weatherMode, landmarkName, playerProfile } = ctx;
  const name = playerProfile?.name?.trim() || 'Captain';
  const callsign = playerProfile?.callsign?.trim() || 'Simba 254';
  const county = playerProfile?.homeCounty?.trim() || 'Nairobi County';
  const vibe = playerProfile?.favoriteVibe ?? 'explorer';
  const pilotTag = callsign;

  if (eventType === 'welcome') {
    const vibeLine =
      vibe === 'stunt'
        ? 'Engine primed for crazy Kenyan stunts!'
        : vibe === 'hustler'
          ? 'Time to stack credits across all 47 counties!'
          : vibe === 'chiller'
            ? 'Playlist hot, Kenyan chai ready, pure soft-life flying!'
            : 'All 47 counties and craters are open for exploration!';
    return {
      line: `Niaje ${name}! Callsign ${callsign} representing ${county}—${vibeLine}`,
      tag: `${pilotTag} · Mic Live`,
      mood: 'hype',
    };
  }

  if (eventType === 'disembark') {
    return {
      line: pickNonRepeating(JOKES_WALKING, seed),
      tag: `On Foot · ${pilotTag}`,
      mood: 'laugh',
    };
  }
  if (eventType === 'board') {
    return {
      line: `Back in the cockpit, ${name}! Sneakers dusted off—let us wake those engines up.`,
      tag: `Cockpit · ${pilotTag}`,
      mood: 'hype',
    };
  }
  if (eventType === 'takeoff') {
    return {
      line: pickNonRepeating(JOKES_TAKEOFF, seed),
      tag: `Airborne · ${pilotTag}`,
      mood: 'hype',
    };
  }
  if (eventType === 'landing_smooth') {
    return {
      line: pickNonRepeating(JOKES_SMOOTH_LANDING, seed),
      tag: `Touchdown · ${pilotTag}`,
      mood: 'hype',
    };
  }
  if (eventType === 'landing_hard') {
    return {
      line: pickNonRepeating(JOKES_HARD_LANDING, seed),
      tag: `Rough Arrival · ${pilotTag}`,
      mood: 'laugh',
    };
  }
  if (eventType === 'low_fuel') {
    return {
      line: pickNonRepeating(JOKES_LOW_FUEL, seed),
      tag: `Fuel Quip · ${pilotTag}`,
      mood: 'warn',
    };
  }
  if (eventType === 'near_miss') {
    return {
      line: `WHOA ${name}! That plane just passed closer than a motorbike overtaking on the left!`,
      tag: `TCAS Banter · ${pilotTag}`,
      mood: 'warn',
    };
  }
  if (eventType === 'weather') {
    return {
      line: pickNonRepeating(JOKES_WEATHER, seed),
      tag: `Weather Check · ${pilotTag}`,
      mood: 'warn',
    };
  }
  if (eventType === 'fight_win') {
    return {
      line: pickNonRepeating(JOKES_FIGHT_WIN, seed),
      tag: `Stage Champ · ${pilotTag}`,
      mood: 'hype',
    };
  }
  if (eventType === 'fight_loss') {
    return {
      line: pickNonRepeating(JOKES_FIGHT_LOSS, seed),
      tag: `Friendly Spar · ${pilotTag}`,
      mood: 'laugh',
    };
  }
  if (eventType === 'weird') {
    return {
      line: pickNonRepeating(JOKES_WEIRD, seed),
      tag: `Weird 254 · ${pilotTag}`,
      mood: 'laugh',
    };
  }
  if (eventType === 'activity') {
    return {
      line: pickNonRepeating(JOKES_ACTIVITY, seed),
      tag: `Squad Arcade · ${pilotTag}`,
      mood: 'hype',
    };
  }
  if (eventType === 'mission_start' && activeQuest) {
    const catPool = JOKES_MISSION_SPECIFIC[activeQuest.category] ?? JOKES_FREE_FLIGHT;
    return {
      line: pickNonRepeating(catPool, seed),
      tag: `Mission: ${activeQuest.category.toUpperCase()}`,
      mood: 'hype',
    };
  }
  if (eventType === 'mission_complete') {
    return {
      line: pickNonRepeating(
        [
          `Contract DONE ${name}! Time to check M-Pesa—credits just landed faster than Wi-Fi!`,
          `Mission accomplished! Even Prof. Kamau has to give ${callsign} an A for that flight.`,
          `Another W for ${county}! Who said young Kenyan pilots don’t deliver?`,
        ],
        seed
      ),
      tag: `Mission Clear · ${pilotTag}`,
      mood: 'hype',
    };
  }

  // Personalized county/player quip occasionally during manual/periodic flight
  if (playerProfile?.name && seed % 5 === 0 && !telemetry.onFoot) {
    const personalPool = [
      `Yo ${name}, even folks back home in ${county} would screenshot this cloud view!`,
      `${callsign} checking in from ${telemetry.aglM}m AGL—no Nairobi landlord can catch ${name} up here!`,
      `Sawa ${name}, flying smooth like a pro out of ${county}—keep the Kenyan flag flying high!`,
    ];
    return {
      line: pickNonRepeating(personalPool, seed),
      tag: `${county.replace(' County', '')} · ${pilotTag}`,
      mood: 'chill',
    };
  }

  if (telemetry.onFoot) {
    return {
      line: pickNonRepeating(JOKES_WALKING, seed),
      tag: `On Foot · ${pilotTag}`,
      mood: 'laugh',
    };
  }

  if (telemetry.grounded && telemetry.throttle < 0.08 && telemetry.airspeedKts < 4) {
    return {
      line: pickNonRepeating(JOKES_ZERO_THROTTLE_IDLE, seed),
      tag: `Runway Idle · ${pilotTag}`,
      mood: 'chill',
    };
  }

  if (telemetry.fuel <= 25) {
    return {
      line: pickNonRepeating(JOKES_LOW_FUEL, seed),
      tag: `Fuel Alert · ${pilotTag}`,
      mood: 'warn',
    };
  }

  if (
    weatherMode === 'squall' ||
    weatherMode === 'windshear' ||
    weatherMode === 'mist' ||
    telemetry.windSpeedKts >= 16
  ) {
    if (seed % 2 === 0) {
      return {
        line: pickNonRepeating(JOKES_WEATHER, seed),
        tag: `Sky Weather · ${pilotTag}`,
        mood: 'warn',
      };
    }
  }

  const placeText = `${landmarkName ?? ''} ${telemetry.biomeName}`.trim();
  for (const entry of JOKES_BIOME_LANDMARK) {
    if (entry.match.test(placeText)) {
      return {
        line: pickNonRepeating(entry.lines, seed),
        tag: `${telemetry.biomeName.split('&')[0].trim()} · ${pilotTag}`,
        mood: 'laugh',
      };
    }
  }

  if (flightMode === 'mission' && activeQuest && seed % 2 === 0) {
    const catPool = JOKES_MISSION_SPECIFIC[activeQuest.category] ?? JOKES_FREE_FLIGHT;
    return {
      line: pickNonRepeating(catPool, seed),
      tag: `On Mission · ${pilotTag}`,
      mood: 'hype',
    };
  }

  return {
    line: pickNonRepeating(JOKES_FREE_FLIGHT, seed),
    tag: flightMode === 'free' ? `Free Flight · ${pilotTag}` : `Airband Quip · ${pilotTag}`,
    mood: 'chill',
  };
}
