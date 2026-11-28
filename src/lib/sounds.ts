import { tk } from "@/lib/i18n";

// Timer alarm sounds, made with the Web Audio API so the app ships no audio files.
// The choice and volume are kept on this device.

export type SoundId = "chime" | "bell" | "kitchen" | "digital" | "marimba" | "rise" | "off";

export const SOUNDS: { id: SoundId; name: string }[] = [
  { id: "chime", name: tk("Soft chime") },
  { id: "bell", name: tk("Bell") },
  { id: "kitchen", name: tk("Kitchen timer") },
  { id: "digital", name: tk("Digital beep") },
  { id: "marimba", name: tk("Marimba") },
  { id: "rise", name: tk("Rising tones") },
  { id: "off", name: tk("No sound") },
];

const SOUND_KEY = "mealflow-timer-sound";
const VOLUME_KEY = "mealflow-timer-volume";
const REPEAT_KEY = "mealflow-timer-repeat";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* keep it for this visit */
  }
}

export type SoundSettings = { sound: SoundId; volume: number; repeat: number };

export function readSoundSettings(): SoundSettings {
  const sound = read(SOUND_KEY) as SoundId | null;
  const volume = Number(read(VOLUME_KEY) ?? 80);
  const repeat = Number(read(REPEAT_KEY) ?? 3);
  return {
    sound: SOUNDS.some((s) => s.id === sound) ? (sound as SoundId) : "chime",
    volume: Number.isFinite(volume) ? Math.min(100, Math.max(0, volume)) : 80,
    repeat: [1, 3, 5, 10].includes(repeat) ? repeat : 3,
  };
}

export function writeSoundSettings(s: SoundSettings) {
  write(SOUND_KEY, s.sound);
  write(VOLUME_KEY, String(s.volume));
  write(REPEAT_KEY, String(s.repeat));
}

let ctx: AudioContext | null = null;
function audio() {
  if (typeof window === "undefined") return null;
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Browsers only allow sound after a tap: call this from the Start button. */
export function unlockAudio() {
  audio();
}

type Note = { at: number; freq: number; len: number; type?: OscillatorType; gain?: number };

const patterns: Record<Exclude<SoundId, "off">, { notes: Note[]; length: number }> = {
  chime: {
    length: 1.6,
    notes: [
      { at: 0, freq: 880, len: 1.2, type: "sine" },
      { at: 0.18, freq: 1318.5, len: 1.2, type: "sine", gain: 0.7 },
    ],
  },
  bell: {
    length: 2,
    notes: [
      { at: 0, freq: 660, len: 1.8, type: "sine" },
      { at: 0, freq: 1320, len: 1.2, type: "sine", gain: 0.35 },
      { at: 0, freq: 1980, len: 0.8, type: "sine", gain: 0.2 },
    ],
  },
  kitchen: {
    length: 1.2,
    notes: Array.from({ length: 8 }, (_, i) => ({
      at: i * 0.12,
      freq: 2200,
      len: 0.06,
      type: "square" as const,
      gain: 0.35,
    })),
  },
  digital: {
    length: 1.1,
    notes: [0, 0.2, 0.4, 0.75].map((at) => ({
      at,
      freq: 1500,
      len: 0.12,
      type: "square" as const,
      gain: 0.3,
    })),
  },
  marimba: {
    length: 1.3,
    notes: [523.25, 659.25, 783.99, 1046.5].map((freq, i) => ({
      at: i * 0.14,
      freq,
      len: 0.5,
      type: "triangle" as const,
    })),
  },
  rise: {
    length: 1.5,
    notes: [440, 554.37, 659.25, 880, 1108.73].map((freq, i) => ({
      at: i * 0.2,
      freq,
      len: 0.35,
      type: "sine" as const,
    })),
  },
};

let stopAt = 0;

/** Plays a sound `times` times in a row. Returns a function that stops it. */
export function playSound(id: SoundId, volume: number, times = 1): () => void {
  if (id === "off" || volume <= 0) return () => undefined;
  const ac = audio();
  if (!ac) return () => undefined;
  const pattern = patterns[id];
  const master = ac.createGain();
  master.gain.value = Math.pow(volume / 100, 1.5) * 0.6;
  master.connect(ac.destination);
  const start = ac.currentTime + 0.05;
  for (let r = 0; r < times; r++) {
    for (const n of pattern.notes) {
      const t0 = start + r * pattern.length + n.at;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = n.type ?? "sine";
      osc.frequency.value = n.freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(n.gain ?? 1, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.len);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + n.len + 0.05);
    }
  }
  stopAt = start + times * pattern.length;
  return () => {
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setValueAtTime(0, ac.currentTime);
    master.disconnect();
  };
}

export function isPlaying() {
  return !!ctx && ctx.currentTime < stopAt;
}
