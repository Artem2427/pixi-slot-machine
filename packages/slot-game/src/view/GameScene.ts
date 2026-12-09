import { Container, FillGradient, Graphics, Text } from 'pixi.js';
import { fitContain, safeRect, type IResizable, type Viewport } from '@pixi-slot/engine';
import type { ReelSetView } from './ReelSetView';
import type { WinLineView } from './WinLineView';
import type { BigWinView } from './BigWinView';

/**
 * Root display tree and responsive layout. The reel area is fitted ("contain") into the safe area
 * minus space reserved for the DOM HUD, which differs between landscape (bar at the bottom) and
 * portrait (taller control block). The Vue HUD uses the same breakpoint (orientation media query).
 */
export class GameScene extends Container implements IResizable {
  private readonly background = new Graphics();
  private readonly board = new Container();
  private readonly title: Text;

  public constructor(
    private readonly reels: ReelSetView,
    winLines: WinLineView,
    private readonly bigWin: BigWinView,
  ) {
    super();
    this.title = new Text({
      text: 'LUCKY GEMS',
      style: {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontWeight: '900',
        fontSize: 84,
        letterSpacing: 6,
        fill: new FillGradient({
          type: 'linear',
          start: { x: 0, y: 0 },
          end: { x: 0, y: 1 },
          colorStops: [
            { offset: 0, color: '#fff3b0' },
            { offset: 1, color: '#ffb800' },
          ],
          textureSpace: 'local',
        }),
        stroke: { color: 0x3b0d8c, width: 10, join: 'round' },
        dropShadow: { color: 0x000000, alpha: 0.6, blur: 6, distance: 6, angle: Math.PI / 2 },
      },
    });
    this.title.anchor.set(0.5, 1);
    this.title.position.set(reels.reelWidth / 2, -40);
    this.board.addChild(this.title, reels, winLines);
    this.addChild(this.background, this.board, bigWin);
  }

  public resize(viewport: Viewport): void {
    this.drawBackground(viewport);
    const safe = safeRect(viewport);
    const portrait = viewport.orientation === 'portrait';
    const hud = portrait ? 230 : 104;
    const area = { x: safe.x + 12, y: safe.y + 12, width: safe.width - 24, height: safe.height - hud - 24 };
    const frame = 30;
    const content = {
      width: this.reels.reelWidth + frame * 2,
      height: this.reels.reelHeight + frame * 2 + 140, // + title
    };
    const fit = fitContain(content, area, 1.4);
    this.board.scale.set(fit.scale);
    this.board.position.set(fit.x + frame * fit.scale, fit.y + (frame + 140) * fit.scale);
    this.bigWin.resize(viewport);
  }

  private drawBackground(vp: Viewport): void {
    const grad = new FillGradient({
      type: 'radial',
      center: { x: 0.5, y: 0.4 },
      innerRadius: 0,
      outerCenter: { x: 0.5, y: 0.4 },
      outerRadius: 0.75,
      colorStops: [
        { offset: 0, color: '#3a1f7a' },
        { offset: 1, color: '#0b0820' },
      ],
      textureSpace: 'local',
    });
    this.background.clear().rect(0, 0, vp.width, vp.height).fill(grad);
  }
}
