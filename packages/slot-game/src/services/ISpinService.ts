import type { SymbolMatrix, Win, WinTier } from '../game/types';

export interface SessionInfo {
  readonly balance: number;
  readonly currency: string;
}

export interface SpinRequest {
  readonly bet: number;
}

export interface SpinResponse {
  readonly roundId: number;
  readonly bet: number;
  readonly stops: readonly number[];
  readonly matrix: SymbolMatrix;
  readonly wins: readonly Win[];
  readonly totalWin: number;
  readonly tier: WinTier;
  /** Balance after bet deduction and win credit — the server is authoritative. */
  readonly balance: number;
}

export class SpinError extends Error {
  public constructor(
    public readonly code: 'INSUFFICIENT_FUNDS' | 'INVALID_BET' | 'NETWORK',
    message: string,
  ) {
    super(message);
    this.name = 'SpinError';
  }
}

/**
 * Abstraction over the game server (**Dependency Inversion**): game states depend on this
 * interface, so the mock can be swapped for a real HTTP/WebSocket client without touching them.
 */
export interface ISpinService {
  init(): Promise<SessionInfo>;
  spin(request: SpinRequest): Promise<SpinResponse>;
}
