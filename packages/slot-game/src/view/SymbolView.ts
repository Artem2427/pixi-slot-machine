import { Container, Sprite, type Texture } from 'pixi.js';
import { gsap } from 'gsap';
import type { SymbolId } from '../game/types';

/**
 * One symbol on a reel. Pooled: `reset()` must bring it back to a pristine state because the same
 * instance is reused for any symbol id.
 */
export class SymbolView extends Container {
  public symbolId: SymbolId = 'ten';
  private readonly sprite = new Sprite();
  private winTween: gsap.core.Timeline | null = null;

  public constructor() {
    super();
    this.sprite.anchor.set(0.5);
    this.addChild(this.sprite);
  }

  public setSymbol(id: SymbolId, texture: Texture): void {
    this.symbolId = id;
    this.sprite.texture = texture;
  }

  /** Looping "win" pulse. Returns the timeline so callers can sequence on it. */
  public playWin(): gsap.core.Timeline {
    this.stopWin();
    this.winTween = gsap
      .timeline({ repeat: -1, yoyo: true })
      .to(this.sprite.scale, { x: 1.12, y: 1.12, duration: 0.35, ease: 'sine.inOut' });
    return this.winTween;
  }

  public stopWin(): void {
    this.winTween?.kill();
    this.winTween = null;
    this.sprite.scale.set(1);
  }

  public dim(dimmed: boolean): void {
    this.sprite.alpha = dimmed ? 0.35 : 1;
  }

  public reset(): void {
    this.stopWin();
    this.dim(false);
    this.filters = null;
    this.position.set(0, 0);
    this.visible = true;
    this.removeFromParent();
  }
}
