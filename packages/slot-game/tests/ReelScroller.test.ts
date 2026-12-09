import { describe, expect, it } from 'vitest';
import type { SymbolId } from '../src/game';
import { ReelScroller } from '../src/view/spin/ReelScroller';

/** Mirrors ReelView: slots[0] hidden above, slots[1..rows] visible; new symbols enter at the top. */
function harness(rows = 3) {
  const slots: SymbolId[] = ['ten', 'ten', 'ten', 'ten'];
  const scroller = new ReelScroller(
    rows,
    () => 'jack',
    (id) => {
      slots.pop();
      slots.unshift(id);
    },
  );
  return { scroller, visible: () => slots.slice(1, rows + 1) };
}

describe('ReelScroller', () => {
  it('shifts one symbol per whole step travelled', () => {
    const { scroller, visible } = harness();
    scroller.setDistance(2.5);
    expect(scroller.offset).toBeCloseTo(0.5);
    expect(visible()).toEqual(['jack', 'ten', 'ten']); // the 2nd new symbol is in the hidden top slot
  });

  it.each([0, 0.3, 0.99, 7.42])('lands exactly on the planned column from distance %s', (startAt) => {
    const { scroller, visible } = harness();
    scroller.setDistance(startAt);
    const column: SymbolId[] = ['seven', 'gem', 'bell'];
    const target = scroller.planStop(column, 3);
    expect(Number.isInteger(target)).toBe(true);
    // simulate a tween with intermediate frames + overshoot (back.out) + return
    for (let d = scroller.distance; d < target + 0.4; d += 0.37) scroller.setDistance(d);
    scroller.setDistance(target + 0.4);
    scroller.setDistance(target + 0.1);
    scroller.settle();
    expect(scroller.offset).toBe(0);
    expect(visible()).toEqual(column);
  });

  it('clamps overshoot so no extra symbol shifts in past the target', () => {
    const { scroller, visible } = harness();
    const target = scroller.planStop(['ace', 'king', 'queen'], 0);
    scroller.setDistance(target + 5);
    scroller.settle();
    expect(visible()).toEqual(['ace', 'king', 'queen']);
  });

  it('rejects wrong column height', () => {
    expect(() => harness().scroller.planStop(['ace'], 0)).toThrow();
  });
});
