// duel.js — the rules: playing a card, suit advantage, resonance combos,
// damage/shield/heal resolution, turn flow, and win/loss detection.
// Everything here mutates state and reports what happened via log + floaters;
// render.js draws the result and main.js paces the rival's turn.

import { SUITS, DIFFICULTIES, RIVALS } from './cards.js';
import { beginTurn, drawCards, pushLog, pushFloater, saveBest } from './state.js';

export const other = (side) => (side === 'player' ? 'foe' : 'player');
export const duelist = (state, side) => (side === 'player' ? state.player : state.foe);

// How strong a card is right now, after combo/advantage bonuses. Used by the
// UI (preview) and the AI (valuation) so both agree with resolution.
export function effectivePower(state, side, card) {
  const def = card.def;
  const me = duelist(state, side);
  const foe = duelist(state, other(side));
  let power = def.power;
  let advantage = false;
  let resonance = 0;
  const damaging = ['damage', 'drain', 'snare', 'ward'].includes(def.kind);
  if (damaging && foe.lastSuit && SUITS[def.suit].beats === foe.lastSuit) {
    power += 2; advantage = true;
  }
  const sameSuit = me.suitsThisTurn[def.suit] || 0;
  if (sameSuit >= 1 && ['damage', 'drain', 'snare', 'ward', 'heal', 'shield'].includes(def.kind)) {
    resonance = 2; power += resonance;
  }
  if (side === 'foe' && damaging) power += DIFFICULTIES[state.difficulty].foeDamage;
  return { power, advantage, resonance };
}

function dealDamage(state, targetSide, amount, sourceName) {
  const target = duelist(state, targetSide);
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  if (blocked > 0) pushFloater(state, targetSide, `🛡 −${blocked}`, 'shield');
  if (through > 0) pushFloater(state, targetSide, `−${through}`, 'damage');
  if (targetSide === 'foe') {
    state.stats.damageDealt += through;
    state.score += through * 10;
  }
  return { blocked, through };
}

function heal(state, side, amount) {
  const d = duelist(state, side);
  const healed = Math.min(amount, d.maxHp - d.hp);
  d.hp += healed;
  if (healed > 0) pushFloater(state, side, `+${healed}`, 'heal');
  return healed;
}

// Play `card` from `side`'s hand. Returns false if it cannot be played.
// Caller checks state.screen afterwards for win/loss/between transitions.
export function playCard(state, side, card) {
  const me = duelist(state, side);
  const foe = duelist(state, other(side));
  const def = card.def;
  const idx = me.hand.indexOf(card);
  if (idx === -1 || def.cost > me.energy || state.screen !== 'duel') return false;

  me.hand.splice(idx, 1);
  me.energy -= def.cost;
  me.discard.push(card);
  state.lastPlayed[side] = card;

  const { power, advantage, resonance } = effectivePower(state, side, card);
  const comboCount = (me.suitsThisTurn[def.suit] || 0) + 1;
  me.suitsThisTurn[def.suit] = comboCount;
  me.lastSuit = def.suit;

  const who = side === 'player' ? 'You play' : `${me.name} plays`;
  let detail = '';
  const suitIcon = { ember: '🔥', tide: '💧', thorn: '🌿', star: '⭐' }[def.suit];

  switch (def.kind) {
    case 'damage': case 'drain': case 'snare': case 'ward': {
      const { blocked, through } = dealDamage(state, other(side), power, def.name);
      detail = `${power} damage${blocked ? ` (${blocked} blocked)` : ''}`;
      if (def.kind === 'drain') detail += `, heal ${heal(state, side, def.heal)}`;
      if (def.kind === 'snare') { foe.energyPenalty += 1; detail += ', rival −1 energy'; }
      if (def.kind === 'ward') { me.shield += def.shield; pushFloater(state, side, `🛡 +${def.shield}`, 'shield'); detail += `, +${def.shield} shield`; }
      break;
    }
    case 'heal': {
      detail = `restore ${heal(state, side, power)} life`;
      break;
    }
    case 'shield': {
      me.shield += power;
      pushFloater(state, side, `🛡 +${power}`, 'shield');
      detail = `+${power} shield`;
      break;
    }
    case 'draw': {
      const n = drawCards(me, def.power, state.rng);
      detail = `draw ${n} card${n === 1 ? '' : 's'}`;
      break;
    }
    case 'surge': {
      me.energy += def.power;
      pushFloater(state, side, `◆ +${def.power}`, 'energy');
      detail = `+${def.power} energy`;
      break;
    }
    default: break;
  }
  if (def.bonusDraw) {
    const n = drawCards(me, def.bonusDraw, state.rng);
    if (n) detail += `, draw ${n}`;
  }

  if (side === 'player') state.stats.cardsPlayed += 1;
  if (resonance) {
    pushFloater(state, side, 'RESONANCE +2', 'combo');
    if (side === 'player') {
      state.stats.combos += 1;
      state.stats.bestCombo = Math.max(state.stats.bestCombo, comboCount);
      state.score += 40;
    }
  }
  if (advantage) {
    pushFloater(state, other(side), 'ADVANTAGE +2', 'combo');
    if (side === 'player') state.score += 30;
  }
  pushLog(state, suitIcon, `${who} ${def.name} — ${detail}.`);

  checkDuelEnd(state);
  return true;
}

function finishRun(state, screen) {
  state.screen = screen;
  state.busy = false;
  const mult = DIFFICULTIES[state.difficulty].scoreMult;
  state.score = Math.round(state.score * mult);
  if (state.score > state.best) {
    state.best = state.score;
    state.newBest = true;
    saveBest(state.best);
  }
}

export function checkDuelEnd(state) {
  if (state.screen !== 'duel') return;
  if (state.foe.hp <= 0) {
    state.stats.duelsWon += 1;
    const bonus = 500 + state.player.hp * 15 + state.rivalIndex * 250;
    state.score += bonus;
    pushLog(state, '🏆', `${state.foe.name} is defeated! +${bonus} bonus.`);
    if (state.rivalIndex >= RIVALS.length - 1) {
      finishRun(state, 'win');
    } else {
      state.screen = 'between';
      state.busy = false;
    }
  } else if (state.player.hp <= 0) {
    pushLog(state, '🌑', 'Your light goes out…');
    finishRun(state, 'loss');
  }
}

// Player pressed End Turn: hand over to the rival. main.js then steps the AI.
export function endPlayerTurn(state) {
  if (state.screen !== 'duel' || state.turn !== 'player' || state.busy) return false;
  pushLog(state, '⏭', 'You end your turn.');
  beginTurn(state, 'foe');
  state.busy = true;
  return true;
}

// Rival finished: advance the round and give the turn back.
export function endFoeTurn(state) {
  if (state.screen !== 'duel') return;
  state.round += 1;
  beginTurn(state, 'player');
  state.busy = false;
  pushLog(state, '🌙', `— Round ${state.round}: your turn —`);
}
