import { describe, expect, it, vi } from 'vitest';
import { CommandDispatcher, DisposableBag, type ICommand } from '../src';

describe('CommandDispatcher', () => {
  it('executes only when canExecute is true', () => {
    let allowed = false;
    const execute = vi.fn();
    const cmd: ICommand = { name: 'spin', canExecute: () => allowed, execute };
    const log = vi.fn();
    const d = new CommandDispatcher(log);
    expect(d.dispatch(cmd)).toBe(false);
    allowed = true;
    expect(d.dispatch(cmd)).toBe(true);
    expect(execute).toHaveBeenCalledOnce();
    expect(log.mock.calls).toEqual([
      ['spin', false],
      ['spin', true],
    ]);
    expect(d.recent).toEqual(['spin']);
  });
});

describe('DisposableBag', () => {
  it('runs disposers once in reverse order', () => {
    const order: number[] = [];
    const bag = new DisposableBag();
    bag.add(() => order.push(1));
    bag.add({ dispose: () => order.push(2) });
    bag.dispose();
    bag.dispose();
    expect(order).toEqual([2, 1]);
  });
});
