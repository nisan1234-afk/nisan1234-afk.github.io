import asyncio,json,urllib.request
from playwright.async_api import async_playwright
U='http://localhost:8123/mitzrayim/'
SRM="""window.__say='';window.webkitSpeechRecognition=window.SpeechRecognition=class{start(){setTimeout(()=>{this.onstart&&this.onstart();setTimeout(()=>{if(window.__say)this.onresult({results:[Object.assign([{transcript:window.__say}],{isFinal:true})]});this.stop()},30)},10)}stop(){if(!this.d){this.d=1;setTimeout(()=>this.onend(),5)}}abort(){this.d=1}};"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        er=[]
        async def page(path,w=390,h=780):
            c=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1.5,reduced_motion='reduce')
            async def cfg(r):
                t=open('/home/claude/nisan1234-afk.github.io/mitzrayim/config.js').read();import re
                await r.fulfill(body=re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",t),content_type='text/javascript')
            await c.route('**/config.js*',cfg);await c.add_init_script(SRM);pg=await c.new_page();pg.on('pageerror',lambda e:er.append(str(e)));await pg.goto(U+path);await pg.wait_for_timeout(500);return pg
        g=await page('#k=utest01.kk');await g.click('#go')
        await g.evaluate("__g.start(__g.P.stations[4])");await g.evaluate("__g.draw('choice')")
        c=[]
        for _ in range(3):
            c.append(await g.evaluate("[...document.querySelectorAll('.pp')].map(b=>b.dataset.k).length"))
            await g.evaluate("[...document.querySelectorAll('.pp')].find(b=>b.dataset.k!=__g.run.q.from).click()");await g.click('#nx')
        print('options',c)
        await g.click('#x');await g.click('#x') if await g.query_selector('#bd') else None
        await g.click('#ex');await g.click('#g')
        for k in range(5):
            await g.evaluate("__g.judge({r:'yes'})");await g.click('#nx')
        a=await g.evaluate("[__g.run.i,__g.run.ok,__g.run.id,__g.S.pts]");await g.reload();await g.wait_for_timeout(700);await g.screenshot(path='/home/claude/w/rs.png')
        await g.click('#rs');print(a,await g.evaluate("[__g.run.i,__g.run.ok,__g.run.id,__g.S.pts]"))
        await g.click('#x');await g.click('#x');await g.click('#ex');print(await g.inner_text('.body'));await g.click('#rs')
        while await g.evaluate("!!__g.run"): await g.evaluate("__g.judge({r:'yes'})");await g.click('#nx')
        await g.reload();await g.wait_for_timeout(600);print('after finish resume?',bool(await g.query_selector('#rs')),er);await b.close()
asyncio.run(main())
