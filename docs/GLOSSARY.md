# Coding Glossary (A–Z)

Plain-English definitions of every technical term used in this codebase, with links to real examples.

- **API (Application Programming Interface)**: The set of functions or methods one module exposes so other modules can use it (e.g., `AudioManager.playClick()`).
- **ARIA (`aria-label`, `aria-pressed`, `aria-live`)**: HTML attributes that help screen readers and assistive tools understand interactive UI controls ([`index.html`](../index.html)).
- **Arrow Function (`() => {}`)**: Short JavaScript function syntax. Commonly used for callbacks and array helpers like `.map()`.
- **Batching**: Grouping several rapid updates so expensive work (like saving to disk or redrawing the UI) only happens once (`GameState.batch()` in [`GameState.js`](../js/engine/GameState.js), `queueMicrotask` in [`main.js`](../js/main.js)).
- **BFS (Breadth-First Search)**: Graph algorithm that explores neighbors layer-by-layer using a queue (`evaluateNetwork` in [`BotOverrideMinigame.js`](../js/minigames/BotOverrideMinigame.js)).
- **Bitmask**: Packing multiple boolean flags (like North/East/South/West openings) into the binary bits of a single integer (`DIR` in [`BotOverrideMinigame.js`](../js/minigames/BotOverrideMinigame.js)).
- **Callback**: A function passed as an argument into another function to be called later (e.g., `onComplete` in minigames).
- **Canvas (`<canvas>`)**: A pixel drawing surface controlled by JavaScript's 2D context (`ctx`) in [`SceneRenderer.js`](../js/engine/SceneRenderer.js).
- **Closure**: A function that "remembers" variables from the outer scope where it was created (e.g., the cleanup functions returned by [`DeviceDetect.js`](../js/engine/DeviceDetect.js) and minigames).
- **CSS Custom Property (`--var`)**: A reusable CSS variable declared on `:root` and read with `var(--var)` ([`css/style.css`](../css/style.css)).
- **Debouncing**: Waiting until rapid events pause for N milliseconds before running an expensive action (`GameState.save()` waits 80ms).
- **Delta Time (`dt`)**: Elapsed time between two animation frames, used to keep speeds identical on 60Hz and 144Hz monitors ([`SceneManager.js`](../js/engine/SceneManager.js), [`SceneRenderer.js`](../js/engine/SceneRenderer.js)).
- **Dependency Injection**: Passing dependencies (callbacks/managers) into a constructor instead of hardcoding imports everywhere ([`main.js`](../js/main.js)).
- **Destructuring**: Extracting named properties from an object (`const { state, audio } = opts`) or items from an array (`const [a, b] = pair`).
- **Dirty Flag / Dirty Key**: Remembering the last drawn state so you can skip redrawing when nothing changed (`lastInventoryKey` in [`main.js`](../js/main.js), `dirty` in [`VoiceLoungeMinigames.js`](../js/minigames/VoiceLoungeMinigames.js)).
- **DocumentFragment**: An off-screen mini-DOM container used to build many elements before attaching them in one operation (`renderHotspots` in [`SceneManager.js`](../js/engine/SceneManager.js)).
- **DOM (Document Object Model)**: The live tree of HTML elements inside the browser tab that JavaScript reads and modifies.
- **ES Modules (`import` / `export`)**: Standard JavaScript system for splitting code cleanly across multiple `.js` files.
- **Event Bubbling & Delegation**: Events travel upward through parent elements; event delegation puts ONE listener on a parent instead of dozens on child buttons ([`KiichuBot.js`](../js/ui/KiichuBot.js), [`main.js`](../js/main.js)).
- **Fisher-Yates Shuffle**: Unbiased algorithm for shuffling an array in O(n) time ([`RunRandomizer.js`](../js/engine/RunRandomizer.js)).
- **IIFE (Immediately Invoked Function Expression)**: `(function () { ... })()` runs right away to keep its variables private ([`embed.js`](../embed.js)).
- **JSON (`JSON.stringify` / `JSON.parse`)**: Text format for storing/sending objects (`localStorage` saves in [`GameState.js`](../js/engine/GameState.js)).
- **`localStorage`**: Browser key-value storage that persists across page reloads (`kiichan_christmas_crisis_v1`).
- **`Map` & `Set`**: Fast built-in collections (`Map` for key → value pairs; `Set` for unique items with instant `.has()`).
- **Memoization / Caching**: Storing the result of a calculation or resource (like `_hubSkyGrad` or `_completionStatsCache`) so it isn't recomputed every frame.
- **`MutationObserver` & `TreeWalker`**: Browser APIs that detect and traverse DOM changes automatically (`syncEggEmojiMode` in [`main.js`](../js/main.js)).
- **O(1) vs O(n)**: Big-O shorthand for speed—O(1) takes constant time regardless of size (object/Map/Set lookup), while O(n) grows with list length (`array.find`).
- **Optional Chaining (`?.`)**: Safely accesses nested properties or calls optional functions without throwing if `null`/`undefined`.
- **Painter's Algorithm**: Drawing background layers before foreground layers so objects overlap naturally ([`SceneRenderer.js`](../js/engine/SceneRenderer.js)).
- **`postMessage`**: Browser API for sending data safely between a page and an embedded `<iframe>` ([`embed.js`](../embed.js), [`GameState.js`](../js/engine/GameState.js)).
- **Regular Expression (RegExp)**: Pattern matching for strings (`parseBoldSegments` in [`DialogueManager.js`](../js/engine/DialogueManager.js)).
- **`requestAnimationFrame` (RAF)**: Browser API that schedules a callback right before the next screen repaint for smooth animations.
- **Single Source of Truth**: Keeping shared coordinates/config in exactly one place (`getHotspotBounds` in [`RunRandomizer.js`](../js/engine/RunRandomizer.js), `MINIGAME_BY_ID` in [`ModalsManager.js`](../js/ui/ModalsManager.js)).
- **XSS (Cross-Site Scripting)**: Security bug where unescaped user input gets interpreted as HTML/JS; prevented via `escapeHtml()` or `textContent` ([`KiichuBot.js`](../js/ui/KiichuBot.js), [`DialogueManager.js`](../js/engine/DialogueManager.js)).
