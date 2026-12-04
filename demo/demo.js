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
  const emit = (name, params={}) => window.CRAnalytics?.emit(name,{video_id:'general',...params});
  let started=false, completed=false, lastTime=null, watched=0;
  const milestones = new Set();
  const flush = () => { if(watched>=1){emit('cr_video_watch',{watch_seconds:Math.floor(watched)}); watched%=1;} };
  video.addEventListener('playing',()=>{if(window.CRAnalytics?.allowed() && !started){started=true;emit('cr_video_start');}lastTime=video.currentTime;});
  video.addEventListener('seeking',()=>{lastTime=null;});
  video.addEventListener('timeupdate',()=>{
    const t=video.currentTime; if(!window.CRAnalytics?.allowed()){lastTime=t;return;} if(!started && !video.paused){started=true;emit('cr_video_start');}
    if(lastTime!==null && !video.seeking && t>=lastTime && t-lastTime<=2){watched+=t-lastTime;}
    lastTime=t;
    if(Number.isFinite(video.duration) && video.duration>0) for(const p of [25,50,75]) if(t/video.duration*100>=p && !milestones.has(p)){milestones.add(p);emit('cr_video_progress',{video_percent:p});}
  });
  video.addEventListener('pause',()=>{flush();lastTime=null;});
  video.addEventListener('ended',()=>{flush();if(window.CRAnalytics?.allowed()&&!completed){completed=true;emit('cr_video_end',{video_percent:100});}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
  document.getElementById('demoContact').addEventListener('click',()=>emit('cr_demo_contact_click'));
  video.addEventListener('error',()=>{video.hidden=true;caption.hidden=true;pending.hidden=false;pending.querySelector('strong').textContent='Video şu anda oynatılamıyor.';});
  getGeneral().then(item=>{if(!item)return;video.src=validMedia(item.src);pending.hidden=true;video.hidden=false;caption.hidden=false;}).catch(()=>{});
})();
