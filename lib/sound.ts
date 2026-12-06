export type SoundCue = 'step' | 'flip' | 'pass' | 'complete' | 'error';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {
      // Ignore autoplay restrictions cleanly
    });
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffset + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playSoundCue(cue: SoundCue, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (cue) {
      case 'step':
        playTone(ctx, 440, 0, 0.055, 0.035);
        break;
      case 'flip':
        playTone(ctx, 520, 0, 0.06, 0.03);
        break;
      case 'pass':
        playTone(ctx, 523.25, 0, 0.09, 0.045);
        playTone(ctx, 659.25, 0.07, 0.13, 0.045);
        break;
      case 'complete':
        playTone(ctx, 523.25, 0, 0.09, 0.045);
        playTone(ctx, 659.25, 0.08, 0.09, 0.045);
        playTone(ctx, 783.99, 0.16, 0.18, 0.05);
        break;
      case 'error':
        playTone(ctx, 260, 0, 0.11, 0.035);
        break;
    }
  } catch {
    // Never break UI interactions if Web Audio fails
  }
}
