# pixi-slot-machine

Browser slot game demo (5 reels × 3 rows) built as a portfolio project for an iGaming
front-end role (Vue + PixiJS + TypeScript). Every feature below maps to a job requirement —
keep that mapping visible in code and README.

## Stack

- **PixiJS v8** — game rendering (WebGL renderer)
- **Vue 3 + Pinia** — DOM UI overlay (HUD, settings, paytable modal)
- **GSAP** — all tweens and timelines
- **TypeScript** (strict), **Vite**, **npm workspaces**
- **Spine** via `@esotericsoftware/spine-pixi-v8` — animated big-win / symbol animation
- **Vitest** (unit), ESLint + Prettier, Husky + lint-staged
- **CI**: GitHub Actions (lint → test → build → deploy to GitHub Pages) + equivalent `.gitlab-ci.yml`

## Monorepo layout (npm workspaces)

```
packages/
  engine/          # reusable "core library" — no game-specific code
    src/
      core/        # EventBus, StateMachine, ObjectPool, Ticker utils, ServiceLocator/DI
      assets/      # AssetLoader (progress, bundles, atlases)
      layout/      # canvas layout system: anchors, safe areas, portrait/landscape
      audio/       # SoundManager on Web Audio API
      platform/    # HTML5 APIs: visibility, fullscreen, storage, vibration, device info
      render/      # custom GLSL filter(s), draw-call/FPS debug stats
  slot-game/       # the game, depends on @pixi-slot/engine
    src/
      game/        # model: ReelModel, PaylineEvaluator, PayTable, GameConfig (pure TS)
      view/        # Pixi: ReelView, SymbolView, WinLineView, BigWinSpine
      services/    # SpinService (mock server, seeded RNG)
      states/      # one class per game state
      config/      # symbols, paylines, paytable (data only)
      ui/          # Vue 3 app: Hud.vue, BetSelector.vue, Settings.vue, Paytable.vue, Pinia store
      main.ts
    tests/
```

## Architecture rules

- Strict separation: **model** (pure TS, no Pixi/Vue imports) ↔ **Pixi view** ↔ **Vue UI**.
- Pixi game and Vue UI talk **only through a typed EventBus** (Vue never touches Pixi objects).
- Game flow = **finite state machine** (State pattern): `Loading → Idle → Spinning → Stopping →
ShowWin → (BigWin) → Idle`. Invalid transitions throw.
- Spin result comes from async mock `SpinService`; reels must stop exactly on the returned matrix.
- Paylines and paytable are config data, evaluator is data-driven.
- `engine` must not import from `slot-game` (dependency inversion — game depends on engine abstractions).

## Design patterns to use explicitly (name them in code comments and README)

State (game states), Observer (EventBus), Object Pool (symbols), Factory (SymbolFactory),
Strategy (win evaluation / spin stop strategies: normal vs turbo), Command (UI actions → game),
Facade (Engine bootstrap API), Dependency Injection (constructor injection, no singletons except ServiceLocator root).

## SOLID

- SRP: small classes, one reason to change.
- OCP: new symbols/paylines/features via config or new Strategy, no edits to evaluator.
- LSP/ISP: small interfaces (`IUpdatable`, `IDisposable`, `IResizable`).
- DIP: depend on interfaces (`ISpinService`, `ISoundManager`), inject implementations.

## HTML5 APIs to use (in engine/platform & audio)

requestAnimationFrame (via Pixi ticker), Web Audio API, Page Visibility API (pause + mute on tab
hide), Fullscreen API, localStorage (settings, balance), Pointer Events, Vibration API on win
(mobile), `matchMedia`/`resize`/`orientationchange`, `devicePixelRatio` handling.

## WebGL / rendering

- One spritesheet atlas → minimal draw calls; show draw calls + FPS in a dev debug panel.
- At least one **custom GLSL filter** (e.g. glow/shine on winning symbols or motion blur on reels).
- Masks only where needed; explain batching decisions in README.
- Proper `destroy()`/cleanup — no leaks on restart.

## Animations

GSAP timelines for spin (accelerate, loop, staggered stop with back.out bounce), win line
presentation, win counter roll-up, big win sequence combined with Spine.

## Code style & git

- `strict: true`, no `any`, explicit return types on public methods.
- Each step must pass `npm run lint`, `npm run test`, `npm run build` before commit.
- Small commits, Conventional Commits (`feat:`, `refactor:`, `test:`, `ci:`, `docs:`).
- Feature branches + PRs to `main` (CI runs on PR).

## Commands

- `npm run dev` · `npm run build` · `npm run test` · `npm run lint`

## Working agreement

- Propose a plan before large changes.
- After each phase, explain key design decisions and alternatives — the author must be able to
  defend every decision in a technical interview.
