/**
 * ============================================================================
 * GameState.js — Central State, Save/Load & Timeline Loop Manager
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Holds all player progress in two separate buckets:
 *     1. `this.run`  — Current timeline loop (room, bag items, legs, flags, layout).
 *                      Resets whenever a timeline ends or restarts!
 *     2. `this.meta` — Persistent across loops (unlocked endings, codes, recipes,
 *                      trading cards, secrets, inspected objects, mute setting).
 *   Also saves/loads progress to `localStorage`, heals corrupted saves, and sends
 *   events to a parent website if the game is embedded in an `<iframe>`.
 *
 * HOW IT CONNECTS:
 *   Created once in `js/main.js`. Every time state changes, it schedules a
 *   debounced save (`save()`) and calls `this.onChange()` so the UI redraws.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Separation of Ephemeral vs. Persistent State (`run` vs. `meta`).
 *   2. ES6 Getters (`get legs()`) — exposing properties cleanly without duplication.
 *   3. Debouncing (`setTimeout` in `save()`) — batching rapid edits into one disk write.
 *   4. Transaction Batching (`batch(fn)`) — grouping multi-flag updates into 1 UI sync.
 *   5. Schema Migration (`load()`) — safely upgrading older save files with `...spread`.
 *   6. Memoization / Caching (`_completionStatsCache`) — avoiding 30 FPS recalculation.
 * ============================================================================
 */

import { generateRunLayout } from './RunRandomizer.js';

// Keep this key stable so existing players never lose their saved progress!
const STORAGE_KEY = 'kiichan_christmas_crisis_v1';

const REQUIRED_ENDINGS = ['ending_a', 'ending_b', 'ending_c'];
const TOTAL_TRADING_CARDS = 8;
const INSPECT_GOAL = 12;
const REQUIRED_SECRETS = [
  'gustavo_spotted',
  'antonio_visited',
  'fox_god_blessing',
  'maid_charm_used',
  'voice_trivia_cleared',
];

export class GameState {
  /**
   * @param {object} options
   * @param {string} options.initialScene - Starting scene ID (e.g., 'discord_hub').
   * @param {() => void} [options.onChange] - Called whenever UI should refresh.
   * @param {() => void} [options.onTimeoutBan] - Called when Legs reach 0.
   * @param {() => void} [options.onHardWipe] - Called after a full save wipe.
   */
  constructor({ initialScene, onChange, onTimeoutBan, onHardWipe }) {
    this.initialScene = initialScene;
    this.onChange = onChange || (() => {});
    this.onTimeoutBan = onTimeoutBan || (() => {});
    this.onHardWipe = onHardWipe || (() => {});

    this.meta = this.createFreshMeta();
    this.run = this.createFreshRun();
    this._saveTimer = null;
    this._completionStatsCache = null;

    // Batching state lets us update 5 flags in a row and fire only ONE UI sync.
    this._batchDepth = 0;
    this._batchDirtyChange = false;
    this._batchDirtySave = false;
  }

  /**
   * Runs `fn()` and defers `save()` / `onChange()` until the outermost batch exits.
   * Nested `batch()` calls are safe because we count depth instead of using a boolean.
   *
   * @param {() => void} fn
   */
  batch(fn) {
    this._batchDepth += 1;
    try {
      fn();
    } finally {
      this._batchDepth -= 1;
      if (this._batchDepth === 0) {
        const shouldSave = this._batchDirtySave;
        const shouldChange = this._batchDirtyChange;
        this._batchDirtySave = false;
        this._batchDirtyChange = false;
        if (shouldSave) this.save();
        if (shouldChange) this.onChange();
      }
    }
  }

  _notifyMutation({ save = true, change = true } = {}) {
    if (this._batchDepth > 0) {
      if (save) this._batchDirtySave = true;
      if (change) this._batchDirtyChange = true;
      return;
    }
    if (save) this.save();
    if (change) this.onChange();
  }

  invalidateCompletionStats() {
    this._completionStatsCache = null;
  }

  createFreshRun() {
    return {
      currentScene: this.initialScene,
      visitedScenes: [this.initialScene],
      inventory: [],
      selectedItem: null,
      equippedCosmetic: null,
      legs: 3,
      stardust: 30,
      foxTrust: 10,
      startedAt: null,
      flags: {},
      layout: generateRunLayout(this.meta?.loopCount || 1),
    };
  }

  createFreshMeta() {
    return {
      loopCount: 1,
      endingsUnlocked: [],
      knownCodes: [],
      knownRecipes: [],
      carryoverItems: [],
      discoveredCards: [],
      secretsFound: [],
      inspectedObjects: [],
      backroomsUnlocked: false,
      muted: false,
    };
  }

  // Convenience getters so scene/dialogue code can write `state.legs` instead of `state.run.legs`.
  get currentScene() {
    return this.run.currentScene;
  }

  get inventory() {
    return this.run.inventory;
  }

  get selectedItem() {
    return this.run.selectedItem;
  }

  get equippedCosmetic() {
    return this.run.equippedCosmetic;
  }

  get legs() {
    return this.run.legs;
  }

  get stardust() {
    return this.run.stardust;
  }

  get foxTrust() {
    return this.run.foxTrust;
  }

  get flags() {
    return this.run.flags;
  }

  get loopCount() {
    return this.meta.loopCount;
  }

  hasItem(itemId) {
    return this.run.inventory.includes(itemId);
  }

  addItem(itemId) {
    if (!this.hasItem(itemId)) {
      this.run.inventory.push(itemId);
      this._notifyMutation();
      return true;
    }
    return false;
  }

  removeItem(itemId) {
    const idx = this.run.inventory.indexOf(itemId);
    if (idx !== -1) {
      this.run.inventory.splice(idx, 1);
      if (this.run.selectedItem === itemId) {
        this.run.selectedItem = null;
      }
      this._notifyMutation();
      return true;
    }
    return false;
  }

  selectItem(itemId) {
    const prev = this.run.selectedItem;
    if (prev === itemId) {
      this.run.selectedItem = null;
    } else if (this.hasItem(itemId)) {
      this.run.selectedItem = itemId;
    }
    if (this.run.selectedItem !== prev) {
      this._notifyMutation({ save: false, change: true });
    }
  }

  clearSelection() {
    if (this.run.selectedItem !== null) {
      this.run.selectedItem = null;
      this._notifyMutation({ save: false, change: true });
    }
  }

  equipCosmetic(cosmeticId) {
    if (this.run.equippedCosmetic === cosmeticId) return;
    this.run.equippedCosmetic = cosmeticId;
    this._notifyMutation();
  }

  getFlag(key) {
    return this.run.flags[key];
  }

  setFlag(key, value = true) {
    // Guard against no-op writes: skipping unchanged flags avoids redundant saves & UI syncs.
    if (this.run.flags[key] === value) return;
    this.run.flags[key] = value;
    this._notifyMutation();
  }

  setScene(sceneId) {
    this.run.currentScene = sceneId;
    if (!Array.isArray(this.run.visitedScenes)) {
      this.run.visitedScenes = [this.initialScene];
    }
    if (!this.run.visitedScenes.includes(sceneId)) {
      this.run.visitedScenes.push(sceneId);
    }
    this.run.selectedItem = null;
    this._notifyMutation();
  }

  addStardust(amount) {
    if (!amount) return;
    const next = Math.max(0, this.run.stardust + amount);
    if (next === this.run.stardust) return;
    this.run.stardust = next;
    this._notifyMutation();
  }

  spendStardust(amount) {
    if (this.run.stardust < amount) return false;
    this.run.stardust -= amount;
    this._notifyMutation();
    return true;
  }

  addFoxTrust(amount) {
    if (!amount) return;
    const next = Math.max(0, this.run.foxTrust + amount);
    if (next === this.run.foxTrust) return;
    this.run.foxTrust = next;
    this._notifyMutation();
  }

  spendFoxTrust(amount) {
    if (this.run.foxTrust < amount) return false;
    this.run.foxTrust -= amount;
    this._notifyMutation();
    return true;
  }

  /**
   * Deducts one moderation strike ("Leg"). At 0 legs, triggers a permanent ban
   * that wipes all save progress and restarts the timeline cleanly.
   *
   * @returns {boolean} `true` if this strike caused a 0-leg ban.
   */
  loseLeg() {
    this.run.legs = Math.max(0, this.run.legs - 1);
    if (this.run.legs === 0) {
      this.fullHardWipe();
      this.onTimeoutBan();
      return true;
    }
    this._notifyMutation();
    return false;
  }

  hasEnding(endingId) {
    return this.meta.endingsUnlocked.includes(endingId);
  }

  hasRecipe(recipeId) {
    return Array.isArray(this.meta.knownRecipes) && this.meta.knownRecipes.includes(recipeId);
  }

  learnRecipe(recipeId) {
    if (!Array.isArray(this.meta.knownRecipes)) {
      this.meta.knownRecipes = [];
    }
    if (recipeId && !this.meta.knownRecipes.includes(recipeId)) {
      this.meta.knownRecipes.push(recipeId);
      this._notifyMutation();
      return true;
    }
    return false;
  }

  learnCode(code) {
    if (code && !this.meta.knownCodes.includes(code)) {
      this.meta.knownCodes.push(code);
      this._notifyMutation();
    }
  }

  hasKnownCode(code) {
    return this.meta.knownCodes.includes(code);
  }

  addCarryoverItem(itemId) {
    if (itemId && !this.meta.carryoverItems.includes(itemId)) {
      this.meta.carryoverItems.push(itemId);
      this._notifyMutation();
    }
  }

  unlockCard(cardId) {
    if (cardId && !this.meta.discoveredCards.includes(cardId)) {
      this.meta.discoveredCards.push(cardId);
      this.invalidateCompletionStats();
      this._notifyMutation();
      return true;
    }
    return false;
  }

  hasCard(cardId) {
    return this.meta.discoveredCards.includes(cardId);
  }

  unlockSecret(secretId) {
    if (secretId && !this.meta.secretsFound.includes(secretId)) {
      this.meta.secretsFound.push(secretId);
      this.invalidateCompletionStats();
      this._notifyMutation();
      return true;
    }
    return false;
  }

  hasSecret(secretId) {
    return this.meta.secretsFound.includes(secretId);
  }

  recordInspection(objectKey) {
    if (objectKey && !this.meta.inspectedObjects.includes(objectKey)) {
      this.meta.inspectedObjects.push(objectKey);
      this.invalidateCompletionStats();
      this._notifyMutation();
      return true;
    }
    return false;
  }

  getTaskProgress() {
    const layout = this.run.layout || {};
    const routeTasks = Array.isArray(layout.routeTasks) ? layout.routeTasks : [];
    const evaluated = routeTasks.map((t) => {
      let done = false;
      if (t.flagKey) {
        done = Boolean(this.getFlag(t.flagKey));
      } else if (t.itemKey) {
        done = this.hasItem(t.itemKey) || Boolean(this.getFlag('sanctuaryGateOpen'));
      }
      return { ...t, done };
    });
    const done = evaluated.filter((t) => t.done).length;
    return {
      done,
      total: evaluated.length,
      tasks: evaluated,
      routeId: layout.endingRoute || 'broadcast_overload',
      routeTitle: layout.endingRouteTitle || 'Broadcast Overload Protocol',
    };
  }

  checkRouteCompletion() {
    const tp = this.getTaskProgress();
    if (tp.total > 0 && tp.done >= tp.total && !this.getFlag('routeTasksComplete')) {
      this.batch(() => {
        this.setFlag('routeTasksComplete', true);
        this.setFlag('elevatorUnlocked', true);
        if (tp.routeId === 'power_cascade') {
          this.setFlag('sanctuaryGateOpen', true);
        }
      });
      return true;
    }
    return false;
  }

  /**
   * Computes 100% completion metrics across endings, cards, secrets, and FAAC inspects.
   * Cached so `SceneRenderer` can check `readyForBackrooms` at 30 FPS with zero allocation.
   */
  getCompletionStats() {
    if (this._completionStatsCache) {
      return this._completionStatsCache;
    }
    const endingsCount = REQUIRED_ENDINGS.filter((e) => this.hasEnding(e)).length;
    const cardsCount = this.meta.discoveredCards.length;
    const secretsCount = REQUIRED_SECRETS.filter((s) => this.hasSecret(s)).length;
    const inspectCount = this.meta.inspectedObjects.length;
    const inspectGoal = INSPECT_GOAL;

    const total = REQUIRED_ENDINGS.length + TOTAL_TRADING_CARDS + REQUIRED_SECRETS.length + 1;
    const done =
      endingsCount +
      Math.min(cardsCount, TOTAL_TRADING_CARDS) +
      secretsCount +
      (inspectCount >= inspectGoal ? 1 : 0);

    const percent = Math.round((done / total) * 100);
    const readyForBackrooms =
      endingsCount === REQUIRED_ENDINGS.length &&
      cardsCount >= TOTAL_TRADING_CARDS &&
      secretsCount === REQUIRED_SECRETS.length &&
      inspectCount >= inspectGoal;

    this._completionStatsCache = {
      percent,
      endingsCount,
      endingsTotal: REQUIRED_ENDINGS.length,
      cardsCount,
      cardsTotal: TOTAL_TRADING_CARDS,
      secretsCount,
      secretsTotal: REQUIRED_SECRETS.length,
      inspectCount,
      inspectGoal,
      readyForBackrooms,
    };
    return this._completionStatsCache;
  }

  /**
   * Hidden QA/testing helper used by the secret testing code to grant
   * 100% completion and unlock `#the-backrooms` without altering normal gameplay.
   *
   * @param {string[]} [cardIds=[]] - All collectible trading card IDs to unlock.
   * @returns {ReturnType<GameState['getCompletionStats']>}
   */
  unlock100PercentForTesting(cardIds = []) {
    this.batch(() => {
      for (const endingId of REQUIRED_ENDINGS) {
        if (!this.meta.endingsUnlocked.includes(endingId)) {
          this.meta.endingsUnlocked.push(endingId);
        }
      }

      for (const cardId of cardIds) {
        if (cardId && !this.meta.discoveredCards.includes(cardId)) {
          this.meta.discoveredCards.push(cardId);
        }
      }

      for (const secretId of REQUIRED_SECRETS) {
        if (!this.meta.secretsFound.includes(secretId)) {
          this.meta.secretsFound.push(secretId);
        }
      }

      let idx = 1;
      while (this.meta.inspectedObjects.length < INSPECT_GOAL) {
        const key = `dev_inspect_${idx}`;
        idx += 1;
        if (!this.meta.inspectedObjects.includes(key)) {
          this.meta.inspectedObjects.push(key);
        }
      }

      this.meta.backroomsUnlocked = true;
      this.invalidateCompletionStats();
      this._notifyMutation();
    });

    this.saveNow();
    return this.getCompletionStats();
  }

  /**
   * Unlocks an ending, persists meta-knowledge, increments Loop count,
   * and starts a fresh run carrying over meta items.
   *
   * @param {string} endingId
   */
  triggerTimelineReset(endingId) {
    this.batch(() => {
      if (endingId && !this.meta.endingsUnlocked.includes(endingId)) {
        this.meta.endingsUnlocked.push(endingId);
      }

      if (endingId === 'ending_a') {
        this.learnCode('LOBBY-TILE-07');
        this.learnCode('FROST-ADMIN-1234');
        this.addCarryoverItem('old_memory_log');
      } else if (endingId === 'ending_b') {
        this.learnCode('LOBBY-TILE-07');
        this.learnCode('FROST-ADMIN-1234');
        this.learnCode('FAAC-1997-ORIG');
        this.addCarryoverItem('master_override_usb');
        this.addCarryoverItem('memory_crystal');
      } else if (endingId === 'ending_c') {
        this.learnCode('FAAC-1997-ORIG');
      }

      this.meta.loopCount += 1;
      this.run = this.createFreshRun();

      // Inject persistent meta carryover items into the new timeline's inventory.
      for (const itemId of this.meta.carryoverItems) {
        if (!this.run.inventory.includes(itemId)) {
          this.run.inventory.push(itemId);
        }
      }

      this.invalidateCompletionStats();
    });

    this.saveNow();
  }

  fullHardWipe() {
    if (this._saveTimer !== null) {
      window.clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    this.meta = this.createFreshMeta();
    this.run = this.createFreshRun();
    this.invalidateCompletionStats();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures in locked-down iframes.
    }
    this.onHardWipe();
    this.onChange();
  }

  saveNow() {
    if (this._saveTimer !== null) {
      window.clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ run: this.run, meta: this.meta })
      );
    } catch {
      // Ignore storage failures in locked-down iframes.
    }
  }

  /**
   * Debounced save: waits 80ms after the last change before writing to `localStorage`
   * so rapid consecutive updates only serialize JSON once.
   */
  save() {
    if (this._saveTimer !== null) return;
    this._saveTimer = window.setTimeout(() => {
      this._saveTimer = null;
      this.saveNow();
    }, 80);
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return false;

      if (parsed.meta && typeof parsed.meta === 'object') {
        this.meta = {
          ...this.createFreshMeta(),
          ...parsed.meta,
          endingsUnlocked: Array.isArray(parsed.meta.endingsUnlocked) ? parsed.meta.endingsUnlocked : [],
          // `new Set(...)` deduplicates codes after normalizing legacy 'FAAC-1998-ORIG'.
          knownCodes: Array.isArray(parsed.meta.knownCodes)
            ? [
                ...new Set(
                  parsed.meta.knownCodes.map((c) =>
                    c === 'FAAC-1998-ORIG' ? 'FAAC-1997-ORIG' : c
                  )
                ),
              ]
            : [],
          knownRecipes: Array.isArray(parsed.meta.knownRecipes) ? parsed.meta.knownRecipes : [],
          carryoverItems: Array.isArray(parsed.meta.carryoverItems) ? parsed.meta.carryoverItems : [],
          discoveredCards: Array.isArray(parsed.meta.discoveredCards) ? parsed.meta.discoveredCards : [],
          secretsFound: Array.isArray(parsed.meta.secretsFound) ? parsed.meta.secretsFound : [],
          inspectedObjects: Array.isArray(parsed.meta.inspectedObjects) ? parsed.meta.inspectedObjects : [],
        };
      }
      if (parsed.run && typeof parsed.run === 'object') {
        const fresh = this.createFreshRun();
        this.run = {
          ...fresh,
          ...parsed.run,
          inventory: Array.isArray(parsed.run.inventory) ? parsed.run.inventory : [],
          visitedScenes: Array.isArray(parsed.run.visitedScenes)
            ? parsed.run.visitedScenes
            : [parsed.run.currentScene || this.initialScene],
          flags: parsed.run.flags && typeof parsed.run.flags === 'object' ? parsed.run.flags : {},
          layout:
            parsed.run.layout &&
            parsed.run.layout.hubCacheMap &&
            parsed.run.layout.worldStashMap &&
            parsed.run.layout.roomSlotOrder &&
            parsed.run.layout.hubExits &&
            parsed.run.layout.overrideConfig &&
            parsed.run.layout.stationTasks &&
            parsed.run.layout.routeTasks
              ? parsed.run.layout
              : fresh.layout,
        };
        if (!Array.isArray(parsed.meta?.knownRecipes)) {
          const itemToRecipe = {
            emergency_override_link: 'recipe_override_link',
            archival_gift_box: 'recipe_gift_box',
            fake_admin_pass: 'recipe_fake_admin',
            legacy_admin_pass: 'recipe_legacy_admin',
            cozy_coaxing_kit: 'recipe_cozy_kit',
            peace_offering_package: 'recipe_peace_offering',
            underground_archive_pass: 'recipe_archive_pass',
            mystery_disguise: 'recipe_mystery_disguise',
            restored_master_key: 'recipe_restored_key',
          };
          this.batch(() => {
            if (this.getFlag('hubPowerRestored')) {
              this.learnRecipe('recipe_override_link');
            }
            for (const [itemId, recipeId] of Object.entries(itemToRecipe)) {
              if (this.hasItem(itemId)) {
                this.learnRecipe(recipeId);
              }
            }
          });
        }
        this.healStarterSoftlock();
      }
      this.invalidateCompletionStats();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Self-heals any corrupted/softlocked save where all 3 #general starter caches
   * were marked searched without granting Festive Fairy Lights or Broken Server Cable.
   */
  healStarterSoftlock() {
    if (this.run.flags.hubPowerRestored || this.hasItem('emergency_override_link')) {
      return;
    }
    const allHubSearched =
      this.run.flags.searched_hub_server_rack &&
      this.run.flags.searched_hub_gift_crate &&
      this.run.flags.searched_hub_cable_pile;
    const missingPart =
      !this.hasItem('festive_fairy_lights') || !this.hasItem('broken_server_cable');
    if (allHubSearched && missingPart) {
      delete this.run.flags.searched_hub_server_rack;
      delete this.run.flags.searched_hub_gift_crate;
      delete this.run.flags.searched_hub_cable_pile;
      this.saveNow();
    }
  }

  /**
   * Sends a milestone event to the embedding host page (`embed.js`) via `postMessage`.
   * Skips sending when running standalone (not inside an iframe).
   */
  notifyParent(event, payload = {}) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          {
            source: 'kiis-christmas-story',
            event,
            loopCount: this.meta.loopCount,
            endingsUnlocked: [...this.meta.endingsUnlocked],
            ...payload,
          },
          '*'
        );
      }
    } catch {
      // Ignore cross-origin postMessage restrictions.
    }
  }
}
