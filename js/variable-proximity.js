/*
  VariableProximity — porte nativo do componente da React Bits (sem React).
  Cada letra muda os eixos variáveis da fonte (aqui: 'wght' da Inter Variable) conforme a
  distância até o cursor: cálculo letra a letra, interpolação dos eixos, falloff linear /
  exponencial / gaussiano e suavização. No celular (sem hover): onda tipográfica suave (idleWave)
  só enquanto o elemento está visível.

  HTML: <span data-vp='{"from":"wght 500","to":"wght 720","radius":140,"falloff":"gaussian"}'>Texto</span>
  Opções: from, to, radius(140), falloff("gaussian"), smoothing(.2), scale(1), lift(0),
          idleWave(false = desktop | true = só sem hover), waveTo (peso máximo da onda), tint (pink discreto)

  Garantias
    · um único loop requestAnimationFrame e um único listener de ponteiro para todas as instâncias
    · só calcula instâncias visíveis (IntersectionObserver); para quando não há o que animar
    · sem deslocamento de layout: a largura de cada palavra é fixada no peso de repouso
    · texto completo para leitores de tela (sr-only); letras decorativas aria-hidden
    · prefers-reduced-motion e o botão de pausa: sem onda; letras no peso de repouso
*/
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hover = window.matchMedia("(hover: hover) and (pointer: fine)");
  var items = [], visible = new Set(), mouse = { x: -1e4, y: -1e4, on: false }, raf = 0, t0 = performance.now();

  function parse(str) {                                   // "'wght' 500, 'opsz' 24" → { wght: 500, opsz: 24 }
    var o = {}; String(str || "").split(",").forEach(function (p) {
      var m = p.trim().match(/['"]?([a-zA-Z]{4})['"]?\s+(-?[\d.]+)/); if (m) o[m[1]] = parseFloat(m[2]);
    }); return o;
  }
  function settings(from, to, k) {
    return Object.keys(from).filter(function (a) { return a in to; })
      .map(function (a) { return "'" + a + "' " + (from[a] + (to[a] - from[a]) * k).toFixed(1); }).join(", ");
  }
  function falloff(d, r, type) {
    var norm = Math.min(Math.max(1 - d / r, 0), 1);
    if (type === "exponential") return norm * norm;
    if (type === "gaussian") return Math.exp(-Math.pow(d / (r / 2), 2) / 2);
    return norm;
  }

  function build(el) {
    var o = { radius: 140, falloff: "gaussian", smoothing: .2, scale: 1, lift: 0, idleWave: false };
    try { var j = JSON.parse(el.getAttribute("data-vp") || "{}"); for (var k in j) o[k] = j[k]; } catch (e) {}
    o.f = parse(o.from || "'wght' 500"); o.t = parse(o.to || "'wght' 720");
    o.w = o.waveTo ? parse(o.waveTo) : o.t;
    var text = el.textContent.replace(/\s+/g, " ").trim();
    var sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = text;
    var vis = document.createElement("span"); vis.className = "vp__vis"; vis.setAttribute("aria-hidden", "true");
    var letters = [];
    text.split(" ").forEach(function (word, wi, arr) {
      var w = document.createElement("span"); w.className = "vp__w";
      Array.from(word).forEach(function (ch) {
        var l = document.createElement("span"); l.className = "vp__l"; l.textContent = ch;
        l.style.fontVariationSettings = settings(o.f, o.f, 0);
        w.appendChild(l); letters.push({ el: l, k: 0, cx: 0, cy: 0 });
      });
      vis.appendChild(w);
      if (wi < arr.length - 1) vis.appendChild(document.createTextNode(" "));
    });
    el.innerHTML = ""; el.appendChild(sr); el.appendChild(vis); el.classList.add("vp");
    var it = { el: el, o: o, letters: letters, words: Array.prototype.slice.call(vis.querySelectorAll(".vp__w")) };
    lock(it);
    return it;
  }
  // largura de cada palavra fixada no peso de repouso → o aumento de peso nunca quebra linha
  function lock(it) {
    it.words.forEach(function (w) { w.style.width = ""; });
    // offsetWidth = pixels de layout (não é afetado por CSS zoom em telas grandes)
    it.words.forEach(function (w) { var wd = w.offsetWidth; if (wd > 0) w.style.width = (wd + .5) + "px"; });
  }
  function measure(it) {
    it.letters.forEach(function (L) { var r = L.el.getBoundingClientRect(); L.cx = r.left + r.width / 2; L.cy = r.top + r.height / 2; });
  }

  function frame(now) {
    raf = 0;
    var still = true, wave = !hover.matches && !reduce.matches && !root.classList.contains("motion-paused");
    visible.forEach(function (it) {
      var o = it.o, useWave = o.idleWave && wave && !hover.matches;
      if (o.when === "menu" && !document.body.classList.contains("menu-open")) useWave = false;
      if (!useWave && hover.matches) measure(it);
      it.letters.forEach(function (L, i) {
        var target = 0;
        if (useWave) target = .5 + .5 * Math.sin((now - t0) / 1000 * 2.2 - i * .38);
        else if (mouse.on && hover.matches && !reduce.matches) target = falloff(Math.hypot(mouse.x - L.cx, mouse.y - L.cy), o.radius, o.falloff);
        var next = L.k + (target - L.k) * (1 - o.smoothing);
        if (Math.abs(next - L.k) < .002 && Math.abs(target - L.k) < .002) next = target; else still = false;
        if (next === L.k) return;
        L.k = next;
        L.el.style.fontVariationSettings = settings(o.f, useWave ? o.w : o.t, next);
        if (o.tint) L.el.style.color = next > .02 ? "color-mix(in srgb, #ff4fb4 " + Math.round(next * 70) + "%, #fff)" : "";
        if (o.scale !== 1 || o.lift) L.el.style.transform = "translateY(" + (-o.lift * next).toFixed(2) + "px) scale(" + (1 + (o.scale - 1) * next).toFixed(3) + ")";
      });
      if (useWave) still = false;
    });
    if (!still) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible.size) raf = requestAnimationFrame(frame); }

  function init() {
    items = Array.prototype.slice.call(document.querySelectorAll("[data-vp]")).map(build);
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var it = items.filter(function (x) { return x.el === e.target; })[0]; if (!it) return;
        if (e.isIntersecting) visible.add(it); else visible.delete(it);
      });
      kick();
    }, { rootMargin: "60px 0px" });
    items.forEach(function (it) { io.observe(it.el); });
    // ponteiro centralizado (passivo: nunca interfere na rolagem)
    addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse") return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; kick(); }, { passive: true });
    document.addEventListener("pointerleave", function () { mouse.on = false; kick(); });
    addEventListener("scroll", function () { if (mouse.on) kick(); }, { passive: true });
    var rt = 0; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { items.forEach(lock); }, 150); });
    document.addEventListener("let:motion", kick);
    document.addEventListener("let:menu", function () { setTimeout(function () { items.forEach(lock); kick(); }, 80); });
    kick();
  }
  window.VariableProximity = { relock: function () { items.forEach(lock); } };
  if (!("IntersectionObserver" in window) || !window.CSS || !CSS.supports("font-variation-settings", "'wght' 500")) return;
  // mede depois das fontes (com limite)
  var done = false, go = function () { if (!done) { done = true; init(); } };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
  setTimeout(go, 1200);
})();
