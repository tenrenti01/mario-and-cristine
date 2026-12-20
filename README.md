# Mario & Cristine — guest photo uploads

Live at **https://uploads.marioandcristinewedding.online**

Guests scan the QR code on their table card, type their name, tap **Upload photos & videos**, and pick from their photo album.
Files go straight into the couple's Google Drive folder (one sub-folder per guest name), through a small Google Apps Script
("Mario & Cristine - Photo Uploads", owned by the folder's account) that opens a Google Drive resumable upload for each file.

- `index.html` — the whole upload page (fonts and pictures packed inside)
- `CNAME` — the custom address for GitHub Pages
