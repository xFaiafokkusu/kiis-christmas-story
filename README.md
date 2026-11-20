# Kii's Christmas Story

A zero-build, responsive 16:9 **Point & Click / Narrative RPG** starter minigame built with vanilla HTML5, CSS3, and ES modules so it can be hosted directly from GitHub Pages and embedded as an `<iframe>` in the Advent Calendar website.

---

## Project Structure

```text
kiis-christmas-story/
├── .github/workflows/pages.yml  # Auto-deploys root to GitHub Pages on push to main
├── .gitignore
├── .nojekyll                    # Disables Jekyll processing on GitHub Pages
├── assets/
│   ├── audio/                   # Optional sound effects or music
│   └── images/                  # Optional custom scene backgrounds & sprites
├── css/
│   └── style.css                # Iframe-ready 16:9 festive winter UI
├── js/
│   ├── data/
│   │   └── story.js             # Scenes, hotspots, items, and branching dialogues
│   ├── engine/
│   │   ├── DialogueManager.js   # Typewriter dialogue & choice tree runner
│   │   ├── GameState.js         # Inventory, flags, safe localStorage, postMessage API
│   │   └── SceneManager.js      # Canvas/background renderer & clickable hotspots
│   └── main.js                  # Game bootstrap, HUD, inventory & keyboard controls
├── embed.js                     # Drop-in host-site script that mounts the iframe
├── index.html                   # Game entry point
└── README.md
```

---

## Running Locally

Because the game uses ES modules (`<script type="module">`), open it over HTTP rather than double-clicking `index.html` via `file://`:

- **Node.js**: `npx serve .`
- **Python**: `python -m http.server 8080`
- **VS Code**: Use the **Live Server** extension on `index.html`

Then open `http://localhost:8080` (or the port printed by your server).

---

## Hosting on GitHub Pages (Auto-Updates on Push)

Raw GitHub file URLs (`raw.githubusercontent.com`) serve HTML as `text/plain`, so browsers will not run them directly inside an `<iframe>`. Hosting via **GitHub Pages** serves the files with proper MIME types and updates automatically whenever you push to `main`:

1. Push this repository to GitHub (default branch `main`).
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Once `.github/workflows/pages.yml` finishes, your game is live at:
   `https://<your-username>.github.io/kiis-christmas-story/`

Every `git push` to `main` automatically updates the live embedded game.

---

## Embedding on the Advent Calendar Site

### Option A: Direct `<iframe>`

```html
<div style="width: 100%; max-width: 960px; aspect-ratio: 16 / 9;">
  <iframe
    src="https://<your-username>.github.io/kiis-christmas-story/"
    title="Kii's Christmas Story"
    style="width: 100%; height: 100%; border: 0;"
    allow="autoplay; fullscreen"
    loading="lazy"
  ></iframe>
</div>
```

### Option B: Using `embed.js` (Automatic Mounting & Events)

```html
<div id="kiis-christmas-game" style="max-width: 960px;"></div>
<script src="https://<your-username>.github.io/kiis-christmas-story/embed.js"></script>
<script>
  window.addEventListener('kiis-game-complete', (event) => {
    console.log('Player finished the minigame!', event.detail);
    // Example: unlock today's advent reward on the host page
  });
</script>
```

If using Option A (`<iframe>` directly), you can listen for `window.addEventListener('message', ...)` where `event.data.source === 'kiis-christmas-story'` and `event.data.event === 'kiis-game:complete'`.

---

## Authoring Your Story (`js/data/story.js`)

All narrative content lives in [js/data/story.js](./js/data/story.js):

- **Items (`ITEMS`)**: Add collectibles with an `id`, `name`, `icon`, and `description`.
- **Scenes (`SCENES`)**: Add rooms with a `title`, optional `background` image path (e.g. `'./assets/images/village.png'`), and percentage-based `hotspots` (`x`, `y`, `width`, `height` from `0` to `100`).
- **Hotspots**: Support `dialogueId`, `getDialogueId(state)`, `onInteract(state, engine)`, and `onUseItem: { item_id: ... }` for point-and-click item puzzles.
- **Dialogues (`DIALOGUES`)**: Support `speaker`, `portrait`, `text`, `next`, branching `choices` (with optional `condition(state)`), `setFlags`, `giveItem`, `removeItem`, `gotoScene`, and `completeGame: true`.
