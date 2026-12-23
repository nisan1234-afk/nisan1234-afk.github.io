/**
 * שרת "המסע ממצרים". נקודת כניסה אחת: doPost עם action.
 * שמירה ב-Script Properties בלבד, ולכן אין צורך בהרשאות גוגל.
 * לכל משתמש: kid:<user>:<pack> (מצב המשחק, נכתב רק מהמשחק) ו-par:<user> (הגדרות ואישורים, נכתב רק מדף ההורה).
 */
var P_ = PropertiesService.getScriptProperties();
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function get_(k) { var v = P_.getProperty(k); return v ? JSON.parse(v) : null; }
function put_(k, o) { var s = JSON.stringify(o); if (s.length > 8500) throw 'too_big'; P_.setProperty(k, s); }
function doGet() { return out_({ ok: true, app: 'mitzrayim' }); }
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(8000);
    var b = JSON.parse(e.postData.contents), u = String(b.user || ''), pack = String(b.pack || '');
    if (!/^[a-z0-9]{3,20}$/.test(u) || !/^[a-z0-9-]{2,40}$/.test(pack)) return out_({ ok: false, err: 'bad_request' });
    var a = get_('auth:' + u), kk = 'kid:' + u + ':' + pack, pk = 'par:' + u;
    if (!a) return out_({ ok: false, err: 'no_user' });
    var kid = b.key && b.key === a.kid, par = b.key && b.key === a.par;
    if (!kid && !par) return out_({ ok: false, err: 'no_access' });
    if (b.action === 'load') return out_({ ok: true, state: get_(kk), parent: get_(pk) || {} });
    if (b.action === 'save' && kid) {
      var cur = get_(kk), s = b.state;
      if (!s || s.userId !== u) return out_({ ok: false, err: 'bad_state' });
      if (!cur || s.rev >= cur.rev) put_(kk, s);
      return out_({ ok: true, parent: get_(pk) || {} });
    }
    if (b.action === 'parent' && par) {
      var p = b.parent || {}, c = { userId: u, name: String(p.name || '').slice(0, 30), phone: String(p.phone || '').slice(0, 20),
        video: /^https:\/\//.test(p.video || '') ? String(p.video).slice(0, 300) : '',
        prizes: (p.prizes || []).slice(0, 12).map(function (z) { return { id: String(z.id).slice(0, 12), name: String(z.name).slice(0, 60), price: Math.max(1, Math.min(100000, +z.price || 1)) }; }),
        grants: (p.grants || []).slice(-60), denied: (p.denied || []).slice(-40), redDone: p.redDone || {} };
      put_(pk, c); return out_({ ok: true, parent: c });
    }
    return out_({ ok: false, err: 'bad_action' });
  } catch (x) { return out_({ ok: false, err: String(x) }); } finally { try { lock.releaseLock(); } catch (y) {} }
}
/** מריצים פעם אחת מהעורך כדי לפתוח משתמש חדש. המפתחות נשמרים בשרת ומודפסים ביומן. */
function createUser() {
  var u = 'u' + Utilities.getUuid().replace(/-/g, '').slice(0, 7), r = function () { return Utilities.getUuid().replace(/-/g, '').slice(0, 20); };
  var a = { kid: r(), par: r() }; put_('auth:' + u, a);
  Logger.log('KID ' + u + '.' + a.kid); Logger.log('PARENT ' + u + '.' + a.par);
}
