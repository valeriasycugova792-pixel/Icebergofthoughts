/* =====================================================================
   Скрипты сайта. Всё работает без библиотек.
   1. Меню и шапка        2. Появление блоков при скролле
   3. Фон: звёзды (только «Космос»)   4. Эффекты курсора
   5. Плеер на главной    6. Галерея (лайтбокс)    7. Форма заявки
   Тема (forest / cosmos) берётся из <html data-theme="…">.
   ===================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const small = matchMedia("(max-width: 760px)").matches;
  const body = document.body;
  const theme = document.documentElement.dataset.theme || "forest";
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /* формы частиц */
  const SVG = {
    leaf: '<svg viewBox="0 0 24 24"><path d="M12 2C6 6 3 12 5 20c7 0 14-4 14-13C19 5 15.5 3 12 2z"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.8-6.3 3.8 1.7-7L2 9.2l7.1-.6z"/></svg>',
  };
  const PALETTE = {
    forest: { petals: ["#8fb36a", "#6f9a4a", "#c58b4a", "#a8693a", "#d9b25f", "#b7d98a"], shapes: ["heart", "sparkle"] },
    cosmos: { petals: ["#ff9fd2", "#c9b0ff", "#9fc4ff", "#ffc2e6", "#ffffff", "#b79cff"], shapes: ["sparkle", "star", "heart"] },
  }[theme];

  /* 1. Меню и шапка ------------------------------------------------- */
  const header = $("#header");
  const burger = $(".burger");
  const setMenu = (open) => {
    body.classList.toggle("menu-open", open);
    burger?.setAttribute("aria-expanded", String(open));
  };
  burger?.addEventListener("click", () => setMenu(!body.classList.contains("menu-open")));
  $(".nav")?.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  const onScroll = () => header?.classList.toggle("is-stuck", window.scrollY > 24);
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });

  /* Главный экран: слова заголовка выезжают по очереди, фото «раскрывается» */
  const root = document.documentElement;
  const splitNode = (node, counter) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/( +)/).forEach((part) => {
          if (!part) return;
          if (/^ +$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          const w = document.createElement("span");
          w.className = "w";
          w.innerHTML = "<span></span>";
          w.firstChild.textContent = part;
          w.style.setProperty("--wi", counter.i++);
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) splitNode(n, counter);
    });
  };
  $$("[data-split]").forEach((el) => {
    if (reduce) { el.classList.add("is-split", "is-in"); return; }
    try { splitNode(el, { i: 0 }); el.classList.add("is-split"); } catch { el.classList.add("is-split", "is-in"); }
  });
  const startHero = () => {
    if (root.classList.contains("is-ready")) return;
    root.classList.add("is-ready");
    $$("[data-split][data-hero]").forEach((el) => el.classList.add("is-in"));
    setTimeout(() => root.classList.add("is-revealed"), 2200);
  };
  (document.fonts?.ready || Promise.resolve()).then(() => setTimeout(startHero, 80));
  setTimeout(startHero, 2200); // запасной вариант, если шрифты не загрузились

  /* 2. Появление блоков при скролле --------------------------------- */
  // анимация появления на каждом экране: помечаем блоки, у которых её ещё нет
$$("main section:not(.gallery):not(.hero) .wrap > *, .footer__grid > *").forEach((el, i) => {
  if (el.hasAttribute("data-reveal") || el.hasAttribute("data-split") || el.closest("[data-reveal]") || el.querySelector("[data-reveal],[data-split]") || el.matches("script,style")) return;
  el.setAttribute("data-reveal", "");
  el.style.setProperty("--d", ((i % 4) * 0.08).toFixed(2) + "s");
});const reveals = $$("[data-reveal]");
  if (!("IntersectionObserver" in window) || reduce) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  /* 3. Фон: звёзды и падающие звёздочки (только «Космос»; в «Лесу» листопада нет) */
  if (!reduce && theme === "cosmos") {
    const fall = document.createElement("div");
    fall.className = "fall";
    fall.setAttribute("aria-hidden", "true");
    const add = (cls, html, size, color, t) => {
      const i = document.createElement("i");
      if (cls) i.className = cls;
      i.innerHTML = html;
      i.style.cssText = `--x:${rand(0, 100)}%;--s:${size}px;--c:${color};--t:${t}s;--dl:${-rand(0, t)}s;--sw:${rand(-90, 90)}px;--r1:${rand(-180, 180)}deg;--r2:${rand(-360, 360)}deg`;
      fall.appendChild(i);
    };
    {
      for (let n = 0; n < (small ? 7 : 13); n++) add("star", pick([SVG.sparkle, SVG.star]), rand(9, 18), pick(PALETTE.petals), rand(18, 32));
      for (let n = 0; n < (small ? 6 : 12); n++) add("snow", "", rand(2, 5), "#fff", rand(16, 30));
      /* звёздное небо */
      const sky = document.createElement("div");
      sky.className = "stars";
      sky.setAttribute("aria-hidden", "true");
      for (let n = 0; n < (small ? 45 : 90); n++) {
        const s = document.createElement("i");
        s.style.cssText = `--x:${rand(0, 100)}%;--y:${rand(0, 100)}%;--s:${rand(1, 3)}px;--t:${rand(2, 6)}s;--dl:${-rand(0, 6)}s`;
        sky.appendChild(s);
      }
      body.prepend(sky);
      /* падающая звезда раз в несколько секунд */
      setInterval(() => {
        if (document.hidden) return;
        const s = document.createElement("div");
        s.className = "shoot";
        s.style.cssText = `left:${rand(5, 60)}%;top:${rand(4, 40)}%`;
        s.addEventListener("animationend", () => s.remove());
        body.appendChild(s);
      }, 6500);
    }
    body.appendChild(fall);
  }

  /* 4. Эффекты курсора (только на компьютере) ----------------------- */
  if (fine && !reduce) {
    /* 4.1 мягкий свет за курсором; в секциях с data-glow меняет оттенок */
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    body.appendChild(glow);
    let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy;
    const loop = () => { gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12; glow.style.transform = `translate(${gx}px, ${gy}px)`; requestAnimationFrame(loop); };
    loop();

    /* 4.2 искорки, лепестки и сердечки вылетают из-под курсора */
    let alive = 0;
    const spawn = (x, y, spread, rise) => {
      if (alive > 60) return;
      alive++;
      const p = document.createElement("span");
      p.className = "petal";
      p.innerHTML = SVG[pick(PALETTE.shapes)];
      const a = rand(0, Math.PI * 2), d = rand(spread * 0.5, spread);
      p.style.cssText = `--x0:${x}px;--y0:${y}px;--x1:${x + Math.cos(a) * d}px;--y1:${y + Math.sin(a) * d + rise}px;--rot:${rand(-220, 220)}deg;--sz:${rand(14, 28)}px;--c:${pick(PALETTE.petals)};--dur:${rand(1.2, 2)}s`;
      p.addEventListener("animationend", () => { p.remove(); alive--; });
      body.appendChild(p);
    };
    let lx = 0, ly = 0, lt = 0;
    document.addEventListener("mousemove", (e) => {
      tx = e.clientX; ty = e.clientY;
      glow.classList.add("is-on");
      glow.dataset.tone = e.target.closest?.("[data-glow]") ? "alt" : "";
      const now = performance.now();
      if (now - lt > 35 && Math.hypot(e.clientX - lx, e.clientY - ly) > 22) {
        spawn(e.clientX, e.clientY, 90, 40);
        lx = e.clientX; ly = e.clientY; lt = now;
      }
    }, { passive: true });
    document.addEventListener("mouseleave", () => glow.classList.remove("is-on"));
    document.addEventListener("click", (e) => { for (let i = 0; i < 14; i++) spawn(e.clientX, e.clientY, 160, 30); });

    /* 4.3 слои главного экрана слегка смещаются за курсором */
    const hero = $(".hero");
    const depth = $$("[data-depth]");
    if (hero && depth.length) {
      hero.addEventListener("mousemove", (e) => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        depth.forEach((el) => {
          const k = parseFloat(el.dataset.depth) || 1;
          el.style.setProperty("--mx-px", `${nx * -36 * k}px`);
          el.style.setProperty("--my-px", `${ny * -26 * k}px`);
        });
      });
      hero.addEventListener("mouseleave", () => depth.forEach((el) => { el.style.setProperty("--mx-px", "0px"); el.style.setProperty("--my-px", "0px"); }));
    }

    /* 4.4 карточки: подсветка под курсором (у карточек встреч ещё лёгкий наклон) */
    $$(".card, .tile").forEach((el) => {
      const tilt = el.classList.contains("card");
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", `${x * 100}%`);
        el.style.setProperty("--my", `${y * 100}%`);
        if (tilt) { el.style.setProperty("--rx", `${(y - 0.5) * -9}deg`); el.style.setProperty("--ry", `${(x - 0.5) * 9}deg`); }
      });
      if (tilt) el.addEventListener("mouseleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  /* 4а. Цитата-выбор: слова, фото, свет и подпись меняются вместе */
  const moodBox = $(".mood");
  if (moodBox) {
    const picks = $$(".pick", moodBox), imgs = $$(".mood__photo img", moodBox), glows = $$(".mood__glow i", moodBox);
    const caps = $$(".mood__cap span", moodBox), dots = $$(".mood__dots i", moodBox);
    let cur = 0, timer = null, inView = false, hold = false, tClear = null;
    const setMood = (n) => {
      n = (n + picks.length) % picks.length;
      if (n === cur) return;
      const old = cur;
      cur = n;
      imgs.forEach((im) => im.classList.remove("was"));
      imgs[old].classList.remove("is-on");
      imgs[old].classList.add("was");
      imgs[cur].classList.add("is-on");
      picks.forEach((p, i) => p.classList.toggle("is-on", i === cur));
      glows.forEach((x, i) => x.classList.toggle("is-on", i === cur));
      caps.forEach((x, i) => x.classList.toggle("is-on", i === cur));
      dots.forEach((x) => x.classList.remove("is-on"));
      void moodBox.offsetWidth;
      dots[cur].classList.add("is-on");
      clearTimeout(tClear);
      tClear = setTimeout(() => imgs[old].classList.remove("was"), 1400);
    };
    const play = () => {
      clearInterval(timer);
      if (reduce) return;
      timer = setInterval(() => { if (inView && !hold && !document.hidden) setMood(cur + 1); }, 5200);
    };
    picks.forEach((p) => p.addEventListener("click", () => { setMood(+p.dataset.i); play(); }));
    moodBox.addEventListener("mouseenter", () => { hold = true; moodBox.classList.add("is-hold"); });
    moodBox.addEventListener("mouseleave", () => { hold = false; moodBox.classList.remove("is-hold"); });
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => { inView = e[0].isIntersecting; }, { threshold: 0.35 }).observe(moodBox);
    else inView = true;
    play();
    /* фото слегка наклоняется, а блик идёт за курсором */
    const stage = $(".mood__stage", moodBox), photo = $(".mood__photo", moodBox);
    if (fine && !reduce && stage) {
      stage.addEventListener("mousemove", (e) => {
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        photo.style.setProperty("--mx", x * 100 + "%");
        photo.style.setProperty("--my", y * 100 + "%");
        photo.style.setProperty("--rx", (0.5 - y) * 6 + "deg");
        photo.style.setProperty("--ry", (x - 0.5) * 7 + "deg");
      });
      stage.addEventListener("mouseleave", () => { photo.style.setProperty("--rx", "0deg"); photo.style.setProperty("--ry", "0deg"); });
    }
  }

  /* 4г. Галерея-книга: закреплённая сцена, при прокрутке страницы листаются */
  const gal = $(".gallery");
  if (gal) {
    const cnt = $(".gallery__count b", gal), cntAll = $(".gallery__count span", gal);
    const track = $(".gallery__track", gal), sheets = $$(".sheet", gal), bar = $(".gallery__bar", gal), book = $(".book", gal);
    const mq = matchMedia("(min-width: 961px)");
    let pinned = false, queued = false;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const render = () => {
      queued = false;
      if (!pinned) return;
      const vh = innerHeight, rect = track.getBoundingClientRect();
      const P = clamp(-rect.top / Math.max(1, rect.height - vh), 0, 1);
      bar.style.setProperty("--p", P.toFixed(4));
      const u = clamp((P - 0.06) / 0.88, 0, 1) * sheets.length;
      if (cnt) { cnt.textContent = String(Math.min(sheets.length + 1, Math.floor(u + 0.5) + 1)).padStart(2, "0"); cntAll.textContent = "/ " + String(sheets.length + 1).padStart(2, "0"); }
      sheets.forEach((s, j) => {
        const k = ease(clamp(u - j, 0, 1)), ang = -180 * k;
        s.style.transform = "rotateY(" + ang.toFixed(2) + "deg)";
        s.style.zIndex = String(ang > -90 ? 50 - j : 50 + j);
        s.style.setProperty("--f", Math.sin(k * Math.PI).toFixed(3));
      });
      book.style.transform = "rotateX(" + (6 - 4 * clamp(P / 0.1, 0, 1)).toFixed(2) + "deg)";
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
    const setMode = () => {
      pinned = mq.matches && !reduce;
      gal.classList.toggle("is-pinned", pinned);
      sheets.forEach((s) => { s.style.transform = ""; s.style.zIndex = ""; });
      book.style.transform = "";
      if (pinned) render();
    };
    setMode();
    mq.addEventListener("change", setMode);
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
  }

  /* 4д. Плашка «Дженнифер»: строка с направлениями сменяется сама */
  const roll = $(".roll");
  if (roll) {
    const tx = $$(".roll__txt span", roll), ic = $$(".roll__ico svg", roll), dt = $$(".roll__dots i", roll);
    let i = 0, hold = false, seen = false;
    const show = (n) => {
      const old = i;
      i = (n + tx.length) % tx.length;
      tx.forEach((s) => s.classList.remove("is-out"));
      tx[old].classList.remove("is-on"); tx[old].classList.add("is-out");
      tx[i].classList.add("is-on");
      ic.forEach((s, k) => s.classList.toggle("is-on", k === i));
      dt.forEach((d) => d.classList.remove("is-on"));
      void roll.offsetWidth;
      dt[i].classList.add("is-on");
    };
    ic[0].classList.add("is-on");
    roll.addEventListener("click", () => show(i + 1));
    roll.addEventListener("mouseenter", () => { hold = true; });
    roll.addEventListener("mouseleave", () => { hold = false; });
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(roll); else seen = true;
    if (!reduce) setInterval(() => { if (seen && !hold && !document.hidden) show(i + 1); }, 2800);
  }

  /* 4е. «Мой подход»: активный шаг и линия, которая прорисовывается при прокрутке */
  const stepsEl = $(".steps");
  if (stepsEl) {
    const steps = $$(".step", stepsEl);
    const setActive = (n) => steps.forEach((s, k) => { s.classList.toggle("is-active", k === n); s.classList.toggle("is-done", k < n); });
    setActive(0);
    if ("IntersectionObserver" in window) {
      const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(steps.indexOf(e.target)); }), { rootMargin: "-40% 0px -45% 0px" });
      steps.forEach((s) => so.observe(s));
    }
    const prog = () => {
      const r = stepsEl.getBoundingClientRect();
      stepsEl.style.setProperty("--prog", clamp((innerHeight * 0.6 - r.top) / r.height, 0, 1).toFixed(3));
    };
    addEventListener("scroll", prog, { passive: true });
    addEventListener("resize", prog);
    prog();
  }

  /* 4ж. Эмоциональные волны: тонкие линии, мягко откликаются на курсор */
  const waveSvgs = $$("[data-waves]");
  if (waveSvgs.length) {
    const W = 1440, H = 600;
    const waves = waveSvgs.map((svg) => ({ svg, paths: $$("path", svg), vis: false, mx: -9999 }));
    const paint = (w, t) => {
      w.paths.forEach((p, i) => {
        const base = H * (0.22 + i * 0.13), amp = 24 + i * 9, f = 0.0034 + i * 0.0006, sp = 0.00028 * (1 + i * 0.25);
        let d = "";
        for (let x = 0; x <= W; x += 30) {
          const near = Math.exp(-Math.pow((x - w.mx) / 240, 2));
          d += (x ? "L" : "M") + x + " " + (base + Math.sin(x * f + t * sp + i * 1.7) * (amp + near * 46) + near * Math.sin(t * 0.002 + i) * 14).toFixed(1) + " ";
        }
        p.setAttribute("d", d);
      });
    };
    waves.forEach((w) => {
      paint(w, 1500);
      if (!reduce) {
        if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { w.vis = e.isIntersecting; }).observe(w.svg); else w.vis = true;
        const host = w.svg.parentElement;
        host.addEventListener("mousemove", (e) => { const r = host.getBoundingClientRect(); w.mx = ((e.clientX - r.left) / r.width) * W; }, { passive: true });
        host.addEventListener("mouseleave", () => { w.mx = -9999; });
      }
    });
    if (!reduce) {
      let lastW = 0;
      const tickW = (now) => { requestAnimationFrame(tickW); if (now - lastW < 33) return; lastW = now; waves.forEach((w) => { if (w.vis && !document.hidden) paint(w, now); }); };
      requestAnimationFrame(tickW);
    }
  }

  /* 4й. «Мой подход»: фоновые музыкальные столбики громче, когда блок в центре экрана */
  const appr = $(".approach");
  if (appr && !reduce) {
    const upd = () => { const r = appr.getBoundingClientRect(), c = (r.top + r.height / 2) / innerHeight; appr.style.setProperty("--amp", (0.55 + 0.95 * clamp(1 - Math.abs(c - 0.5) * 1.3, 0, 1)).toFixed(2)); };
    addEventListener("scroll", upd, { passive: true }); upd();
  }

  /* 4к. Живой фон главного экрана: мягкий свет следует за курсором и тает, оставляя тёплый шлейф из светящихся пятен */
  const hero2 = $(".hero"), cv = $(".hero__field");
  if (hero2 && cv && cv.getContext && !reduce) {
    const ctx = cv.getContext("2d");
    const cols = [[220, 170, 209], [184, 190, 126], [246, 226, 236]];
    let W = 0, H = 0, dpr = 1, orbs = [], tx = -999, ty = -999, cx = -999, cy = -999, hover = 0, hoverTo = 0, lx = -999, ly = -999, seen = true, raf = 0, prev = 0;
    const build = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (x, y) => {
      if (orbs.length > 70) orbs.shift();
      orbs.push({ x, y, vx: (Math.random() - 0.5) * 0.3, vy: -0.1 - Math.random() * 0.25, r: 34 + Math.random() * 54, life: 0, max: 1700 + Math.random() * 1500, c: cols[(Math.random() * cols.length) | 0] });
    };
    const kick = () => { if (!raf && seen && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(draw); } };
    hero2.addEventListener("pointermove", (e) => {
      const r = cv.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top; hoverTo = 1;
      if (cx < -900) { cx = tx; cy = ty; lx = tx; ly = ty; }
      if (Math.hypot(tx - lx, ty - ly) > 16) { spawn(tx, ty); lx = tx; ly = ty; }
      kick();
    });
    hero2.addEventListener("pointerleave", () => { hoverTo = 0; kick(); });
    const draw = (now) => {
      raf = 0;
      const dt = Math.min(now - prev, 50); prev = now;
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12; hover += (hoverTo - hover) * 0.08;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      /* мягкое сияние под курсором */
      if (hover > 0.01) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 190);
        g.addColorStop(0, "rgba(236, 201, 228, " + (0.2 * hover).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(184, 190, 126, " + (0.06 * hover).toFixed(3) + ")");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g; ctx.fillRect(cx - 190, cy - 190, 380, 380);
      }
      /* светящиеся пятна шлейфа: плавно разгораются и тают */
      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i]; o.life += dt;
        if (o.life >= o.max) { orbs.splice(i, 1); continue; }
        const p = o.life / o.max, a = Math.pow(Math.sin(Math.PI * p), 1.6) * 0.17, rr = o.r * (0.7 + p * 0.7);
        o.x += o.vx * dt * 0.05; o.y += o.vy * dt * 0.05;
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, rr);
        g.addColorStop(0, "rgba(" + o.c[0] + "," + o.c[1] + "," + o.c[2] + "," + a.toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + o.c[0] + "," + o.c[1] + "," + o.c[2] + ",0)");
        ctx.fillStyle = g; ctx.fillRect(o.x - rr, o.y - rr, rr * 2, rr * 2);
      }
      ctx.globalCompositeOperation = "source-over";
      if (seen && !document.hidden && (orbs.length || hover > 0.01)) raf = requestAnimationFrame(draw);
    };
    build();
    new ResizeObserver(() => { build(); }).observe(cv);
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }, { threshold: 0 }).observe(hero2);
    document.addEventListener("visibilitychange", kick);
  }

  /* 5. Плеер на главной --------------------------------------------- */
  const player = $(".player");
  if (player) {
    const tracks = $$(".player__tracks span", player);
    const bar = $(".player__bar i", player);
    const toggle = $("[data-pl='toggle']", player);
    let idx = 0;
    const setTrack = (i) => {
      idx = (i + tracks.length) % tracks.length;
      tracks.forEach((t, n) => t.classList.toggle("is-on", n === idx));
    };
    const restartBar = () => { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; };
    setTrack(0);
    bar.addEventListener("animationiteration", () => setTrack(idx + 1));
    tracks.forEach((t, n) => t.addEventListener("click", () => { setTrack(n); restartBar(); }));
    $("[data-pl='next']", player).addEventListener("click", () => { setTrack(idx + 1); restartBar(); });
    $("[data-pl='prev']", player).addEventListener("click", () => { setTrack(idx - 1); restartBar(); });
    toggle.addEventListener("click", () => {
      const paused = player.classList.toggle("is-paused");
      toggle.setAttribute("aria-label", paused ? "Играть" : "Пауза");
    });
  }

  /* 6. Галерея: лайтбокс со свайпом --------------------------------- */
  const shots = $$("[data-lb]");
  if (shots.length) {
    const lb = document.createElement("div");
    lb.className = "lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Просмотр фотографии");
    lb.innerHTML = '<button class="lb__close" aria-label="Закрыть">✕</button><button class="lb__prev" aria-label="Назад">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb__next" aria-label="Вперёд">›</button>';
    body.appendChild(lb);
    const img = $("img", lb), cap = $("figcaption", lb);
    let cur = 0, last = null;
    const show = (i) => {
      cur = (i + shots.length) % shots.length;
      const s = shots[cur];
      img.src = s.dataset.full || $("img", s).src;
      img.alt = $("img", s).alt;
      cap.textContent = s.dataset.cap || "";
    };
    const open = (i) => { last = document.activeElement; show(i); lb.classList.add("is-on"); body.style.overflow = "hidden"; $(".lb__close", lb).focus(); };
    const close = () => { lb.classList.remove("is-on"); body.style.overflow = ""; last?.focus(); };
    shots.forEach((s, i) => s.addEventListener("click", () => open(i)));
    $(".lb__close", lb).addEventListener("click", close);
    $(".lb__prev", lb).addEventListener("click", () => show(cur - 1));
    $(".lb__next", lb).addEventListener("click", () => show(cur + 1));
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.tagName === "FIGURE") close(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("is-on")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(cur - 1);
      if (e.key === "ArrowRight") show(cur + 1);
    });
    let sx = null;
    lb.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (sx == null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
      sx = null;
    });
  }

  /* 7. Форма заявки ------------------------------------------------- */
  /* Пока заявка НЕ уходит автоматически: сайт собирает готовое сообщение,
     копирует его и открывает Telegram с чатом Дженнифер. */
  const form = $("#apply-form");
  if (form) {
    const TG_USER = form.dataset.tg;
    const result = $("#result");
    const preset = new URLSearchParams(location.search).get("event");
    if (preset) { const opt = $(`option[value="${CSS.escape(preset)}"]`, form); if (opt) form.event.value = preset; }

    const check = () => {
      let ok = true;
      ["name", "contact"].forEach((n) => {
        const f = form[n].closest(".field");
        const bad = form[n].value.trim().length < 2;
        f.classList.toggle("has-error", bad);
        if (bad) ok = false;
      });
      return ok;
    };
    const buildText = () => {
      const ev = form.event.options[form.event.selectedIndex].text;
      const lines = [
        "Привет, Дженнифер! 🩵",
        form.event.value === "unknown" ? "Хочу узнать про ближайшие встречи." : `Хочу записаться на встречу «${ev}».`,
        `Меня зовут ${form.name.value.trim()}.`,
        `Как со мной связаться: ${form.contact.value.trim()}`,
      ];
      const msg = form.message.value.trim();
      if (msg) lines.push(`Комментарий: ${msg}`);
      return lines.join("\n");
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!check()) { form.querySelector(".has-error input")?.focus(); return; }
      const text = buildText();
      $("#result-text").textContent = text;
      result.classList.add("is-on");
      result.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
      $("#tg-open").href = `https://t.me/${TG_USER}?text=${encodeURIComponent(text)}`;
    });
    form.addEventListener("input", (e) => e.target.closest(".field")?.classList.remove("has-error"));

    $("#copy-btn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      try { await navigator.clipboard.writeText($("#result-text").textContent); btn.textContent = "Скопировано ✓"; }
      catch { btn.textContent = "Выделите текст и скопируйте"; }
      setTimeout(() => (btn.textContent = "Скопировать текст"), 2400);
    });
  }

  /* 8. Спуск с главного экрана в пещеру: прокрутка тянет «землю» вверх */
  const desc = $("[data-descent]");
  if (desc && !reduce && matchMedia("(min-width: 861px)").matches) {
    desc.classList.add("is-live");
    let tick = false;
    const upd = () => {
      tick = false;
      const max = desc.offsetHeight - innerHeight;
      const p = clamp(-desc.getBoundingClientRect().top / max, 0, 1);
      desc.style.setProperty("--h", clamp((p - 0.04) / 0.62, 0, 1).toFixed(4));
      desc.style.setProperty("--q", "1");
      desc.style.setProperty("--c", (1 - clamp((p - 0.03) / 0.3, 0, 1)).toFixed(4));
    };
    const req = () => { if (!tick) { tick = true; requestAnimationFrame(upd); } };
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req);
    upd();
  }

  /* 9. Экран превращается в шар, шар лопается и открывает новый экран */
  const burst = $("[data-burst]");
  if (burst && !reduce && matchMedia("(min-width: 861px)").matches) {
    burst.classList.add("is-live");
    const A = $(".burst__a", burst), Ain = $(".burst__ain", burst), B = $(".burst__b", burst), Bin = $(".burst__bin", burst);
    const cv = $(".burst__cv", burst), ctx = cv.getContext("2d");
    let W = 0, H = 0, p = 0, vis = false, running = false;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size();
    addEventListener("resize", size);
    const N = 2600, M = 2400, pts = [], fillp = [];
    for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), th = i * 2.399963; pts.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r, k: Math.random(), s: 0.7 + Math.random() * 1.4 }); }
    for (let i = 0; i < M; i++) fillp.push({ a: Math.random() * 6.2832, r: Math.sqrt(Math.random()), k: Math.random(), s: 1 + Math.random() * 2.4, w: Math.random() - 0.5 });
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);
    const nz = (a, t) => Math.sin(a * 3 + t * 1.1) * 0.5 + Math.sin(a * 5 - t * 1.7 + 1.3) * 0.3 + Math.sin(a * 8 + t * 2.3 + 0.4) * 0.2 + Math.sin(a * 11 - t * 2.6) * 0.07 + Math.sin(a * 19 + t * 3.4) * 0.025;
    const n3 = (x, y, z, t) => Math.sin(x * 3 + t * 1.1) * 0.45 + Math.sin(y * 4 - t * 1.5 + 1.2) * 0.3 + Math.sin(z * 5 + t * 1.9) * 0.25 + Math.sin((x + y + z) * 9 + t * 2.2) * 0.09;
    const NP = 110, edge = [];
    for (let k = 0; k < NP; k++) edge.push([0, 0]);
    const frame = (now) => {
      const max = burst.offsetHeight - H;
      p = clamp(-burst.getBoundingClientRect().top / max, 0, 1);
      const t = now * 0.001, cx = W / 2, cy = H / 2;
      const base = Math.min(W, H) * 0.3, Rb = base * 1.2, maxR = Math.hypot(W, H) / 2 * 1.3;
      const t1 = ease(clamp(p / 0.3, 0, 1)), b = clamp((p - 0.42) / 0.28, 0, 1), show = clamp((p - 0.12) / 0.1, 0, 1), rv = clamp((p - 0.5) / 0.34, 0, 1);
      const R = (maxR + (Rb - maxR) * t1) * (1 + b * 0.3), amp = 0.13 * t1;
      let poly = "";
      for (let k = 0; k < NP; k++) { const an = (k / NP) * 6.2832, r = R * (1 + amp * nz(an, t)); const ex = cx + Math.cos(an) * r, ey = cy + Math.sin(an) * r; edge[k][0] = ex; edge[k][1] = ey; poly += (k ? "," : "") + ex.toFixed(1) + "px " + ey.toFixed(1) + "px"; }
      A.style.clipPath = "polygon(" + poly + ")";
      A.style.opacity = (1 - clamp(b * 2.4, 0, 1)).toFixed(3);
      Ain.style.opacity = (1 - clamp(t1 * 2.2, 0, 1)).toFixed(3);
      Ain.style.transform = "scale(" + (1 - 0.25 * t1).toFixed(3) + ")";
      B.style.clipPath = "circle(" + (easeOut(rv) * maxR).toFixed(1) + "px at 50% 50%)";
      Bin.style.opacity = clamp((rv - 0.35) / 0.5, 0, 1).toFixed(3);
      Bin.style.transform = "scale(" + (0.9 + 0.1 * clamp((rv - 0.2) / 0.7, 0, 1)).toFixed(3) + ")";
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      if (show > 0 && b < 1) {
        const rot = t * 0.28 + p * 3, cs = Math.cos(rot), sn = Math.sin(rot);
        const pulse = 1 + Math.sin(t * 4) * 0.015;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Rb * 1.7);
        g.addColorStop(0, "rgba(232,169,220," + (0.34 * show * (1 - b)).toFixed(3) + ")");
        g.addColorStop(1, "rgba(232,169,220,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        /* шероховатая кромка */
        ctx.beginPath();
        for (let k = 0; k < NP; k++) { if (k) ctx.lineTo(edge[k][0], edge[k][1]); else ctx.moveTo(edge[k][0], edge[k][1]); }
        ctx.closePath();
        ctx.shadowColor = "rgba(206,130,244,.95)"; ctx.shadowBlur = 24;
        ctx.strokeStyle = "rgba(246,230,255," + (0.62 * show * (1 - clamp(b * 2.4, 0, 1))).toFixed(3) + ")"; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.shadowBlur = 0;
        /* точечная шершавая сфера */
        for (let i = 0; i < N; i++) {
          const q = pts[i], x1 = q.x * cs + q.z * sn, z1 = -q.x * sn + q.z * cs;
          const rr = Rb * 0.9 * pulse * (1 + amp * 0.9 * n3(x1, q.y, z1, t)) * (1 + b * b * (2 + q.k * 9)), sc = 1 + z1 * 0.14;
          const px = cx + x1 * rr * sc, py = cy + q.y * rr * sc, d = (z1 + 1) / 2;
          const al = (0.18 + 0.82 * d) * show * (1 - clamp((b - 0.25) / 0.75, 0, 1)), sz = q.s * (0.6 + d) * (1 - b * 0.5);
          ctx.fillStyle = "rgba(" + (200 + 55 * d | 0) + "," + (140 + 100 * d | 0) + "," + (210 + 40 * d | 0) + "," + al.toFixed(3) + ")";
          ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
        }
      }
      if (b > 0 && b < 1) {
        /* диск рассыпается на частицы, как пыльца */
        const fade = (1 - clamp((b - 0.5) / 0.5, 0, 1)) * clamp(b * 8, 0, 1), eb = 1 - Math.pow(1 - b, 2.2);
        for (let i = 0; i < M; i++) {
          const q = fillp[i], sp = 1.0 + q.k * 4.6, wob = Math.sin(t * 2.2 + q.k * 40) * 0.05 * eb;
          const ang = q.a + q.w * eb * 1.1 + wob;
          const rr0 = Rb * q.r * (1 + amp * nz(q.a, t)), push = Rb * eb * sp * 0.62;
          const px = cx + Math.cos(ang) * (rr0 + push), py = cy + Math.sin(ang) * (rr0 + push) - eb * q.k * 40;
          const m = clamp(b * 1.4, 0, 1), sz = q.s * (1.05 - b * 0.45);
          ctx.fillStyle = "rgba(" + (150 + 105 * m | 0) + "," + (90 + 140 * m | 0) + "," + (160 + 90 * m | 0) + "," + (fade * (0.5 + 0.5 * q.k)).toFixed(3) + ")";
          if (q.k > 0.72) { ctx.beginPath(); ctx.arc(px, py, sz * 0.9, 0, 6.2832); ctx.fill(); } else ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
        }
        ctx.fillStyle = "rgba(255,240,250," + (0.12 * Math.sin(clamp(b / 0.5, 0, 1) * Math.PI)).toFixed(3) + ")";
        ctx.fillRect(0, 0, W, H);
      }
      if (vis) requestAnimationFrame(frame); else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) kick(); }, { rootMargin: "100px" }).observe(burst);
    else { vis = true; kick(); }
  }

  /* 10. Взрыв краски на экране ближайшей встречи */
  const splash = $$(".splash");
  if (splash.length) {
    if (reduce || !("IntersectionObserver" in window)) splash.forEach((x) => x.classList.add("is-in"));
    else {
      const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.intersectionRatio > 0.4) e.target.classList.add("is-in"); else if (e.intersectionRatio < 0.05) e.target.classList.remove("is-in"); }), { threshold: [0, 0.05, 0.4] });
      splash.forEach((x) => sio.observe(x));
    }
  }
})();
