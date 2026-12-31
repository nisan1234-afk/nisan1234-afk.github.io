"""הרשמה עם התראה, מדדים, וכניסה עם קוד. לפני: http.server 8123 מהתיקייה שמעל limud, node tests/mock-server.js"""
import asyncio,json,re,sys,os,urllib.request,urllib.parse
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__));U='http://localhost:8123/limud/';O=sys.argv[1] if len(sys.argv)>1 else '/tmp/'
api=lambda o:json.loads(urllib.request.urlopen(urllib.request.Request('http://localhost:8124/',json.dumps(o).encode())).read())
async def main():
    api({'action':'admin.pack','key':'adm','pack':'tzurot','state':'live'});api({'action':'admin.class','key':'adm','open':True,'name':'ג1','host':'ניסן'})
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
        async def page(h):
            c=await b.new_context(viewport={'width':390,'height':780},is_mobile=True,has_touch=True,device_scale_factor=1.5,reduced_motion='reduce',timezone_id='Asia/Jerusalem')
            async def cfg(r):await r.fulfill(body=re.sub(r"gate:\d+","gate:30",re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",open(H+'/../config.js').read())),content_type='text/javascript')
            await c.route('**/config.js*',cfg);await c.add_init_script("localStorage.setItem('mz:mute','1')");g=await c.new_page();g.on('pageerror',lambda e:er.append(str(e)));await g.goto(U+h);await g.wait_for_timeout(700);return g
        j=await page('join.html#c=abc123');await j.fill('#pa','דנה כהן');await j.fill('#ph','050-1234567');await j.fill('#ch','יותם');await j.click('#g [data-v=m]');await j.click('#l [data-v="אמא"]');await j.check('#ok');await j.click('#go');await j.wait_for_selector('a[href*="wa.me"]');print('התראה:',urllib.parse.unquote(await j.get_attribute('a[href*="wa.me"]','href')));await j.screenshot(path=O+'s_join.png')
        n=await page('nihul.html#a=adm');print('הודעת טקסט:',urllib.parse.unquote(await n.get_attribute('a[href^="sms:"]','href'))[:60])
        k=[x for x in api({'action':'admin.load','key':'adm'})['kids'] if x['child']=='יותם'][0]
        pp=k['link'].split('.');r=api({'action':'load','user':pp[0],'key':pp[1]});print('לפני אישור:',r.get('err'))
        api({'action':'admin.status','key':'adm','user':k['user'],'status':'on'});h=await page('hore.html#p='+k['link'])
        code=re.sub(r'\D','',await h.inner_text('.cod'));await h.click('details:has(#qr) summary');await h.locator('.cod').scroll_into_view_if_needed();await h.screenshot(path=O+'s_hore.png');print('ברקוד',await h.locator('#qr svg').count(),'קוד קבוע',code==api({'action':'load','user':pp[0],'key':pp[1]})['code'])
        g=await page('');await g.screenshot(path=O+'s_code.png');await g.fill('#ci','1234 5678');await g.click('#cf .btn');await g.wait_for_timeout(500);print('קוד שגוי:',await g.inner_text('#ce'));await g.fill('#ci',code[:4]+' '+code[4:]);await g.click('#cf .btn');await g.wait_for_selector('.pk');print('נכנס:',await g.inner_text('.top h2'))
        d=await page('#k=utest01.kk');await d.wait_for_selector('.pk');await d.click('#sw');await d.screenshot(path=O+'s_sw.png');await d.fill('#ci',code);await d.click('#cf .btn');await d.wait_for_function("document.querySelector('.top h2')?.innerText.includes('יותם')");print('החלפת ילד: תקין')
        d=await page('#k=nobody1.x');await d.wait_for_selector('#ci');print('קישור לא פעיל מציע קוד: תקין')
        await g.click('[data-id=tzurot]');await g.click('.node >> nth=0');await g.click('#g')
        for ok in (1,1,0,1):
            await g.evaluate("r=>__g.judge({r})",'yes' if ok else 'no')
            if ok:await g.click('.sheet #nx')
            else:
                await g.wait_for_timeout(100);await g.click('.sheet #nx')
            await g.wait_for_timeout(5200);sk=await g.query_selector('#sk')
            if sk:await sk.click()
        print('מדדים',await g.evaluate('JSON.stringify(__g.S.ms)'));await g.wait_for_timeout(5000)
        a=[x for x in api({'action':'admin.load','key':'adm'})['kids'] if x['child']=='יותם'][0]['packs'];print('בשרת',a)
        n=await page('nihul.html#a=adm');await n.locator('.wk7').first.scroll_into_view_if_needed();await n.screenshot(path=O+'s_nihul.png')
        h=await page('hore.html#p='+k['link']);await h.locator('.wk7').scroll_into_view_if_needed();await h.screenshot(path=O+'s_hore2.png');print(await h.inner_text('section:has(.wk7)'))
        for i in range(41):x=api({'action':'code','code':'%08d'%i})
        print('חסימת ניחושים:',x.get('err'));api({'action':'admin.remove','key':'adm','user':k['user']});d=json.loads(urllib.request.urlopen('http://localhost:8124/dump').read());print('נשאר אחרי מחיקה',[q for q in d['A'] if k['user'] in q or code in q]);print('שגיאות',er);await b.close()
asyncio.run(main())
