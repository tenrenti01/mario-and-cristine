# Mario & Cristine — guest photo uploads

Live at **https://uploads.marioandcristinewedding.online** (the address on the printed QR table cards).

Guests type their name, tap **Upload photos & videos**, and pick from their photo album. The page shows one of five looks at random
(Lavender Garden, Ivory Minimal, Plum Night, Golden Hour, Picnic Gingham; add ?style=1–5 to see a specific one).

**Live gallery:** above the upload card, Mario & Cristine's own five photos (`pin-1.jpg` to `pin-5.jpg`) are always on show,
fanned out in the middle until guest photos arrive, then in a gently swaying row where two now and then trade places.
Guest photos rise into view one at a time with "from [name]" (first name, or "Tita Mila" style when the name starts with a title),
drift, and fade away, cycling through the newest 20. The page checks for new uploads every minute, and a guest's own photos lift off
their upload rows into the gallery the moment they finish. Only small previews are shown; the Drive folder stays private.

Files go straight into the couple's Google Drive folder (one sub-folder per guest name), through a small Google Apps Script
("Mario & Cristine - Photo Uploads", owned by the folder's account) that opens a Google Drive resumable upload for each file.

- `index.html` — the whole upload page
- `hero-water.jpg`, `hero-picnic.jpg` — photos used by two of the looks
- `pin-1.jpg` … `pin-5.jpg` — the couple's five photos that stay in the gallery
- `Code.gs` — a copy of the Apps Script that saves the files to Drive
- `CNAME` — the custom address for GitHub Pages
