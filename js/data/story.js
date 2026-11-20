/**
 * Story data for "Kii's Christmas Story".
 *
 * Edit this file to add new items, scenes, clickable hotspots, and branching RPG/point-and-click dialogues.
 * Custom artwork can be placed in ./assets/images/ and referenced via `scene.background = './assets/images/your-scene.png'`.
 */

export const INITIAL_SCENE = 'cabin_exterior';

/**
 * Inventory item definitions keyed by item ID.
 */
export const ITEMS = {
  brass_key: {
    id: 'brass_key',
    name: 'Snowy Brass Key',
    icon: '🗝️',
    description: 'A cold brass key engraved with a tiny snowflake.',
  },
  warm_cocoa: {
    id: 'warm_cocoa',
    name: 'Mug of Hot Cocoa',
    icon: '☕',
    description: 'Steaming spiced cocoa topped with a fluffy marshmallow.',
  },
};

/**
 * Scene definitions keyed by scene ID.
 * Hotspot coordinates (x, y, width, height) are percentages of the scene viewport (0–100).
 */
export const SCENES = {
  cabin_exterior: {
    id: 'cabin_exterior',
    title: 'Snowy Cabin Porch',
    theme: 'snowy_porch',
    // Uncomment to use custom artwork instead of the built-in winter canvas:
    // background: './assets/images/cabin_exterior.png',
    hotspots: [
      {
        id: 'snowdrift',
        label: 'Glowing Snowdrift',
        x: 12,
        y: 66,
        width: 22,
        height: 20,
        getDialogueId: (state) =>
          state.getFlag('foundKey') ? 'snowdrift_empty' : 'snowdrift_find_key',
      },
      {
        id: 'messenger_elf',
        label: 'Shivering Messenger Elf',
        x: 37,
        y: 48,
        width: 14,
        height: 36,
        getDialogueId: (state) =>
          state.getFlag('elfWarmed') ? 'elf_warmed_chat' : 'elf_greeting',
        onUseItem: {
          warm_cocoa: 'elf_give_cocoa',
        },
      },
      {
        id: 'cabin_door',
        label: 'Cabin Front Door',
        x: 56,
        y: 30,
        width: 15,
        height: 48,
        onInteract: (state, engine) => {
          if (state.getFlag('doorUnlocked')) {
            engine.loadScene('cabin_interior');
          } else {
            engine.dialogue.start('door_locked');
          }
        },
        onUseItem: {
          brass_key: 'door_unlock_with_key',
        },
      },
    ],
  },

  cabin_interior: {
    id: 'cabin_interior',
    title: "Warm Storyteller's Study",
    theme: 'cozy_study',
    // background: './assets/images/cabin_interior.png',
    hotspots: [
      {
        id: 'hearth_kettle',
        label: 'Hearth & Cocoa Kettle',
        x: 10,
        y: 40,
        width: 22,
        height: 42,
        getDialogueId: (state) =>
          state.getFlag('tookCocoa') ? 'hearth_warm_glow' : 'hearth_take_cocoa',
      },
      {
        id: 'storybook_pedestal',
        label: 'Storybook Pedestal',
        x: 47,
        y: 42,
        width: 22,
        height: 38,
        getDialogueId: (state) =>
          state.getFlag('storyRestored') ? 'storybook_already_restored' : 'storybook_puzzle',
      },
      {
        id: 'porch_door',
        label: 'Door to Porch',
        x: 80,
        y: 26,
        width: 14,
        height: 56,
        onInteract: (_state, engine) => {
          engine.loadScene('cabin_exterior');
        },
      },
    ],
  },
};

/**
 * Dialogue nodes keyed by node ID.
 * Supported node fields:
 *   speaker, portrait, text, next, choices, setFlags, giveItem, removeItem, gotoScene, completeGame
 */
export const DIALOGUES = {
  snowdrift_find_key: {
    speaker: 'Narrator',
    portrait: '❄️',
    text: 'Something metallic glints beneath the fresh powder. You brush the snow aside and find a Snowy Brass Key!',
    setFlags: { foundKey: true },
    giveItem: 'brass_key',
  },

  snowdrift_empty: {
    speaker: 'Narrator',
    portrait: '❄️',
    text: 'Only a neat little imprint remains in the snowdrift where the brass key was hiding.',
  },

  elf_greeting: {
    speaker: 'Pip the Messenger Elf',
    portrait: '🧝',
    text: 'B-brrr! Thank goodness someone arrived. The Grand Christmas Storybook inside lost its final verse, and the cabin door snapped shut!',
    choices: [
      { text: 'Do you know where the door key went?', next: 'elf_key_hint' },
      { text: 'Can I bring you anything to warm up?', next: 'elf_cocoa_wish' },
      { text: "I'll look around right away.", next: null },
    ],
  },

  elf_key_hint: {
    speaker: 'Pip the Messenger Elf',
    portrait: '🧝',
    text: 'When the gust of wind knocked my lantern over, the brass key tumbled straight into the glowing snowdrift by the pines!',
  },

  elf_cocoa_wish: {
    speaker: 'Pip the Messenger Elf',
    portrait: '🧝',
    text: 'Oh! The storyteller always keeps a copper kettle of spiced hot cocoa simmering on the hearth inside. A warm mug would thaw my frozen ears!',
  },

  elf_give_cocoa: {
    speaker: 'Pip the Messenger Elf',
    portrait: '☕',
    text: 'Whoa—steaming spiced cocoa! *slurp* Ahh, I can feel my toes again! Here is a secret for the Storybook inside: whisper the word "Starlight" when it asks for the final verse!',
    removeItem: 'warm_cocoa',
    setFlags: { elfWarmed: true },
  },

  elf_warmed_chat: {
    speaker: 'Pip the Messenger Elf',
    portrait: '🧝',
    text: 'That cocoa hit the spot! Remember the secret word for the Storybook Pedestal inside: "Starlight".',
  },

  door_locked: {
    speaker: 'Narrator',
    portrait: '🚪',
    text: 'The heavy oak door is locked tight. A snowflake-shaped brass keyhole gleams beside the wreath.',
  },

  door_unlock_with_key: {
    speaker: 'Narrator',
    portrait: '🗝️',
    text: 'The Snowy Brass Key turns with a crisp click! Warm golden light spills out onto the porch as the door swings open.',
    removeItem: 'brass_key',
    setFlags: { doorUnlocked: true },
    gotoScene: 'cabin_interior',
  },

  hearth_take_cocoa: {
    speaker: 'Narrator',
    portrait: '🔥',
    text: 'A copper kettle bubbles happily beside the hearth. You pour a steaming Mug of Hot Cocoa—just right for a shivering elf.',
    setFlags: { tookCocoa: true },
    giveItem: 'warm_cocoa',
  },

  hearth_warm_glow: {
    speaker: 'Narrator',
    portrait: '🔥',
    text: 'Amber embers crackle softly in the hearth, filling the study with cinnamon and pine.',
  },

  storybook_puzzle: {
    speaker: 'Enchanted Storybook',
    portrait: '📖',
    text: 'The golden pages flutter open to an unfinished verse: "Through winter dark and drifting white, what guides the season\'s gentle light?"',
    choices: [
      {
        text: 'Whisper "Starlight" (Pip\'s Secret Verse)',
        condition: (state) => Boolean(state.getFlag('elfWarmed')),
        next: 'storybook_ending_starlight',
      },
      {
        text: 'Write: "Kindness shared in the coldest night."',
        next: 'storybook_ending_kindness',
      },
      {
        text: 'Write: "Let the snow bury the calendar."',
        next: 'storybook_wrong_verse',
      },
      {
        text: 'Step back and explore more first.',
        next: null,
      },
    ],
  },

  storybook_wrong_verse: {
    speaker: 'Enchanted Storybook',
    portrait: '📖',
    text: 'The ink fades gently away with a soft chime. That does not sound like a Christmas verse—try another line!',
    next: 'storybook_puzzle',
  },

  storybook_ending_kindness: {
    speaker: 'Enchanted Storybook',
    portrait: '🌟',
    text: 'Golden ink shimmers across the parchment! The room fills with chimes as the Advent Story shines bright once more.',
    setFlags: { storyRestored: true },
    completeGame: true,
  },

  storybook_ending_starlight: {
    speaker: 'Enchanted Storybook',
    portrait: '🌟',
    text: 'Golden stars lift from the pages and dance beneath the rafters! Thanks to your kindness to Pip and the secret Starlight verse, the Advent Story radiates at full brilliance!',
    setFlags: { storyRestored: true, starlightEnding: true },
    completeGame: true,
  },

  storybook_already_restored: {
    speaker: 'Enchanted Storybook',
    portrait: '🌟',
    text: 'The Christmas story glows peacefully on the pedestal, its final verse complete.',
  },
};
