/**
 * ============================================================================
 * TaskMinigames.js — 4 Classic Tactile Task Minigames
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Implements 4 Among Us / Goose Goose Duck style station tasks:
 *     1) `renderWirePatch`           — SVG wire-to-socket color splicing
 *     2) `renderCardSwipe`           — Velocity-checked pointer drag swipe
 *     3) `renderSimonMemory`         — 3-round 3×3 flashing sequence memory
 *     4) `renderCalibrateDistributor`— 3-band timing gauge (click or Spacebar)
 *
 * HOW IT CONNECTS:
 *   Imported and registered in `js/ui/ModalsManager.js`.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. `document.createElementNS` — SVG elements live in the SVG XML namespace,
 *      not standard HTML, so we must pass `'http://www.w3.org/2000/svg'`.
 *   2. Pointer Events + `setPointerCapture` — unified mouse + touch dragging.
 *   3. `performance.now()` — high-precision millisecond clock for swipe speed
 *      and smooth animation delta-time (`dt`).
 *   4. Clamped Delta Time (`Math.min(0.05, ...)`) — prevents the needle from
 *      teleporting if the player briefly switches browser tabs.
 * ============================================================================
 */

import { shuffle } from '../engine/RunRandomizer.js';

export function renderWirePatch(container, { audio, toast, closeModal, onComplete }) {
  const wires = [
    { id: 0, label: 'RED', color: '#ef4444' },
    { id: 1, label: 'CYAN', color: '#22d3ee' },
    { id: 2, label: 'GOLD', color: '#facc15' },
    { id: 3, label: 'VIOLET', color: '#a855f7' },
  ];
  const rightOrder = shuffle([0, 1, 2, 3]);
  const connected = new Set();
  let selectedLeft = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Click a left wire, then click the matching color socket on the right.</span>
        <strong id="wire-count">0 / 4 Spliced</strong>
      </div>
      <div class="wire-board" id="wire-board">
        <svg class="wire-svg" viewBox="0 0 560 220" preserveAspectRatio="none" id="wire-svg"></svg>
        <div class="wire-col">
          ${wires
            .map(
              (w, idx) =>
                `<button type="button" class="wire-plug" data-side="left" data-idx="${idx}" data-id="${w.id}" style="--wire-col:${w.color};">
                   <span>${w.label}</span><span class="wire-dot"></span>
                 </button>`
            )
            .join('')}
        </div>
        <div class="wire-col">
          ${rightOrder
            .map((wid, idx) => {
              const w = wires[wid];
              return `<button type="button" class="wire-plug wire-plug-right" data-side="right" data-idx="${idx}" data-id="${w.id}" style="--wire-col:${w.color};">
                <span class="wire-dot"></span><span>${w.label}</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>
      <div id="wire-status" style="color:#94a3b8;text-align:center;">Select any unpatched left wire to start.</div>
    </div>
  `;

  const svg = container.querySelector('#wire-svg');
  const countEl = container.querySelector('#wire-count');
  const statusEl = container.querySelector('#wire-status');
  const allPlugs = Array.from(container.querySelectorAll('.wire-plug'));
  const leftPlugs = allPlugs.filter((b) => b.dataset.side === 'left');

  const drawLines = () => {
    svg.replaceChildren();
    for (const id of connected) {
      const leftIdx = id;
      const rightIdx = rightOrder.indexOf(id);
      const y1 = 28 + leftIdx * 54;
      const y2 = 28 + rightIdx * 54;
      // SVG elements require `createElementNS` with the SVG XML namespace!
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', '128');
      line.setAttribute('y1', String(y1));
      line.setAttribute('x2', '432');
      line.setAttribute('y2', String(y2));
      line.setAttribute('stroke', wires[id].color);
      line.setAttribute('stroke-width', '7');
      line.setAttribute('stroke-linecap', 'round');
      svg.appendChild(line);
    }
  };

  allPlugs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const side = btn.dataset.side;
      const wid = Number(btn.dataset.id);
      if (connected.has(wid)) return;

      if (side === 'left') {
        audio.playClick();
        selectedLeft = wid;
        leftPlugs.forEach((b) => b.classList.toggle('active', Number(b.dataset.id) === wid));
        statusEl.textContent = `Selected ${wires[wid].label} — click the matching right socket.`;
        statusEl.style.color = wires[wid].color;
        return;
      }

      if (selectedLeft === null) {
        statusEl.textContent = 'Pick a left-side wire first!';
        return;
      }

      if (selectedLeft === wid) {
        connected.add(wid);
        selectedLeft = null;
        audio.playPickup();
        allPlugs.forEach((b) => b.classList.remove('active'));
        btn.classList.add('done');
        leftPlugs[wid]?.classList.add('done');
        drawLines();
        countEl.textContent = `${connected.size} / 4 Spliced`;
        statusEl.textContent = 'Clean splice!';
        statusEl.style.color = '#34d399';

        if (connected.size === 4) {
          audio.playSuccess();
          onComplete?.();
          toast('Server wiring repaired!');
          closeModal();
        }
      } else {
        audio.playLegLost();
        selectedLeft = null;
        allPlugs.forEach((b) => b.classList.remove('active'));
        statusEl.textContent = 'Wrong socket! Colors must match.';
        statusEl.style.color = '#fda4af';
      }
    });
  });
}

export function renderCardSwipe(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Drag the Mod Keycard smoothly from left to right at a steady pace!</span>
        <strong id="swipe-badge">READY</strong>
      </div>
      <div class="swipe-reader">
        <div class="swipe-led-row">
          <span class="swipe-led" id="swipe-led-red"></span>
          <span class="swipe-led" id="swipe-led-green"></span>
          <span style="font-family:monospace;font-size:12px;color:#cbd5e1;" id="swipe-screen">PLEASE SWIPE CARD</span>
        </div>
        <div class="swipe-track" id="swipe-track">
          <div class="swipe-card" id="swipe-card">🪪 MOD ID</div>
        </div>
      </div>
      <div style="text-align:center;color:#94a3b8;font-size:12px;">
        Tip: Drag all the way across the slot at a steady pace (not too fast, not too slow).
      </div>
    </div>
  `;

  const track = container.querySelector('#swipe-track');
  const card = container.querySelector('#swipe-card');
  const screenEl = container.querySelector('#swipe-screen');
  const badgeEl = container.querySelector('#swipe-badge');
  const ledRed = container.querySelector('#swipe-led-red');
  const ledGreen = container.querySelector('#swipe-led-green');

  let dragging = false;
  let startX = 0;
  let startTime = 0;
  let maxTravel = 1;
  let currentOffset = 0;
  let solved = false;
  let closeTimer = null;

  const resetCard = () => {
    currentOffset = 0;
    card.style.transform = 'translateX(0px)';
  };

  const onPointerDown = (e) => {
    if (solved) return;
    e.preventDefault();
    dragging = true;
    maxTravel = Math.max(40, track.clientWidth - card.offsetWidth - 8);
    startX = e.clientX;
    startTime = performance.now();
    currentOffset = 0;
    ledRed.classList.remove('on');
    ledGreen.classList.remove('on');
    screenEl.textContent = 'READING...';
    card.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!dragging || solved) return;
    const dx = Math.max(0, Math.min(maxTravel, e.clientX - startX));
    currentOffset = dx;
    card.style.transform = `translateX(${dx}px)`;
  };

  const finishSwipe = () => {
    if (!dragging || solved) return;
    dragging = false;
    const elapsed = performance.now() - startTime;
    const ratio = currentOffset / maxTravel;

    const minElapsed = isMobile ? 160 : 200;
    const maxElapsed = isMobile ? 2200 : 1750;

    if (ratio < 0.82) {
      audio.playLegLost();
      ledRed.classList.add('on');
      screenEl.textContent = 'BAD READ — SWIPE ALL THE WAY!';
      badgeEl.textContent = 'RETRY';
      resetCard();
      return;
    }

    if (elapsed < minElapsed) {
      audio.playLegLost();
      ledRed.classList.add('on');
      screenEl.textContent = 'TOO FAST! SLOW DOWN A TOUCH.';
      badgeEl.textContent = 'TOO FAST';
      resetCard();
      return;
    }

    if (elapsed > maxElapsed) {
      audio.playLegLost();
      ledRed.classList.add('on');
      screenEl.textContent = 'TOO SLOW! KEEP STEADY PACE.';
      badgeEl.textContent = 'TOO SLOW';
      resetCard();
      return;
    }

    solved = true;
    audio.playSuccess();
    ledGreen.classList.add('on');
    screenEl.textContent = 'ACCEPTED! CLEARANCE GRANTED.';
    badgeEl.textContent = 'ACCEPTED';
    onComplete?.();
    toast('Mod ID swipe accepted!');
    closeTimer = window.setTimeout(() => closeModal(), 450);
  };

  card.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', finishSwipe);
  window.addEventListener('pointercancel', finishSwipe);

  return () => {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', finishSwipe);
    window.removeEventListener('pointercancel', finishSwipe);
    if (closeTimer !== null) window.clearTimeout(closeTimer);
  };
}

export function renderSimonMemory(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  const roundLengths = [4, 5, 6];
  let roundIdx = 0;
  let sequence = [];
  let userStep = 0;
  let acceptingInput = false;
  const timers = [];

  const clearAllTimers = () => {
    while (timers.length > 0) {
      window.clearTimeout(timers.pop());
    }
  };

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Watch the server reactor pattern and repeat it!</span>
        <strong id="sm-round">Round 1 / 3</strong>
      </div>
      <div class="simon-grid" id="sm-grid">
        ${Array.from({ length: 9 }, (_, i) => `<button type="button" class="simon-pad" data-idx="${i}"></button>`).join('')}
      </div>
      <div id="sm-status" style="text-align:center;color:#94a3b8;">Watch carefully...</div>
    </div>
  `;

  const pads = Array.from(container.querySelectorAll('.simon-pad'));
  const roundEl = container.querySelector('#sm-round');
  const statusEl = container.querySelector('#sm-status');

  const flashPad = (idx, duration = 320) => {
    const pad = pads[idx];
    if (!pad) return;
    pad.classList.add('lit');
    audio.playTone(260 + idx * 44, 0.14, 'triangle', 0.06);
    timers.push(window.setTimeout(() => pad.classList.remove('lit'), duration));
  };

  const playSequence = () => {
    clearAllTimers();
    pads.forEach((p) => p.classList.remove('lit'));
    acceptingInput = false;
    userStep = 0;
    roundEl.textContent = `Round ${roundIdx + 1} / ${roundLengths.length}`;
    statusEl.textContent = 'Watch the sequence...';
    statusEl.style.color = '#fde047';

    const flashMs = isMobile ? 420 : 360;
    const stepMs = isMobile ? 640 : 540;
    sequence.forEach((padIdx, step) => {
      timers.push(
        window.setTimeout(() => {
          flashPad(padIdx, flashMs);
        }, 380 + step * stepMs)
      );
    });

    timers.push(
      window.setTimeout(() => {
        acceptingInput = true;
        statusEl.textContent = 'Your turn! Repeat the pattern.';
        statusEl.style.color = '#22d3ee';
      }, 380 + sequence.length * stepMs)
    );
  };

  const startRound = () => {
    const len = roundLengths[roundIdx];
    sequence = Array.from({ length: len }, () => Math.floor(Math.random() * 9));
    playSequence();
  };

  pads.forEach((pad) => {
    pad.addEventListener('click', () => {
      if (!acceptingInput) return;
      const idx = Number(pad.dataset.idx);
      flashPad(idx, 200);

      if (idx !== sequence[userStep]) {
        acceptingInput = false;
        audio.playLegLost();
        statusEl.textContent = 'Mismatch! Replaying sequence...';
        statusEl.style.color = '#fda4af';
        timers.push(window.setTimeout(() => playSequence(), 700));
        return;
      }

      userStep += 1;
      if (userStep >= sequence.length) {
        acceptingInput = false;
        roundIdx += 1;
        if (roundIdx >= roundLengths.length) {
          audio.playSuccess();
          onComplete?.();
          toast('Server reactor sequence synced!');
          closeModal();
        } else {
          audio.playPickup();
          statusEl.textContent = 'Round cleared! Next sequence...';
          statusEl.style.color = '#34d399';
          timers.push(window.setTimeout(() => startRound(), 650));
        }
      }
    });
  });

  startRound();

  return () => clearAllTimers();
}

export function renderCalibrateDistributor(container, { audio, toast, closeModal, onComplete, isMobile = false }) {
  const bands = [
    { name: 'Audio Feed', color: '#22d3ee', winStart: 18 + Math.floor(Math.random() * 54), speed: isMobile ? 44 : 58 },
    { name: 'Video Bitrate', color: '#facc15', winStart: 18 + Math.floor(Math.random() * 54), speed: isMobile ? 54 : 72 },
    { name: 'Chat Relay', color: '#a855f7', winStart: 18 + Math.floor(Math.random() * 54), speed: isMobile ? 64 : 86 },
  ];
  const WIN_WIDTH = isMobile ? 19 : 16;
  let activeIdx = 0;
  let pos = 0;
  let dir = 1;
  let rafId = null;
  let lastTime = performance.now();

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Press <strong>LOCK</strong> when the moving bar hits each gold target zone!</span>
        <strong id="cal-prog">0 / 3 Locked</strong>
      </div>
      <div class="panel-card" style="gap:12px;">
        ${bands
          .map(
            (b, i) => `
              <div class="gauge-row">
                <div style="display:flex;justify-content:space-between;font-size:12px;">
                  <strong style="color:${b.color};">${b.name}</strong>
                  <span id="cal-state-${i}" style="color:#94a3b8;">${i === 0 ? 'ACTIVE' : 'WAITING'}</span>
                </div>
                <div class="gauge-track">
                  <div class="gauge-target" style="left:${b.winStart}%;width:${WIN_WIDTH}%;"></div>
                  <div class="gauge-needle" id="cal-needle-${i}" style="left:0%;background:${b.color};"></div>
                </div>
              </div>
            `
          )
          .join('')}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span id="cal-status" style="color:#94a3b8;">Hit LOCK (or Space) inside the gold band.</span>
        <button id="cal-lock" type="button" class="btn-primary">LOCK</button>
      </div>
    </div>
  `;

  const progEl = container.querySelector('#cal-prog');
  const statusEl = container.querySelector('#cal-status');
  const lockBtn = container.querySelector('#cal-lock');
  // Cache each band's needle and status label once so the 60 FPS loop never queries the DOM.
  const stateEls = bands.map((_, i) => container.querySelector(`#cal-state-${i}`));
  const needleEls = bands.map((_, i) => container.querySelector(`#cal-needle-${i}`));

  const attemptLock = () => {
    if (activeIdx >= bands.length) return;
    const b = bands[activeIdx];
    const hit = pos >= b.winStart && pos <= b.winStart + WIN_WIDTH;
    if (hit) {
      audio.playPickup();
      stateEls[activeIdx].textContent = 'LOCKED ✅';
      stateEls[activeIdx].style.color = '#34d399';
      activeIdx += 1;
      progEl.textContent = `${activeIdx} / 3 Locked`;

      if (activeIdx >= bands.length) {
        audio.playSuccess();
        onComplete?.();
        toast('Distributor bitrate calibrated!');
        closeModal();
        return;
      }

      // Reset needle sweep to the left edge for the next band.
      pos = 0;
      dir = 1;
      stateEls[activeIdx].textContent = 'ACTIVE';
      stateEls[activeIdx].style.color = '#fde047';
      statusEl.textContent = `Locked! Now calibrate ${bands[activeIdx].name}.`;
      statusEl.style.color = '#34d399';
    } else {
      audio.playLegLost();
      statusEl.textContent = 'Missed the gold zone! Watch the timing and try again.';
      statusEl.style.color = '#fda4af';
    }
  };

  lockBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    lockBtn.blur();
    attemptLock();
  });

  const onKey = (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      attemptLock();
    }
  };
  window.addEventListener('keydown', onKey);

  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if (activeIdx < bands.length) {
      const b = bands[activeIdx];
      pos += dir * b.speed * dt;
      if (pos >= 98) {
        pos = 98;
        dir = -1;
      } else if (pos <= 0) {
        pos = 0;
        dir = 1;
      }
      const needle = needleEls[activeIdx];
      if (needle) {
        needle.style.left = `${pos}%`;
      }
    }
    rafId = window.requestAnimationFrame(tick);
  };
  rafId = window.requestAnimationFrame(tick);

  return () => {
    window.removeEventListener('keydown', onKey);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
  };
}
