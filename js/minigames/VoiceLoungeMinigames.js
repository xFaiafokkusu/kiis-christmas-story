import { shuffle } from '../engine/RunRandomizer.js';

/**
 * Voice Lounge Minigames:
 *  1) DJ bossman's Hard-Mode Timed League & Community Trivia Quiz + Soundboard
 *  2) Playable TETR.IO 6-Line Sprint (rising garbage + accelerating drop) to unlock Striker & Orlando's Gate Pass
 */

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

export function renderVoiceTrivia(
  container,
  { state, audio, toast, closeModal, refreshScene, onRouteCheck }
) {
  const TOTAL_QS = 6;
  const PASS_SCORE = 5;
  const Q_SECONDS = 12;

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
      state.setFlag('voiceTriviaRunDone', true);
      state.unlockSecret('voice_trivia_cleared');
      state.unlockCard('card_bossman_gava');
      state.addStardust(25);
      state.addFoxTrust(10);
      toast('Trivia cleared! +bossman & Koyi Card, +25 Stardust, +10 Fox Trust');
      onRouteCheck?.();
    }
    container.innerHTML = `
      <div class="panel-card" style="text-align:center;padding:18px;">
        <h3 style="margin:0;color:${passed ? '#34d399' : '#fda4af'};">
          ${passed ? 'bossman: "S-Tier Lore Master!"' : `bossman: "Close—you need ${PASS_SCORE}/${TOTAL_QS} under 12s each!"`}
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
  { state, audio, toast, closeModal, refreshScene, onRouteCheck }
) {
  const COLS = 10;
  const ROWS = 16;
  const SIZE = 20;
  const TARGET_LINES = 6;
  const GARBAGE_SECONDS = 14;
  const PIECES = [
    { shape: [[1, 1, 1, 1]], color: '#22d3ee' },
    { shape: [[1, 1], [1, 1]], color: '#facc15' },
    { shape: [[0, 1, 0], [1, 1, 1]], color: '#a855f7' },
    { shape: [[1, 0, 0], [1, 1, 1]], color: '#3b82f6' },
    { shape: [[0, 0, 1], [1, 1, 1]], color: '#f97316' },
    { shape: [[0, 1, 1], [1, 1, 0]], color: '#22c55e' },
    { shape: [[1, 1, 0], [0, 1, 1]], color: '#ef4444' },
  ];

  const makeGarbageRow = (holesCount = 2) => {
    const holes = new Set(shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, holesCount));
    return Array.from({ length: COLS }, (_, c) => (holes.has(c) ? null : '#475569'));
  };

  const buildBoard = () => {
    const b = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const garbageRows = Math.min(4, 1 + (state.loopCount || 1));
    for (let i = 0; i < garbageRows; i += 1) {
      b[ROWS - 1 - i] = makeGarbageRow(2);
    }
    return b;
  };

  let board = buildBoard();
  let bag = [];
  let lines = 0;
  let score = 0;
  let pieceCount = 0;
  let garbageCountdown = GARBAGE_SECONDS;
  let startTime = performance.now();
  let current = null;
  let nextDef = null;
  let gameOver = false;
  let won = false;
  let dropTimeout = null;
  let garbageTimer = null;
  let winCloseTimer = null;

  container.innerHTML = `
    <div class="tetrio-layout">
      <canvas id="tetrio-canvas" class="tetrio-canvas" width="${COLS * SIZE}" height="${ROWS * SIZE}"></canvas>
      <div class="panel-card" style="width:258px;">
        <strong style="color:#22d3ee;">TETR.IO Hard Sprint Goal</strong>
        <p style="margin:0;color:#cbd5e1;font-size:12px;">Clear <strong>${TARGET_LINES} full lines</strong> under accelerating gravity &amp; rising garbage to earn Striker &amp; Orlando's Gate Pass!</p>
        <div id="tet-stats" style="font-family:monospace;color:#fde047;font-size:12px;">Lines: 0/${TARGET_LINES} | Score: 0 | PPS: 0.00</div>
        <div style="display:flex;align-items:center;justify-content:space-between;background:#090d1a;border:1px solid #334155;border-radius:6px;padding:6px 8px;">
          <span style="font-size:11px;color:#94a3b8;">NEXT<br/><strong id="tet-garbage" style="color:#fda4af;">Garbage: ${GARBAGE_SECONDS}s</strong></span>
          <canvas id="tetrio-next" width="84" height="44" style="background:#070c18;border-radius:4px;"></canvas>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
          <button type="button" class="btn-secondary" id="tet-rot-l" title="Rotate Left (Z)">↺ (Z)</button>
          <button type="button" class="btn-secondary" id="tet-down" title="Soft Drop (Down/S)">▼</button>
          <button type="button" class="btn-secondary" id="tet-rot-r" title="Rotate Right (C)">↻ (C)</button>
          <button type="button" class="btn-secondary" id="tet-left" title="Move Left (Left/A)">◀</button>
          <button type="button" class="btn-primary" id="tet-drop" title="Hard Drop (Space)">Drop</button>
          <button type="button" class="btn-secondary" id="tet-right" title="Move Right (Right/D)">▶</button>
        </div>
        <button type="button" class="btn-secondary hidden" id="tet-retry">Retry Sprint</button>
        <span style="font-size:11px;color:#94a3b8;">Move: Arrows/WASD | Rotate: Z / C / Up | Hard Drop: Space</span>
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

  const drawFromBag = () => {
    if (bag.length === 0) {
      bag = shuffle(PIECES.map((_, i) => i));
    }
    return PIECES[bag.pop()];
  };

  const getDropMs = () => Math.max(130, 340 - lines * 32);

  const scheduleDrop = () => {
    if (dropTimeout !== null) {
      window.clearTimeout(dropTimeout);
      dropTimeout = null;
    }
    if (gameOver || won) return;
    dropTimeout = window.setTimeout(() => {
      move(0, 1);
      scheduleDrop();
    }, getDropMs());
  };

  const collides = (nx, ny, shape) => {
    for (let r = 0; r < shape.length; r += 1) {
      for (let c = 0; c < shape[r].length; c += 1) {
        if (!shape[r][c]) continue;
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
    if (collides(current.x, current.y, current.shape)) {
      gameOver = true;
      retryBtn.classList.remove('hidden');
      audio.playLegLost();
    }
  };

  const pushGarbageRow = () => {
    if (gameOver || won) return;
    board.shift();
    board.push(makeGarbageRow(Math.random() < 0.5 ? 1 : 2));
    audio.playClick();
    if (current && collides(current.x, current.y, current.shape)) {
      current.y -= 1;
      if (current.y < 0 || collides(current.x, current.y, current.shape)) {
        gameOver = true;
        retryBtn.classList.remove('hidden');
        audio.playLegLost();
      }
    }
    draw();
  };

  const lockPiece = () => {
    for (let r = 0; r < current.shape.length; r += 1) {
      for (let c = 0; c < current.shape[r].length; c += 1) {
        if (current.shape[r][c] && current.y + r >= 0) {
          board[current.y + r][current.x + c] = current.color;
        }
      }
    }
    score += 10;

    for (let r = ROWS - 1; r >= 0; r -= 1) {
      if (board[r].every(Boolean)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(null));
        lines += 1;
        score += 100;
        audio.playPickup();
        r += 1;
      }
    }

    if (!won && lines >= TARGET_LINES) {
      won = true;
      current = null;
      if (dropTimeout !== null) {
        window.clearTimeout(dropTimeout);
        dropTimeout = null;
      }
      if (garbageTimer !== null) {
        window.clearInterval(garbageTimer);
        garbageTimer = null;
      }
      audio.playSuccess();
      state.addItem('tetrio_pass');
      state.addStardust(25);
      toast('TETR.IO 6-Line Pass printed! +25 Stardust');
      onRouteCheck?.();
      refreshScene();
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
      draw();
      return true;
    }
    if (dy === 1) {
      lockPiece();
      draw();
    }
    return false;
  };

  const rotatePiece = (direction) => {
    if (gameOver || won || !current) return;
    const rotated =
      direction === -1
        ? current.shape[0].map((_, c) =>
            current.shape.map((row) => row[current.shape[0].length - 1 - c])
          )
        : current.shape[0].map((_, c) =>
            current.shape.map((row) => row[c]).reverse()
          );

    const kicks = [
      [0, 0],
      [-1, 0],
      [1, 0],
      [-2, 0],
      [2, 0],
      [0, -1],
    ];
    for (const [kx, ky] of kicks) {
      if (!collides(current.x + kx, current.y + ky, rotated)) {
        current.x += kx;
        current.y += ky;
        current.shape = rotated;
        draw();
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
    draw();
  };

  const getGhostY = () => {
    let gy = current.y;
    while (!collides(current.x, gy + 1, current.shape)) {
      gy += 1;
    }
    return gy;
  };

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c += 1) {
      ctx.beginPath();
      ctx.moveTo(c * SIZE, 0);
      ctx.lineTo(c * SIZE, canvas.height);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r += 1) {
      ctx.beginPath();
      ctx.moveTo(0, r * SIZE);
      ctx.lineTo(canvas.width, r * SIZE);
      ctx.stroke();
    }

    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        if (board[r][c]) {
          ctx.fillStyle = board[r][c];
          ctx.fillRect(c * SIZE + 1, r * SIZE + 1, SIZE - 2, SIZE - 2);
        }
      }
    }

    if (current && !gameOver) {
      const ghostY = getGhostY();
      ctx.save();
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
      ctx.restore();

      ctx.fillStyle = current.color;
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

    const elapsed = Math.max(1, (performance.now() - startTime) / 1000);
    const pps = (pieceCount / elapsed).toFixed(2);
    statsEl.textContent = won
      ? `PASSED! Lines: ${lines}/${TARGET_LINES} | Score: ${score}`
      : gameOver
        ? 'TOP OUT! Press Retry to try again.'
        : `Lines: ${lines}/${TARGET_LINES} | Score: ${score} | PPS: ${pps}`;
    if (garbageEl) {
      garbageEl.textContent = won
        ? 'CLEARED!'
        : gameOver
          ? 'TOP OUT'
          : `Garbage: ${garbageCountdown}s`;
    }
  };

  const resetSprint = () => {
    board = buildBoard();
    bag = [];
    lines = 0;
    score = 0;
    pieceCount = 0;
    garbageCountdown = GARBAGE_SECONDS;
    startTime = performance.now();
    gameOver = false;
    won = false;
    nextDef = null;
    retryBtn.classList.add('hidden');
    spawn();
    draw();
    scheduleDrop();
  };

  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const gameCodes = [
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
    ];
    if (gameCodes.includes(e.code) || ['z', 'c', 'a', 'd', 's', 'w'].includes(key)) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA' || key === 'a') move(-1, 0);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD' || key === 'd') move(1, 0);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS' || key === 's') move(0, 1);
    else if (e.code === 'KeyZ' || key === 'z') rotatePiece(-1);
    else if (
      e.code === 'KeyC' ||
      key === 'c' ||
      e.code === 'ArrowUp' ||
      e.code === 'KeyW' ||
      key === 'w'
    ) {
      rotatePiece(1);
    } else if (e.code === 'Space') hardDrop();
  };

  const bindBtn = (selector, handler) => {
    const btn = container.querySelector(selector);
    btn.addEventListener('click', () => {
      btn.blur();
      handler();
    });
  };

  window.addEventListener('keydown', onKey);
  bindBtn('#tet-left', () => move(-1, 0));
  bindBtn('#tet-right', () => move(1, 0));
  bindBtn('#tet-down', () => move(0, 1));
  bindBtn('#tet-rot-l', () => rotatePiece(-1));
  bindBtn('#tet-rot-r', () => rotatePiece(1));
  bindBtn('#tet-drop', hardDrop);
  bindBtn('#tet-retry', resetSprint);

  spawn();
  draw();
  scheduleDrop();
  garbageTimer = window.setInterval(() => {
    if (gameOver || won) return;
    garbageCountdown -= 1;
    if (garbageCountdown <= 0) {
      garbageCountdown = GARBAGE_SECONDS;
      pushGarbageRow();
    } else {
      draw();
    }
  }, 1000);

  return () => {
    window.removeEventListener('keydown', onKey);
    if (dropTimeout !== null) window.clearTimeout(dropTimeout);
    if (garbageTimer !== null) window.clearInterval(garbageTimer);
    if (winCloseTimer !== null) window.clearTimeout(winCloseTimer);
  };
}
