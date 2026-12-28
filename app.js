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
  if (menu?.classList.contains("open") && (!event.target.closest(".site-header") || event.target.matches(".site-header"))) {
    showMenu(false);
  }
});

/* ---------- Cerrar la foto ampliada tocando fuera, en navegadores sin closedby ---------- */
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

/* ---------- Carrusel de portada ---------- */
const hero = document.querySelector(".hero");
const siteHeader = document.querySelector(".site-header");
const heroTicker = document.querySelector(".ticker-shell");
const heroSlidesWrap = hero.querySelector(".hero-slides");
const heroSlides = Array.from(hero.querySelectorAll(".hero-slide"));
const heroTabs = Array.from(hero.querySelectorAll(".hero-tab"));
const heroControls = document.querySelector("#hero-controls");
const heroStatus = document.querySelector("#hero-status");
let heroIndex = 0;
let heroHeld = false;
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
  // Sin botón de pausa: se detiene al pasar el mouse por los nombres o al llegar con el teclado,
  // y no avanza sola si la persona pidió menos movimiento.
  const focused = Boolean(hero.querySelector(":focus-visible"));
  const canPlay = !heroHeld && !focused && !reducedMotion.matches && heroVisible && !document.hidden;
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
  nextSlide.hidden = false;
  const focusedControl = heroControls.contains(document.activeElement) ? document.activeElement : null;
  nextSlide.append(heroControls);
  focusedControl?.focus({ preventScroll: true });

  syncHeroTabs();
  preloadHeroSlide(heroIndex);

  if (manual) {
    heroStatus.textContent = nextSlide.getAttribute("aria-label") || "";
  }

  if (reducedMotion.matches) {
    prevSlide.hidden = true;
    syncHeroPlayback();
    return;
  }

  prevSlide.hidden = false;
  prevSlide.classList.add("is-leaving");
  nextSlide.classList.add("is-entering");

  const mobile = window.matchMedia("(max-width: 860px)").matches;
  const fromClip = mobile ? "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)" : "polygon(100% 0%, 100% 0%, 115% 100%, 115% 100%)";
  const toClip = mobile ? "polygon(0% 0%, 100% 0%, 100% 100%, 0% 92%)" : "polygon(0% 0%, 100% 0%, 100% 100%, 15% 100%)";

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

  nextSlide.querySelectorAll(".hero-text, .hero-actions").forEach((block, blockIdx) => {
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

heroControls.addEventListener("pointerover", (event) => {
  if (event.pointerType !== "mouse") return;
  heroHeld = true;
  syncHeroPlayback();
});
heroControls.addEventListener("pointerleave", () => {
  heroHeld = false;
  syncHeroPlayback();
});
hero.addEventListener("focusin", syncHeroPlayback);
hero.addEventListener("focusout", () => setTimeout(syncHeroPlayback));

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
heroSlides[heroIndex].append(heroControls);
heroControls.hidden = false;
const heroResizeObserver = new ResizeObserver(() => {
  const surroundingHeight = siteHeader.getBoundingClientRect().height + heroTicker.getBoundingClientRect().height;
  heroSlidesWrap.style.setProperty("--hero-surrounding-height", `${surroundingHeight}px`);
  heroSlidesWrap.style.setProperty("--hero-dock-height", `${heroControls.getBoundingClientRect().height}px`);
});
[siteHeader, heroTicker, heroControls].forEach((element) => heroResizeObserver.observe(element));
syncHeroPlayback();

/* ---------- Propuesta educativa: foto y tema van siempre juntos ---------- */
// Computadora: una foto grande y la lista; el tema cambia al bajar. Celular: tarjetas con su foto que se pasan de lado.
const proposalScrolly = document.querySelector("#proposal-scrolly");
const proposalSticky = document.querySelector(".proposal-sticky");
const proposalStage = document.querySelector(".proposal-stage");
const proposalPhoto = document.querySelector("#proposal-photo");
const proposalPhotoPrev = document.querySelector("#proposal-photo-prev");
const proposalZoom = document.querySelector("#proposal-zoom");
const proposalSegments = Array.from(document.querySelectorAll(".proposal-seg"));
const pillarsTrack = document.querySelector("#pilares");

if (pillarsTrack && proposalPhoto && proposalStage) {
  const pillars = Array.from(pillarsTrack.querySelectorAll(".pillar"));
  const wideLayout = window.matchMedia("(min-width: 981px)");
  let activePillar = 0;
  let photoAnim = null;
  let scrollLockUntil = 0;
  let proposalRaf = 0;

  function syncSegments(index, activeFill = 1) {
    proposalSegments.forEach((seg, idx) => {
      seg.setAttribute("aria-current", String(idx === index));
      seg.style.setProperty("--seg-fill", (idx < index ? 1 : idx === index ? activeFill : 0).toFixed(4));
    });
  }

  function showStagePhoto(pillar) {
    const img = pillar.querySelector(".pillar-photo");
    proposalStage.dataset.accent = pillar.dataset.accent;
    if (proposalPhoto.getAttribute("src") === img.dataset.photo) return;
    photoAnim?.cancel();
    proposalPhotoPrev.src = proposalPhoto.src;
    proposalPhotoPrev.hidden = reducedMotion.matches;
    proposalPhoto.src = img.dataset.photo;
    proposalPhoto.alt = img.alt;
    if (reducedMotion.matches) return;
    photoAnim = proposalPhoto.animate(
      [{ clipPath: "inset(0 0 100% 0)", transform: "scale(1.06)" }, { clipPath: "inset(0 0 0% 0)", transform: "scale(1)" }],
      { duration: 520, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }
    );
    photoAnim.onfinish = () => { proposalPhotoPrev.hidden = true; };
  }

  function showPillar(index, activeFill = 1) {
    if (index !== activePillar) {
      activePillar = index;
      pillars.forEach((pillar, idx) => pillar.classList.toggle("is-active", idx === index));
      syncPillarButtons();
      showStagePhoto(pillars[index]);
    }
    syncSegments(index, activeFill);
  }

  // En celular todos los textos están a la vista, así que los títulos no abren ni cierran nada.
  function syncPillarButtons() {
    pillars.forEach((pillar, idx) => {
      const button = pillar.querySelector(".pillar-toggle");
      if (wideLayout.matches) button.setAttribute("aria-expanded", String(idx === activePillar));
      else button.removeAttribute("aria-expanded");
    });
  }

  // Tramo en el que el título, la foto y la lista quedan quietos: ahí avanzan los cuatro temas.
  function pinnedRange() {
    const top = parseFloat(getComputedStyle(proposalSticky).top) || 0;
    return {
      start: window.scrollY + proposalScrolly.getBoundingClientRect().top - top,
      length: proposalScrolly.offsetHeight - proposalSticky.offsetHeight
    };
  }

  function choosePillar(index) {
    const behavior = reducedMotion.matches ? "auto" : "smooth";
    if (!wideLayout.matches) {
      const left = pillars[index].offsetLeft - pillars[0].offsetLeft;
      pillarsTrack.scrollTo({ left, behavior });
      return;
    }
    scrollLockUntil = performance.now() + 850;
    showPillar(index);
    const { start, length } = pinnedRange();
    if (length <= 60) return;
    window.scrollTo({ top: start + ((index + 0.35) / pillars.length) * length, behavior });
  }
  pillars.forEach((pillar, idx) => pillar.querySelector(".pillar-toggle").addEventListener("click", () => choosePillar(idx)));
  proposalSegments.forEach((seg, idx) => seg.addEventListener("click", () => choosePillar(idx)));

  proposalZoom?.addEventListener("click", () => {
    openLightboxCollection(pillars.map((pillar) => {
      const img = pillar.querySelector(".pillar-photo");
      return { src: img.dataset.photo, alt: img.alt };
    }), activePillar);
  });

  function updateProposal() {
    proposalRaf = 0;
    if (!wideLayout.matches) {
      const max = pillarsTrack.scrollWidth - pillarsTrack.clientWidth;
      showPillar(max > 0 ? Math.round((pillarsTrack.scrollLeft / max) * (pillars.length - 1)) : 0);
      return;
    }
    if (reducedMotion.matches || performance.now() < scrollLockUntil) return;
    const { start, length } = pinnedRange();
    if (length <= 60) return;
    const scaled = Math.min(1, Math.max(0, (window.scrollY - start) / length)) * pillars.length;
    const index = Math.min(pillars.length - 1, Math.floor(scaled));
    showPillar(index, Math.min(1, Math.max(0.18, scaled - index)));
  }
  function scheduleProposal() {
    if (!proposalRaf) proposalRaf = requestAnimationFrame(updateProposal);
  }
  window.addEventListener("scroll", scheduleProposal, { passive: true });
  window.addEventListener("resize", scheduleProposal, { passive: true });
  pillarsTrack.addEventListener("scroll", scheduleProposal, { passive: true });
  wideLayout.addEventListener("change", () => {
    syncPillarButtons();
    scheduleProposal();
  });
  pillarsTrack.classList.add("is-ready");
  syncPillarButtons();
  syncSegments(0, wideLayout.matches ? 0.35 : 1);

  // En computadora, las cuatro fotos grandes se cargan al acercarse la sección.
  const preloadPhotos = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    preloadPhotos.disconnect();
    if (wideLayout.matches) pillars.forEach((pillar) => { new Image().src = pillar.querySelector(".pillar-photo").dataset.photo; });
  }, { rootMargin: "320px" });
  preloadPhotos.observe(proposalScrolly);
}

/* ---------- Galería horizontal y foto ampliada (<dialog>) ---------- */
const gallery = document.querySelector("#galeria");
const lightbox = document.querySelector("#lightbox-dialog");
const lightboxImg = document.querySelector("#lightbox-img");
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
});
document.addEventListener("visibilitychange", syncLoop);
rows.forEach(measure);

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
// El menú marca la sección que está a la altura de lectura; entre secciones sin enlace no marca nada.
const navTargets = Array.from(document.querySelectorAll('#navegacion a[href^="#"]'))
  .map((link) => ({ link, section: document.querySelector(link.getAttribute("href")) }))
  .filter(({ section }) => section);
function markCurrentSection() {
  const line = window.innerHeight * 0.4;
  navTargets.forEach(({ link, section }) => {
    const rect = section.getBoundingClientRect();
    if (rect.top <= line && rect.bottom > line) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
}

let headerRaf = 0;
function updateHeader() {
  headerRaf = 0;
  markCurrentSection();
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
    [".niveles-head"], [".nivel", 0.08], [".numbers-head"], [".stat", 0.06],
    [".proposal-head"], [".proposal-stage"], [".workshops-head"], [".workshop", 0.05], [".gallery-head"],
    [".journey-head"]
  ];
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      element.classList.add("is-in");
      revealObserver.unobserve(element);
      // Al terminar se quitan las clases, para que el efecto del cursor use su propia transición.
      element.addEventListener("transitionend", function done(event) {
        if (event.target !== element || event.propertyName !== "opacity") return;
        element.removeEventListener("transitionend", done);
        element.classList.remove("reveal", "is-ready", "is-in");
      });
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

/* ---------- Efectos que se repiten cada vez que se ven: títulos con sol, pasos y vacante ---------- */
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  function replayWhenSeen(selector, ready, on, options) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) entry.target.classList.remove(on);
        else if (entry.intersectionRatio >= options.ratio) entry.target.classList.add(on);
      });
    }, { threshold: [0, options.ratio], rootMargin: options.margin || "0px" });
    document.querySelectorAll(selector).forEach((element) => {
      element.classList.add(ready);
      observer.observe(element);
    });
  }
  replayWhenSeen(".steps, .admission", "is-ready", "is-in", { ratio: 0.35 });
  replayWhenSeen(
    ".niveles-head, .numbers-head, .proposal-head-title, .workshops-head, .gallery-head, .journey-head",
    "sun-ready", "sun-on", { ratio: 0.6, margin: "0px 0px -8% 0px" }
  );
}

/* ---------- Talleres y niveles: ampliar foto ---------- */
const workshopButtons = Array.from(document.querySelectorAll("[data-workshop-src]"));
const workshopItems = workshopButtons.map((button) => ({
  src: button.dataset.workshopSrc,
  alt: button.querySelector("img")?.alt || ""
}));
workshopButtons.forEach((button, index) => button.addEventListener("click", () => openLightboxCollection(workshopItems, index)));

const levelButtons = Array.from(document.querySelectorAll(".nivel-zoom"));
const levelItems = levelButtons.map((button) => ({
  src: button.dataset.photo,
  alt: button.closest("figure").querySelector("img").alt
}));
levelButtons.forEach((button, index) => button.addEventListener("click", () => openLightboxCollection(levelItems, index)));

/* ---------- Inclinación 3D sutil y luz bajo el cursor en fotos y cifras (solo mouse) ---------- */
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

/* ---------- Capas de profundidad (parallax suave) ---------- */
const parallaxLayers = Array.from(document.querySelectorAll("[data-parallax]"));
if (parallaxLayers.length) {
  let depthRaf = 0;
  function updateDepthEffects() {
    depthRaf = 0;
    const vh = window.innerHeight;
    if (reducedMotion.matches) {
      parallaxLayers.forEach((layer) => layer.style.setProperty("--py", "0px"));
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
  }
  function scheduleDepth() {
    if (!depthRaf) depthRaf = requestAnimationFrame(updateDepthEffects);
  }
  window.addEventListener("scroll", scheduleDepth, { passive: true });
  window.addEventListener("resize", scheduleDepth, { passive: true });
  reducedMotion.addEventListener("change", updateDepthEffects);
  updateDepthEffects();
}

document.querySelectorAll(".stat, .proposal-stage, .nivel, .workshop-btn").forEach((card) => {
  const range = card.matches(".proposal-stage, .nivel") ? 4 : 6;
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

/* ---------- WhatsApp flotante: se oculta mientras los botones de admisión están a la vista ---------- */
const whatsappFloat = document.querySelector(".whatsapp-float");
const admissionSection = document.querySelector("#admision");
if (whatsappFloat && admissionSection && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    whatsappFloat.classList.toggle("is-hidden", entry.isIntersecting);
  }, { threshold: 0.15 }).observe(admissionSection);
}
