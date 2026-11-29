import React, { useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
} from '@vis.gl/react-google-maps';
import {
  BookOpen,
  Compass,
  Globe,
  MapPin,
  Navigation,
  PlaneLanding,
  Radar,
  Search,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  ABERDARE_FOREST_CENTER,
  AMBOSELI_CENTER,
  ARABUKO_FOREST_CENTER,
  ELDORET_CENTER,
  FOURTEEN_FALLS_CENTER,
  JKIA_CENTER,
  KAKAMEGA_FOREST_CENTER,
  KARURA_CENTER,
  kenyaLatLngToWorld,
  KILIMANJARO_CENTER,
  KISUMU_CENTER,
  LAKE_NAIVASHA_CENTER,
  LAKE_NAKURU_CENTER,
  LAMU_CENTER,
  LODWAR_CENTER,
  MACHAKOS_CENTER,
  MALINDI_CENTER,
  MAU_FOREST_CENTER,
  MOMBASA_CENTER,
  MT_KENYA_CENTER,
  NAIROBI_PARK_CENTER,
  NAKURU_CENTER,
  NANYUKI_CENTER,
  SAMBURU_CENTER,
  THIKA_CENTER,
  TURKANA_CENTER,
  VOI_CENTER,
  WESTLANDS_CENTER,
  WORLD_HALF,
  worldToKenyaLatLng,
} from '../game/noise';
import { KENYA_47_COUNTIES, KENYAN_AIRPORTS, LANDMARKS } from '../game/questSystem';
import { AiAircraftBlip, AutopilotTarget, CustomDestination, Quest } from '../game/types';

interface KenyaMapModalProps {
  posX: number;
  posZ: number;
  headingDeg: number;
  customDestination: CustomDestination | null;
  autopilotTarget: AutopilotTarget | null;
  activeQuest: Quest | null;
  aiTraffic: AiAircraftBlip[];
  visitedAirports: string[];
  onSetCustomDestination: (dest: CustomDestination | null) => void;
  onStartAutopilotTour: (target: AutopilotTarget) => void;
  onStopAutopilot: () => void;
  onDepartAirport: (airportId: string) => void;
  onLearnMore: (placeId: string) => void;
  onClose: () => void;
}

interface SelectedSatelliteFeature {
  id: string;
  kind: 'airport' | 'landmark' | 'player' | 'custom';
  title: string;
  subtitle: string;
  county?: string;
  lat: number;
  lng: number;
  x: number;
  z: number;
  airportId?: string;
}

const MAP_SIZE = 440;
const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

function worldToMap(wx: number, wz: number): { mx: number; my: number } {
  const mx = ((wx + WORLD_HALF) / (WORLD_HALF * 2)) * MAP_SIZE;
  const my = ((wz + WORLD_HALF) / (WORLD_HALF * 2)) * MAP_SIZE;
  return { mx, my };
}

function mapToWorld(mx: number, my: number): { x: number; z: number } {
  const x = Math.round((mx / MAP_SIZE) * (WORLD_HALF * 2) - WORLD_HALF);
  const z = Math.round((my / MAP_SIZE) * (WORLD_HALF * 2) - WORLD_HALF);
  return { x, z };
}

function formatGpsPair(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(3)}°${latDir}, ${Math.abs(lng).toFixed(3)}°${lngDir}`;
}

export const KenyaMapModal: React.FC<KenyaMapModalProps> = ({
  posX,
  posZ,
  headingDeg,
  customDestination,
  autopilotTarget,
  activeQuest,
  aiTraffic,
  visitedAirports,
  onSetCustomDestination,
  onStartAutopilotTour,
  onStopAutopilot,
  onDepartAirport,
  onLearnMore,
  onClose,
}) => {
  const isOnline = useOnlineStatus();
  const canUseSatellite = Boolean(MAPS_API_KEY) && isOnline;
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'county' | 'airport' | 'city'>('all');
  const [viewMode, setViewMode] = useState<'satellite' | 'radar'>(
    canUseSatellite ? 'satellite' : 'radar'
  );
  const [selectedFeature, setSelectedFeature] = useState<SelectedSatelliteFeature | null>(null);

  const activeViewMode = viewMode === 'satellite' && canUseSatellite ? 'satellite' : 'radar';

  const playerGps = useMemo(() => worldToKenyaLatLng(posX, posZ), [posX, posZ]);
  const [camCenter, setCamCenter] = useState<{ lat: number; lng: number }>(() => ({
    lat: playerGps.lat,
    lng: playerGps.lng,
  }));
  const [camZoom, setCamZoom] = useState<number>(8);

  const playerPt = worldToMap(posX, posZ);
  const customPt = customDestination ? worldToMap(customDestination.x, customDestination.z) : null;
  const apPt = autopilotTarget ? worldToMap(autopilotTarget.x, autopilotTarget.z) : null;
  const nextWp = activeQuest?.waypoints.find((w) => !w.completed) ?? null;
  const wpPt = nextWp ? worldToMap(nextWp.x, nextWp.z) : null;

  const customGps = useMemo(
    () => (customDestination ? worldToKenyaLatLng(customDestination.x, customDestination.z) : null),
    [customDestination]
  );

  const destinationPresets = useMemo(() => {
    const items: Array<
      CustomDestination & {
        kind: 'airport' | 'city' | 'county';
        placeId: string;
        airportId?: string;
        gpsLat: number;
        gpsLng: number;
        county?: string;
        elevationM?: number;
      }
    > = [];
    KENYA_47_COUNTIES.forEach((ct) => {
      items.push({
        id: ct.countyId,
        placeId: ct.countyId,
        label: `${String(ct.countyNumber).padStart(3, '0')} · ${ct.countyName}`,
        region: `${ct.capitalTown} · ${ct.region} · ${ct.elevationM}m`,
        x: ct.x,
        z: ct.z,
        kind: 'county',
        airportId: ct.linkedAirportId,
        gpsLat: ct.gpsLat,
        gpsLng: ct.gpsLng,
        county: ct.countyName,
        elevationM: ct.elevationM,
      });
    });
    LANDMARKS.forEach((lm) => {
      const fallback = worldToKenyaLatLng(lm.x, lm.z);
      items.push({
        id: `lm_${lm.id}`,
        placeId: lm.id,
        label: lm.name,
        region: lm.county ? `${lm.county} · ${lm.category}` : `${lm.category} · ${lm.subtitle}`,
        x: lm.x,
        z: lm.z,
        kind: 'city',
        gpsLat: lm.gpsLat ?? fallback.lat,
        gpsLng: lm.gpsLng ?? fallback.lng,
        county: lm.county,
      });
    });
    KENYAN_AIRPORTS.forEach((ap) => {
      const fallback = worldToKenyaLatLng(ap.x, ap.z);
      items.push({
        id: `ap_${ap.id}`,
        placeId: ap.id,
        label: `${ap.shortName} (${ap.icao})`,
        region: ap.county ? `${ap.county} · ${ap.region}` : ap.region,
        x: ap.x,
        z: ap.z,
        kind: 'airport',
        airportId: ap.id,
        gpsLat: ap.gpsLat ?? fallback.lat,
        gpsLng: ap.gpsLng ?? fallback.lng,
        county: ap.county,
      });
    });
    const byCat = categoryFilter === 'all' ? items : items.filter((i) => i.kind === categoryFilter);
    const q = search.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.region.toLowerCase().includes(q) ||
        (i.county && i.county.toLowerCase().includes(q))
    );
  }, [search, categoryFilter]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * MAP_SIZE;
    const my = ((e.clientY - rect.top) / rect.height) * MAP_SIZE;
    const { x, z } = mapToWorld(mx, my);
    const gps = worldToKenyaLatLng(x, z);
    onSetCustomDestination({
      id: `pin_${Date.now()}`,
      label: `Custom Pin (${formatGpsPair(gps.lat, gps.lng)})`,
      region: 'Custom Kenya GPS Waypoint',
      x,
      z,
      isCustomPin: true,
    });
  };

  const handleSatelliteMapClick = (e: MapMouseEvent) => {
    setSelectedFeature(null);
    const latLng = e.detail.latLng;
    if (!latLng) return;
    const { x, z } = kenyaLatLngToWorld(latLng.lat, latLng.lng);
    onSetCustomDestination({
      id: `pin_${Date.now()}`,
      label: `Satellite Pin (${formatGpsPair(latLng.lat, latLng.lng)})`,
      region: 'Google Maps Satellite Waypoint',
      x,
      z,
      isCustomPin: true,
    });
  };

  const ptStr = (coords: Array<{ x: number; z: number }>) =>
    coords
      .map((c) => {
        const p = worldToMap(c.x, c.z);
        return `${p.mx.toFixed(1)},${p.my.toFixed(1)}`;
      })
      .join(' ');

  const turkPt = worldToMap(TURKANA_CENTER.x, TURKANA_CENTER.z - 250);
  const nakLakePt = worldToMap(LAKE_NAKURU_CENTER.x, LAKE_NAKURU_CENTER.z);
  const naivashaPt = worldToMap(LAKE_NAIVASHA_CENTER.x, LAKE_NAIVASHA_CENTER.z);
  const aberdarePt = worldToMap(ABERDARE_FOREST_CENTER.x, ABERDARE_FOREST_CENTER.z);
  const mauPt = worldToMap(MAU_FOREST_CENTER.x, MAU_FOREST_CENTER.z);
  const kakamegaPt = worldToMap(KAKAMEGA_FOREST_CENTER.x, KAKAMEGA_FOREST_CENTER.z);
  const arabukoPt = worldToMap(ARABUKO_FOREST_CENTER.x, ARABUKO_FOREST_CENTER.z);
  const karuraPt = worldToMap(KARURA_CENTER.x, KARURA_CENTER.z);
  const mtKenyaPt = worldToMap(MT_KENYA_CENTER.x, MT_KENYA_CENTER.z);
  const kiliPt = worldToMap(KILIMANJARO_CENTER.x, KILIMANJARO_CENTER.z);

  const launchAutopilot = (id: string, label: string, region: string, x: number, z: number) => {
    onStartAutopilotTour({
      id,
      label,
      region,
      x,
      z,
      orbitRadius: 145,
      orbitAgl: 82,
    });
    onClose();
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-5">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold tracking-wide text-white sm:text-lg">
                Kenya 47-County Atlas &amp; Autopilot
              </h2>
              <p className="font-mono-tabular text-[11px] text-emerald-300">
                {formatGpsPair(playerGps.lat, playerGps.lng)} · Offline Ready (47 Counties · 28 Airfields · 25 Sites)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="hidden items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-amber-200 sm:flex">
                <WifiOff className="h-3 w-3" />
                <span>Offline Atlas</span>
              </span>
            )}
            <div className="flex rounded-xl border border-white/15 bg-slate-900 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('satellite')}
                disabled={!canUseSatellite}
                title={
                  !isOnline
                    ? 'Satellite tiles need internet; Offline Atlas works everywhere'
                    : 'Live Google Maps Satellite View'
                }
                className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 ${
                  activeViewMode === 'satellite'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white disabled:opacity-40'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Satellite</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('radar')}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 ${
                  activeViewMode === 'radar'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Radar className="h-3.5 w-3.5" />
                <span>Offline Atlas</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Close Kenya Map"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body: Interactive Satellite/Radar Map + Destination & Autopilot Picker */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-white/10 bg-slate-900/50 p-3 md:col-span-7 md:border-b-0 md:border-r">
            {activeViewMode === 'satellite' && canUseSatellite ? (
              <div className="flex flex-col gap-2">
                {/* Quick Satellite Region Focus */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCamCenter({ lat: playerGps.lat, lng: playerGps.lng });
                      setCamZoom(11);
                    }}
                    className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/30"
                  >
                    Center Aircraft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCamCenter({ lat: -0.42, lng: 37.45 });
                      setCamZoom(6.4);
                    }}
                    className="rounded-lg border border-white/15 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    All Kenya
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCamCenter({ lat: -1.305, lng: 36.82 });
                      setCamZoom(11.8);
                    }}
                    className="rounded-lg border border-white/15 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Nairobi &amp; TUK
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCamCenter({ lat: -4.045, lng: 39.635 });
                      setCamZoom(11.5);
                    }}
                    className="rounded-lg border border-white/15 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Mombasa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCamCenter({ lat: -0.34, lng: 36.12 });
                      setCamZoom(11);
                    }}
                    className="rounded-lg border border-white/15 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Rift Lakes
                  </button>
                </div>

                {/* Explicit-height Google Maps Satellite/Hybrid Container */}
                <div className="relative h-[320px] w-full overflow-hidden rounded-xl border border-white/15 sm:h-[410px]">
                  <APIProvider
                    apiKey={MAPS_API_KEY}
                    language="en"
                    region="KE"
                    libraries={['marker']}
                  >
                    <GoogleMap
                      mapId="DEMO_MAP_ID"
                      mapTypeId="hybrid"
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      center={camCenter}
                      zoom={camZoom}
                      onCameraChanged={(ev) => {
                        setCamCenter(ev.detail.center);
                        setCamZoom(ev.detail.zoom);
                      }}
                      onClick={handleSatelliteMapClick}
                      gestureHandling="greedy"
                      streetViewControl={false}
                      fullscreenControl={false}
                      style={{ width: '100%', height: '100%' }}
                    >
                      {/* 11 Kenyan Airfields */}
                      {KENYAN_AIRPORTS.map((ap) => {
                        const fallback = worldToKenyaLatLng(ap.x, ap.z);
                        const lat = ap.gpsLat ?? fallback.lat;
                        const lng = ap.gpsLng ?? fallback.lng;
                        const visited = visitedAirports.includes(ap.id);
                        return (
                          <AdvancedMarker
                            key={`sat_ap_${ap.id}`}
                            position={{ lat, lng }}
                            title={`${ap.name} (${ap.icao})`}
                            onClick={() =>
                              setSelectedFeature({
                                id: `ap_${ap.id}`,
                                kind: 'airport',
                                title: `${ap.shortName} (${ap.icao})`,
                                subtitle: ap.description,
                                county: ap.county ?? ap.region,
                                lat,
                                lng,
                                x: ap.x,
                                z: ap.z,
                                airportId: ap.id,
                              })
                            }
                          >
                            <Pin
                              background={ap.id === 'home' ? '#f59e0b' : visited ? '#10b981' : '#334155'}
                              borderColor="#0f172a"
                              glyphColor="#ffffff"
                              scale={0.85}
                            />
                          </AdvancedMarker>
                        );
                      })}

                      {/* 23 Kenyan Landmarks & Sites */}
                      {LANDMARKS.map((lm) => {
                        const fallback = worldToKenyaLatLng(lm.x, lm.z);
                        const lat = lm.gpsLat ?? fallback.lat;
                        const lng = lm.gpsLng ?? fallback.lng;
                        return (
                          <AdvancedMarker
                            key={`sat_lm_${lm.id}`}
                            position={{ lat, lng }}
                            title={lm.name}
                            onClick={() =>
                              setSelectedFeature({
                                id: `lm_${lm.id}`,
                                kind: 'landmark',
                                title: lm.name,
                                subtitle: lm.subtitle,
                                county: lm.county ?? lm.category,
                                lat,
                                lng,
                                x: lm.x,
                                z: lm.z,
                              })
                            }
                          >
                            <Pin
                              background="#0284c7"
                              borderColor="#e0f2fe"
                              glyphColor="#ffffff"
                              scale={0.72}
                            />
                          </AdvancedMarker>
                        );
                      })}

                      {/* Custom Pin Marker */}
                      {customDestination && customGps && (
                        <AdvancedMarker
                          position={{ lat: customGps.lat, lng: customGps.lng }}
                          title={customDestination.label}
                          onClick={() =>
                            setSelectedFeature({
                              id: customDestination.id,
                              kind: 'custom',
                              title: customDestination.label,
                              subtitle: customDestination.region,
                              lat: customGps.lat,
                              lng: customGps.lng,
                              x: customDestination.x,
                              z: customDestination.z,
                            })
                          }
                        >
                          <Pin background="#22c55e" borderColor="#052e16" glyphColor="#ffffff" scale={1.0} />
                        </AdvancedMarker>
                      )}

                      {/* Live Player Aircraft Marker */}
                      <AdvancedMarker
                        position={{ lat: playerGps.lat, lng: playerGps.lng }}
                        title="Your Aircraft"
                        zIndex={50}
                        onClick={() =>
                          setSelectedFeature({
                            id: 'player_now',
                            kind: 'player',
                            title: 'Your Aircraft (Live Position)',
                            subtitle: `Heading ${headingDeg}° · Kenyan Airspace`,
                            lat: playerGps.lat,
                            lng: playerGps.lng,
                            x: posX,
                            z: posZ,
                          })
                        }
                      >
                        <div
                          style={{ transform: `rotate(${headingDeg}deg)` }}
                          className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-950 bg-amber-400 shadow-lg"
                        >
                          <Navigation className="h-4 w-4 text-slate-950" />
                        </div>
                      </AdvancedMarker>

                      {/* InfoWindow for Clicked Satellite Feature */}
                      {selectedFeature && (
                        <InfoWindow
                          position={{ lat: selectedFeature.lat, lng: selectedFeature.lng }}
                          onCloseClick={() => setSelectedFeature(null)}
                        >
                          <div className="max-w-[230px] p-0.5 text-slate-900">
                            <div className="text-xs font-bold text-slate-950">{selectedFeature.title}</div>
                            {selectedFeature.county && (
                              <div className="text-[10px] font-semibold text-emerald-700">
                                {selectedFeature.county}
                              </div>
                            )}
                            <p className="mt-0.5 text-[11px] leading-snug text-slate-700">
                              {selectedFeature.subtitle}
                            </p>
                            <div className="mt-1 text-[10px] font-mono text-slate-500">
                              {formatGpsPair(selectedFeature.lat, selectedFeature.lng)}
                            </div>
                            {selectedFeature.kind !== 'player' && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    launchAutopilot(
                                      selectedFeature.id,
                                      selectedFeature.title,
                                      selectedFeature.county ?? 'Kenya',
                                      selectedFeature.x,
                                      selectedFeature.z
                                    )
                                  }
                                  className="rounded bg-cyan-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-cyan-500"
                                >
                                  Autopilot Tour
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSetCustomDestination({
                                      id: selectedFeature.id,
                                      label: selectedFeature.title,
                                      region: selectedFeature.county ?? selectedFeature.subtitle,
                                      x: selectedFeature.x,
                                      z: selectedFeature.z,
                                    });
                                    setSelectedFeature(null);
                                  }}
                                  className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-500"
                                >
                                  Set Pin
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onLearnMore(selectedFeature.id)}
                                  className="rounded bg-sky-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-sky-500"
                                >
                                  Learn More
                                </button>
                                {selectedFeature.airportId && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDepartAirport(selectedFeature.airportId!);
                                      onClose();
                                    }}
                                    className="rounded bg-amber-500 px-2 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-400"
                                  >
                                    Stage
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </InfoWindow>
                      )}
                    </GoogleMap>
                  </APIProvider>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Aircraft
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Airfields
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Landmarks
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-emerald-300">
                    <MapPin className="h-3 w-3" /> Tap satellite anywhere to drop GPS pin
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center">
                <svg
                  viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}
                  onClick={handleSvgClick}
                  className="w-full max-w-[420px] cursor-crosshair rounded-xl border border-white/15 bg-[#0a192f] shadow-inner"
                >
                  <path
                    d={`M 390,0 L ${MAP_SIZE},0 L ${MAP_SIZE},${MAP_SIZE} L 330,${MAP_SIZE} Q 355,310 385,200 Z`}
                    fill="#075985"
                    opacity="0.72"
                  />
                  <path
                    d={`M 0,140 Q 65,195 58,245 Q 50,300 0,340 Z`}
                    fill="#0369a1"
                    opacity="0.72"
                  />
                  <path
                    d="M 105,12 L 245,35 L 395,55 L 415,155 L 385,220 L 352,330 L 335,410 L 240,365 L 155,335 L 85,290 L 54,235 L 62,175 L 78,90 Z"
                    fill="#1e293b"
                    stroke="#475569"
                    strokeWidth="1.5"
                  />

                  {[110, 220, 330].map((g) => (
                    <React.Fragment key={g}>
                      <line x1={g} y1={0} x2={g} y2={MAP_SIZE} stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
                      <line x1={0} y1={g} x2={MAP_SIZE} y2={g} stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
                    </React.Fragment>
                  ))}

                  {/* Kenyan Forest Reserves */}
                  <ellipse cx={mauPt.mx} cy={mauPt.my} rx={21} ry={17} fill="#15803d" opacity="0.45" />
                  <ellipse cx={aberdarePt.mx} cy={aberdarePt.my} rx={16} ry={18} fill="#166534" opacity="0.5" />
                  <ellipse cx={kakamegaPt.mx} cy={kakamegaPt.my} rx={13} ry={11} fill="#16a34a" opacity="0.48" />
                  <ellipse cx={arabukoPt.mx} cy={arabukoPt.my} rx={11} ry={14} fill="#15803d" opacity="0.45" />
                  <circle cx={karuraPt.mx} cy={karuraPt.my} r={6} fill="#16a34a" opacity="0.55" />

                  {/* Lakes */}
                  <ellipse cx={turkPt.mx} cy={turkPt.my} rx={11} ry={44} fill="#0d9488" opacity="0.85" />
                  <ellipse cx={nakLakePt.mx} cy={nakLakePt.my} rx={10} ry={7} fill="#f472b6" opacity="0.65" />
                  <ellipse cx={naivashaPt.mx} cy={naivashaPt.my} rx={7} ry={5} fill="#0ea5e9" opacity="0.72" />

                  {/* Major Kenyan Rivers */}
                  <polyline
                    points={ptStr([
                      { x: MT_KENYA_CENTER.x - 110, z: MT_KENYA_CENTER.z + 210 },
                      FOURTEEN_FALLS_CENTER,
                      { x: 1420, z: -920 },
                      { x: 2350, z: -1240 },
                      { x: 2980, z: -1150 },
                    ])}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                    opacity="0.65"
                  />
                  <polyline
                    points={ptStr([
                      NAIROBI_PARK_CENTER,
                      { x: MACHAKOS_CENTER.x + 160, z: MACHAKOS_CENTER.z + 240 },
                      { x: VOI_CENTER.x + 120, z: VOI_CENTER.z - 280 },
                      { x: MALINDI_CENTER.x - 20, z: MALINDI_CENTER.z - 220 },
                    ])}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.1"
                    opacity="0.58"
                  />
                  <polyline
                    points={ptStr([
                      ABERDARE_FOREST_CENTER,
                      NANYUKI_CENTER,
                      SAMBURU_CENTER,
                      { x: 760, z: -2320 },
                    ])}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.0"
                    opacity="0.58"
                  />

                  {/* Kenyan National Highways & SGR */}
                  <polyline
                    points={ptStr([JKIA_CENTER, MACHAKOS_CENTER, VOI_CENTER, MOMBASA_CENTER])}
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="1.8"
                    strokeDasharray="4 3"
                    opacity="0.75"
                  />
                  <polyline
                    points={ptStr([
                      KISUMU_CENTER,
                      MAU_FOREST_CENTER,
                      NAKURU_CENTER,
                      LAKE_NAIVASHA_CENTER,
                      WESTLANDS_CENTER,
                      { x: 0, z: 0 },
                      THIKA_CENTER,
                      NANYUKI_CENTER,
                      SAMBURU_CENTER,
                    ])}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="1.4"
                    opacity="0.75"
                  />
                  <polyline
                    points={ptStr([NAKURU_CENTER, ELDORET_CENTER, LODWAR_CENTER])}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="1.25"
                    opacity="0.68"
                  />
                  <polyline
                    points={ptStr([MOMBASA_CENTER, MALINDI_CENTER, LAMU_CENTER])}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="1.2"
                    opacity="0.68"
                  />
                  <polyline
                    points={ptStr([JKIA_CENTER, MACHAKOS_CENTER, VOI_CENTER, AMBOSELI_CENTER])}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="1.0"
                    strokeDasharray="2 3"
                    opacity="0.45"
                  />

                  <polygon
                    points={`${mtKenyaPt.mx},${mtKenyaPt.my - 8} ${mtKenyaPt.mx + 7},${mtKenyaPt.my + 5} ${mtKenyaPt.mx - 7},${mtKenyaPt.my + 5}`}
                    fill="#e2e8f0"
                  />
                  <text x={mtKenyaPt.mx + 9} y={mtKenyaPt.my + 3} fontSize="8" fill="#cbd5e1">
                    Mt. Kenya
                  </text>

                  <polygon
                    points={`${kiliPt.mx},${kiliPt.my - 8} ${kiliPt.mx + 7},${kiliPt.my + 5} ${kiliPt.mx - 7},${kiliPt.my + 5}`}
                    fill="#f8fafc"
                  />
                  <text x={kiliPt.mx - 36} y={kiliPt.my + 14} fontSize="8" fill="#cbd5e1">
                    Kilimanjaro
                  </text>

                  {/* All 47 Kenyan Counties (100% Discoverable Offline) */}
                  {KENYA_47_COUNTIES.map((ct) => {
                    const p = worldToMap(ct.x, ct.z);
                    const isPinned = customDestination?.id === ct.countyId;
                    const showLabel = ct.countyNumber === 1 || ct.countyNumber === 47 || ct.countyNumber % 6 === 0 || isPinned;
                    return (
                      <g
                        key={ct.countyId}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onSetCustomDestination({
                            id: ct.countyId,
                            label: `${String(ct.countyNumber).padStart(3, '0')} · ${ct.countyName}`,
                            region: `${ct.capitalTown} · ${ct.region}`,
                            x: ct.x,
                            z: ct.z,
                          });
                        }}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={p.mx}
                          cy={p.my}
                          r={isPinned ? 4.2 : 2.3}
                          fill={isPinned ? '#34d399' : '#38bdf8'}
                          opacity={isPinned ? 1 : 0.72}
                        />
                        {showLabel && (
                          <text x={p.mx + 4} y={p.my - 3} fontSize="6.5" fill="#94a3b8">
                            {ct.capitalTown.split('/')[0].trim()}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {KENYAN_AIRPORTS.map((ap) => {
                    const p = worldToMap(ap.x, ap.z);
                    const visited = visitedAirports.includes(ap.id);
                    return (
                      <g
                        key={ap.id}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onSetCustomDestination({
                            id: `ap_${ap.id}`,
                            label: `${ap.shortName} (${ap.icao})`,
                            region: ap.county ?? ap.region,
                            x: ap.x,
                            z: ap.z,
                          });
                        }}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={p.mx}
                          cy={p.my}
                          r={ap.id === 'home' ? 5.2 : 3.8}
                          fill={ap.id === 'home' ? '#f59e0b' : visited ? '#34d399' : '#e2e8f0'}
                          stroke="#0f172a"
                          strokeWidth="1.1"
                        />
                        {(ap.id === 'hknw' || ap.id === 'hkmo' || ap.id === 'hkki' || ap.id === 'hkel' || ap.id === 'hklo' || ap.id === 'hklu' || ap.id === 'hkma' || ap.id === 'hkwj') && (
                          <text x={p.mx + 6} y={p.my + 2.5} fontSize="8" fontWeight="600" fill="#f8fafc">
                            {ap.shortName}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {aiTraffic.map((ai) => {
                    const p = worldToMap(ai.x, ai.z);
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
                      <g key={ai.id} transform={`translate(${p.mx}, ${p.my}) rotate(${ai.headingDeg})`} opacity="0.92">
                        {ai.kind === 'chopper' ? (
                          <path d="M-3.5,0 L3.5,0 M0,-3.5 L0,3.5" stroke={color} strokeWidth="1.5" />
                        ) : ai.kind === 'glider' ? (
                          <path d="M-4.5,0 L4.5,0 M0,-3 L0,3.5" stroke={color} strokeWidth="1.3" />
                        ) : (
                          <polygon points={ai.kind === 'jet' ? '0,-4.5 3.4,3.2 -3.4,3.2' : '0,-3.5 2.6,2.6 -2.6,2.6'} fill={color} />
                        )}
                      </g>
                    );
                  })}

                  {customPt && (
                    <line
                      x1={playerPt.mx}
                      y1={playerPt.my}
                      x2={customPt.mx}
                      y2={customPt.my}
                      stroke="#10b981"
                      strokeWidth="1.8"
                      strokeDasharray="5 3"
                    />
                  )}

                  {apPt && (
                    <line
                      x1={playerPt.mx}
                      y1={playerPt.my}
                      x2={apPt.mx}
                      y2={apPt.my}
                      stroke="#22d3ee"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                    />
                  )}

                  {wpPt && (
                    <circle cx={wpPt.mx} cy={wpPt.my} r={5} fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
                  )}

                  {customPt && (
                    <g transform={`translate(${customPt.mx}, ${customPt.my})`}>
                      <circle cx="0" cy="0" r="8" fill="rgba(16,185,129,0.28)" stroke="#10b981" strokeWidth="1.5" />
                      <circle cx="0" cy="0" r="3" fill="#34d399" />
                    </g>
                  )}

                  {apPt && (
                    <g transform={`translate(${apPt.mx}, ${apPt.my})`}>
                      <circle cx="0" cy="0" r="10" fill="rgba(34,211,238,0.2)" stroke="#22d3ee" strokeWidth="1.6" />
                    </g>
                  )}

                  <g transform={`translate(${playerPt.mx}, ${playerPt.my}) rotate(${headingDeg})`}>
                    <polygon points="0,-8 6,6 0,3 -6,6" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  </g>
                </svg>

                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Aircraft
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> Autopilot Orbit
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Forests
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-sky-400" /> Rivers
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-rose-500" /> SGR Line
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel */}
          <div className="flex flex-col overflow-hidden md:col-span-5">
            {autopilotTarget && (
              <div className="border-b border-white/10 bg-cyan-500/12 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Autopilot Tour Active
                    </div>
                    <div className="truncate text-sm font-bold text-white">{autopilotTarget.label}</div>
                  </div>
                  <button
                    type="button"
                    onClick={onStopAutopilot}
                    className="min-h-[38px] shrink-0 rounded-lg border border-cyan-400/40 bg-slate-900 px-3 text-xs font-semibold text-cyan-200 hover:bg-slate-800"
                  >
                    Disengage
                  </button>
                </div>
              </div>
            )}

            {customDestination && (
              <div className="border-b border-white/10 bg-emerald-500/10 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Selected Map Pin
                    </div>
                    <div className="truncate text-sm font-bold text-white">{customDestination.label}</div>
                    {(() => {
                      const d = Math.round(Math.hypot(customDestination.x - posX, customDestination.z - posZ));
                      const eta = Math.max(3, Math.round(d / 96));
                      const gps = worldToKenyaLatLng(customDestination.x, customDestination.z);
                      return (
                        <div className="font-mono-tabular mt-0.5 text-xs text-slate-300">
                          {d}m away · ~{eta}s flight · {formatGpsPair(gps.lat, gps.lng)}
                        </div>
                      );
                    })()}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSetCustomDestination(null)}
                    className="flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    launchAutopilot(
                      customDestination.id,
                      customDestination.label,
                      customDestination.region,
                      customDestination.x,
                      customDestination.z
                    )
                  }
                  className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Start Scenic Autopilot Tour Here</span>
                </button>
              </div>
            )}

            <div className="border-b border-white/10 p-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Hell's Gate, Lamu, Nakuru, county..."
                  className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="sky-scroll flex-1 space-y-2 overflow-y-auto p-3">
              {destinationPresets.map((item) => {
                const dist = Math.round(Math.hypot(item.x - posX, item.z - posZ));
                const etaSec = Math.max(3, Math.round(dist / 96));
                const isSelected = customDestination?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3 ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-500/12'
                        : 'border-white/10 bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">{item.label}</div>
                        <div className="truncate text-[11px] text-slate-400">{item.region}</div>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[11px] text-sky-300">
                        {dist}m · ~{etaSec}s
                      </span>
                    </div>
                    <div className="mt-2.5 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          launchAutopilot(item.id, item.label, item.region, item.x, item.z)
                        }
                        className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg bg-cyan-500/20 px-2 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500 hover:text-slate-950"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Autopilot Tour</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (viewMode === 'satellite') {
                            setCamCenter({ lat: item.gpsLat, lng: item.gpsLng });
                            setCamZoom(12);
                          }
                          onSetCustomDestination({
                            id: item.id,
                            label: item.label,
                            region: item.region,
                            x: item.x,
                            z: item.z,
                          });
                        }}
                        className="flex min-h-[40px] items-center justify-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>Pin</span>
                      </button>
                      {item.kind === 'airport' && item.airportId && (
                        <button
                          type="button"
                          onClick={() => {
                            onDepartAirport(item.airportId!);
                            onClose();
                          }}
                          className="flex min-h-[40px] items-center justify-center gap-1 rounded-lg bg-slate-800 px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-amber-500 hover:text-slate-950"
                        >
                          <PlaneLanding className="h-3.5 w-3.5" />
                          <span>Stage</span>
                        </button>
                      )}
                    </div>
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
