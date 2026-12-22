(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const TIMEZONE = 'Asia/Kolkata';

  /* ---------- Hero entrance ---------- */
  $$('.hero-in').forEach((el, i) => el.style.setProperty('--d', `${i * 0.07}s`));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('hero-ready')));

  /* ---------- Scroll reveals ---------- */
  const reveals = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const revObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });
    reveals.forEach((el) => revObs.observe(el));
  }

  /* ---------- Scroll progress & nav border ---------- */
  const nav = $('.nav');
  const progressBar = $('.read-progress span');
  const onScroll = () => {
    const y = window.scrollY;
    nav?.classList.toggle('is-scrolled', y > 8);
    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Year, live IST clock & working-hours note ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const clocks = $$('.clock');
  const availText = $('.availability-text');
  const updateTime = () => {
    try {
      const now = new Date();
      const timeStr = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: TIMEZONE,
      }).format(now);
      clocks.forEach((c) => { c.textContent = timeStr; });

      if (availText) {
        const parts = new Intl.DateTimeFormat('en-US', {
          weekday: 'short',
          hour: 'numeric',
          hour12: false,
          timeZone: TIMEZONE,
        }).formatToParts(now);
        const day = parts.find((p) => p.type === 'weekday')?.value || '';
        const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
        const isWeekday = !['Sat', 'Sun'].includes(day);
        const inHours = isWeekday && hour >= 9 && hour < 19;
        availText.textContent = inHours
          ? 'Typically online now'
          : 'Away — replies next business day';
      }
    } catch (e) {
      if (availText) availText.textContent = 'Replies within 1 business day';
    }
  };
  if (clocks.length || availText) {
    updateTime();
    setInterval(updateTime, 15000);
  }

  /* ---------- Theme toggle (light editorial default) ---------- */
  const themeMeta = $('meta[name="theme-color"]');
  $('.theme-toggle')?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    if (themeMeta) themeMeta.setAttribute('content', next === 'dark' ? '#111110' : '#f6f5f0');
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  const menu = $('#mobile-menu');
  const menuBtn = $('.menu-toggle');
  const setMenu = (open) => {
    if (!menu || !menuBtn) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    nav?.classList.toggle('is-scrolled', open || window.scrollY > 8);
  };
  menuBtn?.addEventListener('click', () => setMenu(menu.hidden));
  if (menu) {
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu && !menu.hidden) {
      setMenu(false);
      menuBtn?.focus();
    }
  });

  /* ---------- Active section indicator ---------- */
  const navLinks = $$('.nav-links a');
  if ('IntersectionObserver' in window && navLinks.length) {
    const sectionObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((l) => {
          l.classList.toggle('is-active', l.getAttribute('href') === `#${e.target.id}`);
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    navLinks.map((l) => $(l.getAttribute('href'))).filter(Boolean).forEach((s) => sectionObs.observe(s));
  }

  /* ---------- Toast helper ---------- */
  const toast = $('.toast');
  let toastTimer;
  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  };

  /* ---------- Copy direct email ---------- */
  $('.copy-email')?.addEventListener('click', async (e) => {
    const email = e.currentTarget.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast('Email copied to clipboard');
    } catch {
      showToast(email);
    }
  });

  /* ---------- Case study filters ---------- */
  const cases = $$('.case-card');
  const filters = $$('.filter');
  filters.forEach((btn) => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filters.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    cases.forEach((card) => {
      const cats = (card.dataset.cat || '').split(/\s+/);
      card.classList.toggle('is-hidden', !(f === 'all' || cats.includes(f)));
    });
  }));

  /* ---------- FAQ accordion (single open) ---------- */
  const faqs = $$('.faq-list details');
  faqs.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach((other) => { if (other !== d) other.open = false; });
  }));

  /* ---------- Pre-fill service from Services/Work links ---------- */
  const briefForm = $('#brief-form');
  const briefSuccess = $('#brief-success');
  const nameInput = $('#bf-name');

  $$('[data-prefill-service]').forEach((link) => {
    link.addEventListener('click', () => {
      const target = link.dataset.prefillService;
      if (!briefForm) return;
      const radio = briefForm.querySelector(`input[name="service"][value="${target}"]`);
      if (radio) radio.checked = true;
      if (briefSuccess && !briefSuccess.hidden) {
        briefSuccess.hidden = true;
        briefForm.hidden = false;
      }
      setTimeout(() => nameInput?.focus({ preventScroll: true }), 550);
    });
  });

  /* ---------- Interactive Project Brief Form ---------- */
  if (briefForm && briefSuccess) {
    const emailInput = $('#bf-email');
    const companyInput = $('#bf-company');
    const timelineInput = $('#bf-timeline');
    const messageInput = $('#bf-message');
    const charCount = $('#char-count');
    const errName = $('#err-name');
    const errEmail = $('#err-email');
    const errMessage = $('#err-message');
    const previewEl = $('#brief-preview');
    const mailtoLink = $('#brief-mailto');
    const copyBtn = $('#brief-copy');
    const editBtn = $('#brief-edit');
    let lastFormatted = '';

    const updateCount = () => {
      if (charCount && messageInput) {
        charCount.textContent = `${messageInput.value.length} / ${messageInput.maxLength || 800}`;
      }
    };
    messageInput?.addEventListener('input', () => {
      updateCount();
      if (messageInput.value.trim().length >= 10) {
        messageInput.classList.remove('is-invalid');
        if (errMessage) errMessage.textContent = '';
      }
    });
    updateCount();

    nameInput?.addEventListener('input', () => {
      if (nameInput.value.trim()) {
        nameInput.classList.remove('is-invalid');
        if (errName) errName.textContent = '';
      }
    });

    const isEmailValid = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    emailInput?.addEventListener('input', () => {
      if (isEmailValid(emailInput.value.trim())) {
        emailInput.classList.remove('is-invalid');
        if (errEmail) errEmail.textContent = '';
      }
    });

    briefForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const company = companyInput.value.trim();
      const timeline = timelineInput.value;
      const service = briefForm.querySelector('input[name="service"]:checked')?.value || 'General inquiry';
      const message = messageInput.value.trim();

      if (!name) {
        nameInput.classList.add('is-invalid');
        errName.textContent = 'Please enter your name.';
        valid = false;
      } else {
        nameInput.classList.remove('is-invalid');
        errName.textContent = '';
      }

      if (!isEmailValid(email)) {
        emailInput.classList.add('is-invalid');
        errEmail.textContent = 'Please enter a valid email address.';
        valid = false;
      } else {
        emailInput.classList.remove('is-invalid');
        errEmail.textContent = '';
      }

      if (message.length < 10) {
        messageInput.classList.add('is-invalid');
        errMessage.textContent = 'Please share a quick summary (at least 10 characters).';
        valid = false;
      } else {
        messageInput.classList.remove('is-invalid');
        errMessage.textContent = '';
      }

      if (!valid) {
        const firstInvalid = briefForm.querySelector('.is-invalid');
        firstInvalid?.focus();
        return;
      }

      const lines = [
        `Engagement: ${service}`,
        `Name: ${name}`,
        `Email: ${email}`,
        company ? `Company / URL: ${company}` : null,
        `Timeline: ${timeline}`,
        '',
        'Project details:',
        message,
      ].filter((line) => line !== null);

      lastFormatted = lines.join('\n');
      const subject = `Project inquiry — ${service} (${name})`;
      previewEl.textContent = lastFormatted;
      mailtoLink.href = `mailto:shakkeert@live.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lastFormatted)}`;

      briefForm.hidden = true;
      briefSuccess.hidden = false;
      showToast('Project brief prepared');
    });

    editBtn?.addEventListener('click', () => {
      briefSuccess.hidden = true;
      briefForm.hidden = false;
      nameInput?.focus();
    });

    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(lastFormatted);
        showToast('Brief copied to clipboard');
      } catch {
        showToast('Select the brief text to copy');
      }
    });
  }

  /* ---------- GitHub-inspired Horizontal Career Contribution Chart ---------- */
  (() => {
    const matrixEl = $('#contrib-matrix');
    if (!matrixEl) return;

    const totalEl = $('#contrib-total');
    const periodEl = $('#ci-period');
    const badgeEl = $('#ci-badge');
    const summaryEl = $('#ci-summary');
    const rolesEl = $('#ci-roles');
    const milestoneEl = $('#ci-milestone');
    const filterBtn = $('#ci-filter-btn');
    const resetBtn = $('#ci-reset-btn');
    const statusEl = $('#contrib-status');
    const timelineItems = $$('#career-timeline .tl-item');

    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const BANDS = [
      { label: 'Jan–Feb', months: [1, 2] },
      { label: 'Mar–Apr', months: [3, 4] },
      { label: 'May–Jun', months: [5, 6] },
      { label: 'Jul–Aug', months: [7, 8] },
      { label: 'Sep–Oct', months: [9, 10] },
      { label: 'Nov–Dec', months: [11, 12] },
    ];
    const LEVEL_LABELS = ['Break / pre-career', 'Foundation', 'Systems', 'Leadership', 'Dual role'];

    const ROLES = [
      {
        title: 'Co-founder & CTO',
        org: 'Dockcode Infotech',
        place: 'Kozhikode, Kerala',
        start: [2021, 7],
        end: [2026, 12],
        level: 3,
      },
      {
        title: 'Tech lead',
        org: 'Migobucks Technologies',
        place: 'Kochi, Kerala',
        start: [2024, 1],
        end: [2025, 7],
        level: 3,
      },
      {
        title: 'IT engineer & web developer',
        org: 'Albidaa Group of Companies',
        place: 'Doha, Qatar',
        start: [2017, 3],
        end: [2022, 4],
        level: 2,
      },
      {
        title: 'Full-stack developer',
        org: 'Bixzed Technology',
        place: 'Kerala',
        start: [2016, 8],
        end: [2017, 3],
        level: 2,
      },
      {
        title: 'Technical support specialist',
        org: 'Raaz IT Solutions WLL',
        place: 'Kerala',
        start: [2016, 5],
        end: [2016, 7],
        level: 1,
      },
      {
        title: 'PHP developer',
        org: 'Meridian Solutions Inc',
        place: 'Kerala',
        start: [2015, 1],
        end: [2016, 3],
        level: 1,
      },
      {
        title: 'Web developer',
        org: 'Decs Technologies',
        place: 'Calicut, Kerala',
        start: [2014, 5],
        end: [2014, 12],
        level: 1,
      },
      {
        title: 'First commit — Library Genie',
        org: 'CUSAT · Orell Honeycomb',
        place: 'Internship',
        start: [2014, 4],
        end: [2014, 4],
        level: 1,
      },
    ];

    const MILESTONES = {
      '2014-4': 'First commit — built Library Genie for Orell Honeycomb at CUSAT.',
      '2017-3': 'Relocated to Doha, Qatar to join Albidaa Group of Companies.',
      '2021-7': 'Co-founded Dockcode Infotech in Kozhikode as CTO.',
      '2024-1': 'Stepped in as Tech lead at Migobucks while leading Dockcode.',
      '2026-12': 'Present — actively booking advisory and build engagements for Q1 2027.',
    };

    const toYM = (y, m) => y * 12 + m;
    const rolesForMonth = (y, m) => {
      const idx = toYM(y, m);
      return ROLES.filter((r) => idx >= toYM(r.start[0], r.start[1]) && idx <= toYM(r.end[0], r.end[1]));
    };

    const levelForRoles = (list) => {
      if (!list.length) return 0;
      if (list.length >= 2) return 4;
      return list[0].level;
    };

    const START_YEAR = 2014;
    const END_YEAR = 2026;
    const YEARS = [];
    for (let y = START_YEAR; y <= END_YEAR; y += 1) YEARS.push(y);

    let totalActive = 0;
    const yearData = {};

    YEARS.forEach((y) => {
      const seenRoles = new Map();
      let activeCount = 0;
      let peakLevel = 0;
      const yearMilestones = [];

      for (let m = 1; m <= 12; m += 1) {
        const activeRoles = rolesForMonth(y, m);
        const lv = levelForRoles(activeRoles);
        const ms = MILESTONES[`${y}-${m}`] || null;
        if (activeRoles.length) {
          activeCount += 1;
          totalActive += 1;
        }
        if (lv > peakLevel) peakLevel = lv;
        activeRoles.forEach((r) => {
          const id = `${r.title}|${r.org}`;
          if (!seenRoles.has(id)) seenRoles.set(id, r);
        });
        if (ms) yearMilestones.push(`${MONTHS[m - 1]} ${y}: ${ms}`);
      }

      yearData[y] = {
        year: y,
        activeCount,
        peakLevel,
        roles: [...seenRoles.values()],
        milestones: yearMilestones,
      };
    });

    if (totalEl) {
      totalEl.textContent = `${totalActive} active months · ${START_YEAR}–${END_YEAR}`;
    }

    let selectedYear = END_YEAR;
    let filteredYear = null;
    let activeCellBtn = null;

    const getBandData = (y, band) => {
      const seenRoles = new Map();
      const milestones = [];
      let activeMonths = 0;
      let peakLevel = 0;

      band.months.forEach((m) => {
        const activeRoles = rolesForMonth(y, m);
        const lv = levelForRoles(activeRoles);
        const ms = MILESTONES[`${y}-${m}`] || null;
        if (activeRoles.length) activeMonths += 1;
        if (lv > peakLevel) peakLevel = lv;
        activeRoles.forEach((r) => {
          const id = `${r.title}|${r.org}`;
          if (!seenRoles.has(id)) seenRoles.set(id, r);
        });
        if (ms) milestones.push(`${MONTHS[m - 1]} ${y}: ${ms}`);
      });

      return {
        label: band.label,
        activeMonths,
        lv: peakLevel,
        roles: [...seenRoles.values()],
        milestone: milestones[0] || null,
      };
    };

    const renderRoles = (list, levelOverride) => {
      rolesEl.innerHTML = '';
      if (!list.length) {
        const li = document.createElement('li');
        li.innerHTML = '<i class="gh-swatch" data-lv="0"></i><div><b>Career break / pre-career</b><span>No active role logged for this period</span></div>';
        rolesEl.appendChild(li);
        return;
      }
      list.forEach((r) => {
        const li = document.createElement('li');
        const lv = list.length >= 2 && levelOverride === 4 ? 4 : r.level;
        const swatch = document.createElement('i');
        swatch.className = 'gh-swatch';
        swatch.setAttribute('data-lv', String(lv));
        const info = document.createElement('div');
        const b = document.createElement('b');
        b.textContent = r.title;
        const span = document.createElement('span');
        span.textContent = `${r.org} · ${r.place}`;
        info.append(b, span);
        li.append(swatch, info);
        rolesEl.appendChild(li);
      });
    };

    const syncYearHighlights = () => {
      $$('.contrib-year', matrixEl).forEach((btn) => {
        btn.classList.toggle('is-selected', Number(btn.dataset.year) === selectedYear);
      });
      $$('.contrib-cell', matrixEl).forEach((cell) => {
        cell.classList.toggle('is-year-selected', Number(cell.dataset.year) === selectedYear);
      });
    };

    const showYearDetail = (y) => {
      const data = yearData[y];
      if (!data) return;
      periodEl.textContent = String(y);
      badgeEl.textContent = LEVEL_LABELS[data.peakLevel];
      badgeEl.classList.toggle('is-peak', data.peakLevel >= 3);
      summaryEl.textContent = `${data.activeCount} of 12 active months · ${data.roles.length} ${data.roles.length === 1 ? 'role' : 'roles'} logged in ${y}.`;
      renderRoles(data.roles, data.peakLevel);
      if (data.milestones.length) {
        milestoneEl.hidden = false;
        milestoneEl.innerHTML = `<strong>Milestone</strong>${data.milestones[0]}`;
      } else {
        milestoneEl.hidden = true;
      }
      filterBtn.textContent = filteredYear === y ? `Showing ${y} (clear)` : `Filter timeline to ${y}`;
    };

    const showBandDetail = (y, bData) => {
      periodEl.textContent = `${bData.label} ${y}`;
      badgeEl.textContent = LEVEL_LABELS[bData.lv];
      badgeEl.classList.toggle('is-peak', bData.lv >= 3);
      summaryEl.textContent = bData.activeMonths
        ? `${bData.activeMonths} of 2 active months · ${bData.roles.length} ${bData.roles.length === 1 ? 'role' : 'roles'} in ${bData.label} ${y}.`
        : `No active role recorded in ${bData.label} ${y}.`;
      renderRoles(bData.roles, bData.lv);
      if (bData.milestone) {
        milestoneEl.hidden = false;
        milestoneEl.innerHTML = `<strong>Milestone</strong>${bData.milestone}`;
      } else {
        milestoneEl.hidden = true;
      }
      filterBtn.textContent = filteredYear === y ? `Showing ${y} (clear)` : `Filter timeline to ${y}`;
    };

    const applyTimelineFilter = (y) => {
      filteredYear = y;
      timelineItems.forEach((item) => {
        if (!y) {
          item.classList.remove('is-hidden');
          return;
        }
        const years = (item.dataset.years || '').split(/\s+/);
        item.classList.toggle('is-hidden', !years.includes(String(y)));
      });
      if (y) {
        selectedYear = y;
        resetBtn.hidden = false;
        statusEl.textContent = `Filtered ledger to ${y}`;
        filterBtn.textContent = `Showing ${y} (clear)`;
      } else {
        resetBtn.hidden = true;
        statusEl.textContent = 'Select a year to filter the ledger below';
        filterBtn.textContent = `Filter timeline to ${selectedYear}`;
      }
      syncYearHighlights();
    };

    // Build top year header row (2014 → 2026)
    const frag = document.createDocumentFragment();
    const yearRow = document.createElement('div');
    yearRow.className = 'contrib-years-row';
    yearRow.appendChild(document.createElement('span')); // corner spacer

    YEARS.forEach((y) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'contrib-year';
      btn.dataset.year = String(y);
      btn.textContent = String(y);
      if (y === END_YEAR) btn.classList.add('is-current', 'is-selected');
      btn.setAttribute('aria-label', `Select year ${y} (${yearData[y].activeCount} active months)`);
      btn.addEventListener('click', () => {
        selectedYear = y;
        if (activeCellBtn) {
          activeCellBtn.classList.remove('is-active');
          activeCellBtn = null;
        }
        showYearDetail(y);
        applyTimelineFilter(filteredYear === y ? null : y);
      });
      yearRow.appendChild(btn);
    });
    frag.appendChild(yearRow);

    // Build 6 combined 2-month rows across the 13 years
    BANDS.forEach((band) => {
      const row = document.createElement('div');
      row.className = 'contrib-band-row';

      const lbl = document.createElement('span');
      lbl.className = 'contrib-band-label';
      lbl.textContent = band.label;
      row.appendChild(lbl);

      YEARS.forEach((y) => {
        const bData = getBandData(y, band);
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'contrib-cell';
        cell.dataset.lv = String(bData.lv);
        cell.dataset.year = String(y);
        if (bData.milestone) cell.classList.add('is-milestone');
        if (y === END_YEAR) cell.classList.add('is-year-selected');

        const desc = bData.roles.length
          ? `${band.label} ${y} (${bData.activeMonths}/2 mo): ${bData.roles.map((r) => `${r.title} (${r.org})`).join('; ')}`
          : `${band.label} ${y}: Break / pre-career`;
        cell.setAttribute('aria-label', desc);
        cell.title = desc;

        const preview = () => {
          if (activeCellBtn === cell) return;
          if (activeCellBtn) activeCellBtn.classList.remove('is-active');
          cell.classList.add('is-active');
          activeCellBtn = cell;
          showBandDetail(y, bData);
        };
        cell.addEventListener('pointerenter', preview);
        cell.addEventListener('focus', preview);
        cell.addEventListener('click', () => {
          selectedYear = y;
          if (activeCellBtn) activeCellBtn.classList.remove('is-active');
          cell.classList.add('is-active');
          activeCellBtn = cell;
          showBandDetail(y, bData);
          syncYearHighlights();
        });
        row.appendChild(cell);
      });

      frag.appendChild(row);
    });

    matrixEl.appendChild(frag);

    matrixEl.addEventListener('mouseleave', () => {
      if (activeCellBtn) {
        activeCellBtn.classList.remove('is-active');
        activeCellBtn = null;
      }
      showYearDetail(selectedYear);
    });

    filterBtn?.addEventListener('click', () => {
      applyTimelineFilter(filteredYear === selectedYear ? null : selectedYear);
    });

    resetBtn?.addEventListener('click', () => {
      applyTimelineFilter(null);
      showYearDetail(selectedYear);
    });

    showYearDetail(END_YEAR);
  })();

  /* ---------- Particle portrait (About): stippled WebGL drawing that forms on scroll-in, tilts toward the pointer, and parts around the cursor ---------- */
  (() => {
    const img = $('.avatar-img');
    const canvas = $('.avatar-canvas');
    if (!img || !canvas) return;
    const showPhoto = () => { canvas.hidden = true; img.hidden = false; img.classList.add('is-fallback'); };

    const M = 500;   // stipple grid, and the size the photo is sampled at: ~50k dots on the light page, ~35k on the dark one
    const FLY = 1.3; // seconds each particle takes to fly home
    const DEPTH = 0.7;
    const CROP = { x: 0.07, y: 0.01, size: 0.86 }; // part of the photo shown; .avatar-img in styles.css matches it

    const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
    // box blur of an n×n channel (rows, then columns); run twice it is close to a gaussian
    const blur = (src, n, r) => {
      const tmp = new Float32Array(n * n), out = new Float32Array(n * n);
      const pass = (from, to, stride, step) => {
        for (let line = 0; line < n; line++) {
          const base = line * stride;
          let acc = 0;
          for (let i = -r; i <= r; i++) acc += from[base + Math.min(Math.max(i, 0), n - 1) * step];
          for (let i = 0; i < n; i++) {
            to[base + i * step] = acc / (2 * r + 1);
            acc += from[base + Math.min(i + r + 1, n - 1) * step] - from[base + Math.max(i - r, 0) * step];
          }
        }
      };
      pass(src, tmp, n, 1);
      pass(tmp, out, 1, n);
      return out;
    };

    // photo -> per-pixel tone (local contrast up, shadows lifted), cut-out fade and depth
    const sample = () => {
      const off = document.createElement('canvas');
      off.width = off.height = M;
      const octx = off.getContext('2d', { willReadFrequently: true });
      const read = (im) => {
        const w = im.naturalWidth, h = im.naturalHeight;
        octx.clearRect(0, 0, M, M);
        octx.drawImage(im, CROP.x * w, CROP.y * h, CROP.size * w, CROP.size * h, 0, 0, M, M);
        return octx.getImageData(0, 0, M, M).data; // throws under file:// (tainted canvas)
      };
      const px = read(img), dep = read(depth);
      const lum = new Float32Array(M * M);
      for (let i = 0; i < lum.length; i++) lum[i] = px[i * 4] / 255;
      const soft = blur(blur(lum, M, 6), M, 6);
      const tone = new Float32Array(M * M), fade = new Float32Array(M * M), z = new Float32Array(M * M);
      for (let i = 0; i < lum.length; i++) {
        const x = ((i % M) / M) * 2 - 1, y = (Math.floor(i / M) / M) * 2 - 1;
        tone[i] = Math.min(1, Math.max(0, lum[i] + (lum[i] - soft[i]) * 0.7) ** 0.72 * 1.12);
        // blend instead of crop: dissolve the shoulders and bottom
        fade[i] = smooth(0.5, 1, px[i * 4 + 3] / 255) * (1 - smooth(0.66, 1.02, Math.abs(x))) * (1 - smooth(0.5, 0.98, y + 0.25 * x * x));
        z[i] = (dep[i * 4] / 255 - 0.5) * DEPTH;
      }
      return { tone, fade, z };
    };

    // Floyd-Steinberg error diffusion: evenly spaced dots, packed by shade (dark areas on the light page, light areas on the dark one)
    // per point: home xyz, start xy, delay
    const build = ({ tone, fade, z }, dark) => {
      const W = M + 2, err = new Float32Array(W * W), out = [];
      const jitter = () => (Math.random() - 0.5) * 0.5;
      for (let j = 0; j < M; j++) {
        const dir = j % 2 ? -1 : 1; // alternate direction per row, so no diagonal streaks
        for (let n = 0; n < M; n++) {
          const i = dir > 0 ? n : M - 1 - n;
          const k = j * M + i, o = j * W + i + 1;
          const cover = fade[k] * (dark ? tone[k] ** 1.5 : (1 - tone[k]) ** 1.15);
          const v = cover + err[o];
          const on = cover > 0.004 && v > 0.5 + (Math.random() - 0.5) * 0.3;
          const e = v - (on ? 1 : 0);
          err[o + dir] += (e * 7) / 16;
          err[o + W - dir] += (e * 3) / 16;
          err[o + W] += (e * 5) / 16;
          err[o + W + dir] += e / 16;
          if (!on) continue;
          const x = ((i + 0.5 + jitter()) / M) * 2 - 1, y = ((j + 0.5 + jitter()) / M) * 2 - 1;
          const a = Math.random() * Math.PI * 2, rad = 0.4 + Math.random() * 1.1;
          out.push(x, y, z[k], Math.cos(a) * rad, Math.sin(a) * rad, Math.random() * 0.5 + (y + 1) * 0.12); // stagger, roughly top to bottom
        }
      }
      return new Float32Array(out);
    };

    const VS = `
      attribute vec3 aHome; attribute vec2 aFrom; attribute float aDelay;
      uniform float uAge, uPx, uHole;
      uniform vec2 uRot, uHolePos;
      varying float vAlpha, vSize;
      void main() {
        float k = clamp((uAge - aDelay) / ${FLY.toFixed(2)}, 0.0, 1.0);
        k = 1.0 - pow(1.0 - k, 3.0);
        // no perspective: at rest every dot sits exactly where it is in the photo, so the proportions stay true
        vec2 q = vec2(aHome.x * cos(uRot.y) + aHome.z * sin(uRot.y), aHome.y * cos(uRot.x) - aHome.z * sin(uRot.x));
        vec2 xy = mix(aFrom, q, k);
        vec2 d = xy - uHolePos;
        float l = length(d);
        xy += d / max(l, 1e-4) * uHole * 0.13 * pow(max(0.0, 1.0 - l / 0.28), 2.0);
        gl_Position = vec4(xy.x, -xy.y, 0.0, 1.0);
        vSize = uPx + 1.0; // 1px margin for the soft edge
        gl_PointSize = vSize;
        vAlpha = 0.25 + 0.75 * k; // faint in flight, so the face sharpens as it lands
      }`;
    const FS = `
      precision mediump float;
      varying float vAlpha, vSize;
      uniform float uInk;
      void main() {
        float a = clamp(vSize * 0.5 - length(gl_PointCoord - 0.5) * vSize, 0.0, 1.0) * vAlpha;
        gl_FragColor = vec4(vec3(uInk) * a, a);
      }`;

    // depth map: Depth Anything V2 Small run offline on the photo (255 = nearest); regenerate it if the photo changes
    const depth = new Image();
    depth.src = 'assets/face/portrait-depth.png';
    Promise.all([img.decode(), depth.decode()]).then(() => {
      const isDark = () => root.getAttribute('data-theme') === 'dark';
      let photo;
      try { photo = sample(); } catch (e) {
        console.warn('Particle portrait needs the page served over http(s); showing the photo instead.', e);
        showPhoto();
        return;
      }
      const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
      if (!gl) { showPhoto(); return; }

      const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Particle portrait shader failed:', gl.getProgramInfoLog(prog)); showPhoto(); return; }
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      let count = 0;
      const load = () => {
        const data = build(photo, isDark());
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        count = data.length / 6;
      };
      load();
      [['aHome', 3, 0], ['aFrom', 2, 3], ['aDelay', 1, 5]].forEach(([name, size, offset]) => {
        const loc = gl.getAttribLocation(prog, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 6 * 4, offset * 4);
      });
      const U = {};
      ['uAge', 'uPx', 'uHole', 'uRot', 'uHolePos', 'uInk'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      let rotX = 0, rotY = 0, last = 0, startedAt = 0, visible = false;
      let aimX = 0, aimY = 0, lastMove = -10, pIn = false, pX = 0, pY = 0;
      let hole = 0, holeV = 0, hX = 0, hY = 0;

      img.hidden = true;
      canvas.hidden = false;
      // shortcut: on a lost GL context (rare, mostly mobile) fall back to the photo instead of rebuilding
      canvas.addEventListener('webglcontextlost', () => { visible = false; showPhoto(); });

      const draw = (now) => {
        const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
        last = now;

        let ty = 0, tx = 0;
        if (!reduceMotion && now / 1000 - lastMove < 3) { ty = aimX * 0.11; tx = -aimY * 0.07; } // a slight tilt, then back to facing front
        const turn = 1 - Math.exp(-dt * 4);
        rotY += (ty - rotY) * turn;
        rotX += (tx - rotX) * turn;

        // the hole is an underdamped spring, so it heals with a wobble when the cursor leaves
        holeV += ((pIn ? 1 : 0) - hole) * 140 * dt - holeV * 9 * dt;
        hole += holeV * dt;
        if (pIn) { const follow = 1 - Math.exp(-dt * 14); hX += (pX - hX) * follow; hY += (pY - hY) * follow; }

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.uAge, reduceMotion ? 1e3 : (now - startedAt) / 1000);
        gl.uniform1f(U.uPx, (canvas.width / M) * 1.2); // dots scale with the portrait
        gl.uniform1f(U.uHole, hole);
        gl.uniform2f(U.uRot, rotX, rotY);
        gl.uniform2f(U.uHolePos, hX, hY);
        gl.uniform1f(U.uInk, isDark() ? 0.95 : 0.07);
        gl.drawArrays(gl.POINTS, 0, count);
      };

      const loop = (now) => {
        if (!visible) return;
        draw(now);
        requestAnimationFrame(loop);
      };

      new ResizeObserver(() => {
        const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3); // at least 2x: the dots are finer than a 1x pixel
        canvas.width = Math.round(canvas.clientWidth * dpr);
        canvas.height = Math.round(canvas.clientHeight * dpr);
        if (reduceMotion) draw(performance.now());
      }).observe(canvas);
      new MutationObserver(() => { load(); if (reduceMotion) draw(performance.now()); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

      if (reduceMotion) return; // static, fully formed portrait

      new IntersectionObserver((entries) => {
        const e = entries[entries.length - 1]; // entries can batch; the last one is current
        if (e.isIntersecting && e.intersectionRatio >= 0.25 && !visible) {
          visible = true;
          startedAt = last = performance.now();
          requestAnimationFrame(loop);
        } else if (!e.isIntersecting && visible) {
          visible = false; // fully out of view: clear, so it forms again on the way back
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
      }, { threshold: [0, 0.25] }).observe(canvas);

      window.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        aimX = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (window.innerWidth / 2)));
        aimY = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (window.innerHeight / 2)));
        lastMove = performance.now() / 1000;
        pX = ((e.clientX - r.left) / r.width) * 2 - 1;
        pY = ((e.clientY - r.top) / r.height) * 2 - 1;
        pIn = Math.abs(pX) <= 1 && Math.abs(pY) <= 1;
      }, { passive: true });
      const release = (e) => { if (e.pointerType !== 'mouse') pIn = false; };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
    }).catch((e) => { console.warn('Particle portrait failed; showing the photo instead.', e); showPhoto(); });
  })();
})();
