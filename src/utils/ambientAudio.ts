import { WorldId } from '../types/unseen';

type SoundScene = 'ambient' | WorldId;

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private shimmerTimer: number | null = null;
  private stopTimer: number | null = null;
  private isEnabled = false;
  private currentScene: SoundScene = 'ambient';

  private readonly sceneScales: Record<SoundScene, { base: number; notes: number[]; cutoff: number }> = {
    ambient: { base: 110, notes: [220, 261.63, 329.63, 392.0, 493.88], cutoff: 520 },
    raindrop: { base: 98, notes: [196, 233.08, 293.66, 349.23, 440], cutoff: 460 },
    leaf: { base: 130.81, notes: [261.63, 329.63, 392.0, 493.88, 587.33], cutoff: 680 },
    stone: { base: 82.41, notes: [164.81, 220.0, 246.94, 329.63, 392.0], cutoff: 340 },
    flower: { base: 146.83, notes: [293.66, 369.99, 440.0, 554.37, 659.25], cutoff: 760 },
    key: { base: 123.47, notes: [246.94, 293.66, 369.99, 440.0, 587.33], cutoff: 600 },
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public toggle(): boolean {
    if (this.isEnabled) {
      this.stop();
      return false;
    } else {
      this.start(this.currentScene);
      return true;
    }
  }

  public setScene(scene: SoundScene): void {
    if (this.currentScene === scene) return;
    this.currentScene = scene;
    if (this.isEnabled) {
      this.rebuildDrone(scene);
    }
  }

  public start(scene: SoundScene = 'ambient'): void {
    this.currentScene = scene;
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.isEnabled = true;
    this.rebuildDrone(scene);
    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(0.18, ctx.currentTime, 0.8);

    if (this.shimmerTimer === null) {
      this.shimmerTimer = window.setInterval(() => {
        if (this.isEnabled && !document.hidden) {
          this.playGentleOvertone();
        }
      }, 3600);
    }
  }

  public stop(): void {
    this.isEnabled = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
    }
    if (this.shimmerTimer !== null) {
      window.clearInterval(this.shimmerTimer);
      this.shimmerTimer = null;
    }
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
    }
    this.stopTimer = window.setTimeout(() => {
      this.stopTimer = null;
      if (!this.isEnabled) {
        this.teardownDrone();
      }
    }, 900);
  }

  public dispose(): void {
    this.isEnabled = false;
    if (this.shimmerTimer !== null) {
      window.clearInterval(this.shimmerTimer);
      this.shimmerTimer = null;
    }
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    this.teardownDrone();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }

  private teardownDrone(): void {
    this.droneOscs.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore already stopped
      }
    });
    this.droneOscs = [];
    if (this.droneGain) {
      this.droneGain.disconnect();
      this.droneGain = null;
    }
    if (this.filterNode) {
      this.filterNode.disconnect();
      this.filterNode = null;
    }
  }

  private rebuildDrone(scene: SoundScene): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    this.teardownDrone();

    const profile = this.sceneScales[scene];
    this.filterNode = ctx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.value = profile.cutoff;
    this.filterNode.Q.value = 1.2;

    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.28;

    this.filterNode.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    const ratios = [1, 1.5, 2.005];
    ratios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = profile.base * ratio;
      osc.connect(this.filterNode!);
      osc.start();
      this.droneOscs.push(osc);
    });
  }

  private playGentleOvertone(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.isEnabled) return;
    const profile = this.sceneScales[this.currentScene];
    const freq = profile.notes[Math.floor(Math.random() * profile.notes.length)];

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const now = ctx.currentTime;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.08, now + 0.6);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(now);
    osc.stop(now + 3.3);
  }

  public playDiscoveryChime(isSecret = false): void {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const profile = this.sceneScales[this.currentScene];
    const chord = isSecret
      ? [profile.notes[0], profile.notes[2], profile.notes[4], profile.notes[4] * 1.5]
      : [profile.notes[1], profile.notes[3]];

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.11;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.11, start + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);
      osc.connect(env);
      env.connect(this.masterGain!);
      osc.onended = () => {
        osc.disconnect();
        env.disconnect();
      };
      osc.start(start);
      osc.stop(start + 1.9);
    });
  }
}

export const ambientAudio = new AmbientAudioEngine();
