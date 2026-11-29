import {
  AircraftVehicleSpec,
  MusicPlayMode,
  MusicSequenceMode,
  MusicStationId,
} from './types';

export interface MusicStationMeta {
  id: MusicStationId;
  name: string;
  artist: string;
  vibe: string;
  kind: 'mp3' | 'synth' | 'off';
  bpm: number;
  src?: string;
}

export const MUSIC_TRACKS: MusicStationMeta[] = [
  {
    id: 'ada_cheta',
    name: 'Cheta',
    artist: 'Ada Ehi',
    vibe: 'Uplifting gospel praise groove',
    kind: 'mp3',
    bpm: 112,
    src: '/assets/aistudio/Ada_CHETA__1__492b979e.mp3',
  },
  {
    id: 'ada_congrats',
    name: 'Congratulations (ft. Buchi)',
    artist: 'Ada Ehi',
    vibe: 'Celebratory upbeat flight anthem',
    kind: 'mp3',
    bpm: 118,
    src: '/assets/aistudio/Ada-Ehi-Congratulations-ft-buchi__1__b57e2b91.mp3',
  },
  {
    id: 'ada_olodumare',
    name: 'Olodumare',
    artist: 'Ada Ehi',
    vibe: 'Warm melodic worship & soaring horizon harmony',
    kind: 'mp3',
    bpm: 98,
    src: '/assets/aistudio/Ada-Olodumare__1__72a58a25.mp3',
  },
  {
    id: 'amb_mbega_ubuntu',
    name: 'Mbega Ubuntu',
    artist: 'Ambassadors of Christ Choir',
    vibe: 'Rich East African choral harmony',
    kind: 'mp3',
    bpm: 102,
    src: '/assets/aistudio/Ambassadors-of-Christ_Mbega-Ubuntu__1__88837f4a.mp3',
  },
  {
    id: 'amb_kazi_ya_mikono',
    name: 'Kazi Ya Mikono Yako',
    artist: 'Ambassadors of Christ Choir',
    vibe: 'Swahili choral celebration over Kenyan skies',
    kind: 'mp3',
    bpm: 106,
    src: '/assets/aistudio/Ambassadors-ofChrist-Choir-KAZI-YA-MIKONO-YAKO__1__4aaa771f.mp3',
  },
  {
    id: 'amb_mureke_mukunde',
    name: 'Mureke Mukunde',
    artist: 'Ambassadors of Christ Choir',
    vibe: 'Warm rhythmic choir harmony',
    kind: 'mp3',
    bpm: 100,
    src: '/assets/aistudio/Ambassadors-of-Christ-MUREKE-MUKUNDE__1__71cfe161.mp3',
  },
  {
    id: 'amb_nirehemu',
    name: 'Nirehemu Baba Yangu',
    artist: 'Ambassadors of Christ Choir',
    vibe: 'Reflective Swahili choral melody',
    kind: 'mp3',
    bpm: 92,
    src: '/assets/aistudio/Ambassadors-of-Christ-NIREHEMU-BABA-YANGU__1__cca4ea09.mp3',
  },
  {
    id: 'amb_tunezerwe',
    name: 'Tunezerwe',
    artist: 'Ambassadors of Christ Choir',
    vibe: 'Joyful high-energy East African choir track',
    kind: 'mp3',
    bpm: 116,
    src: '/assets/aistudio/Ambassadors-of-Christ-TUNEZERWE__1__0c926fab.mp3',
  },
  {
    id: 'amb_yandihiriye',
    name: 'Yandihiriye',
    artist: 'Ambassadors of Christ Choir',
    vibe: 'Soulful choral harmonies for long Rift cruises',
    kind: 'mp3',
    bpm: 96,
    src: '/assets/aistudio/Ambassadors-of-Christ--Yandihiriye__1__525f72e1.mp3',
  },
  {
    id: 'christina_intro',
    name: 'Christina Shusho Intro',
    artist: 'Christina Shusho',
    vibe: 'Swahili gospel inspiration',
    kind: 'mp3',
    bpm: 104,
    src: '/assets/aistudio/Christina--Intro__1__cc611c89.mp3',
  },
  {
    id: 'afro_benga',
    name: 'Afro-Benga Breeze',
    artist: 'Sky Radio Synth',
    vibe: 'Bright Kenyan guitar-marimba arpeggios & upbeat bass',
    kind: 'synth',
    bpm: 120,
  },
  {
    id: 'savannah_lofi',
    name: 'Savannah Sunset Lo-Fi',
    artist: 'Sky Radio Synth',
    vibe: 'Warm Rhodes chords, kalimba plucks & chilled groove',
    kind: 'synth',
    bpm: 88,
  },
  {
    id: 'mombasa_taarab',
    name: 'Mombasa Coastal Taarab',
    artist: 'Sky Radio Synth',
    vibe: 'Swahili coastal oud melodies & steady ocean shaker',
    kind: 'synth',
    bpm: 104,
  },
  {
    id: 'rift_synth',
    name: 'Rift Horizon Synth',
    artist: 'Sky Radio Synth',
    vibe: 'Soaring aviation synth pads & driving highland pulse',
    kind: 'synth',
    bpm: 114,
  },
  {
    id: 'off',
    name: 'Music Off (Engine & Air)',
    artist: 'Cockpit Natural',
    vibe: 'Pure aircraft engines and Kenyan wind',
    kind: 'off',
    bpm: 100,
  },
];

export const MUSIC_STATIONS = MUSIC_TRACKS;

export const DEFAULT_CUSTOM_PLAYLIST: MusicStationId[] = MUSIC_TRACKS.filter(
  (t) => t.kind === 'mp3'
).map((t) => t.id);

type SynthStationId = 'afro_benga' | 'savannah_lofi' | 'mombasa_taarab' | 'rift_synth';

const CROSSFADE_SEC = 2.0;

export class SkyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Dual HTMLAudioElement decks for seamless crossfading between uploaded MP3s
  private decks: [HTMLAudioElement, HTMLAudioElement] | null = null;
  private activeDeckIdx: 0 | 1 = 0;
  private deckVolumes: [number, number] = [0, 0];
  private crossfadeTimer: number | null = null;
  private preCrossfadeTriggered = false;
  private pendingAudioUnlock = false;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private songVariation = 0;
  private muted = false;
  private musicEnabled = true;
  private station: MusicStationId = 'ada_cheta';
  private playMode: MusicPlayMode = 'always';
  private sequenceMode: MusicSequenceMode = 'sequential';
  private customPlaylist: MusicStationId[] = [...DEFAULT_CUSTOM_PLAYLIST];
  private autoCycle = true;
  private musicVolume = 0.42;
  private isGrounded = false;
  private tensionMode = false;
  private initialized = false;
  private vehicleProfile: AircraftVehicleSpec['soundProfile'] = 'prop';
  private onStationAutoChanged: ((station: MusicStationId) => void) | null = null;
  private speechDuck = 1.0;
  private speechDuckTarget = 1.0;
  private speechDuckReleaseTimer: number | null = null;
  private paused = false;

  private ensureDecks(): [HTMLAudioElement, HTMLAudioElement] | null {
    if (typeof Audio === 'undefined') return null;
    if (this.decks) return this.decks;

    const createDeck = (idx: 0 | 1) => {
      const el = new Audio();
      el.preload = 'auto';
      el.volume = 0;

      el.addEventListener('timeupdate', () => {
        if (this.activeDeckIdx !== idx || this.preCrossfadeTriggered) return;
        const meta = this.getTrackMeta(this.station);
        if (meta.kind !== 'mp3') return;
        if (this.sequenceMode === 'repeat_one') return;
        if (Number.isFinite(el.duration) && el.duration > 6 && el.currentTime >= el.duration - 2.2) {
          this.preCrossfadeTriggered = true;
          const next = this.nextTrack();
          this.onStationAutoChanged?.(next);
        }
      });

      el.addEventListener('ended', () => {
        if (this.activeDeckIdx !== idx) return;
        const meta = this.getTrackMeta(this.station);
        if (meta.kind !== 'mp3') return;
        if (this.sequenceMode === 'repeat_one') {
          el.currentTime = 0;
          void el.play().catch(() => {});
          return;
        }
        if (!this.preCrossfadeTriggered) {
          this.preCrossfadeTriggered = true;
          const next = this.nextTrack();
          this.onStationAutoChanged?.(next);
        }
      });

      return el;
    };

    this.decks = [createDeck(0), createDeck(1)];
    return this.decks;
  }

  private getTrackMeta(id: MusicStationId): MusicStationMeta {
    return MUSIC_TRACKS.find((t) => t.id === id) ?? MUSIC_TRACKS[0];
  }

  private isAudioPermittedNow(): boolean {
    if (this.muted || !this.musicEnabled || this.station === 'off') return false;
    if (this.playMode === 'flight_only' && this.isGrounded) return false;
    return true;
  }

  public init(): void {
    this.ensureDecks();
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.pendingAudioUnlock) {
        this.pendingAudioUnlock = false;
        const meta = this.getTrackMeta(this.station);
        if (meta.kind === 'mp3' && this.decks && this.isAudioPermittedNow()) {
          void this.decks[this.activeDeckIdx].play().catch(() => {});
        }
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.68;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.computeSynthTargetGain();
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.72;
    this.sfxGain.connect(this.masterGain);

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 240;
    this.engineFilter.Q.value = 2.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.04;
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 46;
    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc1.start();

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 92;
    this.engineOsc2.connect(this.engineFilter);
    this.engineOsc2.start();

    const bufferSize = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 220;
    this.windFilter.Q.value = 0.5;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.004;
    windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSource.start();

    this.initialized = true;
    this.startCurrentTrackWithCrossfade(true);
    this.restartSynthLoop();
  }

  private computeSynthTargetGain(): number {
    const meta = this.getTrackMeta(this.station);
    if (meta.kind !== 'synth') return 0;
    if (!this.isAudioPermittedNow()) return 0;
    return this.musicVolume * this.speechDuck;
  }

  private syncMusicGain(timeConst = 0.28): void {
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.computeSynthTargetGain(),
        this.ctx.currentTime,
        timeConst
      );
    }
    if (this.decks) {
      const meta = this.getTrackMeta(this.station);
      const activeDeck = this.decks[this.activeDeckIdx];
      const targetMp3Vol =
        meta.kind === 'mp3' && this.isAudioPermittedNow()
          ? this.musicVolume * this.speechDuck
          : 0;
      if (this.crossfadeTimer === null) {
        this.deckVolumes[this.activeDeckIdx] = targetMp3Vol;
        activeDeck.volume = Math.max(0, Math.min(1, targetMp3Vol));
        const idleIdx: 0 | 1 = this.activeDeckIdx === 0 ? 1 : 0;
        this.deckVolumes[idleIdx] = 0;
        this.decks[idleIdx].volume = 0;
        if (targetMp3Vol > 0 && activeDeck.src && activeDeck.paused) {
          void activeDeck.play().catch(() => {
            this.pendingAudioUnlock = true;
          });
        }
      }
    }
  }

  private startCurrentTrackWithCrossfade(immediate = false): void {
    const meta = this.getTrackMeta(this.station);
    this.preCrossfadeTriggered = false;
    const decks = this.ensureDecks();

    if (this.crossfadeTimer !== null) {
      window.clearInterval(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }

    if (!decks) {
      this.syncMusicGain();
      return;
    }

    const oldIdx = this.activeDeckIdx;
    const newIdx: 0 | 1 = oldIdx === 0 ? 1 : 0;
    const oldDeck = decks[oldIdx];
    const newDeck = decks[newIdx];

    if (meta.kind !== 'mp3' || !meta.src) {
      // Fade out active MP3 deck smoothly while synth fades in
      const startVol = oldDeck.volume;
      let step = 0;
      const steps = immediate ? 1 : 20;
      this.crossfadeTimer = window.setInterval(() => {
        step += 1;
        const p = Math.min(1, step / steps);
        const fadeOut = Math.cos(p * Math.PI * 0.5);
        oldDeck.volume = Math.max(0, startVol * fadeOut);
        if (p >= 1) {
          oldDeck.pause();
          oldDeck.volume = 0;
          if (this.crossfadeTimer !== null) {
            window.clearInterval(this.crossfadeTimer);
            this.crossfadeTimer = null;
          }
          this.syncMusicGain(0.22);
        }
      }, (CROSSFADE_SEC * 1000) / steps);
      this.syncMusicGain(0.35);
      return;
    }

    // Prepare incoming MP3 deck
    this.activeDeckIdx = newIdx;
    newDeck.src = meta.src;
    newDeck.loop = this.sequenceMode === 'repeat_one';
    newDeck.currentTime = 0;
    newDeck.volume = 0;

    const targetVol = this.isAudioPermittedNow() ? this.musicVolume * this.speechDuck : 0;
    if (targetVol > 0) {
      void newDeck.play().catch(() => {
        this.pendingAudioUnlock = true;
      });
    }

    // Fade out synth smoothly if switching from synth -> MP3
    this.syncMusicGain(0.38);

    if (immediate) {
      oldDeck.pause();
      oldDeck.volume = 0;
      newDeck.volume = Math.max(0, Math.min(1, targetVol));
      this.deckVolumes[oldIdx] = 0;
      this.deckVolumes[newIdx] = newDeck.volume;
      return;
    }

    const startOldVol = oldDeck.volume;
    const steps = 25;
    let step = 0;
    this.crossfadeTimer = window.setInterval(() => {
      step += 1;
      const p = Math.min(1, step / steps);
      // Equal-power S-curve crossfade
      const gainIn = Math.sin(p * Math.PI * 0.5);
      const gainOut = Math.cos(p * Math.PI * 0.5);
      const liveTarget = this.isAudioPermittedNow() ? this.musicVolume * this.speechDuck : 0;

      newDeck.volume = Math.max(0, Math.min(1, liveTarget * gainIn));
      oldDeck.volume = Math.max(0, Math.min(1, startOldVol * gainOut));
      this.deckVolumes[newIdx] = newDeck.volume;
      this.deckVolumes[oldIdx] = oldDeck.volume;

      if (p >= 1) {
        oldDeck.pause();
        oldDeck.volume = 0;
        this.deckVolumes[oldIdx] = 0;
        if (this.crossfadeTimer !== null) {
          window.clearInterval(this.crossfadeTimer);
          this.crossfadeTimer = null;
        }
      }
    }, Math.round((CROSSFADE_SEC * 1000) / steps));
  }

  public setOnStationAutoChanged(cb: ((station: MusicStationId) => void) | null): void {
    this.onStationAutoChanged = cb;
  }

  public setVehicleSoundProfile(profile: AircraftVehicleSpec['soundProfile']): void {
    this.vehicleProfile = profile;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.68, this.ctx.currentTime, 0.06);
    }
    this.syncMusicGain(0.08);
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.syncMusicGain();
  }

  public setStation(station: MusicStationId): void {
    const changed = this.station !== station;
    this.station = station;
    this.musicEnabled = station !== 'off';
    this.musicStep = 0;
    if (changed) {
      this.startCurrentTrackWithCrossfade(false);
    } else {
      this.syncMusicGain();
    }
    if (this.initialized) {
      this.restartSynthLoop();
    }
  }

  public setPlayMode(mode: MusicPlayMode): void {
    this.playMode = mode;
    this.syncMusicGain(0.25);
  }

  public setSequenceMode(mode: MusicSequenceMode): void {
    this.sequenceMode = mode;
    this.autoCycle = mode !== 'repeat_one';
    if (this.decks) {
      this.decks[this.activeDeckIdx].loop = mode === 'repeat_one';
    }
  }

  public setCustomPlaylist(list: MusicStationId[]): void {
    const valid = list.filter((id) => id !== 'off' && MUSIC_TRACKS.some((t) => t.id === id));
    this.customPlaylist = valid.length > 0 ? valid : [...DEFAULT_CUSTOM_PLAYLIST];
  }

  public setAutoCycle(enabled: boolean): void {
    this.autoCycle = enabled;
    this.sequenceMode = enabled ? (this.sequenceMode === 'custom_list' ? 'custom_list' : 'sequential') : 'repeat_one';
    if (this.decks) {
      this.decks[this.activeDeckIdx].loop = !enabled;
    }
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    this.syncMusicGain(0.1);
  }

  private getActivePlayQueue(): MusicStationId[] {
    if (this.sequenceMode === 'custom_list' && this.customPlaylist.length > 0) {
      return this.customPlaylist;
    }
    return MUSIC_TRACKS.filter((t) => t.id !== 'off').map((t) => t.id);
  }

  public nextTrack(): MusicStationId {
    const queue = this.getActivePlayQueue();
    const idx = queue.indexOf(this.station);
    const next = queue[(idx + 1 + queue.length) % queue.length];
    this.songVariation = (this.songVariation + 1) % 3;
    this.setStation(next);
    return next;
  }

  public prevTrack(): MusicStationId {
    const queue = this.getActivePlayQueue();
    const idx = queue.indexOf(this.station);
    const prev = idx <= 0 ? queue[queue.length - 1] : queue[idx - 1];
    this.songVariation = (this.songVariation + 2) % 3;
    this.setStation(prev);
    return prev;
  }

  public setSpeechDucking(active: boolean, maxDurationMs = 3400): void {
    if (this.speechDuckReleaseTimer !== null) {
      window.clearTimeout(this.speechDuckReleaseTimer);
      this.speechDuckReleaseTimer = null;
    }
    this.speechDuckTarget = active ? 0.26 : 1.0;
    if (this.paused) {
      this.speechDuck = this.speechDuckTarget;
      this.syncMusicGain(0.2);
    }
    if (active && maxDurationMs > 0) {
      this.speechDuckReleaseTimer = window.setTimeout(() => {
        this.speechDuckTarget = 1.0;
        this.speechDuckReleaseTimer = null;
        if (this.paused) {
          this.speechDuck = 1.0;
          this.syncMusicGain(0.28);
        }
      }, maxDurationMs);
    }
  }

  public setTension(active: boolean): void {
    this.tensionMode = active;
  }

  public setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (paused) {
        if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, now, 0.06);
        if (this.windGain) this.windGain.gain.setTargetAtTime(0, now, 0.06);
        // Restore full music volume smoothly while flight is paused
        this.speechDuckTarget = 1.0;
        this.speechDuck = 1.0;
      }
    }
    this.syncMusicGain(0.15);
    if (this.decks) {
      const activeDeck = this.decks[this.activeDeckIdx];
      const meta = this.getTrackMeta(this.station);
      if (meta.kind === 'mp3' && this.isAudioPermittedNow() && activeDeck.src && activeDeck.paused) {
        void activeDeck.play().catch(() => {});
      }
    }
  }

  public updateFlightAudio(
    throttle: number,
    airspeedKts: number,
    grounded: boolean,
    boosting: boolean,
    engineStumble = false
  ): void {
    if (!this.ctx || !this.initialized || this.paused) return;
    if (this.isGrounded !== grounded) {
      this.isGrounded = grounded;
      this.syncMusicGain(0.35);
    }

    // Smoothly ramp voice ducking factor (fast dip when someone speaks, smooth recovery after)
    const prevDuck = this.speechDuck;
    const rate = this.speechDuckTarget < this.speechDuck ? 0.42 : 0.14;
    this.speechDuck += (this.speechDuckTarget - this.speechDuck) * rate;
    if (Math.abs(this.speechDuck - this.speechDuckTarget) < 0.005) {
      this.speechDuck = this.speechDuckTarget;
    }
    if (Math.abs(prevDuck - this.speechDuck) > 0.004) {
      this.syncMusicGain(0.14);
    }

    const now = this.ctx.currentTime;
    const stumbleJitter = engineStumble ? Math.sin(now * 38) * 14 : 0;
    const rpmFactor = 0.35 + throttle * 0.65 + (boosting ? 0.25 : 0);

    let baseFreq = 36 + rpmFactor * 48 + Math.min(airspeedKts, 160) * 0.14;
    let harmonicMult = 2.02;
    let filterHz = 160 + rpmFactor * 260;
    let volScale = 1.0;

    if (this.vehicleProfile === 'jet') {
      baseFreq = 68 + rpmFactor * 105 + Math.min(airspeedKts, 220) * 0.18;
      harmonicMult = 3.0;
      filterHz = 360 + rpmFactor * 640;
      volScale = 0.82;
    } else if (this.vehicleProfile === 'rotor') {
      baseFreq = 26 + rpmFactor * 28 + Math.sin(now * 28) * 3.5;
      harmonicMult = 1.5;
      filterHz = 140 + rpmFactor * 200;
      volScale = 1.04;
    } else if (this.vehicleProfile === 'glider') {
      baseFreq = 32 + rpmFactor * 22;
      harmonicMult = 1.98;
      filterHz = 110 + rpmFactor * 120;
      volScale = 0.4;
    } else if (this.vehicleProfile === 'twin_prop') {
      baseFreq = 39 + rpmFactor * 52 + Math.min(airspeedKts, 160) * 0.14;
      harmonicMult = 2.06;
      filterHz = 185 + rpmFactor * 290;
      volScale = 1.08;
    }

    const engineDuck = 0.22 + 0.78 * this.speechDuck;
    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
      this.engineOsc1.frequency.setTargetAtTime(Math.max(20, baseFreq + stumbleJitter), now, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(Math.max(40, (baseFreq + stumbleJitter) * harmonicMult), now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(filterHz, now, 0.08);
      const vol = (grounded ? 0.024 + throttle * 0.028 : 0.03 + throttle * 0.036) * volScale * engineDuck;
      this.engineGain.gain.setTargetAtTime(vol, now, 0.12);
    }

    // Gentle, natural air rush (tamed so high-speed flight never drowns voices or music)
    if (this.windFilter && this.windGain) {
      const speedNorm = Math.min(1, airspeedKts / 190);
      this.windFilter.frequency.setTargetAtTime(190 + speedNorm * 280, now, 0.12);
      const windVol = (grounded ? 0.002 : 0.003 + speedNorm * 0.014) * engineDuck;
      this.windGain.gain.setTargetAtTime(windVol, now, 0.12);
    }
  }

  private playShakerHit(now: number, level: number, freq = 5200): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    src.start(now, Math.random() * 0.5, 0.06);
  }

  private restartSynthLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    const meta = this.getTrackMeta(this.station);
    if (meta.kind !== 'synth') return;

    const eighthMs = Math.round((60 / meta.bpm / 2) * 1000);
    const scales: Record<SynthStationId, number[]> = {
      afro_benga: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
      savannah_lofi: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33],
      mombasa_taarab: [246.94, 261.63, 311.13, 329.63, 392.0, 415.3, 493.88, 523.25],
      rift_synth: [196.0, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    };
    const patterns: number[][] = [
      [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 5, 6, 4, 3, 2, 4],
      [2, 4, 5, 7, 6, 4, 3, 5, 1, 3, 4, 6, 5, 3, 2, 0],
      [0, 4, 3, 5, 2, 6, 5, 4, 1, 5, 4, 6, 3, 7, 5, 2],
    ];
    const bassSets: Record<SynthStationId, number[]> = {
      afro_benga: [130.81, 130.81, 146.83, 146.83, 110.0, 110.0, 98.0, 98.0],
      savannah_lofi: [110.0, 110.0, 87.31, 87.31, 98.0, 98.0, 82.41, 82.41],
      mombasa_taarab: [123.47, 123.47, 98.0, 98.0, 110.0, 110.0, 82.41, 98.0],
      rift_synth: [98.0, 98.0, 110.0, 110.0, 87.31, 87.31, 130.81, 98.0],
    };

    this.musicTimer = window.setInterval(() => {
      if (
        !this.ctx ||
        !this.musicGain ||
        this.ctx.state !== 'running' ||
        !this.isAudioPermittedNow()
      ) {
        return;
      }
      const curMeta = this.getTrackMeta(this.station);
      if (curMeta.kind !== 'synth') return;

      if (this.sequenceMode !== 'repeat_one' && this.musicStep > 0 && this.musicStep % 160 === 0) {
        const next = this.nextTrack();
        this.onStationAutoChanged?.(next);
        return;
      }

      const now = this.ctx.currentTime;
      const stationKey = this.station as SynthStationId;
      const pattern = patterns[(this.songVariation + Math.floor(this.musicStep / 32)) % patterns.length];
      const step = this.musicStep % pattern.length;
      const scale = scales[stationKey];
      const noteFreq = scale[pattern[step]] * (this.tensionMode ? 0.94 : 1);

      const shouldPlayNote =
        stationKey === 'savannah_lofi'
          ? step % 2 === 0 || step % 7 === 0
          : stationKey === 'afro_benga'
            ? step % 2 === 0 || step % 3 === 0
            : step % 2 === 0 || Math.random() > 0.3;

      if (shouldPlayNote) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type =
          stationKey === 'mombasa_taarab'
            ? 'triangle'
            : stationKey === 'rift_synth'
              ? 'sawtooth'
              : 'sine';

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value =
          stationKey === 'savannah_lofi' ? 950 : stationKey === 'rift_synth' ? 1600 : 2400;

        osc.frequency.setValueAtTime(noteFreq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(stationKey === 'rift_synth' ? 0.11 : 0.16, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (stationKey === 'savannah_lofi' ? 0.65 : 0.4));
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.7);
      }

      if (step % 4 === 0) {
        const bassArr = bassSets[stationKey];
        const bassFreq = bassArr[Math.floor(this.musicStep / 4) % bassArr.length];
        const pad = this.ctx.createOscillator();
        const padGain = this.ctx.createGain();
        const padFilter = this.ctx.createBiquadFilter();
        pad.type = stationKey === 'rift_synth' ? 'sawtooth' : 'triangle';
        pad.frequency.setValueAtTime(bassFreq, now);
        padFilter.type = 'lowpass';
        padFilter.frequency.value = stationKey === 'rift_synth' ? 460 : 320;
        padGain.gain.setValueAtTime(0.001, now);
        padGain.gain.linearRampToValueAtTime(0.18, now + 0.08);
        padGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
        pad.connect(padFilter);
        padFilter.connect(padGain);
        padGain.connect(this.musicGain);
        pad.start(now);
        pad.stop(now + 0.98);
      }

      if (stationKey === 'afro_benga' || stationKey === 'mombasa_taarab') {
        if (step % 2 === 1) {
          this.playShakerHit(now, 0.045, 5600);
        }
      } else if (stationKey === 'rift_synth' && step % 2 === 0) {
        this.playShakerHit(now, 0.035, 6800);
      }

      this.musicStep++;
    }, eighthMs);
  }

  public playCollisionImpact(
    kind: 'building' | 'tower' | 'tree' | 'ground' | 'water' | 'aircraft' | 'person' | 'vehicle',
    severity = 1
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const s = Math.max(0.4, Math.min(1.5, severity));

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = kind === 'water' ? 'sine' : 'sawtooth';
    sub.frequency.setValueAtTime(kind === 'tree' ? 140 : kind === 'person' ? 175 : 96, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.42 * s);
    subGain.gain.setValueAtTime(0.42 * s, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48 * s);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.52 * s);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = kind === 'water' ? 'lowpass' : 'bandpass';
      if (kind === 'water') {
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(220, now + 0.45);
      } else if (kind === 'tree') {
        filter.frequency.setValueAtTime(1850, now);
        filter.Q.value = 1.4;
      } else if (kind === 'person') {
        filter.frequency.setValueAtTime(980, now);
        filter.Q.value = 1.1;
      } else {
        filter.frequency.setValueAtTime(760, now);
        filter.Q.value = 0.9;
      }

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.38 * s, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'ground' ? 0.32 : 0.46) * s);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxGain);
      noise.start(now, Math.random() * 0.3, 0.55 * s);
    }

    if (kind === 'building' || kind === 'tower' || kind === 'aircraft' || kind === 'vehicle') {
      [310, 495].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const clang = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        clang.type = 'square';
        clang.frequency.setValueAtTime(freq, now + idx * 0.02);
        clang.frequency.exponentialRampToValueAtTime(freq * 0.62, now + 0.28);
        cGain.gain.setValueAtTime(0.11 * s, now + idx * 0.02);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        clang.connect(cGain);
        cGain.connect(this.sfxGain);
        clang.start(now + idx * 0.02);
        clang.stop(now + 0.34);
      });
    }
  }

  public playMasterCaution(): void {
    this.playToneSequence([880, 620, 880, 620], 0.09, 'sawtooth', 0.12);
  }

  public playRingChime(): void {
    this.playToneSequence([523.25, 659.25, 783.99], 0.08, 'sine', 0.2);
  }

  public playQuestComplete(): void {
    this.playToneSequence([392.0, 523.25, 659.25, 783.99, 1046.5], 0.1, 'triangle', 0.25);
  }

  public playScanPulse(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.35);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playDropCrate(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playAlertChirp(): void {
    this.playToneSequence([680, 520, 680], 0.07, 'square', 0.09);
  }

  public playRadioChirp(): void {
    this.playToneSequence([1080, 1340], 0.05, 'sine', 0.12);
  }

  public playUiClick(): void {
    this.playToneSequence([540], 0.04, 'sine', 0.1);
  }

  public playPilotMicChime(mood: 'hype' | 'chill' | 'warn' | 'laugh' = 'hype'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    if (mood === 'warn') {
      this.playToneSequence([780, 580], 0.055, 'triangle', 0.13);
    } else if (mood === 'laugh') {
      this.playToneSequence([587.33, 739.99, 880, 1046.5], 0.045, 'sine', 0.12);
    } else if (mood === 'chill') {
      this.playToneSequence([440, 554.37, 659.25], 0.05, 'triangle', 0.1);
    } else {
      this.playToneSequence([523.25, 659.25, 987.77], 0.045, 'sine', 0.12);
    }
  }

  public playSparHit(kind: 'jab' | 'heavy' | 'roast' | 'block' | 'ko'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    if (kind === 'jab') {
      this.playToneSequence([240, 140], 0.04, 'sawtooth', 0.22);
    } else if (kind === 'heavy') {
      this.playCollisionImpact('ground', 0.85);
      this.playToneSequence([180, 95], 0.06, 'sawtooth', 0.24);
    } else if (kind === 'roast') {
      this.playToneSequence([440, 622.25, 880, 1174.66], 0.055, 'square', 0.11);
    } else if (kind === 'block') {
      this.playToneSequence([340, 420], 0.04, 'triangle', 0.16);
    } else {
      this.playToneSequence([523.25, 659.25, 783.99, 1046.5], 0.08, 'triangle', 0.24);
    }
  }

  public playArcadeTap(lane: number, hit: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    if (!hit) {
      this.playToneSequence([150, 118], 0.05, 'sawtooth', 0.14);
      return;
    }
    const pentatonic = [293.66, 329.63, 392.0, 440.0, 587.33];
    const f = pentatonic[Math.abs(lane) % pentatonic.length];
    this.playToneSequence([f, f * 1.5], 0.045, 'triangle', 0.16);
  }

  public playImpactThud(heavy = false): void {
    this.playCollisionImpact(heavy ? 'building' : 'ground', heavy ? 1.1 : 0.75);
  }

  private playToneSequence(
    freqs: number[],
    stepSec: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * stepSec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 2.2);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + stepSec * 2.4);
    });
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.crossfadeTimer !== null) {
      window.clearInterval(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }
    if (this.speechDuckReleaseTimer !== null) {
      window.clearTimeout(this.speechDuckReleaseTimer);
      this.speechDuckReleaseTimer = null;
    }
    if (this.decks) {
      this.decks.forEach((d) => {
        d.pause();
        d.removeAttribute('src');
        d.load();
      });
      this.decks = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
