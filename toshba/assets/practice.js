// מנוע תרגול משותף לכל הנושאים. הנתונים נטענים מ-practice.json של הנושא.
(function(){
const $=(s,r=document)=>r.querySelector(s), h=(t,a={},...k)=>{const e=document.createElement(t);for(const[x,v]of Object.entries(a)){if(x.startsWith('on'))e.addEventListener(x.slice(2),v);else if(x==='html')e.innerHTML=v;else e.setAttribute(x,v)}k.flat().forEach(c=>c!=null&&e.append(c));return e};
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let D,KEY,pane;
const best=(g,score,total)=>{const b=store.get(KEY)||{};const p=Math.round(score/total*100);const prev=b[g]||0;if(p>prev){b[g]=p;store.set(KEY,b)}return Math.max(p,prev)};
const done=(g,score,total,again)=>h('div',{class:'done'},h('b',{},score+' / '+total),h('p',{},'השיא שלך במשחק הזה: '+best(g,score,total)+'%'),h('button',{class:'btn pri',onclick:again},'עוד סיבוב'));
const bar=(i,n)=>h('div',{class:'bar'},h('i',{style:'width:'+(i/n*100)+'%'}));

function cards(){
  const srcs=[...new Set(D.cards.map(c=>c[0]))];let filt='',queue,known,flip;
  const sel=h('select',{class:'btn','aria-label':'סינון לפי מקור',onchange:e=>{filt=e.target.value;start()}},h('option',{value:''},'כל המקורות'),srcs.map(s=>h('option',{value:s},s)));
  const box=h('div');
  function start(){queue=shuf(D.cards.filter(c=>!filt||c[0]===filt));known=0;show()}
  function show(){box.innerHTML='';const total=D.cards.filter(c=>!filt||c[0]===filt).length;
    if(!queue.length){box.append(done('cards',total,total,start));return}
    const c=queue[0];flip=false;
    const fc=h('div',{class:'fc',role:'button',tabindex:0,'aria-label':'הפיכת הכרטיס',onclick:()=>fc.classList.toggle('flip'),onkeydown:e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();fc.classList.toggle('flip')}}},
      h('div',{class:'fc-in'},h('div',{class:'fc-f'},h('small',{},c[0]),h('b',{},c[1]),h('span',{class:'hint'},'הקישו כדי להפוך')),h('div',{class:'fc-b'},h('small',{},c[1]),h('span',{},c[2]))));
    box.append(bar(known,total),h('p',{class:'stat'},'יודעים: '+known+' מתוך '+total+'. כרטיס שסימנתם „עוד לא” יחזור בהמשך.'),fc,
      h('div',{class:'row',style:'justify-content:center'},h('button',{class:'btn bad',onclick:()=>{queue.push(queue.shift());show()}},'עוד לא'),h('button',{class:'btn good',onclick:()=>{queue.shift();known++;show()}},'יודע/ת')));
  }
  pane.append(h('h2',{},'כרטיסיות למידה'),h('p',{class:'sub'},'מושג בצד אחד, הסבר בצד השני. נסו להסביר לעצמכם לפני שהופכים.'),h('div',{class:'row'},sel),box);start();
}

function match(){
  let r=0;const box=h('div');
  const sel=h('select',{class:'btn','aria-label':'בחירת סבב',onchange:e=>{r=+e.target.value;start()}},D.match.map((m,i)=>h('option',{value:i},m.name)));
  function start(){box.innerHTML='';const P=D.match[r].pairs;let pick=null,ok=0,miss=0;const t0=Date.now();
    const st=h('p',{class:'stat'},'');const upd=()=>st.textContent='התאמות: '+ok+' מתוך '+P.length+' · טעויות: '+miss;upd();
    const mk=(txt,id,side)=>{const b=h('button',{class:'tile'},txt);b.dataset.id=String(id);b.dataset.side=side;b.onclick=()=>{
      if(b.classList.contains('ok'))return;
      if(!pick||pick.dataset.side===side){if(pick)pick.classList.remove('sel');pick=b;b.classList.add('sel');return}
      if(pick.dataset.id===String(id)){[pick,b].forEach(x=>{x.classList.remove('sel');x.classList.add('ok');x.disabled=true});ok++;pick=null;upd();
        if(ok===P.length){const s=Math.round((Date.now()-t0)/1000);box.append(h('p',{class:'fb ok'},'כל הכבוד! סיימתם ב־'+s+' שניות עם '+miss+' טעויות.'),h('button',{class:'btn pri',onclick:start},'שוב'));best('match'+r,P.length,P.length+miss)}}
      else{miss++;upd();[pick,b].forEach(x=>{x.classList.remove('sel');x.classList.add('no');setTimeout(()=>x.classList.remove('no'),400)});pick=null}};return b};
    box.append(st,h('div',{class:'mt'},h('div',{class:'col'},shuf(P.map((p,i)=>mk(p[0],i,'a')))),h('div',{class:'col'},shuf(P.map((p,i)=>mk(p[1],i,'b'))))));
  }
  pane.append(h('h2',{},'התאמה'),h('p',{class:'sub'},'הקישו על מושג מימין ואז על ההסבר שלו משמאל.'),h('div',{class:'row'},sel),box);start();
}

function sort(){
  let r=0;const box=h('div');
  const sel=h('select',{class:'btn','aria-label':'בחירת משחק',onchange:e=>{r=+e.target.value;start()}},D.sort.map((m,i)=>h('option',{value:i},m.name)));
  function start(){const S=D.sort[r];const items=shuf(S.items);let i=0,score=0;const wrong=[];
    function show(){box.innerHTML='';
      if(i===items.length){box.append(done('sort'+r,score,items.length,start));if(wrong.length)box.append(h('div',{class:'rev'},h('b',{},'כדאי לחזור על:'),h('ul',{},wrong.map(w=>h('li',{},h('b',{},w[0]+': '),S.bins[w[1]]+'. '+w[2])))));return}
      const it=items[i];
      box.append(bar(i,items.length),h('div',{class:'item'},it[0]),h('div',{class:'bins',style:'--n:'+S.bins.length},S.bins.map((b,bi)=>h('button',{class:'btn',onclick:e=>{
        const ok=bi===it[1];if(ok)score++;else wrong.push(it);
        box.querySelectorAll('.bins .btn').forEach((x,xi)=>{x.disabled=true;if(xi===it[1])x.classList.add('good');else if(x===e.currentTarget)x.classList.add('bad')});
        box.append(h('div',{class:'fb '+(ok?'ok':'no')},h('b',{},ok?'נכון. ':'לא בדיוק. '),it[2]),h('p',{},h('button',{class:'btn pri',onclick:()=>{i++;show()}},'הבא')));
        box.querySelector('.fb').nextSibling.querySelector('button').focus();}},b))));
    }show();}
  pane.append(h('h2',{},'מיון'),h('p',{class:'sub'},'לאן שייך כל פריט? אחרי כל תשובה מופיע ההסבר.'),h('div',{class:'row'},sel),box);start();
}

function cloze(){
  let r=0;const box=h('div');
  const sel=h('select',{class:'btn','aria-label':'בחירת משנה',onchange:e=>{r=+e.target.value;start()}},D.cloze.map((m,i)=>h('option',{value:i},m.name)));
  function start(){box.innerHTML='';const parts=D.cloze[r].text.split(/\[\[(.*?)\]\]/);const blanks=[];let cur=0;
    const p=h('div',{class:'cz'});parts.forEach((t,k)=>{if(k%2===0)p.append(t);else{const b=h('button',{class:'blank','aria-label':'מקום ריק'},' ');b.dataset.ans=t;b.onclick=()=>{if(b.dataset.chip){bank.children[b.dataset.chip].classList.remove('used');delete b.dataset.chip;b.textContent=' ';b.className='blank'}cur=blanks.indexOf(b);mark()};blanks.push(b);p.append(b)}});
    const words=shuf(blanks.map(b=>b.dataset.ans));
    const bank=h('div',{class:'bank'},words.map((w,wi)=>h('button',{class:'chip',onclick:e=>{const b=blanks[cur]||blanks.find(x=>!x.dataset.chip);if(!b)return;if(b.dataset.chip)bank.children[b.dataset.chip].classList.remove('used');b.textContent=w;b.dataset.chip=wi;b.className='blank';e.currentTarget.classList.add('used');cur=blanks.findIndex(x=>!x.dataset.chip);mark()}},w)));
    function mark(){blanks.forEach((b,k)=>b.classList.toggle('cur',k===cur))}mark();
    const res=h('div');
    box.append(p,bank,h('p',{class:'row'},h('button',{class:'btn pri',onclick:()=>{let s=0;blanks.forEach(b=>{const ok=b.textContent===b.dataset.ans;b.classList.add(ok?'ok':'no');if(ok)s++});res.innerHTML='';res.append(h('div',{class:'fb '+(s===blanks.length?'ok':'no')},s+' מתוך '+blanks.length+' במקום. '+(s===blanks.length?'מצוין!':'הקישו על מילה אדומה כדי להחזיר אותה למאגר.'))) ;best('cloze'+r,s,blanks.length)}},'בדיקה'),h('button',{class:'btn',onclick:start},'מההתחלה')),res);
  }
  pane.append(h('h2',{},'השלמת משנה'),h('p',{class:'sub'},'הקישו על מילה מהמאגר, והיא תיכנס למקום הריק המסומן.'),h('div',{class:'row'},sel),box);start();
}

function tf(){
  const box=h('div');
  function start(){const items=shuf(D.tf);let i=0,score=0;
    function show(){box.innerHTML='';if(i===items.length){box.append(done('tf',score,items.length,start));return}
      const it=items[i];box.append(bar(i,items.length),h('div',{class:'st'},it[0]),h('div',{class:'tfb'},[['נכון',1],['לא נכון',0]].map(([l,v])=>h('button',{class:'btn',onclick:e=>{
        const ok=v===it[1];if(ok)score++;box.querySelectorAll('.tfb .btn').forEach(x=>x.disabled=true);e.currentTarget.classList.add(ok?'good':'bad');
        box.append(h('div',{class:'fb '+(ok?'ok':'no')},h('b',{},(it[1]?'נכון. ':'לא נכון. ')),it[2]),h('p',{},h('button',{class:'btn pri',onclick:()=>{i++;show()}},'הבא')))}},l))));}
    show()}
  pane.append(h('h2',{},'נכון או לא נכון'),h('p',{class:'sub'},'רוב הטענות בנויות על טעויות נפוצות בבגרות.'),box);start();
}

const G=[['cards','כרטיסיות',cards],['match','התאמה',match],['sort','מיון',sort],['cloze','השלמת משנה',cloze],['tf','נכון או לא',tf]];
async function init(){
  const root=$('#practice');pane=h('section',{class:'pane',id:'pane','aria-live':'polite'});
  try{D=await (await fetch(root.dataset.src)).json()}catch(e){root.append(h('p',{class:'fb no'},'לא הצלחנו לטעון את התרגול. רעננו את הדף.'));return}
  KEY='toshba-practice-'+D.topic;
  const tabs=h('div',{class:'pr-tabs',role:'tablist'});
  const go=k=>{const g=G.find(x=>x[0]===k)||G[0];pane.innerHTML='';tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===g[0]));g[2]();history.replaceState(null,'','#'+g[0])};
  G.forEach(([k,l])=>{const b=h('button',{role:'tab',onclick:()=>go(k)},l);b.dataset.k=k;tabs.append(b)});
  root.append(tabs,pane);go(location.hash.slice(1));
}
document.addEventListener('DOMContentLoaded',init);
})();
