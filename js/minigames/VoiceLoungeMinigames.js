/**
 * ============================================================================
 * VoiceLoungeMinigames.js — Voice Trivia Quiz & TETR.IO Sprint Cabinet
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Implements the two flagship #voice-lounge challenges:
 *     1) `renderVoiceTrivia`  — 6-question timed League/community quiz + DJ soundboard
 *     2) `renderTetrioSprint` — Full falling-block sprint with 7-bag RNG,
 *        wall-kick rotation, ghost piece, DAS/ARR, lock delay, and rising garbage!
 *
 * HOW IT CONNECTS:
 *   Registered in `js/ui/ModalsManager.js`. Accepts `onComplete` so both games
 *   work cleanly in Backrooms Sandbox Arcade as well as story mode.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. 7-Bag Randomizer (`drawFromBag`) — shuffles all 7 pieces at once so you
 *      never get droughted of an I-piece for 30 turns.
 *   2. 2D Matrix Rotation + Wall Kicks (`rotatePiece`) — rotating a 2D grid of
 *      0s and 1s clockwise or counter-clockwise and nudging away from walls.
 *   3. Accumulator Game Loop — driving gravity, lock delay, DAS/ARR, and
 *      garbage timers from a single clamped `dt` inside `requestAnimationFrame`.
 *   4. Dirty-Flag Rendering (`if (dirty) draw()`) — skipping redundant Canvas
 *      redraws on frames where no piece moved or rotated.
 * ============================================================================
 */

import { shuffle } from '../engine/RunRandomizer.js';

const TRIVIA_POOL = [
  {
    q: 'What does bossman famously keep running smoothly for the community?',
    options: ['A Minecraft server', 'A toaster factory', 'A corporate spreadsheet'],
    correct: 0,
  },
  {
    q: 'In League of Legends, what neutral objective spawns in the river pit at 20:00?',
    options: ['Baron Nashor', 'Snowman Scuttle', 'Gustavo Dragon'],
    correct: 0,
  },
  {
    q: 'What does the server’s infamous "Three Legs" moderation system represent?',
    options: [
      'Three strike lifelines before a permanent ban',
      'Three dance emotes in #voice-lounge',
      'Three extra monitors for Henry',
    ],
    correct: 0,
  },
  {
    q: 'Which mythic Discord activity role did no user ever actually achieve?',
    options: ['Supreme Mod', 'Fox God', 'VIP DJ'],
    correct: 1,
  },
  {
    q: 'Who are the two legendary community pillars immortalized as golden statues in #general?',
    options: ['BQ & sir Grass', 'sans & kasako', 'Orlando & nibarder'],
    correct: 0,
  },
  {
    q: 'What is Koyi well known for in the community (strictly in text channels, never VC)?',
    options: ['Cosplaying', 'Mining obsidian IRL', 'Deleting patch notes'],
    correct: 0,
  },
  {
    q: 'Who used to create short "server slander" meme videos and now guards the Sanctuary gate with Orlando?',
    options: ['Striker', 'Henry', 'Seed'],
    correct: 0,
  },
  {
    q: 'In League of Legends, what spell lets champions blink a short distance across walls?',
    options: ['Flash', 'Ignite', 'Teleport'],
    correct: 0,
  },
  {
    q: 'Which two lorekeepers guard the #mod-sanctuary archival terminals?',
    options: ['Miya & Raeka', 'aneno & Timeless', 'bossman & Striker'],
    correct: 0,
  },
  {
    q: 'Who serves as Raeka’s manager and is a frequent chatter on Kiichan’s server?',
    options: ['Orlando', 'Striker', 'Henry'],
    correct: 0,
  },
  {
    q: 'Which shadowy background meme occasionally peeks out from behind server racks?',
    options: ['Gustavo', 'Baron', 'Teemo'],
    correct: 0,
  },
  {
    q: 'In League of Legends, how many players are on each standard Summoner’s Rift team?',
    options: ['5 players', '4 players', '6 players'],
    correct: 0,
  },
  {
    q: 'During which cursed beach episode stream did Kiichan desperately hunt the reef like Finding Nemo?',
    options: ['Finding Aneno', 'Finding Gustavo', 'Finding Timeless'],
    correct: 0,
  },
  {
    q: 'According to sir Grass’s "100% real" lore, Kiichan’s colors and star clips are inspired by which flag?',
    options: ['The Philippine flag', 'The Antarctic flag', 'The Pirate Jolly Roger'],
    correct: 0,
  },
  {
    q: 'True or false about Timeless in #memes-and-archive: is he actually a server moderator?',
    options: ['No—he is not a mod, he just helps a ton!', 'Yes—Supreme Head Mod', 'He is Henry’s backup AI'],
    correct: 0,
  },
  {
    q: 'During the server Easter Egg hunt, what happens when bacon tells you to DM Seed for egg hints?',
    options: [
      'An infinite misinformation loop (Seed → Henry → bacon forever!)',
      'Seed hands over the master egg map',
      'Henry spawns 50 free eggs in #general',
    ],
    correct: 0,
  },
];

// Hoisted Sets for O(1) keyboard lookup in `renderTetrioSprint` without per-keypress allocation.
const TETRIO_GAME_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'KeyZ',
  'KeyC',
  'KeyA',
  'KeyD',
  'KeyS',
  'KeyW',
]);
const TETRIO_GAME_KEYS = new Set(['z', 'c', 'a', 'd', 's', 'w']);

export function renderVoiceTrivia(
  container,
  { state, audio, toast, closeModal, refreshScene, onRouteCheck, onComplete, isMobile = false }
) {
  const TOTAL_QS = 6;
  const PASS_SCORE = 5;
  const Q_SECONDS = isMobile ? 26 : 20;

  const buildQuestions = () =>
    shuffle(TRIVIA_POOL)
      .slice(0, TOTAL_QS)
      .map((item) => {
        const correctText = item.options[item.correct];
        const shuffledOptions = shuffle(item.options);
        return {
          q: item.q,
          options: shuffledOptions,
          correct: shuffledOptions.indexOf(correctText),
        };
      });

  let questions = buildQuestions();
  let qIdx = 0;
  let score = 0;
  let qTimeLeft = Q_SECONDS;
  let qTimerId = null;

  const stopQTimer = () => {
    if (qTimerId !== null) {
      window.clearInterval(qTimerId);
      qTimerId = null;
    }
  };

  const advanceQuestion = () => {
    stopQTimer();
    qIdx += 1;
    if (qIdx >= questions.length) {
      finishQuiz();
    } else {
      renderQuestion();
    }
  };

  const renderQuestion = () => {
    stopQTimer();
    qTimeLeft = Q_SECONDS;
    const item = questions[qIdx];
    container.innerHTML = `
      <div class="minigame-wrap">
        <div class="minigame-bar">
          <span>DJ Soundboard:
            <button type="button" class="btn-secondary sb-btn" data-sb="0">♪ Airhorn</button>
            <button type="button" class="btn-secondary sb-btn" data-sb="1">♫ Pentakill</button>
            <button type="button" class="btn-secondary sb-btn" data-sb="2">🦊 Fox Chirp</button>
          </span>
          <strong>Q ${qIdx + 1}/${questions.length} | Score: ${score} (Need ${PASS_SCORE}) | <span id="trivia-timer" style="color:#fde047;">${qTimeLeft}s</span></strong>
        </div>
        <div class="panel-card">
          <div style="font-size:14px;font-weight:700;color:#fef08a;">${item.q}</div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;">
            ${item.options
              .map(
                (opt, i) =>
                  `<button type="button" class="choice-btn trivia-opt" data-idx="${i}">${i + 1}. ${opt}</button>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    const timerEl = container.querySelector('#trivia-timer');
    qTimerId = window.setInterval(() => {
      qTimeLeft -= 1;
      if (timerEl) {
        timerEl.textContent = `${Math.max(0, qTimeLeft)}s`;
        timerEl.style.color = qTimeLeft <= 4 ? '#fda4af' : '#fde047';
      }
      if (qTimeLeft <= 0) {
        audio.playLegLost();
        advanceQuestion();
      }
    }, 1000);

    container.querySelectorAll('.sb-btn').forEach((btn) => {
      btn.addEventListener('click', () => audio.playSoundboard(Number(btn.dataset.sb)));
    });

    container.querySelectorAll('.trivia-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.idx);
        if (chosen === item.correct) {
          score += 1;
          audio.playPickup();
        } else {
          audio.playLegLost();
        }
        advanceQuestion();
      });
    });
  };

  const finishQuiz = () => {
    stopQTimer();
    const passed = score >= PASS_SCORE;
    if (passed) {
      audio.playSuccess();
      if (onComplete) {
        onComplete();
      } else {
        state.setFlag('voiceTriviaRunDone', true);
        state.unlockSecret('voice_trivia_cleared');
        state.unlockCard('card_bossman_gava');
        state.addStardust(25);
        state.addFoxTrust(10);
        toast('Trivia cleared! +bossman & Koyi Card, +25 Stardust, +10 Fox Trust');
        onRouteCheck?.();
      }
    }
    container.innerHTML = `
      <div class="panel-card" style="text-align:center;padding:18px;">
        <h3 style="margin:0;color:${passed ? '#34d399' : '#fda4af'};">
          ${passed ? 'bossman: "S-Tier Lore Master!"' : `bossman: "Close—you need ${PASS_SCORE}/${TOTAL_QS} under ${Q_SECONDS}s each!"`}
        </h3>
        <p>You scored <strong>${score}/${questions.length}</strong>.</p>
        <div style="display:flex;justify-content:center;gap:8px;">
          ${!passed ? '<button id="trivia-retry" type="button" class="btn-primary">Retry Trivia</button>' : ''}
          <button id="trivia-done" type="button" class="btn-secondary">Close</button>
        </div>
      </div>
    `;
    container.querySelector('#trivia-retry')?.addEventListener('click', () => {
      qIdx = 0;
      score = 0;
      questions = buildQuestions();
      renderQuestion();
    });
    container.querySelector('#trivia-done').addEventListener('click', () => {
      refreshScene();
      closeModal();
    });
  };

  renderQuestion();

  return () => stopQTimer();
}

export function renderTetrioSprint(
  container,
  { state, audio, toast, closeModal, refreshScene, onRouteCheck, onComplete, isMobile = false }
) {
  const COLS = 10;
  const ROWS = 16;
  const SIZE = 20;
  const TARGET_LINES = isMobile ? 10 : 15;
  const SPRINT_TIME_LIMIT = isMobile ? 120 : 90;
  const GARBAGE_SECONDS = isMobile ? 16 : 9;
  const DAS_MS = isMobile ? 160 : 125;
  const ARR_MS = isMobile ? 55 : 35;
  const SOFT_DROP_MS = isMobile ? 50 : 38;
  const LOCK_DELAY_MS = isMobile ? 560 : 380;
  const MAX_LOCK_RESETS = 12;

  const PIECES = [
    { shape: [[1, 1, 1, 1]], color: '#22d3ee' },
    { shape: [[1, 1], [1, 1]], color: '#facc15' },
    { shape: [[0, 1, 0], [1, 1, 1]], color: '#a855f7' },
    { shape: [[1, 0, 0], [1, 1, 1]], color: '#3b82f6' },
    { shape: [[0, 0, 1], [1, 1, 1]], color: '#f97316' },
    { shape: [[0, 1, 1], [1, 1, 0]], color: '#22c55e' },
    { shape: [[1, 1, 0], [0, 1, 1]], color: '#ef4444' },
  ];

  const makeGarbageRow = (holesCount = 1) => {
    const holes = new Set(shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, holesCount));
    return Array.from({ length: COLS }, (_, c) => (holes.has(c) ? null : '#475569'));
  };

  const buildBoard = () => {
    const b = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const garbageRows = isMobile ? 2 : Math.min(6, 3 + (state.loopCount || 1));
    for (let i = 0; i < garbageRows; i += 1) {
      b[ROWS - 1 - i] = makeGarbageRow(1);
    }
    return b;
  };

  let board = buildBoard();
  let bag = [];
  let lines = 0;
  let pieceCount = 0;
  let timeLeft = SPRINT_TIME_LIMIT;
  let timeUp = false;
  let garbageCountdown = GARBAGE_SECONDS;
  let startTime = performance.now();
  let lastFrameTime = startTime;
  let current = null;
  let nextDef = null;
  let gameOver = false;
  let won = false;
  let dirty = true;

  let rafId = null;
  let winCloseTimer = null;
  let gravityAcc = 0;
  let garbageAcc = 0;
  let lockAcc = 0;
  let lockResets = 0;
  let ppsAcc = 0;
  let dasTimer = 0;
  let arrTimer = 0;
  let softDropTimer = 0;
  let lastHorizDir = 0;
  let lastStatsText = '';
  let lastGarbageText = '';

  const keyHeld = { left: false, right: false, down: false };
  const ptrHeld = { left: false, right: false, down: false };

  container.innerHTML = isMobile
    ? `
    <div class="tetrio-layout is-mobile-tetrio">
      <div class="tetrio-mobile-hud">
        <div class="tetrio-mobile-hud-left">
          <strong style="color:#22d3ee;">TETR.IO Mobile Sprint (${TARGET_LINES} lines / ${SPRINT_TIME_LIMIT}s)</strong>
          <div id="tet-stats" style="font-family:monospace;color:#fde047;font-size:11px;">Lines: 0/${TARGET_LINES} | Time: ${SPRINT_TIME_LIMIT}s</div>
          <strong id="tet-garbage" style="color:#fda4af;font-size:11px;">Garbage: ${GARBAGE_SECONDS}s</strong>
        </div>
        <canvas id="tetrio-next" width="84" height="44" style="background:#070c18;border-radius:4px;flex-shrink:0;"></canvas>
      </div>
      <canvas id="tetrio-canvas" class="tetrio-canvas" width="${COLS * SIZE}" height="${ROWS * SIZE}"></canvas>
      <div class="tetrio-touch-pad">
        <button type="button" class="btn-secondary" id="tet-rot-l" title="Rotate Left">↺ Rot L</button>
        <button type="button" class="btn-primary" id="tet-drop" title="Hard Drop">⤓ DROP</button>
        <button type="button" class="btn-secondary" id="tet-rot-r" title="Rotate Right">↻ Rot R</button>
        <button type="button" class="btn-secondary" id="tet-left" title="Move Left">◀ Left</button>
        <button type="button" class="btn-secondary" id="tet-down" title="Soft Drop">▼ Down</button>
        <button type="button" class="btn-secondary" id="tet-right" title="Move Right">▶ Right</button>
      </div>
      <button type="button" class="btn-secondary hidden" id="tet-retry" style="width:100%;">Retry Sprint</button>
    </div>
  `
    : `
    <div class="tetrio-layout">
      <canvas id="tetrio-canvas" class="tetrio-canvas" width="${COLS * SIZE}" height="${ROWS * SIZE}"></canvas>
      <div class="panel-card" style="width:258px;">
        <strong style="color:#22d3ee;">TETR.IO Hard Sprint Goal</strong>
        <p style="margin:0;color:#cbd5e1;font-size:12px;">Clear <strong>${TARGET_LINES} full lines in ${SPRINT_TIME_LIMIT}s</strong> under accelerating gravity &amp; 1-hole rising garbage to earn Striker &amp; Orlando's Gate Pass!</p>
        <div id="tet-stats" style="font-family:monospace;color:#fde047;font-size:12px;">Lines: 0/${TARGET_LINES} | Time: ${SPRINT_TIME_LIMIT}s | PPS: 0.00</div>
        <div style="display:flex;align-items:center;justify-content:space-between;background:#090d1a;border:1px solid #334155;border-radius:6px;padding:6px 8px;">
          <span style="font-size:11px;color:#94a3b8;">NEXT<br/><strong id="tet-garbage" style="color:#fda4af;">Garbage: ${GARBAGE_SECONDS}s</strong></span>
          <canvas id="tetrio-next" width="84" height="44" style="background:#070c18;border-radius:4px;"></canvas>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
          <button type="button" class="btn-secondary" id="tet-rot-l" title="Rotate Left (Z)">↺ (Z)</button>
          <button type="button" class="btn-secondary" id="tet-down" title="Soft Drop (Hold Down/S)">▼</button>
          <button type="button" class="btn-secondary" id="tet-rot-r" title="Rotate Right (C / Up / W)">↻ (C)</button>
          <button type="button" class="btn-secondary" id="tet-left" title="Move Left (Hold Left/A)">◀</button>
          <button type="button" class="btn-primary" id="tet-drop" title="Hard Drop (Space)">Drop</button>
          <button type="button" class="btn-secondary" id="tet-right" title="Move Right (Hold Right/D)">▶</button>
        </div>
        <button type="button" class="btn-secondary hidden" id="tet-retry">Retry Sprint</button>
        <span style="font-size:11px;color:#94a3b8;">Hold: Arrows/WASD or Buttons | Rotate: Z / C / Up | Drop: Space</span>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#tetrio-canvas');
  const ctx = canvas.getContext('2d');
  const nextCanvas = container.querySelector('#tetrio-next');
  const nextCtx = nextCanvas.getContext('2d');
  const statsEl = container.querySelector('#tet-stats');
  const garbageEl = container.querySelector('#tet-garbage');
  const retryBtn = container.querySelector('#tet-retry');

  // 7-bag generator: deals all 7 piece types in random order before refilling.
  const drawFromBag = () => {
    if (bag.length === 0) {
      bag = shuffle(PIECES.map((_, i) => i));
    }
    return PIECES[bag.pop()];
  };

  const getDropMs = () =>
    isMobile ? Math.max(190, 480 - lines * 18) : Math.max(75, 290 - lines * 15);
  const getGarbageInterval = () =>
    Math.max(isMobile ? 11 : 6, GARBAGE_SECONDS - Math.floor(lines / 5));

  const collides = (nx, ny, shape) => {
    for (let r = 0; r < shape.length; r += 1) {
      const row = shape[r];
      for (let c = 0; c < row.length; c += 1) {
        if (!row[c]) continue;
        const bx = nx + c;
        const by = ny + r;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && board[by][bx]) return true;
      }
    }
    return false;
  };

  const drawNextPreview = () => {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!nextDef) return;
    const cell = 12;
    const rows = nextDef.shape.length;
    const cols = nextDef.shape[0].length;
    const ox = Math.floor((nextCanvas.width - cols * cell) / 2);
    const oy = Math.floor((nextCanvas.height - rows * cell) / 2);
    nextCtx.fillStyle = nextDef.color;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (nextDef.shape[r][c]) {
          nextCtx.fillRect(ox + c * cell + 1, oy + r * cell + 1, cell - 2, cell - 2);
        }
      }
    }
  };

  const spawn = () => {
    const def = nextDef || drawFromBag();
    nextDef = drawFromBag();
    drawNextPreview();
    current = {
      shape: def.shape.map((row) => [...row]),
      color: def.color,
      x: Math.floor((COLS - def.shape[0].length) / 2),
      y: 0,
    };
    pieceCount += 1;
    gravityAcc = 0;
    lockAcc = 0;
    lockResets = 0;
    dirty = true;
    if (collides(current.x, current.y, current.shape)) {
      gameOver = true;
      retryBtn.classList.remove('hidden');
      audio.playLegLost();
    }
  };

  const pushGarbageRow = () => {
    if (gameOver || won) return;
    board.shift();
    board.push(makeGarbageRow(1));
    audio.playClick();
    if (current && collides(current.x, current.y, current.shape)) {
      current.y -= 1;
      if (current.y < 0 || collides(current.x, current.y, current.shape)) {
        gameOver = true;
        retryBtn.classList.remove('hidden');
        audio.playLegLost();
      }
    }
    dirty = true;
  };

  const lockPiece = () => {
    if (!current || gameOver || won) return;
    for (let r = 0; r < current.shape.length; r += 1) {
      for (let c = 0; c < current.shape[r].length; c += 1) {
        if (current.shape[r][c] && current.y + r >= 0) {
          board[current.y + r][current.x + c] = current.color;
        }
      }
    }

    for (let r = ROWS - 1; r >= 0; r -= 1) {
      if (board[r].every(Boolean)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(null));
        lines += 1;
        audio.playPickup();
        r += 1;
      }
    }

    if (!won && lines >= TARGET_LINES) {
      won = true;
      current = null;
      dirty = true;
      audio.playSuccess();
      if (onComplete) {
        onComplete();
      } else {
        state.addItem('tetrio_pass');
        state.addStardust(25);
        toast(`TETR.IO ${TARGET_LINES}-Line Sprint cleared! +25 Stardust`);
        onRouteCheck?.();
        refreshScene();
      }
      winCloseTimer = window.setTimeout(() => closeModal(), 650);
      return;
    }

    spawn();
  };

  const move = (dx, dy) => {
    if (gameOver || won || !current) return false;
    if (!collides(current.x + dx, current.y + dy, current.shape)) {
      current.x += dx;
      current.y += dy;
      if (dy === 1) {
        gravityAcc = 0;
        lockAcc = 0;
      } else if (collides(current.x, current.y + 1, current.shape) && lockResets < MAX_LOCK_RESETS) {
        lockAcc = 0;
        lockResets += 1;
      }
      dirty = true;
      return true;
    }
    return false;
  };

  const rotatePiece = (direction) => {
    if (gameOver || won || !current) return;
    const oldH = current.shape.length;
    const oldW = current.shape[0].length;
    // Rotate the 2D block matrix 90° CCW (-1) or CW (+1).
    const rotated =
      direction === -1
        ? current.shape[0].map((_, c) =>
            current.shape.map((row) => row[oldW - 1 - c])
          )
        : current.shape[0].map((_, c) =>
            current.shape.map((row) => row[c]).reverse()
          );

    const newH = rotated.length;
    const newW = rotated[0].length;
    const baseX = current.x + Math.round((oldW - newW) / 2);
    const baseY = current.y + Math.round((oldH - newH) / 2);

    // Wall-kick offsets let pieces rotate cleanly next to walls or stacks.
    const kicks = [
      [0, 0],
      [-1, 0],
      [1, 0],
      [0, -1],
      [-2, 0],
      [2, 0],
      [0, -2],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    for (const [kx, ky] of kicks) {
      if (!collides(baseX + kx, baseY + ky, rotated)) {
        current.x = baseX + kx;
        current.y = baseY + ky;
        current.shape = rotated;
        if (collides(current.x, current.y + 1, current.shape) && lockResets < MAX_LOCK_RESETS) {
          lockAcc = 0;
          lockResets += 1;
        }
        dirty = true;
        return;
      }
    }
  };

  const hardDrop = () => {
    if (gameOver || won || !current) return;
    while (!collides(current.x, current.y + 1, current.shape)) {
      current.y += 1;
    }
    lockPiece();
    dirty = true;
  };

  const getGhostY = () => {
    let gy = current.y;
    while (!collides(current.x, gy + 1, current.shape)) {
      gy += 1;
    }
    return gy;
  };

  const updateHudText = () => {
    const elapsed = Math.max(1, (performance.now() - startTime) / 1000);
    const pps = (pieceCount / elapsed).toFixed(2);
    const nextStats = won
      ? `PASSED! Lines: ${lines}/${TARGET_LINES} | Time Left: ${timeLeft}s`
      : gameOver
        ? `${timeUp ? 'TIME UP' : 'TOP OUT'}! Press Retry to try again.`
        : `Lines: ${lines}/${TARGET_LINES} | Time: ${timeLeft}s | PPS: ${pps}`;
    if (nextStats !== lastStatsText) {
      lastStatsText = nextStats;
      statsEl.textContent = nextStats;
    }
    if (garbageEl) {
      const nextGarb = won
        ? 'CLEARED!'
        : gameOver
          ? timeUp
            ? 'TIME UP'
            : 'TOP OUT'
          : `Garbage: ${garbageCountdown}s`;
      if (nextGarb !== lastGarbageText) {
        lastGarbageText = nextGarb;
        garbageEl.textContent = nextGarb;
      }
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Batched grid lines (1 path, 1 stroke)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c += 1) {
      ctx.moveTo(c * SIZE + 0.5, 0);
      ctx.lineTo(c * SIZE + 0.5, canvas.height);
    }
    for (let r = 1; r < ROWS; r += 1) {
      ctx.moveTo(0, r * SIZE + 0.5);
      ctx.lineTo(canvas.width, r * SIZE + 0.5);
    }
    ctx.stroke();

    for (let r = 0; r < ROWS; r += 1) {
      const row = board[r];
      for (let c = 0; c < COLS; c += 1) {
        if (row[c]) {
          ctx.fillStyle = row[c];
          ctx.fillRect(c * SIZE + 1, r * SIZE + 1, SIZE - 2, SIZE - 2);
        }
      }
    }

    if (current && !gameOver) {
      const ghostY = getGhostY();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = current.color;
      for (let r = 0; r < current.shape.length; r += 1) {
        for (let c = 0; c < current.shape[r].length; c += 1) {
          if (current.shape[r][c]) {
            ctx.fillRect(
              (current.x + c) * SIZE + 1,
              (ghostY + r) * SIZE + 1,
              SIZE - 2,
              SIZE - 2
            );
          }
        }
      }
      ctx.globalAlpha = 1;

      for (let r = 0; r < current.shape.length; r += 1) {
        for (let c = 0; c < current.shape[r].length; c += 1) {
          if (current.shape[r][c]) {
            ctx.fillRect(
              (current.x + c) * SIZE + 1,
              (current.y + r) * SIZE + 1,
              SIZE - 2,
              SIZE - 2
            );
          }
        }
      }
    }

    updateHudText();
    dirty = false;
  };

  const resetSprint = () => {
    board = buildBoard();
    bag = [];
    lines = 0;
    pieceCount = 0;
    timeLeft = SPRINT_TIME_LIMIT;
    timeUp = false;
    garbageCountdown = GARBAGE_SECONDS;
    startTime = performance.now();
    lastFrameTime = startTime;
    gravityAcc = 0;
    garbageAcc = 0;
    lockAcc = 0;
    lockResets = 0;
    ppsAcc = 0;
    gameOver = false;
    won = false;
    nextDef = null;
    retryBtn.classList.add('hidden');
    spawn();
    draw();
    if (rafId === null) {
      rafId = window.requestAnimationFrame(frame);
    }
  };

  const isLeftHeld = () => keyHeld.left || ptrHeld.left;
  const isRightHeld = () => keyHeld.right || ptrHeld.right;
  const isDownHeld = () => keyHeld.down || ptrHeld.down;

  const getHorizDir = () => {
    const l = isLeftHeld();
    const r = isRightHeld();
    if (l && r) return lastHorizDir || -1;
    if (l) return -1;
    if (r) return 1;
    return 0;
  };

  const pressHoriz = (store, dir) => {
    const key = dir === -1 ? 'left' : 'right';
    if (store[key]) return;
    store[key] = true;
    lastHorizDir = dir;
    dasTimer = 0;
    arrTimer = 0;
    move(dir, 0);
  };

  const pressDown = (store) => {
    if (store.down) return;
    store.down = true;
    softDropTimer = 0;
    gravityAcc = 0;
    move(0, 1);
  };

  const releaseAllInputs = () => {
    keyHeld.left = false;
    keyHeld.right = false;
    keyHeld.down = false;
    ptrHeld.left = false;
    ptrHeld.right = false;
    ptrHeld.down = false;
  };

  const releasePointer = () => {
    ptrHeld.left = false;
    ptrHeld.right = false;
    ptrHeld.down = false;
  };

  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (TETRIO_GAME_CODES.has(e.code) || TETRIO_GAME_KEYS.has(key)) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (e.repeat) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA' || key === 'a') {
      pressHoriz(keyHeld, -1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || key === 'd') {
      pressHoriz(keyHeld, 1);
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || key === 's') {
      pressDown(keyHeld);
    } else if (e.code === 'KeyZ' || key === 'z') {
      rotatePiece(-1);
    } else if (
      e.code === 'KeyC' ||
      key === 'c' ||
      e.code === 'ArrowUp' ||
      e.code === 'KeyW' ||
      key === 'w'
    ) {
      rotatePiece(1);
    } else if (e.code === 'Space') {
      hardDrop();
    }
  };

  const onKeyUp = (e) => {
    const key = e.key.toLowerCase();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA' || key === 'a') {
      keyHeld.left = false;
      if (keyHeld.right || ptrHeld.right) {
        lastHorizDir = 1;
        dasTimer = 0;
        arrTimer = 0;
      }
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || key === 'd') {
      keyHeld.right = false;
      if (keyHeld.left || ptrHeld.left) {
        lastHorizDir = -1;
        dasTimer = 0;
        arrTimer = 0;
      }
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || key === 's') {
      keyHeld.down = false;
    }
  };

  const bindInstantAction = (selector, handler) => {
    const btn = container.querySelector(selector);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.blur();
      handler();
    });
  };

  const bindHoldAction = (selector, onPress, onRelease) => {
    const btn = container.querySelector(selector);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.blur();
      onPress();
    });
    btn.addEventListener('pointerup', onRelease);
    btn.addEventListener('pointerleave', onRelease);
    btn.addEventListener('pointercancel', onRelease);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAllInputs);
  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);

  bindHoldAction(
    '#tet-left',
    () => pressHoriz(ptrHeld, -1),
    () => {
      ptrHeld.left = false;
    }
  );
  bindHoldAction(
    '#tet-right',
    () => pressHoriz(ptrHeld, 1),
    () => {
      ptrHeld.right = false;
    }
  );
  bindHoldAction(
    '#tet-down',
    () => pressDown(ptrHeld),
    () => {
      ptrHeld.down = false;
    }
  );
  bindInstantAction('#tet-rot-l', () => rotatePiece(-1));
  bindInstantAction('#tet-rot-r', () => rotatePiece(1));
  bindInstantAction('#tet-drop', hardDrop);
  bindInstantAction('#tet-retry', resetSprint);

  const frame = (now) => {
    const dt = Math.min(50, Math.max(0, now - lastFrameTime));
    lastFrameTime = now;

    if (!gameOver && !won && current) {
      const dir = getHorizDir();
      if (dir !== 0) {
        dasTimer += dt;
        if (dasTimer >= DAS_MS) {
          arrTimer += dt;
          let steps = 0;
          while (arrTimer >= ARR_MS && steps < 6) {
            arrTimer -= ARR_MS;
            steps += 1;
            if (!move(dir, 0)) break;
          }
        }
      }

      if (isDownHeld()) {
        softDropTimer += dt;
        let dSteps = 0;
        while (softDropTimer >= SOFT_DROP_MS && dSteps < 4) {
          softDropTimer -= SOFT_DROP_MS;
          dSteps += 1;
          if (!move(0, 1)) break;
        }
      }

      const grounded = collides(current.x, current.y + 1, current.shape);
      if (grounded) {
        lockAcc += dt;
        if (lockAcc >= LOCK_DELAY_MS) {
          lockPiece();
        }
      } else {
        lockAcc = 0;
        gravityAcc += dt;
        const dropMs = getDropMs();
        if (gravityAcc >= dropMs) {
          gravityAcc %= dropMs;
          move(0, 1);
        }
      }

      garbageAcc += dt;
      while (garbageAcc >= 1000 && !gameOver && !won) {
        garbageAcc -= 1000;
        timeLeft -= 1;
        if (timeLeft <= 0) {
          timeLeft = 0;
          timeUp = true;
          gameOver = true;
          retryBtn.classList.remove('hidden');
          audio.playLegLost();
          dirty = true;
          break;
        }
        garbageCountdown -= 1;
        if (garbageCountdown <= 0) {
          garbageCountdown = getGarbageInterval();
          pushGarbageRow();
        }
        dirty = true;
      }

      ppsAcc += dt;
      if (ppsAcc >= 250) {
        ppsAcc = 0;
        updateHudText();
      }
    }

    if (dirty) {
      draw();
    }

    // Stop scheduling frames once the run finishes; `resetSprint()` restarts it on Retry.
    if (gameOver || won) {
      rafId = null;
      return;
    }
    rafId = window.requestAnimationFrame(frame);
  };

  spawn();
  draw();
  rafId = window.requestAnimationFrame(frame);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (winCloseTimer !== null) window.clearTimeout(winCloseTimer);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', releaseAllInputs);
    window.removeEventListener('pointerup', releasePointer);
    window.removeEventListener('pointercancel', releasePointer);
  };
}
