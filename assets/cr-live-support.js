/* CodingRun Web Site V13 — public visitor client. No privileged credentials. */
(() => {
  'use strict';
  const endpoint = 'https://sqvukionjkradpmavrul.supabase.co/functions/v1/codingrun-live-support';
  const publicKey = 'sb_publishable_LUVitx7kifSkX5UbYWwtuw_I43dbew2';
  const storageKey = 'cr_support_session_v1';
  if (!window.isSecureContext || !window.crypto?.getRandomValues || document.getElementById('crls')) return;
  const root = document.createElement('aside'); root.id = 'crls'; root.hidden = true;
  // Static, authored markup only. All server data is rendered with textContent.
  root.innerHTML = `<button class="crls-launch" type="button" aria-expanded="false" aria-controls="crls-panel"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 11h8m-8 4h5"/></svg><span>Canlı Destek</span></button>
  <section id="crls-panel" class="crls-panel" aria-label="CodingRun canlı destek" hidden>
    <header class="crls-header"><div><strong>CodingRun Destek</strong><small id="crls-mode"></small></div><button type="button" class="crls-close" aria-label="Sohbeti küçült">×</button></header>
    <div class="crls-notice">Yalnızca ürün ve kullanım sorularınızı paylaşın. Dava dosyası, kimlik, müvekkil bilgisi, parola veya lisans anahtarı göndermeyin. Mesajlar destek için Supabase'de saklanır; otomatik cevap izni verirseniz uygun mesajlar OpenAI'ye iletilebilir.</div>
    <div class="crls-log" role="log" aria-label="Sohbet mesajları" aria-live="polite"></div>
    <div class="crls-status" role="status"></div>
    <div class="crls-actions"><button type="button" data-action="start">Görüşme başlat</button><button type="button" data-action="handoff" hidden>Temsilciye geç</button><button type="button" data-action="new" hidden>Yeni görüşme</button></div>
    <label class="crls-consent"><input type="checkbox" /> Mesajlarımın otomatik cevap için OpenAI'ye iletilmesine izin veriyorum (isteğe bağlı).</label>
    <form class="crls-form" hidden><textarea rows="2" maxlength="4000" placeholder="Mesajınızı yazın…" aria-label="Mesajınız" required></textarea><button type="submit">Gönder</button></form>
    <a class="crls-contact" href="https://codingrun.com.tr/#contact">Diğer iletişim seçenekleri</a>
  </section>`;
  document.body.append(root);
  const $ = s => root.querySelector(s), launch = $('.crls-launch'), panel = $('.crls-panel'), log = $('.crls-log'), notice = $('.crls-status'), consent = $('.crls-consent input'), form = $('.crls-form'), input = $('textarea'), start = $('[data-action="start"]'), handoff = $('[data-action="handoff"]'), fresh = $('[data-action="new"]');
  let mode = 'off', token = '', conversation = null, busy = false, opened = false, statusBusy = false, generation = 0, lastSignature = '', uncertain = false;
  const modes = ['manual','ai','hybrid'];
  function getStored() { try { const t = sessionStorage.getItem(storageKey); return /^[a-f0-9]{64}$/.test(t || '') ? t : ''; } catch { return ''; } }
  function saveToken(t) { try { if(t) sessionStorage.setItem(storageKey,t); else sessionStorage.removeItem(storageKey); } catch {} }
  function newToken() { return Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2,'0')).join(''); }
  async function request(payload) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 40000);
    try {
      const r = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:publicKey},body:JSON.stringify(payload),cache:'no-store',credentials:'omit',redirect:'error',signal:ctl.signal});
      const data = await r.json();
      if (!r.ok || data?.ok !== true) throw Object.assign(new Error('request_failed'),{code:typeof data?.error==='string'?data.error:'request_failed'});
      return data;
    } finally { clearTimeout(timer); }
  }
  function message(text) { notice.textContent = text; }
  function syncControls() {
    const active = conversation && conversation.status !== 'closed';
    start.hidden = !!conversation; fresh.hidden = conversation?.status !== 'closed';
    handoff.hidden = !active || conversation.handling_mode !== 'ai';
    form.hidden = !active; $('.crls-consent').hidden = !(mode==='ai'||mode==='hybrid') || (!!conversation && conversation.handling_mode !== 'ai');
    if ($('.crls-consent').hidden) consent.checked = false;
    for (const b of [start,handoff,fresh,form.querySelector('button'),input]) b.disabled = busy || uncertain || !modes.includes(mode);
    if (uncertain) { fresh.hidden=false; fresh.disabled=busy; fresh.textContent='Görüşmeyi yenile'; } else fresh.textContent='Yeni görüşme';
    $('#crls-mode').textContent = active && conversation.handling_mode==='manual' ? 'Temsilci desteği' : mode==='manual' ? 'Manuel destek' : 'Yapay zekâ / temsilci desteği';
  }
  function render(data) {
    conversation = data;
    const messages = Array.isArray(data.messages)?data.messages.slice(-200):[];
    const signature = JSON.stringify(messages.map(m=>[m.id,m.sender,m.body,m.created_at]));
    if(signature !== lastSignature){
      lastSignature=signature; log.replaceChildren();
      for(const m of messages){
        if(!['visitor','operator','ai','system'].includes(m.sender)||typeof m.body!=='string') continue;
        const item=document.createElement('div'); item.className='crls-msg '+(m.sender==='visitor'?'crls-own':'crls-other');
        const name=document.createElement('small'); name.textContent=({visitor:'Siz',operator:'Temsilci',ai:'Yapay zekâ',system:'Sistem'})[m.sender];
        const body=document.createElement('div'); body.textContent=m.body; item.append(name,body); log.append(item);
      }
      log.scrollTop=log.scrollHeight;
    }
    if(data.status==='closed') message('Görüşme sonlandırıldı. İsterseniz yeni görüşme başlatabilirsiniz.');
    else if(data.ai_status && data.ai_status!=='delivered') message(data.handoff_confirmed?'Otomatik cevap verilemedi; temsilciye yönlendirildiniz.':'Otomatik cevap alınamadı. Temsilciye geçebilir veya daha sonra kontrol edebilirsiniz.');
    else if(data.handling_mode==='manual') message('Mesajınız temsilci tarafından yanıtlanacaktır.');
    else message('Yapay zekâ yanıtları hatalı olabilir.');
    syncControls();
  }
  function clearSession(){token='';saveToken('');conversation=null;lastSignature='';log.replaceChildren();input.value='';consent.checked=false;uncertain=false;}
  function hide(){generation++;mode='off';root.hidden=true;panel.hidden=true;opened=false;launch.setAttribute('aria-expanded','false');consent.checked=false;syncControls();}
  async function checkStatus(){
    if(statusBusy||document.hidden)return; statusBusy=true; const g=generation;
    try{const s=await request({scope:'public',action:'status'});if(g!==generation)return;
      if(s.stage!=='hybrid_engine'||s.launch_locked!==false||s.messaging_enabled!==true||!modes.includes(s.mode)){if(!root.hidden)hide();return;}
      mode=s.mode;root.hidden=false;syncControls();
    }catch{if(g===generation)hide();}finally{statusBusy=false;}
  }
  function readableError(e){return ({support_unavailable:'Destek şu anda kapalı.',operator_offline:'Temsilci şu anda çevrim dışı.',daily_limit:'Günlük görüşme sınırına ulaşıldı.',message_limit:'Görüşme mesaj sınırına ulaşıldı.',rate_limit:'Lütfen birkaç saniye sonra tekrar deneyin.',conversation_closed:'Bu görüşme kapatılmış.',conversation_not_found:'Görüşme bulunamadı.'})[e.code]||'Bağlantı sorunu oluştu.';}
  async function visitor(action,body){
    if(busy||!opened||!modes.includes(mode))return; busy=true;syncControls();const g=generation;
    if(action==='start'&&!token){token=newToken();saveToken(token);}
    try{
      const p={scope:'visitor',action,visitor_token:token};if(action==='send'){p.body=body;p.ai_consent=consent.checked===true;message('Mesaj iletiliyor…');}
      const data=await request(p);if(g!==generation)return;
      uncertain=false;render(data);if(action==='send')input.value='';
    }catch(e){if(g!==generation)return;
      if(e.code==='support_unavailable'){hide();return;}
      if(e.code==='conversation_not_found'){clearSession();message('Önceki görüşme bulunamadı. Yeni görüşme başlatabilirsiniz.');}
      else if(action==='send'&&(!e.code||e.code==='request_failed'||e.code==='database_request_failed'||e.code==='server_request_failed')){uncertain=true;message('Mesajın ulaşıp ulaşmadığı doğrulanamadı. Tekrar göndermeden görüşmeyi yenileyin.');}
      else message(readableError(e));
    }finally{busy=false;syncControls();}
  }
  launch.addEventListener('click',()=>{opened=!opened;panel.hidden=!opened;launch.setAttribute('aria-expanded',String(opened));if(opened){token=token||getStored();if(token)visitor('read');else message('Merhaba! Size nasıl yardımcı olabiliriz?');syncControls();start.focus();}});
  $('.crls-close').addEventListener('click',()=>{opened=false;panel.hidden=true;launch.setAttribute('aria-expanded','false');launch.focus();});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape')$('.crls-close').click();});
  start.addEventListener('click',()=>visitor('start'));
  handoff.addEventListener('click',()=>visitor('handoff'));
  fresh.addEventListener('click',()=>{if(uncertain){visitor('read');return;}clearSession();syncControls();message('Yeni görüşme başlatabilirsiniz.');});
  form.addEventListener('submit',e=>{e.preventDefault();const text=input.value.trim();if(text&&!uncertain)visitor('send',text);});
  checkStatus();setInterval(checkStatus,60000);
  setInterval(()=>{if(opened&&token&&conversation?.status!=='closed'&&!document.hidden&&!busy&&!uncertain)visitor('read');},12000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkStatus();});
})();
