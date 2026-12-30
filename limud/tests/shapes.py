"""משחק הצורות מתחילתו ועד סופו, כולל תשובות שגויות. לפני: http.server 8123 משורש הריפו, node tests/mock-server.js. ארגומנט: תיקיית צילומים"""
import asyncio,json,os,re,sys,urllib.request
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__));U='http://localhost:8123/limud/';O=sys.argv[1] if len(sys.argv)>1 else '/tmp/'
api=lambda o:json.loads(urllib.request.urlopen(urllib.request.Request('http://localhost:8124/',json.dumps(o).encode())).read())
SOL={'square':[[1,1],[4,1],[4,4],[1,4]],'rect':[[0,1],[5,1],[5,3],[0,3]],'eq':[[1,3],[4,3],[3,0]],'iso':[[1,3],[5,3],[3,1]],'sca':[[1,3],[4,3],[1,0]],'acute':[[1,4],[5,4],[3,1]],'right':[[1,4],[5,4],[1,1]],'obtuse':[[1,4],[4,4],[6,2]]}
ANG={'acute':40,'right':90,'obtuse':130,'straight':180}
async def main():
    api({'action':'admin.pack','key':'adm','pack':'tzurot','state':'live'})
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
        async def new(w=390,h=780):
            c=await b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1.5,reduced_motion='reduce',timezone_id='Asia/Jerusalem')
            async def cfg(r):await r.fulfill(body=re.sub(r"gate:\d+","gate:30",re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",open(H+'/../config.js').read())),content_type='text/javascript')
            await c.route('**/config.js*',cfg);await c.add_init_script("window.webkitSpeechRecognition=window.SpeechRecognition=class{};localStorage.setItem('mz:mute','1')");g=await c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.on('response',lambda r:er.append(r.url) if r.status>=400 and 'favicon' not in r.url else None);return g
        g=await new();await g.goto(U+'#k=utest01.kk');await g.wait_for_selector("[data-id=tzurot]");await g.wait_for_timeout(500);await g.screenshot(path=O+'z_home.png');await g.click('[data-id=tzurot]');await g.wait_for_selector('.node');await g.wait_for_timeout(300);await g.screenshot(path=O+'z_map.png')
        shot=set()
        async def answer(ok,tag=''):
            q=await g.evaluate('({...__g.run.q,id:__g.run.id})');t=q['t'];key=t+str(ok)+q.get('kind','')
            if ok and t+q.get('kind','') not in shot:
                shot.add(t+q.get('kind',''));await g.screenshot(path=f"{O}q_{q['id']}.png")
                over=await g.evaluate("(()=>{const b=document.querySelector('#bd');return b.scrollHeight-b.clientHeight})()")
                if over>4:print('גלילה',q['id'],over)
            if t in('build','sides','angle'):
                v=(SOL[q['kind']] if t=='build' else q['n'] if t=='sides' else ANG[q['want']]) if ok else (q['p'] if t=='build' else 3 if t=='sides' else q['from'])
                await g.evaluate("v=>document.querySelector('#sb').__set(v)",v);await g.click('#ck')
            elif t=='find':await g.click(f"#sb [data-i='{0 if ok else 1}']")
            elif t=='part':
                x=await g.evaluate("w=>document.querySelector('#sb').__hit(w)",q['want'] if ok else 'vertex');await g.touchscreen.tap(*x)
            elif t=='per':
                for d in (str(q['n']) if ok else str(q['s'][0]+q['s'][1])):await g.click(f"[data-k='{d}']")
                await g.click('[data-u=cm]');await g.click('#ck')
                if not ok:
                    pass
            elif t=='tf':await g.click(f".tf [data-v='{int(q['v']==ok)}']")
            else:
                if await g.query_selector('#ch'):await g.click('#ch')
                await g.evaluate("ok=>[...document.querySelectorAll('.opt')].find(o=>(o.dataset.o==__g.run.q.ok)==ok&&!o.disabled).click()",ok)
            await g.wait_for_selector('.sheet',timeout=3000);return q
        async def nx():
            await g.wait_for_function("!document.querySelector('.sheet #nx').disabled");await g.click('.sheet #nx');await g.wait_for_timeout(30)
            if await g.query_selector('#sk'):await g.click('#sk');await g.wait_for_timeout(30)
        wrong=set()
        for s in range(5):
            await g.click(f'.node >> nth={s}');await g.wait_for_timeout(100);await g.screenshot(path=f'{O}st{s+1}.png');await g.click('#g');n=0
            while await g.evaluate('!!__g.run') and n<60:
                n+=1;i=await g.evaluate('__g.run.id')
                if i not in wrong:
                    wrong.add(i);q=await answer(False);tx=await g.inner_text('.sheet')
                    if q['t'] in('build','angle','per','find','part') and q['t']+'w' not in shot:shot.add(q['t']+'w');await g.screenshot(path=f"{O}w_{i}.png")
                    if '{' in tx or 'undefined' in tx:print('טקסט שבור',i,tx)
                    await nx()
                    if await g.evaluate('__g.run&&__g.run.id')!=i:continue
                q=await answer(True);
                if q['t']+'y' not in shot:shot.add(q['t']+'y');await g.wait_for_timeout(200);await g.screenshot(path=f"{O}y_{i}.png")
                await nx()
            await g.wait_for_selector('#mp');await g.wait_for_timeout(100);await g.screenshot(path=f'{O}fin{s+1}.png');print('תחנה',s+1,'צעדים',n);await g.click('#mp')
        await g.click('#bk');await g.wait_for_timeout(100);await g.screenshot(path=O+'book.png',full_page=True);await g.click('#x')
        await g.click('#ex');await g.click('#g');n=0
        while await g.evaluate('!!__g.run'):n+=1;await answer(True);await nx()
        print('מבחן',n,(await g.inner_text('.body'))[:60].replace('\n',' '));await g.screenshot(path=O+'exam.png');print('נקודות',await g.evaluate('__g.S.pts'),'גודל שמירה',len(json.dumps(await g.evaluate('__g.S'))))
        # כל משחקוני החבילה נטענים
        await g.click('#mp')
        for m in ['maze','pop','hunt3','hunt4','memS','memA','memT']:
            await g.evaluate("()=>{const s=__g.P.stations[0];__g.start(s)}");await g.evaluate("m=>__g.mini(m)",m);await g.click('#g');await g.wait_for_timeout(1300);await g.screenshot(path=f'{O}m_{m}.png');await g.click('.mx');await g.click('#nx')
        # מסך קטן
        k=await new(360,640);await k.goto(U+'#k=utest01.kk');await k.wait_for_selector("[data-id=tzurot]");await k.click('[data-id=tzurot]');await k.wait_for_selector('.node')
        for i in ['g3','a3','p6','g7']:
            await k.evaluate("i=>{const s={...__g.P.stations[0],items:[i]};__g.start(s)}",i);await k.wait_for_timeout(120);print('מסך קטן',i,'גלילה',await k.evaluate("(()=>{const b=document.querySelector('#bd');return b.scrollHeight-b.clientHeight})()"));await k.screenshot(path=f'{O}sm_{i}.png')
        # גרירה אמיתית באצבע
        await k.evaluate("()=>{const s={...__g.P.stations[0],items:['t2']};__g.start(s)}");await k.wait_for_timeout(100);r=await k.evaluate("(()=>{const v=document.querySelector('.bd svg'),m=v.getScreenCTM();const f=(a,b)=>[m.a*(28+a*44)+m.e,m.d*(26+b*40)+m.f];return[f(3,1),f(1,1)]})()")
        await k.mouse.move(*r[0]);await k.mouse.down();await k.mouse.move(*r[1],steps=6);await k.mouse.up();await k.click('#ck');print('גרירה:',(await k.inner_text('.sheet h2')))
        print('שגיאות',er);await b.close()
asyncio.run(main())
