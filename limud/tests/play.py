"""בדיקה מלאה מול קוד השרת האמיתי. לפני: python3 -m http.server 8123 מתיקיית הריפו, node tests/mock-server.js"""
import asyncio,json,os,re,sys,urllib.request
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__));U='http://localhost:8123/limud/';O=sys.argv[1] if len(sys.argv)>1 else '/tmp/'
F=json.load(open(H+'/fixtures/mayim.json'))
SRM="window.webkitSpeechRecognition=window.SpeechRecognition=class{};"
dump=lambda:json.loads(urllib.request.urlopen('http://localhost:8124/dump').read())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
        async def ctx(w=390,h=780,two=True):
            c=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1.5,reduced_motion='reduce',timezone_id='Asia/Jerusalem')
            async def cfg(r):await r.fulfill(body=re.sub(r"gate:\d+","gate:30",re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",open(H+'/../config.js').read())),content_type='text/javascript')
            async def idx(r):
                j=json.load(open(H+'/../packs/index.json'))
                if two:j['packs']=j['packs'][:1];j['packs'].append({k:F[k] for k in('id','title','subject','subtitle','cover')}|{'count':3})
                await r.fulfill(json=j)
            async def may(r):
                if 'pack.json' in r.request.url:await r.fulfill(json=F)
                else:await r.fulfill(path=H+'/../img/p_gift.webp')
            await c.route('**/config.js*',cfg);await c.route('**/packs/index.json*',idx);await c.route('**/packs/mayim/**',may);await c.route('**/wa.me/**',lambda r:r.fulfill(body='wa'));await c.add_init_script(SRM);return c
        async def page(c,path):
            g=await c.new_page();g.on('pageerror',lambda e:er.append(path[:12]+str(e)));await g.goto(U+path);await g.wait_for_timeout(600);return g
        # הרשמה
        c=await ctx();j=await page(c,'join.html#c=abc123');assert 'סגורה' in await j.inner_text('main')
        ad=await page(await ctx(),'nihul.html#a=adm');await ad.fill('#ho','ניסן');await ad.fill('#cn','כיתה ג');await ad.click('#op');await ad.wait_for_timeout(300)
        await ad.click("[data-p='shemot-vaera'] [data-s=live]");await ad.wait_for_timeout(300);await ad.fill("[data-p=mayim] input",'2099-01-05');await ad.wait_for_timeout(300);await ad.click("[data-p=mayim] [data-s=live]");await ad.wait_for_timeout(300)
        await j.reload();await j.wait_for_timeout(400);await j.fill('#pa','דנה "כהן" <b>');await j.fill('#ph','050-1234567');await j.fill('#ch',"יותם");await j.click('#go');print('join err:',await j.inner_text('#er'))
        await j.click('#g [data-v=m]');await j.click('#l [data-v=אמא]');await j.check('#ok');await j.screenshot(path=O+'join.png',full_page=True);await j.click('#go');await j.wait_for_timeout(400);print(await j.inner_text('main'))
        await ad.reload();await ad.wait_for_timeout(500);await ad.screenshot(path=O+'admin.png',full_page=True);h=await ad.get_attribute('[data-ok]','href');from urllib.parse import unquote;t=unquote(h);print(t);link=re.search(r'hore\.html#p=\S+',t)[0]
        x=await page(await ctx(),link);assert 'לא פעיל' in await x.inner_text('main')
        await ad.click('[data-ok]');await ad.wait_for_timeout(500)
        # הורה
        pc=await ctx();pa=await page(pc,link);await pa.screenshot(path=O+'parent0.png',full_page=True);kid=re.search(r'#k=\S+',unquote(await pa.get_attribute('a.btn.t','href')))[0]
        k0=await page(await ctx(),kid);await k0.click('#sh');print('no prizes:',(await k0.inner_text('.body'))[:70]);await k0.close();await pa.click('#sv');await pa.wait_for_timeout(300)
        # ילד: רק לחיצה, לשון זכר
        kc=await ctx();g=await page(kc,kid);await g.screenshot(path=O+'home.png');assert await g.locator('.pk').count()==2
        async def right():
            q=await g.evaluate("({t:__g.run.q.t,v:__g.run.q.v,ok:__g.run.q.ok,f:__g.run.q.from,to:__g.run.q.to,l:__g.run.q.list})")
            if q['t']=='tf':await g.click(f".tf [data-v='{int(q['v'])}']")
            elif q['t']=='open':await g.evaluate("[...document.querySelectorAll('.opt')].find(o=>o.dataset.o==__g.run.q.ok).click()")
            elif q['t']=='who':await g.click(f".pp[data-k='{q['f']}']");await g.click(f".pp[data-k='{q['to']}']")
            else:
                for k in await g.evaluate("__g.P[__g.run.q.list].map(x=>x[0])"):await g.click(f".pl[data-p='{k}']")
        async def nx():
            await g.click('#nx');await g.wait_for_timeout(20)
            if await g.query_selector('#sk'):await g.click('#sk')
        await g.click("[data-id='shemot-vaera']");await g.wait_for_selector('.node');await g.screenshot(path=O+'map.png');await g.click('.node >> nth=0');await g.click('#g');assert not await g.query_selector('#mic')
        fem=re.compile(r'(?<![א-ת])(חשבי|נסי|לחצי|עזרי|תעני|תקבלי|בואי|ספרי|זכרי|מצאי|יודעת|חפשי|ענֵי)(?![א-ת])');bad=set();
        async def scan():
            tx=await g.inner_text('#app');bad.update(fem.findall(tx));
            if '{' in tx or 'undefined' in tx:bad.add(tx[:80])
        # טעות, טעות, הסבר, והשאלה חוזרת בסדר אחר
        await g.evaluate("[...document.querySelectorAll('.opt')].find(o=>o.dataset.o!=__g.run.q.ok).click()");await g.screenshot(path=O+'wrong1.png');await scan();print('locked:',await g.is_disabled('#nx'));await nx()
        await g.evaluate("[...document.querySelectorAll('.opt:not([disabled])')].find(o=>o.dataset.o!=__g.run.q.ok).click()");await g.screenshot(path=O+'wrong2.png');await scan();await nx()
        for i in range(5):
            if i:await g.click(f'.node >> nth={i}');await scan();await g.click('#g')
            n=0
            while await g.evaluate("!!__g.run"):await right();await scan();await nx();n+=1;assert n<40
            await scan();await g.click('#mp')
        print('after stations',await g.evaluate("[__g.S.pts,__g.bal(),__g.S.st]"))
        await g.click('#ex');await scan();await g.click('#g')
        for _ in range(3):await right();await nx()
        # רענון באמצע מבחן, וקפיצה לחומר אחר
        await g.reload();await g.wait_for_timeout(700);await g.screenshot(path=O+'home2.png');p0=await g.evaluate("__g.bal()")
        await g.click('[data-id=mayim]');await g.wait_for_selector('.node');await g.click('.node');await g.screenshot(path=O+'sci.png');await g.click('#g')
        while await g.evaluate("!!__g.run"):await right();await scan();await nx()
        print('science',await g.evaluate("[__g.S.pts,__g.S.pack]"),'wallet',p0,'->',await g.evaluate("__g.bal()"));await g.click('#mp');await g.click('#hm')
        await g.click("[data-rs='shemot-vaera']");await g.wait_for_timeout(400);print('resume at',await g.evaluate("[__g.run.i,__g.run.exam]"))
        while await g.evaluate("!!__g.run"):await right();await nx()
        print('exam',await g.evaluate("__g.S.exam.best"));await g.click('#sh');z=g.locator('[data-z]').first;b0=await g.evaluate("__g.bal()");await z.click();await z.click();print('buy',b0,'->',await g.evaluate("__g.bal()"));await g.screenshot(path=O+'shop.png');await g.wait_for_timeout(5000)
        await pa.reload();await pa.wait_for_timeout(600);await pa.click('[data-rd]');await pa.wait_for_timeout(300);await pa.click('[data-g="25"]');await pa.wait_for_timeout(300);await pa.click('#lg');await pa.wait_for_timeout(300);await pa.screenshot(path=O+'parent.png');n1=await pa.locator('#lo .it').count();await pa.click('[data-t=mayim]');await pa.wait_for_timeout(300);await pa.click('#lg');await pa.wait_for_timeout(300);print('log per material',n1,await pa.locator('#lo .it').count());await pa.click('#hd');await pa.wait_for_timeout(300)
        await g.reload();await g.wait_for_timeout(800);print('gift',await g.evaluate("__g.bal()"),'cards after hide',await g.locator('.pk').count())
        # המשתמשת הוותיקה: כל הנקודות עוברות, ההקלטה נשארת
        a=await page(await ctx(360,640),'../mitzrayim/index.html#k=utest01.kk');await a.wait_for_timeout(800);print('OLD',a.url[-30:],await a.evaluate("[__g.bal(),__g.W.red.length,__g.SS['shemot-vaera'].pts]"));await a.screenshot(path=O+'old.png');await a.click("[data-id='shemot-vaera']");await a.click('.node >> nth=0');await a.click('#g');print('mic',bool(await a.query_selector('#mic')));await a.screenshot(path=O+'old2.png')
        op=await page(await ctx(),'../mitzrayim/aba.html#p=utest01.pp');print('OLD parent',(await op.inner_text('main'))[:16],'remove btn',bool(await op.query_selector('#rm')))
        await ad.reload();await ad.wait_for_timeout(500);await ad.screenshot(path=O+'admin2.png',full_page=True)
        # ארכיון לפי תאריך, ומחיקה
        await ad.fill("[data-p='shemot-vaera'] input",'2020-01-01');await ad.wait_for_timeout(300);await a.goto(U+'#k=utest01.kk');await a.reload();await a.wait_for_timeout(800);print('archive:',await a.inner_text('.old summary'),await a.evaluate('__g.bal()'))
        await pa.reload();await pa.wait_for_timeout(500);await pa.click('#rm');await pa.click('#rm');await pa.wait_for_timeout(400);u=link.split('=')[1].split('.')[0];d=dump();print('left after delete',[k for s in d.values() for k in s if u in k])
        await g.reload();await g.wait_for_timeout(700);print('kid link:',(await g.inner_text('#app'))[:20])
        print('BAD',bad,'ERR',er);await b.close()
asyncio.run(main())
