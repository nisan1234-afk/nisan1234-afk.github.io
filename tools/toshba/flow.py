import re
src=open('site.py',encoding='utf-8').read()
ns={}
exec(src.split('# ---------- catalog ----------')[0],ns)
FONTS,BASE=ns['FONTS'],ns['BASE']
R='/home/claude/nisan1234-afk.github.io/toshba/01/'
page=f'''<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>תרשים זרימה: מי חייב ומי פטור · קידושין א׳ ז׳</title>{FONTS}<style>{BASE}
.ph{{padding-block:30px 10px}}.ph .cite{{color:var(--tk);margin:0}}.ph h1{{font-size:42px;margin:4px 0 8px;color:var(--tk-d)}}.ph p{{color:var(--mute);margin:0;max-width:64ch}}
.tree{{margin:24px 0 40px}}
.node{{background:var(--card);border:2px solid var(--ink);border-radius:12px;padding:12px 18px;text-align:center;font-weight:700;font-size:19px;max-width:520px;margin:0 auto}}
.node.q{{border-color:var(--tk);color:var(--tk-d)}}
.node small{{display:block;font-weight:400;font-size:14px;color:var(--mute)}}
.down{{width:2px;height:24px;background:var(--ink);margin:0 auto}}
.split{{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:16px;position:relative;padding-top:24px}}
.split:before{{content:"";position:absolute;top:0;right:calc(50%/var(--n));left:calc(50%/var(--n));height:2px;background:var(--ink)}}
.br{{position:relative;display:flex;flex-direction:column;align-items:stretch}}
.br:before{{content:"";position:absolute;top:-24px;right:50%;width:2px;height:24px;background:var(--ink)}}
.lab{{align-self:center;font-size:14px;font-weight:700;background:var(--ink);color:#fff;border-radius:999px;padding:2px 12px;margin-bottom:8px}}
.res{{border-radius:12px;padding:12px 16px;font-size:16px}}
.res b{{font-size:19px;display:block;margin-bottom:4px;font-family:"Frank Ruhl Libre",serif}}
.yes{{background:#E3EEE1;border:2px solid #2E5B32}}.no{{background:#F6E3E3;border:2px solid #9B2C45}}
.exc{{margin-top:10px;border:2px dashed var(--gold);background:#FFFDF6;border-radius:12px;padding:10px 14px;font-size:15px}}
.exc b{{color:var(--gold)}}
.tag{{display:inline-block;margin:3px 2px;padding:2px 9px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:14px}}
.rule{{background:var(--tk-d);color:#EEF2F7;border-radius:14px;padding:16px 22px;margin:28px 0}}
.rule b{{color:#fff}}
h2{{font-size:28px;margin:44px 0 6px}}
@media (max-width:760px){{.split{{grid-template-columns:1fr}}.split:before,.br:before{{display:none}}.ph h1{{font-size:32px}}}}
@media print{{header.top{{display:none}}body{{background:#fff}}}}
</style></head><body>
<header class="top"><div class="wrap"><a class="logo" href="../">מ</a><div class="brand"><b>במעגלי המשנה</b><span>שאלון 5381 · <a href="./">חזרה לדף הלמידה</a></span></div></div></header>
<main class="wrap">
<div class="ph"><p class="cite rashi">משנה קידושין א׳ ז׳ · נושא א׳</p><h1>מי חייב ומי פטור?</h1><p>שני תרשימים: הראשון לכל מצווה שבין אדם למקום, השני למצוות שבין הורים לילדים. בבגרות מבקשים בדרך כלל לסווג מצווה ולהסביר את הסיווג, ולכן כדאי ללכת בתרשים שלב אחרי שלב.</p></div>

<h2>תרשים 1: נשים במצוות</h2>
<div class="tree">
 <div class="node q">איזה סוג מצווה זו?</div>
 <div class="split" style="--n:2">
  <div class="br"><span class="lab">מצוות עשה</span>
   <div class="node q">האם הזמן גרמה?<small>חובתה רק בזמן מסוים</small></div>
   <div class="split" style="--n:2">
    <div class="br"><span class="lab">כן</span><div class="res no"><b>נשים פטורות</b>סוכה, לולב, שופר, ציצית, תפילין</div>
     <div class="exc"><b>יוצאים מן הכלל, נשים חייבות:</b><br><span class="tag">מצה בליל פסח</span><span class="tag">שמחה במועדים</span><span class="tag">הקהל</span><span class="tag">תפילה</span><span class="tag">מקרא מגילה</span><span class="tag">נר חנוכה</span><span class="tag">נר שבת</span><span class="tag">קידוש היום</span></div></div>
    <div class="br"><span class="lab">לא</span><div class="res yes"><b>נשים חייבות</b>מזוזה, מעקה, צדקה</div>
     <div class="exc"><b>יוצאים מן הכלל, נשים פטורות:</b><br><span class="tag">תלמוד תורה</span><span class="tag">פרייה ורבייה</span><span class="tag">פדיון הבן</span></div></div>
   </div>
  </div>
  <div class="br"><span class="lab">מצוות לא תעשה</span>
   <div class="res yes"><b>כולם חייבים</b>גם כשהזמן גרמה, כמו חמץ בפסח ומלאכה בשבת</div>
   <div class="exc"><b>שלושה חריגים, נשים פטורות:</b><br><span class="tag">בל תשחית: פאות הזקן</span><span class="tag">בל תקיף: פאות הראש</span><span class="tag">בל תיטמא: כוהן למת</span></div>
  </div>
 </div>
</div>
<div class="rule"><b>הרמב״ם: „כל” פירושו רוב.</b> הכלל נכון לרוב המצוות, אבל לא לכולן. מה שקובע בסוף הוא המסורת, ולכן יש יוצאים מן הכלל לשני הכיוונים.</div>

<h2>תרשים 2: הורים וילדים</h2>
<div class="tree">
 <div class="node q">מי חייב כלפי מי?</div>
 <div class="split" style="--n:2">
  <div class="br"><span class="lab">מצוות הבן על האב</span>
   <div class="res no"><b>האב חייב, האם פטורה</b>מה שההורה חייב לעשות לבנו. לפי הרמב״ם: למולו, לפדותו, ללמדו תורה, להשיאו אישה, ללמדו אומנות, להשיטו בנהר.</div></div>
  <div class="br"><span class="lab">מצוות האב על הבן</span>
   <div class="res yes"><b>בנים ובנות חייבים</b>מה שהילדים חייבים להוריהם. שני יסודות:</div>
   <div class="exc"><b>מורא:</b> לא לעמוד ולא לשבת במקומו, לא לסתור את דבריו ולא להכריע בהם.<br><b>כבוד:</b> להאכיל, להשקות, להלביש, לכסות, להכניס ולהוציא.</div></div>
 </div>
</div>
</main>
<footer>האתר אינו אתר רשמי של משרד החינוך.</footer></body></html>'''
open(R+'flow.html','w',encoding='utf-8').write(page)
print('ok')
