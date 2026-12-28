class SoundEffects {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainValue = 0.12,
    endFreq?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, endFreq),
        now + durationSec,
      );
    }

    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  playLaunch(): void {
    this.tone(330, 0.12, 'triangle', 0.11, 520);
  }

  playHit(): void {
    this.tone(540, 0.09, 'triangle', 0.14, 880);
  }

  playWrong(): void {
    this.tone(175, 0.18, 'sawtooth', 0.09, 110);
  }

  playClear(): void {
    this.tone(523.25, 0.1, 'triangle', 0.12);
    setTimeout(() => this.tone(659.25, 0.12, 'triangle', 0.12), 70);
    setTimeout(() => this.tone(783.99, 0.18, 'triangle', 0.14), 140);
  }

  playTimeout(): void {
    this.tone(240, 0.22, 'sine', 0.1, 160);
  }
}

export const soundFx = new SoundEffects();
