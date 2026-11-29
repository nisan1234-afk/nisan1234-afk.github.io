import json, html, os
R='/home/claude/nisan1234-afk.github.io/toshba/'
FONTS='<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500;700;900&family=Heebo:wght@400;500;700&family=Noto+Rashi+Hebrew:wght@500&display=swap" rel="stylesheet">'
BASE='''
:root{--bg:#ECEEE9;--card:#FBFCFA;--ink:#16202B;--mute:#4B5560;--line:#D3D8D2;--tk:#1F4E8C;--tk-d:#163A6B;--tk-s:#DCE5F1;--gold:#8A5A12}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font-family:Heebo,Arial,sans-serif;line-height:1.6;font-size:17px}
a{color:inherit}.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
header.top{background:var(--card);border-bottom:1px solid var(--line)}
header.top .wrap{display:flex;align-items:center;gap:14px;padding-block:12px}
.logo{width:40px;height:40px;border-radius:8px;background:var(--tk-d);display:grid;place-items:center;color:#fff;font-family:"Frank Ruhl Libre",serif;font-weight:900;font-size:22px;flex:none;text-decoration:none}
.brand b{display:block;font-family:"Frank Ruhl Libre",serif;font-size:19px;line-height:1.2}.brand span{font-size:13px;color:var(--mute)}
.rashi{font-family:"Noto Rashi Hebrew","Frank Ruhl Libre",serif}
h1,h2,h3{font-family:"Frank Ruhl Libre",serif;line-height:1.15}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:14px;text-decoration:none;border-radius:999px;padding:5px 12px;border:1px solid var(--line);background:var(--card);white-space:nowrap}
.chip svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
a.chip:hover{border-color:var(--tk);color:var(--tk)}
.chip.off{opacity:.45}
.c-deck{color:#1F4E8C}.c-learn{color:#2E5B32}.c-flow{color:#6E3870}.c-vid{color:#7A5000}.c-pod{color:#9E4225}.c-doc{color:#284F91}.c-pdf{color:#9B2C45}.c-play{color:#0F6B66}
footer{color:var(--mute);font-size:13px;text-align:center;padding:28px 16px 40px}
:focus-visible{outline:3px solid var(--tk);outline-offset:2px}
'''
IC={'deck':'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/></svg>',
'learn':'<svg viewBox="0 0 24 24"><path d="M4 5h11a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/></svg>',
'flow':'<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="5"/><rect x="3" y="16" width="6" height="5"/><rect x="15" y="16" width="6" height="5"/><path d="M12 8v4M6 16v-4h12v4"/></svg>',
'vid':'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/></svg>',
'pod':'<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
'doc':'<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/></svg>',
'pdf':'<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M9 14h2a1.5 1.5 0 0 0 0-3H9v5"/></svg>','play':'<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3M15 11.5h.01M17 13.5h.01"/></svg>'}
LAB={'deck':'מצגת','learn':'דף למידה','play':'משחקים וכרטיסיות','flow':'תרשים זרימה','vid':'סרטון','pod':'פודקאסט','doc':'דף וורד','pdf':'PDF להדפסה'}
def chip(k,href=None,blank=False):
    if href: return f'<a class="chip c-{k}" href="{href}"{" target=_blank rel=noopener" if blank else ""}>{IC[k]}{LAB[k]}</a>'
    return f'<span class="chip c-{k} off" title="בהכנה">{IC[k]}{LAB[k]}</span>'

import json,os,sys
R='/home/claude/nisan1234-afk.github.io/toshba/'
TOP=json.load(open(R+'data/topics.json',encoding='utf-8'))
def has(T,k):
    p=R+T['num']+'/'
    return {'deck':bool(T.get('deck')),'learn':os.path.exists(p+'index.html'),'play':os.path.exists(p+'practice.html'),
            'flow':os.path.exists(p+'flow.html'),'vid':os.path.exists(p+'video.html'),'pod':os.path.exists(p+'podcast.html'),
            'doc':os.path.exists(p+'worksheet.docx'),'pdf':os.path.exists(p+'worksheet.pdf')}[k]
HREF={'learn':'','play':'practice.html','flow':'flow.html','vid':'video.html','pod':'podcast.html','doc':'worksheet.docx','pdf':'worksheet.pdf'}
def chips(T,prefix):
    out=''
    for k in ['deck','learn','play','flow','vid','pod','doc','pdf']:
        if not has(T,k): out+=chip(k); continue
        if k=='deck': out+=chip('deck',T['deck'],True)
        else: out+=chip(k,(prefix+HREF[k]) or './')
    return out

def build_catalog():
    rows=''
    for i,T in enumerate(TOP):
        l,t,s=T['letter'],T['title'],T['sub']
        ch=chips(T,T['num']+'/')
        ready=has(T,'learn')
        rows+=f'<li class="topic{" ready" if ready else ""}" id="t{i+1:02d}"><div class="tl"><span class="let">{l}</span><div><h3>{t}</h3><p>{s}</p></div></div><div class="chips">{ch}</div></li>'
    cat=f'''<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
    <title>במעגלי המשנה · חומרי בגרות בתושב״ע, שאלון 5381</title>{FONTS}<style>{BASE}
    .hero .wrap{{padding-block:44px 30px;display:grid;grid-template-columns:1.4fr 1fr;gap:36px;align-items:end}}
    .hero h1{{font-size:54px;font-weight:900;margin:8px 0 10px;color:var(--tk-d)}}
    .hero .cite{{color:var(--tk);font-size:19px}}
    .hero p.lead{{color:var(--mute);margin:0;max-width:56ch}}
    .kinds{{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px}}
    .kinds h2{{font-size:19px;margin:0 0 10px}}.kinds .chips{{justify-content:flex-start}}
    .topics{{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:10px}}
    .topic{{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 18px;display:grid;grid-template-columns:minmax(240px,1fr) 2fr;gap:14px;align-items:center}}
    .topic.ready{{border-color:var(--tk);box-shadow:inset -5px 0 0 var(--tk)}}
    .tl{{display:flex;gap:14px;align-items:center}}
    .let{{font-family:"Frank Ruhl Libre",serif;font-weight:900;font-size:40px;color:var(--tk);width:44px;text-align:center;line-height:1}}
    .topic h3{{margin:0;font-size:21px}}.topic p{{margin:2px 0 0;font-size:14px;color:var(--mute)}}
    .chips{{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}}
    .note{{font-size:14px;color:var(--mute);margin:16px 0 0}}
    @media (max-width:860px){{.hero .wrap{{grid-template-columns:1fr}}.topic{{grid-template-columns:1fr}}.chips{{justify-content:flex-start}}.hero h1{{font-size:40px}}}}
    </style></head><body>
    <header class="top"><div class="wrap"><a class="logo" href="./">מ</a><div class="brand"><b>במעגלי המשנה</b><span>תורה שבעל פה · שאלון 5381 · ישיבת אלוני הבשן</span></div></div></header>
    <section class="hero"><div class="wrap"><div><span class="cite rashi">תורה שבעל פה, חמ״ד</span><h1>חומרי בגרות במעגלי המשנה</h1><p class="lead">תשעה נושאים, ולכל נושא: מצגת עם שאלות בגרות, דף למידה שבו אחרי כל קטע מגיעה שאלת הבגרות שלו, תרשים זרימה כשהוא עוזר, סרטון פתיחה, פודקאסט חזרה, ודף וורד להדפסה.</p></div>
    <div class="kinds"><h2>סוגי החומר</h2><div class="chips">{''.join(f'<span class="chip c-{k}">{IC[k]}{LAB[k]}</span>' for k in LAB)}</div><p class="note">כפתור חיוור: החומר עוד בהכנה.</p></div></div></section>
    <main class="wrap"><ol class="topics">{rows}</ol></main>
    <footer>החומרים נבנו לתלמידי ישיבת אלוני הבשן על בסיס המצגות של הרב נועם נתן, שאלוני הבגרות ודגמי התשובות של משרד החינוך. האתר אינו אתר רשמי של משרד החינוך.</footer>
    </body></html>'''
    open(R+'index.html','w',encoding='utf-8').write(cat)

def build_study(T):
    d=json.load(open(R+'data/'+T['num']+'.json',encoding='utf-8'))
    def qhtml(q,n):
        return f'''<details class="q"><summary><span class="qtag">שאלת בגרות</span><span class="when rashi">{q["when"]}</span><span class="ask">{q["ask"]}</span><span class="open">הצגת התשובה</span></summary><div class="ans"><b>תשובה לפי התשובון:</b> {q["ans"]}</div></details>'''
    secs='';nav=''
    for s in d['sources']:
        nav+=f'<a href="#{s["id"]}"><b>{s["letter"]}</b> {s["name"]}</a>'
        blocks=''
        for b in s['blocks']:
            items=''.join(f'<p>{it}</p>' for it in b['items'])
            qs=''.join(qhtml(q,i) for i,q in enumerate(b['q']))
            blocks+=f'<div class="blk"><div class="info"><h3>{b["h"]}</h3>{items}</div>{qs}</div>'
        m=f'<blockquote class="mishna">{s["mishna"]}</blockquote>' if s['mishna'] else ''
        note=f'<p class="flag">{s["note"]}</p>' if s.get('note') else ''
        flow='<a class="chip c-flow" href="flow.html">'+IC['flow']+('תרשים זרימה: '+s['flow'] if isinstance(s.get('flow'),str) else 'תרשים זרימה: מי חייב ומי פטור')+'</a>' if s.get('flow') else ''
        secs+=f'''<section class="src" id="{s["id"]}"><div class="shead"><span class="let">{s["letter"]}</span><div><p class="cite rashi">{s["name"]}</p><h2>{s["title"]}</h2><p class="asked">נשאל ב־{s["asked"]} מועדים, תשע״ז–תשפ״ו</p></div></div>{note}{m}{('<p>'+flow+'</p>') if flow else ''}{blocks}</section>'''
    tips=''.join(f'<li><b>{a}</b> {b}</li>' for a,b in d['tips'])
    page=f'''<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
    <title>נושא {T["letter"]}׳: {d["title"]} · דף למידה</title>{FONTS}<style>{BASE}
    .phead{{padding-block:34px 18px}}.phead .cite{{color:var(--tk);font-size:18px;margin:0}}
    .phead h1{{font-size:46px;font-weight:900;margin:4px 0 10px;color:var(--tk-d)}}
    .phead .lead{{color:var(--mute);max-width:65ch;margin:0 0 14px}}
    .chips{{display:flex;flex-wrap:wrap;gap:6px}}
    nav.toc{{position:sticky;top:0;z-index:4;background:rgba(236,238,233,.96);backdrop-filter:blur(6px);border-block:1px solid var(--line)}}
    nav.toc .wrap{{display:flex;gap:6px;overflow-x:auto;padding-block:8px}}
    nav.toc a{{font-size:14px;text-decoration:none;white-space:nowrap;border-radius:999px;padding:4px 12px;background:var(--card);border:1px solid var(--line)}}
    nav.toc a b{{color:var(--tk);font-family:"Frank Ruhl Libre",serif}}
    .src{{margin:42px 0;scroll-margin-top:60px}}
    .shead{{display:flex;gap:16px;align-items:center;border-top:5px solid var(--ink);padding-top:14px}}
    .let{{font-family:"Frank Ruhl Libre",serif;font-weight:900;font-size:64px;color:var(--tk);line-height:1;width:60px;text-align:center}}
    .shead h2{{font-size:32px;margin:0}}.shead .cite{{margin:0;color:var(--tk)}}.asked{{margin:0;font-size:14px;color:var(--mute)}}
    .mishna{{font-family:"Frank Ruhl Libre",serif;font-size:24px;line-height:1.8;margin:18px 0;padding:18px 22px;background:var(--card);border-right:6px solid var(--tk);border-radius:4px}}
    .blk{{margin:18px 0 26px}}
    .info{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 20px}}
    .info h3{{margin:0 0 6px;font-size:23px;color:var(--tk-d)}}.info p{{margin:6px 0;max-width:72ch}}
    .q{{margin:8px 0 0 0;margin-inline-start:28px;border:1px solid var(--line);border-inline-start:4px solid var(--gold);border-radius:10px;background:#FFFDF6}}
    .q summary{{list-style:none;cursor:pointer;padding:12px 16px;display:grid;gap:4px}}
    .q summary::-webkit-details-marker{{display:none}}
    .qtag{{font-size:12px;font-weight:700;color:var(--gold)}}
    .when{{font-size:14px;color:var(--tk)}}
    .ask{{font-weight:700;font-size:18px}}
    .open{{font-size:13px;color:var(--mute);text-decoration:underline}}
    .q[open] .open{{display:none}}
    .ans{{padding:0 16px 14px;border-top:1px dashed var(--line);padding-top:10px}}
    .flag{{background:#FBEFD9;border:1px solid #E2C48C;border-radius:10px;padding:10px 14px;font-size:15px}}
    .playban{{display:block;text-decoration:none;margin:26px 0;padding:16px 20px;border-radius:14px;background:#DDEFEC;border:2px solid #0F6B66;color:#0B4B48}}.playban b{{display:block;font-family:"Frank Ruhl Libre",serif;font-size:24px}}.playban:hover{{background:#CBE7E3}}
    .tips{{background:var(--tk-d);color:#EEF2F7;border-radius:14px;padding:22px 26px;margin:40px 0}}
    .tips h2{{margin:0 0 8px;color:#fff}}.tips li{{margin:6px 0}}
    @media (max-width:700px){{.phead h1{{font-size:34px}}.q{{margin-inline-start:0}}.mishna{{font-size:21px}}}}
    @media print{{nav.toc,header.top,.phead .chips{{display:none}}.q{{break-inside:avoid}}.q .ans{{display:block}}body{{background:#fff}}}}
    </style></head><body>
    <header class="top"><div class="wrap"><a class="logo" href="../">מ</a><div class="brand"><b>במעגלי המשנה</b><span>שאלון 5381 · <a href="../">לכל הנושאים</a></span></div></div></header>
    <div class="wrap phead"><p class="cite rashi">נושא {T["letter"]}׳ · דף למידה</p><h1>{d["title"]}</h1><p class="lead">{d["intro"]} אחרי כל קטע מופיעה שאלת הבגרות שבדקה אותו. נסו לענות לבד, ואז לחצו על השאלה כדי לראות את התשובה לפי התשובון.</p><div class="chips">{chips(T,'')}</div></div>
    <nav class="toc" aria-label="מקורות"><div class="wrap">{nav}</div></nav>
    <main class="wrap"><a class="playban" href="practice.html"><b>משחקים וכרטיסיות למידה</b><span>כרטיסיות, התאמה, מיון חייבות ופטורות, השלמת משנה ונכון או לא. טוב לחזרה לפני המבחן.</span></a>{secs}<a class="playban" href="practice.html"><b>סיימתם לקרוא? עכשיו מתרגלים</b><span>חמישה משחקים על כל המקורות של הנושא.</span></a><section class="tips"><h2>ארבעה כללים לשאלת החובה</h2><ul>{tips}</ul></section></main>
    <footer>ניסוח השאלות מקוצר. התשובות לפי דגמי התשובות של משרד החינוך, מועדים תשע״ז–תשפ״ו. האתר אינו אתר רשמי של משרד החינוך.</footer>
    </body></html>'''
    if not has(T,'play'):
        import re as _re
        page=_re.sub(r'<a class="playban".*?</a>','',page)
    open(R+T['num']+'/index.html','w',encoding='utf-8').write(page)

def shell(T,title,inner,extra_css='',head=''):
    return f'''<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>{title}</title>{FONTS}<style>{BASE}
.ph{{padding-block:28px 6px}}.ph .cite{{color:var(--tk);margin:0}}.ph h1{{font-size:42px;margin:4px 0 6px;color:var(--tk-d)}}.ph p{{color:var(--mute);margin:0;max-width:62ch}}
@media (max-width:600px){{.ph h1{{font-size:32px}}}}{extra_css}</style>{head}</head><body>
<header class="top"><div class="wrap"><a class="logo" href="../">מ</a><div class="brand"><b>במעגלי המשנה</b><span>שאלון 5381 · <a href="./">חזרה לדף הלמידה</a></span></div></div></header>
<main class="wrap">{inner}</main>
<footer>האתר אינו אתר רשמי של משרד החינוך.</footer></body></html>'''

def build_practice(T):
    p=R+T['num']+'/'
    if not os.path.exists(p+'practice.json'): return
    inner=f'''<div class="ph"><p class="cite rashi">נושא {T["letter"]}׳ · {T["title"]}</p><h1>משחקים וכרטיסיות</h1><p>חמש דרכים לחזור על החומר. השיא שלכם נשמר בדפדפן הזה בלבד.</p></div>
<div id="practice" data-src="practice.json"></div>'''
    open(p+'practice.html','w',encoding='utf-8').write(shell(T,f'נושא {T["letter"]}׳: משחקים וכרטיסיות',inner,head='<link rel="stylesheet" href="../assets/practice.css"><script src="../assets/practice.js" defer></script>'))

MCSS='''.media{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px;margin:16px 0 40px}
.media iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:10px;background:#000}
.media audio{width:100%}.media p{color:var(--mute);font-size:15px;margin:10px 0 0}'''
def build_media(T):
    p=R+T['num']+'/'
    v=T.get('video')
    if v:
        inner=f'''<div class="ph"><p class="cite rashi">נושא {T["letter"]}׳ · סרטון פתיחה</p><h1>{v["title"]}</h1><p>כ־{v["min"]} דקות. כדאי לצפות לפני הלימוד, ואחר כך לעבור לדף הלמידה.</p></div>
<div class="media"><iframe src="https://drive.google.com/file/d/{v["drive"]}/preview" allow="autoplay; fullscreen" allowfullscreen title="{v["title"]}"></iframe><p>הסרטון נוצר בעזרת בינה מלאכותית מתוך דף הלמידה. אם משהו לא תואם לדף, הדף קובע.</p></div>'''
        open(p+'video.html','w',encoding='utf-8').write(shell(T,f'נושא {T["letter"]}׳: סרטון',inner,MCSS))
    a=T.get('podcast')
    if a and os.path.exists(p+'podcast.mp3'):
        inner=f'''<div class="ph"><p class="cite rashi">נושא {T["letter"]}׳ · פודקאסט חזרה</p><h1>{a["title"]}</h1><p>כ־{a["min"]} דקות. שיחה שעוברת על כל המקורות של הנושא ועל שאלות הבגרות שלהם. טוב לנסיעה או להליכה לפני המבחן.</p></div>
<div class="media"><audio controls preload="metadata" src="podcast.mp3"></audio><p>הפודקאסט נוצר בעזרת בינה מלאכותית מתוך דף הלמידה. אם משהו לא תואם לדף, הדף קובע.</p></div>'''
        open(p+'podcast.html','w',encoding='utf-8').write(shell(T,f'נושא {T["letter"]}׳: פודקאסט',inner,MCSS))

if __name__=='__main__':
    only=sys.argv[1:]
    for T in TOP:
        if only and T['num'] not in only: continue
        if not os.path.exists(R+'data/'+T['num']+'.json'): continue
        build_practice(T); build_media(T); build_study(T)
    build_catalog()
    print('built')
