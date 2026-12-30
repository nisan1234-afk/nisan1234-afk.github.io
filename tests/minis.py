import asyncio,json,urllib.request
from playwright.async_api import async_playwright
U='http://localhost:8123/limud/'
SRM="""window.__say='';window.webkitSpeechRecognition=window.SpeechRecognition=class{start(){setTimeout(()=>{this.onstart&&this.onstart();setTimeout(()=>{if(window.__say)this.onresult({results:[Object.assign([{transcript:window.__say}],{isFinal:true})]});this.stop()},30)},10)}stop(){if(!this.d){this.d=1;setTimeout(()=>this.onend(),5)}}abort(){this.d=1}};"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        er=[]
        async def page(path,w=390,h=780):
            c=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1.5,reduced_motion='reduce')
            async def cfg(r):
                t=open('config.js').read();import re
                await r.fulfill(body=re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",t),content_type='text/javascript')
            await c.route('**/config.js*',cfg);await c.add_init_script(SRM);pg=await c.new_page();pg.on('pageerror',lambda e:er.append(str(e)));await pg.goto(U+path);await pg.wait_for_timeout(500);return pg
        import re as _r
        g=await page('#k=utest01.kk');await g.click("[data-id='shemot-vaera']");await g.wait_for_selector('.node');n=[0]
        async def shot():
            n[0]+=1;await g.screenshot(path=f'/tmp/m{n[0]}.png')
        await g.evaluate("__g.start(__g.P.stations[0])");await shot()
        # video over a question
        await g.click('#vq');await g.wait_for_timeout(1200);print('video',await g.evaluate("[document.querySelector('video').src.slice(-6),document.querySelector('video').readyState,document.querySelector('video').error&&1]"));await g.click('.vid .x');print('back',await g.evaluate("!!document.querySelector('#mic')&&__g.run.id"))
        async def go(id):
            await g.evaluate("id=>__g.mini(id)",id);await g.wait_for_timeout(300)
            if n[0]==1: await shot()
            await g.click('#g');await g.wait_for_timeout(500)
        p0=await g.evaluate("__g.S.pts")
        await go('teva')
        import time;t0=time.time();k=0
        while time.time()-t0<25.5:
            await g.mouse.move(195+130*__import__('math').sin(k/6),560);k+=1;await g.wait_for_timeout(60)
            if k==110: await shot()
        await shot()
        for _ in range(6): await g.mouse.click(195,600);await g.wait_for_timeout(60)
        await g.wait_for_selector('#nx',timeout=4000);await g.wait_for_timeout(200);await shot();print('river',await g.evaluate("__g.S.pts")-p0)
        await go('midyan');await shot()
        r=await g.evaluate("""()=>{const e=document.querySelector('#mg'),m=e.__maze();const D=m.D,key=(a,b)=>a+','+b,q=[[m.px,m.py,[]]],s={[key(m.px,m.py)]:1};while(q.length){const[a,b,p]=q.shift();if(a==m.gx&&b==m.gy){p.forEach(d=>e.__step(...d));return p.length}for(const[dx,dy,k]of D)if(!(m.w[b][a]&k)&&!s[key(a+dx,b+dy)]){s[key(a+dx,b+dy)]=1;q.push([a+dx,b+dy,[...p,[dx,dy]]])}}return -1}""")
        await g.wait_for_selector('#nx',timeout=4000);print('maze path',r,await g.evaluate("__g.S.g.p"))
        await go('midyan');await g.mouse.move(60,650);await g.mouse.down();
        b4=await g.evaluate("[document.querySelector('#mg').__maze().px,document.querySelector('#mg').__maze().py]")
        for d in ((60,520),(220,520),(220,400),(320,400)): await g.mouse.move(*d,steps=8)
        await g.mouse.up();print('swipe',b4,await g.evaluate("[document.querySelector('#mg').__maze().px,document.querySelector('#mg').__maze().py]"));await g.click('.mx')
        await go('zfar');t0=time.time();hit=0
        while time.time()-t0<23 and not await g.query_selector('#nx'):
            hit+=await g.evaluate("""()=>{let c=0;document.querySelectorAll('.mpop button').forEach(b=>{if(b.dataset.k=='g'&&Math.random()<.5){b.dispatchEvent(new PointerEvent('pointerdown',{cancelable:true}));c++}});return c}""");await g.wait_for_timeout(350)
            if n[0]==5 and hit>3: await shot()
        await g.wait_for_selector('#nx',timeout=4000);print('frogs hits',hit,await g.evaluate("__g.S.g.p"))
        for m in ('zik','makot'):
            await go(m)
            for i in range(12): await g.evaluate("i=>document.querySelectorAll('.mmem button')[i].classList.contains('on')||0",i)
            await g.evaluate("""async()=>{const B=[...document.querySelectorAll('.mmem button')];const by={};B.forEach((b,i)=>(by[b.dataset.i]=by[b.dataset.i]||[]).push(b));const v=Object.values(by);for(const p of v.slice(0,3))p.forEach(b=>b.click());v[3][0].click();v[4][0].click()}""");await shot()
            await g.wait_for_timeout(1100);await g.evaluate("""()=>{const by={};document.querySelectorAll('.mmem button:not(.on)').forEach(b=>(by[b.dataset.i]=by[b.dataset.i]||[]).push(b));Object.values(by).forEach(p=>p.forEach(b=>b.click()))}""")
            await g.wait_for_selector('#nx',timeout=4000);print(m,await g.evaluate("__g.S.g.p"))
        await g.click('#nx');print('resume',await g.evaluate("!!document.querySelector('#bd')"),er);await b.close()
asyncio.run(main())
