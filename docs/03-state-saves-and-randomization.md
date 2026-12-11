# Chapter 3: State, Saves & Procedural Randomization

How does a replayable time-loop mystery remember your unlocked endings across loops, save to the browser without lagging, and scramble rooms every run without breaking clickable buttons? Let's study [`GameState.js`](../js/engine/GameState.js) and [`RunRandomizer.js`](../js/engine/RunRandomizer.js).

---

## 1. Run State vs. Meta State

In [`GameState.js`](../js/engine/GameState.js), everything lives in two separate objects:

- **`this.run`** (resets on every Timeline Loop):
  - `currentScene`, `visitedScenes`, `inventory`, `selectedItem`, `legs` (3 strikes), `stardust`, `foxTrust`, `flags`, `layout`.
- **`this.meta`** (persists forever across loops until `!reset` or 0/3 Legs ban):
  - `loopCount`, `endingsUnlocked`, `knownCodes`, `knownRecipes`, `carryoverItems`, `discoveredCards`, `secretsFound`, `inspectedObjects`, `backroomsUnlocked`, `muted`.

When `triggerTimelineReset(endingId)` runs:
1. It saves your unlocked ending, codes, and carryover relics into `this.meta`.
2. It increments `this.meta.loopCount += 1`.
3. It replaces `this.run` with `this.createFreshRun()`, then drops `this.meta.carryoverItems` into the new run's bag!

---

## 2. Saving with `localStorage` & Debouncing

`window.localStorage` only stores **strings** (key → value). So `GameState.saveNow()` turns our two state objects into a JSON string with `JSON.stringify({ run: this.run, meta: this.meta })`, and `load()` parses it back with `JSON.parse(raw)`.

### Why `save()` is Debounced (80ms)
Writing to disk on every single flag flip can stall the browser if 5 flags change at once. `save()` waits 80ms using `setTimeout`:

```js
save() {
  if (this._saveTimer !== null) return; // Already scheduled!
  this._saveTimer = window.setTimeout(() => {
    this._saveTimer = null;
    this.saveNow();
  }, 80);
}
```

We also have `batch(fn)` in `GameState.js`, which groups multi-step updates (like completing a station task) so `onChange()` and `save()` fire **once** at the end instead of 5 times in a row.

### Defensive Schema Migration
What if a player saved their game *before* a new update added `knownRecipes` or `carryoverItems`?
`load()` merges the old save onto a fresh template using the **object spread operator**:

```js
this.meta = {
  ...this.createFreshMeta(), // Guarantees every new field has a safe default
  ...parsed.meta,            // Overwrites with the player's saved values
};
```

It also runs `healStarterSoftlock()` to recover any save where all 3 `#general` caches were marked searched without giving the starter items.

---

## 3. Fair Randomization: Fisher-Yates Shuffle

In [`RunRandomizer.js`](../js/engine/RunRandomizer.js), `shuffle(arr)` uses the **Fisher-Yates algorithm**:

```js
export function shuffle(arr) {
  const copy = [...arr]; // Copy first so we never mutate the caller's array!
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]]; // Swap in one line
  }
  return copy;
}
```

> **Why not `arr.sort(() => Math.random() - 0.5)`?** That common shortcut is mathematically biased! Fisher-Yates gives every permutation an exact equal probability in **O(n)** time.

---

## 4. Single Source of Truth (`getHotspotBounds`)

In `#memes-and-archive`, `#voice-lounge`, `#stream-studio`, and `#mod-sanctuary`, the 3 columns are shuffled every run (`roomSlotOrder`). If `SceneRenderer.js` computed positions one way and `SceneManager.js` computed clickable boxes another way, players would click empty air!

Instead, **both** files call `getHotspotBounds(sceneId, hotspot, state)` in `RunRandomizer.js`—the **Single Source of Truth** for every randomized prop's `(x, y, width, height)` percentages.

---

**Next up:** [Chapter 4: Canvas, Animation & Web Audio](04-canvas-animation-and-game-loops.md) →
