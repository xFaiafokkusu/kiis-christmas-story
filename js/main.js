import { DIALOGUES } from './data/dialogues.js';
import { ITEMS } from './data/items.js';
import { INITIAL_SCENE, SCENES } from './data/scenes.js';
import { AudioManager } from './engine/AudioManager.js';
import { initDeviceDetection, isMobileDevice } from './engine/DeviceDetect.js';
import { DialogueManager } from './engine/DialogueManager.js';
import { GameState } from './engine/GameState.js';
import { SceneManager } from './engine/SceneManager.js';
import { ModalsManager } from './ui/ModalsManager.js';

const els = {
  sceneTitle: document.getElementById('scene-title'),
  leftRibbon: document.getElementById('left-ribbon'),
  ribbonBackdrop: document.getElementById('ribbon-backdrop'),
  btnMobileMenu: document.getElementById('btn-mobile-menu'),
  btnRibbonClose: document.getElementById('btn-ribbon-close'),
  loopBadge: document.getElementById('loop-badge'),
  legsDisplay: document.getElementById('legs-display'),
  channelList: document.getElementById('channel-list'),
  vcDock: document.getElementById('vc-dock'),
  vcDockStatus: document.getElementById('vc-dock-status'),
  vcDockSong: document.getElementById('vc-dock-song'),
  vcDockAvatar: document.getElementById('vc-dock-avatar'),
  btnVcMute: document.getElementById('btn-vc-mute'),
  btnVcDeafen: document.getElementById('btn-vc-deafen'),
  btnVcLeave: document.getElementById('btn-vc-leave'),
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

const VC1_KIICHAN = {
  name: 'Kiichan',
  color: '#e85a77',
  note: 'C6',
  freq: 1046.5,
  isPlayer: true,
};

const VC1_LABIDABIDABIS = [
  { name: 'Labidabidabi 1', color: '#6366f1', note: 'G4', freq: 392.0 },
  { name: 'Labidabidabi 2', color: '#f97316', note: 'A4', freq: 440.0 },
  { name: 'Labidabidabi 3', color: '#38bdf8', note: 'B4', freq: 493.88 },
  { name: 'Labidabidabi 4', color: '#92400e', note: 'C5', freq: 523.25 },
  { name: 'Labidabidabi 5', color: '#334155', note: 'D5', freq: 587.33 },
  { name: 'Labidabidabi 6', color: '#facc15', note: 'E5', freq: 659.25 },
  { name: 'Labidabidabi 7', color: '#a855f7', note: 'F5', freq: 698.46 },
  { name: 'Labidabidabi 8', color: '#10b981', note: 'G5', freq: 783.99 },
];

// Multi-carol Christmas playlist using Labidabidabi 1–8 (notes 0..7 = G4..G5)
const VC1_CHRISTMAS_SONGS = [
  {
    title: 'We Wish You a Merry Christmas',
    beatMs: 330,
    steps: [
      { notes: [0], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [3], beats: 0.5 },
      { notes: [4], beats: 0.5 },
      { notes: [3], beats: 0.5 },
      { notes: [2], beats: 0.5 },
      { notes: [1], beats: 1 },
      { notes: [1], beats: 1 },
      { notes: [1], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 0.5 },
      { notes: [4], beats: 0.5 },
      { notes: [3], beats: 0.5 },
      { notes: [2], beats: 1 },
      { notes: [0], beats: 1 },
      { notes: [0], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 0.5 },
      { notes: [6], beats: 0.5 },
      { notes: [5], beats: 0.5 },
      { notes: [4], beats: 0.5 },
      { notes: [3], beats: 1 },
      { notes: [1], beats: 1 },
      { notes: [0], beats: 0.5 },
      { notes: [0], beats: 0.5 },
      { notes: [1], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [2], beats: 1 },
      { notes: [3], beats: 2 },
      // Good tidings we bring to you and your kin...
      { notes: [0], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [2], beats: 2 },
      { notes: [2], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [2], beats: 1 },
      { notes: [1], beats: 1 },
      { notes: [0], beats: 2 },
      { notes: [4], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [0], beats: 1 },
      { notes: [0], beats: 0.5 },
      { notes: [0], beats: 0.5 },
      { notes: [1], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [2], beats: 1 },
      { notes: [3, 5, 7], beats: 2.4 },
    ],
  },
  {
    title: 'Jingle Bells',
    beatMs: 280,
    steps: [
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 2 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 2 },
      { notes: [5], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [3], beats: 1.5 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 3.5 },
      { notes: [6], beats: 1 },
      { notes: [6], beats: 1 },
      { notes: [6], beats: 1.5 },
      { notes: [6], beats: 0.5 },
      { notes: [6], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 0.5 },
      { notes: [5], beats: 0.5 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 2 },
      { notes: [7], beats: 2 },
      // Chorus repeat with classic ending
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 2 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 2 },
      { notes: [5], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [3], beats: 1.5 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 3.5 },
      { notes: [6], beats: 1 },
      { notes: [6], beats: 1 },
      { notes: [6], beats: 1.5 },
      { notes: [6], beats: 0.5 },
      { notes: [6], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 0.5 },
      { notes: [5], beats: 0.5 },
      { notes: [7], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [6], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [3, 5, 7], beats: 2.8 },
    ],
  },
  {
    title: 'Deck the Halls',
    beatMs: 290,
    steps: [
      { notes: [7], beats: 1.5 },
      { notes: [6], beats: 0.5 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 0.5 },
      { notes: [6], beats: 0.5 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 1.5 },
      { notes: [4], beats: 0.5 },
      { notes: [3], beats: 1 },
      { notes: [2], beats: 1 },
      { notes: [3], beats: 2 },
      // Second A-phrase
      { notes: [7], beats: 1.5 },
      { notes: [6], beats: 0.5 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 0.5 },
      { notes: [6], beats: 0.5 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 1.5 },
      { notes: [4], beats: 0.5 },
      { notes: [3], beats: 1 },
      { notes: [2], beats: 1 },
      { notes: [3, 5, 7], beats: 2.4 },
    ],
  },
  {
    title: 'O Christmas Tree',
    beatMs: 340,
    steps: [
      { notes: [0], beats: 1 },
      { notes: [3], beats: 0.75 },
      { notes: [3], beats: 0.25 },
      { notes: [3], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [5], beats: 0.75 },
      { notes: [5], beats: 0.25 },
      { notes: [5], beats: 1.5 },
      { notes: [5], beats: 0.5 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 0.5 },
      { notes: [6], beats: 1 },
      { notes: [2], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [3], beats: 2 },
      // Second A-phrase
      { notes: [0], beats: 1 },
      { notes: [3], beats: 0.75 },
      { notes: [3], beats: 0.25 },
      { notes: [3], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [5], beats: 0.75 },
      { notes: [5], beats: 0.25 },
      { notes: [5], beats: 1.5 },
      { notes: [5], beats: 0.5 },
      { notes: [4], beats: 0.5 },
      { notes: [5], beats: 0.5 },
      { notes: [6], beats: 1 },
      { notes: [2], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [3, 5, 7], beats: 2.4 },
    ],
  },
  {
    title: 'Hark! The Herald Angels Sing',
    beatMs: 320,
    steps: [
      { notes: [0], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [3], beats: 1.5 },
      { notes: [2], beats: 0.5 },
      { notes: [3], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [7], beats: 1.5 },
      { notes: [6], beats: 0.5 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [5], beats: 2 },
      { notes: [0], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [3], beats: 1.5 },
      { notes: [2], beats: 0.5 },
      { notes: [3], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [4], beats: 1.5 },
      { notes: [2], beats: 0.5 },
      { notes: [2], beats: 1 },
      { notes: [1], beats: 1 },
      { notes: [0], beats: 2 },
      // Refrain
      { notes: [7], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [6], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [7], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [6], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [7], beats: 1.5 },
      { notes: [5], beats: 0.5 },
      { notes: [4], beats: 1 },
      { notes: [3], beats: 1 },
      { notes: [4], beats: 1 },
      { notes: [5], beats: 1 },
      { notes: [3, 5, 7], beats: 2.6 },
    ],
  },
];

let vc1Connected = false;
let vc1PlayerMuted = true;
let vc1PlayerDeafened = false;
let vc1Joining = false;
let vc1ShownCount = 0;
let vc1SongIndex = 0;
let vc1CascadeTimers = [];
let vc1TuneTimers = [];
let vc1TunePlaying = false;
const vc1ActiveNotes = new Set();
const vc1SoloTimers = new Map();

function getVc1Member(idx) {
  return idx === 8 ? VC1_KIICHAN : VC1_LABIDABIDABIS[idx];
}

function syncVc1SpeakingUI() {
  els.channelList.querySelectorAll('.vc-member-row[data-vc-idx]').forEach((row) => {
    const idx = Number.parseInt(row.dataset.vcIdx, 10);
    const active = vc1ActiveNotes.has(idx);
    row.classList.toggle('is-singing', active);
    row.querySelector('.vc-avatar-dot')?.classList.toggle('speaking', active);
  });
  els.vcDockAvatar?.classList.toggle('speaking', vc1ActiveNotes.has(8));
}

function syncVc1DockUI() {
  if (!els.vcDock) return;
  els.vcDock.classList.toggle('hidden', !vc1Connected);
  if (!vc1Connected) return;

  if (vc1PlayerDeafened) {
    els.vcDockStatus.textContent = '🔇 Deafened • VC1';
    els.vcDockSong.textContent = 'VC audio silenced';
  } else if (!vc1PlayerMuted) {
    els.vcDockStatus.textContent = '🎙️ Mic Live • VC1';
    els.vcDockSong.textContent = 'Click notes or press 1–9';
  } else if (vc1Joining) {
    els.vcDockStatus.textContent = '🟢 Joining VC1...';
    els.vcDockSong.textContent = 'Friends arriving in VC1...';
  } else {
    els.vcDockStatus.textContent = '🟢 Voice Connected';
    els.vcDockSong.textContent = `🎶 ${VC1_CHRISTMAS_SONGS[vc1SongIndex].title}`;
  }

  els.btnVcMute.classList.toggle('is-muted', vc1PlayerMuted);
  els.btnVcMute.setAttribute('aria-pressed', String(vc1PlayerMuted));
  els.btnVcMute.textContent = vc1PlayerMuted ? '🔇' : '🎙️';
  els.btnVcMute.title = vc1PlayerMuted
    ? 'Unmute mic (stops auto music so you can play notes!)'
    : 'Mute mic (resumes Labidabidabi Christmas music)';

  els.btnVcDeafen.classList.toggle('is-muted', vc1PlayerDeafened);
  els.btnVcDeafen.setAttribute('aria-pressed', String(vc1PlayerDeafened));
  els.btnVcDeafen.textContent = vc1PlayerDeafened ? '🔕' : '🎧';
  els.btnVcDeafen.title = vc1PlayerDeafened ? 'Undeafen VC audio' : 'Deafen VC audio';
}

function stopVc1Tune() {
  while (vc1TuneTimers.length > 0) {
    window.clearTimeout(vc1TuneTimers.pop());
  }
  for (const timerId of vc1SoloTimers.values()) {
    window.clearTimeout(timerId);
  }
  vc1SoloTimers.clear();
  vc1ActiveNotes.clear();
  vc1TunePlaying = false;
  syncVc1SpeakingUI();
}

function clearVc1Timers() {
  while (vc1CascadeTimers.length > 0) {
    window.clearTimeout(vc1CascadeTimers.pop());
  }
  stopVc1Tune();
  vc1Joining = false;
}

function flashVc1MemberNote(idx, durationMs = 280) {
  const member = getVc1Member(idx);
  if (!member) return;
  if (!vc1PlayerDeafened) {
    audio.playChristmasNote(member.freq, Math.max(0.2, durationMs / 1000));
  }
  if (vc1SoloTimers.has(idx)) {
    window.clearTimeout(vc1SoloTimers.get(idx));
  }
  vc1ActiveNotes.add(idx);
  const tid = window.setTimeout(() => {
    vc1SoloTimers.delete(idx);
    vc1ActiveNotes.delete(idx);
    syncVc1SpeakingUI();
  }, Math.max(80, durationMs - 30));
  vc1SoloTimers.set(idx, tid);
  syncVc1SpeakingUI();
}

function playVc1ChristmasPlaylist(songIdx = vc1SongIndex) {
  stopVc1Tune();
  if (!vc1Connected || !vc1PlayerMuted || vc1PlayerDeafened || audio.muted) {
    syncVc1DockUI();
    return;
  }

  vc1SongIndex =
    ((songIdx % VC1_CHRISTMAS_SONGS.length) + VC1_CHRISTMAS_SONGS.length) %
    VC1_CHRISTMAS_SONGS.length;
  const song = VC1_CHRISTMAS_SONGS[vc1SongIndex];
  vc1TunePlaying = true;
  syncVc1DockUI();

  let offsetMs = 0;
  for (const step of song.steps) {
    const durMs = Math.max(140, Math.round(step.beats * song.beatMs));
    const startT = window.setTimeout(() => {
      if (!vc1Connected || !vc1PlayerMuted || vc1PlayerDeafened || audio.muted) return;
      vc1ActiveNotes.clear();
      for (const idx of step.notes) {
        const m = getVc1Member(idx);
        if (m) {
          vc1ActiveNotes.add(idx);
          audio.playChristmasNote(
            m.freq,
            Math.max(0.2, durMs / 1000),
            step.notes.length > 1 ? 0.05 : 0.072
          );
        }
      }
      syncVc1SpeakingUI();
    }, offsetMs);
    vc1TuneTimers.push(startT);

    const offT = window.setTimeout(() => {
      vc1ActiveNotes.clear();
      syncVc1SpeakingUI();
    }, offsetMs + Math.max(90, durMs - 45));
    vc1TuneTimers.push(offT);

    offsetMs += durMs;
  }

  const nextSongT = window.setTimeout(() => {
    vc1TunePlaying = false;
    vc1ActiveNotes.clear();
    syncVc1SpeakingUI();
    if (vc1Connected && vc1PlayerMuted && !vc1PlayerDeafened && !audio.muted) {
      playVc1ChristmasPlaylist(vc1SongIndex + 1);
    }
  }, offsetMs + 1000);
  vc1TuneTimers.push(nextSongT);
}

function syncBgMusicPause() {
  const vcActive = vc1Connected && !vc1PlayerDeafened;
  audio.setMusicPaused(vcActive);
}

function joinVc1() {
  if (vc1Connected) return;
  clearVc1Timers();
  vc1Connected = true;
  vc1PlayerMuted = true;
  vc1PlayerDeafened = false;
  vc1Joining = true;
  vc1ShownCount = 0;
  syncBgMusicPause();
  audio.playVcJoin();
  renderChannels();
  syncVc1DockUI();
  showToast('🔊 Joined VC1 (Muted) — wait, who else is joining?!');

  VC1_LABIDABIDABIS.forEach((_, idx) => {
    const t = window.setTimeout(() => {
      vc1ShownCount = idx + 1;
      if (idx === VC1_LABIDABIDABIS.length - 1) {
        vc1Joining = false;
        if (!state.getFlag('vc1ChoirRewarded')) {
          state.setFlag('vc1ChoirRewarded', true);
          state.addStardust(15);
          state.addFoxTrust(5);
          showToast('🎶 Labidabidabi 1–8 joined VC1 for a Christmas concert! +15 ✨ & +5 🦊');
        } else {
          showToast('🎶 Labidabidabi 1–8 joined VC1 and started playing Christmas carols!');
        }
        const startMusicT = window.setTimeout(() => {
          playVc1ChristmasPlaylist(vc1SongIndex);
        }, 420);
        vc1CascadeTimers.push(startMusicT);
      }
      renderChannels();
      syncVc1DockUI();
      flashVc1MemberNote(idx, 220);
    }, 320 + idx * 210);
    vc1CascadeTimers.push(t);
  });
}

function leaveVc1(silent = false) {
  if (!vc1Connected && !vc1Joining) return;
  clearVc1Timers();
  vc1Connected = false;
  vc1PlayerMuted = true;
  vc1PlayerDeafened = false;
  vc1ShownCount = 0;
  if (!silent) {
    audio.playVcLeave();
    showToast('📞 Disconnected from VC1.');
  }
  syncBgMusicPause();
  renderChannels();
  syncVc1DockUI();
}

function toggleVc1Mute() {
  if (!vc1Connected) return;
  if (vc1PlayerDeafened && vc1PlayerMuted) {
    vc1PlayerDeafened = false;
  }
  vc1PlayerMuted = !vc1PlayerMuted;
  audio.playClick();
  if (!vc1PlayerMuted) {
    stopVc1Tune();
    showToast('🎙️ Unmuted! Auto-music stopped — click notes or press 1–9 to play your own tune!');
  } else {
    showToast('🔇 Muted — Labidabidabi Christmas music resumed!');
    if (!vc1Joining && !vc1PlayerDeafened && !audio.muted) {
      playVc1ChristmasPlaylist(vc1SongIndex);
    }
  }
  syncBgMusicPause();
  renderChannels();
  syncVc1DockUI();
}

function toggleVc1Deafen() {
  if (!vc1Connected) return;
  vc1PlayerDeafened = !vc1PlayerDeafened;
  audio.playClick();
  if (vc1PlayerDeafened) {
    vc1PlayerMuted = true;
    stopVc1Tune();
    showToast('🔕 Deafened — VC1 audio silenced.');
  } else {
    showToast('🎧 Undeafened VC1.');
    if (vc1PlayerMuted && !vc1Joining && !audio.muted) {
      playVc1ChristmasPlaylist(vc1SongIndex);
    }
  }
  syncBgMusicPause();
  renderChannels();
  syncVc1DockUI();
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

const SPEEDRUN_MILESTONE_FLAGS = [
  'hubPowerRestored',
  'archiveTaskDone',
  'streamKeyDecrypted',
  'assetLockerSorted',
  'botOverrideCleared',
  'sanctuaryGateOpen',
  'sanctuaryTaskDone',
  'trapdoorUnlocked',
  'officeHatchUnlocked',
  'elevatorUnlocked',
  'seedAllied',
  'serverOverrideComplete',
];
const FIREFOX_SPEEDRUN_LINE =
  "Woah, what are you doing? who do you think you are? a speedrunner? Is this a speedrun? Mom! I'm gonna be in a Television!";

let seenRunMilestones = new Set();
let recentMilestoneTimes = [];
let trackedLoopCount = 1;

function resetSpeedrunTracker() {
  seenRunMilestones = new Set();
  recentMilestoneTimes = [];
}

function checkSpeedrunProgress() {
  if (!dialogueManager) return;
  const disclaimerVisible = !els.disclaimerOverlay.classList.contains('hidden');
  if (disclaimerVisible) return;

  if (trackedLoopCount !== state.loopCount) {
    trackedLoopCount = state.loopCount;
    resetSpeedrunTracker();
  }

  const now = Date.now();
  if (!state.run.startedAt) {
    state.run.startedAt = now;
    state.save();
  }

  for (const key of [...seenRunMilestones]) {
    if (!state.getFlag(key)) {
      seenRunMilestones.delete(key);
    }
  }
  for (const key of SPEEDRUN_MILESTONE_FLAGS) {
    if (state.getFlag(key) && !seenRunMilestones.has(key)) {
      seenRunMilestones.add(key);
      recentMilestoneTimes.push(now);
    }
  }
  recentMilestoneTimes = recentMilestoneTimes.filter((t) => now - t <= 55000);

  if (state.getFlag('firefoxSpeedrunTriggered')) return;

  const elapsedSec = (now - state.run.startedAt) / 1000;
  const tp = state.getTaskProgress();

  const fastHubClear = Boolean(state.getFlag('hubPowerRestored')) && elapsedSec <= 40;
  const fastMidGame =
    (tp.done >= 2 ||
      Boolean(state.getFlag('sanctuaryGateOpen')) ||
      Boolean(state.getFlag('trapdoorUnlocked'))) &&
    elapsedSec <= 95;
  const fastAdminTower =
    (Boolean(state.getFlag('elevatorUnlocked')) ||
      Boolean(state.getFlag('officeHatchUnlocked')) ||
      state.currentScene === 'admin_tower') &&
    elapsedSec <= 180;
  const rapidBurst = recentMilestoneTimes.length >= 3;

  if (fastHubClear || fastMidGame || fastAdminTower || rapidBurst) {
    state.run.flags.firefoxSpeedrunTriggered = true;
    state.save();
    dialogueManager.showFirefoxGlitch(FIREFOX_SPEEDRUN_LINE, 11000);
  }
}

const EGG_EMOJI_RE =
  /(?:\p{Regional_Indicator}{2}|(?:\p{Extended_Pictographic})(?:\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)*)/gu;
let eggEmojiObserver = null;

function replaceEmojisWithEggs(root) {
  if (!root) return;
  if (root.nodeType === Node.TEXT_NODE) {
    const val = root.nodeValue;
    if (!val) return;
    const next = val.replace(EGG_EMOJI_RE, '🥚');
    if (next !== val) root.nodeValue = next;
    return;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const tag = node.parentElement?.tagName;
    if (tag !== 'SCRIPT' && tag !== 'STYLE' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
      const val = node.nodeValue;
      if (val) {
        const next = val.replace(EGG_EMOJI_RE, '🥚');
        if (next !== val) node.nodeValue = next;
      }
    }
    node = walker.nextNode();
  }
}

function syncEggEmojiMode() {
  const enabled = Boolean(state.getFlag('eggEmojiMode'));
  const stage = document.getElementById('game-stage') || document.body;
  if (enabled) {
    replaceEmojisWithEggs(stage);
    if (!eggEmojiObserver && stage) {
      eggEmojiObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.type === 'characterData') {
            replaceEmojisWithEggs(m.target);
          } else if (m.type === 'childList') {
            for (const added of m.addedNodes) {
              replaceEmojisWithEggs(added);
            }
          }
        }
      });
      eggEmojiObserver.observe(stage, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
  } else if (eggEmojiObserver) {
    eggEmojiObserver.disconnect();
    eggEmojiObserver = null;
  }
}

let uiSyncQueued = false;
let lastInventoryKey = '';
let lastChannelsKey = '';

function scheduleUiSync() {
  if (uiSyncQueued) return;
  uiSyncQueued = true;
  queueMicrotask(() => {
    uiSyncQueued = false;
    renderHud();
    renderInventory();
    renderChannels();
    checkSpeedrunProgress();
    syncEggEmojiMode();
  });
}

const state = new GameState({
  initialScene: INITIAL_SCENE,
  onChange: scheduleUiSync,
  onTimeoutBan: () => {
    modalsManager?.openTimeoutBan();
  },
  onHardWipe: () => {
    leaveVc1(true);
    resetSpeedrunTracker();
    lastInventoryKey = '';
    lastChannelsKey = '';
    audio.setMusicTrack('ambient');
    dialogueManager?.close();
    dialogueManager?.hideFaacInspect();
    dialogueManager?.hideFirefoxGlitch();
    sceneManager?.loadScene(INITIAL_SCENE);
    renderHud();
    renderInventory(true);
    renderChannels(true);
    syncVc1DockUI();
    syncEggEmojiMode();
  },
});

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

function renderInventory(force = false) {
  const key = `${state.inventory.join(',')}|${state.selectedItem || ''}|${state.equippedCosmetic || ''}|${sceneManager?.inspectMode ? 1 : 0}`;
  if (!force && key === lastInventoryKey) return;
  lastInventoryKey = key;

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
    els.selectedItemHint.textContent = isMobileDevice()
      ? 'Tap: Interact | Toggle Inspect for FAAC lore'
      : 'Left-click: Interact | Right-click: FAAC Inspect';
  }
}

function renderChannels(force = false) {
  const visited = new Set(state.run.visitedScenes || [INITIAL_SCENE]);
  const sceneMeta = Object.values(SCENES).map((scene) => {
    const unlocked = typeof scene.isUnlocked === 'function' ? scene.isUnlocked(state) : true;
    const discovered =
      visited.has(scene.id) ||
      scene.id === INITIAL_SCENE ||
      ((scene.id === 'admin_tower' || scene.id === 'mod_sanctuary' || scene.id === 'backrooms') && unlocked);
    return { scene, unlocked, discovered };
  });

  const channelsKey = [
    state.currentScene,
    sceneMeta.map((m) => `${m.scene.id}:${m.unlocked ? 1 : 0}:${m.discovered ? 1 : 0}`).join(','),
    vc1Connected ? 1 : 0,
    vc1Joining ? 1 : 0,
    vc1ShownCount,
    vc1PlayerMuted ? 1 : 0,
    vc1PlayerDeafened ? 1 : 0,
  ].join('|');

  if (!force && channelsKey === lastChannelsKey) return;
  lastChannelsKey = channelsKey;

  els.channelList.innerHTML = '';
  for (const { scene, unlocked, discovered } of sceneMeta) {
    if (!unlocked) {
      continue;
    }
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
      setMobileDrawerOpen(false);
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
    setMobileDrawerOpen(false);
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
    setMobileDrawerOpen(false);
    modalsManager.openKiichuBot();
  });
  els.channelList.appendChild(botBtn);

  const vcDivider = document.createElement('div');
  vcDivider.className = 'channel-divider';
  vcDivider.textContent = 'VOICE CHANNELS';
  els.channelList.appendChild(vcDivider);

  const vcBtn = document.createElement('button');
  vcBtn.type = 'button';
  vcBtn.className = `channel-item vc-channel-btn${vc1Connected ? ' is-connected' : ''}`;
  vcBtn.innerHTML = `<span>🔊 VC1</span><span>${vc1Connected ? 'LIVE' : 'Join'}</span>`;
  vcBtn.title = vc1Connected
    ? 'About the Labidabidabi VC1 Christmas choir'
    : 'Join empty VC1 voice channel as Kiichan';
  vcBtn.addEventListener('click', () => {
    if (dialogueManager.isOpen) return;
    audio.playClick();
    if (!vc1Connected) {
      joinVc1();
    } else {
      dialogueManager.start('vc1_labidabidabi_event');
    }
  });
  els.channelList.appendChild(vcBtn);

  if (vc1Connected) {
    const list = document.createElement('div');
    list.className = 'vc-member-list';
    const canManualPlay = !vc1PlayerMuted && !vc1PlayerDeafened;

    // Player (Kiichan) joins VC1 first, muted by default
    const kiiActive = vc1ActiveNotes.has(8);
    const kiiRow = document.createElement('button');
    kiiRow.type = 'button';
    kiiRow.className = `vc-member-row${kiiActive ? ' is-singing' : ''}${canManualPlay ? ' can-play' : ''}`;
    kiiRow.dataset.vcIdx = '8';
    kiiRow.title = canManualPlay
      ? `Click or press 9 to play ${VC1_KIICHAN.name}'s note (${VC1_KIICHAN.note})`
      : 'Kiichan (Muted — click 🔇 at bottom to unmute & play your own tune)';
    kiiRow.innerHTML = `
      <span class="vc-avatar-dot ${kiiActive ? 'speaking' : ''}" style="background:${VC1_KIICHAN.color};"></span>
      <span class="vc-member-name">${VC1_KIICHAN.name}</span>
      ${
        vc1PlayerDeafened
          ? '<span class="vc-muted-icon" title="Deafened">🔕</span>'
          : vc1PlayerMuted
            ? '<span class="vc-muted-icon" title="Muted">🔇</span>'
            : `<span class="vc-note-pill">♪ ${VC1_KIICHAN.note}</span>`
      }
    `;
    kiiRow.addEventListener('click', () => {
      if (canManualPlay) {
        flashVc1MemberNote(8, 300);
      } else {
        showToast('🔇 You are muted! Unmute yourself at the bottom to play notes on your own.');
      }
    });
    list.appendChild(kiiRow);

    // Labidabidabi 1–8 join right after Kiichan
    const visibleCount = vc1Joining ? vc1ShownCount : VC1_LABIDABIDABIS.length;
    const members = VC1_LABIDABIDABIS.slice(0, visibleCount);
    members.forEach((m, idx) => {
      const active = vc1ActiveNotes.has(idx);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `vc-member-row${active ? ' is-singing' : ''}${canManualPlay ? ' can-play' : ''}`;
      row.dataset.vcIdx = String(idx);
      row.title = canManualPlay
        ? `Click or press ${idx + 1} to play ${m.name} (${m.note})`
        : `${m.name} (${m.note}) — playing Christmas tunes! Unmute to play manually`;
      row.innerHTML = `
        <span class="vc-avatar-dot ${active ? 'speaking' : ''}" style="background:${m.color};"></span>
        <span class="vc-member-name">${m.name}</span>
        <span class="vc-note-pill">♪ ${m.note}</span>
      `;
      row.addEventListener('click', () => {
        if (canManualPlay) {
          flashVc1MemberNote(idx, 300);
        } else {
          showToast('🔇 Unmute yourself at the bottom to stop the auto-tune and play notes yourself!');
        }
      });
      list.appendChild(row);
    });
    els.channelList.appendChild(list);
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
  onOpenMinigame: (id) => modalsManager.openMinigame(id),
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

function setMobileDrawerOpen(open) {
  const isOpen = Boolean(open);
  els.leftRibbon?.classList.toggle('drawer-open', isOpen);
  els.ribbonBackdrop?.classList.toggle('hidden', !isOpen);
  els.btnMobileMenu?.setAttribute('aria-expanded', String(isOpen));
}

// Ribbon & HUD Button Listeners
els.btnMobileMenu?.addEventListener('click', () => {
  audio.playClick();
  setMobileDrawerOpen(!els.leftRibbon?.classList.contains('drawer-open'));
});

els.btnRibbonClose?.addEventListener('click', () => {
  audio.playClick();
  setMobileDrawerOpen(false);
});

els.ribbonBackdrop?.addEventListener('click', () => {
  setMobileDrawerOpen(false);
});

els.btnOpenKiichuBot.addEventListener('click', () => {
  if (dialogueManager.isOpen) return;
  audio.playClick();
  setMobileDrawerOpen(false);
  modalsManager.openKiichuBot();
});

els.btnFaacNavi.addEventListener('click', () => {
  if (dialogueManager.isOpen) return;
  audio.playFaac();
  dialogueManager.start('faac_navi_menu');
});

els.btnInspectMode.addEventListener('click', () => {
  audio.playClick();
  const next = !sceneManager.inspectMode;
  sceneManager.setInspectMode(next);
  els.btnInspectMode.setAttribute('aria-pressed', String(next));
  setMobileDrawerOpen(false);
  renderInventory();
});

els.btnHints.addEventListener('click', () => {
  audio.playClick();
  const active = els.hotspotsLayer.classList.toggle('hints-active');
  els.btnHints.setAttribute('aria-pressed', String(active));
  setMobileDrawerOpen(false);
});

els.btnAudio.addEventListener('click', () => {
  const muted = audio.toggleMute();
  if (muted) {
    stopVc1Tune();
  } else if (vc1Connected && vc1PlayerMuted && !vc1PlayerDeafened && !vc1Joining) {
    playVc1ChristmasPlaylist(vc1SongIndex);
  }
  state.meta.muted = muted;
  state.save();
  els.btnAudio.setAttribute('aria-pressed', String(!muted));
  els.btnAudio.textContent = muted ? '🔇' : '🔊';
});

els.btnVcMute?.addEventListener('click', () => toggleVc1Mute());
els.btnVcDeafen?.addEventListener('click', () => toggleVc1Deafen());
els.btnVcLeave?.addEventListener('click', () => leaveVc1(false));
els.vcDockSong?.addEventListener('click', () => {
  if (!vc1Connected || !vc1PlayerMuted || vc1PlayerDeafened || vc1Joining || audio.muted) return;
  audio.playClick();
  playVc1ChristmasPlaylist(vc1SongIndex + 1);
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

  if (vc1Connected && !vc1PlayerMuted && !vc1PlayerDeafened) {
    const noteDigit = Number.parseInt(event.key, 10);
    if (noteDigit >= 1 && noteDigit <= 8) {
      flashVc1MemberNote(noteDigit - 1, 300);
      return;
    }
    if (noteDigit === 9) {
      flashVc1MemberNote(8, 300);
      return;
    }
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
initDeviceDetection((mobile) => {
  if (!mobile) setMobileDrawerOpen(false);
  renderInventory(true);
});
state.load();
trackedLoopCount = state.loopCount;
for (const key of SPEEDRUN_MILESTONE_FLAGS) {
  if (state.getFlag(key)) {
    seenRunMilestones.add(key);
  }
}
audio.setMuted(Boolean(state.meta.muted));
els.btnAudio.setAttribute('aria-pressed', String(!state.meta.muted));
els.btnAudio.textContent = state.meta.muted ? '🔇' : '🔊';

const startScene = SCENES[state.currentScene] ? state.currentScene : INITIAL_SCENE;
sceneManager.loadScene(startScene);
renderHud();
renderInventory();
renderChannels();
syncVc1DockUI();
syncEggEmojiMode();

if (els.btnDisclaimerPlay) {
  els.btnDisclaimerPlay.addEventListener('click', () => {
    audio.setStarted(true);
    audio.playClick();
    els.disclaimerOverlay.classList.add('hidden');
    if (!state.run.startedAt) {
      state.run.startedAt = Date.now();
      state.save();
    }
    if (!state.getFlag('introSeen')) {
      state.setFlag('introSeen', true);
      dialogueManager.start('kiichan_intro');
    }
  });
  els.btnDisclaimerPlay.focus();
}

window.addEventListener('vc1-next-song', () => {
  if (vc1Connected && vc1PlayerMuted && !vc1PlayerDeafened && !vc1Joining) {
    playVc1ChristmasPlaylist(vc1SongIndex + 1);
  }
});
window.addEventListener('pagehide', () => state.saveNow());

state.notifyParent('kiis-game:ready', { scene: startScene });
