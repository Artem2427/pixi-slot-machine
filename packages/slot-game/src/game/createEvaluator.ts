import { LINE_PAYS, PAYLINES, SCATTER_PAYS, SYMBOLS } from '../config';
import { PayTable } from './PayTable';
import { WinEvaluator } from './WinEvaluator';
import { LineWinStrategy, ScatterWinStrategy } from './WinStrategies';
import type { GameConfig } from './types';

/** Wires the default evaluator from config (used by the mock server and paytable UI). */
export function createEvaluator(config: GameConfig): WinEvaluator {
  const scatterIds = SYMBOLS.filter((s) => s.kind === 'scatter').map((s) => s.id);
  return new WinEvaluator(
    [
      new LineWinStrategy(PAYLINES, new PayTable(LINE_PAYS), SYMBOLS),
      new ScatterWinStrategy(scatterIds, new PayTable(SCATTER_PAYS)),
    ],
    config.winTiers,
  );
}
