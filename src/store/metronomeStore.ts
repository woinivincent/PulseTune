/**
 * metronomeStore.ts
 *
 * Zustand store for metronome settings.
 * Persisted to AsyncStorage on each mutation.
 *
 * NOTE: This store only holds CONFIG. The running engine instance lives in
 * MetronomeScreen's useRef to avoid serialisation issues with timers/callbacks.
 */

import { create } from 'zustand';
import {
  MetronomeConfig,
  DEFAULT_CONFIG,
  SubdivisionType,
  TimeSignature,
  TEMPO_RANGE,
} from '@/engines/MetronomeTypes';
import { getItem, setItem } from '@/data/storage/StorageService';
import { STORAGE_KEYS } from '@/data/storage/StorageKeys';

interface MetronomeStore {
  config: MetronomeConfig;
  isPlaying: boolean;

  setBpm: (bpm: number) => void;
  setTimeSignature: (ts: TimeSignature) => void;
  setSubdivision: (sub: SubdivisionType) => void;
  setAccentedBeats: (beats: number[]) => void;
  setDropProbability: (prob: number) => void;
  setIsPlaying: (playing: boolean) => void;
  hydrate: () => Promise<void>;
}

export const useMetronomeStore = create<MetronomeStore>((set, get) => ({
  config: { ...DEFAULT_CONFIG },
  isPlaying: false,

  setBpm: (bpm) => {
    const clamped = Math.max(TEMPO_RANGE.min, Math.min(TEMPO_RANGE.max, Math.round(bpm)));
    set((s) => ({ config: { ...s.config, bpm: clamped } }));
    persist(get().config);
  },

  setTimeSignature: (ts) => {
    set((s) => ({ config: { ...s.config, timeSignature: ts } }));
    persist(get().config);
  },

  setSubdivision: (sub) => {
    set((s) => ({ config: { ...s.config, subdivision: sub } }));
    persist(get().config);
  },

  setAccentedBeats: (beats) => {
    set((s) => ({ config: { ...s.config, accentedBeats: beats } }));
    persist(get().config);
  },

  setDropProbability: (prob) => {
    const clamped = Math.max(0, Math.min(1, prob));
    set((s) => ({ config: { ...s.config, dropProbability: clamped } }));
    persist(get().config);
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),

  hydrate: async () => {
    const stored = await getItem<MetronomeConfig>(STORAGE_KEYS.METRONOME_STATE);
    if (stored) set({ config: stored });
  },
}));

function persist(config: MetronomeConfig): void {
  setItem(STORAGE_KEYS.METRONOME_STATE, config).catch(() => {});
}
