// state.js — game state: seeded RNG, deck building, duelist creation, the
// top-level state object, and the persistent best score.

import { CARD_BY_ID, PLAYER_DECK, RIVALS, DIFFICULTIES } from './cards.js';

// Small deterministic RNG (mulberry32) so ?shot= scenes render identically
// every time and a ?seed= game can be replayed.
export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uidCounter = 1;
export function buildDeck(recipe, rng) {
  const deck = [];
  for (const [id, copies] of recipe) {
    for (let i = 0; i < copies; i += 1) deck.push({ uid: uidCounter++, def: CARD_BY_ID[id] });
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeDuelist(name, title, hp, recipe, rng) {
  return {
    name, title, hp, maxHp: hp, shield: 0,
    energy: 0, maxEnergy: 3, energyPenalty: 0,
    hand: [], deck: buildDeck(recipe, rng), discard: [],
    lastSuit: null, suitsThisTurn: {},
  };
}

export const HAND_LIMIT = 7;
export const OPENING_HAND = 5;

export function drawCards(duelist, count, rng) {
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (duelist.hand.length >= HAND_LIMIT) break;
    if (duelist.deck.length === 0) {
      if (duelist.discard.length === 0) break;
      duelist.deck = duelist.discard.splice(0);
      for (let k = duelist.deck.length - 1; k > 0; k -= 1) {
        const j = Math.floor(rng() * (k + 1));
        [duelist.deck[k], duelist.deck[j]] = [duelist.deck[j], duelist.deck[k]];
      }
    }
    duelist.hand.push(duelist.deck.pop());
    drawn += 1;
  }
  return drawn;
}

const BEST_KEY = 'ember-and-tide-best-score';
export function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
export function saveBest(score) {
  try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* private mode */ }
}

export function createGame({ difficulty = 'duelist', seed = (Math.random() * 1e9) | 0 } = {}) {
  const rng = makeRng(seed);
  const state = {
    screen: 'title', // title | intro | duel | between | win | loss
    difficulty, rng, seed,
    score: 0, best: loadBest(), newBest: false,
    rivalIndex: 0, round: 1, turn: 'player', busy: false,
    player: makeDuelist('You', 'the Moonlit Challenger', 34, PLAYER_DECK, rng),
    foe: null,
    log: [], floaters: [], banner: '',
    lastPlayed: { player: null, foe: null },
    stats: { damageDealt: 0, cardsPlayed: 0, combos: 0, bestCombo: 0, duelsWon: 0 },
    muted: false,
  };
  return state;
}

// Set up (or reset) the current rival for a fresh duel. The player's life
// carries between duels with a breather heal; shield and hands reset.
export function startDuel(state, { healPlayer = 0 } = {}) {
  const rival = RIVALS[state.rivalIndex];
  const diff = DIFFICULTIES[state.difficulty];
  const foeHp = Math.max(10, rival.hp + diff.foeHp);
  state.foe = makeDuelist(rival.name, rival.title, foeHp, rival.deck, state.rng);
  state.foe.rival = rival;

  const p = state.player;
  p.hp = Math.min(p.maxHp, p.hp + healPlayer);
  p.shield = 0; p.hand = []; p.discard = [];
  p.deck = buildDeck(PLAYER_DECK, state.rng);
  p.lastSuit = null; p.suitsThisTurn = {}; p.energyPenalty = 0;

  state.round = 1;
  state.turn = 'player';
  state.busy = false;
  state.lastPlayed = { player: null, foe: null };
  state.log = [];
  drawCards(p, OPENING_HAND, state.rng);
  drawCards(state.foe, OPENING_HAND, state.rng);
  beginTurn(state, 'player', { opening: true });
}

// Refill energy (max grows by 1 each round, capped at 6), draw a card
// (not on the very first turn), and clear per-turn combo tracking.
export function beginTurn(state, side, { opening = false } = {}) {
  const d = side === 'player' ? state.player : state.foe;
  d.maxEnergy = Math.min(6, 2 + state.round);
  d.energy = Math.max(1, d.maxEnergy - d.energyPenalty);
  d.energyPenalty = 0;
  d.suitsThisTurn = {};
  if (!opening) drawCards(d, 1, state.rng);
  state.turn = side;
}

export function pushLog(state, icon, text) {
  state.log.push({ icon, text });
  if (state.log.length > 30) state.log.splice(0, state.log.length - 30);
}

let floaterId = 1;
export function pushFloater(state, side, text, kind) {
  state.floaters.push({ id: floaterId++, side, text, kind });
}
