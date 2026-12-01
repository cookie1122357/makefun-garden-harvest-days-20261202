# Harvest Days — a gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/cookie1122357/makefun-garden-harvest-days-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/cookie1122357/makefun-garden-harvest-days-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Harvest Days** is a complete 2D gardening game that runs offline in a desktop browser from static files. Sow, water, harvest and sell — and mind the seasons, because what grows in summer freezes out in winter.

## The game

You tend a 4×3 patch of beds under a four-season calendar. Pick a seed from the pouch, click an empty bed to sow it, take up the watering can and keep the soil wet — crops only grow while they are watered. Each crop passes through its own visible stages (seed, sprout, bush, flowering) and turns golden when ripe; click it to drop it in the basket, then sell the whole basket for coins and buy more seeds.

- **Three crops, three schedules** — Carrot is quick and cheap, Tomato is mid-priced, Pumpkin is slow but pays the most.
- **Seasons matter** — the calendar strip always shows the current season: summer grows fastest, autumn is slow, winter is slowest, and Tomato and Pumpkin cannot be sown at all once winter comes. A season turns every 30 seconds, or early after every 5 harvests.
- **Water is the real resource** — a watered bed dries out in about 9 seconds, so you keep circling the beds with the can.
- **Inventory and coins** — the basket panel shows every harvested crop, the sell button pays out at once, and the coin purse in the top bar tracks your wealth.

## Controls

| Input | Action |
| --- | --- |
| Click a seed card (or 1–3) | Pick a seed |
| Click the watering can card (or C) | Take up / put down the can |
| Click an empty bed | Sow the picked seed |
| Click a planted bed with the can | Water it |
| Click a golden ripe crop | Harvest it into the basket |
| Click SELL ALL (or X) | Sell the whole basket for coins |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies: `game/index.html` opens in desktop Chrome and plays with zero network requests. Staged screenshots are deterministic: `?shot=sow|grow|harvest|winter&seed=1`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library. Running it twice writes identical bytes.

## Files

- `game/index.html` — the page, canvas and HUD shell
- `game/src/config.js` — seeds, seasons, economy and layout constants
- `game/src/farm.js` — beds, sowing, watering, growth, harvest, seasons
- `game/src/ui.js` — calendar bar, beds, crops at every stage, seed bar, basket, can cursor, particles
- `game/src/shots.js` — the four deterministic staged scenes for screenshots
- `game/src/main.js` — boot, input and the frame loop
- `main.ts` — the entry program
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT. Entered in make.fun's [best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty.
