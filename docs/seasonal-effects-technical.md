# Seasonal effects: technical notes

What each event looks like and when it runs: [seasonal-effects.md](seasonal-effects.md).

## Files

| File | Role |
| --- | --- |
| `lib/season.ts` | Event names and `getSeason(date)`, which returns the active event or `null` |
| `components/season-effect.tsx` | Canvas, animation loop, pause button, reduced motion, preview parameter |
| `components/season-scenes.ts` | The drawing code, one scene per event |
| `components/site-shell.tsx` | Mounts `<SeasonEffect />` once for every page |
| `lib/i18n/dict/en.ts`, `id.ts` | Button labels (`global.season`) |
| `tests/season.test.ts` | Date tests: event edges, overlaps, and every event in every year from 2026 to 2050 |

It uses the Canvas 2D API and `Intl`, with no added dependency.

## Flow

```mermaid
flowchart TD
  A[Page loads] --> B{Reduced motion?}
  B -- yes --> N[Render nothing]
  B -- no --> C{Valid ?season= name?}
  C -- yes --> E[Use that event]
  C -- no --> D["getSeason(today)"]
  D -- null --> N
  D -- event --> E
  E --> F[Show pause button]
  F --> G{Turned off earlier?}
  G -- yes --> H[Button only]
  G -- no --> I[Import season-scenes]
  I --> J[Seed the scene and draw each frame]
```

## Choosing the event

The date is read in the browser. Pages are prerendered, so a date read at build time would go stale. It is checked again every minute, so a tab left open past midnight switches on its own.

`getSeason` returns the first match in this order:

1. The fixed days themselves: Dec 25, Dec 31 – Jan 2, Aug 17, Oct 31
2. Eid al-Fitr
3. The days around fixed events (such as Dec 18–30), and Programmer's Day
4. Lunar New Year
5. Ramadan, last because it lasts a month and would hide shorter events inside it

Eid moves about 11 days earlier each year, so it sometimes meets a fixed event. In 2033 it falls on Dec 23: Eid shows on Dec 23–24 and Christmas returns on Dec 25.

No year is hard-coded. Moving holidays come from `Intl.DateTimeFormat`, so there is no yearly list to maintain:

- **Ramadan and Eid** use the `islamic-umalqura` calendar. The dates announced in Indonesia can differ by a day.
- **Lunar New Year** uses the `chinese` calendar and starts one day early. `Intl` puts the 2027 new year on Feb 7, while the official date is Feb 6; starting on the eve covers both. Checked against the official dates for 2026–2050.

## Drawing

A scene is a function that seeds its items for a viewport and returns a draw function:

```ts
type Frame = { ctx: CanvasRenderingContext2D; w: number; h: number; now: number; dt: number };
type Scene = (w: number, h: number) => (frame: Frame) => void;
```

- `now` and `dt` are in seconds, `w` and `h` in CSS pixels.
- Positions are stored as fractions of the viewport, so a resize keeps them spread out.
- `density()` sets the item count from the screen area, with a cap.
- `lanes()` gives lanterns and ketupat a column each, so they don't pile up over the text.

## Performance

- `season-scenes.ts` is imported only when an effect is about to play, so ordinary days don't download it. If the import fails, the page simply has no effect.
- The canvas resolution is capped at 2x device pixels.
- Browsers pause `requestAnimationFrame` in hidden tabs. `dt` is capped at 50 ms so nothing jumps on return.
- Pausing removes the canvas and stops the loop.

Measured on a laptop in headless Brave: 55–61 fps for all eight, at 1280×800 and 390×844. Not yet measured on a real phone.

## Layers

| Layer | z-index |
| --- | --- |
| Effect canvas (`pointer-events: none`) | 30 |
| Navbar, pause button, terminal button | 40 |
| Terminal | 60 |

The Ramadan ornaments and the Independence Day bunting hang from about y = 64–66 px, the navbar's height. If that height changes, update those numbers in `season-scenes.ts`.

## Add an event

1. Add its name to `seasons` in `lib/season.ts` and its dates to `getSeason`. Put short events before long ones.
2. Write a scene in `components/season-scenes.ts` and add it to `scenes`. TypeScript reports an error until every event has one.
3. Add the first day, last day, and the days just outside to `tests/season.test.ts`.
4. Open `/?season=<name>` at desktop and phone width. Check that text stays readable.
5. Add a row and a screenshot to [seasonal-effects.md](seasonal-effects.md). Images go in `docs/images/seasonal/`; crop out the "Your connection" card, which shows your IP address.

```bash
pnpm exec vitest run tests/season.test.ts
```
