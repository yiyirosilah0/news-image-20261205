# The World in One Day — 5 December 2026

A deterministic newspaper front page ("THE WORLD TODAY") for Saturday, 5 December 2026,
rendered entirely in code: a hand-written 5x7 bitmap font, shape drawing, and a hand-rolled
PNG encoder. Node 22+, standard library only — no network, no external assets, no fonts
from disk.

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes `entry.png` (1024x1024, under 1 MiB) into the output directory. The output is
fully deterministic: repeated runs produce byte-identical files.

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/yiyirosilah0/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/yiyirosilah0/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

Bounty: [Sum up 5 December's world news in one image](https://make.fun/bounty/news-image-20261205)

## The five stories

1. **Fort Hood** — Nidal Hasan was executed by firing squad, the first U.S. military
   execution in 65 years (AP).
2. **Strait of Hormuz** — a U.S. F-16 fighter jet crashed near the strait and its pilot
   was rescued; Saudi Arabia announced a military response against the Houthis; a tanker
   was attacked near Fujairah.
3. **Fujian, China** — a truck fire in a highway tunnel killed 26 people.
4. **Pakistan** — separatists took 30 hostages at the Reko Diq copper-gold mine.
5. **Kyiv** — a Russian strike killed two; the Ukraine war toll passed 1.6 million
   casualties; markets fell (S&P 500 -1.47%, Nasdaq -2.37%).

The market ticker at the foot of the page closes the day: S&P 500 7,297.07 -1.47%,
Nasdaq 24,186.78 -2.37%, Brent $91.63 -1.41%, Gold $3,783.3 +0.33%.
