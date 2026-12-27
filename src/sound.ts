import type { Hit } from "./game/types";

export interface Sounds {
  /** Switches audio on. Browsers only allow this from a tap or a click. */
  unlock: () => void;
  /** Plays the sounds for what one touch hit. Each sound plays once, however many it hit. */
  play: (hits: Hit[]) => void;
}

// Exponential ramps cannot reach zero, so a fade ends at a level nobody hears.
const SILENCE = 0.001;

const SLICE_SECONDS = 0.14;
const SLICE_VOLUME = 0.6;

const BOMB_SECONDS = 0.45;
const BOMB_TONE_VOLUME = 0.6;
const BOMB_NOISE_VOLUME = 0.35;

/**
 * Sound effects made in the browser, so there are no files to cache for offline play.
 * There is no mute here on purpose: the volume and silent switch of the device decide.
 */
export function createSounds(open: () => AudioContext = () => new AudioContext()): Sounds {
  let audio: AudioContext | null = null;

  return {
    unlock() {
      try {
        followSilentSwitch();
        audio ??= open();
        wake(audio);
      } catch {
        // The browser has no audio. The game keeps running without sound.
      }
    },
    play(hits) {
      if (!audio) return;
      if (audio.state !== "running") {
        // The clock of a paused context stands still, so a sound started now would come late.
        wake(audio);
        return;
      }
      for (const hit of new Set(hits)) {
        if (hit === "bomb") playBomb(audio);
        else playSlice(audio);
      }
    },
  };
}

function wake(audio: AudioContext): void {
  if (audio.state === "running") return;
  audio.resume().catch(() => {
    // Not allowed yet. The next hit tries again.
  });
}

/** Safari: "ambient" audio obeys the silent switch and does not stop music from other apps. */
function followSilentSwitch(): void {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = "ambient";
}

/** A short, rising swish. */
function playSlice(audio: AudioContext): void {
  playNoise(audio, "bandpass", 1500, 5000, SLICE_VOLUME, SLICE_SECONDS);
}

/** A falling thud under a burst of rumble. */
function playBomb(audio: AudioContext): void {
  playNoise(audio, "lowpass", 1200, 100, BOMB_NOISE_VOLUME, BOMB_SECONDS);

  const now = audio.currentTime;
  const tone = audio.createOscillator();
  // A triangle wave has overtones, so the thud also carries on small tablet speakers.
  tone.type = "triangle";
  tone.frequency.setValueAtTime(180, now);
  tone.frequency.exponentialRampToValueAtTime(45, now + BOMB_SECONDS);
  tone.connect(fadeOut(audio, BOMB_TONE_VOLUME, BOMB_SECONDS));
  tone.start(now);
  tone.stop(now + BOMB_SECONDS);
}

/** White noise through a filter that sweeps from one frequency to another. */
function playNoise(
  audio: AudioContext,
  type: BiquadFilterType,
  from: number,
  to: number,
  volume: number,
  seconds: number,
): void {
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const now = audio.currentTime;
  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(from, now);
  filter.frequency.exponentialRampToValueAtTime(to, now + seconds);
  noise.connect(filter).connect(fadeOut(audio, volume, seconds));
  noise.start(now);
}

function fadeOut(audio: AudioContext, volume: number, seconds: number): GainNode {
  const now = audio.currentTime;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(SILENCE, now + seconds);
  gain.connect(audio.destination);
  return gain;
}
