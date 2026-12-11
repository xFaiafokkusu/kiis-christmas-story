/**
 * ============================================================================
 * ModalsManager.js — Central Modal Controller, Registry & Sandbox Proxy
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Controls every modal popup in the game: Crafting Bench, KiichuBot console,
 *   Image Viewer, Community Shops, all 22 Minigames, Backrooms Arcade/Logs,
 *   Security Keypads, Permadeath Ban screen, and Endings A/B/C/Backrooms.
 *
 * HOW IT CONNECTS:
 *   Created in `js/main.js` and invoked by `DialogueManager`, `SceneManager`,
 *   and `KiichuBot`.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Unified Registry (`MINIGAME_REGISTRY`) — one lookup object maps every
 *      minigame ID to its title, description, and render function (zero drift!).
 *   2. Adapter / Sandbox Proxy (`createPracticeState`) — wraps `GameState` with
 *      JS getters + harmless no-op mutators so all 22 minigames run safely
 *      inside the Backrooms Arcade without losing Legs or altering saves!
 *   3. Lifecycle Cleanup (`cleanupFn`) — every modal can return a teardown
 *      function that cancels timers/listeners as soon as the modal closes.
 *   4. Focus Restoration — saving `document.activeElement` before opening a
 *      modal and restoring focus when it closes (good accessibility!).
 * ============================================================================
 */

import { CRAFTING_RECIPES, ITEMS, SHOPS } from '../data/items.js';
import { isMobileDevice } from '../engine/DeviceDetect.js';
import { renderAssetLockerMinigame } from '../minigames/AssetLockerMinigame.js';
import { renderBotOverrideMinigame } from '../minigames/BotOverrideMinigame.js';
import { renderKeypadModal, renderServerOverride } from '../minigames/OverrideMinigame.js';
import { renderStreamKeyMinigame } from '../minigames/StreamKeyMinigame.js';
import {
  renderCalibrateDistributor,
  renderCardSwipe,
  renderSimonMemory,
  renderWirePatch,
} from '../minigames/TaskMinigames.js';
import {
  renderCleanVent,
  renderClearSpam,
  renderFuelCocoa,
  renderUploadOverlays,
} from '../minigames/TaskMinigamesExtra.js';
import {
  renderBalanceThermostat,
  renderMatchEmotes,
  renderNumberPad,
  renderPrimeLights,
  renderStabilizeCamera,
  renderTuneRadio,
  renderWhackGremlins,
  renderWrapPresents,
} from '../minigames/TaskMinigamesParty.js';
import { renderTetrioSprint, renderVoiceTrivia } from '../minigames/VoiceLoungeMinigames.js';
import { renderKiichuBot } from './KiichuBot.js';

const GITHUB_REPO_URL = 'https://github.com/xFaiafokkusu/kiis-christmas-story';

const SPECIAL_THANKS = [
  {
    name: 'Kiichan',
    role: 'Inspiration, heart of the story & star of the Christmas stream',
  },
  {
    name: 'Project Contributors & Helpers',
    role: 'Everyone who helped brainstorm ideas, share community lore, fine-tune characters & Easter eggs, playtest builds, and give feedback throughout the project',
  },
  {
    name: 'Community Cast & Lorekeepers',
    role: 'Firefox, FAAC, Orlando, nibarder, Miya, Raeka, aneno, Timeless, bossman, Koyi, Striker, sans, kasako, BQ, sir Grass, bacon, Gustavo & ANTonio 🐜',
  },
  {
    name: 'You, the Player',
    role: 'Thank you for exploring every randomized timeline and reaching 100% completion!',
  },
];

// Single unified registry for all 22 minigames (drives both the Arcade catalog & modal launcher).
const MINIGAME_GROUPS = [
  {
    section: 'Featured & Story Minigames (6)',
    items: [
      { id: 'tetrio', title: 'TETR.IO Sprint Cabinet', desc: '15-line sprint (10 mobile), rising garbage', render: renderTetrioSprint },
      { id: 'voice_trivia', title: 'Voice Lounge Trivia — DJ bossman', desc: '6 timed community & LoL questions', render: renderVoiceTrivia },
      { id: 'stream_key', title: 'Stream Key Decryption', desc: '3-band voice waveform tuner', render: renderStreamKeyMinigame },
      { id: 'asset_locker', title: 'Asset Locker Sorting', desc: 'Rapid holiday file sorting', render: renderAssetLockerMinigame },
      { id: 'bot_override', title: 'Discord Bot Override', desc: '4×4 conduit routing puzzle', render: renderBotOverrideMinigame },
      { id: 'server_override', title: 'Multi-Tiered Server Override Console', desc: '3-phase finale console (token: FAAC-1997-ORIG)', render: renderServerOverride },
    ],
  },
  {
    section: 'Server Task Minigames (16)',
    items: [
      { id: 'wire_patch', title: 'Fix Server Wiring', desc: 'Match all 4 color-coded server cables', render: renderWirePatch },
      { id: 'card_swipe', title: 'Mod ID Card Swipe', desc: 'Swipe card at just the right speed', render: renderCardSwipe },
      { id: 'simon_memory', title: 'Server Reactor Sequence', desc: 'Repeat the flashing reactor pattern', render: renderSimonMemory },
      { id: 'calibrate_distributor', title: 'Sync Holiday Bitrate', desc: 'Lock 3 moving distributor gauges', render: renderCalibrateDistributor },
      { id: 'clear_spam', title: 'Purge Spam Bots', desc: 'Click all 10 red spam bots without bonking friends', render: renderClearSpam },
      { id: 'fuel_cocoa', title: 'Brew Holiday Cocoa', desc: 'Hold to pour cocoa precisely into the target band', render: renderFuelCocoa },
      { id: 'upload_overlays', title: 'Upload Holiday Pack', desc: 'Stabilize packet bursts while uploading', render: renderUploadOverlays },
      { id: 'clean_vent', title: 'Defrost Emote Vent', desc: 'Clear frost & stuck notes from the cooling vent', render: renderCleanVent },
      { id: 'number_pad', title: 'Unlock Server Manifold', desc: 'Tap numbers 1–10 in ascending order', render: renderNumberPad },
      { id: 'prime_lights', title: 'Light Holiday Tree', desc: 'Power all 7 bulbs across the tree circuit', render: renderPrimeLights },
      { id: 'match_emotes', title: 'Match Community Emotes', desc: 'Flip cards to pair all community emotes', render: renderMatchEmotes },
      { id: 'stabilize_camera', title: 'Center VTuber Tracker', desc: 'Lock onto the drifting crosshair 3 times', render: renderStabilizeCamera },
      { id: 'tune_radio', title: 'Tune North Pole Radio', desc: 'Dial frequency and fine-tune to crystal clear', render: renderTuneRadio },
      { id: 'wrap_presents', title: 'Wrap Community Gifts', desc: 'Step through Box, Wrap, Ribbon & Tag in order', render: renderWrapPresents },
      { id: 'whack_gremlins', title: 'Bonk Chat Gremlins', desc: 'Whack 8 popping chat gremlins before they vanish', render: renderWhackGremlins },
      { id: 'balance_thermostat', title: 'Defrost Server Thermostat', desc: 'Balance warmer & cooler toggles to hit target °C', render: renderBalanceThermostat },
    ],
  },
];

const MINIGAME_BY_ID = new Map(
  MINIGAME_GROUPS.flatMap((group) => group.items.map((item) => [item.id, item]))
);

const BACKROOMS_CHAT_SHOTS = [
  {
    title: 'Kiwi Akeywa — 15:17',
    src: './assets/images/chat-log-kiwi-bark.png',
    caption: 'do u wanna hear me bark',
    alt: 'Kiwi Akeywa Discord message: do u wanna hear me bark',
  },
  {
    title: 'Kiwi Akeywa — 09:49',
    src: './assets/images/chat-log-kiwi-american.png',
    caption: 'SORRY IM AMERICAN',
    alt: 'Kiwi Akeywa Discord message: SORRY IM AMERICAN',
  },
  {
    title: '[BOK] Henchii — 11:56 AM',
    src: './assets/images/chat-log-henchii-floor.png',
    caption: 'The floor is the floor man / But if youre asking about sleeping on hardwood, then sometimes sure / I like it when its cold',
    alt: '[BOK] Henchii Discord message about sleeping on cold hardwood floor',
  },
  {
    title: 'Henwy Twan 🍣 — 24/10/2022 14:58',
    src: './assets/images/chat-log-henwy-gustavo.png',
    caption: 'So Seed wanted me to become Gustavo and I told him I would only do it if he got 10 more people',
    alt: 'Henwy Twan Discord message about Seed wanting him to become Gustavo',
  },
  {
    title: '[KLF/SEKS] Masha Kujou (Xav)',
    src: './assets/images/chat-log-xav-phase.png',
    caption: '@Kiwi Akeywa initiate "Fuck" phase rn / become The Fuck again',
    alt: '[KLF/SEKS] Masha Kujou (Xav) Discord message to @Kiwi Akeywa',
  },
  {
    title: 'The Fuck 👑 — Welcome @Firefox',
    src: './assets/images/chat-log-welcome-firefox.png',
    caption: "Hello @Firefox, Welcome to Kiichan's Fox Den! Feel free to keep up with Kiichan's latest updates and hang out with the community!",
    alt: 'Welcome banner from The Fuck greeting @Firefox to Kiichan Fox Den',
  },
  {
    title: 'Tier List — Wholesome: faia',
    src: './assets/images/chat-log-wholesome-faia.png',
    caption: 'Wholesome tier: faia',
    alt: 'Community tier list placing faia in the Wholesome tier',
  },
  {
    title: '🍣 SUSHI (HEAD MODS) — FAAC, Henry, Seed',
    src: './assets/images/chat-log-head-mods.png',
    caption: 'love you guys ❤️',
    displayCaption: 'love you guys ❤️',
    alt: 'SUSHI (HEAD MODS) list showing FAAC, Henry, and Seed',
  },
];

const ENDING_INFO = {
  ending_a: {
    title: 'Ending A: The Mod Enforcer Scapegoat',
    desc: 'Seed took the blame and Henry aired a cold corporate broadcast. However, you recovered Seed’s encrypted logbook containing the Lobby Trapdoor code (LOBBY-TILE-07) and Henry’s office pass (FROST-ADMIN-1234)!',
    nextHint: 'Begin Loop 2 to unlock the Lobby Trapdoor shortcut!',
  },
  ending_b: {
    title: "Ending B: The Manager's Secret Agenda",
    desc: 'You exposed Henry’s corporate conspiracy, triggering an Emergency Server Hard Reset! Before the world wiped, Firefox extracted the Master Override USB Key and revealed FAAC’s legacy terminal in #mod-sanctuary.',
    nextHint: 'Begin Loop 3 armed with the Master Override USB Key to reach the True Ending!',
  },
  ending_c: {
    title: 'Ending C: The Ultimate Holiday Miracle (True Ending!)',
    desc: 'With Seed redeemed, FAAC’s legacy override firing, BQ & sir Grass radiating Fox God energy, and Firefox shattering the frame, Kiichan’s legendary Christmas stream goes live with the whole community!',
    nextHint: 'Achieve 100% completion (check !profile in #kiichu-bot) to unlock The Backrooms endgame & True Credits Finale behind FAAC’s terminal!',
  },
};

// Data-driven reward table for the 5 randomized terminal stations.
const STATION_REWARDS = {
  stream_key_console: {
    flag: 'streamKeyDecrypted',
    items: ['memory_crystal'],
    stardust: 20,
    card: 'card_kiichan_eve',
    msg: 'Terminal 01 cleared! +Memory Crystal & +20 Stardust',
  },
  asset_locker_terminal: {
    flag: 'assetLockerSorted',
    items: ['mod_badge', 'glitch_dust'],
    stardust: 20,
    recipe: 'recipe_fake_admin',
    msg: 'Locker terminal cleared! +Mod Badge Fragment, +Glitch Dust, +20 Stardust',
  },
  mod_bot_firewall: {
    flag: 'botOverrideCleared',
    items: ['mod_badge', 'glitch_dust'],
    stardust: 15,
    recipe: 'recipe_fake_admin',
    msg: 'Security node cleared! +Mod Badge Fragment, +Glitch Dust, +15 Stardust',
  },
  archive_task_panel: {
    flag: 'archiveTaskDone',
    stardust: 15,
    foxTrust: 5,
    msg: 'Archive task complete! +15 Stardust & +5 Fox Trust',
  },
  sanctuary_task_panel: {
    flag: 'sanctuaryTaskDone',
    stardust: 20,
    foxTrust: 5,
    msg: 'Sanctuary audit complete! +20 Stardust & +5 Fox Trust',
  },
};

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export class ModalsManager {
  constructor({ state, audio, dialogue, elements, loadScene, refreshScene, toast }) {
    this.state = state;
    this.audio = audio;
    this.dialogue = dialogue;
    this.el = elements;
    this.loadScene = loadScene;
    this.refreshScene = refreshScene;
    this.toast = toast;
    this.cleanupFn = null;
    this.locked = false;
    this.arcadeTested = new Set();
    this.cheatTimers = new Map();
    this._previousFocus = null;

    this.el.closeBtn.addEventListener('click', () => this.close());
    this.el.backdrop.addEventListener('click', (e) => {
      // Only dismiss when clicking the dimmed backdrop itself, not inside `#modal-window`.
      if (e.target === this.el.backdrop) this.close();
    });
  }

  open(title, renderFn, { locked = false } = {}) {
    if (this.el.backdrop.classList.contains('hidden')) {
      this._previousFocus = document.activeElement;
    }
    this.runCleanup();
    this.locked = Boolean(locked);
    this.el.closeBtn.classList.toggle('hidden', this.locked);
    this.el.title.textContent = title;
    this.el.body.replaceChildren();
    this.el.backdrop.classList.remove('hidden');
    const maybeCleanup = renderFn(this.el.body);
    if (typeof maybeCleanup === 'function') {
      this.cleanupFn = maybeCleanup;
    }
  }

  close(force = false) {
    if (this.locked && !force) return;
    if (force) {
      this.clearCheatTimers();
    }
    this.locked = false;
    this.el.closeBtn.classList.remove('hidden');
    this.runCleanup();
    this.el.backdrop.classList.add('hidden');
    this.el.body.replaceChildren();
    if (this._previousFocus && typeof this._previousFocus.focus === 'function' && this._previousFocus.isConnected) {
      this._previousFocus.focus();
    }
    this._previousFocus = null;
  }

  runCleanup() {
    if (this.cleanupFn) {
      this.cleanupFn();
      this.cleanupFn = null;
    }
  }

  _setCheatTimer(key, ms, fn) {
    if (this.cheatTimers.has(key)) {
      window.clearTimeout(this.cheatTimers.get(key));
    }
    const id = window.setTimeout(() => {
      this.cheatTimers.delete(key);
      fn();
    }, ms);
    this.cheatTimers.set(key, id);
  }

  clearCheatTimers() {
    for (const id of this.cheatTimers.values()) {
      window.clearTimeout(id);
    }
    this.cheatTimers.clear();
    const stage = this.el.gameStage || document.getElementById('game-stage');
    const viewport = this.el.sceneViewport || document.getElementById('scene-viewport');
    stage?.classList.remove('patriot-mode');
    viewport?.classList.remove('upside-down-gag');
  }

  openCrafting() {
    this.open('Meme & Relic Crafting Bench', (body) => {
      const render = () => {
        const visibleRecipes = CRAFTING_RECIPES.filter((r) =>
          this.state.hasRecipe(r.id)
        );

        body.innerHTML =
          visibleRecipes.length === 0
            ? `
          <p style="margin-top:0;color:#cbd5e1;">Combine items in your bag to craft useful tools and community gifts.</p>
          <div class="panel-card" style="padding:14px;text-align:center;color:#94a3b8;">
            No crafting recipes discovered yet! Explore rooms and talk to friends—recipes appear here once someone mentions them.
          </div>
        `
            : `
          <p style="margin-top:0;color:#cbd5e1;">Combine discovered recipes using items in your bag. New recipes appear here as friends mention them!</p>
          <div class="recipe-list">
            ${visibleRecipes.map((r) => {
              const out = ITEMS[r.result];
              const canCraft =
                !this.state.hasItem(r.result) &&
                r.ingredients.every((id) => this.state.hasItem(id));
              const alreadyHave = this.state.hasItem(r.result);
              const ingHtml = r.ingredients
                .map((id) => {
                  const item = ITEMS[id];
                  const ok = this.state.hasItem(id);
                  return `<span style="color:${ok ? '#34d399' : '#94a3b8'}">${ok ? '✓' : '•'} ${item.icon} ${item.name}</span>`;
                })
                .join('<br/>');

              return `
                <div class="panel-card">
                  <strong>${out.icon} ${out.name}</strong>
                  <span style="font-size:11px;color:#94a3b8;">${r.hint}</span>
                  <div style="font-size:12px;">${ingHtml}</div>
                  <button type="button" class="btn-primary craft-btn" data-id="${r.id}" ${canCraft ? '' : 'disabled'}>
                    ${alreadyHave ? 'In Bag' : canCraft ? 'Craft Item' : 'Need Ingredients'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        `;

        // Delegate clicks to `.recipe-list` (destroyed cleanly on each re-render / close).
        body.querySelector('.recipe-list')?.addEventListener('click', (event) => {
          const btn = event.target.closest('.craft-btn');
          if (!btn || btn.disabled) return;
          const recipe = CRAFTING_RECIPES.find((r) => r.id === btn.dataset.id);
          if (!recipe) return;
          this.state.batch(() => {
            for (const id of recipe.ingredients) {
              this.state.removeItem(id);
            }
            this.state.addItem(recipe.result);
          });
          this.audio.playCraft();
          this.toast(`Crafted: ${ITEMS[recipe.result].name}`);
          render();
        });
      };
      render();
    });
  }

  openKiichuBot() {
    // Return the cleanup function from `renderKiichuBot` so closing cancels pending scroll RAFs!
    this.open('#kiichu-bot — KiichuGacha APP', (body) =>
      renderKiichuBot(body, {
        state: this.state,
        audio: this.audio,
        toast: this.toast,
        modals: this,
        triggerCheat: (cheatId) => this.triggerHumorousCheat(cheatId),
      })
    );
  }

  openImageModal({ title, src, caption = '', alt = '' }) {
    const safeTitle = escapeHtml(title);
    const safeSrc = escapeHtml(src);
    const safeCaption = escapeHtml(caption);
    const safeAlt = escapeHtml(alt || title);

    this.open(title, (body) => {
      body.innerHTML = `
        <div class="easter-egg-viewer">
          ${safeCaption ? `<p class="easter-egg-caption">${safeCaption}</p>` : ''}
          <div class="easter-egg-frame">
            <img src="${safeSrc}" alt="${safeAlt}" class="easter-egg-img" />
          </div>
          <div class="easter-egg-actions">
            <a href="${safeSrc}" target="_blank" rel="noopener noreferrer" class="btn-secondary easter-egg-link">Open Full Image ↗</a>
          </div>
        </div>
      `;
    });
  }

  triggerHumorousCheat(cheatId) {
    this.close();
    this.audio.playFirefoxGlitch();
    if (cheatId === 'infinite_dust') {
      this.toast('CHEAT ACTIVATED: +999,999 ✨ Stardust!');
      this._setCheatTimer('infinite_dust', 950, () => {
        this.audio.playLegLost();
        this.dialogue.showFirefoxGlitch(
          'UPDATE: The In-Game Raccoon Tax Service audited your "+999,999 ✨" cheat and taxed 100.000% of it. Enjoy your original balance!'
        );
      });
    } else if (cheatId === 'antonio_legs') {
      this.toast('CHEAT ACTIVATED: ANTonio 6/3 Legs Mode! 🐜');
      this._setCheatTimer('antonio_legs', 950, () => {
        this.audio.playLegLost();
        this.dialogue.showFirefoxGlitch(
          'Seed’s Automod confiscated the 3 spare ant legs for failing the human verification check. Nice try though!'
        );
      });
    } else if (cheatId === 'instant_100') {
      this.audio.playSuccess();
      this.toast('SPEEDRUN WORLD RECORD: 0.01s 100%!');
      this._setCheatTimer('instant_100', 950, () => {
        this.dialogue.showFirefoxGlitch(
          'Wait—no, that’s just confetti CSS. Go clear 15 lines in TETR.IO like everyone else, champion.'
        );
      });
    } else if (cheatId === 'patriot_mode') {
      const stage = this.el.gameStage || document.getElementById('game-stage');
      stage?.classList.add('patriot-mode');
      this.toast('SIRGRASS MODE: Verified Filipino Color Boost! 🇵🇭');
      this.dialogue.showFirefoxGlitch(
        '100% REAL FACT: Star clips = islands, dress star = sun, blue eye = top stripe, red hair = bottom stripe! ✅✅✅🦅🇵🇭'
      );
      this._setCheatTimer('patriot_mode', 5000, () => stage?.classList.remove('patriot-mode'));
    } else if (cheatId === 'upside_down') {
      const viewport = this.el.sceneViewport || document.getElementById('scene-viewport');
      viewport?.classList.add('upside-down-gag');
      this.toast('CHEAT ACTIVATED: Australia Server Mirror! 🙃');
      this.dialogue.showFirefoxGlitch(
        'Whoa—Henry inverted the OBS camera scene! Fixing it in 4 seconds before Kiichan gets dizzy...'
      );
      this._setCheatTimer('upside_down', 4000, () => viewport?.classList.remove('upside-down-gag'));
    }
  }

  openShop(shopId) {
    const shop = SHOPS[shopId];
    if (!shop) return;

    const discountedId = this.state.run?.layout?.shopDiscount?.[shopId];
    const order = this.state.run?.layout?.shopOrder?.[shopId];
    const orderedOffers = order
      ? order
          .map((id) => shop.offers.find((o) => o.id === id))
          .filter(Boolean)
          .concat(shop.offers.filter((o) => !order.includes(o.id)))
      : shop.offers;

    const getEffectiveCost = (offer) => {
      if (offer.costType === 'stardust' && offer.id === discountedId) {
        return Math.max(5, offer.cost - 5);
      }
      return offer.cost;
    };

    this.open(shop.title, (body) => {
      const render = () => {
        body.innerHTML = `
          <p style="margin-top:0;color:#cbd5e1;">${shop.description}</p>
          <div class="shop-list">
            ${orderedOffers
              .map((offer) => {
                let costLabel = '';
                let canAfford = false;
                let owned = false;
                const price = getEffectiveCost(offer);
                const isSale = offer.costType === 'stardust' && offer.id === discountedId;

                if (offer.giveItem && this.state.hasItem(offer.giveItem)) owned = true;
                if (offer.giveCard && this.state.hasCard(offer.giveCard)) owned = true;

                if (offer.costType === 'stardust') {
                  costLabel = isSale
                    ? `<span style="color:#34d399;">SALE ${price} ✨</span> <s style="color:#64748b;">${offer.cost}</s>`
                    : `${price} ✨ Stardust`;
                  canAfford = this.state.stardust >= price;
                } else if (offer.costType === 'foxTrust') {
                  costLabel = `${price} 🦊 Fox Trust`;
                  canAfford = this.state.foxTrust >= price;
                } else if (offer.costType === 'item') {
                  const req = ITEMS[offer.costItem];
                  costLabel = `${req.icon} ${req.name}`;
                  canAfford = this.state.hasItem(offer.costItem);
                }

                return `
                  <div class="panel-card">
                    <strong>${offer.label}</strong>
                    <span style="color:#fde047;">Cost: ${costLabel}</span>
                    <button type="button" class="btn-primary shop-buy" data-id="${offer.id}" ${owned || !canAfford ? 'disabled' : ''}>
                      ${owned ? 'Owned' : canAfford ? 'Trade / Buy' : 'Insufficient Funds'}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;

        body.querySelector('.shop-list')?.addEventListener('click', (event) => {
          const btn = event.target.closest('.shop-buy');
          if (!btn || btn.disabled) return;
          const offer = shop.offers.find((o) => o.id === btn.dataset.id);
          if (!offer) return;
          const price = getEffectiveCost(offer);

          if (offer.costType === 'stardust' && !this.state.spendStardust(price)) return;
          if (offer.costType === 'foxTrust' && !this.state.spendFoxTrust(price)) return;
          if (offer.costType === 'item' && !this.state.removeItem(offer.costItem)) return;

          if (offer.hintText) {
            let learnedFake = false;
            let learnedDisguise = false;
            this.state.batch(() => {
              learnedFake = this.state.learnRecipe('recipe_fake_admin');
              learnedDisguise = this.state.learnRecipe('recipe_mystery_disguise');
            });
            this.close();
            this.dialogue.showQuickLine(offer.hintText, 'Timeless', '🤝');
            if (learnedFake || learnedDisguise) {
              this.toast('📜 Recipes learned: Fake Admin Pass & Mystery Disguise');
            }
            return;
          }

          this.state.batch(() => {
            if (offer.giveItem) this.state.addItem(offer.giveItem);
            if (offer.equipCosmetic) this.state.equipCosmetic(offer.equipCosmetic);
            if (offer.giveCard) this.state.unlockCard(offer.giveCard);
            if (offer.learnCode) this.state.learnCode(offer.learnCode);
          });

          this.audio.playPickup();
          this.toast(`Acquired: ${offer.label}`);
          render();
        });
      };
      render();
    });
  }

  checkRouteAndNotify() {
    if (this.state.checkRouteCompletion()) {
      this.audio.playSuccess();
      const tp = this.state.getTaskProgress();
      this.toast(
        tp.routeId === 'power_cascade'
          ? '4/4 Tasks Complete! Check the Left Ribbon for #mod-sanctuary & #admin-tower!'
          : '4/4 Lockdown Tasks Complete! Check the Left Ribbon to enter #admin-tower!'
      );
    }
  }

  completeStationTask(stationId) {
    const reward = STATION_REWARDS[stationId];
    if (reward) {
      let learnedRecipe = false;
      this.state.batch(() => {
        this.state.setFlag(reward.flag, true);
        for (const itemId of reward.items || []) {
          this.state.addItem(itemId);
        }
        if (reward.stardust) this.state.addStardust(reward.stardust);
        if (reward.foxTrust) this.state.addFoxTrust(reward.foxTrust);
        if (reward.card) this.state.unlockCard(reward.card);
        if (reward.recipe) learnedRecipe = this.state.learnRecipe(reward.recipe);
      });
      this.toast(
        learnedRecipe ? `${reward.msg} (Recipe: Fake Admin Pass)` : reward.msg
      );
    }

    this.checkRouteAndNotify();
    this.refreshScene();
  }

  /**
   * Sandbox Adapter around `GameState`: lets all 22 minigames run in Backrooms
   * Arcade practice mode without spending items, losing Legs, or saving flags.
   */
  createPracticeState() {
    const base = this.state;
    const toast = this.toast;
    return {
      get loopCount() {
        return base.loopCount;
      },
      get run() {
        return base.run;
      },
      getFlag(key) {
        return base.getFlag(key);
      },
      hasItem(id) {
        if (id === 'master_override_usb') return true;
        return base.hasItem(id);
      },
      hasKnownCode(code) {
        return base.hasKnownCode(code);
      },
      hasRecipe(recipeId) {
        return base.hasRecipe(recipeId);
      },
      learnRecipe() {
        return false;
      },
      loseLeg() {
        toast('🕹️ Arcade Sandbox: Leg strike ignored!');
        return false;
      },
      setFlag() {},
      addItem() {},
      removeItem() {
        return true;
      },
      addStardust() {},
      addFoxTrust() {},
      unlockCard() {},
      unlockSecret() {},
      learnCode() {},
      save() {},
      saveNow() {},
    };
  }

  openBackroomsChatLogs() {
    this.open('💬 Floating Historical Chat Logs', (body) => {
      body.innerHTML = `
        <div class="chat-logs-archive">
          <div class="arcade-section-title" style="margin-top:0;">★ Golden Archived Screenshots</div>
          <div class="chat-logs-shots">
            ${BACKROOMS_CHAT_SHOTS.map(
              (shot, i) => `
              <button type="button" class="panel-card chat-log-shot-card" data-shot-idx="${i}" title="Click to view full size">
                <img src="${shot.src}" alt="${escapeHtml(shot.alt)}" class="chat-log-shot-img" />
                ${shot.displayCaption ? `<span class="chat-log-shot-caption">${escapeHtml(shot.displayCaption)}</span>` : ''}
              </button>
            `
            ).join('')}
          </div>
        </div>
      `;

      body.querySelector('.chat-logs-shots')?.addEventListener('click', (event) => {
        const btn = event.target.closest('.chat-log-shot-card');
        if (!btn) return;
        const shot = BACKROOMS_CHAT_SHOTS[Number(btn.dataset.shotIdx)];
        if (!shot) return;
        this.audio.playClick();
        this.openImageModal(shot);
      });
    });
  }

  openBackroomsArcade() {
    this.open('🕹️ Backrooms Minigame Arcade (All 22 Games)', (body) => {
      const testedCount = this.arcadeTested.size;
      const sectionsHtml = MINIGAME_GROUPS.map(
        (group) => `
          <div class="arcade-section-title">${group.section}</div>
          <div class="arcade-grid">
            ${group.items
              .map((item) => {
                const tested = this.arcadeTested.has(item.id);
                return `
                  <div class="panel-card arcade-card">
                    <div class="arcade-card-info">
                      <div class="arcade-card-title">
                        <strong>${item.title}</strong>
                        ${tested ? '<span class="arcade-tested-badge">✓ Tested</span>' : ''}
                      </div>
                      <span class="arcade-card-desc">${item.desc}</span>
                    </div>
                    <button type="button" class="btn-primary arcade-play-btn" data-game="${item.id}">Play</button>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
      ).join('');

      body.innerHTML = `
        <div class="arcade-host">
          <div class="arcade-intro">
            <span><strong>Safe Sandbox Mode:</strong> Test any minigame directly from The Backrooms—zero Legs lost, no save/flag changes, and the Master Override USB Key is auto-mounted.</span>
            <span class="kb-muted">Session tested: <strong>${testedCount}/${MINIGAME_BY_ID.size}</strong></span>
          </div>
          ${sectionsHtml}
        </div>
      `;

      body.querySelector('.arcade-host')?.addEventListener('click', (event) => {
        const btn = event.target.closest('.arcade-play-btn');
        if (!btn) return;
        this.audio.playClick();
        this.openMinigame(btn.dataset.game, { practice: true, returnToArcade: true });
      });
    });
  }

  openMinigame(minigameId, { practice = false, returnToArcade = false } = {}) {
    if (minigameId === 'backrooms_arcade') {
      this.openBackroomsArcade();
      return;
    }
    if (minigameId === 'backrooms_chat_logs') {
      this.openBackroomsChatLogs();
      return;
    }

    let resolvedId = minigameId;
    let stationId = null;
    if (minigameId.startsWith('station:')) {
      stationId = minigameId.slice('station:'.length);
      resolvedId = this.state.run?.layout?.stationTasks?.[stationId] || 'wire_patch';
    }

    const entry = MINIGAME_BY_ID.get(resolvedId);
    const title = entry?.title || 'Minigame';
    const isMobile = isMobileDevice();

    const context = practice
      ? {
          isMobile,
          state: this.createPracticeState(),
          audio: this.audio,
          dialogue: this.dialogue,
          toast: this.toast,
          closeModal: returnToArcade ? () => this.openBackroomsArcade() : () => this.close(),
          refreshScene: () => {},
          loadScene: () => {},
          onRouteCheck: () => {},
          onComplete: () => {
            this.arcadeTested.add(resolvedId);
            this.toast(`🕹️ Arcade Clear: ${title}!`);
          },
        }
      : {
          isMobile,
          state: this.state,
          audio: this.audio,
          dialogue: this.dialogue,
          toast: this.toast,
          closeModal: () => this.close(),
          refreshScene: this.refreshScene,
          loadScene: this.loadScene,
          onRouteCheck: () => this.checkRouteAndNotify(),
          onComplete: stationId ? () => this.completeStationTask(stationId) : null,
        };

    this.open(practice ? `🕹️ Arcade — ${title}` : title, (body) => {
      let targetContainer = body;
      if (practice) {
        const extraNote =
          resolvedId === 'server_override' ? ' • Token: FAAC-1997-ORIG' : '';
        body.innerHTML = `
          <div class="arcade-practice-bar">
            <button type="button" class="btn-secondary arcade-back-btn">← Back to Arcade</button>
            <span class="kb-muted">Safe Sandbox • No Legs Lost${extraNote}</span>
          </div>
          <div class="arcade-game-host"></div>
        `;
        body.querySelector('.arcade-back-btn')?.addEventListener('click', () => {
          this.audio.playClick();
          this.openBackroomsArcade();
        });
        targetContainer = body.querySelector('.arcade-game-host');
      }

      return entry ? entry.render(targetContainer, context) : null;
    });
  }

  openKeypad(keypadId) {
    this.open('Security Passcode Terminal', (body) =>
      renderKeypadModal(keypadId, body, {
        state: this.state,
        audio: this.audio,
        dialogue: this.dialogue,
        loadScene: this.loadScene,
        toast: this.toast,
        closeModal: () => this.close(),
      })
    );
  }

  openTimeoutBan() {
    this.open(
      'PERMANENT BAN — SAVE DELETED (0/3 Legs)',
      (body) => {
        body.innerHTML = `
          <div class="panel-card" style="text-align:center;padding:18px;">
            <h3 style="margin:0;color:#fda4af;">You lost all 3 Legs!</h3>
            <p>Seed’s automated protocol slammed you with a <strong>PERMANENT BAN</strong>—your entire save file has been deleted across all timelines!</p>
            <p style="color:#94a3b8;">Time to start a fresh Loop 1 from the beginning (and maybe don’t poke locked Admin Panels or The Backrooms without clearance!).</p>
            <button id="ban-ok" type="button" class="btn-danger">Restart Game (Fresh Loop 1)</button>
          </div>
        `;
        body.querySelector('#ban-ok').addEventListener('click', () => {
          this.audio.playClick();
          this.close(true);
          this.loadScene('discord_hub');
          this.dialogue.start('kiichan_intro');
        });
      },
      { locked: true }
    );
  }

  openEnding(endingId) {
    if (endingId === 'ending_backrooms') {
      const stats = this.state.getCompletionStats();
      this.audio.playSuccess();
      this.state.notifyParent('kiis-game:ending', { endingId: 'ending_backrooms', completion: 100 });
      this.state.notifyParent('kiis-game:backrooms-credits', { completion: 100 });
      this.state.notifyParent('kiis-game:complete', { endingId: 'ending_backrooms', completion: 100 });

      this.open('100% True Finale — The Backrooms', (body) => {
        body.innerHTML = `
          <div class="backrooms-ending-screen">
            <div class="ending-title-banner">
              <div class="ending-overline">★ 100% COMPLETE — TRUE BACKROOMS FINALE ★</div>
              <h2 class="ending-game-title">KIICHAN'S CHRISTMAS CRISIS</h2>
              <p class="ending-subtitle">Holiday Mystery &amp; Community Edition</p>
            </div>

            <p class="ending-epilogue">
              Every timeline untangled, every hidden secret uncovered, and even The Backrooms behind FAAC’s terminal conquered.
              Kiichan’s Christmas stream shines brighter than ever—and now the whole community celebrates at the finish line!
            </p>

            <div class="ending-stats-row">
              <span class="ending-stat-pill">🔄 Loops: ${this.state.loopCount}</span>
              <span class="ending-stat-pill">🏆 Completion: ${stats.percent}%</span>
              <span class="ending-stat-pill">🎬 Endings: ${stats.endingsCount}/${stats.endingsTotal}</span>
              <span class="ending-stat-pill">🃏 Cards: ${stats.cardsCount}/${stats.cardsTotal}</span>
              <span class="ending-stat-pill">✨ Secrets: ${stats.secretsCount}/${stats.secretsTotal}</span>
              <span class="ending-stat-pill">🦊 Inspections: ${stats.inspectCount}/${stats.inspectGoal}</span>
            </div>

            <div class="panel-card">
              <strong style="color:#f4c95d;">Starring &amp; Community Cast</strong>
              <p style="margin:0;color:#cbd5e1;">
                <strong>STARRING:</strong> Kiichan, FAAC, Firefox, Seed &amp; Henry<br/>
                <strong>COMMUNITY CAST:</strong> aneno, Timeless, Striker, Orlando, bossman, Koyi, Miya, Raeka, nibarder, sans, kasako, BQ, sir Grass, bacon, Gustavo &amp; ANTonio 🐜
              </p>
            </div>

            <div class="thanks-section">
              <h3 class="thanks-heading">Special Thanks to Everyone Who Helped During This Project</h3>
              <div class="thanks-grid">
                ${SPECIAL_THANKS.map(
                  (entry) => `
                  <div class="thanks-card">
                    <div class="thanks-name">${entry.name}</div>
                    <div class="thanks-role">${entry.role}</div>
                  </div>
                `
                ).join('')}
              </div>
            </div>

            <div class="ending-actions">
              <!-- target="_blank" opens a new tab; rel="noopener noreferrer" prevents the new tab from accessing window.opener -->
              <a id="end-github-repo" href="${GITHUB_REPO_URL}" target="_blank" rel="noopener noreferrer" class="btn-secondary easter-egg-link">💻 GitHub Repo ↗</a>
              <button id="end-stay-backrooms" type="button" class="btn-secondary">Stay in The Backrooms</button>
              <button id="end-new-loop" type="button" class="btn-primary">Start Another Randomized Loop</button>
            </div>
          </div>
        `;

        body.querySelector('#end-github-repo').addEventListener('click', () => {
          this.audio.playClick();
        });

        body.querySelector('#end-stay-backrooms').addEventListener('click', () => {
          this.audio.playClick();
          this.close();
        });

        body.querySelector('#end-new-loop').addEventListener('click', () => {
          this.audio.playClick();
          this.state.triggerTimelineReset('ending_backrooms');
          this.close();
          this.loadScene('discord_hub');
          this.dialogue.start('kiichan_intro');
        });
      });
      return;
    }

    const info = ENDING_INFO[endingId];
    if (!info) return;

    this.audio.playSuccess();
    this.state.notifyParent('kiis-game:ending', { endingId });
    if (endingId === 'ending_c') {
      this.state.notifyParent('kiis-game:complete', { endingId });
    }

    this.open(info.title, (body) => {
      body.innerHTML = `
        <div class="panel-card" style="padding:16px;gap:10px;">
          <p style="margin:0;font-size:14px;">${info.desc}</p>
          <p style="margin:0;color:#22d3ee;font-weight:700;">${info.nextHint}</p>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
            <button id="end-reset" type="button" class="btn-primary">Trigger Timeline Reset (Next Loop)</button>
          </div>
        </div>
      `;
      body.querySelector('#end-reset').addEventListener('click', () => {
        this.audio.playClick();
        this.state.triggerTimelineReset(endingId);
        this.close();
        this.loadScene('discord_hub');
        this.dialogue.start('kiichan_intro');
      });
    });
  }
}
