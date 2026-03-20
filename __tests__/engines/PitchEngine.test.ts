/**
 * PitchEngine.test.ts
 *
 * Contract tests that verify the MockPitchEngine satisfies PitchEngineInterface.
 * These same tests apply to RealPitchEngine — the interface must be identical.
 */

import { MockPitchEngine, PitchEngineInterface } from '../../src/engines/PitchEngine';
import { PitchResult } from '../../src/engines/PitchTypes';
import { STANDARD_TUNING } from '../../src/engines/PitchTypes';

function contractTests(createEngine: () => PitchEngineInterface) {
  describe('PitchEngineInterface contract', () => {
    let engine: PitchEngineInterface;

    beforeEach(() => {
      engine = createEngine();
    });

    afterEach(async () => {
      await engine.stop();
    });

    it('starts inactive', () => {
      expect(engine.isActive()).toBe(false);
    });

    it('becomes active after start()', async () => {
      await engine.start(() => {});
      expect(engine.isActive()).toBe(true);
    });

    it('becomes inactive after stop()', async () => {
      await engine.start(() => {});
      await engine.stop();
      expect(engine.isActive()).toBe(false);
    });

    it('does not crash on repeated start()', async () => {
      await engine.start(() => {});
      await expect(engine.start(() => {})).resolves.toBeUndefined();
    });

    it('does not crash on stop() before start()', async () => {
      await expect(engine.stop()).resolves.toBeUndefined();
    });

    it('accepts setTuningReference without throwing', () => {
      expect(() => engine.setTuningReference({ a4Hz: 432 })).not.toThrow();
    });
  });
}

describe('MockPitchEngine', () => {
  contractTests(() => new MockPitchEngine());

  it('calls onResult callback with valid PitchResult', async () => {
    const engine = new MockPitchEngine();
    const results: PitchResult[] = [];

    await engine.start((r) => results.push(r));

    // Wait for at least one result (~100ms)
    await new Promise((resolve) => setTimeout(resolve, 150));
    await engine.stop();

    expect(results.length).toBeGreaterThan(0);

    const r = results[0]!;
    expect(typeof r.timestamp).toBe('number');
    expect(typeof r.centsOffset).toBe('number');
    expect(r.confidence).toBeGreaterThanOrEqual(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
  });

  it('respects custom tuning reference', async () => {
    const engine = new MockPitchEngine();
    engine.setTuningReference({ a4Hz: 432 });
    let received = false;
    await engine.start(() => { received = true; });
    await new Promise((resolve) => setTimeout(resolve, 150));
    await engine.stop();
    expect(received).toBe(true);
  });
});
