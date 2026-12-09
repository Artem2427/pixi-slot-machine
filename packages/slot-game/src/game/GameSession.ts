import type { SpinResponse } from '../services/ISpinService';
import type { GameConfig, SymbolMatrix } from './types';

/**
 * Client-side round/session state (pure TS). The server balance is authoritative; the client keeps
 * a separate *displayed* balance so the bet is visibly deducted on spin and the win is credited
 * only after it has been presented — standard slot UX.
 */
export class GameSession {
  public balance = 0;
  public displayBalance = 0;
  public currency: string;
  public bet: number;
  public lastResponse: SpinResponse | null = null;
  /** Set when the player taps spin again during a spin ("slam stop"). */
  public slamStop = false;

  public constructor(private readonly config: GameConfig) {
    this.bet = config.defaultBet;
    this.currency = config.currency;
  }

  public get bets(): readonly number[] {
    return this.config.bets;
  }

  public start(balance: number, currency: string): void {
    this.balance = balance;
    this.displayBalance = balance;
    this.currency = currency;
  }

  public setBet(bet: number): boolean {
    if (!this.config.bets.includes(bet)) return false;
    this.bet = bet;
    return true;
  }

  public get canAffordBet(): boolean {
    return this.balance >= this.bet;
  }

  /** Optimistic display while the server request is in flight. */
  public beginRound(): void {
    this.lastResponse = null;
    this.slamStop = false;
    this.displayBalance = this.balance - this.bet;
  }

  public applyResult(response: SpinResponse): void {
    this.lastResponse = response;
    this.balance = response.balance;
  }

  /** Round failed (network/insufficient funds): restore the displayed balance. */
  public abortRound(): void {
    this.lastResponse = null;
    this.displayBalance = this.balance;
  }

  public settle(): void {
    this.displayBalance = this.balance;
  }

  public get resultMatrix(): SymbolMatrix | null {
    return this.lastResponse?.matrix ?? null;
  }
}
