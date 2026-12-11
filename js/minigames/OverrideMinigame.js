/**
 * ============================================================================
 * OverrideMinigame.js — Run 3 Server Override Console & Security Keypads
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Provides two puzzle interfaces:
 *     1. `renderServerOverride` — The 3-phase climax console in `#mod-sanctuary`
 *        (waveform alignment + signer handshake + USB/token injection).
 *     2. `renderKeypadModal` — The passcode keypads for the Lobby Trapdoor
 *        and Henry's Office Hatch, including Loop 1 Sequence Break detection!
 *
 * HOW IT CONNECTS:
 *   Registered in `ModalsManager.js` (`'server_override'` and `openKeypad`).
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. `Set` Exact Subset Matching (`activeSigners.every(k => requiredSet.has(k))`).
 *   2. `Array.every()` — checking that every item in an array passes a rule.
 *   3. Input Normalization (`.trim().toUpperCase()`) so extra spaces or
 *      lowercase letters don't frustrate players typing passcodes.
 *   4. Config-Driven UI (`configs[keypadId]`) — reusing one keypad modal for
 *      multiple doors by swapping a small config object.
 * ============================================================================
 */

export function renderServerOverride(
  container,
  { state, audio, toast, closeModal, refreshScene, onComplete }
) {
  const cfg = state.run?.layout?.overrideConfig || {
    targets: [72, 48, 86],
    requiredSigners: ['Timeless', 'bossman', 'Miya'],
    candidateSigners: ['Timeless', 'bossman', 'Miya', 'Raeka', 'Orlando'],
  };
  const targets = cfg.targets;
  const requiredSet = new Set(cfg.requiredSigners);
  const sliders = [50, 50, 50];
  const nodes = {};
  cfg.candidateSigners.forEach((name) => {
    nodes[name] = false;
  });

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="panel-card">
        <strong>Phase 1 — Signal Triangulation</strong>
        <span style="color:#94a3b8;">Align all 3 channel phases within ±2° (#general: ${targets[0]}°, #voice-lounge: ${targets[1]}°, #mod-sanctuary: ${targets[2]}°).</span>
        <label>#general (<span id="ov-v0">50</span>°): <input id="ov-s0" type="range" min="0" max="100" value="50" style="width:100%" /></label>
        <label>#voice-lounge (<span id="ov-v1">50</span>°): <input id="ov-s1" type="range" min="0" max="100" value="50" style="width:100%" /></label>
        <label>#mod-sanctuary (<span id="ov-v2">50</span>°): <input id="ov-s2" type="range" min="0" max="100" value="50" style="width:100%" /></label>
      </div>

      <div class="panel-card">
        <strong>Phase 2 — Decentralized Node Handshake</strong>
        <span style="color:#94a3b8;">Authorize ONLY the 3 active community signers for this run: <strong>${cfg.requiredSigners.join(', ')}</strong></span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${cfg.candidateSigners
            .map(
              (name) =>
                `<button type="button" class="btn-secondary ov-node" data-node="${name}">Auth: ${name}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="panel-card">
        <strong>Phase 3 — Core Memory Injection</strong>
        <span style="color:#94a3b8;">Requires Master Override USB Key (${state.hasItem('master_override_usb') ? '✅ Mounted' : '❌ Missing'}) &amp; valid FAAC Legacy Token.</span>
        <input id="ov-code" class="keypad-input" placeholder="Enter FAAC Legacy Token..." />
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span id="ov-status" style="color:#94a3b8;">Complete all 3 phases and execute injection.</span>
        <button id="ov-execute" type="button" class="btn-primary">Execute Override</button>
      </div>
    </div>
  `;

  [0, 1, 2].forEach((i) => {
    const s = container.querySelector(`#ov-s${i}`);
    const v = container.querySelector(`#ov-v${i}`);
    s.addEventListener('input', () => {
      sliders[i] = Number(s.value);
      v.textContent = String(sliders[i]);
    });
  });

  container.querySelectorAll('.ov-node').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.node;
      nodes[k] = !nodes[k];
      audio.playClick();
      btn.style.borderColor = nodes[k] ? '#34d399' : '';
      btn.style.color = nodes[k] ? '#34d399' : '';
      btn.textContent = `${nodes[k] ? '✅ ' : ''}Auth: ${k}`;
    });
  });

  const codeInput = container.querySelector('#ov-code');
  const statusEl = container.querySelector('#ov-status');

  const executeOverride = () => {
    const p1 = sliders.every((val, i) => Math.abs(val - targets[i]) <= 2);
    const activeSigners = Object.keys(nodes).filter((k) => nodes[k]);
    const p2 =
      activeSigners.length === requiredSet.size &&
      activeSigners.every((k) => requiredSet.has(k));
    const code = codeInput.value.trim().toUpperCase();
    const p3 = state.hasItem('master_override_usb') && code === 'FAAC-1997-ORIG';

    if (!p1) {
      audio.playLegLost();
      statusEl.textContent = `Phase 1 failed (-1 Leg 🦵): Align waveforms within ±2° of ${targets[0]}°, ${targets[1]}°, ${targets[2]}°.`;
      statusEl.style.color = '#fda4af';
      if (state.loseLeg()) closeModal();
      return;
    }
    if (!p2) {
      audio.playLegLost();
      statusEl.textContent = `Phase 2 failed (-1 Leg 🦵): Enable ONLY ${cfg.requiredSigners.join(', ')}.`;
      statusEl.style.color = '#fda4af';
      if (state.loseLeg()) closeModal();
      return;
    }
    if (!p3) {
      audio.playLegLost();
      statusEl.textContent =
        'Phase 3 failed (-1 Leg 🦵): Mount Master Override USB Key and enter the valid FAAC Legacy Token.';
      statusEl.style.color = '#fda4af';
      if (state.loseLeg()) closeModal();
      return;
    }

    audio.playSuccess();
    if (onComplete) {
      onComplete();
    } else {
      state.setFlag('serverOverrideComplete', true);
      toast('CORE OVERRIDE COMPLETE! Confront Henry in #admin-tower!');
      refreshScene();
    }
    closeModal();
  };

  container.querySelector('#ov-execute').addEventListener('click', executeOverride);
  codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') executeOverride();
  });
}

export function renderKeypadModal(
  keypadId,
  container,
  { state, audio, dialogue, loadScene, toast, closeModal }
) {
  const configs = {
    lobby_trapdoor: {
      title: 'Sealed Maintenance Hatch',
      expected: 'LOBBY-TILE-07',
      placeholder: 'Enter authorization code...',
      onUnlock: (isSequenceBreak) => {
        state.setFlag('trapdoorUnlocked', true);
        state.learnCode('LOBBY-TILE-07');
        if (isSequenceBreak) {
          dialogue.showFirefoxGlitch(
            'Whoa, whoa, hold on! You just typed the Lobby Trapdoor code without finding Seed’s logbook in this run! Nice sequence break, player.'
          );
        }
        toast('Lobby Trapdoor unlocked!');
        closeModal();
        loadScene('trapdoor_tunnel');
      },
    },
    henry_office: {
      title: "Henry's Private Office Hatch",
      expected: 'FROST-ADMIN-1234',
      placeholder: 'Enter administrator passcode...',
      onUnlock: (isSequenceBreak) => {
        state.setFlag('officeHatchUnlocked', true);
        state.setFlag('usedTrapdoorShortcut', true);
        state.learnCode('FROST-ADMIN-1234');
        if (isSequenceBreak) {
          dialogue.showFirefoxGlitch(
            'Whoa, whoa, hold on! You just typed Henry’s private server pass into the hatch... without unlocking Seed’s logbook in this timeline yet! Let’s break this script wide open.'
          );
        }
        toast('Shortcut to #admin-tower opened!');
        closeModal();
        loadScene('admin_tower');
      },
    },
  };

  const cfg = configs[keypadId];
  if (!cfg) return;

  const known = state.hasKnownCode(cfg.expected);

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="panel-card">
        <strong>${cfg.title}</strong>
        <span style="color:#94a3b8;">
          ${known ? 'Check !codes in #kiichu-bot for recorded codes.' : 'Enter the exact authorization string.'}
        </span>
        <input id="kp-input" class="keypad-input" placeholder="${cfg.placeholder}" />
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span id="kp-msg" style="color:#94a3b8;">Awaiting input...</span>
        <button id="kp-submit" type="button" class="btn-primary">Submit Code</button>
      </div>
    </div>
  `;

  const inputEl = container.querySelector('#kp-input');
  const msgEl = container.querySelector('#kp-msg');

  const submit = () => {
    const val = inputEl.value.trim().toUpperCase();
    const accepted =
      val === cfg.expected || (keypadId === 'henry_office' && val === '1234');
    if (accepted) {
      audio.playSuccess();
      const isSequenceBreak = state.loopCount === 1 && !known;
      cfg.onUnlock(isSequenceBreak);
    } else {
      audio.playLegLost();
      msgEl.textContent = 'INVALID PASSCODE! Security strike (-1 Leg 🦵)!';
      msgEl.style.color = '#fda4af';
      if (state.loseLeg()) closeModal();
    }
  };

  container.querySelector('#kp-submit').addEventListener('click', submit);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit();
  });
  inputEl.focus();
}
