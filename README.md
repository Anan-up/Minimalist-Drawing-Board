<p align="center">
  <img width="100%" src="https://repository-images.githubusercontent.com/1356638613/965d262c-2670-484a-9122-561e6a9ce3a6" alt="Minimal Drawing Board · Anan Island pixel art">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Built%20with-Canvas%202D-32699a?style=flat-square&amp;labelColor=1e3553" alt="Built with · Canvas 2D">
  <img src="https://img.shields.io/badge/Layers-Editable-137768?style=flat-square&amp;labelColor=1e3553" alt="Layers · Editable">
</p>

<p align="center">
  <strong><a href="https://github.com/Anan-up/Minimalist-Drawing-Board/releases/tag/v0.2">Download v0.2</a> · <a href="#user-content-guide">Guide</a> · <a href="index.html">Source</a> · <a href="LICENSE">License</a> · <a href="https://github.com/Anan-up#user-content-01-studio">Anan Island</a></strong><br>
  <sub>English · <a href="README_Simplified_Chinese.md">Simplified Chinese</a> · <a href="README_Classical_Chinese.md">Traditional Chinese</a></sub>
</p>

> **Design note** · Brush strokes live on a pixel layer while captions stay editable. Press `V` and double-click a caption to fix a typo without disturbing the drawing underneath.

<a name="guide"></a>

# Minimal Drawing Board

A **zero-dependency, single-file** web drawing board. Double-click `index.html` to use it in your browser — no installation, no internet connection, no build step required.

Draw on layers, edit text and images, customize the canvas and export to PNG, JPEG or WebP.

---

## Get started with v0.2

| Method | Action |
| ------ | ------ |
| [Download index.html](https://github.com/Anan-up/Minimalist-Drawing-Board/releases/download/v0.2/index.html) | Save the file and double-click it to start drawing offline. |
| [Download the v0.2 ZIP](https://github.com/Anan-up/Minimalist-Drawing-Board/releases/download/v0.2/Minimalist-Drawing-Board-v0.2.zip) | Extract the archive and open `index.html`. Includes the user guides and MIT license. |

> Environment requirements: Modern browsers such as Chrome / Edge / Firefox / Safari (Canvas 2D support required).

### What's new in [v0.2](https://github.com/Anan-up/Minimalist-Drawing-Board/releases/tag/v0.2)

* Undo restores changed tiles immediately and keeps your zoom and pan when the canvas size stays the same.
* Exports use the exact canvas dimensions, even on high-density displays.
* The new layout adds desktop color swatches and a layer drawer on small screens. Press `H` to pan or `Ctrl / Cmd + D` to duplicate an object.

---

## Features

### Brush Tools

* **Select / Move** to edit objects, **Pan** to move the view
* **Pen**, **Brush (soft edge)**, **Pencil**, **Eraser**
* **Line**, **Rectangle**, **Ellipse**, **Arrow**
* **Text**
* On desktop, pick a swatch or enter a six-digit hex color such as `#315FEA`.

### Layers

* Create / delete layers, show / hide
* Drag to reorder layers
* Real-time layer thumbnail preview
* Double-click layer name to rename
* Click a text or image label to select the object.
* On narrow screens, tap the Layers button at the top to open the drawer.

### Text and Image Objects

* Move, resize, rotate and adjust the opacity of text and images.
* Edit the wording, font size and color of text independently of the brush strokes.

### Canvas

* **Custom size**, with common presets: 800×600, 1024×768, 1280×720, 1920×1080, 1080×1080, A4, A3, phone portrait
* **Custom background color** (supports pure white, any color, transparent checkerboard)
* Zoom with the wheel. Press `H` and drag to pan, or hold Space or the middle mouse button while dragging.
* Click the zoom percentage at the bottom for 100%. To fit the canvas to the window, press `Ctrl / Cmd + 0` or double-click empty space with the Select tool.

### Export

Exported images match the canvas dimensions in pixels, regardless of zoom or display scaling.

* PNG (transparent background / white background / current background color)
* JPEG (white background)
* WebP (transparent background)
* Copy to clipboard

### Other

* **Undo / Redo** (up to 40 steps of history)
* **Right-click menu**: insert image, add text, undo/redo, create/delete/clear layers, fit to window, quick export
* Opacity applies to each complete stroke, so a stroke can cross itself without darkening.

---

## Keyboard Shortcuts

| Key | Function |
| --- | -------- |
| `V` | Select / Move |
| `P` | Pen |
| `B` | Brush (soft edge) |
| `C` | Pencil |
| `E` | Eraser |
| `L` | Line |
| `R` | Rectangle |
| `O` | Ellipse |
| `A` | Arrow |
| `T` | Text |
| `I` | Insert image |
| `H` | Pan tool |
| `[` / `]` | Decrease / increase brush or font size |
| `Space` + drag | Pan canvas |
| Middle-button drag | Pan canvas |
| Scroll wheel | Zoom canvas |
| `Ctrl / Cmd + Z` | Undo |
| `Ctrl / Cmd + Y` or `Shift + Ctrl/Cmd + Z` | Redo |
| `Ctrl / Cmd + D` | Duplicate selected object |
| `Ctrl / Cmd + 0` | Fit canvas to window |
| `Delete` / `Backspace` | Delete selected object |
| `Esc` | Cancel text editing or close a menu or the Layers drawer |

---

## Usage Tips

* Press `I`, drag an image onto the canvas, or choose **Insert Image** from the right-click menu.
* Press `T` and click to add text. To edit existing text, press `V` and double-click it. Press `Enter` to confirm or `Esc` to cancel.
* Select an object and drag its corner or edge handles to resize it. Drag the top dot to rotate, or use the rotation slider for finer control.

---

## Technical Notes

* **Single file** — `index.html` contains all HTML, CSS and JavaScript and runs offline.
* **Layers** store brush strokes as pixels and keep text and images as editable objects.
* **Viewport** — `view = {zoom, x, y}` maps between screen and document coordinates. Only the display canvas uses the device pixel ratio.
* **History** keeps up to 40 undo steps. Snapshots share unchanged 256 × 256 pixel tiles. Extra pixel data retained for older snapshots has a 96 MiB budget, so large edits may leave fewer steps.

```
index.html      # The application itself (single file)
README.md       # This documentation
```

[Browser tests and history benchmark](https://github.com/Anan-up/Minimalist-Drawing-Board/tree/main/tests)

---

## Screenshots

![Screenshots](Drawing-board.png)

---

## License

[MIT](LICENSE)
