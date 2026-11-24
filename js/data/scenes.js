/**
 * All 8 interconnected Discord/hybrid scenes, channel unlock gates,
 * percentage-positioned hotspots, and FAAC right-click inspection texts.
 */

export const INITIAL_SCENE = 'discord_hub';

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
        x: 7,
        y: 44,
        width: 14,
        height: 40,
        getDialogueId: (state) => {
          if (state.getFlag('hubPowerRestored')) return 'kiichan_hub_powered';
          return 'kiichan_intro';
        },
        onUseItem: {
          archival_gift_box: 'kiichan_receive_gift',
        },
        faacInspect:
          'FAAC: "Look at her—three hours from showtime and still radiating pure holiday optimism. She has no idea Henry buried the admin perms under six firewalls."',
      },
      {
        id: 'hub_announcement_board',
        label: 'Announcement Board',
        x: 25,
        y: 18,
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
        x: 49,
        y: 26,
        width: 18,
        height: 42,
        getDialogueId: () => 'statues_inspect_talk',
        faacInspect:
          'FAAC: "Solid gold statues of BQ & sir Grass—pillars of the old community. Legend says they channel the mythical Fox God role nobody has ever unlocked."',
      },
      {
        id: 'hub_server_rack',
        label: 'Fairy-Lit Server Rack',
        x: 70,
        y: 22,
        width: 13,
        height: 44,
        getDialogueId: (state) =>
          state.getFlag('tookFairyLights') ? 'hub_rack_done' : 'hub_rack_pickup',
        faacInspect:
          'FAAC: "Someone wrapped festive fairy lights around live Discord routing blades. Cozy? Yes. OSHA-compliant? Absolutely not."',
      },
      {
        id: 'hub_cable_pile',
        label: 'Snowy Cable Pile',
        x: 84,
        y: 62,
        width: 13,
        height: 22,
        getDialogueId: (state) =>
          state.getFlag('tookServerCable') ? 'hub_cable_done' : 'hub_cable_pickup',
        faacInspect:
          'FAAC: "A snapped Cat-6 cable half-buried in pixel snow. Pair it with something bright and conductive to jump-start the hub."',
      },
      {
        id: 'hub_trapdoor',
        label: 'Lobby Trapdoor',
        x: 31,
        y: 66,
        width: 15,
        height: 18,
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
          'FAAC: "Wait... a floor tile under #general is flickering with cyan code? Henry must have hidden a maintenance bypass hatch down there."',
      },
      {
        id: 'hub_to_memes',
        label: 'Go to #memes-and-archive',
        x: 1,
        y: 82,
        width: 24,
        height: 14,
        onInteract: (state, engine) => {
          if (!state.getFlag('hubPowerRestored')) {
            engine.dialogue.start('channel_locked_power');
          } else {
            engine.loadScene('meme_archive');
          }
        },
        faacInspect:
          'FAAC: "Stairs leading down to #memes-and-archive—aneno & grasshiro’s subterranean reaction vault."',
      },
      {
        id: 'hub_to_voice',
        label: 'Go to #voice-lounge',
        x: 74,
        y: 82,
        width: 25,
        height: 14,
        onInteract: (state, engine) => {
          if (!state.getFlag('hubPowerRestored')) {
            engine.dialogue.start('channel_locked_power');
          } else {
            engine.loadScene('voice_lounge');
          }
        },
        faacInspect:
          'FAAC: "You can hear faint LoL soundboard clips drifting from #voice-lounge. bossman & gava are definitely awake."',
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
        id: 'aneno_grasshiro_desk',
        label: 'aneno & grasshiro',
        x: 10,
        y: 34,
        width: 26,
        height: 44,
        getDialogueId: () => 'aneno_grasshiro_talk',
        faacInspect:
          'FAAC: "grasshiro was an old head mod before the corporate reshuffle demoted him. Now he and aneno guard the finest reaction images in server history."',
      },
      {
        id: 'sans_kasako_stall',
        label: 'sans & kasako Stall',
        x: 41,
        y: 36,
        width: 24,
        height: 42,
        getDialogueId: () => 'sans_kasako_talk',
        faacInspect:
          'FAAC: "kasako writes legendary lore logs about Kiichan’s friends, while sans hustles Maid Outfits behind a trench coat. Don’t ask about the supply chain."',
      },
      {
        id: 'archive_vod_shelf',
        label: 'Vintage VOD & Ribbon Shelf',
        x: 70,
        y: 22,
        width: 22,
        height: 36,
        getDialogueId: (state) =>
          state.getFlag('tookArchiveGiftParts') ? 'archive_shelf_empty' : 'archive_shelf_pickup',
        faacInspect:
          'FAAC: "A VHS-styled backup of Kiichan’s very first Christmas stream! Tied neatly beside a spare holiday ribbon."',
      },
      {
        id: 'meme_crate',
        label: 'Reaction Image Crate',
        x: 72,
        y: 62,
        width: 20,
        height: 22,
        getDialogueId: (state) =>
          state.getFlag('tookRareMeme') ? 'meme_crate_empty' : 'meme_crate_pickup',
        faacInspect:
          'FAAC: "Smug-fox reaction JPEGs compressed at 2009 quality. Worth their weight in Stardust down here."',
      },
      {
        id: 'memes_back_hub',
        label: 'Back to #general',
        x: 3,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('discord_hub'),
        faacInspect: 'FAAC: "Head back upstairs into the snowy town square of #general."',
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
        label: 'DJ bossman & gava',
        x: 8,
        y: 26,
        width: 26,
        height: 44,
        getDialogueId: () => 'bossman_gava_talk',
        faacInspect:
          'FAAC: "bossman keeps the Minecraft server humming on 20 TPS while gava casually cosplays the entire patch roster. They saw strange traffic entering the Mod Sanctuary."',
      },
      {
        id: 'tetrio_cabinet',
        label: 'TETR.IO Arcade Cabinet',
        x: 38,
        y: 30,
        width: 17,
        height: 44,
        getDialogueId: () => 'tetrio_cabinet_intro',
        faacInspect:
          'FAAC: "Striker & Vanity only respect raw stack speed. Clear 2 lines on this cabinet to print a verified TETR.IO High-Score Pass!"',
      },
      {
        id: 'lounge_snack_table',
        label: 'Cocoa & Blanket Table',
        x: 57,
        y: 54,
        width: 16,
        height: 24,
        getDialogueId: (state) =>
          state.getFlag('tookCocoaBlanket') ? 'lounge_table_empty' : 'lounge_table_pickup',
        faacInspect:
          'FAAC: "Steaming cocoa and a soft fox-embroidered blanket. Even the toughest enforcer mod has a weakness for warmth."',
      },
      {
        id: 'striker_vanity_gate',
        label: 'Striker & Vanity (Sanctuary Gate)',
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
          'FAAC: "Striker—legendary editor of server slander videos—and Vanity, guardian of the velvet rope. Impress them with TETR.IO or a baffling disguise."',
      },
      {
        id: 'voice_to_studio',
        label: 'Go to #stream-studio',
        x: 38,
        y: 83,
        width: 26,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('studio_locker'),
        faacInspect: 'FAAC: "Connects straight into Kiichan’s broadcast lodge and Asset Locker."',
      },
      {
        id: 'voice_back_hub',
        label: 'Back to #general',
        x: 4,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('discord_hub'),
        faacInspect: 'FAAC: "Step out of voice chat back into #general."',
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
        x: 7,
        y: 16,
        width: 21,
        height: 36,
        getDialogueId: () => 'studio_banners_read',
        faacInspect:
          'FAAC: "Text banners crafted by Orlando and Kasako—preserving every inside joke from Kiichan’s streams in crisp ASCII."',
      },
      {
        id: 'stream_key_console',
        label: 'Stream Key Decryption Console',
        x: 11,
        y: 55,
        width: 24,
        height: 24,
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
        faacInspect:
          'FAAC: "Match Kiichan’s 3-band voice frequency here—unless you have a Restored Master Key handy."',
      },
      {
        id: 'asset_locker_terminal',
        label: 'Asset Locker Terminal',
        x: 41,
        y: 30,
        width: 24,
        height: 44,
        onInteract: (state, engine) => {
          if (state.getFlag('assetLockerSorted')) {
            engine.dialogue.start('asset_locker_already_done');
          } else {
            engine.dialogue.start('asset_locker_prompt');
          }
        },
        faacInspect:
          'FAAC: "Henry scrambled the holiday overlays, emotes, and lore logs into one messy bucket. Sort them fast before the cache times out!"',
      },
      {
        id: 'mod_bot_firewall',
        label: 'Automated Mod Bot Firewall',
        x: 71,
        y: 28,
        width: 22,
        height: 46,
        onInteract: (state, engine) => {
          if (state.getFlag('botOverrideCleared')) {
            engine.dialogue.start('bot_firewall_cleared');
          } else {
            engine.dialogue.start('bot_firewall_prompt');
          }
        },
        faacInspect:
          'FAAC: "Route packets cleanly around Henry’s red alert nodes. Trip a tripwire and you’ll lose one of your three Legs!"',
      },
      {
        id: 'studio_back_voice',
        label: 'Back to #voice-lounge',
        x: 4,
        y: 83,
        width: 26,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('voice_lounge'),
        faacInspect: 'FAAC: "Head back to #voice-lounge to check in with bossman & gava."',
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
        id: 'miya_raeka_desk',
        label: 'Miya & Raeka (Lorekeepers)',
        x: 7,
        y: 36,
        width: 23,
        height: 42,
        getDialogueId: () => 'miya_raeka_talk',
        faacInspect:
          'FAAC: "Miya—one of Kiichan’s beloved wives—and Raeka, the VTuber dragon. Together they guard the deepest server lore."',
      },
      {
        id: 'orlando_nibarder_bench',
        label: 'Orlando & nibarder',
        x: 33,
        y: 44,
        width: 21,
        height: 34,
        getDialogueId: () => 'orlando_nibarder_talk',
        faacInspect:
          'FAAC: "Orlando (Raeka’s manager and Kiichan lore scribe) and nibarder are frantically patching server infrastructure by hand."',
      },
      {
        id: 'faac_legacy_terminal',
        label: 'FAAC Legacy Terminal',
        x: 57,
        y: 24,
        width: 17,
        height: 44,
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
        x: 59,
        y: 70,
        width: 14,
        height: 14,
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
          } else {
            engine.dialogue.start('elevator_locked');
          }
        },
        onUseItem: {
          fake_admin_pass: 'elevator_use_fake_pass',
          legacy_admin_pass: 'elevator_use_legacy_pass',
          mystery_disguise: 'elevator_use_disguise',
        },
        faacInspect:
          'FAAC: "Direct lift to Henry’s Obsidian Administrative Tower. Requires an Admin Pass—real, fake, or ridiculously disguised."',
      },
      {
        id: 'sanctuary_back_voice',
        label: 'Back to #voice-lounge',
        x: 4,
        y: 83,
        width: 24,
        height: 13,
        onInteract: (_state, engine) => engine.loadScene('voice_lounge'),
        faacInspect: 'FAAC: "Slip back past Striker & Vanity into #voice-lounge."',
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
        faacInspect:
          'FAAC: "Firefox lives right inside the source frame between timelines. If anyone knows how to break Henry’s script, it’s this developer spirit."',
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
        label: "Henry & Command Console",
        x: 52,
        y: 24,
        width: 34,
        height: 54,
        getDialogueId: (state) => {
          if (state.getFlag('serverOverrideComplete') && state.getFlag('seedAllied')) {
            return 'henry_run3_climax';
          }
          if (state.getFlag('usedTrapdoorShortcut') || state.loopCount >= 2 || state.hasEnding('ending_a')) {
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
    isUnlocked: (state) => Boolean(state.meta.backroomsUnlocked),
    hotspots: [
      {
        id: 'backrooms_chat_logs',
        label: 'Floating Historical Chat Logs',
        x: 8,
        y: 26,
        width: 20,
        height: 44,
        getDialogueId: () => 'backrooms_logs_read',
        faacInspect:
          'FAAC: "Echoes of real chaotic late-night voice calls and wholesome holiday wishes suspended in amber."',
      },
      {
        id: 'backrooms_dev_notes',
        label: 'Developer Commentary Terminal',
        x: 32,
        y: 30,
        width: 20,
        height: 42,
        getDialogueId: () => 'backrooms_dev_read',
        faacInspect:
          'FAAC: "Firefox left raw developer notes in plain text files right on the yellow wallpaper."',
      },
      {
        id: 'backrooms_ascii_gallery',
        label: 'ASCII Art Gallery Wall',
        x: 55,
        y: 24,
        width: 20,
        height: 44,
        getDialogueId: () => 'backrooms_ascii_read',
        faacInspect:
          'FAAC: "Every community meme and fox portrait meticulously rendered in monospace."',
      },
      {
        id: 'backrooms_credits_podium',
        label: 'Ultimate Credits Roll',
        x: 78,
        y: 34,
        width: 17,
        height: 42,
        getDialogueId: () => 'backrooms_credits_play',
        faacInspect:
          'FAAC: "The final hidden pedestal—honoring everyone who makes Kiichan’s community shine."',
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
