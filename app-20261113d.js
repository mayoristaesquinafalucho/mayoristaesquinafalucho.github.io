const sourceProducts=window.PRODUCTS||[];
const products=sourceProducts.filter(p=>!p.offerOnly||!p.offerUntil||Date.now()<=new Date(p.offerUntil).getTime()).map(p=>p.offerUntil&&Date.now()>new Date(p.offerUntil).getTime()?{...p,price:p.regularPrice??p.price,regularPrice:null,featuredOffer:false}:p);
const money=n=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0}).format(n),moneyUnit=n=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:0,maximumFractionDigits:2}).format(n);
function initMetaPixel(){const pixelId=String(window.FALUCHO_META_PIXEL_ID||'').trim();if(!pixelId||window.fbq)return;!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=true;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',pixelId);fbq('track','PageView')}
const trackMeta=(eventName,parameters={})=>{if(typeof window.fbq==='function')window.fbq('track',eventName,parameters)};
initMetaPixel();
let basket=window.faluchoCartIds(JSON.parse(localStorage.getItem('falucho-cart')||'{}')),activeView='Todos',activeSubcategory='all',activeDetail='all',activeBrand='all',buyerMode='',purchaseMode='all',query='',sortMode='featured',visibleLimit=30;
if(!localStorage.getItem('falucho-combo-id-fix')){['389','390','391','392','393'].forEach(id=>delete basket[id]);localStorage.setItem('falucho-cart',JSON.stringify(basket));localStorage.setItem('falucho-combo-id-fix','1')}

const viewMenus={Ofertas:['Alimentos','Bebidas','Limpieza'],Alimentos:['Pastas, arroz, harinas y legumbres','Desayuno y dulces','Lácteos y quesos','Galletitas y snacks','Golosinas y alfajores','Panificados y tapas','Salsas, aderezos y conservas','Aceites, condimentos y otros'],Bebidas:['Gaseosas','Aguas y aguas saborizadas','Jugos','Energizantes','Vinos','Espumantes','Cervezas','Aperitivos','Vodka, gin y tequila','Whisky y licores'],Limpieza:['Lavadero','Cocina','Baño y desinfección','Papel e higiene','Otros de limpieza'],Combos:['Combos de almacén','Desayuno y merienda','Bebidas','Limpieza','Familiares'],Todos:['Alimentos','Bebidas','Limpieza','Combos']};
const allProductDetails={Alimentos:['Pastas, arroz, harinas y legumbres','Desayuno y dulces','Lácteos y quesos','Galletitas y snacks','Golosinas y alfajores','Panificados y tapas','Salsas, aderezos y conservas','Aceites, condimentos y otros'],Bebidas:['Gaseosas','Aguas y aguas saborizadas','Jugos','Energizantes','Vinos','Espumantes','Cervezas','Aperitivos','Vodka, gin y tequila','Whisky y licores'],Limpieza:['Lavadero','Cocina','Baño y desinfección','Papel e higiene','Otros de limpieza'],Combos:['Combos de almacén','Desayuno y merienda','Bebidas','Limpieza','Familiares']};
const normalize=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),normalizedText=p=>normalize([p.name,p.brand,p.sku,...(p.categories||[]),...(p.comboItems||[])].join(' '));

const searchWords = value => normalize(value)
  .replace(/\bx\s*(?=\d)/g, '')
  .replace(/(\d)[.,](\d)/g, '$1d$2')
  .replace(/(\d)\s*(?:grs?|gramos?|g)\b/g, '$1g')
  .replace(/(\d)\s*(?:lts?|litros?|l)\b/g, '$1l')
  .replace(/(\d)\s*(?:mililitros?|cc|ml)\b/g, '$1ml')
  .replace(/(\d)\s*(?:kilos?|kg)\b/g, '$1kg')
  .match(/[a-z0-9]+/g) || [];

const searchIndex = new Map(products.map(product => [product, {
  primary: searchWords([product.name, product.brand, product.sku].join(' ')),
  secondary: searchWords([product.cat, ...(product.categories || []), ...(product.comboItems || [])].join(' ')),
}]));

function oneEditApart(term, word) {
  if (Math.abs(term.length - word.length) > 1) return false;
  if (term.length > word.length) [term, word] = [word, term];
  let index = 0;
  while (index < term.length && term[index] === word[index]) index++;
  if (term.length < word.length) return term.slice(index) === word.slice(index + 1);
  if (term.slice(index + 1) === word.slice(index + 1)) return true;
  return term[index] === word[index + 1] && term[index + 1] === word[index]
    && term.slice(index + 2) === word.slice(index + 2);
}

function wordScore(term, words) {
  if (words.includes(term)) return 4;
  if (/^\d/.test(term)) {
    return /^\d+(?:d\d+)?$/.test(term) && words.some(word => word.replace(/(?:kg|ml|g|l)$/,'')===term) ? 3 : 0;
  }
  if (term.length >= 2 && words.some(word => word.startsWith(term))) return 3;
  if (term.length >= 4 && words.some(word => oneEditApart(term, word))) return 1;
  return 0;
}

function searchScore(product, terms) {
  const {primary, secondary} = searchIndex.get(product);
  let score = 0;
  for (const term of terms) {
    const main = wordScore(term, primary), extra = wordScore(term, secondary);
    if (!main && !extra) return 0;
    score += Math.max(main * 2, extra);
  }
  return score;
}

function foodGroup(p){const t=normalizedText(p);if(/gallet|talita|snack|papita|palito|mani/.test(t))return'Galletitas y snacks';if(/alfajor|chupet|rocklet|golos|caramel|chocolate|bocadito/.test(t))return'Golosinas y alfajores';if(/tostad|yerba|azucar|cafe|mermelada|dulce de leche|dulce de batata/.test(t))return'Desayuno y dulces';if(/queso|tybo|mozzarella|vacremita|gandacrem|leche|yogur|manteca|crema lactea/.test(t))return'Lácteos y quesos';if(/pan\b|pancho|hamburguesa|lactal|pascualina|empanad/.test(t))return'Panificados y tapas';if(/mayonesa|ketchup|mostaza|salsa|aderezo|tomate|atun|durazno|pera gentleman|choclo|conserva|lata/.test(t))return'Salsas, aderezos y conservas';if(/fideo|spaghetti|rigatti|tirabuzon|arroz|polenta|harina|legumbre|lenteja|garbanzo/.test(t))return'Pastas, arroz, harinas y legumbres';return'Aceites, condimentos y otros'}
function beverageGroup(p){const t=normalizedText(p);if(/speed|energizante/.test(t))return'Energizantes';if(/jugo|baggio pronto/.test(t))return'Jugos';if(/agua|soda|fresh/.test(t))return'Aguas y aguas saborizadas';if(/gaseosa|coca|sprite/.test(t))return'Gaseosas';if(/champagne|espumante|chandon|fresita|vivace|federico de alvear/.test(t))return'Espumantes';if(/cerveza/.test(t))return'Cervezas';if(/fernet|aperol|campari|aperitivo/.test(t))return'Aperitivos';if(/vodka|gin\b|tequila/.test(t))return'Vodka, gin y tequila';if(/whisky|whiskey|licor|grappa/.test(t))return'Whisky y licores';return'Vinos'}
const beverageAlcohol=p=>['Gaseosas','Aguas y aguas saborizadas','Jugos','Energizantes'].includes(beverageGroup(p))?'Sin alcohol':'Con alcohol';
function cleaningGroup(p){const t=normalizedText(p);if(/papel|rollo|servilleta|panuelo|higien|desodorante/.test(t))return'Papel e higiene';if(/jabon en polvo|jabon liquido|ariel|ropa|suavizante|lavadero/.test(t))return'Lavadero';if(/detergente|desengras|cocina/.test(t))return'Cocina';if(/bano|inodoro|desinfectante|lavandina|ayudin/.test(t))return'Baño y desinfección';return'Otros de limpieza'}
function comboGroup(p){const t=normalizedText(p);if(/limpieza|papel|rollo|detergente|lavandina/.test(t))return'Limpieza';if(/bebida|gaseosa|jugo|vino|cerveza/.test(t))return'Bebidas';if(/familiar|familia/.test(t))return'Familiares';if(/desayuno|merienda|yerba|azucar|cafe|mermelada|tostada|dulce de leche|yogur|leche/.test(t))return'Desayuno y merienda';return'Combos de almacén'}
function kioskGroup(p){if(p.cat==='Combos')return'';if(p.cat==='Bebidas')return beverageAlcohol(p)==='Sin alcohol'?'Bebidas sin alcohol':'Bebidas con alcohol';if(p.cat==='Limpieza')return'Limpieza e higiene';const f=foodGroup(p);if(['Golosinas y alfajores','Galletitas y snacks'].includes(f))return'Golosinas y galletitas';if(f==='Lácteos y quesos')return f;return'Almacén'}
function gastronomyGroup(p){if(p.cat==='Combos')return'';if(p.cat==='Bebidas')return'Bebidas';if(p.cat==='Limpieza')return'Limpieza y descartables';const f=foodGroup(p);if(['Salsas, aderezos y conservas','Lácteos y quesos','Panificados y tapas'].includes(f))return f;if(['Pastas, arroz, harinas y legumbres','Desayuno y dulces','Aceites, condimentos y otros'].includes(f))return'Almacén e ingredientes';return''}
function detailGroup(p){if(activeView==='Todos'){if(p.cat==='Alimentos')return foodGroup(p);if(p.cat==='Bebidas')return beverageGroup(p);if(p.cat==='Limpieza')return cleaningGroup(p);if(p.cat==='Combos')return comboGroup(p)}return''}
function subcategoryGroup(p){if(activeView==='Ofertas'||activeView==='Todos')return p.cat;if(activeView==='Alimentos')return foodGroup(p);if(activeView==='Bebidas')return beverageGroup(p);if(activeView==='Limpieza')return cleaningGroup(p);if(activeView==='Combos')return comboGroup(p);return''}
function belongsToView(p){if(activeView==='Ofertas')return p.featuredOffer===true;if(['Alimentos','Bebidas','Limpieza','Combos'].includes(activeView))return p.cat===activeView;return true}
function belongsToBuyer(p){if(!buyerMode)return true;if(buyerMode==='Hogar')return true;if(buyerMode==='Kioscos')return Boolean(kioskGroup(p));if(buyerMode==='Gastronomía')return Boolean(gastronomyGroup(p));return true}

function renderBrandFilter(){const host=document.querySelector('#brandFilterChips');if(!host)return;const available=products.filter(p=>belongsToView(p)&&belongsToBuyer(p));const brands=[...new Set(available.map(p=>(p.brand||'Otros').trim()||'Otros'))].sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base'}));if(activeBrand!=='all'&&!brands.includes(activeBrand))activeBrand='all';host.innerHTML=`<button type="button" class="${activeBrand==='all'?'active':''}" data-brand-filter="all">Todas</button>${brands.map(brand=>`<button type="button" class="${activeBrand===brand?'active':''}" data-brand-filter="${brand.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">${brand}</button>`).join('')}`}

function renderDetailTabs(){const tabs=document.querySelector('#detailCategoryTabs');let items=[];if(activeView==='Todos')items=allProductDetails[activeSubcategory]||[];if(activeView==='Gastronomía'&&activeSubcategory==='Bebidas')items=['Sin alcohol','Con alcohol'];items=items.filter(item=>products.some(p=>belongsToView(p)&&subcategoryGroup(p)===activeSubcategory&&detailGroup(p)===item));if(!items.length){tabs.hidden=true;tabs.innerHTML='';activeDetail='all';return}tabs.hidden=false;tabs.innerHTML=`<span>Filtrar por:</span><button class="active" data-detail="all">Todos</button>${items.map(item=>`<button data-detail="${item}">${item}</button>`).join('')}`}
function renderSubcategoryTabs(){const tabs=document.querySelector('#subCategoryTabs'),details=document.querySelector('#detailCategoryTabs'),items=viewMenus[activeView]||[];activeSubcategory='all';activeDetail='all';details.hidden=true;details.innerHTML='';tabs.hidden=!items.length;tabs.innerHTML=items.length?`<span>Después, filtrá por tipo</span><button class="active" data-subcategory="all">Todos</button>${items.map(item=>`<button data-subcategory="${item}">${item}</button>`).join('')}`:'';renderBrandFilter()}

function boxName(p) {
  const label = p.boxLabel || p.packLabel || '';
  if (/bulto/i.test(label)) return 'Bulto';
  return /pack/i.test(label) ? 'Pack' : 'Caja';
}
const boxTitle = p => p.boxQuantity ? `${boxName(p)} x${p.boxQuantity}` : boxName(p);
const productFormat = (p, format = 'unit') => p.cat === 'Combos' ? 'COMBO'
  : format === 'box' ? boxTitle(p).toUpperCase() : format === 'pair' ? 'PACK X2' : 'UNIDADES';
const offerDate=p=>p.offerUntil?new Intl.DateTimeFormat('es-AR',{day:'2-digit',month:'2-digit'}).format(new Date(p.offerUntil).getTime()-1):'';

function amountField(p, format, label) {
  const key = `${p.id}:${format}`;
  const count = basketQuantity(key);
  const name = label.toLowerCase();
  return `<div class="amountField" data-order-line="${key}">
    <span>${label}</span>
    <button class="add quickAdd" type="button" data-card-quantity="${key}" data-d="1" aria-label="Agregar ${name}" ${count ? 'hidden' : ''}>Agregar</button>
    <div class="cardQty" ${count ? '' : 'hidden'}>
      <button type="button" data-card-quantity="${key}" data-d="-1" aria-label="Restar ${name}">−</button>
      <input type="number" min="0" step="1" inputmode="numeric" data-card-count="${key}" aria-label="Cantidad de ${name}" value="${count}">
      <button type="button" data-card-quantity="${key}" data-d="1" aria-label="Sumar ${name}">+</button>
    </div>
  </div>`;
}

function orderComposer(p, compact = false) {
  return `<div class="orderComposer${compact ? ' compactComposer' : ''}"><div class="amountFields">
    ${p.boxOnly || !p.price ? '' : amountField(p, 'unit', p.cat === 'Combos' ? 'Combo' : 'Unidad')}
    ${p.boxPrice ? amountField(p, 'box', boxName(p)) : ''}
  </div></div>`;
}

function purchasePrices(p) {
  const boxUnit = p.boxUnitPrice ?? (p.boxQuantity ? p.boxPrice / p.boxQuantity : null);
  return `<div class="purchasePrices">
    ${p.boxOnly ? '' : `<div class="purchasePrice"><small>Por unidad</small><strong>${money(p.price)}</strong></div>`}
    ${p.boxPrice ? `<div class="purchasePrice boxPurchasePrice"><small>${boxTitle(p)}</small><strong>${money(p.boxPrice)}</strong>${boxUnit == null ? '' : `<span>${moneyUnit(boxUnit)} c/u</span>`}</div>` : ''}
  </div>`;
}
function card(p){
  const isCombo=p.cat==='Combos',offerSaving=p.regularPrice&&p.regularPrice>p.price?p.regularPrice-p.price:0;
  return`<article class="card${isCombo?' comboCard':''}${[1008,1009,1010].includes(Number(p.id))?' wideComboImage':''}${p.featuredOffer?' weeklyOffer':''}">${p.featuredOffer?`<span class="badge${p.regularPrice?'':' featuredBadge'}">${p.regularPrice?`${Math.round((1-p.price/p.regularPrice)*100)}% OFF`:'DESTACADO SEMANAL'}</span>`:''}${p.boxOnly?`<span class="badge">${boxTitle(p)}</span>`:''}<button class="productImage productQuickView" type="button" data-product-detail="${p.id}" aria-label="Ver detalles de ${p.name}"><img loading="lazy" src="${p.img}" alt="${p.name}"><span>Ver producto</span></button><div class="cardBody">${p.brand?`<small class="brandName">${p.brand}</small>`:''}<button class="productTitleButton" type="button" data-product-detail="${p.id}"><h3>${p.name}</h3></button>${p.regularPrice?`<div class="offerPriceInfo"><span>Antes <del>${money(p.regularPrice)}</del></span>${offerSaving>0?`<b>Ahorrás ${money(offerSaving)}</b>`:''}</div>`:''}${isCombo||p.offerOnly?`<small class="priceType">${isCombo?'Precio por combo':'Precio especial'}</small><div class="price offerPrice">${money(p.price)}</div>`:purchasePrices(p)}${p.featuredOffer&&offerDate(p)?`<span class="offerUntil">Válido hasta el ${offerDate(p)}</span>`:''}${orderComposer(p)}</div></article>`
}
const descriptionText=p=>String(p.description||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&aacute;|&eacute;|&iacute;|&oacute;|&uacute;/g,match=>({'&nbsp;':' ','&aacute;':'á','&eacute;':'é','&iacute;':'í','&oacute;':'ó','&uacute;':'ú'}[match])).replace(/\s+/g,' ').trim();
function productDetailPrices(p) {
  if (p.cat === 'Combos' || p.offerOnly) return `<div class="productDetailMainPrice"><small>${p.cat === 'Combos' ? 'Precio por combo' : 'Precio especial'}</small><strong>${money(p.price)}</strong></div>`;
  return purchasePrices(p);
}
function ensureProductModal(){let modal=document.querySelector('#productModal');if(modal)return modal;modal=document.createElement('div');modal.id='productModal';modal.className='productModal';modal.setAttribute('aria-hidden','true');modal.innerHTML='<button class="productModalBackdrop" type="button" data-product-modal-close aria-label="Cerrar detalle"></button><section class="productModalDialog" role="dialog" aria-modal="true" aria-labelledby="productModalTitle"><button class="productModalClose" type="button" data-product-modal-close aria-label="Cerrar">×</button><div id="productModalContent"></div></section>';document.body.appendChild(modal);return modal}
function openProductDetail(productId){const p=products.find(product=>String(product.id)===String(productId));if(!p)return;const modal=ensureProductModal(),description=descriptionText(p),items=p.comboItems||[];modal.querySelector('#productModalContent').innerHTML=`<div class="productDetailGrid"><div class="productDetailImage"><img src="${p.img}" alt="${p.name}"></div><div class="productDetailBody">${p.brand?`<small class="brandName">${p.brand}</small>`:''}<h2 id="productModalTitle">${p.name}</h2>${description?`<p class="productDetailDescription">${description}</p>`:''}${productDetailPrices(p)}${items.length?`<div class="productDetailIncludes"><b>Incluye:</b><ul>${items.map(item=>`<li>${item}</li>`).join('')}</ul></div>`:''}${comboVideoLink(p)}${orderComposer(p)}</div></div>`;modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('productModalOpen');trackMeta('ViewContent',{content_ids:[String(p.id)],content_name:p.name,content_type:'product',value:Number(p.price)||0,currency:'ARS'})}
function closeProductDetail(){const modal=document.querySelector('#productModal');if(!modal)return;modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('productModalOpen')}
function comboVideoLink(product) {
  if (product.cat !== 'Combos' || !product.instagram) return '';
  try {
    const url = new URL(product.instagram);
    const video = url.pathname.match(/^\/(p|reels?|tv)\/([A-Za-z0-9_-]+)\/?$/);
    if (url.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(url.hostname) || !video) return '';
    return `<a class="miniVideo" href="https://www.instagram.com/${video[1]}/${video[2]}/" target="_blank" rel="noopener noreferrer">Ver el combo en video</a>`;
  } catch { return ''; }
}
function homeComboCard(p){const items=p.comboItems||[];return `<article class="homeComboCard" data-home-combo><div class="homeComboImage"><img loading="lazy" src="${p.img}" alt="${p.name}"><span class="comboImageHint">Tocá para ver qué incluye</span></div><div class="homeComboBody"><small>COMBO FALUCHO</small><h3>${p.name}</h3>${items.length?`<details class="homeComboDetails"><summary>Ver qué incluye <span aria-hidden="true">+</span></summary><ul>${items.map(item=>`<li>${item}</li>`).join('')}</ul></details>`:''}${comboVideoLink(p)}<div class="homeComboPrice">${money(p.price)}</div>${orderComposer(p,true)}</div></article>`}
function renderHomeCombos(){const host=document.querySelector('#homeCombos');if(!host)return;const selected=products.filter(p=>p.cat==='Combos').slice(0,6);host.innerHTML=selected.map(homeComboCard).join('')}
function renderHomeHighlights(){const host=document.querySelector('#homeHighlights');if(!host)return;const featuredSlugs=['fideos-mostachol-sol-pampeano-x500gr','vodka-skyy-cosmic-x700ml','speed-xl-x-unidad','azucar-gury-x1kg','aceite-girasol-el-paisano-x900cc','leche-larga-vida-gandara-x1lt','alfajor-super-triple-fantoche-x100gr','cajon-dulce-de-membrillo-7-dias-x5kg','queso-cremoso-4-hermanos-x-horma','aperitivo-fernet-branca-x750ml'];const selected=featuredSlugs.map(slug=>products.find(p=>p.slug===slug)).filter(Boolean);host.innerHTML=selected.map(card).join('')}
function initHighlightRail(){const rail=document.querySelector('#homeHighlights'),buttons=document.querySelectorAll('[data-highlight-scroll]');if(!rail||!buttons.length)return;const update=()=>{const max=rail.scrollWidth-rail.clientWidth;buttons.forEach(button=>button.disabled=Number(button.dataset.highlightScroll)<0?rail.scrollLeft<5:rail.scrollLeft>max-5)};buttons.forEach(button=>button.addEventListener('click',()=>rail.scrollBy({left:Number(button.dataset.highlightScroll)*Math.max(280,rail.clientWidth*.82),behavior:'smooth'})));rail.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);update()}
function renderBrandShowcase(){const host=document.querySelector('#brandShowcase');if(!host)return;const preferred=['Gándara','Baggio','Fantoche','Silvia','Esnaola','Molinos Cañuelas','Bahía','Elegante','Coca-Cola','Speed','Campari','Pernod Ricard','Bodega Rutini Wines','Otros'],brandVisuals={
  'Gándara':{logo:'assets/logo-gandara.png',color:'#344998',soft:'#eef1ff'},
  'Baggio':{logo:'assets/logo-baggio.png',color:'#cf2917',soft:'#fff1ed'},
  'Fantoche':{logo:'assets/logo-fantoche.png',color:'#ce252b',soft:'#fff0f1'},
  'Silvia':{logo:'assets/logo-silvia.png',color:'#ed1c24',soft:'#edf3ff'},
  'Esnaola':{logo:'assets/logo-esnaola.png',color:'#cda765',soft:'#f6f0e5'},
  'Molinos Cañuelas':{logo:'assets/logo-molinos-canuelas.png',color:'#1f5a97',soft:'#eef6ff'},
  'Bahía':{logo:'assets/logo-bahia.png',color:'#0d3c8d',soft:'#eef4ff'},
  'Elegante':{logo:'assets/logo-elegante.png',color:'#15376f',soft:'#f0f4fb'},
  'Coca-Cola':{logo:'assets/logo-coca-cola.png',color:'#f50109',soft:'#fff0f0'},
  'Speed':{logo:'assets/logo-speed.png',color:'#d81f2a',soft:'#f3f0f1'},
  'Campari':{logo:'assets/logo-campari.png',color:'#c8102e',soft:'#fff0f3'},
  'Pernod Ricard':{logo:'assets/logo-pernod-ricard.png',color:'#123d71',soft:'#edf5fc'},
  'Bodega Rutini Wines':{logo:'assets/logo-rutini.png',color:'#bd8d53',soft:'#f7f0e8'}
};const available=new Set(products.map(p=>(p.brand||'Otros').trim()||'Otros')),brands=preferred.filter(brand=>available.has(brand));host.innerHTML=brands.map(brand=>{const visual=brandVisuals[brand],safeBrand=brand.replace(/&/g,'&amp;').replace(/"/g,'&quot;');return `<button type="button" class="brandTile${visual?' hasBrandLogo':''}" data-brand-shop="${safeBrand}" style="--brand-color:${visual?.color||'#ed1c24'};--brand-soft:${visual?.soft||'#f8f4ee'}">${visual?`<span class="brandLogoWrap"><img loading="lazy" src="${visual.logo}" alt="Logo ${brand}"></span>`:`<span class="brandInitials">${brand.slice(0,2).toUpperCase()}</span>`}<b>${brand}</b><small>Ver productos</small></button>`}).join('')}
const businessSelections = {
  kioskDrinks: p => p.cat === 'Bebidas' && Boolean(p.boxPrice),
  kioskSnacks: p => kioskGroup(p) === 'Golosinas y galletitas',
  kitchenBasics: p => p.cat === 'Alimentos' && /\b(aceite|harina|tomate|arroz|fideo)/.test(normalize(p.name)),
  kitchenBulk: p => p.cat === 'Alimentos' && /\b(?:[2-9]|[1-9]\d)(?:[.,]\d+)?\s*(?:kg|l|lt|litros?)\b/.test(normalize(p.name).replace(/x(?=\d)/g, ' ')),
};
let businessSelection = '';

function filteredProducts() {
  let list = products.filter(p => (query || belongsToView(p)) && belongsToBuyer(p));
  if (businessSelection && !query) list = list.filter(businessSelections[businessSelection]);
  if (activeBrand !== 'all') list = list.filter(p => (p.brand || 'Otros') === activeBrand);
  if (!query && activeSubcategory !== 'all') list = list.filter(p => subcategoryGroup(p) === activeSubcategory);
  if (!query && activeDetail !== 'all') list = list.filter(p => detailGroup(p) === activeDetail);
  if (query) {
    const terms = [...new Set(searchWords(query))];
    list = list.map(product => ({product, score: searchScore(product, terms)}))
      .filter(result => result.score).sort((a, b) => b.score - a.score).map(result => result.product);
  }
  if (purchaseMode === 'unit') list = list.filter(p => !p.boxOnly);
  if (purchaseMode === 'box') list = list.filter(p => Boolean(p.boxPrice || p.boxOnly));
  if (sortMode === 'price-asc') list.sort((a, b) => (a.boxOnly ? a.boxUnitPrice : a.price) - (b.boxOnly ? b.boxUnitPrice : b.price));
  if (sortMode === 'price-desc') list.sort((a, b) => (b.boxOnly ? b.boxUnitPrice : b.price) - (a.boxOnly ? a.boxUnitPrice : a.price));
  if (sortMode === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return list;
}
function renderCatalog(){document.body.classList.toggle('shopSearching',Boolean(query));document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',!query&&!buyerMode&&!businessSelection&&b.dataset.view===activeView));document.querySelectorAll('[data-buyer]').forEach(b=>b.classList.toggle('active',b.dataset.buyer===buyerMode));const buyerNotice=document.querySelector('#buyerNotice');if(buyerNotice){buyerNotice.hidden=!(buyerMode||businessSelection);buyerNotice.textContent=businessSelection?document.querySelector(`[data-business-selection="${businessSelection}"]`).textContent:'';if(buyerMode)buyerNotice.innerHTML=`<b>Selección para ${buyerMode==='Hogar'?'tu hogar':buyerMode}</b><span>Te mostramos los productos más útiles para este tipo de compra. Podés seguir filtrando o ver todo el catálogo.</span>`}const list=filteredProducts();productGrid.innerHTML=list.length?list.slice(0,visibleLimit).map(card).join(''):`<p class="categoryEmpty">${activeView==='Ofertas'&&!query?'Próximamente vas a encontrar acá nuestras mejores ofertas.':'No encontramos productos con esos filtros.'}</p>`;resultsCount.textContent=`${list.length} ${list.length===1?'producto':'productos'}${query?' encontrados':''}`;loadMore.hidden=list.length<=visibleLimit;clearFilters.hidden=activeView==='Ofertas'&&activeSubcategory==='all'&&!buyerMode&&purchaseMode==='all'&&!query&&sortMode==='featured';document.querySelector('#offersNotice').hidden=Boolean(query)||Boolean(buyerMode)||activeView!=='Ofertas'}

for (const [key, quantity] of Object.entries(basket)) {
  if (!key.includes(':')) {
    basket[`${key}:unit`] = Number(basket[`${key}:unit`] || 0) + Number(quantity);
    delete basket[key];
  }
}

const cartPanel = document.querySelector('#cart');
const checkoutButton = document.querySelector('#checkout');
const floatingOrder = document.querySelector('#floatingCart');
const repeatButton = document.querySelector('#repeatOrder');
const repeatShortcut = document.querySelector('#repeatOrderShortcut');
const repeatNotice = document.querySelector('#repeatNotice');
const whatsappResume = document.querySelector('#whatsappResume');
const lastOrderKey = 'falucho-last-order-items';
const basketQuantity = key => Number(basket[key] || 0);
let submittingOrder = false;
let cartOpener;

function basketData(key) {
  const [id, format = 'unit'] = String(key).split(':');
  const product = products.find(p => String(p.id) === id);
  if (!product || (product.boxOnly && format !== 'box')) return null;
  const price = {unit: product.price, box: product.boxPrice, pair: product.price * 2}[format];
  return Number(price) > 0 ? {product, format, price: Number(price)} : null;
}

function orderEntries(items) {
  return Object.entries(items).flatMap(([key, quantity]) => {
    const item = basketData(key);
    return item && Number.isSafeInteger(quantity) && quantity > 0 ? [{key, quantity, ...item}] : [];
  });
}

function lastOrder() {
  try { return window.faluchoCartIds(JSON.parse(localStorage.getItem(lastOrderKey)) || {}); }
  catch { return {}; }
}

function setQuantity(key, quantity) {
  const [id, format = 'unit'] = key.split(':');
  if (format === 'unit') delete basket[id];
  if (quantity > 0) basket[`${id}:${format}`] = quantity;
  else delete basket[`${id}:${format}`];
}

function changeQuantity(key, quantity, field) {
  if (submittingOrder || !basketData(key)) return;
  const previous = basketQuantity(key.includes(':') ? key : `${key}:unit`);
  const count = Number.isSafeInteger(quantity) ? Math.max(0, quantity) : previous;
  setQuantity(key, count);
  save();
  if (field && Boolean(previous) !== Boolean(count)) {
    field.querySelector(count ? '.cardQty button:last-child' : '.quickAdd').focus({preventScroll:true});
  }
  if (count > previous) {
    floatingOrder.classList.remove('bump'); void floatingOrder.offsetWidth; floatingOrder.classList.add('bump');
    clearTimeout(floatingOrder._added); floatingOrder.querySelector('b').textContent = '✓ Agregado';
    floatingOrder._added = setTimeout(() => { floatingOrder.querySelector('b').textContent = 'Ver pedido →'; }, 1500);
    const {product, price} = basketData(key);
    trackMeta('AddToCart', {content_ids:[String(product.id)], content_name:product.name,
      content_type:'product', value:price * (count - previous), currency:'ARS', num_items:count - previous});
  }
}

function save() {
  localStorage.setItem('falucho-cart', JSON.stringify(basket));
  renderCart();
}

const deliverySelector=document.querySelector('#deliveryType');
const shippingDialog=document.querySelector('#shippingOptions');
const shippingMode=document.querySelector('#shippingMode');
const shippingQuery=document.querySelector('#shippingQuery');
const shippingPlace=document.querySelector('#shippingPlace');
const buyerLocation=document.querySelector('#buyerLocation');
const zoneChoices={
  caba:'Envío CABA ($5.000)',
  gba1:'Envío GBA 1 ($6.000)',
  gba2:'Envío GBA 2 ($7.000)',
  lejos:'Envío zonas lejanas ($8.000)',
  extendida:'Envío zona extendida ($9.000)',
  coordinar:'A coordinar',
};
const specialChoices={
  retiro:'Retiro en Av. Alvear 4510, Ciudadela',
  interior:'Andreani o Andesmar al interior',
  coordinar:zoneChoices.coordinar,
};
const deliveryZones={
  gba1:['Vicente López','San Isidro','San Fernando','San Martín','Tres de Febrero','Ciudadela','Caseros','Hurlingham','Ituzaingó','Morón','Avellaneda','Lanús','Lomas de Zamora'],
  gba2:['Tigre','San Miguel','Moreno','Merlo','José C. Paz','Malvinas Argentinas','Ezeiza','Esteban Echeverría','Almirante Brown','Quilmes','Berazategui','Florencio Varela'],
  extendida:['Brandsen','Exaltación de la Cruz','Los Cardales','General Las Heras'],
  lejos:['Escobar','Garín','Ingeniero Maschwitz','Del Viso','Pilar','Derqui','Villa Rosa','Campana','Zárate','Luján','General Rodríguez','Marcos Paz','Cañuelas','San Vicente','Guernica','La Plata','Ensenada','Berisso'],
};
const deliveryAliases={
  'CABA':['Capital Federal','Ciudad Autónoma de Buenos Aires','C.A.B.A.'],
  'General Rodríguez':['Gral. Rodríguez'],
  'Ingeniero Maschwitz':['Ing. Maschwitz','Maschwitz'],
  'José C. Paz':['José Clemente Paz'],
  'San Martín':['General San Martín'],
};
const locationKey=value=>normalize(value).replace(/[^a-z0-9]/g,'');
// Localidades y códigos postales de cada zona, para buscar el envío por nombre o por CP.
const deliveryLocalities={"Avellaneda":["Crucesita","Dock Sud","Gerli","Sarandi","Villa Dominico","Wilde","1870","1871","1872","1874","1875"],"Berisso":["La Balandra","Los Talas","Palo Blanco","1923"],"Campana":["Blondeau","El Fenix","La Horqueta","Otamendi","Zona Delta Campana","2802","2804","2805"],"Ensenada":["Punta Lara","1925","1931"],"Escobar":["Barrio El Cazador","Barrio Garin Norte","Barrio Parque Lambare","Belen De Escobar","La Gracielita","Loma Verde","Maquinista F Savio","Matheu","Puerto De Escobar","Punta De Canal","Villa La Chechela","Villa Vallier","1619","1623","1625","1627"],"Garín":["Garin","1619"],"Ingeniero Maschwitz":["1623"],"La Plata":["Abasto","Arana","Arturo Segui","Buchanan","City Bell","Estacion Gomez","Estacion Moreno","Ignacio Correas Arana","Joaquin Gorina","Juan Vucetich Ex Dr R Levene","Lisandro Olmos Etcheverry","Los Eucaliptus Casco Urbano","Manuel B Gonnet","Melchor Romero","Nueva Hermosura","Pereyra Iraola Parque","Poblet","Villa Elisa","1894","1895","1896","1897","1900","1901","1903","1909","1901"],"Lanús":["Gerli","Lanus","Lanus Este","Lanus Oeste","Monte Chingolo","Remedios De Escalada","Valentin Alsina","1822","1824","1825","1826"],"Luján":["Alastuey","Carlos Keen","Cortines","Doctor Domingo Cabred","Est Jauregui (Va Flandria)","Jauregui Jose Maria","Lujan","Olivera","San Eladio","Villa Francia","6601","6608","6700","6701","6703","6706","6708","6712"],"Marcos Paz":["Elias Romero","Zamudio","1727"],"Pilar":["Almirante Irizar","Barrio San Alejo","Empalme","Fatima Estacion Empalme","Manuel Alberti","Manzanares","Manzone","Toro","Villa Agueda","Villa Astolfi","Villa Buide","Villa Santa Maria","Villa Verde","Zelaya","1627","1629","1633","1635","1667"],"Del Viso":["1669"],"Derqui":["Presidente Derqui","1635"],"Villa Rosa":["1631"],"San Isidro":["Acassuso","Beccar","Boulogne","Martinez","Villa Adelina","1607","1609","1640","1642","1643"],"San Vicente":["Alejandro Korn","Barrio San Pablo","Barrio Santa Magdalena","Domselaar","El Pampero","La Argentina","1864","1865","1984"],"Zárate":["Alto Verde","Atucha","Barrio San Jacinto","El Tatu","Escalada","La Pesqueria","Las Palmas","Lima","Villa Angus","Villa Capdepont","Villa Florida","Villa Fox","Villa Massoni","Villa Mosconi","Zarate","Zona Delta Zarate","2800","2801","2806"],"Esteban Echeverría":["9 De Abril","Canning","El Jaguel","Luis Guillon","Monte Grande","1776","1804","1838","1842"],"Hurlingham":["Villa Santos Tesei","1686","1688"],"Morón":["Castelar","Domingo Faustino Sarmiento","El Palomar","Haedo","Moron","Villa Sarmiento","1684","1706","1708","1712"],"San Fernando":["Victoria","Virreyes","Zona Delta San Fernando","1644","1646","1647"],"Ituzaingó":["Barrio Parque Leloir","Ituzaingo","Villa Gobernador Udaondo","1713","1714"],"Lomas de Zamora":["Banfield","Llavallol","Lomas De Zamora","Temperley","Turdera","1828","1832","1834","1836"],"Ezeiza":["Aeropuerto Ezeiza","Canning","Carlos Spegazzini","La Union","Tristan Suarez","1802","1804","1806","1812"],"Malvinas Argentinas":["Grand Bourg","Ingeniero Adolfo Sourdeaux","Los Polvorines","Pablo Nogues","Tortuguitas","Villa De Mayo","1612","1613","1614","1615","1667"],"Tres de Febrero":["11 De Septiembre","Churruca","Ciudad Jardin Del Palomar","El Libertador","Jose Ingenieros","Loma Hermosa","Martin Coronado","Pablo Podesta","Remedios De Escalada","Santos Lugares","Villa Bosch","Villa Raffo","1657","1674","1676","1682","1684","1702"],"Caseros":["1678"],"Ciudadela":["1702"],"José C. Paz":["Jose Clemente Paz","1665"],"San Miguel":["Bella Vista","Campo De Mayo","1659","1661","1663"],"Moreno":["Francisco Alvarez","La Reja","Paso Del Rey","Trujui","1664","1742","1744","1746"],"Tigre":["Benavidez","Dique Lujan","Don Torcuato","El Talar","General Pacheco","Nordelta","Ricardo Rojas","Rincon De Milberg","Troncos Del Talar","Zona Delta Tigre","1611","1617","1618","1621","1623","1648","1649","1670"],"Quilmes":["Bernal Este","Bernal Oeste","Don Bosco","Ezpeleta Este","Ezpeleta Oeste","Quilmes Oeste","San Francisco Solano","Villa La Florida","1876","1878","1879","1881","1882"],"San Martín":["General San Martin","Jose Leon Suarez","San Andres","Villa Ballester","Villa Lynch","1650","1651","1653","1655","1672"],"Merlo":["Libertad","Mariano Acosta","Parque San Martin","Pontevedra","San Antonio De Padua","1716","1718","1722","1723","1761"],"Florencio Varela":["Bosques","Gobernador Costa","Ingeniero Allan","Santa Rosa","Villa Brown","Villa Vatteone","Zeballos","1888","1889","1891"],"Berazategui":["Guillermo E Hudson","Juan Maria Gutierrez","Pereyra","Platanos","Ranelagh","Sourigues","1884","1885","1886","1890","1894"],"Vicente López":["Carapachay","Florida","Florida Oeste","La Lucila","Munro","Olivos","Vicente Lopez","Villa Martelli","1602","1603","1605","1636","1638"],"Guernica":["America Unida","Villa Numancia","1858","1862"],"General Rodríguez":["General Rodriguez","1748"],"Almirante Brown":["Adrogue","Burzaco","Claypole","Glew","Jose Marmol","Longchamps","Ministro Rivadavia","Rafael Calzada","San Francisco Solano","1846","1847","1849","1852","1854","1856"],"Cañuelas":["1814"],"20 de Junio":["1761"],"Aldo Bonzi":["1770"],"Ciudad Evita":["1778"],"Ciudad Madero":["1768","Villa Madero"],"González Catán":["1759"],"Gregorio de Laferrere":["Laferrere","1757"],"Isidro Casanova":["1765"],"La Salada":[],"Lomas del Mirador":["1752"],"Mercado Central":[],"Rafael Castillo":["1755"],"Tapiales":["1770"],"Villa Insuperable":["1751"],"Villa Luzuriaga":["1754"],"Virrey del Pino":["1763"],"Ramos Mejía":["1704"],"San Justo":["1754"],"Tablada":["1766"],"Brandsen":["Coronel Brandsen","Altamirano","Doyhenard","Gobernador Obligado","Gomez","Gomez de la Vega","Jeppener","Oliden","Samborombon","1980","1981","1983","1986"],"Los Cardales":["Cardales","2814"],"Exaltación de la Cruz":["Capilla del Señor","Carlos Lemee","Chenaut","Diego Gaynor","Gobernador Andonaeghi","La Lata","La Rosada","Orlando","Pavon","Villa Preceptor Manuel Cruz","Villa Preceptor M Robles","2763","2764","2812"],"General Las Heras":["Gral. Las Heras","Las Heras","El Durazno","Enrique Fynn","General Hornos","Hornos","La Choza","Lozano","Plomer","Speratti","Villars","1731","1735","1737","1739","1741"]};
const postalKey=value=>{const key=locationKey(value),cp=key.match(/^[a-z]?(\d{4})[a-z]{0,3}$/);if(!cp)return key;return Number(cp[1])>=1000&&Number(cp[1])<=1499?'caba':cp[1]};
const shippingPlaces=[
  {name:'CABA',zone:'caba'},
  {name:'La Matanza',zone:'coordinar'},
  // La Matanza: Ramos Mejía, San Justo y Tablada son GBA 1 ($6.000); el resto, GBA 2 ($7.000).
  ...['Ramos Mejía','San Justo','Tablada'].map(name=>({name,zone:'gba1'})),
  ...['20 de Junio','Aldo Bonzi','Ciudad Evita','Ciudad Madero','González Catán','Gregorio de Laferrere','Isidro Casanova','La Salada','Lomas del Mirador','Mercado Central','Rafael Castillo','Tapiales','Villa Insuperable','Villa Luzuriaga','Virrey del Pino'].map(name=>({name,zone:'gba2'})),
  ...Object.entries(deliveryZones).flatMap(([zone,names])=>names.map(name=>({zone,name}))),
].sort((a,b)=>a.name.localeCompare(b.name,'es'));
const placeKeys=place=>[place.name,...(deliveryAliases[place.name]||[]),...(deliveryLocalities[place.name]||[])].map(locationKey);
const findShippingPlace=value=>{
  const key=postalKey(value),found=shippingPlaces.filter(place=>placeKeys(place).includes(key));
  return found.length&&found.every(place=>place.zone===found[0].zone)?found[0]:undefined;
};
function refillShippingPlaces(){
  const typed=postalKey(shippingQuery.value);
  const selected=findShippingPlace(shippingQuery.value);
  const matches=shippingPlaces.filter(place=>!typed||placeKeys(place).some(key=>key.includes(typed)));
  shippingPlace.replaceChildren(new Option(matches.length?'Elegí tu localidad':'No encontramos esa localidad',''));
  for(const place of matches)shippingPlace.add(new Option(place.name,place.name));
  if(selected)shippingPlace.value=selected.name;
}
function shippingSelection(){
  const mode=shippingMode.value;
  if(mode!=='domicilio')return {choice:specialChoices[mode],location:''};
  const place=findShippingPlace(shippingPlace.value||shippingQuery.value);
  return {choice:zoneChoices[place?.zone??'coordinar'],location:place?.name??shippingQuery.value.trim()};
}
function shippingFee(choice){
  if(choice.startsWith('Retiro'))return 0;
  const amount=choice.match(/\(\$([\d.]+)\)/);
  return amount ? Number(amount[1].replace(/\./g,'')) : null;
}
function renderOrderEstimate(subtotal){
  const choice=deliverySelector.value,fee=shippingFee(choice);
  document.querySelector('#cartSubtotal').textContent=moneyUnit(subtotal);
  document.querySelector('#cartShipCost').textContent=fee===null?'A confirmar':fee===0?'Sin cargo':money(fee);
  document.querySelector('#shipLabel').textContent=deliverySelector.selectedOptions[0]?.textContent||'A coordinar';
  const shipPrices=document.querySelector('#shipPrices');if(shipPrices)shipPrices.hidden=choice!=='A coordinar';
  cartTotal.textContent=fee===null ? moneyUnit(subtotal)+(subtotal?' + envío':'') : moneyUnit(subtotal+(subtotal?fee:0));
}

function updateShippingDetail(){
  const mode=shippingMode.value;
  document.querySelector('#shippingLocality').hidden=mode!=='domicilio';
  const {choice,location}=shippingSelection(),fee=shippingFee(choice);
  const detail=document.querySelector('#shippingDetail');
  if(mode==='retiro')detail.textContent='Retiro sin cargo en Av. Alvear 4510, Ciudadela.';
  else if(mode==='interior')detail.textContent='Despachamos por Andreani o Andesmar. Confirmamos el flete por WhatsApp.';
  else if(mode==='coordinar')detail.textContent='Confirmamos cobertura y costo por WhatsApp.';
  else if(fee!==null)detail.textContent=choice.replace(/^Envío /,'').replace(/ \(.+$/,'')+' · Envío estimado: '+money(fee)+'.';
  else if(locationKey(location)===locationKey('La Matanza'))detail.textContent='La Matanza tiene más de una zona de reparto. Confirmamos el precio con tu dirección por WhatsApp.';
  else if(shippingQuery.value.trim()&&shippingPlace.options.length>2)detail.textContent='Ese código postal es de más de una zona. Elegí tu zona en la lista de abajo.';
  else detail.textContent='Si no encontrás tu localidad, escribila igual y confirmamos el envío por WhatsApp.';
}
function showShipping(){
  shippingDialog.returnValue='';
  const mode=Object.keys(specialChoices).find(key=>specialChoices[key]===deliverySelector.value);
  shippingMode.value=mode==='coordinar'?'domicilio':mode||'domicilio';
  shippingQuery.value=buyerLocation.value;
  refillShippingPlaces();
  updateShippingDetail();
  shippingDialog.showModal();
}
document.querySelector('#shippingBtn').onclick=showShipping;
document.querySelector('#cartShippingBtn').onclick=showShipping;
shippingMode.onchange=updateShippingDetail;
shippingQuery.oninput=()=>{refillShippingPlaces();updateShippingDetail();};
shippingPlace.onchange=()=>{
  if(shippingPlace.value){shippingQuery.value=shippingPlace.value;refillShippingPlaces();}
  updateShippingDetail();
};
shippingDialog.addEventListener('close',()=>{
  if(shippingDialog.returnValue!=='apply')return;
  const {choice,location}=shippingSelection();
  deliverySelector.value=choice;
  if(location)buyerLocation.value=location;
  renderCart();
});
buyerLocation.addEventListener('change',()=>{
  if(!Object.values(specialChoices).includes(deliverySelector.value)){
    const place=findShippingPlace(buyerLocation.value);
    deliverySelector.value=zoneChoices[place?.zone??'coordinar'];
    renderCart();
  }
});
function renderCart() {
  const entries = orderEntries(basket);
  const itemCount = entries.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = entries.reduce((sum, item) => sum + item.price * item.quantity, 0);
  cartCount.textContent = itemCount;
  cartItems.className = 'cartItems';
  cartItems.innerHTML = entries.length ? entries.map(({key,quantity,product,format,price}) => `<div class="cartRow"><img src="${product.img}" alt=""><div><p><b>${product.name}</b></p><small class="cartFormat">${productFormat(product,format)}</small><span>${money(price*quantity)}</span></div><div class="qty"><button type="button" data-qty="${key}" data-d="-1" aria-label="Restar">−</button><b>${quantity}</b><button type="button" data-qty="${key}" data-d="1" aria-label="Sumar">+</button></div></div>`).join('') : '<p class="empty">Tu carrito está vacío.</p>';
  renderOrderEstimate(subtotal);
  floatingOrder.querySelector('em').textContent = `${itemCount} ${itemCount === 1 ? 'producto' : 'productos'} · ${money(subtotal)}`;
  floatingOrder.hidden = !itemCount;
  document.body.classList.toggle('hasOrder', itemCount > 0);
  checkoutButton.disabled = submittingOrder || !entries.length;
  repeatButton.hidden = repeatShortcut.hidden = !Object.keys(lastOrder()).length;
  const resumeUrl = localStorage.getItem('falucho-last-whatsapp-url');
  whatsappResume.hidden = !resumeUrl || !resumeUrl.startsWith('https://wa.me/541164591826?text=');
  if (!whatsappResume.hidden) whatsappResume.href = resumeUrl;
  document.querySelectorAll('[data-order-line]').forEach(field => {
    const count = basketQuantity(field.dataset.orderLine);
    field.querySelector('.quickAdd').hidden = count > 0;
    field.querySelector('.cardQty').hidden = !count;
    field.querySelector('input').value = count;
  });
}

function openCart(open = true) {
  const wasOpen = cartPanel.classList.contains('open');
  if (open && !wasOpen) cartOpener = document.activeElement;
  document.querySelector('#overlay').classList.toggle('show', open);
  cartPanel.classList.toggle('open', open);
  cartPanel.inert = !open;
  floatingOrder.classList.toggle('hidden', open);
  cartPanel.setAttribute('aria-hidden', String(!open));
  document.body.classList.toggle('cartOpen', open);
  if (open && !wasOpen) document.querySelector('#closeCart').focus({preventScroll:true});
  if (!open && wasOpen) (cartOpener?.isConnected && !cartOpener.hidden ? cartOpener : document.querySelector('#cartBtn')).focus({preventScroll:true});
}

function repeatOrder() {
  if (submittingOrder) return;
  const savedItems = lastOrder();
  const available = orderEntries(savedItems).filter(({product}) =>
    product.stock === undefined || product.stock === null || product.stock === '' || Number(product.stock) > 0);
  if(available.length&&orderEntries(basket).length){
    const replace=window.confirm('Ya tenés productos en el carrito. Tocá Aceptar para reemplazarlo por el último pedido o Cancelar para conservarlo.');
    if(!replace)return;
    basket={};
  }
  for (const {key, quantity} of available) setQuantity(key, quantity);
  save();
  const skipped = Object.keys(savedItems).length - available.length;
  repeatNotice.textContent = available.length ? `Agregamos tu último pedido con los precios vigentes.${skipped ? ' Algunas presentaciones ya no están disponibles.' : ''}` : 'Los productos de tu último pedido ya no están disponibles.';
  openCart();
  repeatNotice.focus({preventScroll:true});
}

repeatButton.onclick = repeatShortcut.onclick = repeatOrder;
document.addEventListener('change', event => {
  const input = event.target.closest('[data-card-count]');
  if (input) changeQuantity(input.dataset.cardCount, input.valueAsNumber, input.closest('.amountField'));
});

document.addEventListener('click',event=>{
  const modalClose=event.target.closest('[data-product-modal-close]');
  if(modalClose){closeProductDetail();return}
  const productDetail=event.target.closest('[data-product-detail]');
  if(productDetail){openProductDetail(productDetail.dataset.productDetail);return}
  const close=event.target.closest('[data-close-cart]');
  if(close){openCart(false);return}
  const homeCombo=event.target.closest('[data-home-combo]');
  if(homeCombo&&!event.target.closest('button,input,summary,details,a')){
    const comboDetails=homeCombo.querySelector('.homeComboDetails');
    if(comboDetails)comboDetails.open=!comboDetails.open;
    return
  }
  const step = event.target.closest('[data-card-quantity]');
  if (step) {
    const key = step.dataset.cardQuantity;
    changeQuantity(key, basketQuantity(key) + Number(step.dataset.d), step.closest('.amountField'));
    return;
  }
  const quantity = event.target.closest('[data-qty]');
  if (quantity) {
    const key = quantity.dataset.qty;
    changeQuantity(key, Number(basket[key]) + Number(quantity.dataset.d));
    const next = [...cartItems.querySelectorAll('[data-qty]')].find(button =>
      button.dataset.qty === (key.includes(':') ? key : `${key}:unit`) && button.dataset.d === quantity.dataset.d);
    (next || document.querySelector('#closeCart')).focus({preventScroll:true});
    return;
  }
  const quick = event.target.closest('[data-business-selection]');
  if (quick) {
    businessSelection = quick.dataset.businessSelection;
    activeView = 'Todos';
    buyerMode = query = search.value = '';
    activeBrand = purchaseMode = purchaseType.value = 'all';
    visibleLimit = 30;
    renderSubcategoryTabs();
    renderCatalog();
    document.querySelector('#catalogo').scrollIntoView({behavior:'smooth'});
    return;
  }
  const brand=event.target.closest('[data-brand-filter]');
  if(brand){activeBrand=brand.dataset.brandFilter;visibleLimit=30;renderBrandFilter();renderCatalog();return}
  const buyer=event.target.closest('[data-buyer]');
  if(buyer){buyerMode=buyer.dataset.buyer;activeView='Todos';activeSubcategory='all';activeDetail='all';query='';search.value='';visibleLimit=30;renderSubcategoryTabs();renderCatalog();document.querySelector('#catalogo').scrollIntoView({behavior:'smooth'});return}
  const view=event.target.closest('[data-view]');
  if(view){buyerMode='';query='';search.value='';activeView=view.dataset.view;activeSubcategory='all';activeDetail='all';visibleLimit=30;renderSubcategoryTabs();renderCatalog();return}
  const sub=event.target.closest('[data-subcategory]');
  if(sub){activeSubcategory=sub.dataset.subcategory;activeDetail='all';visibleLimit=30;document.querySelectorAll('[data-subcategory]').forEach(button=>button.classList.toggle('active',button===sub));renderDetailTabs();renderCatalog();return}
  const detail=event.target.closest('[data-detail]');
  if(detail){activeDetail=detail.dataset.detail;visibleLimit=30;document.querySelectorAll('[data-detail]').forEach(button=>button.classList.toggle('active',button===detail));renderCatalog()}
});
document.addEventListener('click',event=>{if(event.target.closest('[data-view],[data-buyer]')){activeBrand='all';businessSelection=''}},true);
document.querySelector('#searchBtn').onclick=()=>{document.querySelector('#catalogo').scrollIntoView();document.querySelector('#search').focus()};document.querySelector('#cartBtn').onclick=document.querySelector('#floatingCart').onclick=()=>openCart();document.querySelector('#closeCart').onclick=document.querySelector('#overlay').onclick=()=>openCart(false);document.addEventListener('keydown',event=>{if(event.key==='Escape'){openCart(false);closeProductDetail()}});search.oninput=e=>{const previous=query;query=searchWords(e.target.value).length?e.target.value.trim():'';if(query&&!previous){businessSelection=buyerMode='';activeView='Todos';activeBrand=purchaseMode=purchaseType.value='all';renderSubcategoryTabs()}visibleLimit=30;renderCatalog()};sort.onchange=e=>{sortMode=e.target.value;visibleLimit=30;renderCatalog()};purchaseType.onchange=e=>{purchaseMode=e.target.value;visibleLimit=30;renderCatalog()};loadMore.onclick=()=>{visibleLimit+=30;renderCatalog()};clearFilters.onclick=()=>{businessSelection='';activeView='Alimentos';activeSubcategory='all';activeDetail='all';activeBrand='all';buyerMode='';purchaseMode='all';query='';sortMode='featured';search.value='';sort.value='featured';purchaseType.value='all';visibleLimit=30;renderSubcategoryTabs();renderCatalog()};
const orderEndpoint="https://pedidos-falucho-receptor.solwheeler3.chatgpt.site/api/orders";
// begin_checkout: se registra una sola vez por carrito, cuando la persona empieza a completar
// sus datos o toca Enviar (antes de validar), así se distingue de purchase (pedido enviado).
let checkoutStarted=false;
function markCheckoutStarted(){
  const entries=orderEntries(basket);
  if(checkoutStarted||!entries.length)return;
  checkoutStarted=true;
  trackMeta('InitiateCheckout',{content_ids:entries.map(entry=>String(entry.product.id)),content_type:'product',value:entries.reduce((sum,item)=>sum+item.price*item.quantity,0),currency:'ARS',num_items:entries.reduce((sum,entry)=>sum+entry.quantity,0)});
}
document.querySelectorAll('.buyerQuick,.buyerForm').forEach(box=>{box.addEventListener('focusin',markCheckoutStarted);box.addEventListener('toggle',markCheckoutStarted)});
checkoutButton.onclick=async()=>{
  const entries=orderEntries(basket);
  if(submittingOrder||!entries.length)return;
  markCheckoutStarted();
  const name=document.querySelector("#buyerName").value.trim(),phone=document.querySelector("#buyerPhone").value.trim(),location=document.querySelector("#buyerLocation").value.trim(),type=document.querySelector("#buyerType").value,delivery=document.querySelector("#deliveryType").value,notes=document.querySelector("#buyerNotes").value.trim(),error=document.querySelector("#checkoutError"),validPhone=phone.replace(/\D/g,"").length>=8;
  if(!name||!validPhone){const missing=[!name&&'nombre',!phone?'whatsapp':!validPhone&&'whatsapp_invalido'].filter(Boolean).join(',');try{gtag('event','checkout_error',{campos:missing})}catch{}error.textContent=!name&&!phone?"Completá tu nombre y tu WhatsApp para enviar el pedido.":!name?"Falta tu nombre para enviar el pedido.":!phone?"Falta tu WhatsApp para enviar el pedido.":"Revisá tu WhatsApp: tiene que tener al menos 8 números.";error.hidden=false;(!name?document.querySelector("#buyerName"):document.querySelector("#buyerPhone")).focus();return}
  error.hidden=true;
  const lines=entries.map(({quantity,product,format,price})=>"• "+quantity+" x "+product.name+" ("+productFormat(product,format)+") — "+money(price*quantity)),total=entries.reduce((sum,item)=>sum+item.price*item.quantity,0),customer="Nombre: "+name+"\nWhatsApp: "+phone+(location?"\nLocalidad: "+location:"")+"\nTipo de cliente: "+type+"\nEntrega: "+delivery+(notes?"\nObservaciones: "+notes:""),clientOrderId=localStorage.getItem("falucho-pending-order-id")||("web-"+Date.now()+"-"+Math.random().toString(36).slice(2,12)),intakeNotes=[notes,"WhatsApp: "+phone].filter(Boolean).join(" · ");
  localStorage.setItem("falucho-pending-order-id",clientOrderId);
  submittingOrder=true;
  checkoutButton.disabled=true;
  checkoutButton.textContent='Guardando pedido…';
  try{
    const response=await fetch(orderEndpoint,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({clientOrderId,customerName:name,phone,locality:location||'A confirmar por WhatsApp',buyerType:type,deliveryType:delivery,notes:intakeNotes,total,items:entries.map(({quantity,product,format,price})=>({productCode:String(product.id),productName:product.name,format,quantity,unitsPerBox:format==='box'?product.boxQuantity||null:format==='pair'?2:null,price,lineTotal:price*quantity})),website:""})});
    const result=await response.json().catch(()=>({}));
    if(!response.ok||!result.ok)throw new Error(result.error||"No se pudo registrar el pedido");
    const fee=shippingFee(delivery);
    const breakdown="Subtotal: "+moneyUnit(total)+"\nEnvío: "+(fee===null?"A confirmar":fee===0?"Sin cargo":money(fee))+"\nTotal estimado: "+(fee===null?moneyUnit(total)+" + envío":moneyUnit(total+fee));
    const message="Hola, quiero hacer este pedido:\n\n"+lines.join("\n")+"\n\n"+breakdown+"\n\n"+customer+"\n\nReferencia del pedido: "+clientOrderId+"\n\n¿Me confirman stock, precio final y envío?";
    localStorage.setItem("falucho-buyer",JSON.stringify({name,phone,location,type,delivery,notes}));
    localStorage.removeItem("falucho-pending-order-id");
    localStorage.setItem(lastOrderKey, JSON.stringify(Object.fromEntries(entries.map(({key,quantity}) => [key,quantity]))));
    const whatsappUrl="https://wa.me/541164591826?text="+encodeURIComponent(message);
    localStorage.setItem("falucho-last-whatsapp-url",whatsappUrl);
    basket={};
    checkoutStarted=false;
    document.querySelector('.buyerForm').open=false;
    save();
    openCart();
    repeatNotice.textContent='Pedido registrado. En WhatsApp, tocá Enviar para coordinar la entrega.';
    whatsappResume.focus({preventScroll:true});
    trackMeta('Contact',{content_ids:entries.map(entry=>String(entry.product.id)),value:total,currency:'ARS'});
    window.location.assign(whatsappUrl);
  }catch(failure){
    error.textContent="No pudimos guardar el pedido. Probá nuevamente; el carrito quedó guardado.";
    error.hidden=false;
    console.error(failure);
  }finally{
    submittingOrder=false;
    checkoutButton.disabled=!orderEntries(basket).length;
    checkoutButton.textContent='Enviar pedido por WhatsApp';
  }
};
document.addEventListener('click',event=>{const brandButton=event.target.closest('[data-brand-shop]');if(brandButton){businessSelection=buyerMode='';query='';search.value='';activeView='Todos';activeSubcategory='all';activeDetail='all';activeBrand=brandButton.dataset.brandShop;visibleLimit=30;renderSubcategoryTabs();renderCatalog();document.querySelector('#catalogo').scrollIntoView({behavior:'smooth'})}if(event.target.closest('.sectionLink[data-view]'))document.querySelector('#catalogo').scrollIntoView({behavior:'smooth'})});
const offerSignup=document.querySelector('#offerSignup');if(offerSignup)offerSignup.onsubmit=event=>{event.preventDefault();const name=document.querySelector('#offerName').value.trim(),phone=document.querySelector('#offerPhone').value.trim(),location=document.querySelector('#offerLocation').value.trim(),type=document.querySelector('#offerCustomerType').value;if(!name||!phone||!location)return;const message=`Hola, quiero recibir las ofertas de Esquina Falucho.\n\nNombre: ${name}\nWhatsApp: ${phone}\nLocalidad: ${location}\nTipo de cliente: ${type}`;trackMeta('Lead',{content_name:'Ofertas Falucho'});window.location.assign('https://wa.me/541164591826?text='+encodeURIComponent(message))};
// Barra fija abajo del carrito con el total y el botón de enviar (dic 2026).
// Si faltan nombre o WhatsApp, lleva a esos campos; si están, envía el pedido.
const sendBar=document.createElement('div');
sendBar.className='cartSendBar';
sendBar.innerHTML='<div><small>Total estimado</small><strong></strong></div><button type="button" class="btn primary">Enviar pedido</button><p class="sendBarNote">No pagás nada ahora. Coordinamos todo por WhatsApp.</p>';
cartPanel.appendChild(sendBar);
const sendBarButton=sendBar.querySelector('button');
const syncSendBar=()=>{sendBar.querySelector('strong').textContent=document.querySelector('#cartTotal').textContent;sendBarButton.disabled=checkoutButton.disabled;sendBarButton.textContent=submittingOrder?checkoutButton.textContent:'Enviar pedido';sendBar.hidden=!orderEntries(basket).length};
new MutationObserver(syncSendBar).observe(document.querySelector('#cartTotal'),{childList:true,characterData:true,subtree:true});
new MutationObserver(syncSendBar).observe(checkoutButton,{attributes:true,childList:true,characterData:true,subtree:true});
sendBarButton.onclick=()=>{
  const nameField=document.querySelector('#buyerName'),phoneField=document.querySelector('#buyerPhone');
  const missing=!nameField.value.trim()?nameField:phoneField.value.replace(/\D/g,'').length<8?phoneField:null;
  if(missing){markCheckoutStarted();document.querySelector('.buyerQuick').scrollIntoView({behavior:'smooth',block:'center'});missing.focus({preventScroll:true});return}
  checkoutButton.click();
};
try{const savedBuyer=JSON.parse(localStorage.getItem('falucho-buyer')||'{}');document.querySelector('#buyerName').value=savedBuyer.name||'';document.querySelector('#buyerPhone').value=savedBuyer.phone||'';document.querySelector('#buyerLocation').value=savedBuyer.location||'';document.querySelector('#buyerType').value=savedBuyer.type||'Hogar';document.querySelector('#deliveryType').value=savedBuyer.delivery||'A coordinar';document.querySelector('#buyerNotes').value=savedBuyer.notes||''}catch{}
if(!document.querySelector('#deliveryType').value)document.querySelector('#deliveryType').value='A coordinar';
renderHomeCombos();renderHomeHighlights();initHighlightRail();renderBrandShowcase();renderSubcategoryTabs();renderCatalog();renderCart();syncSendBar();openCart(false);window.addEventListener('pageshow',event=>{if(event.persisted)renderCart()});

const customComboForm=document.querySelector('#customComboForm');if(customComboForm)customComboForm.onsubmit=event=>{event.preventDefault();const request=document.querySelector('#customComboRequest').value.trim(),name=document.querySelector('#customComboName').value.trim();if(!request)return;const message=`Hola, quiero cotizar un combo personalizado.\n\n${name?`Nombre: ${name}\n`:''}Productos y cantidades:\n${request}\n\n¿Me confirman el precio y la disponibilidad?`;window.location.assign('https://wa.me/541164591826?text='+encodeURIComponent(message))};
