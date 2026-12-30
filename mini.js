'use strict';
/* סבבי משחק. כל משחק: (el, o, done) ומחזיר פונקציית עצירה. done(נקודות 0..max, טקסט).
   הטקסטים והתמונות מגיעים מחבילת התוכן (pack.minis), ולכן אפשר להשתמש בהם בכל מקצוע. */
(function(g){
const IM={};const img=s=>IM[s]||(IM[s]=Object.assign(new Image(),{src:s}));
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function canvas(el){const c=document.createElement('canvas');el.append(c);const W=el.clientWidth,H=el.clientHeight,d=Math.min(2,devicePixelRatio||1);c.width=W*d;c.height=H*d;c.style.cssText=`width:${W}px;height:${H}px;display:block;touch-action:none`;const x=c.getContext('2d');x.scale(d,d);return{c,x,W,H}}
function loop(f){let id,l=performance.now(),on=true;const t=n=>{if(!on)return;const dt=Math.min(.05,(n-l)/1000);l=n;f(dt);if(on)id=requestAnimationFrame(t)};id=requestAnimationFrame(t);return()=>{on=false;cancelAnimationFrame(id)}}
const put=(x,i,cx,cy,w,rot=0)=>{if(!i.complete||!i.naturalWidth)return;const h=w*i.naturalHeight/i.naturalWidth;x.save();x.translate(cx,cy);x.rotate(rot);x.drawImage(i,-w/2,-h/2,w,h);x.restore()};
const round=(x,i,cx,cy,r,ring='#fff')=>{x.save();x.beginPath();x.arc(cx,cy,r,0,7);x.fillStyle='#fff';x.fill();x.save();x.clip();if(i.complete&&i.naturalWidth)x.drawImage(i,cx-r,cy-r,2*r,2*r);x.restore();x.lineWidth=4;x.strokeStyle=ring;x.stroke();x.restore()};
const hud=(el,h)=>{const d=document.createElement('div');d.className='mhud';d.innerHTML=h;el.append(d);return d};

/* מובילים חפץ בין מכשולים אל החוף, ואז מושכים אותו החוצה */
function river(el,o,done){const{c,x,W,H}=canvas(el),bk=img(o.item),cn=img(o.coin),gl=img(o.goal),T=o.time||24;const L=W*.1,R=W*.9;let bx=W/2,tx=bx,t=0,sc=0,hit=0,sp=0,ob=[],co=[],wv=0,ph=0,pull=0,need=6,over=false;
 const h=hud(el,'<b class="s">0</b>');const move=e=>{const r=c.getBoundingClientRect();tx=clamp(e.clientX-r.left,L+34,R-34)};c.onpointerdown=e=>{if(ph==1){pull++;o.snd.tap();if(pull>=need&&!over){over=true;o.snd.ok();setTimeout(()=>done(Math.min(o.max,sc+5)),900)}}else move(e)};c.onpointermove=e=>ph==0&&move(e);
 const reeds=(cx,cy,s,k)=>{x.save();x.translate(cx,cy);x.lineCap='round';for(let i=0;i<7;i++){const a=(i-3)*.16+Math.sin(wv*2+i+k)*.05;x.strokeStyle=i%2?'#4f8f3a':'#77ad45';x.lineWidth=5*s;x.beginPath();x.moveTo((i-3)*6*s,16*s);x.quadraticCurveTo((i-3)*8*s,-10*s,(i-3)*9*s+a*60*s,-42*s);x.stroke();if(i%3==0){x.strokeStyle='#8a5a2c';x.lineWidth=8*s;x.beginPath();x.moveTo((i-3)*9*s+a*60*s,-40*s);x.lineTo((i-3)*9*s+a*66*s,-56*s);x.stroke()}}x.restore()};
 const stop=loop(dt=>{wv+=dt;if(ph==0){t+=dt;const v=150+t*7;bx+=(tx-bx)*Math.min(1,dt*9);hit=Math.max(0,hit-dt);sp-=dt;if(sp<=0&&t<T-2){sp=clamp(1.05-t*.018,.62,1.05);const lane=rnd(L+36,R-36);ob.push({x:lane,y:-60,s:rnd(.9,1.2)});let q=rnd(L+30,R-30);if(Math.abs(q-lane)<74)q=lane<W/2?lane+96:lane-96;co.push({x:clamp(q,L+26,R-26),y:-60})}
  for(const a of ob)a.y+=v*dt;for(const a of co)a.y+=v*dt;const by=H*.74;
  co=co.filter(a=>{if(Math.hypot(a.x-bx,a.y-by)<54){sc=Math.min(o.max-5,sc+1);h.querySelector('.s').textContent=sc;o.snd.tap();return false}return a.y<H+50});
  for(const a of ob)if(!hit&&Math.abs(a.x-bx)<44&&Math.abs(a.y-by)<34){hit=1.1;tx=clamp(bx+(bx<a.x?-60:60),L+34,R-34);o.snd.no()}
  ob=ob.filter(a=>a.y<H+70);if(t>=T){ph=1;h.innerHTML=`<span>${o.pull}</span>`}}
  const gr=x.createLinearGradient(0,0,W,0);gr.addColorStop(0,'#2f9fb0');gr.addColorStop(.5,'#5cc4c9');gr.addColorStop(1,'#2f9fb0');x.fillStyle=gr;x.fillRect(0,0,W,H);
  x.strokeStyle='#ffffff55';x.lineWidth=3;x.lineCap='round';for(let i=0;i<14;i++){const y=((i*83+(ph?0:t*130)+wv*12)%(H+40))-20,xx=L+30+((i*127)%(R-L-90));x.beginPath();x.moveTo(xx,y);x.quadraticCurveTo(xx+14,y-7+Math.sin(wv*3+i)*3,xx+28,y);x.stroke()}
  x.fillStyle='#f0cd86';for(const s of[0,1]){x.beginPath();x.moveTo(s?W:0,0);for(let y=0;y<=H+24;y+=24){const e=L+Math.sin((y-(ph?0:t*150))*.021+s*2)*9;x.lineTo(s?W-e:e,y)}x.lineTo(s?W:0,H+24);x.fill()}
  for(let i=0;i<9;i++){const y=((i*113+(ph?0:t*150))%(H+120))-50;reeds(i%2?L*.45:W-L*.45,y,.7,i)}
  if(ph==0){for(const a of co)put(x,cn,a.x,a.y,42,Math.sin(wv*3+a.x)*.15);for(const a of ob)reeds(a.x,a.y,a.s,a.x);x.globalAlpha=hit&&Math.sin(wv*40)>0?.45:1;put(x,bk,bx,H*.74+Math.sin(wv*3)*4,104,Math.sin(wv*2.4)*.06+(tx-bx)*.002);x.globalAlpha=1;x.fillStyle='#ffffff55';x.fillRect(W*.2,H-16,W*.6,8);x.fillStyle='#f6b93b';x.fillRect(W*.2,H-16,W*.6*Math.min(1,t/T),8)}
  else{const p=Math.min(1,pull/need),gy=H*.2,by=H*.72-(H*.72-gy-84)*p;x.strokeStyle='#8a5a2c';x.lineWidth=6;x.beginPath();x.moveTo(W/2,gy+40);x.lineTo(W/2,by-20);x.stroke();round(x,gl,W/2,gy,54,'#f6b93b');put(x,bk,W/2+Math.sin(wv*8)*3,by,124,Math.sin(wv*5)*.05);x.fillStyle='#ffffff'+(Math.sin(wv*7)>0?'ff':'99');x.font='700 26px Read,Arial';x.textAlign='center';x.direction='rtl';if(pull<need)x.fillText('להקיש מהר!',W/2,H*.9)}});
 el.__co=()=>co.map(a=>[a.x,a.y]);return stop}

/* מבוך: מחליקים עם האצבע, אוספים מטבעות ומגיעים ליעד */
function maze(el,o,done){const{c,x,W,H}=canvas(el),C=7,top=64,cell=Math.min((W-20)/C,(H-top-30)/9),R=Math.max(8,Math.min(10,Math.floor((H-top-24)/cell))),ox=(W-C*cell)/2,oy=top+(H-top-R*cell)/2;const w=[...Array(R)].map(()=>[...Array(C)].map(()=>15)),D=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];
 const seen={},st=[[0,R-1]];seen['0,'+(R-1)]=1;while(st.length){const[a,b]=st[st.length-1],n=D.filter(([dx,dy])=>w[b+dy]&&w[b+dy][a+dx]!=null&&!seen[(a+dx)+','+(b+dy)]);if(!n.length){st.pop();continue}const[dx,dy,m,k]=n[Math.random()*n.length|0];w[b][a]&=~m;w[b+dy][a+dx]&=~k;seen[(a+dx)+','+(b+dy)]=1;st.push([a+dx,b+dy])}
 for(let i=0;i<5;i++){const a=1+Math.random()*(C-2)|0,b=1+Math.random()*(R-2)|0,[dx,dy,m,k]=D[Math.random()*4|0];if(w[b+dy]&&w[b+dy][a+dx]!=null){w[b][a]&=~m;w[b+dy][a+dx]&=~k}}
 let px=0,py=R-1,vx=0,vy=py,t=0,wv=0,sc=0,over=false,T=o.time||70;const gx=C-1,gy=0,co=shuf([...Array(R*C).keys()].filter(i=>i!=(R-1)*C&&i!=gx)).slice(0,o.max-5);
 const h=hud(el,`<b class="s">0</b><span class="tm">${T}</span>`),me=img(o.hero),go=img(o.goal),cn=img(o.coin);
 const step=(dx,dy)=>{if(over)return;const d=D.find(q=>q[0]==dx&&q[1]==dy);if(w[py][px]&d[2])return;px+=dx;py+=dy;const i=co.indexOf(py*C+px);if(i>=0){co.splice(i,1);sc++;h.querySelector('.s').textContent=sc;o.snd.tap()}if(px==gx&&py==gy){over=true;o.snd.ok();setTimeout(()=>done(sc+5),700)}};
 let s=null;c.onpointerdown=e=>{s=[e.clientX,e.clientY];try{c.setPointerCapture(e.pointerId)}catch(_){}};c.onpointermove=e=>{if(!s)return;const dx=e.clientX-s[0],dy=e.clientY-s[1],th=cell*.55;if(Math.max(Math.abs(dx),Math.abs(dy))<th)return;Math.abs(dx)>Math.abs(dy)?step(Math.sign(dx),0):step(0,Math.sign(dy));s=[e.clientX,e.clientY]};c.onpointerup=()=>s=null;
 const key=e=>{const k={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(k){step(...k);e.preventDefault()}};addEventListener('keydown',key);el.__step=step;el.__maze=()=>({px,py,gx,gy,w,D});
 const stop=loop(dt=>{wv+=dt;if(!over){t+=dt;h.querySelector('.tm').textContent=Math.max(0,Math.ceil(T-t));if(t>=T){over=true;setTimeout(()=>done(sc,o.late),300)}}vx+=(px-vx)*Math.min(1,dt*16);vy+=(py-vy)*Math.min(1,dt*16);
  x.fillStyle='#f3d08d';x.fillRect(0,0,W,H);x.fillStyle='#fae5b4';x.beginPath();x.roundRect?x.roundRect(ox-8,oy-8,C*cell+16,R*cell+16,18):x.rect(ox-8,oy-8,C*cell+16,R*cell+16);x.fill();
  x.lineCap='round';for(const[col,lw,dy]of[['#a8643a',11,3],['#d08a52',9,0]]){x.strokeStyle=col;x.lineWidth=lw;x.beginPath();for(let b=0;b<R;b++)for(let a=0;a<C;a++){const X=ox+a*cell,Y=oy+b*cell+dy,q=w[b][a];if(q&1){x.moveTo(X,Y);x.lineTo(X+cell,Y)}if(q&8){x.moveTo(X,Y);x.lineTo(X,Y+cell)}if(b==R-1&&q&4){x.moveTo(X,Y+cell);x.lineTo(X+cell,Y+cell)}if(a==C-1&&q&2){x.moveTo(X+cell,Y);x.lineTo(X+cell,Y+cell)}}x.stroke()}
  for(const i of co)put(x,cn,ox+(i%C+.5)*cell,oy+((i/C|0)+.5)*cell,cell*.46,Math.sin(wv*3+i)*.2);
  round(x,go,ox+(gx+.5)*cell,oy+(gy+.5)*cell,cell*(.36+Math.sin(wv*4)*.02),'#2f8f4e');round(x,me,ox+(vx+.5)*cell,oy+(vy+.5)*cell,cell*.36,'#e4573d')});
 return()=>{stop();removeEventListener('keydown',key)}}

/* תופסים את מה שקופץ, ולא נוגעים במי שאסור */
function pop(el,o,done){const T=o.time||22,b=document.createElement('div');b.className='mpop';b.innerHTML='<button aria-label="חור"></button>'.repeat(12);el.append(b);const h=hud(el,`<b class="s">0</b><span class="tm">${T}</span>`),B=[...b.children];let sc=0,t=0,nx=0,over=false;
 B.forEach(k=>k.onpointerdown=e=>{e.preventDefault();const y=k.dataset.k;if(!y||over)return;k.dataset.k='';if(y=='g'){sc=Math.min(o.max,sc+1);o.snd.tap();k.classList.add('got')}else{sc=Math.max(0,sc-1);o.snd.no();k.classList.add('bad')}h.querySelector('.s').textContent=sc;setTimeout(()=>{k.className='';k.innerHTML=''},180)});
 const stop=loop(dt=>{if(over)return;t+=dt;nx-=dt;h.querySelector('.tm').textContent=Math.max(0,Math.ceil(T-t));if(t>=T){over=true;setTimeout(()=>done(sc),350);return}
  if(nx<=0){nx=clamp(.95-t*.022,.52,.95);const f=B.filter(k=>!k.innerHTML);if(f.length){const k=f[Math.random()*f.length|0],bad=Math.random()<(o.avoids?.4:.17),me=k.dataset.k=bad?'b':'g',pk=l=>l[Math.random()*l.length|0];k.innerHTML=`<img src="${bad?(o.avoids?pk(o.avoids):o.avoid):(o.items?pk(o.items):o.item)}" alt="" class="${bad&&!o.items?'av':''}">`;k.className='up';const id=k.dataset.n=Math.random();setTimeout(()=>{if(k.dataset.n==id&&k.dataset.k==me){k.dataset.k='';k.className='';setTimeout(()=>{if(!k.dataset.k)k.innerHTML=''},150)}},clamp(1500-t*22,980,1500))}}});
 return stop}

/* זיכרון: תמונה ושם */
function memory(el,o,done){const P=shuf(o.pairs).slice(0,6),cs=shuf(P.flatMap((p,i)=>[{i,h:`<img src="${p[0]}" alt="">`},{i,h:`<span>${p[1]}</span>`}])),b=document.createElement('div');b.className='mmem';b.innerHTML=cs.map(()=>'<button aria-label="קלף"><i></i></button>').join('');el.append(b);const h=hud(el,'<b class="s">0/6</b>');let a=null,lock=false,ok=0,mv=0;const B=[...b.children];
 B.forEach((k,n)=>{k.dataset.i=cs[n].i;k.onclick=()=>{if(lock||k.classList.contains('on'))return;k.classList.add('on');k.innerHTML=cs[n].h;o.snd.tap();if(a==null){a=n;return}mv++;const m=a;a=null;if(cs[m].i==cs[n].i){ok++;B[m].classList.add('ok');k.classList.add('ok');h.querySelector('.s').textContent=ok+'/6';if(ok==P.length){o.snd.ok();setTimeout(()=>done(clamp(o.max+8-mv,7,o.max)),700)}}else{lock=true;setTimeout(()=>{for(const z of[m,n]){B[z].classList.remove('on');B[z].innerHTML='<i></i>'}lock=false},1000)}}});
 return()=>{}}
g.Mini={river,maze,pop,memory};
})(window);
