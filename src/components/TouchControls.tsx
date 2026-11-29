import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Crosshair,
  Flame,
  Footprints,
  Gamepad2,
  Home,
  Minus,
  Package,
  Plane,
  PlaneTakeoff,
  Plus,
  Radio,
  RotateCcw,
  Smartphone,
  Smile,
  Sparkles,
  Wind,
} from 'lucide-react';
import { ControlScheme, FlightInputState } from '../game/types';

interface TouchControlsProps {
  scheme: ControlScheme;
  throttle: number;
  boostEnergy: number;
  flaps: boolean;
  atHome: boolean;
  grounded: boolean;
  onFoot: boolean;
  distToAircraftM: number;
  airspeedKts: number;
  hasNearbyNpc: boolean;
  nearbyLabel?: string | null;
  pitchDeg: number;
  rollDeg: number;
  hudClean?: boolean;
  autopilotPhase?: 'off' | 'enroute' | 'orbiting';
  autopilotTargetLabel?: string | null;
  onStopAutopilot?: () => void;
  onQuickTakeoff?: () => void;
  onToggleWalk: () => void;
  onJumpWalk: () => void;
  onQuickJoke: () => void;
  onOpenActivities?: () => void;
  onInputChange: (input: Partial<FlightInputState>) => void;
  onSetThrottle: (value: number) => void;
  onToggleFlaps: () => void;
  onScan: () => void;
  onDrop: () => void;
  onCycleCamera: () => void;
  onHailNpc: () => void;
  onOpenHome: () => void;
}

function shapeStickCurve(v: number): number {
  const abs = Math.abs(v);
  if (abs < 0.04) return 0;
  const scaled = (abs - 0.04) / 0.96;
  return Math.sign(v) * (0.45 * scaled + 0.55 * scaled * scaled);
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  scheme,
  throttle,
  boostEnergy,
  flaps,
  atHome,
  grounded,
  onFoot,
  distToAircraftM,
  airspeedKts,
  hasNearbyNpc,
  nearbyLabel = null,
  pitchDeg,
  rollDeg,
  hudClean = false,
  autopilotPhase = 'off',
  autopilotTargetLabel = null,
  onStopAutopilot,
  onQuickTakeoff,
  onToggleWalk,
  onJumpWalk,
  onQuickJoke,
  onOpenActivities,
  onInputChange,
  onSetThrottle,
  onToggleFlaps,
  onScan,
  onDrop,
  onCycleCamera,
  onHailNpc,
  onOpenHome,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [, setTiltBaseline] = useState<{ beta: number; gamma: number } | null>(null);
  const latestOrientation = useRef<{ beta: number; gamma: number }>({ beta: 35, gamma: 0 });
  const [tiltDebug, setTiltDebug] = useState({ pitch: 0, roll: 0 });

  const heldButtons = useRef<Set<string>>(new Set());

  const recomputeButtons = () => {
    const h = heldButtons.current;
    const pitch = (h.has('up') ? 1 : 0) - (h.has('down') ? 1 : 0);
    const roll = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0);
    const yaw = (h.has('yawR') ? 1 : 0) - (h.has('yawL') ? 1 : 0);
    onInputChange({ pitch, roll, yaw });
  };

  const bindHold = (key: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      heldButtons.current.add(key);
      recomputeButtons();
    },
    onPointerUp: () => {
      heldButtons.current.delete(key);
      recomputeButtons();
    },
    onPointerLeave: () => {
      heldButtons.current.delete(key);
      recomputeButtons();
    },
    onPointerCancel: () => {
      heldButtons.current.delete(key);
      recomputeButtons();
    },
  });

  useEffect(() => {
    if (scheme !== 'tilt') {
      setTiltEnabled(false);
      return;
    }

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      if (ev.beta === null || ev.gamma === null) return;
      setTiltEnabled(true);
      latestOrientation.current = { beta: ev.beta, gamma: ev.gamma };

      setTiltBaseline((prev) => {
        const base = prev ?? { beta: ev.beta!, gamma: ev.gamma! };
        const rawPitch = (ev.beta! - base.beta) / 24;
        const rawRoll = (ev.gamma! - base.gamma) / 26;
        const pitch = Math.max(-1, Math.min(1, shapeStickCurve(rawPitch)));
        const roll = Math.max(-1, Math.min(1, shapeStickCurve(rawRoll)));
        setTiltDebug({ pitch, roll });
        onInputChange({ pitch, roll, yaw: roll * 0.25 });
        return prev ?? base;
      });
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      onInputChange({ pitch: 0, roll: 0, yaw: 0 });
    };
  }, [scheme, onInputChange]);

  const requestTiltPermission = async () => {
    const devOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const res = await devOri.requestPermission();
        if (res === 'granted') {
          setTiltBaseline({ ...latestOrientation.current });
          setTiltEnabled(true);
        }
      } catch {
        // Ignore if denied or unsupported
      }
    } else {
      setTiltBaseline({ ...latestOrientation.current });
      setTiltEnabled(true);
    }
  };

  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.44;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobPos({ x: dx, y: dy });
    const normX = shapeStickCurve(dx / maxR);
    const normY = shapeStickCurve(dy / maxR);
    onInputChange({
      roll: normX,
      pitch: -normY,
      yaw: normX * 0.45,
    });
  };

  const resetJoystick = () => {
    activePointerId.current = null;
    setStickActive(false);
    setKnobPos({ x: 0, y: 0 });
    onInputChange({ pitch: 0, roll: 0, yaw: 0 });
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-2.5 pb-2.5 sm:px-5 sm:pb-3.5">
      {/* LEFT THUMB ZONE */}
      <div className="pointer-events-auto flex items-end gap-2">
        {scheme === 'joystick' && (
          <div className="flex flex-col items-center gap-1">
            {!hudClean && (
              <div className="font-mono-tabular rounded-md border border-white/10 bg-slate-950/55 px-2 py-0.5 text-[9px] font-semibold text-slate-300">
                P {pitchDeg >= 0 ? `+${pitchDeg}` : pitchDeg}° · B {rollDeg >= 0 ? `+${rollDeg}` : rollDeg}°
              </div>
            )}
            <div
              ref={stickRef}
              onPointerDown={(e) => {
                e.preventDefault();
                activePointerId.current = e.pointerId;
                setStickActive(true);
                e.currentTarget.setPointerCapture(e.pointerId);
                updateJoystickFromEvent(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (activePointerId.current === e.pointerId) {
                  updateJoystickFromEvent(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (activePointerId.current === e.pointerId) {
                  resetJoystick();
                }
              }}
              onPointerCancel={resetJoystick}
              className={`relative h-32 w-32 rounded-full border shadow-xl touch-none transition-colors sm:h-36 sm:w-36 ${
                stickActive
                  ? 'border-amber-400/70 bg-slate-950/60'
                  : 'border-white/20 bg-slate-950/42'
              }`}
              aria-label="Flight virtual joystick"
            >
              <div className="pointer-events-none absolute inset-3.5 rounded-full border border-dashed border-white/12" />
              <div className="pointer-events-none absolute inset-9 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute left-1/2 top-2 bottom-2 w-px -translate-x-1/2 bg-white/10" />
              <div className="pointer-events-none absolute top-1/2 left-2 right-2 h-px -translate-y-1/2 bg-white/10" />

              <svg
                width="144"
                height="144"
                viewBox="-72 -72 144 144"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <line
                  x1="0"
                  y1="0"
                  x2={knobPos.x}
                  y2={knobPos.y}
                  stroke={stickActive ? '#fbbf24' : 'rgba(148,163,184,0.45)'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="0" cy="0" r="2.8" fill="rgba(255,255,255,0.4)" />
              </svg>

              <div
                style={{
                  transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
                }}
                className={`pointer-events-none absolute left-1/2 top-1/2 -ml-5.5 -mt-5.5 flex h-11 w-11 items-center justify-center rounded-full border shadow-lg ${
                  stickActive
                    ? 'border-amber-200 bg-amber-400 text-slate-950'
                    : 'border-amber-300/60 bg-amber-500/80 text-slate-950'
                }`}
              >
                <div className="h-2.5 w-2.5 rounded-full bg-slate-950/35" />
              </div>

              <span className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[8px] font-semibold tracking-wider text-slate-400">
                {onFoot ? 'WALK' : 'YOKE'}
              </span>
            </div>
          </div>
        )}

        {scheme === 'buttons' && (
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-slate-950/75 p-2">
            <button
              type="button"
              {...bindHold('yawL')}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-xs font-semibold text-slate-200 active:bg-amber-500 active:text-slate-950"
              aria-label="Yaw Left"
            >
              Y-L
            </button>
            <button
              type="button"
              {...bindHold('up')}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-slate-100 active:bg-amber-500 active:text-slate-950"
              aria-label="Climb"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              {...bindHold('yawR')}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-xs font-semibold text-slate-200 active:bg-amber-500 active:text-slate-950"
              aria-label="Yaw Right"
            >
              Y-R
            </button>
            <button
              type="button"
              {...bindHold('left')}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-slate-100 active:bg-amber-500 active:text-slate-950"
              aria-label="Bank Left"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              {...bindHold('down')}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-slate-100 active:bg-amber-500 active:text-slate-950"
              aria-label="Dive"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
            <button
              type="button"
              {...bindHold('right')}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-slate-100 active:bg-amber-500 active:text-slate-950"
              aria-label="Bank Right"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}

        {scheme === 'tilt' && (
          <div className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-slate-950/80 p-3 text-xs">
            <div className="flex items-center gap-2 font-medium text-amber-300">
              <Smartphone className="h-4 w-4" />
              <span>{tiltEnabled ? 'Gyro Tilt Active' : 'Enable Device Tilt'}</span>
            </div>
            <div className="font-mono-tabular text-[11px] text-slate-300">
              Pitch {tiltDebug.pitch.toFixed(2)} · Bank {tiltDebug.roll.toFixed(2)}
            </div>
            <button
              type="button"
              onClick={requestTiltPermission}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-slate-950 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{tiltEnabled ? 'Zero Tilt' : 'Activate Gyro'}</span>
            </button>
          </div>
        )}

        {scheme === 'keyboard' && !hudClean && (
          <div className="hidden rounded-xl border border-white/10 bg-slate-950/65 px-3 py-1.5 text-[11px] text-slate-300 md:block">
            {onFoot ? (
              <>
                <span className="font-semibold text-white">W/S</span> Walk ·{' '}
                <span className="font-semibold text-white">A/D</span> Turn ·{' '}
                <span className="font-semibold text-white">Q/E</span> Strafe ·{' '}
                <span className="font-semibold text-white">Space</span> Jump ·{' '}
                <span className="font-semibold text-white">Shift</span> Sprint ·{' '}
                <span className="font-semibold text-white">X</span> Board
              </>
            ) : (
              <>
                <span className="font-semibold text-white">W/S</span> Pitch ·{' '}
                <span className="font-semibold text-white">A/D</span> Bank ·{' '}
                <span className="font-semibold text-white">Q/E</span> Yaw ·{' '}
                <span className="font-semibold text-white">R/V</span> Thr ·{' '}
                <span className="font-semibold text-white">B</span> Flaps ·{' '}
                <span className="font-semibold text-white">F</span> Scan ·{' '}
                <span className="font-semibold text-white">G</span> Drop ·{' '}
                <span className="font-semibold text-white">X</span> Walk
              </>
            )}
          </div>
        )}
      </div>

      {/* RIGHT THUMB ZONE */}
      <div className="pointer-events-auto flex items-end gap-2.5">
        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {onFoot ? (
              <button
                type="button"
                onClick={onToggleWalk}
                className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold shadow-lg active:scale-95 ${
                  distToAircraftM <= 10.5
                    ? 'border-emerald-300/60 bg-emerald-500 text-slate-950'
                    : 'border-amber-300/60 bg-amber-500/90 text-slate-950'
                }`}
              >
                <Plane className="h-4 w-4" />
                <span>
                  {distToAircraftM <= 10.5 ? 'Board Plane (X)' : `Plane ${distToAircraftM}m`}
                </span>
              </button>
            ) : (
              <>
                {autopilotPhase !== 'off' && onStopAutopilot && (
                  <button
                    type="button"
                    onClick={onStopAutopilot}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl border border-cyan-300/60 bg-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg active:scale-95"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      AP: {autopilotTargetLabel ?? 'Tour'} · Take Control
                    </span>
                  </button>
                )}

                {grounded && airspeedKts <= 8 && autopilotPhase === 'off' && (
                  <button
                    type="button"
                    onClick={onToggleWalk}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-300/55 bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950 shadow-lg active:scale-95"
                  >
                    <Footprints className="h-4 w-4" />
                    <span>Walk Out</span>
                  </button>
                )}

                {grounded && throttle < 0.72 && autopilotPhase === 'off' && onQuickTakeoff && (
                  <button
                    type="button"
                    onClick={onQuickTakeoff}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-300/60 bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg active:scale-95"
                  >
                    <PlaneTakeoff className="h-4 w-4" />
                    <span>Takeoff</span>
                  </button>
                )}
              </>
            )}

            {atHome && (
              <button
                type="button"
                onClick={onOpenHome}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg active:scale-95"
              >
                <Home className="h-4 w-4" />
                <span>Enter Karen Home</span>
              </button>
            )}

            {hasNearbyNpc && (
              <button
                type="button"
                onClick={onHailNpc}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg active:scale-95"
              >
                <Radio className="h-4 w-4" />
                <span>{nearbyLabel ? `Vibe / Fight · ${nearbyLabel}` : 'Talk / Fight NPC'}</span>
              </button>
            )}

            {(onFoot || (grounded && airspeedKts <= 8 && autopilotPhase === 'off')) && onOpenActivities && (
              <button
                type="button"
                onClick={onOpenActivities}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-400/45 bg-slate-950/85 px-3 py-2 text-xs font-bold text-amber-300 shadow-lg hover:bg-slate-900 active:scale-95"
              >
                <Gamepad2 className="h-4 w-4" />
                <span>254 Games</span>
              </button>
            )}
          </div>

          {onFoot ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onQuickJoke}
                className="flex h-11 items-center justify-center gap-1 rounded-xl border border-amber-400/40 bg-slate-950/72 px-2.5 text-xs font-semibold text-amber-300 hover:bg-slate-800 active:scale-95"
                title="Spoken Kenyan Pilot Quip"
                aria-label="Pilot Quip"
              >
                <Smile className="h-4 w-4" />
                <span>Quip</span>
              </button>
              <button
                type="button"
                onClick={onCycleCamera}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/72 text-slate-200 hover:bg-slate-800 active:scale-95"
                title="Switch Camera (C)"
                aria-label="Switch Camera"
              >
                <Camera className="h-4 w-4" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onInputChange({ boost: true });
                }}
                onPointerUp={() => onInputChange({ boost: false })}
                onPointerLeave={() => onInputChange({ boost: false })}
                onPointerCancel={() => onInputChange({ boost: false })}
                className="flex h-11 items-center justify-center gap-1 rounded-xl border border-sky-400/50 bg-sky-500/90 px-3 text-xs font-bold text-slate-950 shadow-md active:scale-95"
                title="Hold to Sprint (Shift)"
                aria-label="Sprint"
              >
                <Footprints className="h-4 w-4" />
                <span>Sprint</span>
              </button>
              <button
                type="button"
                onClick={onJumpWalk}
                className="flex h-11 items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500 px-3.5 text-xs font-bold text-slate-950 shadow-md active:scale-95"
                title="Jump (Space)"
                aria-label="Jump"
              >
                <ArrowUp className="h-4 w-4" />
                <span>Jump</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 sm:gap-1.5">
              {grounded && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onInputChange({ brake: true });
                  }}
                  onPointerUp={() => onInputChange({ brake: false })}
                  onPointerLeave={() => onInputChange({ brake: false })}
                  onPointerCancel={() => onInputChange({ brake: false })}
                  className="flex h-10 min-w-[42px] items-center justify-center rounded-xl border border-rose-400/45 bg-rose-600/85 px-2 text-[11px] font-bold text-white active:scale-95 sm:h-11"
                  title="Hold Wheel Brakes (Space)"
                  aria-label="Wheel Brakes"
                >
                  BRK
                </button>
              )}
              <button
                type="button"
                onClick={onQuickJoke}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-slate-950/68 text-amber-300 hover:bg-slate-800 active:scale-95 sm:h-11 sm:w-11"
                title="Pilot Quip"
                aria-label="Pilot Quip"
              >
                <Smile className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onToggleFlaps}
                className={`flex h-10 min-w-[42px] items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-semibold active:scale-95 sm:h-11 ${
                  flaps
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                    : 'border-white/15 bg-slate-950/68 text-slate-200 hover:bg-slate-800'
                }`}
                title="Toggle Landing Flaps (B)"
                aria-label="Toggle Flaps"
              >
                <Wind className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Flap</span>
              </button>
              <button
                type="button"
                onClick={onCycleCamera}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-950/68 text-slate-200 hover:bg-slate-800 active:scale-95 sm:h-11 sm:w-11"
                title="Switch Camera (C)"
                aria-label="Switch Camera"
              >
                <Camera className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onDrop}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-950/68 text-orange-300 hover:bg-slate-800 active:scale-95 sm:h-11 sm:w-11"
                title="Air-Drop Supply Crate (G)"
                aria-label="Drop Supply Crate"
              >
                <Package className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onScan}
                className="flex h-10 min-w-[42px] items-center justify-center gap-1 rounded-xl border border-sky-400/40 bg-sky-600/80 px-2 text-[11px] font-semibold text-white hover:bg-sky-500 active:scale-95 sm:h-11"
                title="Gimbal Survey Scan (F)"
                aria-label="Survey Scan"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Scan</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onInputChange({ boost: true });
                }}
                onPointerUp={() => onInputChange({ boost: false })}
                onPointerLeave={() => onInputChange({ boost: false })}
                onPointerCancel={() => onInputChange({ boost: false })}
                disabled={boostEnergy < 5}
                className="flex h-10 min-w-[44px] items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/90 px-2 text-[11px] font-bold text-slate-950 shadow-md active:scale-95 disabled:opacity-40 sm:h-11"
                title="Turbo Boost (Shift)"
                aria-label="Boost"
              >
                <Flame className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Boost</span>
              </button>
            </div>
          )}
        </div>

        {/* Compact Vertical Throttle Control (hidden when walking on foot) */}
        {!onFoot && (
          <div className="flex flex-col items-center gap-0.5 rounded-2xl border border-white/15 bg-slate-950/65 px-1.5 py-1.5">
            <button
              type="button"
              onClick={() => onSetThrottle(Math.min(1, throttle + 0.12))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800/80 text-amber-300 hover:bg-slate-700 active:scale-95"
              aria-label="Increase Throttle"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tabular text-[10px] font-semibold text-amber-300">
              {Math.round(throttle * 100)}%
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(throttle * 100)}
              onChange={(e) => onSetThrottle(Number(e.target.value) / 100)}
              aria-label="Throttle"
              className="h-16 w-4 cursor-pointer accent-amber-500 [writing-mode:vertical-lr] [direction:rtl] sm:h-20"
            />
            <button
              type="button"
              onClick={() => onSetThrottle(Math.max(0, throttle - 0.12))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800/80 text-slate-300 hover:bg-slate-700 active:scale-95"
              aria-label="Decrease Throttle"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
