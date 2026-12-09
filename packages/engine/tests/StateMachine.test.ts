import { describe, expect, it } from 'vitest';
import { InvalidTransitionError, StateMachine, type IState } from '../src';

type Id = 'A' | 'B' | 'C';

class Recorder implements IState<Id> {
  public static log: string[] = [];
  public constructor(public readonly id: Id) {}
  public enter(from: Id | null): void {
    Recorder.log.push(`enter ${this.id} from ${from ?? '-'}`);
  }
  public exit(to: Id): void {
    Recorder.log.push(`exit ${this.id} to ${to}`);
  }
}

function make(): StateMachine<Id> {
  Recorder.log = [];
  return new StateMachine<Id>({ A: ['B'], B: ['C', 'A'], C: ['A'] })
    .register(new Recorder('A'))
    .register(new Recorder('B'))
    .register(new Recorder('C'));
}

describe('StateMachine', () => {
  it('runs exit/enter hooks in order', () => {
    const fsm = make();
    fsm.transition('A');
    fsm.transition('B');
    expect(fsm.currentId).toBe('B');
    expect(Recorder.log).toEqual(['enter A from -', 'exit A to B', 'enter B from A']);
  });

  it('throws on transitions not in the table', () => {
    const fsm = make();
    fsm.transition('A');
    expect(() => fsm.transition('C')).toThrow(InvalidTransitionError);
    expect(fsm.currentId).toBe('A');
  });

  it('throws on unknown states', () => {
    const fsm = new StateMachine<Id>({ A: [], B: [], C: [] });
    expect(() => fsm.transition('A')).toThrow(/Unknown state/);
  });

  it('allows a state to transition onward from enter()', () => {
    const fsm: StateMachine<Id> = new StateMachine<Id>({ A: ['B'], B: ['C'], C: [] });
    fsm.register(new Recorder('A'));
    fsm.register({
      id: 'B',
      enter: () => fsm.transition('C'),
      exit: () => undefined,
    });
    fsm.register(new Recorder('C'));
    fsm.transition('A');
    fsm.transition('B');
    expect(fsm.currentId).toBe('C');
  });

  it('notifies change listeners', () => {
    const fsm = make();
    const seen: string[] = [];
    fsm.onChange((to, from) => seen.push(`${from ?? '-'}>${to}`));
    fsm.transition('A');
    fsm.transition('B');
    expect(seen).toEqual(['->A', 'A>B']);
  });

  it('reports states in order when enter() transitions onward', () => {
    const fsm: StateMachine<Id> = new StateMachine<Id>({ A: ['B'], B: ['C'], C: [] });
    fsm.register(new Recorder('A'));
    fsm.register({ id: 'B', enter: () => fsm.transition('C'), exit: () => undefined });
    fsm.register(new Recorder('C'));
    const seen: string[] = [];
    fsm.onChange((to) => seen.push(to));
    fsm.transition('A');
    fsm.transition('B');
    expect(seen).toEqual(['A', 'B', 'C']);
  });

  it('dispose exits the current state', () => {
    const fsm = make();
    fsm.transition('A');
    fsm.dispose();
    expect(Recorder.log.at(-1)).toBe('exit A to A');
    expect(fsm.currentId).toBeNull();
  });
});
