export interface PlaylistTrack {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  initialSec: number;
  bpm: number;
  accentColor: string;
  melodyHz: number[];
  bassHz: number[];
}

export const PLAYLIST_TRACKS: PlaylistTrack[] = [
  {
    id: 'godzilla',
    title: 'Godzilla',
    artist: 'Eminem · Synth Beat',
    durationSec: 240,
    initialSec: 195,
    bpm: 138,
    accentColor: '#B52B2B',
    // Driving minor hook (F# minor / E minor style synth)
    melodyHz: [329.63, 392.0, 440.0, 392.0, 493.88, 440.0, 392.0, 329.63],
    bassHz: [82.41, 82.41, 98.0, 110.0, 98.0, 82.41, 73.42, 82.41],
  },
  {
    id: 'himalayan-lofi',
    title: 'Kathmandu Dawn',
    artist: 'Himalayan Lo-Fi',
    durationSec: 205,
    initialSec: 42,
    bpm: 88,
    accentColor: '#D8A84E',
    // Warm pentatonic chill Rhodes-like progression
    melodyHz: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
    bassHz: [130.81, 130.81, 110.0, 110.0, 98.0, 98.0, 110.0, 130.81],
  },
  {
    id: 'midnight-focus',
    title: 'Focus Flow',
    artist: 'Studio Beats',
    durationSec: 210,
    initialSec: 84,
    bpm: 104,
    accentColor: '#4C6EF5',
    melodyHz: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 293.66],
    bassHz: [73.42, 73.42, 87.31, 98.0, 110.0, 98.0, 87.31, 73.42],
  },
];

export class WebAudioGroovePlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private muted = false;
  private currentTrack: PlaylistTrack = PLAYLIST_TRACKS[0];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.16;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(isMuted: boolean): void {
    this.muted = isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.16, this.ctx.currentTime, 0.03);
    }
  }

  public start(track: PlaylistTrack): void {
    this.currentTrack = track;
    this.stopLoopOnly();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const stepMs = Math.max(150, Math.round((60 / track.bpm / 2) * 1000));
    this.playStep(ctx, this.masterGain);
    this.timerId = window.setInterval(() => {
      if (this.ctx && this.masterGain) {
        this.playStep(this.ctx, this.masterGain);
      }
    }, stepMs);
  }

  public stop(): void {
    this.stopLoopOnly();
  }

  public dispose(): void {
    this.stopLoopOnly();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }

  private stopLoopOnly(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private playStep(ctx: AudioContext, dest: GainNode): void {
    const now = ctx.currentTime;
    const track = this.currentTrack;
    const idx = this.step % track.melodyHz.length;
    const isKick = this.step % 4 === 0;
    const isHat = this.step % 2 === 1;

    // Soft filtered synth note
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = track.id === 'godzilla' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(track.melodyHz[idx], now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(track.id === 'godzilla' ? 1400 : 950, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.28, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.25);

    // Bass pulse on even beats
    if (this.step % 2 === 0) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(track.bassHz[idx], now);
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.exponentialRampToValueAtTime(0.32, now + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      bassOsc.connect(bassGain);
      bassGain.connect(dest);
      bassOsc.start(now);
      bassOsc.stop(now + 0.34);
    }

    // Kick drum thump
    if (isKick) {
      const kick = ctx.createOscillator();
      const kickGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(125, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      kickGain.gain.setValueAtTime(0.45, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      kick.connect(kickGain);
      kickGain.connect(dest);
      kick.start(now);
      kick.stop(now + 0.15);
    }

    // Subtle crisp hi-hat tick
    if (isHat) {
      const hatOsc = ctx.createOscillator();
      const hatGain = ctx.createGain();
      hatOsc.type = 'square';
      hatOsc.frequency.setValueAtTime(4200, now);
      hatGain.gain.setValueAtTime(0.03, now);
      hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      hatOsc.connect(hatGain);
      hatGain.connect(dest);
      hatOsc.start(now);
      hatOsc.stop(now + 0.04);
    }

    this.step = (this.step + 1) % 64;
  }
}
