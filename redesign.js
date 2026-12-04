(() => {
  const root=document.documentElement;
  const syncTheme=()=>{let value;try{value=localStorage.getItem('kadukov-theme')}catch{};root.dataset.kdTheme=value==='dark'||(value!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';if(document.body&&!document.body.classList.contains('kd-catalog'))document.body.classList.toggle('dark',root.dataset.kdTheme==='dark')};
  if(document.body.classList.contains('kd-catalog')){syncTheme();addEventListener('storage',e=>{if(e.key==='kadukov-theme')syncTheme()});matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',syncTheme);return}
  new MutationObserver(()=>{root.dataset.kdTheme=document.body.classList.contains('dark')?'dark':'light'}).observe(document.body,{attributes:true,attributeFilter:['class']});
  addEventListener('storage',e=>{if(e.key==='kadukov-theme')syncTheme()});
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',syncTheme);
  const trigger=document.getElementById('kdSearchToggle'),bar=document.querySelector('.quick-bar'),form=document.getElementById('quickSearch'),input=document.getElementById('quickQuery');
  const close=(focus=false)=>{if(!bar?.classList.contains('kd-search-open'))return;bar.classList.remove('kd-search-open');trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus()};
  trigger?.addEventListener('click',()=>{if(bar.classList.contains('kd-search-open')){close();return}bar.classList.add('kd-search-open');trigger.setAttribute('aria-expanded','true');input?.focus()});
  document.addEventListener('click',e=>{if(e.target.closest('.quick-result')||!bar?.contains(e.target))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bar?.classList.contains('kd-search-open')&&bar.contains(form)){e.preventDefault();close(true)}});
  const actions=document.getElementById('kdHeroActions'),mobile=document.getElementById('kdMobileBar');
  const updateBar=visible=>{if(!mobile)return;mobile.classList.toggle('kd-bar-hidden',visible);mobile.inert=visible;mobile.setAttribute('aria-hidden',String(visible))};
  if(actions&&mobile&&'IntersectionObserver'in window){const rect=actions.getBoundingClientRect();updateBar(rect.bottom>0&&rect.top<innerHeight&&actions.getClientRects().length>0);new IntersectionObserver(entries=>updateBar(entries[0].isIntersecting),{threshold:0}).observe(actions)}
  const list=document.getElementById('kdFeaturedItems'),section=document.getElementById('kdFeatured');
  const parts=Array.isArray(window.kadukovVerifiedParts)?window.kadukovVerifiedParts:[];
  if(list&&section&&parts.length){for(const p of parts.filter(p=>p.id&&p.name&&Number.isFinite(p.price)).slice(0,3)){const a=document.createElement('a');a.className='kd-product';a.href='?price='+encodeURIComponent(p.id);a.dataset.quickInfo=p.id;const title=document.createElement('strong');title.textContent=p.name;const variant=document.createElement('small');variant.textContent=p.variant||'';const price=document.createElement('span');price.className='kd-product-price';price.textContent=new Intl.NumberFormat('ru-RU').format(p.price)+' ₽';const date=document.createElement('small');date.textContent='Цена проверена '+(p.checked||'ранее')+' · наличие уточняется';const link=document.createElement('span');link.className='kd-product-link';link.textContent='Подробнее ↗';a.append(title,variant,price,date,link);list.append(a)}section.hidden=!list.children.length}
})();