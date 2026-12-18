// render.js — draws every screen as HTML inside the fixed 1280x720 stage:
// title, the duel table (both hands face-up — this is an open-hand duel),
// rival introductions, and the win/loss screens. Pure function of state;
// main.js owns input and re-renders after every change.

import { SUITS, SUIT_PATHS, CARD_BY_ID, RIVALS, DIFFICULTIES } from './cards.js';
import { effectivePower } from './duel.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => n.toLocaleString('en-US');

// Fixed starfield (seeded positions, identical every render).
const STARS = Array.from({ length: 90 }, (_, i) => {
  const x = (i * 137.5 + 41) % 1280;
  const y = (i * 89.3 + 17) % 720;
  const s = 1 + ((i * 7) % 3);
  const o = 0.25 + ((i * 13) % 60) / 100;
  return `<i class="star" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;opacity:${o}"></i>`;
}).join('');

export function suitIcon(suit, size = 20) {
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><path d="${SUIT_PATHS[suit]}" fill="${SUITS[suit].color}"/></svg>`;
}

// ---- character portraits: simple original SVG busts, one per duelist ----
export function avatar(id, size = 84) {
  const faces = {
    player: { robe: '#0e7490', robeDeep: '#155e75', skin: '#f2c79b', hair: '#134e4a',
      extra: '<path d="M32 30 a20 20 0 0 1 36 0 l-4 0 a16 16 0 0 0 -28 0 Z" fill="#0f766e"/><circle cx="50" cy="14" r="5" fill="#fde68a"/><path d="M50 9 a5 5 0 1 0 4 8 a6.5 6.5 0 1 1 -4 -8Z" fill="#f59e0b"/>' },
    pippa: { robe: '#0369a1', robeDeep: '#075985', skin: '#f6cf9f', hair: '#7c2d12',
      extra: '<circle cx="50" cy="18" r="9" fill="#7c2d12"/><rect x="76" y="52" width="14" height="18" rx="3" fill="#78350f"/><rect x="79" y="56" width="8" height="10" rx="2" fill="#fde68a"/><circle cx="83" cy="61" r="9" fill="#fde68a" opacity="0.35"/>' },
    marrowind: { robe: '#9a3412', robeDeep: '#7c2d12', skin: '#e8b088', hair: '#431407',
      extra: '<path d="M26 34 q24 -22 48 0 l-4 6 q-20 -12 -40 0 Z" fill="#1c1917"/><rect x="24" y="32" width="52" height="6" rx="3" fill="#292524"/><circle cx="50" cy="22" r="5" fill="#fbbf24"/><path d="M36 62 q14 16 28 0 l-3 14 q-11 6 -22 0 Z" fill="#431407"/>' },
    regent: { robe: '#5b21b6', robeDeep: '#4c1d95', skin: '#e7e5e4', hair: '#ddd6fe',
      extra: '<path d="M32 26 l6 -14 l7 10 l5 -16 l5 16 l7 -10 l6 14 q-18 -7 -36 0Z" fill="#f59e0b"/><circle cx="50" cy="17" r="3.4" fill="#8a3ffc"/><path d="M38 44 q4 3 8 0 M54 44 q4 3 8 0" stroke="#4c1d95" stroke-width="2.4" fill="none" stroke-linecap="round"/>' },
  };
  const f = faces[id] || faces.player;
  const eyes = id === 'regent' ? '' :
    '<circle cx="42" cy="45" r="2.6" fill="#1c1917"/><circle cx="58" cy="45" r="2.6" fill="#1c1917"/>';
  const mouth = id === 'marrowind'
    ? '<path d="M44 56 q6 -3 12 0" stroke="#7c2d12" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
    : '<path d="M44 55 q6 5 12 0" stroke="#9a3412" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="av-${id}" cx="50%" cy="32%"><stop offset="0%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#f59e0b"/></radialGradient></defs>
    <circle cx="50" cy="50" r="48" fill="url(#av-${id})"/>
    <path d="M14 100 q4 -30 36 -30 q32 0 36 30 Z" fill="${f.robe}"/>
    <path d="M38 74 l12 14 l12 -14 l-4 26 l-16 0 Z" fill="${f.robeDeep}"/>
    <circle cx="50" cy="46" r="21" fill="${f.skin}"/>
    <path d="M29 44 a21 21 0 0 1 42 0 l0 -6 a21 17 0 0 0 -42 0 Z" fill="${f.hair}"/>
    ${eyes}${id === 'regent' ? '' : mouth}${f.extra}
    <circle cx="50" cy="50" r="48" fill="none" stroke="#fbbf24" stroke-width="3"/>
  </svg>`;
}

// ---- one card face. width drives all inner sizes via em (see index.html) ----
const POWER_LABEL = { damage: 'DMG', heal: 'HEAL', shield: 'SHLD', draw: 'DRAW', surge: 'NRG', drain: 'DRAIN', snare: 'DMG', ward: 'DMG' };

export function cardHtml(state, side, card, { width = 150, index = null, playable = false, dimmed = false, preview = false } = {}) {
  const def = card.def;
  const suit = SUITS[def.suit];
  let powerHtml = `<span class="card-power-num">${def.power}</span>`;
  if (preview && state.screen === 'duel') {
    const eff = effectivePower(state, side, card);
    if (eff.power !== def.power) {
      powerHtml = `<span class="card-power-num">${def.power}</span><span class="card-power-bonus">→${eff.power}</span>`;
    }
  }
  const attrs = playable
    ? `data-action="play" data-uid="${card.uid}" role="button" tabindex="0" aria-label="Play ${esc(def.name)}, cost ${def.cost}"`
    : '';
  return `<div class="card rarity-${def.rarity} ${playable ? 'playable' : ''} ${dimmed ? 'dimmed' : ''}"
      style="--cw:${width}px;--suit:${suit.color};--suit-deep:${suit.deep};--suit-soft:${suit.soft}" ${attrs}
      title="${esc(def.name)} — ${esc(def.text)}">
    <div class="card-cost" title="Energy cost">${def.cost}</div>
    ${index !== null ? `<div class="card-key">${index + 1}</div>` : ''}
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-art">${suitIcon(def.suit, Math.round(width * 0.42))}<i class="card-art-ring"></i></div>
    <div class="card-power">${powerHtml}<small>${POWER_LABEL[def.kind]}</small></div>
    <div class="card-text">${esc(def.text)}</div>
    <div class="card-suit">${suitIcon(def.suit, Math.round(width * 0.11))} ${suit.name}${def.rarity !== 'common' ? ` · ${def.rarity}` : ''}</div>
  </div>`;
}

function handHtml(state, side) {
  const d = side === 'player' ? state.player : state.foe;
  const isPlayer = side === 'player';
  const n = Math.max(1, d.hand.length);
  const maxW = isPlayer ? 150 : 112;
  const width = Math.min(maxW, Math.floor(748 / n) - 10);
  const cards = d.hand.map((card, i) => {
    const playable = isPlayer && state.screen === 'duel' && state.turn === 'player' && !state.busy && card.def.cost <= d.energy;
    const dimmed = isPlayer && state.screen === 'duel' && card.def.cost > d.energy;
    return cardHtml(state, side, card, { width, index: isPlayer ? i : null, playable, dimmed, preview: isPlayer });
  }).join('');
  return `<div class="hand hand-${side}">${cards || '<div class="hand-empty">no cards</div>'}</div>`;
}

function energyPips(d) {
  let pips = '';
  for (let i = 0; i < Math.max(d.maxEnergy, d.energy); i += 1) {
    pips += `<i class="pip ${i < d.energy ? 'on' : ''}"></i>`;
  }
  return `<span class="pips" title="Energy ${d.energy}/${d.maxEnergy}">${pips}</span>`;
}

function infoHtml(state, side) {
  const d = side === 'player' ? state.player : state.foe;
  const pct = Math.max(0, Math.round((d.hp / d.maxHp) * 100));
  const low = d.hp <= d.maxHp * 0.3;
  return `<div class="info info-${side}" id="info-${side}">
    <div class="info-side">${avatar(side === 'player' ? 'player' : d.rival.id, 68)}
      <span class="deck-count" title="Cards left in deck">🂠 ${d.deck.length} in deck</span></div>
    <div class="info-main">
      <div class="info-name">${esc(d.name)}</div>
      <div class="info-title">${esc(d.title)}</div>
      <div class="hpbar ${low ? 'low' : ''}"><i style="width:${pct}%"></i><span>♥ ${d.hp} / ${d.maxHp}</span></div>
      <div class="info-row">
        <span class="shield-badge ${d.shield ? 'on' : ''}" title="Shield absorbs damage first">🛡 ${d.shield}</span>
        ${energyPips(d)}
      </div>
    </div>
  </div>`;
}

function playedSlot(state, side) {
  const card = state.lastPlayed[side];
  const label = side === 'player' ? 'Your last card' : `${esc(state.foe.name)}'s last card`;
  if (!card) return `<div class="slot"><div class="slot-empty">—</div><div class="slot-label">${label}</div></div>`;
  return `<div class="slot">${cardHtml(state, side, card, { width: 104 })}<div class="slot-label">${label}</div></div>`;
}

function floatersHtml(state) {
  const counts = { player: 0, foe: 0 };
  return state.floaters.map((f) => {
    const n = counts[f.side]++;
    return `<div class="floater floater-${f.side} kind-${f.kind}" style="--n:${n}">${esc(f.text)}</div>`;
  }).join('');
}

function logHtml(state) {
  const rows = state.log.slice(-5).map((e) => `<div class="log-row"><span>${e.icon}</span>${esc(e.text)}</div>`).join('');
  return `<aside class="panel">
    <div class="score-box">
      <div class="score-label">SCORE</div>
      <div class="score-num">${fmt(state.score)}</div>
      <div class="score-sub">Best ${fmt(Math.max(state.best, state.score))} · ${DIFFICULTIES[state.difficulty].label}</div>
    </div>
    <div class="ladder">
      ${RIVALS.map((r, i) => `<div class="rung ${i < state.rivalIndex || state.screen === 'win' ? 'done' : i === state.rivalIndex ? 'now' : ''}">
        <span>${i < state.rivalIndex || state.screen === 'win' ? '✓' : i + 1}</span>${esc(r.name)}</div>`).join('')}
    </div>
    <div class="round-line">Round ${state.round} · Duel ${Math.min(state.rivalIndex + 1, 3)} of 3</div>
    <div class="log">${rows || '<div class="log-row">The duel begins…</div>'}</div>
    <div class="wheel" title="Suit advantage: +2 damage">
      <b>Advantage +2:</b> 🔥 Ember &gt; 🌿 Thorn &gt; 💧 Tide &gt; 🔥 · ⭐ wild
      <br><b>Resonance:</b> 2nd card of a suit in a turn gets +2.
    </div>
    <button class="end-turn" data-action="end-turn" ${state.turn !== 'player' || state.busy || state.screen !== 'duel' ? 'disabled' : ''}>
      End Turn <small>[Space]</small>
    </button>
    <div class="hints">Keys <b>1–7</b> play card · <b>Space</b> end turn · <b>M</b> ${state.muted ? 'unmute' : 'mute'}</div>
  </aside>`;
}

function bannerText(state) {
  if (state.screen !== 'duel') return '';
  if (state.turn === 'player') return '✦ Your turn — play cards, then End Turn ✦';
  return `✦ ${esc(state.foe.name)} is duelling… ✦`;
}

function duelHtml(state) {
  return `<div class="table">
    <div class="row row-foe">${infoHtml(state, 'foe')}${handHtml(state, 'foe')}</div>
    <div class="center">
      ${playedSlot(state, 'foe')}
      <div class="versus">
        <div class="vs-badge">VS</div>
        <div class="banner ${state.turn === 'player' ? 'mine' : ''}">${bannerText(state)}</div>
        <div class="center-sub">Open-hand duel — both hands face-up. Read theirs, plan yours.</div>
      </div>
      ${playedSlot(state, 'player')}
    </div>
    <div class="row row-player">${infoHtml(state, 'player')}${handHtml(state, 'player')}</div>
    ${floatersHtml(state)}
  </div>
  ${logHtml(state)}`;
}

// ---- screens ----

function titleHtml(state) {
  const fan = ['phoenix-nova', 'leviathan-maw', 'elderwood-aegis', 'comet-strike', 'eclipse-ward']
    .map((id, i) => `<div class="fan-card" style="--r:${(i - 2) * 13}deg;--x:${(i - 2) * 118}px;z-index:${i === 2 ? 3 : 2 - Math.abs(i - 2)}">
      ${cardHtml(state, 'player', { uid: -i, def: CARD_BY_ID[id] }, { width: 142 })}</div>`).join('');
  const diffs = Object.entries(DIFFICULTIES).map(([key, d]) => `
    <button class="diff ${state.difficulty === key ? 'selected' : ''}" data-action="difficulty" data-value="${key}">
      <b>${d.label}</b><span>${d.blurb}</span><small>score ×${d.scoreMult}</small>
    </button>`).join('');
  return `<div class="title-screen">
    <div class="fan">${fan}</div>
    <h1 class="game-title">EMBER <span>&amp;</span> TIDE</h1>
    <p class="tagline">An open-hand card duel beneath the paper moon — out-read three rivals, one glowing hand at a time.</p>
    <div class="howto">
      <div><b>🃏 Play cards</b> Spend ◆ energy (refills &amp; grows each round). Click a card or press 1–7.</div>
      <div><b>🔥 Beat the wheel</b> Ember &gt; Thorn &gt; Tide &gt; Ember: advantage deals +2. ⭐ Star is wild.</div>
      <div><b>✨ Resonate</b> A 2nd card of the same suit in one turn gains +2. Chain combos for score!</div>
    </div>
    <div class="diff-row">${diffs}</div>
    <button class="big-btn" data-action="start">⚔ Begin the Duel</button>
    <div class="title-foot">${state.best ? `Best score: <b>${fmt(state.best)}</b> · ` : ''}Beat all 3 rivals to take the Last Ember · M to mute</div>
  </div>`;
}

function introHtml(state, between) {
  const rival = RIVALS[state.rivalIndex];
  const foeHp = state.foe ? state.foe.maxHp : rival.hp;
  return `<div class="overlay">
    <div class="overlay-panel">
      <div class="overlay-kicker">${between ? '🏆 Duel won! +14 life restored' : `Duel ${state.rivalIndex + 1} of 3`}</div>
      ${avatar(rival.id, 132)}
      <h2>${esc(rival.name)}</h2>
      <div class="overlay-title">${esc(rival.title)} · ♥ ${foeHp} · favours ${SUITS[rival.suit].name}</div>
      <p class="taunt">“${esc(rival.taunt)}”</p>
      <button class="big-btn" data-action="begin-duel">⚔ ${between ? 'Face the next rival' : 'Begin duel'}</button>
      <div class="title-foot">Your life: ♥ ${state.player.hp} / ${state.player.maxHp} · Score: ${fmt(state.score)}</div>
    </div>
  </div>`;
}

function endHtml(state, won) {
  const s = state.stats;
  const fanIds = won ? ['phoenix-nova', 'comet-strike', 'eclipse-ward'] : ['splash', 'thorn-dart', 'spark-jab'];
  const fan = fanIds.map((id, i) => `<div class="fan-card ${won ? '' : 'fallen'}" style="--r:${(i - 1) * 16}deg;--x:${(i - 1) * 130}px">
    ${cardHtml(state, 'player', { uid: -10 - i, def: CARD_BY_ID[id] }, { width: 132 })}</div>`).join('');
  return `<div class="end-screen ${won ? 'won' : 'lost'}">
    <div class="fan fan-small">${fan}</div>
    <h1 class="end-title">${won ? '🏆 CHAMPION OF THE ASHEN COURT' : '🌑 THE TIDE TAKES YOU'}</h1>
    <p class="tagline">${won
      ? 'All three rivals bow. The Last Ember is yours, Moonlit Challenger.'
      : `${esc(state.foe ? state.foe.name : 'Your rival')} wins this duel — but the moon rises again tomorrow.`}</p>
    <div class="stats-grid">
      <div><b>${fmt(state.score)}</b><span>Final score${state.newBest ? ' · NEW BEST!' : ''}</span></div>
      <div><b>${s.duelsWon} / 3</b><span>Duels won</span></div>
      <div><b>${s.damageDealt}</b><span>Damage dealt</span></div>
      <div><b>${s.cardsPlayed}</b><span>Cards played</span></div>
      <div><b>${s.combos}</b><span>Resonance combos</span></div>
      <div><b>${fmt(state.best)}</b><span>Best score</span></div>
    </div>
    <button class="big-btn" data-action="restart">↻ Duel Again</button>
    <div class="title-foot">Press <b>R</b> to restart · ${DIFFICULTIES[state.difficulty].label} difficulty</div>
  </div>`;
}

export function render(state) {
  let body = '';
  if (state.screen === 'title') body = titleHtml(state);
  else if (state.screen === 'win') body = endHtml(state, true);
  else if (state.screen === 'loss') body = endHtml(state, false);
  else {
    body = duelHtml(state);
    if (state.screen === 'intro') body += introHtml(state, false);
    if (state.screen === 'between') body += introHtml(state, true);
  }
  const felt = ['duel', 'intro', 'between'].includes(state.screen) ? '<div class="table-felt"></div>' : '';
  return `<div class="bg">${STARS}<div class="moon"></div>${felt}</div>${body}`;
}
