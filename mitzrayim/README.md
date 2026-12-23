# המסע ממצרים: משחק חזרה לילדים

- `index.html` משחק הילדה · `aba.html` דף ההורה · `config.js` כתובת השרת, חבילה וסרטונים
- `packs/<id>.json` כל התוכן: שאלות, משוב, תחנות, משחקונים, ניקוד ופרסים. **חומר חדש = חבילה חדשה.**
- `game.js` מנוע · `mini.js` משחקונים (`river`, `maze`, `pop`, `memory`) · `check.js` בודק תשובות מדוברות, בלי שרת
- `server/Code.gs` שרת Apps Script (Script Properties בלבד, בלי הרשאות)
- `tests/` בדיקות: `node tests/check.test.js`, `node tests/mock-server.js` + `python3 tests/play.py`

## שדות של שאלה
`t`: open / tf / who / order · `q` שאלה · `a` תשובה מלאה · `ok` + `no[]` בחירה · `nof[]` תגובה לכל מסיח · `need[[...]]` מושגים נדרשים (אותיות סופיות כתובות רגיל: מ נ צ פ כ) · `bad[]` פוסל · `trap[[מילים],תגובה]` · `hint[]` לכל מושג · `h2` רמז חזק · `got[]` מה נכון בתשובה חלקית · `why` הסבר

אין כאן שמות, טלפונים או מפתחות. הם נשמרים בשרת.
