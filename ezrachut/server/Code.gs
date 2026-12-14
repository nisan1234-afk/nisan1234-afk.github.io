/**
 * אזרחות – תרגול לבגרות (שאלון 34271)
 * שרת Apps Script: ממשק אחד (doPost עם action), נתונים בגיליון, מפתחות ב-Script Properties.
 *
 * Script Properties:
 *   GEMINI_API_KEY  – מפתח Gemini (חובה)
 *   GEMINI_MODEL    – ברירת מחדל gemini-flash-latest
 *   TEACHER_KEY     – סיסמה לדף המורה
 *   ORG_ID          – מזהה בית הספר (ברירת מחדל aloni-habashan)
 *   SHEET_ID        – נוצר אוטומטית ב-setup()
 */

var SHEETS = { Q: 'Questions', P: 'Passages', PARTS: 'Parts', SRC: 'Sources', LOG: 'Log' };

function prop_(k, d) {
  var v = PropertiesService.getScriptProperties().getProperty(k);
  return v === null || v === '' ? d : v;
}

/* ---------- הקמה ---------- */

/** מריצים פעם אחת מהעורך: יוצר גיליון נתונים וטוען אליו את המאגר. בטוח להריץ שוב (מרענן את המאגר, לא נוגע ביומן). */
function setup() {
  var ss;
  var id = prop_('SHEET_ID', '');
  if (id) ss = SpreadsheetApp.openById(id);
  else {
    ss = SpreadsheetApp.create('אזרחות 34271 – נתוני תרגול');
    PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  }
  var org = prop_('ORG_ID', 'aloni-habashan');
  if (!prop_('TEACHER_KEY', '')) {
    PropertiesService.getScriptProperties().setProperty('TEACHER_KEY', 'civ-' + Utilities.getUuid().slice(0, 6));
  }
  // זרע המאגר: קובץ פרטי בדרייב בשם SEED_FILE_NAME (לא בקוד – בגלל זכויות על שאלוני הבגרות)
  var files = DriveApp.getFilesByName(prop_('SEED_FILE_NAME', 'civ-seed.json'));
  if (!files.hasNext()) throw new Error('לא נמצא קובץ הזרע בדרייב');
  var seed = JSON.parse(files.next().getBlob().getDataAsString('UTF-8'));
  var bank = seed.bank, SEED_CONCEPTS = seed.concepts;

  writeSheet_(ss, SHEETS.PARTS, ['orgId', 'id', 'json'],
    bank.parts.map(function (p) { return [org, p.id, JSON.stringify(p)]; }));
  var passages = Object.keys(bank.passages).map(function (k) { return [org, k, JSON.stringify(bank.passages[k])]; });
  writeSheet_(ss, SHEETS.P, ['orgId', 'id', 'json'], passages);
  writeSheet_(ss, SHEETS.Q, ['orgId', 'id', 'part', 'exam', 'active', 'json'],
    bank.questions.map(function (q) { return [org, q.id, q.part, q.exam, true, JSON.stringify(q)]; }));
  writeSheet_(ss, SHEETS.SRC, ['orgId', 'id', 'title', 'text'], [
    [org, 'jewish', 'מושגים לבגרות – מדינה יהודית (נורית)', SEED_CONCEPTS.jewish],
    [org, 'demo', 'מושגים לבגרות – עקרונות הדמוקרטיה (נורית)', SEED_CONCEPTS.demo]
  ]);
  var log = ss.getSheetByName(SHEETS.LOG);
  if (!log) {
    log = ss.insertSheet(SHEETS.LOG);
    log.appendRow(['ts', 'orgId', 'device', 'questionId', 'part', 'mode', 'score', 'max', 'weakest', 'student', 'components']);
  }
  var sh1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('גיליון1');
  if (sh1 && ss.getSheets().length > 1) ss.deleteSheet(sh1);
  CacheService.getScriptCache().remove('bank_' + org);
  Logger.log('מוכן: ' + ss.getUrl());
  Logger.log('סיסמת מורה: ' + prop_('TEACHER_KEY', ''));
  Logger.log('מפתח Gemini: ' + (prop_('GEMINI_API_KEY', '') ? 'קיים' : 'חסר – להוסיף ב-Script Properties'));
}

function writeSheet_(ss, name, header, rows) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clearContents();
  sh.getRange(1, 1, 1, header.length).setValues([header]);
  if (rows.length) sh.getRange(2, 1, rows.length, header.length).setValues(rows);
}

/* ---------- נתונים ---------- */

function ss_() { return SpreadsheetApp.openById(prop_('SHEET_ID', '')); }

function loadBank_(org) {
  var cache = CacheService.getScriptCache();
  var key = 'bank_' + org;
  var hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var ss = ss_();
  function rows(name) { return ss.getSheetByName(name).getDataRange().getValues().slice(1).filter(function (r) { return r[0] === org; }); }
  var bank = {
    parts: rows(SHEETS.PARTS).map(function (r) { return JSON.parse(r[2]); }),
    passages: {},
    questions: rows(SHEETS.Q).filter(function (r) { return r[4] === true || r[4] === 'TRUE'; }).map(function (r) { return JSON.parse(r[5]); }),
    sources: rows(SHEETS.SRC).map(function (r) { return { id: r[1], title: r[2], text: r[3] }; })
  };
  rows(SHEETS.P).forEach(function (r) { bank.passages[r[1]] = JSON.parse(r[2]); });
  try { cache.put(key, JSON.stringify(bank), 1800); } catch (e) { /* גדול מדי לקאש – בסדר */ }
  return bank;
}

/** גרסה לתלמיד: בלי המחוון. */
function publicBank_(bank) {
  return {
    parts: bank.parts,
    passages: bank.passages,
    questions: bank.questions.map(function (q) {
      var stem = q.stem || (q.sameStemAs ? (bank.questions.filter(function (x) { return x.id === q.sameStemAs; })[0] || {}).stem : '');
      return { id: q.id, part: q.part, exam: q.exam, stem: stem || '', task: q.task, passage: q.passage || '' };
    })
  };
}

/* ---------- ממשק ---------- */

function doGet(e) {
  var p = (e && e.parameter) || {};
  return route_(p.action || 'bank', p);
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'בקשה לא תקינה' }); }
  return route_(body.action, body);
}

function route_(action, p) {
  try {
    var org = p.orgId || prop_('ORG_ID', 'aloni-habashan');
    if (action === 'bank') return out_({ ok: true, data: publicBank_(loadBank_(org)) });
    if (action === 'grade') return out_({ ok: true, data: grade_(org, p) });
    if (action === 'generate') return out_({ ok: true, data: generate_(org, p) });
    if (action === 'stats') return out_({ ok: true, data: stats_(org, p) });
    if (action === 'tts') return out_({ ok: true, data: tts_(org, p) });
    if (action === 'me') return out_({ ok: true, data: { tts: ttsAllowed_(org, p.code) } });
    if (action === 'codes') return out_({ ok: true, data: codes_(org, p) });
    return out_({ ok: false, error: 'פעולה לא מוכרת' });
  } catch (err) {
    return out_({ ok: false, error: String(err.message || err) });
  }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- בדיקה ---------- */

function grade_(org, p) {
  var bank = loadBank_(org);
  var q, rubric, generated = false;
  if (p.questionId && p.questionId.indexOf('gen-') === 0) {
    var g = CacheService.getScriptCache().get(p.questionId);
    if (!g) throw new Error('השאלה שנוצרה פגה. צרו שאלה חדשה.');
    q = JSON.parse(g); rubric = q.rubric; generated = true;
  } else {
    q = bank.questions.filter(function (x) { return x.id === p.questionId; })[0];
    if (!q) throw new Error('שאלה לא נמצאה');
    rubric = q.rubric;
  }
  var part = bank.parts.filter(function (x) { return x.id === q.part; })[0];
  var stem = q.stem || (q.sameStemAs ? (bank.questions.filter(function (x) { return x.id === q.sameStemAs; })[0] || {}).stem : '');
  var passage = q.passage ? bank.passages[q.passage] : null;
  if (!p.answer && !p.image) throw new Error('לא התקבלה תשובה');

  var refs = bank.sources.map(function (s) { return '### ' + s.title + '\n' + s.text; }).join('\n\n');
  var prompt = [
    'אתה בודק בחינות בגרות באזרחות (שאלון 34271) של משרד החינוך, והוגן אבל מדויק כמו בודק אמיתי.',
    'תפקידך: לתת ציון ומשוב לתשובה של תלמיד י"ב, לפי המחוון הרשמי ולפי משקלות הרכיבים.',
    '',
    '## סוג השאלה: ' + part.name + ' (' + part.points + ' נקודות)',
    'מבנה התשובה הנדרש: ' + part.howTo,
    'משקלות: ' + JSON.stringify(part.weights) + (part.subWeights ? ' | ' + part.subWeights : ''),
    '',
    passage ? '## קטע האנסין\n' + passage.text + '\n' : '',
    stem ? '## האירוע\n' + stem + '\n' : '',
    '## המשימה\n' + q.task,
    '',
    '## המחוון' + (generated ? ' (נוצר לתרגול)' : ' (רשמי, ' + q.exam + ')'),
    JSON.stringify(rubric, null, 1),
    '',
    '## הגדרות המורה (ניסוחי ההגדרות שהתלמידים לומדים – העדף אותם בתשובה לדוגמה)',
    refs,
    '',
    '## כללי בדיקה',
    '- ההגדרה בהצגה חייבת להיות מלאה. אסור להגדיר מושג באותה מילה, ודוגמה מהאירוע אינה הצגה.',
    '- ציטוט חייב להיות מתוך הקטע/האירוע. העתקה של רוב הקטע אינה ציטוט.',
    '- הסבר טוב מקשר בין הציטוט לרכיב מסוים בהגדרה, ולא חוזר על הציטוט או על ההגדרה.',
    '- רכיב נכון שאינו במחוון אבל נכון לפי החומר – קבל אותו.',
    '- בשאלת עמדה: כל נימוק = מושג + הצגה + קישור לסוגיה שבמחלוקת. שני הנימוקים צריכים מושגים שונים.',
    '- אל תיתן ניקוד על אורך, סגנון או כתב יד.',
    p.image ? '- התשובה בתמונה בכתב יד. קודם תעתיק אותה מילה במילה לשדה transcript, ורק אז תבדוק. אם משהו לא קריא – כתוב [לא קריא] ואל תנחש.' : '',
    '',
    p.answer ? '## תשובת התלמיד\n' + p.answer : '',
    '',
    'החזר JSON בלבד, בעברית, במבנה:',
    '{"transcript": "רק אם התשובה בתמונה", "score": מספר, "max": ' + part.points + ', ' +
      '"components": [{"name": "שם הרכיב (למשל ציין/הצג/צטט/הסבר)", "got": מספר, "max": מספר, "comment": "משפט אחד: מה היה ומה חסר"}], ' +
      '"good": "מה עשית טוב – משפט אחד", "fix": "הדבר האחד הכי חשוב לתקן – משפט אחד או שניים", ' +
      '"model": "תשובה לדוגמה מלאה שמקבלת ניקוד מלא, במבנה הנדרש, בניסוח של הגדרות המורה"}',
    'הניקוד ברכיבים: max של כל רכיב = משקל באחוזים × ' + part.points + ' / 100, מעוגל לחצי נקודה. score = סכום ה-got.'
  ].join('\n');

  var parts = [{ text: prompt }];
  if (p.image) {
    var m = String(p.image).match(/^data:(image\/[a-z+]+);base64,(.*)$/);
    if (!m) throw new Error('תמונה לא תקינה');
    parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
  }
  var res = gemini_(parts, 0.2);
  var score = Number(res.score) || 0;
  var weakest = '';
  (res.components || []).forEach(function (c) {
    if (!weakest || (c.max && c.got / c.max < weakest.r)) weakest = { n: c.name, r: c.max ? c.got / c.max : 1 };
  });
  logRow_(org, p.device, q.id, q.part, p.image ? 'image' : 'text', score, part.points, weakest ? weakest.n : '', p.student, res.components);
  return res;
}

/* ---------- שאלה חדשה לתרגול ---------- */

function generate_(org, p) {
  var bank = loadBank_(org);
  var part = bank.parts.filter(function (x) { return x.id === p.part; })[0];
  if (!part) throw new Error('סוג שאלה לא מוכר');
  var topic = { jewish: 'מדינת ישראל כמדינה יהודית', demo: 'עקרונות הדמוקרטיה', regime: 'המשטר והפוליטיקה בישראל (כנסת, ממשלה, רשות שופטת, חוקה, שלטון החוק)' }[p.topic] || 'כל הנושאים';
  var examples = bank.questions.filter(function (q) { return q.part === part.id; }).slice(0, 2);
  var refs = bank.sources.map(function (s) { return '### ' + s.title + '\n' + s.text; }).join('\n\n');
  var prompt = [
    'אתה כותב שאלות לבגרות באזרחות (שאלון 34271). כתוב שאלה אחת חדשה ומקורית, בדיוק בסגנון ובמבנה של הבגרות.',
    'סוג: ' + part.name + ' (' + part.points + ' נקודות). מבנה תשובה: ' + part.howTo,
    'נושא: ' + topic + '. בחר מושג אחד מתוך הגדרות המורה שלמטה, באקראי (אל תבחר את המושג הראשון ברשימה).',
    'לא לבחור נושאים שירדו מהבחינה השנה: הרקע ההיסטורי להקמת המדינה, תפיסות דמוקרטיות ליברליות, גלובליזציה, דמוקרטיה מתגוננת.',
    part.id === 'p2' ? 'שאלת ידע: אין אירוע. משימה קצרה בנוסח "הציגו את..." או "הציגו נקודת דמיון אחת והבדל אחד בין...".' :
      part.id === 'p4s' ? 'שאלת עמדה: אירוע/סוגיה אקטואלית-מומצאת שיש בה מחלוקת אמיתית בעד ונגד, ומשימה בנוסח הבגרות.' :
        'כתוב אירוע מומצא קצר (4–6 משפטים), עם משפט אחד לפחות שאפשר לצטט כדי לזהות את המושג. אל תכתוב את שם המושג באירוע.',
    part.id === 'p3' ? 'במקרה של קטע אנסין: כתוב קטע של 8–10 משפטים ושאלה אחת עליו.' : '',
    '',
    'דוגמאות לשאלות אמיתיות מסוג זה (עם המחוון):',
    JSON.stringify(examples, null, 1),
    '',
    'הגדרות המורה:',
    refs,
    '',
    'החזר JSON בלבד: {"stem": "האירוע או הקטע (ריק בשאלת ידע)", "task": "המשימה", "rubric": {...באותו מבנה כמו בדוגמאות...}, "concept": "המושג שנבחר"}'
  ].join('\n');
  var res = gemini_([{ text: prompt }], 0.9);
  var id = 'gen-' + Utilities.getUuid().slice(0, 8);
  var q = { id: id, part: part.id, exam: 'שאלה שנוצרה לתרגול', stem: res.stem || '', task: res.task, rubric: res.rubric };
  CacheService.getScriptCache().put(id, JSON.stringify(q), 21600);
  return { id: id, part: part.id, exam: q.exam, stem: q.stem, task: q.task, passage: '' };
}

/* ---------- מורה ---------- */

function stats_(org, p) {
  if (!p.key || p.key !== prop_('TEACHER_KEY', '__none__')) throw new Error('סיסמת מורה שגויה');
  var rows = ss_().getSheetByName(SHEETS.LOG).getDataRange().getValues().slice(1).filter(function (r) { return r[1] === org; });
  var byPart = {}, weak = {}, devices = {}, byDay = {};
  rows.forEach(function (r) {
    var part = r[4];
    byPart[part] = byPart[part] || { n: 0, pct: 0 };
    byPart[part].n++; byPart[part].pct += r[7] ? r[6] / r[7] : 0;
    if (r[8]) weak[r[8]] = (weak[r[8]] || 0) + 1;
    devices[r[2]] = 1;
    var d = Utilities.formatDate(new Date(r[0]), 'Asia/Jerusalem', 'dd.MM');
    byDay[d] = (byDay[d] || 0) + 1;
  });
  Object.keys(byPart).forEach(function (k) { byPart[k].avg = Math.round(100 * byPart[k].pct / byPart[k].n); delete byPart[k].pct; });
  var students = studentReport_(rows);
  try { writeReport_(students); } catch (e) { /* הדוח בגיליון לא אמור להפיל את הדף */ }
  return { total: rows.length, students: Object.keys(devices).length, byPart: byPart, weakest: weak, byDay: byDay, byStudent: students };
}

var SKILLS = ['ציין', 'הצג', 'צטט', 'הסבר', 'טענה', 'נימוק'];

/** מאחד שמות רכיבים שהבודק מחזיר לשש מיומנויות קבועות. */
function skill_(name) {
  name = String(name || '');
  if (/צ[יי]?ט|ציטוט/.test(name)) return 'צטט';
  if (/ציין|זיהוי/.test(name)) return 'ציין';
  if (/הסבר|קישור/.test(name)) return 'הסבר';
  if (/טענה|עמדה/.test(name) && !/נימוק/.test(name)) return 'טענה';
  if (/נימוק/.test(name)) return 'נימוק';
  if (/הצג|הגדרה|הצגה/.test(name)) return 'הצג';
  return name.slice(0, 12) || 'אחר';
}

/** סיכום לכל תלמיד: כמה שאלות, ממוצע, לפי פרק ולפי מיומנות. */
function studentReport_(rows) {
  var by = {};
  rows.forEach(function (r) {
    var name = String(r[9] || '').trim(); if (!name) return;
    var st = by[name] = by[name] || { name: name, n: 0, pct: 0, parts: {}, skills: {}, last: null, photos: 0 };
    var pct = r[7] ? r[6] / r[7] : 0;
    st.n++; st.pct += pct; if (r[5] === 'image') st.photos++;
    var pp = st.parts[r[4]] = st.parts[r[4]] || { n: 0, pct: 0 }; pp.n++; pp.pct += pct;
    var t = new Date(r[0]); if (!st.last || t > st.last) st.last = t;
    try { JSON.parse(r[10] || '[]').forEach(function (c) { var k = st.skills[c.s] = st.skills[c.s] || { g: 0, m: 0 }; k.g += c.g; k.m += c.m; }); } catch (e) {}
  });
  return Object.keys(by).sort().map(function (k) {
    var st = by[k];
    var parts = {}; Object.keys(st.parts).forEach(function (p) { parts[p] = { n: st.parts[p].n, avg: Math.round(100 * st.parts[p].pct / st.parts[p].n) }; });
    var skills = {}; Object.keys(st.skills).forEach(function (s) { if (st.skills[s].m) skills[s] = Math.round(100 * st.skills[s].g / st.skills[s].m); });
    var order = Object.keys(skills).sort(function (a, b) { return skills[b] - skills[a]; });
    return { name: st.name, n: st.n, avg: Math.round(100 * st.pct / st.n), photos: st.photos, parts: parts, skills: skills,
      strong: order[0] || '', weak: order.length > 1 ? order[order.length - 1] : '',
      last: st.last ? Utilities.formatDate(st.last, 'Asia/Jerusalem', 'dd.MM HH:mm') : '' };
  });
}

/** כותב את הדוח ללשונית "דוח תלמידים" בגיליון הנתונים. */
function writeReport_(students) {
  var partNames = { p1: 'פרק 1 אירוע', p2: 'פרק 2 ידע', p3: 'פרק 3 אנסין', p4e: 'פרק 4 אירוע קצר', p4s: 'פרק 4 עמדה' };
  var head = ['שם', 'שאלות', 'ממוצע %', 'מתוכן בצילום', 'עדכון אחרון', 'חזק ב', 'לחזק']
    .concat(Object.keys(partNames).map(function (k) { return partNames[k]; }))
    .concat(SKILLS.map(function (s) { return 'מיומנות: ' + s; }));
  var rows = students.map(function (st) {
    return [st.name, st.n, st.avg, st.photos, st.last, st.strong, st.weak]
      .concat(Object.keys(partNames).map(function (k) { return st.parts[k] ? st.parts[k].avg + '% (' + st.parts[k].n + ')' : ''; }))
      .concat(SKILLS.map(function (s) { return st.skills[s] !== undefined ? st.skills[s] + '%' : ''; }));
  });
  writeSheet_(ss_(), 'דוח תלמידים', head, rows);
}

function logRow_(org, device, qid, part, mode, score, max, weakest, student, comps) {
  try {
    var compact = (comps || []).map(function (c) { return { s: skill_(c.name), g: Number(c.got) || 0, m: Number(c.max) || 0 }; });
    var lg = ss_().getSheetByName(SHEETS.LOG);
    if (!lg.getRange(1, 10).getValue()) lg.getRange(1, 10, 1, 2).setValues([['student', 'components']]);
    lg.appendRow([new Date(), org, String(device || '').slice(0, 40), qid, part, mode, score, max, weakest,
      String(student || '').trim().slice(0, 60), JSON.stringify(compact)]);
  } catch (e) { /* יומן לא אמור להפיל בדיקה */ }
}

/* ---------- קודי הקראה (התאמה – נורית מחליטה מי מקבל) ---------- */

function accessSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName('Access');
  if (!sh) { sh = ss.insertSheet('Access'); sh.appendRow(['orgId', 'code', 'label', 'tts', 'active', 'created']); }
  return sh;
}

/** מחזיר את שורת הקוד אם הוא פעיל ומקנה הקראה. */
function accessCode_(org, code) {
  if (!code) return null;
  code = String(code).trim().toLowerCase();
  var rows = accessSheet_().getDataRange().getValues().slice(1);
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (r[0] === org && String(r[1]).toLowerCase() === code && (r[4] === true || r[4] === 'TRUE') && (r[3] === true || r[3] === 'TRUE')) return r;
  }
  return null;
}

/** הקראה לכולם (TTS_FOR_ALL=true, ברירת מחדל) או רק לבעלי קוד (TTS_FOR_ALL=false). */
function ttsAllowed_(org, code) {
  return prop_('TTS_FOR_ALL', 'true') === 'true' || !!accessCode_(org, code);
}

/** ניהול קודים מדף המורה: list / add / revoke. */
function codes_(org, p) {
  if (!p.key || p.key !== prop_('TEACHER_KEY', '__none__')) throw new Error('סיסמת מורה שגויה');
  var sh = accessSheet_();
  if (p.op === 'add') {
    var code = Utilities.getUuid().replace(/-/g, '').slice(0, 6);
    sh.appendRow([org, code, String(p.label || '').slice(0, 60), true, true, new Date()]);
  } else if (p.op === 'revoke' && p.target) {
    var vals = sh.getDataRange().getValues();
    for (var i = 1; i < vals.length; i++) {
      if (vals[i][0] === org && String(vals[i][1]) === String(p.target)) sh.getRange(i + 1, 5).setValue(false);
    }
  }
  return sh.getDataRange().getValues().slice(1)
    .filter(function (r) { return r[0] === org && (r[4] === true || r[4] === 'TRUE'); })
    .map(function (r) { return { code: r[1], label: r[2] }; });
}

/* ---------- הקראת שאלות בקול ג'מיני (נשמר פעם אחת בדרייב) ---------- */

/** p.questionId + p.which ('stem' | 'passage' | 'task') + p.code. מחזיר כתובת לקובץ שמע. */
function tts_(org, p) {
  if (!ttsAllowed_(org, p.code)) throw new Error('ההקראה פתוחה רק לתלמידים שקיבלו קישור מהמורה.');
  var bank = loadBank_(org), q, text, key;
  if (String(p.questionId).indexOf('gen-') === 0) {
    var g = CacheService.getScriptCache().get(p.questionId);
    if (!g) throw new Error('השאלה פגה. צרו שאלה חדשה.');
    q = JSON.parse(g);
  } else {
    q = bank.questions.filter(function (x) { return x.id === p.questionId; })[0];
  }
  if (!q) throw new Error('שאלה לא נמצאה');
  if (p.which === 'passage') {
    if (!q.passage || !bank.passages[q.passage]) throw new Error('אין קטע');
    text = bank.passages[q.passage].title + '. ' + bank.passages[q.passage].text; key = 'passage-' + q.passage;
  } else if (p.which === 'stem') {
    var base = q.sameStemAs || q.id;
    var bq = q.sameStemAs ? bank.questions.filter(function (x) { return x.id === base; })[0] : q;
    text = bq && bq.stem; key = 'stem-' + base;
  } else {
    text = q.task; key = 'task-' + q.id;
  }
  if (!text) throw new Error('אין טקסט להקראה');
  var base = org + '__' + key, name = base + '.wav';

  // מחזירים את השמע עצמו (לא קישור לדרייב – טלפונים לא מנגנים קישור כזה)
  var folder = ttsFolder_();
  var mp3 = folder.getFilesByName(base + '.mp3');
  if (mp3.hasNext()) return { audio: dataUrl_(mp3.next().getBlob(), 'audio/mpeg') };
  var found = folder.getFilesByName(name);
  if (found.hasNext()) return { audio: dataUrl_(found.next().getBlob(), 'audio/wav') };

  // מגבלה יומית על הקלטות חדשות, כדי שלא יהיו הפתעות בחשבון
  var day = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyyMMdd');
  var props = PropertiesService.getScriptProperties();
  var used = Number(props.getProperty('TTS_COUNT_' + day) || 0);
  if (used >= Number(prop_('TTS_DAILY_MAX', '150'))) throw new Error('הגענו למכסת ההקראות היומית. נסו מחר.');
  props.setProperty('TTS_COUNT_' + day, String(used + 1));

  // טקסט ארוך (קטע אנסין) מוקלט בחלקים ומחובר לקובץ אחד
  var chunks = splitForTts_(text, 600), pcm = [];
  for (var c = 0; c < chunks.length; c++) {
    var part = geminiTts_(chunks[c]);
    for (var b = 0; b < part.length; b++) pcm.push(part[b]);
  }
  var blob = Utilities.newBlob(wav_(downsample_(pcm), 16000), 'audio/wav', name);
  folder.createFile(blob);
  return { audio: dataUrl_(blob, 'audio/wav') };
}

function splitForTts_(text, max) {
  var sentences = String(text).replace(/\r/g, '').split(/(?<=[.!?:])\s+|\n+/);
  var out = [], cur = '';
  sentences.forEach(function (s) {
    s = s.trim(); if (!s) return;
    if (cur && (cur + ' ' + s).length > max) { out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s;
  });
  if (cur) out.push(cur);
  return out;
}

function ttsFolder_() {
  var n = prop_('TTS_FOLDER_NAME', 'אזרחות 34271 – הקראות');
  var it = DriveApp.getFoldersByName(n);
  return it.hasNext() ? it.next() : DriveApp.createFolder(n);
}

function dataUrl_(blob, mime) { return 'data:' + mime + ';base64,' + Utilities.base64Encode(blob.getBytes()); }

/** 24kHz → 16kHz (PCM 16-bit), כדי שהקובץ יהיה קטן יותר לטלפון. */
function downsample_(bytes) {
  var n = Math.floor(bytes.length / 2), out = [], ratio = 1.5;
  for (var i = 0; i * ratio < n - 1; i++) {
    var j = Math.floor(i * ratio) * 2;
    out.push(bytes[j], bytes[j + 1]);
  }
  return out;
}

function geminiTts_(text) {
  var key = prop_('GEMINI_API_KEY', '');
  var models = [prop_('TTS_MODEL', 'gemini-3.1-flash-tts-preview'), 'gemini-2.5-flash-preview-tts'];
  var payload = {
    contents: [{ parts: [{ text: 'הקרא בעברית תקנית, בקול ברור וחם של מורה, בקצב רגוע ומעט איטי, עם הפסקות קצרות בין משפטים. הקרא רק את הטקסט הבא, בלי להוסיף מילים:\n\n' + text }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: prop_('TTS_VOICE', 'Kore') } } } }
  };
  var lastCode = 0;
  for (var m = 0; m < models.length; m++) {
    for (var attempt = 0; attempt < 2; attempt++) {
      var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + models[m] + ':generateContent', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { 'x-goog-api-key': key }, payload: JSON.stringify(payload)
      });
      lastCode = r.getResponseCode();
      if (lastCode === 200) {
        var j = JSON.parse(r.getContentText());
        var part = (((j.candidates || [])[0] || {}).content || {}).parts || [];
        for (var i = 0; i < part.length; i++) if (part[i].inlineData) return Utilities.base64Decode(part[i].inlineData.data);
        throw new Error('לא התקבל שמע');
      }
      if (lastCode === 404 || lastCode === 400) break; // מודל לא זמין – לנסות את הבא
      if (lastCode === 429 || lastCode >= 500) { Utilities.sleep(4000); continue; }
      break;
    }
  }
  throw new Error(lastCode === 429 ? 'יש עומס על ההקראה. נסו שוב בעוד דקה.' : 'ההקראה נכשלה (' + lastCode + ')');
}

/** עוטף PCM 16-bit מונו בכותרת WAV. */
function wav_(pcm, rate) {
  var len = pcm.length, h = [];
  function s(str) { for (var i = 0; i < str.length; i++) h.push(str.charCodeAt(i)); }
  function u32(v) { h.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255); }
  function u16(v) { h.push(v & 255, (v >> 8) & 255); }
  s('RIFF'); u32(36 + len); s('WAVE'); s('fmt '); u32(16); u16(1); u16(1); u32(rate); u32(rate * 2); u16(2); u16(16); s('data'); u32(len);
  var head = h.map(function (b) { return b > 127 ? b - 256 : b; });
  return head.concat(pcm);
}

/* ---------- Gemini ---------- */

function gemini_(parts, temperature) {
  var key = prop_('GEMINI_API_KEY', '');
  if (!key) throw new Error('חסר מפתח Gemini בהגדרות השרת');
  var model = prop_('GEMINI_MODEL', 'gemini-flash-latest');
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent';
  var payload = {
    contents: [{ role: 'user', parts: parts }],
    generationConfig: { temperature: temperature, responseMimeType: 'application/json' }
  };
  for (var attempt = 0; attempt < 3; attempt++) {
    var r = UrlFetchApp.fetch(url, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-goog-api-key': key }, payload: JSON.stringify(payload)
    });
    var code = r.getResponseCode();
    if (code === 200) {
      var j = JSON.parse(r.getContentText());
      var txt = (((j.candidates || [])[0] || {}).content || {}).parts;
      txt = txt ? txt.map(function (x) { return x.text || ''; }).join('') : '';
      txt = txt.replace(/^```json\s*|```\s*$/g, '');
      return JSON.parse(txt);
    }
    if (code === 429 || code >= 500) { Utilities.sleep(4000 * (attempt + 1)); continue; }
    throw new Error('שגיאה מהבודק (' + code + ')');
  }
  throw new Error('יש עומס על הבודק. נסו שוב בעוד דקה.');
}

/** בדיקה מהעורך: מריצים ורואים ביומן שהכול עובד. */
function testGrade() {
  var r = grade_(prop_('ORG_ID', 'aloni-habashan'), {
    questionId: 'w86-2b', device: 'test',
    answer: 'ציין: הזכות לפרטיות. הצג: זכותו של אדם לחיות בלי חדירה לחייו ולגופו בלי הסכמתו. צטט: "המצלמות יתעדו אותם גם במצבים שאינם קשורים בבחינה עצמה". הסבר: המצלמות יחדרו לחיי התלמידים בלי הסכמתם.'
  });
  Logger.log(JSON.stringify(r, null, 1));
}

/** מריצים פעם אחת: יוצר את תיקיית ההקראות בדרייב (מבקש הרשאת כתיבה לדרייב). */
function prepareTts() { Logger.log('תיקיית הקראות: ' + ttsFolder_().getUrl()); }
