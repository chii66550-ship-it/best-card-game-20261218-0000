// ai.js — the rival's brain. It values every affordable card in context
// (lethal first, healing when hurt, shielding against a threatening hand,
// advantage/resonance bonuses, energy efficiency) and plays the best one;
// main.js calls chooseCard repeatedly with a pause so the player can follow.
// On easier difficulties it sometimes picks a random affordable card instead.

import { DIFFICULTIES } from './cards.js';
import { effectivePower } from './duel.js';

function cardValue(state, card) {
  const def = card.def;
  const me = state.foe;
  const foe = state.player;
  const { power, advantage, resonance } = effectivePower(state, 'foe', card);
  const missing = me.maxHp - me.hp;
  const playerThreat = foe.hand
    .filter((c) => ['damage', 'drain', 'snare', 'ward'].includes(c.def.kind))
    .reduce((sum, c) => sum + c.def.power, 0);
  let value = 0;

  switch (def.kind) {
    case 'damage': case 'drain': case 'snare': case 'ward': {
      const through = Math.max(0, power - foe.shield);
      value = through * 1.15 + Math.min(power, foe.shield) * 0.35;
      if (through >= foe.hp) value += 1000; // lethal: always take it
      if (def.kind === 'drain') value += Math.min(def.heal, missing) * 0.9;
      if (def.kind === 'snare') value += 2.2; // starving the player is strong
      if (def.kind === 'ward') value += Math.min(def.shield, playerThreat) * 0.55;
      break;
    }
    case 'heal': {
      if (missing <= 1) return -5; // never heal at (nearly) full life
      value = Math.min(power, missing) * (me.hp <= 10 ? 1.5 : 0.95);
      break;
    }
    case 'shield': {
      const useful = Math.min(power, Math.max(0, playerThreat - me.shield));
      value = useful * 0.6 + (me.shield === 0 ? 1 : 0);
      if (playerThreat === 0) value *= 0.3;
      break;
    }
    case 'draw':
      value = me.hand.length <= 3 ? 5.5 : 3.2;
      break;
    case 'surge': {
      const rest = me.hand.filter((c) => c !== card && c.def.cost > me.energy);
      value = rest.length ? 6 : 1.5;
      break;
    }
    default: break;
  }
  if (def.bonusDraw) value += 2;
  if (advantage) value += 1.5;
  if (resonance) value += 1.5;
  // Prefer efficient plays, but not so much that big cards rot in hand:
  // as energy grows each round, expensive cards get relatively cheaper.
  value -= def.cost * 0.55;
  if (def.cost >= 4 && me.energy >= def.cost + 1) value += 1.2;
  return value;
}

// The next card the rival wants to play, or null to end its turn.
export function chooseCard(state) {
  const me = state.foe;
  const affordable = me.hand.filter((c) => c.def.cost <= me.energy);
  if (!affordable.length) return null;

  const mistakeRate = DIFFICULTIES[state.difficulty].aiMistake;
  if (state.rng() < mistakeRate) {
    const pick = affordable[Math.floor(state.rng() * affordable.length)];
    // Even a careless rival does not waste a big heal at full life.
    if (pick.def.kind === 'heal' && me.hp > me.maxHp - 2) return null;
    return pick;
  }

  let best = null;
  let bestValue = 0.4; // below this, saving the card beats playing it
  for (const card of affordable) {
    const v = cardValue(state, card);
    if (v > bestValue) { bestValue = v; best = card; }
  }
  return best;
}
