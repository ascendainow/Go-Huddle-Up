// Keep the choice on this host. Never include it or a persistent visitor ID in counts.
(() => {
  'use strict';
  const domain=location.hostname.replace(/^www\./,'');
  if(location.protocol!=='https:' || !['mmtravelmovement.com','traveldestinationsbyj.com','gohuddleup.org'].includes(domain) || window.__siteCounts) return;
  window.__siteCounts=true;
  const mm=domain==='mmtravelmovement.com';
  const legacy=mm?'mmtm_cookie_consent':'site_counts_choice';
  const blocked=()=>navigator.globalPrivacyControl===true || navigator.doNotTrack==='1';
  const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
  const cookieName='__Host-travelChoice';
  const preference=()=>{
    try {
      const pair=document.cookie.split('; ').find(v=>v.startsWith(cookieName+'='));
      if(pair===cookieName+'=v1.no')return 'no';
      if(pair===cookieName+'=v1.yes')return 'yes';
    }catch{}
    return '';
  };
  function remember(value){
    try{document.cookie=cookieName+'=v1.'+value+'; Path=/; Max-Age=15552000; Secure; SameSite=Lax'}catch{}
    return preference()===value;
  }
  let deniedHere=false;
  const allowed=()=>!blocked() && !deniedHere && preference()==='yes';
  // Respect a previous refusal. Ask again before using the new storage arrangement.
  const previous=read(legacy);
  if(previous==='rejected'&&!preference()&&!remember('no'))deniedHere=true;
  if(previous && !deniedHere)try{localStorage.removeItem(legacy)}catch{}
  const labels='home trips partners services resorts about planning gallery contact destinations payments cruises news resources testimonials radio music showroom artists store media booking welcome leadership ministries sermons events giving other'.split(' ');
  const known=value=>labels.includes(value)?value:'other';
  const page=location.pathname.split('/')[1].replace(/\.html$/,'')||'home';
  const map={index:'home','group-travel':'trips','whats-happening':'events',give:'giving',pay:'payments',introJ:'about',hero:'home',education:'about'};
  const area=id=>known(Object.hasOwn(map,id)?map[id]:id);
  const todayKey='site_counts_day',lastKey='site_counts_activity';
  const queue=[];
  let active=false,timer,watch,pageCounted=false;
  const seen=new Set();
  function flush(){
    clearTimeout(timer);
    if (!allowed()) {queue.length=0;return;}
    while(queue.length) fetch('https://ascendainow-client-portal.netlify.app/count-visit',{
      method:'POST',mode:'cors',credentials:'omit',keepalive:true,referrerPolicy:'no-referrer',
      headers:{'Content-Type':'text/plain'},body:queue.splice(0,16).join(',')
    }).catch(()=>{});
  }
  function count(label){
    if(!active || !allowed()) return;
    try {
      const now=Date.now(), day=new Date(now).toISOString().slice(0,10);
      if(read(todayKey)!==day){localStorage.setItem(todayKey,day);queue.push('browser');}
      if(now-Number(sessionStorage.getItem(lastKey))>1800000) queue.push('visit');
      sessionStorage.setItem(lastKey,String(now));
    } catch {}
    queue.push(label);
    clearTimeout(timer);
    if(queue.length>=12) flush(); else timer=setTimeout(flush,650);
  }
  function sync(){
    if(!allowed()){
      active=false;queue.length=0;watch?.disconnect();
      try{localStorage.removeItem(todayKey);sessionStorage.removeItem(lastKey)}catch{}
      return;
    }
    if(active||document.hidden||/\/(privacy-policy|terms-of-service)/.test(location.pathname)) return;
    active=true;
    if(!pageCounted){count('page-'+area(page));pageCounted=true}
    if(!('IntersectionObserver' in window))return;
    const times=new Map();
    watch=new IntersectionObserver(entries=>{
      for(const e of entries){
        const el=e.target, id=area(el.id || el.dataset.countArea || '');
        clearTimeout(times.get(el));
        if(!e.isIntersecting||id==='other'||seen.has(id)) continue;
        times.set(el,setTimeout(()=>{
          const r=el.getBoundingClientRect();
          if(!document.hidden&&active&&allowed()&&!seen.has(id)&&r.bottom>0&&r.top<innerHeight&&r.height>0){
            seen.add(id);count('area-'+id);
          }
        },1000));
      }
    },{rootMargin:'-10% 0px -10% 0px'});
    const named={'.services-strip':'services','.trips-preview':'trips','.testimonials-preview':'testimonials','.destinations-section':'destinations','.storyJ':'about','.meet-payment-section':'about'};
    for(const [selector,id] of Object.entries(named))document.querySelectorAll(selector).forEach(el=>el.dataset.countArea=id);
    document.querySelectorAll('section[id],[data-count-area]').forEach(el=>watch.observe(el));
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest?.('a[href],button');
    if(!el) return;
    if(el.closest('#travel-consent,#travel-choices') || el.matches('[data-play-melody]'))return;
    if(!allowed()||!e.isTrusted)return;
    if(el.matches('button[onclick^="inquire("]'))return count('inquiry');
    if(el.matches('button.partnerLink'))return count('navigate');
    if(el.matches('button.vg-thumb'))return count('play');
    if(el.tagName!=='A')return;
    if(el.protocol==='tel:')count('phone');
    else if(el.protocol==='mailto:')count('email');
    else if(/^https?:$/.test(el.protocol)){
      const title=el.textContent.trim();
      if(/\b(pay|payment|deposit)\b/i.test(title))count('payment');
      else if(/\b(book|reserve|schedule)\b/i.test(title))count('book');
      else if(/\b(inquiry|inquire|quote|contact|ask)\b/i.test(title))count('inquiry');
      else count(el.origin===location.origin?'navigate':'outbound');
    }
  },true);
  let channel;
  try{
    channel=new BroadcastChannel('travel-privacy');
    channel.onmessage=()=>{deniedHere=false;sync();refreshPanel()};
  }catch{}
  addEventListener('pagehide',flush);
  addEventListener('pageshow',()=>{sync();refreshPanel()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else{sync();refreshPanel()}});
  const accent=domain==='traveldestinationsbyj.com'?'#670718':mm?'#112c47':'#123b52';
  const watchVideo=document.querySelector('[data-play-melody]');
  if(mm && watchVideo){
    watchVideo.addEventListener('click',()=>{
      const frame=document.createElement('iframe');
      frame.title='Melody Michaux Video';
      frame.src='https://www.youtube-nocookie.com/embed/VVWt6cmZtFc?autoplay=1';
      frame.allow='autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.style.cssText='width:100%;height:100%;display:block;border:0';
      watchVideo.replaceWith(frame);
      frame.focus();
      count('play');
    },{once:true});
  }
  const linkBar=document.createElement('div');
  linkBar.id='travel-choices';
  linkBar.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0 20px;padding:8px 14px;text-align:center;font:600 14px/1.5 system-ui;color:inherit';
  const footer=document.querySelector('footer')||document.body;
  footer.append(linkBar);
  const settings=document.createElement('button');
  settings.type='button';
  settings.textContent='Cookie settings';
  settings.style.cssText='margin:0;min-height:44px;padding:8px 4px;background:transparent;box-shadow:none;cursor:pointer;font:inherit;text-decoration:underline;text-underline-offset:3px;color:inherit;border:0;letter-spacing:normal;text-transform:none';
  settings.setAttribute('aria-expanded','false');
  linkBar.append(settings);
  if(!mm){
    for(const [href,label] of [['/privacy-policy','Privacy Policy'],['/terms-of-service','Website Terms']]){
      if(footer.querySelector('a[href="'+href+'"]'))continue;
      const a=document.createElement('a');a.href=href;a.textContent=label;
      a.style.cssText='font:inherit;text-decoration:underline;text-underline-offset:3px;color:inherit;padding:10px 2px';
      linkBar.append(a);
    }
  }
  const panel=document.createElement('aside');
  panel.id='travel-consent';
  panel.setAttribute('aria-labelledby','travel-cookie-title');
  panel.style.cssText='position:fixed;inset:auto auto max(14px,env(safe-area-inset-bottom)) 14px;z-index:2147483600;box-sizing:border-box;width:min(422px,calc(100vw - 28px));max-height:63vh;overflow:auto;background:#fffefa;color:#252c36;text-align:left;padding:20px;border:1px solid #ddd7cc;border-top:4px solid '+accent+';border-radius:16px;box-shadow:0 10px 36px #091e372b;font:15px/1.48 system-ui;letter-spacing:0;text-transform:none';
  const heading=document.createElement('strong');
  heading.id='travel-cookie-title';
  heading.textContent='Cookies & privacy';
  heading.style.cssText='display:block;color:'+accent+';font:600 23px/1.15 Georgia,serif;letter-spacing:normal;margin:0 0 8px';
  const text=document.createElement('div');
  text.textContent='May we count visits, page views and clicks? We use browser storage for optional analytics. A cookie remembers your choice for 180 days. You can change it in Cookie settings. ';
  const info=document.createElement('details');
  info.style.cssText='margin:10px 0 0;font-size:14px';
  const more=document.createElement('summary');
  more.textContent='How counting works';
  more.style.cssText='font:600 14px/1.6 system-ui;cursor:pointer;color:'+accent;
  info.append(more,'If you accept, we save a date in this browser and the last activity time in this tab. We send categories such as “Trips” or “Email click” to Ascend AI NOW for reports covering up to 30 days. We exclude form text and full URLs. Rejecting leaves the site available. Hosting services may still process technical requests.');
  const notice=document.createElement('div');
  notice.setAttribute('role','status');
  notice.style.cssText='font-size:14px;margin-top:8px;font-weight:600';
  const actions=document.createElement('div');
  actions.style.cssText='display:flex;gap:10px;margin:14px 0 0;flex-wrap:wrap';
  panel.append(heading,text,info,notice,actions);
  let manual=false;
  function close(){
    panel.remove();settings.setAttribute('aria-expanded','false');
    if(manual)settings.focus({preventScroll:true});
  }
  function control(label,fn){
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.style.cssText='flex:1 1 105px;background:'+accent+';color:white;cursor:pointer;border:1px solid '+accent+';font:600 15px/1.35 system-ui;padding:11px 12px;min-height:46px;border-radius:28px;text-transform:none;letter-spacing:normal;box-shadow:0 2px 5px #132f471c';
    button.onclick=fn;actions.append(button);
    return button;
  }
  function choose(value){
    const saved=remember(value);
    deniedHere=!saved||value==='no';
    sync();
    if(saved){channel?.postMessage('changed');close();return}
    notice.textContent='This browser blocked saving your choice. Optional reporting will stay off on this page.';
    actions.replaceChildren();control('Close',close).focus();
  }
  function refreshPanel(){
    if(!panel.isConnected)return;
    actions.replaceChildren();
    if(blocked()){
      notice.textContent='Your browser privacy signal is on. Optional reporting is off.';
      if(preference()==='yes')control('Keep off',()=>choose('no'));
      control('Close',close);
    }else{
      notice.textContent=manual?'Optional analytics are '+(allowed()?'on.':'off.'):'';
      control('Reject',()=>choose('no'));control('Accept',()=>choose('yes'));
    }
  }
  function open(byUser){
    manual=byUser;info.open=false;
    document.body.append(panel);settings.setAttribute('aria-expanded','true');refreshPanel();
    if(manual)actions.querySelector('button').focus();
  }
  panel.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  settings.onclick=()=>open(true);
  if(document.querySelector('a[href*="privacy-policy"]') && !location.pathname.includes('privacy-policy')){
    const policy=document.createElement('a');policy.href='/privacy-policy';policy.textContent='Privacy Policy';
    policy.style.cssText='font:600 14px/1.4 system-ui;color:'+accent+';text-decoration:underline';
    text.append(policy);
  }
  if(!preference()&&!deniedHere&&!blocked()&&!/\/(privacy-policy|terms-of-service)/.test(location.pathname))open(false);
  sync();
})();
