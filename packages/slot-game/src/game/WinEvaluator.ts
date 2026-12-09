import type { EvaluationContext, IWinStrategy } from './WinStrategies';
import type { GameConfig, SymbolMatrix, Win, WinTier } from './types';

export interface EvaluationResult {
  readonly wins: readonly Win[];
  readonly totalWin: number;
  readonly tier: WinTier;
}

/**
 * Data-driven evaluator: composes win strategies and classifies the result into a tier.
 * It contains no symbol- or line-specific logic; everything comes from config and strategies.
 */
export class WinEvaluator {
  public constructor(
    private readonly strategies: readonly IWinStrategy[],
    private readonly tiers: GameConfig['winTiers'],
  ) {}

  public evaluate(matrix: SymbolMatrix, ctx: EvaluationContext): EvaluationResult {
    const wins = this.strategies.flatMap((s) => s.evaluate(matrix, ctx));
    const totalWin = wins.reduce((sum, w) => sum + w.amount, 0);
    return { wins, totalWin, tier: this.tierFor(totalWin, ctx.totalBet) };
  }

  public tierFor(totalWin: number, totalBet: number): WinTier {
    if (totalWin <= 0) return 'none';
    const x = totalWin / totalBet;
    if (x >= this.tiers.epic) return 'epic';
    if (x >= this.tiers.mega) return 'mega';
    if (x >= this.tiers.big) return 'big';
    return 'normal';
  }
}
