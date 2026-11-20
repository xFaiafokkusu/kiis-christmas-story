/**
 * Renders typewriter dialogue lines, speaker portraits, and branching choices.
 */
export class DialogueManager {
  /**
   * @param {object} options
   * @param {import('./GameState.js').GameState} options.state
   * @param {Record<string, object>} options.dialogues
   * @param {object} options.elements
   * @param {(sceneId: string) => void} options.onGotoScene
   * @param {() => void} options.onCompleteGame
   * @param {() => void} options.onRefreshScene
   */
  constructor({ state, dialogues, elements, onGotoScene, onCompleteGame, onRefreshScene }) {
    this.state = state;
    this.dialogues = dialogues;
    this.el = elements;
    this.onGotoScene = onGotoScene;
    this.onCompleteGame = onCompleteGame;
    this.onRefreshScene = onRefreshScene;

    this.isOpen = false;
    this.isTyping = false;
    this.currentNode = null;
    this.fullText = '';
    this.charIndex = 0;
    this.typeTimer = null;
    this.pendingSceneTransition = null;
    this.pendingCompletion = false;

    this.el.box.addEventListener('click', () => this.handleBoxAdvance());
  }

  /**
   * Opens a dialogue node defined in story.js by ID.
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

  /**
   * Displays a one-off narration or feedback line without needing a story.js entry.
   * @param {string} text
   * @param {string} [speaker]
   * @param {string} [portrait]
   */
  showQuickLine(text, speaker = 'Narrator', portrait = '❄') {
    this.showNode({
      speaker,
      portrait,
      text,
    });
  }

  showNode(node) {
    this.clearTimer();
    this.currentNode = node;
    this.isOpen = true;
    this.pendingSceneTransition = null;
    this.pendingCompletion = false;

    this.applyEffects(node);

    this.el.box.classList.remove('hidden');
    this.el.speaker.textContent = node.speaker || 'Narrator';
    this.el.portrait.textContent = node.portrait || '❄';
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
      if (this.charIndex >= this.fullText.length) {
        this.finishTyping();
      }
    }, 20);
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
      this.state.addItem(target.giveItem);
      changed = true;
    }
    if (target.removeItem) {
      this.state.removeItem(target.removeItem);
      changed = true;
    }
    if (typeof target.onEnter === 'function') {
      target.onEnter(this.state);
      changed = true;
    }
    if (target.gotoScene) {
      this.pendingSceneTransition = target.gotoScene;
    }
    if (target.completeGame) {
      this.pendingCompletion = true;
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
    if (choice.setFlags) {
      for (const [key, value] of Object.entries(choice.setFlags)) {
        this.state.setFlag(key, value);
      }
    }
    if (choice.giveItem) {
      this.state.addItem(choice.giveItem);
    }
    if (choice.removeItem) {
      this.state.removeItem(choice.removeItem);
    }

    this.onRefreshScene();

    if (choice.completeGame) {
      this.close();
      this.onCompleteGame();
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

    // If choices are displayed, wait for the player to pick one.
    if (this.getVisibleChoices().length > 0) {
      return;
    }

    const nextId =
      this.currentNode && typeof this.currentNode.next === 'function'
        ? this.currentNode.next(this.state)
        : this.currentNode?.next;

    const nextScene = this.pendingSceneTransition;
    const shouldComplete = this.pendingCompletion;

    if (nextId) {
      this.start(nextId);
      if (nextScene) {
        this.pendingSceneTransition = nextScene;
      }
      if (shouldComplete) {
        this.pendingCompletion = true;
      }
      return;
    }

    this.close();

    if (nextScene) {
      this.onGotoScene(nextScene);
    }
    if (shouldComplete) {
      this.onCompleteGame();
    }
  }

  handleChoiceShortcut(index) {
    if (!this.isOpen || this.isTyping) return false;
    const choices = this.getVisibleChoices();
    if (index >= 0 && index < choices.length) {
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
