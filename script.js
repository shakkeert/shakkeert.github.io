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
})();
