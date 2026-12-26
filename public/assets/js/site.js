/* Lmouja — interactions & motion. No dependencies. */
(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* ---------- Page curtain transitions ---------- */
  const curtain = $('.curtain');
  if (curtain) {
    window.addEventListener('pageshow', (e) => { if (e.persisted) curtain.classList.remove('is-leave'); });
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const url = new URL(a.href, location.href);
      if (a.target === '_blank' || url.origin !== location.origin || a.hasAttribute('download')) return;
      if (url.pathname === location.pathname && url.hash) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      curtain.classList.add('is-leave');
      setTimeout(() => { location.href = url.href; }, 600);
    });
  }

  /* ---------- Nav: scrolled state + hide on scroll down ---------- */
  const nav = $('.nav');
  let lastY = window.scrollY;
  const onNavScroll = () => {
    const y = window.scrollY;
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 20);
      const goingDown = y > lastY && y > 400;
      nav.classList.toggle('is-hidden', goingDown && !document.body.classList.contains('no-scroll'));
    }
    lastY = y;
  };

  /* ---------- Mobile menu ---------- */
  const menu = $('.menu');
  const openBtn = $('.nav__toggle');
  const closeBtn = $('.menu__close');
  const setMenu = (open) => {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    openBtn && openBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('no-scroll', open);
    if (open) closeBtn && closeBtn.focus(); else openBtn && openBtn.focus();
  };
  openBtn && openBtn.addEventListener('click', () => setMenu(true));
  closeBtn && closeBtn.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) setMenu(false); });
  menu && $$('a', menu).forEach((a) => a.addEventListener('click', () => { menu.classList.remove('is-open'); document.body.classList.remove('no-scroll'); }));

  /* ---------- Split headline into words ---------- */
  $$('[data-split]').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.textContent = p; inner.style.setProperty('--i', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          if (child.classList.contains('pop')) { child.style.setProperty('--i', i++); return; }
          walk(child);
        }
      });
    };
    walk(el);
    el.classList.add('split');
  });

  /* ---------- Reveal on scroll ---------- */
  $$('[data-stagger]').forEach((g) => Array.from(g.children).forEach((c, i) => c.style.setProperty('--i', i)));
  const revealTargets = $$('[data-reveal], [data-stagger], [data-split], .mask-reveal, .course__photo, .coach__photo, .wordmark, .bars, [data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    // Clipped elements (clip-path) never report as intersecting, so watch a proxy element for them.
    const proxyOf = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = proxyOf.get(en.target) || en.target;
        el.classList.add('is-in');
        if (el.hasAttribute('data-count')) countUp(el);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    revealTargets.forEach((el) => {
      if (el.classList.contains('mask-reveal') && el.parentElement) {
        proxyOf.set(el.parentElement, el);
        io.observe(el.parentElement);
      } else io.observe(el);
    });
  } else {
    revealTargets.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Count-up numbers ---------- */
  function countUp(el) {
    const target = el.getAttribute('data-count');
    const num = parseFloat(target.replace(/,/g, ''));
    if (isNaN(num)) return;
    const decimals = (target.split('.')[1] || '').length;
    const useComma = target.includes(',');
    const dur = 1600; const t0 = performance.now();
    const fmt = (v) => { const s = v.toFixed(decimals); return useComma ? Number(s).toLocaleString('en-US', { minimumFractionDigits: decimals }) : s; };
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(num * e);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = target;
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Parallax / scroll-linked motion ---------- */
  const parallax = $$('[data-parallax]');
  const scaleCards = $$('[data-scale]');
  const scaleImgs = $$('[data-scale-img]');
  const vh = () => window.innerHeight;
  let ticking = false;
  const update = () => {
    ticking = false;
    const h = vh();
    if (!reduce) {
      parallax.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax) || 1;
        const r = (el.parentElement || el).getBoundingClientRect();
        if (r.bottom < -200 || r.top > h + 200) return;
        const center = r.top + r.height / 2 - h / 2;
        const y = center * (speed - 1) * 0.5;
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });
      scaleCards.forEach((el) => {
        const r = el.getBoundingClientRect();
        const mode = el.dataset.scale;
        let p;
        if (mode === 'in') { p = 1 - Math.min(1, Math.max(0, (r.top - h * 0.2) / (h * 0.7))); }
        else { p = 1 - Math.min(1, Math.max(0, (r.top - h * 0.15) / (h * 0.75))); }
        const s = 0.9 + 0.1 * p;
        el.style.transform = `scale(${s.toFixed(4)})`;
      });
      scaleImgs.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > h) return;
        const p = Math.min(1, Math.max(0, 1 - (r.top + r.height / 2) / (h + r.height / 2)));
        img.style.setProperty('--s', (1.08 - 0.08 * p).toFixed(4));
      });
    }
    onNavScroll();
  };
  const requestUpdate = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  update();

  /* ---------- Segmented controls (pill follows selection) ---------- */
  const placePill = (seg) => {
    const pill = $('.seg__pill', seg);
    const active = $('.seg__btn[aria-pressed="true"]', seg);
    if (!pill || !active) return;
    pill.style.width = active.offsetWidth + 'px';
    pill.style.height = active.offsetHeight + 'px';
    pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  };
  $$('.seg').forEach((seg) => {
    placePill(seg);
    window.addEventListener('resize', () => placePill(seg));
    document.fonts && document.fonts.ready.then(() => placePill(seg));
  });

  /* Lesson filter */
  $$('[data-filter-group]').forEach((seg) => {
    const grid = document.getElementById(seg.dataset.filterGroup);
    $$('.seg__btn', seg).forEach((btn) => btn.addEventListener('click', () => {
      $$('.seg__btn', seg).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      placePill(seg);
      const f = btn.dataset.filter;
      $$('[data-level]', grid).forEach((card) => {
        const show = f === 'all' || card.dataset.level === f;
        if (show && card.hidden) { card.hidden = false; card.animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' }); }
        else if (!show) card.hidden = true;
      });
      grid.dispatchEvent(new Event('railreset'));
    }));
  });

  /* Pricing toggle */
  $$('[data-price-toggle]').forEach((seg) => {
    const scope = document.getElementById(seg.dataset.priceToggle) || document;
    $$('.seg__btn', seg).forEach((btn) => btn.addEventListener('click', () => {
      $$('.seg__btn', seg).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      placePill(seg);
      const mode = btn.dataset.mode;
      $$('[data-price-stay]', scope).forEach((el) => {
        el.textContent = mode === 'lessons' ? el.dataset.priceLessons : el.dataset.priceStay;
        el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
      });
      $$('[data-note-stay]', scope).forEach((el) => { el.textContent = mode === 'lessons' ? el.dataset.noteLessons : el.dataset.noteStay; });
    }));
  });

  /* ---------- FAQ accordion ---------- */
  $$('.faq__item').forEach((item) => {
    const q = $('.faq__q', item);
    q && q.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      const list = item.parentElement;
      $$('.faq__item', list).forEach((o) => { if (o !== item) { o.classList.remove('is-open'); $('.faq__q', o).setAttribute('aria-expanded', 'false'); } });
      item.classList.toggle('is-open', open);
      q.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Horizontal track (carousel) ---------- */
  $$('[data-track]').forEach((wrap) => {
    const track = $('.track', wrap.closest('section') || document);
    const prev = $('[data-prev]', wrap);
    const next = $('[data-next]', wrap);
    const count = $('[data-count-label]', wrap);
    if (!track) return;
    const cards = Array.from(track.children);
    const shown = () => cards.filter((c) => !c.hidden);
    const step = () => shown()[0].getBoundingClientRect().width + 20;
    const idx = () => Math.round(track.scrollLeft / step());
    const sync = () => {
      const total = shown().length;
      const i = Math.min(total - 1, idx());
      const pad = (n) => String(n).padStart(2, '0');
      if (count) {
        // Card rails show several cards at once, so they count a range: 01–03 / 08
        const fit = count.dataset.countLabel === 'range' ? Math.max(1, Math.floor((track.clientWidth + 21) / step())) : 1;
        const last = Math.min(total, i + fit);
        const label = `${pad(i + 1)}${last > i + 1 ? `–${pad(last)}` : ''} / ${pad(total)}`;
        if (count.textContent !== label) count.textContent = label;
      }
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      requestUpdate();
    };
    prev && prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    next && next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    track.addEventListener('railreset', () => { track.scrollLeft = 0; sync(); });
    track.addEventListener('dragstart', (e) => e.preventDefault());
    sync();
    // drag to scroll (mouse)
    let down = false, sx = 0, sl = 0, moved = false;
    track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; });
    window.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; track.classList.add('is-dragging'); } track.scrollLeft = sl - dx; });
    window.addEventListener('pointerup', () => { if (!down) return; down = false; track.classList.remove('is-dragging'); if (moved) { const i = idx(); track.scrollTo({ left: i * step(), behavior: 'smooth' }); } });
  });

  /* ---------- Back to top ---------- */
  $$('[data-top]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }));

  /* ---------- Booking: preselect + compose email (no third-party backend) ---------- */
  const form = $('#book-form');
  if (form) {
    const params = new URLSearchParams(location.search);
    const plan = params.get('plan');
    if (plan) { const r = form.querySelector(`input[name="plan"][value="${CSS.escape(plan)}"]`); if (r) r.checked = true; }
    const today = new Date().toISOString().slice(0, 10);
    $$('input[type="date"]', form).forEach((d) => { d.min = today; });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      const planEl = form.querySelector('input[name="plan"]:checked');
      const lines = [
        `Name: ${d.get('name')}`,
        `Email: ${d.get('email')}`,
        `Plan: ${planEl ? planEl.dataset.label : ''}`,
        `Arrival: ${d.get('arrival')}`,
        `Nights / sessions: ${d.get('nights')}`,
        `Surfers: ${d.get('people')}`,
        `Level: ${d.get('level')}`,
        '',
        `${d.get('notes') || ''}`,
      ];
      const subject = `Booking request: ${planEl ? planEl.dataset.label : 'Lesson'}`;
      const href = `mailto:hello@lmouja.ma?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      const text = `${subject}\n\n${lines.join('\n')}`.trim();
      const status = $('#book-status');
      if (status) { status.textContent = 'Request ready. Your email app is opening with everything filled in.'; status.classList.add('status-ok'); }
      const submit = form.querySelector('button[type="submit"]');
      if (submit) {
        submit.classList.add('is-sent');
        $$('.btn__label span', submit).forEach((s) => { s.textContent = 'Request ready'; });
        const dotUse = $('.btn__dot use', submit);
        if (dotUse) dotUse.setAttribute('href', dotUse.getAttribute('href').replace(/#.*/, '#check'));
      }
      showToast({ name: String(d.get('name') || '').trim().split(/\s+/)[0], plan: planEl ? planEl.dataset.label : 'booking', text });
      setTimeout(() => { window.location.href = href; }, 450);
    });
  }

  /* ---------- Toast ---------- */
  function showToast({ name, plan, text }) {
    const toast = $('#book-toast');
    if (!toast) return;
    const n = $('[data-toast-name]', toast); if (n) n.textContent = name || 'surfer';
    const p = $('[data-toast-plan]', toast); if (p) p.textContent = plan;
    const wa = $('[data-toast-wa]', toast); if (wa) wa.href = `https://wa.me/212528200418?text=${encodeURIComponent(text)}`;
    const copy = $('[data-toast-copy]', toast);
    if (copy) copy.onclick = async () => {
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
      catch { copy.textContent = 'Copy failed'; }
    };
    clearTimeout(toast._t);
    toast.hidden = false;
    toast.classList.remove('is-shown');
    void toast.offsetWidth;
    toast.classList.add('is-shown');
    const hide = () => { toast.classList.remove('is-shown'); toast._t = setTimeout(() => { toast.hidden = true; }, 700); };
    const close = $('[data-toast-close]', toast); if (close) close.onclick = hide;
    const timer = $('.toast__timer', toast);
    if (timer) timer.onanimationend = hide;
  }

  /* ---------- Year ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
