import { describe, expect, test } from 'vitest';
import type { Point } from '../../types';
import {
  circleRing,
  clamp,
  closeRing,
  distToLineKm,
  distToLineMin,
  kmBetween,
  ringContains,
  sampleLine,
} from '../geo';

const square: Point[] = [
  [0, 0],
  [0, 10],
  [10, 10],
  [10, 0],
];

describe('kmBetween', () => {
  test('one degree of latitude is about 111 km', () => {
    const d = kmBetween([80, 13], [80, 14]);
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(112.5);
  });

  test('the same point is zero distance', () => {
    expect(kmBetween([80, 13], [80, 13])).toBe(0);
  });
});

describe('closeRing', () => {
  test('repeats the first point to close an open ring', () => {
    const closed = closeRing(square);
    expect(closed).toHaveLength(square.length + 1);
    expect(closed[0]).toEqual(closed[closed.length - 1]);
  });

  test('leaves an already-closed ring untouched', () => {
    const closed = [...square, [0, 0]] as Point[];
    expect(closeRing(closed)).toEqual(closed);
  });
});

describe('ringContains', () => {
  test('accepts points inside and rejects points outside', () => {
    expect(ringContains(square, [5, 5])).toBe(true);
    expect(ringContains(square, [15, 5])).toBe(false);
    expect(ringContains(square, [-1, 5])).toBe(false);
    expect(ringContains(square, [5, -1])).toBe(false);
  });

  test('handles a closed ring the same way', () => {
    expect(ringContains(closeRing(square), [5, 5])).toBe(true);
  });
});

describe('circleRing', () => {
  test('returns a closed ring at the requested radius', () => {
    const centre: Point = [80, 13];
    const ring = circleRing(centre, 20, 24);

    expect(ring[0]).toEqual(ring[ring.length - 1]);
    for (const point of ring) {
      const km = kmBetween(centre, point);
      expect(km).toBeGreaterThan(19.5);
      expect(km).toBeLessThan(20.5);
    }
  });

  test('a zero radius becomes a tiny but valid ring', () => {
    const ring = circleRing([80, 13], 0, 8);
    expect(ring.length).toBeGreaterThan(1);
    expect(ring[0]).toEqual(ring[ring.length - 1]);
  });
});

describe('distance to a track line', () => {
  const line: Point[] = [
    [0, 1],
    [1, 1],
  ];

  test('measures from the nearest segment', () => {
    const km = distToLineKm([0.5, 2], line);
    expect(km).toBeGreaterThan(110);
    expect(km).toBeLessThan(112);
  });

  test('the nearest vertex is farther than the perpendicular distance', () => {
    const vertexMin = distToLineMin([0.5, 2], line);
    const perpendicular = distToLineKm([0.5, 1.5], line);

    expect(vertexMin).toBeGreaterThan(110);
    // Half a degree of latitude from the line, in kilometres.
    expect(perpendicular).toBeGreaterThan(54);
    expect(perpendicular).toBeLessThan(56);
    expect(vertexMin).toBeGreaterThan(perpendicular);
  });
});

describe('sampleLine', () => {
  test('splits a long segment into roughly evenly spaced points', () => {
    // One degree of longitude at the equator is about 111 km.
    const samples = sampleLine(
      [
        [0, 0],
        [1, 0],
      ],
      10,
    );
    expect(samples.length).toBeGreaterThan(8);
    for (let i = 1; i < samples.length; i += 1) {
      expect(kmBetween(samples[i - 1], samples[i])).toBeLessThanOrEqual(10.5);
    }
  });

  test('a degenerate line still returns its endpoints', () => {
    const samples = sampleLine(
      [
        [80, 13],
        [80, 13],
      ],
      5,
    );
    expect(samples.length).toBeGreaterThanOrEqual(2);
  });
});

describe('clamp', () => {
  test('keeps values inside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});
