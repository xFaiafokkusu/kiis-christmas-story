/**
 * ============================================================================
 * SceneManager.js — Room Navigation, Hotspot Hitboxes & Render Loop
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Loads each room (`discord_hub`, `meme_archive`, etc.), layers transparent
 *   clickable `<button>` hotspots over the `<canvas>` artwork, handles Left-Click
 *   interactions (plus using bag items on objects) and Right-Click FAAC inspections,
 *   manages spontaneous Gustavo & ANTonio Easter-egg spawns, and runs the 30 FPS
 *   `requestAnimationFrame` animation loop.
 *
 * HOW IT CONNECTS:
 *   Created in `js/main.js`. Delegates drawing to `SceneRenderer` and
 *   conversations to `DialogueManager`.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. `requestAnimationFrame` Loop + Frame Throttling (capping redraws at ~30 FPS).
 *   2. `Set` for O(1) Membership Checks (`ANTONIO_SCENES.has(sceneId)`).
 *   3. Percentage Hitboxes (`left: X%`) over a responsive 16:9 Canvas.
 *   4. Pity Timer RNG — guaranteeing rare Easter eggs eventually appear so players
 *      aren't softlocked out of 100% completion by bad luck.
 *   5. `DocumentFragment` — building all hotspot buttons before touching the live DOM.
 * ============================================================================
 */

import { getHotspotBounds } from './RunRandomizer.js';
import { SceneRenderer } from './SceneRenderer.js';

const GUSTAVO_SCENES = new Set(['mod_sanctuary']);
const DEFAULT_GUSTAVO_SANCTUARY_POS = { x: 80, y: 4, width: 10, height: 13 };
const ANTONIO_SCENES = new Set([
  'discord_hub',
  'meme_archive',
  'voice_lounge',
  'studio_locker',
  'mod_sanctuary',
  'trapdoor_tunnel',
  'admin_tower',
]);
const DEFAULT_ROOM_SPOTS = [
  { x: 32, y: 83, width: 12, height: 12 },
  { x: 46, y: 83, width: 12, height: 12 },
  { x: 59, y: 83, width: 12, height: 12 },
];
const ANTONIO_SPOTS = {
  discord_hub: [
    { x: 29, y: 82, width: 12, height: 13 },
    { x: 45, y: 83, width: 12, height: 12 },
    { x: 59, y: 82, width: 12, height: 13 },
    { x: 71, y: 66, width: 11, height: 12 },
  ],
  meme_archive: [
    { x: 31, y: 83, width: 12, height: 12 },
    { x: 46, y: 83, width: 12, height: 12 },
    { x: 58, y: 83, width: 12, height: 12 },
  ],
  voice_lounge: [
    { x: 67, y: 83, width: 12, height: 12 },
    { x: 81, y: 83, width: 12, height: 12 },
  ],
  studio_locker: DEFAULT_ROOM_SPOTS,
  mod_sanctuary: DEFAULT_ROOM_SPOTS,
  trapdoor_tunnel: DEFAULT_ROOM_SPOTS,
  admin_tower: DEFAULT_ROOM_SPOTS,
};

export class SceneManager {
  /**
   * @param {object} options
   * @param {import('./GameState.js').GameState} options.state
   * @param {import('./AudioManager.js').AudioManager} options.audio
   * @param {Record<string, object>} options.scenes
   * @param {Record<string, object>} options.items
   * @param {import('./DialogueManager.js').DialogueManager} options.dialogue
   * @param {object} options.elements
   * @param {(endingId: string) => void} options.onTriggerEnding
   * @param {(opts: object) => void} [options.onOpenImage]
   * @param {(minigameId: string) => void} [options.onOpenMinigame]
   */
  constructor({ state, audio, scenes, items, dialogue, elements, onTriggerEnding, onOpenImage, onOpenMinigame }) {
    this.state = state;
    this.audio = audio;
    this.scenes = scenes;
    this.items = items;
    this.dialogue = dialogue;
    this.el = elements;
    this.onTriggerEnding = onTriggerEnding;
    this.onOpenImage = onOpenImage;
    this.onOpenMinigame = onOpenMinigame;

    this.renderer = new SceneRenderer();
    this.activeScene = null;
    this.inspectMode = false;
    this.antonioTimerId = null;
    this.antonioMisses = 0;

    // Reusable API object passed to hotspot callbacks (`onInteract`, `onUseItem`)
    // so we don't allocate a fresh object and 5 closures on every click.
    this._engineApi = {
      dialogue: this.dialogue,
      loadScene: (id) => this.loadScene(id),
      refreshScene: () => this.renderHotspots(),
      triggerEnding: (endingId) => this.onTriggerEnding(endingId),
      openImage: (opts) => this.onOpenImage?.(opts),
      openMinigame: (id) => this.onOpenMinigame?.(id),
    };

    this.rafId = null;
    this.lastDrawTime = 0;
    this.startLoop();
    this.scheduleAntonioEvent(false);
  }

  pickAntonioSpot(sceneId) {
    const pool = ANTONIO_SPOTS[sceneId] || DEFAULT_ROOM_SPOTS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  scheduleAntonioEvent(isCurrentlyVisible = false) {
    if (this.antonioTimerId !== null) {
      window.clearTimeout(this.antonioTimerId);
      this.antonioTimerId = null;
    }
    const delayMs = isCurrentlyVisible
      ? 12000 + Math.random() * 14000
      : 22000 + Math.random() * 36000;

    this.antonioTimerId = window.setTimeout(() => {
      const sceneId = this.activeScene?.id;
      const visibleHere =
        Boolean(sceneId) && this.state.getFlag('antonioPresentInScene') === sceneId;

      // Skip background mutations & DOM rebuilds while the tab is hidden or dialogue is open.
      if (
        (typeof document !== 'undefined' && document.hidden) ||
        this.dialogue.isOpen ||
        !sceneId ||
        !ANTONIO_SCENES.has(sceneId)
      ) {
        this.scheduleAntonioEvent(visibleHere);
        return;
      }

      if (visibleHere) {
        this.state.setFlag('antonioPresentInScene', null);
        this.renderHotspots();
        this.scheduleAntonioEvent(false);
        return;
      }

      const chance = sceneId === 'discord_hub' ? 0.3 : 0.16;
      // Pity timer guarantees ANTonio spawns after 8 misses if not yet discovered.
      const pityTriggered =
        !this.state.hasSecret('antonio_visited') && this.antonioMisses >= 8;

      if (pityTriggered || Math.random() < chance) {
        this.antonioMisses = 0;
        this.state.batch(() => {
          this.state.setFlag('antonioPos', this.pickAntonioSpot(sceneId));
          this.state.setFlag('antonioPresentInScene', sceneId);
        });
        this.renderHotspots();
        this.scheduleAntonioEvent(true);
      } else {
        this.antonioMisses += 1;
        this.scheduleAntonioEvent(false);
      }
    }, delayMs);
  }

  setInspectMode(enabled) {
    this.inspectMode = Boolean(enabled);
    this.el.viewport.classList.toggle('inspect-cursor', this.inspectMode);
  }

  loadScene(sceneId) {
    const scene = this.scenes[sceneId];
    if (!scene) {
      console.warn(`Missing scene: "${sceneId}"`);
      return;
    }

    let antonioAppeared = false;
    this.state.batch(() => {
      if (this.state.currentScene !== sceneId) {
        this.state.setScene(sceneId);
      }

      // Gustavo sneaks exclusively into #mod-sanctuary until discovered.
      if (!this.state.hasSecret('gustavo_spotted') && GUSTAVO_SCENES.has(sceneId)) {
        this.state.setFlag('gustavoPresentInScene', sceneId);
      } else {
        this.state.setFlag('gustavoPresentInScene', null);
      }

      // Roll spontaneous ANTonio visit across rooms & random positions.
      const isHub = sceneId === 'discord_hub';
      const chance = isHub ? 0.18 : 0.1;
      const pityFallback =
        isHub && !this.state.hasSecret('antonio_visited') && this.antonioMisses >= 9;

      if (ANTONIO_SCENES.has(sceneId) && (pityFallback || Math.random() < chance)) {
        this.antonioMisses = 0;
        antonioAppeared = true;
        this.state.setFlag('antonioPos', this.pickAntonioSpot(sceneId));
        this.state.setFlag('antonioPresentInScene', sceneId);
      } else {
        if (ANTONIO_SCENES.has(sceneId)) {
          this.antonioMisses += 1;
        }
        this.state.setFlag('antonioPresentInScene', null);
      }
    });

    // Background ambient & Backrooms audio control.
    this.audio.setMusicTrack(sceneId === 'backrooms' ? 'backrooms' : 'ambient');
    this.scheduleAntonioEvent(antonioAppeared);

    this.activeScene = scene;
    this.el.title.textContent = scene.title;
    this.dialogue.hideFaacInspect();

    if (scene.background) {
      this.el.backdrop.style.backgroundImage = `url("${scene.background}")`;
      this.el.backdrop.style.opacity = '1';
    } else {
      this.el.backdrop.style.backgroundImage = 'none';
      this.el.backdrop.style.opacity = '0';
    }

    this.lastDrawTime = 0;
    this.renderHotspots();
  }

  renderHotspots() {
    if (!this.activeScene) return;

    const hotspots = [...this.activeScene.hotspots];

    // Add sneaky Gustavo ceiling-vent hotspot in #mod-sanctuary.
    if (this.state.getFlag('gustavoPresentInScene') === this.activeScene.id) {
      const gPos =
        this.state.run?.layout?.gustavoScene === 'mod_sanctuary' &&
        this.state.run?.layout?.gustavoPos
          ? this.state.run.layout.gustavoPos
          : DEFAULT_GUSTAVO_SANCTUARY_POS;
      hotspots.push({
        id: 'gustavo_easter_egg',
        label: '??? (Suspicious Shadow)',
        x: gPos.x,
        y: gPos.y,
        width: gPos.width,
        height: gPos.height,
        dialogueId: 'gustavo_encounter',
        faacInspect:
          'FAAC: "Hey! Listen! How did Gustavo slip past Striker, Orlando, AND the laser grid in #mod-sanctuary without mod perms?! He’s just... staring out of the vent. Menacingly."',
      });
    }

    // Add dynamic ANTonio hotspot if visiting this scene.
    if (this.state.getFlag('antonioPresentInScene') === this.activeScene.id) {
      const aPos =
        this.state.getFlag('antonioPos') || this.pickAntonioSpot(this.activeScene.id);
      hotspots.push({
        id: 'antonio_easter_egg',
        label: 'ANTonio (Visiting Ant)',
        x: aPos.x,
        y: aPos.y,
        width: aPos.width,
        height: aPos.height,
        dialogueId: 'antonio_encounter',
        faacInspect:
          'FAAC: "Oh, that’s **ANTONIO**! A friendly little ant who drops by to visit Kiichan from time to time. Very polite, zero legs lost—actually has six of them."',
      });
    }

    // Batch all hotspot buttons in an off-screen DocumentFragment so the browser
    // performs only ONE DOM replacement instead of reflowing per button.
    const frag = document.createDocumentFragment();

    for (const hotspot of hotspots) {
      if (typeof hotspot.condition === 'function' && !hotspot.condition(this.state)) {
        continue;
      }

      const bounds = getHotspotBounds(this.activeScene.id, hotspot, this.state);
      const labelText =
        typeof hotspot.label === 'function' ? hotspot.label(this.state) : hotspot.label;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot';
      if (hotspot.glitched) {
        btn.classList.add('glitched-hotspot');
      }
      btn.style.left = `${bounds.x}%`;
      btn.style.top = `${bounds.y}%`;
      btn.style.width = `${bounds.width}%`;
      btn.style.height = `${bounds.height}%`;
      btn.setAttribute('aria-label', labelText);

      const label = document.createElement('span');
      label.className = 'hotspot-label';
      label.textContent = labelText;
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        if (this.inspectMode) {
          this.triggerFaacInspect(hotspot);
        } else {
          this.handleHotspotClick(hotspot);
        }
      });

      btn.addEventListener('contextmenu', (event) => {
        // Prevent the browser's default right-click menu so FAAC Inspect pops up instead.
        event.preventDefault();
        this.triggerFaacInspect(hotspot);
      });

      frag.appendChild(btn);
    }

    this.el.hotspotsLayer.replaceChildren(frag);
  }

  triggerFaacInspect(hotspot) {
    if (!this.activeScene || this.dialogue.isOpen) return;
    const labelText =
      typeof hotspot.label === 'function' ? hotspot.label(this.state) : hotspot.label;
    const text =
      typeof hotspot.faacInspect === 'function'
        ? hotspot.faacInspect(this.state)
        : hotspot.faacInspect || `FAAC: "That's ${labelText}. Looks festive enough!"`;
    this.dialogue.showFaacInspect(
      labelText,
      text,
      `${this.activeScene.id}:${hotspot.id}`
    );
  }

  handleHotspotClick(hotspot) {
    if (this.dialogue.isOpen) return;
    this.audio.playClick();

    const selectedId = this.state.selectedItem;
    if (selectedId) {
      const handler = hotspot.onUseItem?.[selectedId] ?? hotspot.onUseAnyItem;
      this.state.clearSelection();

      if (typeof handler === 'function') {
        handler(this.state, this._engineApi);
        this.renderHotspots();
        return;
      }
      if (typeof handler === 'string') {
        this.dialogue.start(handler);
        return;
      }

      const labelText =
        typeof hotspot.label === 'function' ? hotspot.label(this.state) : hotspot.label;
      const itemName = this.items[selectedId]?.name || 'that item';
      this.dialogue.showQuickLine(
        `FAAC: "Hey! Listen! Using ${itemName} on ${labelText} doesn't seem to do anything here!"`,
        'FAAC',
        '🧚'
      );
      return;
    }

    if (typeof hotspot.onInteract === 'function') {
      hotspot.onInteract(this.state, this._engineApi);
      this.renderHotspots();
      return;
    }

    const dialogueId =
      typeof hotspot.getDialogueId === 'function'
        ? hotspot.getDialogueId(this.state)
        : hotspot.dialogueId;

    if (dialogueId) {
      this.dialogue.start(dialogueId);
    }
  }

  getEngineApi() {
    return this._engineApi;
  }

  startLoop() {
    if (this.rafId !== null) return;
    const ctx = this.el.canvas.getContext('2d');
    const modalBackdrop = this.el.modalBackdrop || document.getElementById('modal-backdrop');
    const disclaimerOverlay =
      this.el.disclaimerOverlay || document.getElementById('disclaimer-overlay');

    const tick = (time = 0) => {
      this.rafId = window.requestAnimationFrame(tick);
      if (
        document.hidden ||
        (modalBackdrop && !modalBackdrop.classList.contains('hidden')) ||
        (disclaimerOverlay && !disclaimerOverlay.classList.contains('hidden'))
      ) {
        return;
      }
      // 30ms threshold cleanly hits ~30 FPS on 60Hz monitors (33.3ms per 2 frames)
      // without accidentally dropping to 20 FPS when a frame arrives at 31.9ms.
      if (this.lastDrawTime > 0 && time - this.lastDrawTime < 30) {
        return;
      }
      const dt = this.lastDrawTime > 0 ? (time - this.lastDrawTime) / 1000 : 1 / 30;
      this.lastDrawTime = time;
      this.renderer.draw(ctx, this.activeScene, this.state, time, dt);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy() {
    this.stopLoop();
    if (this.antonioTimerId !== null) {
      window.clearTimeout(this.antonioTimerId);
      this.antonioTimerId = null;
    }
  }
}
