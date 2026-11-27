/*
  LET AZEVEDO — Raw Urban Background System
  Uma única composição editorial fixa atrás do conteúdo, feita com elementos gráficos da marca:
  preto profundo · papel · granulação · retícula · pinceladas · setas do painel de LED · logo oficial (pontual).
  A rolagem muda a composição: cada seção declara data-atmo; o fundo recebe data-bg e as camadas
  trocam posição/escala/visibilidade por CSS (transições), com parallax leve entre camadas.
  Sem canvas/WebGL: só transform/opacity. Sem partículas, orbes ou grids.
  Celular: menos camadas (definido no CSS). Reduced motion: composição estática.
*/
(function () {
  "use strict";
  var root = document.documentElement;
  var atmo = document.querySelector(".atmo");
  if (!atmo) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var sections = Array.prototype.slice.call(document.querySelectorAll("#inicio, [data-atmo]"));
  var current = "";

  function update() {
    // seção dominante = a que cruza a linha de 45% da tela
    var line = innerHeight * .45, id = "hero", sp = .5;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      if (r.top <= line && r.bottom > line) {
        id = sections[i].getAttribute("data-atmo") || "hero";
        sp = (line - r.top) / Math.max(1, r.height);              // 0–1 dentro da seção
        break;
      }
    }
    if (id !== current) { current = id; atmo.setAttribute("data-bg", id); }
    if (!reduce.matches && !root.classList.contains("motion-paused")) {
      // parallax limitado: um único número (posição dentro da seção); cada camada aplica o seu fator no CSS
      atmo.style.setProperty("--sp", sp.toFixed(3));
    }
  }
  var tick = false;
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; update(); }); } }, { passive: true });
  addEventListener("resize", update);
  update();
})();
