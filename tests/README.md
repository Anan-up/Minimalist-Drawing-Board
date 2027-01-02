# Browser tests

Opening `index.html` requires only a browser. These optional development tests use Node.js, Playwright Core and an installed copy of Microsoft Edge. Set `BROWSER_CHANNEL=chrome` to use Chrome instead.

Run from the project root with Node.js 22 or newer.

```sh
npm install --no-save --no-package-lock playwright-core@1.66.1
node tests/board.cjs
node tests/history-bench.cjs
```

The regression suite opens the local file in fresh, offline contexts. It checks downloaded image pixels, undo and redo, layer visibility and previews, text editing, image resizing, shortcuts and touch input at multiple viewport sizes.

To compare history capture against an earlier version, pass its HTML file as an extra argument.

```sh
node tests/history-bench.cjs path/to/original.html
```

Each run uses three 1200 × 800 layers at a device scale factor of 1. After five warmup operations, the benchmark measures 30 calls to `pushHistory` after small 68 × 14 pixel edits on one layer. The timings in milliseconds cover synchronous history capture only. They exclude painting, thumbnails, exporting and display latency. Results vary with the browser, hardware and system load.
