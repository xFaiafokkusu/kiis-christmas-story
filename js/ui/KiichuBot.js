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
          '!codes',
          '!dailies',
          '!pull 1',
          '!leaderboard',
          '!banner',
          '!eggs',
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
  const MAX_LOG_MESSAGES = 36;
  let scrollRaf = null;

  const scheduleScroll = () => {
    if (scrollRaf !== null) return;
    scrollRaf = window.requestAnimationFrame(() => {
      scrollRaf = null;
      logEl.scrollTop = logEl.scrollHeight;
    });
  };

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
    trimLog();
    scheduleScroll();
  };

  const renderHelpMenu = () => {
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
      <div><code>!claim [Code]</code> — Redeem a special secret or community meme code!</div>
      <div><code>!eggs</code> / <code>!dm [Seed|Henry|bacon]</code> — Server Easter Egg hunt hints!</div>
      <div><code>!cheats</code> — Access totally legitimate, 100% helpful "cheats".</div>
      <div><code>!reset</code> — Wipe all save data and restart fresh from Loop 1.</div>
      `
    );
  };

  const showEggLoopStep = (target) => {
    if (state.getFlag('eggHuntDeleted')) {
      pushBotEmbed(
        '💻 Firefox Deleted The Egg Button',
        '<div>🥚 Are you happy now? Every emoji is an egg and there are STILL no real eggs hidden on the server.</div>'
      );
      return;
    }

    const hops = (state.getFlag('eggHuntLoops') || 0) + 1;
    state.setFlag('eggHuntLoops', hops);

    const steps = {
      bacon: {
        title: 'bacon 🍣 — Easter Egg Tip',
        color: '#22c55e',
        msg: 'Fun fact if you DM Seed he will give you hints of locations of eggs we have hidden all over the server 😅',
        btnText: 'DM Seed for egg hints',
        next: 'seed',
      },
      seed: {
        title: 'Forwarded DM from Seed 🛡️',
        color: '#16a34a',
        msg: 'Ah yes, you have done well reaching this far. If you managed to message me, it means you have fallen victim to the classic blunder of misinformation. You must retrace your steps and inquire upon the original source of information (i.e. ask Henry for hints.) Good luck on your ventures.',
        btnText: 'DM Henry for egg hints',
        next: 'henry',
      },
      henry: {
        title: 'DM from Henry 💼',
        color: '#dc2626',
        msg: 'Ah yes, you have done well reaching this far. If you managed to message me, it means you have fallen victim to the classic blunder of misinformation. You must retrace your steps and inquire upon the original source of information. (i.e ask bacon for hints.) Good luck on your ventures.',
        btnText: 'Ask bacon for egg hints',
        next: 'bacon',
      },
    };

    const s = steps[target] || steps.bacon;
    const cycles = Math.floor(hops / 3);
    if (cycles >= 7) {
      state.setFlag('eggHuntBlocked', true);
    }
    const isBlocked = Boolean(state.getFlag('eggHuntBlocked'));

    let metaNote = '';
    if (cycles >= 7 && hops % 3 === 0) {
      metaNote = `<div class="kb-muted" style="color:#f43f5e;margin-top:4px;">💻 Firefox: "WAIT A SECOND. ${cycles} full loops?! Are you mental?! That’s it—I’m graying out the button!"</div>`;
      modals?.dialogue?.showFirefoxGlitch?.(
        `Firefox: "WAIT A SECOND. ${cycles} full loops?! Are you mental?! That’s it—I’m graying out the button. You are cut off!"`,
        11000
      );
    } else if (hops >= 6 && hops % 3 === 0) {
      metaNote = `<div class="kb-muted" style="color:#22d3ee;margin-top:4px;">💻 Firefox: "You’ve looped Bacon → Seed → Henry ${cycles} full times. Spoiler: there is STILL no real answer!"</div>`;
    }

    pushBotEmbed(
      s.title,
      `
      <div style="border-left:3px solid ${s.color};padding-left:8px;">${s.msg}</div>
      ${metaNote}
      <div style="margin-top:6px;">
        <button type="button" class="btn-secondary kb-egg-next${isBlocked ? ' choice-btn-blocked' : ''}" ${isBlocked ? 'aria-disabled="true"' : ''} data-next="${s.next}">${s.btnText}</button>
      </div>
      `
    );
    if (hops >= 6 && hops % 3 === 0) {
      toast(`Loop #${cycles}! Still no real Easter Egg answer!`);
    }
    const btn = logEl.lastElementChild?.querySelector('.kb-egg-next');
    btn?.addEventListener('click', () => {
      if (state.getFlag('eggHuntBlocked')) {
        audio.playFirefoxGlitch();
        const clicks = (state.getFlag('eggHuntStubbornClicks') || 0) + 1;
        state.setFlag('eggHuntStubbornClicks', clicks);
        btn.classList.remove('choice-shake');
        void btn.offsetWidth;
        btn.classList.add('choice-shake');
        if (clicks === 1) {
          pushBotEmbed('💻 Firefox', '<div>Hey! I grayed that button out for a reason! Stop clicking it!</div>');
        } else if (clicks === 2) {
          pushBotEmbed('💻 Firefox', '<div>Bro, it is LITERALLY grayed out. Click it again and I delete the button!</div>');
        } else {
          state.setFlag('eggHuntDeleted', true);
          state.setFlag('eggEmojiMode', true);
          btn.remove();
          toast('🥚 EGG MODE ACTIVATED: Every emoji is now an egg!');
          pushBotEmbed(
            '💻 Firefox',
            '<div>FINE. Button DELETED. Are you happy now?! Every single emoji in the game is an egg now. 🥚</div>'
          );
          modals?.dialogue?.showFirefoxGlitch?.(
            'Firefox: "FINE. Button DELETED. Are you happy now?! Every single emoji in the game is an egg now. 🥚"',
            12000
          );
        }
        return;
      }
      audio.playClick();
      pushUserMsg(`!dm ${btn.dataset.next}`);
      showEggLoopStep(btn.dataset.next);
    });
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
        `Profile & 100% Checklist — ${targetUser} (Loop ${state.loopCount})`,
        `
        <div>🦊 <strong>Bio:</strong> Vibrant, enthusiastic, often gremlin-like, and always super receptive to her viewers!</div>
        <div>🦵 <strong>Legs Remaining:</strong> ${state.legs}/3 <span class="kb-muted">(0/3 = Permanent Save Wipe!)</span></div>
        <div>📋 <strong>Active Route:</strong> ${tp.routeTitle} (<strong>${tp.done}/${tp.total}</strong> tasks)</div>
        <div>✨ <strong>Stardust:</strong> ${state.stardust} | 🦊 <strong>Fox Trust:</strong> ${state.foxTrust}</div>
        <div>🎬 <strong>Endings:</strong> ${stats.endingsCount}/${stats.endingsTotal} | 🃏 <strong>Cards:</strong> ${stats.cardsCount}/${stats.cardsTotal}</div>
        <div>🔍 <strong>Secrets (Gustavo, ANTonio, Fox God Blessing, Maid Charm, Voice Trivia):</strong> ${stats.secretsCount}/${stats.secretsTotal}</div>
        <div>🧚 <strong>FAAC Right-Click Inspections:</strong> ${stats.inspectCount}/${stats.inspectGoal}</div>
        <div>🏆 <strong>100% Completion:</strong> <strong>${stats.percent}%</strong> — <span style="color:${stats.readyForBackrooms ? '#facc15' : '#94a3b8'};">${stats.readyForBackrooms ? '★ Backrooms Ready! Inspect the Glitched Floor Tile behind the FAAC Terminal in #mod-sanctuary!' : 'Finish all endings, cards, secrets & FAAC inspections to unlock The Backrooms.'}</span></div>
        <div>👗 <strong>Equipped Cosmetic:</strong> ${state.equippedCosmetic === 'maid_outfit' ? 'Maid Outfit (Charm ON)' : 'Classic Holiday Fox'}</div>
        `
      );
      return;
    }

    if (cmd === '!codes' || cmd === '!timelines') {
      const endingsList = [
        { id: 'ending_a', label: 'Ending A — The Mod Enforcer Scapegoat (Run 1)' },
        { id: 'ending_b', label: "Ending B — The Manager's Secret Agenda (Run 2)" },
        { id: 'ending_c', label: 'Ending C — The Ultimate Holiday Miracle (Run 3 True Ending)' },
      ];
      const codesHtml = state.meta.knownCodes.length
        ? state.meta.knownCodes.map((c) => `<code>${c}</code>`).join(', ')
        : '<span class="kb-muted">None yet — finish a loop or explore deeper!</span>';
      const carryoverHtml = state.meta.carryoverItems.length
        ? state.meta.carryoverItems
            .map((id) => `${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id}`)
            .join(', ')
        : '<span class="kb-muted">Unlocks after Ending A / B</span>';

      pushBotEmbed(
        `Timelines & Recorded Meta-Codes (Loop ${state.loopCount})`,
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
      const rawCode = parts.slice(1).join(' ').trim().replace(/\s+/g, ' ');
      const code = rawCode.toUpperCase();
      if (!code) {
        pushBotEmbed('Usage: !claim [Code]', '<div>Try secret words like <code>ANENO</code>, <code>FILIPINO</code>, or <code>ANTONIO</code>!</div>');
      } else if (code === 'SAPAKAN TAYO GRASS' || code === 'SAPAKANTAYOGRASS') {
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
      } else if (code === 'FAAC' || code === 'BEST GIRL' || code === 'FAAC IS BEST GIRL') {
        pushBotEmbed(
          'Deleted User • 07/11/2021 19:59',
          `
          <div class="kb-muted">↳ @Deleted User: faac is best girl</div>
          <div>🟡 <strong>Deleted User:</strong> faac is forever best girl</div>
          <div style="margin-top:4px;"><span style="background:#232733;padding:2px 6px;border-radius:6px;font-size:11px;">🦊 1</span></div>
          `
        );
      } else if (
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
        const openFull = () => {
          audio.playClick();
          modals.openImageModal({
            title: 'MEETING THE REAL SEED — Mod Magazine Special',
            src: './assets/images/meeting-the-real-seed.jpg',
            caption: 'Know more about your favorite moderators while they wait for their car repairs.',
            alt: 'Meeting the Real Seed — interview magazine page with Henry and Seed',
          });
        };
        const lastMsg = logEl.lastElementChild;
        lastMsg?.querySelector('.kb-open-seed-img')?.addEventListener('click', openFull);
        lastMsg?.querySelector('.kb-easter-img')?.addEventListener('click', openFull);
      } else if (code === 'ANENO') {
        pushBotEmbed('Code: ANENO', '<div>🏖️ "Wait, is this Finding Nemo or Finding Aneno?!" — Verified beach episode enjoyer!</div>');
      } else if (code === 'FILIPINO' || code === 'PH') {
        pushBotEmbed('Code: FILIPINO', '<div>🇵🇭 "✅✅✅🦅🇵🇭 Confirmed by sir Grass (100% real lore)!"</div>');
      } else if (code === 'ANTONIO') {
        pushBotEmbed('Code: ANTONIO', '<div>🐜 ANTonio salutes you with all six legs from under Kiichan’s desk!</div>');
      } else if (code === 'EGGS' || code === 'BACON') {
        showEggLoopStep('bacon');
      } else if (code === '1234' || code === '1998') {
        pushBotEmbed('Nice Try!', '<div>💻 Firefox: "Wrong box, hacker! Admin codes go in the actual hatch terminal, not Discord bot chat."</div>');
      } else {
        pushBotEmbed('Invalid Code', `<div>❌ Code <code>${escapeHtml(code)}</code> expired sometime before real-life events.</div>`);
      }
      return;
    }

    if (cmd === '!eggs' || cmd === '!egg') {
      showEggLoopStep('bacon');
      return;
    }

    if (cmd === '!dm') {
      if (arg1 === 'seed' || arg1 === 'henry' || arg1 === 'bacon') {
        showEggLoopStep(arg1);
      } else {
        pushBotEmbed(
          'Usage: !dm [Seed | Henry | bacon]',
          '<div>Try <code>!dm Seed</code>, <code>!dm Henry</code>, or <code>!dm bacon</code> for Easter Egg hunt hints!</div>'
        );
      }
      return;
    }

    if (cmd === '!reset') {
      const executeFullReset = () => {
        audio.playClick();
        state.fullHardWipe();
        modals.close(true);
        modals.loadScene('discord_hub');
        modals.dialogue.start('kiichan_intro');
        toast('Save data wiped! Starting fresh Loop 1.');
      };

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
      logEl.lastElementChild
        ?.querySelector('.kb-confirm-reset')
        ?.addEventListener('click', executeFullReset);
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
      logEl.lastElementChild?.querySelectorAll('.kb-cheat').forEach((btn) => {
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

  return () => {
    if (scrollRaf !== null) {
      window.cancelAnimationFrame(scrollRaf);
      scrollRaf = null;
    }
  };
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
