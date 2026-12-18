# Yunnan + Harbin trip canvas (Jan 2027)

An interactive, node-style trip canvas: 18 day nodes left to right inside city frames, with hotels, sights, specialty coffee, shops and halal food branching under each day. Tap any node for the day's plan and one-tap Amap links. It opens centred on today.

- Single file: `index.html` (no build step). Fonts load from Google Fonts; everything else is inline.
- Hosted with GitHub Pages from the `main` branch.
- Names and booking numbers are left out on purpose, since this repo is public.

Pan: drag. Zoom: pinch, Ctrl/⌘ + scroll, or the +/− buttons. Arrows and **Today** jump between days.

`timeline.html` is an hour-by-hour Gantt view of the same trip: one row per day on a 24-hour local-time axis, with flights, trains, cars, hotel stays, sights and meals. It links back to the canvas and has a list view.
