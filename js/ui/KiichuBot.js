import { TRADING_CARDS } from '../data/items.js';
import { TASK_MINIGAME_META } from '../engine/RunRandomizer.js';

const GACHA_POOL = [
  'Kiichan (Pinoy Edition 🇵🇭)',
  'Finding Aneno (Beach Episode SR)',
  'Timeless — Definitely Not A Mod',
  'Koyi — Text-Only Cosplay Queen',
  'Orlando — Yapping in Voice Lounge',
  'ANTonio — 6-Legged Holiday Ant 🐜',
  'Gustavo — Peeking Behind Rack R4',
  'FAAC — "Hey! Listen!" Navi Fairy 🧚',
  'bossman — 20 TPS Minecraft Wizard',
  'SirGrass — Certified Flag Theorist ✅',
];

/**
 * Discord-style #kiichu-bot channel powered by KiichuGacha [APP].
 * Players check stats, task progress, cards, and run community/cheat commands here.
 */
export function renderKiichuBot(container, { state, audio, toast, modals, triggerCheat }) {
  container.innerHTML = `
    <div class="kiichubot-wrap">
      <div class="kiichubot-log" id="kb-log"></div>
      <div class="kb-chips" id="kb-chips">
        ${[
          '!help',
          '!profile',
          '!tasks',
          '!stardust',
          '!collection',
          '!dailies',
          '!pull 1',
          '!leaderboard',
          '!banner',
          '!cheats',
        ]
          .map(
            (cmd) =>
              `<button type="button" class="kb-chip" data-cmd="${cmd}">${cmd}</button>`
          )
          .join('')}
      </div>
      <form class="kb-form" id="kb-form">
        <input id="kb-input" class="kb-input" placeholder="Message #kiichu-bot (try !help or !profile)..." autocomplete="off" />
        <button type="submit" class="btn-primary">Send</button>
      </form>
    </div>
  `;

  const logEl = container.querySelector('#kb-log');
  const formEl = container.querySelector('#kb-form');
  const inputEl = container.querySelector('#kb-input');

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
    logEl.scrollTop = logEl.scrollHeight;
  };

  const pushBotEmbed = (title, linesHtml) => {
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
      </div>
    `;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
  };

  const renderHelpMenu = () => {
    pushBotEmbed(
      'KiichuBot Help Menu',
      `
      <div class="kb-muted">Here are the available commands and how to use them:</div>
      <div><code>!dailies [user]</code> — Claim your daily stardust!</div>
      <div><code>!pull [1 or 10]</code> — Spend stardust to pull 1 or 10 community memes.</div>
      <div><code>!collection [user]</code> — View your unlocked Trading Card collection.</div>
      <div><code>!stardust</code> — Check your current stardust &amp; Fox Trust balance.</div>
      <div><code>!profile [user]</code> — View your full investigation stats, Legs &amp; 100% progress!</div>
      <div><code>!tasks</code> — Inspect active lockdown route &amp; objective checklist.</div>
      <div><code>!leaderboard [pulls, stardust, streak, current] [page]</code> — Check server rankings.</div>
      <div><code>!autorecycle</code> / <code>!bulkrecycle</code> — Manage duplicate gacha drops.</div>
      <div><code>!banner [1,2,etc.]</code> — View the current holiday banners!</div>
      <div><code>!linktwitch</code> — Check Twitch integration status.</div>
      <div><code>!claim [Code]</code> — Redeem a special secret or community meme code!</div>
      <div><code>!cheats</code> — Access totally legitimate, 100% helpful "cheats".</div>
      `
    );
  };

  const runCommand = (rawInput) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;
    pushUserMsg(trimmed);
    audio.playClick();

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg1 = (parts[1] || '').toLowerCase();

    if (cmd === '!help') {
      renderHelpMenu();
      return;
    }

    if (cmd === '!profile') {
      const stats = state.getCompletionStats();
      const tp = state.getTaskProgress();
      const targetUser = parts[1] ? escapeHtml(parts[1]) : 'Kiichan';
      pushBotEmbed(
        `Profile — ${targetUser} (Loop ${state.loopCount})`,
        `
        <div>🦵 <strong>Legs Remaining:</strong> ${state.legs}/3 <span class="kb-muted">(0/3 = Permanent Save Wipe!)</span></div>
        <div>📋 <strong>Active Route:</strong> ${tp.routeTitle} (<strong>${tp.done}/${tp.total}</strong> tasks)</div>
        <div>✨ <strong>Stardust:</strong> ${state.stardust} | 🦊 <strong>Fox Trust:</strong> ${state.foxTrust}</div>
        <div>🎬 <strong>Endings:</strong> ${stats.endingsCount}/${stats.endingsTotal} | 🃏 <strong>Cards:</strong> ${stats.cardsCount}/${stats.cardsTotal}</div>
        <div>🔍 <strong>Secrets:</strong> ${stats.secretsCount}/${stats.secretsTotal} | 🧚 <strong>Navi-FAAC Inspections:</strong> ${stats.inspectCount}/${stats.inspectGoal}</div>
        <div>🏆 <strong>100% Completion:</strong> <strong>${stats.percent}%</strong> ${stats.readyForBackrooms ? '— ★ Backrooms tile unlocked in #mod-sanctuary!' : ''}</div>
        <div>👗 <strong>Equipped Cosmetic:</strong> ${state.equippedCosmetic === 'maid_outfit' ? 'Maid Outfit (Charm ON)' : 'Classic Holiday Fox'}</div>
        `
      );
      return;
    }

    if (cmd === '!tasks') {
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
      pushBotEmbed(`Lockdown Route: ${tp.routeTitle} (${tp.done}/${tp.total})`, list.join(''));
      return;
    }

    if (cmd === '!stardust') {
      pushBotEmbed(
        'Stardust & Currency Balance',
        `<div>✨ Current Stardust: <strong>${state.stardust}</strong></div><div>🦊 Fox Trust: <strong>${state.foxTrust}</strong></div>`
      );
      return;
    }

    if (cmd === '!dailies') {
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
      return;
    }

    if (cmd === '!pull') {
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
      return;
    }

    if (cmd === '!collection') {
      const rows = TRADING_CARDS.map((card) => {
        const owned = state.hasCard(card.id);
        return `<div>${owned ? '🃏' : '🔒'} <strong>${owned ? card.name : '??? Locked ???'}</strong> <span class="kb-muted">[${card.rarity}]</span></div>`;
      });
      pushBotEmbed(
        `Trading Card Collection (${state.meta.discoveredCards.length}/${TRADING_CARDS.length})`,
        `${rows.join('')}<div style="margin-top:6px;"><button type="button" class="btn-secondary kb-open-cards">Open Visual Card Album</button></div>`
      );
      logEl.querySelector('.kb-open-cards:last-of-type')?.addEventListener('click', () => {
        modals.openJournal('cards');
      });
      return;
    }

    if (cmd === '!leaderboard') {
      const pulls = state.getFlag('kiichuPullCount') || 0;
      pushBotEmbed(
        `Server Leaderboard (${arg1 || 'stardust'})`,
        `
        <div>1. <strong>Timeless</strong> (Not a mod, just built different) — 9,999 ✨</div>
        <div>2. <strong>Koyi</strong> (Text-Only Cosplay Archive) — 4,200 ✨</div>
        <div>3. <strong>Orlando</strong> (Multitasking Rae &amp; Kii chat) — 2,026 ✨</div>
        <div>4. <strong>aneno</strong> (Found at the beach reef 🏖️) — 1,337 ✨</div>
        <div>5. <strong>Kiichan (You)</strong> — ${state.stardust} ✨ | ${pulls} pulls</div>
        `
      );
      return;
    }

    if (cmd === '!autorecycle' || cmd === '!bulkrecycle') {
      pushBotEmbed(
        'Recycle Utility',
        '<div>♻️ Auto-recycled 0 duplicate cards into <strong>0.0001 Stardust</strong>. Eco-friendly!</div>'
      );
      return;
    }

    if (cmd === '!banner') {
      pushBotEmbed(
        `Active Gacha Banners (${arg1 || '1'})`,
        `
        <div><strong>Banner 1:</strong> Holiday Foxes &amp; Finding Aneno Rate-Up! 🦊🏖️</div>
        <div><strong>Banner 2:</strong> Verified Patriotic Colors &amp; ANTonio Special ✅🇵🇭🐜</div>
        `
      );
      return;
    }

    if (cmd === '!linktwitch') {
      pushBotEmbed(
        'Twitch Account Link',
        '<div>🟣 Connected to <strong>twitch.tv/kiichan</strong> — Holiday Stream countdown: T-minus 3 hours!</div>'
      );
      return;
    }

    if (cmd === '!claim') {
      const code = (parts[1] || '').toUpperCase();
      if (!code) {
        pushBotEmbed('Usage: !claim [Code]', '<div>Try secret words like <code>ANENO</code>, <code>FILIPINO</code>, or <code>ANTONIO</code>!</div>');
      } else if (code === 'ANENO') {
        pushBotEmbed('Code: ANENO', '<div>🏖️ "Wait, is this Finding Nemo or Finding Aneno?!" — Verified beach episode enjoyer!</div>');
      } else if (code === 'FILIPINO' || code === 'PH') {
        pushBotEmbed('Code: FILIPINO', '<div>🇵🇭 "✅✅✅🦅🇵🇭 Confirmed by sir Grass (100% real lore)!"</div>');
      } else if (code === 'ANTONIO') {
        pushBotEmbed('Code: ANTONIO', '<div>🐜 ANTonio salutes you with all six legs from under Kiichan’s desk!</div>');
      } else if (code === '1234' || code === '1998') {
        pushBotEmbed('Nice Try!', '<div>💻 Firefox: "Wrong box, hacker! Admin codes go in the actual hatch terminal, not Discord bot chat."</div>');
      } else {
        pushBotEmbed('Invalid Code', `<div>❌ Code <code>${escapeHtml(code)}</code> expired sometime before real-life events.</div>`);
      }
      return;
    }

    if (cmd === '!cheats') {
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
      logEl.querySelectorAll('.kb-cheat').forEach((btn) => {
        btn.addEventListener('click', () => triggerCheat(btn.dataset.cheat));
      });
      return;
    }

    pushBotEmbed(
      'Unknown Command',
      `<div>❓ Unknown command <code>${escapeHtml(cmd)}</code>. Type <code>!help</code> to see all KiichuBot commands!</div>`
    );
  };

  container.querySelectorAll('.kb-chip').forEach((btn) => {
    btn.addEventListener('click', () => runCommand(btn.dataset.cmd));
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
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
