/**
 * ============================================================================
 * TaskMinigamesExtra.js — 4 Arcade-Style Task Minigames
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Implements 4 fast-paced action/timing task minigames:
 *     5) `renderClearSpam`      — Swat 10 bouncing spam bots, avoid 3 emotes
 *     6) `renderFuelCocoa`      — Hold-to-pour 3 mugs into 70%–86% target band
 *     7) `renderUploadOverlays` — Click expiring `+14%` boosts against decay
 *     8) `renderCleanVent`      — Click 7 frost/sticky-note obstacles off vent
 *
 * HOW IT CONNECTS:
 *   Imported and registered in `js/ui/ModalsManager.js`.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Simple 2D Bounce Physics — flipping `vx *= -1` / `vy *= -1` at walls.
 *   2. Ignoring Key Auto-Repeat (`!e.repeat`) when holding Spacebar to pour.
 *   3. `Set` Timer Tracking (`expireTimers`) — tracking dynamically spawned
 *      `setTimeout`s so closing the modal early cancels every single one.
 *   4. `window.blur` Safety — releasing held controls if the user Alt-Tabs away.
 * ============================================================================
 */

export function renderClearSpam(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  const SPAM_TAGS = [
    '[AUTO_MOD]',
    '[KPI_AD]',
    '[LOCK_BOT]',
    '[NO_FUN]',
    '[SPAM_99]',
    '[CORP_BOT]',
    '[TIMEOUT]',
    '[PING_BOT]',
    '[DM_SCAM]',
    '[BAN_WAVE]',
  ];
  const DECOY_EMOTES = ['🦊', '🎄', '☕'];
  const TARGET_SWATS = 10;

  let swatted = 0;
  let rafId = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Click all <strong>10 red spam bots</strong>! Don't bonk the friendly emotes!</span>
        <strong id="spam-count">0 / ${TARGET_SWATS} Purged</strong>
      </div>
      <div class="spam-arena" id="spam-arena"></div>
      <div id="spam-status" style="text-align:center;color:#94a3b8;">Swat the red corporate spam bots!</div>
    </div>
  `;

  const arena = container.querySelector('#spam-arena');
  const countEl = container.querySelector('#spam-count');
  const statusEl = container.querySelector('#spam-status');

  const entities = [];
  const speedScale = isMobile ? 0.72 : 1;

  SPAM_TAGS.forEach((label) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'spam-entity spam-bot';
    el.textContent = label;
    arena.appendChild(el);

    const ent = {
      el,
      isSpam: true,
      alive: true,
      x: 10 + Math.random() * 72,
      y: 10 + Math.random() * 72,
      vx: (Math.random() < 0.5 ? -1 : 1) * (0.11 + Math.random() * 0.1) * speedScale,
      vy: (Math.random() < 0.5 ? -1 : 1) * (0.09 + Math.random() * 0.09) * speedScale,
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!ent.alive) return;
      ent.alive = false;
      el.remove();
      swatted += 1;
      audio.playPickup();
      countEl.textContent = `${swatted} / ${TARGET_SWATS} Purged`;
      statusEl.textContent = 'Bot purged!';
      statusEl.style.color = '#34d399';
      if (swatted >= TARGET_SWATS) {
        audio.playSuccess();
        onComplete?.();
        toast('Spam bots cleared!');
        closeModal();
      }
    });
    entities.push(ent);
  });

  DECOY_EMOTES.forEach((label) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'spam-entity spam-friend';
    el.textContent = label;
    arena.appendChild(el);

    const ent = {
      el,
      isSpam: false,
      alive: true,
      x: 12 + Math.random() * 70,
      y: 12 + Math.random() * 70,
      vx: (Math.random() < 0.5 ? -1 : 1) * 0.09 * speedScale,
      vy: (Math.random() < 0.5 ? -1 : 1) * 0.09 * speedScale,
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.playLegLost();
      statusEl.textContent = "Careful—that's a friendly community emote!";
      statusEl.style.color = '#fde047';
    });
    entities.push(ent);
  });

  let lastTime = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    const step = dt * 60;
    for (const ent of entities) {
      if (!ent.alive) continue;
      ent.x += ent.vx * step;
      ent.y += ent.vy * step;
      if (ent.x <= 2 || ent.x >= 80) {
        ent.x = Math.max(2, Math.min(80, ent.x));
        ent.vx *= -1;
      }
      if (ent.y <= 4 || ent.y >= 80) {
        ent.y = Math.max(4, Math.min(80, ent.y));
        ent.vy *= -1;
      }
      ent.el.style.left = `${ent.x}%`;
      ent.el.style.top = `${ent.y}%`;
    }
    rafId = window.requestAnimationFrame(tick);
  };
  rafId = window.requestAnimationFrame(tick);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
  };
}

export function renderFuelCocoa(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  const POUR_RATE = isMobile ? 28 : 36;
  let cup = 1;
  let level = 0;
  let pouring = false;
  let rafId = null;
  let lastTime = performance.now();

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Hold <strong>POUR</strong> to fill the mug into the green band (70%–86%)!</span>
        <strong id="cocoa-cup">Mug 1 / 3</strong>
      </div>
      <div class="panel-card" style="align-items:center;gap:12px;">
        <div class="cocoa-gauge">
          <div class="cocoa-target"></div>
          <div class="cocoa-fill" id="cocoa-fill" style="height:0%;"></div>
        </div>
        <div id="cocoa-pct" style="font-family:monospace;color:#fde047;">0%</div>
        <button id="cocoa-pour" type="button" class="btn-primary">HOLD TO POUR (or Space)</button>
      </div>
      <div id="cocoa-status" style="text-align:center;color:#94a3b8;">Release inside the green zone! Overfilling spills.</div>
    </div>
  `;

  const cupEl = container.querySelector('#cocoa-cup');
  const fillEl = container.querySelector('#cocoa-fill');
  const pctEl = container.querySelector('#cocoa-pct');
  const pourBtn = container.querySelector('#cocoa-pour');
  const statusEl = container.querySelector('#cocoa-status');

  const updateView = () => {
    fillEl.style.height = `${Math.min(100, level)}%`;
    pctEl.textContent = `${Math.round(level)}%`;
  };

  const stopPouring = () => {
    if (!pouring) return;
    pouring = false;
    if (level >= 70 && level <= 86) {
      audio.playPickup();
      if (cup >= 3) {
        audio.playSuccess();
        onComplete?.();
        toast('Hot cocoa brewed to perfection!');
        closeModal();
        return;
      }
      cup += 1;
      level = 0;
      cupEl.textContent = `Mug ${cup} / 3`;
      statusEl.textContent = `Nice pour! Fill mug ${cup} of 3.`;
      statusEl.style.color = '#34d399';
      updateView();
    } else if (level < 70) {
      statusEl.textContent = 'Needs a bit more cocoa—keep pouring into 70%–86%!';
      statusEl.style.color = '#fde047';
    }
  };

  const startPouring = (e) => {
    e?.preventDefault?.();
    pouring = true;
    audio.playClick();
  };

  pourBtn.addEventListener('pointerdown', startPouring);
  window.addEventListener('pointerup', stopPouring);
  window.addEventListener('pointercancel', stopPouring);
  window.addEventListener('blur', stopPouring);

  const onKeyDown = (e) => {
    // `!e.repeat` prevents OS key-repeat from re-triggering click sounds while holding Space.
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      e.stopPropagation();
      startPouring();
    }
  };
  const onKeyUp = (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      stopPouring();
    }
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const tick = (now) => {
    const dt = Math.min(0.08, (now - lastTime) / 1000);
    lastTime = now;

    if (pouring) {
      level += dt * POUR_RATE;
      if (level > 86) {
        pouring = false;
        level = 0;
        audio.playLegLost();
        statusEl.textContent = 'SPILLED! Too full—starting that mug over.';
        statusEl.style.color = '#fda4af';
      }
      updateView();
    }
    rafId = window.requestAnimationFrame(tick);
  };
  rafId = window.requestAnimationFrame(tick);

  return () => {
    window.removeEventListener('pointerup', stopPouring);
    window.removeEventListener('pointercancel', stopPouring);
    window.removeEventListener('blur', stopPouring);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
  };
}

export function renderUploadOverlays(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  let progress = 16;
  let finished = false;
  // Track every node's expiration timer so closing early never leaks pending timeouts.
  const expireTimers = new Set();

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Henry is throttling bandwidth! Click green <strong>⚡ Signal Boosts</strong> to reach 100%!</span>
        <strong id="up-pct">16%</strong>
      </div>
      <div style="background:#090d1a;border:1px solid #38bdf8;border-radius:8px;height:20px;overflow:hidden;">
        <div id="up-bar" style="width:16%;height:100%;background:linear-gradient(90deg,#22d3ee,#34d399);transition:width 0.12s linear;"></div>
      </div>
      <div class="spam-arena" id="up-arena"></div>
      <div style="text-align:center;color:#94a3b8;font-size:12px;">Click signal nodes quickly before upload speed decays!</div>
    </div>
  `;

  const pctEl = container.querySelector('#up-pct');
  const barEl = container.querySelector('#up-bar');
  const arena = container.querySelector('#up-arena');

  const updateBar = () => {
    const p = Math.max(0, Math.min(100, Math.round(progress)));
    pctEl.textContent = `${p}%`;
    barEl.style.width = `${p}%`;
  };

  const spawnNode = () => {
    if (finished) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'spam-entity boost-node';
    btn.textContent = '⚡ +14%';
    btn.style.left = `${8 + Math.random() * 72}%`;
    btn.style.top = `${10 + Math.random() * 68}%`;
    arena.appendChild(btn);

    const expire = window.setTimeout(() => {
      expireTimers.delete(expire);
      btn.remove();
    }, isMobile ? 3500 : 2800);
    expireTimers.add(expire);

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (finished) return;
      window.clearTimeout(expire);
      expireTimers.delete(expire);
      btn.remove();
      progress = Math.min(100, progress + 14);
      audio.playPickup();
      updateBar();
      if (progress >= 100) {
        finished = true;
        audio.playSuccess();
        onComplete?.();
        toast('Holiday overlay pack uploaded!');
        closeModal();
      }
    });
  };

  const drainId = window.setInterval(() => {
    if (finished) return;
    progress = Math.max(5, progress - (isMobile ? 1.1 : 1.5));
    updateBar();
  }, 500);

  const spawnId = window.setInterval(spawnNode, isMobile ? 820 : 720);
  spawnNode();
  spawnNode();

  return () => {
    finished = true;
    window.clearInterval(drainId);
    window.clearInterval(spawnId);
    for (const id of expireTimers) {
      window.clearTimeout(id);
    }
    expireTimers.clear();
  };
}

export function renderCleanVent(container, { audio, toast, closeModal, onComplete }) {
  const debris = [
    { label: '❄️ Frost Shard', kind: 'frost', x: 10, y: 14 },
    { label: '📄 "KPI ONLY"', kind: 'note', x: 54, y: 12 },
    { label: '🧊 Ice Chunk', kind: 'frost', x: 28, y: 42 },
    { label: '📄 "NO EMOTES"', kind: 'note', x: 64, y: 46 },
    { label: '❄️ Snow Clump', kind: 'frost', x: 14, y: 68 },
    { label: '📄 "LOCK_24/7"', kind: 'note', x: 46, y: 72 },
    { label: '🧊 Frozen Tape', kind: 'frost', x: 74, y: 24 },
  ];
  let remaining = debris.length;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Click every frost crystal &amp; corporate sticky note to clear the vent grate!</span>
        <strong id="vent-count">${remaining} Left</strong>
      </div>
      <div class="vent-grate" id="vent-grate">
        ${debris
          .map(
            (d, i) =>
              `<button type="button" class="vent-debris ${d.kind}" data-idx="${i}" style="left:${d.x}%;top:${d.y}%;">${d.label}</button>`
          )
          .join('')}
      </div>
    </div>
  `;

  const countEl = container.querySelector('#vent-count');
  container.querySelectorAll('.vent-debris').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.remove();
      remaining -= 1;
      audio.playPickup();
      countEl.textContent = `${remaining} Left`;
      if (remaining === 0) {
        audio.playSuccess();
        onComplete?.();
        toast('Emote vent cleared!');
        closeModal();
      }
    });
  });
}
