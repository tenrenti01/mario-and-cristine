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

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'recent') return out(recent(Number(p.n) || 18, p.have));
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
    description: 'Shared by ' + guest + ' via ' + SITE.replace('https://', ''),
    appProperties: { mcw: '1' }                                 // marks guest uploads for the live photo wall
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
  if (code === 200 || code === 201) { let id = ''; try { id = JSON.parse(res.getContentText()).id || ''; } catch (e) {} return { ok: true, done: true, id: id }; }
  if (code === 308) {
    const r = res.getHeaders().Range || res.getHeaders().range;
    return { ok: true, next: r ? Number(String(r).split('-')[1]) + 1 : 0 };
  }
  if (code === 404 || code === 410) return { ok: false, expired: true, error: 'This upload expired. Please try it again.' };
  return { ok: false, error: 'Google Drive error ' + code };
}

/* The live photo wall: newest guest photos & videos as small thumbnails (Drive stays private).
   The list is cached for 40 s and each thumbnail for 6 h, so a whole room of guests can watch the wall at once. */
function recent(n, have) {
  n = Math.max(1, Math.min(24, n || 18));
  const skip = {};                                            // previews this phone already holds are not sent again
  String(have || '').split(',').slice(0, 60).forEach(id => { if (id) skip[id] = 1; });
  const cache = CacheService.getScriptCache(), token = ScriptApp.getOAuthToken();
  let list = cache.get('recent3');
  if (list) list = JSON.parse(list);
  else {
    const q = "appProperties has { key='mcw' and value='1' } and trashed = false";
    const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent(q) +
      '&orderBy=createdTime%20desc&pageSize=24&fields=files(id,mimeType,description,thumbnailLink)', {
      headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return { ok: false, error: 'Could not list photos (' + res.getResponseCode() + ')' };
    list = (JSON.parse(res.getContentText()).files || []).map(f => ({
      id: f.id, v: /^video\//.test(f.mimeType), t: f.thumbnailLink || '',
      g: shortName(((f.description || '').match(/^Shared by (.+?) via /) || [])[1])
    }));
    cache.put('recent3', JSON.stringify(list), 40);
  }
  list = list.slice(0, n);
  const want = list.filter(f => !skip[f.id]);
  const got = want.length ? cache.getAll(want.map(f => 't2:' + f.id)) : {};
  const need = want.filter(f => f.t && !got['t2:' + f.id]).slice(0, 12);   // a brand-new file has no preview for a few seconds
  if (need.length) {
    const put = {};
    const rs = UrlFetchApp.fetchAll(need.map(f => ({
      url: f.t.replace(/=s\d+$/, '') + '=s300', headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true })));
    rs.forEach((r, i) => {
      let b = null;
      if (r.getResponseCode() === 200) b = r.getBlob();
      else { try { b = DriveApp.getFileById(need[i].id).getThumbnail(); } catch (e) {} }
      if (!b) return;
      const th = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes());
      if (th.length < 95000) { got['t2:' + need[i].id] = th; put['t2:' + need[i].id] = th; }
    });
    if (Object.keys(put).length) cache.putAll(put, 21600);
  }
  return { ok: true, items: list.filter(f => skip[f.id] || got['t2:' + f.id])
    .map(f => skip[f.id] ? { id: f.id, v: f.v, g: f.g } : { id: f.id, v: f.v, g: f.g, th: got['t2:' + f.id] }) };
}

/* The name on the polaroid: first name, or "Tita Mila" / "Kuya Jun" when it starts with a title */
function shortName(n) {
  const w = String(n || '').trim().split(/\s+/);
  return w[1] && /^(tita|tito|kuya|ate|lola|lolo|ninang|ninong|manang|manong|nanay|tatay|sir|ma'?am|mr|mrs|ms|dr|engr|atty|prof|fr|sis|bro)\.?$/i.test(w[0]) ? w[0] + ' ' + w[1] : w[0];
}

/* Run once from the editor: marks files uploaded before the photo wall existed, so they show too */
function tagExisting() {
  const root = DriveApp.getFolderById(FOLDER_ID), token = ScriptApp.getOAuthToken();
  let n = 0;
  const folders = root.getFolders();
  while (folders.hasNext()) {
    const files = folders.next().getFiles();
    while (files.hasNext()) {
      const f = files.next();
      if (!/^(image|video)\//.test(f.getMimeType())) continue;
      UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + f.getId() + '?fields=id', {
        method: 'patch', contentType: 'application/json', payload: JSON.stringify({ appProperties: { mcw: '1' } }),
        headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
      n++;
    }
  }
  Logger.log('Tagged ' + n + ' photo/video files for the wall');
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
