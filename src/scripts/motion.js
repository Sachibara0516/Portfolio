/* ==========================================================================
   Atmosphere & motion: shared scroll velocity, inertial scroll, WebGL smoke,
   rising embers, custom cursor + click sparks, magnetic buttons, 3D tilt,
   stickers, tape skew, laptop stage, hero fade-out and the dock.
   ========================================================================== */
(function () {
  'use strict';
  const root = document.documentElement;
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = reducedMQ.matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const motion = { v: 0, speed: 0 };
  const phone = window.matchMedia('(max-width: 760px),(hover: none)').matches;
  /* background effects begin once the page itself is ready, and stay under a frame budget */
  function whenIdle(fn) {
    if (phone && !reduced) {
      let done = false,
        once = function () {
          if (done) return;
          done = true;
          evs.forEach(function (n) {
            window.removeEventListener(n, once);
          });
          if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 800 });
          else fn();
        },
        evs = ['scroll', 'touchstart', 'pointerdown', 'keydown'];
      evs.forEach(function (n) {
        window.addEventListener(n, once, { passive: true });
      });
      window.addEventListener('load', function () {
        setTimeout(once, 3500);
      });
      return;
    }
    const go = function () {
      if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 1500 });
      else setTimeout(fn, 300);
    };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
  }
  const FRAME = phone ? 48 : 30;

  /* ---------- shared scroll velocity (read by every canvas each frame) ---------- */
  (function track() {
    let last = window.scrollY;
    function loop() {
      const y = window.scrollY;
      motion.v += (y - last - motion.v) * 0.15;
      motion.speed = Math.min(1, Math.abs(motion.v) / 40);
      last = y;
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  })();

  /* ---------- inertial page scroll (mouse / trackpad; touch stays native) ---------- */
  let lenis = null;
  if (!reduced && !phone)
    import('lenis')
      .then(function (module) {
        lenis = new module.default({
          duration: 1.15,
          easing: function (t) {
            return Math.min(1, 1.001 - Math.pow(2, -10 * t));
          },
          wheelMultiplier: 0.9,

          prevent: function (node) {
            return !!(node && node.closest && node.closest('dialog,[data-lenis-prevent]'));
          },
        });
        (function raf(t) {
          lenis.raf(t);
          requestAnimationFrame(raf);
        })(performance.now());
        /* same-page links glide there, then settle exactly under the header even if images load mid-flight */
        const padTop = function () {
          return parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
        };
        document.addEventListener('click', function (e) {
          if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          const a = e.target.closest && e.target.closest('a[href^="#"]');
          if (!a || a.classList.contains('skip')) return;
          const id = a.getAttribute('href').slice(1);
          if (!id || /^case-/.test(id)) return;
          const el = document.getElementById(id);
          if (!el) return;
          e.preventDefault();
          lenis.start();
          const go = function (dur, done) {
            lenis.scrollTo(Math.max(0, el.getBoundingClientRect().top + window.scrollY - padTop()), { duration: dur, onComplete: done });
          };
          go(1.15, function () {
            if (Math.abs(el.getBoundingClientRect().top - padTop()) > 3) go(0.45);
          });
          if (id !== 'home') {
            try {
              history.pushState(null, '', '#' + id);
            } catch {}
          }
        });
        /* freeze the page while a dialog or the mobile menu is open */
        const sync = function () {
          if (document.querySelector('dialog[open]') || document.body.classList.contains('menu-open')) lenis.stop();
          else lenis.start();
        };
        new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class', 'style'], subtree: false });
        document.querySelectorAll('dialog').forEach(function (d) {
          new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ['open'] });
        });
      })
      .catch(function () {
        lenis = null;
      });

  /* ---------- WebGL smoke (domain-warped fbm, lit from inside) ---------- */
  whenIdle(function smoke() {
    const canvas = document.getElementById('fxSmoke');
    if (!canvas) return;
    let gl = null;
    try {
      gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false, alpha: true });
    } catch {}
    if (!gl) {
      canvas.style.display = 'none';
      return;
    }
    const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const FRAG =
      'precision mediump float;uniform vec2 res;uniform float t;uniform vec2 mouse;uniform float scroll;uniform float flow;uniform float vel;uniform float stir;uniform float light;' +
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
      'float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*n(p);p=r*p*2.02+3.1;a*=.5;}return v;}' +
      'void main(){vec2 uv=gl_FragCoord.xy/res;vec2 p=(gl_FragCoord.xy-.5*res)/res.y;p.y-=scroll;' +
      'vec2 m=(mouse-.5*res)/res.y;m.y-=scroll;float d=length(p-m);' +
      'p+=(p-m)*.18*exp(-d*d*6.);float sw=stir*exp(-d*d*5.);vec2 o=p-m;float cs=cos(sw),sn=sin(sw);p=m+vec2(cs*o.x-sn*o.y,sn*o.x+cs*o.y);' +
      'p.y/=1.+.35*vel;float tt=t*.05+flow;' +
      'vec2 q=vec2(fbm(p*1.4+vec2(tt,-tt*.6)),fbm(p*1.4+vec2(-tt*.8,tt)+5.2));' +
      'vec2 r=vec2(fbm(p*1.8+3.*q+vec2(1.7,9.2)+tt*.9),fbm(p*1.8+3.*q+vec2(8.3,2.8)-tt*.7));' +
      'float f=fbm(p*1.6+3.2*r);float smoke=smoothstep(.28,1.,f*f*2.1+.3*length(q));' +
      'smoke*=.55+.45*smoothstep(1.05,.1,abs(uv.y-.45));smoke*=.75+.25*uv.y;' +
      'vec3 ash=mix(mix(vec3(.14,.13,.135),vec3(.52,.5,.51),smoke),mix(vec3(.98,.965,.95),vec3(.79,.75,.74),smoke),light);' +
      'vec2 l1=vec2(-.75+.25*sin(t*.07),-.35+.15*cos(t*.05));vec2 l2=vec2(.8+.2*cos(t*.06),.3+.2*sin(t*.08));' +
      'float g1=(1.+vel*.9)*.7*exp(-dot(p-l1,p-l1)*2.2)+.55*exp(-d*d*5.);float g2=.7*exp(-dot(p-l2,p-l2)*2.8);' +
      'float tex=(.35+smoke)*(.6+.4*fbm(p*3.-tt*2.));' +
      'vec3 rose=mix(mix(vec3(.62,.12,.3),vec3(.96,.6,.72),smoke),mix(vec3(.6,.14,.32),vec3(.84,.5,.6),smoke),light);' +
      'vec3 peach=mix(mix(vec3(.62,.34,.22),vec3(.95,.76,.6),smoke),mix(vec3(.72,.42,.26),vec3(.88,.68,.54),smoke),light);' +
      'vec3 col=mix(ash,rose,clamp(g1*tex,0.,.62));col=mix(col,peach,clamp(g2*tex,0.,.5));' +
      'float a=clamp(smoke*mix(.6,.4,light)+(g1+g2)*tex*.22,0.,mix(.82,.5,light));gl_FragColor=vec4(col,a);}';
    function sh(type, src) {
      const x = gl.createShader(type);
      gl.shaderSource(x, src);
      gl.compileShader(x);
      return x;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.style.display = 'none';
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const U = {};
    ['res', 't', 'mouse', 'scroll', 'flow', 'vel', 'stir', 'light'].forEach(function (k) {
      U[k] = gl.getUniformLocation(prog, k);
    });
    let SCALE = phone ? 0.24 : 0.4,
      w = 1,
      h = 1,
      lastFrame = 0,
      slow = 0;
    function size() {
      w = Math.max(1, Math.round(window.innerWidth * SCALE));
      h = Math.max(1, Math.round(window.innerHeight * SCALE));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    size();
    let mx = w / 2,
      my = h / 2,
      tx = mx,
      ty = my,
      raf = 0,
      flow = 0,
      stir = 0,
      stopped = false,
      start = performance.now(),
      running = false;
    function isLight() {
      return root.getAttribute('data-theme') === 'light' ? 1 : 0;
    }
    window.addEventListener(
      'pointermove',
      function (e) {
        tx = e.clientX * SCALE;
        ty = (window.innerHeight - e.clientY) * SCALE;
      },
      { passive: true },
    );
    function frame(now) {
      if (running) {
        raf = requestAnimationFrame(frame);
        const gap = now - lastFrame;
        if (gap < FRAME) return;
        /* a device that cannot keep up gets a smaller canvas, then a still one */
        if (lastFrame && gap < 1000) {
          slow = gap > FRAME * 2.4 ? slow + 1 : Math.max(0, slow - 1);
          if (slow > 24) {
            slow = 0;
            if (SCALE > 0.18) {
              SCALE *= 0.6;
              size();
            } else {
              pause();
              running = false;
              stopped = true;
            }
          }
        }
        lastFrame = now;
      }
      const pmx = mx,
        pmy = my;
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;
      const mv = Math.hypot(mx - pmx, my - pmy) / Math.max(1, h);
      stir += (Math.min(1.6, mv * 60) - stir) * 0.06;
      flow += motion.v * 0.0009;
      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.t, reduced ? 20 : (now - start) / 1000);
      gl.uniform2f(U.mouse, mx, my);
      gl.uniform1f(U.scroll, (window.scrollY / window.innerHeight) * 0.18);
      gl.uniform1f(U.flow, flow);
      gl.uniform1f(U.vel, motion.speed);
      gl.uniform1f(U.stir, reduced ? 0 : stir);
      gl.uniform1f(U.light, isLight());
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function play() {
      if (running || reduced || stopped || document.hidden) return;
      running = true;
      lastFrame = 0;
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      running = false;
      cancelAnimationFrame(raf);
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
          size();
          if (!running) frame(performance.now());
        }, 120);
      },
      { passive: true },
    );
    document.addEventListener('themechange', function () {
      if (!running) frame(performance.now());
    });
    if (reduced) {
      frame(performance.now());
      window.addEventListener(
        'scroll',
        function () {
          frame(performance.now());
        },
        { passive: true },
      );
    } else play();
  });

  /* ---------- embers rising through the smoke ---------- */
  whenIdle(function embers() {
    const canvas = document.getElementById('fxEmbers');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const DARK = ['255,255,255', '242,131,165', '244,169,191', '246,193,156', '150,156,148'],
      LIGHT = ['142,31,71', '211,79,118', '160,74,44', '120,124,116', '142,31,71'];
    let w = 0,
      h = 0,
      dpr = 1,
      raf = 0,
      stars = [],
      running = false,
      prev = performance.now();
    function palette() {
      return root.getAttribute('data-theme') === 'light' ? LIGHT : DARK;
    }
    function resize() {
      dpr = phone ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(phone ? 34 : 120, Math.round((w * h) / 9000));
      stars = [];
      for (let i = 0; i < count; i++) {
        const depth = Math.random(),
          glow = Math.random() < 0.6;
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.4 + depth * (glow ? 1.6 : 1.1),
          depth: depth,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.8,
          c: glow ? 1 + Math.floor(Math.random() * 3) : Math.random() < 0.5 ? 0 : 4,
          glow: glow,
        });
      }
    }
    function draw(t) {
      if (running) {
        raf = requestAnimationFrame(draw);
        if (t - prev < FRAME) return;
      }
      const dt = Math.min(100, t - prev) / 16.7;
      prev = t;
      ctx.clearRect(0, 0, w, h);
      const scroll = window.scrollY,
        boost = 1 + motion.speed * 6,
        pal = palette();
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!reduced) {
          s.y -= (0.15 + s.depth * 0.55) * s.speed * 0.5 * boost * dt;
          s.x += Math.sin(t * 0.0006 * s.speed + s.phase) * 0.25 * dt;
          if (s.y < -10) {
            s.y = h + 10;
            s.x = Math.random() * w;
          }
        }
        const y = ((((s.y - scroll * (0.04 + s.depth * 0.12)) % (h + 20)) + h + 20) % (h + 20)) - 10;
        const flick = reduced ? 0.7 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.004 * s.speed + s.phase));
        const a = Math.min(1, flick * (0.4 + s.depth * 0.6) * (1 + motion.speed * 0.8));
        if (s.depth > 0.6 && s.glow) {
          ctx.beginPath();
          ctx.fillStyle = 'rgba(' + pal[s.c] + ',' + a * 0.12 + ')';
          ctx.arc(s.x, y, s.r * 4, 0, 6.2832);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + pal[s.c] + ',' + a + ')';
        ctx.arc(s.x, y, s.r, 0, 6.2832);
        ctx.fill();
      }
    }
    function play() {
      if (running || reduced || document.hidden) return;
      running = true;
      prev = performance.now();
      raf = requestAnimationFrame(draw);
    }
    function pause() {
      running = false;
      cancelAnimationFrame(raf);
    }
    resize();
    document.addEventListener('visibilitychange', function () {
      document.hidden ? pause() : play();
    });
    window.addEventListener(
      'resize',
      function () {
        resize();
        if (!running) draw(performance.now());
      },
      { passive: true },
    );
    document.addEventListener('themechange', function () {
      if (!running) draw(performance.now());
    });
    if (reduced) {
      draw(performance.now());
      window.addEventListener(
        'scroll',
        function () {
          draw(performance.now());
        },
        { passive: true },
      );
    } else play();
  });

  /* ---------- custom cursor (fine pointers) + click sparks (everywhere) ---------- */
  (function cursor() {
    if (reduced) return;
    const HOVER = 'a,button,[role="tab"],[data-cursor],summary,label,select';
    const dot = document.getElementById('cursorDot'),
      ring = document.getElementById('cursorRing'),
      label = document.getElementById('cursorLabel');
    if (fine && dot && ring) {
      root.classList.add('has-cursor');
      let x = -100,
        y = -100,
        rx = x,
        ry = y,
        lastLabel = '';
      window.addEventListener(
        'pointermove',
        function (e) {
          if (e.pointerType !== 'mouse') return;
          x = e.clientX;
          y = e.clientY;
          dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
          ring.classList.remove('is-gone');
          dot.classList.remove('is-gone');
          hoverState(e.target);
        },
        { passive: true },
      );
      /* the page can scroll under a resting mouse: re-check what is beneath it */
      let scrollCheck = 0;
      window.addEventListener(
        'scroll',
        function () {
          if (scrollCheck || x < 0) return;
          scrollCheck = requestAnimationFrame(function () {
            scrollCheck = 0;
            hoverState(document.elementFromPoint(x, y));
          });
        },
        { passive: true },
      );
      function hoverState(target) {
        const tg = target && target.closest ? target : null;
        const t = tg ? tg.closest(HOVER) : null,
          typing = tg ? tg.closest('input,textarea,[contenteditable]') : null;
        ring.classList.toggle('is-hover', !!t && !typing);
        ring.classList.toggle('is-text', !!typing);
        dot.classList.toggle('is-text', !!typing);
        const l = t && !typing ? t.getAttribute('data-cursor') || '' : '';
        if (l !== lastLabel) {
          label.textContent = l;
          ring.classList.toggle('has-label', !!l);
          lastLabel = l;
        }
      }
      (function loop() {
        if (Math.abs(x - rx) + Math.abs(y - ry) < 0.1) {
          requestAnimationFrame(loop);
          return;
        }
        rx += (x - rx) * 0.2;
        ry += (y - ry) * 0.2;
        ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
        requestAnimationFrame(loop);
      })();
      window.addEventListener('pointerdown', function () {
        ring.classList.add('is-down');
      });
      window.addEventListener('pointerup', function () {
        ring.classList.remove('is-down');
      });
      document.addEventListener('mouseout', function (e) {
        if (!e.relatedTarget) {
          ring.classList.add('is-gone');
          dot.classList.add('is-gone');
        }
      });
      /* a modal dialog sits in the top layer, above the cursor: hand back the system cursor there */
      const dialogSync = function () {
        root.classList.toggle('has-cursor', !document.querySelector('dialog[open]'));
        if (document.querySelector('dialog[open]')) {
          ring.classList.add('is-gone');
          dot.classList.add('is-gone');
        }
      };
      document.querySelectorAll('dialog').forEach(function (d) {
        new MutationObserver(dialogSync).observe(d, { attributes: true, attributeFilter: ['open'] });
      });
    }
    const c = document.getElementById('sparks');
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let sparks = [],
      raf = 0,
      COLORS = ['251,224,232', '242,131,165', '246,193,156', '244,169,191'];
    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function draw(t) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      sparks = sparks.filter(function (s) {
        return t - s.born < 520;
      });
      sparks.forEach(function (s) {
        const k = Math.max(0, (t - s.born) / 520),
          ease = 1 - Math.pow(1 - k, 3),
          d0 = 6 + ease * 34,
          d1 = d0 + s.len * (1 - k);
        ctx.strokeStyle = 'rgba(' + s.c + ',' + (1 - k) + ')';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(s.a) * d0, s.y + Math.sin(s.a) * d0);
        ctx.lineTo(s.x + Math.cos(s.a) * d1, s.y + Math.sin(s.a) * d1);
        ctx.stroke();
      });
      raf = sparks.length ? requestAnimationFrame(draw) : 0;
    }
    size();
    window.addEventListener('resize', size, { passive: true });
    window.addEventListener(
      'pointerdown',
      function (e) {
        const now = performance.now();
        for (let i = 0; i < 9; i++)
          sparks.push({
            x: e.clientX,
            y: e.clientY,
            born: now,
            a: (i / 9) * Math.PI * 2 + Math.random() * 0.3,
            len: 8 + Math.random() * 10,
            c: COLORS[i % COLORS.length],
          });
        if (!raf) raf = requestAnimationFrame(draw);
      },
      { passive: true },
    );
  })();

  /* ---------- magnetic buttons + 3D tilt cards (one listener, fine pointers) ---------- */
  (function interactions() {
    if (reduced || !fine) return;
    let mag = null,
      tilt = null;
    function release(el, tr) {
      el.style.transition = tr;
      el.style.transform = '';
      setTimeout(function () {
        if (el !== mag && el !== tilt) el.style.transition = '';
      }, 650);
    }
    document.addEventListener(
      'pointermove',
      function (e) {
        const tg = e.target && e.target.closest ? e.target : null;
        const m = tg ? tg.closest('.magnetic') : null;
        if (mag && m !== mag) release(mag, 'transform .6s cubic-bezier(.2,.8,.2,1)');
        mag = m;
        if (m) {
          const r = m.getBoundingClientRect(),
            dx = e.clientX - (r.left + r.width / 2),
            dy = e.clientY - (r.top + r.height / 2);
          m.style.transition = 'transform .2s ease-out,background-color .3s,box-shadow .3s,border-color .3s';
          m.style.transform = 'translate(' + (dx * 0.25).toFixed(1) + 'px,' + (dy * 0.35).toFixed(1) + 'px)';
        }
        let t = tg ? tg.closest('.tilt') : null;
        if (t && !t.classList.contains('visible') && root.classList.contains('js-motion') && t.classList.contains('reveal')) t = null;
        if (tilt && t !== tilt) release(tilt, 'transform .6s cubic-bezier(.2,.8,.2,1),border-color .35s,box-shadow .35s');
        tilt = t;
        if (t) {
          const b = t.getBoundingClientRect(),
            px = (e.clientX - b.left) / b.width - 0.5,
            py = (e.clientY - b.top) / b.height - 0.5,
            k = Math.min(1, 380 / Math.max(b.width, b.height));
          t.style.transition = 'transform .15s ease-out,border-color .35s,box-shadow .35s';
          t.style.transform = 'perspective(1000px) rotateX(' + (-py * 9 * k).toFixed(2) + 'deg) rotateY(' + (px * 11 * k).toFixed(2) + 'deg) translateY(-4px)';
        }
      },
      { passive: true },
    );
    root.addEventListener('pointerleave', function () {
      if (mag) release(mag, 'transform .6s cubic-bezier(.2,.8,.2,1)');
      if (tilt) release(tilt, 'transform .6s cubic-bezier(.2,.8,.2,1)');
      mag = tilt = null;
    });
  })();

  /* ---------- cursor labels on recurring controls ---------- */
  document.querySelectorAll('.project [data-case]').forEach(function (b) {
    if (!b.hasAttribute('data-cursor')) b.setAttribute('data-cursor', 'read');
  });
  document.querySelectorAll('a.cert').forEach(function (a) {
    a.setAttribute('data-cursor', 'view');
  });
  document.querySelectorAll('.project-actions a[target="_blank"]').forEach(function (a) {
    if (!a.hasAttribute('data-cursor')) a.setAttribute('data-cursor', 'open');
  });

  /* ---------- draggable stickers (double-click resets) ---------- */
  document.querySelectorAll('.sticker').forEach(function (el) {
    let pos = { x: 0, y: 0 },
      drag = null,
      rot = parseFloat(getComputedStyle(el).getPropertyValue('--rot')) || 0;
    function apply(lift) {
      el.style.transform = 'translate(' + pos.x + 'px,' + pos.y + 'px) rotate(' + (lift ? rot / 2 : rot) + 'deg) scale(' + (lift ? 1.12 : 1) + ')';
    }
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      drag = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };
      el.classList.add('is-dragging');
      apply(true);
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      pos = { x: drag.ox + e.clientX - drag.sx, y: drag.oy + e.clientY - drag.sy };
      apply(true);
    });
    function end() {
      if (!drag) return;
      drag = null;
      el.classList.remove('is-dragging');
      apply(false);
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('dblclick', function () {
      pos = { x: 0, y: 0 };
      apply(false);
    });
  });

  /* ---------- marker sweep on the hero phrase ---------- */
  const marker = document.getElementById('heroMarker');
  if (marker)
    setTimeout(
      function () {
        marker.classList.add('in');
      },
      reduced ? 0 : 700,
    );

  /* ---------- scroll-driven: tape skew, hero fade, laptop stage, dock ring ---------- */
  const tapes = document.getElementById('tapes'),
    stage = document.getElementById('stage'),
    laptop = document.getElementById('laptop');
  const hero = document.getElementById('home'),
    heroGrid = hero ? hero.querySelector('.hero-grid') : null;
  const dock = document.getElementById('dock'),
    ring = document.getElementById('dockRing'),
    CIRC = 2 * Math.PI * 20;
  const stageFallback = window.matchMedia('(max-height: 620px) and (max-width: 1040px)');
  let skew = 0,
    lastY = window.scrollY,
    dirty = true,
    stageMoved = null;
  window.addEventListener('load', function () {
    dirty = true;
  });
  function clamp(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function tick() {
    const y = window.scrollY,
      vh = window.innerHeight;
    if (!dirty && !reduced && y === lastY && Math.abs(skew) < 0.02) return;
    dirty = false;
    if (!reduced) {
      if (tapes) {
        const target = Math.max(-7, Math.min(7, (y - lastY) * 0.22));
        skew += (target - skew) * 0.12;
        tapes.style.setProperty('--skew', skew.toFixed(2) + 'deg');
      }
      if (heroGrid && hero) {
        const hp = clamp(y / (hero.offsetHeight || vh));
        if (hp < 1) {
          heroGrid.style.transform = hp ? 'translate3d(0,' + (-hp * 120).toFixed(1) + 'px,0)' : '';
          heroGrid.style.opacity = hp ? String(Math.max(0, 1 - hp * 1.25).toFixed(3)) : '';
        }
      }
      if (stage && laptop) {
        if (stageFallback.matches) {
          stage.style.removeProperty('--p');
          laptop.style.removeProperty('--open');
        } else {
          const r = stage.getBoundingClientRect(),
            total = Math.max(1, stage.offsetHeight - vh);
          const sp = r.top > vh ? 0 : clamp((vh - r.top) / (total + vh)); /* 0 when the stage enters, 1 when it leaves */
          const open = clamp((-r.top / total) * 1.15); /* lid opens while the stage is pinned */
          stage.style.setProperty('--p', sp.toFixed(4));
          laptop.style.setProperty('--open', Math.min(1, open * 2.6).toFixed(4));
          /* the scene flies in as the section settles and leaves with it */
          const arrive = (0.45 * vh - r.top) / (0.45 * vh + 0.14 * total),
            leave = 1 - (-r.top - total - 0.04 * vh) / (0.55 * vh);
          if (stageMoved) stageMoved(clamp(-r.top / total), clamp(Math.min(arrive, leave)));
        }
      }
    }
    if (dock) {
      const max = root.scrollHeight - vh,
        pr = max > 0 ? clamp(y / max) : 0;
      dock.classList.toggle('is-shown', y > vh * 1.2);
      if (ring) ring.style.strokeDashoffset = (CIRC * (1 - pr)).toFixed(2);
    }
    lastY = y;
  }
  if (reduced) {
    tick();
    window.addEventListener('scroll', tick, { passive: true });
  } else
    (function loop() {
      tick();
      requestAnimationFrame(loop);
    })();
  window.addEventListener(
    'resize',
    function () {
      dirty = true;
      tick();
    },
    { passive: true },
  );

  /* ---------- 3D studio: loads near the stage, follows the scroll, answers to drag and keys ---------- */
  (function desk() {
    const el = document.getElementById('desk'),
      roles = document.getElementById('stageRoles');
    if (!stage || !el || !roles) return;
    let buttons = Array.from(roles.querySelectorAll('button')),
      scene = null,
      act = 0,
      q = 0,
      built = 0,
      ACTS = [0.14, 0.63, 0.95];
    function setAct(i) {
      if (i === act) return;
      act = i;
      buttons.forEach(function (b, k) {
        if (k === i) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
      if (scene) scene.act(i);
    }
    stageMoved = function (v, b) {
      q = v;
      built = b;
      setAct(v < 0.47 ? 0 : v < 0.78 ? 1 : 2);
      if (scene) {
        scene.progress(v);
        scene.build(b);
      }
    };
    buttons.forEach(function (b, i) {
      b.addEventListener('click', function () {
        if (reduced || stageFallback.matches) {
          setAct(i);
          if (scene) scene.progress(ACTS[i]);
          return;
        }
        const to = stage.getBoundingClientRect().top + window.scrollY + (stage.offsetHeight - window.innerHeight) * ACTS[i];
        if (lenis) lenis.scrollTo(to, { duration: 1.2 });
        else window.scrollTo({ top: to, behavior: 'smooth' });
      });
    });
    if (!('IntersectionObserver' in window) || (navigator.connection && navigator.connection.saveData)) return;
    function start() {
      if (stageFallback.matches) return;
      const probe = document.createElement('canvas');
      if (!probe.getContext('webgl2')) return;
      Promise.all([
        import('./studio-scene.js'),
        document.fonts ? Promise.all([document.fonts.load('600 20px "Chakra Petch"'), document.fonts.load('500 20px "Red Hat Mono"')]) : 0,
      ])
        .then(function (r) {
          scene = r[0].createStudio(document.getElementById('deskCanvas'), {
            art: JSON.parse(el.dataset.art),
            reduced: reduced,
            phone: phone,
            light: root.getAttribute('data-theme') === 'light',
            onLost: function () {
              stage.classList.remove('is-3d');
              scene = null;
            },
          });
          scene.act(act);
          scene.progress(reduced ? ACTS[0] : q);
          scene.build(built);
          stage.classList.add('is-3d');
          scene.resize();
          new ResizeObserver(function () {
            if (scene) scene.resize();
          }).observe(el);
          document.addEventListener('themechange', function () {
            if (scene) scene.setTheme(root.getAttribute('data-theme') === 'light');
          });
          let near = false,
            sync = function () {
              if (!scene) return;
              if (near && !document.hidden) scene.play();
              else scene.pause();
            };
          new IntersectionObserver(function (e) {
            near = e[0].isIntersecting;
            sync();
          }).observe(stage);
          document.addEventListener('visibilitychange', sync);
          if (fine)
            stage.addEventListener(
              'pointermove',
              function (e) {
                if (scene) scene.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
              },
              { passive: true },
            );
          let id = null;
          el.addEventListener('pointerdown', function (e) {
            if (e.button !== 0 || !scene) return;
            id = e.pointerId;
            try {
              el.setPointerCapture(id);
            } catch {}
            el.classList.add('is-dragging');
            scene.dragStart(e.clientX, e.clientY);
          });
          el.addEventListener('pointermove', function (e) {
            if (e.pointerId === id && scene) scene.dragMove(e.clientX, e.clientY);
          });
          const end = function (e) {
            if (e.pointerId !== id) return;
            id = null;
            el.classList.remove('is-dragging');
            if (scene) scene.dragEnd();
          };
          el.addEventListener('pointerup', end);
          el.addEventListener('pointercancel', end);
          el.addEventListener('keydown', function (e) {
            const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
            if (m && scene) {
              e.preventDefault();
              scene.turn(m[0], m[1]);
            }
          });
        })
        .catch(function () {
          stage.classList.remove('is-3d');
        });
    }
    let gate = new IntersectionObserver(
      function (e) {
        if (e[0].isIntersecting) {
          gate.disconnect();
          start();
        }
      },
      { rootMargin: '60% 0px' },
    );
    let armed = false,
      arm = function () {
        if (armed) return;
        armed = true;
        gate.observe(stage);
      };
    if (window.scrollY > 40) arm();
    else
      ['scroll', 'pointermove', 'touchstart', 'keydown'].forEach(function (n) {
        window.addEventListener(n, arm, { once: true, passive: true });
      });
  })();

  /* sections outside the viewport stop animating */
  if ('IntersectionObserver' in window) {
    const rest = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          e.target.classList.toggle('is-resting', !e.isIntersecting);
        });
      },
      { rootMargin: '120px 0px' },
    );
    document.querySelectorAll('main > *, footer').forEach(function (el) {
      rest.observe(el);
    });
  }

  /* the dock's back-to-top should also work without Lenis */
  const top = document.querySelector('.dock-top');
  if (top)
    top.addEventListener('click', function (e) {
      if (lenis || top.getAttribute('href') !== '#home') return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
})();
