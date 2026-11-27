# makefun-turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/shusay12/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/shusay12/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

<sub>Entered on [make.fun](https://make.fun/?ref=susay21&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

---

# Gobble Dash — The Great Turkey Escape

An original 2D side-scrolling turkey escape game. Thanksgiving is coming and
you are the main course: run 1,500 m from the farmyard, through the kitchen,
to the safety of the woods, with the farmer chasing right behind you.

- **The chase:** a live farmer-gap meter — sprint to pull away, stumble and he
  closes in; if the gap hits zero, you are caught for dinner.
- **Dodge:** jump fences, hay bales, grinning pumpkins and the glowing hot oven;
  duck under high carving knives and jump the low ones the farmer throws.
- **Collect:** corn (+10, buys the farmer back), golden corn (+50), feathers (+5).
- **Gobble (G):** scare the farmer back 2.5 m, on an 8 s cooldown.
- **Three stages** that grow harder: the farmyard, the kitchen (ovens, faster
  knives), the woods. 3 lives, score + distance HUD, best score saved.
- Title, pause, escaped and caught end screens with restart; synthesised
  WebAudio only (gobbles, jumps, pickups, farmer yells, win fanfare); no
  external assets, no network requests.

**Controls:** Space / ↑ / W / click — jump; ↓ / S — duck; → / D / Shift —
sprint; G — gobble; P / Esc — pause; M — mute; R — restart.

**Testing:** headless-Chrome scripted self-checks all pass (jump clears fences
and low knives, duck clears high knives, corn scores and buys gap, hits cost a
life and close the gap, a closed gap catches, 1,500 m escapes, stages advance,
sprint pulls away, gobble cooldown, reset, and a full autopilot escape);
each of the 4 screenshots rendered twice byte-identical from
`?shot=<name>&seed=1`. Serve locally with `node serve.ts`, then open
http://localhost:8080.

MIT — see [LICENSE](LICENSE).
