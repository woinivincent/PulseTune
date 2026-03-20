/**
 * tunerStore.ts
 * Zustand store for tuner state and settings.
 */

import { create } from 'zustand';
import { PitchResult } from '@/engines/PitchTypes';
import { TuningReference, STANDARD_TUNING } from '@/engines/PitchTypes';
import { getItem, setItem } from '@/data/storage/StorageService';
import { STORAGE_KEYS } from '@/data/storage/StorageKeys';

interface PersistedTunerSettings {
  tuningReference: TuningReference;
  activeProfileId: string;
}

interface TunerStore {
  isListening: boolean;
  latestPitch: PitchResult | null;
  tuningReference: TuningReference;
  activeProfileId: string;

  setIsListening: (v: boolean) => void;
  setPitchResult: (r: PitchResult) => void;
  setTuningReference: (ref: TuningReference) => void;
  setActiveProfileId: (id: string) => void;
  hydrate: () => Promise<void>;
}

export const useTunerStore = create<TunerStore>((set, get) => ({
  isListening: false,
  latestPitch: null,
  tuningReference: STANDARD_TUNING,
  activeProfileId: 'guitar-standard',

  setIsListening: (v) => set({ isListening: v }),
  setPitchResult: (r) => set({ latestPitch: r }),

  setTuningReference: (ref) => {
    set({ tuningReference: ref });
    persist({ tuningReference: ref, activeProfileId: get().activeProfileId });
  },

  setActiveProfileId: (id) => {
    set({ activeProfileId: id });
    persist({ tuningReference: get().tuningReference, activeProfileId: id });
  },

  hydrate: async () => {
    const stored = await getItem<PersistedTunerSettings>(STORAGE_KEYS.TUNER_STATE);
    if (stored) set({ tuningReference: stored.tuningReference, activeProfileId: stored.activeProfileId });
  },
}));

function persist(settings: PersistedTunerSettings): void {
  setItem(STORAGE_KEYS.TUNER_STATE, settings).catch(() => {});
}
