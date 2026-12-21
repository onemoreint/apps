/* ESSENS STUDIO — pantalla de carga con el logo.
   En cada visita activa 3 efectos al azar de una lista de 6, con física de resortes
   (D3 Motion: presets pop 520/16, settle 280/22, soft 260/24). Sin dependencias.
   Se inserta como primer elemento del <body>: <script src="loader.js"></script> */
(function () {
  if (window.__essensLoader) return; window.__essensLoader = true;
  var base = new URL('.', document.currentScript.src).href;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MIN_MS = reduce ? 350 : 1500, start = performance.now();

  /* ---------- resorte interactivo (Euler semi-implícito, sub-pasos fijos) ---------- */
  function spring(from, to, k, c, onFrame, onDone) {
    var x = from, v = 0, last = performance.now(), id;
    function step(now) {
      var dt = Math.min(0.064, (now - last) / 1000); last = now;
      for (var n = 0; n < 8; n++) { var a = -k * (x - to) - c * v; v += a * dt / 8; x += v * dt / 8; }
      if (Math.abs(x - to) < 0.0005 && Math.abs(v) < 0.0005) { onFrame(to); onDone && onDone(); return; }
      onFrame(x); id = requestAnimationFrame(step);
    }
    id = requestAnimationFrame(step);
    return function () { cancelAnimationFrame(id); };
  }

  /* ---------- estructura ---------- */
  var css = '#es-load{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(90% 60% at 50% 40%,#1b1b1e 0%,#000 70%);overflow:hidden}' +
    '#es-load canvas{position:absolute;inset:0;width:100%;height:100%}' +
    '#es-load *{box-sizing:border-box}#es-load .es-wrap{margin:0;padding:0;position:relative;width:min(340px,74vw);display:grid;justify-items:center;gap:22px}' +
    '#es-load .es-logo{position:relative;width:100%;will-change:transform,opacity,filter}' +
    '#es-load .es-logo img{display:block;max-width:none;margin:0;border-radius:0;box-shadow:none;width:100%;height:auto}' +
    '#es-load .es-shine{position:absolute;inset:0;pointer-events:none;-webkit-mask:var(--m) center/100% 100% no-repeat;mask:var(--m) center/100% 100% no-repeat;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.95) 50%,transparent 65%);background-size:250% 100%;background-position:150% 0;opacity:0}' +
    '#es-load .es-ring{position:absolute;left:50%;top:50%;width:46vmin;height:46vmin;border:1px solid rgba(255,255,255,.55);border-radius:50%;transform:translate(-50%,-50%) scale(0);opacity:0}' +
    '#es-load .es-bar{width:0;height:1px;background:linear-gradient(90deg,transparent,#fff,transparent)}' +
    '#es-load .es-cap{text-align:center;white-space:nowrap;margin:0;font:600 11px/1 "Cinzel",Georgia,serif;letter-spacing:4px;color:#a9a9ad;opacity:0;text-transform:uppercase}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var logoUrl = base + 'brand/logo.png';
  var el = document.createElement('div'); el.id = 'es-load'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Cargando Essens Studio');
  el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="es-ring" aria-hidden="true"></div><div class="es-wrap"><div class="es-logo"><img src="' + logoUrl + '" alt="Essens Studio"><span class="es-shine" style="--m:url(' + logoUrl + ')"></span></div><div class="es-bar"></div><div class="es-cap">La Estrella · Antioquia</div></div>';
  (document.body || document.documentElement).appendChild(el);
  document.documentElement.style.overflow = 'hidden';
  var logo = el.querySelector('.es-logo'), shine = el.querySelector('.es-shine'), ring = el.querySelector('.es-ring'),
      bar = el.querySelector('.es-bar'), cap = el.querySelector('.es-cap'), cv = el.querySelector('canvas');

  /* ---------- efectos ---------- */
  var stops = [];
  var FX = {
    // 1. El logo entra con rebote de resorte
    pop: function () { stops.push(spring(0.6, 1, 520, 16, function (x) { logo.style.transform = 'scale(' + x + ')'; logo.style.opacity = Math.min(1, (x - .6) / .3); })); },
    // 2. El logo pasa de borroso a nítido
    focus: function () { stops.push(spring(1, 0, 260, 24, function (x) { logo.style.filter = 'blur(' + Math.max(0, x * 14) + 'px)'; if (!FX._on.pop) logo.style.opacity = 1 - Math.max(0, x) * .9; })); },
    // 3. Destello plateado que recorre las letras
    shine: function () {
      var t0 = performance.now(); shine.style.opacity = 1;
      (function f(now) { var p = ((now - t0) / 1300) % 1.6; shine.style.backgroundPosition = (150 - Math.min(p, 1) * 200) + '% 0'; if (el.isConnected) requestAnimationFrame(f); })(t0);
    },
    // 4. Polvo plateado flotando
    dust: function () {
      var ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W, H, P = [];
      function size() { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; }
      size(); addEventListener('resize', size);
      for (var i = 0; i < 70; i++) P.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .4, s: Math.random() * .25 + .05, a: Math.random() * Math.PI * 2 });
      (function f() {
        ctx.clearRect(0, 0, W, H);
        P.forEach(function (p) { p.y -= p.s / 600; p.a += .03; if (p.y < -.02) p.y = 1.02;
          ctx.globalAlpha = .25 + .55 * (0.5 + 0.5 * Math.sin(p.a)); ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * dpr, 0, 7); ctx.fill(); });
        if (el.isConnected) requestAnimationFrame(f);
      })();
    },
    // 5. Onda circular que se expande detrás del logo
    ripple: function () {
      function wave() { if (!el.isConnected) return;
        stops.push(spring(0, 1, 120, 14, function (x) { ring.style.transform = 'translate(-50%,-50%) scale(' + Math.max(0, x) * 1.6 + ')'; ring.style.opacity = Math.max(0, .7 - x * .7); }));
        setTimeout(wave, 1100); }
      wave();
    },
    // 6. Línea de navaja que se dibuja y aparece el lema
    blade: function () {
      setTimeout(function () {
        stops.push(spring(0, 1, 280, 22, function (x) { bar.style.width = Math.max(0, x) * 100 + '%'; cap.style.opacity = Math.max(0, Math.min(1, x)); }));
      }, 250);
    },
    _on: {}
  };
  var pool = ['pop', 'focus', 'shine', 'dust', 'ripple', 'blade'];
  for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
  var chosen = reduce ? [] : pool.slice(0, 3);
  chosen.forEach(function (k) { FX._on[k] = true; });
  if (!FX._on.pop && !FX._on.focus) logo.style.opacity = 1;
  if (!FX._on.blade) { bar.style.display = 'none'; cap.style.opacity = .9; }
  chosen.forEach(function (k) { FX[k](); });
  el.dataset.fx = chosen.join(' ');

  /* ---------- salida ---------- */
  var gone = false;
  function hide() {
    if (gone) return; gone = true;
    var wait = Math.max(0, MIN_MS - (performance.now() - start));
    setTimeout(function () {
      document.documentElement.style.overflow = '';
      if (reduce) { el.remove(); return; }
      spring(1, 0, 260, 24, function (x) { var v = Math.max(0, x); el.style.opacity = v; logo.style.transform = 'scale(' + (1 + (1 - v) * .08) + ')'; },
        function () { stops.forEach(function (s) { s(); }); el.remove(); });
    }, wait);
  }
  if (document.readyState === 'complete') hide(); else addEventListener('load', hide);
  setTimeout(hide, 6000); // nunca se queda pegada
  el.addEventListener('click', hide);
})();
