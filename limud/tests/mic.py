"""כפתור ההקלטה: הרשאה ממתינה, נדחית, מאושרת, וזיהוי שנתקע. צריך את שני השרתים כמו ב-play.py"""
import asyncio,re,os
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__));U='http://localhost:8123/limud/#k=utest01.kk'
def js(perm,gum,sr):return """
navigator.permissions.query=async()=>({state:'%s'});navigator.mediaDevices.getUserMedia=()=>%s;window.__n=0;
window.webkitSpeechRecognition=window.SpeechRecognition=class{start(){__n++;%s}stop(){this.onend&&this.onend()}abort(){}};"""%(perm,gum,sr)
OK="Promise.resolve({getTracks:()=>[]})";GOOD="setTimeout(()=>{this.onstart();setTimeout(()=>{this.onresult({results:[[{transcript:'כי הוא פחד שהם יתרבו וילחמו'}]]});this.stop()},300)},50)"
CASES={'pending':('prompt','new Promise(()=>{})',GOOD),'denied':('denied',"Promise.reject(new DOMException('x','NotAllowedError'))",GOOD),'approved now':('prompt',OK,GOOD),'granted':('granted',OK,GOOD),'hung once':('granted',OK,'if(__n>1){'+GOOD+'}'),'hung always':('granted',OK,'')}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,a in CASES.items():
            c=await b.new_context(viewport={'width':390,'height':780},is_mobile=True,has_touch=True,reduced_motion='reduce')
            async def cfg(r):await r.fulfill(body=re.sub(r"gate:\d+","gate:30",re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",open(H+'/../config.js').read())),content_type='text/javascript')
            await c.route('**/config.js*',cfg);await c.add_init_script(js(*a));g=await c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
            await g.goto(U);await g.wait_for_timeout(600);await g.click("[data-id='shemot-vaera']");await g.click('.node >> nth=0');await g.click('#g');await g.click('#mic');await g.wait_for_timeout(20);cls=await g.get_attribute('#mic','class')
            await g.wait_for_timeout({'pending':3800,'hung once':5200,'hung always':9000}.get(n,1300))
            if n=='pending':await g.screenshot(path='/home/claude/w/mic.png')
            s=await g.query_selector('.sheet h2');print(n,'|',cls,'|',await s.inner_text() if s else await g.inner_text('#cp'),'|',er)
            if n=='pending':await g.click('#mic');await g.click('#ch');print('   choices still work',await g.locator('.opt').count())
            print('   log',await g.evaluate("(JSON.parse(localStorage.getItem('mz:utest01:log'))||[]).slice(-3).map(x=>x.e+' '+(x.m||''))"));await c.close()
        await b.close()
asyncio.run(main())
