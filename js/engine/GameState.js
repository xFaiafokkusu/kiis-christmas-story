const STORAGE_KEY = 'kiis_christmas_story_save_v1';

/**
 * Manages player progression, inventory, story flags, safe iframe persistence,
 * and postMessage communication with the parent advent calendar site.
 */
export class GameState {
  /**
   * @param {object} options
   * @param {string} options.initialScene
   * @param {() => void} [options.onChange]
   */
  constructor({ initialScene, onChange }) {
    this.initialScene = initialScene;
    this.onChange = onChange || (() => {});
    this.currentScene = initialScene;
    this.inventory = [];
    this.selectedItem = null;
    this.flags = {};
    this.completed = false;
  }

  hasItem(itemId) {
    return this.inventory.includes(itemId);
  }

  addItem(itemId) {
    if (!this.hasItem(itemId)) {
      this.inventory.push(itemId);
      this.save();
      this.onChange();
      return true;
    }
    return false;
  }

  removeItem(itemId) {
    const idx = this.inventory.indexOf(itemId);
    if (idx !== -1) {
      this.inventory.splice(idx, 1);
      if (this.selectedItem === itemId) {
        this.selectedItem = null;
      }
      this.save();
      this.onChange();
      return true;
    }
    return false;
  }

  selectItem(itemId) {
    if (this.selectedItem === itemId) {
      this.selectedItem = null;
    } else if (this.hasItem(itemId)) {
      this.selectedItem = itemId;
    }
    this.onChange();
  }

  clearSelection() {
    if (this.selectedItem !== null) {
      this.selectedItem = null;
      this.onChange();
    }
  }

  getFlag(key) {
    return this.flags[key];
  }

  setFlag(key, value = true) {
    this.flags[key] = value;
    this.save();
    this.onChange();
  }

  setScene(sceneId) {
    this.currentScene = sceneId;
    this.selectedItem = null;
    this.save();
    this.onChange();
  }

  markCompleted() {
    this.completed = true;
    this.save();
    this.onChange();
  }

  reset() {
    this.currentScene = this.initialScene;
    this.inventory = [];
    this.selectedItem = null;
    this.flags = {};
    this.completed = false;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors inside restricted third-party iframes.
    }
    this.onChange();
  }

  save() {
    try {
      const payload = {
        currentScene: this.currentScene,
        inventory: this.inventory,
        flags: this.flags,
        completed: this.completed,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors inside restricted third-party iframes.
    }
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.currentScene === 'string') {
          this.currentScene = parsed.currentScene;
        }
        if (Array.isArray(parsed.inventory)) {
          this.inventory = parsed.inventory.filter((id) => typeof id === 'string');
        }
        if (parsed.flags && typeof parsed.flags === 'object') {
          this.flags = { ...parsed.flags };
        }
        this.completed = Boolean(parsed.completed);
        return true;
      }
    } catch {
      // Ignore storage errors inside restricted third-party iframes.
    }
    return false;
  }

  /**
   * Sends a structured event to the host page embedding this game via iframe.
   * @param {string} event
   * @param {object} [payload]
   */
  notifyParent(event, payload = {}) {
    try {
      if (window.parent) {
        window.parent.postMessage(
          {
            source: 'kiis-christmas-story',
            event,
            ...payload,
          },
          '*'
        );
      }
    } catch {
      // Ignore cross-origin postMessage restrictions if any.
    }
  }
}
