/**
 * generate-clicks.js
 *
 * Generates three metronome click WAV files using pure Node.js (no dependencies).
 * Output: assets/sounds/click_accent.wav, click_normal.wav, click_sub.wav
 *
 * Click design:
 *   Accent     — 1200 Hz, 25ms, sharp attack + fast exponential decay
 *   Normal     — 900 Hz,  20ms, slightly softer
 *   Subdivision — 600 Hz, 12ms, quiet and short
 *
 * Run: node scripts/generate-clicks.js
 */

const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const OUT_DIR = path.join(__dirname, '..', 'assets', 'sounds');

function generateClick({ frequency, durationMs, amplitude, decayRate }) {
  const numSamples = Math.floor(SAMPLE_RATE * durationMs / 1000);
  const dataBytes = numSamples * 2; // 16-bit mono
  const buffer = Buffer.alloc(44 + dataBytes);

  // ── RIFF header ──────────────────────────────
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8);

  // ── fmt chunk ────────────────────────────────
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);          // chunk size
  buffer.writeUInt16LE(1, 20);           // PCM
  buffer.writeUInt16LE(1, 22);           // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  buffer.writeUInt16LE(2, 32);           // block align
  buffer.writeUInt16LE(16, 34);          // bits per sample

  // ── data chunk ───────────────────────────────
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);

  // ── PCM samples ──────────────────────────────
  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    // Exponential decay envelope — gives a sharp click transient
    const envelope = Math.exp(-t * decayRate);
    // Mix sine + a touch of noise for a more natural click
    const sine = Math.sin(2 * Math.PI * frequency * t);
    const noise = (Math.random() * 2 - 1) * 0.15;
    const sample = (sine + noise) * envelope * amplitude;
    const int16 = Math.max(-32768, Math.min(32767, Math.round(sample * 32767)));
    buffer.writeInt16LE(int16, 44 + i * 2);
  }

  return buffer;
}

const clicks = [
  {
    name: 'click_accent.wav',
    frequency: 1200,
    durationMs: 25,
    amplitude: 0.95,
    decayRate: 180,
  },
  {
    name: 'click_normal.wav',
    frequency: 900,
    durationMs: 20,
    amplitude: 0.75,
    decayRate: 200,
  },
  {
    name: 'click_sub.wav',
    frequency: 600,
    durationMs: 12,
    amplitude: 0.45,
    decayRate: 240,
  },
];

for (const click of clicks) {
  const buf = generateClick(click);
  const outPath = path.join(OUT_DIR, click.name);
  fs.writeFileSync(outPath, buf);
  console.log(`✓ ${click.name}  (${buf.length} bytes, ${click.durationMs}ms @ ${click.frequency}Hz)`);
}

console.log('\nDone — assets/sounds/ ready.');
