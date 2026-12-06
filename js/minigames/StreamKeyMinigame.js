/**
 * Stream Key Decryption: match Kiichan's randomized 3-band voice frequency curve before timeout.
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

  const isBandLocked = (idx) => Math.abs(values[idx] - target[idx]) <= TOLERANCE;
  const isAligned = () => [0, 1, 2].every((idx) => isBandLocked(idx));

  const updateBadges = () => {
    [0, 1, 2].forEach((idx) => {
      const badge = container.querySelector(`#sk-b${idx}`);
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

  const drawWaves = () => {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Target wave (gold dashed)
    ctx.strokeStyle = 'rgba(244, 201, 93, 0.78)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const t = x / w;
      const y =
        h / 2 +
        Math.sin(t * target[0] * 0.28) * 26 +
        Math.sin(t * target[1] * 0.42) * 18 +
        Math.cos(t * target[2] * 0.55) * 14;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Player wave (cyan solid)
    ctx.setLineDash([]);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const t = x / w;
      const y =
        h / 2 +
        Math.sin(t * values[0] * 0.28) * 26 +
        Math.sin(t * values[1] * 0.42) * 18 +
        Math.cos(t * values[2] * 0.55) * 14;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  [0, 1, 2].forEach((idx) => {
    const slider = container.querySelector(`#sk-s${idx}`);
    const label = container.querySelector(`#sk-v${idx}`);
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
    timerEl.textContent = `Time: ${timeLeft}s`;
    if (timeLeft <= 0) {
      timeLeft = BASE_TIME;
      const scrambleIdx = Math.floor(Math.random() * 3);
      values[scrambleIdx] = 15 + Math.floor(Math.random() * 80);
      const sEl = container.querySelector(`#sk-s${scrambleIdx}`);
      const vEl = container.querySelector(`#sk-v${scrambleIdx}`);
      if (sEl) sEl.value = String(values[scrambleIdx]);
      if (vEl) vEl.textContent = String(values[scrambleIdx]);
      drawWaves();
      updateBadges();
      audio.playLegLost();
      statusEl.textContent = 'Server timeout! Band scrambled—re-tune and try again.';
      statusEl.style.color = '#fda4af';
    }
  }, 1000);

  drawWaves();
  updateBadges();

  return () => {
    if (timerId !== null) window.clearInterval(timerId);
  };
}
