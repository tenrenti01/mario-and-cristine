/**
 * Mario & Cristine — guest photo & video uploads
 * Receives uploads from uploads.marioandcristinewedding.online and saves them
 * into the wedding Drive folder, one sub-folder per guest name.
 *
 * Big files never pass through this script: it only opens a Google Drive
 * "resumable upload" for each file and hands the guest's phone a one-time link,
 * so the phone sends the file straight to Drive in small pieces.
 * If a phone cannot do that, the pieces are passed through this script instead.
 */
const FOLDER_ID = '1VMvNiUrSdkITIO7AzqVTzTgX7lZkqOCi';      // MaruandChristineWedding
const SITE = 'https://uploads.marioandcristinewedding.online';
const MAX_BYTES = 10 * 1024 * 1024 * 1024;                  // 10 GB per file
const MEDIA_EXT = /\.(jpe?g|png|gif|webp|heic|heif|dng|tiff?|bmp|mov|mp4|m4v|3gp|3g2|avi|mkv|webm|hevc|mts|m2ts)$/i;
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

function doGet() {
  return out({ ok: true, service: 'Mario & Cristine photo uploads' });
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    switch (req.action) {
      case 'start':  return out(start(req));
      case 'chunk':  return out(chunk(req));
      case 'status': return out(status(req));
      default:       return out({ ok: false, error: 'Unknown action' });
    }
  } catch (err) {
    return out({ ok: false, error: String((err && err.message) || err) });
  }
}

/* Open a resumable upload for one file and return its upload link */
function start(req) {
  const guest = clean(req.guest, 60) || 'Guest';
  const name = clean(req.name, 140) || 'upload';
  const type = String(req.type || '').slice(0, 100);
  const size = Number(req.size || 0);
  if (!/^(image|video)\//.test(type) && !MEDIA_EXT.test(name)) throw new Error('Only photos and videos can be shared here.');
  if (!(size > 0)) throw new Error('This file is empty.');
  if (size > MAX_BYTES) throw new Error('This file is larger than 10 GB.');

  const folder = guestFolder(guest);
  const when = Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd HHmmss');
  const meta = {
    name: when + ' · ' + name,
    parents: [folder.getId()],
    description: 'Shared by ' + guest + ' via ' + SITE.replace('https://', '')
  };
  const res = UrlFetchApp.fetch(UPLOAD_API + '?uploadType=resumable&supportsAllDrives=true&fields=id', {
    method: 'post',
    contentType: 'application/json; charset=UTF-8',
    payload: JSON.stringify(meta),
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      'X-Upload-Content-Type': type || 'application/octet-stream',
      'X-Upload-Content-Length': String(size),
      Origin: /^https:\/\/[a-z0-9.-]+$/i.test(req.origin || '') ? req.origin : SITE
    },
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error('Google Drive did not accept the file (' + res.getResponseCode() + ').');
  const h = res.getHeaders();
  return { ok: true, url: h.Location || h.location, folder: guest };
}

/* Fallback: the phone sends a piece of the file here and this script passes it to Drive */
function chunk(req) {
  checkUrl(req.url);
  const bytes = Utilities.base64Decode(req.data);
  const from = Number(req.from), total = Number(req.total);
  const res = UrlFetchApp.fetch(req.url, {
    method: 'put',
    contentType: 'application/octet-stream',
    payload: bytes,
    headers: { 'Content-Range': 'bytes ' + from + '-' + (from + bytes.length - 1) + '/' + total },
    muteHttpExceptions: true
  });
  return driveReply(res);
}

/* Ask Drive how much of a file has arrived, so an interrupted upload can carry on */
function status(req) {
  checkUrl(req.url);
  const res = UrlFetchApp.fetch(req.url, {
    method: 'put',
    headers: { 'Content-Range': 'bytes */' + Number(req.total) },
    muteHttpExceptions: true
  });
  return driveReply(res);
}

function driveReply(res) {
  const code = res.getResponseCode();
  if (code === 200 || code === 201) return { ok: true, done: true };
  if (code === 308) {
    const r = res.getHeaders().Range || res.getHeaders().range;
    return { ok: true, next: r ? Number(String(r).split('-')[1]) + 1 : 0 };
  }
  if (code === 404 || code === 410) return { ok: false, expired: true, error: 'This upload expired. Please try it again.' };
  return { ok: false, error: 'Google Drive error ' + code };
}

/* One folder per guest; a lock stops two uploads from creating the same folder twice */
function guestFolder(guest) {
  const root = DriveApp.getFolderById(FOLDER_ID);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const found = root.getFoldersByName(guest);
    return found.hasNext() ? found.next() : root.createFolder(guest);
  } finally {
    lock.releaseLock();
  }
}

function checkUrl(u) {
  if (!/^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?/.test(String(u || ''))) throw new Error('Bad upload link.');
}

function clean(s, max) {
  return String(s || '').replace(/[\\/:*?"<>|#%{}~&\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* Run once from the editor to grant access to Drive (and check the folder) */
function setup() {
  const f = DriveApp.getFolderById(FOLDER_ID);
  Logger.log('Uploads will go to: ' + f.getName());
  UrlFetchApp.fetch('https://www.googleapis.com/discovery/v1/apis/drive/v3/rest', { muteHttpExceptions: true });
}
