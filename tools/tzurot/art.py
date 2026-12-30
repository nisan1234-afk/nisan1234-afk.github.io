import asyncio,base64,io,sys
from playwright.async_api import async_playwright
from PIL import Image
L='/home/claude/nisan1234-afk.github.io/limud/';D=L+'packs/tzurot/img/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=await b.new_page(viewport={'width':760,'height':1350})
        await g.set_content('<body style="margin:0;background:transparent"><div id=r></div>');await g.add_script_tag(path=L+'shapes.js');await g.add_script_tag(path='scenes.js')
        async def shot(n,js,w,h,vb,q=82):
            await g.evaluate(f"document.querySelector('#r').innerHTML=`<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='{vb}' style='display:block'><style>.m1{{display:none}}</style>${{{js}}}</svg>`")
            im=await g.screenshot(clip={'x':0,'y':0,'width':w,'height':h},omit_background=True);Image.open(io.BytesIO(im)).save(D+n+'.webp',quality=q,method=6)
        for k in ['c1','c2','c3','c4','c5','fin']:await shot(k,f"Scenes.S.{k}()",720,960,'0 0 720 960')
        await shot('map','Scenes.S.map()',756,1344,'0 0 756 1344')
        await shot('nk','Shapes.nk()',240,280,'0 0 124 140');await shot('kash','Shapes.kash()',240,280,'0 0 120 140')
        for n in ['square','rect','tri','tri-thin','sq45','pent','hex','ring','disc','tri-eq','tri-iso0','tri-sca','tri-acute','tri-right0','tri-obt']:await shot('p_'+n,f"Shapes.fig('{n}')",220,220,'0 0 100 100')
        for d in (45,90,130,180):await shot(f'p_a{d}',f"Shapes.fig('ang:{d}:0')",220,220,'0 0 100 100')
        await b.close()
    ims=[Image.open(D+k+'.webp').convert('RGB').resize((360,480)) for k in ['c1','c2','c3','c4','c5','fin']];s=Image.new('RGB',(1080+400,960),'white')
    for i,m in enumerate(ims):s.paste(m,(i%3*360,i//3*480))
    s.paste(Image.open(D+'map.webp').convert('RGB').resize((400,711)),(1080,0));s.save('sheet.png')
asyncio.run(main())
