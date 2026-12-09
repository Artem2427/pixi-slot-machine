import { Container, Rectangle, Texture, type Renderer } from 'pixi.js';

export interface AtlasEntry {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  /** Builds the display tree to bake. It is destroyed after baking. */
  readonly draw: () => Container;
}

export interface BakedAtlas {
  readonly texture: Texture;
  readonly frames: ReadonlyMap<string, Texture>;
  get(id: string): Texture;
  destroy(): void;
}

/**
 * Bakes vector art (Graphics/Text) into **one** GPU texture with sub-texture frames — a
 * runtime-generated spritesheet.
 *
 * Why: every sprite that samples the same base texture can be drawn in a single batched draw call.
 * Fifteen-plus symbols from fifteen separate textures could break batches; from one atlas they do
 * not. In production art would come from a TexturePacker atlas loaded by `IAssetLoader` — the
 * batching story is identical, this baker just lets the demo ship without binary art.
 *
 * Packing is a simple shelf packer (rows of entries), plenty for a few dozen frames.
 */
export function bakeAtlas(
  renderer: Renderer,
  entries: readonly AtlasEntry[],
  options: { maxWidth?: number; padding?: number; resolution?: number } = {},
): BakedAtlas {
  const maxWidth = options.maxWidth ?? 2048;
  const pad = options.padding ?? 4;
  const root = new Container();
  const rects = new Map<string, Rectangle>();

  let x = pad;
  let y = pad;
  let shelf = 0;
  for (const entry of entries) {
    if (x + entry.width + pad > maxWidth) {
      x = pad;
      y += shelf + pad;
      shelf = 0;
    }
    const art = entry.draw();
    art.position.set(x, y);
    root.addChild(art);
    rects.set(entry.id, new Rectangle(x, y, entry.width, entry.height));
    x += entry.width + pad;
    shelf = Math.max(shelf, entry.height);
  }
  const height = y + shelf + pad;

  const texture = renderer.generateTexture({
    target: root,
    frame: new Rectangle(0, 0, maxWidth, height),
    resolution: options.resolution ?? 1,
    antialias: true,
  });
  root.destroy({ children: true });

  const frames = new Map<string, Texture>();
  for (const [id, frame] of rects) frames.set(id, new Texture({ source: texture.source, frame }));

  return {
    texture,
    frames,
    get(id: string): Texture {
      const t = frames.get(id);
      if (!t) throw new Error(`Atlas frame not found: ${id}`);
      return t;
    },
    destroy(): void {
      frames.forEach((t) => t.destroy(false));
      texture.destroy(true);
    },
  };
}
