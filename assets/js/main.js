(() => {
  const doc = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  doc.classList.add('js');

  /* Page-load sequence */
  const start = () => requestAnimationFrame(() => doc.classList.add('is-loaded'));
  const heroImg = document.querySelector('.hero-media img');
  if (heroImg && !heroImg.complete) {
    heroImg.addEventListener('load', start, { once: true });
    setTimeout(start, 1200); // never wait too long on slow connections
  } else {
    start();
  }

  /* Hero idle loop runs only while the hero is on screen and the tab is visible */
  const hero = document.querySelector('.hero');
  if (hero && !reduceMotion) {
    let onScreen = true;
    const sync = () => hero.classList.toggle('is-live', onScreen && !document.hidden);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', sync);
    sync();
  }

  /* Header: solid background after scrolling */
  const header = document.querySelector('.site-header');
  const mobileSupport = document.querySelector('.mobile-support');
  const onScroll = () => {
    const y = window.scrollY;
    header && header.classList.toggle('is-scrolled', y > 24);
    mobileSupport && mobileSupport.classList.toggle('is-on', y > window.innerHeight * 0.6);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu */
  const toggle = document.querySelector('.menu-toggle');
  if (toggle) {
    const close = () => { doc.classList.remove('menu-open'); toggle.setAttribute('aria-expanded', 'false'); };
    toggle.addEventListener('click', () => {
      const open = doc.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', close));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }

  /* Scroll reveal */
  const revealables = document.querySelectorAll('.reveal, .reveal-img');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    revealables.forEach(el => io.observe(el));
  } else {
    revealables.forEach(el => el.classList.add('is-visible'));
  }

  /* Count-up stats */
  const counters = document.querySelectorAll('[data-count]');
  const fmt = n => n.toLocaleString('ar-EG');
  const runCount = el => {
    const target = Number(el.dataset.count);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    if (reduceMotion) { el.textContent = prefix + fmt(target) + suffix; return; }
    const t0 = performance.now(), dur = 1600;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + fmt(Math.round(target * eased)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  counters.forEach(el => setTimeout(() => runCount(el), el.closest('.hero') ? 900 : 0));

  /* Timeline line fills as you scroll */
  const timeline = document.querySelector('.timeline');
  if (timeline && !reduceMotion) {
    const fill = timeline.querySelector('.line-fill');
    const update = () => {
      const r = timeline.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.7 - r.top) / r.height));
      fill.style.setProperty('--progress', p.toFixed(3));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
  } else if (timeline) {
    timeline.querySelector('.line-fill').style.setProperty('--progress', 1);
  }

  /* Video thumbnails: fall back to a titled card if the image can't load */
  document.querySelectorAll('.video img').forEach(img => {
    const fail = () => img.closest('.video').classList.add('no-thumb');
    img.addEventListener('error', fail, { once: true });
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* Video modal (YouTube loads only after a click) */
  const modal = document.querySelector('.modal');
  let lastFocus = null;
  const openVideo = (id, title) => {
    if (!modal) { window.open('https://www.youtube.com/watch?v=' + id, '_blank', 'noopener'); return; }
    lastFocus = document.activeElement;
    modal.querySelector('.modal-frame').innerHTML =
      `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${title.replace(/"/g, '&quot;')}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    modal.querySelector('.modal-title').textContent = title;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-close').focus();
  };
  const closeVideo = () => {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setTimeout(() => { modal.querySelector('.modal-frame').innerHTML = ''; }, 400);
    lastFocus && lastFocus.focus();
  };
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-video]');
    if (trigger) { e.preventDefault(); openVideo(trigger.dataset.video, trigger.dataset.title || ''); }
    if (e.target.closest('.modal-close, .modal-backdrop')) closeVideo();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeVideo();
    if (e.key === 'Tab' && modal && modal.classList.contains('is-open')) {
      // keep focus inside the dialog
      const f = modal.querySelectorAll('button, iframe');
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* Works filters */
  const filters = document.querySelectorAll('.filter');
  const works = document.querySelectorAll('.work[data-cat]');
  const status = document.querySelector('.filter-status');
  filters.forEach(btn => btn.addEventListener('click', () => {
    const cat = btn.dataset.filter;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    let shown = 0;
    works.forEach(w => {
      const match = cat === 'all' || w.dataset.cat === cat;
      w.classList.toggle('is-hidden', !match);
      if (match) {
        shown++;
        if (!reduceMotion) {
          w.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
            { duration: 450, delay: Math.min(shown, 8) * 40, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        }
      }
    });
    if (status) status.textContent = `${shown} عمل`;
  }));

  /* Copy bio (press kit) */
  const toast = document.querySelector('.toast');
  document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const text = document.getElementById(btn.dataset.copy).innerText.trim();
    try { await navigator.clipboard.writeText(text); } catch (_) {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      document.execCommand('copy'); t.remove();
    }
    if (toast) { toast.textContent = 'تم نسخ النبذة'; toast.classList.add('is-on'); setTimeout(() => toast.classList.remove('is-on'), 1800); }
  }));

  /* Footer year */
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
