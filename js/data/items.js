/**
 * ============================================================================
 * items.js — Inventory Catalog, Crafting Recipes, Trading Cards & Shops
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Acts as the game's pure-data "database" for:
 *     - `ITEMS` (27 collectible/craftable items)
 *     - `CRAFTING_RECIPES` (9 recipes combining bag items)
 *     - `TRADING_CARDS` (8 rarity-tier cards with ASCII art)
 *     - `SHOPS` (community vendor inventories for `aneno_archive` and `sans_kasako`)
 *
 * HOW IT CONNECTS:
 *   Imported by `main.js`, `DialogueManager.js`, `ModalsManager.js`, and
 *   `KiichuBot.js`. Nothing in this file runs logic—it is 100% declarative data!
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Dictionary / Lookup Object (`ITEMS[itemId]`) for instant O(1) access.
 *   2. Declarative Schema — each recipe lists `ingredients` + `result` IDs, so
 *      the Crafting UI renders all 9 recipes with a single generic loop.
 *   3. Backwards Compatibility — legacy IDs like `card_aneno_grasshiro` and
 *      `card_bossman_gava` keep their ID keys intact so existing player saves in
 *      `localStorage` stay valid even after display names were updated.
 *   4. Escape Sequences (`\n` newline, `\\` literal backslash) inside ASCII art.
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// 1. INVENTORY ITEMS (keyed by item ID for O(1) lookup)
// ----------------------------------------------------------------------------
export const ITEMS = {
  festive_fairy_lights: {
    id: 'festive_fairy_lights',
    name: 'Festive Fairy Lights',
    icon: '💡',
    description: 'Warm LED holiday lights strung around #general server racks.',
  },
  broken_server_cable: {
    id: 'broken_server_cable',
    name: 'Broken Server Cable',
    icon: '🔌',
    description: 'A frayed Cat-6 ethernet cable snapped during Henry’s lockdown.',
  },
  emergency_override_link: {
    id: 'emergency_override_link',
    name: 'Emergency Override Link',
    icon: '⚡',
    description: 'Temporarily restores power to the main #general announcement board.',
  },
  old_stream_vod: {
    id: 'old_stream_vod',
    name: 'Old Stream VOD',
    icon: '📼',
    description: 'A cherished archive tape of Kiichan’s very first cozy winter stream.',
  },
  holiday_ribbon: {
    id: 'holiday_ribbon',
    name: 'Holiday Ribbon',
    icon: '🎀',
    description: 'Crimson satin ribbon saved from the stream studio decorations.',
  },
  archival_gift_box: {
    id: 'archival_gift_box',
    name: 'Archival Gift Box',
    icon: '🎁',
    description: 'A nostalgic keepsake wrapped neatly for Kiichan.',
  },
  mod_badge: {
    id: 'mod_badge',
    name: 'Mod Badge Fragment',
    icon: '🛡️',
    description: 'Half of a brass moderator insignia dropped near the firewall.',
  },
  glitch_dust: {
    id: 'glitch_dust',
    name: 'Glitch Dust',
    icon: '💠',
    description: 'Sparkling cyan-magenta pixels shed by Firefox’s meta-portals.',
  },
  fake_admin_pass: {
    id: 'fake_admin_pass',
    name: 'Fake Admin Pass',
    icon: '🪪',
    description: 'Convincing enough to fool automated elevator scanners.',
  },
  faac_signature: {
    id: 'faac_signature',
    name: 'FAAC Signature',
    icon: '✒️',
    description: 'An authentic cryptographic endorsement from the channel’s original manager.',
  },
  legacy_admin_pass: {
    id: 'legacy_admin_pass',
    name: 'Legacy Admin Pass',
    icon: '🏅',
    description: 'Grants clean administrative clearance without triggering Seed’s patrols.',
  },
  warm_cocoa: {
    id: 'warm_cocoa',
    name: 'Warm Cocoa',
    icon: '☕',
    description: 'Spiced hot chocolate keeping the Voice Lounge cozy.',
  },
  soft_blanket: {
    id: 'soft_blanket',
    name: 'Soft Blanket',
    icon: '🧣',
    description: 'Fleece holiday throw embroidered with tiny snow-foxes.',
  },
  cozy_coaxing_kit: {
    id: 'cozy_coaxing_kit',
    name: 'Cozy Coaxing Kit',
    icon: '🧺',
    description: 'Hot cocoa and a blanket—guaranteed to thaw rigid mod armor.',
  },
  old_memory_log: {
    id: 'old_memory_log',
    name: 'Old Memory Log',
    icon: '📜',
    description: 'Seed’s encrypted journal proving how Henry framed the moderators.',
  },
  peace_offering_package: {
    id: 'peace_offering_package',
    name: 'Peace Offering Package',
    icon: '🕊️',
    description: 'Calms Seed during the Run 3 climax and proves the truth.',
  },
  rare_reaction_image: {
    id: 'rare_reaction_image',
    name: 'Rare Reaction Image',
    icon: '🖼️',
    description: 'A vintage Kiichan smug-fox emote prized by underground archivists.',
  },
  stardust_pouch: {
    id: 'stardust_pouch',
    name: 'Stardust Pouch',
    icon: '✨',
    description: 'Concentrated server Stardust humming with holiday hype.',
  },
  underground_archive_pass: {
    id: 'underground_archive_pass',
    name: 'Underground Archive Pass',
    icon: '🗝️',
    description: 'VIP barter token recognized by aneno & Timeless.',
  },
  maid_outfit: {
    id: 'maid_outfit',
    name: 'Maid Outfit',
    icon: '👗',
    description: 'Legendary cosmetic! Boosts dialogue charm with community NPCs.',
  },
  gustavo_portrait: {
    id: 'gustavo_portrait',
    name: 'Gustavo Portrait',
    icon: '🧔',
    description: 'An inexplicably crisp framed banner of the enigmatic Gustavo.',
  },
  mystery_disguise: {
    id: 'mystery_disguise',
    name: 'Mystery Disguise',
    icon: '🎭',
    description: 'An absurdly effective disguise crafted from maid frills and Gustavo aura.',
  },
  corrupted_stream_key: {
    id: 'corrupted_stream_key',
    name: 'Corrupted Stream Key',
    icon: '🔑',
    description: 'Scrambled broadcast credentials salvaged from the announcement cache.',
  },
  memory_crystal: {
    id: 'memory_crystal',
    name: 'Memory Crystal',
    icon: '💎',
    description: 'Stores pure audio waveform resonance from the Sanctuary archives.',
  },
  restored_master_key: {
    id: 'restored_master_key',
    name: 'Restored Master Key',
    icon: '🌟',
    description: 'Bypasses the Stream Key Decryption puzzle.',
  },
  tetrio_pass: {
    id: 'tetrio_pass',
    name: 'TETR.IO High-Score Pass',
    icon: '🧱',
    description: 'Verified TETR.IO Sprint ticket stamped by Striker & Orlando.',
  },
  master_override_usb: {
    id: 'master_override_usb',
    name: 'Master Override USB Key',
    icon: '💾',
    description: 'Extracted by Firefox from Henry’s reset protocol. Key to breaking root admin control.',
  },
};

// ----------------------------------------------------------------------------
// 2. CRAFTING RECIPES (consumed by ModalsManager.openCrafting)
// ----------------------------------------------------------------------------
export const CRAFTING_RECIPES = [
  {
    id: 'recipe_override_link',
    result: 'emergency_override_link',
    ingredients: ['festive_fairy_lights', 'broken_server_cable'],
    hint: 'Restores power to the #general Announcement Board.',
  },
  {
    id: 'recipe_gift_box',
    result: 'archival_gift_box',
    ingredients: ['old_stream_vod', 'holiday_ribbon'],
    hint: 'A heartwarming gift for Kiichan.',
  },
  {
    id: 'recipe_fake_admin',
    result: 'fake_admin_pass',
    ingredients: ['mod_badge', 'glitch_dust'],
    hint: 'Fools automated Mod Sanctuary elevator scanners.',
  },
  {
    id: 'recipe_legacy_admin',
    result: 'legacy_admin_pass',
    ingredients: ['mod_badge', 'glitch_dust', 'faac_signature'],
    hint: 'Full historical clearance past Seed’s patrols.',
  },
  {
    id: 'recipe_cozy_kit',
    result: 'cozy_coaxing_kit',
    ingredients: ['warm_cocoa', 'soft_blanket'],
    hint: 'Softens up tense moderators.',
  },
  {
    id: 'recipe_peace_offering',
    result: 'peace_offering_package',
    ingredients: ['warm_cocoa', 'soft_blanket', 'old_memory_log'],
    hint: 'Calms Seed down and proves the truth.',
  },
  {
    id: 'recipe_archive_pass',
    result: 'underground_archive_pass',
    ingredients: ['rare_reaction_image', 'stardust_pouch'],
    hint: 'Unlocks aneno & Timeless’s top-shelf vault trade.',
  },
  {
    id: 'recipe_mystery_disguise',
    result: 'mystery_disguise',
    ingredients: ['maid_outfit', 'gustavo_portrait'],
    hint: 'So baffling that bouncers simply wave you through.',
  },
  {
    id: 'recipe_restored_key',
    result: 'restored_master_key',
    ingredients: ['corrupted_stream_key', 'memory_crystal'],
    hint: 'Instant bypass for the Stream Key Decryption puzzle.',
  },
];

// ----------------------------------------------------------------------------
// 3. COLLECTIBLE TRADING CARDS (8 rarity tiers)
// ----------------------------------------------------------------------------
export const TRADING_CARDS = [
  {
    id: 'card_kiichan_eve',
    name: 'Kiichan — Christmas Eve Debut',
    rarity: 'normal',
    lore: 'Vibrant, enthusiastic, and peak gremlin-like energy—always receptive to her viewers even in a 404 storm.',
    ascii: '  /\\_/\\\n ( ^.^ ) *\n  > 🎀 <',
  },
  {
    id: 'card_faac_mentor',
    name: 'FAAC — Keeper of Old Lore',
    rarity: 'holo',
    lore: 'Hey! Listen! Right-click anything, and Navi-FAAC chimes in with stream lore.',
    ascii: ' [~FAAC~]\n ( ✨.✨ )\n  /\\|/|\\',
  },
  {
    id: 'card_bq_sir_grass',
    name: 'BQ & sir Grass — Golden Pillars',
    rarity: 'signed',
    lore: 'Immortalized in solid holiday gold in the center of #general.',
    ascii: '  [BQ]  [sG]\n  |==|  |==|\n _/  \\__/  \\_',
  },
  {
    // Legacy ID preserved for save-file compatibility with earlier versions.
    id: 'card_aneno_grasshiro',
    name: 'aneno & Timeless — Archive MVPs',
    rarity: 'signed holo',
    lore: 'Surviving Finding Aneno beach streams & helping everyone out (Timeless isn’t even a mod!).',
    ascii: ' {MEME_DB}\n  [a] [T]\n  =======',
  },
  {
    id: 'card_miya_raeka',
    name: 'Miya & Raeka — Sanctuary Lorekeepers',
    rarity: 'gold',
    lore: 'One of Kiichan’s wives and a VTuber dragon guarding deep archives.',
    ascii: '  /\\  /\\\n ( ✨ )(🐉)\n  [ARCHIVE]',
  },
  {
    // Legacy ID preserved for save-file compatibility with earlier versions.
    id: 'card_bossman_gava',
    name: 'bossman & Koyi — Server Legends',
    rarity: 'gold signed',
    lore: 'Minecraft server wizardry in VC meets top-tier cosplay strictly in text chat.',
    ascii: ' ♪ ♫ ♪\n [DJ] [TXT]\n |________|',
  },
  {
    id: 'card_firefox_glitch',
    name: 'Firefox — Frame Breaker',
    rarity: 'gold holo',
    lore: 'Reads your localStorage before you even click Start.',
    ascii: ' <0xFF>\n /!\\SYS/!\\\n  [LOOP++]',
  },
  {
    id: 'card_fox_god',
    name: 'The Mythical Fox God Role',
    rarity: 'gold holo signed',
    lore: 'An impossible activity rank whispered in server legend—until tonight.',
    ascii: '  ★ ★ ★\n /\\_/\\ *\n( ✦.✦ )',
  },
];

// ----------------------------------------------------------------------------
// 4. COMMUNITY SHOPS
// ----------------------------------------------------------------------------
export const SHOPS = {
  aneno_archive: {
    id: 'aneno_archive',
    title: 'Underground Meme Archive — aneno & Timeless',
    description:
      'Trade Stardust, Fox Trust, or an Underground Archive Pass for rare lore cards and crafting reagents.',
    offers: [
      {
        id: 'buy_glitch_dust',
        label: 'Glitch Dust (Crafting Reagent)',
        costType: 'stardust',
        cost: 15,
        giveItem: 'glitch_dust',
      },
      {
        id: 'buy_card_aneno',
        label: 'Card: aneno & Timeless (signed holo)',
        costType: 'stardust',
        cost: 20,
        giveCard: 'card_aneno_grasshiro',
      },
      {
        id: 'barter_fox_god_card',
        label: 'Vault Secret: Card "Fox God" (gold holo signed)',
        costType: 'item',
        costItem: 'underground_archive_pass',
        giveCard: 'card_fox_god',
      },
      {
        id: 'buy_hint_trust',
        label: 'Timeless’s Helpful Server Tip',
        costType: 'foxTrust',
        cost: 5,
        hintText:
          'Timeless whispers: "I’m not even a mod, I just read everything! If #mod-sanctuary rejects you, salvage a Mod Badge Fragment + Glitch Dust from #stream-studio—or combine sans’s Maid Outfit with a Gustavo Portrait!"',
      },
    ],
  },

  sans_kasako: {
    id: 'sans_kasako',
    title: 'Shady Cosmetics Stall — sans & kasako',
    description:
      '“No Kiichan drawings here—only legendary outfits, Gustavo banners, and shiny collector cards.”',
    offers: [
      {
        id: 'buy_maid_outfit',
        label: 'Maid Outfit (Wearable Charm Buff!)',
        costType: 'stardust',
        cost: 25,
        giveItem: 'maid_outfit',
        equipCosmetic: 'maid_outfit',
      },
      {
        id: 'buy_gustavo_portrait',
        label: 'Gustavo Portrait Banner',
        costType: 'stardust',
        cost: 15,
        giveItem: 'gustavo_portrait',
      },
      {
        id: 'buy_card_firefox',
        label: 'Card: Firefox — Frame Breaker (gold holo)',
        costType: 'foxTrust',
        cost: 8,
        giveCard: 'card_firefox_glitch',
      },
      {
        id: 'buy_card_bq',
        label: 'Card: BQ & sir Grass (signed)',
        costType: 'stardust',
        cost: 18,
        giveCard: 'card_bq_sir_grass',
      },
    ],
  },
};
