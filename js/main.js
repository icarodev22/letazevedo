/* LET AZEVEDO — interações do site (JS nativo + GSAP/ScrollTrigger locais) */
(function () {
  "use strict";
  var D = window.LET || {};
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var IO = "IntersectionObserver" in window;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var anim = !!(gsap && ST && IO && !reduce.matches);
  if (anim) gsap.registerPlugin(ST);
  var paused = function () { return root.classList.contains("motion-paused"); };

  /* ---------- links oficiais ---------- */
  var C = D.contato || {}, wa = C.whatsapp || "#";
  ["contact-wa", "footer-wa", "wa-float", "booking-direct", "contact-book"].forEach(function (id) { var a = document.getElementById(id); if (a) a.href = wa; });
  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();

  /* ---------- controle de movimento ---------- */
  var mt = $("#motion-toggle");
  function setMotion(p) {
    root.classList.toggle("motion-paused", p);
    if (mt) {
      mt.setAttribute("aria-pressed", String(p));
      mt.setAttribute("aria-label", p ? "Retomar movimentos" : "Pausar movimentos");
      mt.title = mt.getAttribute("aria-label");
      mt.querySelector("use").setAttribute("href", p ? "#i-motion-on" : "#i-motion");
    }
    try { localStorage.setItem("let-motion", p ? "off" : "on"); } catch (e) {}
    document.dispatchEvent(new CustomEvent("let:motion", { detail: { paused: p } }));
  }
  if (mt) mt.addEventListener("click", function () { setMotion(!paused()); });
  try { if (localStorage.getItem("let-motion") === "off") setTimeout(function () { setMotion(true); }, 0); } catch (e) {}

  /* ---------- MENU ---------- */
  var nav = $("#nav"), toggle = $("#nav-toggle"), menu = $("#menu");
  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    menu.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    document.dispatchEvent(new CustomEvent("let:menu", { detail: { open: open } }));
  }
  toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); toggle.focus(); } });
  window.matchMedia("(min-width: 1024px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var links = $$("[data-nav]"), indicator = $("#nav-indicator");
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute("data-nav")); });
  var lastY = window.scrollY, activeId = "";
  function onScroll() {
    var yy = window.scrollY;
    nav.classList.toggle("is-scrolled", yy > 20);
    if (!document.body.classList.contains("menu-open")) nav.classList.toggle("is-hidden", yy > lastY && yy > window.innerHeight * .9);
    lastY = yy;
    var probe = window.innerHeight * .4, cur = "inicio";
    secs.forEach(function (s) { if (s && s.getBoundingClientRect().top <= probe) cur = s.id; });
    if (cur !== activeId) {
      activeId = cur;
      links.forEach(function (a) {
        var on = a.getAttribute("data-nav") === cur;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        if (on && indicator && window.innerWidth >= 1024) {
          // offset* = pixels de layout (corretos também com CSS zoom em telas grandes)
          indicator.style.width = (a.offsetWidth - 28) + "px";
          indicator.style.transform = "translateX(" + (a.offsetLeft + 14) + "px)";
          indicator.style.opacity = "1";
        }
      });
    }
    updateFloat();
  }
  var ticking = false;
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  window.addEventListener("resize", function () { activeId = ""; onScroll(); });

  /* ---------- pré-decodifica imagens antes de aparecerem ---------- */
  if (IO) {
    var pre = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (!e.isIntersecting) return; pre.unobserve(e.target); $$("img", e.target).forEach(function (i) { i.loading = "eager"; if (i.decode) i.decode().catch(function () {}); }); });
    }, { rootMargin: "900px 0px" });
    $$("section").forEach(function (s) { pre.observe(s); });
  }
  function onceVisible(el, cb, opt) {
    if (!el) return;
    if (!IO || reduce.matches) return cb();
    var o = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { o.disconnect(); cb(); } }, opt || { rootMargin: "0px 0px -10% 0px", threshold: .15 });
    o.observe(el);
  }

  /* ---------- BIOGRAFIA: iluminação progressiva das palavras ligada à rolagem ----------
     Depois que o FoldText desdobra (revelação inicial), cada palavra passa de 52% para 94% de
     brilho conforme a rolagem. Os dois efeitos não se sobrepõem: a dobra anima .fu, a luz anima .fw. */
  function highlight(el) {
    var s = el._foldSplit; if (!s || !s.words.length) return;
    gsap.set(s.words, { "--lit": 0 });
    el.addEventListener("fold:done", function () {
      gsap.to(s.words, {
        "--lit": 1, ease: "none", stagger: .12,
        scrollTrigger: { trigger: el, start: "top 78%", end: "bottom 42%", scrub: .6 }
      });
    }, { once: true });
  }
  if (anim) document.addEventListener("fold:ready", function () { $$("[data-highlight]").forEach(highlight); });

  /* ---------- carrossel espacial genérico (galeria e músicas) ----------
     rolagem nativa + scroll-snap (toque natural, sem prender a página); arraste com inércia no desktop;
     profundidade pela distância ao centro (--o assinado, --d absoluto); teclado; item central marcado. */
  function spatial(vp, items, opt) {
    opt = opt || {};
    var curIdx = -1;
    function depth() {
      var c = vp.getBoundingClientRect(), mid = c.left + c.width / 2, best = 0, bd = 1e9;
      items.forEach(function (li, i) {
        var r = li.getBoundingClientRect(); var off = (r.left + r.width / 2 - mid) / (r.width * 1.15);
        off = Math.max(-1.6, Math.min(1.6, off));
        li.style.setProperty("--o", off.toFixed(3));
        li.style.setProperty("--d", Math.min(1, Math.abs(off)).toFixed(3));
        if (Math.abs(off) < bd) { bd = Math.abs(off); best = i; }
      });
      if (best !== curIdx) {
        curIdx = best;
        items.forEach(function (li, i) { li.classList.toggle("is-center", i === best); });
        if (opt.onCenter) opt.onCenter(best);
      }
    }
    var raf = 0; vp.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; depth(); }); }, { passive: true });
    window.addEventListener("resize", depth);
    function nearest() {
      var mid = vp.scrollLeft + vp.clientWidth / 2, best = 0, bd = 1e9;
      items.forEach(function (li, i) { var d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    function goTo(i, smooth) {
      var li = items[Math.max(0, Math.min(items.length - 1, i))]; if (!li) return;
      vp.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - vp.clientWidth / 2, behavior: smooth && !reduce.matches ? "smooth" : "auto" });
    }
    vp.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault(); goTo(nearest() + (e.key === "ArrowRight" ? 1 : -1), true);
    });
    var dragging = false, moved = 0, sx0 = 0, sl0 = 0, vx = 0, lx = 0, lt = 0;
    vp.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true; moved = 0; sx0 = lx = e.clientX; sl0 = vp.scrollLeft; vx = 0; lt = performance.now();
    });
    vp.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      moved = Math.max(moved, Math.abs(e.clientX - sx0));
      if (moved > 6 && !vp.classList.contains("is-dragging")) { vp.classList.add("is-dragging"); vp.setPointerCapture(e.pointerId); }
      var now = performance.now(); vx = vx * .7 + ((e.clientX - lx) / Math.max(1, now - lt)) * .3; lx = e.clientX; lt = now;
      if (moved > 6) vp.scrollLeft = sl0 - (e.clientX - sx0);
    });
    function endDrag() {
      if (!dragging) return; dragging = false;
      var wasDrag = vp.classList.contains("is-dragging"); vp.classList.remove("is-dragging");
      if (!wasDrag) return;
      var v = -vx * 16;
      (function glide() {
        if (Math.abs(v) < .5 || reduce.matches) { goTo(nearest(), true); return; }
        vp.scrollLeft += v; v *= .92; requestAnimationFrame(glide);
      })();
    }
    vp.addEventListener("pointerup", endDrag);
    vp.addEventListener("pointercancel", endDrag);
    vp.addEventListener("lostpointercapture", function (e) { if (e.target === vp) endDrag(); });
    vp.addEventListener("dragstart", function (e) { e.preventDefault(); });
    // um arraste não vira clique no link da capa
    vp.addEventListener("click", function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
    return { depth: depth, goTo: goTo, nearest: nearest };
  }

  /* ---------- GALERIA — Infinite Coverflow ----------
     Movimento próprio, contínuo e independente da rolagem; sem botões, pontos ou barras.
     Cada foto aparece uma vez: as posições "dão a volta" fora da tela (N × passo > largura visível),
     então nunca há lado vazio nem salto. Arraste com mouse/toque + inércia; ao soltar, a velocidade
     volta suavemente ao ritmo automático. Pausa: fora da tela, aba oculta, botão global de movimento,
     foco (teclado) e preferência por movimento reduzido. Espaço pausa/retoma; setas avançam. */
  var gv = $("#gallery"), gt = $("#gallery-track");
  var heroSrc = {}; if (D.hero && D.hero.src) heroSrc[D.hero.src] = 1;   // a foto do hero nunca entra na galeria
  if (gv && gt) {
    var seenG = {}, photos = [];
    (D.gallery || []).forEach(function (g) {
      if (!g || !g.src || seenG[g.src] || heroSrc[g.src]) return;
      seenG[g.src] = 1; photos.push(g);
    });
    photos.forEach(function (g, i) {
      var li = document.createElement("li"); li.className = "gallery__item";
      var fig = document.createElement("figure"); fig.className = "gallery__frame";
      if (g.focus) fig.style.setProperty("--focus", g.focus);
      var img = document.createElement("img");
      img.src = g.src + "-640.webp"; img.srcset = g.src + "-640.webp 640w, " + g.src + "-1200.webp " + (g.w || 1200) + "w";
      img.sizes = "(min-width: 1024px) 270px, 60vw"; img.width = g.w; img.height = g.h; img.alt = g.alt;
      img.decoding = "async"; img.draggable = false;
      // prioridade: central e vizinhas primeiro
      var near = i < 3 || i > photos.length - 3;
      img.loading = near ? "eager" : "lazy"; if (i === 0) img.fetchPriority = "high";
      fig.appendChild(img); li.appendChild(fig); gt.appendChild(li);
    });
    var gItems = $$(".gallery__item", gt), N = gItems.length;
    gv.setAttribute("aria-label", "Fotografias da Let Azevedo em movimento contínuo. Com o foco aqui o movimento pausa; espaço pausa ou retoma, setas avançam.");
    var itemW = 0, step = 0, total = 0, desk = window.matchMedia("(min-width: 1024px)");
    function measure() {
      itemW = gItems[0] ? gItems[0].offsetWidth : 0;
      // passo curto o bastante para que, em qualquer fase do movimento, haja foto dos dois lados da central
      var half = gv.clientWidth / 2;
      step = Math.min(itemW * (desk.matches ? .9 : .8), (half + itemW * .4) / 1.5);
      total = N * step;
    }
    var offset = 0, vel = 0, auto = 0, focusPause = false, keyPause = false, visibleG = false, dragging = false, last = 0, rafG = 0;
    function autoSpeed() { return (desk.matches ? 26 : 20); }          // px/s — suave e constante
    function stopped() { return reduce.matches || paused() || focusPause || keyPause || document.hidden; }
    function place() {
      if (!total) return;
      for (var i = 0; i < N; i++) {
        var x = i * step - offset;
        x = ((x % total) + total) % total; if (x > total / 2) x -= total;      // volta infinita
        var d = x / step, ad = Math.min(Math.abs(d), 2.5);
        var sc = 1 - Math.min(ad, 1) * .16 - Math.max(0, ad - 1) * .05;
        var ry = Math.max(-1, Math.min(1, d)) * (desk.matches ? -14 : -8);
        var el = gItems[i];
        el.style.transform = "translate3d(" + x.toFixed(1) + "px,0," + (-ad * 60).toFixed(1) + "px) rotateY(" + ry.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
        el.style.opacity = (1 - Math.min(ad, 2.5) * .18).toFixed(3);
        el.style.zIndex = String(100 - Math.round(ad * 10));
      }
    }
    function tick(now) {
      rafG = 0;
      var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (!dragging) {
        var target = stopped() ? 0 : autoSpeed();
        vel += (target - vel) * Math.min(1, dt * (target ? 1.6 : 4));      // inércia → volta ao ritmo automático (pausa freia rápido)
        if (!target && Math.abs(vel) < 1.5) vel = 0;
        offset += vel * dt;
      }
      place();
      if (visibleG && (dragging || Math.abs(vel) > .5 || !stopped())) rafG = requestAnimationFrame(tick);
      else last = 0;
    }
    function run() { if (!rafG && visibleG) rafG = requestAnimationFrame(tick); }
    measure(); place();
    window.addEventListener("resize", function () { var k = step ? offset / step : 0; measure(); offset = k * step; place(); });
    if (IO) new IntersectionObserver(function (en) { visibleG = en[0].isIntersecting; run(); }, { rootMargin: "100px 0px" }).observe(gv);
    else { visibleG = true; run(); }
    document.addEventListener("visibilitychange", run);
    document.addEventListener("let:motion", run);
    // arraste (mouse e toque); vertical continua nativo (touch-action: pan-y)
    var sx = 0, sOff = 0, lx = 0, lt = 0, dv = 0, pid = null, moved = false;
    gv.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pid = e.pointerId; sx = lx = e.clientX; sOff = offset; lt = performance.now(); dv = 0; moved = false;
    });
    gv.addEventListener("pointermove", function (e) {
      if (e.pointerId !== pid) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; dragging = true; gv.classList.add("is-dragging"); try { gv.setPointerCapture(pid); } catch (err) {} run(); }
      if (!moved) return;
      var now = performance.now(), dtm = Math.max(1, now - lt);
      dv = dv * .6 + (-(e.clientX - lx) / dtm * 1000) * .4; lx = e.clientX; lt = now;
      offset = sOff - dx;
    });
    function release(e, cancel) {
      if (pid === null || (e && e.pointerId !== pid)) return;
      pid = null;
      if (moved) { vel = cancel ? 0 : Math.max(-2600, Math.min(2600, dv)); }
      dragging = false; gv.classList.remove("is-dragging"); run();
    }
    gv.addEventListener("pointerup", function (e) { release(e, false); });
    gv.addEventListener("pointercancel", function (e) { release(e, true); });
    gv.addEventListener("lostpointercapture", function (e) { if (e.target === gv) release(e, false); });
    gv.addEventListener("dragstart", function (e) { e.preventDefault(); });
    gv.addEventListener("click", function (e) { e.preventDefault(); }, true);      // fotos não abrem nem ampliam
    // teclado e foco: pausa sem controles visuais
    gv.addEventListener("focus", function () { focusPause = true; run(); });
    gv.addEventListener("blur", function () { focusPause = false; run(); });
    gv.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Spacebar") { e.preventDefault(); keyPause = !keyPause; run(); }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); vel = (e.key === "ArrowRight" ? 1 : -1) * step * 2.2; run(); }
    });
    desk.addEventListener("change", function () { measure(); place(); });

    // Signature Brush Reveal na chegada (só máscara; o movimento horizontal segue independente)
    if (anim) {
      var frames = $$(".gallery__frame", gt);
      frames.forEach(function (f) { f.classList.add("is-brushing"); });
      onceVisible(gv, function () {
        // ordem da revelação: do centro para as laterais
        var order = frames.map(function (f, i) { var r = gItems[i].getBoundingClientRect(); return { f: f, d: Math.abs(r.left + r.width / 2 - innerWidth / 2) }; })
          .sort(function (a, b) { return a.d - b.d; });
        order.forEach(function (o, k) {
          var f = o.f, img = $("img", f);
          var go2 = function () {
            gsap.timeline({ delay: Math.min(k, 4) * .12, onComplete: function () { f.classList.remove("is-brushing"); ["--b1", "--b2", "--b3"].forEach(function (p) { f.style.removeProperty(p); }); } })
              .to(f, { "--b1": 1, duration: .85, ease: "power2.inOut" }, 0)
              .to(f, { "--b2": 1, duration: .85, ease: "power2.inOut" }, .16)
              .to(f, { "--b3": 1, duration: .85, ease: "power2.inOut" }, .32);
          };
          var st = false, g2 = function () { if (!st) { st = true; go2(); } };
          img.loading = "eager"; (img.decode ? img.decode() : Promise.resolve()).then(g2, g2); setTimeout(g2, 700);
        });
      }, { threshold: .25 });
      setTimeout(function () { frames.forEach(function (f) { if (gv.getBoundingClientRect().bottom < 0) f.classList.remove("is-brushing"); }); }, 1500);
    }
  }

  /* ---------- ASSINATURA (logo oficial + setas do painel) + velocidade da rolagem ---------- */
  var sig = $("#signature-track"), sigEl = $(".signature");
  if (sig) {
    var unit = '<span class="signature__item"><img src="images/brand/logo-let-azevedo-branca.webp" alt="" width="2400" height="834" loading="lazy"><span class="signature__chev">&gt;&gt;&gt;</span><span class="signature__chev">&lt;&lt;&lt;</span></span>';
    var html = ""; for (var k = 0; k < 8; k++) html += unit;
    sig.innerHTML = html;
  }
  if (anim && sigEl) {
    // a faixa acelera com a velocidade da rolagem (getVelocity) e volta suavemente ao ritmo normal ao parar
    var sigAnim = function () { return sig.getAnimations ? sig.getAnimations()[0] : null; };
    var rate = { v: 1 };
    var setRate = function (v) {
      gsap.to(rate, { v: v, duration: v > rate.v ? .25 : 1.1, ease: "power2.out", overwrite: true, onUpdate: function () { var a = sigAnim(); if (a) a.playbackRate = rate.v; } });
    };
    gsap.matchMedia().add({ small: "(max-width: 767px)", large: "(min-width: 768px)" }, function (ctx) {
      var max = ctx.conditions.small ? 4 : 6;
      ST.create({ trigger: sigEl, start: "top bottom", end: "bottom top", onUpdate: function (st) {
        if (paused()) return;
        setRate(1 + Math.min(max, Math.abs(st.getVelocity()) / 400));
      } });
      return function () { setRate(1); };
    });
    ST.addEventListener("scrollEnd", function () { setRate(1); });
  }

  /* ---------- STAGE TAKEOVER: o banner de palco abre de margens arredondadas até a largura total (scrub) ---------- */
  var gateFrame = $(".gate__frame");
  if (anim && gateFrame) {
    gsap.matchMedia().add({ small: "(max-width: 767px)", large: "(min-width: 768px)" }, function (ctx) {
      var m = ctx.conditions.small ? 16 : 48, r = ctx.conditions.small ? 20 : 32;
      gsap.timeline({ scrollTrigger: { trigger: gateFrame, start: "top 95%", end: "top 15%", scrub: .5 } })
        .fromTo(gateFrame, { clipPath: "inset(0px " + m + "px 0px " + m + "px round " + r + "px)" }, { clipPath: "inset(0px 0px 0px 0px round 0px)", ease: "none" }, 0)
        .fromTo($("img", gateFrame), { scale: 1.14, filter: "brightness(.55)" }, { scale: 1, filter: "brightness(1)", ease: "none" }, 0);
    });
  }

  /* ---------- SHOWS ---------- */
  var ev = $("#events");
  // nomes dos eventos com VariableProximity discreto (peso 500 → 680 perto do cursor; só desktop)
  var VP_EVT = JSON.stringify({ from: "wght 500", to: "wght 680", radius: 120, falloff: "gaussian", smoothing: .2 });
  if (ev) ev.innerHTML = (D.eventos || []).map(function (e) {
    return "<li><strong data-vp='" + VP_EVT + "'>" + e[0] + "</strong><span>" + e[1] + "</span></li>";
  }).join("");

  function marquee(el, list) {
    if (!el || !list || !list.length) return;
    var group = '<div class="marquee__group" aria-hidden="GROUP_HIDDEN">' + list.map(function (n) { return '<span class="marquee__item">' + n + '</span><span class="marquee__sep">/</span>'; }).join("") + "</div>";
    el.innerHTML = '<div class="marquee__track">' + group.replace("GROUP_HIDDEN", "false") + group.replace("GROUP_HIDDEN", "true") + "</div>";
    el.setAttribute("aria-label", list.join(", "));
  }
  marquee($("#marquee-artistas"), D.palcoCom);
  marquee($("#marquee-cidades"), D.cidades);

  var shows = $("#shows");
  if (shows && IO) new IntersectionObserver(function (en) { shows.classList.toggle("is-lit", en[0].isIntersecting); }, { threshold: .15 }).observe(shows);
  var stage = $(".shows__stage");
  onceVisible(stage, function () { stage.classList.add("is-in"); });

  var player = $("#player"), vid = $("#player-video"), sel = $("#player-select");
  var bPlay = $("#player-play"), bSound = $("#player-sound"), bFull = $("#player-full");
  var videos = D.videos || [], vIdx = 0, userPaused = false, playerVisible = false;
  function icon(btn, id) { btn.querySelector("use").setAttribute("href", id); }
  function syncButtons() {
    var playing = !vid.paused && !vid.ended;
    icon(bPlay, playing ? "#i-pause" : "#i-play");
    bPlay.setAttribute("aria-label", playing ? "Pausar vídeo" : "Reproduzir vídeo");
    icon(bSound, vid.muted ? "#i-mute" : "#i-sound");
    bSound.setAttribute("aria-label", vid.muted ? "Ativar som" : "Desativar som");
  }
  function load(i, autoplay) {
    vIdx = i; var v = videos[i]; if (!v) return;
    $$(".chip", sel).forEach(function (c, k) { c.setAttribute("aria-selected", String(k === i)); c.tabIndex = k === i ? 0 : -1; });
    player.classList.remove("is-switching"); void player.offsetWidth; player.classList.add("is-switching");
    vid.src = v.src; vid.preload = "metadata";
    vid.setAttribute("aria-label", "Vídeo oficial" + (v.evento ? " — " + v.evento : "") + " — " + v.local);
    if (autoplay) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
  }
  if (player && vid && videos.length) {
    sel.innerHTML = videos.map(function (v, i) {
      return '<button class="chip" type="button" role="tab" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + (v.evento || v.local) + (v.evento ? "<small>" + v.local + "</small>" : "") + "</button>";
    }).join("");
    var chips = $$(".chip", sel);
    chips.forEach(function (c, i) {
      c.addEventListener("click", function () { userPaused = false; load(i, true); });
      c.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var n = (i + (e.key === "ArrowRight" ? 1 : -1) + chips.length) % chips.length; chips[n].focus(); chips[n].click();
      });
    });
    vid.addEventListener("loadeddata", function () { player.classList.add("has-video"); });
    ["play", "pause", "volumechange", "ended"].forEach(function (e) { vid.addEventListener(e, syncButtons); });
    bPlay.addEventListener("click", function () {
      if (!vid.src) load(vIdx, false);
      if (vid.paused) { userPaused = false; var p = vid.play(); if (p && p.catch) p.catch(function () {}); } else { userPaused = true; vid.pause(); }
    });
    bSound.addEventListener("click", function () { vid.muted = !vid.muted; if (!vid.muted && vid.paused) vid.play(); });
    bFull.addEventListener("click", function () {
      if (vid.requestFullscreen) vid.requestFullscreen().catch(function () {});
      else if (vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
      vid.muted = false; if (vid.paused) vid.play();
    });
    if (IO) new IntersectionObserver(function (en) {
      playerVisible = en[0].isIntersecting;
      if (playerVisible) {
        if (!vid.src) load(vIdx, false);
        if (!userPaused && !reduce.matches && !paused()) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
      } else vid.pause();
    }, { threshold: .5 }).observe(player);
    document.addEventListener("visibilitychange", function () { if (document.hidden) vid.pause(); });
    document.addEventListener("let:motion", function (e) { if (e.detail.paused && vid.muted) vid.pause(); });
    syncButtons();
  }

  /* ---------- MÚSICAS — coverflow a partir de LET.lancamentos ---------- */
  var discs = $("#discs"), dvp = $("#discs-viewport"), dtr = $("#discs-track"), dots = $("#discs-dots");
  var pub = (D.lancamentos || []).filter(function (m) { return m && m.status === "publicado" && m.capa && m.spotify && m.nome; })
    .sort(function (a, b) { return (a.ordem || 99) - (b.ordem || 99); });
  var dest = pub.filter(function (m) { return m.destaque; })[0];
  var rel = pub.filter(function (m) { return m !== dest; });          // o destaque não se repete no carrossel

  /* último lançamento: seção em destaque + chip no hero, sempre a partir dos dados */
  var feature = $("#feature"), chip = $("#hero-release");
  if (dest) {
    [chip, $("#feature-cover"), $("#feature-listen")].forEach(function (a) { if (a) a.href = dest.spotify; });
    $$("#feature img, #hero-release img").forEach(function (i) { i.src = dest.capa; });
    var fc = $("#feature-cover img"); if (fc) fc.alt = "Capa oficial de " + dest.nome;
    var fca = $("#feature-cover"); if (fca) fca.setAttribute("aria-label", dest.nome + " no Spotify");
    var ct = $("#hero-release strong"); if (ct) ct.textContent = dest.nome;
  } else { if (feature) feature.remove(); if (chip) chip.remove(); }
  // Album Reveal: máscara cinematográfica na capa → escala final; título (FoldText) e botão em seguida
  if (anim && feature && dest) {
    var fCover = $("#feature-cover"), fBtn = $("#feature-listen"), fLabel = $(".feature__label");
    gsap.set(fCover, { clipPath: "inset(48% 0% 48% 0% round 18px)", scale: 1.12 });
    gsap.set([fBtn, fLabel], { opacity: 0, y: 12 });
    ST.create({ trigger: feature, start: "top 80%", once: true, onEnter: function () {
      gsap.timeline({ onComplete: function () { gsap.set([fCover, fBtn, fLabel], { clearProps: "all" }); } })
        .to(fLabel, { opacity: 1, y: 0, duration: .4, ease: "power2.out" }, 0)
        .to(fCover, { clipPath: "inset(0% 0% 0% 0% round 18px)", duration: .9, ease: "power3.inOut" }, .05)
        .to(fCover, { scale: 1, duration: 1.2, ease: "power3.out" }, .05)
        .to(fBtn, { opacity: 1, y: 0, duration: .45, ease: "power2.out" }, .75);
    } });
    setTimeout(function () { if (feature.getBoundingClientRect().bottom < 0) gsap.set([fCover, fBtn, fLabel], { clearProps: "all" }); }, 1500);
  }
  var VP_DISC = JSON.stringify({ from: "wght 500", to: "wght 700", radius: 120, falloff: "gaussian", smoothing: .2 });
  if (discs && dtr && rel.length) {
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    dtr.innerHTML = rel.map(function (m, i) {
      return '<li class="disc" aria-label="' + (i + 1) + ' de ' + rel.length + '">' +
        '<a class="disc__cover" href="' + esc(m.spotify) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(m.nome) + ' no Spotify" tabindex="-1">' +
        '<img src="' + esc(m.capa) + '" alt="Capa oficial de ' + esc(m.nome) + '" width="600" height="600" loading="lazy" decoding="async" draggable="false"></a>' +
        '<div class="disc__meta"><h3 class="disc__name"><span data-vp=\'' + VP_DISC + '\'>' + esc(m.nome) + '</span></h3>' +
        '<a class="btn btn--ghost" href="' + esc(m.spotify) + '" target="_blank" rel="noopener noreferrer"><svg class="icon"><use href="#i-spotify"/></svg> Ouvir no Spotify</a></div></li>';
    }).join("");
    dots.innerHTML = rel.map(function () { return "<i></i>"; }).join("");
    var dItems = $$(".disc", dtr), dDots = $$("i", dots), prevB = $("#discs-prev"), nextB = $("#discs-next");
    var DS = spatial(dvp, dItems, { onCenter: function (i) {
      dDots.forEach(function (d, k) { d.classList.toggle("is-on", k === i); });
      if (!window.matchMedia("(min-width: 1024px)").matches) { if (prevB) prevB.disabled = i === 0; if (nextB) nextB.disabled = i === dItems.length - 1; }
    } });
    requestAnimationFrame(function () { dvp.scrollLeft = 0; DS.depth(); });
    var setCw = function () { var c = $(".disc__cover", dtr); if (c) discs.style.setProperty("--cw", c.offsetWidth + "px"); };
    setCw(); window.addEventListener("resize", setCw);
    var wide = window.matchMedia("(min-width: 1024px)");
    function step(dir) {
      if (!wide.matches) return DS.goTo(DS.nearest() + dir, true);
      var w = dItems[0].offsetWidth + parseFloat(getComputedStyle(dvp).columnGap || 0);
      dvp.scrollBy({ left: dir * w, behavior: reduce.matches ? "auto" : "smooth" });
    }
    function edges() {
      discs.classList.toggle("discs--fit", wide.matches && dvp.scrollWidth <= dvp.clientWidth + 4);
      if (!wide.matches) return;
      if (prevB) prevB.disabled = dvp.scrollLeft < 4;
      if (nextB) nextB.disabled = dvp.scrollLeft > dvp.scrollWidth - dvp.clientWidth - 4;
    }
    dvp.addEventListener("scroll", edges, { passive: true }); window.addEventListener("resize", edges);
    if (prevB) prevB.addEventListener("click", function () { step(-1); });
    if (nextB) nextB.addEventListener("click", function () { step(1); });
    setTimeout(edges, 50);
    // revelação única: capas em sequência com leve profundidade, depois nomes e botões
    if (anim) {
      discs.classList.add("is-armed");
      var covers = $$(".disc__cover", dtr), metas = $$(".disc__meta", dtr);
      ST.create({ trigger: discs, start: "top 85%", once: true, onEnter: function () {
        gsap.timeline({ onComplete: function () { discs.classList.remove("is-armed"); gsap.set(covers.concat(metas), { clearProps: "all" }); } })
          .fromTo(covers, { opacity: 0, y: 34, scale: .9, transformPerspective: 900, rotationX: 10 },
                          { opacity: 1, y: 0, scale: 1, rotationX: 0, duration: .8, ease: "power3.out", stagger: .09 })
          .fromTo(metas, { opacity: 0, y: 12 }, { opacity: function (i) { return dItems[i].classList.contains("is-center") || innerWidth >= 1024 ? 1 : .35; }, y: 0, duration: .5, ease: "power2.out", stagger: .06 }, "-=.45");
      } });
      setTimeout(function () { if (discs.getBoundingClientRect().bottom < 0) discs.classList.remove("is-armed"); }, 1500);
    }
  } else if (discs) discs.remove();

  /* ---------- SMART BOOKING ---------- */
  var dlg = $("#booking"), form = $("#booking-form"), errEl = $("#booking-error"), lastFocus = null, closing = 0;
  function openBooking(e) {
    if (!dlg || typeof dlg.showModal !== "function") return;           // sem suporte: segue o link do WhatsApp
    e.preventDefault();
    if (dlg.open) return;
    clearTimeout(closing);
    lastFocus = document.activeElement;
    if (menu.classList.contains("is-open")) setMenu(false);
    dlg.showModal(); document.body.classList.add("booking-open");
    requestAnimationFrame(function () { requestAnimationFrame(function () { dlg.classList.add("is-open"); }); });
    setTimeout(function () { if (form.nome) form.nome.focus({ preventScroll: true }); }, 80);
  }
  function closeBooking() {
    if (!dlg || !dlg.open) return;
    dlg.classList.remove("is-open");
    closing = setTimeout(function () { dlg.close(); document.body.classList.remove("booking-open"); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }, reduce.matches ? 0 : 460);
  }
  $$("[data-booking]").forEach(function (b) { b.addEventListener("click", openBooking); });
  if (dlg) {
    $("#booking-close").addEventListener("click", closeBooking);
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); closeBooking(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) closeBooking(); });
    $("#booking-direct").addEventListener("click", function () { setTimeout(closeBooking, 50); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements, nome = f.nome.value.trim();
      if (!nome) { f.nome.setAttribute("aria-invalid", "true"); errEl.hidden = false; f.nome.focus(); return; }
      f.nome.removeAttribute("aria-invalid"); errEl.hidden = true;
      var data = f.data.value ? f.data.value.split("-").reverse().join("/") : "";
      var lines = ["Olá! Gostaria de informações sobre a contratação da Let Azevedo para um evento.", "", "• Nome: " + nome];
      if (f.tipo.value.trim()) lines.push("• Tipo de evento: " + f.tipo.value.trim());
      if (data) lines.push("• Data: " + data);
      if (f.cidade.value.trim()) lines.push("• Cidade: " + f.cidade.value.trim());
      var url = "https://wa.me/5581995157381?text=" + encodeURIComponent(lines.join("\n"));
      var w = window.open(url, "_blank", "noopener");
      if (!w) location.href = url;                                      // navegadores internos que bloqueiam nova aba
      closeBooking();
    });
    form.nome.addEventListener("input", function () { if (form.nome.value.trim()) { form.nome.removeAttribute("aria-invalid"); errEl.hidden = true; } });
  }

  /* ---------- WhatsApp flutuante: depois do hero, some na área de contato ---------- */
  var fl = $("#wa-float"), contact = $("#contato");
  function updateFloat() {
    if (!fl) return;
    var past = window.scrollY > window.innerHeight * .8;
    var cr = contact ? contact.getBoundingClientRect() : null;
    var inContact = cr && cr.top < window.innerHeight * .8 && cr.bottom > 0;
    fl.classList.toggle("is-visible", past && !inContact);
  }

  /* ---------- botões magnéticos discretos (só desktop com mouse) ---------- */
  if (fine.matches && !reduce.matches) {
    $$(".magnetic").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .14).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * .22).toFixed(1) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- SCROLL TITLE REVEAL: máscara invisível + deslocamento vertical, acompanhando a rolagem ---------- */
  if (anim) {
    $$(".title-reveal").forEach(function (h) {
      gsap.fromTo($(".tr__in", h), { yPercent: 102 }, { yPercent: 0, ease: "none",
        scrollTrigger: { trigger: h, start: "top 96%", end: "top 66%", scrub: .5 } });
    });
    // eventos surgem em sequência conforme a descida (máscara vertical pequena + deslocamento)
    var evs = $$("#events li");
    if (evs.length) gsap.fromTo(evs, { clipPath: "inset(0% 0% 100% 0%)", y: 10, opacity: .2 },
      { clipPath: "inset(0% 0% 0% 0%)", y: 0, opacity: 1, ease: "none", stagger: .08,
        scrollTrigger: { trigger: "#events", start: "top 92%", end: "bottom 78%", scrub: .5 } });
    // contratação: depois do título, informações e botões (entrada convencional, uma vez)
    var card = $(".contact__card");
    if (card) { gsap.set(card.children, { opacity: 0, y: 14 });
      ST.create({ trigger: card, start: "top 92%", once: true, onEnter: function () { gsap.to(card.children, { opacity: 1, y: 0, duration: .5, ease: "power2.out", stagger: .08, clearProps: "all" }); } });
      setTimeout(function () { if (card.getBoundingClientRect().bottom < 0) gsap.set(card.children, { clearProps: "all" }); }, 1500); }
    // galeria: parallax vertical discreto e independente por fotografia (desktop); celular simplificado
    gsap.matchMedia().add("(min-width: 1024px)", function () {
      $$(".gallery__frame img").forEach(function (im, i) {
        gsap.fromTo(im, { yPercent: -2.5 - i % 3, scale: 1.08 }, { yPercent: 2.5 + i % 3, scale: 1.08, ease: "none",
          scrollTrigger: { trigger: "#galeria", start: "top bottom", end: "bottom top", scrub: .6 } });
      });
    });
    gsap.matchMedia().add("(max-width: 1023px)", function () {
      gsap.fromTo("#gallery-track", { y: 24 }, { y: 0, ease: "none", scrollTrigger: { trigger: "#galeria", start: "top bottom", end: "top 55%", scrub: .5 } });
    });
  }
  // detalhes do lançamento assumem a cor dominante da capa oficial (sem manchas: só rótulo e filete)
  var fImg = $("#feature-cover img");
  if (fImg && feature) {
    var tint = function () {
      try {
        var c = document.createElement("canvas"); c.width = c.height = 16; var x = c.getContext("2d"); x.drawImage(fImg, 0, 0, 16, 16);
        var px = x.getImageData(0, 0, 16, 16).data, best = null, bs = -1;
        for (var i = 0; i < px.length; i += 4) { var r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sc = (mx - mn) * mx; if (sc > bs) { bs = sc; best = [r, g, b]; } }
        if (best) feature.style.setProperty("--cover", "rgb(" + best.join(",") + ")");
      } catch (e) {}
    };
    if (fImg.complete && fImg.naturalWidth) tint(); else fImg.addEventListener("load", tint, { once: true });
  }

  /* ---------- ScrollTrigger: recalcula depois de imagens, fontes e mudanças de viewport ---------- */
  if (anim) {
    var rt = 0, refresh = function () { clearTimeout(rt); rt = setTimeout(function () { ST.refresh(); }, 150); };
    window.addEventListener("load", refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    $$("img").forEach(function (i) { if (!i.complete) i.addEventListener("load", refresh, { once: true }); });
  }

  document.addEventListener("error", function (e) { if (e.target.tagName === "IMG") e.target.style.visibility = "hidden"; }, true);
  onScroll();
})();
