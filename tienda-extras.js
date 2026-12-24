// Extras de la tienda: precio por kilo/litro y "Sin stock" en las tarjetas.
// Se carga después de simple.js y agrega los datos sobre las tarjetas ya dibujadas.
(() => {
  const money = n => '$' + Math.round(n).toLocaleString('es-AR');

  // Cantidad por envase leída del nombre: x500gr, x 1kg, x Kilo, x1,5lts, x750ml, x900cc...
  const measure = name => {
    const t = String(name || '').toLowerCase().replace(/,/g, '.');
    if (/\bx\s*kilo\b/.test(t)) return { qty: 1, unit: 'kg' };
    const m = t.match(/\bx\s*(\d+(?:\.\d+)?)\s*(kg|kilos?|grs?|gramos|g|lts?|litros?|l|ml|cc)\b/);
    if (!m) return null;
    const n = Number(m[1]); if (!n) return null;
    const u = m[2];
    const k = t.match(/\bx\s*(\d+)\s*(unidades|unid|uni|u)\b/); const pr = t.match(/\bpromo\s*(\d+)\b/); const mult = (k ? Number(k[1]) || 1 : 1) * (pr ? Number(pr[1]) || 1 : 1);
    if (/^(kg|kilo)/.test(u)) return { qty: n * mult, unit: 'kg' };
    if (/^(g|gr|gramos)/.test(u)) return { qty: n / 1000 * mult, unit: 'kg' };
    if (/^(ml|cc)$/.test(u)) return { qty: n / 1000 * mult, unit: 'litro' };
    return { qty: n * mult, unit: 'litro' };
  };
  const perMeasure = p => {
    if (p.cat === 'Combos') return '';
    const m = measure(p.name); if (!m || m.qty <= 0) return '';
    const base = (!p.boxOnly && p.price) || p.boxUnitPrice || 0; if (!base) return '';
    // Si la caja trae muchas unidades del envase, el precio unitario sigue siendo por envase.
    return `${money(base / m.qty)} el ${m.unit}`;
  };
  const sinStock = p => p.outOfStock === true || (p.stock !== undefined && p.stock !== null && p.stock !== '' && Number(p.stock) <= 0);
  window.faluchoSinStock = sinStock;

  const listAll = () => { try { return products; } catch (_) { return window.PRODUCTS || []; } };

  // Vistas "Kioscos y almacenes" y "Gastronomía": solo lo que tiene sentido para cada uno, ordenado en filas.
  const plainName = p => String(p.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (typeof kioskGroup === 'function' && typeof foodGroup === 'function') {
    kioskGroup = p => {
      if (p.cat === 'Bebidas') return typeof beverageAlcohol === 'function' && beverageAlcohol(p) === 'Sin alcohol' ? 'Bebidas sin alcohol' : 'Bebidas con alcohol';
      if (p.cat === 'Alimentos') { const f = foodGroup(p); return ['Golosinas y alfajores', 'Galletitas y snacks'].includes(f) ? f : ''; }
      return '';
    };
  }
  if (typeof gastronomyGroup === 'function') {
    const baseGastro = gastronomyGroup;
    gastronomyGroup = p => {
      if (p.cat === 'Limpieza') return /desodorante|toallita|higienico|shampoo|crema|perfume|panal|efficient|rexona|lalas|femenin|tocador|afeitar/.test(plainName(p)) ? '' : 'Limpieza y descartables';
      return baseGastro(p);
    };
  }
  const BUYER_ROWS = {
    Kioscos: { fn: p => kioskGroup(p), order: ['Bebidas sin alcohol', 'Golosinas y alfajores', 'Galletitas y snacks', 'Bebidas con alcohol'] },
    'Gastronomía': { fn: p => gastronomyGroup(p), order: ['Almacén e ingredientes', 'Salsas, aderezos y conservas', 'Lácteos y quesos', 'Panificados y tapas', 'Bebidas', 'Limpieza y descartables'] },
  };
  const escH = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  if (typeof renderCatalog === 'function') {
    const baseRender = renderCatalog;
    renderCatalog = function () {
      baseRender.apply(this, arguments);
      let cfg, list, grid;
      try {
        cfg = BUYER_ROWS[buyerMode];
        if (!cfg || query || activeSubcategory !== 'all' || activeBrand !== 'all' || businessSelection || purchaseMode !== 'all') return;
        list = filteredProducts(); grid = productGrid;
      } catch (_) { return; }
      const groups = new Map(cfg.order.map(g => [g, []]));
      for (const p of list) { const g = cfg.fn(p); if (g) { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(p); } }
      const rows = [...groups].filter(([, items]) => items.length);
      if (!rows.length) return;
      grid.classList.add('rows');
      grid.innerHTML = rows.map(([g, items]) => `<section class="miniRow"><div class="miniRowHead"><h2>${escH(g)}</h2><small class="miniRowCount">${items.length} productos</small></div><div class="miniRail">${items.map(p => card(p)).join('')}</div></section>`).join('');
      try { loadMore.hidden = true; } catch (_) {}
    };
  }

  // Precio por cantidad: desde N cajas, cada caja sale más barata (lo define la Gestión por producto).
  const tierOf = p => {
    const q = Number(p && p.tierQty), b = Number(p && p.tierBox);
    return p && p.boxPrice && q >= 2 && b > 0 && b < p.boxPrice ? { q, b } : null;
  };
  window.faluchoTier = tierOf;
  if (typeof basketData === 'function') {
    const baseData = basketData;
    basketData = function (key) {
      const item = baseData(key);
      if (!item || item.format !== 'box') return item;
      const t = tierOf(item.product);
      let n = 0; try { n = Number(basket[key] || 0); } catch (_) {}
      return t && n >= t.q ? { ...item, price: t.b, tierApplied: true, normalPrice: item.price } : item;
    };
  }
  const each = (p, box) => p.boxQuantity ? ` (${money(box / p.boxQuantity)} c/u)` : '';
  if (typeof renderCart === 'function') {
    const baseCart = renderCart;
    renderCart = function () {
      baseCart.apply(this, arguments);
      const host = document.querySelector('#cartItems'); if (!host) return;
      host.querySelector('.cartTiers')?.remove();
      let b = {}; try { b = basket; } catch (_) {}
      const notes = [];
      for (const [key, n] of Object.entries(b)) {
        if (!key.endsWith(':box')) continue;
        const p = listAll().find(x => String(x.id) === key.split(':')[0]); const t = tierOf(p); if (!t) continue;
        if (n >= t.q) notes.push(`<p class="ok">✅ <b>${p.name}</b>: precio por cantidad aplicado, ${money(t.b)} la caja${each(p, t.b)}. Ahorrás ${money((p.boxPrice - t.b) * n)}.</p>`);
        else notes.push(`<p>💡 <b>${p.name}</b>: sumá ${t.q - n} caja${t.q - n > 1 ? 's' : ''} más y pagás ${money(t.b)} cada caja${each(p, t.b)}.</p>`);
      }
      if (notes.length) host.insertAdjacentHTML('afterbegin', `<div class="cartTiers">${notes.join('')}</div>`);
    };
  }
  const decorate = () => {
    const byId = new Map(listAll().map(p => [String(p.id), p]));
    document.querySelectorAll('article.card.mini[data-mini]').forEach(el => {
      const p = byId.get(el.dataset.mini); if (!p) return;
      if (!el.querySelector('.miniPerKg')) {
        const pm = perMeasure(p), name = el.querySelector('.miniName');
        if (pm && name) name.insertAdjacentHTML('afterend', `<small class="miniPerKg">${pm}</small>`);
      }
      const t = tierOf(p), boxLine = el.querySelector('.miniLine.isBox .miniPrice');
      if (t && boxLine && !boxLine.querySelector('.miniTier')) boxLine.insertAdjacentHTML('beforeend', `<small class="miniTier">Desde ${t.q} cajas: ${money(t.b)} la caja${each(p, t.b)}</small>`);
      if (sinStock(p)) {
        el.classList.add('sinStock');
        const img = el.querySelector('.miniImg');
        if (img && !img.querySelector('.noStockTag')) img.insertAdjacentHTML('afterbegin', '<b class="noStockTag">Sin stock</b>');
        el.querySelectorAll('.miniCtl').forEach(c => { if (!c.querySelector('.miniNoStock')) c.innerHTML = '<span class="miniNoStock">Sin stock</span>'; });
      }
    });
  };
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; decorate(); }); })
    .observe(document.body, { childList: true, subtree: true });
  // Evita que se agreguen al carrito si quedó algún botón.
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-card-quantity]');
    if (!b) return;
    const id = String(b.dataset.cardQuantity).split(':')[0];
    const p = listAll().find(x => String(x.id) === id);
    if (p && sinStock(p) && b.dataset.d !== '-1') { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  try { renderCatalog(); } catch (e) {}
  decorate();
  try { renderCart(); } catch (e) {}
})();
