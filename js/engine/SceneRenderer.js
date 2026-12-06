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

/**
 * Procedural HTML5 Canvas renderer (960x540) for all 8 interconnected rooms
 * of Kiichan's Christmas Crisis, aligned dynamically with RunRandomizer.js.
 */
export class SceneRenderer {
  constructor() {
    this.snowflakes = Array.from({ length: 44 }, () => ({
      x: Math.random() * 960,
      y: Math.random() * 540,
      r: 1 + Math.random() * 2.2,
      speed: 0.45 + Math.random() * 0.85,
      drift: (Math.random() - 0.5) * 0.4,
    }));
    this._hubSkyGrad = null;
    this._studioBgGrad = null;
    this._kiiHairGrad = null;
  }

  pxBounds(sceneId, id, fallback, state) {
    const b = getHotspotBounds(sceneId, { id, ...fallback }, state);
    const x = (b.x / 100) * 960;
    const y = (b.y / 100) * 540;
    const w = (b.width / 100) * 960;
    const h = (b.height / 100) * 540;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  }

  draw(ctx, scene, state, time) {
    const w = 960;
    const h = 540;
    ctx.clearRect(0, 0, w, h);

    if (!scene) return;
    if (scene.background) {
      this.drawSnow(ctx, w, h, 0.35);
      return;
    }

    switch (scene.theme) {
      case 'discord_hub':
        this.drawDiscordHub(ctx, w, h, state, time);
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
        this.drawDiscordHub(ctx, w, h, state, time);
        break;
    }

    if (state.getFlag('gustavoPresentInScene') === scene.id) {
      this.drawGustavoPeek(ctx, state, time);
    }
    if (state.getFlag('antonioPresentInScene') === scene.id) {
      this.drawAntonioVisit(ctx, state, time);
    }
  }

  drawDiscordHub(ctx, w, h, state, time) {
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
    const emotes = ['❄️', '🦊', '🎄', '✨'];
    ctx.font = '18px sans-serif';
    for (let i = 0; i < 6; i += 1) {
      const lx = 90 + i * 155;
      const ly = 56 + Math.sin(time / 500 + i) * 7;
      ctx.fillStyle = 'rgba(244, 201, 93, 0.16)';
      ctx.beginPath();
      ctx.arc(lx, ly, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.fillText(emotes[i % emotes.length], lx - 10, ly + 6);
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
    const glowR = 24 + Math.sin(time / 240) * 3;
    const aura = ctx.createRadialGradient(fx, fy, 3, fx, fy, glowR);
    aura.addColorStop(0, 'rgba(250, 204, 21, 0.85)');
    aura.addColorStop(0.45, 'rgba(34, 211, 238, 0.42)');
    aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(fx, fy, glowR, 0, Math.PI * 2);
    ctx.fill();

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
    ctx.fillStyle = '#78350f';
    ctx.fillRect(454, 272, 156, 38);
    const drawStatue = (cx, label) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 17, 174, 34, 98);
      ctx.beginPath();
      ctx.arc(cx, 154, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(label, cx - 22, 295);
    };
    drawStatue(494, 'BQ');
    drawStatue(570, 'sir Grass');

    // Fairy-lit server rack (x:67%, y:20%, w:13%, h:42%)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(646, 112, 118, 218);
    ctx.strokeStyle = state.getFlag('searched_hub_server_rack') ? '#334155' : '#64748b';
    ctx.strokeRect(646, 112, 118, 218);
    for (let y = 132; y < 318; y += 26) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(658, y, 94, 16);
      const blink = Math.sin(time / 200 + y) > 0;
      ctx.fillStyle = !state.getFlag('searched_hub_server_rack') && blink ? '#f4c95d' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(668, y + 8, 3, 0, Math.PI * 2);
      ctx.arc(740, y + 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Holiday Supply Crate (x:83%, y:28%, w:13%, h:22%)
    ctx.fillStyle = state.getFlag('searched_hub_gift_crate') ? '#57534e' : '#991b1b';
    ctx.fillRect(798, 154, 122, 112);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(798, 154, 122, 112);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('SUPPLY CRATE', 816, 214);

    // Snowy cable pile (x:83%, y:56%, w:14%, h:21%)
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(862, 362, 60, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!state.getFlag('searched_hub_cable_pile')) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(828, 358);
      ctx.quadraticCurveTo(862, 336, 896, 368);
      ctx.stroke();
    }

    // Lobby Trapdoor (randomized floor slot)
    const trap = this.pxBounds(
      'discord_hub',
      'hub_trapdoor',
      { x: 39, y: 63, width: 14, height: 15 },
      state
    );
    const isMeta = state.loopCount > 1 || state.meta.endingsUnlocked.length > 0;
    const hatchUnlocked = Boolean(state.getFlag('trapdoorUnlocked'));
    ctx.fillStyle = hatchUnlocked ? '#0891b2' : '#334155';
    ctx.fillRect(trap.x, trap.y, trap.w, trap.h);
    ctx.strokeStyle =
      hatchUnlocked || isMeta
        ? Math.sin(time / 180) > 0
          ? '#22d3ee'
          : '#f472b6'
        : '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(trap.x, trap.y, trap.w, trap.h);
    ctx.fillStyle = hatchUnlocked || isMeta ? '#cffafe' : '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(
      hatchUnlocked ? 'HATCH OPEN' : isMeta ? 'TRAPDOOR [?]' : 'MAINT. HATCH',
      trap.x + 18,
      trap.cy + 4
    );

    // Dynamic bottom channel exits
    const leftDest = SCENE_NAV_LABELS[getExitDestination('discord_hub', 'left', state)];
    const rightDest = SCENE_NAV_LABELS[getExitDestination('discord_hub', 'right', state)];
    this.drawNavSign(ctx, 20, 450, 236, 56, `<- ${leftDest}`);
    this.drawNavSign(ctx, 704, 450, 236, 56, `${rightDest} ->`);

    this.drawSnow(ctx, w, h, 0.78);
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
    this.drawCharacterSprite(ctx, 0, 0, '#a855f7', '#f5d0fe', 'Koyi', false);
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

    // "MEETING THE REAL SEED" magazine Easter egg (x:84%, y:6%, w:11%, h:13%)
    this.drawSeedMagazineProp(ctx, 806, 32, 106, 70, true);

    // aneno & Timeless counter
    const desk = this.pxBounds(
      'meme_archive',
      'aneno_grasshiro_desk',
      { x: 8, y: 34, width: 22, height: 42 },
      state
    );
    ctx.fillStyle = '#312e81';
    ctx.fillRect(desk.x + 4, desk.y + 92, desk.w - 8, 114);
    this.drawCharacterSprite(ctx, desk.cx - 46, desk.y + 62, '#10b981', '#a7f3d0', 'aneno', false);
    this.drawCharacterSprite(ctx, desk.cx + 46, desk.y + 62, '#22c55e', '#fde68a', 'Timeless', false);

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
    ctx.strokeRect(stall.x + 4, stall.y + 20, stall.w - 8, 188);
    this.drawCharacterSprite(ctx, stall.cx - 44, stall.y + 82, '#38bdf8', '#e0f2fe', 'sans', false);
    this.drawCharacterSprite(ctx, stall.cx + 44, stall.y + 82, '#ec4899', '#fbcfe8', 'kasako', false);

    // Archival Shelf + Vault Crate column
    const shelf = this.pxBounds(
      'meme_archive',
      'archive_vod_shelf',
      { x: 70, y: 20, width: 22, height: 34 },
      state
    );
    ctx.fillStyle = '#451a03';
    ctx.fillRect(shelf.x + 6, shelf.y + 6, shelf.w - 12, shelf.h - 12);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(shelf.x + 18, shelf.y + 46, shelf.w - 36, 8);
    ctx.fillRect(shelf.x + 18, shelf.y + 112, shelf.w - 36, 8);
    if (!state.getFlag('searched_archive_vod_shelf')) {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(shelf.x + 34, shelf.y + 20, 48, 22);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(shelf.cx + 32, shelf.y + 90, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    const crate = this.pxBounds(
      'meme_archive',
      'meme_crate',
      { x: 70, y: 58, width: 22, height: 20 },
      state
    );
    ctx.fillStyle = state.getFlag('searched_meme_crate') ? '#44403c' : '#78350f';
    ctx.fillRect(crate.x + 10, crate.y + 6, crate.w - 20, crate.h - 12);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    const shimmer = Math.sin(time / 240) > 0 ? 'VAULT CRATE' : 'HIDDEN STASH';
    ctx.fillText(shimmer, crate.x + 48, crate.cy + 4);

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
    ctx.strokeRect(booth.x + 4, booth.y + 104, booth.w - 8, 126);
    this.drawCharacterSprite(ctx, booth.cx, booth.y + 72, '#22c55e', '#bbf7d0', 'bossman', false);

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
    ctx.fillStyle = '#082f49';
    ctx.fillRect(tet.x + 30, tet.y + 42, tet.w - 60, 96);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(tet.cx - 24, tet.y + 76, 22, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(tet.cx - 2, tet.y + 76, 22, 22);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(tet.cx - 2, tet.y + 98, 22, 22);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('TETR.IO', tet.cx - 26, tet.y + 34);

    // Lounge Supply Table
    const table = this.pxBounds(
      'voice_lounge',
      'lounge_snack_table',
      { x: 52, y: 46, width: 20, height: 28 },
      state
    );
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(table.x + 12, table.y + 54, table.w - 24, 88);
    if (!state.getFlag('searched_lounge_snack_table')) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(table.x + 34, table.y + 34, 24, 20);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(table.cx + 4, table.y + 32, 54, 22);
    }

    // Striker & Orlando Sanctuary Gate (fixed far right)
    ctx.fillStyle = state.getFlag('sanctuaryGateOpen') ? '#064e3b' : '#3b0764';
    ctx.fillRect(726, 126, 194, 270);
    ctx.strokeStyle = '#f4c95d';
    ctx.strokeRect(726, 126, 194, 270);
    if (!state.getFlag('sanctuaryGateOpen')) {
      this.drawCharacterSprite(ctx, 774, 252, '#ef4444', '#fecaca', 'Striker', false);
      this.drawCharacterSprite(ctx, 864, 252, '#f59e0b', '#fef3c7', 'Orlando', false);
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
    ctx.strokeRect(52, 86, 184, 174);
    ctx.fillStyle = '#a5f3fc';
    ctx.font = '11px monospace';
    ctx.fillText(' /\\_/\\  ORLANDO &', 68, 128);
    ctx.fillText('( ^.^ )  KASAKO', 68, 148);
    ctx.fillText('LORE ARCHIVE WALL', 68, 188);

    // Studio Prop Locker (left bottom)
    ctx.fillStyle = state.getFlag('searched_studio_supply_crate') ? '#44403c' : '#78350f';
    ctx.fillRect(52, 290, 184, 118);
    ctx.strokeStyle = '#f59e0b';
    ctx.strokeRect(52, 290, 184, 118);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('PROP LOCKER', 96, 354);

    // Stream Key Decryption Console (shuffled slot)
    const sk = this.pxBounds(
      'studio_locker',
      'stream_key_console',
      { x: 28, y: 28, width: 20, height: 48 },
      state
    );
    const skTaskId = state?.run?.layout?.stationTasks?.stream_key_console;
    const skLabel = (skTaskId && TASK_MINIGAME_META[skTaskId]?.shortLabel) || 'STREAM KEY';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sk.x + 6, sk.y + 12, sk.w - 12, sk.h - 24);
    ctx.strokeStyle = state.getFlag('streamKeyDecrypted') ? '#34d399' : '#38bdf8';
    ctx.strokeRect(sk.x + 6, sk.y + 12, sk.w - 12, sk.h - 24);
    ctx.fillStyle = state.getFlag('streamKeyDecrypted') ? '#6ee7b7' : '#bae6fd';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(state.getFlag('streamKeyDecrypted') ? '[DONE]' : skLabel, sk.x + 26, sk.y + 46);
    ctx.beginPath();
    ctx.strokeStyle = '#f4c95d';
    ctx.lineWidth = 2;
    for (let dx = 0; dx < sk.w - 40; dx += 6) {
      const y = sk.cy + 14 + Math.sin(dx * 0.08 + time / 200) * 18;
      if (dx === 0) ctx.moveTo(sk.x + 20 + dx, y);
      else ctx.lineTo(sk.x + 20 + dx, y);
    }
    ctx.stroke();

    // Asset Locker Terminal (shuffled slot)
    const al = this.pxBounds(
      'studio_locker',
      'asset_locker_terminal',
      { x: 51, y: 28, width: 20, height: 48 },
      state
    );
    const alTaskId = state?.run?.layout?.stationTasks?.asset_locker_terminal;
    const alLabel = (alTaskId && TASK_MINIGAME_META[alTaskId]?.shortLabel) || 'SORT ASSETS';
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(al.x + 6, al.y + 12, al.w - 12, al.h - 24);
    ctx.strokeStyle = state.getFlag('assetLockerSorted') ? '#34d399' : '#f59e0b';
    ctx.strokeRect(al.x + 6, al.y + 12, al.w - 12, al.h - 24);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('LOCKER TERMINAL', al.x + 28, al.y + 56);
    ctx.fillStyle = state.getFlag('assetLockerSorted') ? '#34d399' : '#fbbf24';
    ctx.fillText(state.getFlag('assetLockerSorted') ? '[DONE]' : `[${alLabel}]`, al.x + 28, al.y + 108);

    // Automated Mod Bot Firewall (shuffled slot)
    const bot = this.pxBounds(
      'studio_locker',
      'mod_bot_firewall',
      { x: 74, y: 28, width: 20, height: 48 },
      state
    );
    const botTaskId = state?.run?.layout?.stationTasks?.mod_bot_firewall;
    const botLabel = (botTaskId && TASK_MINIGAME_META[botTaskId]?.shortLabel) || 'BOT CIRCUIT';
    ctx.fillStyle = '#111827';
    ctx.fillRect(bot.x + 6, bot.y + 12, bot.w - 12, bot.h - 24);
    ctx.strokeStyle = state.getFlag('botOverrideCleared') ? '#34d399' : '#f43f5e';
    ctx.strokeRect(bot.x + 6, bot.y + 12, bot.w - 12, bot.h - 24);
    ctx.fillStyle = state.getFlag('botOverrideCleared') ? '#6ee7b7' : '#fda4af';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('SECURITY NODE', bot.x + 28, bot.y + 56);
    ctx.fillText(state.getFlag('botOverrideCleared') ? '[DONE]' : `[${botLabel}]`, bot.x + 28, bot.y + 108);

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
    this.drawCharacterSprite(ctx, mr.cx - 42, mr.y + 46, '#f472b6', '#fbcfe8', 'Miya', false);
    this.drawCharacterSprite(ctx, mr.cx + 42, mr.y + 46, '#06b6d4', '#cffafe', 'Raeka', false);

    // Orlando & nibarder (shuffled slot)
    const on = this.pxBounds(
      'mod_sanctuary',
      'orlando_nibarder_bench',
      { x: 30, y: 34, width: 21, height: 42 },
      state
    );
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(on.x + 4, on.y + 92, on.w - 8, 114);
    this.drawCharacterSprite(ctx, on.cx - 42, on.y + 54, '#f59e0b', '#fef3c7', 'Orlando', false);
    this.drawCharacterSprite(ctx, on.cx + 42, on.y + 54, '#3b82f6', '#dbeafe', 'nibarder', false);

    // FAAC Legacy Terminal (shuffled slot)
    const ft = this.pxBounds(
      'mod_sanctuary',
      'faac_legacy_terminal',
      { x: 54, y: 22, width: 21, height: 42 },
      state
    );
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(ft.x + 12, ft.y + 8, ft.w - 24, ft.h - 14);
    ctx.strokeStyle = state.loopCount >= 3 ? '#22d3ee' : '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(ft.x + 12, ft.y + 8, ft.w - 24, ft.h - 14);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('FAAC LEGACY', ft.cx - 42, ft.y + 46);
    ctx.fillText('TERMINAL', ft.cx - 32, ft.y + 64);

    // Glitched Floor Tile below FAAC terminal
    const tile = this.pxBounds(
      'mod_sanctuary',
      'glitched_floor_tile',
      { x: 56, y: 66, width: 17, height: 13 },
      state
    );
    const stats = state.getCompletionStats();
    ctx.fillStyle = stats.readyForBackrooms ? '#facc15' : '#334155';
    ctx.fillRect(tile.x + 6, tile.y + 4, tile.w - 12, tile.h - 8);
    ctx.strokeStyle = Math.sin(time / 160) > 0 ? '#facc15' : '#22d3ee';
    ctx.strokeRect(tile.x + 6, tile.y + 4, tile.w - 12, tile.h - 8);
    ctx.fillStyle = stats.readyForBackrooms ? '#0f172a' : '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(
      stats.readyForBackrooms ? 'BACKROOMS OPEN' : 'GLITCHED TILE',
      tile.cx - 42,
      tile.cy + 4
    );

    // Admin Tower Elevator (fixed far right)
    ctx.fillStyle = state.getFlag('elevatorUnlocked') ? '#1e3a8a' : '#27272a';
    ctx.fillRect(756, 126, 168, 270);
    ctx.strokeStyle = '#f4c95d';
    ctx.strokeRect(756, 126, 168, 270);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('ADMIN LIFT', 800, 250);

    this.drawNavSign(ctx, 36, 452, 220, 56, '<- #voice-lounge');
  }

  drawTrapdoorTunnel(ctx, w, h, _state, time) {
    ctx.fillStyle = '#040914';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Firefox Node (x:18%, y:28%, w:28%, h:46%)
    ctx.fillStyle = '#082f49';
    ctx.fillRect(178, 156, 260, 238);
    ctx.strokeStyle = Math.sin(time / 190) > 0 ? '#22d3ee' : '#f472b6';
    ctx.lineWidth = 3;
    ctx.strokeRect(178, 156, 260, 238);
    this.drawCharacterSprite(ctx, 308, 272, '#22d3ee', '#cffafe', 'Firefox', false);

    // Henry's Office Hatch (x:58%, y:24%, w:26%, h:52%)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(560, 134, 244, 266);
    ctx.strokeStyle = '#f4c95d';
    ctx.strokeRect(560, 134, 244, 266);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 14px monospace';
    ctx.fillText("HENRY'S OFFICE", 618, 250);
    ctx.fillText('HATCH [PASSCODE]', 614, 276);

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
    ctx.fillStyle = state.getFlag('seedAllied') ? 'rgba(34, 197, 94, 0.22)' : 'rgba(22, 163, 74, 0.14)';
    ctx.fillRect(138, 166, 220, 244);
    this.drawCharacterSprite(
      ctx,
      248,
      284,
      state.getFlag('seedAllied') ? '#22c55e' : '#16a34a',
      '#dcfce7',
      state.getFlag('seedAllied') ? 'Seed (Ally)' : 'Seed (Mod Armor)',
      false
    );

    // Henry & Automated Command Console (x:52%, y:24%, w:34%, h:54%)
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(504, 136, 316, 276);
    ctx.strokeStyle = Math.sin(time / 250) > 0 ? '#ef4444' : '#991b1b';
    ctx.lineWidth = 3;
    ctx.strokeRect(504, 136, 316, 276);
    this.drawCharacterSprite(ctx, 662, 250, '#dc2626', '#fecaca', 'Henry', false);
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

    const drawStation = (x, title) => {
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(x, 148, 156, 224);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 148, 156, 224);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(title, x + 14, 186);
    };
    drawStation(42, 'CHAT LOGS');
    drawStation(222, 'DEV_SECRET.TXT');
    drawStation(582, 'ASCII GALLERY');
    drawStation(762, 'CREDITS');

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
    ['#22d3ee', '#facc15', '#ec4899'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ax + 84 + i * 20, ay + 167, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    this.drawNavSign(ctx, 36, 452, 220, 56, '<- #mod-sanctuary');
  }

  drawGustavoPeek(ctx, state, time) {
    const gPos =
      state?.run?.layout?.gustavoScene === 'mod_sanctuary' &&
      state?.run?.layout?.gustavoPos
        ? state.run.layout.gustavoPos
        : { x: 80, y: 4, width: 10, height: 13 };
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

    // Horizontal vent slats over Gustavo
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      const sy = gy + 8 + ((gh - 18) * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx + 9, sy);
      ctx.lineTo(gx + gw - 9, sy);
      ctx.stroke();
    }
  }

  drawAntonioVisit(ctx, state, time) {
    const aPos = state?.getFlag?.('antonioPos') || { x: 29, y: 82, width: 12, height: 13 };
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

    // Six animated little ant legs
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      const wiggle = Math.sin(time / 65 + i * 2.1) * 3;
      const lx = cx + i * 7;
      ctx.beginPath();
      ctx.moveTo(lx, cy + 2);
      ctx.lineTo(lx - 5, cy + 10 + wiggle);
      ctx.moveTo(lx, cy + 2);
      ctx.lineTo(lx + 5, cy + 10 - wiggle);
      ctx.stroke();
    }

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
    const drawMiniStar = (sx, sy, outerR, innerR, color) => {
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
    };

    // 1. Simple rounded fox tail behind the boxy torso (pink -> purple -> cream)
    const tailGrad = ctx.createLinearGradient(cx + 14, cy + 16, cx + 38 + sway, cy + 44);
    tailGrad.addColorStop(0, '#e85a77');
    tailGrad.addColorStop(0.6, '#7e22ce');
    tailGrad.addColorStop(1, '#fce7d6');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.ellipse(cx + 26 + sway, cy + 28, 16, 10, -0.35, 0, Math.PI * 2);
    ctx.fill();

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

    // 3. Boxy rounded torso (same 48x66 pill silhouette as drawCharacterSprite)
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
    drawMiniStar(cx, cy - 2, 6, 2.2, '#facc15');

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

    drawMiniStar(cx - 13, cy - 46, 3.3, 1.2, '#facc15');
    drawMiniStar(cx + 11, cy - 46, 3.3, 1.2, '#facc15');

    // Simple heart ahoge on top
    ctx.strokeStyle = '#e85a77';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 58);
    ctx.bezierCurveTo(cx - 6, cy - 68, cx + 1, cy - 68, cx + 1, cy - 61);
    ctx.bezierCurveTo(cx + 1, cy - 68, cx + 8, cy - 66, cx + 2, cy - 58);
    ctx.stroke();

    // 6. Matching name tag pill (same position as drawCharacterSprite)
    ctx.fillStyle = 'rgba(7, 13, 30, 0.84)';
    ctx.fillRect(cx - 42, cy + 52, 84, 20);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Kiichan', cx, cy + 66);
    ctx.textAlign = 'left';
  }

  drawCharacterSprite(ctx, cx, cy, bodyColor, headColor, name, foxEars) {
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

    if (foxEars) {
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - 52);
      ctx.lineTo(cx - 10, cy - 70);
      ctx.lineTo(cx - 2, cy - 54);
      ctx.moveTo(cx + 2, cy - 54);
      ctx.lineTo(cx + 10, cy - 70);
      ctx.lineTo(cx + 18, cy - 52);
      ctx.fill();
    }

    // Name tag pill
    ctx.fillStyle = 'rgba(7, 13, 30, 0.84)';
    ctx.fillRect(cx - 42, cy + 52, 84, 20);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, cx, cy + 66);
    ctx.textAlign = 'left';
  }

  drawSeedMagazineProp(ctx, x, y, w, h, compact = false) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    const splitX = x + Math.round(w * 0.46);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(splitX, y + 4, w - (splitX - x) - 4, h - (compact ? 22 : 34));

    const avX = x + Math.round(w * 0.24);
    const avY = y + Math.round(h * (compact ? 0.34 : 0.26));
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
    ctx.arc(avX, avY, compact ? 7 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(avX - 7, avY + (compact ? 7 : 10), 14, compact ? 16 : 38);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(avX - 1.5, avY + (compact ? 8 : 11), 3, compact ? 8 : 14);

    ctx.fillStyle = '#0369a1';
    const lineCount = compact ? 5 : 10;
    for (let i = 0; i < lineCount; i += 1) {
      const ly = y + 9 + i * (compact ? 7 : 9);
      const lw = (i % 2 === 0 ? 0.42 : 0.32) * w;
      ctx.fillRect(splitX + 4, ly, lw, 2);
    }

    ctx.fillStyle = '#0284c7';
    ctx.font = compact ? 'bold 8px sans-serif' : 'bold 9px sans-serif';
    ctx.fillText(compact ? 'REAL SEED' : 'MEETING THE', x + 6, y + h - (compact ? 8 : 16));
    if (!compact) {
      ctx.fillText('REAL SEED', x + 12, y + h - 5);
    }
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

  drawSnow(ctx, w, h, alpha) {
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    for (const f of this.snowflakes) {
      f.y += f.speed;
      f.x += f.drift;
      if (f.y > h) {
        f.y = -4;
        f.x = Math.random() * w;
      }
      if (f.x < 0) f.x = w;
      if (f.x > w) f.x = 0;

      ctx.moveTo(f.x + f.r, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}
