# Ember & Tide — an open-hand card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/chii66550-ship-it/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/chii66550-ship-it/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete card-duel game that runs entirely in the browser: no build step, no
network requests, no external assets. Every card, portrait, sound and note of
music is generated in code (HTML/CSS/SVG + WebAudio).

![Mid-duel against Captain Marrowind: both hands face-up, life totals, shield, energy and score visible](screenshots/1-table.jpg)

## The game

Beneath the paper moon, the Ashen Court duels **open-handed**: your hand and
your rival's hand are both face-up on the table. You win by reading theirs —
saving a shield for the big card you can see coming, snaring their energy
before a 5-cost nova lands — while chaining your own combos.

Climb a ladder of three rivals, each favouring a different suit:

1. **Pippa, the Lantern-Keeper** (Tide) — heals and flows.
2. **Captain Marrowind** (Ember) — burns fast and hard.
3. **The Ashen Regent** (Star) — wild tricks and eclipse wards.

Your life carries between duels (with a +10 breather), so every point of
damage you prevent is score you keep. Three difficulties (Story / Duelist /
Nightmare) change rival life, damage, how sharply the AI plays, and your
score multiplier. Your best score persists between visits.

## How to play

- **Energy ◆** refills every turn and grows by 1 each round (3 → 6). A card's
  cost is the gold coin in its top-left corner; its big number is its power.
- **Click a glowing card** (or press **1–7**) to play it. **Space** or the
  End Turn button passes to your rival, who plays their hand in front of you.
- **Suit advantage wheel:** 🔥 Ember scorches 🌿 Thorn, Thorn drinks 💧 Tide,
  Tide douses Ember. A damaging card whose suit beats the suit your rival
  played last deals **+2** (the card preview shows the boosted number).
  ⭐ Star is wild and neither beats nor loses.
- **Resonance combos:** the second card of the same suit you play in one turn
  gains **+2** power — and bonus score. Chain three for glory.
- Shields absorb damage before life does. Snares steal next-turn energy,
  drains heal you as they hurt, surges refund energy, and draw cards dig for
  answers. Reduce each rival to 0 life before they do the same to you.
- **M** mutes the synthesized music and sound effects.

## How to run

```sh
node serve.ts          # then open http://localhost:8080
```

Any static file server pointed at `game/` works too; `game/index.html` is the
entry point. Deterministic screenshot scenes live at `?shot=title`,
`?shot=play`, `?shot=win` and `?shot=loss`, and `?seed=<n>` replays a shuffle.

## Layout

- `game/index.html` — page shell and all styling
- `game/src/cards.js` — suits, the 20-card pool, decks, rivals, difficulties
- `game/src/state.js` — seeded RNG, deck building, game state, best score
- `game/src/duel.js` — rules: advantage, resonance, damage/shield/heal, turns
- `game/src/ai.js` — the rival's card valuation (lethal, healing, shielding…)
- `game/src/render.js` — every screen: title, table, intros, win/loss
- `game/src/audio.js` — WebAudio sound effects and the music-box loop
- `game/src/shots.js` — seeded screenshot scenes
- `game/src/main.js` — boot, input, rival-turn pacing
- `main.ts` — packages `game/` + `screenshots/` and writes `dossier.json`
- `serve.ts` — tiny local static server

## License

MIT — see [LICENSE](LICENSE).
