# Mario & Cristine — guest photo uploads

Live at **https://uploads.marioandcristinewedding.online** (the address on the printed QR table cards).

Guests type their name, tap **Upload photos & videos**, and pick from their photo album. The page shows one of four looks at random
(Lavender Garden, Ivory Minimal, Plum Night, Golden Hour; add ?style=1–4 to see a specific one).

**Live gallery:** above the upload card, Mario & Cristine's own five photos (`pin-1.jpg` to `pin-5.jpg`) are always on show and always
moving: each floats on its own slow path, drifting nearer and farther so they pass in front of each other, and every few seconds one
floats forward to the middle, grows, holds a moment and drifts back. Once guest photos arrive, the five float in the upper part and
guest photos rise from the bottom to the top on a gentle S-curve with "from [name]" (first name, or "Tita Mila" style when the name
starts with a title), then fade away,  Only small previews are shown; the Drive folder stays private.

**Gallery tab:** a second tab ("Gallery", or open the address with #gallery) shows Mario & Cristine's five photos as a mosaic,
then every guest photo as a framed print signed "from [name]", newest first, fading in as you scroll. Tap any photo for a large view
(swipe or arrows for the next, swipe down or Esc to close). New photos appear at the top while the tab is open. Large views are made
by the script on demand and only for files guests shared through the page.

Files go straight into the couple's Google Drive folder (one sub-folder per guest name), through a small Google Apps Script
("Mario & Cristine - Photo Uploads", owned by the folder's account) that opens a Google Drive resumable upload for each file.

- `index.html` — the whole upload page
- `hero-water.jpg`, `hero-picnic.jpg` — photos used by two of the looks
- `pin-1.jpg` … `pin-5.jpg` — the couple's five photos that float in the live gallery (square prints)
- `couple-1.jpg` … `couple-5.jpg` — the same five at full shape, for the Gallery tab
- `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `site.webmanifest` — tab, home-screen and desktop icons (the couple's picnic photo)
- `Code.gs` — a copy of the Apps Script that saves the files to Drive
- `CNAME` — the custom address for GitHub Pages
