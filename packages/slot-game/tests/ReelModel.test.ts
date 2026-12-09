import { describe, expect, it } from 'vitest';
import { ReelModel, ReelSetModel, SeededRandom } from '../src/game';

describe('ReelModel', () => {
  it('wraps around the strip', () => {
    const reel = new ReelModel(['ten', 'jack', 'queen']);
    expect(reel.window(2, 3)).toEqual(['queen', 'ten', 'jack']);
    expect(reel.symbolAt(-1)).toBe('queen');
  });

  it('builds a column-major matrix from stops', () => {
    const set = new ReelSetModel(
      [
        ['ten', 'jack'],
        ['ace', 'king'],
      ],
      2,
    );
    expect(set.matrixAt([1, 0])).toEqual([
      ['jack', 'ten'],
      ['ace', 'king'],
    ]);
    expect(() => set.matrixAt([0])).toThrow();
  });
});

describe('SeededRandom', () => {
  it('is deterministic per seed and in range', () => {
    const a = new SeededRandom(42);
    const b = new SeededRandom(42);
    const seqA = Array.from({ length: 100 }, () => a.int(10));
    const seqB = Array.from({ length: 100 }, () => b.int(10));
    expect(seqA).toEqual(seqB);
    expect(seqA.every((n) => n >= 0 && n < 10)).toBe(true);
    expect(new Set(seqA).size).toBe(10);
  });
});
