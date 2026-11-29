import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  Cpu,
  Gamepad2,
  GraduationCap,
  Heart,
  MapPin,
  Music,
  Plane,
  Radio,
  ShieldCheck,
  Sparkles,
  Volume2,
  Wind,
  X,
} from 'lucide-react';

export type CreditsGuideTab = 'credits' | 'guide' | 'technical';

interface CreditsGuideModalProps {
  initialTab?: CreditsGuideTab;
  onClose: () => void;
}

export const CreditsGuideModal: React.FC<CreditsGuideModalProps> = ({
  initialTab = 'credits',
  onClose,
}) => {
  const [tab, setTab] = useState<CreditsGuideTab>(initialTab);

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col bg-slate-950/96 text-slate-100">
      {/* Kenyan National Flag Tricolor Accent Strip */}
      <div className="flex h-2.5 w-full shrink-0">
        <div className="flex-1 bg-neutral-950" />
        <div className="w-2 bg-white" />
        <div className="flex-1 bg-red-600" />
        <div className="w-2 bg-white" />
        <div className="flex-1 bg-emerald-600" />
      </div>

      {/* Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-400/25 bg-gradient-to-r from-neutral-950 via-red-950/35 to-emerald-950/40 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-gradient-to-br from-red-600/30 via-neutral-900 to-emerald-600/30 text-amber-300 shadow-lg">
            <Plane className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                Jamhuri ya Anga · Kenya Flight Deck
              </span>
            </div>
            <h1 className="truncate font-display text-lg font-bold tracking-wide text-white sm:text-xl">
              Nairobi Skybound — Credits, User Guide &amp; Aerospace Brief
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-slate-950 shadow hover:bg-amber-400 active:scale-95"
        >
          <span>Rudi Angani (Fly)</span>
          <X className="h-4 w-4" />
        </button>
      </header>

      {/* Navigation Tabs */}
      <div className="shrink-0 border-b border-white/10 bg-slate-900/75 px-4 py-2.5 sm:px-6">
        <div className="mx-auto grid max-w-4xl grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setTab('credits')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-xs font-bold transition-colors ${
              tab === 'credits'
                ? 'border-red-500/70 bg-gradient-to-r from-red-600/85 to-amber-500/85 text-white shadow'
                : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-white/25'
            }`}
          >
            <Award className="h-4 w-4 shrink-0" />
            <span className="truncate">Heko Credits</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-xs font-bold transition-colors ${
              tab === 'guide'
                ? 'border-emerald-400/70 bg-emerald-600 text-white shadow'
                : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-white/25'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span className="truncate">Pilot Guide</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('technical')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-xs font-bold transition-colors ${
              tab === 'technical'
                ? 'border-amber-400/70 bg-amber-500 text-slate-950 shadow'
                : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-white/25'
            }`}
          >
            <Cpu className="h-4 w-4 shrink-0" />
            <span className="truncate">Tech Writeups</span>
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="sky-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-7">
        <div className="mx-auto max-w-4xl space-y-5">
          {tab === 'credits' && (
            <>
              {/* Hero Tribute Banner */}
              <section className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-br from-neutral-900 via-red-950/35 to-emerald-950/45 p-5 shadow-2xl sm:p-7">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                    Harambee · Made for Kenyan Skies
                  </span>
                  <span className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                    TUK Aerospace Spirit
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
                  “Jambo Aviator! Twende Juu ya Mawingu.”
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200">
                  From the red murram of Wilson Airport and Uhuru Park’s green lawns to the snows of Batian Peak, Lake Nakuru’s pink shores, Turkana’s jade desert wind, and Mombasa’s Swahili coast — <strong className="text-amber-300">Nairobi Skybound</strong> celebrates the spirit of Kenyan aviation and everyday life on the ground.
                </p>

                {/* Spotlight Credit Card */}
                <div className="mt-6 rounded-2xl border border-amber-400/50 bg-slate-950/85 p-5 shadow-xl">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-red-600 via-neutral-900 to-emerald-600 text-amber-300 shadow-lg">
                      <GraduationCap className="h-8 w-8" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                        Visionary Creator &amp; Aeronautical Lead
                      </div>
                      <h3 className="mt-0.5 font-display text-xl font-bold text-white sm:text-2xl">
                        Nickson Oduor
                      </h3>
                      <p className="text-sm font-semibold text-amber-300">
                        Aeronautical Engineering Student · Technical University of Kenya (TUK), Nairobi
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        Conceived with the passion of a Kenyan aerospace engineer: blending real high-altitude density physics, bush-strip approaches, vibrant local voices, gospel and Afro-benga flight playlists, and smooth performance crafted for everyday Android phones across Kenya.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Kenyan Cultural & Engineering Pillars */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-red-500/30 bg-slate-900/80 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-300">
                    <MapPin className="h-4 w-4" />
                    <span>254 Aviation Heritage</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Inspired by Nairobi’s Wilson Airport (HKNW), JKIA heavy traffic, bush flyers crossing the Great Rift Valley, and TUK’s Haile Selassie Avenue engineering workshops.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/15 bg-slate-900/80 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Music className="h-4 w-4" />
                    <span>Sauti &amp; Safari Rhythm</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Featuring uplifting choir &amp; gospel tracks alongside coastal Taarab, Benga guitar grooves, and spoken greetings from mechanics, rangers, matatu touts, and fishermen below.
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <Heart className="h-4 w-4" />
                    <span>Built for Mwananchi Phones</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Engineered carefully so budget Android devices enjoy crisp skies, responsive virtual joystick or tilt controls, and steady frame rates without overheating.
                  </p>
                </div>
              </div>
            </>
          )}

          {tab === 'guide' && (
            <>
              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/25 p-4">
                <h2 className="font-display text-lg font-bold text-white">
                  Karibu Cockpit! Pilot Quick-Start Guide
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  Whether you are flying on an Android touchscreen or a desktop keyboard, here is everything you need to take off, explore Kenya, and earn Captain rank.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/12 bg-slate-900/80 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                    <Gamepad2 className="h-4 w-4" />
                    <span>1. Flight Controls (Android &amp; PC)</span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    <li>
                      <strong className="text-white">Virtual Joystick:</strong> Drag the left thumb yoke to pitch and bank smoothly; slide the throttle bar on the right to climb or slow down.
                    </li>
                    <li>
                      <strong className="text-white">Gyro Tilt / Tap Pad:</strong> Switch anytime in <em>Settings → Controls &amp; HUD</em>. Enable <strong>Auto-Level Assist</strong> for effortless one-thumb flying.
                    </li>
                    <li>
                      <strong className="text-white">Keyboard &amp; Pause:</strong> W/S pitch, A/D roll, Q/E rudder, R/V throttle, Shift boost, F scan, G drop, B flaps, C camera, and <strong>P / Esc</strong> (or top <em>Pause</em>) to pause flight &amp; audio anytime.
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-white/12 bg-slate-900/80 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-sky-300">
                    <Plane className="h-4 w-4" />
                    <span>2. Takeoff, Refueling &amp; Smooth Landings</span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    <li>
                      <strong className="text-white">Quick Launch:</strong> When parked on a runway, tap <strong>Takeoff</strong> or push throttle above 65% and pull back gently above 55 KT.
                    </li>
                    <li>
                      <strong className="text-white">Avgas Refueling:</strong> Land on any Kenyan runway or roll onto the yellow <strong>AVGAS FUEL</strong> apron bay to top up automatically to 100%. Below 28% fuel, the HUD displays heading &amp; distance to the nearest strip (plus a Mobile Bowzer if stranded off-runway).
                    </li>
                    <li>
                      <strong className="text-white">Real Collisions:</strong> Avoid flying into KICC towers, trees, or parked jets — impacts deal hull damage, trigger alarms, and bounce your airframe.
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-white/12 bg-slate-900/80 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                    <Compass className="h-4 w-4" />
                    <span>3. Kenya Map, Autopilot &amp; Fleet</span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    <li>
                      <strong className="text-white">Kenya Map &amp; Custom Pin:</strong> Open <em>Kenya Map</em> to tap anywhere in the Republic or pick an airport/attraction as your custom GPS route.
                    </li>
                    <li>
                      <strong className="text-white">Scenic Autopilot:</strong> Tap <em>Auto-Orbit</em> on any landmark or airfield to let the plane fly there and orbit safely for sightseeing. Moving the stick takes manual control back anytime.
                    </li>
                    <li>
                      <strong className="text-white">5 Aircraft Fleet:</strong> Switch between the Savannah Scout, Kifaru Twin, Maasai Glider, Jambo Jet, and Harambee Tilt-Rotor in <em>Fleet</em>.
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-white/12 bg-slate-900/80 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-rose-300">
                    <Volume2 className="h-4 w-4" />
                    <span>4. Music, Voices &amp; Pilot Logbook</span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    <li>
                      <strong className="text-white">Radio &amp; Custom Playlist:</strong> Open <em>Music</em> to choose from 14 stations, repeat one track, play sequentially, or curate your own custom list.
                    </li>
                    <li>
                      <strong className="text-white">Smart Voice Ducking:</strong> When mechanics, rangers, or crowds near airfields speak to you, music and engine noise gently lower so you hear them clearly.
                    </li>
                    <li>
                      <strong className="text-white">Live Progress Capture:</strong> Your distance flown, max speed, altitude records, visited biomes, airfields, and landmarks are saved automatically — review them inside <em>Karen Homestead → Pilot Logbook</em>.
                    </li>
                  </ul>
                </div>
              </div>
            </>
          )}

          {tab === 'technical' && (
            <>
              <div className="rounded-2xl border border-amber-400/35 bg-amber-950/20 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-4 w-4" />
                  <span>Technical University of Kenya · Aerospace &amp; Systems Architecture</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Engineering notes covering the aerodynamic model, procedural Kenyan topography, audio DSP ducking, and mobile GPU optimizations powering Nairobi Skybound.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <article className="rounded-2xl border border-white/12 bg-slate-900/85 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-sky-300">
                    <Wind className="h-4 w-4" />
                    <span>ISA Density Altitude &amp; Flight Model</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Kenyan aviation spans sea-level humid air at Mombasa (HKMO, ~100% air density, 30°C) up to hot-and-high plateaus in Nairobi (~1,670m, ~84% density) and thin alpine air around Mt. Kenya (&gt;4,000m MSL).
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    The physics integrator scales lift, induced drag, engine thrust lapse, and thermal cooling dynamically using local air density (<code className="text-amber-300">airDensityPct</code>) and aircraft wing/flaps configuration, while enforcing true stall recovery and sink-rate landing checks.
                  </p>
                </article>

                <article className="rounded-2xl border border-white/12 bg-slate-900/85 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                    <Compass className="h-4 w-4" />
                    <span>Procedural Kenya GIS &amp; Shore Blending</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Terrain elevation is evaluated analytically with seeded multi-octave Fractional Brownian Motion (<code className="text-emerald-300">fbm2D</code>) sculpted into the Rift Valley escarpment, Ngong Hills, Menengai Crater, Mt. Kenya massif, coastal dunes, and Turkana basin.
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    Hydrological basins (Uhuru Lake, Naivasha, Nakuru, Turkana), major rivers (Tana, Athi-Galana, Ewaso Ng’iro), national highways (A109, A2, A104, B1, A1, B8), and Kenyan ecological forests (Aberdares, Mau, Kakamega, Karura, Arabuko-Sokoke) follow authentic geographical corridors.
                  </p>
                </article>

                <article className="rounded-2xl border border-white/12 bg-slate-900/85 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                    <Radio className="h-4 w-4" />
                    <span>Live Airspace Traffic &amp; Audio Ducking</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Twenty-four autonomous AI aircraft across five airframe classes (regional jets, twin props, bush Cessnas, rotorcraft, and ridge gliders) patrol Kenyan airways and appear live on the cockpit radar and Republic map.
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    The Web Audio engine blends synthesized engine harmonics and gentle lowpass slipstream air with dual-deck MP3 crossfades, automatically applying a smooth gain duck (<code className="text-amber-300">0.26x</code>) whenever Web Speech crowd voices or NPC captions activate, and halting cleanly when paused.
                  </p>
                </article>

                <article className="rounded-2xl border border-white/12 bg-slate-900/85 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-rose-300">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Budget Android WebGL Optimization</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    To maintain crisp gameplay on entry-level Android GPUs (Mali / Adreno mobile chips), the renderer detects touch/mobile viewports and caps pixel ratio at <code className="text-rose-300">1.35x</code> with <code className="text-rose-300">1024px</code> PCF shadows.
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    Per-frame <code className="text-rose-300">THREE.Color</code> heap allocations are eliminated, pause mode suspends world updates and throttles rendering to save battery, and off-range crowds, wildlife, vehicles, mist, and dhows toggle <code className="text-rose-300">.visible = false</code> to skip distant GPU draw calls.
                  </p>
                </article>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
