# Chapter 0: Start Here — How This Web Game Works

Welcome! If you have little or no coding experience, you picked a fun project to learn from. **Kiichan's Christmas Crisis** is built with **zero frameworks and zero build tools**—just pure **HTML**, **CSS**, and **JavaScript** running right inside your browser.

---

## 1. The "House" Analogy (HTML, CSS, JS)

Every website and web game is made of three languages working together:

| Language | File in This Repo | What It Does (House Analogy) |
| --- | --- | --- |
| **HTML** | [`index.html`](../index.html) | **The Walls & Rooms** — creates the skeleton: buttons, dialogue box, `<canvas>`, and modal window. |
| **CSS** | [`css/style.css`](../css/style.css) | **The Paint, Lighting & Furniture** — controls colors, layouts, fonts, hover glows, and phone screen sizing. |
| **JavaScript** | [`js/`](../js/main.js) | **The Electricity & Brain** — reacts to clicks, plays synthesized music, draws rooms on the canvas, and saves your game. |

---

## 2. Why Do We Need a Local Server? (`http://` vs `file://`)

If you double-click `index.html` directly from your folder (`file:///...`), the game won't load! Why?

Look at the bottom of [`index.html`](../index.html):

```html
<script type="module" src="./js/main.js"></script>
```

That `type="module"` attribute tells the browser to use **ES Modules** (`import` and `export` across files). For security reasons, browsers block `file://` pages from importing local JavaScript modules. Serving the folder over a tiny local web server (`http://localhost:8080`) fixes this:

- **Python**: `python -m http.server 8080`
- **Node.js**: `npx serve .`
- **VS Code**: Click **Go Live** (Live Server extension) on `index.html`

---

## 3. Your Best Learning Tool: Browser DevTools (`F12`)

While playing the game in Chrome, Edge, or Firefox, press **`F12`** (or right-click outside the viewport → **Inspect**):

1. **Console tab**: Shows warnings/errors and lets you type JavaScript live!
2. **Elements tab**: Shows the live HTML tree. Watch `#hotspots-layer` change every time you walk into a new room!
3. **Application → Local Storage**: Find `kiichan_christmas_crisis_v1` to see your actual saved game stored as JSON text!
4. **Sources tab**: Open any file under `js/`, click a line number to set a **breakpoint** (pause execution), then click something in the game to watch code run step by step.

---

## 4. Map of the Codebase

Read the folders in this order as you study:

```text
kiis-christmas-story/
├── index.html                    # HTML skeleton (stage, sidebar, canvas, dialogue, bag, modals)
├── embed.js                      # Helper script that puts the game inside an <iframe> on another site
├── css/
│   └── style.css                 # All styling, themes, minigame layouts, and mobile rules
└── js/
    ├── main.js                   # Entry point: boots managers, renders HUD/bag/channels, VC1 choir
    ├── data/                     # PURE DATA (what is in the game, separated from how it runs)
    │   ├── items.js              # 27 items, 9 crafting recipes, 8 trading cards, 2 shops
    │   ├── scenes.js             # 8 rooms and their clickable hotspots
    │   ├── dialogues.js          # 113 branching conversation nodes & endings
    │   └── songs.js              # 5 Christmas carols played by Labidabidabi 1–8 in VC1
    ├── engine/                   # CORE SYSTEMS (reusable game machinery)
    │   ├── GameState.js          # Run vs. Meta progress, localStorage save/load, 3-Legs system
    │   ├── RunRandomizer.js      # Shuffles stashes/exits/tasks + Single Source of Truth bounds
    │   ├── SceneManager.js       # Loads rooms, builds hotspot buttons, runs 30 FPS render loop
    │   ├── SceneRenderer.js      # Draws all 8 rooms, Kiichan, FAAC, Gustavo, ANTonio on <canvas>
    │   ├── DialogueManager.js    # Typewriter text box, choices, FAAC inspect & Firefox popups
    │   ├── AudioManager.js       # Synthesizes all SFX & music with Web Audio API (zero .mp3 files!)
    │   └── DeviceDetect.js       # Detects mobile/touch viewports and toggles `.is-mobile`
    ├── ui/                       # RICH INTERFACE PANELS
    │   ├── ModalsManager.js      # Crafting, shops, arcade, endings, and all 22 minigames
    │   └── KiichuBot.js          # Discord-style #kiichu-bot command console (!help, !profile, etc.)
    └── minigames/                # 22 PLAYABLE MINIGAMES + KEYPADS
        ├── AssetLockerMinigame.js
        ├── BotOverrideMinigame.js
        ├── OverrideMinigame.js
        ├── StreamKeyMinigame.js
        ├── TaskMinigames.js
        ├── TaskMinigamesExtra.js
        ├── TaskMinigamesParty.js
        └── VoiceLoungeMinigames.js
```

---

**Next up:** [Chapter 1: JavaScript Basics — Explained Using This Game](01-javascript-basics-in-this-game.md) →
