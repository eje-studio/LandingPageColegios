"use strict";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Menú móvil ---------- */
const menu = document.querySelector("#navegacion");
const menuToggle = document.querySelector(".menu-toggle");
function showMenu(open) {
  if (!menu || !menuToggle) return;
  menu.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  menuToggle.querySelector("use")?.setAttribute("href", open ? "#i-close" : "#i-menu");
}
menuToggle?.addEventListener("click", () => showMenu(!menu.classList.contains("open")));
menu?.addEventListener("click", (event) => {
  if (event.target.closest("a, button")) showMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu?.classList.contains("open")) {
    showMenu(false);
    menuToggle?.focus();
  }
});
document.addEventListener("click", (event) => {
  if (menu?.classList.contains("open") && !event.target.closest(".site-header")) {
    showMenu(false);
  }
});

/* ---------- Fallbacks nativos de Modern Web Guidance (<dialog> y <details name>) ---------- */
if (!("commandForElement" in HTMLButtonElement.prototype)) {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-open-dialog]");
    if (!trigger) return;
    const dialog = document.getElementById(trigger.dataset.openDialog);
    if (dialog && typeof dialog.showModal === "function" && !dialog.open) {
      dialog.showModal();
    }
  });
}

if (!("closedBy" in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener("pointerup", (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  });
}

if (!Object.hasOwn(HTMLDetailsElement.prototype, "name")) {
  document.addEventListener("toggle", (event) => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.open || !details.hasAttribute("name")) return;
    const group = CSS.escape(details.getAttribute("name"));
    document.querySelectorAll(`details[name="${group}"]`).forEach((other) => {
      if (other !== details) other.open = false;
    });
  }, { capture: true });
}

/* ---------- Carrusel de portada ---------- */
const hero = document.querySelector(".hero");
const heroSlidesWrap = hero.querySelector(".hero-slides");
const heroSlides = Array.from(hero.querySelectorAll(".hero-slide"));
const heroTabs = Array.from(hero.querySelectorAll(".hero-tab"));
const heroControls = document.querySelector("#hero-controls");
const heroPlay = document.querySelector("#hero-play");
const heroStatus = document.querySelector("#hero-status");
let heroIndex = 0;
let heroPlaying = true;
let heroVisible = true;
let heroProgress;
let heroAnimations = [];
let heroLeaveTimer = 0;

function syncHeroTabs() {
  heroTabs.forEach((tab, index) => {
    tab.setAttribute("aria-current", String(index === heroIndex));
    tab.dataset.seen = index < heroIndex ? "true" : "false";
  });
}

function preloadHeroSlide(index) {
  const next = heroSlides[(index + 1) % heroSlides.length];
  const img = next?.querySelector("img[loading='lazy']");
  if (img) img.removeAttribute("loading");
}

function syncHeroPlayback() {
  const label = heroPlaying ? "Pausar la portada" : "Reproducir la portada";
  heroPlay.setAttribute("aria-label", label);
  heroPlay.querySelector("use").setAttribute("href", heroPlaying ? "#i-pause" : "#i-play");

  const canPlay = heroPlaying && heroVisible && !document.hidden;
  if (!canPlay) {
    heroProgress?.pause();
    return;
  }

  if (heroProgress && heroProgress.playState === "finished") {
    heroProgress = undefined;
  }

  if (!heroProgress) {
    const indicator = heroTabs[heroIndex].querySelector(".hero-track > span");
    heroProgress = indicator.animate(
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration: 7000, fill: "both" }
    );
    heroProgress.onfinish = () => showHeroSlide(heroIndex + 1);
  }
  heroProgress.play();
}

function clearHeroTransitions(keepA, keepB) {
  window.clearTimeout(heroLeaveTimer);
  heroLeaveTimer = 0;
  heroAnimations.forEach((anim) => anim.cancel());
  heroAnimations = [];
  heroSlides.forEach((slide) => {
    slide.classList.remove("is-leaving", "is-entering");
    if (slide !== keepA && slide !== keepB) slide.hidden = true;
  });
}

function showHeroSlide(index, manual = false) {
  const targetIndex = (index + heroSlides.length) % heroSlides.length;
  if (targetIndex === heroIndex) return;

  if (heroProgress) {
    heroProgress.onfinish = null;
    heroProgress.cancel();
    heroProgress = undefined;
  }

  const prevSlide = heroSlides[heroIndex];
  const nextSlide = heroSlides[targetIndex];
  clearHeroTransitions(prevSlide, nextSlide);

  heroIndex = targetIndex;

  syncHeroTabs();
  preloadHeroSlide(heroIndex);

  if (manual) {
    heroStatus.textContent = nextSlide.getAttribute("aria-label") || "";
  }

  if (reducedMotion.matches) {
    prevSlide.hidden = true;
    nextSlide.hidden = false;
    syncHeroPlayback();
    return;
  }

  prevSlide.hidden = false;
  prevSlide.classList.add("is-leaving");
  nextSlide.hidden = false;
  nextSlide.classList.add("is-entering");

  const mobile = window.matchMedia("(max-width: 860px)").matches;
  const fromClip = mobile ? "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)" : "polygon(115% 0%, 115% 0%, 100% 100%, 100% 100%)";
  const toClip = mobile ? "polygon(0% 0%, 100% 0%, 100% 86%, 0% 100%)" : "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)";

  const photoEl = nextSlide.querySelector(".hero-photo");
  let settled = false;
  const finishTransition = () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(heroLeaveTimer);
    prevSlide.classList.remove("is-leaving");
    prevSlide.hidden = true;
    nextSlide.classList.remove("is-entering");
  };

  if (photoEl) {
    const photoAnim = photoEl.animate(
      [{ clipPath: fromClip }, { clipPath: toClip }],
      { duration: 700, delay: 120, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }
    );
    photoAnim.onfinish = finishTransition;
    heroAnimations.push(photoAnim);
  }
  heroLeaveTimer = window.setTimeout(finishTransition, 860);

  nextSlide.querySelectorAll(".hero-line > span").forEach((lineSpan, lineIdx) => {
    const lineAnim = lineSpan.animate(
      [{ transform: "translateY(105%)" }, { transform: "translateY(0%)" }],
      { duration: 560, delay: 100 + lineIdx * 80, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }
    );
    heroAnimations.push(lineAnim);
  });

  nextSlide.querySelectorAll(".hero-eyebrow, .hero-lead, .hero-text, .hero-actions, .hero-meta").forEach((block, blockIdx) => {
    const blockAnim = block.animate(
      [{ opacity: 0, transform: "translateY(1rem)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 480, delay: 220 + blockIdx * 70, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }
    );
    heroAnimations.push(blockAnim);
  });

  syncHeroPlayback();
}

heroTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => showHeroSlide(index, true));
  tab.addEventListener("keydown", (event) => {
    let target = null;
    if (event.key === "ArrowRight") target = index + 1;
    else if (event.key === "ArrowLeft") target = index - 1;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = heroTabs.length - 1;
    if (target === null) return;
    event.preventDefault();
    showHeroSlide(target, true);
    heroTabs[heroIndex].focus();
  });
});

document.querySelector("#hero-next")?.addEventListener("click", () => showHeroSlide(heroIndex + 1, true));
heroPlay?.addEventListener("click", () => {
  heroPlaying = !heroPlaying;
  syncHeroPlayback();
});

// Gesto horizontal táctil sobre la foto de portada (> 50 px) sin bloquear scroll vertical
let heroSwipe = null;
heroSlidesWrap?.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button > 0) return;
  if (!event.target.closest(".hero-photo") || event.target.closest("a, button")) return;
  heroSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
heroSlidesWrap?.addEventListener("pointerup", (event) => {
  if (!heroSwipe || event.pointerId !== heroSwipe.id) return;
  const dx = event.clientX - heroSwipe.x;
  const dy = event.clientY - heroSwipe.y;
  heroSwipe = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    showHeroSlide(dx < 0 ? heroIndex + 1 : heroIndex - 1, true);
  }
});
heroSlidesWrap?.addEventListener("pointercancel", () => {
  heroSwipe = null;
});

document.addEventListener("visibilitychange", syncHeroPlayback);
reducedMotion.addEventListener("change", syncHeroPlayback);
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  if (entry.isIntersecting) preloadHeroSlide(heroIndex);
  syncHeroPlayback();
}, { threshold: 0.25 }).observe(hero);

syncHeroTabs();
heroControls.hidden = false;
syncHeroPlayback();

/* ---------- Propuesta Educativa Interactiva + Scrollytelling automático ---------- */
const proposalScrolly = document.querySelector("#proposal-scrolly");
const proposalStage = document.querySelector(".proposal-stage");
const proposalPhoto = document.querySelector("#proposal-photo");
const proposalPhotoPrev = document.querySelector("#proposal-photo-prev");
const proposalBadge = document.querySelector("#proposal-badge");
const proposalCaption = document.querySelector("#proposal-caption-text");
const proposalCaptionWrap = proposalStage?.querySelector(".proposal-caption");
const proposalStepNum = document.querySelector("#proposal-step-num");
const proposalZoom = document.querySelector("#proposal-zoom");
const proposalSegments = Array.from(document.querySelectorAll(".proposal-seg"));
const pillarsAccordion = document.querySelector("#pilares-accordion");

if (pillarsAccordion && proposalPhoto && proposalStage) {
  const pillarDetails = Array.from(pillarsAccordion.querySelectorAll(":scope > details"));
  let activePillarIdx = Math.max(0, pillarDetails.findIndex((d) => d.open));
  let proposalAnims = [];
  let manualScrollLockUntil = 0;
  let proposalScrollRaf = 0;
  let programmaticToggle = false;
  const desktopScrollyMedia = window.matchMedia("(min-width: 981px)");

  function syncProposalSegments(index, activeFill = 1) {
    proposalSegments.forEach((seg, idx) => {
      const isActive = idx === index;
      const isSeen = idx < index;
      seg.classList.toggle("is-active", isActive);
      seg.classList.toggle("is-seen", isSeen);
      seg.setAttribute("aria-current", String(isActive));
      const fill = isSeen ? 1 : isActive ? activeFill : 0;
      seg.style.setProperty("--seg-fill", fill.toFixed(4));
    });
  }

  function updateProposalVisual(index, { animate = true } = {}) {
    const details = pillarDetails[index];
    if (!details) return;
    const { photo, alt, badge, caption, accent } = details.dataset;
    if (proposalStepNum) proposalStepNum.textContent = String(index + 1).padStart(2, "0");
    if (accent) {
      proposalStage.dataset.accent = accent;
      pillarsAccordion.dataset.accent = accent;
    }

    if (!photo || proposalPhoto.getAttribute("src") === photo) return;

    proposalAnims.forEach((anim) => anim.cancel());
    proposalAnims = [];

    if (proposalPhotoPrev && animate && !reducedMotion.matches) {
      proposalPhotoPrev.srcset = proposalPhoto.srcset;
      proposalPhotoPrev.src = proposalPhoto.currentSrc || proposalPhoto.src;
      proposalPhotoPrev.hidden = false;
    } else if (proposalPhotoPrev) {
      proposalPhotoPrev.hidden = true;
    }

    proposalPhoto.srcset = `${photo.replace(/\.webp$/, "-640.webp")} 640w, ${photo} 1000w`;
    proposalPhoto.src = photo;
    proposalPhoto.alt = alt || "";
    if (proposalBadge) proposalBadge.textContent = badge || "";
    if (proposalCaption) proposalCaption.textContent = caption || "";

    if (!animate || reducedMotion.matches) return;

    const photoAnim = proposalPhoto.animate(
      [
        { clipPath: "inset(0 0 100% 0)", transform: "scale(1.06)" },
        { clipPath: "inset(0 0 0% 0)", transform: "scale(1)" }
      ],
      { duration: 520, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }
    );
    photoAnim.onfinish = () => {
      if (proposalPhotoPrev) proposalPhotoPrev.hidden = true;
    };
    proposalAnims.push(photoAnim);

    if (proposalCaptionWrap) {
      const capAnim = proposalCaptionWrap.animate(
        [{ opacity: 0.4, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 380, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }
      );
      proposalAnims.push(capAnim);
    }
  }

  function scrollToPillarMilestone(targetIdx) {
    manualScrollLockUntil = performance.now() + 850;
    if (!proposalScrolly || !desktopScrollyMedia.matches || reducedMotion.matches) return;
    const rect = proposalScrolly.getBoundingClientRect();
    const scrollable = Math.max(0, rect.height - window.innerHeight);
    if (scrollable > 60) {
      const scrollyTop = window.scrollY + rect.top;
      const targetY = scrollyTop + ((targetIdx + 0.35) / pillarDetails.length) * scrollable;
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  }

  function activateProposalPillar(index, { animate = true, activeFill = 1 } = {}) {
    const clamped = Math.max(0, Math.min(pillarDetails.length - 1, index));
    activePillarIdx = clamped;

    programmaticToggle = true;
    pillarDetails.forEach((details, idx) => {
      const shouldOpen = idx === clamped;
      if (details.open !== shouldOpen) details.open = shouldOpen;
      const summary = details.querySelector(":scope > summary");
      if (summary) {
        if (shouldOpen) summary.setAttribute("aria-disabled", "true");
        else summary.removeAttribute("aria-disabled");
      }
    });
    programmaticToggle = false;

    updateProposalVisual(clamped, { animate });
    syncProposalSegments(clamped, activeFill);
  }

  // Modern Web Guidance (accordion always-open): evita dejar el visor sin pilar activo
  pillarsAccordion.addEventListener("click", (event) => {
    const summary = event.target.closest("details > summary");
    if (!summary) return;
    const details = summary.parentElement;
    if (details.open) {
      event.preventDefault();
      return;
    }
    const targetIdx = pillarDetails.indexOf(details);
    if (targetIdx < 0) return;
    scrollToPillarMilestone(targetIdx);
  });

  pillarsAccordion.addEventListener("toggle", (event) => {
    if (programmaticToggle) return;
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement)) return;
    const summary = details.querySelector(":scope > summary");
    if (summary) {
      if (details.open) summary.setAttribute("aria-disabled", "true");
      else summary.removeAttribute("aria-disabled");
    }
    if (!details.open) return;
    const idx = pillarDetails.indexOf(details);
    if (idx < 0) return;
    activePillarIdx = idx;
    updateProposalVisual(idx, { animate: true });
    syncProposalSegments(idx, 1);
  }, { capture: true });

  proposalSegments.forEach((seg, idx) => {
    seg.addEventListener("click", () => {
      activateProposalPillar(idx, { animate: true, activeFill: 1 });
      scrollToPillarMilestone(idx);
    });
  });

  proposalZoom?.addEventListener("click", () => {
    const items = pillarDetails.map((details) => ({
      src: details.dataset.photo || "",
      caption: `${details.dataset.badge || ""} · ${details.dataset.caption || ""}`,
      alt: details.dataset.alt || ""
    }));
    openLightboxCollection(items, activePillarIdx);
  });

  // Scrollytelling automático en escritorio al bajar por "Una educación para la vida."
  function updateProposalScroll() {
    proposalScrollRaf = 0;
    if (!proposalScrolly || !desktopScrollyMedia.matches || reducedMotion.matches) return;
    const rect = proposalScrolly.getBoundingClientRect();
    const scrollable = rect.height - window.innerHeight;
    if (scrollable <= 40) return;

    const rawProgress = Math.min(1, Math.max(0, -rect.top / scrollable));
    if (performance.now() < manualScrollLockUntil) return;
    if (rect.top > window.innerHeight * 0.35 || rect.bottom < window.innerHeight * 0.45) return;

    const scaled = rawProgress * pillarDetails.length;
    const targetIdx = Math.min(pillarDetails.length - 1, Math.floor(scaled));
    const sliceFill = targetIdx === pillarDetails.length - 1 && rawProgress >= 0.99 ? 1 : Math.max(0.18, scaled - targetIdx);

    if (targetIdx !== activePillarIdx) {
      activateProposalPillar(targetIdx, { animate: true, activeFill: sliceFill });
    } else {
      syncProposalSegments(targetIdx, sliceFill);
    }
  }
  function scheduleProposalScroll() {
    if (!proposalScrollRaf) proposalScrollRaf = requestAnimationFrame(updateProposalScroll);
  }
  window.addEventListener("scroll", scheduleProposalScroll, { passive: true });
  window.addEventListener("resize", scheduleProposalScroll, { passive: true });
  syncProposalSegments(activePillarIdx, 0.35);

  // Precargar las 4 fotos de pilares al acercarse la sección
  if ("IntersectionObserver" in window) {
    const proposalPreload = new IntersectionObserver((entries) => {
      if (!entries[0]?.isIntersecting) return;
      pillarDetails.forEach((details) => {
        const src = details.dataset.photo;
        if (!src) return;
        const img = new Image();
        img.src = src;
      });
      proposalPreload.disconnect();
    }, { rootMargin: "320px" });
    proposalPreload.observe(proposalStage);
  }
}

/* ---------- Galería horizontal + Control de pausa + Lightbox nativo <dialog> ---------- */
const gallery = document.querySelector("#galeria");
const galleryToggle = document.querySelector("#gallery-toggle");
const lightbox = document.querySelector("#lightbox-dialog");
const lightboxImg = document.querySelector("#lightbox-img");
const lightboxCaption = document.querySelector("#lightbox-caption");
const lightboxCounter = document.querySelector("#lightbox-counter");
const lightboxPrev = document.querySelector("#lightbox-prev");
const lightboxNext = document.querySelector("#lightbox-next");

const gallerySpeed = 24;
const rows = Array.from(gallery.querySelectorAll(".gallery-row"), (element, index) => {
  const track = element.querySelector(".gallery-track");
  return { element, track, originals: Array.from(track.children), copies: 1, length: 0, edges: [0], offset: 0, target: null, direction: index % 2 ? -1 : 1 };
});

// Lista única de fotos originales para el Lightbox
const galleryItems = rows.flatMap((row) =>
  row.originals.map((tile) => {
    const btn = tile.querySelector(".tile-btn");
    const img = tile.querySelector("img");
    return {
      src: btn?.dataset.lightboxSrc || img?.getAttribute("src") || "",
      caption: btn?.dataset.lightboxCaption || img?.alt || "",
      alt: img?.alt || ""
    };
  })
);
let activeLightboxItems = galleryItems;
let activeLightboxIndex = 0;

function renderLightbox(index) {
  if (!activeLightboxItems.length || !lightboxImg) return;
  activeLightboxIndex = (index + activeLightboxItems.length) % activeLightboxItems.length;
  const item = activeLightboxItems[activeLightboxIndex];
  lightboxImg.src = item.src;
  lightboxImg.alt = item.alt;
  lightboxImg.hidden = false;
  if (lightboxCaption) lightboxCaption.textContent = item.caption;
  if (lightboxCounter) lightboxCounter.textContent = `${activeLightboxIndex + 1} / ${activeLightboxItems.length}`;
}

function openLightboxCollection(items, index = 0) {
  if (!lightbox || typeof lightbox.showModal !== "function" || !items.length) return;
  activeLightboxItems = items;
  renderLightbox(index);
  lightbox.showModal();
}

function openLightboxBySrc(src) {
  const found = galleryItems.findIndex((item) => item.src === src);
  openLightboxCollection(galleryItems, found >= 0 ? found : 0);
}

lightboxPrev?.addEventListener("click", () => renderLightbox(activeLightboxIndex - 1));
lightboxNext?.addEventListener("click", () => renderLightbox(activeLightboxIndex + 1));
lightbox?.addEventListener("keydown", (event) => {
  if (!lightbox.open) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    renderLightbox(activeLightboxIndex - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    renderLightbox(activeLightboxIndex + 1);
  }
});
lightbox?.addEventListener("close", () => {
  lightbox.returnValue = "";
});

let playing = !reducedMotion.matches;
let visible = false;
let hovered = false;
let pace = playing ? 1 : 0;
let frame = 0;
let lastTime = 0;
let drag = null;
let didDrag = false;

function syncGalleryButton() {
  if (!galleryToggle) return;
  const label = playing ? "Pausar desplazamiento de la galería" : "Reanudar desplazamiento de la galería";
  galleryToggle.setAttribute("aria-label", label);
  galleryToggle.querySelector("use")?.setAttribute("href", playing ? "#i-pause" : "#i-play");
  const textSpan = galleryToggle.querySelector("span");
  if (textSpan) textSpan.textContent = playing ? "Pausar galería" : "Reanudar galería";
}
galleryToggle?.addEventListener("click", () => {
  playing = !playing;
  syncGalleryButton();
});
syncGalleryButton();

function wrap(value, length) {
  return length ? ((value % length) + length) % length : 0;
}
function render(row) {
  row.track.style.transform = `translate3d(${-wrap(row.offset, row.length)}px,0,0)`;
}
function addCopy(row) {
  row.originals.forEach((tile) => {
    const clone = tile.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    const btn = clone.querySelector("button");
    if (btn) btn.tabIndex = -1;
    const img = clone.querySelector("img");
    if (img) img.alt = "";
    row.track.append(clone);
  });
  row.copies += 1;
}
function measure(row) {
  if (row.copies < 2) addCopy(row);
  const start = row.originals[0].getBoundingClientRect().left;
  row.length = row.track.children[row.originals.length].getBoundingClientRect().left - start;
  row.edges = row.originals.map((tile) => tile.getBoundingClientRect().left - start).concat(row.length);
  while (row.length > 0 && (row.copies - 1) * row.length < row.element.clientWidth) addCopy(row);
  render(row);
}
function step(direction) {
  rows.forEach((row) => {
    if (!row.length) return;
    const base = row.target ?? row.offset;
    let position = wrap(base, row.length);
    if (direction > 0 && position > row.length - 2) position -= row.length;
    if (direction < 0 && position < 2) position += row.length;
    const edge = direction > 0
      ? row.edges.find((value) => value > position + 2)
      : [...row.edges].reverse().find((value) => value < position - 2);
    row.target = base + edge - position;
    if (reducedMotion.matches) {
      row.offset = row.target;
      row.target = null;
      render(row);
    }
  });
}
function tick(time) {
  const seconds = Math.min(0.05, Math.max(0, (time - lastTime) / 1000));
  lastTime = time;
  const moving = playing && !hovered && !drag && !lightbox?.open && !gallery.matches(":focus-visible");
  pace += ((moving ? 1 : 0) - pace) * Math.min(1, seconds * 4);
  rows.forEach((row) => {
    if (drag?.row === row) {
      // Posición controlada por arrastre.
    } else if (row.target !== null) {
      const distance = row.target - row.offset;
      if (Math.abs(distance) < 0.5) {
        row.offset = row.target;
        row.target = null;
      } else {
        row.offset += distance * Math.min(1, seconds * 8);
      }
    } else {
      row.offset += row.direction * gallerySpeed * pace * seconds;
    }
    render(row);
  });
  frame = requestAnimationFrame(tick);
}
function syncLoop() {
  const run = visible && !document.hidden;
  if (run && !frame) {
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  } else if (!run && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

gallery.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  }
});
gallery.addEventListener("pointerenter", (event) => {
  if (event.pointerType === "mouse") hovered = true;
});
gallery.addEventListener("pointerleave", () => {
  hovered = false;
});
gallery.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  const row = rows.find((item) => item.element.contains(event.target));
  if (!row) return;
  didDrag = false;
  drag = { row, id: event.pointerId, x: event.clientX, start: row.target ?? row.offset, captured: false };
  row.target = null;
});
gallery.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const delta = drag.x - event.clientX;
  if (!didDrag && Math.abs(delta) > 8) {
    didDrag = true;
    drag.captured = true;
    gallery.setPointerCapture(event.pointerId);
    gallery.classList.add("is-dragging");
  }
  if (didDrag) {
    drag.row.offset = drag.start + delta;
    render(drag.row);
  }
});
function endDrag() {
  drag = null;
  gallery.classList.remove("is-dragging");
}
gallery.addEventListener("pointerup", endDrag);
gallery.addEventListener("pointercancel", endDrag);
gallery.addEventListener("lostpointercapture", endDrag);

gallery.addEventListener("click", (event) => {
  const btn = event.target.closest(".tile-btn");
  if (!btn) return;
  if (didDrag) {
    event.preventDefault();
    didDrag = false;
    return;
  }
  openLightboxBySrc(btn.dataset.lightboxSrc);
});

rows.forEach((row) => {
  row.originals.forEach((tile) => tile.querySelector("img")?.addEventListener("load", () => measure(row), { once: true }));
});
new ResizeObserver(() => rows.forEach(measure)).observe(gallery);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncLoop();
}, { threshold: 0.08 }).observe(gallery);
reducedMotion.addEventListener("change", () => {
  playing = !reducedMotion.matches;
  syncGalleryButton();
});
document.addEventListener("visibilitychange", syncLoop);
rows.forEach(measure);

/* ---------- Formulario de Admisión 2 pasos + Pre-selección por nivel ---------- */
// URL del Web App de Google Apps Script que guarda los registros en Google Sheets.
// Mientras esté vacía, el registro se envía por WhatsApp (ver INTEGRACION-FORMULARIO.md).
const REGISTRATION_ENDPOINT = "";
const ADMISSION_WHATSAPP = "51985791255";

const admissionForm = document.querySelector("#admission-form");
const formSteps = admissionForm.querySelectorAll(".form-step");
const formSuccess = document.querySelector("#form-success");
const formLive = document.querySelector("#form-live");
const formProgressBar = document.querySelector("#form-progressbar");
const formWaLink = document.querySelector("#form-wa-link");
const formWaLabel = document.querySelector("#form-wa-label");
const formError = document.querySelector("#form-error");
const formErrorWa = document.querySelector("#form-error-wa");
const formSubmit = document.querySelector("#form-submit");
const formSubmitLabel = document.querySelector("#form-submit-label");
const formSubmitHint = document.querySelector("#form-submit-hint");
const levelSelect = document.querySelector("#nivel");
const gradeSelect = document.querySelector("#grado");
const stepTitles = ["Datos del apoderado", "Datos del estudiante"];
const gradesByLevel = {
  Inicial: ["3 años", "4 años", "5 años"],
  Primaria: ["1.º grado", "2.º grado", "3.º grado", "4.º grado", "5.º grado", "6.º grado"],
  Secundaria: ["1.º grado", "2.º grado", "3.º grado", "4.º grado", "5.º grado"]
};
const sendsByWhatsApp = !REGISTRATION_ENDPOINT;
const submitText = sendsByWhatsApp ? "Enviar por WhatsApp" : "Enviar registro";
let currentStep = 1;

formSubmitLabel.textContent = submitText;
if (formSubmitHint) formSubmitHint.hidden = !sendsByWhatsApp;

function cleanPhone(value) {
  return value.replace(/\D/g, "");
}
function formatPhone(digits) {
  return digits.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
}
function fieldIsValid(control) {
  if (control.type === "checkbox") return control.checked;
  if (control.id === "celular") return /^9\d{8}$/.test(cleanPhone(control.value));
  if (control.required) return control.value.trim() !== "";
  return true;
}
function showFieldState(control, valid) {
  const wrapper = control.closest(".field, .consent");
  wrapper?.classList.toggle("is-invalid", !valid);
  if (valid) {
    control.removeAttribute("aria-invalid");
  } else {
    control.setAttribute("aria-invalid", "true");
  }
}
function validateStep(step) {
  const controls = Array.from(formSteps[step - 1].querySelectorAll("input, select"));
  let firstInvalid = null;
  controls.forEach((control) => {
    const valid = fieldIsValid(control);
    showFieldState(control, valid);
    if (!valid && !firstInvalid) firstInvalid = control;
  });
  if (firstInvalid) firstInvalid.focus();
  return !firstInvalid;
}
function showStep(step, { focus = true } = {}) {
  currentStep = step;
  formSteps.forEach((fieldset) => {
    fieldset.hidden = Number(fieldset.dataset.step) !== step;
  });
  document.querySelector("#form-step-number").textContent = step;
  document.querySelector("#form-step-title").textContent = stepTitles[step - 1];
  document.querySelector("#form-step-count").textContent = `Paso ${step} de ${stepTitles.length}`;
  document.querySelector("#form-bar").style.width = `${(step / stepTitles.length) * 100}%`;
  formProgressBar?.setAttribute("aria-valuenow", String(step));
  if (formLive) formLive.textContent = `Paso ${step} de ${stepTitles.length}: ${stepTitles[step - 1]}`;
  if (focus) formSteps[step - 1].querySelector("input, select")?.focus();
}
function populateGrades() {
  const emptyOption = new Option("Selecciona grado o edad", "", true, true);
  const selectedLevel = levelSelect.value;
  if (selectedLevel && gradesByLevel[selectedLevel]) {
    const options = gradesByLevel[selectedLevel].map((grade) => new Option(grade, grade));
    gradeSelect.replaceChildren(emptyOption, ...options);
  } else {
    const groups = Object.entries(gradesByLevel).map(([level, grades]) => {
      const group = document.createElement("optgroup");
      group.label = level;
      grades.forEach((grade) => group.append(new Option(grade, `${level} - ${grade}`)));
      return group;
    });
    gradeSelect.replaceChildren(emptyOption, ...groups);
  }
}
function whatsappUrl(data) {
  const levelInfo = [data.nivel, data.grado].filter(Boolean).join(" · ");
  const lines = [
    "Hola, quiero registrar una solicitud de Admisión 2027:",
    `• Apoderado: ${data.nombre} ${data.apellido}`,
    `• Celular: ${formatPhone(data.celular)}`,
    `• Estudiante: ${data.estudiante}`,
    levelInfo ? `• Nivel / Grado: ${levelInfo}` : null
  ].filter(Boolean);
  return `https://wa.me/${ADMISSION_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
}
function readForm() {
  const raw = Object.fromEntries(new FormData(admissionForm));
  return {
    nombre: (raw.nombre || "").trim(),
    apellido: (raw.apellido || "").trim(),
    celular: cleanPhone(raw.celular || ""),
    estudiante: (raw.estudiante || "").trim(),
    nivel: raw.nivel || "",
    grado: raw.grado || "",
    consentimiento: raw.consentimiento ? "Sí" : "No",
    origen: "Landing Admisión 2027",
    fecha: new Date().toISOString()
  };
}

admissionForm.querySelectorAll("input, select").forEach((control) => {
  const eventName = control.type === "checkbox" || control.tagName === "SELECT" ? "change" : "input";
  control.addEventListener(eventName, () => {
    if (control.closest(".is-invalid")) showFieldState(control, fieldIsValid(control));
  });
  control.addEventListener("blur", () => {
    if (control.type !== "checkbox" && control.value.trim() !== "") {
      showFieldState(control, fieldIsValid(control));
    }
  });
});

document.querySelector("#celular").addEventListener("input", (event) => {
  const digits = cleanPhone(event.target.value).slice(0, 9);
  event.target.value = digits.replace(/^(\d{3})(\d{1,3})?(\d{1,3})?$/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" "));
});

levelSelect.addEventListener("change", populateGrades);
populateGrades();

// Pre-selección de nivel desde los enlaces de #niveles y del footer
document.querySelectorAll("[data-prefill-level]").forEach((link) => {
  link.addEventListener("click", () => {
    const level = link.dataset.prefillLevel;
    if (!level || !gradesByLevel[level]) return;
    levelSelect.value = level;
    populateGrades();
  });
});

document.querySelector("#form-next").addEventListener("click", () => {
  if (validateStep(1)) showStep(2);
});
document.querySelector("#form-back").addEventListener("click", () => showStep(1));

async function sendToSheet(data) {
  // Petición "simple" (sin preflight) para el Web App de Apps Script.
  const response = await fetch(REGISTRATION_ENDPOINT, {
    method: "POST",
    body: new URLSearchParams(data)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const result = await response.json().catch(() => ({}));
  if (result.ok === false) throw new Error(result.error || "Registro rechazado");
}

function showSuccess(data, { viaWhatsApp }) {
  const levelInfo = [data.nivel, data.grado].filter(Boolean).join(" · ");
  const forLevel = levelInfo ? ` para ${levelInfo}` : "";
  const url = whatsappUrl(data);
  formWaLink.href = url;

  if (viaWhatsApp) {
    document.querySelector("#form-success-title").textContent = `Falta un paso, ${data.nombre}`;
    document.querySelector("#form-success-text").textContent =
      `Abrimos WhatsApp con la solicitud de ${data.estudiante}${forLevel}. Toca «Enviar» en WhatsApp para que el equipo de admisión la reciba. ¿No se abrió? Usa el botón de abajo.`;
    formWaLabel.textContent = "Abrir WhatsApp otra vez";
  } else {
    document.querySelector("#form-success-title").textContent = `¡Gracias, ${data.nombre}!`;
    document.querySelector("#form-success-text").textContent =
      `Recibimos el registro de ${data.estudiante}${forLevel}. El equipo de admisión te llamará o escribirá al ${formatPhone(data.celular)}.`;
    formWaLabel.textContent = "Escribirnos también por WhatsApp";
  }
  admissionForm.hidden = true;
  formSuccess.hidden = false;
  formSuccess.focus();
  if (formLive) formLive.textContent = document.querySelector("#form-success-title").textContent;
}

admissionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (currentStep === 1) {
    if (validateStep(1)) showStep(2);
    return;
  }
  if (!validateStep(2)) return;

  const data = readForm();
  formError.hidden = true;

  if (sendsByWhatsApp) {
    // Se abre en el mismo gesto del usuario para que el navegador no lo bloquee.
    window.open(whatsappUrl(data), "_blank", "noopener");
    showSuccess(data, { viaWhatsApp: true });
    return;
  }

  formSubmit.disabled = true;
  formSubmit.setAttribute("aria-busy", "true");
  formSubmitLabel.textContent = "Enviando…";
  try {
    await sendToSheet(data);
    showSuccess(data, { viaWhatsApp: false });
  } catch (error) {
    console.error("No se pudo enviar el registro:", error);
    formErrorWa.href = whatsappUrl(data);
    formError.hidden = false;
    if (formLive) formLive.textContent = "No pudimos enviar tu registro. Inténtalo otra vez o envíalo por WhatsApp.";
  } finally {
    formSubmit.disabled = false;
    formSubmit.removeAttribute("aria-busy");
    formSubmitLabel.textContent = submitText;
  }
});

// Registrar a otro estudiante: conserva al apoderado y deja elegir un nivel nuevo.
document.querySelector("#form-reset").addEventListener("click", () => {
  const guardian = ["nombre", "apellido", "celular"].map((id) => [id, document.querySelector(`#${id}`).value]);
  admissionForm.reset();
  guardian.forEach(([id, value]) => { document.querySelector(`#${id}`).value = value; });
  document.querySelector("#consentimiento").checked = true;
  populateGrades();
  formError.hidden = true;
  formSuccess.hidden = true;
  admissionForm.hidden = false;
  showStep(2);
});

/* ---------- Línea de tiempo de niveles ---------- */
const nivelesList = document.querySelector(".niveles-list");
const levelItems = document.querySelectorAll(".nivel");
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const revealLevels = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove("is-pending");
      revealLevels.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  levelItems.forEach((item) => {
    const rect = item.getBoundingClientRect();
    if (rect.top > window.innerHeight) item.classList.add("is-pending");
    revealLevels.observe(item);
  });
}

if (nivelesList) {
  let lineRaf = 0;
  function updateNivelesLine() {
    lineRaf = 0;
    if (reducedMotion.matches) {
      nivelesList.style.setProperty("--line-progress", "1");
      levelItems.forEach((item) => item.classList.add("is-reached"));
      return;
    }
    const rect = nivelesList.getBoundingClientRect();
    const anchor = window.innerHeight * 0.65;
    const progress = rect.height > 0 ? Math.min(1, Math.max(0, (anchor - rect.top) / rect.height)) : 0;
    nivelesList.style.setProperty("--line-progress", progress.toFixed(4));
    levelItems.forEach((item) => {
      const dot = item.querySelector(".nivel-dot");
      if (!dot) return;
      const dotRect = dot.getBoundingClientRect();
      item.classList.toggle("is-reached", anchor >= dotRect.top + dotRect.height / 2);
    });
  }
  function scheduleNivelesLine() {
    if (!lineRaf) lineRaf = requestAnimationFrame(updateNivelesLine);
  }
  window.addEventListener("scroll", scheduleNivelesLine, { passive: true });
  window.addEventListener("resize", scheduleNivelesLine, { passive: true });
  reducedMotion.addEventListener("change", updateNivelesLine);
  updateNivelesLine();
}

/* ---------- Contadores de cifras (rápidos y sin congelarse) ---------- */
const statValues = document.querySelectorAll(".stat-value[data-count]");
function formatStat(element, value) {
  element.textContent = `${element.dataset.prefix}${value}${element.dataset.suffix}`;
}
function countUp(element) {
  const target = Number(element.dataset.count);
  const duration = 850;
  const start = performance.now();
  function stepFrame(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    formatStat(element, progress < 1 ? Math.round(target * eased) : target);
    if (progress < 1) {
      requestAnimationFrame(stepFrame);
    } else {
      element.classList.add("is-counted");
    }
  }
  requestAnimationFrame(stepFrame);
}
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      statObserver.unobserve(entry.target);
    });
  }, { threshold: 0.3 });
  statValues.forEach((element) => {
    statObserver.observe(element);
  });
}

/* ---------- Encabezado: progreso de lectura ---------- */
const siteHeader = document.querySelector(".site-header");
let headerRaf = 0;
function updateHeader() {
  headerRaf = 0;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  siteHeader.classList.toggle("is-scrolled", window.scrollY > 12);
  siteHeader.style.setProperty("--progress", max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : "0");
}
function scheduleHeader() {
  if (!headerRaf) headerRaf = requestAnimationFrame(updateHeader);
}
window.addEventListener("scroll", scheduleHeader, { passive: true });
window.addEventListener("resize", scheduleHeader, { passive: true });
updateHeader();

/* ---------- Aparición suave (solo elementos bajo el viewport) ---------- */
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const revealGroups = [
    [".niveles-head"], [".numbers-head"], [".stat", 0.06], [".motto-triptych"], [".motto-panel", 0.09],
    [".proposal-head"], [".proposal-stage"], [".pillars-accordion details", 0.05],
    [".workshops-head"], [".workshop-card", 0.05], [".workshops-footer"], [".gallery-head"],
    [".journey-head"], [".step-card", 0.08], [".voice-card", 0.06],
    [".admission-copy"], [".admission-points li", 0.07], [".admission-card"]
  ];
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -3% 0px" });

  revealGroups.forEach(([selector, stagger = 0]) => {
    document.querySelectorAll(selector).forEach((element, index) => {
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight) return;
      element.classList.add("reveal", "is-ready");
      if (stagger) element.style.setProperty("--d", `${(index * stagger).toFixed(2)}s`);
      revealObserver.observe(element);
    });
  });
}

/* ---------- Tríptico del lema institucional ---------- */
const mottoTriptych = document.querySelector(".motto-triptych");
if (mottoTriptych) {
  const mottoPanels = Array.from(mottoTriptych.querySelectorAll(".motto-panel"));
  const mottoWords = Array.from(mottoTriptych.querySelectorAll("[data-pillar-word]"));

  function activatePillar(pillar) {
    if (!pillar) return;
    mottoTriptych.dataset.activePillar = pillar;
    mottoPanels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.pillar === pillar);
    });
    mottoWords.forEach((word) => {
      word.classList.toggle("is-lit", word.dataset.pillarWord === pillar);
    });
  }

  mottoPanels.forEach((panel) => {
    panel.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") activatePillar(panel.dataset.pillar);
    });
    panel.addEventListener("focusin", () => activatePillar(panel.dataset.pillar));
    panel.addEventListener("click", () => activatePillar(panel.dataset.pillar));
  });
}

/* ---------- Explorador interactivo de talleres ---------- */
const workshopsSection = document.querySelector("#talleres");
if (workshopsSection) {
  const filterButtons = Array.from(workshopsSection.querySelectorAll(".workshop-filter"));
  const workshopCards = Array.from(workshopsSection.querySelectorAll(".workshop-card"));
  let cardAnimations = [];

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter || "all";
      filterButtons.forEach((other) => other.setAttribute("aria-pressed", String(other === btn)));

      cardAnimations.forEach((anim) => anim.cancel());
      cardAnimations = [];

      const visibleCards = [];
      workshopCards.forEach((card) => {
        const show = filter === "all" || card.dataset.category === filter;
        card.hidden = !show;
        if (show) visibleCards.push(card);
      });

      if (!reducedMotion.matches) {
        visibleCards.forEach((card, idx) => {
          const anim = card.animate(
            [{ opacity: 0, transform: "translateY(14px) scale(.97)" }, { opacity: 1, transform: "none" }],
            { duration: 360, delay: idx * 48, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }
          );
          cardAnimations.push(anim);
        });
      }
    });
  });

  workshopsSection.addEventListener("click", (event) => {
    const cardBtn = event.target.closest("[data-workshop-src]");
    if (!cardBtn) return;
    const visibleButtons = workshopCards
      .filter((card) => !card.hidden)
      .map((card) => card.querySelector("[data-workshop-src]"))
      .filter(Boolean);
    const items = visibleButtons.map((itemBtn) => {
      const img = itemBtn.querySelector("img");
      return {
        src: itemBtn.dataset.workshopSrc || img?.getAttribute("src") || "",
        caption: itemBtn.dataset.workshopCaption || img?.alt || "",
        alt: img?.alt || ""
      };
    });
    const clickedIdx = visibleButtons.indexOf(cardBtn);
    openLightboxCollection(items, clickedIdx >= 0 ? clickedIdx : 0);
  });
}

/* ---------- Inclinación 3D sutil en fotos de niveles, talleres y galería (solo mouse) ---------- */
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const tiltVars = ["--rx", "--ry", "--gx", "--gy"];

function applyCardTilt(element, event, range = 7) {
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  element.classList.add("is-tilting");
  element.style.setProperty("--ry", `${((x - 0.5) * range).toFixed(2)}deg`);
  element.style.setProperty("--rx", `${((0.5 - y) * range).toFixed(2)}deg`);
  element.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
  element.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
}

function resetCardTilt(element) {
  if (!element) return;
  element.classList.remove("is-tilting");
  tiltVars.forEach((name) => element.style.removeProperty(name));
}

/* ---------- Capas de profundidad (parallax suave) y progreso horizontal de Proceso ---------- */
const parallaxLayers = Array.from(document.querySelectorAll("[data-parallax]"));
const stepsGrid = document.querySelector(".steps-grid");
if (parallaxLayers.length || stepsGrid) {
  let depthRaf = 0;
  function updateDepthEffects() {
    depthRaf = 0;
    const vh = window.innerHeight;
    if (reducedMotion.matches) {
      parallaxLayers.forEach((layer) => layer.style.setProperty("--py", "0px"));
      if (stepsGrid) stepsGrid.style.setProperty("--steps-progress", "1");
      return;
    }
    parallaxLayers.forEach((layer) => {
      const host = layer.parentElement;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > vh + 80) return;
      const speed = Number(layer.dataset.parallax) || 0.14;
      const centerOffset = (rect.top + rect.height / 2) - vh / 2;
      const shift = Math.max(-64, Math.min(64, -centerOffset * speed));
      layer.style.setProperty("--py", `${shift.toFixed(1)}px`);
    });
    if (stepsGrid) {
      const rect = stepsGrid.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (vh * 0.55)));
      stepsGrid.style.setProperty("--steps-progress", progress.toFixed(4));
    }
  }
  function scheduleDepth() {
    if (!depthRaf) depthRaf = requestAnimationFrame(updateDepthEffects);
  }
  window.addEventListener("scroll", scheduleDepth, { passive: true });
  window.addEventListener("resize", scheduleDepth, { passive: true });
  reducedMotion.addEventListener("change", updateDepthEffects);
  updateDepthEffects();
}

document.querySelectorAll(".nivel-media, .workshop-card-btn").forEach((media) => {
  media.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || reducedMotion.matches || media.closest(".is-pending")) return;
    applyCardTilt(media, event, 7);
  });
  media.addEventListener("pointerleave", () => resetCardTilt(media));
});

document.querySelectorAll(".stat, .step-card, .proposal-stage").forEach((card) => {
  const range = card.classList.contains("proposal-stage") ? 4 : 5;
  card.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || reducedMotion.matches) return;
    applyCardTilt(card, event, range);
  });
  card.addEventListener("pointerleave", () => resetCardTilt(card));
});

if (gallery) {
  let activeTiltTile = null;
  gallery.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || reducedMotion.matches || gallery.classList.contains("is-dragging")) {
      resetCardTilt(activeTiltTile);
      activeTiltTile = null;
      return;
    }
    const tile = event.target.closest(".tile");
    if (tile !== activeTiltTile) {
      resetCardTilt(activeTiltTile);
      activeTiltTile = tile;
    }
    if (tile) applyCardTilt(tile, event, 6);
  });
  const clearTileTilt = () => {
    resetCardTilt(activeTiltTile);
    activeTiltTile = null;
  };
  gallery.addEventListener("pointerleave", clearTileTilt);
  gallery.addEventListener("pointerdown", clearTileTilt);
}

/* ---------- WhatsApp flotante: se oculta mientras el formulario está a la vista ---------- */
const whatsappFloat = document.querySelector(".whatsapp-float");
const admissionSection = document.querySelector("#admision");
if (whatsappFloat && admissionSection && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    whatsappFloat.classList.toggle("is-hidden", entry.isIntersecting);
  }, { threshold: 0.15 }).observe(admissionSection);
}
