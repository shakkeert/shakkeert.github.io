(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const TIMEZONE = 'Asia/Kolkata';

  /* ---------- Hero entrance (the only one on the page) ---------- */
  $$('.hero-in').forEach((el, i) => el.style.setProperty('--d', `${i * 0.06}s`));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('hero-ready')));

  /* ---------- Year & clock ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
  const clock = $('.clock');
  const tick = () => {
    try {
      clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TIMEZONE }).format(new Date());
    } catch (e) { clock.parentElement.hidden = true; }
  };
  if (clock) { tick(); setInterval(tick, 15000); }

  /* ---------- Nav: solid background once scrolled ---------- */
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Theme (CSS default is dark, so no attribute means dark) ---------- */
  $('.theme-toggle')?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  const menu = $('#mobile-menu');
  const menuBtn = $('.menu-toggle');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    nav.classList.toggle('is-scrolled', open || window.scrollY > 8);
  };
  menuBtn?.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* ---------- Active section in nav ---------- */
  const links = $$('.nav-links a');
  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.map((l) => $(l.getAttribute('href'))).filter(Boolean).forEach((s) => sectionObs.observe(s));

  /* ---------- Case study filters ---------- */
  const projects = $$('.project');
  const filters = $$('.filter');
  filters.forEach((btn) => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filters.forEach((b) => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
    projects.forEach((p) => p.classList.toggle('is-hidden', !(f === 'all' || p.dataset.cat.split(' ').includes(f))));
  }));

  /* ---------- FAQ: one open at a time ---------- */
  const faqs = $$('.faq-list details');
  faqs.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ---------- Copy email ---------- */
  const toast = $('.toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
  };
  $('.copy-email')?.addEventListener('click', async (e) => {
    const email = e.currentTarget.dataset.email;
    try { await navigator.clipboard.writeText(email); showToast('Email copied'); }
    catch { showToast(email); }
  });

  /* ---------- Interactive avatar ---------- */
  (() => {
    const stage = $('.avatar-stage');
    if (!stage) return;
    const svg = $('.avatar', stage);
    const head = $('.av-head', svg);
    const hair = $('.av-hair', svg);
    const body = $('.av-body', svg);
    const brows = $('.av-brows', svg);
    const glasses = $('.av-glasses', svg);
    const pupils = $$('.av-pupil', svg);
    const eyes = $$('.av-eye', svg);
    const mouth = $('.av-mouth', svg);
    const bubble = $('.avatar-bubble', stage);
    const hint = $('.avatar-hint', stage);
    const MOUTH = {
      calm: 'M184,256 Q200,268 216,256 Q200,261 184,256 Z',
      happy: 'M181,254 Q200,257 219,254 Q200,280 181,254 Z',
    };
    const lines = ['Hi, I’m Shakkeer', 'Need a CTO on call?', 'Code and growth, one person', 'I reply within a business day'];
    let line = 0;

    hint.textContent = finePointer ? 'Click to say hi' : 'Tap to say hi';

    let tx = 0, ty = 0, cx = 0, cy = 0, lastInput = 0, scrollV = 0, lastScroll = window.scrollY, nod = 0;
    let bubbleTimer, happyTimer;

    const lookAt = (clientX, clientY) => {
      const r = svg.getBoundingClientRect();
      const ox = r.left + r.width / 2;
      const oy = r.top + r.height * 0.42;
      tx = clamp((clientX - ox) / (window.innerWidth / 2), -1, 1);
      ty = clamp((clientY - oy) / (window.innerHeight / 2), -1, 1);
      lastInput = performance.now();
    };

    const say = (text) => {
      bubble.textContent = text;
      bubble.classList.add('is-visible');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('is-visible'), 2600);
    };
    const beHappy = () => {
      mouth.setAttribute('d', MOUTH.happy);
      stage.classList.add('is-happy');
      clearTimeout(happyTimer);
      happyTimer = setTimeout(() => {
        mouth.setAttribute('d', MOUTH.calm);
        stage.classList.remove('is-happy');
      }, 2400);
    };

    stage.addEventListener('click', (e) => {
      lookAt(e.clientX, e.clientY);
      say(lines[line]);
      line = (line + 1) % lines.length;
      beHappy();
      hint.textContent = '';
    });

    if (reduceMotion) return;

    window.addEventListener('pointermove', (e) => lookAt(e.clientX, e.clientY), { passive: true });
    window.addEventListener('pointerdown', (e) => lookAt(e.clientX, e.clientY), { passive: true });
    window.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      if (t) lookAt(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      scrollV = clamp((y - lastScroll) / 30, -1, 1);
      lastScroll = y;
    }, { passive: true });

    const blink = () => {
      eyes.forEach((el) => el.setAttribute('transform', 'translate(0 173.7) scale(1 0.1)'));
      setTimeout(() => eyes.forEach((el) => el.removeAttribute('transform')), 130);
      setTimeout(blink, 2200 + Math.random() * 3200);
    };
    setTimeout(blink, 1800);

    let visible = false;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestAnimationFrame(frame);
    }, { threshold: 0.4 }).observe(stage);

    function frame(now) {
      if (!visible) return;
      if (now - lastInput > 2500) {
        tx = Math.sin(now / 1700) * 0.45;
        ty = Math.sin(now / 2300) * 0.25;
      }
      scrollV *= 0.9;
      nod += (scrollV * 6 - nod) * 0.12;
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      const lift = stage.classList.contains('is-happy') ? 4 : 0;

      head.setAttribute('transform', `translate(${cx * 10} ${cy * 6 + nod}) rotate(${cx * 5 + nod * 0.4} 200 300)`);
      hair.setAttribute('transform', `translate(${cx * 3} ${cy * 1.5})`);
      glasses.setAttribute('transform', `translate(${cx * 2.5} ${cy * 1.5})`);
      brows.setAttribute('transform', `translate(${cx * 2} ${Math.min(0, cy * 3) - lift})`);
      body.setAttribute('transform', `translate(${cx * 3} 0)`);
      pupils.forEach((p) => p.setAttribute('transform', `translate(${cx * 5.5} ${(cy + scrollV * 0.6) * 3})`));
      requestAnimationFrame(frame);
    }
  })();
})();
