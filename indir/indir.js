// İndirme Merkezi: aile başına imzalı sürüm listesini okur ve satırları çizer. Listeleri Lisans Yöneticileri
// "Sürüm Yayınla" ile bu klasöre yazar (tahkimgate_surumler.json, imzagate_surumler.json, akrim_surumler.json).
// İmza denetimi programların kendisinde yapılır; sayfa yalnızca gösterir.
(() => {
    const FAMILIES = { tg: 'tahkimgate_surumler.json', ig: 'imzagate_surumler.json', akrim: 'akrim_surumler.json' };
    // Listede yalnız ad / sürüm / adres bulunur; ikon ve kısa açıklama burada tutulur.
    const META = {
        TAHKIMGATE: { icon: 'tahkimgate_ikon.png', sub: 'Büro içi tahkim portalı' },
        IMZAGATE: { icon: 'imzagate_ikon.png', sub: 'Ofis içi UYAP ve e-imza sunucusu' },
        AKRIM: { icon: 'akrim_ikon.png', sub: 'Ara karar ve rapor indirme merkezi' },
        AKRIM_SC: { icon: 'akrim_sc_ikon.png', sub: 'Sigorta şirketi cevabı indirme merkezi' },
        AKRIM_KEP: { icon: 'akrim_kep_ikon.png', sub: 'KEP karar indirme merkezi' },
        AKRIM_EVRAK: { icon: 'akrim_evrak_ikon.png', sub: 'Sigorta evrakı indirme merkezi' },
    };
    const SAFE_URL = /^https:\/\/(github\.com\/3n1h1y\/CodingRun\/releases\/download\/|objects\.githubusercontent\.com\/)/;
    const tpl = document.getElementById('rowTpl');
    const pulse = document.getElementById('dlPulse');
    const pulseText = document.getElementById('dlPulseText');

    const fmtSize = n => n ? (n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace('.', ',') + ' MB' : '';
    const fmtDate = s => {
        const d = new Date(s + 'T12:00:00');
        return isNaN(d) ? s : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    };

    async function load(fam) {
        const r = await fetch(FAMILIES[fam] + '?t=' + Date.now(), { cache: 'no-store' });
        if (r.status === 404) return [];                    // bu aile için henüz sürüm yayınlanmadı
        if (!r.ok) throw new Error(fam);
        const env = await r.json();
        const p = (env && env.payload) || {};
        if (p.type !== 'releases') return [];
        return (p.items || []).filter(x => x && SAFE_URL.test(String(x.url || '')))
            .map(x => ({ ...x, ...(META[x.id] || { icon: '../favicon.ico', sub: '' }), family: fam }));
    }

    function row(p) {
        const li = tpl.content.firstElementChild.cloneNode(true);
        li.querySelector('.dl-ic').src = p.icon.startsWith('..') ? p.icon : '../assets/' + p.icon;
        li.querySelector('.dl-name').textContent = p.name;
        li.querySelector('.dl-sub').textContent = p.sub || '';
        li.querySelector('.dl-ver b').textContent = 'Sürüm ' + p.version;
        li.querySelector('.dl-ver span').textContent = fmtDate(p.date);
        const a = li.querySelector('.dl-btn');
        a.href = p.url;
        a.setAttribute('aria-label', p.name + ' ' + p.version + ' sürümünü indir');
        a.querySelector('small').textContent = fmtSize(p.size);
        const ul = li.querySelector('.dl-notes-list');
        (p.notes || []).forEach(t => { const i = document.createElement('li'); i.textContent = t; ul.appendChild(i); });
        li.querySelector('.dl-hash code').textContent = p.sha256 || '';
        const cp = li.querySelector('.dl-copy');
        cp.addEventListener('click', async () => {
            try { await navigator.clipboard.writeText(p.sha256); cp.classList.add('done'); setTimeout(() => cp.classList.remove('done'), 1500); } catch (e) { /* pano kapalı */ }
        });
        const anchor = String(p.id).toLowerCase();
        if (location.hash === '#' + anchor) { li.querySelector('.dl-more').open = true; li.classList.add('dl-target'); }
        li.id = anchor;
        return li;
    }

    Promise.allSettled(Object.keys(FAMILIES).map(load)).then(res => {
        const all = res.flatMap(r => r.status === 'fulfilled' ? r.value : []);
        document.querySelectorAll('.dl-list').forEach(ol => {
            const fams = ol.dataset.list.split(' ');
            const items = all.filter(p => fams.includes(p.family));
            ol.replaceChildren(...(items.length ? items.map(row) : [Object.assign(document.createElement('li'), { className: 'dl-empty', textContent: 'Bu grupta şu an indirilebilir sürüm yok.' })]));
        });
        const failed = res.some(r => r.status === 'rejected');
        const last = all.map(p => p.date).sort().pop();
        pulse.classList.toggle('ok', !failed && all.length > 0);
        pulse.classList.toggle('err', failed && !all.length);
        pulseText.textContent = all.length ? (all.length + ' program · son güncelleme ' + fmtDate(last))
            : (failed ? 'Sürüm listesi şu an alınamadı. Birazdan yeniden deneyin.' : 'Henüz yayınlanmış sürüm yok.');
        if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ block: 'center' }); }
    });
})();
