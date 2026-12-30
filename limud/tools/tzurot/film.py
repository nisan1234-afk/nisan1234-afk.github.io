import asyncio,io,json,subprocess,sys,wave,numpy as np,os
from playwright.async_api import async_playwright
L='/home/claude/nisan1234-afk.github.io/limud/';FPS=24;V=json.load(open('vids.json'));key={x['s']:x['k'] for x in json.load(open('lines.json'))};SR=24000
def clip(t):
    p=f'clips/{key[t]}.wav'
    if not os.path.exists(p):return np.zeros(int(SR*len(t)*.075))
    w=wave.open(p);return np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768
def music(n):
    # פיציקטו רך בסולם מינור עליז, רקע שקט
    y=np.zeros(n+SR*2);bt=.36;seq=[0,None,7,None,3,None,7,10,0,None,8,None,5,None,8,12];i=0
    while i*bt*SR<n:
        s=seq[i%16]
        for f,a in ([(220*2**(s/12),.5)] if s is not None else [])+([(110*2**([0,5][(i//8)%2]/12),.8)] if i%4==0 else []):
            t=np.arange(int(SR*.5))/SR;z=np.sin(2*np.pi*f*t)*np.exp(-t*11)+.3*np.sin(4*np.pi*f*t)*np.exp(-t*18);p=int(i*bt*SR);y[p:p+len(z)]+=a*z
        i+=1
    y=y[:n];y[-SR:]*=np.linspace(1,0,SR);return y
async def one(b,v,only=None):
    g=await b.new_page(viewport={'width':540,'height':960});await g.goto('http://localhost:8123/limud/config.js')
    css="@font-face{font-family:Play;src:url(/limud/fonts/playpen-he.woff2);font-weight:100 800}@font-face{font-family:Read;src:url(/limud/fonts/fredoka-he.woff2);font-weight:300 700}@font-face{font-family:Lat;src:url(/limud/fonts/fredoka-la.woff2);font-weight:300 700}body{margin:0;overflow:hidden;background:#fff}#c{position:absolute;left:0;right:0;bottom:0;height:140px;display:flex;align-items:center;justify-content:center}#c div{max-width:470px;background:#fff;border:3px solid #1f2a4d;border-radius:20px;padding:9px 18px;font:600 23px/1.35 Read,Lat,Arial;color:#1f2a4d;text-align:center;direction:rtl;margin-bottom:10px;text-wrap:balance}#n{position:absolute;left:12px;bottom:5px;font:500 13px Read,Arial;color:#fff;text-shadow:0 0 3px #1f2a4d,0 0 3px #1f2a4d;direction:rtl}"
    await g.set_content(f"<style>{css}</style><svg id=s viewBox='0 0 720 1280' width=540 height=960 style='display:block'></svg><div id=c><div></div></div><div id=n>ניסן מרדכי</div>")
    await g.add_script_tag(path=L+'shapes.js');await g.add_script_tag(path='scenes.js');await g.add_script_tag(path='film.js')
    await g.evaluate("document.fonts.load('800 20px Play','א').then(()=>document.fonts.load('600 20px Read','א'))");await g.evaluate("window.F=(id,l,u,d,a)=>{document.querySelector('#s').innerHTML=film(id,l,u,d,a);const c=document.querySelector('#c div');if(c.textContent!=l.t)c.textContent=l.t};0")
    tl=[];t=.35;au=[]
    for l in v['s']:
        x=clip(l['t']);d=len(x)/SR;tl.append((l,t,d));au.append((t,x));t+=d+.42
    tot=t+.7;n=int(tot*SR);voice=np.zeros(n+SR)
    for s,x in au:p=int(s*SR);voice[p:p+len(x)]+=x
    voice=voice[:n];mix=voice+music(n)*.05;pk=np.abs(mix).max();mix=mix/max(pk,1e-6)*.92
    env=np.array([np.sqrt(np.mean(voice[int(f/FPS*SR):int(f/FPS*SR)+SR//FPS+1]**2)) for f in range(int(tot*FPS))]);env=np.clip(env/(np.percentile(env,95)+1e-6),0,1)
    if only is not None:
        for j,(l,s,d) in enumerate(tl):
            if only=='all' or j in only:
                await g.evaluate("a=>F(...a)",[v['id'],l,d*.92,d,.6]);await g.screenshot(path=f"fr/{v['id']}_{j}.png")
        await g.close();return
    w=wave.open(f"/tmp/{v['id']}.wav",'w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype(np.int16).tobytes());w.close()
    out=L+f"packs/tzurot/video/{v['id']}.mp4";os.makedirs(os.path.dirname(out),exist_ok=True)
    ff=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-i',f"/tmp/{v['id']}.wav",'-c:v','libx264','-crf','25','-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','80k','-movflags','+faststart','-shortest',out],stdin=subprocess.PIPE)
    k=0
    for f in range(int(tot*FPS)):
        t=f/FPS
        while k<len(tl)-1 and t>=tl[k+1][1]-.12:k+=1
        l,s,d=tl[k];await g.evaluate("a=>F(...a)",[v['id'],l,max(0,t-s+.12),d,round(float(env[f]),2)]);ff.stdin.write(await g.screenshot(type='jpeg',quality=92))
    ff.stdin.close();ff.wait();print(v['id'],round(tot,1),'שניות',os.path.getsize(out)//1024,'KB',flush=True);await g.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        if sys.argv[1]=='prev':
            os.makedirs('fr',exist_ok=True)
            for v in V:await one(b,v,'all')
        else:
            await asyncio.gather(*[one(b,v) for v in V if sys.argv[1]=='all' or v['id'] in sys.argv[1:]])
        await b.close()
asyncio.run(main())
