// בודק תשובות מדוברות. בלי שרת ובלי מפתח: נרמול טקסט + מושגים נדרשים.
(function(g){
const FIN={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'};
function norm(s){return ' '+String(s||'').replace(/[\u0591-\u05C7]/g,'').replace(/\bה['׳]/g,'השם').replace(/(^|\s)ה['׳](?=\s|$)/g,'$1השם').replace(/["'׳״]/g,'').replace(/[^א-ת0-9a-z ]/gi,' ').replace(/[ךםןףץ]/g,c=>FIN[c]).replace(/\s+/g,' ').trim()+' '}
const PRE='[והבלמשכ]{0,3}';
const exact=(t,b)=>new RegExp(' '+PRE+b+' ').test(t);
function has(t,alt){const a=norm(alt).trim();
  if(a.includes(' '))return new RegExp(' '+PRE+a).test(t);
  if(a.length<=3)return new RegExp(' '+PRE+a+' ').test(t);
  if(new RegExp(' '+PRE+a).test(t))return true;
  if(a.length>=5)return t.trim().split(' ').some(w=>[w,w.slice(1)].some(x=>Math.abs(x.length-a.length)<2&&lev(x,a)<2));
  return false}
function lev(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const q=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!==b[j-1]));p=q}}return d[b.length]}
function open(q,said){const t=norm(said);if(!t.trim())return{r:'none'};const tr=(q.trap||[]).find(x=>x[0].some(b=>exact(t,b))),tip=tr&&tr[1];
  if(q.bad&&q.bad.some(b=>exact(t,b)))return{r:'no',tip};
  const miss=q.need.map((g,i)=>g.some(a=>has(t,a))?-1:i).filter(i=>i>=0);
  return{r:!miss.length?'yes':miss.length<q.need.length?'part':'no',miss,tip}}
// מי אמר למי: היעד הוא מי שבא אחרי "אל" או "ל"
function people(P,said){const t=norm(said);const L=[];for(const k in P)for(const v of P[k].v)L.push([k,v]);L.sort((a,b)=>b[1].length-a[1].length);
  let s=t;const hit=[];for(const[k,v]of L){const re=new RegExp('( )(אל |ל|ו|ול|ואל )?(ה)?'+v+'(?= )','g');s=s.replace(re,(m,sp,pre,h,off)=>{hit.push({k,off,to:/ל/.test(pre||''),and:/ו/.test(pre||'')});return' '+'#'.repeat(m.length-1)})}
  hit.sort((a,b)=>a.off-b.off);let from=[],to=[],tgt=false;for(const h of hit){if(h.to)tgt=true;else if(!h.and&&!tgt)tgt=false;(tgt?to:from).push(h.k)}
  return{from,to}}
function sameP(P,want,got){if(!got.length)return null;const ok=[want,...(P[want].also||[])];return got.some(g=>ok.includes(g))}
function who(P,q,said){const h=people(P,said);if(!h.from.length&&!h.to.length)return{r:'none'};
  const f=sameP(P,q.from,h.from),t=sameP(P,q.to,h.to);
  if(f&&t)return{r:'yes'};if((f&&t===null)||(t&&f===null))return{r:'part',miss:[f?1:0]};return{r:'no',f,t,swap:!!(sameP(P,q.from,h.to)&&sameP(P,q.to,h.from)),said:h.from[0],to:h.to[0]}}
function order(pl,said){const t=norm(said);let last=-1,n=0,pv='';const miss=[];for(const p of pl){const m=p[2].map(a=>t.search(new RegExp(' ('+PRE+')'+a+' '))).filter(i=>i>=0);if(!m.length){miss.push(p[1]);continue}n++;const i=Math.min(...m);if(i<last)return{r:'no',tip:`${p[1]} באה אחרי ${pv}, ולא לפניה.`};last=i;pv=p[1]}
  return n==pl.length?{r:'yes'}:n>=3?{r:'part',miss:[0],tip:`הסדר נכון! חסר עוד: ${miss.length} מכות.`.replace('1 מכות','מכה אחת')}:{r:n?'no':'none'}}
function best(rs){const o={yes:3,part:2,no:1,none:0};return rs.sort((a,b)=>o[b.r]-o[a.r])[0]||{r:'none'}}
g.Check={norm,run(pack,q,alts){return best(alts.map(s=>q.t=='open'?open(q,s):q.t=='who'?who(pack.people,q,s):q.t=='order'?order(pack[q.list||'plagues'],s):{r:'none'}))}};
if(typeof module!='undefined')module.exports=g.Check;
})(typeof window!='undefined'?window:globalThis);
