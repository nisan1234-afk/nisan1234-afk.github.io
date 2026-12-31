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

/* מדדים: ms={sec,n,ok,d:{תאריך:[שניות,תשובות,נכון בניסיון ראשון]}} נשמר בתוך ההתקדמות של כל חומר */
const mins=s=>s<60?(s?'פחות מדקה':'0 דקות'):s<3600?(Math.round(s/60)==1?'דקה':Math.round(s/60)+' דקות'):`${Math.floor(s/3600)}:${String(Math.floor(s%3600/60)).padStart(2,'0')} שעות`;
const dayK=n=>new Date(Date.now()-n*864e5).toLocaleDateString('en-CA');
function statW(ws){const d=[6,5,4,3,2,1,0].map(n=>{const k=dayK(n);return{k,s:ws.reduce((t,w)=>t+(w&&w.ms&&w.ms.d&&w.ms.d[k]?w.ms.d[k][0]:0),0)}}),sum=d.reduce((t,x)=>t+x.s,0),all=ws.reduce((t,w)=>t+(w&&w.ms?w.ms.sec:0),0),mx=Math.max(60,...d.map(x=>x.s));
 if(!all)return'<p class="sub">עוד אין נתוני זמן.</p>';
 return `<div class="wk7" role="img" aria-label="דקות משחק בשבעת הימים האחרונים">${d.map(x=>`<span><em>${x.s?Math.max(1,Math.round(x.s/60)):''}</em><i style="height:${x.s?Math.max(6,x.s/mx*56):2}px"></i>${new Date(x.k+'T12:00').toLocaleDateString('he-IL',{weekday:'narrow'})}</span>`).join('')}</div><p class="sub">דקות משחק ב-7 ימים · השבוע ${mins(sum)}${(n=>n==1?' ביום אחד':n?` ב-${n} ימים`:'')(d.filter(x=>x.s).length)} · בסך הכול ${mins(all)}</p>`}
const statP=(w,m)=>{const p=[];if(w.ms&&w.ms.sec)p.push('זמן: '+mins(w.ms.sec));if(w.ms&&w.ms.n)p.push(`נכון בניסיון ראשון: ${Math.round(w.ms.ok/w.ms.n*100)}% מ-${w.ms.n} תשובות`);if(w.st!=null)p.push('תחנות שהסתיימו: '+w.st);return p.join(' · ')};
