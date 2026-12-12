import { describe, expect, test } from 'vitest';
import { ASSETS } from '../../data/assets';
import { getDistrict } from '../../data/districts';
import { SCENARIOS } from '../../data/scenarios';
import { runAnalysis } from '../analysis';
import { buildEvidencePacket, offlineDraft } from '../gemini';

const scenario = SCENARIOS[0];
const district = getDistrict(scenario.districtId);
const assets = ASSETS.filter((asset) => asset.districtId === district.id);
const run = runAnalysis(district, scenario, assets, 3);
const packet = buildEvidencePacket(run);

describe('buildEvidencePacket', () => {
  test('carries the district, scenario and forecast step', () => {
    expect(packet.district).toContain(district.name);
    expect(packet.scenario.code).toBe(scenario.code);
    expect(packet.forecastStep.index).toBe(3);
    expect(packet.forecastStep.sustainedWindKt).toBe(run.storm.windKt);
  });

  test('caps the asset and hazard lists it sends to the model', () => {
    expect(packet.exposedAssets.length).toBeLessThanOrEqual(12);
    expect(packet.hazardLayers.length).toBeLessThanOrEqual(8);
    expect(packet.summary.assetsAnalysed).toBe(assets.length);
  });
});

describe('offlineDraft', () => {
  const draft = offlineDraft(packet);

  test('produces a complete advisory without a network call', () => {
    expect(draft.mode).toBe('offline');
    expect(draft.headline).toContain(district.name);
    expect(draft.situation.length).toBeGreaterThan(100);
    expect(draft.actions.length).toBeGreaterThanOrEqual(5);
    expect(draft.dataGaps.length).toBeGreaterThan(0);
    expect(draft.body.startsWith(`# ${draft.headline}`)).toBe(true);
    expect(draft.body).toContain('## Recommended actions');
  });

  test('mentions every ranked asset it was given, with its score', () => {
    const expected = Math.min(packet.exposedAssets.length, 6);
    expect(draft.impacts.length).toBe(expected);
    for (const impact of draft.impacts.slice(0, expected)) {
      expect(impact).toMatch(/score \d+\/100/);
    }
  });

  test('refuses to claim a validated surge model', () => {
    expect(draft.situation).toContain('prepared corridor');
    expect(draft.situation).toContain('not a validated surge model');
  });

  test('is deterministic apart from the timestamp', () => {
    const again = offlineDraft(packet);
    expect({ ...again, generatedAt: '' }).toEqual({ ...draft, generatedAt: '' });
  });
});
