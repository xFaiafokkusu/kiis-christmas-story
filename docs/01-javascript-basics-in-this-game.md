# Chapter 1: JavaScript Basics — Explained Using This Game

Every concept below appears directly inside this repository. Whenever you see a file link, click it and inspect the real code around those lines!

---

## 1. Variables: `const` vs `let`

In modern JavaScript, you store values in two ways:
- **`const`** (constant binding): the variable cannot be reassigned to a different value. Use `const` by default!
- **`let`**: use when the value *must* change over time (like a countdown timer or score).

```js
// From js/minigames/AssetLockerMinigame.js
const BASE_TIME = isMobile ? 54 : 42; // Never changes during this minigame
let idx = 0;                          // Increases each time you sort a file
let timeLeft = BASE_TIME;             // Counts down every second
```

> **Note:** `const` prevents *reassignment* (`arr = []`), NOT modifying the inside of an object or array (`arr.push('x')` is still allowed!).

---

## 2. Data Types & Template Literals

JavaScript's everyday building blocks:
- **Strings** (`'Kiichan'`, `"#general"`): text.
- **Template Literals** (backticks `` `...` ``): strings that let you embed expressions with `${...}`.
- **Numbers** (`3`, `0.5`, `523.25`): integers and decimals share one type.
- **Booleans** (`true`, `false`): yes/no switches.
- **`null` / `undefined`**: intentionally empty vs. not yet assigned.

```js
// From js/engine/SceneManager.js
label.textContent = `Time: ${timeLeft}s`;
```

---

## 3. Arrays, Objects, `Set`, and `Map`

You will see four container types everywhere in this codebase:

| Container | Best For | Real Example in This Repo |
| --- | --- | --- |
| **Array** `[a, b, c]` | Ordered lists you loop or index into | `VC1_LABIDABIDABIS` in [`js/main.js`](../js/main.js) |
| **Object** `{ key: val }` | Named properties / dictionaries | `ITEMS['warm_cocoa']` in [`js/data/items.js`](../js/data/items.js) |
| **`Set`** | Unique items with instant `.has()` lookup | `this.arcadeTested = new Set()` in [`js/ui/ModalsManager.js`](../js/ui/ModalsManager.js) |
| **`Map`** | Key → value lookups when keys are dynamic | `MINIGAME_BY_ID` in [`js/ui/ModalsManager.js`](../js/ui/ModalsManager.js) |

**Why `Set` and `Map`?** Checking `array.includes(x)` scans items one by one. Checking `set.has(x)` or `map.get(x)` is **O(1)**—instant even with thousands of entries!

---

## 4. Functions & Arrow Functions

A function is a reusable recipe. Modern JS mostly uses **arrow functions** (`(args) => ...`):

```js
// Full function declaration (js/engine/RunRandomizer.js)
export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Concise arrow function (single expression returns automatically)
const isBandLocked = (idx) => Math.abs(values[idx] - target[idx]) <= TOLERANCE;
```

---

## 5. Destructuring & Default Parameters

Instead of unpacking an options object line-by-line, JS lets you pull out named properties right in the parameter list:

```js
// From js/minigames/AssetLockerMinigame.js
export function renderAssetLockerMinigame(
  container,
  { state, audio, toast, closeModal, refreshScene, onComplete, isMobile = false }
) { ... }
```

Here, `isMobile = false` means: *"if the caller didn't pass `isMobile`, default it to `false`."*

---

## 6. Optional Chaining (`?.`) & Nullish Coalescing (`??`)

Games often check data that might not exist yet:
- **`a?.b`**: if `a` is `null` or `undefined`, stop safely and return `undefined` instead of crashing with `TypeError`.
- **`onComplete?.()`**: call `onComplete` *only if* a function was actually passed!
- **`a ?? fallback`**: use `fallback` only if `a` is `null` or `undefined` (unlike `||`, it keeps `0` and `false` intact!).

```js
// From js/engine/RunRandomizer.js
const exits = state?.run?.layout?.hubExits || DEFAULT_HUB_EXITS;
return { x: HUB_TRAPDOOR_XS[layout.hubTrapdoorSlot] ?? 39, y: 63, width: 14, height: 15 };
```

---

## 7. Array Superpowers: `.map()`, `.filter()`, `.every()`

Instead of writing manual `for` loops for every transformation, this project uses array methods heavily:

- **`.filter()`** — keep only matching items (e.g. `visibleRecipes` in [`ModalsManager.js`](../js/ui/ModalsManager.js)).
- **`.map()`** — transform every item into something new (e.g. turning card objects into HTML cards in [`KiichuBot.js`](../js/ui/KiichuBot.js)).
- **`.every()`** — returns `true` only if *every* item passes (e.g. checking if the player owns all crafting ingredients!).

```js
// From js/ui/ModalsManager.js
const canCraft =
  !this.state.hasItem(r.result) &&
  r.ingredients.every((id) => this.state.hasItem(id));
```

---

## 8. ES Modules (`import` / `export`)

Rather than putting 8,000 lines in one file, each file **exports** what other files need and **imports** what it uses:

```js
// In js/data/items.js
export const ITEMS = { ... };

// In js/main.js
import { ITEMS } from './data/items.js';
```

---

## 9. Classes & `this`

When you want an object that bundles **data + functions that act on that data**, you write a `class` (like `GameState`, `AudioManager`, `SceneManager`, `DialogueManager`, `ModalsManager`):

```js
export class AudioManager {
  constructor() {
    this.muted = false; // `this` refers to this specific AudioManager instance
  }
  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }
}
```

---

## Try It Yourself!

Open the browser DevTools Console (`F12`) while the game is running and try:
1. Run `document.querySelectorAll('.hotspot').length` — how many clickable hotspots are in the current room?
2. Read [`js/data/items.js`](../js/data/items.js) and trace what `CRAFTING_RECIPES.filter(r => r.ingredients.length === 3)` would return.

---

**Next up:** [Chapter 2: Architecture & Data-Driven Design](02-architecture-and-data-driven-design.md) →
