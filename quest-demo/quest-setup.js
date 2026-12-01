// פרסום משחק מתבנית, ופתיחת סבב משחק חדש. משמש את הסטודיו ואת מצב ההדגמה.
import {answerHash, P, uid} from './quest-core.js';

// תבנית = משחק עם התשובות. נשמר בשני מקומות: המשחק הציבורי (עם טביעות תשובה בלבד) והתשובות (רק לצוות)
export async function publishQuest(store, qid, tpl, {staff = {}, published = true, keepRun = null} = {}) {
  const answers = {}, stations = [];
  for (const s of tpl.stations) {
    answers[s.id] = [];
    const tasks = [];
    for (let i = 0; i < (s.tasks || []).length; i++) {
      const t = s.tasks[i], pub = {type: t.type, q: t.q || ''};
      if (t.opts) pub.opts = t.opts;
      if (t.type === 'compass') { pub.target = +t.target || 0; pub.tol = +t.tol || 20; }
      if (t.alt) pub.alt = t.alt;   // חלופה כשהמקום לא נגיש
      if ((t.type === 'choice' || t.type === 'text') && t.ans != null) {
        answers[s.id][i] = t.ans;
        const alts = t.type === 'text' ? String(t.ans).split('|') : [String(t.ans)];
        pub.h = await Promise.all(alts.map(a => answerHash(qid, s.id, i, a)));
      } else answers[s.id][i] = null;
      tasks.push(pub);
    }
    stations.push({id: s.id, name: s.name, lat: +s.lat, lon: +s.lon, r: +s.r || 30, guide: s.guide || '', riddle: s.riddle || '', tasks});
  }
  const roles = Object.assign({}, staff), now = Date.now();
  const doc = {
    name: tpl.name, place: tpl.place || '', gate: tpl.gate || null, durationMin: +tpl.durationMin || 30, maxTeams: +tpl.maxTeams || 20,
    order: tpl.order || stations.map(s => s.id), safety: tpl.safety || '', stations, scoring: tpl.scoring || null,
    roles, staff: Object.keys(roles), published: !!published, activeRun: keepRun, updatedAt: now,
  };
  await store.batch([{op: 'set', path: P.quest(qid), data: doc}, {op: 'set', path: P.answers(qid), data: {answers, updatedAt: now}}]);
  return doc;
}

// סבב משחק חדש: הקבוצות, ההודעות והתמונות של הסבב הקודם נשמרים תחתיו ("משחקים קודמים")
export async function newRun(store, qid, quest) {
  const runId = new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + uid().slice(0, 5);
  const ops = [{op: 'set', path: P.run(qid, runId), data: {startAt: null, durationMin: quest.durationMin || 30, createdAt: Date.now(), by: store.email || ''}}];
  if (quest.activeRun) ops.push({op: 'set', path: P.run(qid, quest.activeRun), data: {endedAt: Date.now()}, merge: true});
  ops.push({op: 'set', path: P.quest(qid), data: {activeRun: runId, updatedAt: Date.now()}, merge: true});
  await store.batch(ops);
  return runId;
}

// מצב הדגמה: משחק מצדה מוכן, עם סבב פתוח
export async function ensureDemo(store) {
  const qid = 'masada-demo';
  let q = await store.get(P.quest(qid));
  if (!q) {
    const tpl = (await import('./masada.js')).default;
    q = await publishQuest(store, qid, tpl, {staff: {'demo@onroute': 'admin'}});
    await newRun(store, qid, q);
  }
  return qid;
}
