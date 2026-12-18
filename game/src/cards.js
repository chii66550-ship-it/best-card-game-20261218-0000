// cards.js — the card pool of Ember & Tide: four suits, their colours and icons,
// and every card definition. A card definition is pure data; duel.js resolves effects.
//
// Suits form an advantage wheel: Ember scorches Thorn, Thorn drinks Tide,
// Tide douses Ember. Star is wild and neither beats nor loses to anything.

export const SUITS = {
  ember: { name: 'Ember', color: '#e8490f', deep: '#8f2403', soft: '#ffe3d3', beats: 'thorn' },
  tide:  { name: 'Tide',  color: '#0f7fd6', deep: '#064a80', soft: '#d8efff', beats: 'ember' },
  thorn: { name: 'Thorn', color: '#2e9e4f', deep: '#14532a', soft: '#dcf5e2', beats: 'tide' },
  star:  { name: 'Star',  color: '#8a3ffc', deep: '#4c1d95', soft: '#eee2ff', beats: null },
};

// Hand-drawn suit glyphs (inline SVG paths, viewBox 0 0 48 48).
export const SUIT_PATHS = {
  ember: 'M24 3 C27 12 38 16 38 29 a14 14 0 1 1 -28 0 C10 20 15 15 18 9 c1 5 3 7 5 8 C22 11 23 6 24 3 Z',
  tide:  'M24 3 C24 3 9 22 9 31 a15 15 0 0 0 30 0 C39 22 24 3 24 3 Z M17 32 a7 7 0 0 0 6 7 c-4 0 -7 -3 -6 -7 Z',
  thorn: 'M40 6 C24 8 10 18 8 38 c-0.4 4 1 6 3 5 C12 34 16 27 22 22 C16 30 12 38 12 43 c14 2 28 -10 28 -28 0 -4 0 -7 0 -9 Z',
  star:  'M24 2 L29.5 17.5 L46 18.5 L33 28.5 L37.5 44.5 L24 35.5 L10.5 44.5 L15 28.5 L2 18.5 L18.5 17.5 Z',
};

// kind: damage | heal | shield | draw | surge | drain | snare | ward (damage+shield)
// power: the big readable number on the card (damage dealt, life restored, shield gained…)
export const CARDS = [
  // ---- Ember: raw firepower ----
  { id: 'spark-jab',    name: 'Spark Jab',    suit: 'ember', cost: 1, power: 4,  kind: 'damage', rarity: 'common',
    text: 'Deal 4 damage.' },
  { id: 'flame-lash',   name: 'Flame Lash',   suit: 'ember', cost: 2, power: 7,  kind: 'damage', rarity: 'common',
    text: 'Deal 7 damage.' },
  { id: 'cinder-bomb',  name: 'Cinder Bomb',  suit: 'ember', cost: 3, power: 10, kind: 'damage', rarity: 'rare',
    text: 'Deal 10 damage.' },
  { id: 'phoenix-nova', name: 'Phoenix Nova', suit: 'ember', cost: 5, power: 16, kind: 'damage', rarity: 'epic',
    text: 'Deal 16 damage. The sky catches fire.' },
  { id: 'kindled-heart', name: 'Kindled Heart', suit: 'ember', cost: 0, power: 2, kind: 'surge', rarity: 'rare',
    text: 'Gain 2 energy this turn.' },

  // ---- Tide: healing and flow ----
  { id: 'splash',        name: 'Splash',        suit: 'tide', cost: 1, power: 3,  kind: 'damage', rarity: 'common',
    text: 'Deal 3 damage. Draw a card.', bonusDraw: 1 },
  { id: 'healing-rain',  name: 'Healing Rain',  suit: 'tide', cost: 2, power: 7,  kind: 'heal', rarity: 'common',
    text: 'Restore 7 life.' },
  { id: 'tidal-slam',    name: 'Tidal Slam',    suit: 'tide', cost: 3, power: 9,  kind: 'damage', rarity: 'rare',
    text: 'Deal 9 damage.' },
  { id: 'leviathan-maw', name: "Leviathan's Maw", suit: 'tide', cost: 5, power: 14, kind: 'drain', rarity: 'epic',
    text: 'Deal 14 damage. Restore 5 life.', heal: 5 },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide', cost: 2, power: 5,  kind: 'drain', rarity: 'rare',
    text: 'Deal 5 damage. Restore 3 life.', heal: 3 },

  // ---- Thorn: shields and snares ----
  { id: 'thorn-dart',    name: 'Thorn Dart',    suit: 'thorn', cost: 1, power: 4,  kind: 'damage', rarity: 'common',
    text: 'Deal 4 damage.' },
  { id: 'bramble-guard', name: 'Bramble Guard', suit: 'thorn', cost: 1, power: 6,  kind: 'shield', rarity: 'common',
    text: 'Gain 6 shield.' },
  { id: 'vine-snare',    name: 'Vine Snare',    suit: 'thorn', cost: 2, power: 5,  kind: 'snare', rarity: 'rare',
    text: 'Deal 5 damage. Rival loses 1 energy next turn.' },
  { id: 'elderwood-aegis', name: 'Elderwood Aegis', suit: 'thorn', cost: 3, power: 12, kind: 'shield', rarity: 'rare',
    text: 'Gain 12 shield.' },
  { id: 'briar-counter', name: 'Briar Counter', suit: 'thorn', cost: 2, power: 4,  kind: 'ward', rarity: 'rare',
    text: 'Deal 4 damage. Gain 5 shield.', shield: 5 },

  // ---- Star: wild tricks ----
  { id: 'fortunes-draw', name: "Fortune's Draw", suit: 'star', cost: 1, power: 2, kind: 'draw', rarity: 'common',
    text: 'Draw 2 cards.' },
  { id: 'starlight-mend', name: 'Starlight Mend', suit: 'star', cost: 2, power: 6, kind: 'heal', rarity: 'rare',
    text: 'Restore 6 life. Draw a card.', bonusDraw: 1 },
  { id: 'comet-strike',  name: 'Comet Strike',  suit: 'star', cost: 4, power: 13, kind: 'damage', rarity: 'epic',
    text: 'Deal 13 damage.' },
  { id: 'eclipse-ward',  name: 'Eclipse Ward',  suit: 'star', cost: 4, power: 8,  kind: 'ward', rarity: 'epic',
    text: 'Deal 8 damage. Gain 8 shield.', shield: 8 },
  { id: 'moonlit-pact',  name: 'Moonlit Pact',  suit: 'star', cost: 3, power: 8,  kind: 'heal', rarity: 'rare',
    text: 'Restore 8 life.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// Deck recipes: [cardId, copies]. The player deck is balanced; each rival leans
// into a suit so the advantage wheel matters more every rung of the ladder.
export const PLAYER_DECK = [
  ['spark-jab', 2], ['flame-lash', 2], ['cinder-bomb', 1], ['phoenix-nova', 1], ['kindled-heart', 1],
  ['splash', 2], ['healing-rain', 2], ['tidal-slam', 1], ['undertow', 1],
  ['thorn-dart', 2], ['bramble-guard', 2], ['vine-snare', 1], ['elderwood-aegis', 1], ['briar-counter', 1],
  ['fortunes-draw', 1], ['starlight-mend', 1], ['comet-strike', 1], ['moonlit-pact', 1], ['eclipse-ward', 1],
];

export const RIVALS = [
  {
    id: 'pippa', name: 'Pippa', title: 'the Lantern-Keeper', hp: 22, suit: 'tide',
    taunt: 'Mind the puddles, dear. The tide always comes back.',
    deck: [
      ['splash', 3], ['healing-rain', 2], ['tidal-slam', 2], ['undertow', 1],
      ['spark-jab', 2], ['flame-lash', 1], ['thorn-dart', 2], ['bramble-guard', 2],
      ['fortunes-draw', 1], ['starlight-mend', 1], ['vine-snare', 1],
    ],
  },
  {
    id: 'marrowind', name: 'Captain Marrowind', title: 'Scourge of the Ashen Coast', hp: 27, suit: 'ember',
    taunt: 'I have burned better duelists than you for kindling.',
    deck: [
      ['spark-jab', 2], ['flame-lash', 3], ['cinder-bomb', 2], ['phoenix-nova', 1], ['kindled-heart', 1],
      ['splash', 1], ['healing-rain', 1], ['tidal-slam', 1],
      ['thorn-dart', 1], ['bramble-guard', 1], ['briar-counter', 1],
      ['comet-strike', 1], ['fortunes-draw', 1], ['moonlit-pact', 1],
    ],
  },
  {
    id: 'regent', name: 'The Ashen Regent', title: 'Keeper of the Last Ember', hp: 32, suit: 'star',
    taunt: 'Every card you hold, I have already read in the stars.',
    deck: [
      ['flame-lash', 2], ['cinder-bomb', 2], ['phoenix-nova', 1], ['kindled-heart', 1],
      ['tidal-slam', 1], ['leviathan-maw', 1], ['undertow', 1], ['healing-rain', 1],
      ['elderwood-aegis', 1], ['vine-snare', 1], ['briar-counter', 1],
      ['comet-strike', 2], ['eclipse-ward', 1], ['starlight-mend', 1], ['moonlit-pact', 1], ['fortunes-draw', 1],
    ],
  },
];

export const DIFFICULTIES = {
  story:     { label: 'Story',     foeHp: -6, foeDamage: 0, aiMistake: 0.45, scoreMult: 1,
               blurb: 'Gentle rivals, room to learn the wheel.' },
  duelist:   { label: 'Duelist',   foeHp: 0,  foeDamage: 0, aiMistake: 0.12, scoreMult: 1.25,
               blurb: 'The duel as the Court intended it.' },
  nightmare: { label: 'Nightmare', foeHp: 6,  foeDamage: 1, aiMistake: 0,    scoreMult: 1.6,
               blurb: 'Rivals hit harder and never misplay.' },
};
