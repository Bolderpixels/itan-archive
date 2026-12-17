# Ìtàn Archive website

## Run it on your computer

```
node serve.js
```

Then open http://localhost:4173. Opening `index.html` by double-click will not show the 3D gallery.

## Change things

Everything editable is in `js/data.js`: prices, paper and frame options, currencies, series texts and the list of works.

Room photos for "View in room" are in `images/rooms`; their wall positions are under `rooms` in `js/data.js`.

To add a photograph, put `name.jpg` in both `images/web` (about 1600px wide) and `images/thumb` (about 800px wide), then add a line to `works`.

## Before going live

- Replace the placeholder prices, edition size (25) and currency rates.
- Check the paper types and sizes are ones you can actually print.
- Write your real delivery and returns terms (`js/app.js`, search "Returns").
- Replace the Instagram downloads with your original high-resolution files.
- Make sure the people in the photographs are happy for prints of them to be sold.

## How ordering works

No money is taken on the site. "Go to checkout" writes the order out so the visitor can paste it into an Instagram message to @itan.archive.

The site is plain HTML, CSS and JavaScript, so any static host can serve it. It loads three.js and the fonts from the web.

## Portfolio mode

`portfolio: true` at the top of `js/data.js` hides prices, the bag, checkout, currency, print options and the Help page. Set it to `false` to bring the shop back.
