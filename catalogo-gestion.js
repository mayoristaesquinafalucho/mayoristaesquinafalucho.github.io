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
(() => {
  const endpoint='https://pedidos-falucho-receptor.solwheeler3.chatgpt.site/api/catalog';
  const slug=name=>String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const applyManaged=(base,listings) => {
    const entries=new Map(base.products.map(p=>[String(p.id),p]));
    const ids=new Set(listings.map(row=>row.id));
    if(listings.length>=50)for(const p of entries.values()){p.semanal=false;p.featuredOffer=false;p.bestSeller=false;}
    else if(listings.some(row=>row.offer===true))for(const p of entries.values())p.semanal=false;
    for(const row of listings){
      const id=Object.hasOwn(base.aliases,row.id)?base.aliases[row.id]:row.id;
      if(id!==row.id&&ids.has(id))continue;
      if(!row.active){entries.delete(id);continue;}
      const previous=entries.get(id)||{};
      const product={
        ...previous,id,name:row.name,slug:previous.slug||slug(row.name),brand:row.brand,
        cat:row.category,categories:[row.category],price:row.unit,regularPrice:null,
        boxPrice:row.box,boxQuantity:row.quantity,boxUnitPrice:row.box&&row.quantity?row.box/row.quantity:null,
        boxOnly:!row.unit&&Boolean(row.box),img:row.image||previous.img||'assets/banner-combos.png',
        featuredOffer:row.offer,semanal:row.offer===true,bestSeller:row.best,
        stock:row.stock,tierQty:Number(row.tierQty)||null,tierBox:Number(row.tierBox)||null,
        outOfStock:row.outOfStock===true||row.sinStock===true||row.available===false,
        seccion:row.section||previous.seccion,incluye:row.includes?.length?row.includes:previous.incluye,
      };
      delete product.offerUntil;
      delete product.offerOnly;
      if(row.combo||row.category==='Combos'){
        product.comboItems=row.includes?.length?row.includes:(previous.comboItems||[]);
        product.instagram=row.instagram||previous.instagram;
        product.packLabel='COMBO';
      }
      entries.set(id,product);
    }
    return [...entries.values()];
  };

    const start = () => {
    const s = document.createElement('script'); s.src = 'app-20261113d.js?v=18';
    s.onload = () => { const t = document.createElement('script'); t.src = 'simple.js?v=20'; t.onload = () => { const x = document.createElement('script'); x.src = 'tienda-extras.js?v=4'; document.body.appendChild(x); }; document.body.appendChild(t); };
    document.body.appendChild(s);
  };

  const get=async url=>{
    const response=await fetch(url,{cache:url===endpoint?'no-store':'default',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('No se pudo cargar el catálogo');
    return response.json();
  };
  const migrateCart=(items,aliases)=>{
    const result={...items};
    for(const [oldId,newId] of Object.entries(aliases)){
      for(const key of Object.keys(items)){
        if(key===oldId||key.startsWith(oldId+':')){
          const next=newId+key.slice(oldId.length);
          result[next]=(Number(result[next])||0)+(Number(items[key])||0);
          delete result[key];
        }
      }
    }
    return result;
  };

  async function load(){
    const [base,data]=await Promise.all([get('catalogo-base.json?v=1'),get(endpoint)]);
    if(!Array.isArray(base.products)||!Array.isArray(data.listings))throw Error('Catálogo incompleto');
    window.PRODUCTS=applyManaged(base,data.listings);
    window.faluchoFeaturedIds=data.featuredIds;
    window.dispatchEvent(new Event('falucho:catalog-ready'));
    window.faluchoCartIds=items=>migrateCart(items,base.aliases);
    start();
  }
  load().catch(()=>{
    const error=document.createElement('div');
    error.className='delivery-inline';
    error.setAttribute('role','alert');
    error.textContent='No pudimos cargar los precios del catálogo.';
    const button=document.createElement('button');
    button.type='button';
    button.textContent='Volver a intentar';
    button.onclick=()=>location.reload();
    error.append(' ',button);
    document.body.prepend(error);
  });
})();
