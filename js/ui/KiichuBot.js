/**
 * ============================================================================
 * KiichuBot.js — Discord-Style Interactive Bot Console (#kiichu-bot)
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Renders and runs the `#kiichu-bot` modal ("KiichuGacha APP"), supporting
 *   commands like `!help`, `!profile`, `!tasks`, `!collection`, `!codes`,
 *   `!leaderboard`, `!claim`, `!cheats`, and `!reset`.
 *
 * HOW IT CONNECTS:
 *   Opened by `ModalsManager.openKiichuBot()`, which passes `state`, `audio`,
 *   `toast`, `modals`, and `triggerCheat` into `renderKiichuBot()`.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Command Dispatch Table (`COMMANDS[cmd]`) — mapping command names to
 *      clean handler functions instead of writing one giant 400-line `if/else`.
 *   2. XSS Security (`escapeHtml`) — escaping `< > & " '` before inserting user
 *      input into `innerHTML` so players can't inject arbitrary HTML/JS!
 *   3. Event Delegation — ONE click listener on `#kb-log` and ONE on `#kb-chips`
 *      handles every button inside dynamic chat messages.
 *   4. Pagination & Multi-Key Sorting (`b.value - a.value || a.order - b.order`).
 *   5. Safe Own-Property Check (`Object.prototype.hasOwnProperty.call(...)`) so
 *      typing `!leaderboard constructor` never triggers prototype properties.
 * ============================================================================
 */

import { ITEMS, TRADING_CARDS } from '../data/items.js';
import { TASK_MINIGAME_META } from '../engine/RunRandomizer.js';

const GACHA_POOL = [
  'Kiichan (Pinoy Edition 🇵🇭)',
  'Finding Aneno (Beach Episode SR)',
  'Timeless — Definitely Not A Mod',
  'Koyi — Text-Only Cosplay Queen',
  'Orlando — Yapping in Voice Lounge',
  'ANTonio — 6-Legged Holiday Ant 🐜',
  'Gustavo — Peeking From #mod-sanctuary Vent',
  'FAAC — "Hey! Listen!" Navi Fairy 🧚',
  'bossman — 20 TPS Minecraft Wizard',
  'SirGrass — Certified Flag Theorist ✅',
];

const LEADERBOARDS = {
  pulls: {
    title: 'Most Pulls Done',
    format: (val) => `${val} pulls`,
    entries: [
      { name: 'abbas amir', value: 6062 },
      { name: 'Firefox', value: 3830 },
      { name: 'SirGrass', value: 3737 },
      { name: 'Ren', value: 2739 },
      { name: 'Mr.T', value: 2630 },
      { name: 'SantaKnight', value: 2333 },
      { name: 'Z3n_ne', value: 2305 },
      { name: 'Henry', value: 2300 },
      { name: 'Orlando!', value: 2247 },
      { name: 'SwiftTerru', value: 2230 },
      { name: 'Timeless', value: 1984 },
      { name: 'Koyi', value: 1742 },
      { name: '死の欲望', value: 1610 },
      { name: 'WF_AX_48', value: 1488 },
      { name: 'Takeo Kuji', value: 1295 },
      { name: 'aneno', value: 1140 },
      { name: 'Cabbages', value: 980 },
      { name: 'lois2k5', value: 875 },
      { name: 'bossman', value: 640 },
    ],
  },
  stardust: {
    title: 'Total Stardust Collected ✨',
    format: (val) => `${Number(val).toLocaleString('en-US')} ✨`,
    entries: [
      { name: 'abbas amir', value: 617535 },
      { name: 'SirGrass', value: 516840 },
      { name: 'Firefox', value: 437840 },
      { name: 'Henry', value: 331990 },
      { name: 'SwiftTerru', value: 309740 },
      { name: 'SantaKnight', value: 282225 },
      { name: '𝑲𝒂𝒔𝒂𝒌𝒐 ⛩️ | Training Art x2', value: 281775 },
      { name: 'Z3n_ne', value: 280100 },
      { name: 'Ren', value: 274550 },
      { name: 'lois2k5', value: 263935 },
      { name: 'Mr.T', value: 241500 },
      { name: 'Orlando!', value: 218400 },
      { name: 'Timeless', value: 195200 },
      { name: 'Koyi', value: 172850 },
      { name: '死の欲望', value: 154300 },
      { name: 'WF_AX_48', value: 128900 },
      { name: 'Takeo Kuji', value: 94600 },
      { name: 'Cabbages', value: 72400 },
      { name: 'aneno', value: 51337 },
    ],
  },
  streak: {
    title: 'Longest Daily Streak',
    format: (val) => `${val} ${val === 1 ? 'day' : 'days'}`,
    entries: [
      { name: 'Henry', value: 653 },
      { name: 'Henry', value: 642 },
      { name: 'abbas amir', value: 321 },
      { name: '死の欲望', value: 313 },
      { name: 'Firefox', value: 288 },
      { name: 'SirGrass', value: 238 },
      { name: 'WF_AX_48', value: 234 },
      { name: 'SwiftTerru', value: 187 },
      { name: 'Takeo Kuji', value: 178 },
      { name: 'Cabbages', value: 150 },
      { name: 'SantaKnight', value: 142 },
      { name: 'Z3n_ne', value: 131 },
      { name: 'Ren', value: 119 },
      { name: 'Orlando!', value: 104 },
      { name: 'Mr.T', value: 96 },
      { name: 'lois2k5', value: 82 },
      { name: 'Timeless', value: 64 },
      { name: 'Koyi', value: 47 },
      { name: 'aneno', value: 29 },
    ],
  },
  current: {
    title: 'Current Daily Streak',
    format: (val) => `${val} ${val === 1 ? 'day' : 'days'}`,
    entries: [
      { name: 'Henry', value: 653 },
      { name: 'abbas amir', value: 321 },
      { name: '死の欲望', value: 313 },
      { name: 'Firefox', value: 288 },
      { name: 'SirGrass', value: 238 },
      { name: 'WF_AX_48', value: 234 },
      { name: 'SwiftTerru', value: 187 },
      { name: 'Takeo Kuji', value: 178 },
      { name: 'Cabbages', value: 150 },
      { name: 'Orlando!', value: 104 },
      { name: 'SantaKnight', value: 92 },
      { name: 'Z3n_ne', value: 84 },
      { name: 'Ren', value: 71 },
      { name: 'Mr.T', value: 58 },
      { name: 'lois2k5', value: 44 },
      { name: 'Timeless', value: 31 },
      { name: 'Koyi', value: 22 },
      { name: 'aneno', value: 14 },
      { name: 'bossman', value: 7 },
    ],
  },
};

const QUICK_CHIPS = [
  '!help',
  '!profile',
  '!tasks',
  '!stardust',
  '!collection',
  '!codes',
  '!dailies',
  '!pull 1',
  '!leaderboard',
  '!banner',
  '!cheats',
];

const SEED_MAGAZINE_IMAGE = {
  title: 'MEETING THE REAL SEED — Mod Magazine Special',
  src: './assets/images/meeting-the-real-seed.jpg',
  caption: 'Know more about your favorite moderators while they wait for their car repairs.',
  alt: 'Meeting the Real Seed — interview magazine page with Henry and Seed',
};

/**
 * Escapes special HTML characters so untrusted strings render as plain text,
 * preventing Cross-Site Scripting (XSS) injection inside `innerHTML`.
 *
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Renders the `#kiichu-bot` chat console inside `container` and returns a
 * cleanup function that cancels any pending scroll animation frame.
 */
export function renderKiichuBot(container, { state, audio, toast, modals, triggerCheat }) {
  container.innerHTML = `
    <div class="kiichubot-wrap">
      <div class="kiichubot-log" id="kb-log"></div>
      <div class="kb-chips" id="kb-chips">
        ${QUICK_CHIPS.map(
          (cmd) => `<button type="button" class="kb-chip" data-cmd="${cmd}">${cmd}</button>`
        ).join('')}
      </div>
      <form class="kb-form" id="kb-form">
        <input id="kb-input" class="kb-input" placeholder="Message #kiichu-bot (try !help or !profile)..." autocomplete="off" />
        <button type="submit" class="btn-primary">Send</button>
      </form>
    </div>
  `;

  const logEl = container.querySelector('#kb-log');
  const chipsEl = container.querySelector('#kb-chips');
  const formEl = container.querySelector('#kb-form');
  const inputEl = container.querySelector('#kb-input');
  const MAX_LOG_MESSAGES = 36;
  let scrollRaf = null;

  const scheduleScroll = () => {
    if (scrollRaf !== null) return;
    scrollRaf = window.requestAnimationFrame(() => {
      scrollRaf = null;
      logEl.scrollTop = logEl.scrollHeight;
    });
  };

  // Cap total chat messages in the DOM so long sessions stay fast.
  const trimLog = () => {
    while (logEl.children.length > MAX_LOG_MESSAGES) {
      logEl.firstElementChild?.remove();
    }
  };

  const pushUserMsg = (text) => {
    const div = document.createElement('div');
    div.className = 'kb-msg';
    div.innerHTML = `
      <div class="kb-avatar kb-avatar-user">🦊</div>
      <div class="kb-content">
        <div class="kb-author"><strong style="color:#fda4af;">Kiichan</strong> <span class="kb-tag-fox">FOX</span></div>
        <div class="kb-text">${escapeHtml(text)}</div>
      </div>
    `;
    logEl.appendChild(div);
    trimLog();
    scheduleScroll();
  };

  const pushBotEmbed = (title, linesHtml, extraActionsHtml = '') => {
    const div = document.createElement('div');
    div.className = 'kb-msg';
    div.innerHTML = `
      <div class="kb-avatar kb-avatar-bot">🤖</div>
      <div class="kb-content">
        <div class="kb-author"><strong style="color:#f472b6;">KiichuGacha</strong> <span class="kb-tag-app">APP</span></div>
        <div class="kb-embed">
          <div class="kb-embed-title">${title}</div>
          <div class="kb-embed-body">${linesHtml}</div>
        </div>
        ${extraActionsHtml}
      </div>
    `;
    logEl.appendChild(div);
    trimLog();
    scheduleScroll();
  };

  const executeFullReset = () => {
    audio.playClick();
    state.fullHardWipe();
    modals.close(true);
    modals.dialogue.start('kiichan_intro');
    toast('Save data wiped! Starting fresh Loop 1.');
  };

  const handleClaim = (parts) => {
    const rawCode = parts.slice(1).join(' ').trim().replace(/\s+/g, ' ');
    const code = rawCode.toUpperCase();
    if (!code) {
      pushBotEmbed(
        'Usage: !claim [Code]',
        '<div>Redeem secret words you spot highlighted in <strong>bold</strong> across dialogues, wall notes, and FAAC inspections around the server!</div>'
      );
      return;
    }

    // Hidden developer/QA testing code (intentionally omitted from hints, !help, and !cheats).
    if (code === 'I WANT BACKROOMS' || code === 'IWANTBACKROOMS') {
      const stats = state.unlock100PercentForTesting(TRADING_CARDS.map((card) => card.id));
      audio.playSuccess();
      toast('🧪 Testing Code Applied: 100% Completion & #the-backrooms Unlocked!');
      pushBotEmbed(
        '★ QA / Testing Override — 100% Unlocked',
        `
        <div>🏆 <strong>Completion:</strong> ${stats.percent}% (${stats.endingsCount}/${stats.endingsTotal} endings, ${stats.cardsCount}/${stats.cardsTotal} cards, ${stats.secretsCount}/${stats.secretsTotal} secrets, ${stats.inspectCount}/${stats.inspectGoal} FAAC inspections)</div>
        <div style="margin-top:4px;color:#fde047;"><code>#the-backrooms [???]</code> is now unlocked in the Left Ribbon!</div>
        <div style="margin-top:8px;">
          <button type="button" class="btn-primary kb-enter-backrooms">Enter #the-backrooms Now</button>
        </div>
        `
      );
      return;
    }

    if (code === 'SAPAKAN TAYO GRASS' || code === 'SAPAKANTAYOGRASS') {
      if (!state.getFlag('sapakanClaimed')) {
        state.setFlag('sapakanClaimed', true);
        state.addStardust(30);
        state.addFoxTrust(5);
        audio.playSuccess();
        toast('ModMail Secret! +30 ✨ Stardust & +5 🦊 Fox Trust!');
        pushBotEmbed(
          'ModMail ✓ APP — Angryappleseed#0727',
          `
          <div style="border-left:3px solid #f97316;padding-left:8px;">LETS GO, you got the password, but you still need to fill out the form found in <code>#🔒No Access</code></div>
          <div style="margin-top:4px;">🦊 <strong>Firefox:</strong> "oh yea... I forgor"</div>
          <div style="margin-top:4px;color:#fde047;">✨ Awarded <strong>+30 Stardust</strong> &amp; <strong>+5 Fox Trust</strong>! <span class="kb-muted">(Kiichan's Headpat Army • 07/09/2022)</span></div>
          `
        );
      } else {
        pushBotEmbed(
          'ModMail ✓ APP — Angryappleseed#0727',
          `
          <div style="border-left:3px solid #f97316;padding-left:8px;">LETS GO, you got the password, but you still need to fill out the form found in <code>#🔒No Access</code></div>
          <div class="kb-muted" style="margin-top:4px;">Already claimed this loop — go fill out the form in #🔒No Access (Firefox still forgor).</div>
          `
        );
      }
      return;
    }

    if (code === 'FAAC' || code === 'BEST GIRL' || code === 'FAAC IS BEST GIRL') {
      pushBotEmbed(
        'Deleted User • 07/11/2021 19:59',
        `
        <div class="kb-muted">↳ @Deleted User: faac is best girl</div>
        <div>🟡 <strong>Deleted User:</strong> faac is forever best girl</div>
        <div style="margin-top:4px;"><span style="background:#232733;padding:2px 6px;border-radius:6px;font-size:11px;">🦊 1</span></div>
        `
      );
      return;
    }

    if (
      code === 'SEED' ||
      code === 'REAL SEED' ||
      code === 'MEETING THE REAL SEED' ||
      code === 'CAR REPAIRS'
    ) {
      pushBotEmbed(
        '📰 MEETING THE REAL SEED',
        `
        <div class="kb-muted">Know more about your favorite moderators while they wait for their car repairs.</div>
        <div style="margin-top:8px;">
          <img src="./assets/images/meeting-the-real-seed.jpg" alt="Meeting the Real Seed" class="kb-easter-img" title="Click to open full magazine page" />
        </div>
        <div style="margin-top:8px;">
          <button type="button" class="btn-secondary kb-open-seed-img">Open Full Magazine Page</button>
        </div>
        `
      );
      return;
    }

    const simpleClaims = {
      ANENO: [
        'Code: ANENO',
        '<div>🏖️ "Wait, is this Finding Nemo or Finding Aneno?!" — Verified beach episode enjoyer!</div>',
      ],
      FILIPINO: [
        'Code: FILIPINO',
        '<div>🇵🇭 "✅✅✅🦅🇵🇭 Confirmed by sir Grass (100% real lore)!"</div>',
      ],
      PH: [
        'Code: FILIPINO',
        '<div>🇵🇭 "✅✅✅🦅🇵🇭 Confirmed by sir Grass (100% real lore)!"</div>',
      ],
      ANTONIO: [
        'Code: ANTONIO',
        '<div>🐜 ANTonio salutes you with all six legs from under Kiichan’s desk!</div>',
      ],
      EGGS: [
        'bacon 🍣 — 11:30 PM',
        '<div style="border-left:3px solid #22c55e;padding-left:8px;">Fun fact if you DM Seed he will give you hints of locations of eggs we have hidden all over the server 😅</div>',
      ],
      EGG: [
        'bacon 🍣 — 11:30 PM',
        '<div style="border-left:3px solid #22c55e;padding-left:8px;">Fun fact if you DM Seed he will give you hints of locations of eggs we have hidden all over the server 😅</div>',
      ],
      BACON: [
        'bacon 🍣 — 11:30 PM',
        '<div style="border-left:3px solid #22c55e;padding-left:8px;">Fun fact if you DM Seed he will give you hints of locations of eggs we have hidden all over the server 😅</div>',
      ],
      '1234': [
        'Nice Try!',
        '<div>💻 Firefox: "Wrong box, hacker! Admin codes go in the actual hatch terminal, not Discord bot chat."</div>',
      ],
      '1997': [
        'Nice Try!',
        '<div>💻 Firefox: "Wrong box, hacker! Admin codes go in the actual hatch terminal, not Discord bot chat."</div>',
      ],
    };

    if (Object.prototype.hasOwnProperty.call(simpleClaims, code)) {
      const [title, bodyHtml] = simpleClaims[code];
      pushBotEmbed(title, bodyHtml);
      return;
    }

    pushBotEmbed(
      'Invalid Code',
      `<div>❌ Code <code>${escapeHtml(code)}</code> expired sometime before real-life events.</div>`
    );
  };

  // Command dispatch table: maps `!command` names cleanly to handler functions.
  const COMMANDS = {
    '!help': () => {
      pushBotEmbed(
        'KiichuBot Help Menu',
        `
        <div class="kb-muted">Here are the available commands and how to use them:</div>
        <div><code>!dailies [user]</code> — Claim your daily stardust!</div>
        <div><code>!pull [1 or 10]</code> — Spend stardust to pull 1 or 10 community memes.</div>
        <div><code>!collection [user]</code> — View your unlocked Trading Card album &amp; lore.</div>
        <div><code>!codes</code> — View timelines, recorded passcodes &amp; carryover relics.</div>
        <div><code>!stardust</code> — Check your current stardust &amp; Fox Trust balance.</div>
        <div><code>!profile [user]</code> — View full stats, Legs &amp; 100% Backrooms checklist!</div>
        <div><code>!tasks</code> — Inspect active lockdown route &amp; known clues.</div>
        <div><code>!leaderboard [pulls, stardust, streak, current] [page]</code> — Check server rankings.</div>
        <div><code>!autorecycle</code> / <code>!bulkrecycle</code> — Manage duplicate gacha drops.</div>
        <div><code>!banner [1,2,etc.]</code> — View the current holiday banners!</div>
        <div><code>!linktwitch</code> — Check Twitch integration status.</div>
        <div><code>!claim [Code]</code> — Redeem secret words spotted in dialogues, wall notes, or FAAC inspections!</div>
        <div><code>!cheats</code> — Access totally legitimate, 100% helpful "cheats".</div>
        <div><code>!reset</code> — Wipe all save data and restart fresh from Loop 1.</div>
        `
      );
    },

    '!profile': (parts) => {
      const stats = state.getCompletionStats();
      const tp = state.getTaskProgress();
      const targetUser = parts[1] ? escapeHtml(parts[1]) : 'Kiichan';
      pushBotEmbed(
        `Profile &amp; 100% Checklist — ${targetUser} (Loop ${state.loopCount})`,
        `
        <div>🦊 <strong>Bio:</strong> Vibrant, enthusiastic, often gremlin-like, and always super receptive to her viewers!</div>
        <div>🦵 <strong>Legs Remaining:</strong> ${state.legs}/3 <span class="kb-muted">(0/3 = Permanent Save Wipe!)</span></div>
        <div>📋 <strong>Active Route:</strong> ${tp.routeTitle} (<strong>${tp.done}/${tp.total}</strong> tasks)</div>
        <div>✨ <strong>Stardust:</strong> ${state.stardust} | 🦊 <strong>Fox Trust:</strong> ${state.foxTrust}</div>
        <div>🎬 <strong>Endings:</strong> ${stats.endingsCount}/${stats.endingsTotal} | 🃏 <strong>Cards:</strong> ${stats.cardsCount}/${stats.cardsTotal}</div>
        <div>🔍 <strong>Secrets (Gustavo, ANTonio, Fox God Blessing, Maid Charm, Voice Trivia):</strong> ${stats.secretsCount}/${stats.secretsTotal}</div>
        <div>🧚 <strong>FAAC Right-Click Inspections:</strong> ${stats.inspectCount}/${stats.inspectGoal}</div>
        <div>🏆 <strong>100% Completion:</strong> <strong>${stats.percent}%</strong> — <span style="color:${stats.readyForBackrooms ? '#facc15' : '#94a3b8'};">${stats.readyForBackrooms ? '★ Backrooms Ready! Inspect the Glitched Floor Tile behind the FAAC Terminal in #mod-sanctuary!' : 'Finish all endings, cards, secrets &amp; FAAC inspections to unlock The Backrooms.'}</span></div>
        <div>👗 <strong>Equipped Cosmetic:</strong> ${state.equippedCosmetic === 'maid_outfit' ? 'Maid Outfit (Charm ON)' : 'Classic Holiday Fox'}</div>
        `
      );
    },

    '!codes': () => {
      const endingsList = [
        { id: 'ending_a', label: 'Ending A — The Mod Enforcer Scapegoat (Run 1)' },
        { id: 'ending_b', label: "Ending B — The Manager's Secret Agenda (Run 2)" },
        { id: 'ending_c', label: 'Ending C — The Ultimate Holiday Miracle (Run 3 True Ending)' },
      ];
      const codesHtml = state.meta.knownCodes.length
        ? state.meta.knownCodes.map((c) => `<code>${escapeHtml(c)}</code>`).join(', ')
        : '<span class="kb-muted">None yet — finish a loop or explore deeper!</span>';
      const carryoverHtml = state.meta.carryoverItems.length
        ? state.meta.carryoverItems
            .map((id) => `${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id}`)
            .join(', ')
        : '<span class="kb-muted">Unlocks after Ending A / B</span>';

      pushBotEmbed(
        `Timelines &amp; Recorded Meta-Codes (Loop ${state.loopCount})`,
        `
        ${endingsList
          .map(
            (e) =>
              `<div style="color:${state.hasEnding(e.id) ? '#34d399' : '#94a3b8'}">${state.hasEnding(e.id) ? '✅' : '⬜'} ${e.label}</div>`
          )
          .join('')}
        <div style="margin-top:6px;">🔐 <strong>Known Codes:</strong> ${codesHtml}</div>
        <div>🎒 <strong>Carryover Relics:</strong> ${carryoverHtml}</div>
        `
      );
    },

    '!tasks': () => {
      const tp = state.getTaskProgress();
      const hubDone = Boolean(state.getFlag('hubPowerRestored'));
      const list = [
        `<div>${hubDone ? '✅' : '⬜'} Restore power to #general Announcement Board (Fairy Lights + Broken Cable)</div>`,
      ];
      if (hubDone) {
        tp.tasks.forEach((t) => {
          const title = t.customTitle || TASK_MINIGAME_META[t.minigameId]?.title || t.minigameId;
          list.push(`<div>${t.done ? '✅' : '⬜'} ${title} (${t.sceneLabel})</div>`);
        });
      }

      const clues = ['Kiichan’s stream starts in 3 hours under Henry’s Server Lockdown.'];
      if (hubDone) clues.push('#general power is restored — side channels are open.');
      if (state.getFlag('streamKeyDecrypted')) clues.push("Kiichan's 3-band voice stream key is decrypted.");
      if (state.getFlag('assetLockerSorted')) clues.push('Holiday overlays in Asset Locker are sorted.');
      if (state.getFlag('botOverrideCleared')) clues.push('#stream-studio Mod Bot Firewall bypassed.');
      if (state.getFlag('sanctuaryGateOpen')) clues.push('Striker & Orlando opened #mod-sanctuary.');
      if (state.getFlag('miyaGiftClaimed')) clues.push('Miya & Raeka gave FAAC Signature & Memory Crystal.');
      if (state.getFlag('seedAllied')) clues.push('Seed is allied against Henry.');
      if (state.meta.knownCodes.length > 0) {
        clues.push(`Recorded codes: ${state.meta.knownCodes.join(', ')}`);
      }

      pushBotEmbed(
        `Lockdown Route: ${tp.routeTitle} (${tp.done}/${tp.total})`,
        `${list.join('')}<div style="margin-top:8px;"><strong>Known Clues</strong><br/>${clues.map((c) => `• ${c}`).join('<br/>')}</div>`
      );
    },

    '!stardust': () => {
      pushBotEmbed(
        'Stardust &amp; Currency Balance',
        `<div>✨ Current Stardust: <strong>${state.stardust}</strong></div><div>🦊 Fox Trust: <strong>${state.foxTrust}</strong></div>`
      );
    },

    '!dailies': () => {
      if (state.getFlag('kiichuDailyClaimed')) {
        pushBotEmbed(
          'Daily Cooldown Active',
          '<div>⏳ You already claimed your <code>!dailies</code> bonus during this timeline loop!</div>'
        );
      } else {
        state.setFlag('kiichuDailyClaimed', true);
        state.addStardust(15);
        audio.playPickup();
        toast('KiichuGacha: +15 ✨ Daily Stardust!');
        pushBotEmbed(
          'Daily Stardust Claimed!',
          `<div>✨ Awarded <strong>+15 Stardust</strong> to Kiichan! New balance: <strong>${state.stardust} ✨</strong></div>`
        );
      }
    },

    '!pull': (_parts, arg1) => {
      const count = arg1 === '10' ? 10 : 1;
      const cost = count === 10 ? 80 : 10;
      if (!state.spendStardust(cost)) {
        audio.playLegLost();
        pushBotEmbed(
          'Insufficient Stardust',
          `<div>You need <strong>${cost} ✨ Stardust</strong> for a ${count}-pull (you have ${state.stardust} ✨).</div>`
        );
        return;
      }
      state.setFlag('kiichuPullCount', (state.getFlag('kiichuPullCount') || 0) + count);
      audio.playPickup();
      const rolled = Array.from({ length: count }, () => {
        const idx = Math.floor(Math.random() * GACHA_POOL.length);
        return `• ${GACHA_POOL[idx]}`;
      });
      pushBotEmbed(
        `KiichuGacha ${count}x Pull (-${cost} ✨)`,
        `${rolled.join('<br/>')}<div class="kb-muted" style="margin-top:4px;">Purely cosmetic gacha dopamine! Collect real Trading Cards from NPCs &amp; minigames.</div>`
      );
    },

    '!collection': () => {
      const rows = TRADING_CARDS.map((card) => {
        const owned = state.hasCard(card.id);
        return `
          <div style="margin-bottom:8px;padding:6px 8px;border:1px solid rgba(148,163,184,0.22);border-radius:6px;background:rgba(15,23,42,0.55);">
            <div>${owned ? '🃏' : '🔒'} <strong>${owned ? card.name : '??? Locked Card ???'}</strong> <span class="kb-muted">[${card.rarity}]</span></div>
            <pre class="ascii-art">${owned ? card.ascii : ' [ ? ? ? ]\n (  . .  )\n  -------'}</pre>
            <div class="kb-muted">${owned ? card.lore : 'Discover secrets, trades, or minigames to collect.'}</div>
          </div>
        `;
      });
      pushBotEmbed(
        `Trading Card Collection (${state.meta.discoveredCards.length}/${TRADING_CARDS.length})`,
        rows.join('')
      );
    },

    '!leaderboard': (parts, arg1) => {
      const arg2 = (parts[2] || '').toLowerCase();
      let category = 'pulls';
      let page = 1;

      if (!arg1) {
        category = 'pulls';
        page = 1;
      } else if (/^\d+$/.test(arg1)) {
        category = 'pulls';
        page = parseInt(arg1, 10) || 1;
      } else if (Object.prototype.hasOwnProperty.call(LEADERBOARDS, arg1)) {
        // Using `hasOwnProperty.call` prevents inputs like `!leaderboard toString` from matching Object.prototype!
        category = arg1;
        const parsedPage = parseInt(arg2, 10);
        page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
      } else {
        pushBotEmbed(
          'Invalid Leaderboard Category',
          '<div>Usage: <code>!leaderboard [pulls | stardust | streak | current] [page]</code></div>'
        );
        return;
      }

      const config = LEADERBOARDS[category];
      const playerValue =
        category === 'pulls'
          ? state.getFlag('kiichuPullCount') || 0
          : category === 'stardust'
            ? state.stardust || 0
            : state.getFlag('kiichuDailyClaimed')
              ? 1
              : 0;

      // Sort descending by value, breaking ties by original entry order.
      const sortedEntries = [
        ...config.entries.map((entry, idx) => ({ ...entry, order: idx, isSelf: false })),
        { name: 'Kiichan', value: playerValue, order: config.entries.length, isSelf: true },
      ].sort((a, b) => b.value - a.value || a.order - b.order);

      const perPage = 10;
      const totalPages = Math.ceil(sortedEntries.length / perPage);
      if (page > totalPages) {
        pushBotEmbed(
          config.title,
          `<div>Page ${page} is empty. Available pages: 1–${totalPages}.</div>`
        );
        return;
      }

      const playerRank = sortedEntries.findIndex((entry) => entry.isSelf) + 1;
      const startIdx = (page - 1) * perPage;
      const pageRows = sortedEntries.slice(startIdx, startIdx + perPage);

      const rowsHtml = pageRows
        .map((row, idx) => {
          const rank = startIdx + idx + 1;
          return `<div class="kb-lb-row${row.isSelf ? ' is-self' : ''}"><span class="kb-lb-rank">#${rank}</span><span class="kb-lb-entry">${escapeHtml(row.name)} | ${config.format(row.value)}</span></div>`;
        })
        .join('');

      const catBtns = ['pulls', 'stardust', 'streak', 'current']
        .map(
          (cat) =>
            `<button type="button" class="kb-chip kb-lb-btn${cat === category ? ' is-active' : ''}" data-lb-cmd="!leaderboard ${cat} 1">${cat}</button>`
        )
        .join('');
      const prevBtn =
        page > 1
          ? `<button type="button" class="kb-chip kb-lb-btn" data-lb-cmd="!leaderboard ${category} ${page - 1}">◀ Prev</button>`
          : '';
      const nextBtn =
        page < totalPages
          ? `<button type="button" class="kb-chip kb-lb-btn" data-lb-cmd="!leaderboard ${category} ${page + 1}">Next ▶</button>`
          : '';
      const actionsHtml = `<div class="kb-lb-actions">${catBtns}${prevBtn}${nextBtn}</div>`;

      pushBotEmbed(
        config.title,
        `
        <div class="kb-lb-list">${rowsHtml}</div>
        <div class="kb-lb-footer">
          <span class="kb-lb-avatar">🦊</span>
          <span>Your rank: #${playerRank}</span>
          <span class="kb-lb-sep">|</span>
          <span>Page ${page}</span>
        </div>
        `,
        actionsHtml
      );
    },

    '!autorecycle': () => {
      pushBotEmbed(
        'Recycle Utility',
        '<div>♻️ Auto-recycled 0 duplicate cards into <strong>0.0001 Stardust</strong>. Eco-friendly!</div>'
      );
    },

    '!banner': (_parts, arg1) => {
      pushBotEmbed(
        `Active Gacha Banners (${escapeHtml(arg1 || '1')})`,
        `
        <div><strong>Banner 1:</strong> Holiday Foxes &amp; Finding Aneno Rate-Up! 🦊🏖️</div>
        <div><strong>Banner 2:</strong> Verified Patriotic Colors &amp; ANTonio Special ✅🇵🇭🐜</div>
        `
      );
    },

    '!linktwitch': () => {
      pushBotEmbed(
        'Twitch Account Link',
        '<div>🟣 Connected to <strong>twitch.tv/kiichan</strong> — Holiday Stream countdown: T-minus 3 hours!</div>'
      );
    },

    '!claim': (parts) => handleClaim(parts),

    '!reset': (_parts, arg1) => {
      if (arg1 === 'confirm') {
        executeFullReset();
        return;
      }
      pushBotEmbed(
        '⚠️ Confirm Full Save Reset',
        `
        <div>This will <strong>wipe all timelines, trading cards, secrets, and progress</strong> and restart fresh from Loop 1.</div>
        <div class="kb-muted" style="margin-top:4px;">Click below to confirm or run <code>!reset confirm</code>.</div>
        <div style="margin-top:8px;">
          <button type="button" class="btn-danger kb-confirm-reset">Confirm Full Reset</button>
        </div>
        `
      );
    },

    '!cheats': () => {
      pushBotEmbed(
        'Firefox’s Totally Legit Cheat Console',
        `
        <div class="kb-muted">Warning: guaranteed to provide zero tactical advantage.</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
          <button type="button" class="btn-secondary kb-cheat" data-cheat="infinite_dust">💰 Infinite Stardust</button>
          <button type="button" class="btn-secondary kb-cheat" data-cheat="antonio_legs">🐜 6-Leg God Mode</button>
          <button type="button" class="btn-secondary kb-cheat" data-cheat="instant_100">🏆 Instant 100%</button>
          <button type="button" class="btn-secondary kb-cheat" data-cheat="patriot_mode">🇵🇭 Pinoy Flag Boost</button>
          <button type="button" class="btn-secondary kb-cheat" data-cheat="upside_down">🙃 Flip Screen</button>
        </div>
        `
      );
    },
  };
  COMMANDS['!timelines'] = COMMANDS['!codes'];
  COMMANDS['!bulkrecycle'] = COMMANDS['!autorecycle'];

  const runCommand = (rawInput) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;
    pushUserMsg(trimmed);
    audio.playClick();

    // Allow entering the hidden QA code directly or via `!claim I WANT BACKROOMS`.
    const normalizedDirect = trimmed.replace(/\s+/g, ' ').toUpperCase();
    if (normalizedDirect === 'I WANT BACKROOMS' || normalizedDirect === 'IWANTBACKROOMS') {
      handleClaim(['!claim', 'I WANT BACKROOMS']);
      return;
    }

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg1 = (parts[1] || '').toLowerCase();

    if (Object.prototype.hasOwnProperty.call(COMMANDS, cmd)) {
      COMMANDS[cmd](parts, arg1);
      return;
    }

    pushBotEmbed(
      'Unknown Command',
      `<div>❓ Unknown command <code>${escapeHtml(cmd)}</code>. Type <code>!help</code> to see all KiichuBot commands!</div>`
    );
  };

  // Event delegation on `#kb-chips` and `#kb-log`: ONE listener each handles all dynamic buttons.
  chipsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.kb-chip');
    if (btn) runCommand(btn.dataset.cmd);
  });

  logEl.addEventListener('click', (event) => {
    const lbBtn = event.target.closest('.kb-lb-btn');
    if (lbBtn) {
      runCommand(lbBtn.dataset.lbCmd);
      return;
    }
    if (event.target.closest('.kb-open-seed-img, .kb-easter-img')) {
      audio.playClick();
      modals.openImageModal(SEED_MAGAZINE_IMAGE);
      return;
    }
    if (event.target.closest('.kb-confirm-reset')) {
      executeFullReset();
      return;
    }
    if (event.target.closest('.kb-enter-backrooms')) {
      audio.playClick();
      modals.close();
      modals.loadScene('backrooms');
      return;
    }
    const cheatBtn = event.target.closest('.kb-cheat');
    if (cheatBtn) {
      triggerCheat(cheatBtn.dataset.cheat);
    }
  });

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputEl.value;
    inputEl.value = '';
    runCommand(val);
  });

  pushBotEmbed(
    'KiichuGacha Connected',
    '<div>Type <code>!help</code> for the full bot menu, <code>!profile</code> for your full stats, <code>!tasks</code> for route progress, or <code>!cheats</code> for questionable decisions.</div>'
  );
  inputEl.focus();

  return () => {
    if (scrollRaf !== null) {
      window.cancelAnimationFrame(scrollRaf);
      scrollRaf = null;
    }
  };
}
