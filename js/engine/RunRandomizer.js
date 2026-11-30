/**
 * Generates per-run procedural layouts, shuffled stashes, dynamic room exits,
 * and randomized puzzle parameters so every playthrough feels fresh.
 */

export function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const SIGNER_POOL = [
  'grasshiro',
  'bossman',
  'Miya',
  'Raeka',
  'Orlando',
  'nibarder',
  'aneno',
  'gava',
];

const GUSTAVO_SPOTS = {
  discord_hub: { x: 6, y: 20, width: 11, height: 20 },
  meme_archive: { x: 56, y: 12, width: 11, height: 18 },
  voice_lounge: { x: 62, y: 12, width: 11, height: 18 },
  studio_locker: { x: 50, y: 8, width: 11, height: 18 },
  mod_sanctuary: { x: 30, y: 12, width: 11, height: 18 },
};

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

  const hubExits = shuffle(['meme_archive', 'voice_lounge', 'studio_locker']);

  const streamKeyTargets = [randInt(22, 88), randInt(22, 88), randInt(22, 88)];
  const streamKeyInitial = streamKeyTargets.map((t) =>
    t > 55 ? randInt(12, Math.max(15, t - 22)) : randInt(Math.min(92, t + 22), 96)
  );

  const overrideTargets = [randInt(15, 88), randInt(15, 88), randInt(15, 88)];
  const shuffledSigners = shuffle(SIGNER_POOL);
  const requiredSigners = shuffledSigners.slice(0, 3);
  const candidateSigners = shuffle(shuffledSigners.slice(0, 5));

  const gustavoScenes = Object.keys(GUSTAVO_SPOTS);
  const gustavoScene = gustavoScenes[randInt(0, gustavoScenes.length - 1)];

  const anenoSaleCandidates = ['buy_glitch_dust', 'buy_card_aneno'];
  const sansSaleCandidates = ['buy_maid_outfit', 'buy_gustavo_portrait', 'buy_card_bq'];

  return {
    seedLoop: loopCount,
    hubCacheMap,
    worldStashMap,
    hubTrapdoorSlot: randInt(0, 2),
    roomSlotOrder,
    hubExits,
    streamKeyTargets,
    streamKeyInitial,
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
    gustavoPos: GUSTAVO_SPOTS[gustavoScene],
  };
}

/**
 * Resolves dynamic room navigation links based on this run's shuffled hubExits.
 */
export function getExitDestination(sceneId, exitKey, state) {
  const exits = state?.run?.layout?.hubExits || [
    'meme_archive',
    'voice_lounge',
    'studio_locker',
  ];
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
 * Single source of truth for hotspot percentage bounds (0-100) so
 * clickable DOM regions and Canvas artwork stay aligned on every run.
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
    const slotXs = [22, 39, 56];
    return {
      x: slotXs[layout.hubTrapdoorSlot] ?? 39,
      y: 63,
      width: 14,
      height: 15,
    };
  }

  if (sceneId === 'meme_archive') {
    const colX = [8, 39, 70];
    const order = layout.roomSlotOrder.meme_archive || [0, 1, 2];
    if (hotspot.id === 'aneno_grasshiro_desk') {
      return { x: colX[order[0]], y: 34, width: 22, height: 42 };
    }
    if (hotspot.id === 'sans_kasako_stall') {
      return { x: colX[order[1]], y: 34, width: 22, height: 42 };
    }
    if (hotspot.id === 'archive_vod_shelf') {
      return { x: colX[order[2]], y: 20, width: 22, height: 34 };
    }
    if (hotspot.id === 'meme_crate') {
      return { x: colX[order[2]], y: 58, width: 22, height: 20 };
    }
  }

  if (sceneId === 'voice_lounge') {
    const colX = [6, 29, 52];
    const order = layout.roomSlotOrder.voice_lounge || [0, 1, 2];
    if (hotspot.id === 'dj_bossman_gava') {
      return { x: colX[order[0]], y: 28, width: 20, height: 46 };
    }
    if (hotspot.id === 'tetrio_cabinet') {
      return { x: colX[order[1]], y: 28, width: 20, height: 46 };
    }
    if (hotspot.id === 'lounge_snack_table') {
      return { x: colX[order[2]], y: 46, width: 20, height: 28 };
    }
  }

  if (sceneId === 'studio_locker') {
    const colX = [28, 51, 74];
    const order = layout.roomSlotOrder.studio_locker || [0, 1, 2];
    if (hotspot.id === 'stream_key_console') {
      return { x: colX[order[0]], y: 28, width: 20, height: 48 };
    }
    if (hotspot.id === 'asset_locker_terminal') {
      return { x: colX[order[1]], y: 28, width: 20, height: 48 };
    }
    if (hotspot.id === 'mod_bot_firewall') {
      return { x: colX[order[2]], y: 28, width: 20, height: 48 };
    }
  }

  if (sceneId === 'mod_sanctuary') {
    const colX = [6, 30, 54];
    const order = layout.roomSlotOrder.mod_sanctuary || [0, 1, 2];
    if (hotspot.id === 'miya_raeka_desk') {
      return { x: colX[order[0]], y: 34, width: 21, height: 42 };
    }
    if (hotspot.id === 'orlando_nibarder_bench') {
      return { x: colX[order[1]], y: 34, width: 21, height: 42 };
    }
    if (hotspot.id === 'faac_legacy_terminal') {
      return { x: colX[order[2]], y: 22, width: 21, height: 42 };
    }
    if (hotspot.id === 'glitched_floor_tile') {
      return { x: colX[order[2]] + 2, y: 66, width: 17, height: 13 };
    }
  }

  return {
    x: hotspot.x,
    y: hotspot.y,
    width: hotspot.width,
    height: hotspot.height,
  };
}
