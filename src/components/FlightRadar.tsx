import React from 'react';
import { KENYAN_AIRPORTS, LANDMARKS, NPC_CHARACTERS } from '../game/questSystem';
import { AiAircraftBlip, CustomDestination, DynamicScenario, Quest } from '../game/types';

interface FlightRadarProps {
  posX: number;
  posZ: number;
  headingDeg: number;
  activeQuest: Quest | null;
  activeScenario: DynamicScenario | null;
  customDestination: CustomDestination | null;
  aiTraffic?: AiAircraftBlip[];
  onOpenMap?: () => void;
}

export const FlightRadar: React.FC<FlightRadarProps> = ({
  posX,
  posZ,
  headingDeg,
  activeQuest,
  activeScenario,
  customDestination,
  aiTraffic = [],
  onOpenMap,
}) => {
  const size = 104;
  const half = size / 2;
  const range = 2200;

  const toRadar = (wx: number, wz: number) => {
    const dx = ((wx - posX) / range) * (half - 8);
    const dz = ((wz - posZ) / range) * (half - 8);
    const dist = Math.hypot(dx, dz);
    const maxR = half - 7;
    if (dist > maxR) {
      return { x: half + (dx / dist) * maxR, y: half + (dz / dist) * maxR, clamped: true };
    }
    return { x: half + dx, y: half + dz, clamped: false };
  };

  const nextWp = activeQuest?.waypoints.find((w) => !w.completed) ?? null;
  const wpPt = nextWp ? toRadar(nextWp.x, nextWp.z) : null;
  const scPt =
    activeScenario && !activeScenario.resolved ? toRadar(activeScenario.x, activeScenario.z) : null;
  const cdPt = customDestination ? toRadar(customDestination.x, customDestination.z) : null;

  return (
    <button
      type="button"
      onClick={onOpenMap}
      title="Open Full Kenya Map & Custom Destination"
      className="relative flex flex-col items-center group"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="rounded-full border border-white/15 bg-slate-950/85 shadow-lg transition-colors group-hover:border-emerald-400/60"
      >
        <circle cx={half} cy={half} r={half - 10} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
        <circle cx={half} cy={half} r={(half - 10) * 0.5} fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
        <line x1={half} y1={6} x2={half} y2={size - 6} stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
        <line x1={6} y1={half} x2={size - 6} y2={half} stroke="rgba(148,163,184,0.12)" strokeWidth="1" />

        {/* Landmarks */}
        {LANDMARKS.map((lm) => {
          const p = toRadar(lm.x, lm.z);
          if (p.clamped) return null;
          return <circle key={lm.id} cx={p.x} cy={p.y} r={1.8} fill="#64748b" />;
        })}

        {/* Kenyan Airports */}
        {KENYAN_AIRPORTS.map((ap) => {
          const p = toRadar(ap.x, ap.z);
          return (
            <rect
              key={ap.id}
              x={p.x - 3.5}
              y={p.y - 1.3}
              width={7}
              height={2.6}
              rx={0.6}
              fill={ap.id === 'home' ? '#fbbf24' : '#e2e8f0'}
              opacity={p.clamped ? 0.55 : 1}
            />
          );
        })}

        {/* NPCs */}
        {NPC_CHARACTERS.map((npc) => {
          const p = toRadar(npc.x, npc.z);
          if (p.clamped) return null;
          return <circle key={npc.id} cx={p.x} cy={p.y} r={2.2} fill="#34d399" />;
        })}

        {/* Live AI Aircraft Traffic (5 distinct aircraft types) */}
        {aiTraffic.map((ai) => {
          const p = toRadar(ai.x, ai.z);
          const color =
            ai.kind === 'jet'
              ? '#7dd3fc'
              : ai.kind === 'twin_prop'
                ? '#c4b5fd'
                : ai.kind === 'chopper'
                  ? '#34d399'
                  : ai.kind === 'glider'
                    ? '#fde047'
                    : '#f8fafc';
          return (
            <g key={ai.id} transform={`translate(${p.x}, ${p.y}) rotate(${ai.headingDeg})`} opacity={p.clamped ? 0.6 : 0.95}>
              {ai.kind === 'chopper' ? (
                <path d="M-3,0 L3,0 M0,-3 L0,3" stroke={color} strokeWidth="1.4" />
              ) : ai.kind === 'glider' ? (
                <path d="M-4,0 L4,0 M0,-2.5 L0,3" stroke={color} strokeWidth="1.2" />
              ) : (
                <polygon points={ai.kind === 'jet' ? '0,-4.2 3.2,2.8 -3.2,2.8' : '0,-3.2 2.4,2.3 -2.4,2.3'} fill={color} />
              )}
            </g>
          );
        })}

        {/* Custom Destination Emerald Pin */}
        {cdPt && (
          <circle
            cx={cdPt.x}
            cy={cdPt.y}
            r={4.2}
            fill="#10b981"
            stroke="#d1fae5"
            strokeWidth="1.2"
          />
        )}

        {/* Quest Waypoint */}
        {wpPt && (
          <circle
            cx={wpPt.x}
            cy={wpPt.y}
            r={3.8}
            fill="#38bdf8"
            stroke="#e0f2fe"
            strokeWidth="1.2"
          />
        )}

        {/* Unexpected Scenario Marker */}
        {scPt && (
          <rect
            x={scPt.x - 3.5}
            y={scPt.y - 3.5}
            width={7}
            height={7}
            transform={`rotate(45 ${scPt.x} ${scPt.y})`}
            fill="#f97316"
            stroke="#ffedd5"
            strokeWidth="1"
          />
        )}

        {/* Player Aircraft Arrow */}
        <g transform={`translate(${half}, ${half}) rotate(${headingDeg})`}>
          <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#fbbf24" />
        </g>
      </svg>
      <span className="mt-1 font-mono-tabular text-[10px] font-medium text-slate-300 group-hover:text-emerald-300">
        HDG {String(headingDeg).padStart(3, '0')}° · MAP
      </span>
    </button>
  );
};
