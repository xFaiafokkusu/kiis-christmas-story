/**
 * ============================================================================
 * DialogueManager.js — Typewriter Dialogue, Branching Choices & Popups
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Powers the conversation box at the bottom of the screen, Navi-FAAC's
 *   right-click inspection notes, and Firefox's glitched 4th-wall popups.
 *   It reads dialogue "nodes" from `js/data/dialogues.js`, animates text
 *   letter-by-letter, applies side-effects (giving items, setting flags),
 *   and renders numbered choice buttons.
 *
 * HOW IT CONNECTS:
 *   Created in `js/main.js`. `SceneManager` and `ModalsManager` call
 *   `dialogue.start(nodeId)` or `dialogue.showFaacInspect(...)`.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Mini-Markdown Parsing (`parseBoldSegments`) — using a regular expression
 *      loop (`re.exec`) to turn `**bold**` into highlighted spans.
 *   2. Safe Incremental DOM Updates — appending one character via
 *      `Text.appendData()` instead of rebuilding `innerHTML` every 18ms (faster
 *      and inherently safe against XSS HTML-injection!).
 *   3. `DocumentFragment` — batching multiple DOM nodes off-screen before
 *      inserting them into the page in one step.
 *   4. State-Machine Flow (`isOpen`, `isTyping`) + `event.stopPropagation()`.
 * ============================================================================
 */

import { CRAFTING_RECIPES } from '../data/items.js';

const NAVI_CALLS = ['Hey! Listen!', 'Hey! Look!', 'Listen!', 'Watch out!'];

// Build an O(1) lookup Map once at startup instead of searching the array every time.
const RECIPE_BY_ID = new Map(CRAFTING_RECIPES.map((recipe) => [recipe.id, recipe]));

/**
 * Splits a string containing `**bold**` markers into plain/bold segment objects.
 * Because we render these segments via `document.createTextNode()`, HTML tags
 * inside text are automatically treated as harmless literal characters.
 *
 * @param {string} rawText
 * @returns {{ segments: Array<{ text: string, bold: boolean }>, plainLength: number }}
 */
function parseBoldSegments(rawText) {
  const text = String(rawText ?? '');
  const segments = [];
  const re = /\*\*([^*]+)\*\*/g;
  let lastIdx = 0;
  let match;
  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ text: text.slice(lastIdx, match.index), bold: false });
    }
    segments.push({ text: match[1], bold: true });
    lastIdx = re.lastIndex;
  }
  if (lastIdx < text.length) {
    segments.push({ text: text.slice(lastIdx), bold: false });
  }
  const plainLength = segments.reduce((sum, seg) => sum + seg.text.length, 0);
  return { segments, plainLength };
}

/**
 * Builds a `DocumentFragment` from parsed bold/plain segments without touching `innerHTML`.
 *
 * @param {{ segments: Array<{ text: string, bold: boolean }> }} parsed
 * @returns {DocumentFragment}
 */
function buildSegmentsFragment(parsed) {
  const frag = document.createDocumentFragment();
  for (const seg of parsed.segments) {
    if (!seg.text) continue;
    if (seg.bold) {
      const strong = document.createElement('strong');
      strong.className = 'dlg-code-word';
      strong.textContent = seg.text;
      frag.appendChild(strong);
    } else {
      frag.appendChild(document.createTextNode(seg.text));
    }
  }
  return frag;
}

const KIICHAN_PORTRAIT_SVG = `
<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="kiiHair" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e85a77"/>
      <stop offset="65%" stop-color="#c026d3"/>
      <stop offset="100%" stop-color="#6d28d9"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="8" fill="#1e293b"/>
  <!-- Back hair -->
  <path d="M14 26 Q8 46 12 64 L52 64 Q56 46 50 26 Z" fill="url(#kiiHair)"/>
  <!-- Fox ears -->
  <polygon points="15,24 17,4 27,18" fill="#e85a77"/>
  <polygon points="17,11 17,4 21,11" fill="#451a03"/>
  <polygon points="18,22 19,11 24,18" fill="#fff1f2"/>
  <polygon points="49,24 47,4 37,18" fill="#e85a77"/>
  <polygon points="47,11 47,4 43,11" fill="#451a03"/>
  <polygon points="46,22 45,11 40,18" fill="#fff1f2"/>
  <!-- Heart ahoge -->
  <path d="M32 14 C27 6 33 6 33 11 C33 6 39 8 34 14" fill="none" stroke="#e85a77" stroke-width="2" stroke-linecap="round"/>
  <!-- Black collar & blue dress + bow -->
  <rect x="26" y="42" width="12" height="10" fill="#111827"/>
  <path d="M18 50 L46 50 L50 64 L14 64 Z" fill="#1d4ed8" stroke="#f59e0b" stroke-width="1.5"/>
  <polygon points="32,54 20,48 21,60" fill="#2563eb"/>
  <polygon points="32,54 44,48 43,60" fill="#2563eb"/>
  <polygon points="32,49 34,53 38,54 34,55 32,59 30,55 26,54 30,53" fill="#facc15"/>
  <!-- Face -->
  <circle cx="32" cy="29" r="14" fill="#fff1eb"/>
  <circle cx="23" cy="33" r="2.6" fill="#f472b6" opacity="0.35"/>
  <circle cx="41" cy="33" r="2.6" fill="#f472b6" opacity="0.35"/>
  <!-- Heterochromia eyes (red left, blue right) -->
  <circle cx="26" cy="30" r="3" fill="#dc2626"/>
  <circle cx="38" cy="30" r="3" fill="#2563eb"/>
  <circle cx="25" cy="29" r="1" fill="#ffffff"/>
  <circle cx="37" cy="29" r="1" fill="#ffffff"/>
  <path d="M30 36 Q32 38 34 36" fill="none" stroke="#be123c" stroke-width="1.2" stroke-linecap="round"/>
  <!-- Front pink bangs, white strand, gold star hairpins -->
  <path d="M17 28 Q18 14 32 14 Q46 14 47 28 L42 22 L37 26 L32 19 L27 26 L22 22 Z" fill="#e85a77"/>
  <path d="M24 16 Q20 22 21 29" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
  <polygon points="22,19 23,21 25,22 23,23 22,25 21,23 19,22 21,21" fill="#facc15"/>
  <polygon points="41,19 42,21 44,22 42,23 41,25 40,23 38,22 40,21" fill="#facc15"/>
</svg>
`;

export class DialogueManager {
  /**
   * @param {object} options
   * @param {import('./GameState.js').GameState} options.state
   * @param {import('./AudioManager.js').AudioManager} options.audio
   * @param {Record<string, object>} options.dialogues
   * @param {Record<string, object>} options.items
   * @param {object} options.elements
   * @param {(sceneId: string) => void} options.onGotoScene
   * @param {(minigameId: string) => void} options.onOpenMinigame
   * @param {(shopId: string) => void} options.onOpenShop
   * @param {(keypadId: string) => void} options.onOpenKeypad
   * @param {(endingId: string) => void} options.onTriggerEnding
   * @param {() => void} options.onRefreshScene
   * @param {(msg: string) => void} options.onToast
   */
  constructor({
    state,
    audio,
    dialogues,
    items,
    elements,
    onGotoScene,
    onOpenMinigame,
    onOpenShop,
    onOpenKeypad,
    onTriggerEnding,
    onRefreshScene,
    onToast,
  }) {
    this.state = state;
    this.audio = audio;
    this.dialogues = dialogues;
    this.items = items;
    this.el = elements;
    this.onGotoScene = onGotoScene;
    this.onOpenMinigame = onOpenMinigame;
    this.onOpenShop = onOpenShop;
    this.onOpenKeypad = onOpenKeypad;
    this.onTriggerEnding = onTriggerEnding;
    this.onRefreshScene = onRefreshScene;
    this.onToast = onToast;

    this.isOpen = false;
    this.isTyping = false;
    this.currentNode = null;
    this.fullText = '';
    this.parsedText = { segments: [], plainLength: 0 };
    this.charIndex = 0;
    this.segIdx = 0;
    this.segCharIdx = 0;
    this.currentTextNode = null;
    this.lastPortraitKey = null;
    this.typeTimer = null;
    this.pendingAction = null;
    this.faacHideTimer = null;
    this.firefoxHideTimer = null;

    this._onBoxClick = () => this.handleBoxAdvance();
    this._onFaacCloseClick = () => this.hideFaacInspect();
    this._onFirefoxCloseClick = () => this.hideFirefoxGlitch();

    this.el.box.addEventListener('click', this._onBoxClick);
    this.el.faacClose.addEventListener('click', this._onFaacCloseClick);
    this.el.firefoxClose.addEventListener('click', this._onFirefoxCloseClick);
  }

  /**
   * Opens and begins playing a dialogue node by its ID from `DIALOGUES`.
   * @param {string} nodeId
   */
  start(nodeId) {
    const node = this.dialogues[nodeId];
    if (!node) {
      console.warn(`Missing dialogue node: "${nodeId}"`);
      return;
    }
    this.showNode(node);
  }

  showQuickLine(text, speaker = 'FAAC', portrait = '🦊') {
    this.showNode({ speaker, portrait, text });
  }

  showFaacInspect(title, text, objectKey) {
    this.audio.playFaac();
    if (objectKey) {
      this.state.recordInspection(objectKey);
    }
    const call = NAVI_CALLS[Math.floor(Math.random() * NAVI_CALLS.length)];
    let cleanText = (text || '').trim();
    if (cleanText.startsWith('FAAC:')) {
      cleanText = cleanText.slice(5).trim();
      if (cleanText.startsWith('"') && cleanText.endsWith('"')) {
        cleanText = cleanText.slice(1, -1);
      }
    }
    const formatted =
      /^(Hey!|Listen!|Watch out!)/i.test(cleanText) ? cleanText : `${call} ${cleanText}`;

    this.el.faacTitle.textContent = title;
    this.el.faacText.replaceChildren(
      buildSegmentsFragment(parseBoldSegments(`🧚 "${formatted}"`))
    );
    this.el.faacBox.classList.remove('hidden');

    if (this.faacHideTimer) {
      window.clearTimeout(this.faacHideTimer);
    }
    this.faacHideTimer = window.setTimeout(() => this.hideFaacInspect(), 9500);
  }

  hideFaacInspect() {
    this.el.faacBox.classList.add('hidden');
    if (this.faacHideTimer) {
      window.clearTimeout(this.faacHideTimer);
      this.faacHideTimer = null;
    }
  }

  showFirefoxGlitch(text, durationMs = 8500) {
    this.audio.playFirefoxGlitch();
    this.el.firefoxText.replaceChildren(buildSegmentsFragment(parseBoldSegments(text)));
    this.el.firefoxBox.classList.remove('hidden');

    if (this.firefoxHideTimer) {
      window.clearTimeout(this.firefoxHideTimer);
    }
    this.firefoxHideTimer = window.setTimeout(() => this.hideFirefoxGlitch(), durationMs);
  }

  hideFirefoxGlitch() {
    this.el.firefoxBox.classList.add('hidden');
    if (this.firefoxHideTimer) {
      window.clearTimeout(this.firefoxHideTimer);
      this.firefoxHideTimer = null;
    }
  }

  _updatePortrait(node) {
    const speaker = node.speaker || '';
    if (speaker.startsWith('Kiichan') || node.portrait === 'kiichan') {
      if (this.lastPortraitKey !== 'kiichan') {
        this.el.portrait.innerHTML = KIICHAN_PORTRAIT_SVG;
        this.lastPortraitKey = 'kiichan';
      }
      return;
    }
    const emoji =
      speaker.startsWith('FAAC') && (!node.portrait || node.portrait === '🎩')
        ? '🧚'
        : node.portrait || '🦊';
    const key = `emoji:${emoji}`;
    if (this.lastPortraitKey !== key) {
      this.el.portrait.textContent = emoji;
      this.lastPortraitKey = key;
    }
  }

  showNode(node) {
    this.clearTimer();
    this.currentNode = node;
    this.isOpen = true;
    this.pendingAction = null;

    if (this.applyEffects(node).banned) {
      return;
    }

    this.el.box.classList.remove('hidden');
    this.el.speaker.textContent = node.speaker || 'Narrator';
    this._updatePortrait(node);

    this.el.choices.replaceChildren();
    this.el.choices.classList.add('hidden');
    this.el.continueHint.classList.add('hidden');

    this.fullText = typeof node.text === 'function' ? node.text(this.state) : node.text || '';
    this.parsedText = parseBoldSegments(this.fullText);
    this.charIndex = 0;
    this.segIdx = 0;
    this.segCharIdx = 0;
    this.currentTextNode = null;
    this.el.text.replaceChildren();
    this.isTyping = true;

    if (!this.parsedText.plainLength) {
      this.finishTyping();
      return;
    }

    // Typewriter tick: append 1 character directly onto the active DOM Text node.
    // This avoids rebuilding the full HTML string 55 times per second!
    this.typeTimer = window.setInterval(() => {
      const segs = this.parsedText.segments;
      while (this.segIdx < segs.length && this.segCharIdx >= segs[this.segIdx].text.length) {
        this.segIdx += 1;
        this.segCharIdx = 0;
        this.currentTextNode = null;
      }

      if (this.segIdx < segs.length) {
        const seg = segs[this.segIdx];
        if (!this.currentTextNode) {
          this.currentTextNode = document.createTextNode('');
          if (seg.bold) {
            const strong = document.createElement('strong');
            strong.className = 'dlg-code-word';
            strong.appendChild(this.currentTextNode);
            this.el.text.appendChild(strong);
          } else {
            this.el.text.appendChild(this.currentTextNode);
          }
        }
        this.currentTextNode.appendData(seg.text[this.segCharIdx]);
        this.segCharIdx += 1;
        this.charIndex += 1;
      }

      if (this.charIndex % 3 === 1) {
        this.audio.playTypeBlip();
      }
      if (this.charIndex >= this.parsedText.plainLength) {
        this.finishTyping();
      }
    }, 18);
  }

  /**
   * Executes declarative side-effects attached to a dialogue node or choice
   * (flags, items, Stardust, cards, recipes, legs, and follow-up actions).
   *
   * @param {object} target
   * @param {{ skipRefresh?: boolean }} [options]
   * @returns {{ banned: boolean, changed: boolean }}
   */
  applyEffects(target, { skipRefresh = false } = {}) {
    let changed = false;

    if (target.setFlags) {
      this.state.batch(() => {
        for (const [key, value] of Object.entries(target.setFlags)) {
          this.state.setFlag(key, value);
        }
      });
      changed = true;
    }
    if (target.giveItem) {
      const added = this.state.addItem(target.giveItem);
      if (added) {
        this.audio.playPickup();
        const itemName = this.items[target.giveItem]?.name || target.giveItem;
        this.onToast(`Obtained: ${itemName}`);
      }
      changed = true;
    }
    if (target.removeItem) {
      this.state.removeItem(target.removeItem);
      changed = true;
    }
    if (typeof target.addStardust === 'number') {
      this.state.addStardust(target.addStardust);
      this.onToast(`${target.addStardust >= 0 ? '+' : ''}${target.addStardust} ✨ Stardust`);
      changed = true;
    }
    if (typeof target.addFoxTrust === 'number') {
      this.state.addFoxTrust(target.addFoxTrust);
      this.onToast(`${target.addFoxTrust >= 0 ? '+' : ''}${target.addFoxTrust} 🦊 Fox Trust`);
      changed = true;
    }
    if (target.unlockCard && this.state.unlockCard(target.unlockCard)) {
      this.audio.playPickup();
      this.onToast('New Trading Card collected!');
      changed = true;
    }
    if (target.unlockSecret && this.state.unlockSecret(target.unlockSecret)) {
      this.onToast('Secret Discovered!');
      changed = true;
    }
    if (target.learnCode) {
      this.state.learnCode(target.learnCode);
      this.onToast(`Code recorded: ${target.learnCode}`);
      changed = true;
    }
    const learnedRecipes = [
      ...(target.learnRecipe ? [target.learnRecipe] : []),
      ...(Array.isArray(target.learnRecipes) ? target.learnRecipes : []),
    ];
    for (const recipeId of learnedRecipes) {
      if (this.state.learnRecipe(recipeId)) {
        const recipe = RECIPE_BY_ID.get(recipeId);
        const itemName = (recipe && this.items[recipe.result]?.name) || recipeId;
        if (!target.giveItem) {
          this.audio.playPickup();
        }
        this.onToast(`📜 Recipe learned: ${itemName}`);
        changed = true;
      }
    }
    if (target.equipCosmetic) {
      this.state.equipCosmetic(target.equipCosmetic);
      changed = true;
    }
    if (target.firefoxNote) {
      const msg = typeof target.firefoxNote === 'function' ? target.firefoxNote(this.state) : target.firefoxNote;
      if (msg) this.showFirefoxGlitch(msg);
    }
    if (typeof target.onEnter === 'function') {
      target.onEnter(this.state, {
        toast: this.onToast,
        showFirefoxGlitch: (m, ms) => this.showFirefoxGlitch(m, ms),
      });
      changed = true;
    }
    if (target.loseLeg) {
      this.audio.playLegLost();
      this.onToast('Mod Strike! Lost 1 Leg (-1 🦵)');
      const banned = this.state.loseLeg();
      if (banned) {
        this.close();
        return { banned: true, changed: true };
      }
      changed = true;
    }

    if (target.triggerEnding) {
      this.pendingAction = () => this.onTriggerEnding(target.triggerEnding);
    } else if (target.openMinigame) {
      this.pendingAction = () => this.onOpenMinigame(target.openMinigame);
    } else if (target.openShop) {
      this.pendingAction = () => this.onOpenShop(target.openShop);
    } else if (target.openKeypad) {
      this.pendingAction = () => this.onOpenKeypad(target.openKeypad);
    } else if (target.gotoScene) {
      this.pendingAction = () => this.onGotoScene(target.gotoScene);
    }

    if (changed && !skipRefresh) {
      this.onRefreshScene();
    }
    return { banned: false, changed };
  }

  finishTyping() {
    this.clearTimer();
    this.isTyping = false;
    this.currentTextNode = null;
    this.el.text.replaceChildren(
      buildSegmentsFragment(this.parsedText || parseBoldSegments(this.fullText))
    );

    const visibleChoices = this.getVisibleChoices();
    if (visibleChoices.length > 0) {
      this.renderChoices(visibleChoices);
    } else {
      this.el.continueHint.classList.remove('hidden');
    }
  }

  getVisibleChoices() {
    if (!this.currentNode || !Array.isArray(this.currentNode.choices)) {
      return [];
    }
    return this.currentNode.choices.filter((choice) =>
      typeof choice.condition === 'function' ? choice.condition(this.state) : true
    );
  }

  renderChoices(choices) {
    const frag = document.createDocumentFragment();
    choices.forEach((choice, index) => {
      const blocked =
        typeof choice.isBlocked === 'function' ? choice.isBlocked(this.state) : Boolean(choice.isBlocked);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `choice-btn${blocked ? ' choice-btn-blocked' : ''}`;
      if (blocked) {
        btn.setAttribute('aria-disabled', 'true');
      }
      btn.textContent = `${index + 1}. ${choice.text}`;
      btn.addEventListener('click', (event) => {
        // Stop click from bubbling up to `#dialogue-box`, which would treat it as "advance".
        event.stopPropagation();
        this.activateChoice(choice, btn);
      });
      frag.appendChild(btn);
    });
    this.el.choices.replaceChildren(frag);
    this.el.choices.classList.remove('hidden');
  }

  activateChoice(choice, btn = null) {
    const blocked =
      typeof choice.isBlocked === 'function' ? choice.isBlocked(this.state) : Boolean(choice.isBlocked);
    if (blocked) {
      this.audio.playFirefoxGlitch();
      choice.onBlockedClick?.(this.state, {
        btn,
        showFirefoxGlitch: (m, ms) => this.showFirefoxGlitch(m, ms),
        toast: this.onToast,
      });
      return;
    }
    this.audio.playClick();
    this.selectChoice(choice);
  }

  selectChoice(choice) {
    if (typeof choice.action === 'function') {
      choice.action(this.state);
    }
    if (this.applyEffects(choice, { skipRefresh: true }).banned) {
      return;
    }
    this.onRefreshScene();

    if (choice.triggerEnding) {
      this.close();
      this.onTriggerEnding(choice.triggerEnding);
      return;
    }
    if (choice.openMinigame) {
      this.close();
      this.onOpenMinigame(choice.openMinigame);
      return;
    }
    if (choice.openShop) {
      this.close();
      this.onOpenShop(choice.openShop);
      return;
    }
    if (choice.openKeypad) {
      this.close();
      this.onOpenKeypad(choice.openKeypad);
      return;
    }
    if (choice.gotoScene) {
      this.close();
      this.onGotoScene(choice.gotoScene);
      return;
    }
    if (choice.next) {
      this.start(choice.next);
    } else {
      this.close();
    }
  }

  handleBoxAdvance() {
    if (!this.isOpen) return;

    if (this.isTyping) {
      this.finishTyping();
      return;
    }

    if (this.getVisibleChoices().length > 0) {
      return;
    }

    const nextId =
      this.currentNode && typeof this.currentNode.next === 'function'
        ? this.currentNode.next(this.state)
        : this.currentNode?.next;

    const actionAfter = this.pendingAction;

    if (nextId) {
      this.start(nextId);
      if (actionAfter && !this.pendingAction) {
        this.pendingAction = actionAfter;
      }
      return;
    }

    this.close();
    if (actionAfter) {
      actionAfter();
    }
  }

  handleChoiceShortcut(index) {
    if (!this.isOpen || this.isTyping) return false;
    const choices = this.getVisibleChoices();
    if (index >= 0 && index < choices.length) {
      const btn = this.el.choices.children[index] || null;
      this.activateChoice(choices[index], btn);
      return true;
    }
    return false;
  }

  close() {
    this.clearTimer();
    this.isOpen = false;
    this.isTyping = false;
    this.currentNode = null;
    this.pendingAction = null;
    this.currentTextNode = null;
    this.el.box.classList.add('hidden');
    this.el.choices.replaceChildren();
    this.el.choices.classList.add('hidden');
  }

  clearTimer() {
    if (this.typeTimer !== null) {
      window.clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
  }

  destroy() {
    this.close();
    this.hideFaacInspect();
    this.hideFirefoxGlitch();
    this.el.box.removeEventListener('click', this._onBoxClick);
    this.el.faacClose.removeEventListener('click', this._onFaacCloseClick);
    this.el.firefoxClose.removeEventListener('click', this._onFirefoxCloseClick);
  }
}
