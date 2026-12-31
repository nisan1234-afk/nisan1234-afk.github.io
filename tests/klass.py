"""סיכום כיתתי בלי שמות: לא נפתח מתחת ל-3 ילדים, נספר נכון, ובלי זיהוי. לפני: http.server 8123 מהתיקייה שמעל limud, node tests/mock-server.js"""
import asyncio,json,re,sys,os,urllib.request,urllib.parse
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__));U='http://localhost:8123/limud/';O=sys.argv[1] if len(sys.argv)>1 else '/tmp/'
api=lambda o:json.loads(urllib.request.urlopen(urllib.request.Request('http://localhost:8124/',json.dumps(o).encode())).read())
P=json.load(open(H+'/../packs/tzurot/pack.json'));op=[i for i,q in P['q'].items() if q['t']=='open'][:2];oth=[i for i in P['q'] if i not in op][:2]
def kid(n,name,q,**k):
    api({'action':'join','code':'abc123','parent':'הורה סודי','phone':'05011111%02d'%n,'child':name,'g':'f','label':'אמא','consent':True})
    a=[x for x in api({'action':'admin.load','key':'adm'})['kids'] if x['child']==name][0];api({'action':'admin.status','key':'adm','user':a['user'],'status':'on'})
    u,p=a['link'].split('.');kd=api({'action':'load','user':u,'key':p})['kid'].split('.')[1]
    r=api({'action':'save','user':u,'key':kd,'states':{'tzurot':{'rev':5,'userId':u,'pack':'tzurot','pts':10,'round':1,'q':q,'st':{},'vid':{},'checks':[],'exam':None,**k}}});assert r['ok'],r
agg=lambda:api({'action':'admin.load','key':'adm'})['agg']['packs'].get('tzurot')
async def main():
    api({'action':'admin.pack','key':'adm','pack':'tzurot','state':'live'});api({'action':'admin.class','key':'adm','open':True,'name':'ג1','host':'ניסן'})
    two={'d':{'2026-12-30':[60,3,1],'2026-12-31':[60,3,3]},'sec':120,'n':6,'ok':4}
    kid(1,'אלפא',{op[0]:{'r':0,'w':2,'x':1},oth[0]:{'r':2,'w':0}},ms=two);kid(2,'בטא',{op[0]:{'r':2,'w':1,'x':1}},exam={'first':60,'best':80,'last':80,'n':2})
    g=agg();print('שני ילדים, חסום:',g);assert g=={'kids':2,'q':{}}
    kid(3,'גמא',{op[0]:{'r':3,'w':0},oth[0]:{'r':0,'w':1}});g=agg();print('שלושה:',json.dumps(g))
    assert g['q']=={op[0]:{'n':3,'w':2,'k':2,'x':{'1':2}}} and g['back']==1 and g['ex']==0
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
        async def page(h):
            c=await b.new_context(viewport={'width':390,'height':780},is_mobile=True,has_touch=True,device_scale_factor=1.5,reduced_motion='reduce')
            async def cfg(r):await r.fulfill(body=re.sub(r"api:'[^']*'","api:'http://localhost:8124/'",open(H+'/../config.js').read()),content_type='text/javascript')
            await c.route('**/config.js*',cfg);await c.add_init_script("localStorage.setItem('mz:mute','1')");g=await c.new_page();g.on('pageerror',lambda e:er.append(str(e)));await g.goto(U+h);await g.wait_for_timeout(900);return g
        n=await page('nihul.html#a=adm');await n.wait_for_selector('.hq');await n.locator('#hc').scroll_into_view_if_needed();await n.screenshot(path=O+'k_nihul.png');t=await n.inner_text('#hc');print(t);w=urllib.parse.unquote(await n.get_attribute('#hc a','href'));print('למורה:',w)
        assert not any(x in t+w for x in('אלפא','בטא','גמא','סודי'))
        j=await page('join.html#c=abc123');await j.locator('.ck').scroll_into_view_if_needed();await j.screenshot(path=O+'k_join.png')
        g=await page('#k=utest01.kk&m=tzurot');await g.wait_for_selector('.node')
        r=await g.evaluate("""id=>{const s=__g.P.stations.find(s=>s.items.includes(id));__g.start({...s,items:[id],fix:0,shuffle:0});const ch=document.querySelector('#ch');if(ch)ch.click();const q=__g.run.q,b=[...document.querySelectorAll('.opt')].find(o=>o.dataset.o==q.no[0]);if(!b)return 'אין כפתור';b.click();return __g.S.q[id].x}""",op[0]);print('הטעות נרשמה:',r);assert r==0
        print('שגיאות',er);await b.close()
asyncio.run(main())
