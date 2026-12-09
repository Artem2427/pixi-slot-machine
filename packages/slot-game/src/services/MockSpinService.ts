import type { IRandom } from '../game/Random';
import type { ReelSetModel } from '../game/ReelModel';
import type { WinEvaluator } from '../game/WinEvaluator';
import type { GameConfig, SymbolMatrix } from '../game/types';
import {
  SpinError,
  type ISpinService,
  type SessionInfo,
  type SpinRequest,
  type SpinResponse,
} from './ISpinService';

/** Where the mock server keeps the player's balance between page loads. */
export interface IBalanceStore {
  load(): number | null;
  save(balance: number): void;
}

export class MemoryBalanceStore implements IBalanceStore {
  private value: number | null = null;
  public load(): number | null {
    return this.value;
  }
  public save(balance: number): void {
    this.value = balance;
  }
}

export interface MockSpinServiceOptions {
  readonly latencyMs?: number;
  /** Injected so tests run instantly. */
  readonly wait?: (ms: number) => Promise<void>;
}

const defaultWait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * In-browser stand-in for a game server. Like a real RGS it owns the RNG, picks reel stops,
 * evaluates wins and returns the authoritative balance. The client only animates the answer.
 */
export class MockSpinService implements ISpinService {
  private balance = 0;
  private roundId = 0;
  private forced: SymbolMatrix | null = null;

  public constructor(
    private readonly config: GameConfig,
    private readonly reels: ReelSetModel,
    private readonly evaluator: WinEvaluator,
    private readonly rng: IRandom,
    private readonly store: IBalanceStore,
    private readonly options: MockSpinServiceOptions = {},
  ) {}

  public async init(): Promise<SessionInfo> {
    await this.delay();
    const stored = this.store.load();
    // Top the demo wallet back up if the player went broke.
    this.balance =
      stored !== null && stored >= Math.min(...this.config.bets) ? stored : this.config.startingBalance;
    this.store.save(this.balance);
    return { balance: this.balance, currency: this.config.currency };
  }

  public async spin({ bet }: SpinRequest): Promise<SpinResponse> {
    await this.delay();
    if (!this.config.bets.includes(bet)) throw new SpinError('INVALID_BET', `Bet ${bet} is not allowed`);
    if (bet > this.balance) throw new SpinError('INSUFFICIENT_FUNDS', 'Insufficient funds');

    const stops = this.reels.reels.map((r) => this.rng.int(r.length));
    const matrix = this.forced ?? this.reels.matrixAt(stops);
    this.forced = null;

    const { wins, totalWin, tier } = this.evaluator.evaluate(matrix, { totalBet: bet });
    this.balance = this.balance - bet + totalWin;
    this.store.save(this.balance);
    return { roundId: ++this.roundId, bet, stops, matrix, wins, totalWin, tier, balance: this.balance };
  }

  /** Dev/QA hook: the next spin lands on this matrix (like a server-side "cheat" tool). */
  public forceNextMatrix(matrix: SymbolMatrix): void {
    this.forced = matrix;
  }

  private delay(): Promise<void> {
    return (this.options.wait ?? defaultWait)(this.options.latencyMs ?? 300);
  }
}
