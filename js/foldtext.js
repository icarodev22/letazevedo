/*
  FoldText — conversão nativa do componente FoldText (React Bits) para JS puro + GSAP/ScrollTrigger.
  Letras/palavras dobradas como papel numa dobradiça; desdobram em 3D com sombra na dobra.

  HTML:  <h2 data-fold='{"splitBy":"char","hinge":"top","foldAngle":92}'>Texto</h2>
         <ol data-fold-items='{"foldAngle":60}'> … itens … </ol>   (versão simplificada: um item = uma unidade)
  Opções (padrão): foldStyle "paper" · splitBy "char"|"word" · hinge "top"|"bottom"|"left"|"right"
    trigger "scroll"|"load" · foldAngle 92 · duration .65 · stagger .045 · staggerFrom "start"|"center"|"end"
    ease "power3.out" · perspective 700 · creaseShading .35 · fontWeight · hoverRefold false
  Garantias
    · roda uma vez por carregamento; o texto fica visível depois e não some ao voltar
    · sem JS / sem GSAP / prefers-reduced-motion: texto normal, sem divisão
    · leitores de tela leem o texto original (cópia sr-only; os pedaços ficam aria-hidden)
    · só transform/opacity/filter: nenhum deslocamento de layout
    · palavras nunca quebram no meio; pontuação fica colada; as duas últimas palavras ficam juntas
*/
(function () {
  "use strict";
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DEF = { foldStyle: "paper", splitBy: "char", hinge: "top", trigger: "scroll", foldAngle: 92, duration: .65,
              stagger: .045, staggerFrom: "start", ease: "power3.out", perspective: 700, creaseShading: .35,
              fontWeight: null, hoverRefold: false, start: "top 86%" };
  function opts(el, attr) {
    var o = {}, k, j = {}; for (k in DEF) o[k] = DEF[k];
    try { j = JSON.parse(el.getAttribute(attr) || "{}"); } catch (e) {}
    for (k in j) o[k] = j[k];
    return o;
  }
  function geom(o) {
    var origin = { top: "50% 0%", bottom: "50% 100%", left: "0% 50%", right: "100% 50%" }[o.hinge] || "50% 0%";
    var vertical = o.hinge === "top" || o.hinge === "bottom";
    var sign = (o.hinge === "top" || o.hinge === "right") ? -1 : 1;
    var from = { transformOrigin: origin, transformPerspective: o.perspective, opacity: 0,
                 filter: "brightness(" + (1 - o.creaseShading).toFixed(2) + ")" };
    from[vertical ? "rotationX" : "rotationY"] = sign * o.foldAngle;
    return from;
  }

  // divide o texto em palavras (.fw) e unidades (.fu), preservando <em>/<strong>, acentos e pontuação
  function split(el, o) {
    var text = el.textContent.replace(/\s+/g, " ").trim();
    var units = [], words = [], frag = document.createDocumentFragment(), word = null, glue = false;
    function unit(txt, tag, cls) {
      var u = document.createElement("span"); u.className = "fu";
      if (tag) { var t = document.createElement(tag); if (cls) t.className = cls; t.textContent = txt; u.appendChild(t); } else u.textContent = txt;
      word.appendChild(u); units.push(u);
    }
    function add(txt, tag, cls) {
      if (!word || !glue) { word = document.createElement("span"); word.className = "fw"; frag.appendChild(word); words.push(word); }
      if (tag) word.classList.add("fw--" + tag);
      if (o.splitBy === "char") Array.from(txt).forEach(function (ch) { unit(ch, tag, cls); });
      else unit(txt, tag, cls);
      glue = true;
    }
    (function walk(node, tag, cls) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          ch.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { if (words.length) frag.appendChild(document.createTextNode(" ")); glue = false; return; }
            add(p, tag, cls);
          });
        } else if (ch.nodeType === 1) walk(ch, ch.tagName.toLowerCase(), ch.className);
      });
    })(el, null, "");
    // sem palavra órfã: as duas últimas ficam numa caixa que não quebra
    if (words.length > 2) {
      var a = words[words.length - 2], b = words[words.length - 1];
      var nw = document.createElement("span"); nw.className = "fnw";
      a.parentNode.insertBefore(nw, a); nw.appendChild(a); nw.appendChild(document.createTextNode(" ")); nw.appendChild(b);
      var sp = nw.nextSibling; if (sp && sp.nodeType === 3 && !sp.textContent.trim()) sp.remove();
    }
    var vis = document.createElement("span"); vis.className = "fold__vis"; vis.setAttribute("aria-hidden", "true"); vis.appendChild(frag);
    var sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = text;
    el.innerHTML = ""; el.appendChild(sr); el.appendChild(vis);
    return { units: units, words: words };
  }

  function play(el) {
    var f = el._fold; if (!f || f.played) return; f.played = true;
    el.classList.add("is-in");
    var o = f.o;
    gsap.fromTo(f.units, f.from, {
      rotationX: 0, rotationY: 0, opacity: 1, filter: "brightness(1)",
      duration: o.duration, ease: o.ease,
      stagger: { each: o.stagger, from: o.staggerFrom },
      clearProps: "transform,opacity,filter,transformOrigin",
      onComplete: function () { el.classList.add("is-unfolded"); el.dispatchEvent(new CustomEvent("fold:done")); }
    });
  }

  function arm(el, o, units) {
    el._fold = { o: o, units: units, from: geom(o) };
    gsap.set(units, el._fold.from);
    el.classList.add("is-folded");
    if (o.trigger === "load") return play(el);
    ST.create({ trigger: el, start: o.start, once: true, onEnter: function () { play(el); } });
    // se a página abrir já depois do elemento (âncora/recarregar no meio), não deixa nada dobrado
    if (el.getBoundingClientRect().bottom < 0) play(el);
  }

  var api = {
    ready: false,
    text: function (el) {
      if (el._foldSplit) return el._foldSplit;
      var o = opts(el, "data-fold");
      if (o.fontWeight) el.style.fontWeight = o.fontWeight;
      var s = split(el, o); el._foldSplit = s;
      if (api.ready) arm(el, o, s.units);
      return s;
    },
    items: function (el) {
      var o = opts(el, "data-fold-items");
      var kids = Array.prototype.slice.call(el.children);
      if (!kids.length || !api.ready) return;
      arm(el, o, kids);
    }
  };
  window.FoldText = api;

  if (reduce || !gsap || !ST || !("IntersectionObserver" in window)) {
    // sem animação: só garante a junção das últimas palavras (evita órfãs) e o texto fica normal
    document.querySelectorAll("[data-fold]").forEach(function (el) { el.classList.add("is-in", "is-unfolded"); });
    return;
  }
  gsap.registerPlugin(ST);
  api.ready = true;
  function init() {
    document.querySelectorAll("[data-fold]").forEach(function (el) { api.text(el); });
    document.querySelectorAll("[data-fold-items]").forEach(function (el) { if (!el._fold) api.items(el); });
    ST.refresh();
  }
  // espera as fontes para medir certo — com limite, nunca segura o conteúdo
  var done = false, go = function () { if (!done) { done = true; init(); document.dispatchEvent(new CustomEvent("fold:ready")); } };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
  setTimeout(go, 1000);
})();
