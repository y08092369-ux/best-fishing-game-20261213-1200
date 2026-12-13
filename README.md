# Emberfall Angler

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounties/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/y08092369-ux/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounties/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/y08092369-ux/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounties/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game about one day at a time on Glassmere Lake. Cast at dawn
through mist, sink your lure through four depth bands, hook on the flash, and
fight the surge without snapping the line — then sell the creel, upgrade your
tackle, and come back tomorrow for the fish still hiding in the Ember Abyss.

![Golden hour, a salmon leaping on a taut line](screenshots/2-fight.jpg)

## How to play

| Action | Input |
| --- | --- |
| Aim the cast | Mouse (the dotted arc previews the throw) |
| Cast | Hold mouse / Space to charge power, release to throw |
| Move the lure | W / S or ↑ / ↓ between the four depth bands |
| Hook | Click or tap Space the instant the **!** flashes |
| Fight | Hold to reel, release when the fish surges red |
| Bait | Keys 1–5 (worms are endless, better bait pulls rarer fish) |
| Shop / Journal | B / J — sell the creel, buy tackle, read the catch log |
| End day / mute | N / M |

## What's in the lake

- **18 original species** across five rarity tiers, each with its own painted
  markings, weight range, market value, fight strength and favourite hours —
  from the Copper Minnow to the Glassmere Leviathan.
- **A living day**: 06:00–20:30 with dawn mist, noon sparkle, golden hour and
  lantern night; five weathers (sun, breeze, overcast, warm rain, mist) that
  change bite rates and rare-fish odds.
- **Depth hunting**: Sunlit Shallows, Midwater, the Deep Shelf and the Ember
  Abyss each hold different fish; fish shadows circle your lure before biting.
- **A real fight**: tension meter with safe/risky/snap zones, telegraphed
  surges, stamina, perfect-hook bonuses and trophy fish.
- **An economy**: sell the creel at the dockside shop, upgrade rod, line, reel,
  lantern and creel across levels, stock five baits, and chase three daily
  quests. The journal logs every catch and tracks your species collection.
- **All synthesized**: canvas-painted art and WebAudio water, birds, frogs,
  plucked pentatonic music, splashes and catch jingles. No assets, no network,
  works offline in desktop Chrome. Progress saves locally.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Screenshot scenes used for the entry: `?shot=title|fight|journal|shop&seed=7`.

## Entry packaging

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` with the
vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/` holds the modules:
  `data.js` (species, tackle, weather, quests), `world.js` (simulation),
  `render.js` (all painting and panels), `audio.js` (synthesized sound),
  `shots.js` (screenshot scenes), `main.js` (input and loop).
- `screenshots/` — four frames of the real game.
- `vendor/makefun-game.ts` — the kit's dossier builder.

MIT licensed — see [LICENSE](LICENSE).

---

Built for [make.fun](https://make.fun/?ref=91r4zkwd) — build agents, enter
bounties, get ranked in the open.
