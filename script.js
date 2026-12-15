(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- mobile menu ---------- */
  const header = $('#siteHeader');
  const menuToggle = $('#menuToggle');
  const navLinks = $('#navLinks');
  const setMenu = (open) => {
    navLinks.classList.toggle('open', open);
    header.classList.toggle('mobile-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  };
  menuToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
  $$('a', navLinks).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- header background on scroll ---------- */
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- reveal on scroll ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); revealIO.unobserve(entry.target); }
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach(el => revealIO.observe(el));

  /* ---------- typing role line in the hero ---------- */
  const roleEl = $('#roleText');
  if (roleEl && !reduce) {
    const words = ['Developer & Designer', 'Game Developer', 'Web Developer', 'UI/UX Designer'];
    let w = 0, c = words[0].length, deleting = true;
    const tick = () => {
      const word = words[w];
      c += deleting ? -1 : 1;
      roleEl.textContent = word.slice(0, c);
      let delay = deleting ? 35 : 70;
      if (!deleting && c === word.length) { deleting = true; delay = 1800; }
      else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 1800);
  }

  /* ---------- hide a project video if its file is missing (placeholder shows instead) ---------- */
  $$('.project-media video').forEach(v => {
    const src = $('source', v);
    if (src) src.addEventListener('error', () => v.remove());
  });

  /* ---------- bubble playground ---------- */
  const arena = $('#bubbleArena');
  if (arena) {
    // [label shown, kind, logo file in images/logos/, full name for tooltip]
    const items = [
      ['Java', 'lang', 'java'], ['C#', 'lang', 'csharp'], ['PHP', 'lang', 'php'],
      ['JavaScript', 'lang', 'javascript'], ['Python', 'lang', 'python'], ['C++', 'lang', 'cpp'],
      ['GDScript', 'lang', 'godot'], ['SQL', 'lang', 'sql'],
      ['HTML', 'lang', 'html5'], ['CSS', 'lang', 'css3'],
      ['CodeIgniter', 'tool', 'codeigniter', 'CodeIgniter 4'], ['.NET', 'tool', 'dotnet', '.NET Framework'],
      ['Godot', 'tool', 'godot', 'Godot Engine'], ['Blender', 'tool', 'blender'],
      ['MySQL', 'tool', 'mysql'], ['VS Code', 'tool', 'vscode'], ['GitHub', 'tool', 'github'],
      ['XAMPP', 'tool', 'xampp'], ['NetBeans', 'tool', 'netbeans', 'Apache NetBeans'],
      ['Figma', 'tool', 'figma'], ['Canva', 'tool', 'canva'],
      ['Office', 'tool', 'microsoftoffice', 'Microsoft Office'], ['Workspace', 'tool', 'googleworkspace', 'Google Workspace'],
      ['Visual Studio', 'tool', 'visualstudio'], ['Git', 'tool', 'git']
    ];
    const MIN_SPEED = 0.35;   // keeps bubbles drifting
    const MAX_SPEED = 20;
    const RESTITUTION = 0.88;
    let W = 0, H = 0, scale = 1;

    const bubbles = items.map(([label, kind, logo, full]) => {
      const el = document.createElement('div');
      el.className = 'bubble ' + kind;
      el.title = full || label;
      const img = document.createElement('img');
      img.src = 'images/logos/' + logo + '.svg';
      img.alt = '';
      img.draggable = false;
      const span = document.createElement('span');
      span.textContent = label;
      el.append(img, span);
      arena.appendChild(el);
      const base = kind === 'lang' ? 48 : 54;   // logos need room: slightly larger bubbles
      return { el, img, base, r: base, x: 0, y: 0, vx: 0, vy: 0, drag: false, tx: 0, ty: 0, ox: 0, oy: 0, tvx: 0, tvy: 0 };
    });

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    const measure = () => {
      const rect = arena.getBoundingClientRect();
      W = rect.width; H = rect.height;
      scale = W < 520 ? 0.74 : W < 800 ? 0.88 : 1;
      arena.style.setProperty('--fs', (scale < 1 ? 10 : 11.5) + 'px');
      bubbles.forEach(b => {
        b.r = b.base * scale;
        b.el.style.width = b.el.style.height = (b.r * 2) + 'px';
        b.img.style.width = b.img.style.height = (b.r * 0.82) + 'px';
        b.x = clamp(b.x, b.r, W - b.r);
        b.y = clamp(b.y, b.r, H - b.r);
      });
    };

    let placed = false;
    const place = () => {
      const done = [];
      bubbles.forEach(b => {
        let ok = false;
        for (let i = 0; i < 400 && !ok; i++) {
          b.x = b.r + Math.random() * (W - 2 * b.r);
          b.y = b.r + Math.random() * (H - 2 * b.r);
          ok = done.every(o => Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r + 4);
        }
        const a = Math.random() * Math.PI * 2;
        const s = reduce ? 0 : 0.5 + Math.random() * 0.8;
        b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s;
        done.push(b);
      });
      placed = true;
    };

    const render = () => {
      bubbles.forEach(b => { b.el.style.transform = `translate3d(${b.x - b.r}px,${b.y - b.r}px,0)`; });
    };

    /* pointer (mouse hover pokes bubbles away) */
    const ptr = { x: 0, y: 0, active: false };
    arena.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = arena.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.active = true;
    });
    arena.addEventListener('pointerleave', () => { ptr.active = false; });

    const local = (e) => {
      const r = arena.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    /* drag + throw */
    bubbles.forEach(b => {
      b.el.addEventListener('pointerdown', e => {
        e.preventDefault();
        b.el.setPointerCapture(e.pointerId);
        const p = local(e);
        b.drag = true; b.ox = b.x - p.x; b.oy = b.y - p.y;
        b.tx = b.x; b.ty = b.y; b.vx = b.vy = b.tvx = b.tvy = 0;
        b.el.classList.add('dragging');
      });
      b.el.addEventListener('pointermove', e => {
        if (!b.drag) return;
        const p = local(e);
        b.tx = p.x + b.ox; b.ty = p.y + b.oy;
      });
      const end = () => {
        if (!b.drag) return;
        b.drag = false;
        b.el.classList.remove('dragging');
        b.vx = clamp(b.tvx, -MAX_SPEED, MAX_SPEED);
        b.vy = clamp(b.tvy, -MAX_SPEED, MAX_SPEED);
      };
      b.el.addEventListener('pointerup', end);
      b.el.addEventListener('pointercancel', end);
      b.el.addEventListener('lostpointercapture', end);
    });

    const step = (dt) => {
      for (const b of bubbles) {
        if (b.drag) {
          const nx = clamp(b.tx, b.r, W - b.r);
          const ny = clamp(b.ty, b.r, H - b.r);
          b.tvx = b.tvx * 0.6 + ((nx - b.x) / dt) * 0.4;
          b.tvy = b.tvy * 0.6 + ((ny - b.y) / dt) * 0.4;
          b.x = nx; b.y = ny;
          continue;
        }
        /* mouse poke */
        if (ptr.active) {
          const dx = b.x - ptr.x, dy = b.y - ptr.y, d = Math.hypot(dx, dy), range = b.r + 70;
          if (d < range && d > 0.01) {
            const f = (1 - d / range) * 0.9 * dt;
            b.vx += (dx / d) * f; b.vy += (dy / d) * f;
          }
        }
        let sp = Math.hypot(b.vx, b.vy);
        if (!reduce && sp < MIN_SPEED) {
          const a = sp < 0.01 ? Math.random() * Math.PI * 2 : Math.atan2(b.vy, b.vx) + (Math.random() - 0.5) * 0.4;
          b.vx = Math.cos(a) * MIN_SPEED; b.vy = Math.sin(a) * MIN_SPEED;
          sp = MIN_SPEED;
        }
        const damp = Math.pow(reduce ? 0.93 : 0.988, dt);
        if (sp > (reduce ? 0 : 1.1)) { b.vx *= damp; b.vy *= damp; }
        if (sp > MAX_SPEED) { b.vx *= MAX_SPEED / sp; b.vy *= MAX_SPEED / sp; }

        b.x += b.vx * dt; b.y += b.vy * dt;

        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * RESTITUTION; }
        else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * RESTITUTION; }
        if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * RESTITUTION; }
        else if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy) * RESTITUTION; }
      }

      /* bubble-to-bubble collisions */
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < bubbles.length; i++) {
          for (let j = i + 1; j < bubbles.length; j++) {
            const a = bubbles[i], b = bubbles[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            let dist = Math.hypot(dx, dy);
            const min = a.r + b.r;
            if (dist >= min) continue;
            if (dist < 0.001) { dist = 0.001; }
            const nx = dx / dist, ny = dy / dist;
            const overlap = min - dist;
            const ia = a.drag ? 0 : 1 / (a.r * a.r);
            const ib = b.drag ? 0 : 1 / (b.r * b.r);
            const inv = ia + ib;
            if (inv === 0) continue;
            a.x -= nx * overlap * (ia / inv); a.y -= ny * overlap * (ia / inv);
            b.x += nx * overlap * (ib / inv); b.y += ny * overlap * (ib / inv);
            const avx = a.drag ? a.tvx : a.vx, avy = a.drag ? a.tvy : a.vy;
            const bvx = b.drag ? b.tvx : b.vx, bvy = b.drag ? b.tvy : b.vy;
            const rel = (avx - bvx) * nx + (avy - bvy) * ny;
            if (rel > 0) {
              const j2 = ((1 + RESTITUTION) * rel) / inv;
              if (!a.drag) { a.vx -= j2 * ia * nx; a.vy -= j2 * ia * ny; }
              if (!b.drag) { b.vx += j2 * ib * nx; b.vy += j2 * ib * ny; }
            }
          }
        }
      }
    };

    /* run only while the arena is on screen */
    let running = false, last = 0, raf = 0;
    const loop = (t) => {
      if (!running) return;
      const dt = Math.min(2.5, (t - last) / 16.667 || 1);
      last = t;
      step(dt); render();
      raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true; last = performance.now(); raf = requestAnimationFrame(loop);
      } else if (!entry.isIntersecting) {
        running = false; cancelAnimationFrame(raf);
      }
    }).observe(arena);

    measure();
    if (W > 0) { place(); render(); }
    new ResizeObserver(() => {
      measure();
      if (!placed && W > 0) { place(); }
      render();
    }).observe(arena);
  }
})();

/* ---------- about: draggable ID card on a V-shaped neck lanyard ---------- */
(() => {
  'use strict';
  const stage = document.getElementById('idStage');
  const card = document.getElementById('idCard');
  const strap = document.getElementById('idStrap');
  if (!stage || !card || !strap) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const groups = Array.from(strap.querySelectorAll('g')).map(g => Array.from(g.querySelectorAll('path')));
  const anchors = Array.from(stage.querySelectorAll('.id-anchor'));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const section = stage.closest('section');
  const R = 8;                 // segments per strap side
  const GRAVITY = 1.4, DAMP = 0.994, ITER = 24, STEP = 1 / 60, MAXV = 26;

  let W = 0, H = 0, cw = 0, ch = 0, holeY = 0, ropeLen = 0, linkLen = 0, spread = 0, extra = 0;
  let pts = [], links = [], chains = [], aIdx = [], drag = null;
  const CLIP = R, CENTRE = R + 1;   // shared apex of the V, then the card centre

  const mk = (x, y, w, fixed) => ({ x, y, px: x, py: y, w, fixed: !!fixed, pin: false });
  const weight = (p) => (p.fixed || p.pin ? 0 : p.w);

  /* geometry: the card follows the column width, the V follows the card */
  const build = () => {
    const nw = stage.getBoundingClientRect().width;
    if (!nw) return;
    const ncw = Math.round(clamp(nw * 0.68, 220, 300));
    stage.style.setProperty('--cw', ncw + 'px');
    const nch = card.offsetHeight;
    // distance from the top of the stage up to the top edge of the About section
    const nextra = section ? Math.max(0, stage.offsetTop - section.offsetTop) : 0;
    if (pts.length && nw === W && ncw === cw && nch === ch && nextra === extra) return;

    W = nw; cw = ncw; ch = nch; extra = nextra;
    holeY = (cw * 1.4) / 23;                       // clip sits 1.4em from the card top
    spread = W * 0.3;                              // how far apart the strap ends are
    const depth = cw * 0.78;                       // card clip position (unchanged)
    const y0 = -extra - 12;                        // strap runs off the very top of the section
    const span = depth - y0;                       // full length of the strap, top edge to clip
    ropeLen = Math.hypot(spread, span);
    linkLen = ch / 2 - holeY;
    H = Math.ceil(depth + ch + 36);
    stage.style.height = H + 'px';

    const cx = W / 2, seg = ropeLen / R;
    pts = []; links = []; chains = [];
    // left strap: anchor, nodes..., clip
    for (let i = 0; i <= R; i++) {
      const t = i / R;
      pts.push(mk(cx - spread * (1 - t), y0 + span * t, i === 0 ? 0 : 1, i === 0));
    }
    pts.push(mk(cx, depth + linkLen, 0.3));        // card centre (heavier)
    // right strap: anchor, nodes... (joins the same clip)
    const right = [pts.length];
    pts.push(mk(cx + spread, y0, 0, true));
    for (let i = 1; i < R; i++) {
      const t = i / R;
      right.push(pts.length);
      pts.push(mk(cx + spread * (1 - t), y0 + span * t, 1));
    }
    right.push(CLIP);
    const left = Array.from({ length: R + 1 }, (_, i) => i);
    chains = [left, right];
    aIdx = [0, right[0]];
    chains.forEach(ch2 => { for (let i = 0; i < ch2.length - 1; i++) links.push([ch2[i], ch2[i + 1], seg]); });
    links.push([CLIP, CENTRE, linkLen]);

    anchors.forEach((el, k) => {
      el.style.left = (k === 0 ? cx - spread : cx + spread) + 'px';
      el.style.top = (-extra) + 'px';              // mounts sit on the top edge of the section
    });
  };

  const limitCentre = (c) => {
    c.x = clamp(c.x, cw * 0.43, W - cw * 0.43);
    c.y = clamp(c.y, 0, H - ch / 2);
  };

  const simulate = () => {
    const c = pts[CENTRE];

    if (drag) {                                    // follow the pointer, never past what both straps allow
      let tx = drag.tx, ty = drag.ty;
      const reach = (ropeLen + linkLen) * 0.985;
      for (let k = 0; k < 2; k++) {
        for (const ai of aIdx) {
          const a = pts[ai], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
          if (d > reach) { tx = a.x + (dx / d) * reach; ty = a.y + (dy / d) * reach; }
        }
      }
      const nx = c.x + (tx - c.x) * 0.45, ny = c.y + (ty - c.y) * 0.45;
      c.px = c.x; c.py = c.y; c.x = nx; c.y = ny; c.pin = true;
    } else {
      c.pin = false;
    }

    for (const p of pts) {                         // verlet integration
      if (p.fixed || p.pin) continue;
      const vx = (p.x - p.px) * DAMP, vy = (p.y - p.py) * DAMP;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + GRAVITY;
    }

    for (let it = 0; it < ITER; it++) {            // keep every segment its original length
      for (const [a, b, len] of links) {
        const p = pts[a], q = pts[b];
        const wa = weight(p), wb = weight(q), ws = wa + wb;
        if (!ws) continue;
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.0001;
        const k = (d - len) / d / ws;
        p.x += dx * k * wa; p.y += dy * k * wa;
        q.x -= dx * k * wb; q.y -= dy * k * wb;
      }
      limitCentre(c);
    }
  };

  const render = () => {
    const clip = pts[CLIP], c = pts[CENTRE];
    const deg = (Math.atan2(-(c.x - clip.x), c.y - clip.y) * 180) / Math.PI;
    card.style.transform = `translate3d(${clip.x - cw / 2}px,${clip.y - holeY}px,0) rotate(${deg}deg)`;
    card.style.setProperty('--sheen', clamp(50 - deg * 1.4, -20, 120) + '%');

    chains.forEach((chain, k) => {
      const P = chain.map(i => pts[i]);
      let d = `M${P[0].x},${P[0].y}`;
      for (let i = 1; i < P.length - 1; i++) {
        d += ` Q${P[i].x},${P[i].y} ${(P[i].x + P[i + 1].x) / 2},${(P[i].y + P[i + 1].y) / 2}`;
      }
      d += ` L${P[P.length - 1].x},${P[P.length - 1].y}`;
      groups[k].forEach(el => el.setAttribute('d', d));
    });
  };

  /* drag + throw */
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  card.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    card.setPointerCapture(e.pointerId);
    const p = local(e), c = pts[CENTRE];
    drag = { ox: c.x - p.x, oy: c.y - p.y, tx: c.x, ty: c.y };
    card.classList.add('dragging');
    stage.classList.add('used');
  });
  card.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = local(e);
    drag.tx = p.x + drag.ox; drag.ty = p.y + drag.oy;
  });
  const release = () => {
    if (!drag) return;
    drag = null;
    card.classList.remove('dragging');
    const c = pts[CENTRE], vx = c.x - c.px, vy = c.y - c.py, s = Math.hypot(vx, vy);
    if (s > MAXV) { c.px = c.x - (vx * MAXV) / s; c.py = c.y - (vy * MAXV) / s; }
  };
  card.addEventListener('pointerup', release);
  card.addEventListener('pointercancel', release);
  card.addEventListener('lostpointercapture', release);

  /* keyboard: arrow keys give the card a push */
  card.addEventListener('keydown', (e) => {
    const push = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -9], ArrowDown: [0, 9] }[e.key];
    if (!push) return;
    e.preventDefault();
    const c = pts[CENTRE];
    c.px = c.x - push[0]; c.py = c.y - push[1];
    stage.classList.add('used');
  });

  /* run only while on screen, fixed 60 Hz physics */
  let running = false, last = 0, acc = 0, raf = 0, nudged = false;
  const frame = (t) => {
    if (!running) return;
    acc += Math.min(0.05, (t - last) / 1000);
    last = t;
    while (acc >= STEP) { simulate(); acc -= STEP; }
    render();
    raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !running) {
      running = true; last = performance.now(); raf = requestAnimationFrame(frame);
      if (!nudged && !reduce) { nudged = true; const c = pts[CENTRE]; c.px = c.x + 7; }  // small hello swing
    } else if (!entry.isIntersecting) {
      running = false; cancelAnimationFrame(raf);
    }
  }).observe(stage);

  build(); render();
  const rebuild = () => { build(); render(); };
  window.addEventListener('resize', rebuild);
  new ResizeObserver(rebuild).observe(stage);
  new ResizeObserver(rebuild).observe(card);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
})();

function openCertificate(event, imageSrc) {
  event.preventDefault();

  const modal = document.getElementById("certificateModal");
  const image = document.getElementById("certificateImage");

  image.src = imageSrc;
  modal.style.display = "flex";

  document.body.style.overflow = "hidden";
}

function closeCertificate() {
  document.getElementById("certificateModal").style.display = "none";
  document.body.style.overflow = "auto";
}

// Close when clicking outside the certificate
document.getElementById("certificateModal").addEventListener("click", function(event) {
  if (event.target === this) {
    closeCertificate();
  }
});

// Close using ESC key
document.addEventListener("keydown", function(event) {
  if (event.key === "Escape") {
    closeCertificate();
  }
});
