/* =====================================================================
   Скрипты сайта Дженнифер. Без библиотек.
   1. Меню и шапка            2. Раскрытие заголовков по словам
   3. Появление при скролле   4. Параллакс
   5. «Мой подход»: счётчик   6. Курсор (кольцо, листья, превью встреч)
   7. Магнитные кнопки        8. Плеер        9. Галерея        10. Форма
   Всё, что связано с мышью, включается только на компьютере.
   ===================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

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
  const onScroll = () => header?.classList.toggle("is-stuck", scrollY > 30);
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });

  /* 2. Раскрытие заголовков по словам -------------------------------- */
  /* Каждое слово оборачивается в «окошко», слова по очереди выезжают снизу. */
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
  const splits = $$("[data-split]");
  if (!reduce) {
    splits.forEach((el) => {
      try { splitNode(el, { i: 0 }); el.classList.add("is-split"); } catch { el.classList.add("is-split", "is-in"); }
    });
  } else splits.forEach((el) => el.classList.add("is-split", "is-in"));

  /* 3. Появление при скролле ----------------------------------------- */
  const targets = $$("[data-reveal], .mask, [data-split]:not(.is-in)");
  if (!("IntersectionObserver" in window) || reduce) {
    targets.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    targets.forEach((el) => { if (!el.hasAttribute("data-hero")) io.observe(el); });
  }

  /* кинематографичный старт: после загрузки шрифтов открывается главное фото */
  const start = () => {
    root.classList.add("is-ready");
    $$("[data-hero]").forEach((el) => el.classList.add("is-in"));
  };
  (document.fonts?.ready || Promise.resolve()).then(() => setTimeout(start, 80));
  setTimeout(start, 2200); // запасной вариант, если шрифты не загрузились

  /* 4. Параллакс при скролле ----------------------------------------- */
  const px = $$("[data-speed]");
  let ticking = false;
  const runParallax = () => {
    ticking = false;
    const vh = innerHeight;
    px.forEach((el) => {
      const host = el.parentElement.getBoundingClientRect();
      if (host.bottom < -300 || host.top > vh + 300) return;
      const k = parseFloat(el.dataset.speed) || 0.1;
      el.style.setProperty("--py", `${((host.top + host.height / 2) - vh / 2) * -k}px`);
    });
  };
  if (!reduce && px.length) {
    const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(runParallax); } };
    addEventListener("scroll", tick, { passive: true });
    addEventListener("resize", tick);
    runParallax();
  }

  /* 5. «Мой подход»: активный шаг и счётчик 01 → 05 ------------------ */
  const steps = $$(".step");
  if (steps.length) {
    const nums = $$(".counter__n b");
    const setStep = (idx) => {
      steps.forEach((s, i) => s.classList.toggle("is-active", i === idx));
      nums.forEach((b, i) => { b.classList.toggle("is-before", i < idx); b.classList.toggle("is-after", i > idx); });
    };
    setStep(0);
    if ("IntersectionObserver" in window) {
      const so = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) setStep(steps.indexOf(en.target)); });
      }, { rootMargin: "-42% 0px -48% 0px" });
      steps.forEach((s) => so.observe(s));
    }
  }

  /* 6. Курсор: кольцо, листья на первом экране, превью встреч ------- */
  if (fine && !reduce) {
    const ring = document.createElement("div");
    ring.className = "cursor";
    ring.innerHTML = "<span>смотреть</span>";
    body.appendChild(ring);
    let rx = 0, ry = 0, mx = 0, my = 0;
    const loop = () => { rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18; ring.style.transform = `translate(${rx}px, ${ry}px)`; requestAnimationFrame(loop); };
    loop();

    /* листья вылетают из-под курсора только на первом экране */
    const LEAF = '<svg viewBox="0 0 24 24"><path d="M12 2C6 6 3 12 5 20c7 0 14-4 14-13C19 5 15.5 3 12 2z"/></svg>';
    const SPARK = '<svg viewBox="0 0 24 24"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/></svg>';
    const COLORS = ["#8fb36a", "#6f9a4a", "#c58b4a", "#a8693a", "#cfe8a6"];
    let alive = 0, lx = 0, ly = 0, lt = 0;
    const spawn = (x, y) => {
      if (alive > 22) return;
      alive++;
      const p = document.createElement("span");
      p.className = "petal";
      p.innerHTML = Math.random() < 0.8 ? LEAF : SPARK;
      const a = rand(0, Math.PI * 2), d = rand(40, 100);
      p.style.cssText = `--x0:${x}px;--y0:${y}px;--x1:${x + Math.cos(a) * d}px;--y1:${y + Math.sin(a) * d + 40}px;--rot:${rand(-220, 220)}deg;--sz:${rand(14, 24)}px;--c:${pick(COLORS)};--dur:${rand(1.3, 2.1)}s`;
      p.addEventListener("animationend", () => { p.remove(); alive--; });
      body.appendChild(p);
    };

    /* превью встречи рядом с курсором */
    const prev = document.createElement("div");
    prev.className = "ev-preview";
    body.appendChild(prev);
    let px2 = 0, py2 = 0, tpx = 0, tpy = 0, vx = 0;
    const ploop = () => { vx = (tpx - px2) * 0.14; px2 += vx; py2 += (tpy - py2) * 0.14; prev.style.transform = `translate(${px2 + 36}px, ${py2 - 150}px) rotate(${clamp(vx * 0.35, -9, 9)}deg)`; requestAnimationFrame(ploop); };
    ploop();

    document.addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY; tpx = mx; tpy = my;
      ring.classList.add("is-on");
      const t = e.target;
      ring.classList.toggle("is-view", !!t.closest?.("[data-cursor='view']"));
      ring.classList.toggle("is-link", !t.closest?.("[data-cursor='view']") && !!t.closest?.("a, button, .ev-row, label, select"));
      if (t.closest?.(".hero")) {
        const now = performance.now();
        if (now - lt > 70 && Math.hypot(e.clientX - lx, e.clientY - ly) > 36) { spawn(e.clientX, e.clientY); lx = e.clientX; ly = e.clientY; lt = now; }
      }
    }, { passive: true });
    document.addEventListener("mouseleave", () => { ring.classList.remove("is-on"); prev.classList.remove("is-on"); });

    $$(".ev-row").forEach((row) => {
      row.addEventListener("mouseenter", () => {
        const th = $(".ev-row__thumb", row);
        prev.innerHTML = th.innerHTML;
        prev.style.background = th.style.getPropertyValue("--tone") || "";
        px2 = tpx; py2 = tpy;
        prev.classList.add("is-on");
      });
      row.addEventListener("mouseleave", () => prev.classList.remove("is-on"));
    });
  }

  /* 7. Магнитные кнопки: очень лёгкое притяжение (только главные) ----- */
  if (fine && !reduce) {
    $$(".btn[data-magnet]").forEach((b) => {
      b.addEventListener("mousemove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--tx", `${clamp((e.clientX - r.left - r.width / 2) * 0.12, -6, 6)}px`);
        b.style.setProperty("--ty", `${clamp((e.clientY - r.top - r.height / 2) * 0.16, -5, 5)}px`);
      });
      b.addEventListener("mouseleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
    });
  }

  /* 8. Плеер на главной ---------------------------------------------- */
  const player = $(".player");
  if (player) {
    const tracks = $$(".player__tracks span", player);
    const bar = $(".player__bar i", player);
    const toggle = $("[data-pl='toggle']", player);
    let idx = 0;
    const setTrack = (i) => { idx = (i + tracks.length) % tracks.length; tracks.forEach((t, n) => t.classList.toggle("is-on", n === idx)); };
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

  /* 9. Галерея: просмотр фото со свайпом ----------------------------- */
  const shots = $$("[data-lb]");
  if (shots.length) {
    const lb = document.createElement("div");
    lb.setAttribute("style", "position:fixed;inset:0;z-index:200;display:none;place-items:center;background:rgba(18,24,19,.95);padding:24px");
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Просмотр фотографии");
    const btnCss = "position:absolute;width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font-size:1.5rem;cursor:pointer";
    lb.innerHTML = `<button data-x="close" aria-label="Закрыть" style="${btnCss};top:20px;right:20px">✕</button><button data-x="prev" aria-label="Назад" style="${btnCss};left:20px;top:50%;margin-top:-26px">‹</button><figure style="margin:0;max-width:min(92vw,760px);text-align:center"><img alt="" style="max-height:80vh;width:auto;margin-inline:auto"><figcaption style="margin-top:12px;font:400 1.5rem 'Marck Script',cursive;color:#fff"></figcaption></figure><button data-x="next" aria-label="Вперёд" style="${btnCss};right:20px;top:50%;margin-top:-26px">›</button>`;
    body.appendChild(lb);
    const img = $("img", lb), cap = $("figcaption", lb);
    let cur = 0, last = null;
    const show = (i) => { cur = (i + shots.length) % shots.length; const s = shots[cur]; img.src = $("img", s).src; img.alt = $("img", s).alt; cap.textContent = s.dataset.cap || ""; };
    const open = (i) => { last = document.activeElement; show(i); lb.style.display = "grid"; body.style.overflow = "hidden"; $("[data-x='close']", lb).focus(); };
    const close = () => { lb.style.display = "none"; body.style.overflow = ""; last?.focus(); };
    shots.forEach((s, i) => s.addEventListener("click", () => open(i)));
    lb.addEventListener("click", (e) => {
      const x = e.target.dataset?.x;
      if (x === "close" || e.target === lb || e.target.tagName === "FIGURE") close();
      if (x === "prev") show(cur - 1);
      if (x === "next") show(cur + 1);
    });
    document.addEventListener("keydown", (e) => {
      if (lb.style.display !== "grid") return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(cur - 1);
      if (e.key === "ArrowRight") show(cur + 1);
    });
    let sx = null;
    lb.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
  }

  /* 10. Форма заявки -------------------------------------------------- */
  /* Заявка пока НЕ уходит автоматически: сайт собирает готовое сообщение,
     даёт его скопировать и открывает Telegram с чатом Дженнифер. */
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
