// shots.js — deterministic screenshot scenes (?shot=title|play|win|loss).
// Each builds a real game state with a fixed seed and a hand-picked mid-duel
// position, so screenshots always show the same readable table.

import { CARD_BY_ID } from './cards.js';
import { createGame, startDuel, pushLog } from './state.js';

let shotUid = 9000;
const mk = (id) => ({ uid: shotUid++, def: CARD_BY_ID[id] });
const hand = (...ids) => ids.map(mk);

function playScene() {
  const state = createGame({ difficulty: 'duelist', seed: 20261218 });
  state.rivalIndex = 1; // Captain Marrowind, the ember rival
  startDuel(state);
  state.screen = 'duel';
  state.round = 4;
  state.turn = 'player';
  state.score = 1240;
  state.best = 2480;

  state.player.hp = 23; state.player.shield = 5;
  state.player.energy = 4; state.player.maxEnergy = 5;
  state.player.hand = hand('cinder-bomb', 'flame-lash', 'healing-rain', 'bramble-guard', 'comet-strike');
  state.player.deck = state.player.deck.slice(0, 13);

  state.foe.hp = 19; state.foe.shield = 3;
  state.foe.energy = 0; state.foe.maxEnergy = 5;
  state.foe.hand = hand('tidal-slam', 'splash', 'vine-snare', 'starlight-mend', 'cinder-bomb');
  state.foe.deck = state.foe.deck.slice(0, 11);
  state.foe.lastSuit = 'thorn';

  state.lastPlayed.foe = mk('vine-snare');
  state.lastPlayed.player = mk('thorn-dart');
  state.stats = { damageDealt: 31, cardsPlayed: 9, combos: 2, bestCombo: 2, duelsWon: 1 };

  pushLog(state, '🌿', 'You play Thorn Dart — 4 damage.');
  pushLog(state, '🌿', 'Captain Marrowind plays Vine Snare — 5 damage, rival −1 energy.');
  pushLog(state, '🌙', '— Round 4: your turn —');
  pushLog(state, '🔥', 'Ember scorches Thorn — your Ember cards strike for +2!');
  return state;
}

function endScene(won) {
  const state = createGame({ difficulty: 'duelist', seed: 777 });
  state.rivalIndex = won ? 2 : 1;
  startDuel(state);
  state.screen = won ? 'win' : 'loss';
  state.score = won ? 4850 : 1620;
  state.best = won ? 4850 : 2480;
  state.newBest = won;
  state.stats = won
    ? { damageDealt: 96, cardsPlayed: 34, combos: 7, bestCombo: 3, duelsWon: 3 }
    : { damageDealt: 41, cardsPlayed: 17, combos: 3, bestCombo: 2, duelsWon: 1 };
  return state;
}

export function shotState(name) {
  if (name === 'play') return playScene();
  if (name === 'win') return endScene(true);
  if (name === 'loss') return endScene(false);
  const state = createGame({ difficulty: 'duelist', seed: 42 });
  state.best = 2480;
  state.screen = 'title';
  return state;
}
