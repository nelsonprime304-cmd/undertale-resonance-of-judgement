export type MusicTheme = 'none' | 'corridor_wind' | 'workshop_hum' | 'battle_judgement' | 'battle_last_breath';

export class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private currentTheme: MusicTheme = 'none';
  private stepIndex = 0;
  private sequencerTimer: number | null = null;
  private intensityTier = 0;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopSequencer();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (this.muted || typeof window === 'undefined') return;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) {
        this.ctx = new Ctor();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMusicTheme(theme: MusicTheme, intensityTier = 0): void {
    this.intensityTier = intensityTier;
    if (this.currentTheme === theme) return;
    this.currentTheme = theme;
    this.stopSequencer();
    if (this.muted || theme === 'none' || typeof window === 'undefined') return;

    const stepMs =
      theme === 'battle_last_breath'
        ? 112
        : theme === 'battle_judgement'
          ? 125
          : 340;
    this.stepIndex = 0;
    this.sequencerTimer = window.setInterval(() => {
      this.tickMusicStep();
    }, stepMs);
  }

  private stopSequencer(): void {
    if (this.sequencerTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.sequencerTimer);
      this.sequencerTimer = null;
    }
  }

  private tickMusicStep(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const s = this.stepIndex++;
    if (this.currentTheme === 'corridor_wind') {
      const notes = [293.66, 0, 440, 0, 392, 0, 349.23, 0];
      const f = notes[s % notes.length];
      if (f > 0) this.playTone(f, 'sine', 0.24, 0.025);
      return;
    }

    if (this.currentTheme === 'workshop_hum') {
      const notes = [110, 116.54, 110, 146.83];
      this.playTone(notes[s % notes.length], 'triangle', 0.3, 0.03);
      if (s % 5 === 0) this.playTone(880, 'sine', 0.06, 0.015);
      return;
    }

    // Batalla Chiptune-Rock multicapa (D minor blues riff dinámico)
    const leadPattern = [
      293.66, 293.66, 587.33, 0, 440.0, 0, 415.3, 392.0,
      349.23, 293.66, 349.23, 392.0, 261.63, 261.63, 587.33, 0,
    ];
    const bassRoots = [146.83, 130.81, 123.47, 116.54];
    const idx = s % 16;
    const bar = Math.floor(s / 16) % 4;
    const shift = this.currentTheme === 'battle_last_breath' ? 1.06 : 1.0;

    // Capa 1: Bajo y percusión chiptune
    if (idx % 2 === 0) {
      this.playTone(bassRoots[bar] * shift, 'sawtooth', 0.1, 0.045);
    }
    if (idx % 4 === 0) {
      this.playKick();
    } else if (idx % 4 === 2) {
      this.playNoiseHit(0.05, 0.028);
    }

    // Capa 2: Lead principal overdrive
    const note = leadPattern[idx];
    if (note > 0) {
      this.playTone(note * shift, 'square', 0.095, 0.042);
    }

    // Capa 3/4: Contra-armonía alta cuando Frisk evoluciona o estamos en Último Aliento
    if ((this.intensityTier >= 2 || this.currentTheme === 'battle_last_breath') && note > 0 && idx % 2 === 0) {
      this.playTone(note * 1.5 * shift, 'triangle', 0.09, 0.024);
    }
  }

  public playDoorResonanceChord(hz: number): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const base = Math.max(90, Math.min(660, hz));
    this.playTone(base, 'triangle', 0.35, 0.05);
    this.playTone(base * 1.498, 'sine', 0.4, 0.035);
  }

  public playSfx(id: string): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    switch (id) {
      case 'slam':
        this.playTone(130, 'sawtooth', 0.14, 0.09, 48);
        this.playNoiseHit(0.09, 0.06);
        break;
      case 'bone':
        this.playTone(520, 'square', 0.045, 0.035, 310);
        break;
      case 'blaster_charge':
        this.playTone(220, 'sawtooth', 0.28, 0.045, 840);
        break;
      case 'blaster_fire':
        this.playTone(110, 'sawtooth', 0.24, 0.085, 55);
        this.playNoiseHit(0.22, 0.075);
        break;
      case 'kr_hit':
        this.playTone(190, 'square', 0.03, 0.04, 120);
        break;
      case 'heal':
        this.playTone(523.25, 'triangle', 0.1, 0.05, 783.99);
        break;
      case 'slash':
        this.playNoiseHit(0.14, 0.085);
        this.playTone(680, 'sawtooth', 0.12, 0.06, 160);
        break;
      case 'dodge':
        this.playTone(360, 'triangle', 0.08, 0.045, 620);
        break;
      case 'shortcut':
        this.playTone(82, 'sine', 0.12, 0.095, 42);
        break;
      case 'shatter':
        this.playNoiseHit(0.26, 0.09);
        this.playTone(440, 'square', 0.22, 0.06, 95);
        break;
      case 'last_breath':
        this.playTone(98, 'sawtooth', 0.55, 0.09, 293.66);
        this.playTone(147, 'square', 0.55, 0.06, 440);
        break;
      case 'voice_sans':
        this.playTone(165 + (this.stepIndex % 3) * 10, 'square', 0.032, 0.035);
        break;
      case 'voice_chara':
        this.playTone(118, 'sawtooth', 0.035, 0.04);
        break;
      case 'voice_gaster':
        this.playTone(620, 'square', 0.028, 0.03, 210);
        break;
      case 'step':
        this.playNoiseHit(0.025, 0.018);
        break;
      case 'dialogue_tick':
        this.playTone(420, 'square', 0.02, 0.02);
        break;
      case 'door_hum':
        this.playDoorResonanceChord(264);
        break;
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    durSec: number,
    gainPeak: number,
    endFreq?: number,
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durSec);
    }
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durSec);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.01);
  }

  private playKick(): void {
    this.playTone(135, 'sine', 0.08, 0.075, 42);
  }

  private playNoiseHit(durSec: number, gainPeak: number): void {
    if (!this.ctx) return;
    const sampleCount = Math.max(128, Math.floor(this.ctx.sampleRate * durSec));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = gainPeak;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }
}
