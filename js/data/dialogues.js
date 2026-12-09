import { TASK_MINIGAME_META } from '../engine/RunRandomizer.js';

function stationTitle(state, stationId, fallback) {
  const mgId = state?.run?.layout?.stationTasks?.[stationId];
  return (mgId && TASK_MINIGAME_META[mgId]?.title) || fallback;
}

function handleBlockedEggClick(state, api) {
  const clicks = (state.getFlag('eggHuntStubbornClicks') || 0) + 1;
  state.setFlag('eggHuntStubbornClicks', clicks);
  if (api?.btn) {
    api.btn.classList.remove('choice-shake');
    void api.btn.offsetWidth;
    api.btn.classList.add('choice-shake');
  }
  if (clicks === 1) {
    api?.showFirefoxGlitch?.(
      'Firefox: "Hey! I grayed that button out for a reason! Stop clicking it!"',
      7500
    );
  } else if (clicks === 2) {
    api?.showFirefoxGlitch?.(
      'Firefox: "Bro, it is LITERALLY grayed out. Keep poking it and I’m deleting the button from the game!"',
      8500
    );
  } else {
    state.setFlag('eggHuntDeleted', true);
    state.setFlag('eggEmojiMode', true);
    api?.btn?.remove();
    api?.toast?.('🥚 EGG MODE ACTIVATED: Every emoji is now an egg!');
    api?.showFirefoxGlitch?.(
      'Firefox: "FINE. Button DELETED. Gone forever. Are you happy now?! You wanted eggs SO badly—every single emoji in the game is an egg now. 🥚"',
      12000
    );
  }
}

/**
 * Narrative scripts, branching choices, community NPC cameos,
 * Firefox Sequence Break reactions, and all 3 Timeline Endings + Backrooms.
 */

export const DIALOGUES = {
  /* ---------------- #general — Discord Hub ---------------- */
  kiichan_intro: {
    speaker: 'Kiichan',
    portrait: '🦊',
    text: (state) =>
      state.loopCount > 1
        ? `WAAAH?! Chat!! Where did the holiday overlays go?! Stream starts in three hours and I was JUST about to go full festive gremlin mode with you guys! ...Wait, why do I feel like we've had this exact panic ${state.loopCount} times already?`
        : 'WAAAH?! Chat, did you see that?! Where did the holiday overlays go, and why is the stream key giving me a 404?! Stream starts in three hours—okay who touched my buttons?! Is this a festive gremlin prank?!',
    next: 'kiichan_intro_faac',
  },

  kiichan_intro_faac: {
    speaker: 'FAAC',
    portrait: '🎩',
    text: 'I wish it were, Kiichan. That lock icon on the main board isn’t decor. Henry triggered a Server Lockdown protocol while you were setting up the tree.',
    next: 'kiichan_intro_2',
  },

  kiichan_intro_2: {
    speaker: 'Kiichan',
    portrait: '🦊',
    text: 'Henry?! He told me he was just optimizing channel permissions! Nooo, chat’s already waiting in the pre-chat lobby and I can’t leave my viewers hanging on Christmas Eve! Come on, let’s restore power to the Announcement Board—full gremlin teamwork!',
    firefoxNote: (state) =>
      state.loopCount > 1
        ? `Loop ${state.loopCount} active! Henry’s lockdown scrambled room layouts, item stashes, and security puzzles—explore fresh and run !codes in #kiichu-bot for carried codes!`
        : null,
  },

  kiichan_hub_powered: {
    speaker: 'Kiichan',
    portrait: '🦊',
    text: (state) => {
      if (state.equippedCosmetic === 'maid_outfit') {
        return 'O-OH MY GOSH, that Maid Outfit is adorable!! Chat would lose their minds over this—thank you for unlocking the channels! Go check #voice-lounge and #stream-studio!';
      }
      return 'YEEEES!! The Announcement Board is glowing again! Chat is already spamming emotes—let’s blitz #memes-and-archive, #voice-lounge, and #stream-studio and get those overlays back!';
    },
    choices: [
      {
        text: 'Hype up chat! (Gremlin Energy Mode 🦊⚡)',
        next: 'kiichan_gremlin_chat',
      },
      {
        text: 'Back to the investigation!',
        next: null,
      },
    ],
  },

  kiichan_gremlin_chat: {
    speaker: 'Kiichan',
    portrait: '🦊',
    text: (state) =>
      state.getFlag('kiichanGremlinRepeat')
        ? 'HEHEHE—chat’s still going wild!! Seriously though, reading every single message you guys drop keeps my chaotic fox battery at 1000%! Now let’s go rescue Christmas!'
        : 'WOOOHOOO! CHAT!! I SEE EVERY SINGLE ONE OF YOU SPAMMING HEADPATS!! *vibrant fox-gremlin noises* You guys always bring the best chaos—alright, battery recharged to 1000%, let’s smash Henry’s lockdown!',
    onEnter: (state, { toast }) => {
      if (!state.getFlag('kiichanGremlinHyped')) {
        state.setFlag('kiichanGremlinHyped', true);
        state.addFoxTrust(5);
        toast('+5 🦊 Fox Trust (Peak Gremlin Energy!)');
      } else {
        state.setFlag('kiichanGremlinRepeat', true);
      }
    },
  },

  kiichan_receive_gift: {
    speaker: 'Kiichan',
    portrait: '🎁',
    text: 'Wait—is that my very first Christmas stream VOD wrapped in satin ribbon?! Aww, thank you!! That boosted my holiday hype sky-high!',
    removeItem: 'archival_gift_box',
    addStardust: 25,
    addFoxTrust: 15,
    unlockCard: 'card_kiichan_eve',
  },

  hub_board_dark: {
    speaker: 'FAAC',
    portrait: '🎩',
    text: 'The Announcement Board is completely blacked out. Craft an Emergency Override Link from the fairy lights and snapped server cable, then use it here!',
    learnRecipe: 'recipe_override_link',
  },

  hub_board_restore: {
    speaker: 'FAAC',
    portrait: '⚡',
    text: 'Boom! The fairy lights surge with holiday current—#general’s Announcement Board flares back online, unlocking #memes-and-archive, #voice-lounge, and #stream-studio! You also salvage a Stardust Pouch and a Corrupted Stream Key from its emergency cache.',
    removeItem: 'emergency_override_link',
    setFlags: { hubPowerRestored: true },
    giveItem: 'stardust_pouch',
    onEnter: (state) => {
      state.addItem('corrupted_stream_key');
    },
    addStardust: 15,
  },

  hub_board_online: {
    speaker: 'Announcement Board',
    portrait: '📢',
    text: 'STREAM SCHEDULE: Kiichan’s Holiday Extravaganza in 3 hours! Open channels: #memes-and-archive, #voice-lounge, and #stream-studio.',
  },

  hub_cache_lights: {
    speaker: 'FAAC',
    portrait: '💡',
    text: 'Nice find! You unhook a strand of Festive Fairy Lights tucked away here. Combine them with a Broken Server Cable to restore #general power.',
    giveItem: 'festive_fairy_lights',
    learnRecipe: 'recipe_override_link',
  },

  hub_cache_cable: {
    speaker: 'FAAC',
    portrait: '🔌',
    text: 'Aha! You pull a Broken Server Cable out of this spot. Pair it with Festive Fairy Lights in Crafting!',
    giveItem: 'broken_server_cable',
    learnRecipe: 'recipe_override_link',
  },

  hub_cache_bonus: {
    speaker: 'FAAC',
    portrait: '✨',
    text: 'No wiring parts here, just a pocketful of loose holiday Stardust! Keep checking the other spots around #general.',
    addStardust: 15,
  },

  hub_cache_empty: {
    speaker: 'FAAC',
    portrait: '🎩',
    text: 'You already searched this spot clean.',
  },

  stash_found_vod: {
    speaker: 'FAAC',
    portrait: '📼',
    text: 'Score! You discover an Old Stream VOD and a spare Holiday Ribbon tucked inside! Combine them in Crafting for Kiichan.',
    giveItem: 'old_stream_vod',
    learnRecipe: 'recipe_gift_box',
    onEnter: (state) => state.addItem('holiday_ribbon'),
  },

  stash_found_meme: {
    speaker: 'FAAC',
    portrait: '🖼️',
    text: 'Hidden in the stash sits a pristine Rare Reaction Image! Pair it with your Stardust Pouch to craft an Underground Archive Pass.',
    giveItem: 'rare_reaction_image',
    learnRecipe: 'recipe_archive_pass',
  },

  stash_found_cocoa: {
    speaker: 'FAAC',
    portrait: '☕',
    text: 'You uncover a steaming mug of Warm Cocoa and a Soft Blanket! Combine them to craft a Cozy Coaxing Kit.',
    giveItem: 'warm_cocoa',
    learnRecipe: 'recipe_cozy_kit',
    onEnter: (state) => state.addItem('soft_blanket'),
  },

  stash_found_bonus: {
    speaker: 'FAAC',
    portrait: '✨',
    text: 'You spot a secret cache of Stardust and Fox Trust tucked neatly inside!',
    addStardust: 20,
    addFoxTrust: 5,
  },

  stash_empty: {
    speaker: 'FAAC',
    portrait: '🎩',
    text: 'Nothing left in this stash—already cleared it out!',
  },

  statues_inspect_talk: {
    speaker: 'BQ & sir Grass Statues',
    portrait: '🗿',
    text: 'Two gleaming golden monuments to BQ & sir Grass stand tall. An inscription reads: "Only those who carry true community warmth may glimpse the Fox God’s blessing."',
    choices: [
      {
        text: 'Honor the statues with 5 Fox Trust',
        condition: (state) => !state.hasSecret('fox_god_blessing') && state.foxTrust >= 5,
        action: (state) => state.spendFoxTrust(5),
        unlockSecret: 'fox_god_blessing',
        next: 'statues_blessing_granted',
      },
      {
        text: 'Ask sir Grass about Kiichan’s design (100% Real Fact)',
        next: 'sir_grass_philippine_flag',
      },
      {
        text: 'Read the Fox God lore plaque',
        next: 'statues_lore_plaque',
      },
      {
        text: 'Step back',
        next: null,
      },
    ],
  },

  sir_grass_philippine_flag: {
    speaker: 'sir Grass (Verified Fact)',
    portrait: '🇵🇭',
    onEnter: (state) => {
      if (!state.getFlag('flagLoreHeard')) {
        state.setFlag('flagLoreHeard', true);
        state.addFoxTrust(5);
        state.addStardust(5);
      }
    },
    text: 'FUN FACT! Did you know Kiichan’s colors and design are actually based on the Philippine flag? Multiple star hairpins (for the three island groups), a big center dress star (for the sun), a blue dress & blue left eye (the blue top half), and reddish-pink hair & red right eye (the red bottom half). Verified by true & patriotic **FILIPINO** lorekeepers (100% real) ✅✅✅ 🦅🇵🇭',
  },

  statues_blessing_granted: {
    speaker: 'BQ & sir Grass Statues',
    portrait: '🌟',
    text: 'A golden aurora swirls around the plaza! You feel the legendary Fox God’s resonance—stripping away doubt and unlocking a rare collector card.',
    unlockCard: 'card_bq_sir_grass',
    addStardust: 20,
  },

  statues_lore_plaque: {
    speaker: 'FAAC',
    portrait: '🧚',
    text: 'Hey! Listen! "Fox God" is the highest mythic activity role in server history—a rank nobody ever truly reached. Legend says if the whole community unites, these statues can channel its energy straight through any firewall!',
  },

  channel_locked_power: {
    speaker: 'FAAC',
    portrait: '🧚',
    text: 'Hey! Listen! That channel’s link is dead! Craft an Emergency Override Link in #crafting-bench (Festive Fairy Lights + Broken Server Cable) and plug it into the Announcement Board!',
    learnRecipe: 'recipe_override_link',
  },

  hub_trapdoor_prompt: {
    speaker: 'Maintenance Hatch',
    portrait: '🔐',
    text: 'A sealed maintenance hatch sits flush beneath #general. It looks like it requires a special tile passcode.',
    choices: [
      {
        text: 'Enter Trapdoor Code',
        openKeypad: 'lobby_trapdoor',
      },
      {
        text: 'Leave it for now',
        next: null,
      },
    ],
  },

  hub_trapdoor_prompt_meta: {
    speaker: 'Firefox',
    portrait: '💻',
    text: (state) =>
      state.hasKnownCode('LOBBY-TILE-07')
        ? 'Psst! You already recorded the Lobby Trapdoor code—check !codes in #kiichu-bot. Ready to punch it in?'
        : 'A glitched maintenance hatch sits flush beneath #general. Looks like it wants an admin tile code...',
    choices: [
      {
        text: 'Enter Trapdoor Code',
        openKeypad: 'lobby_trapdoor',
      },
      {
        text: 'Leave it for now',
        next: null,
      },
    ],
  },

  /* ---------------- #memes-and-archive ---------------- */
  aneno_grasshiro_talk: {
    speaker: 'aneno & Timeless',
    portrait: '🗄️',
    text: (state) =>
      state.equippedCosmetic === 'maid_outfit'
        ? 'aneno: "WHOA, legendary Maid Outfit spotted!" Timeless: "Respect! I’m not even a mod, just here helping out 24/7, and even I know that drip is elite."'
        : 'aneno: "Welcome to the Underground Meme Archive!" Timeless: "Heya! Look, I’m not a mod or anything—I just help run the spreadsheets, answer questions, and keep aneno’s reaction vault organized!"',
    choices: [
      {
        text: 'Open Underground Archive Trade',
        openShop: 'aneno_archive',
      },
      {
        text: 'Ask about "Finding Aneno" (Beach Episode)',
        next: 'finding_aneno_joke',
      },
      {
        text: 'Ask about Henry’s lockdown',
        next: 'aneno_grasshiro_lore',
      },
      {
        text: 'Catch you later',
        next: null,
      },
    ],
  },

  finding_aneno_joke: {
    speaker: 'aneno & Timeless',
    portrait: '🏖️',
    onEnter: (state) => {
      if (!state.getFlag('findingAnenoHeard')) {
        state.setFlag('findingAnenoHeard', true);
        state.addStardust(10);
      }
    },
    text: 'aneno sighs: "I still haven’t lived down that beach episode stream where Kiichan spent half an hour frantically searching the reef yelling WHERE IS **ANENO** like she was in Finding Nemo..." Timeless: "Hey, just keep swimming, little buddy! +10 Stardust for the classic clip!"',
  },

  aneno_grasshiro_lore: {
    speaker: 'Timeless',
    portrait: '🤝',
    text: 'I don’t have mod perms, I just read every log channel! Henry buried the core override routes behind #mod-sanctuary—and keep an eye out for Gustavo somehow hiding inside #mod-sanctuary without mod perms (or ANTonio scurrying past your boots)!',
  },

  sans_kasako_talk: {
    speaker: 'sans & kasako',
    portrait: '🕶️',
    text: (state) =>
      state.equippedCosmetic === 'maid_outfit'
        ? 'kasako: "Look at you rocking our finest Maid Outfit!" sans: "Heheh. Charm stats through the roof, kid. Pro tip: pair that Maid Outfit with our Gustavo Portrait Banner in #crafting-bench for a bizarre Mystery Disguise!"'
        : 'sans: "Psst... hey kid. Looking for rare cosmetics? We got maid outfits, Gustavo portraits, and exclusive trading cards." kasako: "I don’t draw Kiichan, but I’ve got portrait art of all her legendary friends."',
    onEnter: (state) => {
      if (state.equippedCosmetic === 'maid_outfit') {
        state.learnRecipe('recipe_mystery_disguise');
      }
    },
    choices: [
      {
        text: 'Browse Shady Cosmetics Stall',
        openShop: 'sans_kasako',
      },
      {
        text: 'Compliment kasako’s lore logs',
        next: 'kasako_compliment',
      },
      {
        text: 'Step away',
        next: null,
      },
    ],
  },

  kasako_compliment: {
    speaker: 'kasako',
    portrait: '✍️',
    text: 'Aww, someone actually reads the background friend logs! Here, take a little Stardust tip for appreciating community lore—oh, and if you ever hear **BACON** joking about hidden **EGGS** in KiichuBot, don’t say I didn’t warn you!',
    onEnter: (state) => {
      if (!state.getFlag('kasakoTipped')) {
        state.setFlag('kasakoTipped', true);
        state.addStardust(10);
      }
    },
  },

  archive_shelf_pickup: {
    speaker: 'FAAC',
    portrait: '📼',
    text: 'You recover an Old Stream VOD and a Holiday Ribbon from the archival shelf! Combine them in Crafting to wrap a gift for Kiichan.',
    setFlags: { tookArchiveGiftParts: true },
    giveItem: 'old_stream_vod',
    learnRecipe: 'recipe_gift_box',
    onEnter: (state) => state.addItem('holiday_ribbon'),
  },

  archive_shelf_empty: {
    speaker: 'FAAC',
    portrait: '🎩',
    text: 'The remaining tapes are neatly cataloged by date and emote.',
  },

  meme_crate_pickup: {
    speaker: 'FAAC',
    portrait: '🖼️',
    text: 'Inside the crate sits a pristine Rare Reaction Image! Pair it with your Stardust Pouch to craft an Underground Archive Pass.',
    setFlags: { tookRareMeme: true },
    giveItem: 'rare_reaction_image',
    learnRecipe: 'recipe_archive_pass',
  },

  meme_crate_empty: {
    speaker: 'FAAC',
    portrait: '🎩',
    text: 'Only expired 2020 reaction drafts left at the bottom of the crate.',
  },

  gava_text_chat_talk: {
    speaker: 'Koyi (text chat)',
    portrait: '🎭',
    onEnter: (state) => {
      if (!state.getFlag('gavaTextTipped')) {
        state.setFlag('gavaTextTipped', true);
        state.addStardust(10);
      }
    },
    text: (state) =>
      state.equippedCosmetic === 'maid_outfit'
        ? '*typing furiously in #memes-and-archive* "OMG Kiichan!! That Maid Outfit is S-tier cosplay!! I never hop in VC, so take this text-chat hype and +10 Stardust!"'
        : '*typing in #memes-and-archive* "Heya Kiichan! You won’t catch me in #voice-lounge—I’m Koyi, your local text-chat cosplayer! Saw weird corporate logs slipping past Striker & Orlando toward Mod Sanctuary though."',
    choices: [
      {
        text: 'Ask about cosplay & the Voice Lounge',
        next: 'gava_cosplay_tips',
      },
      {
        text: 'Catch you in text chat!',
        next: null,
      },
    ],
  },

  gava_cosplay_tips: {
    speaker: 'Koyi (text chat)',
    portrait: '🎭',
    text: '*sends 4 reaction stickers* "Rule #1: never turn the mic on in VC. Rule #2: tell bossman in #voice-lounge I said hi, and remember Miya & Raeka guard the Mod Sanctuary terminals if his trivia asks!"',
  },

  deleted_user_faac_note: {
    speaker: 'Deleted User — 07/11/2021 19:59',
    portrait: '🟡',
    text: '↳ @Deleted User: "**FAAC IS BEST GIRL**"\nDeleted User: "faac is forever best girl"   [🦊 1]',
  },

  /* ---------------- #voice-lounge ---------------- */
  bossman_gava_talk: {
    speaker: 'bossman',
    portrait: '🎧',
    text: (state) =>
      state.equippedCosmetic === 'maid_outfit'
        ? 'bossman: "Whoa, that Maid Outfit would definitely earn an S-tier react from Koyi back in text chat! Ready for some hard-mode League & community trivia?"'
        : 'bossman: "I haven’t seen the overlays, Kiichan, but the Minecraft server audio logs caught weird traffic passing through the Mod Sanctuary gates. Answer my 6-question timed trivia or clear 15 lines in TETR.IO to get past Striker & Orlando!"',
    choices: [
      {
        text: 'Play Voice Lounge Trivia Quiz',
        openMinigame: 'voice_trivia',
      },
      {
        text: 'Ask about the Minecraft logs',
        next: 'bossman_minecraft_lore',
      },
      {
        text: 'Maybe later',
        next: null,
      },
    ],
  },

  bossman_minecraft_lore: {
    speaker: 'bossman',
    portrait: '⛏️',
    text: 'Someone piped automated bot alerts from #stream-studio straight to the Sanctuary Vault. Also, rumor has it FAAC hid a signature token with Miya & Raeka inside!',
  },

  tetrio_cabinet_intro: {
    speaker: 'TETR.IO Arcade',
    portrait: '🧱',
    text: 'The high-score board flashes crimson: "PROVE YOUR APM: Clear 15 FULL LINES in 90s under 1-hole rising garbage pressure to print a Striker & Orlando Sanctuary Gate Pass!"',
    choices: [
      {
        text: 'Start TETR.IO Sprint',
        openMinigame: 'tetrio',
      },
      {
        text: 'Step back',
        next: null,
      },
    ],
  },

  lounge_table_pickup: {
    speaker: 'FAAC',
    portrait: '☕',
    text: 'You grab a mug of Warm Cocoa and a Soft Blanket from the Voice Lounge table. Combine them to craft a Cozy Coaxing Kit!',
    setFlags: { tookCocoaBlanket: true },
    giveItem: 'warm_cocoa',
    learnRecipe: 'recipe_cozy_kit',
    onEnter: (state) => state.addItem('soft_blanket'),
  },

  lounge_table_empty: {
    speaker: 'FAAC',
    portrait: '🎩',
    text: 'Just a coaster shaped like a tiny fox paw remains.',
  },

  striker_vanity_talk: {
    speaker: 'Striker & Orlando',
    portrait: '🕶️',
    text: (state) => {
      if (state.equippedCosmetic === 'maid_outfit') {
        return 'Striker: "Wait—is that a Maid Outfit?! Almost worthy of a server slander cameo..." Orlando: "Look, I’m here between managing Raeka and yapping in Kii’s chat, and we still need a TETR.IO Pass, Mystery Disguise, or Legacy Admin Pass!"';
      }
      return 'Striker: "Hold it right there. Nobody enters #mod-sanctuary without proving their APM." Orlando: "Even as a frequent chatter, rules are rules—clear that tough 15-line TETR.IO sprint or show us a proper pass!"';
    },
    onEnter: (state) => {
      if (state.equippedCosmetic === 'maid_outfit') {
        state.learnRecipe('recipe_mystery_disguise');
      }
    },
    choices: [
      {
        text: 'Present Broadcast Audit Clearance (Archive Task + Voice Trivia)',
        condition: (state) =>
          state.run?.layout?.endingRoute === 'sanctuary_audit' &&
          Boolean(state.getFlag('archiveTaskDone')) &&
          Boolean(state.getFlag('voiceTriviaRunDone')),
        next: 'gate_open_audit',
      },
      {
        text: 'Present TETR.IO High-Score Pass',
        condition: (state) => state.hasItem('tetrio_pass'),
        next: 'gate_open_tetrio',
      },
      {
        text: 'Wear Mystery Disguise',
        condition: (state) => state.hasItem('mystery_disguise'),
        next: 'gate_open_disguise',
      },
      {
        text: 'Show Legacy Admin Pass',
        condition: (state) => state.hasItem('legacy_admin_pass'),
        next: 'gate_open_legacy',
      },
      {
        text: 'Walk away',
        next: null,
      },
    ],
  },

  gate_open_audit: {
    speaker: 'Striker & Orlando',
    portrait: '📋',
    text: 'Orlando scans your Audit Protocol clearance: "Archive task AND Voice Lounge Trivia cleared! Alright, right into #mod-sanctuary."',
    setFlags: { sanctuaryGateOpen: true },
    gotoScene: 'mod_sanctuary',
  },

  gate_open_tetrio: {
    speaker: 'Striker & Orlando',
    portrait: '🧱',
    text: 'Striker: "15 lines under 1-hole garbage pressure?! Okay, THAT’S going in the next server slander highlight reel." Orlando steps aside—#mod-sanctuary is open!',
    setFlags: { sanctuaryGateOpen: true },
    gotoScene: 'mod_sanctuary',
  },

  gate_open_disguise: {
    speaker: 'Striker & Orlando',
    portrait: '🎭',
    text: 'Orlando blinks slowly at the Maid Outfit + Gustavo Portrait combo: "...Honestly, I need to ping Raeka about this. Too confused to stop you—go into #mod-sanctuary."',
    setFlags: { sanctuaryGateOpen: true, maidCharmTriggered: true },
    unlockSecret: 'maid_charm_used',
    gotoScene: 'mod_sanctuary',
  },

  gate_open_legacy: {
    speaker: 'Striker & Orlando',
    portrait: '🏅',
    text: 'Striker salutes: "Whoa, FAAC’s own Legacy Admin Seal! Right this way to #mod-sanctuary."',
    setFlags: { sanctuaryGateOpen: true },
    gotoScene: 'mod_sanctuary',
  },

  /* ---------------- #memes-and-archive Task Panel ---------------- */
  archive_task_prompt: {
    speaker: 'Archive Maintenance Panel',
    portrait: '🛠️',
    text: (state) =>
      `A server task node is blinking red here: "${stationTitle(state, 'archive_task_panel', 'Archive Maintenance')}". Complete it to help clear Henry’s lockdown!`,
    choices: [
      {
        text: 'Start Task',
        openMinigame: 'station:archive_task_panel',
      },
      {
        text: 'Not now',
        next: null,
      },
    ],
  },

  archive_task_done: {
    speaker: 'Archive Maintenance Panel',
    portrait: '✅',
    text: 'The #memes-and-archive maintenance panel glows steady green.',
  },

  /* ---------------- #stream-studio ---------------- */
  studio_banners_read: {
    speaker: 'Orlando & Kasako Banners',
    portrait: '📜',
    text: 'Wall art reads: "No matter how automated the schedule gets, Kiichan’s heart is live chat." Scrawled in the margin from 07/09/2022: "**SAPAKAN TAYO GRASS**" — signed, Firefox (who still forgor the form). Plus a corner note: FAAC’s right-click inspect logs unlock memories too.',
    unlockCard: 'card_faac_mentor',
  },

  stream_key_prompt: {
    speaker: 'Broadcast Terminal 01',
    portrait: '🎙️',
    text: (state) => {
      const taskName = stationTitle(state, 'stream_key_console', 'Stream Key Decryption');
      return state.hasItem('restored_master_key')
        ? `This terminal requires "${taskName}". Since you hold a Restored Master Key, you can bypass it immediately or play the task!`
        : `Henry’s lockdown assigned "${taskName}" to this broadcast console. Clear it to recover broadcast integrity!`;
    },
    onEnter: (state) => {
      if (state.hasItem('memory_crystal')) {
        state.learnRecipe('recipe_restored_key');
      }
    },
    choices: [
      {
        text: 'Bypass with Restored Master Key',
        condition: (state) => state.hasItem('restored_master_key'),
        next: 'stream_key_instant_bypass',
      },
      {
        text: 'Start Task',
        openMinigame: 'station:stream_key_console',
      },
      {
        text: 'Cancel',
        next: null,
      },
    ],
  },

  stream_key_instant_bypass: {
    speaker: 'Firefox',
    portrait: '💻',
    text: 'Restored Master Key accepted! Shortcut engaged—this broadcast terminal snaps straight online.',
    setFlags: { streamKeyDecrypted: true },
    onEnter: (state, ctx) => {
      if (state.checkRouteCompletion()) {
        ctx.toast('All 4 Lockdown Tasks Complete! #admin-tower is now unlocked!');
      }
    },
    addStardust: 15,
  },

  stream_key_already_done: {
    speaker: 'Broadcast Terminal 01',
    portrait: '✅',
    text: 'Broadcast Terminal 01 is locked cleanly on-air. Ready for Christmas stream!',
  },

  asset_locker_prompt: {
    speaker: 'Asset Locker Terminal',
    portrait: '🗂️',
    text: (state) =>
      `The Asset Locker terminal is waiting on task: "${stationTitle(state, 'asset_locker_terminal', 'Asset Locker Sorting')}". Complete it to recover holiday files and mod fragments!`,
    choices: [
      {
        text: 'Start Task',
        openMinigame: 'station:asset_locker_terminal',
      },
      {
        text: 'Not yet',
        next: null,
      },
    ],
  },

  asset_locker_already_done: {
    speaker: 'Asset Locker Terminal',
    portrait: '✅',
    text: 'Asset Locker Terminal is cleared and synced.',
  },

  bot_firewall_prompt: {
    speaker: 'Mod Bot Firewall',
    portrait: '🤖',
    text: (state) =>
      `Automated moderation sensors locked this junction behind "${stationTitle(state, 'mod_bot_firewall', 'Discord Bot Override')}". Clear it to bypass the firewall!`,
    choices: [
      {
        text: 'Start Task',
        openMinigame: 'station:mod_bot_firewall',
      },
      {
        text: 'Step back',
        next: null,
      },
    ],
  },

  bot_firewall_cleared: {
    speaker: 'Mod Bot Firewall',
    portrait: '✅',
    text: 'Firewall cleared—packets flow cleanly past Henry’s bot sensors.',
  },

  sanctuary_task_prompt: {
    speaker: 'Sanctuary Audit Console',
    portrait: '🛡️',
    text: (state) =>
      `Sanctuary audit protocol requires: "${stationTitle(state, 'sanctuary_task_panel', 'Sanctuary Terminal')}". Complete it to unlock Admin Tower clearance!`,
    choices: [
      {
        text: 'Start Task',
        openMinigame: 'station:sanctuary_task_panel',
      },
      {
        text: 'Not now',
        next: null,
      },
    ],
  },

  sanctuary_task_done: {
    speaker: 'Sanctuary Audit Console',
    portrait: '✅',
    text: 'Sanctuary audit task complete.',
  },

  /* ---------------- #mod-sanctuary ---------------- */
  miya_raeka_talk: {
    speaker: 'Miya & Raeka',
    portrait: '🐉',
    text: (state) => {
      const isMeta = state.loopCount > 1 || state.meta.endingsUnlocked.length > 0;
      if (state.equippedCosmetic === 'maid_outfit') {
        return isMeta
          ? 'Miya: "Oh my—looking dashing in that Maid Outfit! Wait till Kiichan sees!" Raeka: "As a dragon—and a VTuber—I sense heavy timeline distortion behind FAAC’s terminal!"'
          : 'Miya: "Oh my—looking dashing in that Maid Outfit! Wait till Kiichan sees!" Raeka: "As a dragon—and a VTuber—I can sense strange static humming behind FAAC’s old console!"';
      }
      return isMeta
        ? 'Miya: "Welcome to the Mod Sanctuary Archives. Keep your voice down—Henry’s bot patrols are everywhere." Raeka: "As a dragon—and a VTuber—I can sense digital distortion coming from the backrooms. Orlando and nibarder need help with the core override."'
        : 'Miya: "Welcome to the Mod Sanctuary Archives. Keep your voice down—Henry’s bot patrols are everywhere." Raeka: "As a dragon—and a VTuber—I can sense strange static around the core servers. Orlando and nibarder are trying to patch it down the hall."';
    },
    choices: [
      {
        text: 'Ask for Sanctuary relics & hints',
        next: 'miya_raeka_gift',
      },
      {
        text: 'Ask about Henry’s secret office',
        next: 'miya_raeka_office_hint',
      },
      {
        text: 'Thank them',
        next: null,
      },
    ],
  },

  miya_raeka_gift: {
    speaker: 'Miya & Raeka',
    portrait: '✨',
    text: (state) =>
      state.getFlag('miyaGiftClaimed')
        ? 'Miya: "Check your bag for the FAAC Signature and Memory Crystal! Combine Mod Badge + Glitch Dust + FAAC Signature to craft the Legacy Admin Pass."'
        : 'Miya hands you an official FAAC Signature seal and a glowing Memory Crystal! "Use these to craft a Legacy Admin Pass (Mod Badge + Glitch Dust + FAAC Signature) or restore the scrambled stream key!"',
    learnRecipes: ['recipe_legacy_admin', 'recipe_restored_key'],
    onEnter: (state) => {
      if (!state.getFlag('miyaGiftClaimed')) {
        state.setFlag('miyaGiftClaimed', true);
        state.addItem('faac_signature');
        state.addItem('memory_crystal');
        state.unlockCard('card_miya_raeka');
        if (state.equippedCosmetic === 'maid_outfit') {
          state.unlockSecret('maid_charm_used');
        }
      }
    },
  },

  miya_raeka_office_hint: {
    speaker: 'Raeka',
    portrait: '🐉',
    text: (state) =>
      state.hasEnding('ending_a') || state.loopCount > 1
        ? 'Run !codes in #kiichu-bot for the passcodes decoded from Seed’s encrypted logbook—they open the #general trapdoor and Henry’s office hatch.'
        : 'Henry keeps his private passcodes locked inside Seed’s encrypted logbook up in #admin-tower. You won’t find them in normal channels.',
  },

  orlando_nibarder_talk: {
    speaker: 'Orlando & nibarder',
    portrait: '🛠️',
    text: (state) =>
      state.hasItem('master_override_usb')
        ? 'Orlando: "Wait—you actually brought the Master Override USB Key from the last loop?!" nibarder: "Plug that straight into the FAAC Legacy Terminal—we’ll coordinate the decentralized handshake!"'
        : 'Orlando: "We’re trying to patch the core server code between lore logs." nibarder: "Henry locked the root kernel behind a Master Override USB Key. Only a full system reset or deep meta-hack could expose it!"',
  },

  faac_terminal_run1: {
    speaker: 'FAAC',
    portrait: '🎩',
    text: 'Hmm... my old terminal is locked in read-only mode. Whatever credentials unlock this console aren’t anywhere in the current admin directory.',
  },

  faac_terminal_run2: {
    speaker: 'FAAC',
    portrait: '💻',
    text: 'The legacy terminal hums awake! It displays a historic authorization token: FAAC-1997-ORIG. Confront Henry in his office to extract the Master Override USB Key!',
    learnCode: 'FAAC-1997-ORIG',
  },

  faac_terminal_run3: {
    speaker: 'FAAC & Firefox',
    portrait: '🔥',
    text: (state) =>
      state.getFlag('serverOverrideComplete')
        ? 'All three override phases are synchronized! Head up to #admin-tower and finish this with Seed!'
        : 'Master Override USB Key detected! Ready to launch the Multi-Tiered Server Override (Signal Triangulation -> Node Handshake -> Core Injection)?',
    choices: [
      {
        text: 'Launch Multi-Tiered Server Override',
        condition: (state) => !state.getFlag('serverOverrideComplete'),
        openMinigame: 'server_override',
      },
      {
        text: 'Step back',
        next: null,
      },
    ],
  },

  glitched_tile_locked_run1: {
    speaker: 'Backrooms Security Seal',
    portrait: '🟨',
    loseLeg: true,
    text: 'BUZZ! That sealed yellow tile zaps you with Backrooms static! (-1 Leg 🦵 — lose all 3 legs and your save resets!)',
  },

  glitched_tile_locked: {
    speaker: 'Firefox',
    portrait: '💻',
    loseLeg: true,
    text: (state) => {
      const s = state.getCompletionStats();
      return `ZAP! (-1 Leg 🦵!) Hey, don’t brute-force The Backrooms before 100% completion (currently ${s.percent}%: ${s.endingsCount}/${s.endingsTotal} endings, ${s.cardsCount}/${s.cardsTotal} cards, ${s.secretsCount}/${s.secretsTotal} secrets, ${s.inspectCount}/${s.inspectGoal} FAAC inspections). Lose all 3 legs and your save is toast!`;
    },
  },

  backrooms_unlock_enter: {
    speaker: 'Firefox',
    portrait: '🌟',
    text: '100% COMPLETION VERIFIED! The glitched floor tile dissolves into buzzing yellow light... Welcome to The Backrooms!',
    gotoScene: 'backrooms',
  },

  elevator_locked_denied: {
    speaker: 'Admin Elevator Security',
    portrait: '🚨',
    loseLeg: true,
    learnRecipes: ['recipe_fake_admin', 'recipe_mystery_disguise'],
    text: 'ACCESS VIOLATION! You tried calling the #admin-tower elevator without any Admin Pass or Mystery Disguise! (-1 Leg 🦵 — lose all 3 legs and your save deletes!)',
  },

  elevator_locked: {
    speaker: 'Admin Elevator',
    portrait: '🔒',
    learnRecipes: ['recipe_fake_admin', 'recipe_mystery_disguise'],
    text: 'ACCESS DENIED. Present a Fake Admin Pass, Legacy Admin Pass, or Mystery Disguise to ride up to #admin-tower.',
    choices: [
      {
        text: 'Scan Fake Admin Pass',
        condition: (state) => state.hasItem('fake_admin_pass'),
        next: 'elevator_use_fake_pass',
      },
      {
        text: 'Scan Legacy Admin Pass',
        condition: (state) => state.hasItem('legacy_admin_pass'),
        next: 'elevator_use_legacy_pass',
      },
      {
        text: 'Ride wearing Mystery Disguise',
        condition: (state) => state.hasItem('mystery_disguise'),
        next: 'elevator_use_disguise',
      },
      {
        text: 'Step back',
        next: null,
      },
    ],
  },

  elevator_use_fake_pass: {
    speaker: 'Admin Elevator',
    portrait: '🪪',
    text: 'Scanner chirps nervously: "PASS... CLOSE ENOUGH." The doors slide open to #admin-tower!',
    setFlags: { elevatorUnlocked: true },
    gotoScene: 'admin_tower',
  },

  elevator_use_legacy_pass: {
    speaker: 'Admin Elevator',
    portrait: '🏅',
    text: 'FAAC’s legacy seal clears every patrol flag silently. Ascending to #admin-tower!',
    setFlags: { elevatorUnlocked: true },
    gotoScene: 'admin_tower',
  },

  elevator_use_disguise: {
    speaker: 'Admin Elevator',
    portrait: '🎭',
    text: 'The biometric camera spots Gustavo’s face on a Maid Outfit and crashes politely, opening the doors to #admin-tower.',
    setFlags: { elevatorUnlocked: true },
    unlockSecret: 'maid_charm_used',
    gotoScene: 'admin_tower',
  },

  /* ---------------- #trapdoor-tunnel ---------------- */
  firefox_tunnel_talk: {
    speaker: 'Firefox',
    portrait: '🦊',
    text: (state) => {
      const logHint = state.hasItem('old_memory_log')
        ? ' Also, pair that Encrypted Memory Log with Warm Cocoa & a Soft Blanket in #crafting-bench for a Peace Offering Package!'
        : '';
      if (state.loopCount === 1) {
        return `Wait... you cracked the trapdoor on Loop 1?! I love a sequence-breaker! Take this Memory Crystal (pair it with your Corrupted Stream Key in #crafting-bench!) and let’s pry open Henry’s private office.${logHint}`;
      }
      return state.hasKnownCode('FROST-ADMIN-1234')
        ? `Loop ${state.loopCount} shortcut active! Run !codes in #kiichu-bot for Henry’s office passcode and punch it into that hatch—or pair this Memory Crystal with your Corrupted Stream Key in #crafting-bench!${logHint}`
        : `Loop ${state.loopCount} shortcut active! Whenever you’re ready, punch Henry’s office code into that hatch—or pair this Memory Crystal with your Corrupted Stream Key in #crafting-bench!${logHint}`;
    },
    onEnter: (state) => {
      state.addItem('memory_crystal');
      state.learnRecipe('recipe_restored_key');
      if (state.hasItem('old_memory_log')) {
        state.learnRecipe('recipe_peace_offering');
      }
      state.unlockCard('card_firefox_glitch');
    },
  },

  office_hatch_prompt: {
    speaker: 'Office Hatch',
    portrait: '🔐',
    text: 'Henry’s private maintenance hatch requests an Administrator Passcode.',
    choices: [
      {
        text: 'Enter Office Passcode',
        openKeypad: 'henry_office',
      },
      {
        text: 'Step back',
        next: null,
      },
    ],
  },

  /* ---------------- #admin-tower (3 Endings) ---------------- */
  seed_confrontation: {
    speaker: 'Seed',
    portrait: '🛡️',
    text: 'Halt! Nobody accesses the Command Console during lockdown. Wait—Boss, the community is panicking. Why are we quarantining #general on Christmas Eve?',
    next: 'seed_henry_banter',
  },

  seed_henry_banter: {
    speaker: 'Henry',
    portrait: '💼',
    text: 'Efficiency, Seed. Unsanctioned community noise creates unpredictable metrics. An automated, pre-recorded holiday broadcast is cleaner, safer, and completely controllable.',
    next: 'seed_after_banter',
  },

  seed_after_banter: {
    speaker: 'Seed',
    portrait: '🛡️',
    onEnter: (state) => {
      state.learnRecipe('recipe_cozy_kit');
      if (state.hasItem('old_memory_log')) {
        state.learnRecipe('recipe_peace_offering');
      }
    },
    text: (state) =>
      state.hasItem('peace_offering_package') || state.hasItem('cozy_coaxing_kit')
        ? 'Control? But... Kiichan built this place for everyone! ...Wait, what’s that cozy package you’re holding?'
        : 'Control? ...Still, orders are orders! Unless you have proof Henry is framing us—or something warm to calm me down—stay back!',
    choices: [
      {
        text: 'Give Peace Offering Package (Cocoa + Blanket + Memory Log)',
        condition: (state) => state.hasItem('peace_offering_package'),
        next: 'seed_use_peace_offering',
      },
      {
        text: 'Give Cozy Coaxing Kit (Cocoa + Blanket)',
        condition: (state) => state.hasItem('cozy_coaxing_kit'),
        next: 'seed_use_cozy_kit',
      },
      {
        text: 'Try to sneak past Seed (Risks losing a Leg!)',
        next: 'seed_sneak_fail',
      },
      {
        text: 'Confront Seed & Henry directly',
        condition: (state) => !state.getFlag('usedTrapdoorShortcut') && !state.getFlag('serverOverrideComplete'),
        next: 'ending_a_climax',
      },
      {
        text: 'Ask Seed about the hidden Easter Eggs (bacon’s tip)',
        condition: (state) => !state.getFlag('eggHuntDeleted'),
        isBlocked: (state) => Boolean(state.getFlag('eggHuntBlocked')),
        onBlockedClick: handleBlockedEggClick,
        next: 'egg_hunt_seed',
      },
      {
        text: 'Step back',
        next: null,
      },
    ],
  },

  seed_sneak_fail: {
    speaker: 'Seed',
    portrait: '🚨',
    text: 'MOD-ARMOR ALERT! You tripped Seed’s timeout barrier! (-1 Leg)',
    loseLeg: true,
  },

  seed_use_cozy_kit: {
    speaker: 'Seed',
    portrait: '☕',
    text: 'Wait... spiced cocoa and a snow-fox blanket? *sniff* Okay, okay, you softened my armor! Pass on through to Henry’s console!',
    removeItem: 'cozy_coaxing_kit',
    setFlags: { seedAllied: true },
  },

  seed_use_peace_offering: {
    speaker: 'Seed',
    portrait: '🕊️',
    text: 'Cocoa, a blanket, AND my encrypted logbook showing Henry sidelined helpful community pillars like Timeless to frame me?! That settles it—I’m standing with Kiichan and the community!',
    removeItem: 'peace_offering_package',
    setFlags: { seedAllied: true, seedRedeemed: true },
  },

  seed_allied_chat: {
    speaker: 'Seed',
    portrait: '🛡️',
    text: (state) =>
      state.getFlag('serverOverrideComplete')
        ? 'My mod armor is synced with your override! Go confront Henry at the Command Console right now!'
        : 'I won’t stop you from reaching Henry’s Command Console—just be careful if he reaches for the Emergency Reset switch!',
    choices: [
      {
        text: 'Ask about the hidden Easter Eggs (bacon’s tip)',
        condition: (state) => !state.getFlag('eggHuntDeleted'),
        isBlocked: (state) => Boolean(state.getFlag('eggHuntBlocked')),
        onBlockedClick: handleBlockedEggClick,
        next: 'egg_hunt_seed',
      },
      {
        text: 'Got it, heading to Henry’s console',
        next: null,
      },
    ],
  },

  egg_hunt_seed: {
    speaker: 'Seed (DM Forward)',
    portrait: '🥚',
    text: 'Ah yes, you have done well reaching this far. If you managed to message me, it means you have fallen victim to the classic blunder of misinformation. You must retrace your steps and inquire upon the original source of information (i.e. ask Henry for hints.) Good luck on your ventures.',
    choices: [
      {
        text: 'DM Henry for egg hints',
        condition: (state) => !state.getFlag('eggHuntDeleted'),
        isBlocked: (state) => Boolean(state.getFlag('eggHuntBlocked')),
        onBlockedClick: handleBlockedEggClick,
        next: 'egg_hunt_henry',
      },
      {
        text: 'Wait... stop looping me!',
        condition: (state) => Boolean(state.getFlag('eggHuntAskedHenry')),
        next: null,
      },
    ],
  },

  egg_hunt_henry: {
    speaker: 'Henry (DM Reply)',
    portrait: '🥚',
    setFlags: { eggHuntAskedHenry: true },
    text: 'Ah yes, you have done well reaching this far. If you managed to message me, it means you have fallen victim to the classic blunder of misinformation. You must retrace your steps and inquire upon the original source of information. (i.e ask bacon for hints.) Good luck on your ventures.',
    choices: [
      {
        text: 'Ask bacon for egg hints',
        condition: (state) => !state.getFlag('eggHuntDeleted'),
        isBlocked: (state) => Boolean(state.getFlag('eggHuntBlocked')),
        onBlockedClick: handleBlockedEggClick,
        next: 'egg_hunt_bacon',
      },
      {
        text: 'Wait... stop looping me!',
        next: null,
      },
    ],
  },

  egg_hunt_bacon: {
    speaker: 'bacon 🍣',
    portrait: '🍣',
    onEnter: (state, api) => {
      const cycles = (state.getFlag('eggHuntDialogueCycles') || 0) + 1;
      state.setFlag('eggHuntDialogueCycles', cycles);
      if (cycles >= 7) {
        state.setFlag('eggHuntBlocked', true);
        api?.showFirefoxGlitch?.(
          `Firefox: "WAIT A SECOND. ${cycles} full loops?! Are you mental?! That’s it—I’m graying out the button. You are cut off from asking for egg hints!"`,
          11000
        );
      } else if (cycles >= 2) {
        api?.showFirefoxGlitch?.(
          `Firefox: "You’ve completed ${cycles} laps around the Bacon → Seed → Henry Easter Egg loop! Spoiler: you will NEVER get the real answer!"`
        );
      }
    },
    text: 'Fun fact if you DM Seed he will give you hints of locations of eggs we have hidden all over the server 😅',
    choices: [
      {
        text: 'DM Seed for egg hints',
        condition: (state) => !state.getFlag('eggHuntDeleted'),
        isBlocked: (state) => Boolean(state.getFlag('eggHuntBlocked')),
        onBlockedClick: handleBlockedEggClick,
        next: 'egg_hunt_seed',
      },
      {
        text: 'Accept my fate (there are no eggs)',
        next: null,
      },
    ],
  },

  henry_run1_deflection: {
    speaker: 'Henry',
    portrait: '💼',
    text: 'Ah, snooping around #admin-tower? How unfortunate that Seed accidentally locked the stream asset chest. Allow me to "save" the night...',
    next: 'ending_a_climax',
  },

  ending_a_climax: {
    speaker: 'Broadcast Feed',
    portrait: '❄️',
    text: 'Seed steps forward holding the locked asset chest and takes full blame to protect protocol. Henry acts the heroic manager and airs a sanitized, pre-recorded corporate Christmas special. Kiichan streams—yet the chat feels strangely cold. Amid the confusion, you pocket Seed’s encrypted logbook!',
    learnCode: 'LOBBY-TILE-07',
    triggerEnding: 'ending_a',
  },

  henry_run2_climax: {
    speaker: 'Henry',
    portrait: '💼',
    text: 'Wait—how did you bypass my lockdown and pull my personal log files?! Fine! You want to expose my corporate holiday special? Then NOBODY streams—EMERGENCY SERVER HARD RESET!',
    next: 'ending_b_firefox_save',
  },

  ending_b_firefox_save: {
    speaker: 'Firefox',
    portrait: '💻',
    text: 'THE WORLD DISSOLVES IN STATIC! Before the reset wipes everything, Firefox intercepts the Master Override USB Key data and flags FAAC’s legacy backdoor in #mod-sanctuary! Timeline Loop advancing...',
    triggerEnding: 'ending_b',
  },

  henry_run3_climax: {
    speaker: 'Henry',
    portrait: '💼',
    text: 'What?! How are you overriding my root console?! Seed—stop them! ...Seed?! Why are your mod armor lights turning gold?!',
    next: 'ending_c_climax_2',
  },

  ending_c_climax_2: {
    speaker: 'Seed & FAAC',
    portrait: '🌟',
    text: 'Seed steps between you and the console: "No more automated corporate streams, Henry. We stand with Kiichan!" Across #general, the BQ & sir Grass statues radiate blinding Fox God energy, stripping Henry’s admin privileges live on stream!',
    next: 'ending_c_climax_3',
  },

  ending_c_climax_3: {
    speaker: 'Kiichan & Firefox',
    portrait: '🎄',
    text: 'All overlays, community gifts, and voices surge back on-air! FAAC makes a surprise nostalgia cameo, Seed becomes a benevolent chat protector, and Firefox shatters the frame in celebration. MERRY CHRISTMAS!',
    triggerEnding: 'ending_c',
  },

  /* ---------------- Dynamic Gustavo Easter Egg ---------------- */
  gustavo_encounter: {
    speaker: 'Gustavo',
    portrait: '🕶️',
    text: 'You peer into the top-secret, laser-guarded shadows of #mod-sanctuary... and find Gustavo casually staring back from a ceiling vent. Zero mod perms. Zero explanation. He blinks once, hands you a gleaming holographic aura, and phases straight back into the JPEG artifacts.',
    unlockSecret: 'gustavo_spotted',
    addStardust: 25,
    addFoxTrust: 10,
    onEnter: (state) => {
      state.setFlag('gustavoPresentInScene', null);
    },
  },

  /* ---------------- Dynamic ANTonio Easter Egg ---------------- */
  antonio_encounter: {
    speaker: 'ANTonio',
    portrait: '🐜',
    unlockSecret: 'antonio_visited',
    onEnter: (state, api) => {
      const visits = (state.getFlag('antonioVisits') || 0) + 1;
      state.setFlag('antonioVisits', visits);
      if (!state.getFlag('antonioGiftedRun')) {
        state.setFlag('antonioGiftedRun', true);
        state.addStardust(15);
        state.addFoxTrust(5);
        api?.toast?.('ANTonio gifted +15 ✨ Stardust & +5 🦊 Fox Trust!');
      }
      state.setFlag('antonioPresentInScene', null);
    },
    text: (state) => {
      const visits = state.getFlag('antonioVisits') || 1;
      if (visits <= 1) {
        return "*tiny antenna wave* Hi Kiichan!! I'm **ANTONIO**! I scurry over from time to time just to check on you and cheer for the Christmas stream. Here's a shiny Stardust crumb I carried all the way here!";
      }
      const repeatLines = [
        "*wiggles antennae* Just visiting Kiichan again! I brought one (1) festive cookie crumb. Don't spend it all at sans & kasako's stall!",
        "*waves all six legs* Good news, Kiichan—Henry's corporate bots tried to schedule my ant hill, so I unplugged their router cord!",
        '*tiny salute* Checking in on my favorite fox! If you see Gustavo hiding in a ceiling vent in #mod-sanctuary, tell him ANTonio says hi!',
        "*scurries in a festive circle* Six legs means I can never get timeout-banned down to zero! You've got this, Kiichan!",
      ];
      return repeatLines[(visits - 2) % repeatLines.length];
    },
  },

  /* ---------------- #the-backrooms ---------------- */
  backrooms_logs_read: {
    speaker: 'Floating Chat Logs',
    portrait: '💬',
    text: '[02:14 AM] Kiichan: "Wait are we really doing an advent calendar?" | [02:15 AM] Orlando: "Always." | [02:16 AM] aneno: "drop the gustavo emote" | [02:17 AM] bossman: "minecraft server is up!" | [07/11/2021 19:59] Deleted User: "faac is forever best girl" | [15:17] Kiwi Akeywa: "do u wanna hear me bark" | [09:49] Kiwi Akeywa: "SORRY IM AMERICAN" | [11:56 AM] [BOK] Henchii: "The floor is the floor man / But if youre asking about sleeping on hardwood, then sometimes sure / I like it when its cold" | [24/10/2022 14:58] Henwy Twan: "So Seed wanted me to become Gustavo and I told him I would only do it if he got 10 more people"',
  },

  backrooms_dev_read: {
    speaker: 'README_DEV_SECRET.txt',
    portrait: '💻',
    text: 'Firefox: "Thanks for hunting down all 3 timelines, every rarity card, and the hidden glitched tile! This entire mystery runs purely in HTML5/CSS/JS so Kiichan’s community can play right inside the Advent Calendar."',
  },

  backrooms_ascii_read: {
    speaker: 'ASCII Art Gallery',
    portrait: '🖼️',
    text: '  /\\_/\\   GUSTAVO WATCHES\n ( ✦.✦ )  FROM BEHIND THE RACKS\n  > 🎄 <  \\o/  ANTONIO SAYS HI! 🐜',
  },

  backrooms_credits_play: {
    speaker: '100% True Finale',
    portrait: '🏆',
    text: '100% COMPLETION CONFIRMED! The humming yellow lights of The Backrooms fade into warm golden starlight as the curtain rises on the True Grand Finale...',
    triggerEnding: 'ending_backrooms',
    onEnter: (state) => {
      state.notifyParent('kiis-game:backrooms-credits', { completion: 100 });
    },
  },

  /* ---------------- Interactive Firefox 4th-Wall Roasts ---------------- */
  firefox_hub_talk: {
    speaker: 'Firefox',
    portrait: '🦊',
    text: (state) =>
      `Hey player, yeah YOU behind the monitor! Current save says Loop ${state.loopCount}, ${state.stardust} Stardust. Try using something you crafted from #crafting-bench on my glitch tear—I promise to judge your handiwork with zero sympathy.`,
  },

  firefox_roast_raw: {
    speaker: 'Firefox',
    portrait: '🦊',
    text: 'Wait, you handed me raw junk instead of actually crafting something in #crafting-bench? Peak point-and-click gameplay right there: "combine potato with wall." Put two ingredients together first, genius.',
  },

  firefox_roast_override_link: {
    speaker: 'Firefox',
    portrait: '⚡',
    text: 'Ah yes, Fairy Lights duct-taped to a snapped Cat-6 ethernet cable. Truly Cisco-certified enterprise networking. That goes on the #general Announcement Board, not inside my DOM frame!',
  },

  firefox_roast_gift_box: {
    speaker: 'Firefox',
    portrait: '🎁',
    text: 'A nostalgic VHS tape wrapped in a single ribbon! Nothing says "saving Christmas" like emotional blackmail via holiday crafts. Go hand it to Kiichan before I cry binary.',
  },

  firefox_roast_fake_admin: {
    speaker: 'Firefox',
    portrait: '🪪',
    text: 'Let me get this straight: you laminated half a mod badge with glitch dust and called it "admin clearance"? Honestly, Henry’s elevator security deserves to fall for this.',
  },

  firefox_roast_legacy_admin: {
    speaker: 'Firefox',
    portrait: '🏅',
    text: 'Look at Miss VIP flexing FAAC’s 1997 cryptographic signature like she owns the Discord server! Pretty ironic using an ancient dinosaur pass inside a 2026 HTML5 game.',
  },

  firefox_roast_cozy_kit: {
    speaker: 'Firefox',
    portrait: '🧺',
    text: 'Hot cocoa and a fox blanket. Yes, surely psychological warfare via hygge coziness will defeat heavily armored moderator Seed. (Spoiler: it somehow actually works.)',
  },

  firefox_roast_peace_offering: {
    speaker: 'Firefox',
    portrait: '🕊️',
    text: 'Wait—did you really pack hot chocolate, a blanket, AND blackmail receipts into one gift basket?! That’s passive-aggressive conflict resolution on a masterclass level.',
  },

  firefox_roast_archive_pass: {
    speaker: 'Firefox',
    portrait: '🗝️',
    text: 'You taped a smug fox JPEG to a bag of Stardust and called it an "Underground Archive Pass." Even NFTs had marginally more dignity—give it to aneno & Timeless!',
  },

  firefox_roast_mystery_disguise: {
    speaker: 'Firefox',
    portrait: '🎭',
    text: 'A Maid Outfit combined with a framed portrait of Gustavo?! I break the fourth wall and EVEN I wasn’t coded to process whatever cursed aura this radiates.',
  },

  firefox_roast_restored_key: {
    speaker: 'Firefox',
    portrait: '🌟',
    text: 'You really skipped the hard frequency-slider puzzle by rubbing a crystal on a corrupted key? Respecting players who automate puzzles is my favorite genre of laziness.',
  },

  firefox_roast_usb: {
    speaker: 'Firefox',
    portrait: '💾',
    text: 'Oh sure, hand the sketchy unmarked Master Override USB from a dead timeline straight to the guy literally named after a browser crash. Take that to FAAC’s terminal in #mod-sanctuary!',
  },

  /* ---------------- VC1 Labidabidabi Raid Event ---------------- */
  vc1_labidabidabi_event: {
    speaker: 'Kiichan & Labidabidabi 1–8',
    portrait: '🎶',
    text: 'The moment Kiichan hopped into an empty VC1, Labidabidabi 1 through 8 all piled in with notes G4–G5 and started cycling through Christmas carols automatically! Click the 🔇 Mic button in the Voice Connected bar at the bottom to unmute, pause their music, and play any note yourself (keys 1–9 or clicking members)!',
    choices: [
      {
        text: 'Skip to the next Christmas carol! ⏭️',
        next: 'vc1_skip_carol',
      },
      {
        text: 'Back to vibing in VC1',
        next: null,
      },
    ],
  },

  vc1_skip_carol: {
    speaker: 'Labidabidabi Choir',
    portrait: '🎶',
    text: 'Labidabidabi 1–8 switch straight to the next holiday carol in VC1!',
    onEnter: () => window.dispatchEvent(new CustomEvent('vc1-next-song')),
  },

  /* ---------------- Navi-FAAC UI Navigation Guide & Hints ---------------- */
  faac_navi_menu: {
    speaker: 'FAAC',
    portrait: '🧚',
    text: 'Hey! Listen! Confused by all the Discord buttons or wondering what to do next? Pick a topic and I’ll walk you right through it!',
    choices: [
      {
        text: 'How do I navigate the UI & controls?',
        next: 'faac_ui_tour_1',
      },
      {
        text: 'What should I do next? (Current Hint)',
        next: 'faac_navi_current_hint',
      },
      {
        text: 'Explain #crafting-bench & #kiichu-bot',
        next: 'faac_ui_tools_help',
      },
      {
        text: 'I’ve got it, thanks FAAC!',
        next: null,
      },
    ],
  },

  faac_ui_tour_1: {
    speaker: 'FAAC (1/3 — Left Sidebar)',
    portrait: '🧚',
    text: 'On the far left is your Discord Sidebar! Top section lists unlocked room CHANNELS (new channels appear as you unlock them, and unexplored exits show #??? until you walk through room exit signs!). Below that under TOOLS & BOTS live #crafting-bench and #kiichu-bot.',
    next: 'faac_ui_tour_2',
  },

  faac_ui_tour_2: {
    speaker: 'FAAC (2/3 — Rooms & Your Bag)',
    portrait: '🧚',
    text: 'In the main room: LEFT-CLICK people, objects, or glowing exit signs at the bottom corners to talk, search, or move rooms. RIGHT-CLICK anything (or toggle Inspect in the bottom-left) for my lore & clues! To USE an item: click it in the bottom Bag bar first, then click who/what in the room needs it!',
    next: 'faac_ui_tour_3',
  },

  faac_ui_tour_3: {
    speaker: 'FAAC (3/3 — Hints, Legs & Top Bar)',
    portrait: '🧚',
    text: 'Can’t tell what’s clickable? Toggle the Hints button in the bottom-left to outline every interactive hotspot in the room! Watch 🦵 3/3 in the sidebar—Mod Strikes cost Legs, and hitting 0/3 wipes your save! Click 🧚 Hey! Listen! in the top-right (or me here!) whenever you need help!',
  },

  faac_ui_tools_help: {
    speaker: 'FAAC (Tools & Discord Features)',
    portrait: '🧚',
    text: '🛠️ #crafting-bench combines Bag items into fixes, gifts, and passes. 🤖 #kiichu-bot lets you type commands like !tasks (active quest steps), !profile (100% tracker & stats), !dailies, !collection, !codes, !claim, or !reset.',
    choices: [
      {
        text: 'Back to FAAC menu',
        next: 'faac_navi_menu',
      },
      {
        text: 'Got it!',
        next: null,
      },
    ],
  },

  faac_navi_current_hint: {
    speaker: 'FAAC (Current Hint)',
    portrait: '🧚',
    onEnter: (state) => {
      if (!state.getFlag('hubPowerRestored')) {
        state.learnRecipe('recipe_override_link');
      }
    },
    text: (state) => {
      if (!state.getFlag('hubPowerRestored')) {
        return 'Hey! Listen! Right now #general is locked down! Search the racks, crate, and snow pile on the right side of #general for Festive Fairy Lights + Broken Server Cable, combine them in #crafting-bench (left sidebar), then click the dark Announcement Board!';
      }
      const tp = state.getTaskProgress();
      if (!state.getFlag('routeTasksComplete')) {
        return `Listen! You have ${tp.done}/${tp.total} ${tp.routeTitle} tasks done. Open #kiichu-bot in the left sidebar and click !tasks to see your exact targets, or toggle Hints (bottom-left) to highlight room objects!`;
      }
      if (!state.getFlag('elevatorUnlocked') && !state.getFlag('officeHatchUnlocked')) {
        return 'Watch out! Visit Striker & Orlando in #voice-lounge, craft an Admin Pass in #crafting-bench, or inspect the glowing Lobby Trapdoor—just don’t test the Admin Elevator empty-handed or you’ll lose a Leg!';
      }
      return 'Head up to #admin-tower to confront Henry! You can also run !profile in #kiichu-bot to track 100% Backrooms completion—or show Firefox any crafted items for a roast!';
    },
    choices: [
      {
        text: 'Show me the UI tour instead',
        next: 'faac_ui_tour_1',
      },
      {
        text: 'Thanks, FAAC!',
        next: null,
      },
    ],
  },
};
