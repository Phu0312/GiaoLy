import { Howl, Howler } from 'howler';

/**
 * Generates a 16-bit PCM WAV data URI from a sequence of musical notes.
 * Allows Howler.js to play rich, pleasant, child-friendly sound effects
 * 100% offline without external network requests.
 */
function createMelodyWavDataUri(
  notes: { freq: number; duration: number; volume?: number }[],
  sampleRate = 22050
): string {
  const totalSeconds = notes.reduce((acc, n) => acc + n.duration, 0);
  const numSamples = Math.max(1, Math.floor(totalSeconds * sampleRate));
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // WAV Header
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let sampleOffset = 0;
  for (const note of notes) {
    const noteSamples = Math.floor(note.duration * sampleRate);
    const vol = note.volume ?? 0.35;
    for (let i = 0; i < noteSamples && sampleOffset < numSamples; i++) {
      const t = i / sampleRate;
      // Smooth envelope (attack + exponential decay like a music box / xylophone)
      const attack = Math.min(1, i / (sampleRate * 0.012));
      const decay = Math.exp((-3.5 * i) / noteSamples);
      const envelope = attack * decay;

      let sample = 0;
      if (note.freq > 0) {
        // Fundamental + soft octave harmonic for warm chime tone
        sample =
          (Math.sin(2 * Math.PI * note.freq * t) * 0.8 +
            Math.sin(2 * Math.PI * note.freq * 2 * t) * 0.2) *
          vol *
          envelope;
      }

      const pcmValue = Math.max(-1, Math.min(1, sample));
      view.setInt16(44 + sampleOffset * 2, pcmValue * 32767, true);
      sampleOffset++;
    }
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = typeof btoa === 'function' ? btoa(binary) : '';
  return `data:audio/wav;base64,${base64}`;
}

export type SoundEffectType = 'tick' | 'timeout' | 'reveal' | 'select' | 'victory';

class AudioManager {
  private unlocked = false;
  private volume = 0.7;
  private sounds: Partial<Record<SoundEffectType, Howl>> = {};
  private bgmHowl: Howl | null = null;
  private isBgmPlaying = false;

  constructor() {
    // Lazy initialization after user interaction
  }

  public unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      Howler.volume(this.volume);
      this.initSounds();
    } catch {
      // Ignore in headless test environments
    }
  }

  private initSounds(): void {
    if (Object.keys(this.sounds).length > 0) return;

    try {
      // Soft woodblock/music-box tick for countdown
      const tickUri = createMelodyWavDataUri([{ freq: 880, duration: 0.07, volume: 0.25 }]);
      // Gentle chime when child selects an answer
      const selectUri = createMelodyWavDataUri([
        { freq: 523.25, duration: 0.09, volume: 0.3 },
        { freq: 659.25, duration: 0.14, volume: 0.3 },
      ]);
      // Gentle two-tone bell when time is up (not harsh!)
      const timeoutUri = createMelodyWavDataUri([
        { freq: 587.33, duration: 0.22, volume: 0.32 },
        { freq: 440.0, duration: 0.38, volume: 0.32 },
      ]);
      // Cheerful ascending major triad for revealing the correct answer
      const revealUri = createMelodyWavDataUri([
        { freq: 523.25, duration: 0.12, volume: 0.38 }, // C5
        { freq: 659.25, duration: 0.12, volume: 0.38 }, // E5
        { freq: 783.99, duration: 0.14, volume: 0.38 }, // G5
        { freq: 1046.5, duration: 0.38, volume: 0.42 }, // C6
      ]);
      // Celebration fanfare when finishing the quiz
      const victoryUri = createMelodyWavDataUri([
        { freq: 523.25, duration: 0.14, volume: 0.4 },
        { freq: 659.25, duration: 0.14, volume: 0.4 },
        { freq: 783.99, duration: 0.14, volume: 0.4 },
        { freq: 1046.5, duration: 0.22, volume: 0.42 },
        { freq: 783.99, duration: 0.14, volume: 0.38 },
        { freq: 1046.5, duration: 0.48, volume: 0.45 },
      ]);
      // Gentle music-box loop for optional background music
      const bgmUri = createMelodyWavDataUri([
        { freq: 523.25, duration: 0.45, volume: 0.12 },
        { freq: 659.25, duration: 0.45, volume: 0.12 },
        { freq: 783.99, duration: 0.45, volume: 0.12 },
        { freq: 659.25, duration: 0.45, volume: 0.12 },
        { freq: 587.33, duration: 0.45, volume: 0.12 },
        { freq: 698.46, duration: 0.45, volume: 0.12 },
        { freq: 783.99, duration: 0.45, volume: 0.12 },
        { freq: 523.25, duration: 0.65, volume: 0.12 },
      ]);

      this.sounds.tick = new Howl({ src: [tickUri], volume: 0.4 });
      this.sounds.select = new Howl({ src: [selectUri], volume: 0.5 });
      this.sounds.timeout = new Howl({ src: [timeoutUri], volume: 0.6 });
      this.sounds.reveal = new Howl({ src: [revealUri], volume: 0.75 });
      this.sounds.victory = new Howl({ src: [victoryUri], volume: 0.8 });
      this.bgmHowl = new Howl({ src: [bgmUri], loop: true, volume: 0.25 });
    } catch {
      // Safe fallback if AudioContext/Howler unavailable in test environment
    }
  }

  public setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.volume = clamped;
    try {
      Howler.volume(clamped);
    } catch {
      // Ignore in test env
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public play(effect: SoundEffectType): void {
    if (!this.unlocked) {
      this.unlock();
    }
    try {
      this.initSounds();
      const sound = this.sounds[effect];
      if (sound && this.volume > 0) {
        sound.play();
      }
    } catch {
      // Ignore audio errors
    }
  }

  public startBgm(): void {
    if (!this.unlocked) {
      this.unlock();
    }
    try {
      this.initSounds();
      if (this.bgmHowl && !this.isBgmPlaying && this.volume > 0) {
        this.bgmHowl.play();
        this.isBgmPlaying = true;
      }
    } catch {
      // Ignore
    }
  }

  public stopBgm(): void {
    try {
      if (this.bgmHowl && this.isBgmPlaying) {
        this.bgmHowl.stop();
        this.isBgmPlaying = false;
      }
    } catch {
      // Ignore
    }
  }
}

export const audioManager = new AudioManager();
