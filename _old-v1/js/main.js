/* =====================================================================
   Скрипты сайта. Всё работает без библиотек.
   1. Меню и шапка      2. Появление блоков при скролле   3. Параллакс
   4. Эффекты курсора   5. Галерея (лайтбокс)             6. Форма заявки
   ===================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const body = document.body;
  const rand = (a, b) => a + Math.random() * (b - a);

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

  /* 2. Появление блоков при скролле --------------------------------- */
  const reveals = $$("[data-reveal]");
  if (!("IntersectionObserver" in window) || reduce) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  /* 3. Параллакс при скролле ---------------------------------------- */
  const pxEls = $$("[data-parallax]");
  let ticking = false;
  const runParallax = () => {
    ticking = false;
    const vh = innerHeight;
    pxEls.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const k = parseFloat(el.dataset.parallax) || 0.1;
      el.style.setProperty("--py", `${((r.top + r.height / 2) - vh / 2) * -k}px`);
    });
  };
  const onFrame = () => { onScroll(); if (!reduce && pxEls.length && !ticking) { ticking = true; requestAnimationFrame(runParallax); } };
  addEventListener("scroll", onFrame, { passive: true });
  addEventListener("resize", onFrame);
  if (!reduce) runParallax();

  /* 4. Эффекты курсора (только на компьютере) ----------------------- */
  if (fine && !reduce) {
    /* 4.1 мягкий свет за курсором */
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    body.appendChild(glow);
    let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy;
    const loop = () => { gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12; glow.style.transform = `translate(${gx}px, ${gy}px)`; requestAnimationFrame(loop); };
    loop();

    /* 4.2 лепестки и сердечки вылетают из-под курсора */
    const SHAPES = [
      '<svg viewBox="0 0 24 24"><path d="M12 2C6 6 3 12 5 20c7 0 14-4 14-13C19 5 15.5 3 12 2z"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.800-8 11-8 11z"/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M12 2l2.2 7.8L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200z"/></svg>',
    ];
    const COLORS = ["#e3a9ac", "#f2c3c4", "#9fba8a", "#b08968", "#f5dcd9"];
    let alive = 0;
    const spawn = (x, y, spread, rise) => {
      if (alive > 46) return;
      alive++;
      const p = document.createElement("span");
      p.className = "petal";
      p.innerHTML = SHAPES[(Math.random() * SHAPES.length) | 0];
      const a = rand(0, Math.PI * 2), d = rand(spread * 0.5, spread);
      p.style.cssText = `--x0:${x}px;--y0:${y}px;--x1:${x + Math.cos(a) * d}px;--y1:${y + Math.sin(a) * d + rise}px;--rot:${rand(-200, 200)}deg;--sz:${rand(10, 20)}px;--c:${COLORS[(Math.random() * COLORS.length) | 0]};--dur:${rand(1.1, 1.9)}s`;
      p.addEventListener("animationend", () => { p.remove(); alive--; });
      body.appendChild(p);
    };
    let lx = 0, ly = 0, lt = 0;
    document.addEventListener("mousemove", (e) => {
      tx = e.clientX; ty = e.clientY; glow.classList.add("is-on");
      const now = performance.now();
      if (now - lt > 55 && Math.hypot(e.clientX - lx, e.clientY - ly) > 34) {
        spawn(e.clientX, e.clientY, 70, 40);
        lx = e.clientX; ly = e.clientY; lt = now;
      }
    }, { passive: true });
    document.addEventListener("mouseleave", () => glow.classList.remove("is-on"));
    document.addEventListener("click", (e) => { for (let i = 0; i < 10; i++) spawn(e.clientX, e.clientY, 140, 30); });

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

    /* 4.4 карточки: наклон и «подсветка» под курсором */
    $$(".card, .tile").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", `${x * 100}%`);
        el.style.setProperty("--my", `${y * 100}%`);
        el.style.setProperty("--rx", `${(y - 0.5) * -5}deg`);
        el.style.setProperty("--ry", `${(x - 0.5) * 5}deg`);
      });
      el.addEventListener("mouseleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });

    /* 4.5 кнопки слегка тянутся к курсору */
    $$(".btn").forEach((b) => {
      b.addEventListener("mousemove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--tx", `${(e.clientX - r.left - r.width / 2) * 0.16}px`);
        b.style.setProperty("--ty", `${(e.clientY - r.top - r.height / 2) * 0.22}px`);
        b.style.setProperty("--bx", `${((e.clientX - r.left) / r.width) * 100}%`);
        b.style.setProperty("--by", `${((e.clientY - r.top) / r.height) * 100}%`);
      });
      b.addEventListener("mouseleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
    });
  }

  /* 5. Галерея: лайтбокс со свайпом --------------------------------- */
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

  /* 6. Форма заявки ------------------------------------------------- */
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
})();
