// Si el sistema de pedidos no responde, el pedido igual sigue por WhatsApp (no se traba la compra).
(function () {
  const ORDERS = 'pedidos-falucho-receptor';
  const ofetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf(ORDERS) < 0 || url.indexOf('/api/orders') < 0) return ofetch(input, init);
    const ok = () => new Response(JSON.stringify({ ok: true, offline: true }), { status: 200, headers: { 'content-type': 'application/json' } });
    const timeout = new Promise(res => setTimeout(() => res(ok()), 5000));
    const real = ofetch(input, init).then(r => (r.ok ? r : ok())).catch(() => ok());
    return Promise.race([real, timeout]);
  };
})();
// Lee los precios de la planilla de Google y después arranca el catálogo.
// Para cambiar un precio: editá la planilla. No hace falta tocar este archivo.
(() => {
  const SHEET_CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vToC-r3Lqc13RFxeMYNEcmiExgNXzlzSp0PfbhgnjFuKScG7sxdV-r0fEjRV4l04Yhpy_uzD4bjV3K8/pub?gid=120510501&single=true&output=csv';
  const APP = 'app-20261113d.js?v=16';
  // Pestaña "Combos" de la misma planilla (si no existe o falla, quedan los combos de siempre).
  const COMBOS_GID = '588497962';
  const COMBOS_CSV = COMBOS_GID ? SHEET_CSV.replace('gid=120510501', 'gid=' + COMBOS_GID) : '';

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
  // Acepta 7499, 7.499, $7.499, 7499,50
  const num = v => {
    v = String(v || '').replace(/[$\s]/g, '');
    if (!v) return null;
    if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); else v = v.replace(/[.,]/g, '');
    const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null;
  };
  const yes = v => /^(si|sí|s|x|true|1)$/i.test(String(v || '').trim());
  const no = v => /^(no|n|false|0)$/i.test(String(v || '').trim());

  const apply = rows => {
    const head = rows[0].map(h => h.trim().toLowerCase());
    const col = name => head.indexOf(name);
    const products = window.PRODUCTS || [];
    const byId = new Map(products.map(p => [String(p.id), p]));
    const hidden = new Set();
    for (const r of rows.slice(1)) {
      const get = name => (col(name) >= 0 ? (r[col(name)] || '').trim() : '');
      const id = get('id'), name = get('nombre');
      if (!id && !name) continue;
      let p = byId.get(id);
      if (!p) { // producto nuevo cargado en la planilla
        p = { id: id || 'n' + products.length, slug: (name || id).toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, price: null, regularPrice: null, cat: get('categoria') || 'Alimentos', categories: [get('categoria') || 'Alimentos'], brand: get('marca'), sku: '', img: imgUrl(get('imagen')), featuredOffer: false };
        products.push(p); byId.set(String(p.id), p);
      }
      if (name) p.name = name;
      if (get('categoria')) p.cat = get('categoria');
      if (get('marca')) p.brand = get('marca');
      if (get('imagen')) p.img = imgUrl(get('imagen'));
      const unit = num(get('precio_unidad')), box = num(get('precio_caja')), qty = num(get('unidades_caja'));
      if (unit) p.price = unit;
      if (qty) p.boxQuantity = qty;
      if (box) { p.boxPrice = box; if (p.boxQuantity) p.boxUnitPrice = Math.round(box / p.boxQuantity); }
      else if (col('precio_caja') >= 0) { delete p.boxPrice; delete p.boxUnitPrice; }
      if (col('oferta') >= 0) p.featuredOffer = yes(get('oferta'));
      if (col('mas_vendido') >= 0) p.bestSeller = yes(get('mas_vendido'));
      if (col('fiestas') >= 0) p.fiestas = yes(get('fiestas'));
      if (col('semanal') >= 0) p.semanal = yes(get('semanal'));
      if (col('seccion') >= 0) p.seccion = get('seccion');
      if (col('sin_stock') >= 0) p.outOfStock = yes(get('sin_stock'));
      if (col('cajas_desde') >= 0) { p.tierQty = num(get('cajas_desde')); p.tierBox = num(get('precio_caja_desde')); }
      if (col('incluye') >= 0) { const inc = get('incluye'); p.incluye = inc ? inc.split(/\s*[;\n]\s*/).filter(Boolean) : []; }
      if (no(get('activo'))) hidden.add(p);
    }
    window.PRODUCTS = products.filter(p => !hidden.has(p) && (p.price || p.boxPrice));
  };

  // Link de Google Drive -> imagen que se puede mostrar en la página.
  const imgUrl = v => {
    v = String(v || '').trim();
    const m = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
    return m ? 'https://lh3.googleusercontent.com/d/' + m[1] : v;
  };
  const slug = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const applyCombos = rows => {
    if (!rows || rows.length < 2) return;
    const head = rows[0].map(h => h.trim().toLowerCase());
    const at = re => head.findIndex(h => re.test(h));
    const ci = { activo: at(/^activo/), nombre: at(/^nombre/), precio: at(/^precio/), incluye: at(/^incluye/), foto: at(/^foto/), ig: at(/^instagram/), mano: at(/^a mano/), calc: at(/^calculado/) };
    if (ci.nombre < 0 || ci.precio < 0) return;
    const combos = [];
    rows.slice(1).forEach((r, i) => {
      const g = k => (ci[k] >= 0 ? (r[ci[k]] || '').trim() : '');
      const pares = [];
      head.forEach((h, k) => { const m = h.match(/^producto\s*(\d+)/); if (!m) return; const prod = (r[k] || '').trim(); if (!prod) return; const qi = head.indexOf('cant ' + m[1]); const q = qi >= 0 ? (r[qi] || '').trim() : ''; pares.push((q ? q + ' ' : '') + prod); });
      const name = g('nombre'), price = num(g('precio')) || num(g('mano')) || num(g('calc'));
      if (!name || !price || no(g('activo'))) return;
      combos.push({ id: 'cmb-' + slug(name), slug: 'combo-' + slug(name), name, price, regularPrice: null, cat: 'Combos', categories: ['Combos'], brand: 'Falucho', sku: 'COMBO', description: '', img: imgUrl(g('foto')) || 'assets/banner-combos.png', packLabel: 'COMBO', comboItems: (pares.length ? pares : g('incluye').split(/\s*[;\n]\s*/).filter(x => x && x !== '#REF!')), instagram: g('ig'), fromSheet: true, order: i });
    });
    if (!combos.length) return;
    window.PRODUCTS = (window.PRODUCTS || []).filter(p => p.cat !== 'Combos').concat(combos);
    window.__sheetCombos = true;
  };

  // Las fichas de portada entran antes de aplicar los precios y las bajas de Gestión.
  const addFeaturedProducts = () => {
    const products = window.PRODUCTS || (window.PRODUCTS = []);
    if(!products.some(p=>p.slug==='fideos-mostachol-sol-pampeano-x500gr'))products.push({id:'destacado-mostachol',slug:'fideos-mostachol-sol-pampeano-x500gr',name:'Fideos Mostachol "Sol Pampeano" x500gr',price:960,regularPrice:null,cat:'Alimentos',categories:['Alimentos > Otros'],brand:'Sol Pampeano',sku:'OTR',description:'',img:'https://acdn-us.mitiendanube.com/stores/007/258/334/products/untitled-design-1-5afbb127e5e8a0f8b617814423290684-640-0.webp',featuredOffer:false,boxPrice:12750,boxQuantity:15,boxUnitPrice:850,boxLabel:'PACK X15',twoForEnabled:true});
    const aceitePaisanoDestacado=products.find(p=>String(p.id)==='destacado-aceite-paisano');
    if(aceitePaisanoDestacado)aceitePaisanoDestacado.slug='aceite-girasol-el-paisano-x900cc';
    else if(!products.some(p=>p.slug==='aceite-girasol-el-paisano-x900cc'))products.push({id:'destacado-aceite-paisano',slug:'aceite-girasol-el-paisano-x900cc',name:'Aceite de girasol El Paisano x900 cc',price:2250,regularPrice:null,cat:'Alimentos',categories:['Alimentos > Otros'],brand:'El Paisano',sku:'OTR',description:'',img:'assets/aceite-girasol-el-paisano-900cc.png?v=2',featuredOffer:false,twoForEnabled:true});
  };

  // Only listings explicitly released in Gestión override the live sheet.
  const applyManaged = listings => {
    if (!Array.isArray(listings) || !listings.length) return;
    const entries = new Map((window.PRODUCTS || []).map(p => [String(p.id), p]));
    // Cuando la Gestión publicó todo el catálogo, manda en ofertas y más vendidos: se ignoran las marcas de la planilla.
    const gestionManda = listings.length >= 50;
    if (gestionManda) for (const p of entries.values()) { p.semanal = false; p.featuredOffer = false; p.bestSeller = false; }
    // Si en la Gestión hay ofertas publicadas, las ofertas de la semana salen solo de ahí (no de la planilla).
    else if (listings.some(row => row && row.offer === true)) for (const p of entries.values()) p.semanal = false;
    for (const row of listings) {
      if (!row || typeof row.id !== 'string') continue;
      if (row.combo) {
        const wanted = row.id.replace(/^cmb-/, '');
        for (const [id, p] of entries) {
          if (id !== row.id && p.cat === 'Combos' && slug(p.name) === wanted) entries.delete(id);
        }
      }
      if (!row.active) { entries.delete(row.id); continue; }
      const previous = entries.get(row.id) || {};
      const p = {
        ...previous, id:row.id, name:row.name, slug:previous.slug || slug(row.name), brand:row.brand,
        cat:row.category, categories:[row.category], price:row.unit, regularPrice:Number(row.regularPrice)>Number(row.unit)?Number(row.regularPrice):null,
        boxPrice:row.box, boxQuantity:row.quantity, boxUnitPrice:row.box && row.quantity ? row.box / row.quantity : null,
        boxOnly:!row.unit && Boolean(row.box), img:row.image || previous.img || 'assets/banner-combos.png',
        featuredOffer:row.offer, semanal:row.offer===true, stock:row.stock, tierQty:Number(row.tierQty)||null, tierBox:Number(row.tierBox)||null, outOfStock:row.outOfStock===true||row.sinStock===true||row.available===false, bestSeller:row.best, seccion:row.section, incluye:row.combo ? [] : row.includes,
      };
      delete p.offerUntil;
      delete p.offerOnly;
      if(row.combo)Object.assign(p,{comboItems:row.includes,instagram:row.instagram,fromSheet:true,packLabel:'COMBO'});
      entries.set(row.id,p);
    }
    window.PRODUCTS = [...entries.values()];
  };

  const start = () => {
    const s = document.createElement('script'); s.src = APP;
    s.onload = () => { const t = document.createElement('script'); t.src = 'simple.js?v=20'; t.onload = () => { const x = document.createElement('script'); x.src = 'tienda-extras.js?v=4'; document.body.appendChild(x); }; document.body.appendChild(t); };
    document.body.appendChild(s);
  };
  let done = false;
  let managed = [];
  const go = () => {
    if (done) return;
    done = true;
    addFeaturedProducts();
    applyManaged(managed);
    start();
  };
  const safe = promise => promise.catch(error => console.warn('No se pudo cargar una fuente del catálogo', error));
  const get = url => fetch(url, { cache:'no-store' }).then(r => (r.ok ? r.text() : Promise.reject(r.status))).then(parseCSV);
  const sheetProducts = safe(get(SHEET_CSV).then(rows => { if(!done && rows.length)apply(rows); }));
  const sheetCombos = COMBOS_CSV ? safe(get(COMBOS_CSV)) : Promise.resolve(null);
  const sheets = Promise.all([sheetProducts,sheetCombos]).then(([,rows])=>{ if(!done && rows)applyCombos(rows); });
  const overrides = safe(fetch('https://pedidos-falucho-receptor.solwheeler3.chatgpt.site/api/catalog', { cache:'no-store' })
    .then(r => r.ok ? r.json() : Promise.reject(r.status)).then(result => { managed = result.listings; }));
  setTimeout(go,6000);
  Promise.allSettled([sheets,overrides]).then(go);
})();
