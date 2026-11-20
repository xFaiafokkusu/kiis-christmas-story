/**
 * Manages scene backgrounds, procedural winter canvas artwork, and clickable hotspots.
 */
export class SceneManager {
  /**
   * @param {object} options
   * @param {import('./GameState.js').GameState} options.state
   * @param {Record<string, object>} options.scenes
   * @param {Record<string, object>} options.items
   * @param {import('./DialogueManager.js').DialogueManager} options.dialogue
   * @param {object} options.elements
   * @param {() => void} options.onCompleteGame
   */
  constructor({ state, scenes, items, dialogue, elements, onCompleteGame }) {
    this.state = state;
    this.scenes = scenes;
    this.items = items;
    this.dialogue = dialogue;
    this.el = elements;
    this.onCompleteGame = onCompleteGame;

    this.activeScene = null;
    this.snowflakes = Array.from({ length: 48 }, () => ({
      x: Math.random() * 960,
      y: Math.random() * 540,
      r: 1 + Math.random() * 2.4,
      speed: 0.45 + Math.random() * 0.85,
      drift: (Math.random() - 0.5) * 0.45,
    }));
    this.rafId = null;
    this.startAnimationLoop();
  }

  loadScene(sceneId) {
    const scene = this.scenes[sceneId];
    if (!scene) {
      console.warn(`Missing scene: "${sceneId}"`);
      return;
    }

    if (this.state.currentScene !== sceneId) {
      this.state.setScene(sceneId);
    }

    this.activeScene = scene;
    this.el.title.textContent = scene.title;

    if (scene.background) {
      this.el.backdrop.style.backgroundImage = `url("${scene.background}")`;
      this.el.backdrop.style.opacity = '1';
    } else {
      this.el.backdrop.style.backgroundImage = 'none';
      this.el.backdrop.style.opacity = '0';
    }

    this.renderHotspots();
  }

  renderHotspots() {
    if (!this.activeScene) return;
    this.el.hotspotsLayer.innerHTML = '';

    for (const hotspot of this.activeScene.hotspots) {
      if (typeof hotspot.condition === 'function' && !hotspot.condition(this.state)) {
        continue;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot';
      btn.style.left = `${hotspot.x}%`;
      btn.style.top = `${hotspot.y}%`;
      btn.style.width = `${hotspot.width}%`;
      btn.style.height = `${hotspot.height}%`;
      btn.setAttribute('aria-label', hotspot.label);

      const label = document.createElement('span');
      label.className = 'hotspot-label';
      label.textContent = hotspot.label;
      btn.appendChild(label);

      btn.addEventListener('click', () => this.handleHotspotClick(hotspot));
      this.el.hotspotsLayer.appendChild(btn);
    }
  }

  handleHotspotClick(hotspot) {
    if (this.dialogue.isOpen) return;

    const selectedId = this.state.selectedItem;
    if (selectedId) {
      const itemHandler = hotspot.onUseItem?.[selectedId];
      this.state.clearSelection();

      if (typeof itemHandler === 'function') {
        itemHandler(this.state, this.getEngineApi());
        this.renderHotspots();
        return;
      }
      if (typeof itemHandler === 'string') {
        this.dialogue.start(itemHandler);
        return;
      }

      const itemName = this.items[selectedId]?.name || 'that item';
      this.dialogue.showQuickLine(
        `Using the ${itemName} on ${hotspot.label} doesn't seem to do anything.`
      );
      return;
    }

    if (typeof hotspot.onInteract === 'function') {
      hotspot.onInteract(this.state, this.getEngineApi());
      this.renderHotspots();
      return;
    }

    const dialogueId =
      typeof hotspot.getDialogueId === 'function'
        ? hotspot.getDialogueId(this.state)
        : hotspot.dialogueId;

    if (dialogueId) {
      this.dialogue.start(dialogueId);
    }
  }

  getEngineApi() {
    return {
      dialogue: this.dialogue,
      loadScene: (id) => this.loadScene(id),
      refreshScene: () => this.renderHotspots(),
      completeGame: () => this.onCompleteGame(),
    };
  }

  startAnimationLoop() {
    const ctx = this.el.canvas.getContext('2d');
    const render = (time) => {
      this.drawSceneCanvas(ctx, time || 0);
      this.rafId = window.requestAnimationFrame(render);
    };
    this.rafId = window.requestAnimationFrame(render);
  }

  drawSceneCanvas(ctx, time) {
    const width = this.el.canvas.width;
    const height = this.el.canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (!this.activeScene || this.activeScene.background) {
      // If the author supplied custom image art, overlay subtle snow only.
      this.updateAndDrawSnow(ctx, width, height, 0.35);
      return;
    }

    if (this.activeScene.theme === 'cozy_study') {
      this.drawCozyStudy(ctx, width, height, time);
    } else {
      this.drawSnowyPorch(ctx, width, height, time);
    }
  }

  drawSnowyPorch(ctx, w, h, time) {
    // Night sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#091128');
    sky.addColorStop(0.6, '#16284d');
    sky.addColorStop(1, '#263b64');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Aurora glow
    const aurora = ctx.createRadialGradient(w * 0.28, h * 0.22, 20, w * 0.28, h * 0.22, 280);
    aurora.addColorStop(0, 'rgba(94, 234, 212, 0.16)');
    aurora.addColorStop(1, 'rgba(94, 234, 212, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, w, h);

    // Moon
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(140, 88, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c1836';
    ctx.beginPath();
    ctx.arc(152, 82, 26, 0, Math.PI * 2);
    ctx.fill();

    // Stars
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 24; i += 1) {
      const sx = ((i * 137) % (w - 40)) + 20;
      const sy = ((i * 73) % 180) + 18;
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Background pine trees
    const drawPine = (cx, baseY, treeH) => {
      ctx.fillStyle = '#14362d';
      ctx.beginPath();
      ctx.moveTo(cx, baseY - treeH);
      ctx.lineTo(cx - treeH * 0.35, baseY);
      ctx.lineTo(cx + treeH * 0.35, baseY);
      ctx.closePath();
      ctx.fill();
    };
    drawPine(80, 390, 175);
    drawPine(185, 405, 195);
    drawPine(300, 395, 155);
    drawPine(885, 405, 185);

    // Snowy ground
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.moveTo(0, 385);
    ctx.quadraticCurveTo(w * 0.35, 360, w, 392);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Cabin structure (right side)
    ctx.fillStyle = '#4a2c1d';
    ctx.fillRect(465, 145, 375, 275);
    // Log slats
    ctx.strokeStyle = '#331c11';
    ctx.lineWidth = 2;
    for (let y = 168; y < 415; y += 24) {
      ctx.beginPath();
      ctx.moveTo(465, y);
      ctx.lineTo(840, y);
      ctx.stroke();
    }
    // Roof with snow cap
    ctx.fillStyle = '#2d1a12';
    ctx.beginPath();
    ctx.moveTo(435, 158);
    ctx.lineTo(655, 55);
    ctx.lineTo(875, 158);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eff6ff';
    ctx.beginPath();
    ctx.moveTo(430, 158);
    ctx.lineTo(655, 46);
    ctx.lineTo(880, 158);
    ctx.lineTo(856, 168);
    ctx.lineTo(655, 70);
    ctx.lineTo(454, 168);
    ctx.closePath();
    ctx.fill();

    // Warm window
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(720, 215, 76, 78);
    ctx.strokeStyle = '#3b2114';
    ctx.lineWidth = 4;
    ctx.strokeRect(720, 215, 76, 78);
    ctx.beginPath();
    ctx.moveTo(758, 215);
    ctx.lineTo(758, 293);
    ctx.moveTo(720, 254);
    ctx.lineTo(796, 254);
    ctx.stroke();

    // Cabin front door (matches hotspot x:56%, y:30%, w:15%, h:48%)
    ctx.fillStyle = this.state.getFlag('doorUnlocked') ? '#6d4c3d' : '#5b3423';
    ctx.fillRect(548, 175, 126, 245);
    ctx.strokeStyle = '#2c170e';
    ctx.lineWidth = 4;
    ctx.strokeRect(548, 175, 126, 245);
    // Wreath on door
    ctx.strokeStyle = '#2d6a4f';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(611, 245, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.arc(611, 267, 5, 0, Math.PI * 2);
    ctx.fill();
    // Brass doorknob
    ctx.fillStyle = '#f4c95d';
    ctx.beginPath();
    ctx.arc(656, 305, 6, 0, Math.PI * 2);
    ctx.fill();

    // Glowing snowdrift (matches hotspot x:12%, y:66%, w:22%, h:20%)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(222, 425, 96, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!this.state.getFlag('foundKey')) {
      const pulse = 0.45 + 0.35 * Math.sin(time / 300);
      ctx.fillStyle = `rgba(244, 201, 93, ${pulse})`;
      ctx.beginPath();
      ctx.arc(232, 412, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Messenger Elf (matches hotspot x:37%, y:48%, w:14%, h:36%)
    const bob = Math.sin(time / 240) * 2;
    // Boots & legs
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(408, 395, 12, 26);
    ctx.fillRect(426, 395, 12, 26);
    // Green coat
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.roundRect(398, 326 + bob, 50, 74, 10);
    ctx.fill();
    // Red scarf
    ctx.fillStyle = '#c1121f';
    ctx.fillRect(402, 322 + bob, 42, 12);
    // Head
    ctx.fillStyle = '#fde2c4';
    ctx.beginPath();
    ctx.arc(423, 302 + bob, 20, 0, Math.PI * 2);
    ctx.fill();
    // Elf hat
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.moveTo(401, 294 + bob);
    ctx.lineTo(426, 254 + bob);
    ctx.lineTo(445, 294 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4c95d';
    ctx.beginPath();
    ctx.arc(426, 254 + bob, 5, 0, Math.PI * 2);
    ctx.fill();

    // Falling snow
    this.updateAndDrawSnow(ctx, w, h, 0.85);
  }

  drawCozyStudy(ctx, w, h, time) {
    // Warm wooden interior walls
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#2e1b14');
    wall.addColorStop(0.75, '#46281c');
    wall.addColorStop(1, '#26140e');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Wooden floor
    ctx.fillStyle = '#331b12';
    ctx.fillRect(0, 410, w, 130);
    // Cozy rug
    ctx.fillStyle = '#8b1e2b';
    ctx.beginPath();
    ctx.ellipse(495, 455, 210, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f4c95d';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Frosted window
    ctx.fillStyle = '#13264d';
    ctx.fillRect(340, 90, 140, 140);
    ctx.strokeStyle = '#5c3828';
    ctx.lineWidth = 8;
    ctx.strokeRect(340, 90, 140, 140);

    // Hearth & fireplace (matches hotspot x:10%, y:40%, w:22%, h:42%)
    ctx.fillStyle = '#52525b';
    ctx.fillRect(92, 195, 200, 225);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(82, 185, 220, 22);
    // Firebox
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(128, 258, 128, 162, [50, 50, 0, 0]);
    ctx.fill();
    // Flickering flames
    const flicker = Math.sin(time / 110) * 6;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(156, 412);
    ctx.quadraticCurveTo(192, 295 + flicker, 228, 412);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(170, 412);
    ctx.quadraticCurveTo(192, 332 - flicker, 214, 412);
    ctx.fill();
    // Copper cocoa kettle
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(244, 384, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(244, 366, 14, Math.PI, 0);
    ctx.stroke();

    // Storybook Pedestal (matches hotspot x:47%, y:42%, w:22%, h:38%)
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(512, 290, 84, 130);
    ctx.fillStyle = '#784c2b';
    ctx.fillRect(486, 272, 136, 24);
    // Open book
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(494, 268);
    ctx.lineTo(554, 274);
    ctx.lineTo(614, 268);
    ctx.lineTo(604, 224);
    ctx.lineTo(554, 234);
    ctx.lineTo(504, 224);
    ctx.closePath();
    ctx.fill();
    // Magical glow on the book
    const bookGlow = 0.2 + 0.14 * Math.sin(time / 350);
    ctx.fillStyle = this.state.getFlag('storyRestored')
      ? `rgba(244, 201, 93, ${bookGlow + 0.25})`
      : `rgba(168, 218, 220, ${bookGlow})`;
    ctx.beginPath();
    ctx.arc(554, 244, 58, 0, Math.PI * 2);
    ctx.fill();

    // Door back to porch (matches hotspot x:80%, y:26%, w:14%, h:56%)
    ctx.fillStyle = '#5b3423';
    ctx.fillRect(768, 142, 128, 278);
    ctx.strokeStyle = '#2c170e';
    ctx.lineWidth = 4;
    ctx.strokeRect(768, 142, 128, 278);
    ctx.fillStyle = '#f4c95d';
    ctx.beginPath();
    ctx.arc(786, 286, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  updateAndDrawSnow(ctx, w, h, alpha) {
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    for (const flake of this.snowflakes) {
      flake.y += flake.speed;
      flake.x += flake.drift;
      if (flake.y > h) {
        flake.y = -4;
        flake.x = Math.random() * w;
      }
      if (flake.x < 0) flake.x = w;
      if (flake.x > w) flake.x = 0;

      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
