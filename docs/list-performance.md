# Rendering the tender list

The list page renders a card for every tender that matches the filters, all at once. It doesn't use virtual scrolling or paging. Instead, each card has `content-visibility: auto`, so the browser skips the layout and painting of the cards that are off screen.

This doc says why, with measurements, and what to try if the list gets slow. The short version is in [architecture.md](architecture.md#decisions).

## How big the list gets

The browser loads the whole list in one request, and filters and sorts it itself, because marks exist only in the browser. The list has no long texts, so it stays small:

| | On 9 December 2026 |
|---|---|
| Tenders in the list | 510, of which 327 are shown with "Open only" |
| `/api/tenders` | 289 KB of JSON, 66 KB with Brotli, 79 ms from the CloudFront cache |
| Elements on the page with all 510 cards | About 13,700 |

The list doesn't grow without end. A tender leaves it 30 days after its deadline, or 90 days after it was published when it has none. At about 12 new tenders a day, it should settle at around 700 to 1,000. At the 50 a day that [ssg.md](ssg.md) plans for, it would be about 3,000.

## What `content-visibility: auto` does

`tender-card.component.scss` sets it on every card:

```scss
tr-tender-card {
	content-visibility: auto;
	contain-intrinsic-size: auto 8.5rem; /* 17rem up to 1024px wide */
}
```

The browser checks which cards are near the screen. For the others, it skips the layout and painting, and does them when the page scrolls near.

A card that hasn't been rendered has no height of its own, so `contain-intrinsic-size` gives it one. Without it, the scrollbar would be wrong and the page would jump. With `auto`, the browser keeps a card's real height once it has rendered it, and uses that from then on. The two heights are close to a typical card at each layout, and stay in the component because they change with the screen size.

Every card stays in the page, so:
- Tab reaches every card, and focusing one renders it
- A screen reader hears the whole list
- The browser's find in page also finds text in cards that aren't rendered yet
- Coming back from a tender's details can focus its card, even far down the list

It only saves the browser's work. Angular still creates every card. Chrome has supported it since 2020, Firefox since 125 and Safari since 18. An older browser ignores it and renders every card.

## Measurements

Measured on 9 December 2026 on the live site, with the 510 tenders above, in Chrome on a desktop with 12 cores. Each step ran 5 times, and the tables show the median in milliseconds. The runs without `content-visibility` turned it off with a style added to the page.

Each step is split in three:
- **Angular:** from the change until Angular has updated the page, including the router's navigation
- **Layout:** the browser's style and layout of the updated page, forced right after Angular
- **Frame:** from the change until the next frame has been drawn, which also includes painting

At 1280 by 800, the desktop layout:

| Step | Cards after it | With: Angular / layout / frame | Without: Angular / layout / frame |
|---|---|---|---|
| Turn "Open only" off | 510 | 22 / 5 / 42 | 22 / 54 / 161 |
| Turn "Open only" on | 327 | 10 / 1 / 22 | 12 / 6 / 75 |
| Sort by newest | 327 | 13 / 7 / 36 | 16 / 81 / 140 |
| Sort by best score | 327 | 11 / 7 / 34 | 15 / 85 / 160 |
| Type "wod" in the search | A few | 8 / 1 / 16 | 11 / 2 / 32 |
| Clear the search | 327 | 20 / 6 / 40 | 21 / 66 / 98 |

At 390 by 844, the phone layout:

| Step | With: Angular / layout | Without: Angular / layout |
|---|---|---|
| Turn "Open only" off | 25 / 6 | 21 / 46 |
| Turn "Open only" on | 13 / 1 | 13 / 6 |
| Sort by newest | 12 / 5 | 15 / 70 |
| Sort by best score | 11 / 5 | 15 / 72 |
| Type "wod" in the search | 9 / 1 | 11 / 2 |
| Clear the search | 23 / 4 | 20 / 56 |

The frames at the phone size aren't in the table, because the browser that measured them held back some frames and the times weren't reliable.

What they show:
- With `content-visibility`, a change that shows hundreds of cards takes about 40 ms in all on a desktop. Without it, it takes 100 to 160 ms
- Most of the saving is layout: it falls from 50 to 85 ms to under 10 ms
- Angular's part is 10 to 25 ms and doesn't change, because it still updates every card
- Removing cards is cheap either way, so turning "Open only" on and a search that leaves a few cards gain little

A phone's processor is slower than this desktop's, likely 4 to 6 times, so the same steps may take 100 to 250 ms there. This is an estimate, not a measurement.

### How to measure again

Open the list in Chrome, and in the console:
1. Watch the list with a `MutationObserver`. Its callback runs once Angular has updated the page, so the time until then is Angular's
2. In the callback, read `document.body.offsetHeight`. That forces the style and layout, so the time it takes is the layout's
3. Then wait for a `requestAnimationFrame` and a `setTimeout`, for the time until the frame is drawn
4. To measure without `content-visibility`, add a style with `tr-tender-card { content-visibility: visible !important; contain-intrinsic-size: none !important; }`

Run each step several times and take the median. Measure at a window wider than 1024 pixels for the desktop layout, because the phone layout applies up to 1024. Measure in a window that is in view, because a hidden or covered one holds back frames. DevTools' Performance panel shows the same split for a single step, and can slow the processor down to look like a phone.

## Why not virtual scrolling

Virtual scrolling creates only the cards near the screen, and replaces them while the page scrolls. It would save Angular's part too, but here it costs more than that:
- The cards have different heights. The title is cut at 3 or 5 lines, the reason varies in length, and the layout changes on a phone. The Angular CDK's virtual scroll works well only with a fixed height
- Coming back from a tender's details focuses its card. A card far down the list wouldn't exist then
- Tab reaches only the cards that exist, and a screen reader hears only part of the list. Every screen has to work with a keyboard only
- Find in page can't find a tender whose card doesn't exist

## If the list gets slow

At the sizes above, nothing needs to change. If the list grows past what the numbers here allow, try in this order:
1. **Measure first**, as above, to see whether Angular or the browser takes the time
2. **Show the first 100 cards, with a "Show more" button.** Angular then creates fewer cards. The page has to keep the cards of a tender that was opened, so coming back can still focus it, and find in page only covers the cards that are shown
3. **Virtual scrolling,** only past several thousand tenders, and with the problems above solved
