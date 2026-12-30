/* כלים משותפים לכל הדפים. {לבת|לבן} בכל טקסט מתחלף לפי ההגדרה של הילד. */
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let GEN='f';const gx=s=>String(s).replace(/\{([^{}|]*)\|([^{}|]*)\}/g,(m,f,b)=>GEN=='m'?b:f);
const gdeep=o=>typeof o=='string'?gx(o):Array.isArray(o)?o.map(gdeep):o&&typeof o=='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,gdeep(v)])):o;
const getJ=async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error('http '+r.status);return r.json()};
const post=async(o,ms=20000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const j=await(await fetch(CFG.api,{method:'POST',signal:c.signal,body:JSON.stringify(o)})).json();if(!j.ok)throw Object.assign(Error(j.err),j);return j}finally{clearTimeout(t)}};
const waNum=p=>String(p||'').replace(/\D/g,'').replace(/^0/,'972'),waURL=(p,t)=>`https://wa.me/${waNum(p)}?text=${encodeURIComponent(t)}`;
const base=()=>location.origin+location.pathname.replace(/[^/]*$/,''),dHe=d=>d?new Date(d+'T12:00').toLocaleDateString('he-IL',{weekday:'long',day:'numeric',month:'numeric'}):'';

/* מפתח להקלטה מוכנה מראש: אותו טקסט, בלי ניקוד ופיסוק, נותן תמיד אותו שם קובץ */
const vkey=s=>{let h=5381;for(const c of String(s).replace(/<[^>]*>/g,'').replace(/[\u0591-\u05C7]/g,'').replace(/[^א-ת0-9a-z]+/gi,' ').trim())h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
