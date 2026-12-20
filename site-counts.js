// Optional website reporting. Only fixed categories leave the page.
(() => {
  'use strict';
  const domain=location.hostname.replace(/^www\./,'');
  if(location.protocol!=='https:' || !['mmtravelmovement.com','traveldestinationsbyj.com','gohuddleup.org','maggiestreetchurch.org','nodfactorproductions.com'].includes(domain) || window.__siteCounts) return;
  window.__siteCounts=true;
  const mm=domain==='mmtravelmovement.com', nod=domain==='nodfactorproductions.com';
  const key=mm?'mmtm_cookie_consent':nod?'nfp_analytics_consent_v1':'site_counts_choice';
  const yes=nod?'granted':'accepted';
  const blocked=()=>navigator.globalPrivacyControl===true || navigator.doNotTrack==='1';
  const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
  const allowed=()=>!blocked() && read(key)===yes;
  const labels='home trips partners services resorts about planning gallery contact destinations payments cruises news resources testimonials radio music showroom artists store media booking welcome leadership ministries sermons events giving other'.split(' ');
  const known=value=>labels.includes(value)?value:'other';
  const page=location.pathname.split('/')[1].replace(/\.html$/,'')||'home';
  const map={index:'home','group-travel':'trips','whats-happening':'events',give:'giving',pay:'payments',introJ:'about',hero:'home',education:'about'};
  const area=id=>known(Object.hasOwn(map,id)?map[id]:id);
  const todayKey='site_counts_day',lastKey='site_counts_activity';
  const queue=[];
  let active=false,timer,watch;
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
    if(active||document.hidden) return;
    active=true;
    count('page-'+area(page));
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
    if(el.matches('#cookie-consent-accept,#cookie-consent-reject,#nfp-essential-only,#nfp-allow-analytics')){
      setTimeout(sync,0);return;
    }
    if(!allowed()||!e.isTrusted)return;
    if(el.id==='rpPlayBtn')return count('play');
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
  addEventListener('storage',e=>{if(!e.key||e.key===key)sync()});
  addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>document.hidden?flush():sync());
  function controls(){
    if(nod||blocked())return;
    const btn=(label,fn)=>{
      const b=document.createElement('button');b.type='button';b.textContent=label;
      b.style.cssText='background:#fff;color:#1a3144;border:1px solid #8593a0;border-radius:20px;font:600 14px/1.4 system-ui;padding:10px 18px;cursor:pointer;min-height:44px';
      b.onclick=fn;return b;
    };
    const settings=btn('Analytics choices',()=>open(true));
    settings.style.cssText='font:inherit;font-size:13px;color:inherit;background:none;border:none;text-decoration:underline;padding:10px 14px;cursor:pointer;min-height:44px';
    const foot=document.querySelector('footer')||document.body;
    foot.append(settings);
    function open(focus){
      if(document.getElementById('counts-choice'))return;
      const box=document.createElement('aside');box.id='counts-choice';box.setAttribute('aria-label','Optional website analytics');
      box.style.cssText='position:fixed;bottom:14px;left:14px;z-index:2147483600;width:min(375px,calc(100vw - 28px));max-height:55vh;overflow:auto;box-sizing:border-box;padding:18px;background:white;color:#1a3144;border:1px solid #ccd4d8;border-radius:16px;box-shadow:0 8px 30px #11223326;text-align:left;font:14px/1.45 system-ui';
      box.textContent='May we count visits, sections viewed and link clicks? We use browser storage and share counts with Ascend AI NOW for up to 30 days. You can change this in Analytics choices.';
      const choose=value=>{
        try{localStorage.setItem(key,value)}catch{}
        box.remove();sync();if(focus)settings.focus();
      };
      const actions=document.createElement('div');actions.style.cssText='display:flex;gap:10px;margin-top:12px;flex-wrap:wrap';
      const no=btn('Decline',()=>choose('rejected'));
      actions.append(no,btn('Allow analytics',()=>choose(yes)));box.append(actions);document.body.append(box);
      if(focus)no.focus();
    }
    if(!mm&&!read(key))open(false);
  }
  const init=()=>{controls();sync()};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
