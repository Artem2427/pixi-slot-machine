import { UPDATE_PRIORITY, type Renderer, type Ticker } from 'pixi.js';
import type { IDisposable } from '../core/interfaces';

type DrawFn = (...args: never[]) => void;
const DRAW_METHODS = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const;

/**
 * Dev-only FPS + **draw call** counter. Wraps the WebGL context's draw functions and samples the
 * count once per frame (before Pixi renders, so it reports the previous frame). Draw calls are the
 * main CPU cost of WebGL rendering and the number batching decisions are judged by.
 */
export class RenderStats implements IDisposable {
  public drawCalls = 0;
  public fps = 0;
  private counter = 0;
  private frames = 0;
  private elapsed = 0;
  private readonly restore: (() => void)[] = [];
  private readonly onTick = (t: Ticker): void => {
    this.drawCalls = this.counter;
    this.counter = 0;
    this.frames++;
    this.elapsed += t.deltaMS;
    if (this.elapsed >= 500) {
      this.fps = Math.round((this.frames * 1000) / this.elapsed);
      this.frames = 0;
      this.elapsed = 0;
    }
  };

  public constructor(
    renderer: Renderer,
    private readonly ticker: Ticker,
  ) {
    const gl = (renderer as Partial<{ gl: WebGL2RenderingContext }>).gl;
    if (gl) {
      for (const name of DRAW_METHODS) {
        const original = gl[name] as unknown as DrawFn | undefined;
        if (typeof original !== 'function') continue;
        const wrapped = (...args: never[]): void => {
          this.counter++;
          original.apply(gl, args);
        };
        (gl as unknown as Record<string, DrawFn>)[name] = wrapped;
        this.restore.push(() => ((gl as unknown as Record<string, DrawFn>)[name] = original));
      }
    }
    ticker.add(this.onTick, undefined, UPDATE_PRIORITY.HIGH);
  }

  public dispose(): void {
    this.ticker.remove(this.onTick);
    this.restore.forEach((r) => r());
    this.restore.length = 0;
  }
}
