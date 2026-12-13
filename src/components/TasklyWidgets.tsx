import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CloudSun,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PLAYLIST_TRACKS, WebAudioGroovePlayer } from '../utils/musicEngine.ts';
import { getNepalNowParts } from '../utils/nepalTime.ts';
import {
  FreelanceIllustration,
  GodzillaAlbumArt,
  MarkCollinsAvatar,
} from './TasklyIcons.tsx';

interface TasklyWidgetsProps {
  onOpenSettings: () => void;
}

export function TasklyWidgets({ onOpenSettings }: TasklyWidgetsProps) {
  const [trackIndex, setTrackIndex] = useState(0);
  const currentTrack = PLAYLIST_TRACKS[trackIndex];
  const [elapsedSec, setElapsedSec] = useState(currentTrack.initialSec);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPromoVisible, setIsPromoVisible] = useState(true);
  const [nepalNow, setNepalNow] = useState(() => getNepalNowParts());
  const audioRef = useRef<WebAudioGroovePlayer | null>(null);

  if (!audioRef.current) {
    audioRef.current = new WebAudioGroovePlayer();
  }

  useEffect(() => {
    const player = audioRef.current;
    return () => {
      player?.dispose();
    };
  }, []);

  useEffect(() => {
    setElapsedSec(PLAYLIST_TRACKS[trackIndex].initialSec);
    if (isPlaying) {
      audioRef.current?.start(PLAYLIST_TRACKS[trackIndex]);
    }
  }, [trackIndex, isPlaying]);

  useEffect(() => {
    audioRef.current?.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    if (!isPlaying) {
      audioRef.current?.stop();
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= currentTrack.durationSec) {
          if (isLooping) return 0;
          setTrackIndex((i) => (i + 1) % PLAYLIST_TRACKS.length);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, currentTrack.durationSec, isLooping]);

  // Auto-updating live Nepal Standard Time (Asia/Kathmandu, UTC+5:45)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNepalNow(getNepalNowParts());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formatMmSs = (sec: number): string => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const progressPct = Math.min(
    100,
    Math.round((elapsedSec / currentTrack.durationSec) * 100),
  );
  const remainingSec = Math.max(0, currentTrack.durationSec - elapsedSec);

  const handleTogglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        audioRef.current?.start(currentTrack);
      } else {
        audioRef.current?.stop();
      }
      return next;
    });
  };

  const handleNextTrack = () => {
    setTrackIndex((i) => (i + 1) % PLAYLIST_TRACKS.length);
  };

  const handlePrevTrack = () => {
    if (elapsedSec > 5) {
      setElapsedSec(0);
      return;
    }
    setTrackIndex((i) => (i - 1 + PLAYLIST_TRACKS.length) % PLAYLIST_TRACKS.length);
  };

  const handleShuffleTrack = () => {
    const next = (trackIndex + 1 + Math.floor(Math.random() * (PLAYLIST_TRACKS.length - 1))) % PLAYLIST_TRACKS.length;
    setTrackIndex(next);
  };

  const handleSeekBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setElapsedSec(Math.round(ratio * currentTrack.durationSec));
  };

  return (
    <aside
      aria-label="Profile and Workspace Widgets"
      className="flex w-full shrink-0 flex-col gap-3.5 border-t border-[#EEF0F3] bg-white p-5 lg:h-full lg:w-[300px] lg:overflow-hidden lg:border-t-0 lg:border-l"
    >
      {/* Top Profile Header */}
      <div className="flex shrink-0 items-center justify-end gap-3">
        <div className="text-right">
          <p className="text-[14px] font-semibold text-[#1F242D]">Mark Collins</p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-[11px] font-medium text-[#D8A84E] transition-colors hover:text-[#B9892F] hover:underline"
          >
            My settings
          </button>
        </div>
        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.95 }}
          onClick={onOpenSettings}
          aria-label="Open settings and REST API console"
          className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B856]"
        >
          <MarkCollinsAvatar />
        </motion.button>
      </div>

      {/* Music Player Widget (Real Web Audio Synthesizer + Equalizer + Scrubber) */}
      <motion.section
        aria-label="Music player"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="shrink-0 rounded-[18px] bg-[#FAFBFB] p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.02)]"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <motion.div
              animate={isPlaying ? { scale: [1, 1.04, 1] } : { scale: 1 }}
              transition={
                isPlaying
                  ? { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.2 }
              }
            >
              <GodzillaAlbumArt accentColor={currentTrack.accentColor} />
            </motion.div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-[14px] font-semibold text-[#1F242D]">
                  {currentTrack.title}
                </p>
                {isPlaying && (
                  <span
                    aria-label="Playing audio equalizer"
                    className="flex h-3 items-end gap-0.5"
                  >
                    {[0, 1, 2, 3].map((bar) => (
                      <motion.span
                        key={bar}
                        animate={{ height: ['25%', '100%', '40%', '85%'] }}
                        transition={{
                          duration: 0.55 + bar * 0.12,
                          repeat: Infinity,
                          repeatType: 'reverse',
                          ease: 'easeInOut',
                        }}
                        className="w-[2.5px] rounded-full bg-[#E5B856]"
                      />
                    ))}
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] font-medium text-[#8C939E]">
                {currentTrack.artist}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="rounded p-1 text-[#9CA3AF] transition-colors hover:text-[#1F242D]"
            >
              {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleNextTrack}
              aria-label="Switch track"
              className="rounded p-1 text-[#9CA3AF] transition-colors hover:text-[#1F242D]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Interactive Scrubber Bar */}
        <div className="mt-3">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Song progress"
            aria-valuemin={0}
            aria-valuemax={currentTrack.durationSec}
            aria-valuenow={elapsedSec}
            onClick={handleSeekBarClick}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                setElapsedSec((s) => Math.min(currentTrack.durationSec, s + 10));
              } else if (e.key === 'ArrowLeft') {
                setElapsedSec((s) => Math.max(0, s - 10));
              }
            }}
            className="group relative h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-[#EBEEF2]"
          >
            <motion.div
              className="h-full rounded-full bg-[#F7D166]"
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.25, ease: 'linear' }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] font-medium text-[#7C828D] tabular-nums">
            <span>{formatMmSs(elapsedSec)}</span>
            <span>-{formatMmSs(remainingSec)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="mt-2.5 flex items-center justify-between px-1 text-[#1F242D]">
          <button
            type="button"
            onClick={handleShuffleTrack}
            aria-label="Shuffle track"
            className="p-1 text-[#6C737F] transition-colors hover:text-[#1F242D]"
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handlePrevTrack}
            aria-label="Previous track"
            className="p-1 text-[#1F242D] transition-opacity hover:opacity-75"
          >
            <SkipBack className="h-4 w-4 fill-current" />
          </button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7D166] text-[#1F242D] shadow-[0_6px_14px_rgba(247,209,102,0.45)]"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </motion.button>
          <button
            type="button"
            onClick={handleNextTrack}
            aria-label="Next track"
            className="p-1 text-[#1F242D] transition-opacity hover:opacity-75"
          >
            <SkipForward className="h-4 w-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => setIsLooping((l) => !l)}
            aria-label={isLooping ? 'Disable repeat' : 'Enable repeat'}
            aria-pressed={isLooping}
            className={`p-1 transition-colors ${
              isLooping ? 'text-[#D8A84E]' : 'text-[#6C737F] hover:text-[#1F242D]'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.section>

      {/* Auto Live Nepali Time (Asia/Kathmandu) & Weather Widget */}
      <motion.section
        aria-label="Current Nepal time and weather"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="shrink-0 rounded-[18px] bg-[#FAFBFB] p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.02)]"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <p
              data-testid="nepal-clock"
              className="font-display text-[26px] leading-tight font-semibold tracking-tight text-[#1F242D] tabular-nums"
            >
              {nepalNow.timeLabel}
            </p>
            <span className="font-mono text-[11px] font-medium text-[#D8A84E] tabular-nums">
              :{nepalNow.seconds}
            </span>
          </div>
          <span className="rounded-full bg-[#FFF5D6] px-2 py-0.5 text-[10px] font-semibold text-[#B9892F]">
            NPT · +5:45
          </span>
        </div>

        <p className="mt-0.5 text-[11px] font-medium text-[#6C737F]">
          {nepalNow.shortWeekdayName}, {nepalNow.shortMonthName} {nepalNow.day}, {nepalNow.year} · Kathmandu
        </p>

        <div className="mt-1.5 flex items-center gap-2 text-xs font-medium text-[#7C828D]">
          <CloudSun className="h-4 w-4 text-[#E5B856]" aria-hidden="true" />
          <span>Now is almost Sunny</span>
        </div>
      </motion.section>

      {/* Bottom Illustration Card (wired to REST API Explorer & Data Schema Console) */}
      <AnimatePresence>
        {isPromoVisible && (
          <motion.section
            aria-label="Workspace tools"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-[18px] bg-[#FAFBFB] px-4 pt-4 pb-0 shadow-[0_6px_20px_rgba(15,23,42,0.02)]"
          >
            <button
              type="button"
              onClick={() => setIsPromoVisible(false)}
              aria-label="Dismiss card"
              className="absolute right-3 top-3 rounded p-1 text-[#B0B6C0] transition-colors hover:text-[#1F242D]"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div>
              <h2 className="pr-4 font-display text-[16px] leading-snug font-semibold text-[#1F242D]">
                Unleash the freelance super power
              </h2>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#7C828D]">
                Unlimited task, premium features and much more.
              </p>
            </div>

            <div className="mt-2 flex items-end justify-between">
              <motion.div
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <FreelanceIllustration />
              </motion.div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.08, x: 2 }}
                whileTap={{ scale: 0.94 }}
                onClick={onOpenSettings}
                aria-label="Open REST API Explorer and Schema"
                className="mb-4 flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F7D166] text-[#1F242D] shadow-[0_8px_18px_rgba(247,209,102,0.4)]"
              >
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </aside>
  );
}
