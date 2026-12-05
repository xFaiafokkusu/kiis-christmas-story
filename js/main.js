import { DIALOGUES } from './data/dialogues.js';
import { ITEMS } from './data/items.js';
import { INITIAL_SCENE, SCENES } from './data/scenes.js';
import { AudioManager } from './engine/AudioManager.js';
import { DialogueManager } from './engine/DialogueManager.js';
import { GameState } from './engine/GameState.js';
import { SceneManager } from './engine/SceneManager.js';
import { ModalsManager } from './ui/ModalsManager.js';

const els = {
  sceneTitle: document.getElementById('scene-title'),
  loopBadge: document.getElementById('loop-badge'),
  legsDisplay: document.getElementById('legs-display'),
  channelList: document.getElementById('channel-list'),
  btnOpenKiichuBot: document.getElementById('btn-open-kiichubot'),
  btnInspectMode: document.getElementById('btn-inspect-mode'),
  btnHints: document.getElementById('btn-hints'),
  btnAudio: document.getElementById('btn-audio'),
  btnFaacNavi: document.getElementById('btn-faac-navi'),
  sceneViewport: document.getElementById('scene-viewport'),
  sceneBackdrop: document.getElementById('scene-backdrop'),
  sceneCanvas: document.getElementById('scene-canvas'),
  hotspotsLayer: document.getElementById('hotspots-layer'),
  faacBox: document.getElementById('faac-tooltip'),
  faacTitle: document.getElementById('faac-tooltip-title'),
  faacText: document.getElementById('faac-tooltip-text'),
  faacClose: document.getElementById('faac-tooltip-close'),
  firefoxBox: document.getElementById('firefox-popup'),
  firefoxText: document.getElementById('firefox-popup-text'),
  firefoxClose: document.getElementById('firefox-popup-close'),
  toastContainer: document.getElementById('toast-container'),
  dialogueBox: document.getElementById('dialogue-box'),
  dialogueSpeaker: document.getElementById('dialogue-speaker'),
  dialoguePortrait: document.getElementById('dialogue-portrait'),
  dialogueText: document.getElementById('dialogue-text'),
  dialogueContinue: document.getElementById('dialogue-continue'),
  dialogueChoices: document.getElementById('dialogue-choices'),
  inventorySlots: document.getElementById('inventory-slots'),
  cosmeticBadge: document.getElementById('cosmetic-badge'),
  selectedItemHint: document.getElementById('selected-item-hint'),
  modalBackdrop: document.getElementById('modal-backdrop'),
  modalTitle: document.getElementById('modal-title'),
  modalBody: document.getElementById('modal-body'),
  modalClose: document.getElementById('modal-close'),
  disclaimerOverlay: document.getElementById('disclaimer-overlay'),
  btnDisclaimerPlay: document.getElementById('btn-disclaimer-play'),
};

const audio = new AudioManager();

let sceneManager = null;
let dialogueManager = null;
let modalsManager = null;

const VC1_RAID_MEMBERS = [
  { name: 'Alter/Turlod', color: '#475569', muted: true },
  { name: 'Labidabidabi 1', color: '#6366f1', speaking: true },
  { name: 'Labidabidabi 2', color: '#f97316', speaking: true },
  { name: 'Labidabidabi 3', color: '#38bdf8', speaking: true },
  { name: 'Labidabidabi 4', color: '#92400e', speaking: true },
  { name: 'Labidabidabi 5', color: '#1e293b', speaking: true },
  { name: 'Labidabidabi 6', color: '#facc15', speaking: true },
  { name: 'Labidabidabi 7', color: '#a855f7', speaking: true },
  { name: 'Svobodovskiy', color: '#64748b', muted: true },
  { name: 'Tsumiki', color: '#c084fc', speaking: true },
];

let vc1ShownCount = 0;
let vc1Animating = false;
let vc1CascadeTimers = [];
let vc1AutoTimer = null;

function clearVc1Timers() {
  while (vc1CascadeTimers.length > 0) {
    window.clearTimeout(vc1CascadeTimers.pop());
  }
  vc1Animating = false;
  vc1ShownCount = 0;
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'game-toast';
  toast.textContent = message;
  els.toastContainer.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 3200);
}

const state = new GameState({
  initialScene: INITIAL_SCENE,
  onChange: () => {
    renderHud();
    renderInventory();
    renderChannels();
  },
  onTimeoutBan: () => {
    modalsManager?.openTimeoutBan();
  },
  onHardWipe: () => {
    clearVc1Timers();
    audio.stopBackroomsLoop();
    dialogueManager?.close();
    dialogueManager?.hideFaacInspect();
    dialogueManager?.hideFirefoxGlitch();
    sceneManager?.loadScene(INITIAL_SCENE);
    scheduleVc1RaidCheck();
  },
});

function triggerVc1RaidEvent() {
  if (state.getFlag('vc1RaidActive') && !vc1Animating && vc1ShownCount >= VC1_RAID_MEMBERS.length) {
    return;
  }
  clearVc1Timers();
  vc1Animating = true;
  vc1ShownCount = 0;
  state.setFlag('vc1RaidActive', true);
  showToast('🔊 VC1: Alter/Turlod & the Labidabidabis are joining VC!');

  VC1_RAID_MEMBERS.forEach((_, idx) => {
    const t = window.setTimeout(() => {
      vc1ShownCount = idx + 1;
      audio.playVcJoin();
      if (idx === 7) {
        showToast('🔊 VC1: Labidabidabi 1–7 flooded the voice channel!');
      }
      if (idx === VC1_RAID_MEMBERS.length - 1) {
        vc1Animating = false;
      }
      renderChannels();
    }, 340 * (idx + 1));
    vc1CascadeTimers.push(t);
  });
}

function scheduleVc1RaidCheck() {
  if (vc1AutoTimer !== null) {
    window.clearTimeout(vc1AutoTimer);
    vc1AutoTimer = null;
  }
  const delayMs = 32000 + Math.random() * 38000;
  vc1AutoTimer = window.setTimeout(() => {
    if (state.getFlag('vc1RaidActive')) return;
    const disclaimerVisible = !els.disclaimerOverlay.classList.contains('hidden');
    if (state.getFlag('hubPowerRestored') && !disclaimerVisible) {
      const chance = state.currentScene === 'voice_lounge' ? 0.85 : 0.45;
      if (Math.random() < chance) {
        triggerVc1RaidEvent();
        return;
      }
    }
    scheduleVc1RaidCheck();
  }, delayMs);
}

function renderHud() {
  const isMetaRevealed = state.loopCount > 1 || state.meta.endingsUnlocked.length > 0;
  els.loopBadge.classList.toggle('hidden', !isMetaRevealed);
  els.loopBadge.textContent = `Loop ${state.loopCount}`;
  els.legsDisplay.textContent = `🦵 ${state.legs}/3`;
  els.legsDisplay.classList.toggle('danger', state.legs <= 1);
  els.legsDisplay.title =
    state.legs <= 1
      ? 'WARNING: 1 Leg left! Lose all 3 legs and your entire save deletes!'
      : 'Moderation Strikes (0/3 deletes save!)';
}

function renderInventory() {
  els.inventorySlots.innerHTML = '';

  if (state.inventory.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'inventory-empty';
    empty.textContent = 'Empty';
    els.inventorySlots.appendChild(empty);
  } else {
    for (const itemId of state.inventory) {
      const item = ITEMS[itemId];
      if (!item) continue;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'inventory-slot';
      if (state.selectedItem === itemId) {
        btn.classList.add('selected');
      }
      btn.setAttribute('aria-pressed', String(state.selectedItem === itemId));
      btn.title = item.description;
      btn.textContent = `${item.icon} ${item.name}`;

      btn.addEventListener('click', () => {
        if (dialogueManager.isOpen) return;
        audio.playClick();
        state.selectItem(itemId);
      });

      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        dialogueManager.showFaacInspect(item.name, `FAAC: "${item.description}"`, `item:${item.id}`);
      });

      els.inventorySlots.appendChild(btn);
    }
  }

  if (state.equippedCosmetic === 'maid_outfit') {
    els.cosmeticBadge.classList.remove('hidden');
  } else {
    els.cosmeticBadge.classList.add('hidden');
  }

  if (state.selectedItem && ITEMS[state.selectedItem]) {
    els.selectedItemHint.textContent = `Using: ${ITEMS[state.selectedItem].name} — click a hotspot!`;
  } else if (sceneManager?.inspectMode) {
    els.selectedItemHint.textContent = 'Inspect Mode ON — click anything for FAAC lore!';
  } else {
    els.selectedItemHint.textContent = 'Left-click: Interact | Right-click: FAAC Inspect';
  }
}

function renderChannels() {
  els.channelList.innerHTML = '';
  const visited = new Set(state.run.visitedScenes || [INITIAL_SCENE]);
  for (const scene of Object.values(SCENES)) {
    const unlocked = typeof scene.isUnlocked === 'function' ? scene.isUnlocked(state) : true;
    if ((scene.id === 'trapdoor_tunnel' || scene.id === 'backrooms') && !unlocked) {
      continue;
    }
    const discovered =
      visited.has(scene.id) ||
      scene.id === INITIAL_SCENE ||
      ((scene.id === 'admin_tower' || scene.id === 'mod_sanctuary') && unlocked);
    const accessible = unlocked && discovered;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'channel-item';
    if (state.currentScene === scene.id) {
      btn.classList.add('active');
    }
    btn.disabled = !accessible;
    const label = unlocked && !discovered ? '#??? (Explore room exits)' : scene.channelName;
    const statusIcon = !unlocked ? '🔒' : !discovered ? '🧭' : state.currentScene === scene.id ? '●' : '';
    btn.innerHTML = `<span>${label}</span><span>${statusIcon}</span>`;
    btn.addEventListener('click', () => {
      if (!accessible || dialogueManager.isOpen) return;
      audio.playClick();
      sceneManager.loadScene(scene.id);
    });
    els.channelList.appendChild(btn);
  }

  const divider = document.createElement('div');
  divider.className = 'channel-divider';
  divider.textContent = 'TOOLS & BOTS';
  els.channelList.appendChild(divider);

  const craftBtn = document.createElement('button');
  craftBtn.type = 'button';
  craftBtn.className = 'channel-item utility-channel';
  craftBtn.innerHTML = '<span>#crafting-bench</span><span>🛠️</span>';
  craftBtn.title = 'Combine items into gadgets, gifts, and passes';
  craftBtn.addEventListener('click', () => {
    if (dialogueManager.isOpen) return;
    audio.playClick();
    modalsManager.openCrafting();
  });
  els.channelList.appendChild(craftBtn);

  const botBtn = document.createElement('button');
  botBtn.type = 'button';
  botBtn.className = 'channel-item utility-channel';
  botBtn.innerHTML = '<span>#kiichu-bot</span><span>🤖</span>';
  botBtn.title = 'Run !profile, !tasks, !stardust, !pull, and !cheats';
  botBtn.addEventListener('click', () => {
    if (dialogueManager.isOpen) return;
    audio.playClick();
    modalsManager.openKiichuBot();
  });
  els.channelList.appendChild(botBtn);

  if (state.getFlag('hubPowerRestored')) {
    const vcDivider = document.createElement('div');
    vcDivider.className = 'channel-divider';
    vcDivider.textContent = 'VOICE CHANNELS';
    els.channelList.appendChild(vcDivider);

    const vcBtn = document.createElement('button');
    vcBtn.type = 'button';
    vcBtn.className = 'channel-item vc-channel-btn';
    const raidActive = Boolean(state.getFlag('vc1RaidActive'));
    vcBtn.innerHTML = `<span>🔊🔒 VC1</span><span>${raidActive ? 'LIVE' : 'Join'}</span>`;
    vcBtn.title = raidActive
      ? 'Inspect the Labidabidabi VC1 chaos!'
      : 'Peek at VC1 voice channel';
    vcBtn.addEventListener('click', () => {
      if (dialogueManager.isOpen) return;
      audio.playClick();
      if (!state.getFlag('vc1RaidActive')) {
        triggerVc1RaidEvent();
      } else {
        dialogueManager.start('vc1_labidabidabi_event');
      }
    });
    els.channelList.appendChild(vcBtn);

    if (raidActive) {
      const list = document.createElement('div');
      list.className = 'vc-member-list';
      const visibleCount = vc1Animating ? vc1ShownCount : VC1_RAID_MEMBERS.length;
      const members = VC1_RAID_MEMBERS.slice(0, visibleCount);
      if (state.getFlag('vc1JoinedAs8')) {
        members.push({ name: 'Labidabidabi 8 (You)', color: '#e85a77', speaking: true });
      }
      for (const m of members) {
        const row = document.createElement('div');
        row.className = 'vc-member-row';
        row.innerHTML = `
          <span class="vc-avatar-dot ${m.speaking ? 'speaking' : ''}" style="background:${m.color};"></span>
          <span class="vc-member-name">${m.name}</span>
          ${m.muted ? '<span class="vc-muted-icon" title="Server/Self Muted">🔇</span>' : ''}
        `;
        list.appendChild(row);
      }
      els.channelList.appendChild(list);
    }
  }
}

dialogueManager = new DialogueManager({
  state,
  audio,
  dialogues: DIALOGUES,
  items: ITEMS,
  elements: {
    box: els.dialogueBox,
    speaker: els.dialogueSpeaker,
    portrait: els.dialoguePortrait,
    text: els.dialogueText,
    continueHint: els.dialogueContinue,
    choices: els.dialogueChoices,
    faacBox: els.faacBox,
    faacTitle: els.faacTitle,
    faacText: els.faacText,
    faacClose: els.faacClose,
    firefoxBox: els.firefoxBox,
    firefoxText: els.firefoxText,
    firefoxClose: els.firefoxClose,
  },
  onGotoScene: (sceneId) => sceneManager.loadScene(sceneId),
  onOpenMinigame: (id) => modalsManager.openMinigame(id),
  onOpenShop: (id) => modalsManager.openShop(id),
  onOpenKeypad: (id) => modalsManager.openKeypad(id),
  onTriggerEnding: (id) => modalsManager.openEnding(id),
  onRefreshScene: () => sceneManager.renderHotspots(),
  onToast: showToast,
});

sceneManager = new SceneManager({
  state,
  audio,
  scenes: SCENES,
  items: ITEMS,
  dialogue: dialogueManager,
  elements: {
    title: els.sceneTitle,
    viewport: els.sceneViewport,
    backdrop: els.sceneBackdrop,
    canvas: els.sceneCanvas,
    hotspotsLayer: els.hotspotsLayer,
  },
  onTriggerEnding: (id) => modalsManager.openEnding(id),
  onOpenImage: (opts) => modalsManager.openImageModal(opts),
});

modalsManager = new ModalsManager({
  state,
  audio,
  dialogue: dialogueManager,
  elements: {
    backdrop: els.modalBackdrop,
    title: els.modalTitle,
    body: els.modalBody,
    closeBtn: els.modalClose,
  },
  loadScene: (id) => sceneManager.loadScene(id),
  refreshScene: () => sceneManager.renderHotspots(),
  toast: showToast,
});

function getNaviHintText() {
  if (!state.getFlag('hubPowerRestored')) {
    return 'Hey! Listen! Search #general racks/crates for Festive Fairy Lights + Broken Server Cable, then open #crafting-bench in the left ribbon!';
  }
  const tp = state.getTaskProgress();
  if (!state.getFlag('routeTasksComplete')) {
    return `Watch out! You have ${tp.done}/${tp.total} ${tp.routeTitle} tasks cleared. Check !tasks in #kiichu-bot or toggle Hints!`;
  }
  if (!state.getFlag('elevatorUnlocked') && !state.getFlag('officeHatchUnlocked')) {
    return 'Hey! Look! Visit Striker & Orlando in #voice-lounge or craft an Admin Pass—just don’t test the Admin Elevator empty-handed or you’ll lose a Leg!';
  }
  return 'Listen! Head up to #admin-tower or check !profile in #kiichu-bot to track 100% completion (and show Firefox any crafted items for a roast)!';
}

// Ribbon & HUD Button Listeners
els.btnOpenKiichuBot.addEventListener('click', () => {
  if (dialogueManager.isOpen) return;
  audio.playClick();
  modalsManager.openKiichuBot();
});

els.btnFaacNavi.addEventListener('click', () => {
  if (dialogueManager.isOpen) return;
  dialogueManager.showFaacInspect('Navi-FAAC Hint', getNaviHintText());
});

els.btnInspectMode.addEventListener('click', () => {
  audio.playClick();
  const next = !sceneManager.inspectMode;
  sceneManager.setInspectMode(next);
  els.btnInspectMode.setAttribute('aria-pressed', String(next));
  renderInventory();
});

els.btnHints.addEventListener('click', () => {
  audio.playClick();
  const active = els.hotspotsLayer.classList.toggle('hints-active');
  els.btnHints.setAttribute('aria-pressed', String(active));
});

els.btnAudio.addEventListener('click', () => {
  const muted = audio.toggleMute();
  state.meta.muted = muted;
  state.save();
  els.btnAudio.setAttribute('aria-pressed', String(!muted));
  els.btnAudio.textContent = muted ? '🔇' : '🔊';
});

// Keyboard shortcuts
window.addEventListener('keydown', (event) => {
  if (!els.disclaimerOverlay.classList.contains('hidden')) {
    return;
  }

  if (!els.modalBackdrop.classList.contains('hidden')) {
    if (event.key === 'Escape' && !modalsManager.locked) {
      modalsManager.close();
    }
    return;
  }

  if (dialogueManager.isOpen) {
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      dialogueManager.handleBoxAdvance();
      return;
    }
    const digit = Number.parseInt(event.key, 10);
    if (digit >= 1 && digit <= 9) {
      dialogueManager.handleChoiceShortcut(digit - 1);
    }
    return;
  }

  if (event.key === 'Escape') {
    state.clearSelection();
    if (sceneManager.inspectMode) {
      sceneManager.setInspectMode(false);
      els.btnInspectMode.setAttribute('aria-pressed', 'false');
      renderInventory();
    }
  }
});

// Prevent browser context menu inside the game viewport for clean right-click FAAC inspection
els.sceneViewport.addEventListener('contextmenu', (e) => e.preventDefault());

// Boot game
state.load();
audio.setMuted(Boolean(state.meta.muted));
els.btnAudio.setAttribute('aria-pressed', String(!state.meta.muted));
els.btnAudio.textContent = state.meta.muted ? '🔇' : '🔊';

const startScene = SCENES[state.currentScene] ? state.currentScene : INITIAL_SCENE;
sceneManager.loadScene(startScene);
renderHud();
renderInventory();
renderChannels();

if (els.btnDisclaimerPlay) {
  els.btnDisclaimerPlay.addEventListener('click', () => {
    audio.playClick();
    els.disclaimerOverlay.classList.add('hidden');
    if (!state.getFlag('introSeen')) {
      state.setFlag('introSeen', true);
      dialogueManager.start('kiichan_intro');
    }
  });
  els.btnDisclaimerPlay.focus();
}

scheduleVc1RaidCheck();

state.notifyParent('kiis-game:ready', { scene: startScene });
