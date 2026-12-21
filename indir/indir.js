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
        AKRIM_UYAP: { icon: 'akrim_uyap_ikon.png', sub: 'UYAP dekont ve makbuz indirme merkezi' },
    };
    // V11: tabloda olmayan programda logo ve kısa açıklama imzalı listeden (Lisans Yöneticisi 2.2.2 "Logo" alanı)
    const OKICON = v => typeof v === 'string' && v.length <= 90000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) ? v : '';
    const OKSUB = v => typeof v === 'string' ? v.trim().slice(0, 80) : '';
    function legacyMeta(x) {
        const m = META[x.id];
        if (m) return { ...m, sub: OKSUB(x.sub) || m.sub, customIcon: OKICON(x.icon_data) };
        return { icon: '../favicon.ico', sub: OKSUB(x.sub), customIcon: OKICON(x.icon_data) };
    }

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
            .map(x => ({ ...x, ...legacyMeta(x), family: fam }));
    }

    // CodingRun katalog v1: bağımsız yayınlar; eski imzalı listeler değişmez.
    // Eski imzalı listelere ayrılmış kimlikler (V11: META'ya eklenen AKRIM_UYAP katalogda da yayınlanabilir)
    const RESERVED = new Set(['TAHKIMGATE', 'IMZAGATE', 'AKRIM', 'AKRIM_SC', 'AKRIM_KEP', 'AKRIM_EVRAK']);
    const CATALOG = 'codingrun_katalog.json';
    const repoAsset = /^https:\/\/github\.com\/3n1h1y\/CodingRun\/releases\/download\/cr-publish-[a-z0-9-]+\/[a-zA-Z0-9._-]+\.(zip|exe)$/i;
    async function loadCatalog() {
        const r = await fetch(CATALOG + '?t=' + Date.now(), { cache: 'no-store' });
        if (r.status === 404) return [];
        if (!r.ok) throw new Error('catalog');
        const p = await r.json();
        if (p.schema !== 1 || !Array.isArray(p.items)) throw new Error('catalog schema');
        const seen = new Set();
        return p.items.filter(x => {
            if (!x || typeof x.id !== 'string' || !/^[A-Z][A-Z0-9_]{1,39}$/.test(x.id) || RESERVED.has(x.id) || seen.has(x.id) ||
                typeof x.name !== 'string' || !x.name.trim() || typeof x.category !== 'string' || !x.category.trim() ||
                typeof x.version !== 'string' || !/^\d+\.\d+\.\d+(?:\.\d+)?$/.test(x.version) ||
                !repoAsset.test(String(x.url || '')) || !/^[a-f0-9]{64}$/.test(String(x.sha256 || '')) ||
                !Number.isSafeInteger(x.size) || x.size <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) ||
                !Array.isArray(x.notes) || !x.notes.every(n => typeof n === 'string')) return false;
            seen.add(x.id); return true;
        }).map(x => ({...x, family: 'catalog', sub: x.sub || (META[x.id] || {}).sub || '',
            icon: typeof x.icon === 'string' && /^[a-z0-9_]+_ikon\.png$/.test(x.icon) ? x.icon : (META[x.id] || {}).icon || '../favicon.ico',
            customIcon: typeof x.icon_data === 'string' && x.icon_data.length <= 90000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(x.icon_data) ? x.icon_data : ''}));
    }
    function renderCatalog(items, legacy) {
        const ids = new Set(legacy.map(x => String(x.id).toLowerCase()));
        const groups = new Map();
        const accepted = items.filter(x => !ids.has(x.id.toLowerCase()));
        accepted.forEach(x => { if (!groups.has(x.category)) groups.set(x.category, []); groups.get(x.category).push(x); });
        const root = document.getElementById('dlGroups');
        groups.forEach((entries, name) => {
            const group = document.createElement('div'); group.className = 'dl-group';
            const head = document.createElement('header'); head.className = 'dl-group-head';
            const h = document.createElement('h2'); h.textContent = name; head.append(h);
            const ol = document.createElement('ol'); ol.className = 'dl-list'; ol.append(...entries.map(row));
            group.append(head, ol); root.append(group);
        });
        return accepted;
    }
    // V15: ortak Gate ürün logoları; imzalı listeler ve katalog içerikleri değiştirilmez.
    const GATE_LOGOS = new Map([
        ['TAHKIMGATE','tahkimgate'], ['TAHKIMGATESERVER','tahkimgate'],
        ['IMZAGATE','imzagate'], ['IMZAGATESERVER','imzagate'],
        ['OFISGATE','ofisgate'], ['OFISGATESERVER','ofisgate']
    ]);
    const gateKey = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const gateLogo = p => GATE_LOGOS.get(gateKey(p.id)) || GATE_LOGOS.get(gateKey(p.name));
    function row(p) {
        const li = tpl.content.firstElementChild.cloneNode(true);
        const img = li.querySelector('.dl-ic');
        const official = gateLogo(p);
        img.src = official ? '../assets/' + official + '_logo.svg' : p.customIcon || (p.icon.startsWith('..') ? p.icon : '../assets/' + p.icon);
        if (official) {
            img.addEventListener('error', () => {
                img.addEventListener('error', () => { img.src = '../favicon.ico'; }, { once: true });
                img.src = '../assets/' + official + '_ikon.png';
            }, { once: true });
        } else {
            img.addEventListener('error', () => { img.src = '../favicon.ico'; }, { once: true });
        }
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
        li.dataset.crProductId=String(p.id);
        li.dataset.crVersion=String(p.version);
        return li;
    }

    const catalogResult = loadCatalog().then(items => ({items}), () => ({items: [], failed: true}));
    Promise.allSettled(Object.keys(FAMILIES).map(load)).then(async res => {
        const all = res.flatMap(r => r.status === 'fulfilled' ? r.value : []);
        document.querySelectorAll('.dl-list').forEach(ol => {
            const fams = ol.dataset.list.split(' ');
            const items = all.filter(p => fams.includes(p.family));
            ol.replaceChildren(...(items.length ? items.map(row) : [Object.assign(document.createElement('li'), { className: 'dl-empty', textContent: 'Bu grupta şu an indirilebilir sürüm yok.' })]));
        });
        const legacyFailed = res.some(r => r.status === 'rejected');
        const catalog = await catalogResult;
        const extra = renderCatalog(catalog.items, all);
        const combined = all.concat(extra);
        const failed = legacyFailed || catalog.failed;
        const last = combined.map(p => p.date).sort().pop();
        pulse.classList.toggle('ok', !failed && combined.length > 0);
        pulse.classList.toggle('err', failed && !combined.length);
        pulseText.textContent = combined.length ? (combined.length + ' program · son güncelleme ' + fmtDate(last) + (failed ? ' · bazı listeler alınamadı' : ''))
            : (failed ? 'Sürüm listesi şu an alınamadı. Birazdan yeniden deneyin.' : 'Henüz yayınlanmış sürüm yok.');
        if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ block: 'center' }); }
    });
})();
