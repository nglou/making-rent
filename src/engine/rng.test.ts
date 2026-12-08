import { describe, it, expect } from 'vitest';
import { Rng } from './rng';

describe('Rng', () => {
  it('same seed gives same sequence', () => {
    const a = new Rng(42), b = new Rng(42);
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });
  it('state can be saved and resumed', () => {
    const a = new Rng(7); a.next(); const saved = a.state;
    const b = new Rng(saved); expect(b.next()).toBe(a.next());
  });
  it('next() is in [0,1)', () => { const r = new Rng(1); for (let i = 0; i < 1000; i++) { const v = r.next(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); } });
  it('int(min,max) is inclusive', () => { const r = new Rng(3); const seen = new Set<number>(); for (let i = 0; i < 500; i++) seen.add(r.int(1, 3)); expect([...seen].sort()).toEqual([1, 2, 3]); });
  it('chance(0) is never true, chance(1) is always true', () => { const r = new Rng(5); for (let i = 0; i < 100; i++) { expect(r.chance(0)).toBe(false); expect(r.chance(1)).toBe(true); } });
  it('pick returns an element', () => { expect(['a', 'b']).toContain(new Rng(9).pick(['a', 'b'])); });
});
