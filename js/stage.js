/*
  LET AZEVEDO — interações de passagem
  01 Logo dinâmica do header: a logo pequena só aparece depois que a logo grande do hero saiu
     totalmente da tela (IntersectionObserver na posição real da logo, nos dois sentidos).
  02 Scroll Typewriter: a biografia é digitada letra a letra conforme a rolagem (scrub: true);
     para quando a rolagem para, volta quando sobe. Espaço final reservado desde o início.
  Reduced motion: texto completo, sem animação.
*/
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 01 logo dinâmica do header ---------- */
  var nav = $("#nav"), big = $("#hero-brand img");
  if (nav && big && "IntersectionObserver" in window) {
    nav.classList.add("brand-hide");
    // margem de 48px acima da tela: ao subir, a logo pequena some ANTES de a grande voltar a aparecer
    new IntersectionObserver(function (en) {
      nav.classList.toggle("brand-hide", en[0].isIntersecting);
    }, { rootMargin: "48px 0px 0px 0px", threshold: 0 }).observe(big);
  }

  if (!gsap || !ST || reduce || !("IntersectionObserver" in window)) return;
  gsap.registerPlugin(ST);

  /* ---------- 02 Scroll Typewriter ---------- */
  var paras = $$("[data-type]");
  if (!paras.length) return;
  var chars = [];
  paras.forEach(function (p) {
    var text = p.textContent.replace(/\s+/g, " ").trim();
    var vis = document.createElement("span"); vis.className = "tw"; vis.setAttribute("aria-hidden", "true");
    var words = [], word = null, glue = false;
    (function walk(node, tag) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          ch.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { if (words.length) vis.appendChild(document.createTextNode(" ")); glue = false; return; }
            if (!word || !glue) { word = document.createElement("span"); word.className = "tw-w"; vis.appendChild(word); words.push(word); }
            var host = word;
            if (tag) { host = document.createElement(tag); word.appendChild(host); }
            Array.from(part).forEach(function (c) { var s = document.createElement("span"); s.className = "tw-c"; s.textContent = c; host.appendChild(s); chars.push(s); });
            glue = true;
          });
        } else if (ch.nodeType === 1) walk(ch, ch.tagName.toLowerCase());
      });
    })(p, null);
    // as duas últimas palavras ficam juntas (sem palavra órfã)
    if (words.length > 2) {
      var a = words[words.length - 2], b = words[words.length - 1], nw = document.createElement("span"); nw.className = "fnw";
      a.parentNode.insertBefore(nw, a); nw.appendChild(a); nw.appendChild(document.createTextNode(" ")); nw.appendChild(b);
      var sp = nw.nextSibling; if (sp && sp.nodeType === 3 && !sp.textContent.trim()) sp.remove();
    }
    var sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = text;
    p.innerHTML = ""; p.appendChild(sr); p.appendChild(vis);
  });
  root.classList.add("tw-on");
  var shown = 0, total = chars.length;
  function render(n) {
    n = Math.max(0, Math.min(total, n));
    if (n > shown) for (var i = shown; i < n; i++) chars[i].classList.add("on");
    else for (var j = n; j < shown; j++) chars[j].classList.remove("on");
    shown = n;
  }
  var prog = { n: 0 };
  gsap.to(prog, { n: total, ease: "none",
    // começa quando o 1º parágrafo entra na tela e termina antes de o carrossel de fotos aparecer
    scrollTrigger: { trigger: paras[0], start: "top 96%", endTrigger: "#galeria", end: "top 99%", scrub: true },
    onUpdate: function () { render(Math.round(prog.n)); } });
})();
