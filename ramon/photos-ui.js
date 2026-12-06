/* ממשק תמונות משותף לדף הראשי ולדפי המפה החיה.
   TripPhotoUI.mount({map, getDay, onlyDay, button, strip, colors}) */
window.TripPhotoUI = (() => {
  const P = window.TripPhotos;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const DAYNAME = { day1: 'שלישי 8.12', day2: 'רביעי 9.12', day3: 'חמישי 10.12' };
  const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('he-IL', { weekday: 'short', hour: '2-digit', minute: '2-digit' }); };

  const css = `
  .ph-btn{font:600 15px Heebo,sans-serif;border:0;border-radius:14px;padding:10px 14px;min-height:44px;background:#2b2118;color:#fff;box-shadow:0 4px 14px #0003;cursor:pointer}
  .ph-dlg{border:0;border-radius:18px;padding:18px;max-width:min(92vw,380px);width:100%;background:#fffaf1;color:#2b2118;font:16px/1.5 Heebo,system-ui,sans-serif;box-shadow:0 20px 50px #0006}
  .ph-dlg::backdrop{background:#2b211899}
  .ph-dlg h2{margin:0 0 10px;font-size:20px}
  .ph-dlg input[type=text]{width:100%;font:16px Heebo,sans-serif;padding:10px 12px;border:2px solid #e3d4bb;border-radius:12px;min-height:44px;background:#fff}
  .ph-row{display:flex;gap:8px;margin-top:12px}
  .ph-row button{flex:1;font:600 16px Heebo,sans-serif;border:0;border-radius:12px;padding:12px;min-height:52px;cursor:pointer;background:#c2410c;color:#fff}
  .ph-row button.sec{background:#fff;color:#2b2118;border:2px solid #e3d4bb}
  .ph-small{font-size:13px;color:#6b5a48;margin-top:8px}
  .ph-toast{position:fixed;z-index:3000;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom));background:#2b2118;color:#fff;padding:10px 16px;border-radius:12px;font:15px Heebo,sans-serif;box-shadow:0 6px 20px #0005;display:none;max-width:90vw}
  .ph-toast.show{display:block}
  .ph-pin{width:38px;height:38px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px #0007;background:#ddd center/cover no-repeat}
  .ph-strip{display:flex;gap:8px;overflow-x:auto;padding:6px 2px 10px}
  .ph-strip button{flex:none;width:84px;height:84px;border-radius:12px;border:0;padding:0;background:#e9dcc4 center/cover no-repeat;cursor:pointer}
  .ph-strip .empty{font-size:14px;color:#6b5a48;padding:6px 2px}
  .ph-lb{position:fixed;inset:0;z-index:4000;background:#000e;display:none;flex-direction:column;align-items:center;justify-content:center;padding:12px;color:#fff;font:15px Heebo,sans-serif}
  .ph-lb.show{display:flex}
  .ph-lb img{max-width:100%;max-height:78vh;border-radius:10px;object-fit:contain}
  .ph-lb iframe{width:min(96vw,900px);height:min(70vh,520px);border:0;border-radius:10px;background:#000}
  .ph-strip button.vid,.ph-pin.vid{position:relative}
  .ph-strip button.vid::after,.ph-pin.vid::after{content:'▶';position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:26px;text-shadow:0 1px 6px #000a;background:#0003;border-radius:inherit}
  .ph-pin.vid::after{font-size:14px}
  .ph-lb .cap{margin-top:10px;text-align:center}
  .ph-lb .x{position:absolute;top:max(10px,env(safe-area-inset-top));left:12px;font-size:28px;background:none;border:0;color:#fff;min-width:44px;min-height:44px;cursor:pointer}
  .ph-lb .nav{position:absolute;top:50%;font-size:34px;background:#0006;border:0;color:#fff;width:48px;height:64px;border-radius:12px;cursor:pointer}
  .ph-lb .prev{right:8px}.ph-lb .next{left:8px}
  .ph-lb .del{margin-top:10px;font:600 15px Heebo,sans-serif;border:2px solid #fff6;background:none;color:#fff;border-radius:12px;padding:8px 16px;min-height:44px;cursor:pointer}
  .ph-lb .del.sure{background:#b91c1c;border-color:#b91c1c}`;
  let shared = null;
  function base() {
    if (shared) return shared;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const ex = document.createElement('script'); ex.src = 'https://cdn.jsdelivr.net/npm/exifr@7/dist/lite.umd.js'; ex.async = true; document.head.appendChild(ex);
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <dialog class="ph-dlg" id="phDlg" aria-labelledby="phT">
        <h2 id="phT">תמונה מהטיול</h2>
        <div id="phName"><label for="phNameIn">איך קוראים לך? (פעם אחת)</label><input type="text" id="phNameIn" autocomplete="name" maxlength="40"></div>
        <div class="ph-row"><button id="phCam">📷 לצלם תמונה</button><button id="phVid">🎥 לצלם וידאו</button></div>
        <div class="ph-row"><button class="sec" id="phGal">🖼️ מהגלריה (תמונות וסרטונים)</button></div>
        <div class="ph-small">התמונות והסרטונים נשמרים בתיקייה משותפת לכל המשתתפים, עם המקום שבו צולמו. סרטון ארוך עולה לאט בלי קליטה טובה, אפשר להעלות בערב בחאן.</div>
        <div class="ph-row"><button class="sec" id="phClose">סגירה</button></div>
      </dialog>
      <input type="file" id="phCamIn" accept="image/*" capture="environment" hidden>
      <input type="file" id="phVidIn" accept="video/*" capture="environment" hidden>
      <input type="file" id="phGalIn" accept="image/*,video/*" multiple hidden>
      <div class="ph-toast" id="phToast" role="status"></div>
      <div class="ph-lb" id="phLb" role="dialog" aria-modal="true" aria-label="תמונה"><button class="x" id="phX" aria-label="סגירה">✕</button><button class="nav prev" id="phPrev" aria-label="הקודמת">›</button><img id="phImg" alt=""><iframe id="phVidF" hidden allow="autoplay; fullscreen" allowfullscreen title="סרטון"></iframe><button class="nav next" id="phNext" aria-label="הבאה">‹</button><div class="cap" id="phCap"></div><button class="del" id="phDel" hidden>🗑 למחוק את התמונה</button></div>`;
    document.body.appendChild(wrap);
    const $ = id => document.getElementById(id);
    const toast = (t, ms) => { const e = $('phToast'); e.textContent = t; e.classList.toggle('show', !!t); clearTimeout(e._t); if (ms) e._t = setTimeout(() => e.classList.remove('show'), ms); };
    let lbList = [], lbI = 0;
    const delBtn = () => $('phDel');
    const lbShow = i => { lbI = (i + lbList.length) % lbList.length; const p = lbList[lbI];
      delBtn().hidden = !p.mine; delBtn().classList.remove('sure'); delBtn().textContent = '🗑 למחוק את התמונה'; const v = p.kind === 'video'; $('phImg').hidden = v; $('phVidF').hidden = !v; $('phVidF').src = v ? `https://drive.google.com/file/d/${encodeURIComponent(p.fileId)}/preview` : 'about:blank'; if (!v) $('phImg').src = P.thumb(p.fileId, 1600); $('phImg').alt = `תמונה של ${p.userName}`; $('phCap').textContent = `${p.userName} · ${DAYNAME[p.day] || ''} · ${when(p.takenAt)}`; };
    const openLb = (list, i) => { lbList = list; lbShow(i); $('phLb').classList.add('show'); $('phX').focus(); };
    const closeLb = () => { $('phLb').classList.remove('show'); $('phImg').src = ''; $('phVidF').src = 'about:blank'; };
    $('phX').onclick = closeLb; $('phPrev').onclick = () => lbShow(lbI - 1); $('phNext').onclick = () => lbShow(lbI + 1);
    $('phLb').addEventListener('click', e => { if (e.target.id === 'phLb') closeLb(); });
    $('phDel').onclick = async () => {
      const b = delBtn(), p = lbList[lbI];
      if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'בטוח? לחיצה נוספת מוחקת'; return; }
      b.disabled = true; b.textContent = 'מוחק…';
      try { await P.remove(p.id); closeLb(); toast('התמונה נמחקה', 3000); refresh(); }
      catch (e) { toast('לא הצלחתי למחוק. נסו שוב.', 3000); }
      finally { b.disabled = false; }
    };
    document.addEventListener('keydown', e => { if (!$('phLb').classList.contains('show')) return; if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') lbShow(lbI + 1); if (e.key === 'ArrowRight') lbShow(lbI - 1); });
    shared = { $, toast, openLb, subs: [], photos: [] };
    return shared;
  }

  async function refresh() {
    const s = base();
    try { s.photos = await P.list(); } catch (e) { return; }
    s.subs.forEach(f => f(s.photos));
  }

  function mount(o) {
    const s = base(), $ = s.$;
    const colors = o.colors || { day1: '#c2410c', day2: '#6d28d9', day3: '#0f766e' };
    let layer = o.map ? L.layerGroup().addTo(o.map) : null;

    function render(all) {
      const list = o.onlyDay ? all.filter(p => p.day === o.onlyDay) : all;
      const sorted = [...list].sort((a, b) => String(a.takenAt).localeCompare(String(b.takenAt)));
      if (layer) {
        layer.clearLayers();
        sorted.forEach((p, i) => {
          if (p.lat === '' || p.lon === '' || p.lat == null) return;
          L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', html: `<div class="ph-pin${p.kind === 'video' ? ' vid' : ''}" style="border-color:${colors[p.day] || '#fff'};background-image:url('${P.thumb(p.fileId, 120)}')"></div>`, iconSize: [38, 38], iconAnchor: [19, 19] }), zIndexOffset: 500 })
            .addTo(layer).bindTooltip(`${esc(p.userName)} · ${when(p.takenAt)}`).on('click', () => s.openLb(sorted, i));
        });
      }
      if (o.strip) {
        const n = sorted.length;
        if (o.count) o.count.textContent = n ? `(${n})` : '';
        o.strip.innerHTML = n ? [...sorted].reverse().map((p, k) => `<button data-i="${n - 1 - k}" class="${p.kind === 'video' ? 'vid' : ''}" aria-label="תמונה של ${esc(p.userName)}" style="background-image:url('${P.thumb(p.fileId, 240)}')"></button>`).join('')
          : '<div class="empty">עוד אין תמונות. אפשר להיות הראשונים 📷</div>';
        o.strip.onclick = e => { const b = e.target.closest('button[data-i]'); if (b) s.openLb(sorted, +b.dataset.i); };
      }
    }
    s.subs.push(render);

    async function send(files, fresh) {
      const day = o.getDay();
      let ok = 0, bad = 0, why = '';
      for (let i = 0; i < files.length; i++) {
        const f = files[i], isV = /^video\//.test(f.type) || /\.(mp4|mov|3gp|webm|mkv)$/i.test(f.name);
        const lbl = (isV ? 'סרטון' : 'תמונה') + (files.length > 1 ? ` ${i + 1} מתוך ${files.length}` : '');
        s.toast(`מעלה ${lbl}…`);
        try {
          if (isV) await P.uploadVideo(f, { day, fresh, onProgress: x => s.toast(`מעלה ${lbl}… ${Math.round(x * 100)}% (${Math.round(f.size / 1048576)}MB)`) });
          else await P.upload(f, { day, fresh });
          ok++; } catch (e) { bad++; why = (e && e.message) || String(e); console.error('upload', e); }
      }
      s.toast(bad ? `הועלו ${ok}, ${bad} לא הצליחו. ${why === 'Failed to fetch' ? 'אין חיבור. נסו שוב כשיש קליטה.' : 'סיבה: ' + why}` : (ok > 1 ? `הועלו ${ok} קבצים ✓` : 'הועלה ✓'), 4000);
      refresh();
    }

    function open() {
      const u = P.user();
      $('phName').hidden = !!u;
      $('phNameIn').value = u ? u.name : '';
      $('phDlg').showModal();
      if (!u) $('phNameIn').focus();
    }
    function needName() {
      if (P.user()) return true;
      const n = $('phNameIn').value.trim();
      if (!n) { $('phNameIn').focus(); s.toast('כתבו שם, כדי שיידעו מי צילם', 2500); return false; }
      P.setUser(n); return true;
    }
    if (!s.wired) {
      s.wired = true;
      $('phCam').onclick = () => { if (!needName()) return; $('phDlg').close(); $('phCamIn').value = ''; $('phCamIn').click(); };
      $('phVid').onclick = () => { if (!needName()) return; $('phDlg').close(); $('phVidIn').value = ''; $('phVidIn').click(); };
      $('phVidIn').onchange = e => { const f = [...e.target.files]; if (f.length) s.active(f, true); };
      $('phGal').onclick = () => { if (!needName()) return; $('phDlg').close(); $('phGalIn').value = ''; $('phGalIn').click(); };
      $('phClose').onclick = () => $('phDlg').close();
      $('phCamIn').onchange = e => { const f = [...e.target.files]; if (f.length) s.active(f, true); };
      $('phGalIn').onchange = e => { const f = [...e.target.files]; if (f.length) s.active(f, false); };
    }

    P.ready().then(ok => {
      if (!ok) { if (o.button) o.button.hidden = true; if (o.strip) o.strip.innerHTML = '<div class="empty">התמונות יופעלו בקרוב.</div>'; return; }
      if (o.button) o.button.onclick = () => { s.active = send; open(); };
      s.active = send;
      if (!s.started) { s.started = true; refresh(); setInterval(refresh, 60000); }
      else render(s.photos);
    });
    return { refresh };
  }

  return { mount, refresh };
})();
