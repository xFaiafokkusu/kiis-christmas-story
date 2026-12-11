# Chapter 4: Canvas, Animation & Web Audio

This game has **zero image sprites for rooms** and **zero `.mp3` files for sound effects**. Every snowy street, character, laser sweep, chime, and Christmas carol is drawn and synthesized mathematically in real time!

---

## 1. The HTML5 `<canvas>` & Coordinate System

In [`index.html`](../index.html), we have `<canvas id="scene-canvas" width="960" height="540">`.
On a 2D canvas:
- `(0, 0)` is the **top-left corner**.
- `x` increases to the **right** (0 → 960).
- `y` increases **downward** (0 → 540).

[`SceneRenderer.js`](../js/engine/SceneRenderer.js) draws scenes using the **Painter's Algorithm**: paint the sky first, then distant walls, then tables/characters, then falling snow on top—just like oil painting back-to-front.

---

## 2. Saving State & Clipping (`ctx.save()` / `ctx.restore()`)

Canvas settings like `ctx.fillStyle`, `ctx.lineWidth`, and `ctx.translate()` are **sticky**—they stay active until changed! To keep one prop from messing up the next prop, wrap transforms or clips in `save()` and `restore()`:

```js
// From drawKiichanSprite() in js/engine/SceneRenderer.js
ctx.save();
ctx.beginPath();
ctx.roundRect(cx - 24, cy - 18, 48, 66, 10);
ctx.clip(); // Everything drawn next stays strictly inside Kiichan's torso shape!
// ... draw dress, collar, gold trim, skirt ...
ctx.restore(); // Removes the clipping mask for everything drawn afterward
```

---

## 3. `requestAnimationFrame` & Delta Time (`dt`)

Never use `setInterval` to animate smooth motion! Browsers give us **`window.requestAnimationFrame(tick)`**, which runs synchronized with the monitor's refresh rate and automatically pauses in background tabs.

In [`SceneManager.js`](../js/engine/SceneManager.js), `startLoop()` throttles drawing to ~30 FPS and computes **`dt`** (Delta Time—seconds elapsed since the previous frame):

```js
const dt = this.lastDrawTime > 0 ? (time - this.lastDrawTime) / 1000 : 1 / 30;
```

Why does `dt` matter? Look at `drawSnow()` in [`SceneRenderer.js`](../js/engine/SceneRenderer.js) or `renderTetrioSprint()` in [`VoiceLoungeMinigames.js`](../js/minigames/VoiceLoungeMinigames.js):
- Without `dt`, a 144Hz gaming monitor runs animations more than twice as fast as a 60Hz laptop!
- Multiplying velocity by `dt` guarantees snowflakes and Tetris blocks fall at the exact same speed on every computer.
- Clamping `dt` (e.g., `Math.min(0.05, dt)`) prevents objects from teleporting across the screen if your laptop lags for half a second.

---

## 4. Canvas Optimization Tricks Used Here

1. **Path Batching**: Instead of 44 separate `beginPath() + fill()` calls for 44 snowflakes, `drawSnow()` calls `beginPath()` **once**, adds all 44 circles with `moveTo` + `arc`, and calls `fill()` **once**.
2. **Resource Caching**: Creating `createLinearGradient()` / `createRadialGradient()` allocates GPU objects. `SceneRenderer` caches `_hubSkyGrad`, `_studioBgGrad`, `_kiiHairGrad`, `_kiiTailGrad`, and `_faacAuraGrad` on `this` so they are only created once!
3. **Dirty-Flag Redraws**: In [`VoiceLoungeMinigames.js`](../js/minigames/VoiceLoungeMinigames.js), `renderTetrioSprint` only repaints the Tetris board when `dirty === true`.

---

## 5. Synthesizing Sound with Web Audio API (`AudioManager.js`)

[`AudioManager.js`](../js/engine/AudioManager.js) builds tiny audio circuits on demand:

```text
[OscillatorNode (sine / triangle / square / sawtooth)]
         │
         ▼
[GainNode (volume envelope: quick attack -> exponential fade)]
         │
         ▼
[masterGain (instant mute switch)] ──▶ [ctx.destination (speakers)]
```

Key lessons inside [`AudioManager.js`](../js/engine/AudioManager.js):
- **Autoplay Policy**: Browsers block sound until the player clicks or presses a key (`this.ctx.resume()`).
- **Envelopes**: Starting/stopping a sound abruptly makes an ugly *pop*. Ramping gain smoothly (`linearRampToValueAtTime` → `exponentialRampToValueAtTime`) makes notes sound like bells or chiptunes.
- **Disconnecting Nodes**: Setting `osc.onended = () => { osc.disconnect(); gain.disconnect(); }` lets the browser clean up finished sounds.

---

**Next up:** [Chapter 5: DOM, Events, Minigames & Performance](05-dom-events-minigames-and-performance.md) →
