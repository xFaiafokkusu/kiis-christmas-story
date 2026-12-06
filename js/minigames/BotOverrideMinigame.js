import { shuffle } from '../engine/RunRandomizer.js';

/**
 * Discord Bot Override: procedurally generated 4x4 rotatable circuit conduit
 * routing from [0,0] to [3,3] without connecting into Henry's red Alert nodes.
 */
const DIR = { N: 1, E: 2, S: 4, W: 8 };

const SHAPES = {
  straight: { mask: DIR.E | DIR.W, glyphs: ['─', '│', '─', '│'] },
  corner: { mask: DIR.S | DIR.E, glyphs: ['┌', '┐', '┘', '└'] },
};

function rotateMask(mask, rot) {
  let m = mask;
  for (let i = 0; i < rot; i += 1) {
    let next = 0;
    if (m & DIR.N) next |= DIR.E;
    if (m & DIR.E) next |= DIR.S;
    if (m & DIR.S) next |= DIR.W;
    if (m & DIR.W) next |= DIR.N;
    m = next;
  }
  return m;
}

function generateSolvableCircuit() {
  // Build a guaranteed non-self-intersecting path from (0,0) to (3,3)
  const steps = shuffle(['E', 'E', 'E', 'S', 'S', 'S']);
  const path = [{ r: 0, c: 0 }];
  let cr = 0;
  let cc = 0;
  for (const s of steps) {
    if (s === 'E') cc += 1;
    else cr += 1;
    path.push({ r: cr, c: cc });
  }

  const pathIndices = new Set(path.map((p) => p.r * 4 + p.c));
  const cells = Array.from({ length: 16 }, () => ({
    type: Math.random() < 0.45 ? 'straight' : 'corner',
    rot: Math.floor(Math.random() * 4),
  }));

  for (let i = 0; i < path.length; i += 1) {
    const cur = path[i];
    const idx = cur.r * 4 + cur.c;
    const prev = i > 0 ? path[i - 1] : null;
    const next = i < path.length - 1 ? path[i + 1] : null;

    let reqMask = 0;
    const addDir = (other) => {
      if (other.r < cur.r) reqMask |= DIR.N;
      else if (other.r > cur.r) reqMask |= DIR.S;
      else if (other.c > cur.c) reqMask |= DIR.E;
      else if (other.c < cur.c) reqMask |= DIR.W;
    };
    if (prev) addDir(prev);
    if (next) addDir(next);

    const isStraight =
      (reqMask === (DIR.N | DIR.S)) || (reqMask === (DIR.E | DIR.W));
    const type = isStraight ? 'straight' : 'corner';
    const solvedRot = [0, 1, 2, 3].find(
      (r) => (rotateMask(SHAPES[type].mask, r) & reqMask) === reqMask
    );
    const wrongRots = [0, 1, 2, 3].filter((r) => r !== solvedRot);
    const rot = wrongRots[Math.floor(Math.random() * wrongRots.length)];

    cells[idx] = {
      type,
      rot,
      start: idx === 0,
      exit: idx === 15,
    };
  }

  // Place up to 5 red Alert nodes strictly off the guaranteed solution path
  const offPath = shuffle(
    Array.from({ length: 16 }, (_, i) => i).filter((i) => !pathIndices.has(i))
  );
  const alertCount = Math.min(5, offPath.length);
  for (let i = 0; i < alertCount; i += 1) {
    cells[offPath[i]] = { alert: true };
  }

  return cells;
}

export function renderBotOverrideMinigame(
  container,
  { state, audio, toast, closeModal, refreshScene, onComplete, isMobile = false }
) {
  const BASE_TIME = isMobile ? 75 : 60;
  let cells = generateSolvableCircuit();
  let timeLeft = BASE_TIME;
  let timerId = null;

  const getMask = (idx) => {
    const c = cells[idx];
    if (c.alert) return 0;
    return rotateMask(SHAPES[c.type].mask, c.rot);
  };

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Rotate tiles to link <strong>IN (top-left)</strong> to <strong>OUT (bottom-right)</strong>. Avoid red Alert nodes!</span>
        <strong id="bot-timer" style="color:#fde047;">Time: ${BASE_TIME}s</strong>
      </div>
      <div id="bot-grid" class="circuit-grid"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span id="bot-status" style="color:#94a3b8;">Click conduits to rotate 90°.</span>
        <button id="bot-test" type="button" class="btn-primary">Route Packets</button>
      </div>
    </div>
  `;

  const gridEl = container.querySelector('#bot-grid');
  const statusEl = container.querySelector('#bot-status');
  const timerEl = container.querySelector('#bot-timer');
  const testBtn = container.querySelector('#bot-test');

  const evaluateNetwork = () => {
    const visited = new Set([0]);
    const queue = [0];
    let hitAlert = false;

    const neighbors = [
      { dr: -1, dc: 0, out: DIR.N, into: DIR.S },
      { dr: 0, dc: 1, out: DIR.E, into: DIR.W },
      { dr: 1, dc: 0, out: DIR.S, into: DIR.N },
      { dr: 0, dc: -1, out: DIR.W, into: DIR.E },
    ];

    while (queue.length > 0) {
      const idx = queue.shift();
      const r = Math.floor(idx / 4);
      const col = idx % 4;
      const mask = getMask(idx);

      for (const n of neighbors) {
        if (!(mask & n.out)) continue;
        const nr = r + n.dr;
        const nc = col + n.dc;
        if (nr < 0 || nr >= 4 || nc < 0 || nc >= 4) continue;
        const nIdx = nr * 4 + nc;
        if (cells[nIdx].alert) {
          hitAlert = true;
          continue;
        }
        if ((getMask(nIdx) & n.into) && !visited.has(nIdx)) {
          visited.add(nIdx);
          queue.push(nIdx);
        }
      }
    }

    return { visited, hitAlert, reachedExit: visited.has(15) };
  };

  const renderGrid = () => {
    const { visited } = evaluateNetwork();
    gridEl.innerHTML = '';

    cells.forEach((cell, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'circuit-cell';

      if (cell.alert) {
        btn.classList.add('alert');
        btn.textContent = '⚠';
        btn.title = "Henry's Alert Node (Do not connect!)";
      } else {
        if (visited.has(idx)) btn.classList.add('powered');
        btn.textContent = SHAPES[cell.type].glyphs[cell.rot];
        if (cell.start) btn.title = 'Packet IN (Start)';
        if (cell.exit) btn.title = 'Packet OUT (Exit)';
        btn.addEventListener('click', () => {
          audio.playClick();
          cell.rot = (cell.rot + 1) % 4;
          renderGrid();
        });
      }
      gridEl.appendChild(btn);
    });
  };

  testBtn.addEventListener('click', () => {
    const { hitAlert, reachedExit } = evaluateNetwork();
    if (hitAlert) {
      audio.playLegLost();
      statusEl.textContent = 'ALERT TRIGGERED! A conduit points at a red Alert node! (-1 Leg)';
      statusEl.style.color = '#fda4af';
      const banned = state.loseLeg();
      if (banned) {
        closeModal();
      }
      return;
    }
    if (!reachedExit) {
      audio.playClick();
      statusEl.textContent = 'Circuit incomplete—packets did not reach bottom-right OUT yet.';
      statusEl.style.color = '#fde047';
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
      state.setFlag('botOverrideCleared', true);
      state.addItem('mod_badge');
      state.addItem('glitch_dust');
      state.addStardust(15);
      toast('Firewall bypassed! +Mod Badge Fragment, +Glitch Dust, +15 Stardust');
      refreshScene();
    }
    closeModal();
  });

  timerId = window.setInterval(() => {
    timeLeft -= 1;
    if (timerEl) {
      timerEl.textContent = `Time: ${timeLeft}s`;
      timerEl.style.color = timeLeft <= 10 ? '#fda4af' : '#fde047';
    }
    if (timeLeft <= 0) {
      timeLeft = BASE_TIME;
      cells = generateSolvableCircuit();
      audio.playLegLost();
      statusEl.textContent = 'Firewall scrambled! New circuit layout deployed.';
      statusEl.style.color = '#fda4af';
      renderGrid();
    }
  }, 1000);

  renderGrid();

  return () => {
    if (timerId !== null) window.clearInterval(timerId);
  };
}
