import { CRAFTING_RECIPES, ITEMS, SHOPS, TRADING_CARDS } from '../data/items.js';
import { TASK_MINIGAME_META } from '../engine/RunRandomizer.js';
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
    role: 'Firefox, FAAC, Orlando, nibarder, Miya, Raeka, aneno, Timeless, bossman, Koyi, Striker, sans, kasako, BQ, sir Grass, Gustavo & ANTonio 🐜',
  },
  {
    name: 'You, the Player',
    role: 'Thank you for exploring every randomized timeline and reaching 100% completion!',
  },
];

/**
 * Coordinates all modal overlays: Crafting Bench, Firefox's Memory Journal,
 * Community Shops, KiichuBot, Minigames, Code Keypads, Permadeath Bans, and Endings.
 */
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

    this.el.closeBtn.addEventListener('click', () => this.close());
    this.el.backdrop.addEventListener('click', (e) => {
      if (e.target === this.el.backdrop) this.close();
    });
  }

  open(title, renderFn, { locked = false } = {}) {
    this.runCleanup();
    this.locked = Boolean(locked);
    this.el.closeBtn.classList.toggle('hidden', this.locked);
    this.el.title.textContent = title;
    this.el.body.innerHTML = '';
    this.el.backdrop.classList.remove('hidden');
    const maybeCleanup = renderFn(this.el.body);
    if (typeof maybeCleanup === 'function') {
      this.cleanupFn = maybeCleanup;
    }
  }

  close(force = false) {
    if (this.locked && !force) return;
    this.locked = false;
    this.el.closeBtn.classList.remove('hidden');
    this.runCleanup();
    this.el.backdrop.classList.add('hidden');
    this.el.body.innerHTML = '';
  }

  runCleanup() {
    if (this.cleanupFn) {
      this.cleanupFn();
      this.cleanupFn = null;
    }
  }

  openCrafting() {
    const isMetaRevealed =
      this.state.loopCount > 1 || this.state.meta.endingsUnlocked.length > 0;

    this.open('Meme & Relic Crafting Bench', (body) => {
      const render = () => {
        const visibleRecipes = CRAFTING_RECIPES.filter((r) => {
          if (isMetaRevealed) return true;
          if (r.id === 'recipe_restored_key' && !this.state.hasItem('memory_crystal')) {
            return false;
          }
          if (r.id === 'recipe_peace_offering' && !this.state.hasItem('old_memory_log')) {
            return false;
          }
          return true;
        });

        body.innerHTML = `
          <p style="margin-top:0;color:#cbd5e1;">Combine items in your bag to craft useful tools and community gifts.</p>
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

        body.querySelectorAll('.craft-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const recipe = CRAFTING_RECIPES.find((r) => r.id === btn.dataset.id);
            if (!recipe) return;
            for (const id of recipe.ingredients) {
              this.state.removeItem(id);
            }
            this.state.addItem(recipe.result);
            this.audio.playCraft();
            this.toast(`Crafted: ${ITEMS[recipe.result].name}`);
            render();
          });
        });
      };
      render();
    });
  }

  getActiveTasks(isMetaRevealed) {
    const tp = this.state.getTaskProgress();
    const tasks = [
      {
        done: Boolean(this.state.getFlag('hubPowerRestored')),
        label: "Restore power to #general's Announcement Board (combine Fairy Lights + Broken Server Cable).",
      },
    ];

    if (this.state.getFlag('hubPowerRestored')) {
      for (const rt of tp.tasks) {
        const title =
          rt.customTitle ||
          TASK_MINIGAME_META[rt.minigameId]?.title ||
          rt.minigameId;
        tasks.push({
          done: rt.done,
          label: `[${tp.routeTitle}] ${title} in ${rt.sceneLabel}.`,
        });
      }

      if (tp.routeId === 'sanctuary_audit' && !this.state.getFlag('sanctuaryGateOpen')) {
        tasks.push({
          done: Boolean(this.state.getFlag('sanctuaryGateOpen')),
          label:
            'Enter #mod-sanctuary (clear Archive Task + Voice Trivia, or clear 6-line TETR.IO / use an Admin / Disguise pass).',
        });
      }
    }

    if (this.state.getFlag('elevatorUnlocked') || this.state.getFlag('officeHatchUnlocked')) {
      tasks.push({
        done: Boolean(this.state.hasEnding('ending_c')),
        label: 'Confront Seed & Henry in #admin-tower to save the Christmas Stream.',
      });
    }

    if (isMetaRevealed && !this.state.hasEnding('ending_b')) {
      tasks.push({
        done: Boolean(this.state.getFlag('officeHatchUnlocked')),
        label: "Use Seed's logbook codes on the #general Lobby Trapdoor.",
      });
    }

    if (
      isMetaRevealed &&
      (this.state.hasEnding('ending_b') || this.state.hasItem('master_override_usb'))
    ) {
      tasks.push({
        done: Boolean(
          this.state.getFlag('serverOverrideComplete') && this.state.getFlag('seedAllied')
        ),
        label: "Run the Multi-Tiered Override on FAAC's Legacy Terminal & win Seed over.",
      });
    }

    return tasks;
  }

  getKnownFacts() {
    const facts = [
      'Kiichan’s Holiday Stream starts in 3 hours, but the stream key and overlays vanished during Henry’s Server Lockdown.',
    ];

    if (this.state.getFlag('hubPowerRestored')) {
      facts.push(
        '#general power is restored — #memes-and-archive, #voice-lounge, and #stream-studio are open.'
      );
    }
    if (this.state.getFlag('streamKeyDecrypted')) {
      facts.push("Kiichan's 3-band voice stream key is decrypted.");
    }
    if (this.state.getFlag('assetLockerSorted')) {
      facts.push('The holiday stream overlays in the Asset Locker are sorted.');
    }
    if (this.state.getFlag('botOverrideCleared')) {
      facts.push('The #stream-studio Mod Bot Firewall packets have been rerouted.');
    }
    if (this.state.getFlag('sanctuaryGateOpen')) {
      facts.push('Striker & Orlando let you into #mod-sanctuary.');
    }
    if (this.state.getFlag('miyaGiftClaimed')) {
      facts.push(
        'Miya & Raeka gave you a FAAC Signature & Memory Crystal and mentioned Henry’s hidden office.'
      );
    }
    if (this.state.getFlag('seedAllied')) {
      facts.push('Seed is no longer blocking access to Henry’s Command Console.');
    }
    if (this.state.meta.knownCodes.length > 0) {
      facts.push(`Recorded access codes: ${this.state.meta.knownCodes.join(', ')}`);
    }
    if (this.state.meta.inspectedObjects.length > 0) {
      facts.push(
        `FAAC inspection notes logged: ${this.state.meta.inspectedObjects.length}`
      );
    }

    return facts;
  }

  openKiichuBot() {
    this.open('#kiichu-bot — KiichuGacha APP', (body) => {
      renderKiichuBot(body, {
        state: this.state,
        audio: this.audio,
        toast: this.toast,
        modals: this,
        triggerCheat: (cheatId) => this.triggerHumorousCheat(cheatId),
      });
    });
  }

  triggerHumorousCheat(cheatId) {
    this.audio.playFirefoxGlitch();
    if (cheatId === 'infinite_dust') {
      this.toast('CHEAT ACTIVATED: +999,999 ✨ Stardust!');
      window.setTimeout(() => {
        this.audio.playLegLost();
        this.dialogue.showFirefoxGlitch(
          'UPDATE: The In-Game Raccoon Tax Service audited your "+999,999 ✨" cheat and taxed 100.000% of it. Enjoy your original balance!'
        );
      }, 950);
    } else if (cheatId === 'antonio_legs') {
      this.toast('CHEAT ACTIVATED: ANTonio 6/3 Legs Mode! 🐜');
      window.setTimeout(() => {
        this.audio.playLegLost();
        this.dialogue.showFirefoxGlitch(
          'Seed’s Automod confiscated the 3 spare ant legs for failing the human verification check. Nice try though!'
        );
      }, 950);
    } else if (cheatId === 'instant_100') {
      this.audio.playSuccess();
      this.toast('SPEEDRUN WORLD RECORD: 0.01s 100%!');
      window.setTimeout(() => {
        this.dialogue.showFirefoxGlitch(
          'Wait—no, that’s just confetti CSS. Go clear 6 lines in TETR.IO like everyone else, champion.'
        );
      }, 950);
    } else if (cheatId === 'patriot_mode') {
      const stage = document.getElementById('game-stage');
      stage?.classList.add('patriot-mode');
      this.toast('SIRGRASS MODE: Verified Filipino Color Boost! 🇵🇭');
      this.dialogue.showFirefoxGlitch(
        '100% REAL FACT: Star clips = islands, dress star = sun, blue eye = top stripe, red hair = bottom stripe! ✅✅✅🦅🇵🇭'
      );
      window.setTimeout(() => stage?.classList.remove('patriot-mode'), 5000);
    } else if (cheatId === 'upside_down') {
      const viewport = document.getElementById('scene-viewport');
      viewport?.classList.add('upside-down-gag');
      this.toast('CHEAT ACTIVATED: Australia Server Mirror! 🙃');
      this.dialogue.showFirefoxGlitch(
        'Whoa—Henry inverted the OBS camera scene! Fixing it in 4 seconds before Kiichan gets dizzy...'
      );
      window.setTimeout(() => viewport?.classList.remove('upside-down-gag'), 4000);
    }
  }

  openJournal(initialTab = 'tasks') {
    const isMetaRevealed =
      this.state.loopCount > 1 || this.state.meta.endingsUnlocked.length > 0;

    this.open(
      isMetaRevealed ? "Firefox's Memory Journal" : 'Investigation Journal',
      (body) => {
        let activeTab = initialTab;

        const render = () => {
          const stats = this.state.getCompletionStats();
          const tabs = `
            <div class="modal-tabs">
              <button type="button" class="tab-btn ${activeTab === 'tasks' ? 'active' : ''}" data-tab="tasks">Tasks & Knowledge</button>
              <button type="button" class="tab-btn ${activeTab === 'cards' ? 'active' : ''}" data-tab="cards">Trading Cards (${stats.cardsCount}/${stats.cardsTotal})</button>
              ${
                isMetaRevealed
                  ? `<button type="button" class="tab-btn ${activeTab === 'timelines' ? 'active' : ''}" data-tab="timelines">Timelines & Codes</button>
                     <button type="button" class="tab-btn ${activeTab === 'completion' ? 'active' : ''}" data-tab="completion">100% & Meta-Tools (${stats.percent}%)</button>`
                  : ''
              }
            </div>
          `;

          let content = '';
          if (activeTab === 'tasks') {
            const tasks = this.getActiveTasks(isMetaRevealed);
            const facts = this.getKnownFacts();

            content = `
              <div class="panel-card" style="margin-bottom:10px;">
                <strong>Current Tasks</strong>
                <div>${tasks
                  .map(
                    (t) =>
                      `<div style="color:${t.done ? '#34d399' : '#e2e8f0'}">${t.done ? '✅' : '⬜'} ${t.label}</div>`
                  )
                  .join('')}</div>
              </div>
              <div class="panel-card">
                <strong>Current Knowledge & Clues</strong>
                <ul style="margin:4px 0 0 18px;padding:0;color:#cbd5e1;">
                  ${facts.map((f) => `<li style="margin-bottom:4px;">${f}</li>`).join('')}
                </ul>
                ${
                  !isMetaRevealed
                    ? `<div style="margin-top:8px;display:flex;justify-content:flex-end;">
                         <button id="ff-hard-wipe" type="button" class="btn-secondary">Reset Save</button>
                       </div>`
                    : ''
                }
              </div>
            `;
          } else if (activeTab === 'cards') {
            content = `
              <div class="card-grid">
                ${TRADING_CARDS.map((card) => {
                  const owned = this.state.hasCard(card.id);
                  const cls = card.rarity.includes('gold')
                    ? 'rarity-gold'
                    : card.rarity.includes('holo')
                      ? 'rarity-holo'
                      : '';
                  return `
                    <div class="panel-card ${cls}">
                      <strong>${owned ? card.name : '??? Locked Card ???'}</strong>
                      <span style="font-size:11px;color:#fbbf24;text-transform:uppercase;">Rarity: ${card.rarity}</span>
                      <pre class="ascii-art">${owned ? card.ascii : ' [ ? ? ? ]\n (  . .  )\n  -------'}</pre>
                      <span style="font-size:11px;color:#cbd5e1;">${owned ? card.lore : 'Discover secrets, trades, or minigames to collect.'}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            `;
          } else if (activeTab === 'timelines' && isMetaRevealed) {
            const endingsList = [
              { id: 'ending_a', label: 'Ending A — The Mod Enforcer Scapegoat (Run 1)' },
              { id: 'ending_b', label: "Ending B — The Manager's Secret Agenda (Run 2)" },
              { id: 'ending_c', label: 'Ending C — The Ultimate Holiday Miracle (Run 3 True Ending)' },
            ];
            content = `
              <div class="panel-card" style="margin-bottom:10px;">
                <strong>Timeline Loop: ${this.state.loopCount}</strong>
                <div>${endingsList
                  .map(
                    (e) =>
                      `<div style="color:${this.state.hasEnding(e.id) ? '#34d399' : '#94a3b8'}">${this.state.hasEnding(e.id) ? '✅' : '⬜'} ${e.label}</div>`
                  )
                  .join('')}</div>
              </div>
              <div class="panel-card">
                <strong>Known Meta-Codes & Carryover Items</strong>
                <div>Codes: ${this.state.meta.knownCodes.length ? this.state.meta.knownCodes.map((c) => `<code>${c}</code>`).join(', ') : '<span style="color:#94a3b8;">None yet — finish a loop or explore deeper!</span>'}</div>
                <div>Carryover Relics: ${this.state.meta.carryoverItems.length ? this.state.meta.carryoverItems.map((id) => `${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id}`).join(', ') : '<span style="color:#94a3b8;">Unlocks after Ending A / B</span>'}</div>
              </div>
            `;
          } else if (isMetaRevealed) {
            content = `
              <div class="panel-card" style="margin-bottom:10px;">
                <strong>100% Backrooms Unlock Checklist (${stats.percent}%)</strong>
                <div>Endings: ${stats.endingsCount}/${stats.endingsTotal}</div>
                <div>Trading Cards: ${stats.cardsCount}/${stats.cardsTotal}</div>
                <div>Secrets (Gustavo, ANTonio, Fox God Blessing, Maid Charm, Voice Trivia): ${stats.secretsCount}/${stats.secretsTotal}</div>
                <div>FAAC Right-Click Inspections: ${stats.inspectCount}/${stats.inspectGoal}</div>
                <div style="color:${stats.readyForBackrooms ? '#facc15' : '#94a3b8'};font-weight:700;">
                  ${stats.readyForBackrooms ? '★ Backrooms Ready! Inspect the Glitched Floor Tile behind the FAAC Terminal in #mod-sanctuary!' : 'Complete all endings, cards, secrets, and FAAC inspections (100%) to unlock the glitched tile behind the FAAC Terminal.'}
                </div>
              </div>
              <div class="panel-card">
                <strong>Firefox’s "100% Helpful" Satirical Cheats</strong>
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
                  <button type="button" class="btn-secondary ff-gag-cheat" data-cheat="infinite_dust">💰 Infinite Stardust</button>
                  <button type="button" class="btn-secondary ff-gag-cheat" data-cheat="antonio_legs">🐜 6-Leg God Mode</button>
                  <button type="button" class="btn-secondary ff-gag-cheat" data-cheat="instant_100">🏆 Instant 100%</button>
                  <button type="button" class="btn-secondary ff-gag-cheat" data-cheat="patriot_mode">🇵🇭 Pinoy Flag Boost</button>
                  <button type="button" class="btn-secondary ff-gag-cheat" data-cheat="upside_down">🙃 Flip Screen</button>
                  <button id="ff-hard-wipe" type="button" class="btn-danger">Hard Wipe All Timelines</button>
                </div>
              </div>
            `;
          }

          body.innerHTML = tabs + content;

          body.querySelectorAll('.tab-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              activeTab = btn.dataset.tab;
              render();
            });
          });

          body.querySelectorAll('.ff-gag-cheat').forEach((btn) => {
            btn.addEventListener('click', () => {
              this.triggerHumorousCheat(btn.dataset.cheat);
            });
          });

          body.querySelector('#ff-hard-wipe')?.addEventListener('click', () => {
            this.state.fullHardWipe();
            this.close();
            this.loadScene('discord_hub');
            this.toast('Save data reset.');
          });
        };

        render();
      }
    );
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

        body.querySelectorAll('.shop-buy').forEach((btn) => {
          btn.addEventListener('click', () => {
            const offer = shop.offers.find((o) => o.id === btn.dataset.id);
            if (!offer) return;
            const price = getEffectiveCost(offer);

            if (offer.costType === 'stardust' && !this.state.spendStardust(price)) return;
            if (offer.costType === 'foxTrust' && !this.state.spendFoxTrust(price)) return;
            if (offer.costType === 'item' && !this.state.removeItem(offer.costItem)) return;

            if (offer.giveItem) this.state.addItem(offer.giveItem);
            if (offer.equipCosmetic) this.state.equipCosmetic(offer.equipCosmetic);
            if (offer.giveCard) this.state.unlockCard(offer.giveCard);
            if (offer.learnCode) this.state.learnCode(offer.learnCode);
            if (offer.hintText) {
              this.close();
              this.dialogue.showQuickLine(offer.hintText, 'Timeless', '🤝');
              return;
            }

            this.audio.playPickup();
            this.toast(`Acquired: ${offer.label}`);
            render();
          });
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
    if (stationId === 'stream_key_console') {
      this.state.setFlag('streamKeyDecrypted', true);
      this.state.addItem('memory_crystal');
      this.state.addStardust(20);
      this.state.unlockCard('card_kiichan_eve');
      this.toast('Terminal 01 cleared! +Memory Crystal & +20 Stardust');
    } else if (stationId === 'asset_locker_terminal') {
      this.state.setFlag('assetLockerSorted', true);
      this.state.addItem('mod_badge');
      this.state.addItem('glitch_dust');
      this.state.addStardust(20);
      this.toast('Locker terminal cleared! +Mod Badge Fragment, +Glitch Dust, +20 Stardust');
    } else if (stationId === 'mod_bot_firewall') {
      this.state.setFlag('botOverrideCleared', true);
      this.state.addItem('mod_badge');
      this.state.addItem('glitch_dust');
      this.state.addStardust(15);
      this.toast('Security node cleared! +Mod Badge Fragment, +Glitch Dust, +15 Stardust');
    } else if (stationId === 'archive_task_panel') {
      this.state.setFlag('archiveTaskDone', true);
      this.state.addStardust(15);
      this.state.addFoxTrust(5);
      this.toast('Archive task complete! +15 Stardust & +5 Fox Trust');
    } else if (stationId === 'sanctuary_task_panel') {
      this.state.setFlag('sanctuaryTaskDone', true);
      this.state.addStardust(20);
      this.state.addFoxTrust(5);
      this.toast('Sanctuary audit complete! +20 Stardust & +5 Fox Trust');
    }

    this.checkRouteAndNotify();
    this.refreshScene();
  }

  openMinigame(minigameId) {
    let resolvedId = minigameId;
    let stationId = null;
    if (minigameId.startsWith('station:')) {
      stationId = minigameId.slice('station:'.length);
      resolvedId = this.state.run?.layout?.stationTasks?.[stationId] || 'wire_patch';
    }

    const context = {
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

    const titles = {
      stream_key: 'Stream Key Decryption',
      bot_override: 'Discord Bot Override',
      asset_locker: 'Asset Locker Sorting',
      voice_trivia: 'Voice Lounge Trivia — DJ bossman',
      tetrio: 'TETR.IO Sprint Cabinet',
      server_override: 'Multi-Tiered Server Override Console',
      wire_patch: 'Fix Server Wiring',
      card_swipe: 'Mod ID Card Swipe',
      simon_memory: 'Server Reactor Sequence',
      calibrate_distributor: 'Sync Holiday Bitrate',
      clear_spam: 'Purge Spam Bots',
      fuel_cocoa: 'Brew Holiday Cocoa',
      upload_overlays: 'Upload Holiday Pack',
      clean_vent: 'Defrost Emote Vent',
      number_pad: 'Unlock Server Manifold',
      prime_lights: 'Light Holiday Tree',
      match_emotes: 'Match Community Emotes',
      stabilize_camera: 'Center VTuber Tracker',
      tune_radio: 'Tune North Pole Radio',
      wrap_presents: 'Wrap Community Gifts',
      whack_gremlins: 'Bonk Chat Gremlins',
      balance_thermostat: 'Defrost Server Thermostat',
    };

    this.open(titles[resolvedId] || 'Minigame', (body) => {
      switch (resolvedId) {
        case 'stream_key':
          return renderStreamKeyMinigame(body, context);
        case 'bot_override':
          return renderBotOverrideMinigame(body, context);
        case 'asset_locker':
          return renderAssetLockerMinigame(body, context);
        case 'voice_trivia':
          return renderVoiceTrivia(body, context);
        case 'tetrio':
          return renderTetrioSprint(body, context);
        case 'server_override':
          return renderServerOverride(body, context);
        case 'wire_patch':
          return renderWirePatch(body, context);
        case 'card_swipe':
          return renderCardSwipe(body, context);
        case 'simon_memory':
          return renderSimonMemory(body, context);
        case 'calibrate_distributor':
          return renderCalibrateDistributor(body, context);
        case 'clear_spam':
          return renderClearSpam(body, context);
        case 'fuel_cocoa':
          return renderFuelCocoa(body, context);
        case 'upload_overlays':
          return renderUploadOverlays(body, context);
        case 'clean_vent':
          return renderCleanVent(body, context);
        case 'number_pad':
          return renderNumberPad(body, context);
        case 'prime_lights':
          return renderPrimeLights(body, context);
        case 'match_emotes':
          return renderMatchEmotes(body, context);
        case 'stabilize_camera':
          return renderStabilizeCamera(body, context);
        case 'tune_radio':
          return renderTuneRadio(body, context);
        case 'wrap_presents':
          return renderWrapPresents(body, context);
        case 'whack_gremlins':
          return renderWhackGremlins(body, context);
        case 'balance_thermostat':
          return renderBalanceThermostat(body, context);
        default:
          return null;
      }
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
                <strong>COMMUNITY CAST:</strong> aneno, Timeless, Striker, Orlando, bossman, Koyi, Miya, Raeka, nibarder, sans, kasako, BQ, sir Grass, Gustavo &amp; ANTonio 🐜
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
              <button id="end-stay-backrooms" type="button" class="btn-secondary">Stay in The Backrooms</button>
              <button id="end-new-loop" type="button" class="btn-primary">Start Another Randomized Loop</button>
            </div>
          </div>
        `;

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

    const info = {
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
        nextHint: 'Achieve 100% completion in Firefox’s Memory Journal to unlock The Backrooms endgame & True Credits Finale behind FAAC’s terminal!',
      },
    }[endingId];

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
        this.state.triggerTimelineReset(endingId);
        this.close();
        this.loadScene('discord_hub');
        this.dialogue.start('kiichan_intro');
      });
    });
  }
}
