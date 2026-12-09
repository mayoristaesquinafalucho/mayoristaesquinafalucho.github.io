// Hoja de ofertas semanal: muestra los productos con "SI" en la columna "semanal" de la planilla.
(() => {
  const CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vToC-r3Lqc13RFxeMYNEcmiExgNXzlzSp0PfbhgnjFuKScG7sxdV-r0fEjRV4l04Yhpy_uzD4bjV3K8/pub?gid=120510501&single=true&output=csv';
  const MAX = 120;
  const parseCSV = text => {
    const rows = []; let row = [], cell = '', q = false;
    text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(v => v.trim()));
  };
  const num = v => {
    v = String(v || '').replace(/[$\s]/g, '');
    if (!v) return null;
    if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); else v = v.replace(/[.,]/g, '');
    const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null;
  };
  const yes = v => /^(si|sí|s|x|true|1)$/i.test(String(v || '').trim());
  const no = v => /^(no|n|false|0)$/i.test(String(v || '').trim());
  const imgUrl = v => {
    v = String(v || '').trim();
    const m = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
    return m ? 'https://lh3.googleusercontent.com/d/' + m[1] : v;
  };
  const money = n => '$' + Math.round(n).toLocaleString('es-AR');
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Vigencia: semana actual de lunes a sábado (sábado o domingo muestra la próxima).
  const d = new Date(); let wd = d.getDay(); const mon = new Date(d);
  mon.setDate(d.getDate() + (wd === 0 ? 1 : wd === 6 ? 2 : 1 - wd));
  const sat = new Date(mon); sat.setDate(mon.getDate() + 5);
  const dm = x => x.getDate() + '/' + (x.getMonth() + 1);
  document.getElementById('vig').textContent = 'Válido del ' + dm(mon) + ' al ' + dm(sat);

  document.getElementById('pdf').onclick = () => { try { gtag('event', 'descargar_ofertas_pdf'); } catch (e) {} window.print(); };

  const grid = document.getElementById('grid');
  const byId = new Map((window.PRODUCTS || []).map(p => [String(p.id), p]));
  fetch(CSV, { cache: 'no-store' }).then(r => r.text()).then(text => {
    const rows = parseCSV(text), head = rows[0].map(h => h.trim().toLowerCase());
    const col = n => head.indexOf(n);
    if (col('semanal') < 0) { grid.innerHTML = '<div class="msg">Falta la columna <b>semanal</b> en la planilla.</div>'; return; }
    const items = [];
    for (const r of rows.slice(1)) {
      const get = n => (col(n) >= 0 ? (r[col(n)] || '').trim() : '');
      if (!yes(get('semanal')) || no(get('activo'))) continue;
      const base = byId.get(get('id')) || {};
      const name = get('nombre') || base.name; if (!name) continue;
      const unit = num(get('precio_unidad')) || base.price, box = num(get('precio_caja')), qty = num(get('unidades_caja'));
      if (!unit && !box) continue;
      items.push({ name, cat: get('categoria') || base.cat || '', img: imgUrl(get('imagen')) || base.img || '', unit, qty, boxUnit: box && qty ? box / qty : null });
      if (items.length >= MAX) break;
    }
    const orden = ['Bebidas', 'Alimentos', 'Almacén', 'Limpieza'];
    const rank = c => { const i = orden.findIndex(o => c.toLowerCase().startsWith(o.toLowerCase())); return i < 0 ? 9 : i; };
    items.sort((a, b) => rank(a.cat) - rank(b.cat));
    if (!items.length) { grid.innerHTML = '<div class="msg">Todavía no hay ofertas marcadas. Poné <b>SI</b> en la columna <b>semanal</b> de la planilla.</div>'; return; }
    grid.innerHTML = items.map(p => {
      const save = p.boxUnit && p.unit && p.boxUnit < p.unit ? Math.round((1 - p.boxUnit / p.unit) * 100) : 0;
      return `<div class="card">${save ? `<span class="save">-${save}% x caja</span>` : ''}<div class="pic">${p.img ? `<img src="${esc(p.img)}" alt="" loading="eager">` : '<div class="ph">🛒</div>'}</div>
<div class="cat">${esc(p.cat.split('>')[0].trim())}</div><h3>${esc(p.name)}</h3>
${p.unit ? `<div class="row"><span>Unidad</span><b>${money(p.unit)}</b></div>` : ''}
${p.boxUnit ? `<div class="row box"><span>Caja x${p.qty} <small>(c/u)</small></span><b>${money(p.boxUnit)}</b></div>` : ''}</div>`;
    }).join('');
  }).catch(() => { grid.innerHTML = '<div class="msg">No se pudieron cargar las ofertas. Probá recargar la página.</div>'; });
})();
