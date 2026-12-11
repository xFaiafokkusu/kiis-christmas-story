/**
 * ============================================================================
 * StreamKeyMinigame.js — 3-Band Voice Waveform Tuner
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Draws two composite sound waves on an HTML5 `<canvas>`: Kiichan's gold
 *   dashed target curve and the player's cyan curve. Sliding Low, Mid, and
 *   High frequencies within `±TOLERANCE` locks each band before timeout.
 *
 * HOW IT CONNECTS:
 *   Registered in `ModalsManager.js` under `'stream_key'`.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Composite Sine/Cosine Waves — adding three waves of different
 *      frequencies & amplitudes (`plotWave`) to produce an audio-like curve.
 *   2. `Math.abs(a - b) <= TOLERANCE` — checking how close two numbers are
 *      regardless of whether the player is slightly too high or too low.
 *   3. Caching DOM Elements — storing references to the 3 sliders/badges once
 *      instead of querying `container.querySelector` on every slider drag.
 * ============================================================================
 */

export function renderStreamKeyMinigame(
  container,
  { state, audio, toast, closeModal, refreshScene, onComplete, isMobile = false }
) {
  const BASE_TIME = isMobile ? 58 : 45;
  const TOLERANCE = isMobile ? 5 : 4;
  const target = state.run?.layout?.streamKeyTargets || [68, 42, 81];
  const initial = state.run?.layout?.streamKeyInitial || [30, 75, 25];
  const values = [...initial];
  let timeLeft = BASE_TIME;
  let timerId = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Tune the cyan wave within ±${TOLERANCE} Hz of Kiichan's gold frequency curve before timeout.</span>
        <strong id="sk-timer">Time: ${BASE_TIME}s</strong>
      </div>
      <canvas id="sk-canvas" width="680" height="170" style="width:100%;background:#070c18;border:1px solid #38bdf8;border-radius:8px;"></canvas>
      <div class="panel-card">
        <label>Low Warmth (<span id="sk-v0">${values[0]}</span> Hz — <span id="sk-b0">Tuning...</span>):
          <input id="sk-s0" type="range" min="10" max="100" value="${values[0]}" style="width:100%" />
        </label>
        <label>Mid Clarity (<span id="sk-v1">${values[1]}</span> Hz — <span id="sk-b1">Tuning...</span>):
          <input id="sk-s1" type="range" min="10" max="100" value="${values[1]}" style="width:100%" />
        </label>
        <label>High Sparkle (<span id="sk-v2">${values[2]}</span> Hz — <span id="sk-b2">Tuning...</span>):
          <input id="sk-s2" type="range" min="10" max="100" value="${values[2]}" style="width:100%" />
        </label>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span id="sk-status" style="color:#94a3b8;">Adjust all 3 sliders until every band locks.</span>
        <button id="sk-lock" type="button" class="btn-primary">Lock Stream Key</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#sk-canvas');
  const ctx = canvas.getContext('2d');
  const timerEl = container.querySelector('#sk-timer');
  const statusEl = container.querySelector('#sk-status');
  const lockBtn = container.querySelector('#sk-lock');

  // Cache each band's DOM controls once at startup.
  const bands = [0, 1, 2].map((idx) => ({
    slider: container.querySelector(`#sk-s${idx}`),
    label: container.querySelector(`#sk-v${idx}`),
    badge: container.querySelector(`#sk-b${idx}`),
  }));

  const isBandLocked = (idx) => Math.abs(values[idx] - target[idx]) <= TOLERANCE;
  const isAligned = () => [0, 1, 2].every((idx) => isBandLocked(idx));

  const updateTimerText = () => {
    timerEl.textContent = `Time: ${timeLeft}s`;
    timerEl.style.color = timeLeft <= 10 ? '#fda4af' : '';
  };

  const updateBadges = () => {
    bands.forEach(({ badge }, idx) => {
      const diff = Math.abs(values[idx] - target[idx]);
      if (diff <= TOLERANCE) {
        badge.textContent = 'LOCKED';
        badge.style.color = '#34d399';
      } else if (diff <= 9) {
        badge.textContent = 'WARM';
        badge.style.color = '#fde047';
      } else {
        badge.textContent = 'COLD';
        badge.style.color = '#94a3b8';
      }
    });
  };

  const plotWave = (bandValues, strokeStyle, lineWidth, dash) => {
    const w = canvas.width;
    const h = canvas.height;
    ctx.setLineDash(dash);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const t = x / w;
      const y =
        h / 2 +
        Math.sin(t * bandValues[0] * 0.28) * 26 +
        Math.sin(t * bandValues[1] * 0.42) * 18 +
        Math.cos(t * bandValues[2] * 0.55) * 14;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  const drawWaves = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    plotWave(target, 'rgba(244, 201, 93, 0.78)', 2, [6, 4]);
    plotWave(values, '#22d3ee', 2.5, []);
  };

  bands.forEach(({ slider, label }, idx) => {
    slider.addEventListener('input', () => {
      values[idx] = Number(slider.value);
      label.textContent = String(values[idx]);
      drawWaves();
      updateBadges();
      if (isAligned()) {
        statusEl.textContent = 'Resonance locked! Click "Lock Stream Key"!';
        statusEl.style.color = '#34d399';
      } else {
        statusEl.textContent = 'Keep tuning until all 3 bands show LOCKED.';
        statusEl.style.color = '#94a3b8';
      }
    });
  });

  lockBtn.addEventListener('click', () => {
    if (!isAligned()) {
      audio.playLegLost();
      statusEl.textContent = 'Bands out of tolerance! Align every band to LOCKED.';
      statusEl.style.color = '#fda4af';
      return;
    }
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    audio.playSuccess();
    if (onComplete) {
      onComplete();
    } else {
      state.setFlag('streamKeyDecrypted', true);
      state.addItem('memory_crystal');
      state.addStardust(20);
      state.unlockCard('card_kiichan_eve');
      toast('Stream Key decrypted! +Memory Crystal & +20 Stardust');
      refreshScene();
    }
    closeModal();
  });

  timerId = window.setInterval(() => {
    timeLeft -= 1;
    if (timeLeft <= 0) {
      timeLeft = BASE_TIME;
      const scrambleIdx = Math.floor(Math.random() * 3);
      // Guarantee the scrambled band lands outside the lock zone.
      let scrambled = 15 + Math.floor(Math.random() * 80);
      if (Math.abs(scrambled - target[scrambleIdx]) <= TOLERANCE) {
        scrambled = target[scrambleIdx] > 55 ? 20 : 90;
      }
      values[scrambleIdx] = scrambled;
      bands[scrambleIdx].slider.value = String(scrambled);
      bands[scrambleIdx].label.textContent = String(scrambled);
      drawWaves();
      updateBadges();
      audio.playLegLost();
      statusEl.textContent = 'Server timeout! Band scrambled—re-tune and try again.';
      statusEl.style.color = '#fda4af';
    }
    updateTimerText();
  }, 1000);

  drawWaves();
  updateBadges();

  return () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };
}
