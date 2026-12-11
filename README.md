# Kiichan's Christmas Crisis: A Replayable Holiday Mystery

A zero-build, iframe-ready **Point-and-Click Cozy Mystery / Replayable Narrative Puzzle** built with vanilla HTML5, CSS3, and ES Modules so it can be hosted directly from GitHub Pages and embedded into the Advent Calendar website.

---

## Features Implemented

- **8 Interconnected Hybrid Discord Rooms** (`#general`, `#memes-and-archive`, `#voice-lounge`, `#stream-studio`, `#mod-sanctuary`, `#trapdoor-tunnel`, `#admin-tower`, and the 100% secret `#the-backrooms`).
- **FAAC Right-Click Inspection System**: Right-click any object or NPC (or toggle **Inspect** mode in the HUD) for humorous community lore and hints.
- **Firefox Meta-Narrative & Timeline Loops**:
  - **Ending A**: *The Mod Enforcer Scapegoat* (Run 1) — reveals Seed's logbook codes.
  - **Ending B**: *The Manager's Secret Agenda* (Run 2) — extracts the `Master Override USB Key` and opens FAAC's Legacy Terminal.
  - **Ending C**: *The Ultimate Holiday Miracle* (Run 3 True Ending) — Multi-Tiered Server Override, Seed redemption, and Fox God resonance.
  - **Sequence Break Detection**: Typing future codes early triggers custom glitched Firefox pop-ups.
- **5 Playable Minigames**:
  - *Stream Key Decryption* (3-band waveform matching)
  - *Discord Bot Override* (4×4 circuit routing without triggering Henry's red Alert nodes)
  - *Asset Locker Sorting* (timed tag categorization)
  - *Voice Lounge Trivia Quiz* (with Web Audio soundboard) & *TETR.IO Sprint Cabinet*
  - *Multi-Tiered Server Override Console*
- **Inventory & 9 Crafting Recipes**, **Stardust & Fox Trust** shops (`aneno & grasshiro`, `sans & kasako`), **Three-Legs Moderation System**, **8 Rarity-Tier Trading Cards**, **Maid Outfit** cosmetic charm buff, dynamic **Gustavo** Easter eggs, and **The Backrooms** 100% secret labyrinth.

---

## Controls

- **Left-Click**: Move between rooms, talk to characters, use selected inventory items, and play minigames.
- **Right-Click** (or HUD **Inspect** button): Trigger **FAAC Inspection** commentary on any scene object or inventory item.
- **Craft** / **Journal** / **# Channels**: Open Crafting Bench, Firefox's Memory Journal (Endings, Codes, Cards, 100% Tracker, Loop 2+ Meta-Cheats), and fast channel navigation.
- **Keyboard**: `Space` / `Enter` advances dialogue, `1`–`9` picks dialogue choices, `Esc` clears selected items or closes drawers.

---

## Running Locally

Serve over HTTP (ES Modules require an HTTP server rather than `file://`):

- **Python**: `python -m http.server 8080`
- **Node.js**: `npx serve .`
- **VS Code**: Live Server on `index.html`

---

## Hosting & Embedding on the Advent Calendar Site

1. Ensure the repository is **Public** (or on GitHub Pro/Team/Enterprise if private).
2. In your GitHub repo, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions** (not *Deploy from a branch*), then push to `main` or manually run **Actions → Deploy to GitHub Pages**.
3. Embed via direct `<iframe>` or `embed.js`:

```html
<div id="kiis-christmas-game" style="max-width: 960px;"></div>
<script src="https://xfaiafokkusu.github.io/kiis-christmas-story/embed.js"></script>
<script>
  window.addEventListener('kiis-game-complete', (event) => {
    console.log("Player achieved Kiichan's True Ending!", event.detail);
  });
</script>
```

---

## Learn Coding With This Repo (Beginner Study Guide)

Want to study how this game works under the hood? Every file in the codebase has plain-English overview banners and inline learning notes, and the step-by-step tutorial in `docs/` walks through everything from scratch:

| Chapter | Topic | File |
| --- | --- | --- |
| **0** | Start Here: HTML/CSS/JS, Local Servers, DevTools & Codebase Map | [00-start-here-how-the-web-works.md](docs/00-start-here-how-the-web-works.md) |
| **1** | JavaScript Basics (`const`/`let`, Arrays, Objects, `Map`/`Set`, Classes) | [01-javascript-basics-in-this-game.md](docs/01-javascript-basics-in-this-game.md) |
| **2** | Architecture, Data-Driven Design, Dependency Injection & `embed.js` | [02-architecture-and-data-driven-design.md](docs/02-architecture-and-data-driven-design.md) |
| **3** | State Management (`run` vs `meta`), `localStorage` Saves & Randomization | [03-state-saves-and-randomization.md](docs/03-state-saves-and-randomization.md) |
| **4** | HTML5 `<canvas>` Art, `requestAnimationFrame`, Delta Time & Web Audio | [04-canvas-animation-and-game-loops.md](docs/04-canvas-animation-and-game-loops.md) |
| **5** | DOM, Event Delegation, Cleanup (No Leaks), Security & Minigame Algorithms | [05-dom-events-minigames-and-performance.md](docs/05-dom-events-minigames-and-performance.md) |
| **6** | CSS Variables, Flexbox, Grid, Container Queries & Mobile Touch Ergonomics | [06-css-and-responsive-design.md](docs/06-css-and-responsive-design.md) |
| **A–Z** | Coding Glossary (Plain-English Reference With Repo Links) | [GLOSSARY.md](docs/GLOSSARY.md) |
