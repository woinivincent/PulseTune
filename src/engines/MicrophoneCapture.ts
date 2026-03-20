/**
 * MicrophoneCapture.ts
 *
 * Captures audio in short cycles using expo-av recording,
 * reads the output as a WAV file, extracts PCM samples, and
 * calls back with a Float32Array ready for pitch analysis.
 *
 * Architecture: record → stop → read file → parse WAV → callback → repeat.
 * Each cycle takes ~CHUNK_MS + IO overhead (typically 220–350 ms total on device).
 *
 * ⚠️  PLATFORM NOTES:
 *   iOS:   WAV/PCM output is fully supported. Works well.
 *   Android: expo-av does NOT reliably produce WAV files. The recording will
 *            succeed but the format may be AMR-NB or AAC, causing WAV parse
 *            to return null. Silence the engine, no crash.
 *            → True Android real-time PCM requires a native module
 *              (e.g. react-native-audio-record, or a custom JSI module with
 *               AudioRecord API). Mark for future implementation.
 *
 * ⚠️  HUMAN VALIDATION REQUIRED:
 *   - Verify CHUNK_MS is short enough for responsive display (target ≤ 250ms)
 *   - On older iOS devices (A12 and below), WAV file read may lag > 100ms
 *   - Test permission denial flow: user must see a clear prompt before any recording
 *   - Verify temp WAV files are deleted after each cycle (check FileSystem quota)
 */

import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';

/** Duration of each recording chunk in milliseconds */
const CHUNK_MS = 200;

/** Target sample rate — iOS will honour this; Android may ignore it */
const SAMPLE_RATE = 44100;

export type PCMCallback = (samples: Float32Array, sampleRate: number) => void;

export type PermissionStatus = 'undetermined' | 'granted' | 'denied';

export class MicrophoneCapture {
  private running = false;
  private activeRecording: Audio.Recording | null = null;

  // ─── Permission ─────────────────────────────────────────────────────────────

  async requestPermission(): Promise<PermissionStatus> {
    const { status } = await Audio.requestPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied')  return 'denied';
    return 'undetermined';
  }

  async checkPermission(): Promise<PermissionStatus> {
    const { status } = await Audio.getPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied')  return 'denied';
    return 'undetermined';
  }

  // ─── Capture loop ────────────────────────────────────────────────────────────

  async start(onSamples: PCMCallback): Promise<void> {
    if (this.running) return;
    this.running = true;

    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      allowsRecordingIOS: true,
      staysActiveInBackground: false,
    });

    // Run the capture loop without awaiting — it runs until stop() is called
    this.captureLoop(onSamples).catch(() => {});
  }

  async stop(): Promise<void> {
    this.running = false;
    if (this.activeRecording) {
      try {
        await this.activeRecording.stopAndUnloadAsync();
      } catch {
        // Ignore — recording may have already stopped
      }
      this.activeRecording = null;
    }
    // Restore audio mode for playback (metronome / other audio)
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    }).catch(() => {});
  }

  // ─── Internal ────────────────────────────────────────────────────────────────

  private async captureLoop(onSamples: PCMCallback): Promise<void> {
    while (this.running) {
      try {
        const samples = await this.captureChunk();
        if (samples && this.running) {
          onSamples(samples, SAMPLE_RATE);
        }
      } catch {
        // On error (e.g. Android format mismatch): wait briefly and retry
        await sleep(50);
      }
    }
  }

  private async captureChunk(): Promise<Float32Array | null> {
    const recording = new Audio.Recording();
    this.activeRecording = recording;

    await recording.prepareToRecordAsync({
      isMeteringEnabled: false,
      ios: {
        extension: '.wav',
        outputFormat: undefined, // let expo pick WAV/LPCM
        audioQuality: Audio.IOSAudioQuality.MEDIUM,
        sampleRate: SAMPLE_RATE,
        numberOfChannels: 1,
        bitRate: 128000,
        linearPCMBitDepth: 16,
        linearPCMIsBigEndian: false,
        linearPCMIsFloat: false,
      },
      android: {
        // ⚠️  Android: WAV not natively supported via expo-av.
        // Recording still happens (for metering/silence detection) but
        // WAV parsing will return null → engine reports no signal.
        extension: '.wav',
        outputFormat: Audio.AndroidOutputFormat.DEFAULT,
        audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
        sampleRate: SAMPLE_RATE,
        numberOfChannels: 1,
        bitRate: 128000,
      },
    });

    await recording.startAsync();
    await sleep(CHUNK_MS);

    if (!this.running) {
      await recording.stopAndUnloadAsync().catch(() => {});
      this.activeRecording = null;
      return null;
    }

    await recording.stopAndUnloadAsync();
    this.activeRecording = null;

    const uri = recording.getURI();
    if (!uri) return null;

    const samples = await parseWAVFile(uri);

    // Clean up temp file — don't await to avoid blocking the loop
    FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});

    return samples;
  }
}

// ─── WAV parser ───────────────────────────────────────────────────────────────

/**
 * Reads a WAV file from the filesystem and extracts 16-bit PCM samples
 * as a normalised Float32Array in [-1, 1].
 * Returns null if the file is not a valid PCM WAV.
 */
async function parseWAVFile(uri: string): Promise<Float32Array | null> {
  let base64: string;
  try {
    base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
  } catch {
    return null;
  }

  const bytes = base64ToUint8Array(base64);
  if (bytes.length < 44) return null;

  // Verify RIFF signature
  const tag = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);
  if (tag !== 'RIFF') return null;

  const view = new DataView(bytes.buffer);

  // Walk chunks to find 'data'
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunkId = String.fromCharCode(
      bytes[offset]!, bytes[offset + 1]!, bytes[offset + 2]!, bytes[offset + 3]!,
    );
    const chunkSize = view.getUint32(offset + 4, /* littleEndian */ true);

    if (chunkId === 'data') {
      const numSamples = Math.floor(chunkSize / 2); // 16-bit mono
      const samples = new Float32Array(numSamples);
      const dataOffset = offset + 8;

      for (let i = 0; i < numSamples; i++) {
        const byteOffset = dataOffset + i * 2;
        if (byteOffset + 2 > bytes.length) break;
        const int16 = view.getInt16(byteOffset, true);
        samples[i] = int16 / 32768.0;
      }
      return samples;
    }

    offset += 8 + chunkSize;
    // Align to 2-byte boundary
    if (chunkSize % 2 !== 0) offset += 1;
  }

  return null; // No 'data' chunk found (non-WAV format, e.g. Android AMR)
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
