// שרת מדומה שמריץ את Code.gs האמיתי. משתמש ותיק (utest01) בפורמט הגרסה הראשונה, כדי לבדוק את המעבר.
const fs=require('fs'),http=require('http'),crypto=require('crypto');
const store=M=>({getProperty:k=>k in M?M[k]:null,setProperty:(k,v)=>{if(Buffer.byteLength(String(v))>9216)throw Error('9KB '+k);M[k]=String(v)},deleteProperty:k=>{delete M[k]},getKeys:()=>Object.keys(M),getProperties:()=>({...M})});
const A={},B={};global.PropertiesService={getScriptProperties:()=>store(A),getUserProperties:()=>store(B)};global.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
global.ContentService={MimeType:{JSON:1},createTextOutput:s=>({setMimeType:()=>s})};global.Utilities={getUuid:()=>crypto.randomUUID()};global.Logger={log(){}};const CC={};global.CacheService={getScriptCache:()=>({get:k=>CC[k]??null,put:(k,v)=>{CC[k]=v}})};
A['auth:utest01']='{"kid":"kk","par":"pp"}';A['par:utest01']=JSON.stringify({userId:'utest01',name:'נועה',phone:'0500000000',prizes:[{id:'p1',name:'גלידה',price:100}],grants:[{id:'g1',pts:50},{id:'g2',pts:50}]});
A['kid:utest01:shemot-vaera']=JSON.stringify({rev:40,userId:'utest01',pack:'shemot-vaera',pts:450,spent:100,round:3,q:{k5:{r:2,w:1,rd:3}},st:{s1:2},vid:{s1:1},red:[{id:'r1',name:'גלידה',price:100,d:'2026-12-23'}],checks:[],applied:['g1'],exam:null});
(0,eval)(fs.readFileSync(__dirname+'/../server/Code.gs','utf8'));setup();A.admin='adm';const c=JSON.parse(A['cls:c1']);c.code='abc123';A['cls:c1']=JSON.stringify(c);
http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{r.setHeader('Access-Control-Allow-Origin','*');r.end(q.url=='/dump'?JSON.stringify({A,B}):doPost({postData:{contents:b}}))})}).listen(8124);
