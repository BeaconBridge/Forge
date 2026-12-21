import { describe, expect, it } from 'vitest';
import { loadIn, makeLoad, toKg, fromKg, geq } from './units';

describe('units (TST-01)', () => {
  it('100 lb is exactly 45.359237 kg', () => {
    expect(toKg(100, 'lb')).toBe(45.359237);
    expect(makeLoad(100, 'lb').kg).toBe(45.359237);
  });
  it('toggling display unit twice preserves the entered value', () => {
    const l = makeLoad(155, 'lb');
    const kgView = loadIn(l, 'kg');
    expect(kgView).toBeCloseTo(70.30681735, 8);
    expect(loadIn(l, 'lb')).toBe(155);
    expect(l.kg).toBe(toKg(155, 'lb'));
  });
  it('round-trips within tolerance', () => {
    expect(fromKg(toKg(137.5, 'lb'), 'lb')).toBeCloseTo(137.5, 10);
  });
  it('compares with a small tolerance', () => {
    expect(geq(toKg(120, 'lb'), toKg(120, 'lb') + 1e-10)).toBe(true);
    expect(geq(1, 2)).toBe(false);
  });
});
