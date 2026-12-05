import { getHotspotBounds } from './RunRandomizer.js';
import { SceneRenderer } from './SceneRenderer.js';

const GUSTAVO_SCENES = new Set(['discord_hub', 'studio_locker', 'mod_sanctuary']);
const ANTONIO_SCENES = new Set([
  'discord_hub',
  'meme_archive',
  'voice_lounge',
  'studio_locker',
  'mod_sanctuary',
]);
const ANTONIO_HUB_POS = { x: 29, y: 82, width: 12, height: 13 };
const ANTONIO_ROOM_POS = { x: 44, y: 83, width: 12, height: 12 };

/**
 * Manages scene loading, hotspot rendering, Left-Click interactions,
 * Right-Click FAAC inspections, and dynamic Gustavo / ANTonio spawns.
 */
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
   */
  constructor({ state, audio, scenes, items, dialogue, elements, onTriggerEnding }) {
    this.state = state;
    this.audio = audio;
    this.scenes = scenes;
    this.items = items;
    this.dialogue = dialogue;
    this.el = elements;
    this.onTriggerEnding = onTriggerEnding;

    this.renderer = new SceneRenderer();
    this.activeScene = null;
    this.inspectMode = false;
    this.antonioIdleTicks = 0;

    this.rafId = null;
    this.startLoop();
    this.startAntonioTimer();
  }

  startAntonioTimer() {
    window.setInterval(() => {
      if (this.activeScene?.id !== 'discord_hub' || this.dialogue.isOpen) {
        return;
      }
      if (this.state.getFlag('antonioPresentInScene') === 'discord_hub') {
        this.antonioIdleTicks += 1;
        if (this.antonioIdleTicks >= 2) {
          this.antonioIdleTicks = 0;
          this.state.setFlag('antonioPresentInScene', null);
          this.renderHotspots();
        }
        return;
      }
      if (!this.state.hasSecret('antonio_visited') || Math.random() < 0.55) {
        this.antonioIdleTicks = 0;
        this.state.setFlag('antonioPos', ANTONIO_HUB_POS);
        this.state.setFlag('antonioPresentInScene', 'discord_hub');
        this.renderHotspots();
      }
    }, 16000);
  }

  setInspectMode(enabled) {
    this.inspectMode = Boolean(enabled);
    if (this.inspectMode) {
      this.el.viewport.classList.add('inspect-cursor');
    } else {
      this.el.viewport.classList.remove('inspect-cursor');
    }
  }

  loadScene(sceneId) {
    const scene = this.scenes[sceneId];
    if (!scene) {
      console.warn(`Missing scene: "${sceneId}"`);
      return;
    }

    if (this.state.currentScene !== sceneId) {
      this.state.setScene(sceneId);
    }

    // Backrooms ambient chiptune audio control
    if (sceneId === 'backrooms') {
      this.audio.startBackroomsLoop();
    } else {
      this.audio.stopBackroomsLoop();
    }

    // Roll dynamic Gustavo Easter egg behind server racks using this run's randomized spot
    const targetGustavoScene = this.state.run?.layout?.gustavoScene || 'studio_locker';
    if (!this.state.hasSecret('gustavo_spotted') && sceneId === targetGustavoScene) {
      this.state.setFlag('gustavoPresentInScene', sceneId);
    } else if (
      !this.state.hasSecret('gustavo_spotted') &&
      GUSTAVO_SCENES.has(sceneId) &&
      Math.random() < 0.25
    ) {
      this.state.setFlag('gustavoPresentInScene', sceneId);
    } else {
      this.state.setFlag('gustavoPresentInScene', null);
    }

    // Roll periodic ANTonio visit (an ant who drops by to visit Kiichan)
    this.antonioIdleTicks = 0;
    const isHub = sceneId === 'discord_hub';
    const shouldGuaranteeAntonioHub =
      isHub &&
      !this.state.hasSecret('antonio_visited') &&
      (this.state.getFlag('hubPowerRestored') ||
        (this.state.run.visitedScenes?.length || 0) >= 2);
    if (
      shouldGuaranteeAntonioHub ||
      (isHub && Math.random() < 0.4) ||
      (!isHub && ANTONIO_SCENES.has(sceneId) && Math.random() < 0.2)
    ) {
      this.state.setFlag('antonioPos', isHub ? ANTONIO_HUB_POS : ANTONIO_ROOM_POS);
      this.state.setFlag('antonioPresentInScene', sceneId);
    } else {
      this.state.setFlag('antonioPresentInScene', null);
    }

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

    this.renderHotspots();
  }

  renderHotspots() {
    if (!this.activeScene) return;
    this.el.hotspotsLayer.innerHTML = '';

    const hotspots = [...this.activeScene.hotspots];

    // Add dynamic Gustavo hotspot if present in this scene
    if (this.state.getFlag('gustavoPresentInScene') === this.activeScene.id) {
      const gPos = this.state.run?.layout?.gustavoPos || {
        x: 50,
        y: 12,
        width: 11,
        height: 18,
      };
      hotspots.push({
        id: 'gustavo_easter_egg',
        label: 'Gustavo (Peeking)',
        x: gPos.x,
        y: gPos.y,
        width: gPos.width,
        height: gPos.height,
        glitched: true,
        dialogueId: 'gustavo_encounter',
        faacInspect:
          'FAAC: "Wait—is that Gustavo casually peeking out from the shadows?! Inspect or talk to him before he vanishes!"',
      });
    }

    // Add dynamic ANTonio hotspot if visiting this scene
    if (this.state.getFlag('antonioPresentInScene') === this.activeScene.id) {
      const aPos = this.state.getFlag('antonioPos') || ANTONIO_HUB_POS;
      hotspots.push({
        id: 'antonio_easter_egg',
        label: 'ANTonio (Visiting Ant)',
        x: aPos.x,
        y: aPos.y,
        width: aPos.width,
        height: aPos.height,
        dialogueId: 'antonio_encounter',
        faacInspect:
          'FAAC: "Oh, that’s ANTonio! A friendly little ant who drops by to visit Kiichan from time to time. Very polite, zero legs lost—actually has six of them."',
      });
    }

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
        event.preventDefault();
        this.triggerFaacInspect(hotspot);
      });

      this.el.hotspotsLayer.appendChild(btn);
    }
  }

  triggerFaacInspect(hotspot) {
    if (!this.activeScene) return;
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
        handler(this.state, this.getEngineApi());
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
      hotspot.onInteract(this.state, this.getEngineApi());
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
    return {
      dialogue: this.dialogue,
      loadScene: (id) => this.loadScene(id),
      refreshScene: () => this.renderHotspots(),
      triggerEnding: (endingId) => this.onTriggerEnding(endingId),
    };
  }

  startLoop() {
    const ctx = this.el.canvas.getContext('2d');
    const tick = (time) => {
      this.renderer.draw(ctx, this.activeScene, this.state, time || 0);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }
}
