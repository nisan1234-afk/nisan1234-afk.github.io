/* תמונות הטיול: העלאה מהמצלמה או מהגלריה, רשימה, וכתובות תצוגה.
   ההגדרות (כתובת השרת ומזהה הטיול) נטענות מ-config.json, לא קבועות בקוד. */
window.TripPhotos = (() => {
  let cfg = null;
  const cfgP = fetch('config.json', { cache: 'no-store' }).then(r => r.json()).then(c => (cfg = c));
  const LS = 'tripUser';

  function user() {
    let u = null;
    try { u = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
    return u && u.name ? u : null;
  }
  function setUser(name) {
    const old = user();
    const u = { id: (old && old.id) || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()), name: String(name).trim().slice(0, 40) };
    try { localStorage.setItem(LS, JSON.stringify(u)); } catch (e) {}
    return u;
  }
  async function ready() { await cfgP; return !!(cfg && cfg.apiUrl); }

  const thumb = (id, w = 400) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;

  async function list() {
    await cfgP;
    if (!cfg || !cfg.apiUrl) return [];
    const u = user();
    const r = await fetch(`${cfg.apiUrl}?action=list&tripId=${encodeURIComponent(cfg.tripId)}${u ? '&userId=' + encodeURIComponent(u.id) : ''}`);
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'list failed');
    return j.photos;
  }

  function here(timeout = 8000) {
    return new Promise(res => {
      if (!('geolocation' in navigator)) return res(null);
      navigator.geolocation.getCurrentPosition(p => res([p.coords.latitude, p.coords.longitude]), () => res(null),
        { enableHighAccuracy: true, timeout, maximumAge: 60000 });
    });
  }

  async function exifInfo(file) {
    try {
      if (!window.exifr) return {};
      const t = await window.exifr.parse(file, ['DateTimeOriginal', 'GPSLatitude', 'GPSLongitude', 'GPSLatitudeRef', 'GPSLongitudeRef']);
      const g = await window.exifr.gps(file).catch(() => null);
      return { lat: g && g.latitude, lon: g && g.longitude, taken: t && t.DateTimeOriginal ? new Date(t.DateTimeOriginal) : null };
    } catch (e) { return {}; }
  }

  async function shrink(file, max = 1920, q = 0.82) {
    let src = null, w = 0, h = 0;
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); w = src.width; h = src.height; } catch (e) { src = null; }
    const url = src ? null : URL.createObjectURL(file);
    try {
      if (!src) {
        src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('לא הצלחתי לפתוח את הקובץ כתמונה')); i.src = url; });
        w = src.naturalWidth; h = src.naturalHeight;
      }
      const s = Math.min(1, max / Math.max(w, h));
      const c = document.createElement('canvas');
      c.width = Math.round(w * s); c.height = Math.round(h * s);
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', q).split(',')[1];
    } finally { if (url) URL.revokeObjectURL(url); }
  }

  async function post(obj) {
    const r = await fetch(cfg.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(obj) });
    const j = await r.json();
    if (!j.ok) throw new Error('השרת: ' + (j.error || 'שגיאה'));
    return j;
  }

  /* וידאו: נשלח ישירות לדרייב בחלקים של 8MB. אם הקליטה נופלת, ממשיכים מאיפה שנעצרו. בלי הגבלת גודל. */
  async function uploadVideo(file, { day, fresh = false, onProgress } = {}) {
    await cfgP;
    const u = user();
    if (!cfg || !cfg.apiUrl) throw new Error('no server');
    if (!u) throw new Error('no user');
    if (!file.size) throw new Error('המצלמה לא החזירה קובץ. נסו שוב');
    let lat = null, lon = null;
    const recent = Date.now() - (file.lastModified || 0) < 15 * 60 * 1000;
    if (fresh || recent) { const h = await here(); if (h) [lat, lon] = h; }
    const taken = fresh ? new Date() : new Date(file.lastModified || Date.now());
    const mime = /^video\//.test(file.type) ? file.type : 'video/mp4';
    const meta = { tripId: cfg.tripId, userId: u.id, userName: u.name, day, lat: lat ?? '', lon: lon ?? '', takenAt: taken.toISOString() };
    const { uploadUrl } = await post({ action: 'startUpload', ...meta, mime, size: file.size, name: file.name, origin: location.origin });
    const CH = 8 * 1024 * 1024, total = file.size;
    let off = 0, fails = 0, done = null;
    while (!done) {
      const end = Math.min(off + CH, total);
      try {
        const r = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Range': `bytes ${off}-${end - 1}/${total}` }, body: file.slice(off, end) });
        if (r.status === 200 || r.status === 201) { done = await r.json(); break; }
        if (r.status !== 308) throw new Error('drive ' + r.status);
        const rg = r.headers.get('Range');
        off = rg ? Number(rg.split('-')[1]) + 1 : end;
        fails = 0;
        if (onProgress) onProgress(off / total);
      } catch (e) {
        if (++fails > 8) throw new Error('ההעלאה נעצרה. בדקו קליטה ונסו שוב');
        await new Promise(r => setTimeout(r, Math.min(30000, 1500 * 2 ** fails)));
        try {
          const q = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Range': `bytes */${total}` } });
          if (q.status === 200 || q.status === 201) { done = await q.json(); break; }
          const rg = q.headers.get('Range');
          if (q.status === 308) off = rg ? Number(rg.split('-')[1]) + 1 : (rg === null && off === 0 ? 0 : off);
        } catch (e2) {}
      }
    }
    if (onProgress) onProgress(1);
    const j = await post({ action: 'finishUpload', ...meta, fileId: done.id });
    return j.photo;
  }

  /* fresh = צולמה עכשיו במצלמה. אז המיקום הנוכחי הוא מיקום התמונה. */
  async function upload(file, { day, fresh = false, caption = '' } = {}) {
    await cfgP;
    const u = user();
    if (!cfg || !cfg.apiUrl) throw new Error('no server');
    if (!u) throw new Error('no user');
    const ex = await exifInfo(file);
    let lat = ex.lat, lon = ex.lon, taken = ex.taken;
    const recent = Date.now() - (file.lastModified || 0) < 15 * 60 * 1000;
    if ((lat == null || lon == null) && (fresh || recent)) { const h = await here(); if (h) [lat, lon] = h; }
    if (!taken) taken = fresh ? new Date() : new Date(file.lastModified || Date.now());
    if (!file.size) throw new Error('המצלמה לא החזירה קובץ. נסו שוב, או צלמו במצלמה הרגילה והעלו מהגלריה');
    let data, mime = 'image/jpeg';
    try { data = await shrink(file); }
    catch (e) {
      /* הדפדפן לא יודע לפתוח את הפורמט (למשל HEIC): שולחים את הקובץ המקורי כמו שהוא */
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      mime = /^image\/(jpeg|png|webp|heic|heif|gif)$/.test(file.type) ? file.type : ({ heic: 'image/heic', heif: 'image/heif', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg' }[ext] || '');
      if (!mime) throw new Error(`סוג קובץ לא נתמך (${file.type || ext || 'לא ידוע'})`);
      if (file.size > 8 * 1024 * 1024) throw new Error('הקובץ גדול מדי (יותר מ־8MB)');
      data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('לא הצלחתי לקרוא את הקובץ')); r.readAsDataURL(file); });
    }
    const body = JSON.stringify({ action: 'upload', tripId: cfg.tripId, userId: u.id, userName: u.name, day, lat: lat ?? '', lon: lon ?? '', takenAt: taken.toISOString(), mime, data, caption });
    let last;
    for (let k = 0; k < 2; k++) {
      try {
        const r = await fetch(cfg.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body });
        const t = await r.text();
        let j; try { j = JSON.parse(t); } catch (e) { throw new Error('תשובה לא תקינה מהשרת (' + r.status + ')'); }
        if (!j.ok) throw new Error('השרת: ' + (j.error || 'שגיאה'));
        return j.photo;
      } catch (e) { last = e; if (String(e.message).startsWith('השרת:')) break; await new Promise(r => setTimeout(r, 1500)); }
    }
    throw last;
  }

  async function remove(id) {
    await cfgP;
    const u = user();
    if (!u) throw new Error('no user');
    const r = await fetch(cfg.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'delete', tripId: cfg.tripId, userId: u.id, id }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'delete failed');
  }

  return { ready, user, setUser, list, upload, uploadVideo, remove, thumb, config: () => cfg };
})();
