# Seasonal effects

On certain dates the site draws a light animation over every page: snow at Christmas, falling code on Programmer's Day. Outside those dates nothing is shown.

How it works in code: [seasonal-effects-technical.md](seasonal-effects-technical.md).

## Events

Dates follow the visitor's device clock and time zone, and repeat every year without any update.

| Event | When | Effect | Preview |
| --- | --- | --- | --- |
| [Christmas](#christmas) | Dec 18–30 | Snow crystals and flakes | `?season=christmas` |
| [New Year](#new-year) | Dec 31 – Jan 2 | Fireworks | `?season=newYear` |
| [Lunar New Year](#lunar-new-year) | Eve to day 3 | Rising red lanterns | `?season=lunarNewYear` |
| [Ramadan](#ramadan) | The whole month | Hanging crescents and lanterns, twinkling stars | `?season=ramadan` |
| [Eid al-Fitr](#eid-al-fitr) | Shawwal 1–3 | Swinging ketupat, fireflies | `?season=eid` |
| [Indonesian Independence Day](#indonesian-independence-day) | Aug 16–17 | Red and white bunting, paper confetti | `?season=independence` |
| [Programmer's Day](#programmers-day) | Day 256: Sep 13, or Sep 12 in leap years | Code rain | `?season=programmer` |
| [Halloween](#halloween) | Oct 29–31 | Bats, rising embers | `?season=halloween` |

To preview one on any date, run `pnpm dev` and open `http://localhost:3000/?season=halloween`. The parameter works in production too. Names are case-sensitive.

## For visitors

- A pause button sits at the bottom left while an effect is active. The choice is remembered in that browser and applies to every event.
- Visitors whose device asks for reduced motion see neither the effect nor the button, even with `?season=`.
- The effect never blocks clicks, and screen readers skip it.

## Gallery

### Christmas

![Snow crystals falling over the dashboard](images/seasonal/christmas.png)

### New Year

![Fireworks bursting over the dashboard](images/seasonal/new-year.png)

### Lunar New Year

![Glowing red lanterns rising over the dashboard](images/seasonal/lunar-new-year.png)

### Ramadan

![Crescents and lanterns hanging below the navbar among small stars](images/seasonal/ramadan.png)

### Eid al-Fitr

![Woven ketupat swinging down the dashboard](images/seasonal/eid.png)

### Indonesian Independence Day

![Red and white bunting below the navbar with paper confetti](images/seasonal/independence.png)

### Programmer's Day

![Green columns of code raining over the dashboard](images/seasonal/programmer.png)

### Halloween

![Orange and purple bats flying across the dashboard](images/seasonal/halloween.png)

### Mobile

In the same order, left to right, top to bottom.

![All eight effects at phone width](images/seasonal/mobile.png)
