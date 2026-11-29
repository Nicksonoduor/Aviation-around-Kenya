import React from 'react';
import {
  Check,
  Disc3,
  ListMusic,
  Music,
  Plane,
  Radio,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MUSIC_TRACKS } from '../game/audioEngine';
import {
  MusicPlayMode,
  MusicSequenceMode,
  MusicSettings,
  MusicStationId,
} from '../game/types';

interface MusicRadioModalProps {
  settings: MusicSettings;
  grounded: boolean;
  onSelectStation: (station: MusicStationId) => void;
  onSetPlayMode: (mode: MusicPlayMode) => void;
  onSetSequenceMode: (mode: MusicSequenceMode) => void;
  onToggleCustomTrack: (station: MusicStationId) => void;
  onSetVolume: (vol: number) => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onClose: () => void;
}

export const MusicRadioModal: React.FC<MusicRadioModalProps> = ({
  settings,
  grounded,
  onSelectStation,
  onSetPlayMode,
  onSetSequenceMode,
  onToggleCustomTrack,
  onSetVolume,
  onPrevTrack,
  onNextTrack,
  onClose,
}) => {
  const activeMeta = MUSIC_TRACKS.find((s) => s.id === settings.station) ?? MUSIC_TRACKS[0];
  const mutedByGround = settings.playMode === 'flight_only' && grounded && settings.station !== 'off';
  const uploadedSongs = MUSIC_TRACKS.filter((t) => t.kind === 'mp3');
  const synthStations = MUSIC_TRACKS.filter((t) => t.kind === 'synth');

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Music className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-white">
                In-Flight Music &amp; Playlist
              </h2>
              <p className="text-xs text-slate-400">
                Smooth 2s crossfade transitions · Play on ground or in flight
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Close Music Player"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="sky-scroll flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* Now Playing Deck & Quick Transport */}
          <div className="rounded-2xl border border-amber-400/30 bg-slate-900/90 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Disc3
                  className={`h-9 w-9 shrink-0 ${
                    settings.station === 'off' ? 'text-slate-500' : 'text-amber-300'
                  }`}
                />
                <div className="min-w-0">
                  <div className="truncate font-display text-base font-bold text-white">
                    {activeMeta.name}
                  </div>
                  <div className="truncate text-xs text-slate-300">
                    {mutedByGround
                      ? 'Paused on ground (In-Flight Only mode active)'
                      : `${activeMeta.artist} · ${activeMeta.vibe}`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSelectStation(settings.station === 'off' ? uploadedSongs[0].id : 'off')
                }
                className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold ${
                  settings.station === 'off'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'border border-white/15 bg-slate-800 text-slate-200 hover:bg-rose-500/20 hover:text-rose-200'
                }`}
              >
                {settings.station === 'off' ? (
                  <>
                    <Music className="h-4 w-4" />
                    <span>Turn On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4" />
                    <span>Turn Off</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrevTrack}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 text-xs font-semibold text-white hover:bg-slate-700"
              >
                <SkipBack className="h-4 w-4" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={onNextTrack}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <span>Next (Crossfade)</span>
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Volume2 className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                onChange={(e) => onSetVolume(Number(e.target.value) / 100)}
                className="h-2 flex-1 cursor-pointer accent-amber-500"
                aria-label="Music Volume"
              />
              <span className="font-mono-tabular w-11 text-right text-xs font-semibold text-amber-300">
                {Math.round(settings.volume * 100)}%
              </span>
            </div>
          </div>

          {/* Playback Mode & Trigger Settings */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-3.5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Song Progression Mode
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSetSequenceMode('sequential')}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-semibold ${
                    settings.sequenceMode === 'sequential'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  <span>In Order</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetSequenceMode('repeat_one')}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-semibold ${
                    settings.sequenceMode === 'repeat_one'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Repeat1 className="h-3.5 w-3.5" />
                  <span>Repeat 1</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetSequenceMode('custom_list')}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-semibold ${
                    settings.sequenceMode === 'custom_list'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <ListMusic className="h-3.5 w-3.5" />
                  <span>My List ({settings.customPlaylist.length})</span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-3.5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                When Should Music Play?
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSetPlayMode('always')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold ${
                    settings.playMode === 'always'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>Flight &amp; Ground</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetPlayMode('flight_only')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold ${
                    settings.playMode === 'flight_only'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Plane className="h-3.5 w-3.5" />
                  <span>In Flight Only</span>
                </button>
              </div>
            </div>
          </div>

          {/* Uploaded Songs List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
              <span>Your Cockpit Songs ({uploadedSongs.length})</span>
              <span className="font-normal normal-case text-slate-400">
                Tap song to play · Tap check to add/remove from My List
              </span>
            </div>
            {uploadedSongs.map((st) => {
              const active = settings.station === st.id;
              const inCustom = settings.customPlaylist.includes(st.id);
              return (
                <div
                  key={st.id}
                  className={`flex items-center gap-2 rounded-xl border p-2 transition-colors ${
                    active
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectStation(st.id)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 px-2 text-left"
                  >
                    <Disc3
                      className={`h-5 w-5 shrink-0 ${active ? 'text-amber-300' : 'text-slate-500'}`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{st.name}</div>
                      <div className="truncate text-[11px] text-slate-400">
                        {st.artist} · {st.vibe}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCustomTrack(st.id)}
                    className={`flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-lg border px-2.5 text-[11px] font-semibold ${
                      inCustom
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                        : 'border-white/10 bg-slate-950/60 text-slate-500 hover:text-slate-300'
                    }`}
                    title={inCustom ? 'In Custom Playlist' : 'Add to Custom Playlist'}
                    aria-label={`Toggle ${st.name} in custom playlist`}
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Built-in Kenyan Sky Radio Synth Stations */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Kenyan Sky Radio Instrumental Stations
            </div>
            {synthStations.map((st) => {
              const active = settings.station === st.id;
              const inCustom = settings.customPlaylist.includes(st.id);
              return (
                <div
                  key={st.id}
                  className={`flex items-center gap-2 rounded-xl border p-2 transition-colors ${
                    active
                      ? 'border-sky-400 bg-sky-500/15'
                      : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectStation(st.id)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 px-2 text-left"
                  >
                    <Radio
                      className={`h-5 w-5 shrink-0 ${active ? 'text-sky-300' : 'text-slate-500'}`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{st.name}</div>
                      <div className="truncate text-[11px] text-slate-400">{st.vibe}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCustomTrack(st.id)}
                    className={`flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-lg border px-2.5 text-[11px] font-semibold ${
                      inCustom
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                        : 'border-white/10 bg-slate-950/60 text-slate-500 hover:text-slate-300'
                    }`}
                    title={inCustom ? 'In Custom Playlist' : 'Add to Custom Playlist'}
                    aria-label={`Toggle ${st.name} in custom playlist`}
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
