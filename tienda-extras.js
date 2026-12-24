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
  decorate();
  try { renderCart(); } catch (e) {}
})();
