/*
  LET AZEVEDO — HERO cinematográfico
  · Abertura "Festival Signature Reveal" (≈1,6 s, GSAP Timeline): logo revelada no sentido dos traços →
    fotografia abre numa faixa horizontal → ocupa a tela enquanto a logo vai para a posição final →
    header e botão aparecem. Roda ao abrir/recarregar; não bloqueia a rolagem; se falhar, o hero aparece normal.
  · Saída por rolagem (ScrollTrigger scrub, sem pin): a foto cresce de leve, a logo sobe em outra velocidade
    e uma máscara cinematográfica fecha a foto enquanto "Quem sou eu" sobe sobre a parte de baixo.
  · Desktop: a logo acompanha o cursor de forma quase imperceptível; a foto não recebe zoom nem filtros.
*/
(function () {
  "use strict";
  var root = document.documentElement;
  var hero = document.getElementById("inicio");
  if (!hero) return;
  var media = document.getElementById("hero-media"), photo = document.getElementById("hero-photo");
  var img = document.getElementById("hero-img"), brand = document.getElementById("hero-brand");
  var brandImg = brand && brand.querySelector("img"), ui = document.getElementById("hero-ui");
  var nav = document.getElementById("nav");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var gsap = window.gsap, ST = window.ScrollTrigger;

  function finish() { root.classList.remove("intro"); root.classList.add("is-ready"); document.dispatchEvent(new CustomEvent("let:intro-done")); }

  /* ---------- abertura ---------- */
  function intro() {
    window.__introStarted = true;
    if (!gsap || !root.classList.contains("intro")) return finish();
    var r = brand.getBoundingClientRect();
    var dy = innerHeight / 2 - (r.top + r.height / 2);          // começa centrada e desliza até a posição final
    var tl = gsap.timeline({ defaults: { ease: "power3.inOut" }, onComplete: function () {
      gsap.set([media, brand, nav, ui], { clearProps: "all" }); finish();
    } });
    tl.set(media, { clipPath: "inset(50% 0% 50% 0%)" })
      .set(brand, { y: dy, scale: 1.06, "--m": "100%" })
      .set([nav, ui], { opacity: 0, y: -8 })
      .to(brand, { "--m": "0%", duration: .55, ease: "power2.out" }, 0)                   // 0,0–0,55 máscara no sentido dos traços
      .to(media, { clipPath: "inset(40% 0% 40% 0%)", duration: .4, ease: "power2.out" }, .3) // 0,3–0,7 abertura horizontal
      .to(media, { clipPath: "inset(0% 0% 0% 0%)", duration: .5 }, .7)                      // 0,7–1,2 foto ocupa a tela
      .to(brand, { y: 0, scale: 1, duration: .5 }, .7)                                       //          logo vai para o lugar
      .to([nav, ui], { opacity: 1, y: 0, duration: .4, ease: "power2.out", stagger: .06 }, 1.2); // 1,2–1,6 header e botão
  }
  // não depende do resto do site: espera só a foto (no máximo 900 ms)
  function whenPhoto(cb) {
    var done = false, go = function () { if (!done) { done = true; cb(); } };
    if (img && img.complete && img.naturalWidth) return go();
    if (img && img.decode) img.decode().then(go, go);
    setTimeout(go, 900);
  }
  if (root.classList.contains("intro")) whenPhoto(intro); else finish();

  /* ---------- saída cinematográfica por rolagem ---------- */
  if (gsap && ST && !reduce.matches) {
    gsap.registerPlugin(ST);
    var exit = function () {
      // a foto se dissolve no preto da próxima seção (sem zoom: nitidez preservada); logo e botões sobem em outra velocidade
      gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: .5 } })
        .fromTo(media, { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: 12, ease: "none" }, 0)
        .fromTo(brand, { yPercent: 0, opacity: 1 }, { yPercent: -120, opacity: 0, ease: "none", duration: .7 }, 0)
        .fromTo(ui, { y: 0, opacity: 1 }, { y: -40, opacity: 0, ease: "none", duration: .3 }, 0)
        .to({}, { duration: .3 }, .7);
    };
    if (root.classList.contains("intro")) document.addEventListener("let:intro-done", exit, { once: true }); else exit();
  }

  /* ---------- header transparente sobre a foto ---------- */
  function onHero() { if (nav) nav.classList.toggle("on-hero", hero.getBoundingClientRect().bottom > (nav.offsetHeight || 64) + 10); }
  addEventListener("scroll", onHero, { passive: true }); addEventListener("resize", onHero); onHero();

  /* ---------- microinteração (desktop): só a logo se move, quase imperceptível — a foto fica parada e nítida ---------- */
  if (fine.matches && !reduce.matches && brandImg) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    var loop = function () {
      cx += (tx - cx) * .06; cy += (ty - cy) * .06;
      brandImg.style.transform = "translate3d(" + (cx * -10).toFixed(2) + "px," + (cy * -6).toFixed(2) + "px,0)";
      raf = Math.abs(tx - cx) > .0008 || Math.abs(ty - cy) > .0008 ? requestAnimationFrame(loop) : 0;
    };
    hero.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || root.classList.contains("motion-paused")) return;
      tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener("pointerleave", function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
  }
})();
