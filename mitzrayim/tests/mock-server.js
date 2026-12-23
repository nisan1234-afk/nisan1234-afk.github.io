const fs=require('fs'),http=require('http'),crypto=require('crypto');const M={};
global.PropertiesService={getScriptProperties:()=>({getProperty:k=>M[k]||null,setProperty:(k,v)=>{if(Buffer.byteLength(v)>9216)throw Error('9KB '+k);M[k]=v},deleteProperty:k=>{delete M[k]}})};global.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
global.ContentService={MimeType:{JSON:1},createTextOutput:s=>({setMimeType:()=>s})};global.Utilities={getUuid:()=>crypto.randomUUID()};global.Logger={log(){}};
(0,eval)(fs.readFileSync(__dirname+'/../server/Code.gs','utf8'));M['auth:utest01']=JSON.stringify({kid:'kk',par:'pp'});
http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{r.setHeader('Access-Control-Allow-Origin','*');r.end(q.url=='/dump'?JSON.stringify(M):doPost({postData:{contents:b}}))})}).listen(8124);
