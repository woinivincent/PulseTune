# PulseTune — Architecture Reference

## Stack

| Layer | Technology |
|---|---|
| Framework | React Native + Expo SDK 51 |
| Language | TypeScript (strict) |
| State | Zustand |
| Persistence | AsyncStorage |
| Validation | Zod |
| Navigation | React Navigation v6 |

## Project Philosophy

**Precision over aesthetics.** Every architectural decision prioritises correctness of the audio timing engine over UI polish.

**Domain-driven modules.** Each subdirectory under `src/` is a self-contained domain. No cross-domain imports except through defined interfaces.

**Monetisation-ready from day one.** The app operates in FREE tier by default. Adding payments = wiring `SubscriptionProvider` to RevenueCat/StoreKit. Zero architectural changes required.

---

## Key Domains

### `src/engines/` — Pure audio logic

All engines are **framework-free classes** with no React imports. They can run in unit tests, on the main thread, or eventually in a native worklet.

| File | Responsibility |
|---|---|
| `MetronomeEngine` | Lookahead beat scheduler |
| `ClickSynthesiser` | Audio playback (expo-av) |
| `PitchEngine` | Pitch detection interface + mock |
| `FrequencyMath` | Pure frequency/note math utilities |
| `TimingEngine` | Tap timing accuracy analysis |
| `TempoPlanEngine` | BPM ladder state machine |
| `SessionScorer` | Session metric aggregation |

### `src/subscription/` — Feature gating

**`FeatureGate.ts`** is the single source of truth. Every gated UI reads `isFeatureAllowed(tier, key)`. To add a new feature:
1. Add the key to `FeatureKey` union
2. Add entry to `FEATURE_MATRIX`
3. Gate the UI with `useSubscription().isAllowed('NEW_KEY')`

**Data is never deleted.** `historyLimit()` restricts what the UI renders, but AsyncStorage retains all session data.

### `src/store/` — Zustand stores

Each store is hydrated from AsyncStorage on mount. Engines are **NOT** stored in Zustand — they live in screen-level `useRef`s because timers and callbacks are not serialisable.

### `src/data/` — Models and persistence

All models are Zod-validated. Never read raw AsyncStorage values — always parse through the schema. This ensures future schema migrations have a single validation boundary.

---

## Metronome Timing Precision

The lookahead scheduler in `MetronomeEngine` works as follows:

```
┌─────────────────────────────────────────────────────────────┐
│ setInterval (every 25ms)                                    │
│  └─ while nextBeatTime < now + 100ms:                       │
│       schedule beat audio (setTimeout delay)                │
│       emit BeatEvent to listeners                           │
│       advance nextBeatTime by msPerBeat                     │
└─────────────────────────────────────────────────────────────┘
```

**Expected JS accuracy:** ±5 ms on modern devices.
**Android floor:** Some devices have a 10–15 ms `setTimeout` minimum.
**Production path:** Replace with a JSI Turbo Module using `AudioTrack` (Android) or `AVAudioEngine` (iOS) for < 1 ms accuracy.

---

## ⚠️ Human Validation Checkpoints

Search for `⚠️  HUMAN VALIDATION REQUIRED` in the codebase. Key items:

1. **`MetronomeEngine.ts`** — Measure actual output jitter on device
2. **`ClickSynthesiser.ts`** — Measure audio output latency, especially Android
3. **`PitchEngine.ts`** — Replace `MockPitchEngine` with real DSP implementation
4. **`TunerScreen.tsx`** — Test mic permission flow on both platforms
5. **`CoachScreen.tsx`** — Wire `TimingEngine` to real beat event stream

---

## Adding a Native Audio Module (Future)

When JS timing is insufficient:

1. Create `modules/MetronomeModule/` with Kotlin (Android) and Swift (iOS) implementations
2. Implement the same `MetronomeEngine` interface
3. Swap via the `createMetronomeEngine()` factory (to be added)
4. UI code is unchanged

---

## Adding Payments (Future)

1. Install `react-native-purchases` (RevenueCat)
2. In `SubscriptionProvider.tsx`, replace stub `purchase()` and `restore()` with RevenueCat calls
3. After purchase validation, call `saveSubscription({ tier: 'PRO', ... })`
4. UI automatically unlocks — no other changes needed

---

## Running Tests

```bash
cd PulseTune
npm install
npm test
```

All tests in `__tests__/` are pure unit tests — no device required.
Tests in `__tests__/engines/PitchEngine.test.ts` use `MockPitchEngine` and run headlessly.
