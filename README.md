# Lucky Gems — PixiJS + Vue slot machine

A 5×3, 20-line browser slot game built as a portfolio project for an iGaming front-end role.
**PixiJS v8** renders the game in WebGL, **Vue 3 + Pinia** renders the DOM HUD, and **GSAP** drives
every animation. The code is strict TypeScript in an npm-workspaces monorepo: a reusable `engine`
package and the `slot-game` that depends on it.

**Live demo:** <https://artem2427.github.io/pixi-slot-machine/> · add **`?debug`** to the URL for
the dev panel (FPS, draw calls, pool stats, forced outcomes, full-restart leak check).

```bash
npm install
npm run dev      # http://localhost:5173
npm run test     # Vitest (engine + game projects)
npm run lint     # ESLint + Prettier
npm run build    # vue-tsc/tsc typecheck + Vite production build
```

---

## Requirement → where it lives

| Job requirement             | Implementation                                                                                                                                                                                                       |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **PixiJS / WebGL**          | Reels, symbols, win lines, big win: [`slot-game/src/view`](packages/slot-game/src/view). Runtime-baked single-texture atlas: [`TextureAtlasBaker`](packages/engine/src/render/TextureAtlasBaker.ts)                  |
| **Custom shaders (GLSL)**   | [`ShineFilter`](packages/engine/src/render/filters/ShineFilter.ts) (glow + sweeping shine on winning symbols), [`MotionBlurFilter`](packages/engine/src/render/filters/MotionBlurFilter.ts) (speed-driven reel blur) |
| **Vue 3 + Pinia**           | HUD, bet selector, settings, paytable, loading, toast, debug panel: [`slot-game/src/ui`](packages/slot-game/src/ui)                                                                                                  |
| **TypeScript**              | `strict`, `noUncheckedIndexedAccess`, no `any`, explicit return types on public APIs (enforced by ESLint)                                                                                                            |
| **GSAP animation**          | Spin timelines (anticipation → accelerate → velocity-matched `back.out` landing, staggered stops, slam stop), win-line cycling, counter roll-ups, big-win sequence                                                   |
| **Spine**                   | [`BigWinSpine`](packages/slot-game/src/view/BigWinSpine.ts) via `@esotericsoftware/spine-pixi-v8`, in its own chunk with a fallback when unavailable                                                                 |
| **HTML5 APIs**              | [`engine/src/platform`](packages/engine/src/platform), [`audio`](packages/engine/src/audio), [`layout`](packages/engine/src/layout) — see [table below](#html5-apis)                                                 |
| **Design patterns / SOLID** | See [Patterns](#design-patterns) and [SOLID](#solid)                                                                                                                                                                 |
| **Reusable core library**   | [`packages/engine`](packages/engine) has no game code; an ESLint rule forbids it from importing `slot-game`                                                                                                          |
| **Testing**                 | 78 Vitest tests: evaluator and paytable, RTP simulation, reel landing math, state flow, UI store ↔ bus bridge, engine primitives, shader-precision regression                                                        |
| **CI/CD, Git**              | [GitHub Actions](.github/workflows/ci.yml) (lint → test → build → Pages) + equivalent [`.gitlab-ci.yml`](.gitlab-ci.yml); Husky + lint-staged pre-commit; Conventional Commits; feature branch per phase             |
| **Performance**             | Object pooling, one atlas, one mask, filters only while visible, DPR cap, quality tiering, background-tab pause, lazy Spine assets                                                                                   |

---

## Architecture

```mermaid
flowchart LR
  subgraph UI["Vue 3 + Pinia (DOM)"]
    Store[Pinia store]
    Hud[Hud / Paytable / Settings]
  end
  subgraph Game["slot-game (Pixi)"]
    Ctrl[GameController + Commands]
    FSM[StateMachine + State classes]
    View[ReelSetView / WinPresenter / BigWinView]
    Model[Pure TS model: evaluator, session]
    Server[ISpinService → MockSpinService]
  end
  subgraph Engine["@pixi-slot/engine"]
    Core[EventBus · StateMachine · ObjectPool · ServiceLocator · UpdateLoop]
    Platform[Layout · Audio · Storage · Visibility · Fullscreen · Vibration]
    Render[Atlas baker · GLSL filters · RenderStats]
  end
  Hud <--> Store
  Store -- "intent:* events" --> Bus((typed EventBus))
  Bus -- "state / balance / win events" --> Store
  Bus --> Ctrl --> FSM --> View
  FSM --> Server --> Model
  Game -. depends on .-> Engine
```

Three layers that never cross-import:

1. **Model** (`game/`, `config/`). Pure TypeScript. ESLint blocks `pixi.js`, `vue`, `gsap` and
   view imports here, so all game math runs in Node tests.
2. **Pixi view** (`view/`, `states/`). Rendering and timing.
3. **Vue UI** (`ui/`). Talks to the game **only** through `EventBus<GameEvents>`
   ([`events.ts`](packages/slot-game/src/events.ts)). The UI emits `intent:*` events. The game
   publishes facts (`state:changed`, `balance:changed`, `win:changed`, …). Even the paytable symbol
   images reach Vue as data-URL strings exported from the atlas, never as Pixi objects.

### Game flow (State pattern)

```mermaid
stateDiagram-v2
  [*] --> Loading
  Loading --> Idle
  Idle --> Spinning: intent:spin
  Spinning --> Stopping: server result (or error)
  Stopping --> ShowWin: totalWin > 0
  Stopping --> Idle: no win
  ShowWin --> BigWin: tier ≥ big
  ShowWin --> Idle
  BigWin --> Idle
```

The transition table lives in
[`GameState.ts`](packages/slot-game/src/states/GameState.ts). Any other transition throws
`InvalidTransitionError`. Each state is one class. Async work in a state is guarded by an
**epoch token**: a promise that resolves after the state has been left can't drive the machine (no
"ghost transitions").

**What "spin" means depends on the state.** In Idle it starts a round. In Spinning it slam-stops
(skips the minimum spin time). In Stopping it fast-forwards the landing. In ShowWin and BigWin it
skips the presentation.

### Landing exactly on the server result

[`ReelScroller`](packages/slot-game/src/view/spin/ReelScroller.ts) treats a reel as an endless
tape. When the result arrives, `planStop` reserves the next N steps: the result column is fed in
bottom-first, followed by one hidden filler symbol. It returns the integer distance at which the
window shows exactly that column. Overshoot from the `back.out` bounce is clamped so it can't pull
in an extra symbol. This logic has no Pixi dependency and is unit-tested from fractional start
positions. The stop tween's duration is derived from the current speed
(`back.out(s)` starts with slope `s + 3`), so there's no visible jump in velocity when the reel
switches from spinning to stopping.

---

## Design patterns

| Pattern                  | Where                                                                                                                                                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **State**                | One class per game state, [`states/`](packages/slot-game/src/states) on top of the generic [`StateMachine`](packages/engine/src/core/StateMachine.ts)                                                                        |
| **Observer**             | Typed [`EventBus`](packages/engine/src/core/EventBus.ts): the Pixi ↔ Vue boundary                                                                                                                                            |
| **Object Pool**          | [`ObjectPool`](packages/engine/src/core/ObjectPool.ts) for reel symbols (recycled on every reel shift) and big-win coins                                                                                                     |
| **Factory**              | [`SymbolFactory`](packages/slot-game/src/view/SymbolFactory.ts): symbol id → pooled `SymbolView` with the right atlas frame                                                                                                  |
| **Strategy**             | Win evaluation ([`LineWinStrategy`, `ScatterWinStrategy`](packages/slot-game/src/game/WinStrategies.ts)) and reel motion ([`NormalSpinStrategy`, `TurboSpinStrategy`](packages/slot-game/src/view/spin/ReelSpinStrategy.ts)) |
| **Command**              | [`commands.ts`](packages/slot-game/src/commands/commands.ts): `SpinCommand`, `SetBetCommand`, … with `canExecute()` guards, run by `CommandDispatcher`                                                                       |
| **Facade**               | [`Engine.create()`](packages/engine/src/Engine.ts): Pixi init, DPR, resize, visibility pause, audio, storage, fullscreen behind one call                                                                                     |
| **Dependency Injection** | Constructor injection everywhere; [`ServiceLocator`](packages/engine/src/core/ServiceLocator.ts) is used **only** in the composition root ([`bootstrap.ts`](packages/slot-game/src/bootstrap.ts))                            |
| **Adapter**              | [`PixiTickSource`](packages/engine/src/render/PixiTickSource.ts) (Pixi `Ticker` → engine `ITickSource`), `StorageBalanceStore`                                                                                               |
| **Null Object**          | `SilentSoundManager` when Web Audio is unavailable, and in tests                                                                                                                                                             |

## SOLID

- **SRP.** `WinPresenter` knows _how_ to highlight. `ShowWinState` knows _when_. `ReelScroller`
  does the math. `ReelView` draws it.
- **OCP.** A new mechanic (ways-to-win, cluster pays) is a new `IWinStrategy`, and new
  symbols or paylines are config rows. The evaluator stays unchanged. Turbo mode is a separate
  strategy class, not an `if` inside the reel code.
- **LSP / ISP.** Small role interfaces: `IUpdatable`, `IDisposable`, `IResizable`, `ISkippable`.
  Each state declares only the dependencies it uses (`SpinningDeps`, `StoppingDeps`, …), and tests
  pass narrow fakes.
- **DIP.** States depend on `ISpinService`, `ISoundManager` and `IAssetLoader`. The real server
  client, Howler or a different loader can be swapped in at the composition root. `engine` never
  imports the game (enforced by lint).

---

## HTML5 APIs

| API                                             | Use                                                                                                                                                                                                                                           |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `requestAnimationFrame`                         | Through Pixi's `Ticker` → `UpdateLoop` (dt clamped after tab switches)                                                                                                                                                                        |
| **Web Audio API**                               | [`SoundManager`](packages/engine/src/audio/SoundManager.ts): channel gains, click-free mute ramps, autoplay unlock. All SFX are **synthesized** ([`SynthSound`](packages/engine/src/audio/SynthSound.ts)), so the game ships zero audio files |
| **Page Visibility API**                         | Hidden tab → stop ticker, pause loop, `AudioContext.suspend()`                                                                                                                                                                                |
| **Fullscreen API**                              | Settings toggle; hidden where unsupported (iPhone Safari)                                                                                                                                                                                     |
| **localStorage**                                | Settings, bet, demo-wallet balance. Fail-safe wrapper for private mode, full quota and corrupted JSON                                                                                                                                         |
| **Pointer Events**                              | `touch-action: none` canvas; tap reels to skip                                                                                                                                                                                                |
| **Vibration API**                               | Haptic pulse on wins (Android), toggle in settings                                                                                                                                                                                            |
| `matchMedia` / `resize` / `orientationchange`   | [`LayoutManager`](packages/engine/src/layout/LayoutManager.ts) + portrait/landscape HUD via CSS media queries                                                                                                                                 |
| `devicePixelRatio`                              | Render resolution = DPR capped at 2 (1.5 on low-end): ~2.25× fewer pixels than 3× DPR for no visible loss                                                                                                                                     |
| CSS `env(safe-area-inset-*)`                    | Probed in JS for the Pixi layout, used directly in the HUD CSS                                                                                                                                                                                |
| `prefers-reduced-motion`, `hardwareConcurrency` | Quality tiering: GLSL filters disabled                                                                                                                                                                                                        |

---

## Rendering & batching decisions

Measured with the debug panel (`?debug`), 1200×830 viewport:

| Scene                     | Draw calls | Why                                                                      |
| ------------------------- | ---------: | ------------------------------------------------------------------------ |
| Idle                      |      **6** | All 15 symbols share the atlas, so they batch; the rest is graphics/text |
| Spinning (motion blur on) |        ~15 | One filter pass per moving reel; filters detach when reels are slow      |
| Big win                   |        ~25 | Shine filter on winning symbols + Spine + text + coin shower             |

- **One atlas.** All 10 symbols and the FX textures (coin, particle) are baked at startup into a
  single GPU texture with sub-frames ([`bakeAtlas`](packages/engine/src/render/TextureAtlasBaker.ts)).
  Sprites that share a base texture batch into one draw call. With real art this would be a
  TexturePacker atlas loaded by `IAssetLoader`, and the batching story is the same.
- **One mask.** Each mask is a stencil/scissor push and pop that breaks the batch. The reels sit edge
  to edge, so one rectangle clips all five.
- **Filters are temporary.** A filter forces an off-screen render pass. Motion blur is attached
  only while a reel is moving fast. The shine filter only exists on winning symbols, and one
  instance is shared by all of them (one shader program, one set of uniforms).
- **Pooling.** 40 `SymbolView`s are created up front and recycled forever (`created` stays at 40 in
  the debug panel however many spins you play). That means no garbage-collection spikes mid-spin.
- **GLSL detail worth knowing.** A uniform declared in both shader stages must have the same
  precision. The vertex stage defaults to `highp`, the fragment stage doesn't. The mismatch compiles
  fine and only fails at **link** time, and the reels just go blank. Shared uniforms are declared
  `highp` explicitly, and a test guards it.
- **Cleanup.** Every class with resources implements `IDisposable`. `ServiceLocator` disposes in
  reverse creation order. The debug panel's _restart game_ tears everything down and rebuilds it:
  one canvas, zero listeners left on the old bus, bundles unloaded, and Spine still renders
  afterwards.

### Spine and the renderer

Pixi registers render pipes (Spine's included) when the renderer is created, so importing the
Spine runtime afterwards leaves Spine objects un-renderable. The runtime therefore downloads as
its own chunk in parallel with boot and is awaited through `EngineOptions.beforeInit`. The
skeleton and atlas still stream in lazily once the game is playable. If they can't load, the big
win plays without the character.

> **Licensing.** The character is Esoteric Software's official _spineboy_ sample, loaded at
> runtime from Esoteric's CDN and **not** redistributed in this repo. Production use of the Spine
> Runtimes requires a Spine license. Replace the URLs in
> [`spineManifest.ts`](packages/slot-game/src/view/spineManifest.ts) with your own export.

---

## Game math

- Money is stored as **integer minor units** (cents), so there are no floating-point balances.
- 20 paylines, left-to-right line wins with wild substitution (the evaluator pays the better of
  "wilds as wilds" and "wilds as the first real symbol"). Scatter pays anywhere.
- The mock server ([`MockSpinService`](packages/slot-game/src/services/MockSpinService.ts)) behaves
  like a real game server (RGS): it owns the seeded RNG, picks reel stops, evaluates wins and
  returns the authoritative balance. The client only animates the result.
- A test simulates 50,000 spins and asserts **RTP ≈ 96%** (0.90–1.02).
- Balance UX: the bet is deducted from the _displayed_ balance when the spin starts, and the win
  is credited only after it has been presented.

---

## Testing

```
packages/engine/tests     EventBus, StateMachine, ObjectPool, ServiceLocator, UpdateLoop,
                          Command/DisposableBag, layout math, storage/visibility/vibration,
                          DPR policy, shader precision regression
packages/slot-game/tests  WinEvaluator (lines, wilds, scatters, tiers), config integrity + RTP,
                          ReelModel/RNG, MockSpinService, ReelScroller landing, state flow with
                          fakes (incl. server error path), UI store ↔ EventBus bridge,
                          debug outcomes produce advertised tiers
```

---

## Trade-offs & next steps

- **Runtime-baked art vs. a build-time spritesheet.** Baking at runtime keeps the repo free of
  binary art and avoids font problems on headless Linux CI. A production pipeline would use
  TexturePacker and `IAssetLoader` bundles.
- **Event bus vs. a shared Pinia store as the bridge.** A shared store would couple the game to
  Vue. With the bus, the HUD could be rewritten in React and the game wouldn't change.
- **Hand-written GLSL vs. `pixi-filters`.** The library would have been faster to ship, but the
  point here was to show shader work.
- **Next.** Real backend client behind `ISpinService` (WebSocket + reconnect/resume of an
  interrupted round), autoplay with loss/win limits (a compliance requirement in most
  jurisdictions), scatter-anticipation strategy, i18n of the HUD, Playwright e2e smoke test in CI.

## Project layout

```
packages/
  engine/            reusable core: core/ assets/ layout/ audio/ platform/ render/ Engine.ts
  slot-game/
    src/
      config/        symbols, paylines, paytable, reel strips, game config (data only)
      game/          pure TS model: evaluator, strategies, session, RNG, money
      services/      ISpinService + MockSpinService
      states/        one class per game state
      commands/      GameController + Command objects + intent binding
      view/          Pixi views, spin strategies, art, Spine
      ui/            Vue 3 app + Pinia store
      bootstrap.ts   composition root
    tests/
```
