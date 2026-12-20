# Mario & Cristine — guest photo uploads

Live at **https://uploads.marioandcristinewedding.online** (the address on the printed QR table cards).

Guests type their name, tap **Upload photos & videos**, and pick from their photo album. The page shows one of four looks at random
(Lavender Garden, Ivory Minimal, Plum Night, Golden Hour; add ?style=1–4 to see a specific one).

**Live gallery:** above the upload card, Mario & Cristine's own five photos (`pin-1.jpg` to `pin-5.jpg`) are always on show and always
moving: each floats on its own slow path, drifting nearer and farther so they pass in front of each other, and every few seconds one
floats forward to the middle, grows, holds a moment and drifts back. Once guest photos arrive, the five float in the upper part and
guest photos rise from the bottom to the top on a gentle S-curve with "from [name]" (first name, or "Tita Mila" style when the name
starts with a title), then fade away, cycling through the newest 20. The page checks for new uploads every minute, and a guest's own
photos lift off their upload rows into the gallery the moment they finish. Only small previews are shown; the Drive folder stays private.

Files go straight into the couple's Google Drive folder (one sub-folder per guest name), through a small Google Apps Script
("Mario & Cristine - Photo Uploads", owned by the folder's account) that opens a Google Drive resumable upload for each file.

- `index.html` — the whole upload page
- `hero-water.jpg`, `hero-picnic.jpg` — photos used by two of the looks
- `pin-1.jpg` … `pin-5.jpg` — the couple's five photos that stay in the gallery
- `Code.gs` — a copy of the Apps Script that saves the files to Drive
- `CNAME` — the custom address for GitHub Pages
