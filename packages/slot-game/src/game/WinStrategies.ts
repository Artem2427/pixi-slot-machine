import type { PayTable } from './PayTable';
import type { LineWin, Payline, Position, ScatterWin, SymbolDef, SymbolId, SymbolMatrix, Win } from './types';

export interface EvaluationContext {
  readonly totalBet: number;
}

/**
 * **Strategy pattern**: one way of finding wins on a matrix.
 * The evaluator runs a list of strategies; supporting a new mechanic (ways-to-win, cluster pays)
 * means adding a strategy, not editing existing code (**Open/Closed Principle**).
 */
export interface IWinStrategy {
  evaluate(matrix: SymbolMatrix, ctx: EvaluationContext): Win[];
}

/** Left-to-right line wins, with wild substitution. Pays per line bet. */
export class LineWinStrategy implements IWinStrategy {
  private readonly wilds: ReadonlySet<SymbolId>;
  private readonly nonLine: ReadonlySet<SymbolId>;

  public constructor(
    private readonly paylines: readonly Payline[],
    private readonly payTable: PayTable,
    symbols: readonly SymbolDef[],
  ) {
    this.wilds = new Set(symbols.filter((s) => s.kind === 'wild').map((s) => s.id));
    this.nonLine = new Set(symbols.filter((s) => s.kind === 'scatter').map((s) => s.id));
  }

  public evaluate(matrix: SymbolMatrix, ctx: EvaluationContext): Win[] {
    const lineBet = ctx.totalBet / this.paylines.length;
    const wins: LineWin[] = [];
    this.paylines.forEach((line, lineIndex) => {
      const win = this.evaluateLine(matrix, line, lineIndex, lineBet);
      if (win) wins.push(win);
    });
    return wins;
  }

  private evaluateLine(
    matrix: SymbolMatrix,
    line: Payline,
    lineIndex: number,
    lineBet: number,
  ): LineWin | null {
    const symbols = line.map((row, reel) => matrix[reel]?.[row] as SymbolId);

    // A line led by wilds can pay either as wilds or as the first real symbol — take the better one.
    const candidates = new Set<SymbolId>();
    const firstNonWild = symbols.find((s) => !this.wilds.has(s));
    if (firstNonWild && !this.nonLine.has(firstNonWild)) candidates.add(firstNonWild);
    if (symbols[0] !== undefined && this.wilds.has(symbols[0])) candidates.add(symbols[0]);

    let best: LineWin | null = null;
    for (const target of candidates) {
      let count = 0;
      for (const s of symbols) {
        if (s === target || (this.wilds.has(s) && !this.wilds.has(target))) count++;
        else break;
      }
      const amount = Math.round(this.payTable.multiplier(target, count) * lineBet);
      if (amount > 0 && (!best || amount > best.amount)) {
        const positions: Position[] = line.slice(0, count).map((row, reel) => [reel, row] as const);
        best = { kind: 'line', lineIndex, symbol: target, count, positions, amount };
      }
    }
    return best;
  }
}

/** Scatter wins: N or more anywhere on screen. Pays per total bet. */
export class ScatterWinStrategy implements IWinStrategy {
  public constructor(
    private readonly scatterSymbols: readonly SymbolId[],
    private readonly payTable: PayTable,
  ) {}

  public evaluate(matrix: SymbolMatrix, ctx: EvaluationContext): Win[] {
    const wins: ScatterWin[] = [];
    for (const symbol of this.scatterSymbols) {
      const positions: Position[] = [];
      matrix.forEach((col, reel) =>
        col.forEach((s, row) => {
          if (s === symbol) positions.push([reel, row]);
        }),
      );
      const amount = Math.round(this.payTable.multiplier(symbol, positions.length) * ctx.totalBet);
      if (amount > 0) wins.push({ kind: 'scatter', symbol, count: positions.length, positions, amount });
    }
    return wins;
  }
}
