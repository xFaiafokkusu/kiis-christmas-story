import { DIALOGUES, INITIAL_SCENE, ITEMS, SCENES } from './data/story.js';
import { DialogueManager } from './engine/DialogueManager.js';
import { GameState } from './engine/GameState.js';
import { SceneManager } from './engine/SceneManager.js';

const els = {
  sceneTitle: document.getElementById('scene-title'),
  sceneBackdrop: document.getElementById('scene-backdrop'),
  sceneCanvas: document.getElementById('scene-canvas'),
  hotspotsLayer: document.getElementById('hotspots-layer'),
  btnHints: document.getElementById('btn-hints'),
  btnRestart: document.getElementById('btn-restart'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  completionBanner: document.getElementById('completion-banner'),
  inventorySlots: document.getElementById('inventory-slots'),
  selectedItemHint: document.getElementById('selected-item-hint'),
  dialogueBox: document.getElementById('dialogue-box'),
  dialogueSpeaker: document.getElementById('dialogue-speaker'),
  dialoguePortrait: document.getElementById('dialogue-portrait'),
  dialogueText: document.getElementById('dialogue-text'),
  dialogueContinue: document.getElementById('dialogue-continue'),
  dialogueChoices: document.getElementById('dialogue-choices'),
};

let sceneManager = null;
let dialogueManager = null;

const state = new GameState({
  initialScene: INITIAL_SCENE,
  onChange: () => {
    renderInventory();
    syncCompletionBanner();
  },
});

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
        state.selectItem(itemId);
      });
      els.inventorySlots.appendChild(btn);
    }
  }

  if (state.selectedItem && ITEMS[state.selectedItem]) {
    els.selectedItemHint.textContent = `Using: ${ITEMS[state.selectedItem].name} — click a spot in the scene!`;
  } else {
    els.selectedItemHint.textContent = 'Click an item to use it, or explore the scene.';
  }
}

function syncCompletionBanner() {
  if (state.completed) {
    els.completionBanner.classList.remove('hidden');
  } else {
    els.completionBanner.classList.add('hidden');
  }
}

function handleCompleteGame() {
  state.markCompleted();
  state.notifyParent('kiis-game:complete', {
    flags: { ...state.flags },
  });
}

function restartGame() {
  dialogueManager.close();
  state.reset();
  sceneManager.loadScene(INITIAL_SCENE);
  renderInventory();
  syncCompletionBanner();
}

dialogueManager = new DialogueManager({
  state,
  dialogues: DIALOGUES,
  elements: {
    box: els.dialogueBox,
    speaker: els.dialogueSpeaker,
    portrait: els.dialoguePortrait,
    text: els.dialogueText,
    continueHint: els.dialogueContinue,
    choices: els.dialogueChoices,
  },
  onGotoScene: (sceneId) => sceneManager.loadScene(sceneId),
  onCompleteGame: handleCompleteGame,
  onRefreshScene: () => sceneManager.renderHotspots(),
});

sceneManager = new SceneManager({
  state,
  scenes: SCENES,
  items: ITEMS,
  dialogue: dialogueManager,
  elements: {
    title: els.sceneTitle,
    backdrop: els.sceneBackdrop,
    canvas: els.sceneCanvas,
    hotspotsLayer: els.hotspotsLayer,
  },
  onCompleteGame: handleCompleteGame,
});

// Header & Banner controls
els.btnHints.addEventListener('click', () => {
  const active = els.hotspotsLayer.classList.toggle('hints-active');
  els.btnHints.setAttribute('aria-pressed', String(active));
  els.btnHints.textContent = active ? 'Hide Hints' : 'Show Hints';
});

els.btnRestart.addEventListener('click', restartGame);
els.btnPlayAgain.addEventListener('click', restartGame);

// Keyboard support for dialogue & inventory deselection
window.addEventListener('keydown', (event) => {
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
  }
});

// Boot the game
state.load();
sceneManager.loadScene(SCENES[state.currentScene] ? state.currentScene : INITIAL_SCENE);
renderInventory();
syncCompletionBanner();
state.notifyParent('kiis-game:ready', { scene: state.currentScene });
