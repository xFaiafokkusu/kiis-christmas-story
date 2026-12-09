import { getExitDestination, TASK_MINIGAME_META } from '../engine/RunRandomizer.js';

function getStationLabel(state, stationId, fallback) {
  const mgId = state?.run?.layout?.stationTasks?.[stationId];
  return (mgId && TASK_MINIGAME_META[mgId]?.title) || fallback;
}

/**
 * All 8 interconnected Discord/hybrid scenes, channel unlock gates,
 * percentage-positioned hotspots, and FAAC right-click inspection texts.
 * Coordinates for randomized slots are resolved dynamically via RunRandomizer.js.
 */

export const INITIAL_SCENE = 'discord_hub';

const FIREFOX_ROAST_ITEMS = {
  emergency_override_link: 'firefox_roast_override_link',
  archival_gift_box: 'firefox_roast_gift_box',
  fake_admin_pass: 'firefox_roast_fake_admin',
  legacy_admin_pass: 'firefox_roast_legacy_admin',
  cozy_coaxing_kit: 'firefox_roast_cozy_kit',
  peace_offering_package: 'firefox_roast_peace_offering',
  underground_archive_pass: 'firefox_roast_archive_pass',
  mystery_disguise: 'firefox_roast_mystery_disguise',
  restored_master_key: 'firefox_roast_restored_key',
  master_override_usb: 'firefox_roast_usb',
};

const SCENE_LABELS = {
  discord_hub: '#general',
  meme_archive: '#memes-and-archive',
  voice_lounge: '#voice-lounge',
  studio_locker: '#stream-studio',
};

function interactHubCache(hotspotId, state, engine) {
  const flag = `searched_${hotspotId}`;
  const isStarterSoftlocked =
    !state.getFlag('hubPowerRestored') &&
    !state.hasItem('emergency_override_link') &&
    state.getFlag('searched_hub_server_rack') &&
    state.getFlag('searched_hub_gift_crate') &&
    state.getFlag('searched_hub_cable_pile') &&
    (!state.hasItem('festive_fairy_lights') || !state.hasItem('broken_server_cable'));

  if (state.getFlag(flag)) {
    if (isStarterSoftlocked) {
      if (!state.hasItem('festive_fairy_lights')) {
        engine.dialogue.start('hub_cache_lights');
        return;
      }
      if (!state.hasItem('broken_server_cable')) {
        engine.dialogue.start('hub_cache_cable');
        return;
      }
    }
    engine.dialogue.start('hub_cache_empty');
    return;
  }

  state.setFlag(flag, true);
  let reward = state.run?.layout?.hubCacheMap?.[hotspotId];
  if (!reward && !state.getFlag('hubPowerRestored') && !state.hasItem('emergency_override_link')) {
    if (!state.hasItem('festive_fairy_lights')) reward = 'festive_fairy_lights';
    else if (!state.hasItem('broken_server_cable')) reward = 'broken_server_cable';
  }
  reward = reward || 'bonus_stardust';

  if (reward === 'festive_fairy_lights') {
    engine.dialogue.start('hub_cache_lights');
  } else if (reward === 'broken_server_cable') {
    engine.dialogue.start('hub_cache_cable');
  } else {
    engine.dialogue.start('hub_cache_bonus');
  }
}

function interactWorldStash(hotspotId, state, engine) {
  const flag = `searched_${hotspotId}`;
  if (state.getFlag(flag)) {
    engine.dialogue.start('stash_empty');
    return;
  }
  state.setFlag(flag, true);
  const reward = state.run?.layout?.worldStashMap?.[hotspotId] || 'stardust_bundle';
  if (reward === 'vod_bundle') {
    engine.dialogue.start('stash_found_vod');
  } else if (reward === 'meme_bundle') {
    engine.dialogue.start('stash_found_meme');
  } else if (reward === 'cocoa_bundle') {
    engine.dialogue.start('stash_found_cocoa');
  } else {
    engine.dialogue.start('stash_found_bonus');
  }
}

const SEED_MAGAZINE_MODAL = {
  title: 'MEETING THE REAL SEED — Mod Magazine Special',
  src: './assets/images/meeting-the-real-seed.jpg',
  caption: 'Know more about your favorite moderators while they wait for their car repairs.',
  alt: 'Meeting the Real Seed — interview magazine page with Henry and Seed',
};

export const SCENES = {
  discord_hub: {
    id: 'discord_hub',
    channelName: '#general — Discord Hub',
    title: '#general — Discord Hub',
    theme: 'discord_hub',
    isUnlocked: () => true,
    hotspots: [
      {
        id: 'hub_kiichan',
        label: 'Kiichan',
        x: 5,
        y: 44,
        width: 13,
        height: 36,
        getDialogueId: (state) => {
          if (state.getFlag('hubPowerRestored')) return 'kiichan_hub_powered';
          return 'kiichan_intro';
        },
        onUseItem: {
          archival_gift_box: 'kiichan_receive_gift',
        },
        faacInspect:
          'FAAC: "Look at her—three hours from showtime and still radiating vibrant, enthusiastic, peak gremlin-like energy! Always super receptive to her viewers, even while Henry buried the admin perms under six firewalls."',
      },
      {
        id: 'hub_faac_fairy',
        label: 'FAAC (UI Guide & Hints)',
        x: 14,
        y: 22,
        width: 7,
        height: 18,
        getDialogueId: () => 'faac_navi_menu',
        faacInspect:
          'FAAC: "Hey! Listen! That’s me—your glowing holiday fairy guide! Left-click me (or the 🧚 Hey! Listen! button at the top-right) anytime for a UI walkthrough or a hint!"',
      },
      {
        id: 'hub_announcement_board',
        label: 'Announcement Board',
        x: 22,
        y: 16,
        width: 22,
        height: 32,
        getDialogueId: (state) =>
          state.getFlag('hubPowerRestored') ? 'hub_board_online' : 'hub_board_dark',
        onUseItem: {
          emergency_override_link: 'hub_board_restore',
        },
        faacInspect:
          'FAAC: "That board used to announce every cozy stream. Right now it’s flashing 404—its power line got snipped during the lockdown."',
      },
      {
        id: 'hub_bq_grass_statues',
        label: 'BQ & sir Grass Statues',
        x: 47,
        y: 20,
        width: 17,
        height: 38,
        getDialogueId: () => 'statues_inspect_talk',
        faacInspect:
          'FAAC: "Solid gold statues of BQ & sir Grass—pillars of the old community. Wait—someone scratched an old ModMail password onto the back of sir Grass’s plinth: **SAPAKAN TAYO GRASS**?!"',
      },
      {
        id: 'hub_server_rack',
        label: 'Fairy-Lit Server Rack',
        x: 67,
        y: 20,
        width: 13,
        height: 42,
        onInteract: (state, engine) => interactHubCache('hub_server_rack', state, engine),
        faacInspect:
          'FAAC: "Someone stashed spare hardware around these Discord routing blades. Check all three hub spots—Henry scrambles where things land every lockdown."',
      },
      {
        id: 'hub_gift_crate',
        label: 'Holiday Supply Crate',
        x: 83,
        y: 28,
        width: 13,
        height: 22,
        onInteract: (state, engine) => interactHubCache('hub_gift_crate', state, engine),
        faacInspect:
          'FAAC: "A festive parcel crate knocked sideways near the racks. Might hold fairy lights, a snapped cable, or spare Stardust!"',
      },
      {
        id: 'hub_cable_pile',
        label: 'Snowy Cable Pile',
        x: 83,
        y: 56,
        width: 14,
        height: 21,
        onInteract: (state, engine) => interactHubCache('hub_cable_pile', state, engine),
        faacInspect:
          'FAAC: "A snowdrift mound next to the router junction. Worth digging through for spare hub parts!"',
      },
      {
        id: 'hub_firefox_tear',
        label: 'Firefox (4th-Wall Tear)',
        x: 81,
        y: 5,
        width: 15,
        height: 12,
        glitched: true,
        getDialogueId: () => 'firefox_hub_talk',
        onUseItem: FIREFOX_ROAST_ITEMS,
        onUseAnyItem: 'firefox_roast_raw',
        faacInspect:
          'FAAC: "Hey! Listen! Firefox tore a tiny dev window right into #general! Try clicking him or showing him something you crafted!"',
      },
      {
        id: 'hub_trapdoor',
        label: 'Lobby Trapdoor',
        x: 39,
        y: 63,
        width: 14,
        height: 15,
        glitched: true,
        onInteract: (state, engine) => {
          if (state.getFlag('trapdoorUnlocked')) {
            engine.loadScene('trapdoor_tunnel');
          } else if (
            state.loopCount > 1 ||
            state.meta.endingsUnlocked.length > 0 ||
            state.hasKnownCode('LOBBY-TILE-07')
          ) {
            engine.dialogue.start('hub_trapdoor_prompt_meta');
          } else {
            engine.dialogue.start('hub_trapdoor_prompt');
          }
        },
        faacInspect:
          'FAAC: "Wait... a floor tile under #general is sealed with an odd latch. Could be a maintenance bypass hatch."',
      },
      {
        id: 'hub_exit_left',
        label: (state) => `Go to ${SCENE_LABELS[getExitDestination('discord_hub', 'left', state)]}`,
        x: 2,
        y: 83,
        width: 25,
        height: 13,
        onInteract: (state, engine) => {
          if (!state.getFlag('hubPowerRestored')) {
            engine.dialogue.start('channel_locked_power');
          } else {
            engine.loadScene(getExitDestination('discord_hub', 'left', state));
          }
        },
        faacInspect: (state) =>
          `FAAC: "Stairs leading over to ${SCENE_LABELS[getExitDestination('discord_hub', 'left', state)]}."`,
      },
      {
        id: 'hub_exit_right',
        label: (state) => `Go to ${SCENE_LABELS[getExitDestination('discord_hub', 'right', state)]}`,
        x: 73,
        y: 83,
        width: 25,
        height: 13,
        onInteract: (state, engine) => {
          if (!state.getFlag('hubPowerRestored')) {
            engine.dialogue.start('channel_locked_power');
          } else {
            engine.loadScene(getExitDestination('discord_hub', 'right', state));
          }
        },
        faacInspect: (state) =>
          `FAAC: "Path leading directly to ${SCENE_LABELS[getExitDestination('discord_hub', 'right', state)]}."`,
      },
    ],
  },

  meme_archive: {
    id: 'meme_archive',
    channelName: '#memes-and-archive',
    title: '#memes-and-archive — Underground Vault',
    theme: 'meme_archive',
    isUnlocked: (state) => Boolean(state.getFlag('hubPowerRestored')),
    hotspots: [
      {
        id: 'archive_task_panel',
        label: (state) => `Task: ${getStationLabel(state, 'archive_task_panel', 'Archive Maintenance')}`,
        x: 8,
        y: 8,
        width: 24,
        height: 15,
        onInteract: (state, engine) => {
          if (state.getFlag('archiveTaskDone')) {
            engine.dialogue.start('archive_task_done');
          } else {
            engine.dialogue.start('archive_task_prompt');
          }
        },
        faacInspect: (state) =>
          `FAAC: "An auxiliary maintenance panel wired into #memes-and-archive (${getStationLabel(state, 'archive_task_panel', 'Task')})."`,
      },
      {
        id: 'gava_cosplay_corner',
        label: 'Koyi (Cosplay Text Nook)',
        x: 39,
        y: 6,
        width: 22,
        height: 13,
        getDialogueId: () => 'gava_text_chat_talk',
        faacInspect:
          'FAAC: "Koyi’s cozy text-only cosplay corner in #memes-and-archive. Strictly allergic to joining VCs—pure keyboard commentary only."',
      },
      {
        id: 'deleted_user_pin',
        label: 'Pinned Message (07/11/2021)',
        x: 64,
        y: 6,
        width: 18,
        height: 12,
        getDialogueId: () => 'deleted_user_faac_note',
        faacInspect: 'FAAC: "...Hey! Listen! We are NOT talking about that."',
      },
      {
        id: 'archive_seed_magazine',
        label: 'Magazine: Meeting the Real Seed',
        x: 84,
        y: 6,
        width: 11,
        height: 13,
        onInteract: (_state, engine) => engine.openImage(SEED_MAGAZINE_MODAL),
        faacInspect:
          'FAAC: "Hey! Listen! A glossy waiting-room magazine issue: \'MEETING THE **REAL SEED** — Know more about your favorite moderators while they wait for their **CAR REPAIRS**.\' Click to read the full interview!"',
      },
      {
        id: 'aneno_grasshiro_desk',
        label: 'aneno & Timeless',
        x: 8,
        y: 34,
        width: 22,
        height: 42,
        getDialogueId: () => 'aneno_grasshiro_talk',
        faacInspect:
          'FAAC: "aneno (still recovering from Kiichan’s Finding Aneno beach episode) and Timeless—who isn’t a mod at all, he just helps out nonstop!"',
      },
      {
        id: 'sans_kasako_stall',
        label: 'sans & kasako Stall',
        x: 39,
        y: 34,
        width: 22,
        height: 42,
        getDialogueId: () => 'sans_kasako_talk',
        faacInspect:
          'FAAC: "kasako writes legendary lore logs about Kiichan’s friends, while sans hustles Maid Outfits behind a trench coat. Don’t ask about the supply chain."',
      },
      {
        id: 'archive_vod_shelf',
        label: 'Archival Shelf',
        x: 70,
        y: 20,
        width: 22,
        height: 34,
        onInteract: (state, engine) => interactWorldStash('archive_vod_shelf', state, engine),
        faacInspect:
          'FAAC: "Shelves stuffed with stream backups and hidden stashes. Who knows what landed here this run!"',
      },
      {
        id: 'meme_crate',
        label: 'Vault Storage Crate',
        x: 70,
        y: 58,
        width: 22,
        height: 20,
        onInteract: (state, engine) => interactWorldStash('meme_crate', state, engine),
        faacInspect:
          'FAAC: "A locked-down meme crate tucked under the archive shelf—worth rummaging through."',
      },
      {
        id: 'memes_back_hub',
        label: (state) => `Go to ${SCENE_LABELS[getExitDestination('meme_archive', 'back', state)]}`,
        x: 3,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (state, engine) =>
          engine.loadScene(getExitDestination('meme_archive', 'back', state)),
        faacInspect: (state) =>
          `FAAC: "Channel doorway connecting to ${SCENE_LABELS[getExitDestination('meme_archive', 'back', state)]}."`,
      },
      {
        id: 'memes_side_exit',
        label: (state) => `Go to ${SCENE_LABELS[getExitDestination('meme_archive', 'side', state)]}`,
        x: 72,
        y: 83,
        width: 25,
        height: 13,
        onInteract: (state, engine) =>
          engine.loadScene(getExitDestination('meme_archive', 'side', state)),
        faacInspect: (state) =>
          `FAAC: "Side corridor connecting to ${SCENE_LABELS[getExitDestination('meme_archive', 'side', state)]}."`,
      },
    ],
  },

  voice_lounge: {
    id: 'voice_lounge',
    channelName: '#voice-lounge',
    title: '#voice-lounge — Stage & Arcade',
    theme: 'voice_lounge',
    isUnlocked: (state) => Boolean(state.getFlag('hubPowerRestored')),
    hotspots: [
      {
        id: 'dj_bossman_gava',
        label: 'DJ bossman',
        x: 6,
        y: 28,
        width: 20,
        height: 46,
        getDialogueId: () => 'bossman_gava_talk',
        faacInspect:
          'FAAC: "bossman keeps the Minecraft server humming on 20 TPS and spotted strange traffic entering the Mod Sanctuary."',
      },
      {
        id: 'tetrio_cabinet',
        label: 'TETR.IO Arcade Cabinet',
        x: 29,
        y: 28,
        width: 20,
        height: 46,
        getDialogueId: () => 'tetrio_cabinet_intro',
        faacInspect:
          'FAAC: "Striker & Orlando only respect serious stack speed. Clear 15 full lines in 90s under 1-hole rising garbage pressure to print a TETR.IO High-Score Pass!"',
      },
      {
        id: 'lounge_snack_table',
        label: 'Lounge Supply Table',
        x: 52,
        y: 46,
        width: 20,
        height: 28,
        onInteract: (state, engine) => interactWorldStash('lounge_snack_table', state, engine),
        faacInspect:
          'FAAC: "A snack-and-supply table in the corner of voice chat. Check what’s sitting on top!"',
      },
      {
        id: 'striker_vanity_gate',
        label: 'Striker & Orlando (Sanctuary Gate)',
        x: 75,
        y: 22,
        width: 21,
        height: 54,
        onInteract: (state, engine) => {
          if (state.getFlag('sanctuaryGateOpen')) {
            engine.loadScene('mod_sanctuary');
          } else {
            engine.dialogue.start('striker_vanity_talk');
          }
        },
        onUseItem: {
          tetrio_pass: 'gate_open_tetrio',
          mystery_disguise: 'gate_open_disguise',
          legacy_admin_pass: 'gate_open_legacy',
        },
        faacInspect:
          'FAAC: "Striker—legendary editor of server slander videos—and Orlando, Raeka’s manager and a constant chatter on Kiichan’s server."',
      },
      {
        id: 'voice_back_hub',
        label: (state) => `Go to ${SCENE_LABELS[getExitDestination('voice_lounge', 'back', state)]}`,
        x: 3,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (state, engine) =>
          engine.loadScene(getExitDestination('voice_lounge', 'back', state)),
        faacInspect: (state) =>
          `FAAC: "Channel doorway connecting to ${SCENE_LABELS[getExitDestination('voice_lounge', 'back', state)]}."`,
      },
      {
        id: 'voice_to_studio',
        label: (state) => `Go to ${SCENE_LABELS[getExitDestination('voice_lounge', 'side', state)]}`,
        x: 37,
        y: 83,
        width: 27,
        height: 13,
        onInteract: (state, engine) =>
          engine.loadScene(getExitDestination('voice_lounge', 'side', state)),
        faacInspect: (state) =>
          `FAAC: "Connects straight into ${SCENE_LABELS[getExitDestination('voice_lounge', 'side', state)]}."`,
      },
    ],
  },

  studio_locker: {
    id: 'studio_locker',
    channelName: '#stream-studio',
    title: '#stream-studio — Broadcast Lodge & Locker',
    theme: 'studio_locker',
    isUnlocked: (state) => Boolean(state.getFlag('hubPowerRestored')),
    hotspots: [
      {
        id: 'studio_lore_banners',
        label: 'Orlando & Kasako Lore Banners',
        x: 5,
        y: 15,
        width: 20,
        height: 34,
        getDialogueId: () => 'studio_banners_read',
        faacInspect:
          'FAAC: "Text banners crafted by Orlando and Kasako—preserving every inside joke from Kiichan’s streams in crisp ASCII."',
      },
      {
        id: 'studio_supply_crate',
        label: 'Studio Prop Locker',
        x: 5,
        y: 53,
        width: 20,
        height: 24,
        onInteract: (state, engine) => interactWorldStash('studio_supply_crate', state, engine),
        faacInspect:
          'FAAC: "A festive wooden prop chest tucked below the lore banners. Always worth checking for supplies!"',
      },
      {
        id: 'stream_key_console',
        label: (state) => `Task: ${getStationLabel(state, 'stream_key_console', 'Stream Key Console')}`,
        x: 28,
        y: 28,
        width: 20,
        height: 48,
        onInteract: (state, engine) => {
          if (state.getFlag('streamKeyDecrypted')) {
            engine.dialogue.start('stream_key_already_done');
          } else {
            engine.dialogue.start('stream_key_prompt');
          }
        },
        onUseItem: {
          restored_master_key: 'stream_key_instant_bypass',
        },
        faacInspect: (state) =>
          `FAAC: "Broadcast console running: ${getStationLabel(state, 'stream_key_console', 'Stream Key Decryption')} — or use a Restored Master Key."`,
      },
      {
        id: 'asset_locker_terminal',
        label: (state) => `Task: ${getStationLabel(state, 'asset_locker_terminal', 'Asset Locker Terminal')}`,
        x: 51,
        y: 28,
        width: 20,
        height: 48,
        onInteract: (state, engine) => {
          if (state.getFlag('assetLockerSorted')) {
            engine.dialogue.start('asset_locker_already_done');
          } else {
            engine.dialogue.start('asset_locker_prompt');
          }
        },
        faacInspect: (state) =>
          `FAAC: "Studio locker terminal running: ${getStationLabel(state, 'asset_locker_terminal', 'Asset Locker Sorting')}."`,
      },
      {
        id: 'mod_bot_firewall',
        label: (state) => `Task: ${getStationLabel(state, 'mod_bot_firewall', 'Mod Bot Firewall')}`,
        x: 74,
        y: 28,
        width: 20,
        height: 48,
        onInteract: (state, engine) => {
          if (state.getFlag('botOverrideCleared')) {
            engine.dialogue.start('bot_firewall_cleared');
          } else {
            engine.dialogue.start('bot_firewall_prompt');
          }
        },
        faacInspect: (state) =>
          `FAAC: "Security junction running: ${getStationLabel(state, 'mod_bot_firewall', 'Discord Bot Override')}."`,
      },
      {
        id: 'studio_back_voice',
        label: (state) => `Go to ${SCENE_LABELS[getExitDestination('studio_locker', 'back', state)]}`,
        x: 3,
        y: 83,
        width: 25,
        height: 13,
        onInteract: (state, engine) =>
          engine.loadScene(getExitDestination('studio_locker', 'back', state)),
        faacInspect: (state) =>
          `FAAC: "Head through to ${SCENE_LABELS[getExitDestination('studio_locker', 'back', state)]}."`,
      },
      {
        id: 'studio_to_hub',
        label: (state) => `Go to ${SCENE_LABELS[getExitDestination('studio_locker', 'side', state)]}`,
        x: 72,
        y: 83,
        width: 25,
        height: 13,
        onInteract: (state, engine) =>
          engine.loadScene(getExitDestination('studio_locker', 'side', state)),
        faacInspect: (state) =>
          `FAAC: "Return link straight to ${SCENE_LABELS[getExitDestination('studio_locker', 'side', state)]}."`,
      },
    ],
  },

  mod_sanctuary: {
    id: 'mod_sanctuary',
    channelName: '#mod-sanctuary',
    title: '#mod-sanctuary — High-Security Archive',
    theme: 'mod_sanctuary',
    isUnlocked: (state) => Boolean(state.getFlag('sanctuaryGateOpen')),
    hotspots: [
      {
        id: 'sanctuary_task_panel',
        label: (state) => `Task: ${getStationLabel(state, 'sanctuary_task_panel', 'Sanctuary Terminal')}`,
        x: 6,
        y: 8,
        width: 24,
        height: 15,
        onInteract: (state, engine) => {
          if (state.getFlag('sanctuaryTaskDone')) {
            engine.dialogue.start('sanctuary_task_done');
          } else {
            engine.dialogue.start('sanctuary_task_prompt');
          }
        },
        faacInspect: (state) =>
          `FAAC: "A sanctuary audit terminal running: ${getStationLabel(state, 'sanctuary_task_panel', 'Task')}."`,
      },
      {
        id: 'miya_raeka_desk',
        label: 'Miya & Raeka (Lorekeepers)',
        x: 6,
        y: 34,
        width: 21,
        height: 42,
        getDialogueId: () => 'miya_raeka_talk',
        faacInspect:
          'FAAC: "Miya—one of Kiichan’s beloved wives—and Raeka, the VTuber dragon. Together they guard the deepest server lore."',
      },
      {
        id: 'orlando_nibarder_bench',
        label: 'Orlando & nibarder',
        x: 30,
        y: 34,
        width: 21,
        height: 42,
        getDialogueId: () => 'orlando_nibarder_talk',
        faacInspect:
          'FAAC: "Orlando (Raeka’s manager and Kiichan lore scribe) and nibarder are frantically patching server infrastructure by hand."',
      },
      {
        id: 'faac_legacy_terminal',
        label: 'FAAC Legacy Terminal',
        x: 54,
        y: 22,
        width: 21,
        height: 42,
        glitched: true,
        getDialogueId: (state) => {
          if (state.loopCount >= 3 || state.hasItem('master_override_usb')) {
            return 'faac_terminal_run3';
          }
          if (state.loopCount === 2 || state.hasEnding('ending_a')) {
            return 'faac_terminal_run2';
          }
          return 'faac_terminal_run1';
        },
        faacInspect: (state) =>
          state.loopCount > 1 || state.meta.endingsUnlocked.length > 0
            ? 'FAAC: "Wait a second... my old manager console is still wired beneath the sanctuary! In deeper timelines, Firefox and I can hijack everything from here."'
            : 'FAAC: "Huh... my old manager console is still tucked down here under the sanctuary, though its admin terminal is locked tight."',
      },
      {
        id: 'glitched_floor_tile',
        label: 'Glitched Floor Tile',
        x: 56,
        y: 66,
        width: 17,
        height: 13,
        glitched: true,
        onInteract: (state, engine) => {
          const stats = state.getCompletionStats();
          const isMetaRevealed = state.loopCount > 1 || state.meta.endingsUnlocked.length > 0;
          if (stats.readyForBackrooms) {
            state.meta.backroomsUnlocked = true;
            state.save();
            engine.dialogue.start('backrooms_unlock_enter');
          } else if (isMetaRevealed) {
            engine.dialogue.start('glitched_tile_locked');
          } else {
            engine.dialogue.start('glitched_tile_locked_run1');
          }
        },
        faacInspect: (state) =>
          state.loopCount > 1 || state.meta.endingsUnlocked.length > 0
            ? 'FAAC: "A buzzing yellow seam under the terminal floor... It looks like it leads completely outside the game’s boundaries if you ever hit 100% completion."'
            : 'FAAC: "A loose yellow tile humming quietly behind the terminal. Looks completely sealed shut."',
      },
      {
        id: 'sanctuary_elevator',
        label: 'Admin Tower Elevator',
        x: 78,
        y: 22,
        width: 18,
        height: 54,
        onInteract: (state, engine) => {
          if (state.getFlag('elevatorUnlocked')) {
            engine.loadScene('admin_tower');
          } else if (
            state.hasItem('fake_admin_pass') ||
            state.hasItem('legacy_admin_pass') ||
            state.hasItem('mystery_disguise')
          ) {
            engine.dialogue.start('elevator_locked');
          } else {
            engine.dialogue.start('elevator_locked_denied');
          }
        },
        onUseItem: {
          fake_admin_pass: 'elevator_use_fake_pass',
          legacy_admin_pass: 'elevator_use_legacy_pass',
          mystery_disguise: 'elevator_use_disguise',
        },
        faacInspect:
          'FAAC: "Direct lift to Henry’s Obsidian Administrative Tower. Watch out—testing it without clearance costs a Leg!"',
      },
      {
        id: 'sanctuary_back_voice',
        label: 'Back to #voice-lounge',
        x: 4,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('voice_lounge'),
        faacInspect: 'FAAC: "Slip back past Striker & Orlando into #voice-lounge."',
      },
    ],
  },

  trapdoor_tunnel: {
    id: 'trapdoor_tunnel',
    channelName: '#trapdoor-tunnel',
    title: '#trapdoor-tunnel — Firefox Shortcut',
    theme: 'trapdoor_tunnel',
    isUnlocked: (state) => Boolean(state.getFlag('trapdoorUnlocked')),
    hotspots: [
      {
        id: 'firefox_node',
        label: 'Firefox (Meta-Terminal)',
        x: 18,
        y: 28,
        width: 28,
        height: 46,
        glitched: true,
        getDialogueId: () => 'firefox_tunnel_talk',
        onUseItem: FIREFOX_ROAST_ITEMS,
        onUseAnyItem: 'firefox_roast_raw',
        faacInspect:
          'FAAC: "Hey! Listen! Firefox lives right inside the source frame between timelines. Show him crafted items for pure dev sarcasm!"',
      },
      {
        id: 'office_hatch',
        label: "Henry's Office Hatch",
        x: 58,
        y: 24,
        width: 26,
        height: 52,
        onInteract: (state, engine) => {
          if (state.getFlag('officeHatchUnlocked')) {
            engine.loadScene('admin_tower');
          } else {
            engine.dialogue.start('office_hatch_prompt');
          }
        },
        faacInspect:
          'FAAC: "A covert ladder straight up into Henry’s private command tower—bypassing half the server lockdown!"',
      },
      {
        id: 'tunnel_back_hub',
        label: 'Climb to #general',
        x: 4,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('discord_hub'),
        faacInspect: 'FAAC: "Climb back up through the flickering lobby tile."',
      },
    ],
  },

  admin_tower: {
    id: 'admin_tower',
    channelName: '#admin-tower',
    title: '#admin-tower — Mod Vault & Command Console',
    theme: 'admin_tower',
    isUnlocked: (state) =>
      Boolean(state.getFlag('elevatorUnlocked') || state.getFlag('officeHatchUnlocked')),
    hotspots: [
      {
        id: 'seed_enforcer',
        label: 'Seed (Enforcer Mod)',
        x: 14,
        y: 30,
        width: 24,
        height: 48,
        getDialogueId: (state) => {
          if (state.getFlag('seedAllied')) return 'seed_allied_chat';
          return 'seed_confrontation';
        },
        onUseItem: {
          cozy_coaxing_kit: 'seed_use_cozy_kit',
          peace_offering_package: 'seed_use_peace_offering',
        },
        faacInspect:
          'FAAC: "Look at that oversized mod armor. Seed genuinely thinks he’s protecting the community—he doesn’t realize Henry is setting him up as the scapegoat."',
      },
      {
        id: 'henry_console',
        label: 'Henry & Command Console',
        x: 52,
        y: 24,
        width: 34,
        height: 54,
        getDialogueId: (state) => {
          if (state.getFlag('serverOverrideComplete') && state.getFlag('seedAllied')) {
            return 'henry_run3_climax';
          }
          if (
            state.getFlag('usedTrapdoorShortcut') ||
            state.loopCount >= 2 ||
            state.hasEnding('ending_a')
          ) {
            return 'henry_run2_climax';
          }
          return 'henry_run1_deflection';
        },
        faacInspect:
          'FAAC: "Henry—corporate schedules, sterile overlays, zero soul. Unless you have hard evidence and Seed’s trust, he’ll spin any confrontation."',
      },
      {
        id: 'tower_back_sanctuary',
        label: 'Exit to #general',
        x: 4,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('discord_hub'),
        faacInspect: 'FAAC: "Take the emergency return lift back to #general."',
      },
    ],
  },

  backrooms: {
    id: 'backrooms',
    channelName: '#the-backrooms [???]',
    title: 'The Backrooms — 100% Secret Digital Labyrinth',
    theme: 'backrooms',
    isUnlocked: (state) => Boolean(state.meta.backroomsUnlocked && state.getCompletionStats().readyForBackrooms),
    hotspots: [
      {
        id: 'backrooms_chat_logs',
        label: 'Floating Historical Chat Logs',
        x: 4,
        y: 27,
        width: 16,
        height: 42,
        onInteract: (_state, engine) => engine.openMinigame('backrooms_chat_logs'),
        faacInspect:
          'FAAC: "Echoes of real chaotic late-night voice calls, golden Discord screenshots, and wholesome holiday wishes suspended in amber."',
      },
      {
        id: 'backrooms_dev_notes',
        label: 'Developer Commentary Terminal',
        x: 23,
        y: 27,
        width: 16,
        height: 42,
        getDialogueId: () => 'backrooms_dev_read',
        faacInspect:
          'FAAC: "Firefox left raw developer notes in plain text files right on the yellow wallpaper."',
      },
      {
        id: 'backrooms_minigame_arcade',
        label: 'Minigame Arcade (All 22 Games)',
        x: 42,
        y: 24,
        width: 16,
        height: 45,
        glitched: true,
        onInteract: (_state, engine) => engine.openMinigame('backrooms_arcade'),
        faacInspect:
          'FAAC: "Hey! Listen! Firefox wired every single minigame into this Backrooms arcade cabinet—safe sandbox mode, zero Legs lost, test all 22 games anytime!"',
      },
      {
        id: 'backrooms_ascii_gallery',
        label: 'ASCII Art Gallery Wall',
        x: 61,
        y: 27,
        width: 16,
        height: 42,
        getDialogueId: () => 'backrooms_ascii_read',
        faacInspect:
          'FAAC: "Every community meme and fox portrait meticulously rendered in monospace."',
      },
      {
        id: 'backrooms_credits_podium',
        label: '100% Ending Screen & Special Thanks',
        x: 79,
        y: 27,
        width: 16,
        height: 42,
        getDialogueId: () => 'backrooms_credits_play',
        faacInspect:
          'FAAC: "The final pedestal at the end of everything—unlocking the true 100% Ending Screen, Title, and Special Thanks to everyone who helped make this project happen!"',
      },
      {
        id: 'backrooms_exit',
        label: 'Return to #mod-sanctuary',
        x: 4,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('mod_sanctuary'),
        faacInspect: 'FAAC: "Step back up through the glitched floor tile whenever you like."',
      },
    ],
  },
};
