import { animate, createTimeline, onScroll, stagger, svg } from "animejs";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function initHeaderScrollState() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const sync = () => header.classList.toggle("is-scrolled", window.scrollY > 18);
  sync();
  window.addEventListener("scroll", sync, { passive: true });
}

function initHeroMotion() {
  const tl = createTimeline({
    defaults: { ease: "outExpo", duration: 720 }
  });

  tl.add(".hero-eyebrow", {
    opacity: [0.35, 1],
    translateY: [14, 0],
    duration: 520
  })
    .add(
      ".hero-line",
      {
        opacity: [0.25, 1],
        translateY: [24, 0],
        delay: stagger(110),
        duration: 680
      },
      "-=320"
    )
    .add(
      ".hero-copy, .hero-audience",
      {
        opacity: [0.35, 1],
        translateY: [16, 0],
        delay: stagger(90),
        duration: 580
      },
      "-=400"
    )
    .add(
      ".hero-actions .btn, .hero-meta span",
      {
        opacity: [0.35, 1],
        translateY: [14, 0],
        delay: stagger(70),
        duration: 520
      },
      "-=380"
    )
    .add(
      ".hero-stage",
      {
        opacity: [0.4, 1],
        translateY: [22, 0],
        scale: [0.97, 1],
        duration: 780
      },
      "-=560"
    )
    .add(
      ".hero-float-card",
      {
        opacity: [0, 1],
        translateY: [18, 0],
        scale: [0.95, 1],
        delay: stagger(120),
        duration: 560
      },
      "-=440"
    );

  const flowPaths = document.querySelectorAll(".hero-flow-path");
  if (flowPaths.length > 0) {
    tl.add(
      svg.createDrawable(".hero-flow-path"),
      {
        draw: ["0 0", "0 1"],
        ease: "inOutSine",
        duration: 900,
        delay: stagger(140)
      },
      "-=420"
    );
  }

  // Subtle ambient float only on the two floating hero cards
  animate(".hero-float-evidence", {
    translateY: [-4, 4],
    duration: 3400,
    ease: "inOutSine",
    alternate: true,
    loop: true
  });

  animate(".hero-float-status", {
    translateY: [4, -4],
    duration: 3800,
    ease: "inOutSine",
    alternate: true,
    loop: true
  });
}

function initScrollAnimations() {
  // Scroll-linked workflow SVG pathway
  const wfPaths = document.querySelectorAll(".wf-connector-path");
  if (wfPaths.length > 0) {
    animate(svg.createDrawable(".wf-connector-path"), {
      draw: ["0 0", "0 1"],
      ease: "linear",
      autoplay: onScroll({
        target: "#workflow",
        enter: "bottom-=80 top",
        leave: "center center",
        sync: 0.65
      })
    });
  }

  // Subtle CTA orbital ring draw on scroll
  const ctaRings = document.querySelectorAll(".cta-orbit-path");
  if (ctaRings.length > 0) {
    animate(svg.createDrawable(".cta-orbit-path"), {
      draw: ["0 0", "0 1"],
      ease: "outQuart",
      duration: 1200,
      autoplay: onScroll({
        target: "#getting-started",
        enter: "bottom-=60 top"
      })
    });
  }

  // One-shot IntersectionObserver reveals (never re-hide on exit)
  const revealTargets = document.querySelectorAll(".reveal-card");
  if (revealTargets.length === 0 || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      if (visible.length === 0) return;

      animate(visible, {
        opacity: [0.25, 1],
        translateY: [18, 0],
        delay: stagger(75),
        duration: 560,
        ease: "outCubic"
      });

      for (const el of visible) {
        observer.unobserve(el);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
  );

  for (const el of revealTargets) {
    observer.observe(el);
  }
}

initHeaderScrollState();

if (!prefersReducedMotion) {
  initHeroMotion();
  initScrollAnimations();
}
