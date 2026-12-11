# Chapter 6: CSS & Responsive Mobile Design

All visual styling lives in one clean file: [`css/style.css`](../css/style.css). Here are the most useful real-world CSS techniques you can learn from it.

---

## 1. CSS Custom Properties (`:root` Variables)

At the top of [`css/style.css`](../css/style.css), `:root` defines design tokens like `--accent-gold`, `--discord-blurple`, and `--font-mono`. Any rule can reuse them via `var(--accent-gold)`. Change the hex color in one place and the entire game updates!

---

## 2. `box-sizing: border-box`

Without this universal reset, `width: 100px; padding: 10px;` becomes `120px` wide—breaking layouts! `box-sizing: border-box` keeps padding and borders *inside* the declared width/height.

---

## 3. Flexbox & The `min-width: 0` / `min-height: 0` Gotcha

Flexbox drives our whole layout (`#game-stage` → `#left-ribbon` + `#stage-main`).
- A classic beginner trap: putting `overflow: hidden; text-overflow: ellipsis` or `overflow-y: auto` inside a flex child often fails!
- Why? Flex items default to `min-width: auto` / `min-height: auto`, refusing to shrink smaller than their content.
- Look at `.header-left` (`min-width: 0`) and `#scene-viewport` / `#left-ribbon #channel-list` (`min-height: 0`) in [`css/style.css`](../css/style.css)—that one property unlocks scrolling and text truncation inside flex layouts.

---

## 4. Responsive CSS Grid Without Media Queries

Look at `.recipe-list` and `.shop-list`:

```css
display: grid;
grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
gap: 10px;
```

That single line automatically fits 3 columns on wide monitors, 2 on tablets, and 1 on phones—no breakpoints needed!

---

## 5. Staying 16:9 on Every Screen (`aspect-ratio` & Container Queries)

On desktop, `#game-stage` uses `aspect-ratio: 16 / 9` and `min(100%, calc(...))` so the whole Discord frame stays 16:9 inside any browser window or iframe.

On mobile (`html.is-mobile`, toggled by [`DeviceDetect.js`](../js/engine/DeviceDetect.js)):
- `#game-stage` expands to fill the whole phone (`100dvh`, which adapts to mobile browser address bars).
- `#scene-viewport` sets `container-type: size`, allowing `#scene-frame` to size itself with **container query units** (`100cqw` and `100cqh`) so the 960×540 canvas + clickable hotspots never stretch or clip!

---

## 6. `z-index` Stacking Order

`z-index` decides what paints on top of what (higher numbers win, and only works on positioned elements like `relative`/`absolute`/`fixed`):
- `10`: `.hotspot` clickable boxes
- `28`: `#faac-tooltip` & `#firefox-popup`
- `29`: `#toast-container`
- `30`: `#scene-header` & `#inventory-bar`
- `40`: `#dialogue-box`
- `52–55`: Mobile `#ribbon-backdrop` & `#left-ribbon` drawer
- `60`: `#modal-backdrop`
- `200`: `#disclaimer-overlay`

---

## 7. Touch Ergonomics & Accessibility

- **`touch-action: manipulation`**: Applied to buttons and hotspots so mobile browsers don't pause 300ms waiting for a double-tap zoom.
- **`touch-action: none`**: Applied to drag/rapid-tap minigames (`.swipe-track`, `.swipe-card`, `.spam-arena`, `.radar-scope`, `.tetrio-touch-pad button`) so swiping the keycard doesn't accidentally scroll the page!
- **`[aria-pressed="true"]`**: CSS styles toggle buttons directly from their accessibility attribute (`Inspect`, `Hints`, `Audio`), keeping visual state and screen-reader state 100% in sync.
- **`@media (prefers-reduced-motion: reduce)`**: Respects users who disable motion in their OS settings by shutting off infinite pulsing/flickering animations.

---

**Next up:** [Coding Glossary (A–Z)](GLOSSARY.md) →
