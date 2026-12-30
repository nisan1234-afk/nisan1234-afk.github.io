# חיתוך הקלטה מרוכזת למשפטים: N-1 ההפסקות הארוכות ביותר, ובדיקה שאורך כל קטע מתאים לאורך הטקסט
import json,sys,numpy as np,wave,os,subprocess
B=json.load(open('batches.json'))
def load(f):
    w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768,w.getframerate()
def cut(i,verbose=1):
    x,sr=load(f'raw/b{i:02d}.wav');h=int(sr*.01);e=np.sqrt(np.convolve(x**2,np.ones(h)/h,'same')[::h]);th=max(.006,np.percentile(e,95)*.035);s=e<th
    runs=[];st=None
    for k,v in enumerate(list(s)+[False]):
        if v and st is None:st=k
        if not v and st is not None:
            if k-st>=12:runs.append((st,k))
            st=None
    inner=[r for r in runs if r[0]>5 and r[1]<len(e)-5];n=len(B[i]);L=[len(b['t']) for b in B[i]]
    # תכנון דינמי: בוחרים אילו הפסקות הן גבולות, לפי אורך הפסקה והתאמה לאורך הטקסט
    b0=0 if not runs or runs[0][0]>5 else runs[0][1];end=len(e) if not runs or runs[-1][1]<len(e)-5 else runs[-1][0]
    voiced=lambda a,b:(~s[a:b]).sum();tot=voiced(b0,end);rate=tot/(sum(L)+3*n)
    pts=[(b0,b0)]+inner+[(end,end)];m=len(pts);INF=1e9;dp=np.full((n+1,m),INF);bk=np.zeros((n+1,m),int);dp[0,0]=0
    for q in range(1,n+1):
        ex=rate*(L[q-1]+3)
        for j in range(1,m):
            if (j==m-1)!=(q==n):continue
            gp=0 if j==m-1 else max(0,90-(pts[j][1]-pts[j][0]))/22
            for k in range(j):
                if dp[q-1,k]>=INF:continue
                d=voiced(pts[k][1],pts[j][0]);
                if d<8:continue
                c=dp[q-1,k]+abs(np.log(d/ex))*2.2+gp
                if c<dp[q,j]:dp[q,j]=c;bk[q,j]=k
    j=m-1;seg=[]
    for q in range(n,0,-1):
        k=bk[q,j];seg.append((pts[k][1],pts[j][0]));j=k
    seg=seg[::-1];gaps=[(seg[k+1][0]-seg[k][1])/100 for k in range(n-1)];big=sum(g>.8 for g in gaps);miss=[round((r[1]-r[0])/100,2) for r in inner if (r[1]-r[0])>=80 and not any(r[0]==a[1] for a in seg)]
    print(f'קבוצה {i}: אורך {len(x)/sr:.0f} שנ, גבול קצר ביותר {min(gaps):.2f}, הפסקות ארוכות שלא שימשו {miss}')
    out=[]
    for (a,b),t in zip(seg,B[i]):
        r=voiced(a,b)/(rate*(len(t['t'])+3));fl='  <<<' if not .55<r<1.8 else ''
        if verbose or fl:print(f'  {(b-a)/100:.2f} יחס {r:.2f} {t["t"][:50]}{fl}')
        # איי רעש קצרים בקצוות יורדים, והפסקה ארוכה בתוך משפט מתקצרת
        inn=[q for q in runs if q[0]>=a and q[1]<=b]
        while inn and voiced(a,inn[0][0])<22 and inn[0][1]-inn[0][0]>30:a=inn[0][1];inn=inn[1:]
        while inn and voiced(inn[-1][1],b)<22 and inn[-1][1]-inn[-1][0]>30:b=inn[-1][0];inn=inn[:-1]
        keep=[];p0=max(0,a-6)
        for q in inn:
            if q[1]-q[0]>50:keep.append((p0,q[0]+22));p0=q[1]-22
        keep.append((p0,b+10));y=np.concatenate([x[c*h:min(len(x),e2*h)] for c,e2 in keep]).copy();f=int(sr*.02);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f)
        out.append((t['k'],y,sr))
    return out
if __name__=='__main__':
    os.makedirs('clips',exist_ok=True)
    for i in map(int,sys.argv[1:]):
        for k,y,sr in cut(i):
            w=wave.open(f'clips/{k}.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(y,-1,1)*32767).astype(np.int16).tobytes());w.close()
