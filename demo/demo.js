(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const page = document.getElementById('demoPage');
  const validMedia = value => {
    if (typeof value !== 'string' || !/^media\/[a-zA-Z0-9_-]+\.mp4$/.test(value)) return null;
    return new URL(value, base).href;
  };
  const getGeneral = async () => {
    const r = await fetch(new URL('catalog.json', base), {cache:'no-store'});
    if (!r.ok) throw new Error('catalog');
    const data = await r.json();
    if (data.schema !== 1 || !Array.isArray(data.items)) throw new Error('schema');
    return data.items.find(x => x && x.id === 'general' && x.published === true && validMedia(x.src));
  };
  if (!page) {
    getGeneral().then(item => { if (item) document.querySelectorAll('[data-demo-link]').forEach(a => a.hidden = false); }).catch(() => {});
    return;
  }
  const video = document.getElementById('demoVideo'), pending = document.getElementById('demoPending'), caption = document.getElementById('demoCaption');
  const id = window.CODINGRUN_DEMO_CONFIG?.measurementId || '';
  const consent = document.getElementById('demoConsent'), privacy = document.getElementById('demoPrivacy');
  const key = 'cr_demo_analytics_v1';
  let allowed = false, loaded = false;
  const query = new URLSearchParams(location.search);
  // Kampanya etiketleri genel ve kişisel bilgi içermeyen değerlerle sınırlıdır.
  const clean = new URL(location.pathname, location.origin);
  for (const k of ['utm_source','utm_medium','utm_campaign','utm_content']) {
    const v = query.get(k); if (v && /^[a-z0-9_-]{1,40}$/i.test(v)) clean.searchParams.set(k,v);
  }
  const emit = (name, params={}) => { if (allowed && loaded) window.gtag('event', name, {video_id:'general', ...params}); };
  const startAnalytics = () => {
    allowed = true;
    if (loaded) return;
    loaded = true;
    window['ga-disable-'+id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js',new Date());
    window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:clean.href,page_referrer:document.referrer ? new URL(document.referrer).origin : ''});
    window.gtag('event','page_view',{page_location:clean.href});
    const s = document.createElement('script'); s.async=true; s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id); document.head.append(s);
  };
  const store = val => {try{localStorage.setItem(key,val);}catch(_){}};
  if (/^G-[A-Z0-9]+$/.test(id)) {
    privacy.hidden = false;
    let saved; try{saved=localStorage.getItem(key);}catch(_){}
    if(saved==='yes') startAnalytics(); else if(saved!=='no') consent.hidden=false;
    privacy.onclick=()=>{consent.hidden=false;};
    document.getElementById('demoAccept').onclick=()=>{store('yes');consent.hidden=true;startAnalytics();};
    document.getElementById('demoReject').onclick=()=>{allowed=false;window['ga-disable-'+id]=true;store('no');consent.hidden=true;if(loaded) location.reload();};
  }
  let started=false, completed=false, lastTime=null, watched=0;
  const milestones = new Set();
  const flush = () => { if(watched>=1){emit('cr_video_watch',{watch_seconds:Math.floor(watched)}); watched%=1;} };
  video.addEventListener('playing',()=>{if(allowed && !started){started=true;emit('cr_video_start');}lastTime=video.currentTime;});
  video.addEventListener('seeking',()=>{lastTime=null;});
  video.addEventListener('timeupdate',()=>{
    const t=video.currentTime; if(!allowed){lastTime=t;return;} if(!started && !video.paused){started=true;emit('cr_video_start');}
    if(lastTime!==null && !video.seeking && t>=lastTime && t-lastTime<=2){watched+=t-lastTime;}
    lastTime=t;
    if(Number.isFinite(video.duration) && video.duration>0) for(const p of [25,50,75]) if(t/video.duration*100>=p && !milestones.has(p)){milestones.add(p);emit('cr_video_progress',{video_percent:p});}
  });
  video.addEventListener('pause',()=>{flush();lastTime=null;});
  video.addEventListener('ended',()=>{flush();if(allowed&&!completed){completed=true;emit('cr_video_end',{video_percent:100});}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
  document.getElementById('demoContact').addEventListener('click',()=>emit('cr_demo_contact_click'));
  video.addEventListener('error',()=>{video.hidden=true;caption.hidden=true;pending.hidden=false;pending.querySelector('strong').textContent='Video şu anda oynatılamıyor.';});
  getGeneral().then(item=>{if(!item)return;video.src=validMedia(item.src);pending.hidden=true;video.hidden=false;caption.hidden=false;}).catch(()=>{});
})();
