class SoundEffects {
  private ctx: AudioContext | null = null;
  private enabled = false;

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPop() {
    this.tone(420, 0.08, 'sine', 0.06, 0, 680);
  }

  playWhoosh() {
    this.tone(180, 0.22, 'sawtooth', 0.04, 0, 520);
  }

  playCountdown(step: '3' | '2' | '1' | 'GO') {
    if (step === 'GO') {
      this.tone(587.33, 0.14, 'square', 0.08, 0);
      this.tone(880, 0.32, 'triangle', 0.11, 0.08);
    } else {
      this.tone(440, 0.14, 'square', 0.06, 0);
    }
  }

  playWinFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.16, 'triangle', 0.08, idx * 0.065);
    });
  }

  playSmashExplosion() {
    this.tone(150, 0.24, 'sawtooth', 0.09, 0, 42);
    this.tone(95, 0.28, 'square', 0.06, 0.03, 35);
  }

  playSuddenDeathAlarm() {
    this.tone(620, 0.16, 'sawtooth', 0.08, 0, 480);
    this.tone(620, 0.16, 'sawtooth', 0.08, 0.2, 480);
  }

  playChampionAnthem() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, idx) => {
      this.tone(n, 0.25, 'triangle', 0.09, idx * 0.08);
    });
  }
}

export const soundFX = new SoundEffects();
