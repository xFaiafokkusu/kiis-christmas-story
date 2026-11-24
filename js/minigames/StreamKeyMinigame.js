/**
 * Stream Key Decryption: match Kiichan's 3-band voice frequency curve before timeout.
 */
export function renderStreamKeyMinigame(container, { state, audio, toast, closeModal, refreshScene }) {
  const target = [68, 42, 81];
  const values = [30, 75, 25];
  let timeLeft = 45;
  let timerId = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Match Kiichan's 3 voice frequency bands within ±6 Hz.</span>
        <strong id="sk-timer">Time: 45s</strong>
      </div>
      <canvas id="sk-canvas" width="680" height="170" style="width:100%;background:#070c18;border:1px solid #38bdf8;border-radius:8px;"></canvas>
      <div class="panel-card">
        <label>Low Warmth (<span id="sk-v0">30</span> Hz / Target ${target[0]}):
          <input id="sk-s0" type="range" min="10" max="100" value="${values[0]}" style="width:100%" />
        </label>
        <label>Mid Clarity (<span id="sk-v1">75</span> Hz / Target ${target[1]}):
          <input id="sk-s1" type="range" min="10" max="100" value="${values[1]}" style="width:100%" />
        </label>
        <label>High Sparkle (<span id="sk-v2">25</span> Hz / Target ${target[2]}):
          <input id="sk-s2" type="range" min="10" max="100" value="${values[2]}" style="width:100%" />
        </label>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span id="sk-status" style="color:#94a3b8;">Adjust all 3 sliders to lock waveform.</span>
        <button id="sk-lock" type="button" class="btn-primary">Lock Stream Key</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#sk-canvas');
  const ctx = canvas.getContext('2d');
  const timerEl = container.querySelector('#sk-timer');
  const statusEl = container.querySelector('#sk-status');
  const lockBtn = container.querySelector('#sk-lock');

  const drawWaves = () => {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Target wave (gold dashed)
    ctx.strokeStyle = 'rgba(244, 201, 93, 0.75)';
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

  const isAligned = () =>
    values.every((val, idx) => Math.abs(val - target[idx]) <= 6);

  [0, 1, 2].forEach((idx) => {
    const slider = container.querySelector(`#sk-s${idx}`);
    const label = container.querySelector(`#sk-v${idx}`);
    slider.addEventListener('input', () => {
      values[idx] = Number(slider.value);
      label.textContent = String(values[idx]);
      drawWaves();
      if (isAligned()) {
        statusEl.textContent = 'Resonance locked! Click "Lock Stream Key"!';
        statusEl.style.color = '#34d399';
      } else {
        statusEl.textContent = 'Keep tuning the cyan wave to match the gold curve.';
        statusEl.style.color = '#94a3b8';
      }
    });
  });

  lockBtn.addEventListener('click', () => {
    if (!isAligned()) {
      audio.playLegLost();
      statusEl.textContent = 'Bands out of tolerance! Align within ±6 Hz of each target.';
      statusEl.style.color = '#fda4af';
      return;
    }
    audio.playSuccess();
    state.setFlag('streamKeyDecrypted', true);
    state.addItem('memory_crystal');
    state.addStardust(20);
    state.unlockCard('card_kiichan_eve');
    toast('Stream Key decrypted! +Memory Crystal & +20 Stardust');
    refreshScene();
    closeModal();
  });

  timerId = window.setInterval(() => {
    timeLeft -= 1;
    timerEl.textContent = `Time: ${timeLeft}s`;
    if (timeLeft <= 0) {
      window.clearInterval(timerId);
      timerId = null;
      audio.playLegLost();
      statusEl.textContent = 'Server timeout! Resetting timer so you can try again.';
      statusEl.style.color = '#fda4af';
      timeLeft = 45;
    }
  }, 1000);

  drawWaves();

  return () => {
    if (timerId !== null) window.clearInterval(timerId);
  };
}
