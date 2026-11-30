/* =========================================================
   DANIELLA — interactions
   GSAP + ScrollTrigger + SplitText + Lenis
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);

  /* ---------- Small utilities (no dependencies) ---------- */
  const year = $(".js-year");
  if (year) year.textContent = new Date().getFullYear();

  const clock = $(".js-clock");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
    const tick = () => (clock.textContent = fmt.format(new Date()));
    tick();
    setInterval(tick, 15000);
  }

  // Rolling hover text
  $$("[data-hover-text]").forEach((el) => {
    const html = el.innerHTML;
    el.innerHTML = `<span class="roll">${html}</span><span class="roll" aria-hidden="true">${html}</span>`;
  });

  /* ---------- Price toggle ---------- */
  const toggle = $(".toggle");
  const setPrices = (mode) => {
    $$(".js-price").forEach((el) => {
      const to = +el.dataset[mode];
      if (!hasGsap || reduce) { el.textContent = to; return; }
      const obj = { v: +el.textContent };
      gsap.to(obj, {
        v: to, duration: 1.1, ease: "expo.out",
        onUpdate: () => (el.textContent = Math.round(obj.v)),
      });
      gsap.fromTo(el, { yPercent: 6, opacity: 0.4 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out" });
    });
  };
  const priceStatus = $(".js-price-status");
  if (toggle) {
    $$("button", toggle).forEach((btn) =>
      btn.addEventListener("click", () => {
        if (btn.getAttribute("aria-pressed") === "true") return;
        const mode = btn.dataset.mode;
        $$("button", toggle).forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        toggle.classList.toggle("is-presencial", mode === "presencial");
        setPrices(mode);
        if (priceStatus) {
          const [a, b] = $$(".plan__val").map((el) => el.dataset[mode]);
          priceStatus.textContent = `Valores ${mode === "online" ? "online" : "presenciais"}: consulta avulsa R$ ${a}; pacote de duas consultas R$ ${b}.`;
        }
      })
    );
  }

  /* ---------- Fallback: no GSAP or reduced motion ---------- */
  const loader = $(".loader");
  if (!hasGsap || reduce) {
    loader && loader.classList.add("is-done");
    simpleMenu();
    return;
  }

  /* =========================================================
     Full experience
     ========================================================= */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []));
  // phones: the address bar showing/hiding must not re-measure (and jump) the page
  ScrollTrigger.config({ ignoreMobileResize: true });
  body.classList.add("is-loading");

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollTo = (target, opts = {}) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts });
    else (typeof target === "number" ? window.scrollTo({ top: target, behavior: "smooth" }) : $(target)?.scrollIntoView({ behavior: "smooth" }));
  };

  /* ---------- Header hide on scroll / pill visibility ---------- */
  const header = $(".header");
  const pill = $(".book-pill");
  pill.classList.add("is-hidden");
  let lastY = 0;
  const onScroll = (y) => {
    if (!body.classList.contains("menu-open")) header.classList.toggle("is-hidden", y > lastY && y > 240);
    lastY = y;
  };
  if (lenis) lenis.on("scroll", ({ scroll }) => onScroll(scroll));
  else addEventListener("scroll", () => onScroll(scrollY), { passive: true });

  /* ---------- Initial states (hidden behind loader) ---------- */
  const heroLines = $$(".hero__title .line__in");
  const heroImg = $(".hero__media img");
  gsap.set(heroLines, { yPercent: 112 });
  gsap.set(heroImg, { scale: 1.28 });
  gsap.set(".hero__foot > *", { opacity: 0, y: 24 });

  /* ---------- Loader ---------- */
  const word = $(".loader__word");
  word.innerHTML = [...word.textContent].map((c) => `<span class="char">${c}</span>`).join("");
  const chars = $$(".char", word);
  const count = $(".js-count");

  let seen = false;
  try { seen = sessionStorage.getItem("dn-seen") === "1"; sessionStorage.setItem("dn-seen", "1"); } catch (e) {}

  gsap.set(chars, { yPercent: 115 });
  const counter = { v: 0 };
  const intro = gsap.timeline();
  if (seen) intro.timeScale(2.6);
  intro
    .to(chars, { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: 0.045 }, 0.1)
    .to(counter, {
      v: 100, duration: 2, ease: "power2.inOut",
      onUpdate: () => (count.textContent = String(Math.round(counter.v)).padStart(2, "0")),
    }, 0);

  const ready = Promise.race([
    Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      heroImg && heroImg.decode ? heroImg.decode().catch(() => {}) : Promise.resolve(),
      new Promise((r) => intro.eventCallback("onComplete", r)),
    ]),
    new Promise((r) => setTimeout(r, seen ? 2000 : 4500)),
  ]);

  ready.then(() => {
    const out = gsap.timeline({
      onComplete: () => {
        loader.classList.add("is-done");
        body.classList.remove("is-loading");
        window.scrollTo(0, 0);
        if (lenis) { lenis.scrollTo(0, { immediate: true, force: true }); lenis.start(); }
        ScrollTrigger.refresh();
      },
    });
    out
      .to(chars, { yPercent: -115, duration: 0.9, ease: "expo.in", stagger: 0.03 }, 0)
      .to(".loader__meta", { opacity: 0, duration: 0.5 }, 0.2)
      .to(loader, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.2, ease: "expo.inOut" }, 0.75)
      .to(heroImg, { scale: 1, duration: 2.6, ease: "expo.out" }, 0.95)
      .to(heroLines, { yPercent: 0, duration: 1.5, ease: "expo.out", stagger: 0.1 }, 1.3)
      .to(".hero__foot > *", { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.1 }, 1.65);
    if (seen) out.timeScale(1.5);
  });

  /* ---------- Anchor links ---------- */
  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2 && id !== "#") return;
      e.preventDefault();
      const go = () => {
        scrollTo(id === "#" || id === "#top" ? 0 : id);
        const target = id.length > 1 && $(id);
        if (target) { target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); }
      };
      if (body.classList.contains("menu-open")) closeMenu().then(go);
      else go();
    })
  );
  $(".totop")?.addEventListener("click", () => scrollTo(0, { duration: 2.2 }));

  /* ---------- Menu ---------- */
  const menu = $(".menu");
  const menuBtn = $(".menu-btn");
  const menuTl = gsap.timeline({ paused: true })
    .set(menu, { visibility: "visible" })
    .fromTo(".menu__bg", { scaleY: 0 }, { scaleY: 1, duration: 0.9, ease: "expo.inOut" })
    .fromTo(".menu__t", { yPercent: 110 }, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.05 }, 0.45)
    .fromTo(".menu__n", { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.05 }, 0.6)
    .fromTo(".menu__foot", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" }, 0.8);

  function openMenu() {
    body.classList.add("menu-open");
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    menuBtn.setAttribute("aria-expanded", "true");
    $(".menu-btn__label").textContent = "Fechar";
    header.classList.remove("is-hidden");
    lenis && lenis.stop();
    menuTl.timeScale(1).play();
    setTimeout(() => $(".menu__list a")?.focus({ preventScroll: true }), 500);
  }
  function closeMenu() {
    return new Promise((resolve) => {
      body.classList.remove("menu-open");
      menuBtn.setAttribute("aria-expanded", "false");
      menu.setAttribute("aria-hidden", "true");
      $(".menu-btn__label").textContent = "Menu";
      lenis && lenis.start();
      menuTl.timeScale(1.8).reverse();
      menuTl.eventCallback("onReverseComplete", () => {
        menu.classList.remove("is-open");
        gsap.set(menu, { visibility: "hidden" });
        if (menu.contains(document.activeElement)) menuBtn.focus({ preventScroll: true });
        resolve();
      });
    });
  }
  menuBtn.addEventListener("click", () => (body.classList.contains("menu-open") ? closeMenu() : openMenu()));
  addEventListener("keydown", (e) => e.key === "Escape" && body.classList.contains("menu-open") && closeMenu());

  /* ---------- Cursor + magnetic ---------- */
  if (finePointer) {
    const cursor = $(".cursor");
    const label = $(".cursor__label");
    const cx = gsap.quickTo(cursor, "x", { duration: 0.18, ease: "power3" });
    const cy = gsap.quickTo(cursor, "y", { duration: 0.18, ease: "power3" });
    addEventListener("mousemove", (e) => { cx(e.clientX); cy(e.clientY); });
    document.addEventListener("mouseleave", () => cursor.classList.add("is-hidden"));
    document.addEventListener("mouseenter", () => cursor.classList.remove("is-hidden"));

    $$("[data-cursor]").forEach((el) => {
      el.addEventListener("mouseenter", () => { label.textContent = el.dataset.cursor; cursor.classList.add("is-label"); });
      el.addEventListener("mouseleave", () => cursor.classList.remove("is-label"));
    });
    $$("a:not([data-cursor]), button:not([data-cursor]), summary").forEach((el) => {
      el.addEventListener("mouseenter", () => cursor.classList.add("is-link"));
      el.addEventListener("mouseleave", () => cursor.classList.remove("is-link"));
    });

    $$("[data-magnetic]").forEach((el) => {
      const s = parseFloat(el.dataset.magnetic) || 0.28;
      const mx = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
      const my = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * s);
        my((e.clientY - (r.top + r.height / 2)) * s);
      });
      el.addEventListener("mouseleave", () => {
        gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: "elastic.out(1, 0.4)" });
      });
    });

    /* Areas: floating image follower */
    const follower = $(".follower");
    const inner = $(".follower__inner");
    const areas = $$(".area");
    const imgs = areas.map((a) => {
      const img = new Image();
      img.src = a.dataset.img;
      img.alt = "";
      img.style.opacity = 0;
      inner.appendChild(img);
      return img;
    });
    const fx = gsap.quickTo(follower, "x", { duration: 0.8, ease: "power3" });
    const fy = gsap.quickTo(follower, "y", { duration: 0.8, ease: "power3" });
    const fr = gsap.quickTo(follower, "rotation", { duration: 0.8, ease: "power3" });
    let px = 0;
    const list = $(".areas__list");
    list.addEventListener("mousemove", (e) => {
      const w = follower.offsetWidth, h = follower.offsetHeight;
      fx(e.clientX - w / 2);
      fy(e.clientY - h / 2);
      fr(gsap.utils.clamp(-8, 8, (e.clientX - px) * 0.6));
      px = e.clientX;
    });
    areas.forEach((a, i) =>
      a.addEventListener("mouseenter", () => {
        imgs.forEach((im, j) => {
          im.style.opacity = i === j ? 1 : 0;
          im.style.transform = i === j ? "scale(1)" : "scale(1.15)";
        });
        follower.classList.add("is-active");
      })
    );
    list.addEventListener("mouseleave", () => { follower.classList.remove("is-active"); fr(0); });
  }

  /* ---------- Hero: parallax out + header colour ---------- */
  const heroOut = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
  gsap.to(".hero__media", { yPercent: 22, ease: "none", scrollTrigger: heroOut });
  gsap.to(".hero__title", { yPercent: -18, ease: "none", scrollTrigger: heroOut });
  // header turns light while a dark section sits under it (a class flip, not a per-frame blend)
  const darkZones = new Set();
  $$(".hero, .method, .cta, .footer").forEach((zone) => {
    ScrollTrigger.create({
      trigger: zone, start: "top top+=40", end: "bottom top+=40",
      onToggle: (self) => {
        if (self.isActive) darkZones.add(zone);
        else darkZones.delete(zone);
        header.classList.toggle("is-on-dark", darkZones.size > 0);
      },
    });
  });
  header.classList.add("is-on-dark");

  /* ---------- Horizontal gallery ---------- */
  const hSection = $(".hgallery");
  const track = $(".hgallery__track");
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  ScrollTrigger.addEventListener("refreshInit", () => (hSection.style.height = `${dist() + innerHeight}px`));
  hSection.style.height = `${dist() + innerHeight}px`;
  const hTween = gsap.to(track, {
    x: () => -dist(), ease: "none",
    scrollTrigger: { trigger: hSection, start: "top top", end: "bottom bottom", scrub: 0.3, invalidateOnRefresh: true },
  });
  gsap.to(".hgallery__progress i", {
    scaleX: 1, ease: "none",
    scrollTrigger: { trigger: hSection, start: "top top", end: "bottom bottom", scrub: true },
  });
  $$(".hg").forEach((fig) => {
    gsap.fromTo($("img", fig), { xPercent: -7 }, {
      xPercent: 7, ease: "none",
      scrollTrigger: { trigger: fig, containerAnimation: hTween, start: "left right", end: "right left", scrub: true },
    });
  });

  /* ---------- Text: split headings, fades ---------- */
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  fontsReady.then(() => {
    if (window.SplitText) {
      $$("[data-split]").forEach((el) => {
        SplitText.create(el, {
          type: "lines", mask: "lines", linesClass: "sl", autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 115, duration: 1.4, ease: "expo.out", stagger: 0.09,
              scrollTrigger: { trigger: el, start: "top 86%", once: true },
            }),
        });
      });

      const quote = $(".hgallery__quote");
      SplitText.create(quote, {
        type: "lines", mask: "lines", linesClass: "sl", autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 115, duration: 1.4, ease: "expo.out", stagger: 0.1,
            scrollTrigger: { trigger: hSection, start: "top 60%", once: true },
          }),
      });
    }
    ScrollTrigger.refresh();
  });

  ScrollTrigger.batch("[data-fade]", {
    start: "top 90%",
    once: true,
    onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.3, ease: "expo.out", stagger: 0.1, overwrite: true }),
  });
  gsap.set("[data-fade]", { opacity: 0 });

  /* ---------- Image reveals + parallax ---------- */
  $$(".mode__img, .faq__img").forEach((fig) => {
    gsap.fromTo(fig, { clipPath: "inset(100% 0% 0% 0%)" }, {
      clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut",
      scrollTrigger: { trigger: fig, start: "top 85%", once: true },
    });
  });
  /* ---------- Sobre: scrollytelling ----------
     1. arched window between "Prazer," / "sou a Dani."
     2. window opens to full bleed, words slide out like doors
     3. photo retreats to one side, three chapters rise word by word
  */
  const about = $(".about");
  const stage = $(".about__stage");
  const aboutImg = $(".about__photo img");
  const slides = $$(".about__slide");
  const countEl = $(".js-about-n");

  // Wrap every word in a mask (keeps <em> etc.); independent of font metrics, so no re-split needed
  const wrapWords = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          const w = document.createElement("span");
          w.className = "w";
          const inner = document.createElement("span");
          inner.textContent = part;
          w.appendChild(inner);
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrapWords(n);
    });
  };
  slides.forEach(wrapWords);
  const words = slides.map((sl) => $$(".w > span", sl));

  const aboutMM = gsap.matchMedia();
  aboutMM.add({ desk: "(min-width: 901px)", mob: "(max-width: 900px)" }, (ctx) => {
    const { desk } = ctx.conditions;
    about.classList.add("is-story");

    // window → full bleed → side panel (clip-path insets, in % of the stage)
    const arch = desk ? { t: 23, r: 40, b: 23, l: 40, rad: 10 } : { t: 30, r: 24, b: 30, l: 24, rad: 26 };
    const side = desk ? { t: 4, r: 48, b: 4, l: 3.4, rad: 0 } : { t: 11.5, r: 5.4, b: 51, l: 5.4, rad: 0 };
    const vars = (g) => ({ "--t": g.t + "%", "--r": g.r + "%", "--b": g.b + "%", "--l": g.l + "%", "--rad": g.rad + "vw" });
    const open = vars({ t: 0, r: 0, b: 0, l: 0, rad: 0 });
    gsap.set(stage, vars(arch));

    // Keep her eyes inside whatever window is showing, at any screen ratio.
    // The photo is object-fit: cover; work out where the eyes land, then shift
    // (never so far that an edge of the photo shows inside the window).
    const focus = (aboutImg.dataset.focus || "0.5 0.35").split(" ").map(Number);
    const ratio = aboutImg.getAttribute("width") / aboutImg.getAttribute("height");
    const objY = 0.3; // matches object-position in CSS
    const frame = (g, k) => {
      const vw = stage.clientWidth, vh = stage.clientHeight;
      const W = Math.max(vw, vh * ratio), H = W / ratio;
      const ox = (vw - W) / 2, oy = (vh - H) * objY;
      const sx = (p) => vw / 2 + k * (p - vw / 2); // scale about the centre
      const sy = (p) => vh / 2 + k * (p - vh / 2);
      const win = { l: (g.l / 100) * vw, r: vw - (g.r / 100) * vw, t: (g.t / 100) * vh, b: vh - (g.b / 100) * vh };
      const tx = (win.l + win.r) / 2, ty = win.t + (win.b - win.t) * 0.3;
      const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      return {
        x: clamp(tx - sx(ox + focus[0] * W), win.r - sx(ox + W), win.l - sx(ox)),
        y: clamp(ty - sy(oy + focus[1] * H), win.b - sy(oy + H), win.t - sy(oy)),
      };
    };
    const archImg = { scale: 1.12, x: () => frame(arch, 1.12).x, y: () => frame(arch, 1.12).y };
    const imgSide = { scale: 1.04, x: () => frame(side, 1.04).x, y: () => frame(side, 1.04).y };
    // words travel with the window edges, so they part like doors and leave the frame
    const out = desk
      ? [{ x: () => -innerWidth * 0.44 }, { x: () => innerWidth * 0.44 }]
      : [{ y: () => -innerHeight * 0.36 }, { y: () => innerHeight * 0.36 }];

    gsap.set(words.flat(), { yPercent: 110 });
    gsap.set([".about__count", ".about__creds li"], { opacity: 0, y: 16 });
    gsap.set(".about__cap", { opacity: 0 });
    gsap.set(".about__slide--strong", { borderLeftColor: "rgba(240, 185, 31, 0)" });

    let shown = 0;
    const setCount = (i) => {
      if (i === shown) return;
      shown = i;
      countEl.textContent = String(i + 1).padStart(2, "0");
    };

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: stage,
        start: "top top",
        end: () => "+=" + innerHeight * (desk ? 5 : 4.4),
        pin: true,
        scrub: 0.3, // Lenis already smooths the wheel; more here only adds lag
        refreshPriority: 1, // created after later sections' triggers; must measure first
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        const t = tl.time();
        setCount(t >= tl.labels.s3 ? 2 : t >= tl.labels.s2 ? 1 : 0);
      },
    });

    // 1 → 2: the window opens, words part like doors
    tl.addLabel("open", 0.3)
      .to(stage, { ...open, duration: 3, ease: "power2.inOut" }, "open")
      .fromTo(aboutImg, archImg, { scale: 1, x: 0, y: 0, duration: 3, ease: "power2.inOut" }, "open")
      .to(".about__w--l", { ...out[0], duration: 3, ease: "power2.inOut" }, "open")
      .to(".about__w--r", { ...out[1], duration: 3, ease: "power2.inOut" }, "open")
      .to(".about__w", { opacity: 0, duration: 0.9 }, "open+=2.1")
      .to(".about__eyebrow", { opacity: 0, duration: 0.8 }, "open+=0.4")
      .to(".about__cap", { opacity: 1, duration: 0.8 }, "open+=2.5")
      // hold on the full-bleed portrait
      .addLabel("side", "+=1.1")
      // 3: photo retreats, the panel takes over
      .to(".about__cap", { opacity: 0, duration: 0.5 }, "side")
      .to(stage, { ...vars(side), duration: 1.8, ease: "power3.inOut" }, "side")
      .to(aboutImg, { ...imgSide, duration: 1.8, ease: "power3.inOut" }, "side")
      .to(".about__count", { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, "side+=1.3");

    // chapters: each rises in, holds, rises out (the last one stays)
    let at = tl.labels.side + 1.4;
    words.forEach((ws, i) => {
      tl.addLabel("s" + (i + 1), at)
        .to(ws, { yPercent: 0, duration: 0.9, stagger: 0.035, ease: "power3.out" }, at);
      if (i === words.length - 1) {
        tl.to(".about__slide--strong", { borderLeftColor: "rgba(240, 185, 31, 1)", duration: 0.6 }, at);
      } else {
        tl.to(ws, { yPercent: -110, duration: 0.6, stagger: 0.015, ease: "power2.in" }, at + 2.3);
        at += 2.75;
      }
    });
    tl.to(".about__creds li", { opacity: 1, y: 0, duration: 0.7, stagger: 0.15, ease: "power2.out" }, at + 1.4)
      .to({}, { duration: 1.2 }); // let the final frame breathe before release

    return () => {
      about.classList.remove("is-story");
      stage.removeAttribute("style");
      setCount(0);
    };
  });

  $$(".parallax").filter((p) => !p.closest(".about")).forEach((p) => {
    gsap.fromTo(p, { yPercent: -7 }, {
      yPercent: 7, ease: "none",
      scrollTrigger: { trigger: p.parentElement, start: "top bottom", end: "bottom top", scrub: true },
    });
  });

  /* ---------- Areas: row entrance ---------- */
  gsap.from(".area", {
    opacity: 0, y: 40, duration: 1.2, ease: "expo.out", stagger: 0.08,
    scrollTrigger: { trigger: ".areas__list", start: "top 85%", once: true },
  });

  /* ---------- Method: stacking cards ---------- */
  const steps = $$(".step");
  steps.forEach((step, i) => {
    const next = steps[i + 1];
    if (!next) return;
    // dim with an overlay's opacity (cheap) instead of animating filter (repaints the whole card)
    const shade = document.createElement("span");
    shade.className = "step__shade";
    shade.setAttribute("aria-hidden", "true");
    step.appendChild(shade);
    gsap.to(shade, {
      opacity: 0.2, ease: "none",
      scrollTrigger: { trigger: next, start: "top bottom", end: "top 20%", scrub: true },
    });
    gsap.fromTo(step, { scale: 1 }, {
      scale: 0.92, ease: "none",
      scrollTrigger: { trigger: next, start: "top bottom", end: "top 20%", scrub: true },
    });
  });
  steps.forEach((step) => {
    gsap.from($(".step__img img", step), {
      scale: 1.3, ease: "none",
      scrollTrigger: { trigger: step, start: "top bottom", end: "top 20%", scrub: true },
    });
  });

  /* ---------- Plans entrance ---------- */
  gsap.from(".plan", {
    y: 80, opacity: 0, duration: 1.4, ease: "expo.out", stagger: 0.12,
    scrollTrigger: { trigger: ".price__grid", start: "top 85%", once: true },
  });

  /* ---------- FAQ smooth accordion ---------- */
  const qas = $$(".qa");
  qas.forEach((qa) => {
    const summary = $("summary", qa);
    const panel = $(".qa__a", qa);
    summary.addEventListener("click", (e) => {
      e.preventDefault();
      if (qa.open) collapse(qa);
      else {
        // An open answer above this one is about to close; keep the clicked
        // question still on screen instead of letting it slide up by itself.
        const top0 = summary.getBoundingClientRect().top;
        const hold = () => {
          const d = summary.getBoundingClientRect().top - top0;
          if (Math.abs(d) < 0.5) return;
          const y = (lenis ? lenis.scroll : scrollY) + d;
          if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
          else window.scrollTo(0, y);
        };
        qas.forEach((o) => o !== qa && o.open && collapse(o, hold));
        qa.open = true;
        gsap.fromTo(panel, { height: 0, opacity: 0 }, {
          height: "auto", opacity: 1, duration: 0.9, ease: "expo.out",
          onComplete: refreshBelowFaq,
        });
      }
    });
  });
  function collapse(qa, onUpdate) {
    gsap.to($(".qa__a", qa), {
      height: 0, opacity: 0, duration: 0.6, ease: "expo.inOut",
      onUpdate,
      onComplete: () => { qa.open = false; gsap.set($(".qa__a", qa), { clearProps: "height,opacity" }); refreshBelowFaq(); },
    });
  }
  // Only the triggers after the FAQ move when it grows or shrinks. A global
  // ScrollTrigger.refresh() would also unpin/re-pin the sections above and make the page jump.
  const faqEl = $(".faq");
  function refreshBelowFaq() {
    ScrollTrigger.getAll().forEach((st) => {
      const el = st.trigger;
      if (el && (el === faqEl || faqEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) st.refresh();
    });
  }

  /* ---------- CTA + footer ---------- */
  // The floating pill steps aside whenever another booking CTA is already on screen
  const ctaZones = $$(".hero, .price__foot, .cta, .footer");
  const visibleZones = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => (en.isIntersecting ? visibleZones.add(en.target) : visibleZones.delete(en.target)));
    pill.classList.toggle("is-hidden", visibleZones.size > 0);
  }, { rootMargin: "0px 0px -12% 0px" });
  ctaZones.forEach((z) => io.observe(z));

  // Current section → nav state
  const navLinks = $$('.nav a, .menu__list a');
  $$("main section[id]").forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: "top 50%", end: "bottom 50%",
      onToggle: (self) => navLinks.forEach((a) => {
        if (a.getAttribute("href") === `#${sec.id}`) a.classList.toggle("is-active", self.isActive);
      }),
    });
  });

  const fWord = $(".footer__word");
  const fitFooter = () => {
    fWord.style.fontSize = "100px";
    const ratio = fWord.parentElement.clientWidth / fWord.scrollWidth;
    fWord.style.fontSize = `${Math.floor(100 * ratio * 0.995)}px`;
  };
  fontsReady.then(fitFooter);
  addEventListener("resize", fitFooter);
  gsap.from(fWord, {
    yPercent: 70, ease: "none",
    scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true },
  });

  addEventListener("load", () => ScrollTrigger.refresh());

  /* ---------- Non-GSAP menu fallback ---------- */
  function simpleMenu() {
    const menu = $(".menu");
    const btn = $(".menu-btn");
    const set = (open) => {
      menu.classList.toggle("is-open", open);
      body.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", open);
      menu.setAttribute("aria-hidden", !open);
      $(".menu-btn__label").textContent = open ? "Fechar" : "Menu";
    };
    btn.addEventListener("click", () => set(!menu.classList.contains("is-open")));
    $$(".menu a").forEach((a) => a.addEventListener("click", () => set(false)));
  }
})();
