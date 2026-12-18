// main.js — boot, stage scaling, input (mouse + keyboard), pacing the
// rival's turn, sound triggers, and screen transitions.

import { createGame, startDuel, pushLog } from './state.js';
import { playCard, endPlayerTurn, endFoeTurn } from './duel.js';
import { chooseCard } from './ai.js';
import { render } from './render.js';
import { shotState } from './shots.js';
import { initAudio, setMuted, sfx } from './audio.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state;
let aiToken = 0;
let floaterGen = 0;

if (shot) {
  document.body.classList.add('shot');
  state = shotState(shot);
} else {
  const seed = Number(params.get('seed')) || undefined;
  state = createGame({ difficulty: 'duelist', seed });
}

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function draw() {
  stage.innerHTML = render(state);
  const status = document.getElementById('status');
  if (status && state.foe) {
    status.textContent = `${state.screen}. You ${state.player.hp} life, ${state.foe.name} ${state.foe.hp} life. Score ${state.score}.`;
  }
}

function scheduleFloaterClear() {
  const gen = ++floaterGen;
  setTimeout(() => {
    if (gen === floaterGen && state.floaters.length) { state.floaters = []; draw(); }
  }, 1500);
}

function cardSfx(card) {
  sfx.playCard();
  const kind = card.def.kind;
  if (['damage', 'drain', 'snare', 'ward'].includes(kind)) sfx.hit(card.def.power >= 10);
  else if (kind === 'heal') sfx.heal();
  else if (kind === 'shield') sfx.shield();
  else if (kind === 'draw' || kind === 'surge') sfx.draw();
  if (state.floaters.some((f) => f.kind === 'combo')) sfx.combo();
}

// After a card resolves the screen may have flipped to between/win/loss.
function afterPlay() {
  scheduleFloaterClear();
  if (state.screen === 'between') {
    state.rivalIndex += 1;
    startDuel(state, { healPlayer: 14 });
    state.screen = 'between';
    pushLog(state, '🏆', 'Duel won! The next rival approaches…');
    sfx.win();
  } else if (state.screen === 'win') sfx.win();
  else if (state.screen === 'loss') sfx.loss();
  draw();
}

function playerPlay(uid) {
  if (state.screen !== 'duel' || state.turn !== 'player' || state.busy) return;
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.def.cost > state.player.energy) { sfx.denied(); return; }
  initAudio();
  if (playCard(state, 'player', card)) { cardSfx(card); afterPlay(); }
}

function rivalStep(token) {
  if (token !== aiToken || state.screen !== 'duel' || state.turn !== 'foe') return;
  const card = chooseCard(state);
  if (!card) {
    endFoeTurn(state);
    sfx.turn();
    draw();
    return;
  }
  playCard(state, 'foe', card);
  cardSfx(card);
  afterPlay();
  if (state.screen === 'duel' && state.turn === 'foe') {
    setTimeout(() => rivalStep(token), 950);
  }
}

function playerEndTurn() {
  initAudio();
  if (!endPlayerTurn(state)) return;
  sfx.turn();
  draw();
  const token = ++aiToken;
  setTimeout(() => rivalStep(token), 850);
}

function newRun() {
  aiToken += 1;
  const difficulty = state.difficulty;
  const muted = state.muted;
  state = createGame({ difficulty });
  state.muted = muted;
  startDuel(state);
  state.screen = 'intro';
  draw();
}

const actions = {
  difficulty(el) { state.difficulty = el.dataset.value; initAudio(); sfx.draw(); draw(); },
  start() { initAudio(); sfx.turn(); newRun(); },
  'begin-duel'() {
    initAudio(); sfx.turn();
    state.screen = 'duel';
    pushLog(state, '⚔', `Duel ${state.rivalIndex + 1}: you vs ${state.foe.name}. Your move!`);
    draw();
  },
  play(el) { playerPlay(Number(el.dataset.uid)); },
  'end-turn'() { playerEndTurn(); },
  restart() { initAudio(); newRun(); },
};

stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el);
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
    draw();
    return;
  }
  if (state.screen === 'title') {
    const diffs = ['story', 'duelist', 'nightmare'];
    if (['1', '2', '3'].includes(key)) { state.difficulty = diffs[Number(key) - 1]; draw(); }
    else if (key === 'enter' || key === ' ') { event.preventDefault(); actions.start(); }
    return;
  }
  if (state.screen === 'intro' || state.screen === 'between') {
    if (key === 'enter' || key === ' ') { event.preventDefault(); actions['begin-duel'](); }
    return;
  }
  if (state.screen === 'win' || state.screen === 'loss') {
    if (key === 'r' || key === 'enter') actions.restart();
    return;
  }
  if (state.screen === 'duel') {
    if (key === ' ' || key === 'enter') { event.preventDefault(); playerEndTurn(); return; }
    const n = Number(key);
    if (n >= 1 && n <= 7) {
      const card = state.player.hand[n - 1];
      if (card) playerPlay(card.uid);
    }
  }
});

draw();
