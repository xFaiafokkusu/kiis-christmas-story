import { generateRunLayout } from './RunRandomizer.js';

const STORAGE_KEY = 'kiichan_christmas_crisis_v1';

const REQUIRED_ENDINGS = ['ending_a', 'ending_b', 'ending_c'];
const TOTAL_TRADING_CARDS = 8;
const REQUIRED_SECRETS = ['gustavo_spotted', 'antonio_visited', 'fox_god_blessing', 'maid_charm_used', 'voice_trivia_cleared'];

/**
 * Separates single-loop `run` state from persistent `meta` timeline state.
 * Safely handles localStorage inside sandboxed iframes and emits postMessages.
 */
export class GameState {
  /**
   * @param {object} options
   * @param {string} options.initialScene
   * @param {() => void} [options.onChange]
   * @param {() => void} [options.onTimeoutBan]
   * @param {() => void} [options.onHardWipe]
   */
  constructor({ initialScene, onChange, onTimeoutBan, onHardWipe }) {
    this.initialScene = initialScene;
    this.onChange = onChange || (() => {});
    this.onTimeoutBan = onTimeoutBan || (() => {});
    this.onHardWipe = onHardWipe || (() => {});

    this.meta = this.createFreshMeta();
    this.run = this.createFreshRun();
    this._saveTimer = null;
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

  // Convenience getters so scene/dialogue code stays concise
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
      this.save();
      this.onChange();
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
      this.save();
      this.onChange();
      return true;
    }
    return false;
  }

  selectItem(itemId) {
    if (this.run.selectedItem === itemId) {
      this.run.selectedItem = null;
    } else if (this.hasItem(itemId)) {
      this.run.selectedItem = itemId;
    }
    this.onChange();
  }

  clearSelection() {
    if (this.run.selectedItem !== null) {
      this.run.selectedItem = null;
      this.onChange();
    }
  }

  equipCosmetic(cosmeticId) {
    this.run.equippedCosmetic = cosmeticId;
    this.save();
    this.onChange();
  }

  getFlag(key) {
    return this.run.flags[key];
  }

  setFlag(key, value = true) {
    this.run.flags[key] = value;
    this.save();
    this.onChange();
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
    this.save();
    this.onChange();
  }

  addStardust(amount) {
    this.run.stardust = Math.max(0, this.run.stardust + amount);
    this.save();
    this.onChange();
  }

  spendStardust(amount) {
    if (this.run.stardust < amount) return false;
    this.run.stardust -= amount;
    this.save();
    this.onChange();
    return true;
  }

  addFoxTrust(amount) {
    this.run.foxTrust = Math.max(0, this.run.foxTrust + amount);
    this.save();
    this.onChange();
  }

  spendFoxTrust(amount) {
    if (this.run.foxTrust < amount) return false;
    this.run.foxTrust -= amount;
    this.save();
    this.onChange();
    return true;
  }

  /**
   * Deducts one moderation strike ("Leg"). At 0 legs, triggers a permanent ban
   * that wipes all save progress and restarts the timeline cleanly.
   */
  loseLeg() {
    this.run.legs = Math.max(0, this.run.legs - 1);
    if (this.run.legs === 0) {
      this.fullHardWipe();
      this.onTimeoutBan();
      return true;
    }
    this.save();
    this.onChange();
    return false;
  }

  restoreLegs(count = 3) {
    this.run.legs = count;
    this.save();
    this.onChange();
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
      this.save();
      this.onChange();
      return true;
    }
    return false;
  }

  learnCode(code) {
    if (code && !this.meta.knownCodes.includes(code)) {
      this.meta.knownCodes.push(code);
      this.save();
      this.onChange();
    }
  }

  hasKnownCode(code) {
    return this.meta.knownCodes.includes(code);
  }

  addCarryoverItem(itemId) {
    if (itemId && !this.meta.carryoverItems.includes(itemId)) {
      this.meta.carryoverItems.push(itemId);
      this.save();
      this.onChange();
    }
  }

  unlockCard(cardId) {
    if (cardId && !this.meta.discoveredCards.includes(cardId)) {
      this.meta.discoveredCards.push(cardId);
      this.save();
      this.onChange();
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
      this.save();
      this.onChange();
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
      this.save();
      this.onChange();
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
      this.setFlag('routeTasksComplete', true);
      this.setFlag('elevatorUnlocked', true);
      if (tp.routeId === 'power_cascade') {
        this.setFlag('sanctuaryGateOpen', true);
      }
      return true;
    }
    return false;
  }

  getCompletionStats() {
    const endingsCount = REQUIRED_ENDINGS.filter((e) => this.hasEnding(e)).length;
    const cardsCount = this.meta.discoveredCards.length;
    const secretsCount = REQUIRED_SECRETS.filter((s) => this.hasSecret(s)).length;
    const inspectCount = this.meta.inspectedObjects.length;
    const inspectGoal = 12;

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

    return {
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
  }

  /**
   * Unlocks an ending, persists meta-knowledge, increments Loop count,
   * and starts a fresh run carrying over meta items.
   */
  triggerTimelineReset(endingId) {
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

    // Inject persistent meta carryover items into the new timeline's inventory
    for (const itemId of this.meta.carryoverItems) {
      if (!this.run.inventory.includes(itemId)) {
        this.run.inventory.push(itemId);
      }
    }

    this.saveNow();
    this.onChange();
  }

  fullHardWipe() {
    if (this._saveTimer !== null) {
      window.clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    this.meta = this.createFreshMeta();
    this.run = this.createFreshRun();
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
          if (this.getFlag('hubPowerRestored')) {
            this.learnRecipe('recipe_override_link');
          }
          for (const [itemId, recipeId] of Object.entries(itemToRecipe)) {
            if (this.hasItem(itemId)) {
              this.learnRecipe(recipeId);
            }
          }
        }
        this.healStarterSoftlock();
      }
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

  notifyParent(event, payload = {}) {
    try {
      if (window.parent) {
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
