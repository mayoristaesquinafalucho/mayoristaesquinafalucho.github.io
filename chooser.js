// Entrada con ofertas vigentes y accesos a cada categoría.
// Link directo sin la pregunta: ?ver=ofertas | ?ver=combos | ?ver=bebidas | ?ver=alimentos | ?ver=todo
// Cotización directa: ?ver=cotizacion
(() => {
  const WA = '541164591826';
  const OPTIONS = [
    { view: 'Ofertas', label: '🔥 Ofertas de la semana', hint: 'Precios especiales', fiesta: true, badge: 'Cada lunes' },
    { view: 'Combos', label: 'Combos', hint: 'Packs armados con mejor precio', img: 'assets/combo-2-almacen-limpieza.png' },
    { view: 'Bebidas', label: 'Bebidas', hint: 'Vinos, aperitivos, gaseosas y más', img: 'assets/bebidas-chandon-extra-brut.svg' },
    { view: 'Alimentos', label: 'Alimentos', hint: 'Almacén, lácteos y más', img: 'assets/aceite-girasol-el-paisano-900cc.png' },
    { view: 'Limpieza', label: 'Limpieza', hint: 'Lavandina, detergente, papel y más', img: 'assets/limpieza-ayudin-cocina.svg' }
  ];

  const css = `
  .chooser{position:fixed;inset:0;z-index:9999;background:linear-gradient(#061d49d9,#061d49cc),url('assets/banner-local-falucho-original.jpg') center/cover no-repeat var(--blue,#061d49);color:#fff;display:flex;align-items:center;justify-content:center;padding:24px 16px;overflow:auto;font-family:'DM Sans',system-ui,sans-serif}
  .chooser[hidden]{display:none}
  .chooserBox{width:100%;max-width:520px;text-align:center}
  .chooserBox .logo{height:56px;margin:0 auto 18px;display:block}
  .chooserBox h1{font-family:'Playfair Display',Georgia,serif;color:#fff;font-size:34px;margin:0 0 6px}
  .chooserBox p.sub{margin:0 0 22px;color:#ffffffd9}
  .chooserOpts{display:grid;gap:12px}
  .chooserOpt{display:flex;align-items:center;gap:16px;width:100%;padding:20px 22px;background:var(--red,#ed1c24);border:2px solid #fff;border-radius:16px;cursor:pointer;text-align:left;font:inherit;color:#fff;box-shadow:0 8px 24px #0004;transition:transform .15s,background .15s}
  .chooserOpt:hover,.chooserOpt:focus-visible{background:#c8141b;transform:translateY(-1px);outline:none}
  .chooserOpt b{display:block;font-size:24px;color:#fff}
  .chooserOpt span{display:block;font-size:14px;color:#ffffffe0}
  .chooserCanal{display:block;margin:10px auto 0;color:#cfe0ff;font-size:14px;font-weight:600;text-decoration:underline;text-align:center}
  .chooserAll{margin-top:18px;background:none;border:0;color:#fff;text-decoration:underline;font:inherit;cursor:pointer;padding:8px}
  body.chooserOpen{overflow:hidden}
  .chooserQuote{display:flex;align-items:center;gap:12px;width:100%;margin-top:14px;padding:16px 20px;background:transparent;border:2px dashed #ffffffb3;border-radius:16px;color:#fff;font:inherit;text-align:left;cursor:pointer}
  .chooserQuote:hover{background:#ffffff14}
  .chooserQuote b{display:block;font-size:18px}.chooserQuote span{display:block;font-size:13px;color:#ffffffcc}
  .quoteStep{display:none;text-align:left}
  .chooserBox.quoting .chooserMain{display:none}.chooserBox.quoting .quoteStep.on{display:block}
  .quoteStep h2{font-family:'Playfair Display',Georgia,serif;font-size:28px;margin:0 0 6px;text-align:center}
  .quoteStep p{margin:0 0 18px;text-align:center;color:#ffffffd9}
  .quoteGrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .quoteBtn{padding:16px 12px;border:2px solid #fff;border-radius:14px;background:var(--red,#ed1c24);color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer}
  .quoteBtn:hover{background:#c8141b}
  .quoteLabel{display:block;margin:14px 0 8px;font-weight:700}
  .quoteChips{display:flex;flex-wrap:wrap;gap:8px}
  .quoteChip{padding:9px 14px;border:1.5px solid #fff;border-radius:999px;background:transparent;color:#fff;font:inherit;font-size:14px;cursor:pointer}
  .quoteChip[aria-pressed=true]{background:#fff;color:var(--blue,#061d49);font-weight:700}
  .quoteInput{width:100%;box-sizing:border-box;padding:12px 14px;border:0;border-radius:12px;font:inherit;font-size:16px;color:#111}
  textarea.quoteInput{min-height:74px;resize:vertical}
  .quoteSend{display:block;width:100%;margin-top:18px;padding:16px;border:0;border-radius:14px;background:#25d366;color:#fff;font:inherit;font-weight:700;font-size:17px;cursor:pointer;box-shadow:0 8px 24px #0004}
  .quoteBack{display:block;margin:14px auto 0;background:none;border:0;color:#fff;text-decoration:underline;font:inherit;cursor:pointer}
  .catalogTabs,.catalogTools{scroll-margin-top:90px}
  .catalogFirst .catalogHeading,.catalogFirst .catalogBenefits{display:none}
  .filterToggle{display:flex;align-items:center;justify-content:space-between;width:100%;margin:0 0 14px;padding:12px 16px;border:1px solid var(--blue,#061d49);border-radius:12px;background:#fff;color:var(--blue,#061d49);font:inherit;font-weight:700;cursor:pointer}
  .filterToggle em{font-style:normal;transition:transform .2s}
  .filterToggle[aria-expanded=true] em{transform:rotate(180deg)}
  .filterFlow.collapsed{display:none}
  .subCategoryTabs>span{font-size:0}.subCategoryTabs>span::after{content:'Tipo';font-size:14px}
  .subCategoryTabs button.active{background:var(--blue,#061d49)!important;color:#fff!important;border-color:var(--blue,#061d49)!important}
  .chooser{align-items:flex-start;padding:24px 24px max(28px,env(safe-area-inset-bottom))}
  .chooserBox{max-width:1100px;text-align:left}
  .chooserBox.quoting{max-width:520px;margin:auto}
  .chooserHeader{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:17px}
  .chooserHeader .logo{height:48px;max-width:48%;object-fit:contain;margin:0}
  .chooserHeader .chooserQuote{width:auto;margin:0;padding:8px 13px;border:1px solid #91a2bc;border-radius:9px;font-size:14px;font-weight:700}
  .chooserOffers{border-radius:20px;overflow:hidden;background:#fff;color:#081c40}
  .chooserOfferHead{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 21px;background:#b71926}
  .chooserOfferHead h1{font-size:clamp(27px,3.5vw,40px);line-height:1.05;letter-spacing:-.03em}
  .chooserOfferHead p{margin:0;color:#fff;font-size:15px}
  .chooserOfferAll{padding:10px 14px;background:#fff;color:#a81421;border:0;border-radius:8px;font:inherit;font-size:14px;font-weight:700;white-space:nowrap;cursor:pointer}
  .chooserOffersGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:10px}
  .chooserOffersGrid[hidden]{display:none}
  .chooserDeal{display:flex;flex-direction:column;gap:4px;min-width:0;width:100%;border:1px solid #dde3ee;border-radius:11px;padding:7px 8px;background:#fff;color:#081c40;font:inherit;text-align:left;cursor:pointer}
  .chooserDeal:hover{border-color:#b71926}
  .chooserDealPhoto{width:100%;height:94px;display:block;object-fit:contain;object-position:center;box-sizing:border-box;background:#fff;border-radius:8px}
  .chooserDealName{margin-top:5px;line-height:1.2;overflow-wrap:anywhere;flex:1}
  .chooserDealPrice{font-size:22px;font-weight:800;color:#b71926;line-height:1.15}
  .chooserDealUnit,.chooserDealBox{font-size:12px;font-weight:700;color:#596477}
  .chooserDealPrice,.chooserDealUnit{display:inline-block}
  .chooserDealTier{align-self:flex-start;padding:2px 5px;border-radius:4px;background:#fff0f1;color:#971524;font-size:.76rem;font-weight:800;line-height:1.25}
  .chooserPaths{margin-top:15px}
  .chooserPaths h2{margin:0 0 11px;color:#fff;font:700 clamp(26px,3.4vw,38px)/1.1 'Playfair Display',Georgia,serif}
  .chooserOpts{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
  .chooserOpt{display:block;padding:11px 13px;border:1px solid #96aac98c;border-radius:10px;background:#102c55;box-shadow:none}
  .chooserOpt:hover,.chooserOpt:focus-visible{background:#24416b;transform:none}
  .chooserOpt b{font-size:17px}
  .chooserOpt span{font-size:12px;line-height:1.25}
  .chooserCanal{text-align:left;margin-left:8px}
  .chooser button:focus-visible,.chooser a:focus-visible{outline:3px solid #ffc852;outline-offset:2px}
  @media(max-width:600px){
    .chooser{padding:14px 13px max(24px,env(safe-area-inset-bottom))}
    .chooserHeader{margin-bottom:13px}
    .chooserHeader .logo{height:38px}
    .chooserHeader .chooserQuote{font-size:12px;padding:7px 8px}
    .chooserOffers{border-radius:14px}
    .chooserOfferHead{flex-wrap:wrap;gap:7px;padding:10px 10px 9px}
    .chooserOfferHead p{font-size:13px}
    .chooserOfferAll{font-size:12px;padding:6px 8px}
    .chooserOffersGrid{gap:6px;padding:7px}
    .chooserDeal{gap:3px;padding:5px 5px 7px;border-radius:7px}
    .chooserDealPhoto{height:66px}
    .chooserDealName{font-size:12px}
    .chooserDealPrice{font-size:15px}
    .chooserDealUnit,.chooserDealBox{font-size:11px;line-height:1.24}
    .chooserPaths{margin-top:13px}
    .chooserOpts{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
    .chooserOpt{padding:7px 9px}
    .chooserOpt b{font-size:14px}
    .chooserOpt span{font-size:11px}
    .chooserAll{margin-top:10px}
  }`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const logo = document.querySelector('header .brand img');
  const box = document.createElement('div');
  box.className = 'chooser'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'chooserTitle');
  const chips = (name, items) => `<div class="quoteChips" data-group="${name}">${items.map(t => `<button type="button" class="quoteChip" aria-pressed="false">${t}</button>`).join('')}</div>`;
  box.innerHTML = `<div class="chooserBox">
    <div class="chooserMain">
      <div class="chooserHeader">
        ${logo ? `<img class="logo" src="${logo.src}" alt="Esquina Falucho">` : ''}
        <button class="chooserQuote" type="button" data-quote="start">Pedí tu cotización</button>
      </div>
      <section class="chooserOffers" aria-labelledby="chooserTitle">
        <div class="chooserOfferHead"><div><h1 id="chooserTitle">Ofertas de la semana</h1><p>Comprá por unidad o por caja, sin mínimo.</p></div>
          <button class="chooserOfferAll" type="button" data-choose="Ofertas">Ver todas las ofertas</button>
        </div>
        <div class="chooserOffersGrid" hidden></div>
      </section>
      <section class="chooserPaths" aria-labelledby="chooserPathsTitle">
        <h2 id="chooserPathsTitle">¿Qué buscás?</h2>
        <div class="chooserOpts">${OPTIONS.filter(o => o.view !== 'Ofertas').map(o => `<button class="chooserOpt" type="button" data-choose="${o.view}"><b>${o.label}</b><span>${o.hint}</span></button>`).join('')}</div>
      </section>
      <button class="chooserAll" type="button" data-choose="todo">Ver todo el catálogo</button>
      <a class="chooserCanal" href="https://whatsapp.com/channel/0029VbBM2ozAjPXVIJ4BSW3a" target="_blank" rel="noopener">Seguí nuestro canal de ofertas en WhatsApp</a>
    </div>
    <div class="quoteStep" data-step="1">
      <h2>¿Para qué es la cotización?</h2>
      <p>Te respondemos por WhatsApp con precios mayoristas.</p>
      <div class="quoteGrid">
        <button type="button" class="quoteBtn" data-tipo="evento">🎉 Fiesta o evento</button>
        <button type="button" class="quoteBtn" data-tipo="Kiosco o almacén">🏪 Kiosco o almacén</button>
        <button type="button" class="quoteBtn" data-tipo="Bar o restaurante">🍽️ Bar o restaurante</button>
        <button type="button" class="quoteBtn" data-tipo="Otro">💬 Otro</button>
      </div>
      <button type="button" class="quoteBack" data-quote="back">← Volver</button>
    </div>
    <div class="quoteStep" data-step="evento">
      <h2>Contanos de tu evento</h2>
      <label class="quoteLabel" for="qPersonas">¿Para cuántas personas?</label>
      <input id="qPersonas" class="quoteInput" type="number" inputmode="numeric" min="1" placeholder="Ej: 80">
      <span class="quoteLabel">¿Qué necesitás?</span>
      ${chips('necesita', ['Bebidas con alcohol', 'Bebidas sin alcohol', 'Comida / almacén', 'Descartables y limpieza'])}
      <label class="quoteLabel" for="qNotaE">¿Algo más? (fecha, tipo de evento, marcas)</label>
      <textarea id="qNotaE" class="quoteInput" placeholder="Ej: casamiento el 20/12, buscamos fernet y espumantes"></textarea>
      <button type="button" class="quoteSend" data-send="evento">Enviar por WhatsApp</button>
      <button type="button" class="quoteBack" data-quote="start">← Volver</button>
    </div>
    <div class="quoteStep" data-step="comercio">
      <h2 data-titulo>Contanos de tu comercio</h2>
      <span class="quoteLabel">¿Qué productos buscás?</span>
      ${chips('busca', ['Bebidas', 'Golosinas y galletitas', 'Almacén', 'Lácteos y quesos', 'Fiambres', 'Limpieza'])}
      <label class="quoteLabel" for="qZona">¿En qué zona estás?</label>
      <input id="qZona" class="quoteInput" type="text" placeholder="Ej: Ciudadela">
      <label class="quoteLabel" for="qNotaC">¿Algo más? (productos, cantidades)</label>
      <textarea id="qNotaC" class="quoteInput" placeholder="Ej: 10 cajas de agua por semana"></textarea>
      <button type="button" class="quoteSend" data-send="comercio">Enviar por WhatsApp</button>
      <button type="button" class="quoteBack" data-quote="start">← Volver</button>
    </div>
  </div>`;
  document.body.prepend(box);
  document.body.classList.add('chooserOpen');

  const offersGrid = box.querySelector('.chooserOffersGrid');
  const defaultFeaturedIds = ['315', '164', '5121'];
  const offerMoney = new Intl.NumberFormat('es-AR', { style:'currency', currency:'ARS', maximumFractionDigits:0 });
  const offerText = (tag, className, text) => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };
  const showOffers = () => {
    const available = (window.PRODUCTS || []).filter(item =>
      !item.outOfStock && (Number(item.price) > 0 || Number(item.boxPrice) > 0)
      && (!item.offerUntil || Date.now() <= new Date(item.offerUntil).getTime()));
    const offers = available.filter(item => item.featuredOffer === true);
    const ids = Array.isArray(window.faluchoFeaturedIds) ? window.faluchoFeaturedIds : defaultFeaturedIds;
    const selected = new Set(ids.slice(0, 3));
    const chosen = [...selected].map(id => available.find(item => String(item.id) === id)).filter(Boolean);
    for (const item of offers) {
      if (chosen.length === 3) break;
      if (!chosen.includes(item)) chosen.push(item);
    }
    const cards = chosen.map(item => {
      const card = document.createElement('button');
      card.className = 'chooserDeal';
      card.type = 'button';
      card.dataset.choose = 'Ofertas';
      card.dataset.entryProduct = String(item.id);
      card.setAttribute('aria-haspopup', 'dialog');
      const photo = document.createElement('img');
      photo.className = 'chooserDealPhoto';
      photo.alt = '';
      photo.src = item.img || 'assets/banner-combos.png';
      card.append(photo, offerText('strong', 'chooserDealName', item.name));
      const packPrice = Number(item.boxPrice);
      const packSize = Number(item.boxQuantity);
      const unitPrice = Number(item.price);
      const hasPack = packPrice > 0;
      const format = hasPack ? (packSize > 0 ? 'Pack x' + packSize : 'por pack')
        : item.cat === 'Combos' ? 'por combo' : 'por unidad';
      const price = document.createElement('div');
      price.append(offerText('strong', 'chooserDealPrice', offerMoney.format(hasPack ? packPrice : unitPrice)),
        ' ', offerText('span', 'chooserDealUnit', format));
      card.append(price);
      if (hasPack && !item.boxOnly && unitPrice > 0) {
        card.append(offerText('span', 'chooserDealBox', offerMoney.format(unitPrice) + ' por unidad'));
      }
      const tierQty = Number(item.tierQty), tierPackPrice = Number(item.tierBox);
      if (hasPack && Number.isInteger(tierQty) && tierQty >= 2 && tierPackPrice > 0 && tierPackPrice < packPrice) {
        card.append(offerText('span', 'chooserDealTier',
          'Desde ' + tierQty + ' packs: ' + offerMoney.format(tierPackPrice) + ' c/pack'));
      }
      return card;
    });
    offersGrid.replaceChildren(...cards);
    offersGrid.hidden = !cards.length;
  };
  window.addEventListener('falucho:catalog-ready', showOffers);
  if (Array.isArray(window.PRODUCTS)) showOffers();



  // Filtros de marca y tipo plegados en un botón, para que se vean los productos de una.
  const flow = document.querySelector('.filterFlow');
  if (flow) {
    const t = document.getElementById('brandFilterTitle'); if (t) t.textContent = 'Marca';
    flow.classList.add('collapsed'); flow.id = flow.id || 'filterFlow';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'filterToggle'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', flow.id);
    btn.innerHTML = '<span>Filtrar por marca o tipo</span><em aria-hidden="true">▾</em>';
    btn.onclick = () => { const open = flow.classList.toggle('collapsed') === false; btn.setAttribute('aria-expanded', String(open)); };
    flow.before(btn);
  }
  const close = () => { box.hidden = true; document.body.classList.remove('chooserOpen'); };
  const openView = view => {
    close();
    const catalog = document.querySelector('#catalogo');
    const tab = view && document.querySelector(`.catalogTabs [data-view="${view}"]`);
    if (tab) tab.click();
    if (view !== 'Todos' && catalog) setTimeout(() => catalog.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    else window.scrollTo({top:0,behavior:'smooth'});
    if (typeof window.fbq === 'function') window.fbq('trackCustom', 'EligioCategoria', { categoria: view });
  };

  // Esperamos a que el catálogo esté listo antes de cambiar de sección.
  const whenReady = fn => {
    if (document.querySelector('.catalogTabs [data-view]') && document.querySelector('#catalogo article, #catalogo [data-product], #catalogo .productCard')) return fn();
    let tries = 0; const t = setInterval(() => { tries++; if (document.querySelector('#catalogo article, #catalogo [data-product], #catalogo .productCard') || tries > 40) { clearInterval(t); fn(); } }, 200);
  };

  // ---- Cotización mayorista ----
  const inner = box.querySelector('.chooserBox');
  let tipo = '';
  const showStep = step => {
    inner.classList.toggle('quoting', !!step);
    box.querySelectorAll('.quoteStep').forEach(s => s.classList.toggle('on', s.dataset.step === step));
    box.scrollTop = 0;
  };
  const picked = g => [...box.querySelectorAll(`[data-group="${g}"] [aria-pressed=true]`)].map(b => b.textContent);
  box.addEventListener('click', e => {
    const q = e.target.closest('[data-quote]');
    if (q) { showStep(q.dataset.quote === 'start' ? '1' : ''); return; }
    const chip = e.target.closest('.quoteChip');
    if (chip) { chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); return; }
    const t = e.target.closest('[data-tipo]');
    if (t) {
      tipo = t.dataset.tipo;
      if (tipo === 'evento') showStep('evento');
      else { box.querySelector('[data-titulo]').textContent = tipo === 'Otro' ? 'Contanos qué necesitás' : 'Contanos de tu ' + tipo.toLowerCase(); showStep('comercio'); }
      return;
    }
    const send = e.target.closest('[data-send]');
    if (send) {
      const L = ['¡Hola! Quiero pedir una cotización mayorista.'];
      if (send.dataset.send === 'evento') {
        const n = box.querySelector('#qPersonas').value.trim();
        L.push('• Es para: Fiesta o evento' + (n ? ` (${n} personas)` : ''));
        const nec = picked('necesita'); if (nec.length) L.push('• Necesito: ' + nec.join(', '));
        const nota = box.querySelector('#qNotaE').value.trim(); if (nota) L.push('• Detalle: ' + nota);
      } else {
        L.push('• Es para: ' + tipo);
        const bus = picked('busca'); if (bus.length) L.push('• Busco: ' + bus.join(', '));
        const z = box.querySelector('#qZona').value.trim(); if (z) L.push('• Zona: ' + z);
        const nota = box.querySelector('#qNotaC').value.trim(); if (nota) L.push('• Detalle: ' + nota);
      }
      if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: 'Cotización ' + (tipo || '') });
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(L.join('\n')), '_blank');
    }
  });

  box.addEventListener('click', e => {
    const b = e.target.closest('[data-choose]'); if (!b) return;
    const v = b.dataset.choose;
    document.body.dataset.chose = '1'; document.body.classList.add('simpleMode');
    close();
    whenReady(() => {
      openView(v === 'todo' ? 'Todos' : v);
      if (b.dataset.entryProduct) window.openProductDetail?.(b.dataset.entryProduct);
    });
  });

  document.querySelector('[data-chooser-open]')?.addEventListener('click', e => {
    e.preventDefault();
    showStep('');
    box.hidden = false;
    document.body.classList.add('chooserOpen');
    box.scrollTop = 0;
    box.querySelector('[data-choose]:not([hidden])')?.focus({preventScroll:true});
  });
  const param = (new URLSearchParams(location.search).get('ver') || '').toLowerCase();
  if (param === 'cotizacion') showStep('1');
  const direct = OPTIONS.find(o => o.view.toLowerCase() === param);
  if (direct || param === 'todo' || location.hash === '#catalogo') {
    close();
    if (param) { document.body.dataset.chose = '1'; document.body.classList.add('simpleMode'); }
    if (direct) whenReady(() => openView(direct.view));
    else if (param === 'todo') whenReady(() => openView('Todos'));
  }
  document.documentElement.classList.remove('arranque');
})();
