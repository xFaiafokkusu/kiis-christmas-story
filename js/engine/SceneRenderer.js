/**
 * ============================================================================
 * SceneRenderer.js — HTML5 2D Canvas Artwork Engine (960×540)
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Draws all 8 rooms, characters (including our custom Kiichan sprite,
 *   Navi-FAAC fairy, Gustavo, and ANTonio), animated snow, laser grids,
 *   arcade cabinets, and terminals onto the 960×540 `<canvas>` at ~30 FPS.
 *   Uses `RunRandomizer.js` so props visually move to their shuffled slots!
 *
 * HOW IT CONNECTS:
 *   Owned by `SceneManager.js`, which calls `renderer.draw(ctx, scene, state, time, dt)`
 *   on each animation tick.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Painter's Algorithm — drawing background -> midground -> foreground -> snow
 *      so closer objects naturally overlap farther ones.
 *   2. `ctx.save()` & `ctx.restore()` — isolating transforms, clipping paths,
 *      and `lineWidth` changes so one prop doesn't corrupt the next.
 *   3. Path Batching — grouping many lines/circles into ONE `beginPath()` +
 *      `stroke()`/`fill()` call (see `drawSnow`, `drawTrapdoorTunnel`).
 *   4. Resource Caching — creating gradients once and hoisting constant arrays
 *      outside the 30 FPS draw loop so garbage collection stays low.
 *   5. Trigonometry (`Math.sin`, `Math.cos`) — smooth hovering, blinking, and
 *      waving animations driven by elapsed `time`.
 * ============================================================================
 */

import {
  getExitDestination,
  getHotspotBounds,
  TASK_MINIGAME_META,
} from './RunRandomizer.js';

const SCENE_NAV_LABELS = {
  discord_hub: '#general',
  meme_archive: '#memes-and-archive',
  voice_lounge: '#voice-lounge',
  studio_locker: '#stream-studio',
};

// Static color/icon tables hoisted out of 30 FPS draw methods to avoid per-frame allocations.
const HUB_EMOTES = ['❄️', '🦊', '🎄', '✨'];
const ARCADE_BUTTONS = ['#22d3ee', '#facc15', '#ec4899'];
const BOOK_SPINES = ['#334155', '#475569', '#1e3a8a', '#312e81', '#3f6212'];
const TERMINAL_FOLDERS = ['#38bdf8', '#facc15', '#f472b6'];
const TERMINAL_BUTTONS = ['#38bdf8', '#facc15', '#34d399'];
const BACKROOMS_LOG_BARS = ['#facc15', '#38bdf8', '#f472b6', '#e2e8f0'];
const DEFAULT_GUSTAVO_POS = { x: 80, y: 4, width: 10, height: 13 };
const DEFAULT_ANTONIO_POS = { x: 29, y: 82, width: 12, height: 13 };

export class SceneRenderer {
  constructor() {
    // Pre-seed 44 snowflakes with randomized positions, speeds, and horizontal drift.
    this.snowflakes = Array.from({ length: 44 }, () => ({
      x: Math.random() * 960,
      y: Math.random() * 540,
      r: 1 + Math.random() * 2.2,
      speed: 0.45 + Math.random() * 0.85,
      drift: (Math.random() - 0.5) * 0.4,
    }));

    // Cached gradients (CanvasGradient objects are expensive to allocate 30x/sec).
    this._hubSkyGrad = null;
    this._studioBgGrad = null;
    this._kiiHairGrad = null;
    this._kiiTailGrad = null;
    this._faacAuraGrad = null;
  }

  /**
   * Converts percentage-based hotspot coordinates (0–100%) into 960×540 canvas pixels.
   */
  pxBounds(sceneId, id, fallback, state) {
    const b = getHotspotBounds(sceneId, { id, ...fallback }, state);
    const x = (b.x / 100) * 960;
    const y = (b.y / 100) * 540;
    const w = (b.width / 100) * 960;
    const h = (b.height / 100) * 540;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  }

  /**
   * Main render entry point called ~30 times per second by `SceneManager`.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {object | null} scene
   * @param {import('./GameState.js').GameState} state
   * @param {number} time - Timestamp in milliseconds from `requestAnimationFrame`.
   * @param {number} [dt=1/30] - Delta time in seconds since the previous drawn frame.
   */
  draw(ctx, scene, state, time, dt = 1 / 30) {
    const w = 960;
    const h = 540;

    if (!scene) {
      ctx.clearRect(0, 0, w, h);
      return;
    }

    if (scene.background) {
      // Custom image backdrops live in `#scene-backdrop` behind the canvas,
      // so we clear the canvas to transparent and only draw falling snow on top.
      ctx.clearRect(0, 0, w, h);
      this.drawSnow(ctx, w, h, 0.35, dt);
    } else {
      // Procedural rooms paint an opaque full-screen background rectangle,
      // so calling `clearRect` first would be redundant work.
      switch (scene.theme) {
        case 'discord_hub':
          this.drawDiscordHub(ctx, w, h, state, time, dt);
          break;
        case 'meme_archive':
          this.drawMemeArchive(ctx, w, h, state, time);
          break;
        case 'voice_lounge':
          this.drawVoiceLounge(ctx, w, h, state, time);
          break;
        case 'studio_locker':
          this.drawStudioLocker(ctx, w, h, state, time);
          break;
        case 'mod_sanctuary':
          this.drawModSanctuary(ctx, w, h, state, time);
          break;
        case 'trapdoor_tunnel':
          this.drawTrapdoorTunnel(ctx, w, h, state, time);
          break;
        case 'admin_tower':
          this.drawAdminTower(ctx, w, h, state, time);
          break;
        case 'backrooms':
          this.drawBackrooms(ctx, w, h, state, time);
          break;
        default:
          this.drawDiscordHub(ctx, w, h, state, time, dt);
          break;
      }
    }

    if (state.getFlag('gustavoPresentInScene') === scene.id) {
      this.drawGustavoPeek(ctx, state, time);
    }
    if (state.getFlag('antonioPresentInScene') === scene.id) {
      this.drawAntonioVisit(ctx, state, time);
    }
  }

  _drawStatue(ctx, cx, label) {
    // Sculpted golden shoulders & bust
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.roundRect(cx - 22, 180, 44, 88, [12, 12, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(cx - 18, 184, 34, 80, [10, 10, 0, 0]);
    ctx.fill();

    // Bust head + crown halo accent
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.arc(cx, 158, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx - 2, 156, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(cx - 7, 149, 5, 0, Math.PI * 2);
    ctx.fill();

    // Brass nameplate plaque
    ctx.fillStyle = '#92400e';
    ctx.fillRect(cx - 28, 283, 56, 18);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 28, 283, 56, 18);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, 296);
    ctx.textAlign = 'left';
  }

  _drawMiniStar(ctx, sx, sy, outerR, innerR, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / 4 - Math.PI / 2;
      const px = sx + Math.cos(angle) * r;
      const py = sy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  drawDiscordHub(ctx, w, h, state, time, dt = 1 / 30) {
    if (!this._hubSkyGrad) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0a1026');
      sky.addColorStop(0.65, '#19274b');
      sky.addColorStop(1, '#26385e');
      this._hubSkyGrad = sky;
    }
    ctx.fillStyle = this._hubSkyGrad;
    ctx.fillRect(0, 0, w, h);

    // Floating emote lanterns
    ctx.font = '18px sans-serif';
    for (let i = 0; i < 6; i += 1) {
      const lx = 90 + i * 155;
      const ly = 56 + Math.sin(time / 500 + i) * 7;
      ctx.fillStyle = 'rgba(244, 201, 93, 0.16)';
      ctx.beginPath();
      ctx.arc(lx, ly, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.fillText(HUB_EMOTES[i % HUB_EMOTES.length], lx - 10, ly + 6);
    }

    // Snowy town square floor
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.moveTo(0, 390);
    ctx.quadraticCurveTo(w * 0.5, 368, w, 392);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Kiichan (x:5%, y:44%, w:13%, h:36%)
    this.drawKiichanSprite(ctx, 110, 325, time);

    // Hovering Navi-FAAC fairy guide next to Kiichan (x:14%, y:22%, w:7%, h:18%)
    const fx = 170;
    const fy = 166 + Math.sin(time / 320) * 6;
    const flap = Math.sin(time / 95) * 4;
    const glowScale = (24 + Math.sin(time / 240) * 3) / 24;

    if (!this._faacAuraGrad) {
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
      aura.addColorStop(0, 'rgba(250, 204, 21, 0.85)');
      aura.addColorStop(0.45, 'rgba(34, 211, 238, 0.42)');
      aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
      this._faacAuraGrad = aura;
    }
    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(glowScale, glowScale);
    ctx.fillStyle = this._faacAuraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Translucent fairy wings
    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.beginPath();
    ctx.ellipse(fx - 11, fy - 5 - flap * 0.4, 9, 4.5, -0.45, 0, Math.PI * 2);
    ctx.ellipse(fx + 11, fy - 5 - flap * 0.4, 9, 4.5, 0.45, 0, Math.PI * 2);
    ctx.ellipse(fx - 8, fy + 4 + flap * 0.3, 6.5, 3.2, 0.35, 0, Math.PI * 2);
    ctx.ellipse(fx + 8, fy + 4 + flap * 0.3, 6.5, 3.2, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Bright fairy core & mini name tag
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(fx, fy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = 'rgba(7, 13, 30, 0.84)';
    ctx.fillRect(fx - 20, fy + 16, 40, 15);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FAAC', fx, fy + 27);
    ctx.textAlign = 'left';

    // 4th-Wall Firefox Frame Tear in upper-right sky (x:81%, y:5%, w:15%, h:12%)
    ctx.fillStyle = '#070b17';
    ctx.fillRect(778, 27, 144, 65);
    ctx.strokeStyle = Math.sin(time / 130) > 0 ? '#22d3ee' : '#f472b6';
    ctx.lineWidth = 2;
    ctx.strokeRect(778, 27, 144, 65);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
    ctx.fillRect(784 + Math.sin(time / 90) * 4, 34, 62, 6);
    ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
    ctx.fillRect(838 - Math.cos(time / 110) * 4, 78, 74, 5);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('🦊 [FIREFOX.EXE]', 792, 56);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px monospace';
    ctx.fillText('Show crafted items!', 792, 72);

    // Announcement Board (x:22%, y:16%, w:22%, h:32%)
    const powered = Boolean(state.getFlag('hubPowerRestored'));
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(214, 90, 206, 166);
    ctx.strokeStyle = powered ? '#f4c95d' : '#475569';
    ctx.lineWidth = 4;
    ctx.strokeRect(214, 90, 206, 166);
    ctx.fillStyle = powered ? '#0f172a' : '#090d16';
    ctx.fillRect(225, 102, 184, 142);
    ctx.fillStyle = powered ? '#34d399' : '#ef4444';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(powered ? 'STATUS: LIVE!' : 'ERR 404: LOCKED', 244, 146);
    ctx.fillStyle = powered ? '#fef08a' : '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText(powered ? 'Holiday Stream in 3h' : 'Power link severed...', 244, 178);

    // BQ & sir Grass golden statues (x:47%, y:20%, w:17%, h:38%)
    ctx.fillStyle = '#451a03';
    ctx.fillRect(448, 276, 168, 36);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(454, 268, 156, 12);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(448, 276, 168, 36);
    this._drawStatue(ctx, 494, 'BQ');
    this._drawStatue(ctx, 570, 'sir Grass');

    // Fairy-lit server rack (x:67%, y:20%, w:13%, h:42%)
    const rackSearched = Boolean(state.getFlag('searched_hub_server_rack'));
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(646, 112, 118, 218);
    ctx.strokeStyle = rackSearched ? '#334155' : '#64748b';
    ctx.strokeRect(646, 112, 118, 218);
    for (let y = 132; y < 318; y += 26) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(658, y, 94, 16);
      const blink = Math.sin(time / 200 + y) > 0;
      ctx.fillStyle = !rackSearched && blink ? '#f4c95d' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(668, y + 8, 3, 0, Math.PI * 2);
      ctx.arc(740, y + 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Holiday Supply Crate (x:83%, y:28%, w:13%, h:22%)
    this.drawSupplyCrate(ctx, 798, 154, 122, 112, {
      searched: Boolean(state.getFlag('searched_hub_gift_crate')),
      label: 'SUPPLY CRATE',
      festive: true,
    });

    // Snowy cable pile (x:83%, y:56%, w:14%, h:21%)
    this.drawSnowCablePile(
      ctx,
      862,
      362,
      Boolean(state.getFlag('searched_hub_cable_pile')),
      time
    );

    // Lobby Trapdoor (randomized floor slot)
    const trap = this.pxBounds(
      'discord_hub',
      'hub_trapdoor',
      { x: 39, y: 63, width: 14, height: 15 },
      state
    );
    const isMeta = state.loopCount > 1 || state.meta.endingsUnlocked.length > 0;
    const hatchUnlocked = Boolean(state.getFlag('trapdoorUnlocked'));
    this.drawTrapdoorHatch(ctx, trap.x, trap.y, trap.w, trap.h, {
      unlocked: hatchUnlocked,
      isMeta,
      time,
    });

    // Dynamic bottom channel exits
    const leftDest = SCENE_NAV_LABELS[getExitDestination('discord_hub', 'left', state)];
    const rightDest = SCENE_NAV_LABELS[getExitDestination('discord_hub', 'right', state)];
    this.drawNavSign(ctx, 20, 450, 236, 56, `<- ${leftDest}`);
    this.drawNavSign(ctx, 704, 450, 236, 56, `${rightDest} ->`);

    this.drawSnow(ctx, w, h, 0.78, dt);
  }

  drawMemeArchive(ctx, w, h, state, time) {
    ctx.fillStyle = '#121324';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d1f36';
    ctx.fillRect(0, 380, w, 160);

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, w - 44, h - 44);

    // Archive Task Panel (x:8%, y:8%, w:24%, h:15%)
    const archTaskId = state?.run?.layout?.stationTasks?.archive_task_panel;
    const archDone = Boolean(state.getFlag('archiveTaskDone'));
    const archLabel = (archTaskId && TASK_MINIGAME_META[archTaskId]?.shortLabel) || 'TASK';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(76, 44, 230, 80);
    ctx.strokeStyle = archDone ? '#34d399' : '#22d3ee';
    ctx.lineWidth = 2;
    ctx.strokeRect(76, 44, 230, 80);
    ctx.fillStyle = archDone ? '#6ee7b7' : '#a5f3fc';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(archDone ? '[TASK DONE]' : `[TASK: ${archLabel}]`, 92, 90);

    // Koyi text-chat cosplay corner (x:39%, y:6%, w:22%, h:13%)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(374, 32, 211, 70);
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.strokeRect(374, 32, 211, 70);
    ctx.save();
    ctx.translate(418, 64);
    ctx.scale(0.5, 0.5);
    this.drawCharacterSprite(ctx, 0, 0, '#a855f7', '#f5d0fe', 'Koyi');
    ctx.restore();
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('COSPLAY TEXT NOOK', 456, 56);
    ctx.fillStyle = '#c084fc';
    ctx.font = '10px monospace';
    ctx.fillText('[#text-chat only]', 456, 74);
    ctx.fillText('(never joins VC)', 456, 90);

    // Pinned "Deleted User" Discord note (x:64%, y:6%, w:18%, h:12%)
    ctx.fillStyle = '#1e1f22';
    ctx.fillRect(614, 32, 173, 65);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(614, 32, 173, 65);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(632, 54, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('Deleted User', 647, 52);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px monospace';
    ctx.fillText('07/11/2021', 647, 64);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px sans-serif';
    ctx.fillText('faac is forever...', 624, 84);

    // Subtle sticky note next to pin hinting EGGS
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(790, 42, 12, 14);
    ctx.fillStyle = '#78350f';
    ctx.font = 'bold 6px monospace';
    ctx.fillText('EGG', 791, 51);

    // "MEETING THE REAL SEED" magazine Easter egg (x:84%, y:6%, w:11%, h:13%)
    this.drawSeedMagazineProp(ctx, 806, 32, 106, 70);

    // aneno & Timeless counter
    const desk = this.pxBounds(
      'meme_archive',
      'aneno_grasshiro_desk',
      { x: 8, y: 34, width: 22, height: 42 },
      state
    );
    ctx.fillStyle = '#312e81';
    ctx.fillRect(desk.x + 4, desk.y + 92, desk.w - 8, 114);
    this.drawCharacterSprite(ctx, desk.cx - 46, desk.y + 62, '#10b981', '#a7f3d0', 'aneno');
    this.drawCharacterSprite(ctx, desk.cx + 46, desk.y + 62, '#22c55e', '#fde68a', 'Timeless');

    // sans & kasako stall
    const stall = this.pxBounds(
      'meme_archive',
      'sans_kasako_stall',
      { x: 39, y: 34, width: 22, height: 42 },
      state
    );
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(stall.x + 4, stall.y + 20, stall.w - 8, 188);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 3;
    ctx.strokeRect(stall.x + 4, stall.y + 20, stall.w - 8, 188);
    this.drawCharacterSprite(ctx, stall.cx - 44, stall.y + 82, '#38bdf8', '#e0f2fe', 'sans');
    this.drawCharacterSprite(ctx, stall.cx + 44, stall.y + 82, '#ec4899', '#fbcfe8', 'kasako');

    // Archival Shelf + Vault Crate column
    const shelf = this.pxBounds(
      'meme_archive',
      'archive_vod_shelf',
      { x: 70, y: 20, width: 22, height: 34 },
      state
    );
    this.drawArchiveShelf(
      ctx,
      shelf.x + 6,
      shelf.y + 6,
      shelf.w - 12,
      shelf.h - 12,
      Boolean(state.getFlag('searched_archive_vod_shelf'))
    );

    const crate = this.pxBounds(
      'meme_archive',
      'meme_crate',
      { x: 70, y: 58, width: 22, height: 20 },
      state
    );
    const vaultLabel = Math.sin(time / 240) > 0 ? 'VAULT CRATE' : 'HIDDEN STASH';
    this.drawSupplyCrate(ctx, crate.x + 10, crate.y + 6, crate.w - 20, crate.h - 12, {
      searched: Boolean(state.getFlag('searched_meme_crate')),
      label: vaultLabel,
      festive: false,
    });

    const backDest = SCENE_NAV_LABELS[getExitDestination('meme_archive', 'back', state)];
    const sideDest = SCENE_NAV_LABELS[getExitDestination('meme_archive', 'side', state)];
    this.drawNavSign(ctx, 28, 450, 224, 56, `<- ${backDest}`);
    this.drawNavSign(ctx, 696, 450, 236, 56, `${sideDest} ->`);
  }

  drawVoiceLounge(ctx, w, h, state, time) {
    ctx.fillStyle = '#18142c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#251d42';
    ctx.fillRect(0, 392, w, 148);

    for (let i = 0; i < 22; i += 1) {
      const barH = 18 + Math.abs(Math.sin(time / 180 + i * 0.7)) * 42;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(88, 101, 242, 0.55)' : 'rgba(244, 114, 182, 0.45)';
      ctx.fillRect(42 + i * 40, 26, 26, barH);
    }

    // DJ bossman booth
    const booth = this.pxBounds(
      'voice_lounge',
      'dj_bossman_gava',
      { x: 6, y: 28, width: 20, height: 46 },
      state
    );
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(booth.x + 4, booth.y + 104, booth.w - 8, 126);
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2;
    ctx.strokeRect(booth.x + 4, booth.y + 104, booth.w - 8, 126);
    this.drawCharacterSprite(ctx, booth.cx, booth.y + 72, '#22c55e', '#bbf7d0', 'bossman');

    // TETR.IO Arcade Cabinet
    const tet = this.pxBounds(
      'voice_lounge',
      'tetrio_cabinet',
      { x: 29, y: 28, width: 20, height: 46 },
      state
    );
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(tet.x + 14, tet.y + 14, tet.w - 28, tet.h - 24);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.strokeRect(tet.x + 14, tet.y + 14, tet.w - 28, tet.h - 24);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(tet.x + 22, tet.y + 18, tet.w - 44, 24);
    ctx.fillStyle = '#082f49';
    ctx.fillRect(tet.x + 28, tet.y + 48, tet.w - 56, 102);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tet.x + 28, tet.y + 48, tet.w - 56, 102);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(tet.cx - 24, tet.y + 82, 22, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(tet.cx - 2, tet.y + 82, 22, 22);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(tet.cx - 2, tet.y + 104, 22, 22);

    // Arcade joystick & buttons
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(tet.x + 24, tet.y + 160, tet.w - 48, 28);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(tet.cx - 38, tet.y + 164, 4, 14);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(tet.cx - 36, tet.y + 163, 5, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < ARCADE_BUTTONS.length; i += 1) {
      ctx.fillStyle = ARCADE_BUTTONS[i];
      ctx.beginPath();
      ctx.arc(tet.cx + 10 + i * 16, tet.y + 174, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TETR.IO', tet.cx, tet.y + 34);
    ctx.textAlign = 'left';

    // Lounge Supply Table
    const table = this.pxBounds(
      'voice_lounge',
      'lounge_snack_table',
      { x: 52, y: 46, width: 20, height: 28 },
      state
    );
    this.drawSnackTable(
      ctx,
      table.x + 10,
      table.y + 20,
      table.w - 20,
      table.h - 26,
      Boolean(state.getFlag('searched_lounge_snack_table')),
      time
    );

    // Striker & Orlando Sanctuary Gate (fixed far right)
    ctx.fillStyle = state.getFlag('sanctuaryGateOpen') ? '#064e3b' : '#3b0764';
    ctx.fillRect(726, 126, 194, 270);
    ctx.strokeStyle = '#f4c95d';
    ctx.lineWidth = 2;
    ctx.strokeRect(726, 126, 194, 270);
    if (!state.getFlag('sanctuaryGateOpen')) {
      this.drawCharacterSprite(ctx, 774, 252, '#ef4444', '#fecaca', 'Striker');
      this.drawCharacterSprite(ctx, 864, 252, '#f59e0b', '#fef3c7', 'Orlando');
    } else {
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('GATE OPEN', 784, 264);
    }

    const backDest = SCENE_NAV_LABELS[getExitDestination('voice_lounge', 'back', state)];
    const sideDest = SCENE_NAV_LABELS[getExitDestination('voice_lounge', 'side', state)];
    this.drawNavSign(ctx, 28, 450, 224, 56, `<- ${backDest}`);
    this.drawNavSign(ctx, 356, 450, 254, 56, `${sideDest} ->`);
  }

  drawStudioLocker(ctx, w, h, state, time) {
    if (!this._studioBgGrad) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1e1310');
      bg.addColorStop(1, '#362018');
      this._studioBgGrad = bg;
    }
    ctx.fillStyle = this._studioBgGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#291711';
    ctx.fillRect(0, 404, w, 136);

    // Orlando & Kasako ASCII Lore Banners (left top)
    ctx.fillStyle = '#090d16';
    ctx.fillRect(52, 86, 184, 174);
    ctx.strokeStyle = '#f4c95d';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 86, 184, 174);
    ctx.fillStyle = '#a5f3fc';
    ctx.font = '11px monospace';
    ctx.fillText(' /\\_/\\  ORLANDO &', 68, 128);
    ctx.fillText('( ^.^ )  KASAKO', 68, 148);
    ctx.fillText('LORE ARCHIVE WALL', 68, 188);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText('07/09: SAPAKAN TAYO', 68, 224);
    ctx.fillText('       GRASS', 68, 238);

    // Studio Prop Locker (left bottom)
    this.drawPropLocker(ctx, 52, 290, 184, 118, {
      searched: Boolean(state.getFlag('searched_studio_supply_crate')),
    });

    // Stream Key Decryption Console (shuffled slot)
    const sk = this.pxBounds(
      'studio_locker',
      'stream_key_console',
      { x: 28, y: 28, width: 20, height: 48 },
      state
    );
    const skTaskId = state?.run?.layout?.stationTasks?.stream_key_console;
    const skLabel = (skTaskId && TASK_MINIGAME_META[skTaskId]?.shortLabel) || 'STREAM KEY';
    this.drawTerminalRack(ctx, sk.x + 6, sk.y + 12, sk.w - 12, sk.h - 24, {
      accent: '#38bdf8',
      title: 'BROADCAST 01',
      sub: skLabel,
      done: Boolean(state.getFlag('streamKeyDecrypted')),
      mode: 'wave',
      time,
    });

    // Asset Locker Terminal (shuffled slot)
    const al = this.pxBounds(
      'studio_locker',
      'asset_locker_terminal',
      { x: 51, y: 28, width: 20, height: 48 },
      state
    );
    const alTaskId = state?.run?.layout?.stationTasks?.asset_locker_terminal;
    const alLabel = (alTaskId && TASK_MINIGAME_META[alTaskId]?.shortLabel) || 'SORT ASSETS';
    this.drawTerminalRack(ctx, al.x + 6, al.y + 12, al.w - 12, al.h - 24, {
      accent: '#f59e0b',
      title: 'ASSET TERMINAL',
      sub: alLabel,
      done: Boolean(state.getFlag('assetLockerSorted')),
      mode: 'folders',
      time,
    });

    // Automated Mod Bot Firewall (shuffled slot)
    const bot = this.pxBounds(
      'studio_locker',
      'mod_bot_firewall',
      { x: 74, y: 28, width: 20, height: 48 },
      state
    );
    const botTaskId = state?.run?.layout?.stationTasks?.mod_bot_firewall;
    const botLabel = (botTaskId && TASK_MINIGAME_META[botTaskId]?.shortLabel) || 'BOT CIRCUIT';
    this.drawTerminalRack(ctx, bot.x + 6, bot.y + 12, bot.w - 12, bot.h - 24, {
      accent: '#f43f5e',
      title: 'SECURITY NODE',
      sub: botLabel,
      done: Boolean(state.getFlag('botOverrideCleared')),
      mode: 'circuit',
      time,
    });

    const backDest = SCENE_NAV_LABELS[getExitDestination('studio_locker', 'back', state)];
    const sideDest = SCENE_NAV_LABELS[getExitDestination('studio_locker', 'side', state)];
    this.drawNavSign(ctx, 28, 450, 236, 56, `<- ${backDest}`);
    this.drawNavSign(ctx, 696, 450, 236, 56, `${sideDest} ->`);
  }

  drawModSanctuary(ctx, w, h, state, time) {
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#151c33';
    ctx.fillRect(0, 396, w, 144);

    const laserX = 120 + ((Math.sin(time / 700) + 1) / 2) * 720;
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(laserX, 0);
    ctx.lineTo(laserX, 396);
    ctx.stroke();

    // Sanctuary Audit Task Panel (x:6%, y:8%, w:24%, h:15%)
    const sancTaskId = state?.run?.layout?.stationTasks?.sanctuary_task_panel;
    const sancDone = Boolean(state.getFlag('sanctuaryTaskDone'));
    const sancLabel = (sancTaskId && TASK_MINIGAME_META[sancTaskId]?.shortLabel) || 'AUDIT';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(58, 44, 230, 80);
    ctx.strokeStyle = sancDone ? '#34d399' : '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 44, 230, 80);
    ctx.fillStyle = sancDone ? '#6ee7b7' : '#fef08a';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(sancDone ? '[AUDIT DONE]' : `[AUDIT: ${sancLabel}]`, 74, 90);

    // Miya & Raeka (shuffled slot)
    const mr = this.pxBounds(
      'mod_sanctuary',
      'miya_raeka_desk',
      { x: 6, y: 34, width: 21, height: 42 },
      state
    );
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(mr.x + 4, mr.y + 84, mr.w - 8, 124);
    this.drawCharacterSprite(ctx, mr.cx - 42, mr.y + 46, '#f472b6', '#fbcfe8', 'Miya');
    this.drawCharacterSprite(ctx, mr.cx + 42, mr.y + 46, '#06b6d4', '#cffafe', 'Raeka');

    // Orlando & nibarder (shuffled slot)
    const on = this.pxBounds(
      'mod_sanctuary',
      'orlando_nibarder_bench',
      { x: 30, y: 34, width: 21, height: 42 },
      state
    );
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(on.x + 4, on.y + 92, on.w - 8, 114);
    this.drawCharacterSprite(ctx, on.cx - 42, on.y + 54, '#f59e0b', '#fef3c7', 'Orlando');
    this.drawCharacterSprite(ctx, on.cx + 42, on.y + 54, '#3b82f6', '#dbeafe', 'nibarder');

    // FAAC Legacy Terminal (shuffled slot)
    const ft = this.pxBounds(
      'mod_sanctuary',
      'faac_legacy_terminal',
      { x: 54, y: 22, width: 21, height: 42 },
      state
    );
    this.drawTerminalRack(ctx, ft.x + 12, ft.y + 8, ft.w - 24, ft.h - 14, {
      accent: state.loopCount >= 3 ? '#22d3ee' : '#f59e0b',
      title: 'FAAC LEGACY',
      sub: state.getFlag('serverOverrideComplete') ? 'SYNCED' : 'TERMINAL',
      done: Boolean(state.getFlag('serverOverrideComplete')),
      mode: 'legacy',
      time,
    });

    // Glitched Floor Tile below FAAC terminal (uses cached completion stats)
    const tile = this.pxBounds(
      'mod_sanctuary',
      'glitched_floor_tile',
      { x: 56, y: 66, width: 17, height: 13 },
      state
    );
    const stats = state.getCompletionStats();
    this.drawGlitchedFloorTile(ctx, tile.x + 6, tile.y + 4, tile.w - 12, tile.h - 8, {
      open: stats.readyForBackrooms,
      time,
    });

    // Admin Tower Elevator (fixed far right)
    this.drawAdminElevator(ctx, 756, 126, 168, 270, {
      unlocked: Boolean(state.getFlag('elevatorUnlocked')),
      time,
    });

    this.drawNavSign(ctx, 36, 452, 220, 56, '<- #voice-lounge');
  }

  drawTrapdoorTunnel(ctx, w, h, _state, time) {
    ctx.fillStyle = '#040914';
    ctx.fillRect(0, 0, w, h);

    // Batch all 16 vertical cyber-grid lines into a single stroke() call.
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < w; x += 60) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();

    // Firefox Node (x:18%, y:28%, w:28%, h:46%)
    ctx.fillStyle = '#082f49';
    ctx.fillRect(178, 156, 260, 238);
    ctx.strokeStyle = Math.sin(time / 190) > 0 ? '#22d3ee' : '#f472b6';
    ctx.lineWidth = 3;
    ctx.strokeRect(178, 156, 260, 238);
    this.drawCharacterSprite(ctx, 308, 272, '#22d3ee', '#cffafe', 'Firefox');

    // Henry's Office Hatch (x:58%, y:24%, w:26%, h:52%)
    this.drawOfficeHatch(ctx, 560, 134, 244, 266, time);

    this.drawNavSign(ctx, 36, 452, 220, 56, '<- #general');
  }

  drawAdminTower(ctx, w, h, state, time) {
    ctx.fillStyle = '#090a12';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 398, w, 142);

    // Sterile corporate glass & neon trim
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 34, w - 88, 340);

    // Seed (x:14%, y:30%, w:24%, h:48%)
    const seedAllied = Boolean(state.getFlag('seedAllied'));
    ctx.fillStyle = seedAllied ? 'rgba(34, 197, 94, 0.22)' : 'rgba(22, 163, 74, 0.14)';
    ctx.fillRect(138, 166, 220, 244);
    this.drawCharacterSprite(
      ctx,
      248,
      284,
      seedAllied ? '#22c55e' : '#16a34a',
      '#dcfce7',
      seedAllied ? 'Seed (Ally)' : 'Seed (Mod Armor)'
    );

    // Henry & Automated Command Console (x:52%, y:24%, w:34%, h:54%)
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(504, 136, 316, 276);
    ctx.strokeStyle = Math.sin(time / 250) > 0 ? '#ef4444' : '#991b1b';
    ctx.lineWidth = 3;
    ctx.strokeRect(504, 136, 316, 276);
    this.drawCharacterSprite(ctx, 662, 250, '#dc2626', '#fecaca', 'Henry');
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('AUTOMATED CORP STREAM CONSOLE', 540, 366);

    this.drawNavSign(ctx, 36, 452, 220, 56, '<- #general');
  }

  drawBackrooms(ctx, w, h, _state, time) {
    // Endless yellow wallpapered digital labyrinth
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a16207';
    for (let x = 20; x < w; x += 64) {
      ctx.fillRect(x, 0, 6, 396);
    }
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(0, 396, w, 144);

    // Buzzing fluorescent ceiling panels
    const buzz = Math.sin(time / 70) > -0.7 ? '#fef9c3' : '#fde047';
    ctx.fillStyle = buzz;
    ctx.fillRect(120, 22, 180, 24);
    ctx.fillRect(420, 22, 180, 24);
    ctx.fillRect(710, 22, 160, 24);

    this.drawBackroomsStation(ctx, 42, 148, 156, 224, { title: 'CHAT LOGS', kind: 'logs', time });
    this.drawBackroomsStation(ctx, 222, 148, 156, 224, { title: 'DEV_SECRET.TXT', kind: 'dev', time });
    this.drawBackroomsStation(ctx, 582, 148, 156, 224, { title: 'ASCII GALLERY', kind: 'ascii', time });
    this.drawBackroomsStation(ctx, 762, 148, 156, 224, { title: 'CREDITS', kind: 'credits', time });

    // Center Minigame Arcade Cabinet (All 22 Minigames)
    const ax = 402;
    const ay = 132;
    const aw = 156;
    const ah = 240;
    const pulse = (Math.sin(time / 320) + 1) / 2;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ax, ay, aw, ah);
    ctx.strokeStyle = pulse > 0.5 ? '#22d3ee' : '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(ax, ay, aw, ah);

    // Arcade Marquee
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ax + 8, ay + 8, aw - 16, 30);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ax + 8, ay + 8, aw - 16, 30);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ARCADE', ax + 48, ay + 28);

    // CRT Screen
    ctx.fillStyle = '#020617';
    ctx.fillRect(ax + 12, ay + 48, aw - 24, 96);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(ax + 12, ay + 48, aw - 24, 96);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.65 + pulse * 0.35})`;
    ctx.font = 'bold 12px monospace';
    ctx.fillText('22 MINIGAMES', ax + 28, ay + 94);
    ctx.fillStyle = '#f472b6';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('SANDBOX READY', ax + 34, ay + 114);

    // Control deck: joystick + 3 buttons
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ax + 10, ay + 154, aw - 20, 26);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ax + 34, ay + 158, 4, 14);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(ax + 36, ay + 157, 5, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < ARCADE_BUTTONS.length; i += 1) {
      ctx.fillStyle = ARCADE_BUTTONS[i];
      ctx.beginPath();
      ctx.arc(ax + 84 + i * 20, ay + 167, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    this.drawNavSign(ctx, 36, 452, 220, 56, '<- #mod-sanctuary');
  }

  drawGustavoPeek(ctx, state, time) {
    const gPos =
      state?.run?.layout?.gustavoScene === 'mod_sanctuary' &&
      state?.run?.layout?.gustavoPos
        ? state.run.layout.gustavoPos
        : DEFAULT_GUSTAVO_POS;
    const gx = (gPos.x / 100) * 960;
    const gy = (gPos.y / 100) * 540;
    const gw = (gPos.width / 100) * 960;
    const gh = (gPos.height / 100) * 540;
    const bob = Math.sin(time / 650) * 1.5;

    // Dark ceiling vent frame blending into #mod-sanctuary
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(gx + 6, gy + 4, gw - 12, gh - 8);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(gx + 6, gy + 4, gw - 12, gh - 8);

    // Shadowed Gustavo peeking subtly inside the vent
    const cx = gx + gw / 2;
    const cy = gy + gh * 0.56 + bob;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();

    // Dark meme sunglasses + periodic laser-sweep glint
    ctx.fillStyle = '#020617';
    ctx.fillRect(cx - 10, cy - 4, 8, 5);
    ctx.fillRect(cx + 2, cy - 4, 8, 5);
    ctx.fillRect(cx - 2, cy - 3, 4, 2);

    const glint = (Math.sin(time / 900) + 1) / 2;
    if (glint > 0.72) {
      ctx.fillStyle = `rgba(248, 250, 252, ${(glint - 0.72) * 3})`;
      ctx.fillRect(cx - 8, cy - 3, 3, 2);
      ctx.fillRect(cx + 4, cy - 3, 3, 2);
    }

    // Horizontal vent slats batched into a single path
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 1; i <= 3; i += 1) {
      const sy = gy + 8 + ((gh - 18) * i) / 4;
      ctx.moveTo(gx + 9, sy);
      ctx.lineTo(gx + gw - 9, sy);
    }
    ctx.stroke();
  }

  drawAntonioVisit(ctx, state, time) {
    const aPos = state?.getFlag?.('antonioPos') || DEFAULT_ANTONIO_POS;
    const ax = (aPos.x / 100) * 960;
    const ay = (aPos.y / 100) * 540;
    const aw = (aPos.width / 100) * 960;
    const ah = (aPos.height / 100) * 540;
    const scurry = Math.sin(time / 520) * 12;
    const cx = ax + aw / 2 + scurry;
    const cy = ay + ah * 0.45;
    const facing = Math.cos(time / 520) >= 0 ? 1 : -1;

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Six animated little ant legs batched into one stroke
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = -1; i <= 1; i += 1) {
      const wiggle = Math.sin(time / 65 + i * 2.1) * 3;
      const lx = cx + i * 7;
      ctx.moveTo(lx, cy + 2);
      ctx.lineTo(lx - 5, cy + 10 + wiggle);
      ctx.moveTo(lx, cy + 2);
      ctx.lineTo(lx + 5, cy + 10 - wiggle);
    }
    ctx.stroke();

    // Abdomen, thorax, head
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(cx - facing * 13, cy - 1, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 6.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(cx + facing * 10, cy - 2, 6, 0, Math.PI * 2);
    ctx.fill();

    // Eyes & curved antennae
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + facing * 12, cy - 3.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + facing * 12, cy - 7);
    ctx.quadraticCurveTo(cx + facing * 17, cy - 15, cx + facing * 21, cy - 12);
    ctx.moveTo(cx + facing * 9, cy - 7);
    ctx.quadraticCurveTo(cx + facing * 12, cy - 16, cx + facing * 16, cy - 14);
    ctx.stroke();

    // Tiny festive Santa cap
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(cx + facing * 5, cy - 7);
    ctx.lineTo(cx + facing * 15, cy - 7);
    ctx.lineTo(cx + facing * 8, cy - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx + facing * 5 - (facing < 0 ? 10 : 0), cy - 8, 10, 2.5);
    ctx.beginPath();
    ctx.arc(cx + facing * 8, cy - 16, 2, 0, Math.PI * 2);
    ctx.fill();

    // Nameplate
    ctx.fillStyle = 'rgba(7, 13, 30, 0.86)';
    ctx.fillRect(cx - 28, cy + 14, 56, 15);
    ctx.fillStyle = '#fdba74';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ANTonio', cx, cy + 25);
    ctx.textAlign = 'left';
  }

  drawKiichanSprite(ctx, cx, cy, time) {
    const sway = Math.sin(time / 420) * 2.5;

    // 1. Simple rounded fox tail behind the boxy torso (translated so gradient can be cached!)
    if (!this._kiiTailGrad) {
      const tailGrad = ctx.createLinearGradient(-12, -12, 12, 16);
      tailGrad.addColorStop(0, '#e85a77');
      tailGrad.addColorStop(0.6, '#7e22ce');
      tailGrad.addColorStop(1, '#fce7d6');
      this._kiiTailGrad = tailGrad;
    }
    ctx.save();
    ctx.translate(cx + 26 + sway, cy + 28);
    ctx.rotate(-0.35);
    ctx.fillStyle = this._kiiTailGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Boxy pink-to-purple back hair block behind head & shoulders
    let hairGrad = this._kiiHairGrad;
    if (!hairGrad || cx !== 110 || cy !== 325) {
      hairGrad = ctx.createLinearGradient(cx, cy - 58, cx, cy + 26);
      hairGrad.addColorStop(0, '#e85a77');
      hairGrad.addColorStop(0.6, '#c026d3');
      hairGrad.addColorStop(1, '#6d28d9');
      if (cx === 110 && cy === 325) {
        this._kiiHairGrad = hairGrad;
      }
    }
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.roundRect(cx - 28, cy - 50, 56, 74, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 23, cy - 26);
    ctx.lineTo(cx - 24, cy + 18);
    ctx.moveTo(cx + 23, cy - 26);
    ctx.lineTo(cx + 24, cy + 18);
    ctx.stroke();

    // 3. Boxy rounded torso clipped to a pill silhouette (`ctx.clip()` restricts all inner fills)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 24, cy - 18, 48, 66, 10);
    ctx.clip();

    // Royal blue upper dress
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(cx - 24, cy - 18, 48, 36);

    // Black high-neck collar band
    ctx.fillStyle = '#111827';
    ctx.fillRect(cx - 24, cy - 18, 48, 9);

    // Gold trim line
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 24, cy - 10, 48, 2);

    // Aqua-cyan lower skirt band & white ruffle hem
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(cx - 24, cy + 18, 48, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 24, cy + 40, 48, 8);

    // Vertical dark-blue sash ribbon with gold tip on the right
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(cx + 6, cy - 2, 9, 46);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx + 6, cy + 41, 9, 3);
    ctx.restore();

    // Simple chest bow + 4-point gold star brooch
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 2);
    ctx.lineTo(cx - 12, cy - 8);
    ctx.lineTo(cx - 11, cy + 4);
    ctx.closePath();
    ctx.moveTo(cx, cy - 2);
    ctx.lineTo(cx + 12, cy - 8);
    ctx.lineTo(cx + 11, cy + 4);
    ctx.closePath();
    ctx.fill();
    this._drawMiniStar(ctx, cx, cy - 2, 6, 2.2, '#facc15');

    // 4. Triangular pink fox ears with dark tips & white inner triangles
    ctx.fillStyle = '#e85a77';
    ctx.beginPath();
    ctx.moveTo(cx - 19, cy - 50);
    ctx.lineTo(cx - 11, cy - 73);
    ctx.lineTo(cx - 2, cy - 54);
    ctx.moveTo(cx + 2, cy - 54);
    ctx.lineTo(cx + 11, cy - 73);
    ctx.lineTo(cx + 19, cy - 50);
    ctx.fill();

    // Dark brown ear tips
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 64);
    ctx.lineTo(cx - 11, cy - 73);
    ctx.lineTo(cx - 7, cy - 64);
    ctx.moveTo(cx + 7, cy - 64);
    ctx.lineTo(cx + 11, cy - 73);
    ctx.lineTo(cx + 14, cy - 64);
    ctx.fill();

    // White inner ear triangles
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy - 52);
    ctx.lineTo(cx - 11, cy - 63);
    ctx.lineTo(cx - 6, cy - 54);
    ctx.moveTo(cx + 6, cy - 54);
    ctx.lineTo(cx + 11, cy - 63);
    ctx.lineTo(cx + 15, cy - 52);
    ctx.fill();

    // 5. Round head (same r=20 at cy - 38 as drawCharacterSprite)
    ctx.fillStyle = '#fff1eb';
    ctx.beginPath();
    ctx.arc(cx, cy - 38, 20, 0, Math.PI * 2);
    ctx.fill();

    // Heterochromia eyes (red left, blue right)
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx - 6.5, cy - 36, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(cx + 6.5, cy - 36, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 7.5, cy - 37.5, 1.4, 1.4);
    ctx.fillRect(cx + 5.5, cy - 37.5, 1.4, 1.4);

    // Pink bangs cap + white hair streak + tiny gold star clips
    ctx.fillStyle = '#e85a77';
    ctx.beginPath();
    ctx.arc(cx, cy - 41, 20, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(cx + 14, cy - 37);
    ctx.lineTo(cx + 6, cy - 42);
    ctx.lineTo(cx, cy - 34);
    ctx.lineTo(cx - 6, cy - 42);
    ctx.lineTo(cx - 14, cy - 37);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 55);
    ctx.lineTo(cx - 12, cy - 37);
    ctx.stroke();

    this._drawMiniStar(ctx, cx - 13, cy - 46, 3.3, 1.2, '#facc15');
    this._drawMiniStar(ctx, cx + 11, cy - 46, 3.3, 1.2, '#facc15');

    // Simple heart ahoge on top
    ctx.strokeStyle = '#e85a77';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 58);
    ctx.bezierCurveTo(cx - 6, cy - 68, cx + 1, cy - 68, cx + 1, cy - 61);
    ctx.bezierCurveTo(cx + 1, cy - 68, cx + 8, cy - 66, cx + 2, cy - 58);
    ctx.stroke();

    // 6. Matching name tag pill
    ctx.fillStyle = 'rgba(7, 13, 30, 0.84)';
    ctx.fillRect(cx - 42, cy + 52, 84, 20);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Kiichan', cx, cy + 66);
    ctx.textAlign = 'left';
  }

  drawCharacterSprite(ctx, cx, cy, bodyColor, headColor, name) {
    // Body
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(cx - 24, cy - 18, 48, 66, 10);
    ctx.fill();

    // Head
    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.arc(cx, cy - 38, 20, 0, Math.PI * 2);
    ctx.fill();

    // Name tag pill
    ctx.fillStyle = 'rgba(7, 13, 30, 0.84)';
    ctx.fillRect(cx - 42, cy + 52, 84, 20);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, cx, cy + 66);
    ctx.textAlign = 'left';
  }

  drawSeedMagazineProp(ctx, x, y, w, h) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    const splitX = x + Math.round(w * 0.46);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(splitX, y + 4, w - (splitX - x) - 4, h - 22);

    const avX = x + Math.round(w * 0.24);
    const avY = y + Math.round(h * 0.34);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(avX - 8, avY - 4);
    ctx.lineTo(avX - 5, avY - 12);
    ctx.lineTo(avX - 1, avY - 6);
    ctx.moveTo(avX + 1, avY - 6);
    ctx.lineTo(avX + 5, avY - 12);
    ctx.lineTo(avX + 8, avY - 4);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(avX, avY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(avX - 7, avY + 7, 14, 16);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(avX - 1.5, avY + 8, 3, 8);

    ctx.fillStyle = '#0369a1';
    for (let i = 0; i < 5; i += 1) {
      const ly = y + 9 + i * 7;
      const lw = (i % 2 === 0 ? 0.42 : 0.32) * w;
      ctx.fillRect(splitX + 4, ly, lw, 2);
    }

    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 8px sans-serif';
    ctx.fillText('REAL SEED', x + 6, y + h - 8);
  }

  drawSupplyCrate(ctx, x, y, w, h, { searched = false, label = 'SUPPLY CRATE', festive = false } = {}) {
    ctx.save();
    const baseFill = searched ? '#44403c' : festive ? '#991b1b' : '#78350f';
    const plankEdge = searched ? '#292524' : festive ? '#7f1d1d' : '#451a03';
    const trimCol = searched ? '#78716c' : '#facc15';

    // Outer wooden/festive body & lid bevel
    ctx.fillStyle = baseFill;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x + 2, y + 2, w - 4, 10);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(x + 2, y + h - 10, w - 4, 8);

    // Horizontal plank grooves batched into one stroke
    ctx.strokeStyle = plankEdge;
    ctx.lineWidth = 2;
    const rows = Math.max(2, Math.floor(h / 28));
    ctx.beginPath();
    for (let i = 1; i < rows; i += 1) {
      const py = y + Math.round((h * i) / rows);
      ctx.moveTo(x + 5, py);
      ctx.lineTo(x + w - 5, py);
    }
    ctx.stroke();

    // Diagonal crate brace
    ctx.strokeStyle = searched ? 'rgba(120, 113, 108, 0.35)' : 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h - 8);
    ctx.lineTo(x + w - 8, y + 8);
    ctx.stroke();

    // Inner recessed frame + gold/iron border
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = plankEdge;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);

    // Corner metal brackets with rivets (no throwaway nested arrays)
    const b = 10;
    const rightX = x + w - b;
    const botY = y + h - b;
    ctx.fillStyle = trimCol;
    ctx.fillRect(x, y, b, b);
    ctx.fillRect(rightX, y, b, b);
    ctx.fillRect(x, botY, b, b);
    ctx.fillRect(rightX, botY, b, b);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(x + 4, y + 4, 2, 2);
    ctx.fillRect(rightX + 4, y + 4, 2, 2);
    ctx.fillRect(x + 4, botY + 4, 2, 2);
    ctx.fillRect(rightX + 4, botY + 4, 2, 2);

    // Festive ribbon or opened lid shadow
    if (festive && !searched) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.fillRect(x + Math.round(w / 2) - 4, y + 2, 8, h - 4);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(x + Math.round(w / 2) - 9, y + 4, 9, 4, -0.35, 0, Math.PI * 2);
      ctx.ellipse(x + Math.round(w / 2) + 9, y + 4, 9, 4, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (searched) {
      ctx.fillStyle = 'rgba(9, 13, 26, 0.55)';
      ctx.fillRect(x + 10, y + 10, w - 20, 14);
    }

    // Center stencil plate
    const plateW = Math.min(w - 16, 108);
    const plateH = 22;
    const plateX = x + Math.round((w - plateW) / 2);
    const plateY = y + Math.round((h - plateH) / 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(plateX, plateY, plateW, plateH);
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1;
    ctx.strokeRect(plateX, plateY, plateW, plateH);
    ctx.fillStyle = searched ? '#a8a29e' : '#fef3c7';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(searched ? 'EMPTY' : label, x + w / 2, plateY + 14);
    ctx.restore();
  }

  drawSnowCablePile(ctx, cx, cy, searched, time) {
    ctx.save();
    // Ice-blue shadow + layered snow mound
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 62, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 58, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(cx - 12, cy - 4, 34, 16, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Snow sparkles
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 32, cy + 6, 3, 3);
    ctx.fillRect(cx + 22, cy - 8, 3, 3);

    if (!searched) {
      // Coiled blue network cable + RJ-45 plug + subtle spark
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy + 4);
      ctx.bezierCurveTo(cx - 18, cy - 22, cx + 12, cy + 16, cx + 34, cy - 2);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Connector head
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx + 32, cy - 7, 11, 9);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx + 39, cy - 5, 3, 5);

      if (Math.sin(time / 180) > 0.35) {
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.arc(cx + 44, cy - 3, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawTrapdoorHatch(ctx, x, y, w, h, { unlocked = false, isMeta = false, time = 0 } = {}) {
    ctx.save();
    const pulse = (Math.sin(time / 180) + 1) / 2;
    const cx = x + w / 2;
    const cy = y + h / 2;

    // Outer recessed floor rim
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y, w, h);

    if (unlocked) {
      // Open portal shaft + ladder rungs
      ctx.fillStyle = '#042f2e';
      ctx.fillRect(x + 7, y + 7, w - 14, h - 14);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(cx - 18, y + 10, 4, h - 20);
      ctx.fillRect(cx + 14, y + 10, 4, h - 20);
      for (let ry = y + 18; ry < y + h - 14; ry += 12) {
        ctx.fillRect(cx - 14, ry, 28, 3);
      }
    } else {
      // Twin metallic hatch plates + rivets + pull ring
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 8, y + 8, w - 16, Math.round((h - 18) / 2));

      // Diagonal industrial tread lines batched into one stroke
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let dx = 12; dx < w - 14; dx += 14) {
        ctx.moveTo(x + dx, y + 10);
        ctx.lineTo(x + dx - 6, y + h - 10);
      }
      ctx.stroke();

      // Center seam + steel pull ring
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, cy);
      ctx.lineTo(x + w - 6, cy);
      ctx.stroke();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer metallic frame & glitch trim
    ctx.strokeStyle = unlocked || isMeta ? (pulse > 0.5 ? '#22d3ee' : '#f472b6') : '#64748b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);

    // 4 corner bolts
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 4, y + 4, 3, 3);
    ctx.fillRect(x + w - 7, y + 4, 3, 3);
    ctx.fillRect(x + 4, y + h - 7, 3, 3);
    ctx.fillRect(x + w - 7, y + h - 7, 3, 3);

    // Compact label badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(x + 12, y + h - 22, w - 24, 16);
    ctx.fillStyle = unlocked || isMeta ? '#cffafe' : '#cbd5e1';
    ctx.font = 'bold 9.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? 'HATCH OPEN' : isMeta ? 'TRAPDOOR [?]' : 'MAINT. HATCH', cx, y + h - 11);
    ctx.restore();
  }

  drawArchiveShelf(ctx, x, y, w, h, searched) {
    ctx.save();
    ctx.fillStyle = '#2c1205';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);

    const shelf1Y = y + Math.round(h * 0.38);
    const shelf2Y = y + Math.round(h * 0.72);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(x + 4, shelf1Y, w - 8, 7);
    ctx.fillRect(x + 4, shelf2Y, w - 8, 7);

    // Background archived books / binders
    for (let i = 0; i < BOOK_SPINES.length; i += 1) {
      ctx.fillStyle = BOOK_SPINES[i];
      ctx.fillRect(x + 14 + i * 16, shelf2Y - 26, 12, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + 16 + i * 16, shelf2Y - 20, 8, 3);
    }

    if (!searched) {
      // Unsearched Holiday Stream VOD tape & pink satin ribbon spool
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 18, shelf1Y - 22, 54, 20);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(x + 24, shelf1Y - 17, 28, 7);

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(x + w - 42, shelf1Y - 14, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(x + w - 42, shelf1Y - 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(x + 14, y + h - 24, w - 28, 17);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ARCHIVE SHELF', x + w / 2, y + h - 12);
    ctx.restore();
  }

  drawSnackTable(ctx, x, y, w, h, searched, time) {
    ctx.save();
    // Wooden table legs & beveled top
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x + 12, y + 48, 12, h - 50);
    ctx.fillRect(x + w - 24, y + 48, 12, h - 50);

    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(x, y + 28, w, 24);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(x + 4, y + 30, w - 8, 8);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y + 28, w, 24);

    // Festive runner cloth
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(x + Math.round(w * 0.25), y + 29, Math.round(w * 0.5), 26);

    if (!searched) {
      // Steaming mug of cocoa + sine steam curl
      const mx = x + 36;
      const my = y + 10;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(mx, my, 20, 18);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx + 21, my + 9, 5, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(mx + 2, my + 2, 16, 4);

      const drift = Math.sin(time / 240) * 3;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx + 10, my - 2);
      ctx.quadraticCurveTo(mx + 10 + drift, my - 10, mx + 10 - drift, my - 17);
      ctx.stroke();

      // Folded red & gold blanket
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + w - 70, y + 8, 48, 20);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x + w - 70, y + 14, 48, 4);
    }
    ctx.restore();
  }

  drawPropLocker(ctx, x, y, w, h, { searched = false } = {}) {
    ctx.save();
    // Steel locker cabinet + beveled top
    ctx.fillStyle = searched ? '#3f3f46' : '#573018';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x + 2, y + 2, w - 4, 8);
    ctx.strokeStyle = searched ? '#71717a' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Twin door panels
    const doorW = Math.round((w - 18) / 2);
    const doorH = h - 16;
    for (let idx = 0; idx < 2; idx += 1) {
      const dx = idx === 0 ? x + 6 : x + 12 + doorW;
      ctx.fillStyle = searched ? '#27272a' : '#451a03';
      ctx.fillRect(dx, y + 8, doorW, doorH);
      ctx.strokeStyle = searched ? '#52525b' : '#b45309';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(dx, y + 8, doorW, doorH);

      // Top louver vents
      ctx.fillStyle = '#090d16';
      for (let v = 0; v < 3; v += 1) {
        ctx.fillRect(dx + 12, y + 16 + v * 6, doorW - 24, 3);
      }

      // Metallic vertical handle
      ctx.fillStyle = '#cbd5e1';
      const hx = idx === 0 ? dx + doorW - 10 : dx + 7;
      ctx.fillRect(hx, y + Math.round(h / 2) - 8, 3, 18);
    }

    // Center padlock / status clasp
    ctx.fillStyle = searched ? '#52525b' : '#facc15';
    ctx.fillRect(x + Math.round(w / 2) - 5, y + Math.round(h / 2) - 4, 10, 12);

    // Stencil nameplate
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(x + 36, y + h - 26, w - 72, 18);
    ctx.strokeStyle = searched ? '#71717a' : '#f59e0b';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 36, y + h - 26, w - 72, 18);
    ctx.fillStyle = searched ? '#a1a1aa' : '#fef3c7';
    ctx.font = 'bold 10.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(searched ? 'LOCKER OPEN' : 'PROP LOCKER', x + w / 2, y + h - 14);
    ctx.restore();
  }

  drawTerminalRack(ctx, x, y, w, h, { accent, title, sub, done = false, mode = 'wave', time = 0 } = {}) {
    ctx.save();
    const borderCol = done ? '#34d399' : accent;
    const cx = x + w / 2;

    // Rack chassis
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(x + 2, y + 2, w - 4, 10);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);

    // Header plate + LED
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 8, y + 8, w - 16, 26);
    ctx.fillStyle = done ? '#34d399' : accent;
    ctx.beginPath();
    ctx.arc(x + 18, y + 21, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = done ? '#6ee7b7' : '#f8fafc';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx + 4, y + 25);

    // CRT / LCD Display Screen
    const sx = x + 12;
    const sy = y + 42;
    const sw = w - 24;
    const sh = Math.max(76, h - 106);
    ctx.fillStyle = '#020617';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx, sy, sw, sh);

    if (mode === 'wave') {
      ctx.beginPath();
      ctx.strokeStyle = done ? '#34d399' : '#f4c95d';
      ctx.lineWidth = 2;
      for (let dx = 4; dx < sw - 4; dx += 5) {
        const wy = sy + sh / 2 + Math.sin(dx * 0.09 + time / 200) * 16;
        if (dx === 4) ctx.moveTo(sx + dx, wy);
        else ctx.lineTo(sx + dx, wy);
      }
      ctx.stroke();
    } else if (mode === 'folders') {
      const gap = Math.floor((sw - 38) / 3);
      const fy = sy + Math.round(sh / 2) - 10;
      for (let idx = 0; idx < TERMINAL_FOLDERS.length; idx += 1) {
        const fx = sx + 14 + idx * gap;
        ctx.fillStyle = TERMINAL_FOLDERS[idx];
        ctx.fillRect(fx, fy - 4, 12, 4);
        ctx.fillRect(fx, fy, 26, 20);
      }
    } else if (mode === 'circuit') {
      ctx.strokeStyle = done ? '#34d399' : '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx + 16, sy + 20);
      ctx.lineTo(cx, sy + 20);
      ctx.lineTo(cx, sy + sh - 22);
      ctx.lineTo(sx + sw - 16, sy + sh - 22);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx - 22, sy + sh - 22, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Legacy FAAC-OS CRT lines & USB indicator
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('FAAC-OS v1997', cx, sy + 24);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(sx + 16, sy + 34, sw - 32, 3);
      ctx.fillRect(sx + 16, sy + 44, sw - 52, 3);
    }

    // Sub-task status badge below screen
    const subY = sy + sh + 8;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx, subY, sw, 22);
    ctx.fillStyle = done ? '#34d399' : accent;
    ctx.font = 'bold 10.5px monospace';
    ctx.fillText(done ? '[DONE]' : `[${sub}]`, cx, subY + 15);

    // Bottom control buttons
    const deckY = y + h - 22;
    for (let i = 0; i < TERMINAL_BUTTONS.length; i += 1) {
      ctx.fillStyle = TERMINAL_BUTTONS[i];
      ctx.fillRect(sx + i * 22, deckY, 14, 8);
    }
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx + sw - 32, deckY, 32, 8);
    ctx.restore();
  }

  drawGlitchedFloorTile(ctx, x, y, w, h, { open = false, time = 0 } = {}) {
    ctx.save();
    const pulse = (Math.sin(time / 160) + 1) / 2;
    ctx.fillStyle = open ? '#facc15' : '#1e293b';
    ctx.fillRect(x, y, w, h);

    // Subtle tile bevel & glitch fragments
    ctx.strokeStyle = pulse > 0.5 ? '#facc15' : '#22d3ee';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = open ? 'rgba(254, 249, 195, 0.7)' : 'rgba(34, 211, 238, 0.45)';
    const off = Math.round(Math.sin(time / 130) * 6);
    ctx.fillRect(x + 10 + off, y + 5, 22, 4);
    ctx.fillRect(x + w - 34 - off, y + h - 9, 20, 4);

    ctx.fillStyle = open ? '#0f172a' : '#cbd5e1';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(open ? 'BACKROOMS OPEN' : 'GLITCHED TILE', x + w / 2, y + h / 2 + 4);
    ctx.restore();
  }

  drawAdminElevator(ctx, x, y, w, h, { unlocked = false, time = 0 } = {}) {
    ctx.save();
    const cx = x + w / 2;
    // Obsidian frame
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = unlocked ? '#34d399' : '#f4c95d';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);

    // Overhead status display
    ctx.fillStyle = '#111827';
    ctx.fillRect(x + 26, y + 10, w - 52, 24);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 26, y + 10, w - 52, 24);
    ctx.fillStyle = unlocked ? '#4ade80' : '#f4c95d';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? '▲ TOWER OPEN' : '▲ ADMIN LIFT', cx, y + 26);

    // Twin metallic doors
    const dy = y + 42;
    const dh = h - 48;
    const dw = Math.round((w - 28) / 2);
    for (let i = 0; i < 2; i += 1) {
      const dx = i === 0 ? x + 12 : x + 16 + dw;
      ctx.fillStyle = unlocked ? '#1e3a8a' : '#27272a';
      ctx.fillRect(dx, dy, dw, dh);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(dx + 8, dy + 8, 12, dh - 16);
      ctx.strokeStyle = '#3f3f46';
      ctx.strokeRect(dx, dy, dw, dh);
    }

    // Side keycard reader pad
    ctx.fillStyle = '#18181b';
    ctx.fillRect(x + w - 24, y + 122, 16, 30);
    ctx.fillStyle = unlocked ? '#22c55e' : Math.sin(time / 220) > 0 ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(x + w - 16, y + 132, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawOfficeHatch(ctx, x, y, w, h, time) {
    ctx.save();
    const cx = x + w / 2;
    const cy = y + h / 2;

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#f4c95d';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    // Inner armored door plate & corner bolts
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 14, y + 14, w - 28, h - 28);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);

    // Circular bulkhead locking wheel
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 12);
    ctx.lineTo(cx + 34, cy - 12);
    ctx.moveTo(cx, cy - 46);
    ctx.lineTo(cx, cy + 22);
    ctx.stroke();

    // Glowing passcode keypad on right side
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x + w - 42, cy - 16, 20, 34);
    ctx.strokeStyle = Math.sin(time / 220) > 0 ? '#22d3ee' : '#f4c95d';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + w - 42, cy - 16, 20, 34);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText("HENRY'S OFFICE", cx, y + h - 42);
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('HATCH [PASSCODE]', cx, y + h - 24);
    ctx.restore();
  }

  drawBackroomsStation(ctx, x, y, w, h, { title, kind, time = 0 } = {}) {
    ctx.save();
    const cx = x + w / 2;
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Top nameplate bar
    ctx.fillStyle = '#292524';
    ctx.fillRect(x + 8, y + 8, w - 16, 28);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, y + 26);

    // Inset CRT/display box
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x + 12, y + 46, w - 24, 118);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 12, y + 46, w - 24, 118);

    if (kind === 'logs') {
      for (let i = 0; i < BACKROOMS_LOG_BARS.length; i += 1) {
        ctx.fillStyle = BACKROOMS_LOG_BARS[i];
        ctx.fillRect(x + 24, y + 66 + i * 20, w - 56 - (i % 2) * 20, 8);
      }
    } else if (kind === 'dev') {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('> README.TXT', cx, y + 92);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(Math.sin(time / 240) > 0 ? '[DEV NOTES _]' : '[DEV NOTES  ]', cx, y + 114);
    } else if (kind === 'ascii') {
      ctx.fillStyle = '#a5f3fc';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('/\\_/\\', cx, y + 92);
      ctx.fillText('(✦.✦)', cx, y + 112);
      ctx.fillText('> 🎄 <', cx, y + 132);
    } else {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('★', cx, y + 110);
      ctx.font = 'bold 10px monospace';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('100% FINALE', cx, y + 136);
    }

    ctx.fillStyle = '#a8a29e';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('INSPECT', cx, y + h - 22);
    ctx.restore();
  }

  drawNavSign(ctx, x, y, w, h, label) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(244, 201, 93, 0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#f4c95d';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(label, x + 16, y + 33);
  }

  /**
   * Advances and renders all 44 snowflakes in a single batched `fill()` call.
   * Uses delta-time (`dt`) normalized to our 30 FPS baseline so snow falls at
   * the same visual speed regardless of monitor refresh rate.
   */
  drawSnow(ctx, w, h, alpha, dt = 1 / 30) {
    const step = Math.min(Math.max(dt, 0.001), 0.1) * 30;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    for (const f of this.snowflakes) {
      f.y += f.speed * step;
      f.x += f.drift * step;
      if (f.y > h) {
        f.y = -4;
        f.x = Math.random() * w;
      }
      if (f.x < 0) f.x = w;
      if (f.x > w) f.x = 0;

      // Move the pen before each `arc` so separate snowflakes don't connect with a line.
      ctx.moveTo(f.x + f.r, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}
