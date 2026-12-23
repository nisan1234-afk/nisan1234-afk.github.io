'use strict';
const $=s=>document.querySelector(s),app=$('#app'),I=n=>`img/${n}.webp`;
let P,S,srv={},run=null;
const today=()=>new Date().toLocaleDateString('en-CA'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
/* ---------- שמירה: במכשיר, ובשרת אם יש קישור אישי ---------- */
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const hash=new URLSearchParams(location.hash.slice(1));let who=hash.get('k')||LS.get('mz:who')||'';if(hash.get('k'))LS.set('mz:who',who);
const user=()=>who.split('.')[0]||'local',key=()=>`mz:${user()}:${CFG.pack}`;
const fresh=()=>({rev:0,userId:user(),pack:CFG.pack,pts:0,spent:0,round:0,q:{},st:{},vid:{},red:[],checks:[],applied:[],exam:null});
async function api(o){if(!CFG.api||!who)throw 0;const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(CFG.api,{method:'POST',signal:c.signal,body:JSON.stringify({user:user(),key:who.split('.')[1]||'',pack:CFG.pack,...o})});const j=await r.json();if(!j.ok)throw j;return j}finally{clearTimeout(t)}}
/* ---------- יומן: כל אירוע נשמר במכשיר ונשלח לשרת עם השמירה ---------- */
const VER='7',lk=()=>key()+':log';let L=[],ln=0;
function ev(e,o={}){if(!S)return;L.push({i:Date.now().toString(36)+(ln++%36).toString(36),t:Date.now(),e,...o,b:S.pts-S.spent});L=L.slice(-300);LS.set(lk(),L);if(e!='שמירה נכשלה'){clearTimeout(sv);sv=setTimeout(push,1500)}}
addEventListener('error',e=>ev('תקלה',{m:String(e.message).slice(0,160),at:String(e.filename).split('/').pop()+':'+e.lineno}));
addEventListener('unhandledrejection',e=>ev('תקלה',{m:String(e.reason&&e.reason.message||e.reason).slice(0,160)}));
let sv,saving=false;function save(){S.rev++;LS.set(key(),S);clearTimeout(sv);sv=setTimeout(push,900)}
async function push(){if(saving){sv=setTimeout(push,1500);return}saving=true;const out=L.slice(0,60);try{const j=await api({action:'save',state:S,log:out});if(j.logged){L=L.slice(out.length);LS.set(lk(),L);if(L.length)sv=setTimeout(push,1500)}if(j.parent)srv=j.parent;LS.set(key()+':p',srv);if(merge())save()}catch(e){ev('שמירה נכשלה',{m:String(e&&(e.err||e.message)||e).slice(0,80)})}saving=false}
addEventListener('pagehide',()=>{if(CFG.api&&who&&S)navigator.sendBeacon(CFG.api,JSON.stringify({user:user(),key:who.split('.')[1]||'',pack:CFG.pack,action:'save',state:S}))});
function merge(){let ch=false;for(const a of srv.grants||[])if(!S.applied.includes(a.id)){S.applied.push(a.id);S.pts+=+a.pts||0;ev('מתנה מאבא',{p:+a.pts});if(a.q)mark(a.q,true);ch=true;toast(a.q?`אבא בדק ואישר! עוד ${a.pts} נקודות`:`מתנה מאבא: ${a.pts} נקודות`)}return ch}
const bal=()=>S.pts-S.spent,prizes=()=>(srv.prizes&&srv.prizes.length?srv.prizes:P.prizes);
const known=id=>((S.q[id]||{}).r||0)>=2,ids=()=>Object.keys(P.q),knowN=()=>ids().filter(known).length;
function mark(id,ok){const q=S.q[id]=S.q[id]||{r:0,w:0};if(ok){if(q.rd!==S.round||q.r===0){q.r=Math.min(3,q.r+1);q.rd=S.round}}else{q.w++;q.r=0;q.rd=S.round}}
function award(id,n){const q=S.q[id]=S.q[id]||{r:0,w:0};const rp=P.points.repeat||{full:5,help:2,max:4};
 // פעם ראשונה ביום: ניקוד מלא. אחר כך ניקוד חזרה, עד תקרה יומית לשאלה
 if(q.d!==today()){q.d=today();q.n=1}else{if((q.n||1)>=rp.max)return 0;q.n=(q.n||1)+1;n=n>P.points.second?rp.full:rp.help}
 S.pts+=n;return n}
/* ---------- קול, צלילים וקונפטי ---------- */
let AC;function tone(ns){try{AC=AC||new(window.AudioContext||webkitAudioContext)();AC.resume();ns.forEach(([f,t,d=.18,v=.16])=>{const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+t;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.015);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(AC.destination);o.start(n);o.stop(n+d+.05)})}catch(e){}}
const snd={ok:()=>tone([[523,0],[659,.09],[784,.18,.3]]),no:()=>tone([[300,0,.2,.1],[250,.14,.25,.1]]),tap:()=>tone([[600,0,.06,.07]]),win:()=>tone([[523,0],[659,.12],[784,.24],[1047,.36,.5],[784,.5],[1047,.62,.7]])};
function speak(t){if(!('speechSynthesis'in window))return;speechSynthesis.cancel();const s=t.replace(/[\u0591-\u05BD\u05BF-\u05C7]/g,'').replace(/(^|\s)ה'(?=[\s,.?:]|$)/g,'$1השם').replace(/אלהים/g,'אלוקים');const u=new SpeechSynthesisUtterance(s);u.lang='he-IL';u.rate=.88;const v=speechSynthesis.getVoices().find(v=>/^(he|iw)/.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}
let tch;const hush=()=>{clearTimeout(tch);try{speechSynthesis.cancel()}catch(e){}};
const fx=$('#fx'),fc=fx.getContext('2d');let ps=[],fr;function confetti(n=70){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;fx.width=innerWidth;fx.height=innerHeight;const c=['#e4573d','#f6b93b','#0f8a94','#7cc6a4','#fff'];for(let i=0;i<n;i++)ps.push({x:innerWidth/2+(Math.random()-.5)*160,y:innerHeight*.42,vx:(Math.random()-.5)*11,vy:-Math.random()*13-3,r:Math.random()*6,s:6+Math.random()*7,c:c[i%5],l:95});if(!fr)step()}
function step(){fc.clearRect(0,0,fx.width,fx.height);ps=ps.filter(p=>p.l-->0);for(const p of ps){p.vy+=.38;p.x+=p.vx;p.y+=p.vy;p.r+=.15;fc.save();fc.translate(p.x,p.y);fc.rotate(p.r);fc.fillStyle=p.c;fc.globalAlpha=Math.min(1,p.l/25);fc.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);fc.restore()}fr=ps.length?requestAnimationFrame(step):0}
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(tt);tt=setTimeout(()=>e.className='',3200)}
/* ---------- מסכים ---------- */
function view(h){hush();stopRec();app.innerHTML=h}
const on=(s,f)=>app.querySelectorAll(s).forEach((e,i)=>e.onclick=v=>f(e,i,v));
const pl=n=>`<bdi dir="ltr">+${n}</bdi>`;
const chip=()=>`<span class="chip" aria-label="נקודות"><img src="${I('p_coin')}" alt=""><span class="n">${bal()}</span></span>`;
const stars=n=>`<span class="stars" aria-label="${n} כוכבים">${'★'.repeat(n)}<i>${'★'.repeat(3-n)}</i></span>`;
function splash(){view(`<section class="scr splash"><div class="box"><h1>המסע ממצרים</h1><p>${srv.name?`שלום ${esc(srv.name)}! `:''}${S.round?'ממשיכים במסע?':'חמש תחנות, הרבה נקודות ופרסים אמיתיים.'}</p><button class="btn" id="go">${S.round?'ממשיכים':'יוצאים לדרך'}</button></div></section>`);const sn=snap();if(sn){$('#go').insertAdjacentHTML('beforebegin',`<button class="btn t" id="rs" style="margin-bottom:14px">להמשיך ${sn.exam?'את המבחן':'את '+(sn.sid=='fix'?'החיזוק':'התחנה')} מאיפה שהפסקת</button>`);$('#go').textContent='למפה';on('#rs',()=>{snd.tap();resume(sn)})}
 on('#go',()=>{snd.tap();map()})}
function map(){const nx=P.stations.find(s=>!(S.st[s.id]||0));
 view(`<section class="scr map"><div class="bar"><div class="know" aria-label="שאלות שאת כבר יודעת"><b><i style="width:${knowN()/ids().length*100}%"></i></b>יודעת ${knowN()} מתוך ${ids().length}</div>${chip()}</div>${weakIds().length?`<button class="fixb" id="wk">לחזק ${weakIds().length===1?'שאלה אחת':weakIds().length+' שאלות'}</button>`:''}
 <div class="art"><div class="in"><img class="bg" src="${I('map')}" alt="">${P.stations.map((s,i)=>`<button class="node ${S.st[s.id]?'done':''} ${s===nx?'next':''}" style="left:${s.x}%;top:${s.y}%"><span class="dot">${i+1}</span><span class="lb">${s.name}</span>${S.st[s.id]?stars(S.st[s.id]):''}</button>`).join('')}</div></div>
 <div class="dock"><button class="btn t" id="ex">המבחן הגדול</button><button class="btn" id="sh"><img src="${I('p_gift')}" alt="">הפרסים שלי</button></div></section>`);
 const a=app.querySelector('.art'),n=app.querySelector('.in');const fit=()=>{const w=a.clientWidth,h=a.clientHeight,r=756/1344,W=Math.max(w,h*r);n.style.width=W+'px';n.style.height=Math.max(h,W/r*.7)+'px'};fit();onresize=()=>n.isConnected&&fit();
 on('.node',(e,i)=>{snd.tap();station(P.stations[i])});on('#sh',()=>{snd.tap();shop()});on('#ex',()=>{snd.tap();examIntro()});on('#wk',()=>{snd.tap();fixRun(weakIds())})}
const plg=()=>`<div class="plgrid">${P.plagues.map((p,i)=>`<img src="${I('p_'+p[0])}" alt="" style="animation-delay:${-i*.4}s">`).join('')}</div>`;
const hero=(s,tall,inner='')=>`<div class="hero ${tall?'tall':''} ${s.img=='plagues'?'plg':''}">${s.img=='plagues'?plg():`<img class="pic" src="${I(s.img)}" alt="">`}${inner}</div>`;
const barX=()=>`<div class="bar"><button class="round" id="x" aria-label="חזרה למפה">✕</button>${chip()}</div>`;
function station(s){const v=CFG.videos[s.id];view(`<section class="scr st">${hero(s,1,barX())}<div class="body mid"><h1 style="font-size:40px;color:var(--coral2)">${s.name}</h1><p class="q" style="font-size:22px">${s.intro}</p>${v?`<button class="btn t" id="v">▶ קודם סרטון קצר${S.vid[s.id]?'':' '+pl(P.points.video)}</button>`:''}<button class="btn" id="g">מתחילים</button></div></section>`);
 on('#x',map);on('#v',()=>video(s,()=>station(s)));on('#g',()=>start(s))}
// הסרטון נפתח כשכבה מעל המסך, ולכן אפשר לצפות באמצע שאלה בלי לאבד את המקום
function video(s,after){hush();stopRec();const src=CFG.videos[s.id],d=document.createElement('section');d.className='scr vid';d.style.zIndex=40;d.innerHTML=`<button class="round x" aria-label="סגירה וחזרה">✕</button><video src="${src}" controls autoplay playsinline></video>`;app.append(d);const v=d.querySelector('video'),close=()=>{v.pause();d.remove();if(after)after()};d.querySelector('.x').onclick=()=>{ev('סגירת סרטון',{st:s.id,m:Math.round(v.currentTime)+' שניות'});close()};v.onerror=()=>ev('סרטון לא נטען',{st:s.id});ev('פתיחת סרטון',{st:s.id,q:run&&run.id||undefined});v.onended=()=>{if(!S.vid[s.id]){S.vid[s.id]=1;S.pts+=P.points.video;snd.ok();toast(`צפית עד הסוף! קיבלת ${P.points.video} נקודות`);upChip()}ev('סרטון עד הסוף',{st:s.id});save();close()}}
const upChip=()=>app.querySelectorAll('.chip .n').forEach(e=>e.textContent=bal());
// הסרטון שמתאים לשאלה: של התחנה הנוכחית, ואם אין לה סרטון, של התחנה שבה השאלה נלמדת
const vidFor=id=>P.stations.find(x=>CFG.videos[x.id]&&x.id==run.s.id)||P.stations.find(x=>CFG.videos[x.id]&&x.items.includes(id));
function start(s){ev('התחלת תחנה',{st:s.id});S.round++;let it=s.items;run={s,list:s.id=='s5'||s.fix?shuf(it):[...it],i:0,total:it.length,ok:0,first:0,pts:0,exam:false,seen:{}};save();ask()}
const weakIds=()=>ids().filter(i=>{const q=S.q[i];return q&&q.w&&(q.r||0)<2});
const fixSt=l=>({id:'fix',fix:1,name:'חיזוק',img:'s2',token:'p_frog',goal:'p_gift',items:l});
function fixRun(l){start(fixSt(l.slice(0,8)))}
function examIntro(){const s={id:'exam',name:'המבחן הגדול',img:'s5'};view(`<section class="scr st">${hero(s,1,barX())}<div class="body mid"><h1 style="font-size:40px;color:var(--coral2)">המבחן הגדול</h1><p class="q" style="font-size:22px">כל ${ids().length} השאלות, בלי רמזים. את ההסברים תקבלי בסוף. ציון ${P.points.examPass} ומעלה נותן בונוס של ${P.points.exam} נקודות.</p>${S.exam?`<p class="sub">הציון הכי טוב שלך: ${S.exam.best}</p>`:''}<button class="btn" id="g">אני מוכנה</button></div></section>`);on('#x',map);const sn=snap(),re=sn&&sn.exam;if(re){$('#g').insertAdjacentHTML('beforebegin',`<button class="btn t" id="rs">להמשיך את המבחן (${sn.i} מתוך ${sn.total})</button>`);$('#g').textContent='להתחיל מבחן חדש';on('#rs',()=>resume(sn))}
 on('#g',()=>{ev('התחלת מבחן');S.round++;const it=shuf(ids());run={s:stOf('exam'),list:it,i:0,total:it.length,ok:0,first:0,pts:0,exam:true,seen:{}};save();ask()})}
/* ---------- שמירת מהלך: רענון של הדף לא מוחק תחנה או מבחן ---------- */
const rk=()=>key()+':run',stOf=id=>id=='exam'?{id:'exam',name:'המבחן הגדול',img:'s5',token:'c_miriam',goal:'p_gift'}:id=='fix'?fixSt([]):P.stations.find(x=>x.id==id);
function keep(){LS.set(rk(),{sid:run.s.id,list:run.list,i:run.i,total:run.total,ok:run.ok,first:run.first,pts:run.pts,exam:run.exam,seen:run.seen,miss:run.miss,wrong:run.wrong,n:run.n,mi:run.mi,t:Date.now()})}
const drop=()=>{try{localStorage.removeItem(rk())}catch(e){}};
function snap(){const x=LS.get(rk());return x&&x.i>0&&x.i<x.list.length&&Date.now()-x.t<864e5&&x.list.every(q=>P.q[q])&&stOf(x.sid)?x:null}
function resume(x){run={...x,s:stOf(x.sid)};ev('המשך מאיפה שהפסיקה',{st:x.sid,m:x.i+' מתוך '+x.total});ask()}
const pimg=(n)=>n=='bush'?'img/s2.webp':I(n);
function trail(){const p=Math.min(1,run.ok/run.total),s=run.s;return `<div class="trail"><div class="ln"></div><img class="gl" src="${pimg(s.goal)}" ${s.goal=='bush'?'style="object-position:78% 60%"':''} alt=""><img class="tk ${s.token[0]=='c'?'round-tk':''}" src="${I(s.token)}" alt="" style="right:calc(34px + (100% - 128px)*${p})"></div>`}
function ask(){if(run.i>=run.list.length)return finish();const id=run.list[run.i],q=P.q[id];run.id=id;run.q=q;run.tries=0;run.bad=[];keep();run.how='choice';run.pick={};
 view(`<section class="scr st">${hero(run.s,0,barX()+trail())}<div class="body" id="bd"></div></section>`);on('#x',()=>{if(run.i==0||confirmLeave()){ev('יציאה באמצע',{st:run.s.id,q:id});map()}});draw()}
let leaveT=0;function confirmLeave(){if(Date.now()-leaveT<4000)return true;leaveT=Date.now();toast('לצאת באמצע? לחצי שוב על ✕. הנקודות נשמרות.');return false}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const mic=`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="#fff"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22"/></svg>`;
const lead=t=>`<div class="lead"><span>${t} · ${Math.min(run.ok+1,run.total)} מתוך ${run.total}</span><span class="two2">${!run.exam&&vidFor(run.id)?'<button class="say" id="vq">▶ סרטון</button>':''}<button class="say" id="mu" aria-label="הקראת ההסברים" title="הקראה">${say$()?"🗣️":"🔇"}</button><button class="say" id="sp" aria-label="להקריא את השאלה">🔊</button></span></div>`;
const ttl={open:'שאלה',tf:'נכון או לא נכון?',order:'לפי הסדר',who:'מי אמר למי?'};
function draw(mode){const q=run.q,b=$('#bd');let h=lead(ttl[q.t]);h+=q.t=='who'?`<div class="bub">"${q.q}"</div>`:`<p class="q">${q.q}</p>`;
 if(q.t=='tf')h+=`<div class="tf"><button class="btn t" data-v="1">נָכוֹן</button><button class="btn" data-v="0">לֹא נָכוֹן</button></div>`;
 else if(SR&&mode!='choice')h+=`<button class="mic" id="mic" aria-label="לענות בקול">${mic}</button><p class="heard" id="hd"></p><p class="cap" id="cp">${q.t=='who'?'לחצי ואמרי: מי אמר, ולמי':q.t=='order'?'לחצי ואמרי את כל המכות לפי הסדר':'לחצי וענֵי בקול'} ${pl(P.points.voice)}</p><button class="link" id="ch">${q.t=='order'?'לסדר עם האצבע':'לבחור תשובה'} ${pl(P.points.choice)}</button>`;
 else h+=choices(q);
 b.innerHTML=h;b.scrollTop=0;
 on('#mu',e=>{LS.set('mz:mute',say$()?1:0);hush();e.textContent=say$()?'🗣️':'🔇';toast(say$()?'ההסברים יוקראו בקול':'ההסברים לא יוקראו')});
 on('#vq',()=>video(vidFor(run.id)));
 on('#sp',()=>speak(q.t=='who'?q.q+'. מי אמר למי?':q.t=='tf'?'נכון או לא נכון? '+q.q:q.q));
 on('.tf .btn',e=>{run.how='choice';judge({r:(e.dataset.v=='1')===q.v?'yes':'no'})});
 on('#mic',listen);on('#ch',()=>{snd.tap();draw('choice')});bindChoices(q)}
const pic=k=>{const p=P.people[k];return p.img?`<img src="${I(p.img)}" alt="">`:k=='hashem'?`<span class="ic light">ה'</span>`:`<span class="ic">${p.e||'👤'}</span>`};
function choices(q){if(q.t=='open'){run.opts=run.opts&&run.oid==run.id?run.opts:shuf([q.ok,...q.no]);run.oid=run.id;return run.opts.map(o=>`<button class="opt" data-o="${esc(o)}">${o}</button>`).join('')}
 if(q.t=='order'){run.ord=run.ord&&run.oid==run.id?run.ord:shuf(P.plagues);run.oid=run.id;run.done=run.done||0;run.done=0;return `<div class="row7">${P.plagues.map((_,i)=>`<span>${i+1}</span>`).join('')}</div><div class="pls">${run.ord.map(p=>`<button class="pl" data-p="${p[0]}"><img src="${I('p_'+p[0])}" alt="">${p[1]}</button>`).join('')}</div>`}
 const st=run.pick.from?2:1,cor=st==1?q.from:q.to,ops=shuf([cor,...(st==1?q.no:q.no2).filter(k=>!run.bad.includes(st+k))]);
 return `<div class="slots"><span class="slot ${st==1?'now':'ok'}">${st==1?'מי אמר?':P.people[q.from].n}</span>אֶל<span class="slot ${st==2?'now':''}">למי?</span></div><div class="ppl">${ops.map(k=>`<button class="pp" data-k="${k}">${pic(k)}${P.people[k].n}</button>`).join('')}</div>`}
function bindChoices(q){on('.opt',e=>{run.how='choice';const ok=e.dataset.o==q.ok;if(!ok)e.classList.add('bad');judge({r:ok?'yes':'no'},e)});
 on('.pp',e=>{run.how='choice';const st=run.pick.from?2:1;if(e.dataset.k==(st==1?q.from:q.to)){if(st==1){snd.tap();run.pick.from=1;draw('choice')}else judge({r:'yes'})}else{run.bad.push(st+e.dataset.k);e.classList.add('bad');judge({r:'no'},e)}});
 on('.pl',e=>{if(e.classList.contains('used'))return;run.how='choice';if(e.dataset.p==P.plagues[run.done][0]){snd.tap();e.classList.add('used');const s=app.querySelectorAll('.row7 span')[run.done];s.className='f';s.innerHTML=`<img src="${I('p_'+e.dataset.p)}" alt="">`;if(++run.done==P.plagues.length)judge({r:'yes'})}else{e.classList.add('shake');setTimeout(()=>e.classList.remove('shake'),400);judge({r:'no'},e)}})}
/* ---------- הקלטה: זיהוי הדיבור המובנה בדפדפן ---------- */
let rec=null;function stopRec(){if(rec){const r=rec;rec=null;try{r.abort()}catch(e){}}}
function listen(){hush();const m=$('#mic'),hd=$('#hd'),cp=$('#cp');if(rec){rec.stop();return}
 const r=rec=new SR();r.lang='he-IL';r.interimResults=true;r.maxAlternatives=5;r.continuous=run.q.t=='order'||run.q.t=='open';let alts=[''],err='',quiet;
 r.onstart=()=>{m.classList.add('on');cp.textContent='אני מקשיבה... לחצי שוב כשסיימת'};
 r.onresult=e=>{let a=[''];for(const x of e.results){const o=[...x].map(y=>y.transcript);if(a[0].trim()&&o[0].trim().startsWith(a[0].trim())){a=o;continue}a=a.length*o.length<=60?a.flatMap(p=>o.map(t=>p+' '+t)):a.map(p=>p+' '+o[0])}alts=a;hd.textContent=a[0].trim();clearTimeout(quiet);quiet=setTimeout(()=>{try{r.stop()}catch(e){}},2600)};
 r.onerror=e=>{err=e.error};
 r.onend=()=>{clearTimeout(quiet);if(rec!==r)return;rec=null;m.classList.remove('on');
  if(err=='not-allowed'||err=='service-not-allowed'){ev('מיקרופון חסום',{m:err});cp.textContent='המיקרופון חסום. אפשר לבחור תשובה, או לבקש מאבא לאשר מיקרופון.';return}
  if(!alts[0].trim())ev('לא נשמע',{q:run.id,m:err||'שקט'});
  if(!alts[0].trim()){cp.textContent=err=='network'?'אין חיבור לזיהוי הקול. אפשר לבחור תשובה.':'לא שמעתי טוב. ננסה שוב? לא ירדו נקודות.';return}
  run.how='voice';run.said=alts[0].trim();const x=Check.run(P,run.q,alts);if(x.r=='none'){ev('לא הובן',{q:run.id,said:run.said.slice(0,120)});cp.textContent='לא בטוחה שהבנתי. ננסה שוב? לא ירדו נקודות.';return}judge(x)};
 try{r.start()}catch(e){rec=null}}
/* ---------- שיפוט ---------- */
function sheet(c,h){const d=document.createElement('div');d.className='sheet '+c;d.innerHTML=h;app.firstElementChild.append(d);return d}
const say$=()=>LS.get('mz:mute')!==1,teach=t=>{clearTimeout(tch);if(say$())tch=setTimeout(()=>speak(t),500)};
const praise=['מצוין!','איזה יופי!','נכון מאוד!','כל הכבוד!','ידעת!'];
const full=q=>q.t=='who'?`${P.people[q.from].n} אֶל ${P.people[q.to].n}${q.note?` (${q.note})`:''}`:q.a;
function judge(x,el){const q=run.q,id=run.id,re=run.seen[id];
 if(x.r=='yes'){const n=run.tries||re?P.points.second:P.points[run.how];if(!run.tries&&!re){mark(id,true);run.first++}const g=award(id,n);run.pts+=g;run.ok++;ev('נכון',{q:id,how:run.how,try:run.tries+1,said:run.how=='voice'?run.said.slice(0,120):undefined,p:g,ex:run.exam?1:undefined});save();snd.ok();confetti();const cn=app.querySelector('.chip .n');if(cn)cn.textContent=bal();
  const tk=app.querySelector('.tk');if(tk)tk.style.right=`calc(34px + (100% - 128px)*${run.ok/run.total})`;
  const d=sheet('',`<h2>${praise[Math.random()*5|0]}</h2><p class="ans">${full(q)}</p>${run.exam?'':`<p>${q.why}</p>`}${g?`<div class="pts"><img src="${I('p_coin')}" alt=""><bdi dir="ltr">+${g}</bdi></div>`:'<p class="sub">את השאלה הזאת כבר תרגלת הרבה היום. מחר היא שוב תיתן נקודות.</p>'}<button class="btn t" id="nx">הלאה</button>`);d.querySelector('#nx').onclick=next;if(!run.exam)teach(q.why);return}
 snd.no();if(el)el.classList.add('shake');run.tries++;
 ev(x.r=='part'?'חלקי':'טעות',{q:id,how:run.how,try:run.tries,said:run.how=='voice'?run.said.slice(0,120):undefined,pick:el?(el.dataset.o||el.dataset.k||el.dataset.p||'').slice(0,60)||undefined:undefined,ex:run.exam?1:undefined});
 const voice=run.how=='voice',said=voice?`<p class="sub">שמעתי: "${esc(run.said)}"</p><button class="link" id="dad">אבא, תבדוק</button>`:'';
 const half=run.exam&&x.r=='part'&&run.tries<2;
 // במבחן: בלי הסברים באמצע, הכול מוסבר בסוף
 if(run.exam&&!half){mark(id,false);run.wrong=(run.wrong||[]).concat(id);save();const d=sheet('no',`<h2>ממשיכות</h2><p>את ההסבר תקבלי בסוף המבחן.</p>${said}<button class="btn" id="nx">הלאה</button>`);d.querySelector('#nx').onclick=()=>{run.ok++;next()};dad(d);return}
 const last=q.t=='tf'||run.tries>=3;
 // קודם תגובה לטעות עצמה
 let tip=x.tip||'';if(!tip&&q.t=='open'&&el){const k=q.no.indexOf(el.dataset.o);if(k>=0)tip=q.nof[k]}
 if(q.t=='who'){if(x.swap)tip='השמות נכונים, אבל התהפכו. מי דיבר, ומי הקשיב?';else{const w=el?el.dataset.k:x.f===false?x.said:x.t===false?x.to:'';if(w)tip=`${P.people[w].n}? ${P.people[w].bio}`}}
 if(q.t=='order'&&el&&!tip){const w=P.plagues[run.done],pv=P.plagues[run.done-1];tip=pv?`אחרי ${pv[1]} באה מכה שמתחילה באות ${w[1][0]}.`:'המכה הראשונה מתחילה באות ד.'}
 if(last){if(!re)mark(id,false);if(!run.seen[id])run.miss=(run.miss||[]).concat(id);run.seen[id]=1;run.list.splice(Math.min(run.i+3,run.list.length),0,id);save();
  const d=sheet('no',`<h2>בואי נלמד את זה</h2>${tip?`<p>${tip}</p>`:''}<p class="ans">${full(q)}</p><p>${q.why}</p><p class="sub">השאלה תחזור עוד מעט, ואז תעני לבד.</p>${said}${vidFor(id)?'<button class="link" id="vs">▶ לראות את הסרטון</button>':''}<button class="btn" id="nx">הבנתי</button>`);const vs=d.querySelector('#vs');if(vs)vs.onclick=()=>video(vidFor(id));d.querySelector('#nx').onclick=next;dad(d);teach(`${tip} התשובה היא: ${full(q)} ${q.why}`);return}
 let title='עוד לא',hint;
 if(half)title='כמעט!',tip='',hint='התחלת נכון, אבל חסר משהו. נסי להשלים.';
 else if(x.r=='part'){title='כמעט!';if(q.t=='who'){tip=x.miss[0]?`הדובר נכון: ${P.people[q.from].n}.`:`נכון, זה נאמר אל ${P.people[q.to].n}.`;hint=x.miss[0]?'ואל מי הדברים נאמרו?':'ומי אמר?'}else if(q.t=='order')hint='אמרי את כל השבע ברצף. '+q.hint[0];else{const ok=q.need.map((_,k)=>k).filter(k=>!x.miss.includes(k));tip=(q.got&&ok.length?q.got[ok[0]]:'')||tip;hint=run.tries>1?q.h2:q.hint[x.miss[0]]||q.hint[0]}}
 else hint=run.tries>1&&q.h2?q.h2:q.hint[0];
 const ch=run.tries>=2&&voice;
 const d=sheet('part',`<h2>${title}</h2>${tip?`<p>${tip}</p>`:''}<p><b>רמז:</b> ${hint}</p>${said}<button class="btn" id="nx">${ch?'מנסה עם תשובות לבחירה':'מנסה שוב'}</button>`);teach(`${title} ${tip} ${hint}`);
 d.querySelector('#nx').onclick=()=>{hush();d.remove();if(ch)draw('choice');else if(voice)draw();else if(q.t=='who')draw('choice')};dad(d)}
function dad(d){const b=d.querySelector('#dad');if(b)b.onclick=()=>{S.checks=S.checks.concat({id:uid(),q:run.id,said:run.said.slice(0,140),d:today()}).slice(-15);save();b.replaceWith(Object.assign(document.createElement('p'),{className:'sub',textContent:CFG.api&&who?'נשלח לאבא. אם התשובה טובה, הנקודות יגיעו אלייך.':'נשמר. כשאבא יתחבר הוא יוכל לבדוק.'}))}}
function next(){hush();run.i++;run.n=(run.n||0)+1;const g=P.points.game;if(g&&!run.exam&&run.n%g.every==0&&run.i<run.list.length&&run.ok<run.total)return mini();ask()}
/* ---------- סבב משחק באמצע תחנה ---------- */
function mini(force){const G=P.points.game,own=run.s.minis||Object.keys(P.minis);run.mi=run.mi==null?Math.random()*own.length|0:run.mi+1;const id=force||own[run.mi%own.length],m=P.minis[id];let stop=null;
 if(!S.g||S.g.d!==today())S.g={d:today(),p:0};
 const u=k=>k&&I(k),o={...m,item:u(m.item),goal:u(m.goal),hero:u(m.hero),avoid:u(m.avoid),coin:I('p_coin'),max:G.max,snd,pairs:m.from=='plagues'?P.plagues.map(p=>[I('p_'+p[0]),p[1]]):Object.values(P.people).filter(p=>p.img&&p.img!='c_moaharon'&&p.img!='c_ish').map(p=>[I(p.img),p.n])};
 view(`<section class="scr st mini"><div class="body mid"><img src="${m.hero?o.hero:m.item?o.item:I('p_coin')}" class="mico ${m.hero?'rd':''}" alt=""><p class="lead" style="justify-content:center">סבב משחק!</p><h1 style="font-size:38px;color:var(--coral2)">${m.name}</h1><p class="q" style="font-size:22px">${m.how}</p><button class="btn" id="g">משחקים!</button><button class="link" id="sk">לדלג לשאלה הבאה</button></div></section>`);
 ev('סבב משחק',{m:m.name});snd.win();on('#sk',()=>{ev('דילוג על משחק',{m:m.name});ask()});
 on('#g',()=>{view('<section class="scr st"><div id="mg"></div><button class="round mx" aria-label="סיום המשחק">✕</button></section>');let fin=false;const end=(p,late)=>{if(fin)return;fin=true;if(stop)stop();p=Math.max(0,Math.min(G.max,Math.round(p)));const got=Math.min(p,Math.max(0,G.day-S.g.p));S.g.p+=got;S.pts+=got;run.pts+=got;ev('סיום משחק',{m:m.name,p:got});save();
   view(`<section class="scr st"><div class="bar"><span></span>${chip()}</div><div class="body mid"><h1 style="font-size:38px;color:var(--coral2)">${late||(p?m.win:'ניסיון יפה!')}</h1><div style="display:flex;justify-content:center;align-items:center;gap:10px;font-size:44px;font-weight:700"><img src="${I('p_coin')}" width="64" alt="">${pl(got)}</div>${got<p?'<p class="sub">הגעת למקסימום נקודות ממשחקים להיום. מחר יהיו עוד.</p>':''}<p class="q" style="font-size:21px">${m.fact}</p><button class="btn t" id="nx">ממשיכים לשאלות</button></div></section>`);if(p){snd.win();confetti(120)}teach(m.fact);on('#nx',()=>{hush();ask()})};
  on('.mx',()=>end(0));stop=Mini[m.type]($('#mg'),o,end)})}
function finish(){drop();const r=run,p=r.first/r.total;let extra='',title,sc=0;
 if(r.exam){const g=Math.round((r.total-(r.wrong||[]).length)/r.total*100),pass=g>=P.points.examPass,b=pass&&(!S.exam||S.exam.bonus!==today());S.exam={best:Math.max(g,S.exam?S.exam.best:0),last:g,bonus:b?today():S.exam&&S.exam.bonus,d:today()};if(b){S.pts+=P.points.exam;r.pts+=P.points.exam}title=pass?'אלופה!':'כל הכבוד שסיימת!';extra=`<p class="big" style="font-size:64px;color:var(--teal2)">${g}</p>${b?`<p class="q" style="font-size:20px">כולל בונוס של ${P.points.exam} נקודות</p>`:''}`;if(srv.video&&pass)extra+=`<button class="btn t" id="dv">יש לך הפתעה מאבא</button>`}
 else if(r.s.fix){title='התחזקת!';extra=`<p class="q" style="font-size:21px">תרגלת ${r.total===1?'שאלה אחת':r.total+' שאלות'} שהיו קשות. ככה לומדים.</p>`}
 else{sc=p>=.85?3:p>=.5?2:1;S.st[r.s.id]=Math.max(S.st[r.s.id]||0,sc);title='סיימת את התחנה!';extra=`<div style="font-size:54px;transform:scale(1.6);margin:14px">${stars(sc)}</div><p class="sub">${sc<3?'כדי לקבל שלושה כוכבים, ענֵי נכון כבר בניסיון הראשון.':'שלושה כוכבים! ידעת כמעט הכול בניסיון ראשון.'}</p>`}
 const weak=[...new Set(r.exam?r.wrong||[]:r.miss||[])];extra+=weak.length?`<div class="rev"><h3>מה כדאי לחזק</h3>${weak.map(i=>{const q=P.q[i];return `<details><summary>${q.t=='who'?`"${q.q}"`:q.q}</summary><p class="ans">${full(q)}</p><p>${q.why}</p></details>`}).join('')}<button class="btn" id="fx1">לתרגל רק את אלה</button></div>`:`<p class="sub">ענית על הכול בלי להיתקע.</p>`;
 ev(r.exam?'סיום מבחן':'סיום תחנה',{st:r.s.id,p:r.pts,m:r.exam?'ציון '+S.exam.last:`${r.first} מתוך ${r.total} בניסיון ראשון`});save();const nx=prizes().filter(z=>z.price>bal()).sort((a,b)=>a.price-b.price)[0],can=prizes().some(z=>z.price<=bal());
 view(`<section class="scr st">${hero({img:'s5'},0,'')}<div class="body mid"><h1 style="font-size:36px;color:var(--coral2)">${title}</h1>${extra}<div class="pts" style="display:flex;justify-content:center;align-items:center;gap:8px;font-size:28px;font-weight:700"><img src="${I('p_coin')}" width="44" alt=""><bdi dir="ltr">+${r.pts}</bdi></div><p class="q" style="font-size:20px">${can?'יש לך מספיק נקודות לפרס!':nx?`עוד ${nx.price-bal()} נקודות ל${esc(nx.name)}`:''}</p>${can?'<button class="btn" id="sh">לבחור פרס</button>':''}<button class="btn t" id="mp">למפה</button></div></section>`);
 snd.win();confetti(170);on('#mp',map);on('#sh',shop);on('#fx1',()=>fixRun(weak));on('#dv',()=>{open(srv.video,'_blank','noopener')});run=null}
/* ---------- פרסים ---------- */
function wa(t){const n=(srv.phone||'').replace(/\D/g,'').replace(/^0/,'972');return `https://wa.me/${n}?text=${encodeURIComponent(t)}`}
function shop(){const dn=srv.redDone||{};view(`<section class="scr" style="background:var(--sand)"><div class="top"><button class="round" id="x" aria-label="חזרה למפה">✕</button><h2>הפרסים שלי</h2>${chip()}</div><div class="body">${prizes().map(z=>{const c=bal()>=z.price;return `<div class="prz ${c?'can':''}"><img src="${I('p_gift')}" alt=""><b>${esc(z.name)}</b><div><div class="pg"><i style="width:${Math.min(100,Math.max(0,bal())/z.price*100)}%"></i></div><small>${c?`${z.price} נקודות`:`עוד ${z.price-bal()} נקודות`}</small></div>${c?`<button class="btn" data-z="${esc(z.id)}">אני רוצה את זה</button>`:''}</div>`}).join('')}
 ${S.red.length?`<h3 style="font-size:22px;margin-top:8px">מה כבר בחרתי</h3>${[...S.red].reverse().map(r=>`<div class="prz" style="display:block"><b>${esc(r.name)}</b><br><small>${dn[r.id]?'אבא אישר! 🎉':'מחכה לאבא'}</small>${dn[r.id]?'':`<a class="btn t" style="text-decoration:none" target="_blank" rel="noopener" href="${wa(`אבא, הגעתי ל־${r.price} נקודות במסע ממצרים ובחרתי פרס: ${r.name}!`)}">לספר לאבא בוואטסאפ</a>`}</div>`).join('')}`:''}</div></section>`);
 on('#x',map);on('[data-z]',e=>{const z=prizes().find(p=>p.id==e.dataset.z);if(e.dataset.sure){if(bal()<z.price)return;ev('בחירת פרס',{m:z.name,p:-z.price});S.spent+=z.price;S.red.push({id:uid(),name:z.name,price:z.price,d:today()});save();snd.win();confetti(150);shop();toast('בחרת פרס! עכשיו ספרי לאבא.')}else{e.dataset.sure=1;e.textContent=`בטוחה? זה יעלה ${z.price} נקודות`}})}
/* ---------- התחלה ---------- */
(async()=>{P=await(await fetch(`packs/${CFG.pack}.json`,{cache:'no-cache'})).json();S=Object.assign(fresh(),LS.get(key())||{});srv=LS.get(key()+':p')||{};L=(LS.get(lk())||[]).concat(L);ev('כניסה למשחק',{v:VER,m:navigator.userAgent.replace(/.*?\((.*?)\).*?((?:CriOS|Chrome|Version|SamsungBrowser)\/\d+).*/,'$1 $2').slice(0,90),mic:(window.SpeechRecognition||window.webkitSpeechRecognition)?1:0});
 ['s1','s2','s3','s5','t_basket','p_coin','p_gift','c_bat','c_paro'].forEach(n=>{new Image().src=I(n)});splash();
 try{const j=await api({action:'load'});srv=j.parent||{};LS.set(key()+':p',srv);if(j.state&&j.state.rev>S.rev)S=Object.assign(fresh(),j.state);if(merge()||!j.state)save();if($('.splash'))splash()}catch(e){}
 window.__g={mini,video,get S(){return S},get run(){return run},get P(){return P},judge,start,map,shop,station,draw}})();
