import { Container, FillGradient, Graphics, Text, type TextStyleOptions } from 'pixi.js';
import type { AtlasEntry } from '@pixi-slot/engine';
import type { SymbolId } from '../../game/types';
import { SYMBOL_SIZE } from '../metrics';

/**
 * Placeholder art drawn with vector primitives and baked into one atlas at startup.
 * Swapping in real art = replacing this file with a TexturePacker atlas; nothing else changes.
 */
const { width: W, height: H } = SYMBOL_SIZE;

function vgrad(top: string, bottom: string): FillGradient {
  return new FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: top },
      { offset: 1, color: bottom },
    ],
    textureSpace: 'local',
  });
}

function label(text: string, style: TextStyleOptions): Text {
  const t = new Text({
    text,
    style: {
      fontFamily: '"Arial Black", "Helvetica Neue", Arial, sans-serif',
      fontWeight: '900',
      align: 'center',
      ...style,
    },
  });
  t.anchor.set(0.5);
  return t;
}

function centred(...children: Container[]): Container {
  const root = new Container();
  const inner = new Container();
  inner.position.set(W / 2, H / 2);
  inner.addChild(...children);
  root.addChild(inner);
  return root;
}

function royal(text: string, top: string, bottom: string): Container {
  const plate = new Graphics()
    .roundRect(-70, -72, 140, 144, 26)
    .fill({ color: 0x000000, alpha: 0.25 })
    .stroke({ width: 4, color: top, alpha: 0.6 });
  const letter = label(text, {
    fontSize: text.length > 1 ? 96 : 118,
    fill: vgrad(top, bottom),
    stroke: { color: 0x120a2a, width: 8, join: 'round' },
    dropShadow: { color: 0x000000, alpha: 0.6, blur: 4, distance: 5, angle: Math.PI / 2 },
  });
  letter.y = 4;
  return centred(plate, letter);
}

function bell(): Container {
  const g = new Graphics()
    .circle(0, -62, 12)
    .fill(0xb7791f)
    .moveTo(-58, 38)
    .bezierCurveTo(-58, -78, 58, -78, 58, 38)
    .lineTo(72, 52)
    .lineTo(-72, 52)
    .closePath()
    .fill(vgrad('#ffe27a', '#d48a10'))
    .stroke({ width: 5, color: 0x7a4300 })
    .circle(0, 64, 15)
    .fill(0xb7791f)
    .stroke({ width: 4, color: 0x7a4300 })
    .ellipse(-22, -20, 9, 26)
    .fill({ color: 0xffffff, alpha: 0.45 });
  return centred(g);
}

function gem(): Container {
  const outline = [-74, -22, -42, -62, 42, -62, 74, -22, 0, 72];
  const g = new Graphics()
    .poly(outline)
    .fill(vgrad('#7ff7ff', '#0b6fd8'))
    .stroke({ width: 5, color: 0x08305e, join: 'round' })
    .poly([-42, -62, -20, -22, 0, -62])
    .fill({ color: 0xffffff, alpha: 0.35 })
    .poly([0, -62, 20, -22, 42, -62])
    .fill({ color: 0xffffff, alpha: 0.2 })
    .moveTo(-74, -22)
    .lineTo(74, -22)
    .moveTo(-20, -22)
    .lineTo(0, 72)
    .lineTo(20, -22)
    .stroke({ width: 3, color: 0x08305e, alpha: 0.6 });
  return centred(g);
}

function seven(): Container {
  const glow = new Graphics().circle(0, 0, 78).fill({ color: 0xff2d55, alpha: 0.18 });
  const t = label('7', {
    fontSize: 170,
    fill: vgrad('#ff6b6b', '#b00020'),
    stroke: { color: 0xffd34d, width: 10, join: 'round' },
    dropShadow: { color: 0x000000, alpha: 0.6, blur: 4, distance: 6, angle: Math.PI / 2 },
  });
  t.y = 6;
  return centred(glow, t);
}

function wild(): Container {
  const badge = new Graphics()
    .roundRect(-88, -70, 176, 140, 34)
    .fill(vgrad('#9b5cff', '#3b0d8c'))
    .stroke({ width: 6, color: 0xffd34d });
  const t = label('WILD', {
    fontSize: 54,
    fill: vgrad('#fff3b0', '#ffb800'),
    stroke: { color: 0x2a0a5e, width: 8, join: 'round' },
  });
  return centred(badge, t);
}

function scatter(): Container {
  const star = new Graphics()
    .star(0, -6, 5, 82, 40)
    .fill(vgrad('#fff27a', '#ff7a00'))
    .stroke({ width: 5, color: 0x7a2e00, join: 'round' });
  const t = label('BONUS', {
    fontSize: 30,
    fill: 0xffffff,
    stroke: { color: 0x7a2e00, width: 6, join: 'round' },
  });
  t.y = 2;
  return centred(star, t);
}

const SYMBOL_ART: Record<SymbolId, () => Container> = {
  ten: () => royal('10', '#7cc8ff', '#1f6fe0'),
  jack: () => royal('J', '#7ff0b8', '#14a85f'),
  queen: () => royal('Q', '#ff9fd2', '#d0307e'),
  king: () => royal('K', '#ffd27a', '#e07a10'),
  ace: () => royal('A', '#ff8a8a', '#c81e1e'),
  bell,
  gem,
  seven,
  wild,
  scatter,
};

/** Small FX textures that share the same atlas (and therefore the same batch) as symbols. */
const FX_ART: AtlasEntry[] = [
  {
    id: 'fx/particle',
    width: 32,
    height: 32,
    draw: () => {
      const g = new Graphics();
      for (let r = 16; r > 0; r -= 2) g.circle(16, 16, r).fill({ color: 0xffffff, alpha: 0.12 });
      return g;
    },
  },
  {
    id: 'fx/coin',
    width: 64,
    height: 64,
    draw: () =>
      new Graphics()
        .circle(32, 32, 29)
        .fill(vgrad('#fff1a8', '#d89a0b'))
        .stroke({ width: 4, color: 0x8a5a00 })
        .circle(32, 32, 18)
        .stroke({ width: 3, color: 0x8a5a00, alpha: 0.6 }),
  },
  {
    id: 'fx/white',
    width: 8,
    height: 8,
    draw: () => new Graphics().rect(0, 0, 8, 8).fill(0xffffff),
  },
];

export function symbolAtlasEntries(): AtlasEntry[] {
  const symbols = (Object.keys(SYMBOL_ART) as SymbolId[]).map<AtlasEntry>((id) => ({
    id: `symbol/${id}`,
    width: W,
    height: H,
    draw: SYMBOL_ART[id],
  }));
  return [...symbols, ...FX_ART];
}
