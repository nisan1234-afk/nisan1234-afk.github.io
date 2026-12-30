// כל המשפטים שהבלשית אומרת -> lines.json [{k,t (להקראה),s (כמו על המסך)}]
const fs=require('fs'),L='/home/claude/nisan1234-afk.github.io/limud/';const vm=fs.readFileSync(L+'common.js','utf8');const vkey=eval('('+vm.match(/const vkey=(.*);\s*$/m)[1]+')');
const P=JSON.parse(fs.readFileSync(L+'packs/tzurot/pack.json')),f=s=>String(s).replace(/\{([^{}|]*)\|([^{}|]*)\}/g,'$1');
const V=JSON.parse(fs.readFileSync('vids.json','utf8')||'[]');
const say=s=>f(s).replace(/ס״מ/g,'סנטימטר').replace(/־(?=\d)/g,' ').replace(/ב׳/g,'בית').replace(/ +/g,' ');
const out=new Map(),add=s=>{if(!s)return;const k=vkey(f(s));if(!out.has(k))out.set(k,{k,s:f(s),t:say(s)})};
add(P.lines.hi);P.lines.praise.forEach(add);['ans','done','win','exam'].forEach(k=>add(P.lines[k]));
P.stations.forEach(s=>add(s.intro));for(const id in P.q){const q=P.q[id];[q.q,q.a||q.ok,q.why,...(q.hint||[]),q.h2,...(q.nof||[]),...(q.t=='open'?[q.ok,...q.no]:[]),...(q.got||[]),...(q.trap||[]).map(x=>x[1])].forEach(add)}
Object.values(P.tips).forEach(add);Object.values(P.minis).forEach(m=>add(m.fact));V.flatMap(v=>v.s.map(x=>x.t)).forEach(add);
const a=[...out.values()];fs.writeFileSync('lines.json',JSON.stringify(a,null,1));console.log(a.length,'משפטים',a.reduce((n,x)=>n+x.t.length,0),'תווים');
