// סצנות: משמשות גם לתמונות המשחק וגם לסרטונים
(function(g){const Z=g.Shapes,I='#1f2a4d',o=(w=4)=>`stroke="${I}" stroke-width="${w}" stroke-linejoin="round"`;
const grid=(w,h,s=36,c='#ffffff',a=.38)=>{let d='';for(let x=0;x<=w;x+=s)d+=`M${x} 0V${h}`;for(let y=0;y<=h;y+=s)d+=`M0 ${y}H${w}`;return`<path d="${d}" stroke="${c}" stroke-width="2" opacity="${a}"/>`};
const sky=(w,h,a,b,id)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/>`+grid(w,h);
const P=(a,f,w=4)=>`<polygon points="${a.map(p=>p.join()).join(' ')}" fill="${f}" ${o(w)}/>`,rc=(x,y,w,h,f,s=4,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o(s)}/>`,ci=(x,y,r,f,s=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o(s)}/>`;
const rg=(n,r,x,y,f,s=4,rot=-90)=>P(Z.reg(n,r,x,y,rot),f,s);
const at=(h,x,y,k,f=1)=>`<g transform="translate(${x} ${y}) scale(${k*f} ${k})">${h}</g>`,nk=(x,y,k,p={},f=1)=>at(Z.nk(p),x,y,k,f),ka=(x,y,k,p={},f=1)=>at(Z.kash(p),x,y,k,f);
const cloud=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity=".9"><circle r="22"/><circle cx="26" cy="-9" r="28"/><circle cx="56" cy="0" r="22"/><rect x="0" y="0" width="56" height="22"/></g>`;
const win=(k,x,y,s,lit)=>{const f=lit?'#ffe48a':'#4a64b8';return k=='q'?rc(x-s,y-s,2*s,2*s,f,4):k=='c'?ci(x,y,s,f):k=='h'?rg(6,s*1.15,x,y,f):k=='p'?rg(5,s*1.15,x,y,f):k=='t'?rg(3,s*1.25,x,y+s*.2,f):rc(x-s*.7,y-s*1.2,1.4*s,2.4*s,f,4)};
const house=(x,y,w,h,c,rf,ws)=>rc(x,y-h,w,h,c)+(rf?P([[x-12,y-h],[x+w+12,y-h],[x+w*(rf.a||.5),y-h-rf.h]],rf.c):'')+ws.map(([k,a,b,s,l])=>win(k,x+w*a,y-h*b,s,l)).join('');
const W=720,H=960,S={};
S.c1=(p={})=>sky(W,H,'#8fc4ff','#dcecff','g1')+ci(600,120,46,'#ffe48a',0)+cloud(90,130,1.2)+cloud(400,90,.9)
 +house(-20,620,190,330,'#ffb4a1',{h:90,c:'#e4573d'},[['c',.5,.78,26,1],['q',.3,.45,22],['q',.7,.45,22,1]])
 +house(200,620,170,420,'#a8dcc4',0,[['h',.3,.86,22],['h',.7,.86,22,1],['p',.3,.62,22,1],['p',.7,.62,22]])
 +house(400,620,150,280,'#ffd98a',{h:110,c:'#c8871a'},[['t',.5,.7,26,1]])+house(570,620,180,370,'#cdb6f2',{h:70,c:'#7a4bb0',a:.2},[['c',.3,.8,20],['c',.7,.8,20,1],['r',.5,.45,26,1]])
 +rc(-10,620,740,350,'#8b9cc9')+rc(-10,690,740,280,'#5e6fa3',4)+[...Array(5)].map((_,i)=>rc(40+i*150,810,80,18,'#fff',0)).join('')
 +(p.bare?'':ka(470,396,1.75)+nk(95,392,1.75,{look:[2,0]}));
S.c2=(p={})=>sky(W,H,'#5b6fc0','#a9b9ee','g2')+rc(60,90,600,640,'#8794c9',6)+[...Array(7)].map((_,r)=>[...Array(5)].map((_,c)=>rc(60+c*120+(r%2?-60:0),90+r*92,120,92,'none',2)).join('')).join('').replace(/stroke="#1f2a4d"/g,'stroke="#6b79b3"')+rc(-20,90,82,640,'#6b79b3',5)+rc(658,90,90,640,'#6b79b3',5)
 +rc(225,190,270,540,'#b9773e',7,18)+[292,360,428].map(x=>`<path d="M${x} 195V726" stroke="#8d5526" stroke-width="5"/>`).join('')
 +[[250,45],[330,90],[410,125],[490,180]].map(([y,d],i)=>`<g>${rc(290,y,140,66,'#ffd563',5,14)}<g transform="translate(333 ${y+6}) scale(.54)">${Z.angSvg(d,0,{w:86,h:78})}</g></g>`).join('')
 +rc(-10,655,740,315,'#4a5a92',5)+(p.bare?'':nk(28,428,1.75,{look:[3,-1]})+ka(505,450,1.6));
S.c3=(p={})=>sky(W,H,'#ffb27a','#ffe7c2','g3')+ci(560,150,60,'#fff1b0',0)
 +[[[-40,470],[200,470],[80,262],'#e4573d','#ffcfb8'],[[180,520],[400,520],[290,230],'#3557b7','#c9d6f3'],[[380,470],[760,470],[470,290],'#2f8f4e','#cbe9d3']].map(([a,b,c,f,w])=>rc(a[0]+24,a[1],b[0]-a[0]-48,520,w)+P([a,b,c],f,6)+win('q',(a[0]+b[0])/2,a[1]+90,30,1)+win('q',(a[0]+b[0])/2,a[1]+210,30)).join('')
 +rc(-10,800,740,170,'#c98a5b',5)+(p.bare?'':nk(20,296,1.35,{look:[3,0]})+ka(520,300,1.35));
S.c4=(p={})=>sky(W,H,'#7fd0dc','#e4f7ef','g4')+cloud(80,110,1.1)+cloud(520,80,1)
 +P([[-60,640],[330,640],[150,190]],'#6f8ad0',6)+P([[103,307],[199,307],[150,190]],'#fff',5)+P([[300,640],[560,640],[300,240]],'#8d77c9',6)+P([[300,240],[300,330],[358,330]],'#fff',5)+P([[430,640],[640,640],[820,330]],'#58a98c',6)
 +`<path d="M300 612H328V640" fill="none" stroke="#fff" stroke-width="6"/>`+rc(-10,640,740,330,'#7cc68a',5)+`<path d="M80 960Q260 800 420 790T700 660" fill="none" stroke="#f4e3b5" stroke-width="46" stroke-linecap="round"/><path d="M110 930q20-40 34-12t30-22 32-8 28-26 34-6" fill="none" stroke="${Z.C.PUR}" stroke-width="7" stroke-linecap="round"/>`
 +(p.bare?'':nk(60,420,1.7,{look:[3,0]})+ka(500,438,1.6));
S.c5=(p={})=>sky(W,H,'#3a3f86','#7e78c4','g5')+[...Array(26)].map((_,i)=>ci((i*149)%720,(i*83)%330,i%3+2,'#fff',0)).join('')+ci(610,130,50,'#fff4c4',0)
 +rc(-10,640,740,330,'#3e6f63',5)+P([[30,640],[60,430],[90,640]],'#2f5a50')+P([[620,640],[660,400],[700,640]],'#2f5a50')
 +rc(250,405,330,230,'#cdb6f2',7)+`<rect x="236" y="391" width="358" height="258" fill="none" stroke="${Z.C.GOLD}" stroke-width="13" stroke-dasharray="26 7"/>`
 +(p.bare?'':ka(345,440,1.4)+nk(40,412,1.75,{look:[3,0]}));
S.fin=(p={})=>sky(W,H,'#8fd3ff','#fff2cf','g6')+[...Array(40)].map((_,i)=>rc((i*137)%720,(i*71)%600,14,8,['#e4573d','#ffc83d','#3557b7','#2f8f4e'][i%4],0)).join('')
 +house(-10,640,150,260,'#ffb4a1',{h:80,c:'#e4573d'},[['c',.5,.6,28,1]])+house(580,640,160,300,'#a8dcc4',{h:90,c:'#2f8f4e'},[['h',.5,.65,30,1]])+rc(-10,640,740,330,'#7cc68a',5)
 +(p.bare?'':nk(130,340,2.3,{wave:1})+rc(425,430,190,210,'#dfe8fb',5,12)+ka(445,455,1.25,{sad:1})+[455,490,525,560,595].map(x=>`<path d="M${x-10} 430V640" stroke="${I}" stroke-width="7"/>`).join(''));
S.map=()=>{const w=756,h=1344;const road=`M200 1215C250 1130 520 1090 540 930S250 850 215 700S500 620 545 455S330 340 235 215`;
 return sky(w,h,'#9db7f5','#cfeadb','g7')+`<g>${P([[380,520],[620,520],[520,330]],'#8d77c9',5)}${P([[540,530],[780,530],[690,300]],'#6f8ad0',5)}${P([[653,392],[724,392],[690,300]],'#fff',4)}${P([[330,560],[520,560],[330,440]],'#58a98c',5)}</g>`
 +house(20,740,110,120,'#ffcfb8',{h:90,c:'#e4573d'},[['q',.5,.5,18,1]])+house(300,790,120,130,'#c9d6f3',{h:110,c:'#3557b7',a:.3},[['q',.5,.5,18,1]])+house(110,640,90,70,'#cbe9d3',{h:80,c:'#2f8f4e',a:.8},[['q',.5,.5,14]])
 +rc(590,850,130,190,'#b9773e',6,14)+[890,950,1000].map((y,i)=>rc(622,y-12,66,30,'#ffd563',4,8)).join('')
 +house(20,1160,110,170,'#a8dcc4',0,[['h',.5,.75,20,1],['p',.5,.35,20]])+house(330,1290,120,170,'#ffd98a',{h:70,c:'#c8871a'},[['t',.5,.55,24,1]])+house(480,1300,120,220,'#cdb6f2',0,[['c',.5,.75,24,1],['q',.5,.35,20]])+house(620,1300,120,150,'#ffb4a1',{h:80,c:'#e4573d'},[['q',.5,.5,22,1]])
 +`<path d="${road}" fill="none" stroke="${I}" stroke-width="50" stroke-linecap="round"/><path d="${road}" fill="none" stroke="#fbf3dc" stroke-width="42" stroke-linecap="round"/><path d="${road}" fill="none" stroke="#e4573d" stroke-width="5" stroke-dasharray="4 20" stroke-linecap="round"/>`
 +rc(330,120,170,120,'#cdb6f2',5)+`<rect x="320" y="110" width="190" height="140" fill="none" stroke="${Z.C.GOLD}" stroke-width="9" stroke-dasharray="20 6"/>`+ka(362,108,.88)+nk(40,1190,.95,{look:[2,-2]})+cloud(560,120,1.2)+cloud(60,420,.9)};
g.Scenes={S,W,H,nk,ka,rc,P,ci,grid,sky,house,win,cloud,at}})(window);
