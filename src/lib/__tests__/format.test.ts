import { describe, expect, test } from 'vitest';
import { fmtClockIST, fmtIST, fmtUTC, fmtZulu } from '../format';

describe('Indian Standard Time formatting', () => {
  test('adds the +05:30 offset', () => {
    expect(fmtIST('2014-10-12T05:30:00.000Z')).toBe('12 Oct 2014, 11:00 IST');
    expect(fmtClockIST('2014-10-12T05:30:00.000Z')).toBe('11:00 IST');
  });

  test('rolls over to the next day when the UTC time is late', () => {
    expect(fmtIST('2014-10-12T20:00:00.000Z')).toBe('13 Oct 2014, 01:30 IST');
  });
});

describe('UTC formatting', () => {
  test('keeps the UTC clock and pads single digits', () => {
    expect(fmtUTC('2014-01-02T01:02:00.000Z')).toBe('2 Jan 2014, 01:02 UTC');
    expect(fmtZulu('2014-01-02T01:02:00.000Z')).toBe('2 Jan 01:02Z');
  });

  test('formats every month name', () => {
    const months = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (const month of months) {
      const iso = `2020-${String(month + 1).padStart(2, '0')}-15T00:00:00.000Z`;
      expect(fmtUTC(iso)).toMatch(/^\d{1,2} [A-Z][a-z]{2} 2020, 00:00 UTC$/);
    }
  });
});
