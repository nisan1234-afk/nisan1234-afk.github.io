/**
 * שרת משחקי הלמידה. נקודת כניסה אחת: doPost עם action. שכבת הנתונים מרוכזת ב-get_/put_/del_.
 * שמירה ב-PropertiesService בלבד, ולכן אין צורך בהרשאות גוגל. מתאים לכיתה אחת (עד MAX_KIDS_ ילדים).
 * בכל רשומה יש userId.
 *   auth:<u>       מפתחות {kid,par}          prof:<u>  הרשמה ומצב {status: pending|on|off}
 *   par:<u>        הגדרות ההורה              wal:<u>   ארנק הנקודות, משותף לכל החומרים
 *   kid:<u>:<pack> התקדמות, נפרד לכל חומר    log:<u>:n יומן
 *   code:<8 ספרות> קוד כניסה קצר לילד בלי טלפון, מצביע ל-u
 *   cls:<c>        כיתה וקוד הזמנה           cat:<c>   מצב כל חומר {state: live|arch|draft, exam}
 */
var SP_ = PropertiesService.getScriptProperties(), UP_ = PropertiesService.getUserProperties();
var MAX_KIDS_ = 45, STATES_ = ['draft', 'live', 'arch'];
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function get_(k) { var v = SP_.getProperty(k); return v ? JSON.parse(v) : null; }
function put_(k, o) { var s = JSON.stringify(o); if (s.length > 8500) throw 'too_big'; SP_.setProperty(k, s); }
function str_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n); }
function key_(n) { return Utilities.getUuid().replace(/-/g, '').slice(0, n); }
function today_() { return new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10); }
function phone_(p) { var d = String(p || '').replace(/\D/g, '').replace(/^972/, '0'); return /^05\d{8}$/.test(d) ? d : ''; }
function doGet() { return out_({ ok: true, app: 'limud' }); }

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents), a = String(b.action || '');
    if (a === 'load' || a === 'log' || a === 'admin.load' || a === 'class' || a === 'code') return out_(route_(a, b));
    var lock = LockService.getScriptLock(); lock.waitLock(15000);
    try { return out_(route_(a, b)); } finally { lock.releaseLock(); }
  } catch (x) { return out_({ ok: false, err: String(x && x.message || x).slice(0, 120) }); }
}
function route_(a, b) {
  if (a === 'class') { var c0 = class_(b.code); return c0 ? { ok: true, name: c0.name, open: c0.open, host: c0.host } : { ok: false, err: 'bad_code' }; }
  if (a === 'join') return join_(b);
  if (a === 'code') return byCode_(b.code);
  if (a.indexOf('admin.') === 0) { var k = SP_.getProperty('admin'); if (!k || b.key !== k) throw 'no_access'; return admin_(a.slice(6), b); }
  var u = String(b.user || ''); if (!/^[a-z0-9]{3,20}$/.test(u)) throw 'bad_request';
  var au = get_('auth:' + u); if (!au) throw 'no_user';
  var kid = !!b.key && b.key === au.kid, par = !!b.key && b.key === au.par; if (!kid && !par) throw 'no_access';
  var pr = get_('prof:' + u) || { status: 'on', cls: 'c1', owner: true }; if (pr.status !== 'on') throw 'not_active';
  if (a === 'load') return load_(u, pr, b, par);
  if (a === 'save' && kid) return save_(u, pr, b);
  if (a === 'log' && par) return { ok: true, log: readLog_(u, pr) };
  if (a === 'parent' && par) return { ok: true, parent: parent_(u, b.parent || {}) };
  if (a === 'remove' && par) { remove_(u); return { ok: true }; }
  throw 'bad_action';
}
/* ---------- ילד והורה ---------- */
function catalog_(c) {
  var m = get_('cat:' + c) || {}, t = today_(), o = [];
  for (var id in m) { var s = m[id]; if (s.state === 'draft') continue; o.push({ id: id, state: s.state === 'live' && s.exam && s.exam < t ? 'arch' : s.state, exam: s.exam || '' }); }
  return o;
}
function wallet_(u, ids) {
  var w = get_('wal:' + u); if (w) return w;
  // מעבר מהגרסה הראשונה: מה שנקנה ואושר היה שמור בתוך החומר עצמו
  w = { rev: 0, userId: u, gift: 0, spent: 0, red: [], applied: [] };
  ids.forEach(function (id) { var s = get_('kid:' + u + ':' + id); if (s) { w.spent += +s.spent || 0; w.red = w.red.concat(s.red || []); w.applied = w.applied.concat(s.applied || []); } });
  return w;
}
function load_(u, pr, b, par) {
  var cat = catalog_(pr.cls), p = get_('par:' + u) || {}, st = {}, ids = cat.map(function (x) { return x.id; });
  ids.forEach(function (id) { var s = get_('kid:' + u + ':' + id); if (s) st[id] = s; });
  var o = { ok: true, parent: p, catalog: cat, states: st, wallet: wallet_(u, ids) };
  if (b.pack && /^[a-z0-9-]{2,40}$/.test(b.pack)) o.state = get_('kid:' + u + ':' + b.pack);
  if (par) { o.code = kidCode_(u); o.kid = u + '.' + get_('auth:' + u).kid; o.owner = !!pr.owner; o.parentName = pr.parent || ''; }
  return o;
}
function save_(u, pr, b) {
  var m = b.states || {}, n = 0, cat = get_('cat:' + pr.cls) || {}; if (b.state && b.pack) m[b.pack] = b.state;
  for (var id in m) {
    var s = m[id]; if (!/^[a-z0-9-]{2,40}$/.test(id) || !cat[id] || !s || s.userId !== u || ++n > 12) continue;
    var cur = get_('kid:' + u + ':' + id); if (!cur || s.rev >= cur.rev) put_('kid:' + u + ':' + id, s);
  }
  var w = b.wallet; if (w && w.userId === u) { var cw = get_('wal:' + u); if (!cw || w.rev >= cw.rev) put_('wal:' + u, w); }
  var lg = 0; if (b.log && b.log.length) { try { lg = addLog_(u, pr, b.log.slice(0, 60)); } catch (le) { console.error(String(le)); } }
  if (get_('prof:' + u) && !(Date.now() - pr.seen < 6e5)) { pr.seen = Date.now(); put_('prof:' + u, pr); }
  return { ok: true, parent: get_('par:' + u) || {}, catalog: catalog_(pr.cls), logged: lg };
}
function parent_(u, p) {
  var old = get_('par:' + u) || {}, c = { userId: u, mic: !!old.mic, name: str_(p.name, 30), phone: str_(p.phone, 20),
    g: p.g === 'm' ? 'm' : 'f', label: p.label === 'אמא' ? 'אמא' : 'אבא',
    video: /^https:\/\/[^\s"'<>]+$/.test(p.video || '') ? String(p.video).slice(0, 300) : '',
    prizes: (p.prizes || []).slice(0, 12).map(function (z) { return { id: str_(z.id, 12), name: str_(z.name, 60), price: Math.max(1, Math.min(100000, +z.price || 1)) }; }),
    hide: (p.hide || []).slice(0, 40).map(function (x) { return str_(x, 40); }),
    grants: (p.grants || []).slice(-60), denied: (p.denied || []).slice(-40), redDone: p.redDone || {} };
  put_('par:' + u, c); return c;
}
/* קוד כניסה קצר: מקלידים אותו באתר בכל מכשיר. ניחושים נחסמים אחרי 40 טעויות ב-10 דקות */
function kidCode_(u) {
  var a = get_('auth:' + u); if (a.code) return a.code;
  var c; do { c = String(parseInt(key_(12), 16) % 90000000 + 10000000); } while (get_('code:' + c));
  put_('code:' + c, { userId: u }); a.code = c; put_('auth:' + u, a); return c;
}
function byCode_(c) {
  c = String(c || '').replace(/\D/g, ''); var C = CacheService.getScriptCache(), n = +(C.get('badcode') || 0); if (n >= 40) throw 'wait';
  var x = /^\d{8}$/.test(c) && get_('code:' + c); if (!x) { C.put('badcode', String(n + 1), 600); throw 'bad_code'; }
  var pr = get_('prof:' + x.userId); if (!pr || pr.status !== 'on') throw 'not_active';
  return { ok: true, kid: x.userId + '.' + get_('auth:' + x.userId).kid };
}
function remove_(u) {
  var ac = get_('auth:' + u); if (ac && ac.code) SP_.deleteProperty('code:' + ac.code);
  [SP_, UP_].forEach(function (s) { s.getKeys().forEach(function (k) { var x = k.split(':'); if (x[1] === u && /^(auth|prof|par|wal|kid|log|logm)$/.test(x[0])) s.deleteProperty(k); }); });
}
/* ---------- הרשמה ---------- */
function class_(code) {
  code = String(code || '').toLowerCase(); if (!/^[a-z0-9]{4,12}$/.test(code)) return null;
  var ks = SP_.getKeys(); for (var i = 0; i < ks.length; i++) if (ks[i].indexOf('cls:') === 0) { var c = get_(ks[i]); if (c.code === code) return c; } return null;
}
// הנייד של בעל הכיתה, לכפתור "נרשמתי" בוואטסאפ. נמסר רק למי שהשלים הרשמה
function tell_(c) { var o = profs_().filter(function (p) { return p.cls === c.id && p.owner; })[0]; return o ? phone_((get_('par:' + o.userId) || {}).phone) : ''; }
function profs_() { return SP_.getKeys().filter(function (k) { return k.indexOf('prof:') === 0; }).map(function (k) { return get_(k); }); }
function join_(b) {
  var c = class_(b.code); if (!c) throw 'bad_code'; if (!c.open) throw 'closed';
  var ph = phone_(b.phone), parent = str_(b.parent, 30), child = str_(b.child, 20);
  if (!ph) throw 'bad_phone'; if (parent.length < 2 || child.length < 2) throw 'bad_name'; if (!b.consent) throw 'no_consent';
  var all = profs_().filter(function (p) { return p.cls === c.id; });
  if (all.some(function (p) { return p.phone === ph && p.child === child; })) return { ok: true, again: true, tell: tell_(c) };
  if (all.length >= MAX_KIDS_) throw 'full';
  var u = 'u' + key_(8);
  put_('auth:' + u, { userId: u, kid: key_(20), par: key_(20) });
  put_('prof:' + u, { userId: u, orgId: c.orgId, cls: c.id, status: 'pending', parent: parent, child: child, phone: ph, t: Date.now(), consent: today_(), cv: 2 });
  put_('par:' + u, { userId: u, mic: false, name: child, phone: ph, g: b.g === 'm' ? 'm' : 'f', label: b.label === 'אמא' ? 'אמא' : 'אבא', video: '', prizes: [], hide: [], grants: [], denied: [], redDone: {} });
  return { ok: true, tell: tell_(c) };
}
/* ---------- סיכום כיתתי בלי שמות. שאלה נכללת רק אם ענו עליה לפחות MIN_GROUP_ ילדים, כדי שלא יזהו ילד ---------- */
var MIN_GROUP_ = 3;
function agg_(A, users) {
  var o = { min: MIN_GROUP_, packs: {} };
  users.forEach(function (u) {
    for (var k in A) if (k.indexOf('kid:' + u + ':') === 0) {
      var s = JSON.parse(A[k]), id = k.split(':')[2], g = o.packs[id] = o.packs[id] || { kids: 0, back: 0, ex: 0, up: 0, q: {} }, any = false;
      for (var i in s.q) {
        var q = s.q[i]; if (!q.r && !q.w) continue; any = true;
        var t = g.q[i] = g.q[i] || { n: 0, w: 0, k: 0, x: {} }; t.n++; if (q.w) t.w++; if (q.r >= 2) t.k++; if (q.x != null) t.x[q.x] = (t.x[q.x] || 0) + 1;
      }
      if (!any) continue; g.kids++;
      if (s.ms && Object.keys(s.ms.d || {}).filter(function (d) { return s.ms.d[d][1]; }).length > 1) g.back++;
      if (s.exam && s.exam.n > 1) { g.ex++; if (s.exam.best > s.exam.first) g.up++; }
    }
  });
  for (var p in o.packs) { var G = o.packs[p]; for (var j in G.q) if (G.q[j].n < MIN_GROUP_) delete G.q[j]; if (G.ex < MIN_GROUP_) G.ex = G.up = 0; if (G.kids < MIN_GROUP_) o.packs[p] = { kids: G.kids, q: {} }; }
  return o;
}
/* ---------- ניהול ---------- */
function admin_(a, b) {
  if (a === 'load') {
    var A = SP_.getProperties(), J = function (k) { return A[k] ? JSON.parse(A[k]) : null; }, c = J('cls:c1'), kids = [], used = 0;
    for (var k in A) used += k.length + A[k].length;
    for (k in A) if (k.indexOf('prof:') === 0) {
      var p = J(k), u = p.userId, w = {}; if (p.cls !== c.id) continue;
      // למנהל מוחזר סיכום בלבד, בלי תשובות
      for (var q in A) if (q.indexOf('kid:' + u + ':') === 0) { var s = JSON.parse(A[q]), n = 0; for (var i in s.q) if (s.q[i].r >= 2) n++; w[q.split(':')[2]] = { known: n, exam: s.exam ? s.exam.best : null, pts: s.pts, st: Object.keys(s.st || {}).length, ms: s.ms || null }; }
      kids.push({ user: u, status: p.status, owner: !!p.owner, parent: p.parent, child: p.child, phone: p.phone, t: p.t, seen: p.seen || 0, packs: w, link: u + '.' + J('auth:' + u).par });
    }
    return { ok: true, cls: c, agg: agg_(A, kids.filter(function (k) { return k.status === 'on'; }).map(function (k) { return k.user; })), cat: J('cat:' + c.id) || {}, kids: kids, faults: J('faults') || [], used: used };
  }
  if (a === 'status') { var pr = get_('prof:' + b.user); if (!pr) throw 'no_user'; pr.status = b.status === 'on' ? 'on' : 'off'; put_('prof:' + b.user, pr); return { ok: true }; }
  if (a === 'remove') { var pd = get_('prof:' + b.user); if (!pd || pd.owner) throw 'no_user'; remove_(b.user); return { ok: true }; }
  if (a === 'pack') {
    if (!/^[a-z0-9-]{2,40}$/.test(b.pack) || STATES_.indexOf(b.state) < 0) throw 'bad_request';
    var m = get_('cat:c1') || {}; m[b.pack] = { state: b.state, exam: /^\d{4}-\d\d-\d\d$/.test(b.exam || '') ? b.exam : '' }; put_('cat:c1', m); return { ok: true, cat: m };
  }
  if (a === 'class') { var cl = get_('cls:c1'); cl.open = !!b.open; cl.name = str_(b.name, 40); cl.host = str_(b.host, 30); put_('cls:c1', cl); return { ok: true, cls: cl }; }
  if (a === 'clearFaults') { SP_.deleteProperty('faults'); return { ok: true }; }
  throw 'bad_action';
}
/* ---------- יומן: מקטעים, הישנים נמחקים לבד. לכיתה יומן קצר ---------- */
var LOG_CHUNK_ = 4000;
function logCfg_(pr) { return pr.owner ? { s: SP_, keep: 20 } : { s: UP_, keep: 3 }; }
function addLog_(u, pr, list) {
  var L = logCfg_(pr), mk = 'logm:' + u, m = JSON.parse(L.s.getProperty(mk) || '{"n":0}'), k = function (n) { return 'log:' + u + ':' + n; }, cur = L.s.getProperty(k(m.n)) || '', bad = [];
  list.forEach(function (e) {
    var line = JSON.stringify(e); if (line.length > 700) line = JSON.stringify({ i: e.i, t: e.t, e: String(e.e).slice(0, 20), cut: 1 });
    if (e.e === 'תקלה') bad.push({ u: u, t: e.t, m: str_(e.m, 160), at: str_(e.at, 40) });
    if (cur.length + line.length + 1 > LOG_CHUNK_) { L.s.setProperty(k(m.n), cur); m.n++; cur = ''; L.s.deleteProperty(k(m.n - L.keep)); }
    cur += line + '\n';
  });
  L.s.setProperty(k(m.n), cur); L.s.setProperty(mk, JSON.stringify(m));
  if (bad.length) put_('faults', (get_('faults') || []).concat(bad).slice(-20));
  return list.length;
}
function readLog_(u, pr) {
  var L = logCfg_(pr), m = JSON.parse(L.s.getProperty('logm:' + u) || '{"n":0}'), o = [];
  for (var n = Math.max(0, m.n - L.keep + 1); n <= m.n; n++) o.push(L.s.getProperty('log:' + u + ':' + n) || '');
  return o.join('');
}
/** מריצים פעם אחת מהעורך. אפשר להריץ שוב בלי נזק: רק משלים מה שחסר. */
function setup() {
  if (!SP_.getProperty('admin')) SP_.setProperty('admin', key_(24));
  if (!get_('cls:c1')) put_('cls:c1', { id: 'c1', orgId: 'o1', code: key_(6), name: '', host: '', open: false, t: Date.now() });
  // חומרים שכבר משחקים בהם נשארים פתוחים
  var m = get_('cat:c1') || {}; SP_.getKeys().forEach(function (k) { var x = k.split(':'); if (x[0] === 'kid' && x[2] && !m[x[2]]) m[x[2]] = { state: 'live', exam: '' }; }); put_('cat:c1', m);
  // מי שהיה לפני ההרשמה הוא הבית של בעל המשחק
  SP_.getKeys().forEach(function (k) {
    if (k.indexOf('auth:') !== 0) return; var u = k.slice(5); if (get_('prof:' + u)) return;
    var p = get_('par:' + u) || {}; p.userId = u; p.mic = true; p.g = p.g || 'f'; p.label = p.label || 'אבא'; put_('par:' + u, p);
    put_('prof:' + u, { userId: u, orgId: 'o1', cls: 'c1', status: 'on', owner: true, parent: '', child: p.name || '', phone: p.phone || '', t: Date.now() });
  });
  Logger.log('ADMIN ' + SP_.getProperty('admin')); Logger.log('CODE ' + get_('cls:c1').code);
}
