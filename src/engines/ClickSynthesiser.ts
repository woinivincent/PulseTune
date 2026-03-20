/**
 * ClickSynthesiser.ts
 *
 * Plays click sounds via expo-av.
 *
 * ⚠️  HUMAN VALIDATION REQUIRED:
 *   - The actual latency between Sound.playAsync() call and audible output
 *     must be measured on target devices (especially Android).
 *   - Android typically has 40–200 ms audio latency without the low-latency flag.
 *   - For production: use Audio.Sound with preloaded buffers and consider
 *     the `OBOE` native audio library via a custom Expo module for < 10 ms latency.
 *   - Asset paths below are placeholders — add real click WAV files to assets/sounds/.
 *
 * ⚠️  PERFORMANCE NOTE:
 *   - Never create a new Audio.Sound on each beat. Load once, reuse via replay.
 *   - If sounds overlap (fast BPM + subdivisions), Sound.replayAsync() will cut off
 *     previous playback. Use a pool of Sound instances for polyphony if needed.
 */

import { Audio } from 'expo-av';
import { BeatType } from './MetronomeTypes';

// ⚠️  Replace with real assets. These paths assume files in assets/sounds/
const SOUND_ASSETS: Record<'accent' | 'normal' | 'subdivision', number> = {
  // In Expo, require() must be a static string literal.
  // Switch from mock values once real WAV files are added.
  accent: 0,      // require('../../assets/sounds/click_accent.wav')
  normal: 0,      // require('../../assets/sounds/click_normal.wav')
  subdivision: 0, // require('../../assets/sounds/click_sub.wav')
} as const;

export class ClickSynthesiser {
  private sounds: Partial<Record<'accent' | 'normal' | 'subdivision', Audio.Sound>> = {};
  private loaded = false;
  private mockMode = true; // set false once real assets exist

  async load(): Promise<void> {
    if (this.loaded || this.mockMode) return;

    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: false,
    });

    const entries = Object.entries(SOUND_ASSETS) as Array<
      ['accent' | 'normal' | 'subdivision', number]
    >;

    for (const [type, asset] of entries) {
      if (!asset) continue;
      const { sound } = await Audio.Sound.createAsync(asset, {
        shouldPlay: false,
        volume: 1.0,
      });
      this.sounds[type] = sound;
    }

    this.loaded = true;
  }

  play(beatType: BeatType): void {
    if (beatType === 'dropped') return;

    if (this.mockMode) {
      // In mock mode there is no audio output. The metronome UI flash acts as the cue.
      return;
    }

    const key = beatType === 'accent' ? 'accent'
      : beatType === 'normal' ? 'normal'
      : 'subdivision';

    const sound = this.sounds[key];
    if (!sound) return;

    // Fire-and-forget — do NOT await inside the scheduler tick
    sound.replayAsync().catch(() => {
      // Ignore playback errors; they must not crash the scheduler
    });
  }

  async unload(): Promise<void> {
    for (const sound of Object.values(this.sounds)) {
      await sound?.unloadAsync();
    }
    this.sounds = {};
    this.loaded = false;
  }
}
