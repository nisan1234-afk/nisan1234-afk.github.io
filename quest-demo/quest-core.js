// המשחק (Quest): משחק ניווט בקבוצות. ליבה משותפת למסך השחקן (play), מסך המפעיל (host) והסטודיו (studio).
// המודול עומד בפני עצמו: הוא משתמש רק בבסיס (Firebase של OnRoute) ולא ברכיבות או במשפחות.

export const DEFAULTS = {
  durationMin: 30,
  maxTeams: 20,
  arriveRadius: 30,          // מטרים, ועוד דיוק ה-GPS עד 40 מ'
  manualOpenSec: 120,        // פתיחה ידנית של תחנה בלי GPS אחרי 2 דקות
  locEverySec: 60,           // מיקום חי למפעיל
  hideBoardLastMin: 5,       // הדירוג מוסתר בדקות האחרונות
  warnLastMin: 5,            // רטט "מתחילים לחזור"
  lateGraceMin: 2,           // פריט שנשלח אחרי הסוף + 2 דק' = 0
  scoring: {arrive: 10, correct: 10, photoMax: 10, statueMax: 15, allBonus: 10, hint: -3},
};
export const cfg = q => Object.assign({}, DEFAULTS, q || {}, {scoring: Object.assign({}, DEFAULTS.scoring, (q && q.scoring) || {})});

export const TASKS = {
  choice:  {ic: '❓', he: 'שאלה · ניסיון אחד', auto: true},
  text:    {ic: '✍️', he: 'תשובה חופשית', auto: true},
  compass: {ic: '🧭', he: 'משימת מצפן', auto: true},
  photo:   {ic: '📸', he: 'צילום מוכיח', max: 'photoMax'},
  count:   {ic: '🔢', he: 'ספירה + תמונה', max: 'photoMax'},
  statue:  {ic: '🧍', he: 'פסל אנושי', max: 'statueMax'},
};
export const needsReview = t => !!(TASKS[t] && TASKS[t].max);

/* ---------- עזרים ---------- */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const fmt = ms => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
export const tstr = ms => new Date(ms).toLocaleString('he-IL', {timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'});
export const hhmm = ms => new Date(ms).toLocaleTimeString('he-IL', {timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit'});
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'i' + Date.now() + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 20);
export const CODE_ABC = 'ABCDEFGHJKLMNPRSTUVWXYZ';
export const newCode = () => Array.from({length: 4}, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');
export const norm = s => String(s ?? '').trim().toLowerCase().replace(/[\s"'״׳.,-]+/g, ' ').trim();

export function dist(a, b, c, d) { const R = 6371000, r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * R; }
export function bearing(a, b, c, d) { const r = Math.PI / 180, y = Math.sin((d - b) * r) * Math.cos(c * r), x = Math.cos(a * r) * Math.sin(c * r) - Math.sin(a * r) * Math.cos(c * r) * Math.cos((d - b) * r); return (Math.atan2(y, x) / r + 360) % 360; }

// טביעת תשובה: השחקן מקבל משוב מיידי בלי שהתשובות עצמן נשלחות אליו. המפעיל מנקד מול התשובות האמיתיות.
export async function answerHash(qid, stationId, taskIdx, answer) {
  const data = new TextEncoder().encode(`${qid}|${stationId}|${taskIdx}|${norm(answer)}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- מסלול לכל קבוצה ---------- */
// סדר הבסיס מסתובב לפי routeIdx, ומהסיבוב השני הסדר הפוך. סוג המשימה בכל תחנה: (routeIdx + מקום התחנה) % מספר המשימות
export function plan(quest, routeIdx) {
  const base = quest.order && quest.order.length ? quest.order : quest.stations.map(s => s.id);
  const n = base.length, k = routeIdx % n, rev = Math.floor(routeIdx / n) % 2 === 1;
  let order = base.map((_, i) => base[(k + i) % n]);
  if (rev) order = [order[0]].concat(order.slice(1).reverse());
  const tasks = {};
  base.forEach((id, i) => { const s = quest.stations.find(x => x.id === id); if (s && s.tasks && s.tasks.length) tasks[id] = (routeIdx + i) % s.tasks.length; });
  return {order, tasks};
}

/* ---------- ניקוד ---------- */
// logs: כל הרשומות של קבוצה. answers (רק למפעיל): {stationId: [תשובה לכל משימה]}. בלי answers משתמשים ב-ok ששמר השחקן.
export function score(quest, team, logs, run, answers) {
  const c = cfg(quest), S = c.scoring, p = plan(quest, team.routeIdx || 0);
  const end = run && run.startAt ? run.startAt + (run.durationMin || c.durationMin) * 60000 : 0;
  const late = l => end && l.clientTs > end + c.lateGraceMin * 60000;
  const st = {}; let total = 0, arrived = 0, pending = 0, done = 0;
  for (const s of quest.stations) {
    const L = logs.filter(l => l.station === s.id);
    const arr = L.find(l => l.kind === 'arrive');
    const tk = L.filter(l => l.kind === 'task').sort((a, b) => a.clientTs - b.clientTs)[0];
    const ti = p.tasks[s.id], task = s.tasks && s.tasks[ti];
    let pa = arr && arr.gps && !late(arr) ? S.arrive : 0, pt = 0, pend = false;
    if (arr) arrived++;
    if (tk) {
      done++;
      if (late(tk)) pt = 0;
      else if (task && (task.type === 'choice' || task.type === 'text')) {
        const ok = answers ? checkAnswer(task, answers[s.id] && answers[s.id][ti], tk.value) : !!tk.ok;
        pt = ok ? S.correct : 0;
      } else if (task && task.type === 'compass') pt = tk.value === 'ok' ? S.correct : 0;
      else if (tk.review == null) pend = true;
      else pt = Math.min(+tk.review || 0, S[(TASKS[task && task.type] || {}).max] || S.photoMax);
    }
    if (pend) pending++;
    const hp = L.some(l => l.kind === 'hint') ? S.hint : 0;
    st[s.id] = {arrived: !!arr, gps: !!(arr && arr.gps), done: !!tk, pts: pa + pt + hp, pending: pend};
    total += pa + pt + hp;
  }
  if (done === quest.stations.length && quest.stations.length) total += S.allBonus;
  return {total, arrived, done, pending, stations: st};
}
export function checkAnswer(task, ans, value) {
  if (ans == null) return false;
  if (task.type === 'choice') return +value === +ans;
  const alts = Array.isArray(ans) ? ans : String(ans).split('|');
  return alts.some(a => norm(a) === norm(value));
}

/* ---------- תמונות והקלטות ---------- */
export function shrink(file, label, max = 1100, quality = 0.6) {
  return new Promise(res => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
      if (label) {
        const fs = Math.max(16, Math.round(c.width / 34)), h = Math.round(fs * 2.9);
        x.fillStyle = 'rgba(0,0,0,.72)'; x.fillRect(0, c.height - h, c.width, h);
        x.textAlign = 'right'; x.direction = 'rtl';
        x.fillStyle = '#ffd27a'; x.font = `700 ${fs}px Arial`; x.fillText(label[0], c.width - fs * .6, c.height - h + fs * 1.15);
        x.fillStyle = '#fff'; x.font = `${Math.round(fs * .85)}px Arial`; x.fillText(label[1], c.width - fs * .6, c.height - h + fs * 2.35);
      }
      URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', quality).split(',')[1]);
    };
    img.onerror = () => res(null); img.src = u;
  });
}
// הקלטה קולית עד 30 שניות. onDone(base64, mime)
let REC = null;
export async function toggleRecord(btn, onDone, onError, maxSec = 30) {
  if (REC) { REC.stop(); return; }
  if (!window.MediaRecorder || !navigator.mediaDevices) return onError('ההקלטה לא נתמכת בדפדפן הזה');
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { return onError('צריך לאשר גישה למיקרופון'); }
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  const r = new MediaRecorder(stream, Object.assign({audioBitsPerSecond: 24000}, mime ? {mimeType: mime} : {}));
  const parts = [], t0 = Date.now(), label = btn.textContent;
  r.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const iv = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); btn.textContent = '⏹️ ' + s; if (s >= maxSec) r.stop(); }, 250);
  r.onstop = () => {
    clearInterval(iv); stream.getTracks().forEach(x => x.stop()); REC = null; btn.textContent = label;
    if (Date.now() - t0 < 700) return;
    const blob = new Blob(parts, {type: r.mimeType || mime || 'audio/webm'}), fr = new FileReader();
    fr.onload = () => onDone(String(fr.result).split(',')[1], blob.type.split(';')[0]); fr.readAsDataURL(blob);
  };
  REC = r; r.start(); btn.textContent = '⏹️ 0';
}
export function playAudio(b64, mime) { try { new Audio('data:' + (mime || 'audio/webm') + ';base64,' + b64).play(); } catch (e) {} }

/* ---------- חלון הודעה קצר ---------- */
export function toast(text, ms = 6000) {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.style.cssText = 'position:fixed;top:64px;left:8px;right:8px;z-index:60;display:grid;gap:6px;max-width:520px;margin:auto'; document.body.appendChild(box); }
  const d = document.createElement('div');
  d.style.cssText = 'background:#2a1d45;border:2px solid #f2b632;color:#f6efe2;border-radius:14px;padding:10px 12px;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.5)';
  d.textContent = text; box.appendChild(d); setTimeout(() => d.remove(), ms);
}

/* ---------- נתיבים במסד הנתונים ---------- */
export const P = {
  quest: q => `quests/${q}`,
  answers: q => `quests/${q}/secret/answers`,
  runs: q => `quests/${q}/runs`,
  run: (q, r) => `quests/${q}/runs/${r}`,
  code: (q, r, c) => `quests/${q}/runs/${r}/codes/${c}`,
  teams: (q, r) => `quests/${q}/runs/${r}/teams`,
  team: (q, r, t) => `quests/${q}/runs/${r}/teams/${t}`,
  sub: (q, r, t, name) => `quests/${q}/runs/${r}/teams/${t}/${name}`,   // log | photos | locs | chat | host | sos
  broadcast: (q, r) => `quests/${q}/runs/${r}/broadcast`,
};
