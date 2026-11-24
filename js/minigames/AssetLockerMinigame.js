/**
 * Asset Locker Sorting: time-attack categorizing of corrupt holiday files
 * into Overlays, Emotes, or Lore Logs using FAAC meta-tags.
 */
export function renderAssetLockerMinigame(container, { state, audio, toast, closeModal, refreshScene }) {
  const files = [
    { name: 'snowfall_frame_v4.png', tag: '[OVERLAY]', target: 'Overlays' },
    { name: 'kii_smug_fox.webp', tag: '[EMOTE]', target: 'Emotes' },
    { name: 'orlando_stream_log.txt', tag: '[LORE]', target: 'Lore Logs' },
    { name: 'festive_border_gold.svg', tag: '[OVERLAY]', target: 'Overlays' },
    { name: 'gustavo_stare_64.gif', tag: '[EMOTE]', target: 'Emotes' },
    { name: 'kasako_friend_notes.md', tag: '[LORE]', target: 'Lore Logs' },
  ];

  let idx = 0;
  let timeLeft = 35;
  let timerId = null;

  container.innerHTML = `
    <div class="minigame-wrap">
      <div class="minigame-bar">
        <span>Sort all ${files.length} files using FAAC's meta-tags!</span>
        <strong id="al-timer">Time: 35s</strong>
      </div>
      <div class="panel-card" style="text-align:center;padding:16px;">
        <div id="al-progress" style="color:#94a3b8;font-size:12px;">File 1 of ${files.length}</div>
        <div id="al-tag" style="color:#fbbf24;font-family:monospace;font-size:12px;"></div>
        <div id="al-filename" style="font-size:17px;font-weight:700;color:#f8fafc;margin:6px 0;"></div>
        <div style="display:flex;justify-content:center;gap:10px;margin-top:8px;">
          <button type="button" class="btn-secondary al-folder" data-folder="Overlays">🖼️ Overlays</button>
          <button type="button" class="btn-secondary al-folder" data-folder="Emotes">🦊 Emotes</button>
          <button type="button" class="btn-secondary al-folder" data-folder="Lore Logs">📜 Lore Logs</button>
        </div>
      </div>
      <div id="al-status" style="color:#94a3b8;text-align:center;">Match each file's tag to its folder.</div>
    </div>
  `;

  const timerEl = container.querySelector('#al-timer');
  const progEl = container.querySelector('#al-progress');
  const tagEl = container.querySelector('#al-tag');
  const fileEl = container.querySelector('#al-filename');
  const statusEl = container.querySelector('#al-status');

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
          if (timerId !== null) window.clearInterval(timerId);
          audio.playSuccess();
          state.setFlag('assetLockerSorted', true);
          state.addItem('mod_badge');
          state.addItem('glitch_dust');
          state.addStardust(20);
          toast('Asset Locker restored! +Mod Badge Fragment, +Glitch Dust, +20 Stardust');
          refreshScene();
          closeModal();
          return;
        }
        statusEl.textContent = 'Clean sort! Next file...';
        statusEl.style.color = '#34d399';
        showCurrent();
      } else {
        audio.playLegLost();
        statusEl.textContent = 'Wrong folder! Check the FAAC meta-tag.';
        statusEl.style.color = '#fda4af';
      }
    });
  });

  timerId = window.setInterval(() => {
    timeLeft -= 1;
    timerEl.textContent = `Time: ${timeLeft}s`;
    if (timeLeft <= 0) {
      timeLeft = 35;
      idx = 0;
      audio.playLegLost();
      statusEl.textContent = 'Locker cache timed out—restarting batch!';
      statusEl.style.color = '#fda4af';
      showCurrent();
    }
  }, 1000);

  showCurrent();

  return () => {
    if (timerId !== null) window.clearInterval(timerId);
  };
}
