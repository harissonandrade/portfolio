// Behavior only — page content is static HTML in index.html.
document.body.classList.add("js-ready");

// ─── Hero text slot (v21) ────────────────────────────────────────────────────
function initHeroSlot() {
  const PHRASES = [
    "Based in Brazil",
    "I validate demand before building",
    "Financial products at scale",
    "Open to remote international roles",
  ];

  const CONFIG = {
    holdDuration:  1800,
    slideDuration: 420,
    easing:        "cubic-bezier(0.22, 1, 0.36, 1)",
  };

  const container = document.querySelector(".hero-slot");
  if (!container) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const item = container.querySelector(".hero-slot-item");
    item.textContent = PHRASES[PHRASES.length - 1];
    item.classList.remove("is-brazil");
    return;
  }

  const firstItem = container.querySelector(".hero-slot-item");
  firstItem.textContent = PHRASES[0];
  firstItem.classList.add("is-brazil");

  // Compute exact pixel height from the rendered line-height and override
  // the CSS 2em fallback — guards against em resolving to the wrong font-size.
  const lhPx = parseFloat(getComputedStyle(firstItem).lineHeight);
  if (lhPx > 0) container.style.height = lhPx + "px";

  function slideTo(nextIndex) {
    if (nextIndex >= PHRASES.length) return;

    const outgoing = container.querySelector(".hero-slot-item");
    const incoming = document.createElement("span");
    incoming.className = "hero-slot-item";
    incoming.textContent = PHRASES[nextIndex];
    incoming.setAttribute("aria-hidden", "true");
    incoming.style.transform = "translateY(100%)";
    container.appendChild(incoming);

    incoming.animate(
      [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
      { duration: CONFIG.slideDuration, easing: CONFIG.easing, fill: "forwards" }
    );


    const outAnim = outgoing.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
      { duration: CONFIG.slideDuration, easing: CONFIG.easing, fill: "forwards" }
    );

    outAnim.onfinish = () => {
      outgoing.remove();
      if (nextIndex === PHRASES.length - 1) {
        incoming.removeAttribute("aria-hidden");
        container.setAttribute("aria-label", PHRASES[nextIndex]);
      }
    };

    if (nextIndex < PHRASES.length - 1) {
      setTimeout(() => slideTo(nextIndex + 1), CONFIG.holdDuration);
    }
  }

  setTimeout(() => slideTo(1), CONFIG.holdDuration);
}

initHeroSlot();
// ────────────────────────────────────────────────────────────────────────────

// ─── Card scroll reveal (v37) ───────────────────────────────────────────────
function initCardReveal() {
  const cards = document.querySelectorAll(".project-card, .about-content, .contact-shell");
  if (!cards.length) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    cards.forEach(card => card.classList.add("is-revealed"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.20 }
  );

  cards.forEach(card => observer.observe(card));
}

initCardReveal();
// ────────────────────────────────────────────────────────────────────────────

function initScrollFAB() {
  const fab = document.querySelector(".scroll-fab");
  if (!fab) return;

  const heroSection = document.querySelector(".hero-section");
  if (!heroSection) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      const heroVisible = entry.isIntersecting;
      if (heroVisible) {
        fab.classList.remove("is-up");
        fab.setAttribute("aria-label", "Scroll to selected work");
      } else {
        fab.classList.add("is-up");
        fab.setAttribute("aria-label", "Back to top");
      }
    },
    { threshold: 0, rootMargin: "0px 0px 0px 0px" }
  );

  observer.observe(heroSection);

  fab.addEventListener("click", () => {
    if (fab.classList.contains("is-up")) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const firstCard = document.querySelector("#card-credit-engine");
      if (firstCard) {
        firstCard.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  });

  window.addEventListener("scroll", () => {
    fab.classList.toggle("scroll-fab--hidden", window.scrollY > 100);
  }, { passive: true });
}

initScrollFAB();

// Scroll-spy: surface a border on the nav link whose section is in the
// viewport's center band. Behavior only; the resting/current styling lives in
// styles.css (home-scoped). No-ops on pages without these sections (case studies),
// so the observer is never created there.
const navList = document.querySelector(".nav-links");
const spySections = ["work", "about", "contact"]
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if (navList && spySections.length && "IntersectionObserver" in window) {
  const linkFor = (id) => navList.querySelector(`a[href="#${id}"]`);
  const visible = new Set();
  let currentId = null;

  // Apply .is-current + aria-current to one link (or clear all when null).
  // The Resume/#cv item has no on-page section, so it's never in spySections
  // and never becomes current. Guarded so repeat scroll events don't churn
  // the DOM/attributes when nothing changed.
  const setCurrent = (id) => {
    if (id === currentId) return;
    currentId = id;

    spySections.forEach((section) => {
      const link = linkFor(section.id);
      if (!link) return;

      if (section.id === id) {
        link.classList.add("is-current");
        link.setAttribute("aria-current", "true");
      } else {
        link.classList.remove("is-current");
        link.removeAttribute("aria-current");
      }
    });
  };

  const resolveCurrent = () => {
    // The last section sits too close to the page bottom to ever reach a
    // centered band, so once scrolled to the bottom we pin it as current.
    // This is a single edge comparison, not a per-section position loop —
    // the IntersectionObserver below stays the primary mechanism.
    const doc = document.documentElement;
    const atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 2;
    if (atBottom) {
      setCurrent(spySections[spySections.length - 1].id);
      return;
    }

    // Otherwise the topmost section currently in the center band wins. At the
    // top the hero fills the band and none of these sections intersect it, so
    // nothing is current — a clean nav on first load.
    const current = spySections.find((section) => visible.has(section.id));
    setCurrent(current ? current.id : null);
  };

  // rootMargin "-15% 0px -67% 0px":
  //   root.top    = 15% × vh — just below the sticky nav
  //   root.bottom = 33% × vh — upper third of the viewport
  //
  // A section first becomes intersecting (scrolling down) when its TOP crosses
  // root.bottom from below, so the trigger is controlled by the BOTTOM inset.
  // 67% bottom inset puts root.bottom at ~313px: a section only activates once
  // its heading reaches the upper third and the previous section's content has
  // largely cleared the viewport. The top inset (15%) controls exit: a section
  // leaves the band once its bottom rises above ~142px (near the nav).
  // At the very top the hero fills above the band, so no item is current —
  // clean nav on first load.
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visible.add(entry.target.id);
        } else {
          visible.delete(entry.target.id);
        }
      });

      resolveCurrent();
    },
    { rootMargin: "-15% 0px -67% 0px", threshold: 0 }
  );

  spySections.forEach((section) => observer.observe(section));

  // Supplemental only: no intersection event fires once the last section
  // settles near the bottom, so re-check the bottom-of-page edge case on
  // scroll (and on resize, which shifts where the bottom is).
  window.addEventListener("scroll", resolveCurrent, { passive: true });
  window.addEventListener("resize", resolveCurrent, { passive: true });
}

// ─── Mobile nav pill ─────────────────────────────────────────────────────────
// Shows initials + a section-aware pill on mobile. No-ops on desktop.
// Extends the IntersectionObserver pattern; does not touch existing observers.
function initMobileNav() {
  const MQ = window.matchMedia("(max-width: 720px)");
  if (!MQ.matches) return;

  const pill    = document.querySelector(".nav-pill");
  const trigger = document.querySelector(".nav-pill-trigger");
  const menu    = document.getElementById("nav-pill-menu");
  const label   = document.querySelector(".nav-pill-label");
  if (!pill || !trigger || !menu || !label) return;

  const LABELS = { work: "Work", about: "About", contact: "Contact" };

  // 1. Reveal pill only after #work scrolls into / past the viewport top.
  const workEl = document.getElementById("work");
  if (workEl) {
    new IntersectionObserver(([entry]) => {
      // Hide when #work hasn't been reached yet (strictly below viewport).
      const belowViewport = !entry.isIntersecting && entry.boundingClientRect.top > 0;
      pill.toggleAttribute("hidden", belowViewport);
    }, { threshold: 0 }).observe(workEl);
  }

  // 2. Scroll-spy: update pill label and aria-current when section changes.
  const spySections = ["work", "about", "contact"]
    .map(id => document.getElementById(id)).filter(Boolean);

  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      if (LABELS[id]) label.textContent = LABELS[id];
      menu.querySelectorAll("a[href^='#']").forEach(a => {
        if (a.getAttribute("href") === `#${id}`) {
          a.setAttribute("aria-current", "true");
        } else {
          a.removeAttribute("aria-current");
        }
      });
    });
  }, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });
  spySections.forEach(s => spyObserver.observe(s));

  // Edge case: contact section near page bottom may never cross the mid-band.
  const updateAtBottom = () => {
    const doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
      const last = spySections[spySections.length - 1];
      if (last && LABELS[last.id]) {
        label.textContent = LABELS[last.id];
        menu.querySelectorAll("a[href^='#']").forEach(a => {
          if (a.getAttribute("href") === `#${last.id}`) {
            a.setAttribute("aria-current", "true");
          } else {
            a.removeAttribute("aria-current");
          }
        });
      }
    }
  };
  window.addEventListener("scroll", updateAtBottom, { passive: true });

  // 3. Menu toggle — open/close, focus management, dismiss on outside/Esc.
  function openMenu() {
    trigger.setAttribute("aria-expanded", "true");
    menu.removeAttribute("hidden");
    const first = menu.querySelector("a");
    if (first) first.focus();
  }

  function closeMenu(returnFocus = true) {
    trigger.setAttribute("aria-expanded", "false");
    menu.setAttribute("hidden", "");
    if (returnFocus) trigger.focus();
  }

  trigger.addEventListener("click", () => {
    trigger.getAttribute("aria-expanded") === "true" ? closeMenu() : openMenu();
  });

  menu.querySelectorAll("a").forEach(a =>
    a.addEventListener("click", () => closeMenu(false))
  );

  document.addEventListener("click", e => {
    if (!pill.contains(e.target)) closeMenu(false);
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && trigger.getAttribute("aria-expanded") === "true") {
      closeMenu(true);
    }
  });
}

initMobileNav();
