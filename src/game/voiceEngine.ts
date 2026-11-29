import { CrowdPersonHandle, CrowdSpeechEvent, PlayerProfile, TelemetryState, TimeOfDay } from './types';

// Contextual Kenyan Crowd Chatter & Spoken Voice Engine (Web Speech API + phonetic Sheng smoothing)

function toKenyanSpeechPhonetics(text: string): string {
  return text
    .replace(/\bNiaje\b/gi, 'Nee-ah-jeh')
    .replace(/\bSawa\b/gi, 'Sah-wah')
    .replace(/\bWasee\b/gi, 'Wah-seh')
    .replace(/\bMatatus\b/gi, 'Mah-tah-toos')
    .replace(/\bMatatu\b/gi, 'Mah-tah-too')
    .replace(/\bMa3s\b/gi, 'Mah-threes')
    .replace(/\bMa3\b/gi, 'Mah-three')
    .replace(/\bNganya\b/gi, 'Ngahn-yah')
    .replace(/\bMbogi\b/gi, 'Mbo-gee')
    .replace(/\bBaridi\b/gi, 'Bah-ree-dee')
    .replace(/\bTumeacha\b/gi, 'Too-meh-ah-chah')
    .replace(/\bChini\b/gi, 'Chee-nee')
    .replace(/\bKama\b/gi, 'Kah-mah')
    .replace(/\bUpepo\b/gi, 'Oo-peh-po')
    .replace(/\bMutura\b/gi, 'Moo-too-rah')
    .replace(/\bMaandazi\b/gi, 'Mah-ndah-zee')
    .replace(/\bMandazi\b/gi, 'Mahn-dah-zee')
    .replace(/\bSmokie pasua\b/gi, 'Smoh-kee pah-soo-ah')
    .replace(/\bNyama Choma\b/gi, 'Nyah-mah Choh-mah')
    .replace(/\bBoda boda\b/gi, 'Boh-dah boh-dah')
    .replace(/\bBoda\b/gi, 'Boh-dah')
    .replace(/\bKaribu\b/gi, 'Kah-ree-boo')
    .replace(/\bNyumbani\b/gi, 'Nyoom-bah-nee')
    .replace(/\bHarambee\b/gi, 'Hah-rahm-beh')
    .replace(/\bSafi sana\b/gi, 'Sah-fee sah-nah')
    .replace(/\bPoa sana\b/gi, 'Poh-ah sah-nah')
    .replace(/\bMambo\b/gi, 'Mahm-bo')
    .replace(/\bSufuria\b/gi, 'Soo-foo-ree-ah')
    .replace(/\bMabati\b/gi, 'Mah-bah-tee')
    .replace(/\bEish\b/gi, 'Aysh')
    .replace(/\bWeh\b/gi, 'Weh')
    .replace(/\bSGR\b/g, 'S G R')
    .replace(/\bKPLC\b/g, 'K P L C')
    .replace(/\bJKIA\b/g, 'J K I A')
    .replace(/\bKICC\b/g, 'K I C C')
    .replace(/\bCBD\b/g, 'C B D');
}

export class CrowdVoiceEngine {
  private enabled = true;
  private pilotCommentsAudioEnabled = true;
  private muted = false;
  private unlocked = false;
  private lastSpokenAt = 0;
  private lastPilotSpokenAt = 0;
  private voices: SpeechSynthesisVoice[] = [];
  private listenersAttached = false;
  private onSpeakingChange: ((speaking: boolean) => void) | null = null;
  private safetyTimer: number | null = null;
  private pendingPilotSpeech: {
    text: string;
    mood: 'hype' | 'chill' | 'warn' | 'laugh';
    seed: number;
  } | null = null;

  public setOnSpeakingChange(cb: ((speaking: boolean) => void) | null): void {
    this.onSpeakingChange = cb;
  }

  private ensureVoicesLoaded(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      this.voices = window.speechSynthesis.getVoices();
      if (!this.listenersAttached) {
        this.listenersAttached = true;
        window.speechSynthesis.addEventListener?.('voiceschanged', () => {
          try {
            this.voices = window.speechSynthesis.getVoices();
          } catch {
            // Ignore
          }
        });
      }
    } catch {
      // Ignore unsupported environments
    }
  }

  private pickKenyanFriendlyVoice(seed: number): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) return null;
    const priorityMatchers = [
      /en-KE|sw-KE|sw\b/i,
      /en-TZ|en-UG|en-ZA|en-NG/i,
      /en-GB|en-AU/i,
      /en-US|en/i,
    ];
    for (const rx of priorityMatchers) {
      const pool = this.voices.filter((v) => rx.test(v.lang) || rx.test(v.name));
      if (pool.length > 0) {
        return pool[Math.abs(seed) % pool.length];
      }
    }
    return this.voices[0] ?? null;
  }

  public unlock(): void {
    this.unlocked = true;
    this.ensureVoicesLoaded();
    if (this.pendingPilotSpeech) {
      const queued = this.pendingPilotSpeech;
      this.pendingPilotSpeech = null;
      this.speakPilotComment(queued.text, queued.mood, queued.seed, true);
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  public setPilotAudioEnabled(enabled: boolean): void {
    this.pilotCommentsAudioEnabled = enabled;
    if (!enabled) {
      this.pendingPilotSpeech = null;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stop();
  }

  public stop(): void {
    this.pendingPilotSpeech = null;
    if (this.safetyTimer !== null) {
      window.clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    this.onSpeakingChange?.(false);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }

  public speakPilotComment(
    text: string,
    mood: 'hype' | 'chill' | 'warn' | 'laugh' = 'hype',
    seed = 0,
    force = false
  ): void {
    if (!this.pilotCommentsAudioEnabled || this.muted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (!this.unlocked) {
      this.pendingPilotSpeech = { text, mood, seed };
      return;
    }

    const now = Date.now();
    if (!force && now - this.lastPilotSpokenAt < 5800) return;
    this.lastPilotSpokenAt = now;

    try {
      this.ensureVoicesLoaded();
      const synth = window.speechSynthesis;
      if (force) {
        synth.cancel();
      } else if (synth.speaking) {
        return;
      }

      const spokenText = toKenyanSpeechPhonetics(text);
      const utter = new SpeechSynthesisUtterance(spokenText);
      const chosenVoice = this.pickKenyanFriendlyVoice(seed);
      if (chosenVoice) {
        utter.voice = chosenVoice;
      }
      utter.rate = mood === 'warn' ? 1.16 : mood === 'chill' ? 1.05 : 1.12;
      utter.pitch =
        mood === 'warn' ? 1.1 : mood === 'laugh' ? 1.08 : 0.96 + ((Math.abs(seed) % 4) * 0.03);
      utter.volume = 0.96;

      const clearDuck = () => {
        if (this.safetyTimer !== null) {
          window.clearTimeout(this.safetyTimer);
          this.safetyTimer = null;
        }
        this.onSpeakingChange?.(false);
      };

      utter.onstart = () => {
        this.onSpeakingChange?.(true);
      };
      utter.onend = clearDuck;
      utter.onerror = clearDuck;

      if (this.safetyTimer !== null) window.clearTimeout(this.safetyTimer);
      this.safetyTimer = window.setTimeout(clearDuck, 6400);
      this.onSpeakingChange?.(true);
      synth.speak(utter);
    } catch {
      this.onSpeakingChange?.(false);
    }
  }

  public speak(text: string, tone: 'greeting' | 'cheer' | 'warn', seed = 0, force = false): void {
    if (!this.enabled || this.muted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const now = Date.now();
    const cooldownMs = force ? 250 : tone === 'warn' ? 3200 : 6200;
    if (now - this.lastSpokenAt < cooldownMs) return;
    this.lastSpokenAt = now;

    try {
      this.ensureVoicesLoaded();
      const synth = window.speechSynthesis;
      if (tone === 'warn' || force) {
        synth.cancel();
      } else if (synth.speaking) {
        return;
      }

      const utter = new SpeechSynthesisUtterance(toKenyanSpeechPhonetics(text));
      const chosenVoice = this.pickKenyanFriendlyVoice(seed);
      if (chosenVoice) {
        utter.voice = chosenVoice;
      }
      utter.rate = tone === 'warn' ? 1.15 : 1.04;
      utter.pitch = tone === 'warn' ? 1.12 : 0.92 + ((Math.abs(seed) % 5) * 0.05);
      utter.volume = 0.92;

      const clearDuck = () => {
        if (this.safetyTimer !== null) {
          window.clearTimeout(this.safetyTimer);
          this.safetyTimer = null;
        }
        this.onSpeakingChange?.(false);
      };

      utter.onstart = () => {
        this.onSpeakingChange?.(true);
      };
      utter.onend = clearDuck;
      utter.onerror = clearDuck;

      if (this.safetyTimer !== null) window.clearTimeout(this.safetyTimer);
      this.safetyTimer = window.setTimeout(clearDuck, 5200);
      this.onSpeakingChange?.(true);
      synth.speak(utter);
    } catch {
      this.onSpeakingChange?.(false);
    }
  }
}

export function buildContextualCrowdSpeech(
  person: CrowdPersonHandle,
  telemetry: TelemetryState,
  timeOfDay: TimeOfDay,
  stormActive: boolean,
  collisionAlert = false,
  seed = 0,
  vehicleModel: string = 'savannah_scout',
  playerProfile?: PlayerProfile
): CrowdSpeechEvent {
  const playerCall = playerProfile?.name?.trim() ? playerProfile.name.trim() : 'Captain';
  if (collisionAlert) {
    const warnLines = [
      `Weh ${playerCall}!! Watch those wings—almost clipped our stage at ${person.locationName}!`,
      `Pull up ${playerCall}! Wasee are ducking! Clear the apron right now!`,
      `Aiya! Mambo gani hii! Give matatus and people room at ${person.locationName}!`,
    ];
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: warnLines[Math.abs(seed) % warnLines.length],
      tone: 'warn',
    };
  }

  if (telemetry.hull < 50) {
    const smokeLines = [
      `Whoa ${playerCall}, smoke trailing from your engine! Put down at ${telemetry.nearestAirportId.toUpperCase()} right now!`,
      `Captain ${playerCall}, engine iko na shida—land safely before losing power!`,
    ];
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: smokeLines[Math.abs(seed) % smokeLines.length],
      tone: 'warn',
    };
  }

  if (stormActive || /squall|storm|windshear/i.test(telemetry.activeWeatherLabel || '')) {
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: `Mvua kubwa and gusts hitting ${person.locationName}! Keep wings level, ${playerCall}!`,
      tone: 'warn',
    };
  }

  if (telemetry.grounded) {
    const groundLinesByRole: Record<string, string[]> = {
      Marshaller: [
        `Sawa ${playerCall}! Bring her straight along the yellow line—avgas bowser is ready!`,
        `Looking sharp on deck, ${playerCall}! Watch the parked bush planes and market stalls nearby.`,
      ],
      Passenger: [
        `Karibu ${person.locationName}, ${playerCall}! Are we boarding this flight to Mombasa or Mara next?`,
        `Niaje ${playerCall}! Safe trip across the 47 counties today!`,
      ],
      Vendor: [
        `Fresh mangoes, roasted mahindi, and hot Kenyan chai right here by the fence, ${playerCall}!`,
        `Jambo ${playerCall}! Biashara iko sawa hapa ${person.locationName} leo!`,
      ],
      Visitor: [
        `Check out that custom Kenyan livery, ${playerCall}! We watched you circle right over us!`,
        `Karibu sana! Stretch your legs at ${person.locationName} while fuel tops up.`,
      ],
      Fisherman: [
        `Fresh tilapia and Nile perch just landed on the pier—clean landing, ${playerCall}!`,
        `Lake breeze is calm today—look at those wooden dhows tacking offshore.`,
      ],
      Runner: [
        `Pacing 20km tempo laps up here at altitude—keep flying strong, ${playerCall}!`,
        `Chamgei ${playerCall}! Watch us sprint the red clay oval beside Eldoret town!`,
      ],
      Farmer: [
        `Fresh green tea leaves and sweet Thika pineapples stacked by the road!`,
        `Karibu ${playerCall}! Harvest crates are loaded—enjoy the cool ridge breeze overhead.`,
      ],
      Ranger: [
        `Herds accounted for across the savannah—watch the bush strips for elephants, ${playerCall}!`,
        `Habari ${playerCall}! Keep eyes peeled for giraffes crossing near the murram strip.`,
      ],
      Carver: [
        `Hand-carved acacia giraffes and Makonde woodcraft fresh off the bench!`,
        `Wimuseo ${playerCall}! Stop by the Machakos ridge stalls anytime you touch down.`,
      ],
      Researcher: [
        `Logging wind-turbine output and Rift Valley fossils beside the Jade Sea!`,
        `Watch the desert gusts and turbine blades spinning along the Turkana ridge!`,
      ],
    };
    const pool = groundLinesByRole[person.role] ?? groundLinesByRole.Visitor;
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: pool[Math.abs(seed) % pool.length],
      tone: 'greeting',
    };
  }

  if (telemetry.airspeedKts > 165 || vehicleModel === 'jambo_jet') {
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: `Eish!! ${playerCall} just screamed past ${person.locationName} at ${telemetry.airspeedKts} knots—matatus are honking!`,
      tone: 'cheer',
    };
  }

  if (vehicleModel === 'harambee_vtol' && Math.abs(seed) % 2 === 0) {
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: `Harambee tilt-rotors spinning right over ${person.locationName}! Safi sana ${playerCall}!`,
      tone: 'cheer',
    };
  }

  if (vehicleModel === 'maasai_glider' && Math.abs(seed) % 2 === 0) {
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: `Whisper-quiet sky glider floating over ${person.locationName}! Pure Kenyan eagle style!`,
      tone: 'cheer',
    };
  }

  if (person.activity && Math.abs(seed) % 2 === 0) {
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: `Down here at ${person.locationName} we’re ${person.activity}—poa sana low pass, ${playerCall}!`,
      tone: 'cheer',
    };
  }

  if (timeOfDay === 'night') {
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: `We spot your landing light sweeping across ${person.locationName}! Safe night flying, ${playerCall}!`,
      tone: 'cheer',
    };
  }

  if (timeOfDay === 'golden' || timeOfDay === 'dawn') {
    return {
      id: Date.now() + seed,
      speaker: person.label,
      role: person.role,
      location: person.locationName,
      line: `Golden sky over ${person.locationName}! Rock those wings for the crowd below, ${playerCall}!`,
      tone: 'cheer',
    };
  }

  const airLines = [
    `Angalia juu! Low pass over ${person.locationName}—kids are waving from the street!`,
    `Jambo ${playerCall}! People down at ${person.locationName} are cheering your flyby!`,
    `Clean bank over ${person.locationName}! Watch the masts and power lines!`,
    `Sawa sawa! Hearing your engines rumble right above ${person.locationName}!`,
  ];
  return {
    id: Date.now() + seed,
    speaker: person.label,
    role: person.role,
    location: person.locationName,
    line: airLines[Math.abs(seed) % airLines.length],
    tone: 'cheer',
  };
}
