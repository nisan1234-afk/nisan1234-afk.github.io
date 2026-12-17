/* בוט העזרה של המדריך: שאלה בטקסט או בהקלטה קולית (🎤), אפשר עם צילום מסך, ותשובה עם קישורים לשלבים במדריך.
 * הקלטה: מקליטים בדפדפן, ממירים ל-WAV מונו 16kHz ושולחים. Gemini מתמלל ועונה; מעל ההודעה מופיע "שמעתי: …".
 * 🔊 ליד כל תשובה מקריא אותה בקול (קול עברי של המכשיר, אם יש).
 * השרת: action = ask ב-apps-script/Code.gs (Gemini) אחרי כניסה מאושרת עם גוגל.
 * אורחים (בלי כניסה, או ממתינים לאישור): action = guest_ask, מודל קל ומספר שאלות מוגבל ביום לכל טלפון.
 * השיחה נשמרת ב-sessionStorage (tbBot) עד שסוגרים את הלשונית. */
(function () {
  'use strict';
  var TB = window.TB;
  var btn = document.getElementById('tbAsk');
  if (!TB || !btn || !(window.TB_CONFIG || {}).api) return;
  btn.hidden = false;

  // מצב רמזים (דף התרגילים): window.TB_BOT = { mode: 'hint', exerciseId, guide: './' }
  var MODE = window.TB_BOT || {};
  var HINT = MODE.mode === 'hint';
  var KEY = HINT ? 'tbBotHint:' + MODE.exerciseId : 'tbBot';
  var GUIDE = MODE.guide || '';
  var history = [];
  try { history = JSON.parse(sessionStorage.getItem(KEY) || '[]') || []; } catch (_) {}
  var image = null; // {mime, data, url}
  var API = window.TB_CONFIG.api;
  function device() {
    var d = '';
    try { d = localStorage.getItem('tbDevice') || ''; } catch (_) {}
    if (!/^[a-z0-9]{16,32}$/.test(d)) {
      d = '';
      var a = new Uint8Array(12);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
      a.forEach(function (b) { d += ('0' + b.toString(16)).slice(-2); });
      try { localStorage.setItem('tbDevice', d); } catch (_) {}
    }
    return d;
  }
  function guestAsk(params) {
    var body = { action: 'guest_ask', device: device() };
    for (var k in params) body[k] = params[k];
    return fetch(API, { method: 'POST', body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (!d.ok) throw new Error(d.error || 'שגיאה'); return d.data; });
  }
  var guestLeft = null;
  var busy = false;

  var panel = document.createElement('section');
  panel.className = 'tb-bot';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'שאלה לבוט');
  panel.innerHTML =
    '<header class="tb-bot-head"><b>' + (HINT ? '💡 רמזים לתרגיל' : '💬 העוזר של טרוול בוסטר') + '</b>' +
    '<span><button type="button" class="tb-bot-clear" title="שיחה חדשה">שיחה חדשה</button>' +
    '<button type="button" class="tb-bot-close" aria-label="סגירה">✕</button></span></header>' +
    '<div class="tb-bot-log" aria-live="polite"></div>' +
    '<form class="tb-bot-form" novalidate>' +
    '<div class="tb-bot-preview" hidden><img alt="הצילום שצירפתם"><button type="button" aria-label="הסרת הצילום">✕</button></div>' +
    '<div class="tb-bot-row">' +
    '<label class="tb-bot-cam" title="צילום במצלמה" aria-label="צילום במצלמה">📷<input type="file" accept="image/*" capture="environment" hidden></label>' +
    '<label class="tb-bot-cam" title="תמונה מהגלריה" aria-label="תמונה מהגלריה">🖼️<input type="file" accept="image/*" hidden></label>' +
    '<button type="button" class="tb-bot-cam tb-bot-mic" title="שאלה בקול" aria-label="הקלטת שאלה בקול" hidden>🎤</button>' +
    '<textarea rows="1" maxlength="1500" placeholder="' + (HINT ? 'על מה צריך רמז?' : 'מה לא ברור?') + '"></textarea>' +
    '<button type="submit" class="tb-bot-send" aria-label="שליחה">➤</button></div>' +
    '<div class="tb-bot-rec" hidden><span class="tb-bot-dot"></span><span class="tb-bot-time">0:00</span><span>מדברים, ולוחצים ⏹ כדי לשלוח</span>' +
    '<button type="button" class="tb-bot-rec-cancel">ביטול</button></div>' +
    '<small class="tb-bot-note">הבוט יכול לטעות. כשלא בטוחים, שואלים את המורה.</small>' +
    '<small class="tb-bot-note tb-bot-guest" hidden></small></form>';
  document.body.appendChild(panel);

  var log = panel.querySelector('.tb-bot-log');
  var form = panel.querySelector('form');
  var ta = panel.querySelector('textarea');
  var files = panel.querySelectorAll('input[type=file]');
  var preview = panel.querySelector('.tb-bot-preview');
  var guestNote = panel.querySelector('.tb-bot-guest');
  var micBtn = panel.querySelector('.tb-bot-mic');
  var recBar = panel.querySelector('.tb-bot-rec');

  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-20))); } catch (_) {} }
  function where() {
    var m = /^#u\/([a-z0-9-]+)\/(\d+)$/.exec(location.hash);
    return m ? { unit_id: m[1], step: Number(m[2]) } : {};
  }

  function msgHtml(h, i) {
    if (h.role === 'user') {
      return '<div class="tb-bot-msg me">' + (h.img ? '<span class="tb-bot-imgtag">📷 צילום מסך</span>' : '') +
        (h.voice ? '<span class="tb-bot-imgtag">🎤 שמעתי:</span>' : '') + TB.esc(h.text || '').replace(/\n/g, '<br>') + '</div>';
    }
    var links = (h.links || []).map(function (l) {
      return '<a class="tb-bot-link"' + (HINT ? ' target="_blank" rel="noopener"' : '') + ' href="' + GUIDE + '#u/' + TB.esc(l.unit) + '/' + Number(l.step) + '">📖 ' + TB.esc(l.label) + '</a>';
    }).join('');
    var say = !h.error && hebrewVoice() ? '<button type="button" class="tb-bot-say" data-say="' + i + '" aria-label="הקראת התשובה">🔊</button>' : '';
    return '<div class="tb-bot-msg bot' + (h.error ? ' err' : '') + '">' + say + TB.rich(h.text || '').replace(/\n/g, '<br>') + links + '</div>';
  }
  function render(extra) {
    var g = TB.isGuest();
    var pend = TB.pending ? TB.pending() : '';
    form.hidden = false;
    guestNote.hidden = !g;
    if (g) {
      guestNote.innerHTML = '🔓 מצב אורח: בוט מוגבל' + (guestLeft != null ? ' · נשארו היום ' + guestLeft + ' שאלות' : '') + '. ' +
        (pend ? (pend === 'נדחה' ? '' : 'מחכים לאישור המורה לבוט המלא.') : '<a href="#" data-login>כניסה עם גוגל</a> לבוט המלא.');
      var lg = guestNote.querySelector('[data-login]');
      if (lg) lg.addEventListener('click', function (e) { e.preventDefault(); close(); TB.login(); });
    }
    var html = history.length ? history.map(function (h, i) { return msgHtml(h, i); }).join('') : HINT ?
      '<div class="tb-bot-empty"><p><b>תקועים בתרגיל? אני נותן רמזים, לא תשובות.</b></p>' +
      '<p>כתבו באיזה סעיף אתם ומה לא מסתדר. אפשר לצלם את המסך עם 📷 או לבחור תמונה עם 🖼️.</p><p>צריכים עוד? בקשו "עוד רמז".</p></div>' :
      '<div class="tb-bot-empty"><p><b>אפשר לשאול כל דבר על טרוול בוסטר ובין הרים.</b></p>' +
      '<p>למשל: "איך מאשרים הזמנה עם סימן שאלה?" אפשר גם לשאול בקול עם 🎤.</p><p>תקועים במסך? מצלמים אותו עם 📷, או בוחרים תמונה מהגלריה עם 🖼️, ושואלים "מה עושים עכשיו?"</p></div>';
    log.innerHTML = html + (extra || '');
    log.scrollTop = log.scrollHeight;
  }

  function open() { panel.hidden = false; document.body.classList.add('tb-bot-open'); render(); setTimeout(function () { ta.focus(); }, 50); }
  function close() { panel.hidden = true; document.body.classList.remove('tb-bot-open'); stopRec(false); quiet(); }
  btn.addEventListener('click', open);
  panel.querySelector('.tb-bot-close').addEventListener('click', close);
  panel.querySelector('.tb-bot-clear').addEventListener('click', function () { history = []; save(); clearImage(); render(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(); });
  // קישור לשלב: סוגרים את הבוט ועוברים לשלב
  log.addEventListener('click', function (e) {
    var sb = e.target.closest('.tb-bot-say');
    if (sb) { speak(Number(sb.getAttribute('data-say')), sb); return; }
    if (!HINT && e.target.closest('.tb-bot-link')) close();
  });

  // ===== הקראה בקול (speechSynthesis) =====
  var voiceHe = null, speaking = -1;
  function hebrewVoice() {
    if (!window.speechSynthesis) return null;
    if (!voiceHe) voiceHe = speechSynthesis.getVoices().filter(function (v) { return /^(he|iw)/i.test(v.lang); })[0] || null;
    return voiceHe;
  }
  if (window.speechSynthesis && speechSynthesis.addEventListener) {
    speechSynthesis.addEventListener('voiceschanged', function () { var had = !!voiceHe; if (!had && hebrewVoice() && !panel.hidden) render(); });
  }
  function plain(t) {
    // בלי סימני עיצוב, ובלי לקרוא קישורים
    return String(t || '').replace(/https?:\/\/\S+/g, '').replace(/[*_`#>|]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function quiet() {
    if (window.speechSynthesis) speechSynthesis.cancel();
    speaking = -1;
    panel.querySelectorAll('.tb-bot-say.on').forEach(function (b) { b.classList.remove('on'); b.textContent = '🔊'; });
  }
  function speak(i, b) {
    var was = speaking;
    quiet();
    if (was === i || !history[i]) return;
    var u = new SpeechSynthesisUtterance(plain(history[i].text));
    u.voice = hebrewVoice(); u.lang = (u.voice && u.voice.lang) || 'he-IL'; u.rate = 1;
    u.onend = u.onerror = function () { if (speaking === i) quiet(); };
    speaking = i; b.classList.add('on'); b.textContent = '⏹';
    speechSynthesis.speak(u);
  }

  // גובה תיבת הטקסט גדל עם הכתיבה; Enter שולח (Shift+Enter = שורה חדשה)
  ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; });
  ta.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); }
  });

  // תמונה (מצלמה או גלריה): מקטינים בטלפון לפני השליחה (עד 1600 פיקסלים, JPEG).
  // טוענים דרך כתובת זמנית (objectURL) ולא כ-dataURL, כי צילום מצלמה גדול נכשל בטלפונים.
  function clearImage() { image = null; preview.hidden = true; files.forEach(function (f) { f.value = ''; }); }
  preview.querySelector('button').addEventListener('click', clearImage);
  function drawScaled(src, w, h) {
    var max = TB.isGuest() ? 1200 : 1600, k = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    var url = c.toDataURL('image/jpeg', 0.82);
    image = { mime: 'image/jpeg', data: url.split(',')[1], url: url };
    preview.querySelector('img').src = url;
    preview.hidden = false;
  }
  function failImage() {
    clearImage();
    history.push({ role: 'bot', text: 'לא הצלחתי לפתוח את התמונה. נסו לצלם שוב, או לבחור אותה מהגלריה.', error: true });
    save(); render();
  }
  function loadImage(f) {
    if (window.createImageBitmap) {
      createImageBitmap(f).then(function (bmp) { drawScaled(bmp, bmp.width, bmp.height); if (bmp.close) bmp.close(); })
        .catch(function () { loadViaImg(f); });
    } else loadViaImg(f);
  }
  function loadViaImg(f) {
    var url = URL.createObjectURL(f);
    var img = new Image();
    img.onload = function () { drawScaled(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(url); };
    img.onerror = function () { URL.revokeObjectURL(url); failImage(); };
    img.src = url;
  }
  files.forEach(function (input) {
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      if (f) loadImage(f);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    send(null);
  });

  // שליחה: טקסט, צילום, והקלטה (audio = {mime, data}) אם יש
  function send(audio) {
    if (busy) return;
    var q = ta.value.trim();
    if (!q && !image && !audio) { ta.focus(); return; }
    busy = true;
    quiet();
    var past = history.filter(function (h) { return !h.error; }).slice(-6).map(function (h) { return { role: h.role, text: h.text }; });
    var sentImage = image;
    var mine = { role: 'user', text: audio ? (q || '…') : (q || 'מה עושים עכשיו?'), img: !!sentImage, voice: !!audio };
    history.push(mine);
    ta.value = ''; ta.style.height = 'auto';
    clearImage();
    render('<div class="tb-bot-msg bot wait">' + (audio ? 'מקשיב וחושב…' : 'חושב…') + '</div>');
    var at = where();
    var params = { question: q, image: sentImage ? { mime: sentImage.mime, data: sentImage.data } : null, audio: audio || null, history: past, unit_id: at.unit_id || '', step: at.step || 0, mode: HINT ? 'hint' : '', exercise_id: HINT ? MODE.exerciseId : '' };
    var g = TB.isGuest();
    (g ? guestAsk(params) : TB.api('ask', params).catch(function (err) {
      // מחובר/ת אבל עוד לא אושר/ה: שואלים כאורח
      if (!/ממתין לאישור/.test(err.message)) throw err;
      g = true;
      return guestAsk(params);
    }))
      .then(function (d) {
        if (g && d.left != null) guestLeft = d.left;
        if (audio) mine.text = (d.heard || '(לא זוהה דיבור)') + (q ? '\n' + q : '');
        history.push({ role: 'bot', text: d.answer, links: d.links || [] });
      })
      .catch(function (err) {
        var m = err.message === 'LOGIN' ? 'הכניסה פגה. סוגרים את הבוט, נכנסים שוב, ושואלים שוב.' : err.message;
        if (audio && mine.text === '…') mine.text = '(הקלטה)';
        history.push({ role: 'bot', text: m, error: true });
      })
      .then(function () { busy = false; save(); render(); });
  }

  // ===== הקלטה קולית =====
  // לוחצים 🎤, מדברים, לוחצים ⏹ (או שהזמן נגמר) → נשלח. "ביטול" זורק את ההקלטה.
  var REC_OK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder && (window.AudioContext || window.webkitAudioContext));
  var rec = null; // {mr, stream, chunks, t0, timer, cancel}
  micBtn.hidden = !REC_OK;
  function maxSec() { return TB.isGuest() ? 35 : 60; }
  function pickMime() {
    var list = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
    for (var i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
    return '';
  }
  function recUi(on) {
    recBar.hidden = !on;
    micBtn.classList.toggle('on', on);
    micBtn.textContent = on ? '⏹' : '🎤';
    micBtn.setAttribute('aria-label', on ? 'עצירה ושליחה' : 'הקלטת שאלה בקול');
    ta.disabled = on;
  }
  function botSays(t) { history.push({ role: 'bot', text: t, error: true }); save(); render(); }
  micBtn.addEventListener('click', function () {
    if (busy) return;
    if (rec) { stopRec(true); return; }
    quiet();
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }).then(function (stream) {
      var mime = pickMime();
      var mr;
      try { mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
      catch (_) { mr = new MediaRecorder(stream); }
      rec = { mr: mr, stream: stream, chunks: [], t0: Date.now(), cancel: false };
      var r = rec;
      mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) r.chunks.push(ev.data); };
      mr.onstop = function () {
        r.stream.getTracks().forEach(function (t) { t.stop(); });
        if (r.cancel) return;
        var blob = new Blob(r.chunks, { type: mr.mimeType || mime || 'audio/webm' });
        if ((Date.now() - r.t0) < 700 || blob.size < 1500) { botSays('ההקלטה קצרה מדי. לוחצים 🎤, מדברים, ואז לוחצים ⏹.'); return; }
        toWav(blob).then(function (a) { send(a); }).catch(function () {
          // אם ההמרה נכשלה: שולחים את ההקלטה כמו שהיא
          blobB64(blob).then(function (d) { send({ mime: blob.type, data: d }); });
        });
      };
      mr.start(1000);
      recUi(true);
      r.timer = setInterval(function () {
        var s = Math.floor((Date.now() - r.t0) / 1000), left = maxSec() - s;
        recBar.querySelector('.tb-bot-time').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) + (left <= 10 ? ' · עוד ' + left : '');
        if (left <= 0) stopRec(true);
      }, 250);
    }).catch(function (err) {
      botSays(err && err.name === 'NotAllowedError' ?
        'אין הרשאה למיקרופון. מאשרים מיקרופון לאתר בהגדרות הדפדפן (המנעול ליד הכתובת), או כותבים את השאלה.' :
        'לא הצלחתי להפעיל את המיקרופון. כתבו את השאלה.');
    });
  });
  recBar.querySelector('.tb-bot-rec-cancel').addEventListener('click', function () { stopRec(false); });
  function stopRec(sendIt) {
    if (!rec) return;
    var r = rec; rec = null;
    clearInterval(r.timer);
    r.cancel = !sendIt;
    recBar.querySelector('.tb-bot-time').textContent = '0:00';
    recUi(false);
    try { if (r.mr.state !== 'inactive') r.mr.stop(); else r.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (_) {}
  }
  function blobB64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(',')[1] || ''); };
      fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
  }
  // מפענחים את ההקלטה ומקודדים WAV מונו 16kHz (Gemini תומך בו בכל דפדפן)
  function toWav(blob) {
    return blob.arrayBuffer().then(function (buf) {
      var AC = window.AudioContext || window.webkitAudioContext;
      var ac = new AC();
      return new Promise(function (res, rej) { ac.decodeAudioData(buf, res, rej); }).then(function (ab) {
        try { ac.close(); } catch (_) {}
        var rate = 16000, n = Math.floor(ab.duration * rate);
        var mono = new Float32Array(ab.length);
        for (var c = 0; c < ab.numberOfChannels; c++) {
          var ch = ab.getChannelData(c);
          for (var i = 0; i < ab.length; i++) mono[i] += ch[i] / ab.numberOfChannels;
        }
        var out = new DataView(new ArrayBuffer(44 + n * 2)), k = ab.sampleRate / rate;
        function str(o, s) { for (var j = 0; j < s.length; j++) out.setUint8(o + j, s.charCodeAt(j)); }
        str(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
        out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
        out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
        str(36, 'data'); out.setUint32(40, n * 2, true);
        for (var x = 0; x < n; x++) {
          // ממוצע של הדגימות בטווח (מונע רעש כשמורידים קצב)
          var a = Math.floor(x * k), b = Math.max(a + 1, Math.floor((x + 1) * k)), sum = 0;
          for (var y = a; y < b && y < mono.length; y++) sum += mono[y];
          var v = Math.max(-1, Math.min(1, sum / (b - a)));
          out.setInt16(44 + x * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
        }
        return blobB64(new Blob([out.buffer], { type: 'audio/wav' })).then(function (d) { return { mime: 'audio/wav', data: d }; });
      });
    });
  }
})();
