const fs=require('fs');const NUM=process.argv[2]||'01';const R='/home/claude/nisan1234-afk.github.io/toshba/';const d=JSON.parse(fs.readFileSync(R+'data/'+NUM+'.json','utf8'));const TP=JSON.parse(fs.readFileSync(R+'data/topics.json','utf8')).find(t=>t.num===NUM);require('child_process').execSync(`python3 -c "import qrcode;qrcode.make('https://nisan1234-afk.github.io/toshba/${NUM}/',box_size=8,border=1).save('qr.png')"`);
const {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,BorderStyle,AlignmentType,Footer,PageNumber,ShadingType,PageBreak}=require('docx');
const F='David';const B=(t,o={})=>new TextRun({text:t,font:F,rightToLeft:true,size:o.size||24,bold:o.bold,italics:o.it,color:'000000'});
function runs(html,size){const out=[];html.split(/(<b>.*?<\/b>)/).forEach(p=>{if(!p)return;const b=p.startsWith('<b>');out.push(B(p.replace(/<\/?b>/g,''),{bold:b,size}))});return out}
const P=(children,o={})=>new Paragraph({bidirectional:true,children,spacing:{before:o.before||0,after:o.after??100,line:o.line||300},keepNext:o.keepNext,pageBreakBefore:o.pb,alignment:o.center?AlignmentType.CENTER:undefined,border:o.border,indent:o.indent});
const line=(k)=>P([B(' ')],{after:0,line:360,keepNext:k,border:{bottom:{style:BorderStyle.SINGLE,size:4,color:'888888',space:1},between:{style:BorderStyle.SINGLE,size:4,color:'888888',space:1}}});
const kids=[];let qn=0;const key=[];
kids.push(P([B('במעגלי המשנה · שאלון 5381',{size:20})],{after:40}));
kids.push(P([B('נושא '+TP.letter+'׳: '+d.title,{size:40,bold:true})],{after:60}));
kids.push(P([B('דף למידה ותרגול. קראו כל קטע, וענו מיד אחריו על שאלת הבגרות שבדקה אותו.',{size:22})],{after:120}));
// site box
const W=9638;
kids.push(new Table({width:{size:W,type:WidthType.DXA},columnWidths:[W],rows:[new TableRow({children:[new TableCell({width:{size:W,type:WidthType.DXA},margins:{top:120,bottom:120,left:200,right:200},borders:{top:{style:BorderStyle.SINGLE,size:12},bottom:{style:BorderStyle.SINGLE,size:12},left:{style:BorderStyle.SINGLE,size:12},right:{style:BorderStyle.SINGLE,size:12}},children:[
 P([B('הנושא באתר: ',{bold:true,size:22}),B('nisan1234-afk.github.io/toshba/'+NUM,{size:22})],{center:true,after:60}),
 P([B('שם תמצאו את המצגת, תרשים הזרימה, הסרטון והפודקאסט, ותשובות לפי התשובון.',{size:20})],{center:true,after:80}),
 new Paragraph({bidirectional:true,alignment:AlignmentType.CENTER,children:[new ImageRun({type:'png',data:fs.readFileSync('qr.png'),transformation:{width:110,height:110}})]})]})]})]}));
d.sources.forEach((s,si)=>{
 kids.push(P([B(s.letter+'. '+s.title,{size:32,bold:true})],{before:320,after:40,keepNext:true,border:{top:{style:BorderStyle.SINGLE,size:18,color:'000000',space:6}}}));
 kids.push(P([B(s.name+' · נשאל ב־'+s.asked+' מתוך 20 מועדים',{size:20,it:true})],{after:100,keepNext:true}));
 if(s.note)kids.push(P([B(s.note.replace(/<[^>]+>/g,''),{size:20,it:true})],{after:100,keepNext:true}));
 if(s.mishna)kids.push(P([B(s.mishna,{size:26})],{after:160,line:360,indent:{right:300,left:300},keepNext:true,border:{right:{style:BorderStyle.SINGLE,size:24,color:'000000',space:10}}}));
 s.blocks.forEach(b=>{
  kids.push(P([B(b.h,{size:26,bold:true})],{before:120,after:60,keepNext:true}));
  b.items.forEach(it=>kids.push(P(runs(it,23),{after:60})));
  b.q.forEach(q=>{qn++;key.push([qn,q]);
   kids.push(P([B('שאלה '+qn+' ',{bold:true,size:23}),B('('+q.when.replace(/<[^>]+>/g,'')+')',{size:18,it:true})],{before:120,after:20,keepNext:true}));
   kids.push(P([B(q.ask.replace(/<[^>]+>/g,''),{size:24,bold:true})],{after:20,keepNext:true}));
   for(let i=0;i<4;i++)kids.push(line(i<3));
  });
 });
});
kids.push(P([B('מפתח תשובות, לפי דגמי התשובות של משרד החינוך',{size:30,bold:true})],{after:160,pb:true}));
key.forEach(([n,q])=>kids.push(P([B(n+'. ',{bold:true,size:21}),...runs(q.ans.replace(/<(?!\/?b>)[^>]+>/g,''),21)],{after:90})));
kids.push(P([B('ארבעה כללים לשאלת החובה',{size:28,bold:true})],{before:240,after:100}));
d.tips.forEach(([h,t])=>kids.push(P([B(h+' ',{bold:true,size:22}),B(t.replace(/<[^>]+>/g,''),{size:22})],{after:60})));
const doc=new Document({styles:{default:{document:{run:{font:F,size:24}}}},sections:[{properties:{page:{margin:{top:1000,bottom:1000,left:1134,right:1134}}},footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({children:[PageNumber.CURRENT],font:F,size:18})]})]})},children:kids}]});
Packer.toBuffer(doc).then(b=>{fs.writeFileSync(R+NUM+'/worksheet.docx',b);console.log('q',qn)});
