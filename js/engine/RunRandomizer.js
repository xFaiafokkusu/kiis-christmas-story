/**
 * ============================================================================
 * RunRandomizer.js — Procedural Replayability & Single Source of Truth
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Randomizes item locations, room column orders, hallway exits, puzzle
 *   targets, terminal minigames, shop sales, and ending routes at the start
 *   of every timeline loop. It also acts as the "Single Source of Truth" for
 *   hotspot coordinates so Canvas artwork and clickable HTML buttons always align.
 *
 * HOW IT CONNECTS:
 *   Called by `GameState.createFreshRun()` to build `state.run.layout`.
 *   Read every frame by `SceneRenderer.js` (to draw props in their randomized slots)
 *   and `SceneManager.js` (to place clickable hotspots on top of those props).
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Fisher-Yates Shuffle (`shuffle`) — the gold-standard O(n) unbiased shuffle.
 *   2. Non-mutating Copy (`[...arr]`) + Destructuring Swap (`[a, b] = [b, a]`).
 *   3. Single Source of Truth (`getHotspotBounds`) — avoiding coordinate drift
 *      between rendering and input handling.
 *   4. Data-driven Factories (`createBaseStationTask`) — avoiding copy-pasted objects.
 * ============================================================================
 */

/**
 * Returns a new array containing all elements of `arr` in a uniformly random order.
 * Does NOT modify the original array.
 *
 * @template T
 * @param {readonly T[]} arr
 * @returns {T[]}
 */
export function shuffle(arr) {
  const copy = [...arr];
  // Walk backwards from the last element down to index 1, swapping each item
  // with a random earlier (or equal) index `0..i`.
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Returns a random integer between `min` and `max`, inclusive (`min <= n <= max`).
 *
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const SIGNER_POOL = [
  'Timeless',
  'bossman',
  'Miya',
  'Raeka',
  'Orlando',
  'nibarder',
  'aneno',
  'Koyi',
];

export const TASK_MINIGAME_META = {
  wire_patch: { title: 'Fix Server Wiring', shortLabel: 'WIRE PATCH' },
  card_swipe: { title: 'Mod ID Card Swipe', shortLabel: 'CARD SWIPE' },
  simon_memory: { title: 'Server Reactor Sequence', shortLabel: 'REACTOR SYNC' },
  calibrate_distributor: { title: 'Sync Holiday Bitrate', shortLabel: 'BITRATE SYNC' },
  clear_spam: { title: 'Purge Spam Bots', shortLabel: 'PURGE SPAM' },
  fuel_cocoa: { title: 'Brew Holiday Cocoa', shortLabel: 'BREW COCOA' },
  upload_overlays: { title: 'Upload Holiday Pack', shortLabel: 'UPLOAD PACK' },
  clean_vent: { title: 'Defrost Emote Vent', shortLabel: 'CLEAR VENT' },
  number_pad: { title: 'Unlock Server Manifold', shortLabel: 'MANIFOLD 1-10' },
  prime_lights: { title: 'Light Holiday Tree', shortLabel: 'TREE LIGHTS' },
  match_emotes: { title: 'Match Community Emotes', shortLabel: 'EMOTE PAIRS' },
  stabilize_camera: { title: 'Center VTuber Tracker', shortLabel: 'CAM TRACKER' },
  tune_radio: { title: 'Tune North Pole Radio', shortLabel: 'RADIO TUNE' },
  wrap_presents: { title: 'Wrap Community Gifts', shortLabel: 'WRAP GIFTS' },
  whack_gremlins: { title: 'Bonk Chat Gremlins', shortLabel: 'BONK GREMLIN' },
  balance_thermostat: { title: 'Defrost Server Thermostat', shortLabel: 'THERMOSTAT' },
  stream_key: { title: 'Stream Key Decryption', shortLabel: 'STREAM KEY' },
  asset_locker: { title: 'Asset Locker Sorting', shortLabel: 'SORT ASSETS' },
  bot_override: { title: 'Discord Bot Override', shortLabel: 'BOT CIRCUIT' },
};

// Shared helper used by both `scenes.js` and `dialogues.js` to display whatever
// randomized task was assigned to a given terminal this run.
export function getStationLabel(state, stationId, fallback) {
  const mgId = state?.run?.layout?.stationTasks?.[stationId];
  return (mgId && TASK_MINIGAME_META[mgId]?.title) || fallback;
}

const GUSTAVO_SANCTUARY_SPOTS = [
  { x: 35, y: 5, width: 10, height: 13 }, // ceiling vent above Orlando & nibarder
  { x: 55, y: 4, width: 10, height: 13 }, // dark vent above FAAC Legacy Terminal
  { x: 80, y: 4, width: 10, height: 13 }, // shadowy alcove above Admin Tower Elevator
];

// Static coordinate arrays hoisted to module scope so 30 FPS drawing in
// `SceneRenderer` doesn't allocate fresh throwaway arrays 90-120 times per second.
const DEFAULT_HUB_EXITS = ['meme_archive', 'voice_lounge', 'studio_locker'];
const DEFAULT_COL_ORDER = [0, 1, 2];
const HUB_TRAPDOOR_XS = [22, 39, 56];
const ARCHIVE_COL_XS = [8, 39, 70];
const VOICE_COL_XS = [6, 29, 52];
const STUDIO_COL_XS = [28, 51, 74];
const SANCTUARY_COL_XS = [6, 30, 54];

// Lookup table for the 5 randomized terminal stations used across the 3 ending routes.
const STATION_TASK_DEFS = {
  task_archive: {
    id: 'task_archive',
    stationId: 'archive_task_panel',
    sceneId: 'meme_archive',
    sceneLabel: '#memes-and-archive',
    flagKey: 'archiveTaskDone',
  },
  task_stream: {
    id: 'task_stream',
    stationId: 'stream_key_console',
    sceneId: 'studio_locker',
    sceneLabel: '#stream-studio',
    flagKey: 'streamKeyDecrypted',
  },
  task_asset: {
    id: 'task_asset',
    stationId: 'asset_locker_terminal',
    sceneId: 'studio_locker',
    sceneLabel: '#stream-studio',
    flagKey: 'assetLockerSorted',
  },
  task_bot: {
    id: 'task_bot',
    stationId: 'mod_bot_firewall',
    sceneId: 'studio_locker',
    sceneLabel: '#stream-studio',
    flagKey: 'botOverrideCleared',
  },
  task_sanctuary: {
    id: 'task_sanctuary',
    stationId: 'sanctuary_task_panel',
    sceneId: 'mod_sanctuary',
    sceneLabel: '#mod-sanctuary',
    flagKey: 'sanctuaryTaskDone',
  },
};

function createRouteTask(taskKey, stationTasks) {
  const def = STATION_TASK_DEFS[taskKey];
  return {
    ...def,
    minigameId: stationTasks[def.stationId],
  };
}

/**
 * Builds a complete randomized layout object for a single playthrough loop.
 *
 * @param {number} [loopCount=1]
 * @returns {object}
 */
export function generateRunLayout(loopCount = 1) {
  const hubCacheItems = shuffle([
    'festive_fairy_lights',
    'broken_server_cable',
    'bonus_stardust',
  ]);
  const hubCacheMap = {
    hub_server_rack: hubCacheItems[0],
    hub_cable_pile: hubCacheItems[1],
    hub_gift_crate: hubCacheItems[2],
  };

  const stashRewards = shuffle([
    'vod_bundle',
    'cocoa_bundle',
    'meme_bundle',
    'stardust_bundle',
  ]);
  const worldStashMap = {
    archive_vod_shelf: stashRewards[0],
    meme_crate: stashRewards[1],
    lounge_snack_table: stashRewards[2],
    studio_supply_crate: stashRewards[3],
  };

  const roomSlotOrder = {
    meme_archive: shuffle([0, 1, 2]),
    voice_lounge: shuffle([0, 1, 2]),
    studio_locker: shuffle([0, 1, 2]),
    mod_sanctuary: shuffle([0, 1, 2]),
  };

  const hubExits = shuffle(DEFAULT_HUB_EXITS);

  const streamKeyTargets = [randInt(22, 88), randInt(22, 88), randInt(22, 88)];
  const streamKeyInitial = streamKeyTargets.map((t) =>
    t > 55 ? randInt(12, Math.max(15, t - 22)) : randInt(Math.min(92, t + 22), 96)
  );

  const overrideTargets = [randInt(15, 88), randInt(15, 88), randInt(15, 88)];
  const shuffledSigners = shuffle(SIGNER_POOL);
  const requiredSigners = shuffledSigners.slice(0, 3);
  const candidateSigners = shuffle(shuffledSigners.slice(0, 5));

  const gustavoScene = 'mod_sanctuary';
  const gustavoPos =
    GUSTAVO_SANCTUARY_SPOTS[randInt(0, GUSTAVO_SANCTUARY_SPOTS.length - 1)];

  const anenoSaleCandidates = ['buy_glitch_dust', 'buy_card_aneno'];
  const sansSaleCandidates = ['buy_maid_outfit', 'buy_gustavo_portrait', 'buy_card_bq'];

  // Assign 5 distinct randomized Among Us / Goose Goose Duck style tasks to the 5 terminals.
  const pickedTasks = shuffle(Object.keys(TASK_MINIGAME_META)).slice(0, 5);
  const stationTasks = {
    archive_task_panel: pickedTasks[0],
    stream_key_console: pickedTasks[1],
    asset_locker_terminal: pickedTasks[2],
    mod_bot_firewall: pickedTasks[3],
    sanctuary_task_panel: pickedTasks[4],
  };

  // Pick 1 of 3 Lockdown Protocols determining the 4/4 task route to #admin-tower.
  const routes = ['broadcast_overload', 'sanctuary_audit', 'power_cascade'];
  const endingRoute = routes[randInt(0, routes.length - 1)];

  let endingRouteTitle = 'Broadcast Overload Protocol';
  let routeTasks = [];

  if (endingRoute === 'broadcast_overload') {
    endingRouteTitle = 'Broadcast Overload Protocol';
    routeTasks = ['task_archive', 'task_stream', 'task_asset', 'task_bot'].map((k) =>
      createRouteTask(k, stationTasks)
    );
  } else if (endingRoute === 'sanctuary_audit') {
    endingRouteTitle = 'Sanctuary Audit Protocol';
    routeTasks = ['task_archive', 'task_stream', 'task_asset', 'task_sanctuary'].map((k) =>
      createRouteTask(k, stationTasks)
    );
  } else {
    endingRouteTitle = 'Server Power Cascade';
    const useTetrio = Math.random() < 0.5;
    routeTasks = [
      ...['task_archive', 'task_stream', 'task_bot'].map((k) => createRouteTask(k, stationTasks)),
      useTetrio
        ? {
            id: 'task_tetrio',
            stationId: 'tetrio_cabinet',
            sceneId: 'voice_lounge',
            sceneLabel: '#voice-lounge',
            minigameId: 'tetrio',
            customTitle: 'Win TETR.IO High-Score Pass',
            itemKey: 'tetrio_pass',
          }
        : {
            id: 'task_trivia',
            stationId: 'dj_bossman_gava',
            sceneId: 'voice_lounge',
            sceneLabel: '#voice-lounge',
            minigameId: 'voice_trivia',
            customTitle: 'Pass Voice Lounge Trivia',
            flagKey: 'voiceTriviaRunDone',
          },
    ];
  }

  return {
    seedLoop: loopCount,
    hubCacheMap,
    worldStashMap,
    hubTrapdoorSlot: randInt(0, 2),
    roomSlotOrder,
    hubExits,
    streamKeyTargets,
    streamKeyInitial,
    stationTasks,
    endingRoute,
    endingRouteTitle,
    routeTasks,
    overrideConfig: {
      targets: overrideTargets,
      requiredSigners,
      candidateSigners,
    },
    shopDiscount: {
      aneno_archive: anenoSaleCandidates[randInt(0, anenoSaleCandidates.length - 1)],
      sans_kasako: sansSaleCandidates[randInt(0, sansSaleCandidates.length - 1)],
    },
    shopOrder: {
      aneno_archive: shuffle([
        'buy_glitch_dust',
        'buy_card_aneno',
        'barter_fox_god_card',
        'buy_hint_trust',
      ]),
      sans_kasako: shuffle([
        'buy_maid_outfit',
        'buy_gustavo_portrait',
        'buy_card_firefox',
        'buy_card_bq',
      ]),
    },
    gustavoScene,
    gustavoPos,
  };
}

/**
 * Resolves dynamic room navigation links based on this run's shuffled `hubExits`.
 *
 * @param {string} sceneId
 * @param {'left' | 'right' | 'back' | 'forward'} exitKey
 * @param {object} state
 * @returns {string} Destination scene ID.
 */
export function getExitDestination(sceneId, exitKey, state) {
  const exits = state?.run?.layout?.hubExits || DEFAULT_HUB_EXITS;
  const [first, second, third] = exits;

  if (sceneId === 'discord_hub') {
    return exitKey === 'left' ? first : second;
  }
  if (sceneId === first || sceneId === second) {
    return exitKey === 'back' ? 'discord_hub' : third;
  }
  if (sceneId === third) {
    return exitKey === 'back' ? second : 'discord_hub';
  }
  return 'discord_hub';
}

/**
 * Single source of truth for hotspot percentage bounds (0–100) so
 * clickable DOM regions and Canvas artwork stay aligned on every run.
 *
 * @param {string} sceneId
 * @param {{ id: string, x: number, y: number, width: number, height: number }} hotspot
 * @param {object} state
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function getHotspotBounds(sceneId, hotspot, state) {
  const layout = state?.run?.layout;
  if (!layout) {
    return {
      x: hotspot.x,
      y: hotspot.y,
      width: hotspot.width,
      height: hotspot.height,
    };
  }

  if (sceneId === 'discord_hub' && hotspot.id === 'hub_trapdoor') {
    return {
      x: HUB_TRAPDOOR_XS[layout.hubTrapdoorSlot] ?? 39,
      y: 63,
      width: 14,
      height: 15,
    };
  }

  if (sceneId === 'meme_archive') {
    const order = layout.roomSlotOrder?.meme_archive || DEFAULT_COL_ORDER;
    if (hotspot.id === 'aneno_grasshiro_desk') {
      return { x: ARCHIVE_COL_XS[order[0]], y: 34, width: 22, height: 42 };
    }
    if (hotspot.id === 'sans_kasako_stall') {
      return { x: ARCHIVE_COL_XS[order[1]], y: 34, width: 22, height: 42 };
    }
    if (hotspot.id === 'archive_vod_shelf') {
      return { x: ARCHIVE_COL_XS[order[2]], y: 20, width: 22, height: 34 };
    }
    if (hotspot.id === 'meme_crate') {
      return { x: ARCHIVE_COL_XS[order[2]], y: 58, width: 22, height: 20 };
    }
  }

  if (sceneId === 'voice_lounge') {
    const order = layout.roomSlotOrder?.voice_lounge || DEFAULT_COL_ORDER;
    if (hotspot.id === 'dj_bossman_gava') {
      return { x: VOICE_COL_XS[order[0]], y: 28, width: 20, height: 46 };
    }
    if (hotspot.id === 'tetrio_cabinet') {
      return { x: VOICE_COL_XS[order[1]], y: 28, width: 20, height: 46 };
    }
    if (hotspot.id === 'lounge_snack_table') {
      return { x: VOICE_COL_XS[order[2]], y: 46, width: 20, height: 28 };
    }
  }

  if (sceneId === 'studio_locker') {
    const order = layout.roomSlotOrder?.studio_locker || DEFAULT_COL_ORDER;
    if (hotspot.id === 'stream_key_console') {
      return { x: STUDIO_COL_XS[order[0]], y: 28, width: 20, height: 48 };
    }
    if (hotspot.id === 'asset_locker_terminal') {
      return { x: STUDIO_COL_XS[order[1]], y: 28, width: 20, height: 48 };
    }
    if (hotspot.id === 'mod_bot_firewall') {
      return { x: STUDIO_COL_XS[order[2]], y: 28, width: 20, height: 48 };
    }
  }

  if (sceneId === 'mod_sanctuary') {
    const order = layout.roomSlotOrder?.mod_sanctuary || DEFAULT_COL_ORDER;
    if (hotspot.id === 'miya_raeka_desk') {
      return { x: SANCTUARY_COL_XS[order[0]], y: 34, width: 21, height: 42 };
    }
    if (hotspot.id === 'orlando_nibarder_bench') {
      return { x: SANCTUARY_COL_XS[order[1]], y: 34, width: 21, height: 42 };
    }
    if (hotspot.id === 'faac_legacy_terminal') {
      return { x: SANCTUARY_COL_XS[order[2]], y: 22, width: 21, height: 42 };
    }
    if (hotspot.id === 'glitched_floor_tile') {
      return { x: SANCTUARY_COL_XS[order[2]] + 2, y: 66, width: 17, height: 13 };
    }
  }

  return {
    x: hotspot.x,
    y: hotspot.y,
    width: hotspot.width,
    height: hotspot.height,
  };
}
