'use strict';
/* מנוע המשחק. כל חומר (pack) עומד בפני עצמו: תוכן, תמונות והתקדמות. ארנק הנקודות משותף לכולם. */
const $=s=>document.querySelector(s),app=$('#app'),VER=CFG.v,SH=['p_coin','p_gift'],I=n=>SH.includes(n)?`img/${n}.webp`:`packs/${pk}/img/${n}.webp`;
let IX={packs:[]},CAT=[],SS={},W=null,pk='',P=null,S=null,srv={},run=null;
const today=()=>new Date().toLocaleDateString('en-CA'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
/* ---------- שמירה: במכשיר ובשרת ---------- */
const hash=new URLSearchParams(location.hash.slice(1));
/* מצב צפייה להורה: #v=1[&m=<חומר>][&g=m][&mic=1]. בלי מפתח ובלי שרת, והכול נשמר רק בזיכרון של הדף. לכן אי אפשר לשנות מכאן דבר אצל הילד */
const VIEW=hash.has('v'),mem={},DB=VIEW?{get:k=>mem[k]??null,set:(k,v)=>{mem[k]=JSON.parse(JSON.stringify(v))}}:LS;
let who=VIEW?'view.view':hash.get('k')||DB.get('mz:who')||'';if(hash.get('k')&&!VIEW)DB.set('mz:who',who);
const [user,ukey]=(who+'.').split('.'),K=x=>`mz:${user}:${x}`;
const fresh=id=>({rev:0,userId:user,pack:id,pts:0,round:0,q:{},st:{},vid:{},checks:[],exam:null}),freshW=()=>({rev:0,userId:user,gift:0,spent:0,red:[],applied:[]});
const api=o=>post({user,key:ukey,...o}),LB=()=>srv.label||'אבא';
/* ---------- יומן: כל אירוע נשמר במכשיר ונשלח לשרת עם השמירה ---------- */
let L=[],ln=0,dirty=new Set();
function ev(e,o={}){if(VIEW)return;L.push({i:Date.now().toString(36)+(ln++%36).toString(36),t:Date.now(),e,k:pk||undefined,...o,b:W?bal():0});L=L.slice(-300);DB.set(K('log'),L);if(e!='שמירה נכשלה')later(6000)}
addEventListener('error',e=>ev('תקלה',{m:String(e.message).slice(0,160),at:String(e.filename).split('/').pop()+':'+e.lineno}));
addEventListener('unhandledrejection',e=>ev('תקלה',{m:String(e.reason&&e.reason.message||e.reason).slice(0,160)}));
let sv,svAt=0,saving=false,fails=0;const later=ms=>{if(VIEW)return;const at=Date.now()+ms;if(sv&&svAt<=at)return;clearTimeout(sv);svAt=at;sv=setTimeout(()=>{sv=0;push()},ms)};
function save(fast){if(S){S.rev++;SS[pk]=S;DB.set(K(pk),S);dirty.add(pk)}DB.set(K('dirty'),[...dirty]);later(fast?300:4000)}
function saveW(){W.rev++;DB.set(K('wal'),W);dirty.add('w');DB.set(K('dirty'),[...dirty]);later(300)}
const bundle=()=>({action:'save',states:Object.fromEntries([...dirty].filter(d=>SS[d]).map(d=>[d,SS[d]])),wallet:dirty.has('w')?W:undefined});
async function push(){if(VIEW)return;if(saving)return later(1500);saving=true;const out=L.slice(0,60),b=bundle(),rv={};[...dirty].forEach(d=>rv[d]=(d=='w'?W:SS[d]||{}).rev);
 try{const j=await api({...b,log:out});fails=0;for(const d in rv)if((d=='w'?W:SS[d]||{}).rev===rv[d])dirty.delete(d);DB.set(K('dirty'),[...dirty]);if(j.logged){L=L.slice(out.length);DB.set(K('log'),L)}if(L.length||dirty.size)later(4000);took(j)}
 catch(e){fails++;ev('שמירה נכשלה',{m:String(e&&(e.err||e.message)||e).slice(0,80)});if(fails<6)later(8000*fails)}saving=false}
addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden')flushT();if(!VIEW&&document.visibilityState=='hidden'&&W&&ukey&&dirty.size)navigator.sendBeacon(CFG.api,JSON.stringify({user,key:ukey,...bundle()}))});
/* מה שהגיע מהשרת: הגדרות ההורה, רשימת החומרים ומתנות */
function took(j){if(j.parent){srv=j.parent;GEN=srv.g||'f'}if(j.catalog)CAT=j.catalog;DB.set(K('home'),{srv,CAT});merge()}
function merge(){let ch=false;for(const a of srv.grants||[])if(!W.applied.includes(a.id)){W.applied.push(a.id);W.gift+=+a.pts||0;ch=true;const st=a.q&&SS[a.pack||'shemot-vaera'];if(st){markIn(st,a.q,true);st.rev++;DB.set(K(st.pack),st);dirty.add(st.pack)}ev('מתנה מההורה',{p:+a.pts});toast(a.q?`התשובה שלך אושרה! עוד ${a.pts} נקודות`:`מתנה מ${LB()}: ${a.pts} נקודות`)}if(ch){saveW();upChip()}}
const bal=()=>Object.values(SS).reduce((n,s)=>n+(+s.pts||0),0)+W.gift-W.spent,prizes=()=>srv.prizes||[];
const known=id=>((S.q[id]||{}).r||0)>=2,ids=()=>Object.keys(P.q),knowN=()=>ids().filter(known).length;
function markIn(st,id,ok){const q=st.q[id]=st.q[id]||{r:0,w:0};if(ok){if(q.rd!==st.round||q.r===0){q.r=Math.min(3,q.r+1);q.rd=st.round}}else{q.w++;q.r=0;q.rd=st.round}}
const mark=(id,ok)=>markIn(S,id,ok);
function award(id,n){const q=S.q[id]=S.q[id]||{r:0,w:0};const rp=P.points.repeat||{full:5,help:2,max:4};
 // פעם ראשונה ביום: ניקוד מלא. אחר כך ניקוד חזרה, עד תקרה יומית לשאלה
 if(q.d!==today()){q.d=today();q.n=1}else{if((q.n||1)>=rp.max)return 0;q.n=(q.n||1)+1;n=n>P.points.second?rp.full:rp.help}
 S.pts+=n;return n}
/* ---------- מדדים: זמן פעיל ואחוז הצלחה, לכל חומר ולכל יום. דקה בלי נגיעה לא נספרת ---------- */
let act=Date.now(),tk0=0;['pointerdown','keydown','touchmove'].forEach(e=>addEventListener(e,()=>act=Date.now(),{passive:true}));
const msOf=()=>{const m=S.ms=S.ms||{sec:0,n:0,ok:0,d:{}},k=today();if(!m.d[k]){m.d[k]=[0,0,0];Object.keys(m.d).sort().slice(0,-14).forEach(x=>delete m.d[x])}return[m,m.d[k]]};
const busy=()=>{const v=document.querySelector('.vid video');return v&&!v.paused||Date.now()-act<60000};
setInterval(()=>{if(VIEW||!S||document.visibilityState!='visible'||!busy())return;const[m,d]=msOf();m.sec+=5;d[0]+=5;tk0=1},5000);
function flushT(){if(!tk0||!S)return;tk0=0;S.rev++;SS[pk]=S;DB.set(K(pk),S);dirty.add(pk);DB.set(K('dirty'),[...dirty])}
const count=ok=>{const[m,d]=msOf();m.n++;d[1]++;if(ok){m.ok++;d[2]++}};
/* ---------- קול, צלילים וקונפטי ---------- */
let AC;function tone(ns){try{AC=AC||new(window.AudioContext||webkitAudioContext)();AC.resume();ns.forEach(([f,t,d=.18,v=.16])=>{const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+t;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.015);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(AC.destination);o.start(n);o.stop(n+d+.05)})}catch(e){}}
const snd={ok:()=>tone([[523,0],[659,.09],[784,.18,.3]]),no:()=>tone([[300,0,.2,.1],[250,.14,.25,.1]]),tap:()=>tone([[600,0,.06,.07]]),win:()=>tone([[523,0],[659,.12],[784,.24],[1047,.36,.5],[784,.5],[1047,.62,.7]])};
/* מקריאים רצף של משפטים: הקלטה מוכנה אם יש לחבילה, ואם אין, הקול של המכשיר */
let au=null,vt=0;const talk=b=>document.body.classList.toggle('talk',b),talking=()=>!!au||!!(window.speechSynthesis&&speechSynthesis.speaking);
function speak(t,cb){shut();const tk=vt,l=[].concat(t).filter(Boolean).map(gx);let i=0;const go=()=>{if(tk!=vt)return;au=null;const s=l[i++];if(s==null){talk(false);if(cb)cb();return}talk(true);const k=vkey(s);if(!(P&&P.voice&&P.voice[k]))return tts(s,go);const a=au=new Audio(`packs/${pk}/voice/${k}.mp3?v=${VER}`);let f=0;const bad=()=>{if(f++||tk!=vt)return;au=null;tts(s,go)};a.onended=()=>{if(!f)go()};a.onerror=bad;a.play().catch(bad)};go()}
const shut=()=>{vt++;if(au){try{au.pause()}catch(e){}au=null}talk(false);try{speechSynthesis.cancel()}catch(e){}};
function tts(t,cb){if(!('speechSynthesis'in window))return void setTimeout(cb,600);const s=gx(t).replace(/[\u0591-\u05BD\u05BF-\u05C7]/g,'').replace(/(^|\s)ה'(?=[\s,.?:]|$)/g,'$1השם').replace(/אלהים/g,'אלוקים');const u=new SpeechSynthesisUtterance(s);u.lang='he-IL';u.rate=.88;const v=speechSynthesis.getVoices().find(v=>/^(he|iw)/.test(v.lang));if(v)u.voice=v;if(cb)u.onend=cb;speechSynthesis.speak(u)}
const nkA=()=>P&&P.lines?`<div class="nka">${Shapes.svg(Shapes.nk({wave:1}),'0 0 124 140')}</div>`:'';
let tch;const hush=()=>{clearTimeout(tch);shut()};
const fx=$('#fx'),fc=fx.getContext('2d');let ps=[],fr;function confetti(n=70){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;fx.width=innerWidth;fx.height=innerHeight;const c=['#e4573d','#f6b93b','#0f8a94','#7cc6a4','#fff'];for(let i=0;i<n;i++)ps.push({x:innerWidth/2+(Math.random()-.5)*160,y:innerHeight*.42,vx:(Math.random()-.5)*11,vy:-Math.random()*13-3,r:Math.random()*6,s:6+Math.random()*7,c:c[i%5],l:95});if(!fr)step()}
function step(){fc.clearRect(0,0,fx.width,fx.height);ps=ps.filter(p=>p.l-->0);for(const p of ps){p.vy+=.38;p.x+=p.vx;p.y+=p.vy;p.r+=.15;fc.save();fc.translate(p.x,p.y);fc.rotate(p.r);fc.fillStyle=p.c;fc.globalAlpha=Math.min(1,p.l/25);fc.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);fc.restore()}fr=ps.length?requestAnimationFrame(step):0}
let tt;function toast(t){const e=$('#toast');e.textContent=gx(t);e.className='on';clearTimeout(tt);tt=setTimeout(()=>e.className='',3200)}
/* ---------- מסכים ---------- */
function view(h){hush();stopRec();app.innerHTML=gx(h);if(VIEW)vbar()}
const on=(s,f)=>app.querySelectorAll(s).forEach((e,i)=>e.onclick=v=>f(e,i,v));
const pl=n=>`<bdi dir="ltr">+${n}</bdi>`;
const chip=()=>`<span class="chip" aria-label="נקודות"><img src="${I('p_coin')}" alt=""><span class="n">${bal()}</span></span>`;
const stars=n=>`<span class="stars" aria-label="${n} כוכבים">${'★'.repeat(n)}<i>${'★'.repeat(3-n)}</i></span>`;
const pkI=(id,n)=>`packs/${id}/img/${n}.webp`,snapOf=id=>{const x=DB.get(K(id+':run'));return x&&x.i>0&&x.i<x.list.length&&Date.now()-x.t<864e5?x:null};
const theme=t=>{const s=document.documentElement.style;for(const k of ['--teal','--teal2','--sand','--paper','--line','--ink','--soft','--focus'])t&&t[k]?s.setProperty(k,t[k]):s.removeProperty(k)};
// סדר החומרים: קודם המבחן הקרוב ביותר, ואז מה שעלה אחרון
const daysTo=d=>d?Math.round((new Date(d+'T12:00')-new Date(today()+'T12:00'))/864e5):null;
const byNeed=(a,b)=>{const x=daysTo(a.exam),y=daysTo(b.exam);return(x==null)-(y==null)||(x==null?0:x-y)||String(b.m.added||'').localeCompare(String(a.m.added||''))};
function home(){hush();if(S&&tk0){flushT();later(300)}theme();pk='';P=S=null;run=null;const hid=srv.hide||[],l=CAT.map(c=>({...c,m:IX.packs.find(p=>p.id==c.id)})).filter(c=>c.m&&!hid.includes(c.id)),live=l.filter(c=>c.state=='live').sort(byNeed),old=l.filter(c=>c.state=='arch');
 // הראשון ברשימה גדול, השאר כפתורים קטנים. סיימנו = המבחן עבר
 const card=(c,big)=>{const s=SS[c.id],kn=s?Object.values(s.q).filter(q=>q.r>=2).length:0,sn=snapOf(c.id),n=daysTo(c.exam),ex=c.state=='live'&&n!=null&&n>=0?(n==0?'המבחן היום!':n==1?'המבחן מחר!':n==2?'המבחן בעוד יומיים':n<=14?`המבחן בעוד ${n} ימים`:`המבחן ב${dHe(c.exam)}`):'',nw=!(s&&s.round);return `<div class="pk ${c.state} ${big?'big':'sml'}"><button class="pkm" data-id="${c.id}"><span class="cv"><img src="${pkI(c.id,c.m.cover)}" alt=""><em>${esc(c.m.subject)}</em>${nw&&c.state=='live'?'<i class="nw">חדש</i>':''}</span><span class="tx">${ex?`<small class="dt ${n<=3?'soon':''}">${ex}</small>`:''}<b>${esc(c.m.title)}</b>${big?`<small>${esc(c.m.subtitle)}</small>`:''}<span class="pg"><i style="width:${kn/c.m.count*100}%"></i></span><small>${nw?(big?'אפשר להתחיל':''):`${big?`{יודעת|יודע} ${kn} מתוך ${c.m.count}`:`${kn} מתוך ${c.m.count}`}${s.exam?` · ציון ${s.exam.best}`:''}`}</small></span></button>${sn?`<button class="btn t" data-rs="${c.id}">${big?'להמשיך מאיפה שהפסקת':'להמשיך'}</button>`:''}</div>`};
 view(`<section class="scr home"><div class="top"><h2>${srv.name?`שלום ${esc(srv.name)}!`:'שלום!'}</h2>${chip()}</div><div class="body"><h1>${live.length>1?'במה מתאמנים היום?':'החומרים שלי'}</h1>${live.length?card(live[0],1):'<p class="q">אין כרגע חומר פתוח. כשיהיה חומר חדש, הוא יופיע כאן.</p>'}${live.length>1?`<div class="pks">${live.slice(1).map(c=>card(c)).join('')}</div>`:''}${old.length?`<details class="old"><summary>חומרים שסיימנו (${old.length})</summary><div class="pks">${old.map(c=>card(c)).join('')}</div></details>`:''}${VIEW?'':`<button class="link" id="sw">${srv.name?`לא ${esc(srv.name)}? `:''}להיכנס עם קוד אחר</button>`}</div><div class="dock one"><button class="btn" id="sh"><img src="${I('p_gift')}" alt="">הפרסים שלי</button></div></section>`);
 const go=(e,re)=>{snd.tap();open_(e.dataset.id||e.dataset.rs,re)};on('[data-id]',e=>go(e));on('[data-rs]',e=>go(e,1));on('#sh',()=>{snd.tap();shop(home)});on('#sw',()=>codeIn('מי משחק עכשיו?'))}
async function open_(id,re){try{const j=gdeep(await getJ(`packs/${id}/pack.json?v=${VER}`));pk=id;P=j;theme(P.theme);S=SS[id]=Object.assign(fresh(id),SS[id]||{});ev('פתיחת חומר');new Set(P.stations.flatMap(s=>[s.img,s.token,s.goal]).filter(n=>!n.includes(':'))).forEach(n=>{new Image().src=I(n)});const sn=re&&snap();sn?resume(sn):map()}catch(e){ev('חומר לא נטען',{m:id+' '+e});toast('לא הצלחתי לפתוח. {נסי|נסה} שוב בעוד רגע.')}}
function map(){const nx=P.stations.find(s=>!(S.st[s.id]||0));
 view(`<section class="scr map"><div class="bar"><button class="round" id="hm" aria-label="לכל החומרים">⌂</button><div class="know"><b><i style="width:${knowN()/ids().length*100}%"></i></b>{יודעת|יודע} ${knowN()} מתוך ${ids().length}</div>${chip()}</div>${weakIds().length?`<button class="fixb" id="wk">לחזק ${weakIds().length===1?'שאלה אחת':weakIds().length+' שאלות'}</button>`:''}${VIEW?'<button class="fixb" id="vm">המשחקים הקטנים</button>':''}
 <div class="art"><div class="in"><img class="bg" src="${I(P.map)}" alt="">${P.stations.map((s,i)=>`<button class="node ${S.st[s.id]?'done':''} ${s===nx?'next':''}" style="left:${s.x}%;top:${s.y}%"><span class="dot">${i+1}</span><span class="lb">${s.name}</span>${S.st[s.id]?stars(S.st[s.id]):''}</button>`).join('')}</div></div>
 <div class="dock ${P.stations[0].proof?'d3':''}"><button class="btn t" id="ex">המבחן הגדול</button>${P.stations[0].proof?'<button class="btn w" id="bk">המחברת שלי</button>':''}<button class="btn" id="sh"><img src="${I('p_gift')}" alt="">הפרסים שלי</button></div></section>`);
 const a=app.querySelector('.art'),n=app.querySelector('.in');const fit=()=>{const w=a.clientWidth,h=a.clientHeight,r=756/1344,W=Math.max(w,h*r);n.style.width=W+'px';n.style.height=Math.max(h,W/r*.7)+'px'};fit();onresize=()=>n.isConnected&&fit();
 on('.node',(e,i)=>{snd.tap();station(P.stations[i])});on('#hm',()=>{snd.tap();home()});on('#sh',()=>{snd.tap();shop(map)});on('#ex',()=>{snd.tap();examIntro()});on('#wk',()=>{snd.tap();fixRun(weakIds())});on('#bk',()=>{snd.tap();book()});on('#vm',()=>{snd.tap();vminis()})}
/* מחברת הבלשית: ראיה אחת מכל תיק שנפתר. ביחד הן דף החזרה */
const proofC=s=>`<div class="prf"><h3>${s.proof.t}</h3><div class="pcs">${s.proof.pics.map(n=>Shapes.svg(Shapes.fig(n))).join('')}</div><ul>${s.proof.l.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;
function book(){ev('פתיחת המחברת');view(`<section class="scr" style="background:var(--sand)"><div class="top"><button class="round" id="x" aria-label="חזרה">✕</button><h2>המחברת שלי</h2>${chip()}</div><div class="body">${P.stations.map(s=>S.st[s.id]||VIEW?proofC(s):`<div class="prf lk"><h3>${s.name}</h3><p class="sub">הראיה מחכה בסוף התיק.</p></div>`).join('')}</div></section>`);on('#x',map)}
// תמונת תחנה: ציור רגיל, או seq:<רשימה> שמציג את כל פריטי הרשימה
const seqI=s=>/^seq:/.test(s.img)?P[s.img.slice(4)]:null,seqOf=q=>P[q.list||'plagues'];
const hero=(s,tall,inner='')=>{const l=seqI(s);return `<div class="hero ${tall?'tall':''} ${l?'plg':''}">${l?`<div class="plgrid">${l.map((p,i)=>`<img src="${I('p_'+p[0])}" alt="" style="animation-delay:${-i*.4}s">`).join('')}</div>`:`<img class="pic" src="${I(s.img)}" alt="">`}${inner}</div>`};
const barX=()=>`<div class="bar"><button class="round" id="x" aria-label="חזרה למפה">✕</button>${chip()}</div>`;
const VD=id=>P.videos&&P.videos[id]?`packs/${pk}/${P.videos[id]}`:'';
function station(s){const v=VD(s.id);view(`<section class="scr st">${hero(s,1,barX())}<div class="body mid"><h1 style="font-size:40px;color:var(--coral2)">${s.name}</h1><p class="q" style="font-size:22px">${s.intro}</p>${v?`<button class="btn t" id="v">▶ קודם סרטון קצר${S.vid[s.id]?'':' '+pl(P.points.video)}</button>`:''}<button class="btn" id="g">מתחילים</button></div></section>`);
 on('#x',map);on('#v',()=>video(s,()=>station(s)));on('#g',()=>start(s));if(P.voice&&say$())speak(s.intro)}
// הסרטון נפתח כשכבה מעל המסך, ולכן אפשר לצפות באמצע שאלה בלי לאבד את המקום
function video(s,after){hush();stopRec();const src=VD(s.id),d=document.createElement('section');d.className='scr vid';d.style.zIndex=40;d.innerHTML=`<button class="round x" aria-label="סגירה וחזרה">✕</button><video src="${src}" controls autoplay playsinline></video>`;app.append(d);const v=d.querySelector('video'),close=()=>{v.pause();d.remove();if(after)after()};d.querySelector('.x').onclick=()=>{ev('סגירת סרטון',{st:s.id,m:Math.round(v.currentTime)+' שניות'});close()};v.onerror=()=>ev('סרטון לא נטען',{st:s.id});ev('פתיחת סרטון',{st:s.id,q:run&&run.id||undefined});v.onended=()=>{if(!S.vid[s.id]){S.vid[s.id]=1;S.pts+=P.points.video;snd.ok();toast(`צפית עד הסוף! קיבלת ${P.points.video} נקודות`);upChip()}ev('סרטון עד הסוף',{st:s.id});save();close()}}
const upChip=()=>app.querySelectorAll('.chip .n').forEach(e=>e.textContent=bal());
// הסרטון שמתאים לשאלה: של התחנה הנוכחית, ואם אין לה סרטון, של התחנה שבה השאלה נלמדת
const vidFor=id=>P.stations.find(x=>VD(x.id)&&x.id==run.s.id)||P.stations.find(x=>VD(x.id)&&x.items.includes(id));
function start(s){ev('התחלת תחנה',{st:s.id});S.round++;let it=s.items;run={s,list:s.shuffle||s.fix?shuf(it):[...it],i:0,total:it.length,ok:0,first:0,pts:0,exam:false,seen:{}};save();ask()}
const weakIds=()=>ids().filter(i=>{const q=S.q[i];return q&&q.w&&(q.r||0)<2});
const fixSt=l=>({id:'fix',fix:1,name:'חיזוק',...P.fix,items:l});
function fixRun(l){start(fixSt(l.slice(0,8)))}
function examIntro(){const s=stOf('exam');view(`<section class="scr st">${hero(s,1,barX())}<div class="body mid"><h1 style="font-size:40px;color:var(--coral2)">המבחן הגדול</h1><p class="q" style="font-size:22px">כל ${ids().length} השאלות, בלי רמזים. את ההסברים {תקבלי|תקבל} בסוף. ציון ${P.points.examPass} ומעלה נותן בונוס של ${P.points.exam} נקודות.</p>${S.exam?`<p class="sub">הציון הכי טוב שלך: ${S.exam.best}</p>`:''}<button class="btn" id="g">אני {מוכנה|מוכן}</button></div></section>`);on('#x',map);const sn=snap(),re=sn&&sn.exam;if(re){$('#g').insertAdjacentHTML('beforebegin',`<button class="btn t" id="rs">להמשיך את המבחן (${sn.i} מתוך ${sn.total})</button>`);$('#g').textContent='להתחיל מבחן חדש';on('#rs',()=>resume(sn))}
 on('#g',()=>{ev('התחלת מבחן');S.round++;const it=shuf(ids());run={s:stOf('exam'),list:it,i:0,total:it.length,ok:0,first:0,pts:0,exam:true,seen:{}};save();ask()})}
/* ---------- שמירת מהלך: רענון של הדף לא מוחק תחנה או מבחן ---------- */
const rk=()=>K(pk+':run'),stOf=id=>id=='exam'?{id:'exam',name:'המבחן הגדול',...P.exam}:id=='fix'?fixSt([]):P.stations.find(x=>x.id==id);
function keep(){DB.set(rk(),{sid:run.s.id,list:run.list,i:run.i,total:run.total,ok:run.ok,first:run.first,pts:run.pts,exam:run.exam,seen:run.seen,miss:run.miss,wrong:run.wrong,n:run.n,mi:run.mi,t:Date.now()})}
const drop=()=>{if(VIEW)return DB.set(rk(),null);try{localStorage.removeItem(rk())}catch(e){}};
function snap(){const x=DB.get(rk());return x&&x.i>0&&x.i<x.list.length&&Date.now()-x.t<864e5&&x.list.every(q=>P.q[q])&&stOf(x.sid)?x:null}
function resume(x){run={...x,s:stOf(x.sid)};ev('המשך מאיפה שהפסיקה',{st:x.sid,m:x.i+' מתוך '+x.total});ask()}
function trail(){const p=Math.min(1,run.ok/run.total),s=run.s;return `<div class="trail"><div class="ln"></div><img class="gl" src="${I(s.goal)}" ${s.goalPos?`style="object-position:${s.goalPos}"`:''} alt=""><img class="tk ${s.token[0]=='c'?'round-tk':''}" src="${I(s.token)}" alt="" style="right:calc(34px + (100% - 128px)*${p})"></div>`}
function ask(){if(run.only)return vminis();if(run.i>=run.list.length)return finish();const id=run.list[run.i],q=P.q[id];run.id=id;run.q=q;run.tries=0;run.bad=[];run.oid=null;run.said='';keep();run.how='choice';run.pick={};
 view(`<section class="scr st">${hero(run.s,0,barX()+trail())}<div class="body" id="bd"></div></section>`);on('#x',()=>{if(run.i==0||confirmLeave()){ev('יציאה באמצע',{st:run.s.id,q:id});map()}});draw();if(VIEW)vbar(1);if(P.voice&&say$())speak(q.q)}
let leaveT=0;function confirmLeave(){if(Date.now()-leaveT<4000)return true;leaveT=Date.now();toast('לצאת באמצע? {לחצי|לחץ} שוב על ✕. הנקודות נשמרות.');return false}
// הקלטה מופעלת רק למי שהשרת סימן mic. אצל כל השאר עונים בלחיצה
const SRC=window.SpeechRecognition||window.webkitSpeechRecognition,mic_=()=>SRC&&srv.mic;
const mic=`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="#fff"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22"/></svg>`;
const lead=t=>`<div class="lead"><span>${t} · ${Math.min(run.ok+1,run.total)} מתוך ${run.total}</span><span class="two2">${!run.exam&&vidFor(run.id)?'<button class="say" id="vq">▶ סרטון</button>':''}<button class="say" id="mu" aria-label="הקראת ההסברים" title="הקראה">${say$()?"🗣️":"🔇"}</button><button class="say" id="sp" aria-label="להקריא את השאלה">🔊</button></span></div>`;
const ttl={open:'שאלה',tf:'נכון או לא נכון?',order:'לפי הסדר',who:'מי אמר למי?',build:'להתחפש',sides:'להתחפש',angle:'לפתוח את המנעול',find:'מחפשים',part:'שאלה',per:'כמה חבל?'};
function draw(mode){const q=run.q,b=$('#bd');let h=lead(ttl[q.t]);h+=q.t=='who'?`<div class="bub">"${q.q}"</div>`:`<p class="q">${q.q}</p>`;
 if(q.t=='tf')h+=`<div class="tf"><button class="btn t" data-v="1">נָכוֹן</button><button class="btn" data-v="0">לֹא נָכוֹן</button></div>`;
 else if(Shapes.types[q.t])h+='<div id="sb"></div>';
 else if(mic_()&&mode!='choice')h+=`<button class="mic" id="mic" aria-label="לענות בקול">${mic}</button><p class="heard" id="hd"></p><p class="cap" id="cp">${q.t=='who'?'{לחצי ואמרי|לחץ ואמור}: מי אמר, ולמי':q.t=='order'?q.say:'{לחצי וענֵי|לחץ וענה} בקול'} ${pl(P.points.voice)}</p><button class="btn w" id="ch">${q.t=='order'?'לסדר עם האצבע':'לבחור תשובה בלי לדבר'} ${pl(P.points.choice)}</button>`;
 else h+=choices(q);
 if(q.pic)h=h.replace('<div class="tf">',`<div class="tpic">${q.pic=='sq45'?Shapes.svg(Shapes.body(Shapes.FIG.sq45.map(([x,y])=>[x,y+12]),{s:.8}),'0 -14 100 126'):Shapes.svg(Shapes.fig(q.pic))}</div><div class="tf">`);b.innerHTML=gx(h);b.scrollTop=0;
 app.firstElementChild.classList.toggle('low',/^(per|sides)$/.test(q.t));
 if(Shapes.types[q.t])Shapes.types[q.t]($('#sb'),q,{judge:(x,e)=>{if(!app.querySelector('.sheet')){run.how='choice';judge(x,e)}},tip:k=>(P.tips||{})[k]||'',exam:run.exam,snd,shuf,go:'להסתתר!',open:'לפתוח!',ok:'בדיקה'});
 on('#mu',e=>{DB.set('mz:mute',say$()?1:0);hush();e.textContent=say$()?'🗣️':'🔇';toast(say$()?'ההסברים יוקראו בקול':'ההסברים לא יוקראו')});
 on('#vq',()=>video(vidFor(run.id)));
 on('#sp',()=>{const o=[...b.querySelectorAll('.opt,.pp,.pl:not(.used)')].map(e=>e.innerText.trim());ev('הקראת שאלה',{q:run.id});
  if(P.voice)return speak([q.q,...o]);speak((q.t=='who'?q.q+'. '+(o.length?(run.pick.from?`${P.people[q.from].n}. נכון! ואל מי זה נאמר?`:'מי אמר?'):'מי אמר למי?'):q.t=='tf'?'נכון או לא נכון? '+q.q:q.q)+(o.length?' התשובות: '+o.join('. ')+'.':''))});
 on('.tf .btn',e=>{run.how='choice';judge({r:(e.dataset.v=='1')===q.v?'yes':'no'})});
 on('#mic',listen);on('#ch',()=>{snd.tap();draw('choice')});bindChoices(q)}
const pic=k=>{const p=P.people[k];return p.img?`<img src="${I(p.img)}" alt="">`:p.light?`<span class="ic light">${p.light}</span>`:`<span class="ic">${p.e||'👤'}</span>`};
function choices(q){if(q.t=='open'){run.opts=run.opts&&run.oid==run.id?run.opts:shuf([q.ok,...q.no]);run.oid=run.id;return run.opts.map(o=>`<button class="opt" data-o="${esc(o)}">${o}</button>`).join('')}
 if(q.t=='order'){run.ord=run.ord&&run.oid==run.id?run.ord:shuf(seqOf(q));run.oid=run.id;run.done=run.done||0;run.done=0;return `<div class="row7">${seqOf(q).map((_,i)=>`<span>${i+1}</span>`).join('')}</div><div class="pls">${run.ord.map(p=>`<button class="pl" data-p="${p[0]}"><img src="${I('p_'+p[0])}" alt="">${p[1]}</button>`).join('')}</div>`}
 const st=run.pick.from?2:1,cor=st==1?q.from:q.to,ops=shuf([cor,...(st==1?q.no:q.no2).filter(k=>!run.bad.includes(st+k))]);
 return `<div class="slots"><span class="slot ${st==1?'now':'ok'}">${st==1?'מי אמר?':P.people[q.from].n}</span>אֶל<span class="slot ${st==2?'now':''}">למי?</span></div><div class="ppl">${ops.map(k=>`<button class="pp" data-k="${k}">${pic(k)}${P.people[k].n}</button>`).join('')}</div>`}
function bindChoices(q){on('.opt',e=>{run.how='choice';const ok=e.dataset.o==q.ok;if(!ok){e.classList.add('bad');e.disabled=true}judge({r:ok?'yes':'no'},e)});
 on('.pp',e=>{run.how='choice';const st=run.pick.from?2:1;if(e.dataset.k==(st==1?q.from:q.to)){if(st==1){snd.tap();run.pick.from=1;draw('choice')}else judge({r:'yes'})}else{run.bad.push(st+e.dataset.k);e.classList.add('bad');judge({r:'no'},e)}});
 on('.pl',e=>{if(e.classList.contains('used'))return;run.how='choice';if(e.dataset.p==seqOf(q)[run.done][0]){snd.tap();e.classList.add('used');const s=app.querySelectorAll('.row7 span')[run.done];s.className='f';s.innerHTML=`<img src="${I('p_'+e.dataset.p)}" alt="">`;if(++run.done==seqOf(q).length)judge({r:'yes'})}else{e.classList.add('shake');setTimeout(()=>e.classList.remove('shake'),400);judge({r:'no'},e)}})}
/* ---------- הקלטה: זיהוי הדיבור המובנה בדפדפן ---------- */
let rec=null,recOn=false,ltk=0;function stopRec(){ltk++;recOn=false;if(rec){const r=rec;rec=null;try{r.abort()}catch(e){}}}
/* לחיצה על המיקרופון תמיד מגיבה על המסך ונרשמת ביומן. קודם מוודאים הרשאה, כי בלי אישור הזיהוי שותק ולא מחזיר שגיאה */
const micHelp='המיקרופון לא מאושר. לוחצים על הסמל ליד כתובת האתר למעלה, ואז הרשאות, מיקרופון, אישור. בינתיים אפשר לבחור תשובה.';
async function listen(){const m=$('#mic'),cp=$('#cp');if(rec&&recOn){rec.stop();return}stopRec();const tk=ltk,ok=()=>tk==ltk&&m.isConnected;const talk=window.speechSynthesis&&speechSynthesis.speaking;hush();
 m.classList.add('wait');cp.textContent='רגע, מתחברים למיקרופון...';const fail=(t,e)=>{if(!ok())return;stopRec();m.classList.remove('wait','on');cp.textContent=t;ev('מיקרופון חסום',{q:run.id,m:e})};
 let pm='?';try{pm=(await navigator.permissions.query({name:'microphone'})).state}catch(e){}if(!ok())return;ev('לחיצה על הקלטה',{q:run.id,m:'הרשאה: '+pm});
 if(pm!='granted'&&navigator.mediaDevices){const t1=setTimeout(()=>{if(ok())cp.textContent='צריך ללחוץ על "אישור" בחלון שנפתח. לא רואים חלון? '+micHelp},3500),t2=setTimeout(()=>{if(ok())ev('ממתין לאישור מיקרופון',{q:run.id})},15000);
  try{(await navigator.mediaDevices.getUserMedia({audio:true})).getTracks().forEach(t=>t.stop())}catch(e){clearTimeout(t1);clearTimeout(t2);return fail(e.name=='NotFoundError'?'לא נמצא מיקרופון במכשיר. אפשר לבחור תשובה.':e.name=='NotReadableError'?'המיקרופון תפוס באפליקציה אחרת. סוגרים אותה ומנסים שוב.':micHelp,e.name)}clearTimeout(t1);clearTimeout(t2);if(!ok())return}
 if(talk||pm!='granted')await new Promise(z=>setTimeout(z,350));if(ok())hear(0)}
function hear(tr){const tk=ltk,m=$('#mic'),hd=$('#hd'),cp=$('#cp');
 const r=rec=new SRC();let wd=setTimeout(()=>{if(rec!==r||recOn)return;rec=null;try{r.abort()}catch(e){}ev('ההקלטה לא התחילה',{q:run.id,m:'ניסיון '+(tr+1)});if(!tr)return void setTimeout(()=>{if(tk==ltk&&m.isConnected)hear(1)},400);m.classList.remove('wait');cp.textContent='ההקלטה לא מצליחה להתחיל. אפשר לבחור תשובה, או לסגור את כרום ולפתוח שוב.'},4000);r.lang='he-IL';r.interimResults=true;r.maxAlternatives=5;r.continuous=run.q.t=='order'||run.q.t=='open';let alts=[''],err='',quiet;
 r.onstart=()=>{if(rec!==r)return;clearTimeout(wd);recOn=true;m.classList.remove('wait');m.classList.add('on');cp.textContent=gx('אני מקשיבה... {לחצי|לחץ} שוב כשסיימת')};
 r.onresult=e=>{let a=[''];for(const x of e.results){const o=[...x].map(y=>y.transcript);if(a[0].trim()&&o[0].trim().startsWith(a[0].trim())){a=o;continue}a=a.length*o.length<=60?a.flatMap(p=>o.map(t=>p+' '+t)):a.map(p=>p+' '+o[0])}alts=a;hd.textContent=a[0].trim();clearTimeout(quiet);quiet=setTimeout(()=>{try{r.stop()}catch(e){}},2600)};
 r.onerror=e=>{err=e.error};
 r.onend=()=>{clearTimeout(quiet);clearTimeout(wd);if(rec!==r)return;rec=null;recOn=false;m.classList.remove('on','wait');
  if(err=='not-allowed'||err=='service-not-allowed'){ev('מיקרופון חסום',{m:err});cp.textContent=micHelp;return}
  if(!alts[0].trim())ev('לא נשמע',{q:run.id,m:err||'שקט'});
  if(!alts[0].trim()){cp.textContent=err=='network'?'אין חיבור לזיהוי הקול. אפשר לבחור תשובה.':'לא שמעתי טוב. ננסה שוב? לא ירדו נקודות.';return}
  run.how='voice';run.said=alts[0].trim();const x=Check.run(P,run.q,alts);if(x.r=='none'){ev('לא הובן',{q:run.id,said:run.said.slice(0,120)});cp.textContent='לא בטוחה שהבנתי. ננסה שוב? לא ירדו נקודות.';return}judge(x)};
 try{r.start()}catch(e){clearTimeout(wd);rec=null;m.classList.remove('wait');ev('ההקלטה לא התחילה',{q:run.id,m:String(e.message).slice(0,80)});cp.textContent='ההקלטה לא התחילה. {לחצי|לחץ} שוב.'.replace(/\{.*?\}/,gx)}}
/* ---------- שיפוט ---------- */
function sheet(c,h){const d=document.createElement('div');d.className='sheet '+c;d.innerHTML=gx(h);app.firstElementChild.append(d);return d}
const say$=()=>DB.get('mz:mute')!==1,teach=(t,cb)=>{clearTimeout(tch);if(say$())tch=setTimeout(()=>speak(t,cb),500)};
// אחרי טעות: הכפתור נפתח רק כשההסבר נגמר, כדי שלא ינחשו מהר
function gate(b,t){if(VIEW)return void teach(t);const tx=b.textContent,t0=Date.now(),min=CFG.gate;let dn=false;b.disabled=true;b.textContent=say$()?'רגע, מקשיבים להסבר':'רגע, קוראים את ההסבר';const open=()=>{if(dn)return;const w=min-(Date.now()-t0);if(w>0)return void setTimeout(open,w);dn=true;b.disabled=false;b.textContent=tx};
 if(say$()){teach(t,open);setTimeout(()=>{if(!talking())open()},min+800);setTimeout(open,min*8)}else setTimeout(open,min)}
const praise=['מצוין!','איזה יופי!','נכון מאוד!','כל הכבוד!','ידעת!'];
const full=q=>q.t=='who'?`${P.people[q.from].n} אֶל ${P.people[q.to].n}${q.note?` (${q.note})`:''}`:q.a;
function judge(x,el){const q=run.q,id=run.id,re=run.seen[id];
 if(x.r=='yes'){const n=run.tries>1?(P.points.third||2):run.tries||re?P.points.second:P.points[run.how];if(!run.tries&&!re){mark(id,true);run.first++}if(!run.tries&&!re)count(1);const g=award(id,n);run.pts+=g;run.ok++;ev('נכון',{q:id,how:run.how,try:run.tries+1,said:run.how=='voice'?run.said.slice(0,120):undefined,p:g,ex:run.exam?1:undefined});save();snd.ok();confetti();const cn=app.querySelector('.chip .n');if(cn)cn.textContent=bal();
  const tk=app.querySelector('.tk');if(tk)tk.style.right=`calc(34px + (100% - 128px)*${run.ok/run.total})`;
  const pr=P.lines?P.lines[GEN=='m'?'praiseM':'praise'][Math.random()*5|0]:praise[Math.random()*5|0],hid=!run.exam&&/^(build|sides)$/.test(q.t);
  const d=sheet('',`${hid?hideScene(q):nkA()}<h2>${pr}</h2><p class="ans">${full(q)}</p>${run.exam?'':`<p>${q.why}</p>`}${g?`<div class="pts"><img src="${I('p_coin')}" alt=""><bdi dir="ltr">+${g}</bdi></div>`:'<p class="sub">את השאלה הזאת כבר תרגלת הרבה היום. מחר היא שוב תיתן נקודות.</p>'}<button class="btn t" id="nx">הלאה</button>`);d.querySelector('#nx').onclick=next;if(!run.exam)teach(P.voice?[pr,full(q),q.why]:q.why);return}
 snd.no();if(el)el.classList.add('shake');if(!run.tries&&!re)count(0);run.tries++;if(q.t=='open'&&el){const x=q.no.indexOf(el.dataset.o);if(x>=0){S.q[id]=S.q[id]||{r:0,w:0};S.q[id].x=x}}
 ev(x.r=='part'?'חלקי':'טעות',{q:id,how:run.how,try:run.tries,said:run.how=='voice'?run.said.slice(0,120):undefined,pick:el?(el.dataset.o||el.dataset.k||el.dataset.p||'').slice(0,60)||undefined:undefined,ex:run.exam?1:undefined});
 const voice=run.how=='voice',said=voice?`<p class="sub">שמעתי: "${esc(run.said)}"</p>${VIEW?'':'<button class="link" id="dad">אבא, תבדוק</button>'}`:'';
 const half=run.exam&&x.r=='part'&&run.tries<2;
 // במבחן: בלי הסברים באמצע, הכול מוסבר בסוף
 if(run.exam&&!half){mark(id,false);run.wrong=(run.wrong||[]).concat(id);save();const d=sheet('no',`<h2>ממשיכים</h2><p>את ההסבר {תקבלי|תקבל} בסוף המבחן.</p>${said}<button class="btn" id="nx">הלאה</button>`);d.querySelector('#nx').onclick=()=>{run.ok++;next()};dad(d);return}
 const last=q.t=='tf'||run.tries>=(q.t=='open'&&!voice?2:3);
 // קודם תגובה לטעות עצמה
 let tip=x.tip||'';if(!tip&&q.t=='open'&&el){const k=q.no.indexOf(el.dataset.o);if(k>=0)tip=q.nof[k]}
 if(q.t=='who'){if(x.swap)tip='השמות נכונים, אבל התהפכו. מי דיבר, ומי הקשיב?';else{const w=el?el.dataset.k:x.f===false?x.said:x.t===false?x.to:'';if(w)tip=`${P.people[w].n}? ${P.people[w].bio}`}}
 if(q.t=='order'&&el&&!tip){const w=seqOf(q)[run.done],pv=seqOf(q)[run.done-1];tip=pv?`מה שבא אחרי ${pv[1]} מתחיל באות ${w[1][0]}.`:`הראשון ברשימה מתחיל באות ${w[1][0]}.`}
 if(last){if(!re)mark(id,false);if(!run.seen[id])run.miss=(run.miss||[]).concat(id);run.seen[id]=1;run.list.splice(Math.min(run.i+3,run.list.length),0,id);save();
  const d=sheet('no',`${nkA()}<h2>{בואי|בוא} נלמד את זה</h2>${tip?`<p>${tip}</p>`:''}<p class="ans">${full(q)}</p><p>${q.why}</p><p class="sub">השאלה תחזור עוד מעט, ואז {תעני|תענה} לבד.</p>${said}${vidFor(id)?'<button class="link" id="vs">▶ לראות את הסרטון</button>':''}<button class="btn" id="nx">הבנתי</button>`);const vs=d.querySelector('#vs');if(vs)vs.onclick=()=>video(vidFor(id));d.querySelector('#nx').onclick=next;dad(d);gate(d.querySelector('#nx'),P.voice?[tip,P.lines.ans,full(q),q.why]:`${tip} התשובה היא: ${full(q)}. ${q.why}`);return}
 let title='עוד לא',hint;
 if(half)title='כמעט!',tip='',hint='התחלת נכון, אבל חסר משהו. {נסי|נסה} להשלים.';
 else if(x.r=='part'){title='כמעט!';if(q.t=='who'){tip=x.miss[0]?`הדובר נכון: ${P.people[q.from].n}.`:`נכון, זה נאמר אל ${P.people[q.to].n}.`;hint=x.miss[0]?'ואל מי הדברים נאמרו?':'ומי אמר?'}else if(q.t=='order')hint='{אמרי|אמור} את הכול ברצף. '+q.hint[0];else{const ok=q.need.map((_,k)=>k).filter(k=>!x.miss.includes(k));tip=(q.got&&ok.length?q.got[ok[0]]:'')||tip;hint=run.tries>1?q.h2:q.hint[x.miss[0]]||q.hint[0]}}
 else hint=run.tries>1&&q.h2?q.h2:q.hint[0];
 const ch=run.tries>=2&&voice;
 const d=sheet('part',`${nkA()}<h2>${title}</h2>${tip?`<p>${tip}</p>`:''}<p><b>רמז:</b> ${hint}</p>${said}<button class="btn" id="nx">${ch?'מנסה עם תשובות לבחירה':'מנסה שוב'}</button>`);gate(d.querySelector('#nx'),P.voice?[tip,hint]:`${title}. ${tip} ${hint}`);
 d.querySelector('#nx').onclick=()=>{hush();d.remove();if(ch)draw('choice');else if(voice)draw();else if(q.t=='who')draw('choice')};dad(d)}
/* הבלשית בתחפושת, והקשקשן עובר בלי לשים לב */
function hideScene(q){const Z=Shapes,n=q.t=='sides'?q.n:0,a=n?Z.reg(n,40,160,58):Z.fit(q.kind=='square'?[[0,0],[1,0],[1,1],[0,1]]:q.kind=='rect'?[[0,0],[2,0],[2,1],[0,1]]:q.kind=='eq'?Z.reg(3,10):q.kind=='iso'?Z.bySides(3,5,5):q.kind=='sca'?Z.bySides(7,5,6):q.kind=='right'?Z.bySides(4,3,5):q.kind=='obtuse'?Z.bySides(4,3.4,6.6):Z.bySides(5,5.4,5.8),110,74,160,58);const c=a.map(p=>p.join()).join(' ');return `<div class="hs">${Z.svg([60,260].map(x=>`<polygon points="${c}" transform="translate(${x-160})" fill="#a9bff5" stroke="#6f8ad0" stroke-width="4" stroke-linejoin="round"/>`).join('')+Z.body(a,{hat:false,fill:'#a9bff5',s:.85,hide:1,face:1})+`<g class="wk"><g transform="translate(0 28) scale(.62)">${Z.kash()}</g></g>`,'0 0 320 116')}</div>`}
function dad(d){const b=d.querySelector('#dad');if(b)b.onclick=()=>{S.checks=S.checks.concat({id:uid(),q:run.id,said:run.said.slice(0,140),d:today()}).slice(-15);save();b.replaceWith(Object.assign(document.createElement('p'),{className:'sub',textContent:`נשלח ל${LB()}. אם התשובה טובה, הנקודות יגיעו אלייך.`}))}}
function next(){hush();run.i++;run.n=(run.n||0)+1;const g=P.points.game;if(g&&!run.exam&&run.n%g.every==0&&run.i<run.list.length&&run.ok<run.total)return mini();ask()}
/* ---------- סבב משחק באמצע תחנה ---------- */
function mini(force){const G=P.points.game,own=run.s.minis||Object.keys(P.minis);run.mi=run.mi==null?Math.random()*own.length|0:run.mi+1;const id=force||own[run.mi%own.length],m=P.minis[id];let stop=null;
 if(!S.g||S.g.d!==today())S.g={d:today(),p:0};
 const u=k=>k&&I(k),o={...m,items:m.items&&m.items.map(I),avoids:m.avoids&&m.avoids.map(I),item:u(m.item),goal:u(m.goal),hero:u(m.hero),avoid:u(m.avoid),coin:I('p_coin'),max:G.max,snd,pairs:m.from&&m.from!='people'?P[m.from].map(p=>[I('p_'+p[0]),p[1]]):Object.values(P.people||{}).filter(p=>p.img&&p.mem!==false).map(p=>[I(p.img),p.n])};
 view(`<section class="scr st mini"><div class="body mid"><img src="${m.hero?o.hero:m.item?o.item:m.items?o.items[0]:I('p_coin')}" class="mico ${m.hero&&!P.lines?'rd':''}" alt=""><p class="lead" style="justify-content:center">סבב משחק!</p><h1 style="font-size:38px;color:var(--coral2)">${m.name}</h1><p class="q" style="font-size:22px">${m.how}</p><button class="btn" id="g">משחקים!</button><button class="link" id="sk">לדלג לשאלה הבאה</button></div></section>`);
 ev('סבב משחק',{m:m.name});snd.win();on('#sk',()=>{ev('דילוג על משחק',{m:m.name});ask()});
 on('#g',()=>{view('<section class="scr st"><div id="mg"></div><button class="round mx" aria-label="סיום המשחק">✕</button></section>');let fin=false;const end=(p,late)=>{if(fin)return;fin=true;if(stop)stop();p=Math.max(0,Math.min(G.max,Math.round(p)));const got=Math.min(p,Math.max(0,G.day-S.g.p));S.g.p+=got;S.pts+=got;run.pts+=got;ev('סיום משחק',{m:m.name,p:got});save();
   view(`<section class="scr st"><div class="bar"><span></span>${chip()}</div><div class="body mid"><h1 style="font-size:38px;color:var(--coral2)">${late||(p?m.win:'ניסיון יפה!')}</h1><div style="display:flex;justify-content:center;align-items:center;gap:10px;font-size:44px;font-weight:700"><img src="${I('p_coin')}" width="64" alt="">${pl(got)}</div>${got<p?'<p class="sub">הגעת למקסימום נקודות ממשחקים להיום. מחר יהיו עוד.</p>':''}<p class="q" style="font-size:21px">${m.fact}</p><button class="btn t" id="nx">ממשיכים לשאלות</button></div></section>`);if(p){snd.win();confetti(120)}teach(m.fact);on('#nx',()=>{hush();ask()})};
  on('.mx',()=>end(0));stop=Mini[m.type]($('#mg'),o,end)})}
function finish(){drop();const r=run,p=r.first/r.total;let extra='',title,sc=0;
 if(r.exam){const g=Math.round((r.total-(r.wrong||[]).length)/r.total*100),pass=g>=P.points.examPass,b=pass&&(!S.exam||S.exam.bonus!==today());S.exam={first:S.exam?S.exam.first??S.exam.last:g,n:(S.exam?S.exam.n||1:0)+1,best:Math.max(g,S.exam?S.exam.best:0),last:g,bonus:b?today():S.exam&&S.exam.bonus,d:today()};if(b){S.pts+=P.points.exam;r.pts+=P.points.exam}title=pass?'אלופה!':'כל הכבוד שסיימת!';extra=`<p class="big" style="font-size:64px;color:var(--teal2)">${g}</p>${b?`<p class="q" style="font-size:20px">כולל בונוס של ${P.points.exam} נקודות</p>`:''}`;if(srv.video&&pass)extra+=`<button class="btn t" id="dv">יש לך הפתעה מ${LB()}</button>`}
 else if(r.s.fix){title='התחזקת!';extra=`<p class="q" style="font-size:21px">תרגלת ${r.total===1?'שאלה אחת':r.total+' שאלות'} שהיו קשות. ככה לומדים.</p>`}
 else{sc=p>=.85?3:p>=.5?2:1;S.st[r.s.id]=Math.max(S.st[r.s.id]||0,sc);title=P.lines?'התיק נפתר!':'סיימת את התחנה!';extra=`${r.s.proof?proofC(r.s):''}<div style="font-size:54px;transform:scale(1.6);margin:14px">${stars(sc)}</div><p class="sub">${sc<3?'כדי לקבל שלושה כוכבים, {עני|ענה} נכון כבר בניסיון הראשון.':'שלושה כוכבים! ידעת כמעט הכול בניסיון ראשון.'}</p>`}
 const weak=[...new Set(r.exam?r.wrong||[]:r.miss||[])];extra+=weak.length?`<div class="rev"><h3>מה כדאי לחזק</h3>${weak.map(i=>{const q=P.q[i];return `<details><summary>${q.t=='who'?`"${q.q}"`:q.q}</summary><p class="ans">${full(q)}</p><p>${q.why}</p></details>`}).join('')}<button class="btn" id="fx1">לתרגל רק את אלה</button></div>`:`<p class="sub">ענית על הכול בלי להיתקע.</p>`;
 ev(r.exam?'סיום מבחן':'סיום תחנה',{st:r.s.id,p:r.pts,m:r.exam?'ציון '+S.exam.last:`${r.first} מתוך ${r.total} בניסיון ראשון`});save();const nx=prizes().filter(z=>z.price>bal()).sort((a,b)=>a.price-b.price)[0],can=prizes().some(z=>z.price<=bal());
 view(`<section class="scr st">${hero({img:P.finish},0,'')}<div class="body mid"><h1 style="font-size:36px;color:var(--coral2)">${title}</h1>${extra}<div class="pts" style="display:flex;justify-content:center;align-items:center;gap:8px;font-size:28px;font-weight:700"><img src="${I('p_coin')}" width="44" alt=""><bdi dir="ltr">+${r.pts}</bdi></div><p class="q" style="font-size:20px">${can?'יש לך מספיק נקודות לפרס!':nx?`עוד ${nx.price-bal()} נקודות ל${esc(nx.name)}`:''}</p>${can?'<button class="btn" id="sh">לבחור פרס</button>':''}<button class="btn t" id="mp">למפה</button></div></section>`);
 snd.win();confetti(170);if(P.voice&&say$()){const w=r.exam?(S.exam.last>=P.points.examPass?P.lines.win:''):r.s.fix?'':P.lines.done;if(w)setTimeout(()=>!run&&speak(w),1100)}on('#mp',map);on('#sh',()=>shop(map));on('#fx1',()=>fixRun(weak));on('#dv',()=>{open(srv.video,'_blank','noopener')});run=null}
/* ---------- פרסים ---------- */
function shop(back){const dn=srv.redDone||{};view(`<section class="scr" style="background:var(--sand)"><div class="top"><button class="round" id="x" aria-label="חזרה">✕</button><h2>הפרסים שלי</h2>${chip()}</div><div class="body">${prizes().length?'':`<p class="q">עוד לא נבחרו פרסים. {בקשי|בקש} מ${LB()} לבחור פרסים בדף ההורה. בינתיים הנקודות נשמרות!</p>`}${prizes().map(z=>{const c=bal()>=z.price;return `<div class="prz ${c?'can':''}"><img src="${I('p_gift')}" alt=""><b>${esc(z.name)}</b><div><div class="pg"><i style="width:${Math.min(100,Math.max(0,bal())/z.price*100)}%"></i></div><small>${c?`${z.price} נקודות`:`עוד ${z.price-bal()} נקודות`}</small></div>${c?`<button class="btn" data-z="${esc(z.id)}">אני רוצה את זה</button>`:''}</div>`}).join('')}
 ${W.red.length?`<h3 style="font-size:22px;margin-top:8px">מה כבר בחרתי</h3>${[...W.red].reverse().map(r=>`<div class="prz" style="display:block"><b>${esc(r.name)}</b><br><small>${dn[r.id]?'הפרס אושר! 🎉':`מחכה ל${LB()}`}</small>${dn[r.id]?'':`<a class="btn t" style="text-decoration:none" target="_blank" rel="noopener" href="${esc(waURL(srv.phone,`${LB()}, הגעתי ל־${r.price} נקודות במשחק הלמידה ובחרתי פרס: ${r.name}!`))}">לספר ל${LB()} בוואטסאפ</a>`}</div>`).join('')}`:''}</div></section>`);
 on('#x',back);on('[data-z]',e=>{const z=prizes().find(p=>p.id==e.dataset.z);if(e.dataset.sure){if(bal()<z.price)return;ev('בחירת פרס',{m:z.name,p:-z.price});W.spent+=z.price;W.red.push({id:uid(),name:z.name,price:z.price,d:today()});saveW();snd.win();confetti(150);shop(back);toast(`בחרת פרס! עכשיו {ספרי|ספר} ל${LB()}.`)}else{e.dataset.sure=1;e.textContent=gx('{בטוחה|בטוח}? ')+`זה יעלה ${z.price} נקודות`}})}
/* ---------- מצב צפייה: סרגל עליון, דילוג בין שאלות, תשובה ומשחקים קטנים ---------- */
function vbar(q){let b=$('#vb');if(!b){b=document.createElement('div');b.id='vb';document.body.prepend(b);document.body.classList.add('vw')}
 b.innerHTML=`<button id="vx">לסיום</button>`+(q?`<button id="vp" ${run.i?'':'disabled'}>הקודמת</button><button id="va">התשובה</button><button id="vn">הבאה</button>`:'<span>מצב צפייה · שום דבר לא נשמר</span>');
 $('#vx').onclick=()=>{hush();history.length>1?history.back():location.replace('hore.html')};if(!q)return;
 const go=d=>{hush();app.querySelectorAll('.vid').forEach(v=>v.remove());run.i+=d;run.ok=Math.min(run.i,run.total);ask()};$('#vp').onclick=()=>go(-1);$('#vn').onclick=()=>go(1);$('#va').onclick=vans}
function vans(){hush();app.querySelectorAll('.sheet').forEach(e=>e.remove());const q=run.q,h=[...[].concat(q.hint||[]),q.h2].filter(Boolean),w=(q.no||[]).map((n,i)=>q.nof&&q.nof[i]?[n,q.nof[i]]:0).filter(Boolean);
 const d=sheet('',`<h2>התשובה</h2><p class="ans">${full(q)}</p><p>${q.why}</p>${h.length?`<details><summary>הרמזים</summary>${h.map(x=>`<p>${x}</p>`).join('')}</details>`:''}${w.length?`<details><summary>מה אומרים אחרי טעות</summary>${w.map(x=>`<p><b>${x[0]}</b><br>${x[1]}</p>`).join('')}</details>`:''}<button class="btn t" id="cl">חזרה לשאלה</button>`);d.querySelector('#cl').onclick=()=>{hush();d.remove()}}
function vminis(){run=null;view(`<section class="scr" style="background:var(--sand)"><div class="top"><button class="round" id="x" aria-label="חזרה">✕</button><h2>המשחקים הקטנים</h2><span></span></div><div class="body">${Object.entries(P.minis).map(([k,m])=>`<button class="btn w" data-mi="${k}">${m.name}</button>`).join('')}</div></section>`);on('#x',map);on('[data-mi]',e=>{snd.tap();run={only:1,s:P.stations[0],pts:0};mini(e.dataset.mi)})}
/* ---------- התחלה ---------- */
const stop_=(h,p)=>view(`<section class="scr home"><div class="body mid"><img src="${I('p_gift')}" width="120" style="align-self:center" alt=""><h1>${h}</h1><p class="q">${p}</p></div></section>`);
/* כניסה עם קוד קצר, לילד בלי טלפון: מקלידים 8 ספרות מדף ההורה */
function codeIn(h){hush();stop_(h||'שלום!','כדי להיכנס, מקלידים את הקוד שההורים קיבלו, או פותחים את הקישור האישי.');$('.body').insertAdjacentHTML('beforeend','<form id="cf"><input id="ci" class="codei" inputmode="numeric" autocomplete="off" dir="ltr" maxlength="10" placeholder="0000 0000" aria-label="קוד כניסה"><p class="err" id="ce" role="alert"></p><button class="btn">להיכנס</button></form>');
 $('#cf').onsubmit=async e=>{e.preventDefault();const b=$('#cf .btn'),c=$('#ci').value.replace(/\D/g,'');if(c.length!=8)return void($('#ce').textContent='צריך 8 ספרות.');b.disabled=true;try{const j=await post({action:'code',code:c});const n='#k='+j.kid;if(location.hash==n)location.reload();else location.hash=n.slice(1)}catch(x){b.disabled=false;$('#ce').textContent={bad_code:'הקוד לא נכון. כדאי לבדוק שוב.',wait:'היו הרבה ניסיונות. אפשר לנסות שוב בעוד כמה דקות.',not_active:'הקוד עוד לא פעיל. אפשר לפנות להורים.'}[x.err]||'אין חיבור כרגע. אפשר לנסות שוב.'}}}
addEventListener('hashchange',()=>location.reload());
const expose=()=>window.__g={mini,video,home,open_,get S(){return S},get W(){return W},get SS(){return SS},get run(){return run},get P(){return P},bal,judge,start,map,shop,station,draw};
(async()=>{if(VIEW){try{IX=await getJ('packs/index.json')}catch(e){W=freshW();return stop_('אין חיבור כרגע','אפשר לרענן את הדף בעוד רגע.')}
  W=freshW();GEN=hash.get('g')=='m'?'m':'f';srv={g:GEN,mic:hash.has('mic'),prizes:IX.prizes||[]};CAT=IX.packs.map(p=>({id:p.id,state:'live',exam:''}));expose();const m=hash.get('m');return CAT.some(c=>c.id==m)?open_(m):home()}
 if(!ukey)return codeIn();
 const h=DB.get(K('home'));if(h){srv=h.srv||{};CAT=h.CAT||[];GEN=srv.g||'f'}W=DB.get(K('wal'));dirty=new Set(DB.get(K('dirty'))||[]);L=(DB.get(K('log'))||[]).concat(L);
 try{IX=await getJ('packs/index.json')}catch(e){}
 for(const p of IX.packs){const s=DB.get(K(p.id));if(s)SS[p.id]=Object.assign(fresh(p.id),s)}
 const had=!!W;if(had)home();else view('<section class="scr home"><div class="body mid"><p class="q">טוענים את המשחק...</p></div></section>');
 try{const j=await api({action:'load'});for(const id in j.states)if(!SS[id]||j.states[id].rev>SS[id].rev){SS[id]=Object.assign(fresh(id),j.states[id]);DB.set(K(id),SS[id]);if(pk==id&&!run)S=SS[id]}else if(SS[id].rev>j.states[id].rev)dirty.add(id);
  if(!W||j.wallet.rev>W.rev)W=Object.assign(freshW(),j.wallet);DB.set(K('wal'),W);took(j);if(!pk)home();
  // קישור ישיר לחומר אחד: #k=...&m=<חומר>
  const go=hash.get('m');if(go&&!pk){if(CAT.some(c=>c.id==go)&&IX.packs.some(p=>p.id==go)&&!(srv.hide||[]).includes(go))open_(go);else toast('המשחק הזה עוד לא פתוח. בינתיים אפשר לבחור משחק אחר.')}
  ev('כניסה למשחק',{v:VER,m:navigator.userAgent.replace(/.*?\((.*?)\).*?((?:CriOS|Chrome|Version|SamsungBrowser)\/\d+).*/,'$1 $2').slice(0,90),say:window.speechSynthesis&&speechSynthesis.getVoices().some(v=>/^(he|iw)/.test(v.lang))?1:0})}
 catch(e){if(['no_access','no_user','not_active'].includes(e.err))return codeIn('הקישור לא פעיל');if(!had)return stop_('אין חיבור כרגע','{בדקי|בדוק} שיש אינטרנט, ואז {פתחי|פתח} שוב.')}
 expose()})();
