/**
 * Procedural HTML5 Canvas renderer (960x540) for all 8 interconnected rooms
 * of Kiichan's Christmas Crisis, matching hotspot coordinates in scenes.js.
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
      this.drawGustavoPeek(ctx, w, h, time);
    }
  }

  drawDiscordHub(ctx, w, h, state, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a1026');
    sky.addColorStop(0.65, '#19274b');
    sky.addColorStop(1, '#26385e');
    ctx.fillStyle = sky;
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

    // Kiichan (x:7%, y:44%, w:14%, h:40%)
    this.drawCharacterSprite(ctx, 134, 345, '#f97316', '#fde68a', 'Kiichan', true);

    // Announcement Board (x:25%, y:18%, w:22%, h:32%)
    const powered = Boolean(state.getFlag('hubPowerRestored'));
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(245, 100, 208, 168);
    ctx.strokeStyle = powered ? '#f4c95d' : '#475569';
    ctx.lineWidth = 4;
    ctx.strokeRect(245, 100, 208, 168);
    ctx.fillStyle = powered ? '#0f172a' : '#090d16';
    ctx.fillRect(256, 112, 186, 144);
    ctx.fillStyle = powered ? '#34d399' : '#ef4444';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(powered ? 'STATUS: LIVE!' : 'ERR 404: LOCKED', 274, 155);
    ctx.fillStyle = powered ? '#fef08a' : '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText(powered ? 'Holiday Stream in 3h' : 'Power link severed...', 274, 186);

    // BQ & sir Grass golden statues (x:49%, y:26%, w:18%, h:42%)
    ctx.fillStyle = '#78350f';
    ctx.fillRect(478, 326, 158, 42);
    const drawStatue = (cx, label) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 18, 224, 36, 102);
      ctx.beginPath();
      ctx.arc(cx, 202, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(label, cx - 22, 352);
    };
    drawStatue(518, 'BQ');
    drawStatue(596, 'sir Grass');

    // Fairy-lit server rack (x:70%, y:22%, w:13%, h:44%)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(676, 124, 118, 232);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(676, 124, 118, 232);
    for (let y = 144; y < 340; y += 26) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(688, y, 94, 16);
      const blink = Math.sin(time / 200 + y) > 0;
      ctx.fillStyle = !state.getFlag('tookFairyLights') && blink ? '#f4c95d' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(698, y + 8, 3, 0, Math.PI * 2);
      ctx.arc(770, y + 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Snowy cable pile (x:84%, y:62%, w:13%, h:22%)
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(868, 396, 56, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!state.getFlag('tookServerCable')) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(836, 392);
      ctx.quadraticCurveTo(868, 372, 902, 404);
      ctx.stroke();
    }

    // Lobby Trapdoor (x:31%, y:66%, w:15%, h:18%)
    const isMeta = state.loopCount > 1 || state.meta.endingsUnlocked.length > 0;
    const hatchUnlocked = Boolean(state.getFlag('trapdoorUnlocked'));
    ctx.fillStyle = hatchUnlocked ? '#0891b2' : '#334155';
    ctx.fillRect(306, 366, 130, 74);
    ctx.strokeStyle =
      hatchUnlocked || isMeta
        ? Math.sin(time / 180) > 0
          ? '#22d3ee'
          : '#f472b6'
        : '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(306, 366, 130, 74);
    ctx.fillStyle = hatchUnlocked || isMeta ? '#cffafe' : '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(
      hatchUnlocked ? 'HATCH OPEN' : isMeta ? 'TRAPDOOR [?]' : 'MAINT. HATCH',
      328,
      408
    );

    // Bottom channel stairs labels
    this.drawNavSign(ctx, 20, 452, 210, 56, '#memes-and-archive');
    this.drawNavSign(ctx, 720, 452, 220, 56, '#voice-lounge');

    this.drawSnow(ctx, w, h, 0.78);
  }

  drawMemeArchive(ctx, w, h, _state, time) {
    ctx.fillStyle = '#121324';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d1f36';
    ctx.fillRect(0, 380, w, 160);

    // Neon archive header
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, w - 44, h - 44);

    // aneno & grasshiro counter (x:10%, y:34%, w:26%, h:44%)
    ctx.fillStyle = '#312e81';
    ctx.fillRect(104, 290, 232, 118);
    this.drawCharacterSprite(ctx, 165, 250, '#10b981', '#a7f3d0', 'aneno', false);
    this.drawCharacterSprite(ctx, 270, 250, '#22c55e', '#fde68a', 'grasshiro', false);

    // sans & kasako stall (x:41%, y:36%, w:24%, h:42%)
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(398, 220, 224, 188);
    ctx.strokeStyle = '#f472b6';
    ctx.strokeRect(398, 220, 224, 188);
    this.drawCharacterSprite(ctx, 462, 272, '#38bdf8', '#e0f2fe', 'sans', false);
    this.drawCharacterSprite(ctx, 562, 272, '#ec4899', '#fbcfe8', 'kasako', false);

    // Vintage VOD & Ribbon Shelf (x:70%, y:22%, w:22%, h:36%)
    ctx.fillStyle = '#451a03';
    ctx.fillRect(678, 124, 200, 180);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(692, 164, 172, 10);
    ctx.fillRect(692, 234, 172, 10);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(710, 134, 52, 28);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(822, 212, 16, 0, Math.PI * 2);
    ctx.fill();

    // Reaction Image Crate (x:72%, y:62%, w:20%, h:22%)
    ctx.fillStyle = '#78350f';
    ctx.fillRect(700, 344, 176, 98);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    const shimmer = Math.sin(time / 240) > 0 ? 'RARE MEMES' : 'SMUG FOXES';
    ctx.fillText(shimmer, 742, 398);

    this.drawNavSign(ctx, 28, 452, 220, 56, '<- #general');
  }

  drawVoiceLounge(ctx, w, h, state, time) {
    ctx.fillStyle = '#18142c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#251d42';
    ctx.fillRect(0, 392, w, 148);

    // Sound equalizer bars across ceiling
    for (let i = 0; i < 22; i += 1) {
      const barH = 18 + Math.abs(Math.sin(time / 180 + i * 0.7)) * 42;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(88, 101, 242, 0.55)' : 'rgba(244, 114, 182, 0.45)';
      ctx.fillRect(42 + i * 40, 26, 26, barH);
    }

    // DJ bossman & gava booth (x:8%, y:26%, w:26%, h:44%)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(80, 250, 236, 134);
    ctx.strokeStyle = '#6366f1';
    ctx.strokeRect(80, 250, 236, 134);
    this.drawCharacterSprite(ctx, 142, 216, '#22c55e', '#bbf7d0', 'bossman', false);
    this.drawCharacterSprite(ctx, 252, 216, '#a855f7', '#f5d0fe', 'gava', false);

    // TETR.IO Arcade Cabinet (x:38%, y:30%, w:17%, h:44%)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(372, 168, 152, 222);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.strokeRect(372, 168, 152, 222);
    ctx.fillStyle = '#082f49';
    ctx.fillRect(390, 194, 116, 98);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(420, 228, 22, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(442, 228, 22, 22);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(442, 250, 22, 22);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('TETR.IO', 418, 188);

    // Cocoa & Blanket Table (x:57%, y:54%, w:16%, h:24%)
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(552, 314, 144, 88);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(574, 294, 24, 20);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(622, 292, 54, 24);

    // Striker & Vanity Sanctuary Gate (x:75%, y:22%, w:21%, h:54%)
    ctx.fillStyle = state.getFlag('sanctuaryGateOpen') ? '#064e3b' : '#3b0764';
    ctx.fillRect(726, 126, 194, 270);
    ctx.strokeStyle = '#f4c95d';
    ctx.strokeRect(726, 126, 194, 270);
    if (!state.getFlag('sanctuaryGateOpen')) {
      this.drawCharacterSprite(ctx, 774, 252, '#ef4444', '#fecaca', 'Striker', false);
      this.drawCharacterSprite(ctx, 864, 252, '#8b5cf6', '#ddd6fe', 'Vanity', false);
    } else {
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('GATE OPEN', 784, 264);
    }

    this.drawNavSign(ctx, 36, 452, 220, 56, '<- #general');
    this.drawNavSign(ctx, 366, 452, 240, 56, '#stream-studio ->');
  }

  drawStudioLocker(ctx, w, h, state, time) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1e1310');
    bg.addColorStop(1, '#362018');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#291711';
    ctx.fillRect(0, 404, w, 136);

    // Orlando & Kasako ASCII Lore Banners (x:7%, y:16%, w:21%, h:36%)
    ctx.fillStyle = '#090d16';
    ctx.fillRect(72, 92, 192, 180);
    ctx.strokeStyle = '#f4c95d';
    ctx.strokeRect(72, 92, 192, 180);
    ctx.fillStyle = '#a5f3fc';
    ctx.font = '11px monospace';
    ctx.fillText(' /\\_/\\  ORLANDO &', 88, 134);
    ctx.fillText('( ^.^ )  KASAKO', 88, 154);
    ctx.fillText('LORE ARCHIVE WALL', 88, 196);

    // Stream Key Decryption Console (x:11%, y:55%, w:24%, h:24%)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(108, 300, 224, 122);
    ctx.strokeStyle = state.getFlag('streamKeyDecrypted') ? '#34d399' : '#38bdf8';
    ctx.strokeRect(108, 300, 224, 122);
    ctx.beginPath();
    ctx.strokeStyle = '#f4c95d';
    ctx.lineWidth = 2;
    for (let x = 0; x < 180; x += 6) {
      const y = 358 + Math.sin(x * 0.08 + time / 200) * 18;
      if (x === 0) ctx.moveTo(130 + x, y);
      else ctx.lineTo(130 + x, y);
    }
    ctx.stroke();

    // Asset Locker Terminal (x:41%, y:30%, w:24%, h:44%)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(398, 168, 224, 228);
    ctx.strokeStyle = state.getFlag('assetLockerSorted') ? '#34d399' : '#f59e0b';
    ctx.strokeRect(398, 168, 224, 228);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('ASSET LOCKER', 456, 214);
    ctx.fillStyle = state.getFlag('assetLockerSorted') ? '#34d399' : '#fbbf24';
    ctx.fillText(state.getFlag('assetLockerSorted') ? '[SORTED]' : '[CORRUPT FILES]', 448, 260);

    // Automated Mod Bot Firewall (x:71%, y:28%, w:22%, h:46%)
    ctx.fillStyle = '#111827';
    ctx.fillRect(688, 156, 206, 240);
    ctx.strokeStyle = state.getFlag('botOverrideCleared') ? '#34d399' : '#f43f5e';
    ctx.strokeRect(688, 156, 206, 240);
    ctx.fillStyle = state.getFlag('botOverrideCleared') ? '#6ee7b7' : '#fda4af';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('BOT FIREWALL', 736, 206);

    this.drawNavSign(ctx, 36, 452, 240, 56, '<- #voice-lounge');
  }

  drawModSanctuary(ctx, w, h, state, time) {
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#151c33';
    ctx.fillRect(0, 396, w, 144);

    // Sweeping red patrol laser decoration
    const laserX = 120 + ((Math.sin(time / 700) + 1) / 2) * 720;
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(laserX, 0);
    ctx.lineTo(laserX, 396);
    ctx.stroke();

    // Miya & Raeka (x:7%, y:36%, w:23%, h:42%)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(72, 260, 210, 128);
    this.drawCharacterSprite(ctx, 130, 224, '#f472b6', '#fbcfe8', 'Miya', false);
    this.drawCharacterSprite(ctx, 222, 224, '#06b6d4', '#cffafe', 'Raeka', false);

    // Orlando & nibarder (x:33%, y:44%, w:21%, h:34%)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(324, 280, 194, 114);
    this.drawCharacterSprite(ctx, 376, 248, '#f59e0b', '#fef3c7', 'Orlando', false);
    this.drawCharacterSprite(ctx, 466, 248, '#3b82f6', '#dbeafe', 'nibarder', false);

    // FAAC Legacy Terminal (x:57%, y:24%, w:17%, h:44%)
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(552, 136, 158, 228);
    ctx.strokeStyle = state.loopCount >= 3 ? '#22d3ee' : '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(552, 136, 158, 228);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('FAAC LEGACY', 586, 174);
    ctx.fillText('TERMINAL', 596, 192);

    // Glitched Floor Tile behind FAAC terminal (x:59%, y:70%, w:14%, h:14%)
    const stats = state.getCompletionStats();
    ctx.fillStyle = stats.readyForBackrooms ? '#facc15' : '#334155';
    ctx.fillRect(568, 382, 130, 68);
    ctx.strokeStyle = Math.sin(time / 160) > 0 ? '#facc15' : '#22d3ee';
    ctx.strokeRect(568, 382, 130, 68);
    ctx.fillStyle = stats.readyForBackrooms ? '#0f172a' : '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(stats.readyForBackrooms ? 'BACKROOMS OPEN' : 'GLITCHED TILE', 584, 420);

    // Admin Tower Elevator (x:78%, y:22%, w:18%, h:54%)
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
    ctx.fillStyle = state.getFlag('seedAllied') ? 'rgba(52, 211, 153, 0.14)' : 'rgba(244, 63, 94, 0.14)';
    ctx.fillRect(138, 166, 220, 244);
    this.drawCharacterSprite(
      ctx,
      248,
      284,
      state.getFlag('seedAllied') ? '#10b981' : '#e11d48',
      '#fecdd3',
      state.getFlag('seedAllied') ? 'Seed (Ally)' : 'Seed (Mod Armor)',
      false
    );

    // Henry & Automated Command Console (x:52%, y:24%, w:34%, h:54%)
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(504, 136, 316, 276);
    ctx.strokeStyle = Math.sin(time / 250) > 0 ? '#818cf8' : '#f43f5e';
    ctx.lineWidth = 3;
    ctx.strokeRect(504, 136, 316, 276);
    this.drawCharacterSprite(ctx, 662, 250, '#475569', '#e2e8f0', 'Henry', false);
    ctx.fillStyle = '#a5b4fc';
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
      ctx.fillRect(x, 148, 178, 224);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 148, 178, 224);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(title, x + 16, 186);
    };
    drawStation(80, 'CHAT LOGS');
    drawStation(308, 'DEV_SECRET.TXT');
    drawStation(530, 'ASCII GALLERY');
    drawStation(746, 'CREDITS');

    this.drawNavSign(ctx, 36, 452, 220, 56, '<- #mod-sanctuary');
  }

  drawGustavoPeek(ctx, _w, _h, time) {
    const bob = Math.sin(time / 260) * 3;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(816, 190 + bob, 74, 114, 12);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(853, 226 + bob, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('GUSTAVO!', 824, 286 + bob);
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
    for (const f of this.snowflakes) {
      f.y += f.speed;
      f.x += f.drift;
      if (f.y > h) {
        f.y = -4;
        f.x = Math.random() * w;
      }
      if (f.x < 0) f.x = w;
      if (f.x > w) f.x = 0;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
