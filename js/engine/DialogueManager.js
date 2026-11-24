/**
 * Handles typewriter dialogue trees, FAAC right-click inspections,
 * and glitched Firefox 4th-wall meta pop-ups.
 */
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
    this.charIndex = 0;
    this.typeTimer = null;
    this.pendingAction = null;
    this.faacHideTimer = null;
    this.firefoxHideTimer = null;

    this.el.box.addEventListener('click', () => this.handleBoxAdvance());
    this.el.faacClose.addEventListener('click', () => this.hideFaacInspect());
    this.el.firefoxClose.addEventListener('click', () => this.hideFirefoxGlitch());
  }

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
    this.el.faacTitle.textContent = title;
    this.el.faacText.textContent = text;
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

  showFirefoxGlitch(text) {
    this.audio.playFirefoxGlitch();
    this.el.firefoxText.textContent = text;
    this.el.firefoxBox.classList.remove('hidden');

    if (this.firefoxHideTimer) {
      window.clearTimeout(this.firefoxHideTimer);
    }
    this.firefoxHideTimer = window.setTimeout(() => this.hideFirefoxGlitch(), 8500);
  }

  hideFirefoxGlitch() {
    this.el.firefoxBox.classList.add('hidden');
    if (this.firefoxHideTimer) {
      window.clearTimeout(this.firefoxHideTimer);
      this.firefoxHideTimer = null;
    }
  }

  showNode(node) {
    this.clearTimer();
    this.currentNode = node;
    this.isOpen = true;
    this.pendingAction = null;

    this.applyEffects(node);

    this.el.box.classList.remove('hidden');
    this.el.speaker.textContent = node.speaker || 'Narrator';
    this.el.portrait.textContent = node.portrait || '🦊';
    this.el.choices.innerHTML = '';
    this.el.choices.classList.add('hidden');
    this.el.continueHint.classList.add('hidden');

    this.fullText = typeof node.text === 'function' ? node.text(this.state) : node.text || '';
    this.charIndex = 0;
    this.el.text.textContent = '';
    this.isTyping = true;

    if (!this.fullText) {
      this.finishTyping();
      return;
    }

    this.typeTimer = window.setInterval(() => {
      this.charIndex += 1;
      this.el.text.textContent = this.fullText.slice(0, this.charIndex);
      if (this.charIndex % 3 === 1) {
        this.audio.playTypeBlip();
      }
      if (this.charIndex >= this.fullText.length) {
        this.finishTyping();
      }
    }, 18);
  }

  applyEffects(target) {
    let changed = false;

    if (target.setFlags) {
      for (const [key, value] of Object.entries(target.setFlags)) {
        this.state.setFlag(key, value);
      }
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
        showFirefoxGlitch: (m) => this.showFirefoxGlitch(m),
      });
      changed = true;
    }
    if (target.loseLeg) {
      this.audio.playLegLost();
      this.onToast('Mod Strike! Lost 1 Leg (-1 🦵)');
      const banned = this.state.loseLeg();
      if (banned) {
        this.close();
        return;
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

    if (changed) {
      this.onRefreshScene();
    }
  }

  finishTyping() {
    this.clearTimer();
    this.isTyping = false;
    this.el.text.textContent = this.fullText;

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
    this.el.choices.innerHTML = '';
    choices.forEach((choice, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = `${index + 1}. ${choice.text}`;
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.audio.playClick();
        this.selectChoice(choice);
      });
      this.el.choices.appendChild(btn);
    });
    this.el.choices.classList.remove('hidden');
  }

  selectChoice(choice) {
    if (typeof choice.action === 'function') {
      choice.action(this.state);
    }
    this.applyEffects(choice);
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
      this.audio.playClick();
      this.selectChoice(choices[index]);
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
    this.el.box.classList.add('hidden');
    this.el.choices.innerHTML = '';
    this.el.choices.classList.add('hidden');
  }

  clearTimer() {
    if (this.typeTimer !== null) {
      window.clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
  }
}
