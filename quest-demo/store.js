// שכבת הנתונים של המשחק. אותו ממשק בשני מצבים:
//   firebase: הבסיס של OnRoute (Firestore עם שמירה בטלפון בלי קליטה, וכניסה אנונימית או עם Google)
//   demo:     הכל בדפדפן (localStorage), בלי שרת. משמש להדגמה ולבדיקות, ושתי לשוניות באותו דפדפן מדברות זו עם זו.
// הדפים לא יודעים באיזה מצב הם: הם עובדים רק מול הממשק הזה.

const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/';

export async function openStore({demo} = {}) {
  return demo ? localStore() : firebaseStore();
}

/* ====== Firebase ====== */
async function firebaseStore() {
  const [{initializeApp}, F, A, {firebaseConfig, ALERTS_URL}] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-firestore.js'), import(SDK + 'firebase-auth.js'), import('../firebase-config.js')]);
  const app = initializeApp(firebaseConfig);
  let db;
  try { db = F.initializeFirestore(app, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})}); }
  catch (e) { db = F.getFirestore(app); }
  const auth = A.getAuth(app);
  const withId = s => s.exists() ? Object.assign({id: s.id}, s.data()) : null;
  const q = (path, where) => where ? F.query(F.collection(db, path), F.where(where[0], where[1], where[2])) : F.collection(db, path);
  const S = {
    mode: 'firebase', alertsUrl: ALERTS_URL,
    get uid() { return auth.currentUser && auth.currentUser.uid; },
    get email() { return auth.currentUser && auth.currentUser.email; },
    get anon() { return !!(auth.currentUser && auth.currentUser.isAnonymous); },
    onUser: cb => A.onAuthStateChanged(auth, u => cb(u ? {uid: u.uid, email: u.email, anon: u.isAnonymous} : null)),
    async signInAnon() { if (!auth.currentUser) await A.signInAnonymously(auth); return auth.currentUser.uid; },
    async signInGoogle() {
      const p = new A.GoogleAuthProvider();
      try { await A.signInWithPopup(auth, p); } catch (e) { if (/popup/.test(e.code || '')) return A.signInWithRedirect(auth, p); throw e; }
    },
    signOut: () => A.signOut(auth),
    get: async path => withId(await F.getDoc(F.doc(db, path))),
    set: (path, data) => F.setDoc(F.doc(db, path), data),
    merge: (path, data) => F.setDoc(F.doc(db, path), data, {merge: true}),
    update: (path, data) => F.updateDoc(F.doc(db, path), data),
    del: path => F.deleteDoc(F.doc(db, path)),
    async add(path, data, id) { if (id) { await F.setDoc(F.doc(db, path + '/' + id), data); return id; } return (await F.addDoc(F.collection(db, path), data)).id; },
    list: async (path, where) => (await F.getDocs(q(path, where))).docs.map(withId),
    watchDoc: (path, cb) => F.onSnapshot(F.doc(db, path), s => cb(withId(s)), e => console.warn('watch', path, e.code)),
    watchColl: (path, cb, where) => F.onSnapshot(q(path, where), s => cb(s.docs.map(withId)), e => console.warn('watch', path, e.code)),
    arrayAdd: (path, field, value) => F.updateDoc(F.doc(db, path), {[field]: F.arrayUnion(value)}),
    async batch(ops) { const b = F.writeBatch(db); ops.forEach(o => o.op === 'del' ? b.delete(F.doc(db, o.path)) : b.set(F.doc(db, o.path), o.data, o.merge ? {merge: true} : {})); await b.commit(); },
    // כתיבה שלא מחכה לשרת: נשמרת בטלפון ועולה כשיש קליטה
    fire: p => { p.catch(e => console.warn('write', e.code || e)); },
  };
  return S;
}

/* ====== מצב הדגמה: הכל בדפדפן ====== */
function localStore() {
  const KEY = 'questDemoDB';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  let DB = read();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { console.warn('demo storage full'); } notify(); };
  const watchers = new Set();
  const notify = () => watchers.forEach(w => { try { w(); } catch (e) { console.error(e); } });
  window.addEventListener('storage', e => { if (e.key === KEY) { DB = read(); notify(); } });
  let me = null; try { me = JSON.parse(sessionStorage.getItem('questDemoUser') || 'null'); } catch (e) {}
  const userCbs = [];
  const setMe = u => { me = u; try { sessionStorage.setItem('questDemoUser', JSON.stringify(u)); } catch (e) {} userCbs.forEach(cb => cb(u)); };
  const segs = p => p.split('/').length;
  const children = (path, where) => Object.keys(DB).filter(k => k.startsWith(path + '/') && segs(k) === segs(path) + 1)
    .map(k => Object.assign({id: k.split('/').pop()}, DB[k]))
    .filter(d => !where || (where[1] === 'array-contains' ? (d[where[0]] || []).includes(where[2]) : d[where[0]] === where[2]));
  const clone = o => o == null ? null : JSON.parse(JSON.stringify(o));
  const later = fn => new Promise(r => setTimeout(() => r(fn()), 30));
  const S = {
    mode: 'demo', alertsUrl: '',
    get uid() { return me && me.uid; }, get email() { return me && me.email; }, get anon() { return !!(me && me.anon); },
    onUser(cb) { userCbs.push(cb); setTimeout(() => cb(me), 0); return () => {}; },
    async signInAnon() { if (!me) setMe({uid: 'u' + Math.random().toString(36).slice(2, 10), anon: true}); return me.uid; },
    async signInGoogle() { setMe({uid: 'host' + Math.random().toString(36).slice(2, 6), email: 'demo@onroute', anon: false}); },
    async signOut() { setMe(null); },
    get: path => later(() => DB[path] ? Object.assign({id: path.split('/').pop()}, clone(DB[path])) : null),
    set: (path, data) => later(() => { DB[path] = clone(data); save(); }),
    merge: (path, data) => later(() => { DB[path] = Object.assign(DB[path] || {}, clone(data)); save(); }),
    update: (path, data) => later(() => { if (!DB[path]) throw new Error('not-found'); Object.assign(DB[path], clone(data)); save(); }),
    del: path => later(() => { Object.keys(DB).filter(k => k === path || k.startsWith(path + '/')).forEach(k => delete DB[k]); save(); }),
    add: (path, data, id) => later(() => { id = id || Math.random().toString(36).slice(2, 12); DB[path + '/' + id] = clone(data); save(); return id; }),
    list: (path, where) => later(() => clone(children(path, where))),
    watchDoc(path, cb) { let last; const w = () => { const v = JSON.stringify(DB[path] || null); if (v !== last) { last = v; cb(DB[path] ? Object.assign({id: path.split('/').pop()}, clone(DB[path])) : null); } }; watchers.add(w); setTimeout(w, 0); return () => watchers.delete(w); },
    watchColl(path, cb, where) { let last; const w = () => { const v = children(path, where), s = JSON.stringify(v); if (s !== last) { last = s; cb(clone(v)); } }; watchers.add(w); setTimeout(w, 0); return () => watchers.delete(w); },
    arrayAdd: (path, field, value) => later(() => { const d = DB[path]; if (!d) throw new Error('not-found'); d[field] = d[field] || []; if (!d[field].includes(value)) d[field].push(value); save(); }),
    batch: ops => later(() => { ops.forEach(o => { if (o.op === 'del') delete DB[o.path]; else DB[o.path] = o.merge ? Object.assign(DB[o.path] || {}, clone(o.data)) : clone(o.data); }); save(); }),
    fire: p => { p.catch(e => console.warn('write', e)); },
    // כלים להדגמה בלבד
    demoReset() { DB = {}; save(); },
    demoRaw: () => DB,
  };
  return S;
}
