# شيوخ الداني وطرقه في التيسير

Plain HTML/CSS/JS, no build step and no framework. Open `index.html` in a browser,
or upload the folder as-is to any static host (GitHub Pages, Netlify, ...).

| Page          | What it is                                                              | Files                               |
|---------------|-------------------------------------------------------------------------|-------------------------------------|
| `index.html`  | Landing page linking the three views                                    | `css/base.css`                      |
| `tree.html`   | The flat tree. Wheel/pinch to zoom, drag to pan, double-click to fit    | `css/tree.css`, `js/panzoom.js`     |
| `rows.html`   | One row per riwaya. Click a name to light its chains; two sort orders   | `css/rows.css`, `js/rows.js`        |
| `tree3d.html` | The 3D tree. Drag to rotate, wheel to zoom, Shift+drag to move, click a name to light its chains | `css/tree3d.css`, `js/tree3d.js` |

The only outside dependency is Google Fonts (Amiri, IBM Plex Sans Arabic). Offline, the
pages fall back to the system's Arabic fonts.
