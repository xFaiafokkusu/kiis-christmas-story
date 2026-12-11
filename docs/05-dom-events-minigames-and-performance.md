# Chapter 5: DOM, Events, Minigames & Performance

This chapter covers how JavaScript talks to HTML elements, how minigames avoid memory leaks, how to prevent security bugs, and the neatest algorithms hidden inside this repo.

---

## 1. Event Bubbling & Event Delegation

When you click a `<button>` inside a `<div>`, the click **bubbles up** from the button → parent `<div>` → `<body>` → `window`.

You can use this in two ways:
1. **Stopping Bubbling (`e.stopPropagation()`)**: In [`DialogueManager.js`](../js/engine/DialogueManager.js), clicking a choice button calls `event.stopPropagation()` so the parent `#dialogue-box` doesn't think you clicked to skip dialogue!
2. **Event Delegation**: Instead of attaching 16 separate click listeners to 16 circuit tiles in [`BotOverrideMinigame.js`](../js/minigames/BotOverrideMinigame.js) (or every Bag item in [`main.js`](../js/main.js)), attach **ONE** listener to the parent container and check `event.target.closest('.circuit-cell')`. Less memory, zero re-binding!

---

## 2. `DocumentFragment` & Incremental DOM Updates

Touching the live webpage triggers browser **layout/reflow** work.
- In [`SceneManager.js`](../js/engine/SceneManager.js) (`renderHotspots`), we append every `<button>` into an off-screen `document.createDocumentFragment()`, then swap them into `#hotspots-layer` in one shot with `replaceChildren(frag)`.
- In [`DialogueManager.js`](../js/engine/DialogueManager.js), instead of rebuilding the entire paragraph's `innerHTML` every 18 milliseconds while typing, each tick calls `this.currentTextNode.appendData(char)`. That turns O(N²) HTML reparsing into one tiny character append!

---

## 3. Cleanup Functions (Stopping Memory Leaks!)

Every time you start a `setInterval`, `setTimeout`, `requestAnimationFrame`, or `window.addEventListener`, it keeps running even if the modal closes—unless you clean it up!

Watch how [`ModalsManager.js`](../js/ui/ModalsManager.js) solves this:
1. Every minigame (and `renderKiichuBot`) returns a **cleanup function** `() => { ... }`.
2. `ModalsManager.open()` saves that returned function in `this.cleanupFn`.
3. When `ModalsManager.close()` (or the next `open()`) runs, `this.runCleanup()` cancels all timers, animation frames, and global listeners!

Check [`TaskMinigamesExtra.js`](../js/minigames/TaskMinigamesExtra.js) (`renderUploadOverlays`) and [`TaskMinigamesParty.js`](../js/minigames/TaskMinigamesParty.js) (`renderWhackGremlins`) to see how storing dynamic timeout IDs in a `Set` or array prevents leaks and race conditions.

---

## 4. Security: XSS & Why `escapeHtml` Matters

Whenever user-typed text (like a `!banner` or `!profile` argument in [`KiichuBot.js`](../js/ui/KiichuBot.js)) goes into `.innerHTML`, an attacker could type `<img src=x onerror=alert(1)>` and execute JavaScript!
- Option A: Use `.textContent` or `document.createTextNode()` (what `DialogueManager.js` does).
- Option B: Escape `& < > " '` through `escapeHtml(str)` before interpolating into `.innerHTML` (what `KiichuBot.js` and `ModalsManager.openImageModal` do).

---

## 5. Cool Algorithms & Browser APIs Inside the Minigames

| Technique | Where to Study It | How It Works |
| --- | --- | --- |
| **Bitmasks (`\|`, `&`)** | [`BotOverrideMinigame.js`](../js/minigames/BotOverrideMinigame.js) | Stores North/East/South/West pipe openings as bits `1, 2, 4, 8` inside a single number. |
| **Breadth-First Search (BFS)** | [`BotOverrideMinigame.js`](../js/minigames/BotOverrideMinigame.js) | Uses a `queue` + `visited` `Set` to trace live electricity from `[0,0]` to `[3,3]`. |
| **7-Bag RNG + Wall Kicks** | [`VoiceLoungeMinigames.js`](../js/minigames/VoiceLoungeMinigames.js) | Shuffles all 7 tetrominoes per bag and tests kick offsets `[kx, ky]` when rotating near walls. |
| **Lissajous Math** | [`TaskMinigamesParty.js`](../js/minigames/TaskMinigamesParty.js) | `cos(angle)` and `sin(angle * 1.3)` move the camera target in smooth figure-8 loops. |
| **`MutationObserver` + `TreeWalker`** | [`main.js`](../js/main.js) (`syncEggEmojiMode`) | Watches live DOM edits so activating Egg Mode turns every new emoji into `🥚`. |
| **Sandbox Adapter Proxy** | [`ModalsManager.js`](../js/ui/ModalsManager.js) (`createPracticeState`) | Fakes `GameState` with no-op mutators so all 22 minigames run safely in Backrooms Arcade. |

---

## 6. Real Optimizations Made in This Codebase (Study Guide)

Compare how the codebase handles performance cleanly:
1. **Self-chaining song timer** (`playVc1ChristmasPlaylist` in [`main.js`](../js/main.js)): schedules 1 note at a time instead of queuing 100+ simultaneous `setTimeout`s.
2. **Cached completion stats** (`getCompletionStats` in [`GameState.js`](../js/engine/GameState.js)): avoids re-filtering arrays 30 times per second during Canvas rendering.
3. **No-op flag guards & `batch()`** in [`GameState.js`](../js/engine/GameState.js): prevents unchanged writes from triggering redundant UI redraws.
4. **Hoisted constants & unified registry** (`MINIGAME_BY_ID` in [`ModalsManager.js`](../js/ui/ModalsManager.js)): eliminates duplicated metadata and 22-branch `switch` boilerplate.

---

**Next up:** [Chapter 6: CSS & Responsive Mobile Design](06-css-and-responsive-design.md) →
