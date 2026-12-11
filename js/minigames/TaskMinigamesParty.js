/**
 * ============================================================================
 * TaskMinigamesParty.js — 8 Party-Style Tactile Task Minigames
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Implements 8 quick party minigames assigned randomly across terminals:
 *     1) `renderNumberPad`         — Press shuffled numbers 1..10 in order
 *     2) `renderPrimeLights`       — Light 5 dim bulbs on a 7-bulb holiday tree
 *     3) `renderMatchEmotes`       — 12-card (6-pair) memory match
 *     4) `renderStabilizeCamera`   — Click a drifting crosshair 3 times
 *     5) `renderTuneRadio`         — Sweep 88–108 MHz dial to clear static
 *     6) `renderWrapPresents`      — Assemble 2 gifts in 4 ordered steps
 *     7) `renderWhackGremlins`     — Bonk 8 popping gremlins, avoid foxes
 *     8) `renderBalanceThermostat` — Hold ▲/▼ to match randomized temperature
 *
 * HOW IT CONNECTS:
 *   Imported and registered in `js/ui/ModalsManager.js`.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Setting CSS Custom Properties from JS (`b.style.setProperty('--bulb-col', ...)`).
 *   2. Async Board Locking (`lockBoard = true` while wrong cards flip back).
 *   3. Lissajous Curves (`Math.cos(angle)` + `Math.sin(angle * 1.3)`) for smooth
 *      organic target motion.
 *   4. Per-Slot Timer Arrays (`slotTimers[idx]`) — preventing old spawn timers
 *      from accidentally erasing newly spawned items in the same slot!
 * ============================================================================
 */

import { randInt, shuffle } from '../engine/RunRandomizer.js';

export function renderNumberPad(container, { audio, toast, closeModal, onComplete }) {
  const numbers = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  let expected = 1;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Press numbers <strong>1 through 10</strong> in ascending order!</span>
        <strong id="np-next">Next: 1</strong>
      </div>
      <div class="manifold-grid" id="np-grid">
        ${numbers
          .map(
            (n) =>
              `<button type="button" class="manifold-btn" data-num="${n}">${n}</button>`
          )
          .join('')}
      </div>
      <div id="np-status" style="text-align:center;color:#94a3b8;">Awaiting input...</div>
    </div>
  `;

  const nextEl = container.querySelector('#np-next');
  const statusEl = container.querySelector('#np-status');
  const buttons = Array.from(container.querySelectorAll('.manifold-btn'));

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.num);
      if (val === expected) {
        audio.playTone(300 + val * 45, 0.08, 'triangle', 0.07);
        btn.classList.add('done');
        btn.disabled = true;
        expected += 1;
        if (expected > 10) {
          audio.playSuccess();
          onComplete?.();
          toast('Server manifold unlocked!');
          closeModal();
          return;
        }
        nextEl.textContent = `Next: ${expected}`;
        statusEl.textContent = 'Good! Keep counting up.';
        statusEl.style.color = '#34d399';
      } else {
        audio.playLegLost();
        expected = 1;
        nextEl.textContent = 'Next: 1';
        statusEl.textContent = 'Out of order! Sequence reset to 1.';
        statusEl.style.color = '#fda4af';
        buttons.forEach((b) => {
          b.classList.remove('done');
          b.disabled = false;
        });
      }
    });
  });
}

export function renderPrimeLights(container, { audio, toast, closeModal, onComplete }) {
  const initialOff = new Set(shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, 5));
  const lit = Array.from({ length: 7 }, (_, i) => !initialOff.has(i));
  const colors = ['#facc15', '#ef4444', '#22d3ee', '#a855f7', '#34d399', '#f472b6', '#fb923c'];

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Click every dim ornament bulb to light up the holiday tree!</span>
        <strong id="pl-count">${lit.filter(Boolean).length} / 7 Lit</strong>
      </div>
      <div class="tree-bulbs">
        <div class="tree-row">
          <button type="button" class="tree-bulb" data-idx="0"></button>
        </div>
        <div class="tree-row">
          <button type="button" class="tree-bulb" data-idx="1"></button>
          <button type="button" class="tree-bulb" data-idx="2"></button>
        </div>
        <div class="tree-row">
          <button type="button" class="tree-bulb" data-idx="3"></button>
          <button type="button" class="tree-bulb" data-idx="4"></button>
          <button type="button" class="tree-bulb" data-idx="5"></button>
          <button type="button" class="tree-bulb" data-idx="6"></button>
        </div>
      </div>
      <div style="text-align:center;color:#94a3b8;font-size:12px;">Click all dark bulbs to restore full holiday cheer.</div>
    </div>
  `;

  const countEl = container.querySelector('#pl-count');
  const bulbs = Array.from(container.querySelectorAll('.tree-bulb'));

  const syncBulbs = () => {
    bulbs.forEach((b) => {
      const idx = Number(b.dataset.idx);
      const isLit = lit[idx];
      b.classList.toggle('lit', isLit);
      // Pass each bulb's color into CSS via `--bulb-col` so CSS handles the glow.
      b.style.setProperty('--bulb-col', colors[idx]);
      b.textContent = isLit ? '★' : '○';
    });
    countEl.textContent = `${lit.filter(Boolean).length} / 7 Lit`;
  };

  bulbs.forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.dataset.idx);
      if (lit[idx]) return;
      lit[idx] = true;
      audio.playPickup();
      syncBulbs();
      if (lit.every(Boolean)) {
        audio.playSuccess();
        onComplete?.();
        toast('Holiday tree illuminated!');
        closeModal();
      }
    });
  });

  syncBulbs();
}

export function renderMatchEmotes(container, { audio, toast, closeModal, onComplete }) {
  const icons = ['🦊', '🎄', '☕', '🎁', '🐉', '🧔'];
  const deck = shuffle([...icons, ...icons]);
  let openIndices = [];
  const matched = new Set();
  let lockBoard = false;
  let flipBackTimer = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Flip cards and match all <strong>6 community emote pairs</strong>!</span>
        <strong id="me-pairs">0 / 6 Pairs</strong>
      </div>
      <div class="memory-grid" id="me-grid">
        ${deck
          .map(
            (_ico, i) =>
              `<button type="button" class="memory-card" data-idx="${i}">?</button>`
          )
          .join('')}
      </div>
    </div>
  `;

  const pairsEl = container.querySelector('#me-pairs');
  const cards = Array.from(container.querySelectorAll('.memory-card'));

  cards.forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.idx);
      if (lockBoard || matched.has(idx) || openIndices.includes(idx)) return;

      audio.playClick();
      card.textContent = deck[idx];
      card.classList.add('flipped');
      openIndices.push(idx);

      if (openIndices.length < 2) return;

      const [a, b] = openIndices;
      if (deck[a] === deck[b]) {
        matched.add(a);
        matched.add(b);
        cards[a].classList.add('matched');
        cards[b].classList.add('matched');
        openIndices = [];
        audio.playPickup();
        pairsEl.textContent = `${matched.size / 2} / 6 Pairs`;

        if (matched.size === deck.length) {
          audio.playSuccess();
          onComplete?.();
          toast('All community emotes matched!');
          closeModal();
        }
      } else {
        // Lock the board briefly so the player can see the mismatch before flipping back.
        lockBoard = true;
        flipBackTimer = window.setTimeout(() => {
          cards[a].textContent = '?';
          cards[b].textContent = '?';
          cards[a].classList.remove('flipped');
          cards[b].classList.remove('flipped');
          openIndices = [];
          lockBoard = false;
        }, 520);
      }
    });
  });

  return () => {
    if (flipBackTimer !== null) window.clearTimeout(flipBackTimer);
  };
}

export function renderStabilizeCamera(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  let hits = 0;
  let rafId = null;
  let angle = Math.random() * Math.PI * 2;
  let speed = isMobile ? 0.01 : 0.014;
  let lastTime = performance.now();

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Click the drifting <strong>🎯 Crosshair</strong> 3 times to center Kiichan's VTuber camera!</span>
        <strong id="cam-hits">0 / 3 Calibrated</strong>
      </div>
      <div class="radar-scope" id="cam-scope">
        <div class="radar-cross-h"></div>
        <div class="radar-cross-v"></div>
        <button type="button" class="radar-target" id="cam-target">🎯</button>
      </div>
      <div id="cam-status" style="text-align:center;color:#94a3b8;">Lock onto the moving tracker reticle!</div>
    </div>
  `;

  const hitsEl = container.querySelector('#cam-hits');
  const statusEl = container.querySelector('#cam-status');
  const targetBtn = container.querySelector('#cam-target');

  targetBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (hits >= 3) return;
    hits += 1;
    speed += isMobile ? 0.003 : 0.004;
    audio.playPickup();
    hitsEl.textContent = `${hits} / 3 Calibrated`;
    statusEl.textContent = 'Tracking lock confirmed!';
    statusEl.style.color = '#34d399';
    if (hits >= 3) {
      audio.playSuccess();
      onComplete?.();
      toast('VTuber camera tracker centered!');
      closeModal();
    }
  });

  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    angle += speed * (dt * 60);
    // Lissajous figure-8 motion: different frequencies on X and Y keep the path smooth & non-repeating.
    const xPct = 50 + Math.cos(angle) * 32 + Math.sin(angle * 1.7) * 8;
    const yPct = 50 + Math.sin(angle * 1.3) * 30;
    targetBtn.style.left = `${xPct}%`;
    targetBtn.style.top = `${yPct}%`;
    rafId = window.requestAnimationFrame(tick);
  };
  rafId = window.requestAnimationFrame(tick);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
  };
}

export function renderTuneRadio(container, { audio, toast, closeModal, onComplete }) {
  const targetFreq = Number((90 + Math.random() * 16).toFixed(1));
  let freq = targetFreq > 98 ? 89.4 : 106.6;
  let rafId = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Tune the North Pole dial until signal clarity hits <strong>CLEAR</strong>, then lock!</span>
        <strong id="rad-freq">${freq.toFixed(1)} MHz</strong>
      </div>
      <canvas id="rad-canvas" width="640" height="120" style="width:100%;background:#070c18;border:1px solid #38bdf8;border-radius:8px;"></canvas>
      <div class="panel-card">
        <div style="display:flex;justify-content:space-between;">
          <span>Signal Clarity: <strong id="rad-clarity">STATIC</strong></span>
          <span id="rad-pct" style="font-family:monospace;color:#fde047;">0%</span>
        </div>
        <input id="rad-slider" type="range" min="88" max="108" step="0.1" value="${freq}" style="width:100%;" />
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span id="rad-status" style="color:#94a3b8;">Sweep the dial to find Kiichan's broadcast beacon.</span>
        <button id="rad-lock" type="button" class="btn-primary">Lock Signal</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#rad-canvas');
  const ctx = canvas.getContext('2d');
  const freqEl = container.querySelector('#rad-freq');
  const clarityEl = container.querySelector('#rad-clarity');
  const pctEl = container.querySelector('#rad-pct');
  const slider = container.querySelector('#rad-slider');
  const statusEl = container.querySelector('#rad-status');

  const getClarity = () => {
    const diff = Math.abs(freq - targetFreq);
    return Math.max(0, Math.round(100 - diff * 14));
  };

  const updateInfo = () => {
    freqEl.textContent = `${freq.toFixed(1)} MHz`;
    const pct = getClarity();
    pctEl.textContent = `${pct}%`;
    if (Math.abs(freq - targetFreq) <= 0.6) {
      clarityEl.textContent = 'CLEAR ✅';
      clarityEl.style.color = '#34d399';
    } else if (pct >= 55) {
      clarityEl.textContent = 'FAINT';
      clarityEl.style.color = '#fde047';
    } else {
      clarityEl.textContent = 'STATIC';
      clarityEl.style.color = '#94a3b8';
    }
  };

  slider.addEventListener('input', () => {
    freq = Number(slider.value);
    updateInfo();
  });

  container.querySelector('#rad-lock').addEventListener('click', () => {
    if (Math.abs(freq - targetFreq) <= 0.6) {
      audio.playSuccess();
      onComplete?.();
      toast('North Pole radio signal locked!');
      closeModal();
    } else {
      audio.playLegLost();
      statusEl.textContent = 'Too much static—sweep until Signal Clarity reads CLEAR!';
      statusEl.style.color = '#fda4af';
    }
  });

  const drawWave = (time) => {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const diff = Math.abs(freq - targetFreq);
    const locked = diff <= 0.6;
    ctx.strokeStyle = locked ? '#34d399' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const noise = locked ? 0 : (Math.random() - 0.5) * Math.min(44, diff * 6);
      const y = h / 2 + Math.sin(x * 0.05 + time / 140) * (locked ? 30 : 12) + noise;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    rafId = window.requestAnimationFrame(drawWave);
  };

  updateInfo();
  rafId = window.requestAnimationFrame(drawWave);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
  };
}

export function renderWrapPresents(container, { audio, toast, closeModal, onComplete }) {
  const STEPS = [
    { step: 1, label: '📦 1. Fold Box' },
    { step: 2, label: '🎨 2. Holiday Wrap' },
    { step: 3, label: '🎀 3. Satin Ribbon' },
    { step: 4, label: '🌟 4. Star Tag' },
  ];
  const STEP_EMOJIS = { 1: '✉️', 2: '📦', 3: '🟦', 4: '🎀' };

  let giftNum = 1;
  let currentStep = 1;

  const renderGift = () => {
    const shuffled = shuffle(STEPS);
    container.innerHTML = `
      <div class="minigame-wrap">
        <div class="minigame-bar">
          <span>Assemble each community gift in order (<strong>Box → Wrap → Ribbon → Tag</strong>)!</span>
          <strong>Gift ${giftNum} / 2</strong>
        </div>
        <div class="panel-card" style="text-align:center;">
          <div id="wp-emoji" style="font-size:30px;">${STEP_EMOJIS[currentStep]}</div>
          <div id="wp-step" style="color:#fde047;font-weight:700;">Next Step: ${currentStep} of 4</div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:8px;">
            ${shuffled
              .map(
                (s) =>
                  `<button type="button" class="btn-secondary wp-btn" data-step="${s.step}">${s.label}</button>`
              )
              .join('')}
          </div>
        </div>
        <div id="wp-status" style="text-align:center;color:#94a3b8;">Click the next wrapping step!</div>
      </div>
    `;

    const emojiEl = container.querySelector('#wp-emoji');
    const stepEl = container.querySelector('#wp-step');
    const statusEl = container.querySelector('#wp-status');

    container.querySelectorAll('.wp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = Number(btn.dataset.step);
        if (s === currentStep) {
          audio.playPickup();
          btn.disabled = true;
          btn.style.borderColor = '#34d399';
          currentStep += 1;
          if (currentStep > 4) {
            if (giftNum >= 2) {
              audio.playSuccess();
              onComplete?.();
              toast('Community holiday gifts wrapped!');
              closeModal();
              return;
            }
            giftNum += 1;
            currentStep = 1;
            renderGift();
            return;
          }
          emojiEl.textContent = STEP_EMOJIS[currentStep] || '🎁';
          stepEl.textContent = `Next Step: ${currentStep} of 4`;
          statusEl.textContent = 'Clean fold!';
          statusEl.style.color = '#34d399';
        } else {
          audio.playLegLost();
          statusEl.textContent = `Wrong order! Follow step ${currentStep} first.`;
          statusEl.style.color = '#fda4af';
        }
      });
    });
  };

  renderGift();
}

export function renderWhackGremlins(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  const GOAL = 8;
  let hits = 0;
  let finished = false;
  const activeKinds = Array(9).fill(null);
  // Store one timeout per slot so bonking a slot cancels its old auto-hide timer.
  const slotTimers = Array(9).fill(null);

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Bonk <strong>8 chat gremlins (😈/🤖)</strong>! Don't bonk friendly foxes (🦊)!</span>
        <strong id="wg-count">0 / ${GOAL} Bonked</strong>
      </div>
      <div class="gremlin-grid">
        ${Array.from({ length: 9 }, (_, i) => `<button type="button" class="gremlin-slot" data-idx="${i}">·</button>`).join('')}
      </div>
      <div id="wg-status" style="text-align:center;color:#94a3b8;">Watch the chat slots!</div>
    </div>
  `;

  const countEl = container.querySelector('#wg-count');
  const statusEl = container.querySelector('#wg-status');
  const slots = Array.from(container.querySelectorAll('.gremlin-slot'));

  const clearSlot = (idx) => {
    if (slotTimers[idx] !== null) {
      window.clearTimeout(slotTimers[idx]);
      slotTimers[idx] = null;
    }
    activeKinds[idx] = null;
    slots[idx].textContent = '·';
    slots[idx].className = 'gremlin-slot';
  };

  slots.forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (finished) return;
      const idx = Number(btn.dataset.idx);
      const kind = activeKinds[idx];
      if (!kind) return;

      clearSlot(idx);
      if (kind === 'friend') {
        audio.playLegLost();
        statusEl.textContent = 'Hey, that was a friendly fox!';
        statusEl.style.color = '#fde047';
        return;
      }

      hits += 1;
      audio.playPickup();
      countEl.textContent = `${hits} / ${GOAL} Bonked`;
      statusEl.textContent = 'Gremlin bonked!';
      statusEl.style.color = '#34d399';
      if (hits >= GOAL) {
        finished = true;
        audio.playSuccess();
        onComplete?.();
        toast('Chat gremlins cleared!');
        closeModal();
      }
    });
  });

  const spawnId = window.setInterval(() => {
    if (finished) return;
    const empty = activeKinds
      .map((v, i) => (v === null ? i : -1))
      .filter((i) => i !== -1);
    if (empty.length === 0) return;

    const idx = empty[randInt(0, empty.length - 1)];
    const isFriend = Math.random() < 0.24;
    activeKinds[idx] = isFriend ? 'friend' : 'gremlin';
    slots[idx].textContent = isFriend ? '🦊' : Math.random() < 0.5 ? '😈' : '🤖';
    slots[idx].classList.add(isFriend ? 'has-friend' : 'has-gremlin');

    slotTimers[idx] = window.setTimeout(() => {
      slotTimers[idx] = null;
      if (!finished && activeKinds[idx] !== null) {
        clearSlot(idx);
      }
    }, isMobile ? 2400 : 1900);
  }, isMobile ? 740 : 620);

  return () => {
    finished = true;
    window.clearInterval(spawnId);
    for (let i = 0; i < slotTimers.length; i += 1) {
      if (slotTimers[i] !== null) {
        window.clearTimeout(slotTimers[i]);
        slotTimers[i] = null;
      }
    }
  };
}

export function renderBalanceThermostat(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  const targetTemp = randInt(19, 25);
  let currentTemp = randInt(-14, -4);
  let holdTimer = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Defrost the server rack! Match the cozy target temperature.</span>
        <strong>Target: ${targetTemp}°C</strong>
      </div>
      <div class="thermo-panel">
        <div class="thermo-readout">
          <span style="font-size:12px;color:#94a3b8;">CURRENT</span>
          <strong id="th-cur" style="font-size:28px;color:#38bdf8;">${currentTemp}°C</strong>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" class="btn-primary" id="th-up">▲ Warmer</button>
          <button type="button" class="btn-secondary" id="th-down">▼ Cooler</button>
        </div>
        <div class="thermo-readout">
          <span style="font-size:12px;color:#94a3b8;">TARGET</span>
          <strong style="font-size:28px;color:#facc15;">${targetTemp}°C</strong>
        </div>
      </div>
      <div id="th-status" style="text-align:center;color:#94a3b8;">Click or hold ▲ / ▼ to reach ${targetTemp}°C.</div>
    </div>
  `;

  const curEl = container.querySelector('#th-cur');
  const statusEl = container.querySelector('#th-status');

  const stopHold = () => {
    if (holdTimer !== null) {
      window.clearInterval(holdTimer);
      holdTimer = null;
    }
  };

  const stepTemp = (delta) => {
    currentTemp = Math.max(-25, Math.min(40, currentTemp + delta));
    curEl.textContent = `${currentTemp}°C`;
    curEl.style.color =
      currentTemp === targetTemp ? '#34d399' : currentTemp < 5 ? '#38bdf8' : '#fb923c';
    audio.playClick();

    if (currentTemp === targetTemp) {
      stopHold();
      audio.playSuccess();
      onComplete?.();
      toast('Server thermostat balanced!');
      closeModal();
    } else {
      statusEl.textContent =
        currentTemp < targetTemp ? 'Still chilly—go warmer!' : 'Too toasty—cool it down!';
    }
  };

  const bindHold = (selector, delta) => {
    const btn = container.querySelector(selector);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stepTemp(delta);
      stopHold();
      holdTimer = window.setInterval(() => stepTemp(delta), isMobile ? 195 : 165);
    });
  };

  window.addEventListener('pointerup', stopHold);
  window.addEventListener('pointercancel', stopHold);
  window.addEventListener('blur', stopHold);
  bindHold('#th-up', 1);
  bindHold('#th-down', -1);

  return () => {
    window.removeEventListener('pointerup', stopHold);
    window.removeEventListener('pointercancel', stopHold);
    window.removeEventListener('blur', stopHold);
    stopHold();
  };
}
