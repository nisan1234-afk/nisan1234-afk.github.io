"""מצב הצפייה להורה: עובר על כל השאלות והמשחקים הקטנים, ומוודא שאין פנייה לשרת ושהזיכרון של המכשיר לא משתנה. לפני: http.server 8123 מהתיקייה שמעל limud, node tests/mock-server.js"""
import asyncio,re,sys,os
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__));U='http://localhost:8123/limud/';O=sys.argv[1] if len(sys.argv)>1 else '/tmp/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[];calls=[]
        c=await b.new_context(viewport={'width':390,'height':780},is_mobile=True,has_touch=True,device_scale_factor=1.5,reduced_motion='reduce')
        async def cfg(r):await r.fulfill(body=re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",open(H+'/../config.js').read()),content_type='text/javascript')
        await c.route('**/config.js*',cfg);await c.add_init_script("window.webkitSpeechRecognition=window.SpeechRecognition=class{}")
        g=await c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.on('request',lambda r:calls.append(r.post_data) if ':8124' in r.url else None)
        # המכשיר כבר מחובר כילדה, עם מהלך פתוח
        await g.goto(U+'#k=utest01.kk');await g.wait_for_selector('.pk');await g.wait_for_timeout(5500)
        await g.evaluate("localStorage.setItem('mz:utest01:tzurot:run','{\"x\":1}')")
        await g.goto(U+'hore.html#p=utest01.pp');await g.wait_for_selector('a[href*="#v=1"]');await g.wait_for_timeout(300);print('כפתורים בדף ההורה',await g.locator('a[href*="#v=1"]').count());await g.locator('a[href*="#v=1"]').first.scroll_into_view_if_needed();await g.screenshot(path=O+'v_hore.png')
        dump=lambda:g.evaluate("JSON.stringify(Object.entries(localStorage).sort())")
        a=await dump();calls.clear();await g.locator('a[href*="m=tzurot"]').click();await g.wait_for_selector('.node');await g.wait_for_timeout(500);await g.screenshot(path=O+'v_map.png')
        for pk in ('tzurot','shemot-vaera'):
            if pk!='tzurot':await g.goto(U+'#v=1&mic=1&m='+pk);await g.wait_for_selector('.node')
            n=0;ns=await g.locator('.node').count()
            for i in range(ns):
                await g.locator('.node').nth(i).click();await g.click('#g')
                while await g.query_selector('#vn'):
                    n+=1;await g.click('#va');await g.wait_for_selector('.sheet #cl')
                    if n==3:await g.evaluate("document.querySelectorAll('.sheet details').forEach(d=>d.open=true)");await g.screenshot(path=O+f'v_ans_{pk}.png')
                    await g.click('.sheet #cl')
                    if n==3:
                        await g.wait_for_timeout(300);await g.screenshot(path=O+f'v_q_{pk}.png');x=await g.evaluate('__g.run.id');await g.click('#vn');await g.click('#vp');assert x==await g.evaluate('__g.run.id')
                    await g.click('#vn')
                await g.click('#mp')
            print(pk,'שאלות',n,'מתוך',await g.evaluate('Object.keys(__g.P.q).length'))
            await g.click('#vm');m=await g.locator('[data-mi]').count()
            for i in range(m):
                await g.locator('[data-mi]').nth(i).click();await g.click('#g');await g.wait_for_timeout(300);await g.click('.mx');await g.click('#nx');await g.wait_for_selector('[data-mi]')
            print('משחקים קטנים',m);await g.click('#x')
            if await g.query_selector('#bk'):await g.click('#bk');print('מחברת נעולה:',await g.locator('.prf.lk').count());await g.click('#x')
            # תשובה אמיתית במצב צפייה
            await g.click('.node >> nth=0');await g.click('#g');await g.evaluate("__g.judge({r:'yes'})");await g.click('#nx');await g.evaluate("__g.judge({r:'no'})");assert await g.is_enabled('.sheet #nx');await g.click('.sheet #nx')
        await g.wait_for_timeout(9000);print('פניות לשרת',len(calls),'| הזיכרון זהה',a==await dump(),'| שגיאות',er)
        await g.goto(U+'hore.html#p=utest01.pp');await g.wait_for_selector('a[href*="#v=1"]');await g.locator('a[href*="#v=1"]').first.click();await g.wait_for_selector('.node');await g.click('#vx');await g.wait_for_selector('h1:has-text("דף ההורה")');print('חזרה לדף ההורה: תקין')
        await g.goto(U+'nihul.html#a=adm');await g.wait_for_selector('a[href*="#v=1"]');print('בדף הניהול',await g.locator('a[href*="#v=1"]').count());await g.locator('a[href*="#v=1"]').first.scroll_into_view_if_needed();await g.screenshot(path=O+'v_nihul.png')
        await b.close()
asyncio.run(main())
