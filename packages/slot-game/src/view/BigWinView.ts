import { Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { gsap } from 'gsap';
import { ObjectPool, type IResizable, type Viewport } from '@pixi-slot/engine';
import type { WinTier } from '../game/types';

const TITLES: Record<WinTier, string> = {
  none: '',
  normal: '',
  big: 'BIG WIN',
  mega: 'MEGA WIN',
  epic: 'EPIC WIN',
};

/** Optional animated character in the celebration (implemented with Spine; DIP keeps it swappable). */
export interface IBigWinCharacter {
  readonly view: Container;
  play(tier: WinTier): void;
  stop(): void;
  destroy(): void;
}

export interface BigWinPlayOptions {
  readonly tier: WinTier;
  readonly amount: number;
  readonly format: (amount: number) => string;
  readonly onCount?: (value: number) => void;
  readonly onCoin?: () => void;
}

/**
 * Full-screen celebration: dim backdrop, tier title, counter roll-up and a pooled coin shower.
 * A Spine animation slot (`spineLayer`) sits behind the title.
 */
export class BigWinView extends Container implements IResizable {
  public readonly spineLayer = new Container();
  private readonly backdrop = new Graphics();
  private readonly coins = new Container();
  private readonly title: Text;
  private readonly amount: Text;
  private readonly coinPool: ObjectPool<Sprite>;
  private timeline: gsap.core.Timeline | null = null;
  private finish: (() => void) | null = null;
  private size = { width: 1920, height: 1080 };
  private character: IBigWinCharacter | null = null;

  public constructor(coinTexture: Texture) {
    super();
    this.visible = false;
    this.eventMode = 'static'; // swallow taps so they don't reach the reels
    this.title = new Text({
      text: '',
      style: {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontWeight: '900',
        fontSize: 140,
        fill: 0xffd34d,
        stroke: { color: 0x5a1a00, width: 14, join: 'round' },
        dropShadow: { color: 0x000000, alpha: 0.7, blur: 10, distance: 8, angle: Math.PI / 2 },
      },
    });
    this.title.anchor.set(0.5);
    this.amount = new Text({
      text: '',
      style: {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontWeight: '900',
        fontSize: 96,
        fill: 0xffffff,
        stroke: { color: 0x2a0a5e, width: 10, join: 'round' },
      },
    });
    this.amount.anchor.set(0.5);
    this.coinPool = new ObjectPool<Sprite>({
      create: () => {
        const s = new Sprite(coinTexture);
        s.anchor.set(0.5);
        return s;
      },
      reset: (s) => {
        gsap.killTweensOf(s);
        gsap.killTweensOf(s.scale);
        s.removeFromParent();
      },
      destroy: (s) => s.destroy(),
      prewarm: 60,
    });
    this.addChild(this.backdrop, this.coins, this.spineLayer, this.title, this.amount);
  }

  /** Attaches a character once its (lazy-loaded) assets are ready. */
  public setCharacter(character: IBigWinCharacter): void {
    this.character?.destroy();
    this.character = character;
    this.spineLayer.addChild(character.view);
  }

  public resize(viewport: Viewport): void {
    this.size = { width: viewport.width, height: viewport.height };
    this.backdrop.clear().rect(0, 0, viewport.width, viewport.height).fill({ color: 0x05020f, alpha: 0.78 });
    const scale = Math.min(1, viewport.width / 1100);
    this.title.scale.set(scale);
    this.amount.scale.set(scale);
    this.title.position.set(viewport.width / 2, viewport.height * 0.42);
    this.amount.position.set(viewport.width / 2, viewport.height * 0.42 + 150 * scale);
    this.spineLayer.position.set(viewport.width / 2, viewport.height * 0.86);
    this.spineLayer.scale.set(Math.min(1, viewport.height / 1000));
  }

  /** Plays the sequence; resolves when finished or skipped. */
  public play(opts: BigWinPlayOptions): Promise<void> {
    this.stop();
    this.visible = true;
    this.title.text = TITLES[opts.tier];
    this.character?.play(opts.tier);
    const counter = { value: 0 };
    const duration = opts.tier === 'epic' ? 6 : opts.tier === 'mega' ? 4.5 : 3.2;

    return new Promise((resolve) => {
      this.finish = () => {
        counter.value = opts.amount;
        this.amount.text = opts.format(opts.amount);
        opts.onCount?.(opts.amount);
        resolve();
      };
      const coinTimer = gsap.to(
        {},
        { duration: 0.06, repeat: Math.ceil(duration / 0.06), onRepeat: () => this.spawnCoin(opts.onCoin) },
      );
      this.timeline = gsap
        .timeline({ onComplete: () => this.end() })
        .fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.25 })
        .fromTo(
          this.title.scale,
          { x: 0, y: 0 },
          { x: this.title.scale.x, y: this.title.scale.y, duration: 0.6, ease: 'back.out(2.5)' },
          '<',
        )
        .to(
          counter,
          {
            value: opts.amount,
            duration,
            ease: 'power1.out',
            onUpdate: () => {
              const v = Math.round(counter.value);
              this.amount.text = opts.format(v);
              opts.onCount?.(v);
            },
          },
          '<0.2',
        )
        .to(this.title, { angle: 3, duration: 0.15, yoyo: true, repeat: 5, ease: 'sine.inOut' }, '<')
        .to(this.amount.scale, { x: '+=0.15', y: '+=0.15', duration: 0.2, yoyo: true, repeat: 1 })
        .to({}, { duration: 1.2 })
        .to(this, { alpha: 0, duration: 0.3 })
        .add(coinTimer, 0);
    });
  }

  /** Jump to the end of the roll-up (player tapped). */
  public skip(): void {
    if (!this.timeline) return;
    const fade = this.timeline.duration() - 0.3;
    if (this.timeline.time() < fade - 1.2) this.timeline.seek(fade - 1.2);
    else this.timeline.progress(1);
  }

  public dispose(): void {
    this.stop();
    this.character?.destroy();
    this.character = null;
    this.coinPool.dispose();
    this.destroy({ children: true });
  }

  private end(): void {
    this.finish?.();
    this.stop();
  }

  private stop(): void {
    this.timeline?.kill();
    this.timeline = null;
    this.finish = null;
    [...this.coins.children].forEach((c) => this.coinPool.release(c as Sprite));
    this.character?.stop();
    this.visible = false;
  }

  private spawnCoin(onCoin?: () => void): void {
    const { width, height } = this.size;
    const coin = this.coinPool.acquire();
    this.coins.addChild(coin);
    const x = width / 2 + (Math.random() - 0.5) * 200;
    coin.position.set(x, height * 0.55);
    coin.scale.set(0.6 + Math.random() * 0.8);
    const vx = (Math.random() - 0.5) * width * 0.9;
    const peak = height * (0.05 + Math.random() * 0.3);
    const t = 1.4 + Math.random() * 0.6;
    gsap.to(coin, { x: x + vx, duration: t, ease: 'none' });
    gsap.to(coin, { rotation: (Math.random() - 0.5) * 12, duration: t, ease: 'none' });
    gsap
      .timeline({ onComplete: () => this.coins.children.includes(coin) && this.coinPool.release(coin) })
      .to(coin, { y: peak, duration: t * 0.4, ease: 'power2.out' })
      .to(coin, { y: height + 80, duration: t * 0.6, ease: 'power2.in' });
    gsap.to(coin.scale, { x: -coin.scale.x, duration: 0.25, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    if (Math.random() < 0.3) onCoin?.();
  }
}
