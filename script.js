document.addEventListener('DOMContentLoaded', () => {
    const navbar = document.getElementById('navbar');
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');
    const navItems = document.querySelectorAll('.nav-item');

    // Mobil menü
    menuToggle.addEventListener('click', () => {
        const open = navLinks.classList.toggle('show');
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
        navLinks.classList.remove('show');
        menuToggle.setAttribute('aria-expanded', 'false');
    }));

    // Kaydırınca gölge ve aktif menü
    const sections = document.querySelectorAll('section[id]');
    const onScroll = () => {
        navbar.classList.toggle('scrolled', window.scrollY > 40);
        let current = 'hero';
        sections.forEach(s => { if (window.scrollY >= s.offsetTop - 120) current = s.id; });
        navItems.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + current));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Program filtresi
    const filterBtns = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('#projectsGrid .project-card');
    filterBtns.forEach(btn => btn.addEventListener('click', () => {
        const f = btn.dataset.filter;
        filterBtns.forEach(b => b.classList.toggle('active', b === btn));
        cards.forEach(c => { c.hidden = !(f === 'all' || c.dataset.cat === f); });
    }));

    // Nasıl çalışır: program seçimi (#nasil-akrim gibi bağlantılar doğrudan o programı açar)
    const nc = document.getElementById('ncGrid');
    if (nc) {
        const tabs = [...nc.querySelectorAll('[data-nc]')];
        const sec = (id, kaydir) => {
            if (!tabs.some(b => b.dataset.nc === id)) return;
            tabs.forEach(b => {
                const on = b.dataset.nc === id;
                b.setAttribute('aria-selected', on ? 'true' : 'false');
                b.tabIndex = on ? 0 : -1;
                document.getElementById('nasil-' + b.dataset.nc).hidden = !on;
                if (on && nc.querySelector('.nc-list').scrollWidth > nc.querySelector('.nc-list').clientWidth) {
                    const l = nc.querySelector('.nc-list'); l.scrollLeft = b.offsetLeft - l.offsetLeft - 24;
                }
            });
            if (kaydir) document.getElementById('nasil-calisir').scrollIntoView();
        };
        tabs.forEach((b, i) => {
            b.addEventListener('click', () => { sec(b.dataset.nc); history.replaceState(null, '', '#nasil-' + b.dataset.nc); });
            b.addEventListener('keydown', e => {
                const y = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
                if (!y) return;
                e.preventDefault();
                const h = tabs[(i + y + tabs.length) % tabs.length]; h.focus(); h.click();
            });
        });
        document.querySelectorAll('[data-nasil]').forEach(a => a.addEventListener('click', e => {
            e.preventDefault(); sec(a.dataset.nasil, true); history.replaceState(null, '', '#nasil-' + a.dataset.nasil);
        }));
        const adresten = () => { const m = /^#nasil-(.+)$/.exec(location.hash); if (m && m[1] !== 'calisir') { sec(m[1], true); return true; } return false; };
        if (!adresten()) sec('tahkimgate');
        window.addEventListener('hashchange', adresten);
    }

    // Ekran görüntüsünü büyüt
    const lb = document.getElementById('lightbox');
    if (lb) {
        const lbImg = lb.querySelector('img');
        const closeLb = () => { lb.hidden = true; lbImg.removeAttribute('src'); };
        document.querySelectorAll('a.zoom').forEach(a => a.addEventListener('click', (e) => {
            e.preventDefault();
            lbImg.src = a.getAttribute('href');
            lbImg.alt = a.querySelector('img')?.alt || '';
            lb.hidden = false;
        }));
        lb.addEventListener('click', closeLb);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) closeLb(); });
    }

    // İletişim formu (Formspree)
    const form = document.getElementById('codingrun-form');
    const ok = document.getElementById('formSuccess');
    const err = document.getElementById('formError');
    const btn = document.getElementById('submitBtn');
    if (form) form.addEventListener('submit', async (e) => {
        e.preventDefault();
        ok.hidden = true; err.hidden = true;
        btn.disabled = true;
        try {
            const res = await fetch(form.dataset.formspree, {
                method: 'POST',
                body: new FormData(form),
                headers: { 'Accept': 'application/json' }
            });
            if (!res.ok) throw new Error('Gönderim başarısız');
            form.reset();
            ok.hidden = false;
        } catch (_) {
            err.hidden = false;
        } finally {
            btn.disabled = false;
        }
    });
});

// Programlardan gelen bağlantılar (ör. #akrim-sc): sayfa yüklendikten sonra hedefe yeniden kaydır.
// Görseller ve kartlar yüklenince sayfa uzadığından tarayıcının ilk atlaması yanlış yerde kalabiliyor.
window.addEventListener('load', () => {
    if (location.hash.length < 2) return;
    let el = null;
    try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; }
    if (!el) return;
    const go = () => el.scrollIntoView({ block: 'start' });
    setTimeout(go, 60);
    setTimeout(go, 700);
});
