/* =========================================================
   GeoXYZ — Landing page de vendas (JavaScript puro)
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ano no rodapé ---------- */
  $("#year").textContent = new Date().getFullYear();

  /* ---------- Cabeçalho, botão topo e link ativo ---------- */
  const header = $(".header");
  const backToTop = $("#backToTop");
  const navLinks = $$('.nav a[href^="#"]:not(.btn)');
  const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);

  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 40);
    backToTop.classList.toggle("is-visible", y > 600);

    let current = null;
    sections.forEach((s) => { if (s.offsetTop - 120 <= y) current = s.id; });
    navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + current));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menu mobile ---------- */
  const nav = $("#nav");
  const navToggle = $("#navToggle");
  navToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  });
  $$("a", nav).forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    })
  );

  /* ---------- Animação de entrada (IntersectionObserver) ---------- */
  const revealEls = $$(".feature, .step, .plan, .section__head, .demo > *, .contact > *, .faq details");
  revealEls.forEach((el) => el.classList.add("reveal"));
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    revealEls.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 80 + "ms"; io.observe(el); });
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Contadores ---------- */
  const fmt = new Intl.NumberFormat("pt-BR");
  function animateCount(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = fmt.format(target) + suffix; return; }
    const duration = 1600;
    const start = performance.now();
    (function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt.format(Math.round(target * eased)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }
  const counters = $$("[data-count]");
  if ("IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { animateCount(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.5 });
    counters.forEach((c) => co.observe(c));
  } else counters.forEach(animateCount);

  /* ---------- Curvas de nível animadas no hero (canvas) ---------- */
  const canvas = $("#contourCanvas");
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, t = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Campo de altitude sintético (soma de "morros" gaussianos)
  const hills = [
    { x: 0.75, y: 0.35, r: 0.28, h: 1.0 },
    { x: 0.25, y: 0.75, r: 0.22, h: 0.8 },
    { x: 0.55, y: 0.85, r: 0.18, h: 0.6 },
    { x: 0.1, y: 0.2, r: 0.2, h: 0.7 },
  ];
  function height(x, y, time) {
    let z = 0;
    for (let i = 0; i < hills.length; i++) {
      const hl = hills[i];
      const cx = hl.x + Math.sin(time * 0.3 + i) * 0.02;
      const cy = hl.y + Math.cos(time * 0.25 + i) * 0.02;
      const dx = x - cx, dy = (y - cy) * (H / W || 1);
      z += hl.h * Math.exp(-(dx * dx + dy * dy) / (hl.r * hl.r));
    }
    return z;
  }

  // Marching squares simplificado para desenhar isolinhas
  function drawContours() {
    ctx.clearRect(0, 0, W, H);
    const cell = W < 600 ? 22 : 18;
    const cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
    const grid = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++)
        grid[j * cols + i] = height((i * cell) / W, (j * cell) / H, t);

    const levels = 12;
    for (let l = 1; l <= levels; l++) {
      const iso = (l / levels) * 1.1;
      const major = l % 4 === 0;
      ctx.strokeStyle = major ? "rgba(245,165,36,.55)" : "rgba(120,220,180,.28)";
      ctx.lineWidth = major ? 1.4 : 0.9;
      ctx.beginPath();
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = grid[j * cols + i], b = grid[j * cols + i + 1];
          const c = grid[(j + 1) * cols + i + 1], d = grid[(j + 1) * cols + i];
          const x = i * cell, y = j * cell;
          const pts = [];
          if ((a < iso) !== (b < iso)) pts.push([x + cell * (iso - a) / (b - a), y]);
          if ((b < iso) !== (c < iso)) pts.push([x + cell, y + cell * (iso - b) / (c - b)]);
          if ((d < iso) !== (c < iso)) pts.push([x + cell * (iso - d) / (c - d), y + cell]);
          if ((a < iso) !== (d < iso)) pts.push([x, y + cell * (iso - a) / (d - a)]);
          if (pts.length >= 2) { ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); }
          if (pts.length === 4) { ctx.moveTo(pts[2][0], pts[2][1]); ctx.lineTo(pts[3][0], pts[3][1]); }
        }
      }
      ctx.stroke();
    }
  }

  let heroVisible = true;
  function loop() {
    if (heroVisible) { t += 0.01; drawContours(); }
    requestAnimationFrame(loop);
  }
  resize();
  window.addEventListener("resize", () => { resize(); drawContours(); });
  if (reduceMotion) drawContours();
  else {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((e) => { heroVisible = e[0].isIntersecting; }).observe(canvas);
    }
    loop();
  }

  /* ---------- Conversor Geográfico → UTM (elipsoide GRS80 / SIRGAS 2000) ---------- */
  function latLonToUTM(latDeg, lonDeg) {
    const a = 6378137.0;
    const f = 1 / 298.257222101; // GRS80
    const k0 = 0.9996;
    const e2 = f * (2 - f);
    const ep2 = e2 / (1 - e2);

    const zone = Math.floor((lonDeg + 180) / 6) + 1;
    const lon0 = (zone - 1) * 6 - 180 + 3; // meridiano central
    const phi = (latDeg * Math.PI) / 180;
    const lam = (lonDeg * Math.PI) / 180;
    const lam0 = (lon0 * Math.PI) / 180;

    const sinP = Math.sin(phi), cosP = Math.cos(phi), tanP = Math.tan(phi);
    const N = a / Math.sqrt(1 - e2 * sinP * sinP);
    const T = tanP * tanP;
    const C = ep2 * cosP * cosP;
    const A = cosP * (lam - lam0);

    const e4 = e2 * e2, e6 = e4 * e2;
    const M = a * (
      (1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * phi -
      ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * phi) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * phi) -
      ((35 * e6) / 3072) * Math.sin(6 * phi)
    );

    const E = k0 * N * (
      A + ((1 - T + C) * Math.pow(A, 3)) / 6 +
      ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * Math.pow(A, 5)) / 120
    ) + 500000;

    let Nn = k0 * (M + N * tanP * (
      (A * A) / 2 + ((5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4)) / 24 +
      ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * Math.pow(A, 6)) / 720
    ));
    const south = latDeg < 0;
    if (south) Nn += 10000000;

    // Fator de escala pontual (aproximação de série)
    const k = k0 * (1 + ((1 + C) * A * A) / 2 + ((5 - 4 * T + 42 * C + 13 * C * C - 28 * ep2) * Math.pow(A, 4)) / 24);

    return { zone, south, E, N: Nn, lon0, k };
  }

  const convForm = $("#converter");
  const latIn = $("#lat"), lonIn = $("#lon");
  const err = $("#convError");
  const result = $("#convResult");
  const num = (v, d) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

  function convert() {
    const lat = parseFloat(latIn.value), lon = parseFloat(lonIn.value);
    err.textContent = "";
    if (Number.isNaN(lat) || Number.isNaN(lon)) { err.textContent = "Informe latitude e longitude válidas."; return; }
    if (lat < -80 || lat > 84) { err.textContent = "A projeção UTM é válida entre as latitudes -80° e +84°."; return; }
    if (lon < -180 || lon > 180) { err.textContent = "A longitude deve estar entre -180° e +180°."; return; }

    const r = latLonToUTM(lat, lon);
    $("#rZone").textContent = r.zone + (r.south ? "S" : "N");
    $("#rHemi").textContent = r.south ? "Sul" : "Norte";
    $("#rE").textContent = num(r.E, 3);
    $("#rN").textContent = num(r.N, 3);
    $("#rMC").textContent = r.lon0 + "°";
    $("#rK").textContent = r.k.toFixed(8);

    result.classList.remove("flash");
    void result.offsetWidth; // reinicia a animação
    result.classList.add("flash");
  }

  convForm.addEventListener("submit", (e) => { e.preventDefault(); convert(); });
  convert();

  $("#geoBtn").addEventListener("click", () => {
    if (!navigator.geolocation) { err.textContent = "Geolocalização não suportada neste navegador."; return; }
    err.textContent = "Obtendo localização…";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        latIn.value = pos.coords.latitude.toFixed(6);
        lonIn.value = pos.coords.longitude.toFixed(6);
        convert();
      },
      () => { err.textContent = "Não foi possível obter sua localização (permissão negada ou indisponível)."; },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  /* ---------- Alternância mensal / anual ---------- */
  const billingBtns = $$(".billing-toggle button");
  function setBilling(mode) {
    billingBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.billing === mode));
    $$(".plan").forEach((plan) => {
      const amount = $(".amount", plan);
      const value = Number(amount.dataset[mode]);
      amount.textContent = value;
      const note = $("[data-yearly-note]", plan);
      note.innerHTML = mode === "yearly"
        ? "R$ " + fmt.format(value * 12) + " cobrados anualmente"
        : "&nbsp;";
    });
  }
  billingBtns.forEach((b) => b.addEventListener("click", () => setBilling(b.dataset.billing)));

  // Botões dos planos pré-selecionam o plano no formulário
  const planSelect = $("#planSelect");
  $$("[data-plan]").forEach((btn) =>
    btn.addEventListener("click", () => { planSelect.value = btn.dataset.plan; })
  );

  /* ---------- Carrossel de depoimentos ---------- */
  const track = $(".testimonials__track");
  const slides = $$(".testimonial", track);
  const dotsWrap = $(".testimonials__dots");
  let current = 0, timer = null;

  const dots = slides.map((_, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.setAttribute("role", "tab");
    d.setAttribute("aria-label", "Depoimento " + (i + 1));
    d.addEventListener("click", () => { goTo(i); restart(); });
    dotsWrap.appendChild(d);
    return d;
  });
  function goTo(i) {
    current = (i + slides.length) % slides.length;
    track.style.transform = "translateX(" + -current * 100 + "%)";
    dots.forEach((d, j) => d.setAttribute("aria-selected", String(j === current)));
  }
  function restart() {
    clearInterval(timer);
    if (!reduceMotion) timer = setInterval(() => goTo(current + 1), 6000);
  }
  const testimonialsEl = $("#testimonials");
  testimonialsEl.addEventListener("mouseenter", () => clearInterval(timer));
  testimonialsEl.addEventListener("mouseleave", restart);
  goTo(0); restart();

  /* ---------- FAQ: abre apenas um por vez ---------- */
  const faqItems = $$(".faq details");
  faqItems.forEach((d) =>
    d.addEventListener("toggle", () => {
      if (d.open) faqItems.forEach((o) => { if (o !== d) o.open = false; });
    })
  );

  /* ---------- Formulário de contato ---------- */
  const form = $("#contactForm");
  const phone = form.elements.telefone;

  // Máscara de telefone brasileiro
  phone.addEventListener("input", () => {
    let v = phone.value.replace(/\D/g, "").slice(0, 11);
    if (v.length > 10) v = v.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3");
    else if (v.length > 6) v = v.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, "($1) $2-$3");
    else if (v.length > 2) v = v.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
    else if (v.length > 0) v = v.replace(/^(\d*)/, "($1");
    phone.value = v;
  });

  const validators = {
    nome: (v) => (v.trim().length >= 3 ? "" : "Informe seu nome completo."),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Informe um e-mail válido."),
    telefone: (v) => (v.replace(/\D/g, "").length >= 10 ? "" : "Informe um telefone com DDD."),
  };

  function validateField(input) {
    const fn = validators[input.name];
    if (!fn) return true;
    const msg = fn(input.value);
    const field = input.closest(".field");
    field.classList.toggle("has-error", !!msg);
    $(".field__error", field).textContent = msg;
    return !msg;
  }
  Object.keys(validators).forEach((name) => {
    const input = form.elements[name];
    input.addEventListener("blur", () => validateField(input));
    input.addEventListener("input", () => {
      if (input.closest(".field").classList.contains("has-error")) validateField(input);
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = Object.keys(validators).map((n) => validateField(form.elements[n])).every(Boolean);
    if (!ok) { form.querySelector(".has-error input").focus(); return; }

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = "Enviando…";

    // Integração com backend/CRM: substitua este timeout por um fetch() para sua API.
    setTimeout(() => {
      form.reset();
      btn.disabled = false;
      btn.textContent = "Quero testar grátis";
      const ok = $("#formSuccess");
      ok.hidden = false;
      setTimeout(() => { ok.hidden = true; }, 6000);
    }, 900);
  });
})();
