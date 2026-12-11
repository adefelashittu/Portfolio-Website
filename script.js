/* Adefela Shittu: interactions.
   Everything here is progressive enhancement: the page reads fine without it,
   and motion is skipped for visitors who ask for reduced motion. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var root = document.documentElement;

  /* ---------- Scroll progress + header state ---------- */
  var progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);
  var header = document.querySelector(".site-header");

  function onScroll() {
    var max = root.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll ---------- */
  var revealSelector =
    ".section-head, .about-text, .facts, .role, .earlier, .card, .skill-group, .panel, .contact-card";
  document.querySelectorAll(revealSelector).forEach(function (el) {
    el.classList.add("reveal");
  });
  // Stagger siblings slightly so groups flow in rather than pop.
  document.querySelectorAll(".cards, .skill-groups, .timeline, .edu-grid").forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.style.setProperty("--delay", i * 80 + "ms");
    });
  });

  var revealEls = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Active section in the nav ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var sections = navLinks
    .map(function (a) { return document.querySelector(a.getAttribute("href")); })
    .filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var navIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          navLinks.forEach(function (a) {
            var on = a.getAttribute("href") === "#" + e.target.id;
            a.classList.toggle("is-active", on);
            if (on) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach(function (s) { navIO.observe(s); });
  }

  /* ---------- Fine-pointer flourishes ---------- */
  if (finePointer && !reduceMotion) {
    // Soft light that follows the cursor across the hero.
    var hero = document.querySelector(".hero");
    if (hero) {
      hero.addEventListener("pointermove", function (ev) {
        var r = hero.getBoundingClientRect();
        hero.style.setProperty("--gx", ev.clientX - r.left + "px");
        hero.style.setProperty("--gy", ev.clientY - r.top + "px");
      });
    }

    // Spotlight border on cards and showcases.
    document.querySelectorAll(".card, .panel, .facts").forEach(function (el) {
      el.classList.add("spotlight");
      el.addEventListener("pointermove", function (ev) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ev.clientX - r.left + "px");
        el.style.setProperty("--my", ev.clientY - r.top + "px");
      });
    });

    // Buttons drift a few pixels toward the cursor.
    document.querySelectorAll(".btn, .nav-cta").forEach(function (b) {
      b.addEventListener("pointermove", function (ev) {
        var r = b.getBoundingClientRect();
        var x = (ev.clientX - r.left - r.width / 2) * 0.18;
        var y = (ev.clientY - r.top - r.height / 2) * 0.25;
        b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }
})();
