const header = document.querySelector(".site-header");
const menu = header.querySelector(".menu");
const menuToggle = menu.querySelector("button");
const menuLinks = menu.querySelectorAll("a");
const narrow = matchMedia("(max-width: 54rem)");

function setMenu(open) {
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.textContent = open ? "Close" : "Menu";
}

menuToggle.addEventListener("click", () => {
  setMenu(menuToggle.getAttribute("aria-expanded") === "false");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menuToggle.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});

for (const link of menuLinks) {
  link.addEventListener("click", () => {
    if (!narrow.matches) return;
    setMenu(false);

    const destination = link.hash && document.querySelector(link.hash);
    if (destination) {
      destination.setAttribute("tabindex", "-1");
      destination.focus({ preventScroll: true });
    }
  });
}
narrow.addEventListener("change", () => setMenu(false));

const hero = document.querySelector(".hero");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const themeSections = [...document.querySelectorAll("main [data-theme], footer[data-theme]")].reverse();
let themeFrame;

function syncHeader() {
  const sample = header.getBoundingClientRect().top + 16;
  const section = themeSections.find((item) => {
    const bounds = item.getBoundingClientRect();
    return bounds.top <= sample && bounds.bottom > sample;
  });

  if (section) header.dataset.theme = section.dataset.theme;
  syncHeroPhotos();
  themeFrame = undefined;
}

function requestTheme() {
  if (themeFrame === undefined) themeFrame = requestAnimationFrame(syncHeader);
}

addEventListener("scroll", requestTheme, { passive: true });
addEventListener("resize", requestTheme);

const heroSlides = hero ? [...hero.querySelectorAll(".hero-slide")] : [];
const slideDuration = 5200;
const crossfadeDuration = 1150;
const failedSlides = new Set();
let activeSlide = 0;
let advancingSlide = false;
let slideTimer;
let fadeTimer;

function canPlayHero() {
  return !reducedMotion.matches && !hero.matches(":focus-within") && !document.hidden &&
    scrollY < hero.offsetHeight * .84 && failedSlides.size < heroSlides.length - 1;
}

function nextHeroSlide() {
  for (let step = 1; step < heroSlides.length; step++) {
    const index = (activeSlide + step) % heroSlides.length;
    if (!failedSlides.has(index)) return index;
  }
  return activeSlide;
}

function loadHeroSlide(index) {
  const photo = heroSlides[index].querySelector("img");
  if (!photo.getAttribute("src")) photo.src = photo.dataset.src;
  return photo;
}

async function advanceHeroPhoto() {
  slideTimer = undefined;
  if (!canPlayHero()) return;

  advancingSlide = true;
  const next = nextHeroSlide();
  try {
    await loadHeroSlide(next).decode();
    if (!canPlayHero()) return;

    const outgoing = heroSlides[activeSlide];
    outgoing.setAttribute("data-outgoing", "");
    outgoing.removeAttribute("data-active");
    heroSlides[next].setAttribute("data-active", "");
    activeSlide = next;
    fadeTimer = setTimeout(() => outgoing.removeAttribute("data-outgoing"), crossfadeDuration);
  } catch {
    failedSlides.add(next);
  } finally {
    advancingSlide = false;
    syncHeroPhotos();
  }
}

function syncHeroPhotos() {
  if (heroSlides.length < 2) return;

  const playing = canPlayHero();
  hero.toggleAttribute("data-motion-paused", !playing);

  if (playing) {
    hero.setAttribute("data-photo-loop", "");
    if (slideTimer === undefined && !advancingSlide) {
      loadHeroSlide(nextHeroSlide());
      slideTimer = setTimeout(advanceHeroPhoto, slideDuration);
    }
  } else {
    clearTimeout(slideTimer);
    slideTimer = undefined;
  }
}

if (heroSlides.length > 1) {
  hero.addEventListener("focusin", syncHeroPhotos);
  hero.addEventListener("focusout", () => requestAnimationFrame(syncHeroPhotos));

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      clearTimeout(fadeTimer);
      hero.removeAttribute("data-photo-loop");
      heroSlides.forEach((slide, index) => {
        slide.removeAttribute("data-outgoing");
        slide.toggleAttribute("data-active", index === 0);
      });
      activeSlide = 0;
    }
    syncHeroPhotos();
  });
  document.addEventListener("visibilitychange", syncHeroPhotos);
}
syncHeader();

if ("IntersectionObserver" in window) {
  const reveals = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.11 });

  for (const item of document.querySelectorAll(".reveal")) {
    item.setAttribute("data-reveal-ready", "");
    reveals.observe(item);
  }

}

const musicTrack = document.querySelector(".music-listing-track");
const musicControls = document.querySelector(".music-listing-controls");
if (musicTrack && musicControls) {
  const previousSkill = musicControls.querySelector('[data-listing-step="-1"]');
  const nextSkill = musicControls.querySelector('[data-listing-step="1"]');

  function updateMusicControls() {
    const remaining = musicTrack.scrollWidth - musicTrack.clientWidth - musicTrack.scrollLeft;
    previousSkill.setAttribute("aria-disabled", String(musicTrack.scrollLeft < 2));
    nextSkill.setAttribute("aria-disabled", String(remaining < 2));
  }

  musicControls.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-listing-step]");
    if (!button || button.getAttribute("aria-disabled") === "true") return;

    const [first, second] = musicTrack.children;
    const distance = second.offsetLeft - first.offsetLeft;
    musicTrack.scrollBy({
      left: distance * Number(button.dataset.listingStep),
      behavior: reducedMotion.matches ? "instant" : "smooth",
    });
  });
  musicTrack.addEventListener("scroll", updateMusicControls, { passive: true });
  addEventListener("resize", updateMusicControls);
  musicControls.hidden = false;
  updateMusicControls();
}
