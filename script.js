(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const TIMEZONE = 'Asia/Kolkata';

  /* ---------- Split text into animated characters ---------- */
  $$('.split').forEach((el) => {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    let ci = 0;
    const splitNode = (node, parent) => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { parent.appendChild(document.createTextNode(' ')); return; }
          const word = document.createElement('span');
          word.className = 'word';
          [...part].forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'char';
            c.textContent = ch;
            c.style.setProperty('--ci', ci++);
            word.appendChild(c);
          });
          parent.appendChild(word);
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const clone = node.cloneNode(false);
        [...node.childNodes].forEach((n) => splitNode(n, clone));
        parent.appendChild(clone);
      }
    };
    $$('.line', el).forEach((line) => {
      const frag = document.createDocumentFragment();
      [...line.childNodes].forEach((n) => splitNode(n, frag));
      line.textContent = '';
      line.appendChild(frag);
      line.setAttribute('aria-hidden', 'true');
    });
  });

  /* ---------- Preloader ---------- */
  const preloader = $('.preloader');
  const startSite = () => {
    $$('.hero-in').forEach((el, i) => el.style.setProperty('--d', `${0.35 + i * 0.12}s`));
    requestAnimationFrame(() => {
      root.classList.add('hero-ready');
      $('.hero-title')?.classList.add('is-in');
    });
    startTerminal();
    startRotator();
  };

  if (root.classList.contains('is-loading') && !reduceMotion) {
    const countEl = $('.preloader-count span');
    const bar = $('.preloader-bar i');
    const dur = 1400;
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      countEl.textContent = Math.round(eased * 100);
      bar.style.width = `${eased * 100}%`;
      if (p < 1) return requestAnimationFrame(step);
      preloader.classList.add('is-done');
      setTimeout(() => { root.classList.remove('is-loading'); startSite(); }, 450);
      try { sessionStorage.setItem('seen', '1'); } catch (e) {}
    };
    requestAnimationFrame(step);
  } else {
    root.classList.remove('is-loading');
    startSite();
  }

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

  /* ---------- Nav: scrolled state, hide on scroll down, progress ---------- */
  const nav = $('.nav');
  const progress = $('.progress i');
  let lastY = window.scrollY;
  const menu = $('#mobile-menu');
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 24);
    const goingDown = y > lastY && y > 400;
    if (menu.hidden) nav.classList.toggle('is-hidden', goingDown);
    lastY = y;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty('--p', max > 0 ? y / max : 0);
    updateStack();
    updateProcess();
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Theme ---------- */
  $('.theme-toggle')?.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') ||
      (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    const next = current === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    readColors();
  });

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('.menu-toggle');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    nav.classList.remove('is-hidden');
  };
  menuBtn?.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* ---------- Nav sliding pill + active section ---------- */
  const navLinks = $('.nav-links');
  const links = $$('a', navLinks);
  const pill = document.createElement('span');
  pill.className = 'nav-pill';
  navLinks.prepend(pill);
  const movePill = (a) => {
    if (!a) { pill.style.opacity = '0'; return; }
    pill.style.opacity = '1';
    pill.style.left = `${a.offsetLeft}px`;
    pill.style.width = `${a.offsetWidth}px`;
  };
  let activeLink = null;
  links.forEach((a) => a.addEventListener('mouseenter', () => movePill(a)));
  navLinks.addEventListener('mouseleave', () => movePill(activeLink));
  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      activeLink = links.find((l) => l.getAttribute('href') === `#${e.target.id}`) || null;
      links.forEach((l) => l.classList.toggle('is-active', l === activeLink));
      movePill(activeLink);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.map((l) => $(l.getAttribute('href'))).filter(Boolean).forEach((s) => sectionObs.observe(s));

  /* ---------- Text scramble ---------- */
  const glyphs = '!<>-_\\/[]{}—=+*^?#01';
  const scramble = (el) => {
    if (reduceMotion || el.dataset.done) return;
    el.dataset.done = '1';
    const final = el.textContent;
    let frame = 0;
    const total = 26;
    const run = () => {
      el.textContent = [...final].map((ch, i) => {
        if (ch === ' ') return ' ';
        return frame / total > i / final.length ? ch : glyphs[(Math.random() * glyphs.length) | 0];
      }).join('');
      if (++frame <= total) requestAnimationFrame(run); else el.textContent = final;
    };
    run();
  };

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal');
  const groups = new Map();
  reveals.forEach((el) => {
    const parent = el.parentElement;
    const i = groups.get(parent) || 0;
    el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
    groups.set(parent, i + 1);
  });
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      if (entry.target.hasAttribute('data-scramble')) scramble(entry.target);
      revealObs.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  if (reduceMotion) reveals.forEach((el) => el.classList.add('is-in'));
  else reveals.forEach((el) => revealObs.observe(el));

  // Elements that animate in on view but are not .reveal
  const inObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); inObs.unobserve(e.target); } });
  }, { threshold: 0.25 });
  $$('.project, .contact-title').forEach((el) => (reduceMotion ? el.classList.add('is-in') : inObs.observe(el)));

  /* ---------- Counters ---------- */
  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion) { el.textContent = target + suffix; return; }
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / 1800, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 4))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { runCounter(e.target); countObs.unobserve(e.target); } });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach((c) => countObs.observe(c));

  /* ---------- Terminal typing ---------- */
  function startTerminal() {
    const out = $('.terminal-body code');
    if (!out) return;
    const script = [
      { type: true, parts: [['$ ', 't-prompt'], ['shakkeer consult --client "you"', 't-cmd']] },
      { parts: [['› Discovery call ......... ', 't-dim'], ['booked', 't-ok']] },
      { parts: [['› Architecture audit ..... ', 't-dim'], ['done', 't-ok']] },
      { parts: [['› Core Web Vitals ........ ', 't-dim'], ['41 → 98', 't-val']] },
      { parts: [['› Cloud spend ............ ', 't-dim'], ['-38%', 't-val']] },
      { parts: [['› Tracking coverage ...... ', 't-dim'], ['100%', 't-val']] },
      { parts: [['› Conversion rate ........ ', 't-dim'], ['+2.4×', 't-val']] },
      { parts: [['', '']] },
      { parts: [['✔ Roadmap ready. Shipping in 2-week sprints.', 't-ok']] },
    ];
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const render = (html, cursor) => { out.innerHTML = html + (cursor ? '<span class="t-cursor"></span>' : ''); };
    const lineHTML = (parts) => parts.map(([t, c]) => `<span class="${c}">${esc(t)}</span>`).join('');

    if (reduceMotion) {
      render(script.map((l) => lineHTML(l.parts)).join('\n') + '\n<span class="t-prompt">$ </span>', true);
      return;
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const play = async () => {
      let html = '';
      for (const line of script) {
        if (line.type) {
          const [[p, pc], [cmd, cc]] = line.parts;
          const prefix = `${html}<span class="${pc}">${esc(p)}</span>`;
          for (let i = 1; i <= cmd.length; i++) {
            render(`${prefix}<span class="${cc}">${esc(cmd.slice(0, i))}</span>`, true);
            await wait(38 + Math.random() * 40);
          }
          html = `${prefix}<span class="${cc}">${esc(cmd)}</span>\n`;
          await wait(420);
        } else {
          html += `${lineHTML(line.parts)}\n`;
          render(html, true);
          await wait(260);
        }
      }
      render(`${html}<span class="t-prompt">$ </span>`, true);
      await wait(5200);
      play();
    };
    play();
  }

  /* ---------- Rotating audience word ---------- */
  function startRotator() {
    const el = $('.rotator-text');
    if (!el || reduceMotion) return;
    const words = ['startups', 'SMEs', 'SaaS founders', 'D2C brands', 'growing teams'];
    let w = 0;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const loop = async () => {
      await wait(2200);
      const cur = words[w];
      for (let i = cur.length; i >= 0; i--) { el.textContent = cur.slice(0, i); await wait(40); }
      w = (w + 1) % words.length;
      const next = words[w];
      for (let i = 1; i <= next.length; i++) { el.textContent = next.slice(0, i); await wait(70); }
      loop();
    };
    loop();
  }

  /* ---------- Hero particle network ---------- */
  const canvas = $('.hero-canvas');
  let colors = { line: '217,178,111', dot: '217,178,111' };
  function readColors() {
    const light = root.getAttribute('data-theme') === 'light' ||
      (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: light)').matches);
    colors = light ? { line: '165,122,47', dot: '90,73,232' } : { line: '217,178,111', dot: '242,213,155' };
  }
  readColors();
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    let w, h, dpr, pts = [], running = true;
    const mouse = { x: -9999, y: -9999 };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.offsetWidth; h = canvas.offsetHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp((w * h) / 16000, 28, 90));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.6,
      }));
    };
    resize();
    window.addEventListener('resize', resize);
    canvas.parentElement.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    canvas.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      if (running) requestAnimationFrame(draw);
    }).observe(canvas);
    const LINK = 130;
    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        const dx = mouse.x - p.x, dy = mouse.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 180) { p.vx += (dx / d) * 0.012; p.vy += (dy / d) * 0.012; }
        p.vx *= 0.99; p.vy *= 0.99;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp < 0.12) { p.vx += (Math.random() - 0.5) * 0.05; p.vy += (Math.random() - 0.5) * 0.05; }
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      }
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = `rgba(${colors.line},${(1 - d / LINK) * 0.35})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (md < 180) {
          ctx.strokeStyle = `rgba(${colors.dot},${(1 - md / 180) * 0.5})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
        ctx.fillStyle = `rgba(${colors.dot},0.8)`;
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ---------- Stacking case-study cards ---------- */
  const workList = $('.work-list');
  const projects = $$('.project');
  const wide = window.matchMedia('(min-width: 900px)');
  projects.forEach((p, i) => p.style.setProperty('--stack', i));
  function updateStack() {
    if (!wide.matches || reduceMotion || workList.classList.contains('is-filtered')) {
      projects.forEach((p) => { p.style.transform = ''; p.style.filter = ''; });
      return;
    }
    projects.forEach((p, i) => {
      const next = projects[i + 1];
      if (!next) { p.style.transform = ''; p.style.filter = ''; return; }
      const stickTop = 110 + i * 18;
      const nr = next.getBoundingClientRect().top;
      const prog = clamp((p.offsetHeight + stickTop - nr) / p.offsetHeight, 0, 1);
      p.style.transform = `scale(${1 - prog * 0.06})`;
      p.style.filter = `brightness(${1 - prog * 0.35})`;
    });
  }

  /* ---------- Process progress line ---------- */
  const processTrack = $('.process-track');
  const processLine = $('.process-line');
  const steps = $$('.process-grid li');
  function updateProcess() {
    if (!processTrack) return;
    const r = processTrack.getBoundingClientRect();
    const vh = window.innerHeight;
    const lp = reduceMotion ? 1 : clamp((vh * 0.75 - r.top) / (r.height + vh * 0.2), 0, 1);
    processLine.style.setProperty('--lp', lp);
    steps.forEach((s, i) => s.classList.toggle('is-active', lp >= i / steps.length + 0.02 || lp === 1));
  }

  /* ---------- Filters ---------- */
  const filters = $$('.filter');
  filters.forEach((btn) => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filters.forEach((b) => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
    workList.classList.toggle('is-filtered', f !== 'all');
    projects.forEach((p) => {
      const show = f === 'all' || p.dataset.cat.split(' ').includes(f);
      p.classList.toggle('is-hidden', !show);
      if (show) p.classList.add('is-in');
    });
    updateStack();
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
    try { await navigator.clipboard.writeText(email); showToast('Email copied to clipboard'); }
    catch { showToast(email); }
  });

  onScroll();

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
    const lines = ['Hi, I’m Shakkeer 👋', 'Let’s build something great.', 'Need a CTO on call?', 'Code + growth, one person.', 'Say hi — I reply fast.'];
    let line = 0;

    hint.textContent = finePointer ? 'Move your cursor · click me' : 'Tap me · scroll';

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

    let greeted = false;
    let visible = false;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !greeted) {
        greeted = true;
        setTimeout(() => { say(lines[0]); beHappy(); line = 1; }, 700);
      }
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
      const bob = Math.sin(now / 900) * 1.5;
      const lift = stage.classList.contains('is-happy') ? 4 : 0;

      head.setAttribute('transform', `translate(${cx * 10} ${cy * 6 + bob + nod}) rotate(${cx * 5 + nod * 0.4} 200 300)`);
      hair.setAttribute('transform', `translate(${cx * 3} ${cy * 1.5})`);
      glasses.setAttribute('transform', `translate(${cx * 2.5} ${cy * 1.5})`);
      brows.setAttribute('transform', `translate(${cx * 2} ${Math.min(0, cy * 3) - lift})`);
      body.setAttribute('transform', `translate(${cx * 3} ${bob * 0.3})`);
      pupils.forEach((p) => p.setAttribute('transform', `translate(${cx * 5.5} ${(cy + scrollV * 0.6) * 3})`));
      requestAnimationFrame(frame);
    }
  })();

  if (!finePointer || reduceMotion) return;

  /* ---------- Custom cursor ---------- */
  document.body.classList.add('has-cursor');
  const ring = $('.cursor');
  const dot = $('.cursor-dot');
  const label = $('.cursor-label');
  let mx = -100, my = -100, rx = -100, ry = -100;
  window.addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
  });
  document.addEventListener('pointerleave', () => { ring.classList.add('is-hidden'); dot.classList.add('is-hidden'); });
  document.addEventListener('pointerenter', () => { ring.classList.remove('is-hidden'); dot.classList.remove('is-hidden'); });
  const follow = () => {
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    requestAnimationFrame(follow);
  };
  follow();
  document.addEventListener('pointerover', (e) => {
    const labelled = e.target.closest('[data-cursor]');
    const interactive = e.target.closest('a, button, summary, .arch .node');
    ring.classList.toggle('is-label', !!labelled);
    ring.classList.toggle('is-hover', !labelled && !!interactive);
    label.textContent = labelled ? labelled.dataset.cursor : '';
  });

  /* ---------- Magnetic buttons ---------- */
  $$('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.2}px, ${y * 0.3}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  /* ---------- Card tilt + spotlight ---------- */
  $$('.tilt').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
      card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 6}deg) rotateY(${(px - 0.5) * 6}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });

  /* ---------- Hero terminal parallax ---------- */
  const term = $('.terminal');
  const hero = $('.hero');
  hero.addEventListener('pointermove', (e) => {
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    term.style.transform = `perspective(1200px) rotateY(${-8 + x * 10}deg) rotateX(${4 - y * 8}deg)`;
  });
  hero.addEventListener('pointerleave', () => { term.style.transform = ''; });
})();
