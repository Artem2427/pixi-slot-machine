/**
 * Small, role-based interfaces (Interface Segregation Principle).
 * A class implements only the capabilities it actually has, so consumers depend on the
 * narrowest contract they need (e.g. the update loop only knows `IUpdatable`).
 */

/** Something that advances every frame. `dt` is elapsed time in milliseconds. */
export interface IUpdatable {
  update(dt: number): void;
}

/** Something that owns resources (listeners, GPU textures, tweens) and must release them. */
export interface IDisposable {
  dispose(): void;
}

/** Something that reacts to viewport changes. */
export interface IResizable {
  resize(viewport: Viewport): void;
}

export type Orientation = 'portrait' | 'landscape';

/** Snapshot of the screen the game is drawn into, in CSS pixels. */
export interface Viewport {
  readonly width: number;
  readonly height: number;
  readonly orientation: Orientation;
  readonly devicePixelRatio: number;
  /** Insets from notches / home indicators (CSS `env(safe-area-inset-*)`). */
  readonly safeArea: Readonly<{ top: number; right: number; bottom: number; left: number }>;
}

/** Function returned by subscriptions; calling it removes the subscription. */
export type Unsubscribe = () => void;
