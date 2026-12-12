import { describe, expect, test } from 'vitest';
import { ASSETS } from '../../data/assets';
import { getDistrict } from '../../data/districts';
import { SCENARIOS } from '../../data/scenarios';
import { runAnalysis } from '../analysis';

const scenario = SCENARIOS[0];
const district = getDistrict(scenario.districtId);
const assets = ASSETS.filter((asset) => asset.districtId === district.id);

const analyse = (stepIndex: number) =>
  runAnalysis(district, scenario, assets, stepIndex);

describe('runAnalysis', () => {
  test('every asset is either ranked or listed as unexposed', () => {
    const run = analyse(3);
    expect(run.rows.length + run.unexposed.length).toBe(assets.length);
  });

  test('rows are sorted from highest to lowest score', () => {
    const run = analyse(3);
    for (let i = 1; i < run.rows.length; i += 1) {
      expect(run.rows[i - 1].score).toBeGreaterThanOrEqual(run.rows[i].score);
    }
  });

  test('scores are 0-100 integers and the band follows the documented thresholds', () => {
    const run = analyse(3);
    for (const row of run.rows) {
      expect(Number.isInteger(row.score)).toBe(true);
      expect(row.score).toBeGreaterThanOrEqual(0);
      expect(row.score).toBeLessThanOrEqual(100);

      const expected =
        row.score >= 85 ? 'P1' : row.score >= 65 ? 'P2' : row.score >= 45 ? 'P3' : 'P4';
      expect(row.band).toBe(expected);
    }
  });

  test('band counts add up to the ranked rows', () => {
    const run = analyse(3);
    const counted = run.bandCounts.P1 + run.bandCounts.P2 + run.bandCounts.P3 + run.bandCounts.P4;
    expect(counted).toBe(run.rows.length);
  });

  test('the storm centre is the selected track point', () => {
    const step = 2;
    const run = analyse(step);
    expect(run.storm.time).toBe(scenario.track[step].time);
    expect(run.storm.point[0]).toBe(scenario.track[step].lon);
    expect(run.storm.point[1]).toBe(scenario.track[step].lat);
  });

  test('every hazard footprint is a closed ring', () => {
    const run = analyse(3);
    expect(run.hazards.length).toBeGreaterThan(0);
    for (const hazard of run.hazards) {
      expect(hazard.ring.length).toBeGreaterThan(2);
      expect(hazard.ring[0]).toEqual(hazard.ring[hazard.ring.length - 1]);
    }
  });

  test('clamps out-of-range step indexes instead of throwing', () => {
    const first = analyse(-5);
    const last = analyse(999);
    expect(first.stepIndex).toBe(0);
    expect(last.stepIndex).toBe(scenario.track.length - 1);
  });

  test('is deterministic apart from the generation timestamp', () => {
    const a = analyse(1);
    const b = analyse(1);
    expect({ ...a, generatedAt: '' }).toEqual({ ...b, generatedAt: '' });
  });

  test('explains its own method and limits', () => {
    const run = analyse(3);
    expect(run.method.scoring).toHaveLength(4);
    expect(run.notes.length).toBeGreaterThan(0);
    expect(run.notes.join(' ')).toContain('not a forecast of damage');
  });
});
