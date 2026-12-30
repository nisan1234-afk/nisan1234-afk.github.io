const S=require('/home/claude/nisan1234-afk.github.io/limud/shapes.js'),P=require('/home/claude/nisan1234-afk.github.io/limud/packs/tzurot/pack.json');
global.window=undefined;let bad=0;const T=(n,g,w)=>{if(g!==w){bad++;console.log('כשל',n,g,w)}};const c=S.check;
T('sq',c('square',[[1,0],[4,0],[4,3],[1,3]]),'');T('sq tilt',c('square',[[2,0],[4,2],[2,4],[0,2]]),'');T('sqLen',c('square',[[1,1],[5,1],[5,3],[1,3]]),'sqLen');T('cross',c('square',[[1,1],[4,4],[4,1],[1,4]]),'cross');T('rh',c('square',[[1,0],[4,1],[5,4],[2,3]]),'sqAng');
T('rect',c('rect',[[0,1],[5,1],[5,3],[0,3]]),'');T('rcSq',c('rect',[[0,0],[3,0],[3,3],[0,3]]),'rcSq');
T('eq',c('eq',[[1,3],[4,3],[3,0]],'iso'),'');T('iso',c('iso',[[1,3],[5,3],[3,1]],'iso'),'');T('isoEq',c('iso',[[1,3],[4,3],[3,0]],'iso'),'isoEq');T('sca',c('sca',[[1,3],[4,3],[1,0]],'iso'),'');
T('ac',c('acute',[[1,4],[5,4],[3,1]]),'');T('rt',c('right',[[1,4],[5,4],[1,1]]),'');T('ob',c('obtuse',[[1,4],[4,4],[6,2]]),'');T('flat',c('right',[[0,0],[1,1],[2,2]]),'flat');
for(const k in P.q){const q=P.q[k];if(q.t=='build')if(!c(q.kind,q.p,q.grid)){bad++;console.log('פתור מראש',k)}if(q.t=='angle'&&S.angK(q.from)==q.want){bad++;console.log('פתור מראש',k)}
 if(q.t=='per'){T(k,q.s.reduce((a,b)=>a+b),q.n);if(q.s.length==3){const[a,b,d]=[...q.s].sort((x,y)=>x-y);if(a+b<=d)console.log('לא משולש',k)}if(!q.a.includes(q.n+' ס״מ')){bad++;console.log('תשובה',k)}}
 if(q.t=='find'&&q.nof.length!=q.pics.length-1){bad++;console.log('nof',k)}if(q.t=='open'&&q.nof.length!=q.no.length){bad++;console.log('nof',k)}}
// סוג אמיתי של כל ציור לפי הקואורדינטות
const D=a=>a.map((p,i)=>Math.hypot(p[0]-a[(i+1)%a.length][0],p[1]-a[(i+1)%a.length][1]));for(const n in S.FIG)if(/^tri/.test(n)){const[a,b,d]=D(S.FIG[n]).sort((x,y)=>x-y),k=(a*a+b*b-d*d)/(2*a*b);console.log(n,[a,b,d].map(x=>x.toFixed(1)).join(' '),'זווית גדולה',(Math.acos(k)*180/Math.PI).toFixed(1))}
console.log(bad?'נכשל '+bad:'הגאומטריה תקינה');
