/**
 * ============================================================================
 * AssetLockerMinigame.js — File Extension Sorting Time-Attack
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Challenges the player to sort randomized stream assets into three folders
 *   (`Overlays`, `Emotes`, `Lore Logs`) before the countdown hits 0. Three
 *   files have corrupted meta-tags, forcing players to inspect file extensions!
 *
 * HOW IT CONNECTS:
 *   Registered in `ModalsManager.js` under ID `'asset_locker'`. Calls
 *   `onComplete()` when run as a station task or Backrooms Arcade practice.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Shallow Object Cloning (`{ ...f }`) — modifying `.tag` on a copy so
 *      the master `FILE_POOL` catalog is never corrupted for future rounds.
 *   2. HTML `data-*` Attributes (`btn.dataset.folder`) — tagging buttons with
 *      structured metadata instead of parsing button text.
 *   3. `setInterval` + Cleanup Closure — returning a function that cancels the
 *      timer if the player closes the modal early.
 * ============================================================================
 */

import { shuffle } from '../engine/RunRandomizer.js';

const FILE_POOL = [
  { name: 'snowfall_frame_v4.png', tag: '[OVERLAY]', target: 'Overlays' },
  { name: 'festive_border_gold.svg', tag: '[OVERLAY]', target: 'Overlays' },
  { name: 'cozy_chat_box_frame.png', tag: '[OVERLAY]', target: 'Overlays' },
  { name: 'holiday_cam_mask.svg', tag: '[OVERLAY]', target: 'Overlays' },
  { name: 'xmas_snow_vignette.png', tag: '[OVERLAY]', target: 'Overlays' },
  { name: 'stream_starting_soon.svg', tag: '[OVERLAY]', target: 'Overlays' },

  { name: 'kii_smug_fox.webp', tag: '[EMOTE]', target: 'Emotes' },
  { name: 'gustavo_stare_64.gif', tag: '[EMOTE]', target: 'Emotes' },
  { name: 'faac_sip_tea.webp', tag: '[EMOTE]', target: 'Emotes' },
  { name: 'seed_armor_bonk.gif', tag: '[EMOTE]', target: 'Emotes' },
  { name: 'raeka_dragon_wave.webp', tag: '[EMOTE]', target: 'Emotes' },
  { name: 'striker_slander_pog.gif', tag: '[EMOTE]', target: 'Emotes' },

  { name: 'orlando_stream_log.txt', tag: '[LORE]', target: 'Lore Logs' },
  { name: 'kasako_friend_notes.md', tag: '[LORE]', target: 'Lore Logs' },
  { name: 'timeless_helper_guide.txt', tag: '[LORE]', target: 'Lore Logs' },
  { name: 'finding_aneno_beach_ep.txt', tag: '[LORE]', target: 'Lore Logs' },
  { name: 'fox_god_mythos.md', tag: '[LORE]', target: 'Lore Logs' },
  { name: 'miya_sanctuary_index.txt', tag: '[LORE]', target: 'Lore Logs' },
  { name: 'bossman_mc_changelog.md', tag: '[LORE]', target: 'Lore Logs' },
];

export function renderAssetLockerMinigame(
  container,
  { state, audio, toast, closeModal, refreshScene, onComplete, isMobile = false }
) {
  const BASE_TIME = isMobile ? 54 : 42;
  const loop = state.loopCount || 1;
  const dealCount = Math.min(11, 7 + loop);

  const buildBatch = () => {
    // Clone each picked file (`{ ...f }`) so corrupting `.tag` never mutates `FILE_POOL`.
    const batch = shuffle(FILE_POOL)
      .slice(0, dealCount)
      .map((f) => ({ ...f }));
    const corruptIndices = shuffle(batch.map((_, i) => i)).slice(0, 3);
    for (const ci of corruptIndices) {
      batch[ci].tag = '[CORRUPT TAG — Check file extension!]';
    }
    return batch;
  };

  let files = buildBatch();
  const folderButtons = shuffle([
    { folder: 'Overlays', label: '🖼️ Overlays' },
    { folder: 'Emotes', label: '🦊 Emotes' },
    { folder: 'Lore Logs', label: '📜 Lore Logs' },
  ]);

  let idx = 0;
  let timeLeft = BASE_TIME;
  let timerId = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Sort all ${files.length} randomized files using tags or filenames!</span>
        <strong id="al-timer">Time: ${timeLeft}s</strong>
      </div>
      <div class="panel-card" style="text-align:center;padding:16px;">
        <div id="al-progress" style="color:#94a3b8;font-size:12px;">File 1 of ${files.length}</div>
        <div id="al-tag" style="color:#fbbf24;font-family:monospace;font-size:12px;"></div>
        <div id="al-filename" style="font-size:17px;font-weight:700;color:#f8fafc;margin:6px 0;"></div>
        <div style="display:flex;justify-content:center;gap:10px;margin-top:8px;">
          ${folderButtons
            .map(
              (b) =>
                `<button type="button" class="btn-secondary al-folder" data-folder="${b.folder}">${b.label}</button>`
            )
            .join('')}
        </div>
      </div>
      <div id="al-status" style="color:#94a3b8;text-align:center;">Match each file to its folder.</div>
    </div>
  `;

  const timerEl = container.querySelector('#al-timer');
  const progEl = container.querySelector('#al-progress');
  const tagEl = container.querySelector('#al-tag');
  const fileEl = container.querySelector('#al-filename');
  const statusEl = container.querySelector('#al-status');

  const updateTimerText = () => {
    timerEl.textContent = `Time: ${timeLeft}s`;
    timerEl.style.color = timeLeft <= 10 ? '#fda4af' : '';
  };

  const showCurrent = () => {
    const f = files[idx];
    progEl.textContent = `File ${idx + 1} of ${files.length}`;
    tagEl.textContent = `FAAC Meta-Tag: ${f.tag}`;
    fileEl.textContent = f.name;
  };

  container.querySelectorAll('.al-folder').forEach((btn) => {
    btn.addEventListener('click', () => {
      const chosen = btn.dataset.folder;
      if (chosen === files[idx].target) {
        audio.playPickup();
        idx += 1;
        if (idx >= files.length) {
          if (timerId !== null) {
            window.clearInterval(timerId);
            timerId = null;
          }
          audio.playSuccess();
          if (onComplete) {
            onComplete();
          } else {
            state.setFlag('assetLockerSorted', true);
            state.addItem('mod_badge');
            state.addItem('glitch_dust');
            state.learnRecipe('recipe_fake_admin');
            state.addStardust(20);
            toast('Asset Locker restored! +Mod Badge Fragment, +Glitch Dust, +20 Stardust');
            refreshScene();
          }
          closeModal();
          return;
        }
        statusEl.textContent = 'Clean sort! Next file...';
        statusEl.style.color = '#34d399';
        showCurrent();
      } else {
        audio.playLegLost();
        timeLeft = Math.max(1, timeLeft - 2);
        updateTimerText();
        statusEl.textContent =
          'Wrong folder (-2s)! Check the extension (.png/.svg/.webp/.gif/.txt/.md).';
        statusEl.style.color = '#fda4af';
      }
    });
  });

  timerId = window.setInterval(() => {
    timeLeft -= 1;
    if (timeLeft <= 0) {
      timeLeft = BASE_TIME;
      idx = 0;
      files = buildBatch();
      audio.playLegLost();
      statusEl.textContent = 'Locker cache timed out—dealing a new batch!';
      statusEl.style.color = '#fda4af';
      showCurrent();
    }
    updateTimerText();
  }, 1000);

  showCurrent();

  return () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };
}
