# Mario & Cristine — guest photo uploads

Live at **https://uploads.marioandcristinewedding.online** (the address on the printed QR table cards).

Guests type their name, tap **Upload photos & videos**, and pick from their photo album. The page shows one of five looks at random
(Lavender Garden, Ivory Minimal, Plum Night, Golden Hour, Picnic Gingham; add ?style=1–5 to see a specific one).

**Live photo wall:** opening the page shows the newest guest photos floating as polaroids, each signed with the guest's first name
(or "Tita Mila" style when the name starts with a title). The wall cycles through the newest 20 (9 at a time on phones, 14 on computers),
checks for new uploads every minute, and a guest's own uploads fly up onto it the moment they finish. Only small previews are shown;
the Drive folder stays private.

Files go straight into the couple's Google Drive folder (one sub-folder per guest name), through a small Google Apps Script
("Mario & Cristine - Photo Uploads", owned by the folder's account) that opens a Google Drive resumable upload for each file.

- `index.html` — the whole upload page
- `hero-water.jpg`, `hero-picnic.jpg` — photos used by two of the looks
- `Code.gs` — a copy of the Apps Script that saves the files to Drive
- `CNAME` — the custom address for GitHub Pages
