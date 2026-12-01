# sprout-seasons-game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/nullurl/sprout-seasons-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/nullurl/sprout-seasons-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sprout & Seasons — till 32 beds, plant five original crops, water them daily, and harvest before Winter ends. In-season crops grow faster and pay double; soil moisture carries between days.

- **Play:** arrows/WASD move between beds, Enter uses the tool, 1-4 pick Hoe / Watering Can / Harvest Hand / Seeds, Z/X change the seed, Space ends the day, P pauses, M mutes. Mouse: click a bed to work it, click a tool or seed row in the sidebar, click End Day.
- **Crops:** Sunberry (Spring), Embertomato (Summer), Cloudpumpkin (Autumn), Starflower (Winter) and hardy Mooncarrot (any season). Each grows through seed, sprout, growing, budding and ripe stages; a crop left dry three days withers and must be hoed clear.
- **Depth:** water and soil carry between days, so a wet bed keeps growing tomorrow; planting in season pays double, so the choice is plant now or wait for the season that rewards it. Reach 150 coins by the end of Winter to become Master Gardener.
- **Tech:** plain static files under `game/`, no build step, no network. `game/index.html` opens in desktop Chrome and plays offline. Sounds are synthesized with WebAudio.

Built for the [best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200) on make.fun.

## Run it

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 in a desktop browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=9xrvxpg6&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
