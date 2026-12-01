/* מסע במצדה – מצב הדגמה.
   נטען במקום config.js: מחליף את השרת ואת ה-GPS בגרסה מקומית.
   שום דבר לא נשלח לשרת. הכל נשמר בטלפון (localStorage). */
(function () {
  const DEMO = {
    durationMin: 30,
    startDelaySec: 20,
    baseOrder: [2, 3, 1, 4, 5, 7],
    gate: {lat: 31.31599, lon: 35.35496},
    stations: [
      {id: 2, name: 'המחסנים', lat: 31.31722, lon: 35.35412, r: 30,
        guide: 'כאן עמדו מחסני המזון של המבצר: חדרים ארוכים וצרים מלאים כדים של יין, שמן, קמח ותמרים. בזכותם מבצר באמצע המדבר יכול היה להחזיק מעמד במצור ארוך.',
        riddle: 'כאן חיכו כדי השמן והיין לימי המצור – בחדרים ארוכים כמו מסדרונות.',
        tasks: [
          {type: 'choice', q: 'לפי יוסף בן מתתיהו, מה מצאו המורדים במחסנים כשהגיעו למצדה?', opts: ['מזון שהורדוס אגר, שנשמר טרי עשרות שנים', 'מחסנים ריקים לגמרי', 'רק נשק רומי', 'מטבעות זהב בלבד'], ans: 1},
          {type: 'count', q: 'ספרו: כמה חדרי מחסן ארוכים יש בשורה שמולכם? הקלידו את המספר וצלמו את השורה כך שאפשר לספור.'},
          {type: 'statue', q: 'פסל אנושי: מחסן מלא! כל אחד הוא כד, שק או שומר. צלמו את הפסל.'}]},
      {id: 3, name: 'בית המרחץ', lat: 31.31712, lon: 35.35372, r: 30,
        guide: 'בית מרחץ רומי של ממש: חדר הלבשה, חדר קר, חדר פושר וחדר חם. רצפת החדר החם עמדה על עמודונים קטנים, ואוויר חם מהתנור זרם ביניהם וחימם אותה מלמטה.',
        riddle: 'חם, פושר וקר: כאן המלך התרחץ כמו רומאי.',
        tasks: [
          {type: 'choice', q: 'איך נקרא החדר החם במרחץ רומי?', opts: ['קלדריום', 'פריגידריום', 'טפידריום', 'אפודיטריום'], ans: 1},
          {type: 'photo', q: 'צלמו את העמודונים הקטנים שעליהם עמדה רצפת החדר החם.'},
          {type: 'statue', q: 'פסל אנושי: הורדוס ואורחיו במרחץ. צלמו את הפסל.'}]},
      {id: 1, name: 'הארמון הצפוני', lat: 31.31775, lon: 35.354, r: 30,
        guide: 'הארמון הצפוני תלוי על שלוש מדרגות סלע בקצה הצוק. מהמרפסת העליונה הורדוס השקיף על ים המלח, על הרי מואב ועל נווה המדבר של עין גדי. עומדים רק מאחורי המעקה!',
        riddle: 'ארמון שתלוי על שלוש מדרגות סלע בקצה הצוק, ומשקיף אל עין גדי.',
        tasks: [
          {type: 'choice', q: 'על איזה נווה מדבר הורדוס השקיף מהארמון הצפוני?', opts: ['עין גדי', 'עין בוקק', 'עין פשחה', 'יריחו'], ans: 1},
          {type: 'compass', q: 'כוונו את הטלפון בדיוק לכיוון עין גדי והחזיקו יציב.', target: 12, tol: 20},
          {type: 'photo', q: 'צלמו את כל הקבוצה עם ים המלח ברקע – מאחורי המעקה בלבד!'}]},
      {id: 4, name: 'בית הכנסת', lat: 31.31667, lon: 35.35282, r: 30,
        guide: 'בית כנסת מימי המרד, מהעתיקים שנמצאו בארץ. מתחת לרצפה של חדר צדדי נמצאו קטעי מגילות של ספר דברים ושל ספר יחזקאל – כולל חזון העצמות היבשות.',
        riddle: 'כאן התפללו המורדים, ומתחת לרצפה הוסתרו מגילות.',
        tasks: [
          {type: 'choice', q: 'מה נמצא קבור בחדר הצדדי של בית הכנסת?', opts: ['קטעי מגילות מספר דברים ומספר יחזקאל', 'מטבעות של הורדוס', 'חנוכייה מאבן', 'שריון רומי'], ans: 1},
          {type: 'compass', q: 'בתי כנסת פונים לירושלים. כוונו את הטלפון לירושלים והחזיקו יציב.', target: 347, tol: 20},
          {type: 'statue', q: 'פסל אנושי: תפילה במצור. צלמו את הפסל.'}]},
      {id: 5, name: 'ראש הסוללה הרומית', lat: 31.31628, lon: 35.35255, r: 30,
        guide: 'מכאן רואים את הסוללה שהרומאים בנו מעפר ומקורות עץ, ממערב להר. בראשה הציבו איל ניגוח ופרצו את החומה. מסביב להר רואים את קווי המצור ואת המחנות הרומיים.',
        riddle: 'משם רצו הרומאים לפרוץ פנימה.',
        tasks: [
          {type: 'compass', q: 'מאיזה כיוון עלו הרומאים? כוונו את הטלפון לכיוון הסוללה והחזיקו יציב.', target: 270, tol: 30},
          {type: 'photo', q: 'צלמו את הסוללה מלמעלה, כך שרואים ברקע גם מחנה רומי (ריבוע של אבנים).'},
          {type: 'choice', q: 'באיזו שנה נפלה מצדה לפי רוב החוקרים?', opts: ['73 לספירה', '70 לספירה', '4 לפנה״ס', '132 לספירה'], ans: 1}]},
      {id: 7, name: 'הארמון המערבי', lat: 31.31568, lon: 35.35287, r: 30,
        guide: 'הארמון הגדול במצדה – ארמון הטקסים והמנהל של הורדוס. היו בו חדר כס, חדרי שירות ומרחץ קטן, ונמצאה בו רצפת פסיפס צבעונית מעוטרת בצמחים ובפירות.',
        riddle: 'הארמון הגדול במבצר: חדר כס ורצפת פסיפס של פירות ועלים.',
        tasks: [
          {type: 'photo', q: 'מצאו את רצפת הפסיפס (רואים אותה מלמעלה, בלי להיכנס) וצלמו פרט שבו רואים פרי או עלה. לא מוצאים תוך 3 דקות? צלמו את הקבוצה מול חזית הארמון.'},
          {type: 'statue', q: 'פסל אנושי: הורדוס על כס המלכות ומסביבו המשרתים. צלמו את הפסל.'},
          {type: 'choice', q: 'למה שימש הארמון המערבי?', opts: ['ארמון טקסים ומנהל של המלך', 'מחסן נשק בלבד', 'בית הכנסת של המורדים', 'מחנה רומי'], ans: 1}]}
    ]
  };

  /* ---------- "שרת" מקומי ---------- */
  const SK = 'mdemo_srv';
  const load = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(SK, JSON.stringify(s)); } catch (e) {} };
  const stById = id => DEMO.stations.find(s => s.id === id);

  function buildTeam(name, members, routeIdx) {
    const n = DEMO.baseOrder.length, startI = routeIdx % n, rev = routeIdx >= n;
    const order = [];
    for (let k = 0; k < n; k++) order.push(DEMO.baseOrder[(startI + (rev ? n - k : k)) % n]);
    const tasks = {};
    DEMO.baseOrder.forEach((id, i) => {
      const t = Object.assign({}, stById(id).tasks[(routeIdx + i) % 3]); delete t.ans; tasks[id] = t;
    });
    const code = Array.from({length: 4}, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
    return {teamId: 'demo-' + code, code, name, members, routeIdx, order, tasks,
      stations: DEMO.stations.map(s => ({id: s.id, name: s.name, lat: s.lat, lon: s.lon, r: s.r, guide: s.guide, riddle: s.riddle}))};
  }
  function times(s) { return s.startAt ? {startAt: s.startAt, endAt: s.startAt + DEMO.durationMin * 60000} : {startAt: 0, endAt: 0}; }
  function score(s) {
    const log = s.log || [];
    let total = 0, arrivedN = 0, pending = 0; const doneSet = new Set(), hints = new Set();
    log.forEach(it => {
      if (it.kind === 'arrive') { arrivedN++; if (it.gps) total += 10; }
      if (it.kind === 'hint') hints.add(it.station);
      if (it.kind === 'task') {
        doneSet.add(it.station);
        if (it.type === 'choice' && it.correct) total += 10;
        if (it.type === 'compass' && it.value === 'ok') total += 10;
        if (['photo', 'count', 'statue'].includes(it.type)) pending++;
      }
    });
    total -= 3 * hints.size;
    if (doneSet.size === DEMO.stations.length) total += 10;
    return {total, arrived: arrivedN, pending};
  }
  function handle(req) {
    const s = load(), base = {now: Date.now()};
    switch (req.action) {
      case 'm_reg': {
        if (!String(req.name || '').trim()) return {ok: false, error: 'חסר שם קבוצה'};
        const ri = Math.floor(Math.random() * 12);
        s.team = buildTeam(String(req.name).trim(), req.members, ri); s.log = [];
        s.startAt = Date.now() + DEMO.startDelaySec * 1000; save(s);
        return Object.assign(base, {ok: true, team: s.team}, times(s));
      }
      case 'm_login':
        if (s.team && String(req.code || '').toUpperCase() === s.team.code) return Object.assign(base, {ok: true, team: s.team}, times(s));
        return {ok: false, error: 'קוד לא מוכר (בהדגמה יש רק קבוצה אחת בכל טלפון)'};
      case 'm_state':
        if (!s.team || req.teamId !== s.team.teamId) return {ok: false, error: 'nouser'};
        return Object.assign(base, {ok: true, score: score(s)}, times(s));
      case 'm_push': {
        if (!s.team) return {ok: false, error: 'nouser'};
        s.log = s.log || []; const res = [];
        (req.items || []).forEach(it => {
          const rec = {kind: it.kind, station: +it.station, gps: !!it.gps, value: it.value};
          let correct;
          if (it.kind === 'task') {
            const st = stById(+it.station), t = st.tasks.find(x => x.q === s.team.tasks[it.station].q);
            rec.type = t.type;
            if (t.type === 'choice') { correct = +it.value === t.ans; rec.correct = correct; }
          }
          s.log.push(rec); res.push({clientId: it.clientId, ok: true, correct});
        });
        save(s);
        return Object.assign(base, {ok: true, res, score: score(s)}, times(s));
      }
    }
    return {ok: false, error: 'פעולה לא קיימת בהדגמה'};
  }
  window.ESCAPE_API = 'demo://local';
  const realFetch = window.fetch.bind(window);
  window.fetch = function (url, opt) {
    if (url !== window.ESCAPE_API) return realFetch(url, opt);
    let req = {}; try { req = JSON.parse(opt && opt.body || '{}'); } catch (e) {}
    const out = handle(req);
    return new Promise(r => setTimeout(() => r({json: async () => out}), 250));
  };

  /* ---------- GPS מדומה ---------- */
  const PK = 'mdemo_pos';
  let fakePos = (() => { try { return JSON.parse(localStorage.getItem(PK)); } catch (e) { return null; } })() || DEMO.gate;
  const watchers = [];
  const emit = () => { const p = {coords: {latitude: fakePos.lat, longitude: fakePos.lon, accuracy: 5}, timestamp: Date.now()}; watchers.forEach(cb => { try { cb(p); } catch (e) {} }); };
  const fakeGeo = {
    watchPosition(ok) { watchers.push(ok); setTimeout(emit, 300); return watchers.length; },
    getCurrentPosition(ok) { setTimeout(() => ok({coords: {latitude: fakePos.lat, longitude: fakePos.lon, accuracy: 5}, timestamp: Date.now()}), 200); },
    clearWatch() {}
  };
  try { Object.defineProperty(navigator, 'geolocation', {value: fakeGeo, configurable: true}); }
  catch (e) { try { Geolocation.prototype.watchPosition = fakeGeo.watchPosition; Geolocation.prototype.getCurrentPosition = fakeGeo.getCurrentPosition; } catch (e2) {} }
  setInterval(emit, 3000);
  function moveTo(p) { fakePos = p; try { localStorage.setItem(PK, JSON.stringify(p)); } catch (e) {} emit(); }
  function moveNear(st) { // עוצרים 60 מ׳ מהתחנה, כדי לראות את החץ והמרחק
    moveTo({lat: st.lat + (DEMO.gate.lat - st.lat) * (60 / dist(st, DEMO.gate) || 0), lon: st.lon + (DEMO.gate.lon - st.lon) * (60 / dist(st, DEMO.gate) || 0)});
  }
  function dist(a, b) { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371000; }

  /* ---------- מצפן מדומה (למחשב) ---------- */
  // בהדגמה המצפן תמיד "מאושר": אם הדפדפן לא מאשר, משתמשים במחוון המדומה
  try {
    if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
      const realReq = DeviceOrientationEvent.requestPermission.bind(DeviceOrientationEvent);
      DeviceOrientationEvent.requestPermission = () => realReq().catch(() => 'denied').then(() => 'granted');
    }
  } catch (e) {}
  function fakeHeading(v) { const e = new Event('deviceorientation'); e.webkitCompassHeading = v; window.dispatchEvent(e); }

  /* ---------- פאנל הדגמה ---------- */
  function resetAll() {
    if (!confirm('להתחיל את ההדגמה מחדש? כל מה שנעשה בטלפון הזה יימחק.')) return;
    Object.keys(localStorage).filter(k => k.startsWith('m_') || k.startsWith('mdemo_')).forEach(k => localStorage.removeItem(k));
    location.href = location.pathname;
  }
  function shiftTime(fn) { const s = load(); if (!s.team) return alert('קודם נרשמים עם קבוצה'); fn(s); save(s); localStorage.removeItem('m_time'); location.reload(); }
  document.addEventListener('DOMContentLoaded', () => {
    const css = document.createElement('style');
    css.textContent = `.dm-bar{position:fixed;bottom:0;left:0;right:0;z-index:50;background:#5b1d8a;color:#fff;font:600 14px Assistant,Arial;text-align:center;padding:6px 60px 6px 10px}
    .dm-fab{position:fixed;bottom:44px;left:12px;z-index:51;width:56px;height:56px;border-radius:50%;border:0;background:#8e44ff;color:#fff;font-size:26px;box-shadow:0 4px 14px rgba(0,0,0,.5)}
    .dm-panel{position:fixed;left:8px;right:8px;bottom:110px;z-index:51;max-width:500px;margin:auto;background:#1e1630;border:2px solid #8e44ff;border-radius:18px;padding:12px;max-height:65vh;overflow:auto;color:#f6efe2;font:15px Assistant,Arial}
    .dm-panel h4{margin:8px 0 6px;color:#c9a2ff;font-size:14px}
    .dm-panel button{font:inherit;font-weight:600;border:0;border-radius:10px;padding:9px 10px;margin:3px;background:#2b2140;color:#f6efe2}
    .dm-panel button.go{background:#3ccf8e;color:#06281a}.dm-panel button.rs{background:#ff5a5f;color:#fff}
    .dm-panel input[type=range]{width:100%}.wrap{padding-bottom:90px!important}`;
    document.head.appendChild(css);
    const bar = document.createElement('div'); bar.className = 'dm-bar'; bar.textContent = '🎮 מצב הדגמה · שום דבר לא נשלח לשרת';
    const fab = document.createElement('button'); fab.className = 'dm-fab'; fab.textContent = '🛠️'; fab.setAttribute('aria-label', 'כלי הדגמה');
    const p = document.createElement('div'); p.className = 'dm-panel'; p.hidden = true;
    p.innerHTML = `<b>🛠️ כלי הדגמה</b>
      <h4>⏱️ זמן</h4><button class="go" data-a="start">🚀 זינוק עכשיו</button><button data-a="5min">⏩ קפיצה ל-5 דקות לסוף</button><button data-a="end">⏹️ סיום המשחק</button>
      <h4>📍 "ללכת" למקום (GPS מדומה)</h4><div id="dmSt"></div>
      <h4>🧭 מצפן מדומה (למחשב בלי מצפן): <span id="dmHv">—</span></h4><input type="range" min="0" max="359" value="0" id="dmH">
      <h4>🔄 איפוס</h4><button class="rs" data-a="reset">התחלה מחדש</button>`;
    document.body.append(bar, fab, p);
    const stBox = p.querySelector('#dmSt');
    stBox.innerHTML = `<button data-go="gate">🚪 שער שביל הנחש</button>` + DEMO.baseOrder.map(id => `<div><button class="go" data-go="${id}">📍 ב${stById(id).name}</button><button data-near="${id}">60 מ׳ לפני</button></div>`).join('');
    fab.onclick = () => { p.hidden = !p.hidden; };
    p.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.go) { moveTo(b.dataset.go === 'gate' ? DEMO.gate : stById(+b.dataset.go)); p.hidden = true; }
      if (b.dataset.near) { moveNear(stById(+b.dataset.near)); p.hidden = true; }
      const a = b.dataset.a;
      if (a === 'start') shiftTime(s => { s.startAt = Date.now() - 1000; });
      if (a === '5min') shiftTime(s => { s.startAt = Date.now() - (DEMO.durationMin - 5) * 60000 - 2000; });
      if (a === 'end') shiftTime(s => { s.startAt = Date.now() - DEMO.durationMin * 60000 - 1000; });
      if (a === 'reset') resetAll();
    });
    const h = p.querySelector('#dmH'); let ht;
    h.oninput = () => { p.querySelector('#dmHv').textContent = h.value + '°'; clearInterval(ht); fakeHeading(+h.value); ht = setInterval(() => fakeHeading(+h.value), 200); };
  });
})();
