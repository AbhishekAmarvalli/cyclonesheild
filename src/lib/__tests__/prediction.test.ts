import { describe, expect, test } from 'vitest';
import { SCENARIOS } from '../../data/scenarios';
import { predictNextStep } from '../prediction';

const scenario = SCENARIOS[0];

describe('predictNextStep', () => {
  test('needs a previous and a following track point', () => {
    expect(predictNextStep(scenario, 0)).toBeNull();
    expect(predictNextStep(scenario, -1)).toBeNull();
    expect(predictNextStep(scenario, scenario.track.length - 1)).toBeNull();
    expect(predictNextStep(scenario, scenario.track.length)).toBeNull();
  });

  test('produces a finite, non-negative one-step estimate', () => {
    const result = predictNextStep(scenario, 1);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.leadHours).toBeGreaterThan(0);
    expect(result.predictedWindKt).toBeGreaterThanOrEqual(0);
    expect(result.predictedWindKmh).toBe(Math.round(result.predictedWindKt * 1.852));
    expect(result.locationErrorKm).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(result.locationErrorKm)).toBe(true);
    expect(result.input).toEqual(scenario.track[1]);
    expect(result.observedNext).toEqual(scenario.track[2]);
  });

  test('extrapolates along the last two points rather than using the label', () => {
    const result = predictNextStep(scenario, 1);
    if (!result) throw new Error('expected a prediction');

    const previous = scenario.track[0];
    const input = scenario.track[1];
    // The step scales by lead time / history time, so recover that factor
    // from the timestamps rather than assuming equal spacing.
    const historyHours =
      (Date.parse(input.time) - Date.parse(previous.time)) / 3_600_000;
    const scale = result.leadHours / historyHours;

    const expectedLon = input.lon + (input.lon - previous.lon) * scale;
    const expectedLat = input.lat + (input.lat - previous.lat) * scale;

    expect(result.predictedPoint[0]).toBeCloseTo(expectedLon, 6);
    expect(result.predictedPoint[1]).toBeCloseTo(expectedLat, 6);
  });

  test('is deterministic for the same step', () => {
    expect(predictNextStep(scenario, 2)).toEqual(predictNextStep(scenario, 2));
  });

  test('wind in km/h converts from knots with the 1.852 factor', () => {
    const result = predictNextStep(scenario, 2);
    if (!result) throw new Error('expected a prediction');
    expect(result.inputWindKmh).toBe(Math.round(result.input.windKt * 1.852));
    expect(result.observedWindKmh).toBe(Math.round(result.observedNext.windKt * 1.852));
  });
});
