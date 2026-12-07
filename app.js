"use strict";

const menu = document.querySelector("#navegacion");
const menuToggle = document.querySelector(".menu-toggle");
function showMenu(open) {
  menu.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  menuToggle.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
}
menuToggle.addEventListener("click", () => showMenu(!menu.classList.contains("open")));
menu.addEventListener("click", () => showMenu(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    showMenu(false);
    menuToggle.focus();
  }
});
document.addEventListener("click", (event) => {
  if (!event.target.closest(".site-header")) showMenu(false);
});

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const hero = document.querySelector(".hero");
const heroSlides = Array.from(hero.querySelectorAll(".hero-slide"));
const heroTabs = Array.from(hero.querySelectorAll(".hero-tab"));
const heroControls = document.querySelector("#hero-controls");
const heroPlay = document.querySelector("#hero-play");
const heroStatus = document.querySelector("#hero-status");
let heroIndex = 0;
let heroPlaying = !reducedMotion.matches;
let heroVisible = false;
let heroProgress;

function syncHeroPlayback() {
  const label = heroPlaying ? "Pausar la portada" : "Reproducir la portada";
  heroPlay.setAttribute("aria-label", label);
  heroPlay.title = label;
  heroPlay.querySelector("use").setAttribute("href", heroPlaying ? "#i-pause" : "#i-play");

  const canPlay = heroPlaying && heroVisible && !document.hidden;
  if (!canPlay) {
    heroProgress?.pause();
    return;
  }

  if (!heroProgress) {
    const indicator = heroTabs[heroIndex].querySelector(".hero-track > span");
    heroProgress = indicator.animate(
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration: 9000, fill: "both" }
    );
    heroProgress.onfinish = () => showHeroSlide(heroIndex + 1);
  }
  heroProgress.play();
}

function showHeroSlide(index, manual = false) {
  heroProgress?.cancel();
  heroProgress = undefined;
  heroSlides[heroIndex].hidden = true;
  heroTabs[heroIndex].setAttribute("aria-current", "false");
  heroIndex = (index + heroSlides.length) % heroSlides.length;
  heroSlides[heroIndex].hidden = false;
  heroTabs[heroIndex].setAttribute("aria-current", "true");
  if (manual) {
    heroPlaying = false;
    heroStatus.textContent = heroSlides[heroIndex].getAttribute("aria-label");
  }
  syncHeroPlayback();
}

heroTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => showHeroSlide(index, true));
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    showHeroSlide(index + (event.key === "ArrowRight" ? 1 : -1), true);
    heroTabs[heroIndex].focus();
  });
});
document.querySelector("#hero-next").addEventListener("click", () => showHeroSlide(heroIndex + 1, true));
heroPlay.addEventListener("click", () => {
  heroPlaying = !heroPlaying;
  syncHeroPlayback();
});
document.addEventListener("visibilitychange", syncHeroPlayback);
reducedMotion.addEventListener("change", () => {
  heroPlaying = !reducedMotion.matches;
  syncHeroPlayback();
});
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  syncHeroPlayback();
}, { threshold: 0.25 }).observe(hero);
heroControls.hidden = false;
syncHeroPlayback();

const gallery = document.querySelector("#galeria");
const gallerySpeed = 28;
const rows = Array.from(gallery.querySelectorAll(".gallery-row"), (element, index) => {
  const track = element.querySelector(".gallery-track");
  return { element, track, originals: Array.from(track.children), copies: 1, length: 0, edges: [0], offset: 0, target: null, direction: index % 2 ? -1 : 1 };
});
let playing = !reducedMotion.matches;
let visible = false;
let hovered = false;
let pace = playing ? 1 : 0;
let frame = 0;
let lastTime = 0;
let drag = null;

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
    clone.querySelector("img").alt = "";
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
  const moving = playing && !hovered && !drag && !gallery.matches(":focus-visible");
  pace += ((moving ? 1 : 0) - pace) * Math.min(1, seconds * 4);
  rows.forEach((row) => {
    if (drag?.row === row) {
      // La posición la controla el arrastre.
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
  drag = { row, id: event.pointerId, x: event.clientX, start: row.target ?? row.offset };
  row.target = null;
  gallery.setPointerCapture(event.pointerId);
  gallery.classList.add("is-dragging");
});
gallery.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  drag.row.offset = drag.start + drag.x - event.clientX;
  render(drag.row);
});
gallery.addEventListener("lostpointercapture", () => {
  drag = null;
  gallery.classList.remove("is-dragging");
});
rows.forEach((row) => {
  row.originals.forEach((tile) => tile.querySelector("img").addEventListener("load", () => measure(row), { once: true }));
});
new ResizeObserver(() => rows.forEach(measure)).observe(gallery);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncLoop();
}, { threshold: 0.1 }).observe(gallery);
reducedMotion.addEventListener("change", () => {
  playing = !reducedMotion.matches;
});
document.addEventListener("visibilitychange", syncLoop);
rows.forEach(measure);

const admissionForm = document.querySelector("#admission-form");
const formSteps = admissionForm.querySelectorAll(".form-step");
const formSuccess = document.querySelector("#form-success");
const levelSelect = document.querySelector("#nivel");
const gradeSelect = document.querySelector("#grado");
const stepTitles = ["Datos del apoderado", "Datos del estudiante"];
const gradesByLevel = {
  Inicial: ["3 años", "4 años", "5 años"],
  Primaria: ["1.º grado", "2.º grado", "3.º grado", "4.º grado", "5.º grado", "6.º grado"],
  Secundaria: ["1.º grado", "2.º grado", "3.º grado", "4.º grado", "5.º grado"]
};
let currentStep = 1;

function cleanPhone(value) {
  return value.replace(/\D/g, "");
}
function fieldIsValid(control) {
  if (control.type === "checkbox") return control.checked;
  if (control.id === "celular") return /^9\d{8}$/.test(cleanPhone(control.value));
  if (control.type === "email") return control.value.trim() === "" || control.checkValidity();
  if (control.required) return control.value.trim() !== "";
  return true;
}
function showFieldState(control, valid) {
  const wrapper = control.closest(".field, .consent");
  wrapper.classList.toggle("is-invalid", !valid);
  control.setAttribute("aria-invalid", String(!valid));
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
function showStep(step) {
  currentStep = step;
  formSteps.forEach((fieldset) => {
    fieldset.hidden = Number(fieldset.dataset.step) !== step;
  });
  document.querySelector("#form-step-number").textContent = step;
  document.querySelector("#form-step-title").textContent = stepTitles[step - 1];
  document.querySelector("#form-step-count").textContent = `Paso ${step} de ${stepTitles.length}`;
  document.querySelector("#form-bar").style.width = `${(step / stepTitles.length) * 100}%`;
  formSteps[step - 1].querySelector("input, select").focus();
}
function syncSelectState(select) {
  select.classList.toggle("has-value", select.value !== "");
}
function populateGrades() {
  const emptyOption = new Option("", "", true, true);
  emptyOption.hidden = true;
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
  syncSelectState(gradeSelect);
}
admissionForm.querySelectorAll("input, select").forEach((control) => {
  const eventName = control.type === "checkbox" || control.tagName === "SELECT" ? "change" : "input";
  control.addEventListener(eventName, () => {
    if (control.tagName === "SELECT") syncSelectState(control);
    if (control.closest(".is-invalid")) showFieldState(control, fieldIsValid(control));
  });
  control.addEventListener("blur", () => {
    if (control.type !== "checkbox" && control.value.trim() !== "") showFieldState(control, fieldIsValid(control));
  });
});
document.querySelector("#celular").addEventListener("input", (event) => {
  const digits = cleanPhone(event.target.value).slice(0, 9);
  event.target.value = digits.replace(/^(\d{3})(\d{1,3})?(\d{1,3})?$/, (match, a, b, c) => [a, b, c].filter(Boolean).join(" "));
});
levelSelect.addEventListener("change", () => {
  syncSelectState(levelSelect);
  populateGrades();
  gradeSelect.closest(".field").classList.remove("is-invalid");
});
populateGrades();
document.querySelector("#form-next").addEventListener("click", () => {
  if (validateStep(1)) showStep(2);
});
document.querySelector("#form-back").addEventListener("click", () => showStep(1));

// Punto de conexión: aquí se enviarán los datos al servicio que use el colegio
// (correo, hoja de cálculo, CRM o WhatsApp). Por ahora no se envían a ningún lado.
async function submitRegistration(registration) {
  return registration;
}

admissionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (currentStep === 1) {
    if (validateStep(1)) showStep(2);
    return;
  }
  if (!validateStep(2)) return;
  const submitButton = admissionForm.querySelector('button[type="submit"]');
  const data = Object.fromEntries(new FormData(admissionForm));
  data.celular = cleanPhone(data.celular);
  submitButton.disabled = true;
  try {
    await submitRegistration(data);
    document.querySelector("#form-success-title").textContent = `¡Gracias, ${data.nombre.trim()}!`;
    const levelInfo = [data.nivel, data.grado].filter(Boolean).join(" · ");
    const forLevel = levelInfo ? ` para ${levelInfo}` : "";
    document.querySelector("#form-success-text").textContent =
      `Registramos a ${data.estudiante.trim()}${forLevel}. Nuestro equipo de admisión se comunicará contigo al ${data.celular.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")}.`;
    admissionForm.hidden = true;
    formSuccess.hidden = false;
    formSuccess.focus();
  } finally {
    submitButton.disabled = false;
  }
});
document.querySelector("#form-reset").addEventListener("click", () => {
  const guardian = ["nombre", "apellido", "celular", "nivel"].map((id) => [id, document.querySelector(`#${id}`).value]);
  admissionForm.reset();
  guardian.forEach(([id, value]) => { document.querySelector(`#${id}`).value = value; });
  syncSelectState(levelSelect);
  document.querySelector("#consentimiento").checked = true;
  populateGrades();
  formSuccess.hidden = true;
  admissionForm.hidden = false;
  showStep(2);
});

const nivelesList = document.querySelector(".niveles-list");
const levelItems = document.querySelectorAll(".nivel");
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const revealLevels = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove("is-pending");
      revealLevels.unobserve(entry.target);
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
  levelItems.forEach((item) => {
    item.classList.add("is-pending");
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
    const anchor = window.innerHeight * 0.62;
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

const statValues = document.querySelectorAll(".stat-value[data-count]");
function formatStat(element, value) {
  element.textContent = `${element.dataset.prefix}${value}${element.dataset.suffix}`;
}
function countUp(element) {
  const target = Number(element.dataset.count);
  const duration = 1800;
  const start = performance.now();
  function frame(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    formatStat(element, Math.round(target * eased));
    if (progress < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      statObserver.unobserve(entry.target);
    });
  }, { threshold: 0.6 });
  statValues.forEach((element) => {
    formatStat(element, 0);
    statObserver.observe(element);
  });
}

// Encabezado: se compacta al desplazarse y muestra una barra de progreso de lectura.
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

// Aparición suave de los bloques al entrar en pantalla.
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const revealGroups = [
    [".niveles-head"], [".numbers-head"], [".stat", 0.1], [".gallery-head"],
    [".proposal-intro"], [".areas details", 0.08], [".areas h3"],
    [".admission-copy"], [".admission-card"], [".footer-top"], [".footer-grid > *", 0.08]
  ];
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  revealGroups.forEach(([selector, stagger = 0]) => {
    document.querySelectorAll(selector).forEach((element, index) => {
      element.classList.add("reveal");
      if (stagger) element.style.setProperty("--d", `${(index * stagger).toFixed(2)}s`);
      revealObserver.observe(element);
    });
  });
}

// Inclinación 3D con brillo en las fotos de los niveles (solo con mouse).
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
document.querySelectorAll(".nivel-media").forEach((media) => {
  media.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || reducedMotion.matches || media.closest(".is-pending")) return;
    const rect = media.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    media.classList.add("is-tilting");
    media.style.setProperty("--ry", `${((x - 0.5) * 9).toFixed(2)}deg`);
    media.style.setProperty("--rx", `${((0.5 - y) * 9).toFixed(2)}deg`);
    media.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    media.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  });
  media.addEventListener("pointerleave", () => {
    media.classList.remove("is-tilting");
    ["--rx", "--ry", "--gx", "--gy"].forEach((name) => media.style.removeProperty(name));
  });
});
