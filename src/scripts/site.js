(function () {
  'use strict';
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Theme ---------- */
  const themeButton = document.getElementById('themeToggle');
  function setTheme(mode, save) {
    root.setAttribute('data-theme', mode);
    themeButton.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#0c0a0b' : '#f4f3ef');
    if (save) {
      try {
        localStorage.setItem('theme', mode);
      } catch {}
    }
    document.dispatchEvent(new CustomEvent('themechange'));
  }
  setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);
  themeButton.addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
  });

  /* ---------- Header state, scroll progress ---------- */
  let clockEl = document.getElementById('worldClock'),
    header = document.getElementById('siteHeader'),
    progress = document.getElementById('scrollProgress'),
    rafScroll = false,
    clockY = window.scrollY,
    clockDown = false,
    smallScreen = window.matchMedia('(max-width: 640px)');
  function updateScrollEffects() {
    const max = root.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0) + ')';
    header.classList.toggle('scrolled', window.scrollY > 24);
    if (clockEl) {
      const yNow = window.scrollY,
        panelOpen = !document.getElementById('worldClockPanel').hidden;
      if (Math.abs(yNow - clockY) > 6) {
        clockDown = yNow > clockY;
        clockY = yNow;
      }
      clockEl.classList.toggle('is-shown', panelOpen || (yNow > window.innerHeight * 0.55 && !(clockDown && smallScreen.matches)));
    }
    rafScroll = false;
  }
  function requestScrollEffects() {
    if (!rafScroll) {
      rafScroll = true;
      window.requestAnimationFrame(updateScrollEffects);
    }
  }
  window.addEventListener('scroll', requestScrollEffects, { passive: true });
  window.addEventListener('resize', requestScrollEffects, { passive: true });
  updateScrollEffects();

  /* ---------- Mobile menu: full-screen sheet with focus handling ---------- */
  const menuButton = document.getElementById('menuToggle'),
    menu = document.getElementById('mobileNav');
  function setMenu(open, restore) {
    menu.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    menuButton.innerHTML = open
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>';
    if (open) {
      const first = menu.querySelector('a');
      if (first) first.focus({ preventScroll: true });
    } else if (restore) {
      menuButton.focus();
    }
  }
  menuButton.addEventListener('click', function () {
    setMenu(!menu.classList.contains('open'), true);
  });
  menu.querySelectorAll('a,button').forEach(function (a) {
    a.addEventListener('click', function () {
      setMenu(false, false);
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false, true);
  });
  window.matchMedia('(min-width: 1041px)').addEventListener('change', function (m) {
    if (m.matches) setMenu(false, false);
  });

  /* ---------- Active section indicator ---------- */
  const navLinks = document.getElementById('navLinks'),
    indicator = document.getElementById('navIndicator');
  const sectionLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"], .mobile-nav a[href^="#"]'));
  const deskLinks = Array.from(navLinks.querySelectorAll('a'));
  function moveIndicator(link) {
    if (!link) {
      indicator.style.opacity = '0';
      return;
    }
    indicator.style.width = link.offsetWidth + 'px';
    indicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    indicator.style.opacity = '1';
  }
  function setActive(id) {
    let current = null;
    sectionLinks.forEach(function (a) {
      const on = a.getAttribute('href') === '#' + id;
      if (on) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    deskLinks.forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) current = a;
    });
    moveIndicator(current);
  }
  const spyIds = ['home', 'work', 'services', 'skills', 'about', 'experience', 'credentials', 'contact'];
  const spyMap = { home: null };
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            setActive(id in spyMap ? spyMap[id] : id);
          }
        });
      },
      { rootMargin: '-35% 0px -60% 0px', threshold: 0 },
    );
    spyIds.forEach(function (id) {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }
  window.addEventListener(
    'resize',
    function () {
      moveIndicator(navLinks.querySelector('a[aria-current]'));
    },
    { passive: true },
  );

  /* ---------- Skills: long lists fold on phones, one tap opens them ---------- */
  document.querySelectorAll('.skill-row .tags').forEach(function (box, k) {
    const extra = box.querySelectorAll('.tag').length - 6;
    if (extra < 2) return;
    box.id = box.id || 'skillTags' + (k + 1);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tags-more';
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-controls', box.id);
    b.textContent = '+' + extra + ' more';
    b.addEventListener('click', function () {
      const open = box.classList.toggle('is-open');
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? 'Show less' : '+' + extra + ' more';
    });
    box.appendChild(b);
  });

  /* ---------- Tech stack: repeat each logo row until it can loop without a gap ---------- */
  document.querySelectorAll('.logo-row').forEach(function (row) {
    const set = row.querySelector('.logo-set');
    function fill() {
      const w = set.offsetWidth;
      if (!w) return;
      for (let need = Math.ceil(window.innerWidth / w) + 1; row.children.length < need;) {
        const c = set.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        row.appendChild(c);
      }
    }
    fill();
    window.addEventListener('resize', fill, { passive: true });
  });

  /* ---------- Tech stack: the name pops up above the logo (hover, or tap on touch) ---------- */
  (function logoNames() {
    const wall = document.querySelector('.logo-wall');
    if (!wall) return;
    let tip = document.createElement('div'),
      box = document.createElement('b'),
      active = null,
      timer = 0;
    tip.className = 'logo-tip';
    tip.setAttribute('aria-hidden', 'true');
    tip.appendChild(box);
    document.body.appendChild(tip);
    function hide() {
      clearTimeout(timer);
      if (!active) return;
      active.closest('.logo-row').classList.remove('is-held');
      active = null;
      tip.classList.remove('is-on');
    }
    function show(logo) {
      if (logo === active) return;
      hide();
      active = logo;
      const name = logo.querySelector('.sr-only').textContent;
      box.textContent = '';
      Array.from(name).forEach(function (ch, i) {
        const l = document.createElement('i');
        l.style.setProperty('--i', i);
        l.textContent = ch;
        box.appendChild(l);
      });
      tip.style.setProperty('--c', getComputedStyle(logo).color);
      const r = logo.getBoundingClientRect(),
        half = tip.offsetWidth / 2,
        x = Math.min(window.innerWidth - half - 8, Math.max(half + 8, r.left + r.width / 2));
      const below = logo.closest('.logo-row').classList.contains('is-reverse'),
        shift = Math.max(16 - half, Math.min(half - 16, r.left + r.width / 2 - x));
      tip.classList.toggle('is-below', below);
      tip.style.setProperty('--ax', Math.round(shift) + 'px');
      tip.style.transform = 'translate(' + Math.round(x - half) + 'px,' + Math.round(below ? r.bottom + 13 : r.top - tip.offsetHeight - 13) + 'px)';
      tip.classList.add('is-on');
    }
    wall.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      const l = e.target.closest('.logo');
      if (l) show(l);
      else hide();
    });
    wall.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'touch') hide();
    });
    wall.addEventListener('click', function (e) {
      const l = e.target.closest('.logo');
      if (!l) return;
      show(l);
      l.closest('.logo-row').classList.add('is-held');
      clearTimeout(timer);
      if (window.matchMedia('(hover: none)').matches) timer = setTimeout(hide, 1800);
    });
    window.addEventListener('scroll', hide, { passive: true });
  })();

  /* ---------- Project filters ---------- */
  const filters = document.querySelectorAll('.filter'),
    cards = document.querySelectorAll('.project'),
    count = document.getElementById('projectCount');
  filters.forEach(function (button) {
    button.addEventListener('click', function () {
      const selected = button.getAttribute('data-filter');
      filters.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === button));
      });
      let shown = 0;
      cards.forEach(function (card) {
        const hide = selected !== 'all' && !card.getAttribute('data-categories').split(' ').includes(selected);
        card.hidden = hide;
        if (!hide) shown++;
        card.classList.add('visible');
      });
      if (count) count.textContent = shown + ' ' + (shown === 1 ? 'project' : 'projects');
    });
  });

  /* ---------- Reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !reduced.matches) {
    root.classList.add('js-motion');
    let revealer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );
    document.querySelectorAll('.reveal').forEach(function (el) {
      revealer.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) {
      el.classList.add('visible');
    });
  }

  /* ---------- Pointer effects: spotlight borders + portrait tilt (fine pointers only) ---------- */
  if (!reduced.matches && finePointer.matches) {
    document.querySelectorAll('.spot').forEach(function (card) {
      card.addEventListener(
        'pointermove',
        function (e) {
          const box = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - box.left).toFixed(0) + 'px');
          card.style.setProperty('--my', (e.clientY - box.top).toFixed(0) + 'px');
        },
        { passive: true },
      );
    });
    const portrait = document.getElementById('portraitFrame');
    if (portrait) {
      portrait.addEventListener(
        'pointermove',
        function (e) {
          const b = portrait.getBoundingClientRect(),
            x = (e.clientX - b.left) / b.width - 0.5,
            y = (e.clientY - b.top) / b.height - 0.5;
          portrait.style.transform = 'perspective(900px) rotateY(' + (x * 6).toFixed(2) + 'deg) rotateX(' + (-y * 6).toFixed(2) + 'deg)';
        },
        { passive: true },
      );
      portrait.addEventListener('pointerleave', function () {
        portrait.style.transform = '';
      });
    }
  }

  /* ---------- Hero discipline rotator ---------- */
  (function initRotator() {
    const box = document.getElementById('heroRotator');
    if (!box) return;
    let items = Array.from(box.children),
      i = 0,
      timer = null;
    function size() {
      let w = 0;
      items.forEach(function (s) {
        w = Math.max(w, s.getBoundingClientRect().width);
      });
      box.style.width = Math.ceil(w) + 'px';
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    size();
    window.addEventListener('resize', size, { passive: true });
    if (reduced.matches) return;
    function step() {
      const cur = items[i];
      i = (i + 1) % items.length;
      const nxt = items[i];
      cur.classList.remove('is-on');
      cur.classList.add('is-off');
      nxt.classList.remove('is-off');
      nxt.classList.add('is-on');
      setTimeout(function () {
        cur.style.transition = 'none';
        cur.classList.remove('is-off');
        void cur.offsetWidth;
        cur.style.transition = '';
      }, 750);
    }
    function start() {
      if (!timer) timer = setInterval(step, 2600);
    }
    function stop() {
      clearInterval(timer);
      timer = null;
    }
    start();
    document.addEventListener('visibilitychange', function () {
      document.hidden ? stop() : start();
    });
  })();

  /* ---------- Hero network canvas: slow-drifting nodes, links and packets ----------
   Draws a living topology (fits the network-engineering identity). It pauses when the
   hero is off-screen or the tab is hidden, and renders one still frame for reduced motion. */
  (function initHeroNet() {
    const canvas = document.getElementById('heroNet');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d'),
      hero = document.getElementById('home');
    let w = 0,
      h = 0,
      dpr = 1,
      nodes = [],
      packets = [],
      raf = 0,
      running = false,
      visible = true,
      lastPacket = 0,
      accent = '242,131,165',
      ink = '242,241,238';
    const pointer = { x: -9999, y: -9999 };
    function readColors() {
      const light = root.getAttribute('data-theme') === 'light';
      accent = light ? '142,31,71' : '242,131,165';
      ink = light ? '22,20,21' : '242,241,238';
    }
    function resize() {
      const r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(18, Math.min(64, Math.round((w * h) / 22000)));
      nodes = [];
      for (let k = 0; k < n; k++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
          r: Math.random() < 0.14 ? 2.6 : 1.3 + Math.random() * 0.8,
        });
      }
      packets = [];
    }
    const LINK = Math.min(150, Math.max(110, window.innerWidth / 10));
    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      let i, j, a, b, dx, dy, d;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (running) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }
      }
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j];
          dx = a.x - b.x;
          dy = a.y - b.y;
          d = dx * dx + dy * dy;
          if (d < LINK * LINK) {
            const o = (1 - Math.sqrt(d) / LINK) * 0.22;
            ctx.strokeStyle = 'rgba(' + ink + ',' + o.toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        dx = a.x - pointer.x;
        dy = a.y - pointer.y;
        d = Math.sqrt(dx * dx + dy * dy);
        if (d < 180) {
          ctx.strokeStyle = 'rgba(' + accent + ',' + ((1 - d / 180) * 0.45).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        ctx.fillStyle = a.r > 2 ? 'rgba(' + accent + ',.9)' : 'rgba(' + ink + ',.45)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, 6.283);
        ctx.fill();
      }
      if (running && t - lastPacket > 420) {
        lastPacket = t;
        let s = nodes[(Math.random() * nodes.length) | 0],
          best = null,
          bd = LINK * LINK;
        for (i = 0; i < nodes.length; i++) {
          b = nodes[i];
          if (b === s) continue;
          dx = s.x - b.x;
          dy = s.y - b.y;
          d = dx * dx + dy * dy;
          if (d < bd && Math.random() < 0.6) {
            bd = d;
            best = b;
          }
        }
        if (best && packets.length < 14) packets.push({ a: s, b: best, p: 0 });
      }
      for (i = packets.length - 1; i >= 0; i--) {
        const pk = packets[i];
        if (running) pk.p += 0.016;
        if (pk.p >= 1) {
          packets.splice(i, 1);
          continue;
        }
        const px = pk.a.x + (pk.b.x - pk.a.x) * pk.p,
          py = pk.a.y + (pk.b.y - pk.a.y) * pk.p;
        ctx.fillStyle = 'rgba(' + accent + ',.95)';
        ctx.beginPath();
        ctx.arc(px, py, 1.9, 0, 6.283);
        ctx.fill();
        ctx.fillStyle = 'rgba(' + accent + ',.18)';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, 6.283);
        ctx.fill();
      }
      if (running) raf = requestAnimationFrame(frame);
    }
    function play() {
      if (running || reduced.matches || !visible || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      running = false;
      cancelAnimationFrame(raf);
    }
    readColors();
    resize();
    frame(0);
    if (reduced.matches) return;
    play();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
        visible ? play() : pause();
      }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () {
      document.hidden ? pause() : play();
    });
    let rt;
    window.addEventListener(
      'resize',
      function () {
        clearTimeout(rt);
        rt = setTimeout(function () {
          resize();
          if (!running) frame(0);
        }, 150);
      },
      { passive: true },
    );
    document.addEventListener('themechange', function () {
      readColors();
      if (!running) frame(0);
    });
    if (finePointer.matches) {
      hero.addEventListener(
        'pointermove',
        function (e) {
          const r = hero.getBoundingClientRect();
          pointer.x = e.clientX - r.left;
          pointer.y = e.clientY - r.top;
        },
        { passive: true },
      );
      hero.addEventListener('pointerleave', function () {
        pointer.x = pointer.y = -9999;
      });
    }
  })();

  /* ---------- Case studies: the links work on their own; here they open in a dialog ---------- */
  function insertText(id, value) {
    document.getElementById(id).textContent = value;
  }
  (function initCases() {
    const dialog = document.getElementById('caseStudy');
    if (!dialog || !dialog.showModal) return;
    let templates = Array.from(document.querySelectorAll('template[data-study]')),
      index = 0;
    function show(i) {
      index = (i + templates.length) % templates.length;
      const template = templates[index],
        prev = templates[(index - 1 + templates.length) % templates.length],
        next = templates[(index + 1) % templates.length];
      document.getElementById('caseContent').replaceChildren(template.content.cloneNode(true));
      insertText('caseEyebrow', 'Case study ' + String(index + 1).padStart(2, '0') + ' / ' + String(templates.length).padStart(2, '0'));
      insertText('casePrevName', prev.dataset.name);
      insertText('caseNextName', next.dataset.name);
      document.getElementById('casePrev').setAttribute('aria-label', 'Previous case study: ' + prev.dataset.name);
      document.getElementById('caseNext').setAttribute('aria-label', 'Next case study: ' + next.dataset.name);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      try {
        history.replaceState(history.state, '', '#case-' + template.dataset.study);
      } catch {}
    }
    function open(slug) {
      const i = templates.findIndex(function (t) {
        return t.dataset.study === slug;
      });
      if (i >= 0) show(i);
    }
    document.getElementById('casePrev').addEventListener('click', function () {
      show(index - 1);
    });
    document.getElementById('caseNext').addEventListener('click', function () {
      show(index + 1);
    });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(index + 1);
      if (e.key === 'ArrowLeft') show(index - 1);
    });
    dialog.addEventListener('close', function () {
      if (/^#case-/.test(location.hash)) {
        try {
          history.replaceState(history.state, '', location.pathname + location.search);
        } catch {}
      }
    });
    document.querySelectorAll('[data-case]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open(link.dataset.case);
      });
    });
    const asked = /^#case-(.+)$/.exec(location.hash);
    if (asked) open(asked[1]);
  })();

  /* ---------- Dialog helpers ---------- */
  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const d = document.getElementById(btn.dataset.close);
      if (d) d.close();
    });
  });
  document.querySelectorAll('dialog.portfolio-dialog').forEach(function (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (!document.querySelector('dialog[open]')) document.body.style.overflow = '';
    });
  });
  ['caseStudy', 'certViewer', 'assistant'].forEach(function (id) {
    const d = document.getElementById(id);
    if (!d) return;
    new MutationObserver(function () {
      if (d.open) document.body.style.overflow = 'hidden';
    }).observe(d, { attributes: true, attributeFilter: ['open'] });
  });

  /* ---------- Certificate viewer ---------- */
  (function initCerts() {
    const viewer = document.getElementById('certViewer');
    if (!viewer || !viewer.showModal) return;
    let links = Array.from(document.querySelectorAll('[data-cert]')),
      idx = 0;
    const img = document.getElementById('certImage'),
      open = document.getElementById('certOpen');
    function show(i) {
      idx = (i + links.length) % links.length;
      const a = links[idx];
      const title = a.querySelector('strong').textContent,
        kicker = a.querySelector('.mono').textContent;
      img.src = a.getAttribute('href');
      img.alt = 'Certificate: ' + title;
      insertText('certTitle', title);
      insertText('certKicker', kicker + ' · ' + (idx + 1) + ' of ' + links.length);
      open.href = a.getAttribute('href');
      if (!viewer.open) viewer.showModal();
    }
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        show(i);
      });
    });
    document.getElementById('certPrev').addEventListener('click', function () {
      show(idx - 1);
    });
    document.getElementById('certNext').addEventListener('click', function () {
      show(idx + 1);
    });
    // The carousel re-orders its cards, so the browser cannot restore focus by itself.
    viewer.addEventListener('close', function () {
      const now = document.activeElement;
      /* the close event arrives late: leave focus alone if the visitor has already moved on */
      if (!now || now === document.body || now.closest('[data-cert], #certViewer')) links[idx].focus({ preventScroll: true });
    });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
  })();

  /* ---------- Copy email ---------- */
  (function initCopy() {
    const btn = document.getElementById('copyEmail'),
      state = document.getElementById('copyState');
    if (!btn) return;
    btn.addEventListener('click', function () {
      const email = btn.getAttribute('data-email');
      function done(ok) {
        state.textContent = ok ? 'Copied' : 'Copy failed. Select the address above.';
        setTimeout(function () {
          state.textContent = '';
        }, 2400);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(
          function () {
            done(true);
          },
          function () {
            done(false);
          },
        );
      } else {
        try {
          const t = document.createElement('textarea');
          t.value = email;
          t.setAttribute('readonly', '');
          t.style.position = 'fixed';
          t.style.opacity = '0';
          document.body.appendChild(t);
          t.select();
          const ok = document.execCommand('copy');
          t.remove();
          done(ok);
        } catch {
          done(false);
        }
      }
    });
  })();

  /* World clock uses IANA time zones and Intl.DateTimeFormat.
   New Date() obtains current device time; formatting converts the same instant
   into each selected region, automatically accounting for DST and date boundaries. */
  (function initWorldClock() {
    const root = document.getElementById('worldClock');
    if (!root || !window.Intl || !Intl.DateTimeFormat) return;
    const toggle = document.getElementById('worldClockToggle');
    const panel = document.getElementById('worldClockPanel');
    const close = document.getElementById('worldClockClose');
    const zoneSelect = document.getElementById('clockZone');
    const localTime = document.getElementById('clockLocal');
    const easternTime = document.getElementById('clockEastern');
    const formatters = new Map();
    let browserZone;
    try {
      browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      new Intl.DateTimeFormat('en-US', { timeZone: browserZone });
    } catch {
      browserZone = 'UTC';
    }
    document.getElementById('clockLocalLabel').textContent = browserZone.split('/').pop().replace(/_/g, ' ').toUpperCase();
    let targetZone = browserZone;
    function getFormatter(zone, kind) {
      const key = zone + '|' + kind;
      if (formatters.has(key)) return formatters.get(key);
      const options =
        kind === 'time'
          ? { timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }
          : kind === 'date'
            ? { timeZone: zone, weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }
            : { timeZone: zone, timeZoneName: 'shortOffset', hour: 'numeric' };
      const formatter = new Intl.DateTimeFormat('en-US', options);
      formatters.set(key, formatter);
      return formatter;
    }
    function shortOffset(zone, now) {
      try {
        const parts = getFormatter(zone, 'offset').formatToParts(now);
        return (
          parts.find(function (p) {
            return p.type === 'timeZoneName';
          }) || { value: zone }
        ).value;
      } catch {
        return zone;
      }
    }
    function zoneLabel(zone) {
      return zone.split('/').pop().replace(/_/g, ' ');
    }
    function renderClock() {
      const now = new Date();
      const et = 'America/New_York';
      try {
        const localText = getFormatter(browserZone, 'time').format(now);
        const eastText = getFormatter(et, 'time').format(now);
        const chosenText = getFormatter(targetZone, 'time').format(now);
        localTime.textContent = localText;
        easternTime.textContent = eastText;
        localTime.dateTime = now.toISOString();
        easternTime.dateTime = now.toISOString();
        document.getElementById('clockRegionTime').textContent = chosenText;
        document.getElementById('clockETTime').textContent = eastText;
        document.getElementById('clockRegionDate').textContent = getFormatter(targetZone, 'date').format(now);
        document.getElementById('clockETDate').textContent = getFormatter(et, 'date').format(now);
        document.getElementById('clockRegionZone').textContent = targetZone + ' · ' + shortOffset(targetZone, now);
        document.getElementById('clockETZone').textContent = et + ' · ' + shortOffset(et, now);
        document.getElementById('clockRegionTitle').textContent = targetZone === browserZone ? 'Your local region' : zoneLabel(targetZone);
        root.title =
          'Eastern: ' +
          getFormatter(et, 'date').format(now) +
          ' ' +
          eastText +
          ' (' +
          shortOffset(et, now) +
          ') · Local: ' +
          getFormatter(browserZone, 'date').format(now) +
          ' ' +
          localText;
      } catch {
        document.getElementById('clockInfo').textContent = 'Time zone formatting is unavailable in this browser.';
      }
    }
    function openPanel() {
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
            zoneSelect.focus();
      renderClock();
    }
    function closePanel(restoreFocus) {
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
            if (restoreFocus) toggle.focus();
    }
    toggle.addEventListener('click', function () {
      panel.hidden ? openPanel() : closePanel(false);
    });
    close.addEventListener('click', function () {
      closePanel(true);
    });
    document.addEventListener('pointerdown', function (e) {
      if (!root.contains(e.target) && !panel.hidden) closePanel(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) {
        e.stopPropagation();
        closePanel(true);
      }
    });
    zoneSelect.addEventListener('change', function () {
      targetZone = this.value === 'local' ? browserZone : this.value;
      renderClock();
    });
    document.getElementById('clockInfo').textContent =
      'Detected local time zone: ' + browserZone + '. Times follow your device clock; each region uses its own daylight saving rules.';
    renderClock();
    setInterval(renderClock, 1000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) renderClock();
    });
    window.addEventListener('pageshow', renderClock);
  })();

  /* Pull statement: words brighten as the block scrolls into view. */
  (function initPullText() {
    const node = document.getElementById('pullText');
    if (!node) return;
    if (!root.classList.contains('js-motion')) return;
    const words = [];
    Array.from(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }
          const s = document.createElement('span');
          s.className = 'w';
          s.textContent = part;
          frag.appendChild(s);
          words.push(s);
        });
        node.replaceChild(frag, child);
      } else if (child.nodeType === 1) {
        child.classList.add('w');
        words.push(child);
      }
    });
    let ticking = false;
    function paint() {
      const box = node.getBoundingClientRect(),
        vh = window.innerHeight;
      const t = Math.min(1, Math.max(0, (vh * 0.85 - box.top) / (box.height + vh * 0.3)));
      const lit = Math.round(t * words.length);
      words.forEach(function (w, i) {
        w.classList.toggle('on', i < lit);
      });
      ticking = false;
    }
    function req() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(paint);
      }
    }
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req, { passive: true });
    paint();
  })();

  /* ---------- Portfolio guide: answers are written in src/data/answers.ts and matched by keyword.
   Nothing is sent anywhere, and the panel says it is not an AI. ---------- */
  (function initGuide() {
    const dialog = document.getElementById('assistant');
    if (!dialog || !dialog.showModal) return;
    const log = document.getElementById('chatLog'),
      form = document.getElementById('chatForm'),
      input = document.getElementById('chatInput');
    const chips = document.getElementById('chatChips'),
      speak = document.getElementById('chatSpeak');
    const data = JSON.parse(document.getElementById('guideAnswers').textContent),
      canSpeak = 'speechSynthesis' in window;
    function add(text, mine, links) {
      const m = document.createElement('div');
      m.className = 'msg' + (mine ? ' me' : '');
      m.appendChild(document.createTextNode(text));
      if (links && links.length) {
        const row = document.createElement('p');
        row.className = 'msg-links';
        links.forEach(function (item) {
          const a = document.createElement('a');
          a.href = item.href;
          a.textContent = item.label;
          row.appendChild(a);
        });
        m.appendChild(row);
      }
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
    }
    function find(question) {
      let words = question.toLowerCase().match(/[a-z0-9+]+/g) || [],
        best = null,
        score = 0;
      /* later answers are more specific, so they win a tie */
      data.answers.forEach(function (answer) {
        const keys = answer.keys.split(' '),
          hits = new Set(
            words.filter(function (w) {
              return keys.includes(w);
            }),
          ).size;
        if (hits > 0 && hits >= score) {
          best = answer;
          score = hits;
        }
      });
      return best || data.fallback;
    }
    function reply(question, answer) {
      add(question, true);
      add(answer.text, false, answer.links);
      if (canSpeak && speak.checked) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(answer.text));
      }
    }
    data.answers
      .filter(function (a) {
        return a.suggest;
      })
      .forEach(function (answer) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.textContent = answer.question;
        b.addEventListener('click', function () {
          reply(answer.question, answer);
        });
        chips.appendChild(b);
      });
    document.querySelectorAll('[data-assistant-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!dialog.open) dialog.showModal();
        if (!log.childNodes.length) add(data.greeting);
        input.focus();
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const question = input.value.trim().slice(0, 300);
      if (!question) return;
      input.value = '';
      reply(question, find(question));
    });
    log.addEventListener('click', function (e) {
      if (e.target.closest('a')) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (canSpeak) window.speechSynthesis.cancel();
    });
    if (!canSpeak) speak.closest('label').hidden = true;
  })();
})();

/* ---------- Selected work carousel: spins forward, loops back, pauses for people ---------- */
function makeCarousel(track, o) {
  if (!track) return;
  const idxEl = document.getElementById(o.index),
    nameEl = document.getElementById(o.name),
    SEL = o.item;
  const reducedM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = Array.prototype.filter.call(track.children, function (c) {
    return c.matches(SEL);
  });
  all.forEach(function (c, i) {
    c.dataset.n = String(i);
  });
  let current = all[0],
    anim = null,
    dragging = false,
    raf = 0;
  function cards() {
    return Array.prototype.filter.call(track.children, function (c) {
      return c.matches(SEL) && !c.hidden;
    });
  }
  function inOrder() {
    return cards().sort(function (a, b) {
      return a.dataset.n - b.dataset.n;
    });
  }
  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function centerOf(c) {
    return c.offsetLeft + c.offsetWidth / 2;
  }
  function leftFor(c) {
    return centerOf(c) - track.clientWidth / 2;
  }
  function nearestEl() {
    let list = cards(),
      mid = track.scrollLeft + track.clientWidth / 2,
      best = list[0],
      bd = Infinity;
    list.forEach(function (c) {
      const d = Math.abs(centerOf(c) - mid);
      if (d < bd) {
        bd = d;
        best = c;
      }
    });
    return best;
  }
  function jump(left) {
    track.scrollLeft = left;
  }
  /* keep the centred card in the middle of the row, so another card always waits on each side */
  function rebalance() {
    const list = cards(),
      n = list.length;
    if (n < 3 || !current || current.hidden) return;
    let target = Math.floor(n / 2),
      i = list.indexOf(current),
      before = current.offsetLeft,
      el;
    while (i > target) {
      el = list.shift();
      track.appendChild(el);
      list.push(el);
      i--;
    }
    while (i < target) {
      el = list.pop();
      track.insertBefore(el, list[0]);
      list.unshift(el);
      i++;
    }
    const shift = current.offsetLeft - before;
    if (shift) jump(track.scrollLeft + shift);
  }
  function paint() {
    raf = 0;
    const list = cards();
    if (!list.length) return;
    const mid = track.scrollLeft + track.clientWidth / 2,
      c = nearestEl(),
      ci = list.indexOf(c);
    list.forEach(function (card, k) {
      const d = Math.min(1, Math.abs(centerOf(card) - mid) / (card.offsetWidth + 20));
      card.style.setProperty('--d', d.toFixed(3));
      card.classList.toggle('is-center', card === c);
      if (card === c) {
        if (o.centreCursor) card.setAttribute('data-cursor', o.centreCursor);
        else card.removeAttribute('data-cursor');
      } else card.setAttribute('data-cursor', k < ci ? 'prev' : 'next');
    });
    const ord = inOrder();
    idxEl.textContent = pad(ord.indexOf(c) + 1) + ' / ' + pad(ord.length);
    const h = c.querySelector(o.title);
    nameEl.textContent = h ? h.textContent : '';
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(paint);
  }
  function finish() {
    if (!anim) return;
    cancelAnimationFrame(anim.raf);
    jump(anim.to);
    current = anim.el;
    anim = null;
    track.classList.remove('is-animating');
    rebalance();
    paint();
  }
  function animateTo(el) {
    finish();
    if (!el) return;
    const from = track.scrollLeft,
      to = leftFor(el);
    if (reducedM || Math.abs(to - from) < 1) {
      jump(to);
      current = el;
      rebalance();
      paint();
      return;
    }
    track.classList.add('is-animating');
    const t0 = performance.now(),
      D = Math.min(900, 420 + Math.abs(to - from) * 0.35);
    anim = { el: el, to: to, raf: 0 };
    (function step(now) {
      if (!anim) return;
      const k = Math.min(1, Math.max(0, (now - t0) / D)),
        e = 1 - Math.pow(1 - k, 3);
      jump(from + (to - from) * e);
      if (k < 1) anim.raf = requestAnimationFrame(step);
      else finish();
    })(t0);
  }
  function stepBy(dir) {
    finish();
    const list = cards(),
      n = list.length;
    if (n < 2) return;
    let i = list.indexOf(current);
    if (i < 0) i = list.indexOf(nearestEl());
    animateTo(list[(i + dir + n) % n]);
  }
  /* clicking a side card moves the carousel one step toward it; the centre card works normally */
  let moved = 0;
  track.addEventListener(
    'click',
    function (e) {
      if (moved > 6) {
        e.preventDefault();
        e.stopPropagation();
        moved = 0;
        return;
      }
      const c = e.target.closest && e.target.closest(SEL);
      const r0 = track.getBoundingClientRect(),
        off = e.clientX - (r0.left + r0.width / 2),
        half = (current ? current.offsetWidth : 400) / 2;
      /* the row can re-order between press and release; then the click lands on the track itself */
      if (!c) {
        if (Math.abs(off) > half) {
          e.preventDefault();
          stepBy(off < 0 ? -1 : 1);
        }
        return;
      }
      /* mid-move, any click keeps travelling toward the side that was clicked */
      if (anim) {
        e.preventDefault();
        e.stopPropagation();
        const r = track.getBoundingClientRect();
        stepBy(e.clientX < r.left + r.width / 2 ? -1 : 1);
        return;
      }
      if (c !== current) {
        e.preventDefault();
        e.stopPropagation();
        const list = cards();
        stepBy(list.indexOf(c) < list.indexOf(current) ? -1 : 1);
      }
    },
    true,
  );
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    }
  });
  track.addEventListener('focusin', function (e) {
    const c = e.target.closest && e.target.closest(SEL);
    if (c && c !== current && !anim) animateTo(c);
  });
  track.addEventListener('scroll', schedule, { passive: true });
  /* native swipes and trackpads: once the scroll settles, adopt the centred card and re-balance */
  let settle = 0;
  function settled() {
    if (anim || dragging) return;
    const c = nearestEl();
    if (Math.abs(track.scrollLeft - leftFor(c)) > 2) animateTo(c);
    else {
      current = c;
      rebalance();
      paint();
    }
  }
  track.addEventListener(
    'scroll',
    function () {
      if (anim || dragging) return;
      clearTimeout(settle);
      settle = setTimeout(settled, 170);
    },
    { passive: true },
  );
  /* drag with a mouse */
  let sx = 0,
    sl = 0,
    pid = null;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    e.preventDefault();
    finish();
    pid = e.pointerId;
    sx = e.clientX;
    sl = track.scrollLeft;
    moved = 0;
  });
  window.addEventListener(
    'pointermove',
    function (e) {
      if (pid === null || e.pointerId !== pid) return;
      const dx = e.clientX - sx;
      if (!dragging && Math.abs(dx) > 6) {
        dragging = true;
        track.classList.add('is-dragging');
        try {
          window.getSelection().removeAllRanges();
        } catch {}
      }
      if (!dragging) return;
      moved = Math.abs(dx);
      jump(sl - dx);
      const c = nearestEl();
      if (c !== current) {
        current = c;
        const before = track.scrollLeft;
        rebalance();
        sl += track.scrollLeft - before;
      }
    },
    { passive: true },
  );
  function endDrag() {
    if (pid === null) return;
    pid = null;
    if (dragging) {
      dragging = false;
      track.classList.remove('is-dragging');
      animateTo(nearestEl());
    }
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  /* filters: start again from the first matching project */
  if (o.filters)
    document.querySelectorAll('.filter').forEach(function (b) {
      b.addEventListener('click', function () {
        requestAnimationFrame(function () {
          finish();
          current = inOrder()[0];
          rebalance();
          if (current) jump(leftFor(current));
          paint();
        });
      });
    });
  let rz = 0;
  window.addEventListener(
    'resize',
    function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        finish();
        if (current) {
          jump(leftFor(current));
          paint();
        }
      }, 120);
    },
    { passive: true },
  );
  requestAnimationFrame(function () {
    rebalance();
    jump(leftFor(current));
    paint();
  });
}
function makeRing(track) {
  if (!track) return;
  const idxEl = document.getElementById('workIndex'),
    nameEl = document.getElementById('workName');
  const reducedM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = Array.prototype.filter.call(track.children, function (c) {
    return c.matches('.project');
  });
  if (!all.length) return;
  track.classList.add('ring');
  all.forEach(function (c) {
    c.classList.remove('tilt', 'reveal');
  });
  let pos = 0,
    anim = null,
    R = 0,
    lift = 0,
    step = 0,
    cw = 340,
    current = all[0],
    focusable = null;
  function list() {
    return all.filter(function (c) {
      return !c.hidden;
    });
  }
  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function wrap(a, n) {
    a = ((a % n) + n) % n;
    return a > n / 2 ? a - n : a;
  }
  function measure() {
    const l = list(),
      n = l.length;
    cw = (l[0] || all[0]).offsetWidth || 340;
    step = n > 0 ? (2 * Math.PI) / n : 0;
    const w = track.clientWidth,
      spread = n > 1 ? Math.max(Math.sin(step), 0.62) : 1;
    const vw = document.documentElement.clientWidth || w;
    R = n > 1 ? Math.min((cw * 1.3) / spread, Math.max(cw * 0.62, (vw - cw) / 2 + cw * 0.15)) : 0;
    lift = R * (w < 700 ? 0.34 : 0.24);
    let h = 0;
    l.forEach(function (c) {
      h = Math.max(h, c.offsetHeight);
    });
    track.style.setProperty('--rt', (lift * 2 * 0.62 + 18).toFixed(0) + 'px');
    track.style.setProperty('--rh', (lift * 2 * 0.62 + h + 44).toFixed(0) + 'px');
  }
  function render() {
    const l = list(),
      n = l.length;
    if (!n) return;
    let best = null,
      bd = 1e9;
    l.forEach(function (c, k) {
      const a = wrap(k - pos, n),
        ang = a * step,
        x = R * Math.sin(ang),
        z = R * (Math.cos(ang) - 1),
        d = (1 - Math.cos(ang)) / 2;
      c.style.transform =
        'translate3d(' +
        x.toFixed(1) +
        'px,' +
        (-(1 - Math.cos(ang)) * lift).toFixed(1) +
        'px,' +
        z.toFixed(1) +
        'px) rotateY(' +
        (Math.sin(ang) * 42).toFixed(2) +
        'deg)';
      c.style.zIndex = String(1000 - Math.round(d * 1000));
      c.style.opacity = (1 - d * 0.4).toFixed(3);
      c.style.setProperty('--d', d.toFixed(3));
      c.classList.toggle('is-back', d > 0.82);
      if (Math.abs(a) < bd) {
        bd = Math.abs(a);
        best = c;
      }
    });
    l.forEach(function (c) {
      const on = c === best;
      c.classList.toggle('is-center', on);
      if (on) c.removeAttribute('data-cursor');
      else c.setAttribute('data-cursor', wrap(l.indexOf(c) - pos, n) < 0 ? 'prev' : 'next');
    });
    if (best !== focusable) {
      focusable = best;
      all.forEach(function (c) {
        c.querySelectorAll('a,button').forEach(function (el) {
          if (c === best) el.removeAttribute('tabindex');
          else el.setAttribute('tabindex', '-1');
        });
      });
    }
    current = best;
    const h = best.querySelector('h3');
    idxEl.textContent = pad(l.indexOf(best) + 1) + ' / ' + pad(n);
    nameEl.textContent = h ? h.textContent : '';
  }
  function finish() {
    if (!anim) return;
    cancelAnimationFrame(anim.raf);
    pos = anim.to;
    anim = null;
    render();
  }
  function animateTo(to) {
    finish();
    if (reducedM || Math.abs(to - pos) < 0.001) {
      pos = to;
      render();
      return;
    }
    const from = pos,
      t0 = performance.now(),
      D = Math.min(1100, 520 + Math.abs(to - from) * 170);
    anim = { to: to, raf: 0 };
    (function tick(now) {
      if (!anim) return;
      const k = Math.min(1, (now - t0) / D),
        e = 1 - Math.pow(1 - k, 3);
      pos = from + (to - from) * e;
      render();
      if (k < 1) anim.raf = requestAnimationFrame(tick);
      else {
        anim = null;
        pos = to;
        render();
      }
    })(t0);
  }
  function stepBy(dir) {
    const to = (anim ? anim.to : Math.round(pos)) + dir;
    animateTo(to);
  }
  function goTo(c) {
    const l = list(),
      n = l.length,
      k = l.indexOf(c);
    if (k < 0) return;
    const base = anim ? anim.to : pos;
    animateTo(base + wrap(k - base, n));
  }
  let moved = 0;
  track.addEventListener(
    'click',
    function (e) {
      if (moved > 6) {
        e.preventDefault();
        e.stopPropagation();
        moved = 0;
        return;
      }
      const c = e.target.closest && e.target.closest('.project');
      if (!c) return;
      if (c !== current || anim) {
        e.preventDefault();
        e.stopPropagation();
        goTo(c);
      }
    },
    true,
  );
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    }
  });
  track.addEventListener('focusin', function (e) {
    const c = e.target.closest && e.target.closest('.project');
    if (c && c !== current) goTo(c);
  });
  /* drag or swipe sideways to spin the ring */
  let sx = 0,
    sy = 0,
    sp = 0,
    pid = null,
    horiz = false;
  track.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    finish();
    pid = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
    sp = pos;
    moved = 0;
    horiz = false;
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  window.addEventListener(
    'pointermove',
    function (e) {
      if (pid === null || e.pointerId !== pid) return;
      const dx = e.clientX - sx,
        dy = e.clientY - sy;
      if (!horiz) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          horiz = true;
          track.classList.add('is-dragging');
          try {
            track.setPointerCapture(pid);
          } catch {}
          try {
            window.getSelection().removeAllRanges();
          } catch {}
        } else return;
      }
      moved = Math.abs(dx);
      pos = sp - dx / (cw * 0.95);
      render();
    },
    { passive: true },
  );
  function endDrag() {
    if (pid === null) return;
    pid = null;
    if (horiz) {
      horiz = false;
      track.classList.remove('is-dragging');
      animateTo(Math.round(pos));
    }
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  /* sideways trackpad scrolling spins it too */
  let wacc = 0,
    wt = 0;
  track.addEventListener(
    'wheel',
    function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      wacc += e.deltaX;
      clearTimeout(wt);
      wt = setTimeout(function () {
        wacc = 0;
      }, 180);
      if (Math.abs(wacc) > 60) {
        stepBy(wacc > 0 ? 1 : -1);
        wacc = 0;
      }
    },
    { passive: false },
  );
  /* filters: start again from the first matching project */
  document.querySelectorAll('.filter').forEach(function (b) {
    b.addEventListener('click', function () {
      requestAnimationFrame(function () {
        finish();
        pos = 0;
        measure();
        render();
      });
    });
  });
  let rz = 0;
  window.addEventListener(
    'resize',
    function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        finish();
        pos = Math.round(pos);
        measure();
        render();
      }, 120);
    },
    { passive: true },
  );
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(function () {
      measure();
      render();
    });
  window.addEventListener('load', function () {
    measure();
    render();
  });
  measure();
  render();
}
(function carousels() {
  makeRing(document.getElementById('workTrack'));
  makeCarousel(document.getElementById('certTrack'), { item: '.cert', title: '.cert-body strong', index: 'certIndex', name: 'certName', centreCursor: 'view' });
  /* What I do: the highlight follows the cursor */
  if (window.matchMedia('(pointer: fine)').matches)
    document.querySelectorAll('.svc,.tl-body').forEach(function (box) {
      box.addEventListener(
        'pointermove',
        function (e) {
          const r = box.getBoundingClientRect();
          box.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
          box.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
        },
        { passive: true },
      );
    });
})();
