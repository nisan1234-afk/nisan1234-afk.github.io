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
                t=open('config.js').read();import re
                await r.fulfill(body=re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",t),content_type='text/javascript')
            await c.route('**/config.js*',cfg);await c.add_init_script(SRM);pg=await c.new_page();pg.on('pageerror',lambda e:er.append(str(e)));await pg.goto(U+path);await pg.wait_for_timeout(500);return pg
        out=[];g=await page('#k=utest01.kk');await g.click('#go')
        async def nx():
            await g.click('#nx');await g.wait_for_timeout(40)
            if await g.query_selector('#sk'): out.append(await g.inner_text('h1'));await g.click('#sk')
        async def right(voice):
            q=await g.evaluate("({t:__g.run.q.t,v:__g.run.q.v,ok:__g.run.q.ok,f:__g.run.q.from,to:__g.run.q.to})")
            if q['t']=='tf': await g.click(f".tf [data-v='{1 if q['v'] else 0}']")
            elif voice and await g.query_selector('#mic'):
                await g.evaluate("""()=>{const q=__g.run.q,P=__g.P;window.__say=q.t=='open'?q.a:q.t=='order'?P.plagues.map(p=>p[1]).join(' '):P.people[q.from].n+' אל '+P.people[q.to].n}""");await g.click('#mic')
            else:
                if await g.query_selector('#ch'): await g.click('#ch')
                if q['t']=='open': await g.evaluate("[...document.querySelectorAll('.opt')].find(o=>o.dataset.o==__g.run.q.ok).click()")
                elif q['t']=='who': await g.click(f".pp[data-k='{q['f']}']");await g.click(f".pp[data-k='{q['to']}']")
                else:
                    for k in ['dam','frog','kinim','arov','dever','shhin','barad']: await g.click(f".pl[data-p='{k}']")
            await g.wait_for_selector('#nx',timeout=3000)
        for i in range(5):
            await g.click(f'.node >> nth={i}');await g.click('#g')
            if i==0:
                await g.evaluate("window.__say='הוא חשב שהם נחמדים'");await g.click('#mic');await g.wait_for_selector('#dad');await g.screenshot(path='/tmp/p1.png');await g.click('#dad');await nx()
                await g.evaluate("window.__say='כי הוא פחד'");await g.click('#mic');await g.wait_for_timeout(200);await nx()
            n=0
            while await g.evaluate("!!__g.run"):
                await right(voice=i%2==0);await nx();n+=1
                assert n<40
            print('station',i+1,n,await g.evaluate("[__g.S.pts,__g.S.st]"));
            if i==0: await g.screenshot(path='/tmp/p2.png')
            await g.click('#mp')
        print('known',await g.evaluate("Object.values(__g.S.q).filter(q=>q.r>=2).length"))
        await g.screenshot(path='/tmp/p3.png')
        await g.click('#ex');await g.click('#g');n=0
        while await g.evaluate("!!__g.run"): await right(True);await nx();n+=1
        print('exam',n,await g.evaluate("[__g.S.exam,__g.S.pts]"));await g.screenshot(path='/tmp/p4.png')
        await g.click('#sh');z=g.locator('[data-z]').first;await z.click();await z.click();await g.wait_for_timeout(1500);await g.screenshot(path='/tmp/p5.png')
        a=await page('aba.html#p=utest01.pp');await a.screenshot(path='/tmp/p6.png',full_page=True)
        await a.fill('#nm','נועה');await a.fill('#ph','0500000000');await a.click('[data-y]');await a.wait_for_timeout(500);await a.click('[data-rd]');await a.wait_for_timeout(500);await a.click('[data-g="25"]');await a.wait_for_timeout(500)
        before=await g.evaluate("__g.S.pts");await g.reload();await g.wait_for_timeout(1200);print('grants',before,await g.evaluate("__g.S.pts"),await g.inner_text('.splash p'));await g.click('#go');await g.click('#sh');print(await g.evaluate("document.querySelector('.body').innerText.slice(-60)"))
        n=await page('aba.html#p=utest01.kk');await n.wait_for_timeout(300);d=json.loads(urllib.request.urlopen('http://localhost:8124/dump').read());print({k:len(v) for k,v in d.items()})
        s=await page('',360,640);await s.click('#go');await s.screenshot(path='/tmp/p7.png');await s.evaluate("__g.start(__g.P.stations[1]);__g.run.i=1");await s.evaluate("__g.draw('choice')");await s.screenshot(path='/tmp/p8.png')
        print('minis',out);print('errors',er);await b.close()
asyncio.run(main())
