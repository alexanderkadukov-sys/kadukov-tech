(() => {
  const root=document.documentElement;
  const themeButton=document.getElementById('theme');const updateThemeLabel=()=>{if(themeButton){themeButton.setAttribute('aria-pressed',String(root.dataset.kdTheme==='dark'));themeButton.textContent='Тёмная тема'}};
  const syncTheme=()=>{let value;try{value=localStorage.getItem('kadukov-theme')}catch{};root.dataset.kdTheme=value==='dark'||(value!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';if(document.body&&!document.body.classList.contains('kd-catalog'))document.body.classList.toggle('dark',root.dataset.kdTheme==='dark')};
  if(document.body.classList.contains('kd-catalog')){syncTheme();addEventListener('storage',e=>{if(e.key==='kadukov-theme')syncTheme()});matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',syncTheme);return}
  new MutationObserver(()=>{root.dataset.kdTheme=document.body.classList.contains('dark')?'dark':'light';updateThemeLabel()}).observe(document.body,{attributes:true,attributeFilter:['class']});updateThemeLabel();
  addEventListener('storage',e=>{if(e.key==='kadukov-theme')syncTheme()});
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',syncTheme);
  const trigger=document.getElementById('kdSearchToggle'),bar=document.querySelector('.quick-bar'),form=document.getElementById('quickSearch'),input=document.getElementById('quickQuery');
  const close=(focus=false)=>{if(!bar?.classList.contains('kd-search-open'))return;bar.classList.remove('kd-search-open');trigger.setAttribute('aria-expanded','false');if(bar.contains(form)&&typeof closeQuickSearch==='function')closeQuickSearch();if(focus)trigger.focus()};
  trigger?.addEventListener('click',()=>{if(bar.classList.contains('kd-search-open')){close();return}bar.classList.add('kd-search-open');trigger.setAttribute('aria-expanded','true');input?.focus()});
  document.addEventListener('click',e=>{if(e.target.closest('.quick-result')||!bar?.contains(e.target))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bar?.classList.contains('kd-search-open')&&bar.contains(form)){e.preventDefault();close(true)}});
  document.getElementById('kdSearchClose')?.addEventListener('click',()=>{if(bar.contains(form)){close(true)}else if(typeof closeWorkspaceSearch==='function'){closeWorkspaceSearch(true)}});
  document.getElementById('kdSearchClear')?.addEventListener('click',()=>{input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()});
  const actions=document.getElementById('kdHeroActions'),mobile=document.getElementById('kdMobileBar');
  const updateBar=visible=>{if(!mobile)return;mobile.classList.toggle('kd-bar-hidden',visible);mobile.inert=visible;mobile.setAttribute('aria-hidden',String(visible))};
  if(actions&&mobile){
    let observer;
    const visible=()=>{const r=actions.getBoundingClientRect();const top=document.querySelector('body>header')?.getBoundingClientRect().bottom||0;return r.bottom>Math.max(0,top)&&r.top<innerHeight&&actions.getClientRects().length>0};
    const refresh=()=>updateBar(visible()||mobile.classList.contains('kd-keyboard-open'));
    refresh();
    if('IntersectionObserver'in window){observer=new IntersectionObserver(refresh,{threshold:[0,1],rootMargin:'-65px 0px 0px 0px'});observer.observe(actions)}
    else addEventListener('scroll',refresh,{passive:true});
    const keyboard=()=>{const focused=document.activeElement;const typing=focused?.matches('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]');const open=Boolean(typing&&matchMedia('(max-width: 760px)').matches);mobile.classList.toggle('kd-keyboard-open',open);refresh()};
    document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>requestAnimationFrame(keyboard));window.visualViewport?.addEventListener('resize',keyboard);
    addEventListener('pagehide',()=>observer?.disconnect());addEventListener('pageshow',()=>{observer?.observe(actions);refresh()});
  }
  const list=document.getElementById('kdFeaturedItems'),section=document.getElementById('kdFeatured'),note=document.getElementById('kdFeaturedNote');
  const fallback=()=>{const parts=Array.isArray(window.kadukovVerifiedParts)?window.kadukovVerifiedParts:[];if(!list||!section||!parts.length)return;note.textContent='Проверенные ранее цены. Наличие и стоимость уточняются.';for(const p of parts.filter(p=>p.id&&p.name&&Number.isFinite(p.price)).slice(0,3)){const a=makeCard(p.name,p.variant,p.price,'Цена проверена '+(p.checked||'ранее')+' · наличие уточняется','?price='+encodeURIComponent(p.id));a.dataset.quickInfo=p.id;list.append(a)}section.hidden=!list.children.length};
  function el(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n}
  function makeCard(name,variant,price,status,href){const a=el('a','kd-product');a.href=href;const photo=el('div','kd-product-photo','Фото уточняется');a.append(photo,el('strong','',name),el('small','',variant||''),el('span','kd-product-price',Number.isFinite(price)?new Intl.NumberFormat('ru-RU').format(price)+' ₽':'Цена по запросу'),el('small','',status),el('span','kd-product-link','Подробнее ↗'));return a}
  async function loadFeatured(){
    if(!list||!section)return;
    try{
      const client=window.supabase?.createClient?.('https://qlggbdzodqagtxqifslg.supabase.co',"sb_publishable_xmpxNkuvDizZoYOl12CJCw_lM-h9kSW",{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
      if(!client)throw Error('catalog unavailable');
      const result=await client.from('catalog_products').select('id,name,catalog,brand,price_rub,stock_status,created_at').eq('published',true).order('created_at',{ascending:false}).limit(3);
      if(result.error||!result.data?.length)throw Error('no published products');
      const stocks={in_stock:'В наличии',on_order:'Под заказ',out_of_stock:'Нет в наличии',unknown:'Наличие уточняется'};
      note.textContent='Последние опубликованные позиции.';
      const bucket=client.storage.from('catalog-photos');
      for(const row of result.data){if(!row.id||!row.name)continue;const a=makeCard(row.name,row.brand,row.price_rub,stocks[row.stock_status]||stocks.unknown,'catalog/?product='+encodeURIComponent(row.id));list.append(a);const photo=a.querySelector('.kd-product-photo');(async()=>{try{const files=await bucket.list(row.id,{limit:10});const first=files.data?.map(x=>x.name).filter(x=>/^[1-5]\.jpg$/.test(x)).sort()[0];if(files.error||!first)return;const response=await bucket.download(row.id+'/'+first);if(response.error||response.data?.type!=='image/jpeg')return;const url=URL.createObjectURL(response.data);const img=el('img');img.alt=row.name;img.loading='lazy';img.decoding='async';img.addEventListener('load',()=>URL.revokeObjectURL(url),{once:true});img.addEventListener('error',()=>{URL.revokeObjectURL(url);photo.textContent='Фото уточняется'},{once:true});img.src=url;photo.replaceChildren(img)}catch{}})()}
      section.hidden=!list.children.length;if(section.hidden)fallback();
    }catch{fallback()}
  }
  if(section&&list&&!document.body.classList.contains('service-view')){const target=document.getElementById('homeDetails');if(target&&'IntersectionObserver'in window){const lazy=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){lazy.disconnect();loadFeatured()}},{rootMargin:'320px'});lazy.observe(target)}else loadFeatured()}
})();