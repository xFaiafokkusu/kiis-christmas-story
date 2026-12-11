# Chapter 2: Architecture & Data-Driven Design

One of the cleanest habits in game development is **separating Data from Logic**:
- **Data** (`js/data/`) describes *what exists* (items, rooms, dialogues, carols).
- **Engine & UI** (`js/engine/`, `js/ui/`) describe *how the game runs* (rendering, saving, typing text, opening modals).

Because they are separated, you can add 20 new items or a brand-new conversation without changing a single line of engine code!

---

## 1. How the Modules Connect

```mermaid
flowchart TD
    HTML["index.html + css/style.css"] --> MAIN["js/main.js (Orchestrator)"]
    MAIN --> GS["GameState (Save & Flags)"]
    MAIN --> AM["AudioManager (Web Audio)"]
    MAIN --> DM["DialogueManager (Text & Popups)"]
    MAIN --> SM["SceneManager (Hotspots & Loop)"]
    MAIN --> MM["ModalsManager (Modals & 22 Games)"]
    SM --> SR["SceneRenderer (960x540 Canvas)"]
    SM --> RR["RunRandomizer (Layouts & Bounds)"]
    GS --> RR
    DATA["js/data/ (items, scenes, dialogues, songs)"] --> MAIN
    DATA --> DM
    DATA --> MM
```

Notice there are **no circular dependencies**: `data/` never imports `main.js` or `SceneManager.js`.

---

## 2. Dependency Injection (Passing Callbacks Instead of Tangling Imports)

Look at how [`js/main.js`](../js/main.js) creates `DialogueManager`:

```js
dialogueManager = new DialogueManager({
  state,
  audio,
  dialogues: DIALOGUES,
  items: ITEMS,
  elements: { box: els.dialogueBox, ... },
  onGotoScene: (sceneId) => sceneManager.loadScene(sceneId),
  onOpenMinigame: (id) => modalsManager.openMinigame(id),
  onOpenShop: (id) => modalsManager.openShop(id),
  onTriggerEnding: (id) => modalsManager.openEnding(id),
  onRefreshScene: () => sceneManager.renderHotspots(),
  onToast: showToast,
});
```

Instead of `DialogueManager` importing `ModalsManager` and `SceneManager` directly, `main.js` **injects** small callback functions (`onOpenShop`, `onGotoScene`). That keeps `DialogueManager` clean, independent, and easy to test!

---

## 3. Declarative Scripts in `dialogues.js` & `scenes.js`

Look at any node in [`js/data/dialogues.js`](../js/data/dialogues.js):

```js
kiichan_receive_gift: {
  speaker: 'Kiichan',
  portrait: '🎁',
  text: 'Wait—is that my very first Christmas stream VOD wrapped in satin ribbon?! ...',
  removeItem: 'archival_gift_box',
  addStardust: 25,
  addFoxTrust: 15,
  unlockCard: 'card_kiichan_eve',
}
```

And look at polymorphic properties in [`js/data/scenes.js`](../js/data/scenes.js):
- Sometimes a hotspot's `label` is a plain string: `label: 'Kiichan'`
- Sometimes it's a function that adapts to the current run: `label: (state) => 'Go to ...'`

`SceneManager` handles both uniformly with one line:
```js
const labelText = typeof hotspot.label === 'function' ? hotspot.label(this.state) : hotspot.label;
```

---

## 4. How `embed.js` & `postMessage` Work Across Websites

When this game is embedded inside the Advent Calendar website via [`embed.js`](../embed.js), it lives inside an **`<iframe>`** (a sandboxed browser-within-a-browser).

1. `embed.js` mounts `<iframe src=".../index.html">` inside `#kiis-christmas-game`.
2. When the player reaches an ending, [`GameState.notifyParent()`](../js/engine/GameState.js) sends a message outward:
   ```js
   if (window.parent && window.parent !== window) {
     window.parent.postMessage({ source: 'kiis-christmas-story', event, ...payload }, '*');
   }
   ```
3. `embed.js` listens for `'message'`, **checks `event.origin`** for security so rogue tabs can't spoof completion, and translates it into a standard `CustomEvent` (`kiis-game-complete`) on the host page!

---

## Try It Yourself! (Mini Exercise)

Imagine adding a **Cookie** item that Kiichan loves:
1. Add a `holiday_cookie` entry to `ITEMS` in [`js/data/items.js`](../js/data/items.js).
2. Add a `kiichan_cookie` dialogue node in [`js/data/dialogues.js`](../js/data/dialogues.js) with `removeItem: 'holiday_cookie'` and `addStardust: 10`.
3. In [`js/data/scenes.js`](../js/data/scenes.js), add `holiday_cookie: 'kiichan_cookie'` inside `hub_kiichan.onUseItem`.

Notice you didn't have to touch `DialogueManager.js` or `SceneManager.js` at all—that's the power of data-driven design!

---

**Next up:** [Chapter 3: State, Saves & Procedural Randomization](03-state-saves-and-randomization.md) →
