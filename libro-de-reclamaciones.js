"use strict";

// La intranet recibe los reclamos. Vacía, el formulario queda deshabilitado.
const RECLAMACIONES_ENDPOINT = "https://asistenciaescolar-production-4d240145.up.railway.app/api/reclamaciones";

const libroFormulario = document.querySelector("#libro-formulario");
const libroEnviar = document.querySelector("#libro-enviar");
const libroError = document.querySelector("#libro-error");
const libroDisponibilidad = document.querySelector("#libro-disponibilidad");
const libroEstudiante = document.querySelector("#libro-estudiante");
const libroApoderado = document.querySelector("#libro-apoderado");
const libroTipoDocumento = document.querySelector("#libro-tipo-documento");
const libroDocumento = document.querySelector("#libro-documento");
const libroRepresentacion = document.querySelector("#libro-representacion");
const libroConstancia = document.querySelector("#libro-constancia");
const libroEncabezado = document.querySelector("#libro-encabezado");
const libroRegistroFecha = document.querySelector("#libro-registro-fecha");
const libroFechaOpciones = { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" };
const libroFechaFormato = new Intl.DateTimeFormat("es-PE", {
  ...libroFechaOpciones, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
});
const libroMontoFormato = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const mensajesCorreo = {
  sin_correo: "Guarda esta constancia ahora: no se envía una copia por correo.",
  enviado: "Se envió una copia de la constancia al correo que indicaste.",
  pendiente: "La copia por correo está pendiente. Puedes imprimir o guardar la constancia ahora.",
  fallido: "El envío por correo falló. Puedes imprimir o guardar la constancia ahora."
};
let libroEnviando = false;
let ultimoIntento;

function actualizarRepresentacion() {
  for (const [seccion, opcion] of [[libroEstudiante, "estudiante"], [libroApoderado, "menor"]]) {
    const corresponde = libroRepresentacion.value === opcion;
    seccion.hidden = !corresponde;
    seccion.disabled = !corresponde;
  }
}

function actualizarDocumento() {
  const esDni = libroTipoDocumento.value === "DNI";
  libroDocumento.inputMode = esDni ? "numeric" : "text";
  if (esDni) {
    libroDocumento.pattern = "[0-9]{8}";
    libroDocumento.title = "Ingresa los 8 dígitos del DNI.";
  } else {
    libroDocumento.removeAttribute("pattern");
    libroDocumento.removeAttribute("title");
  }
}

function agregarDatosConstancia(contenedor, titulo, datos) {
  const seccion = document.createElement("section");
  const encabezado = document.createElement("h3");
  const lista = document.createElement("dl");
  seccion.className = "libro-datos";
  encabezado.textContent = titulo;

  for (const [etiqueta, valor] of datos) {
    const fila = document.createElement("div");
    const termino = document.createElement("dt");
    const descripcion = document.createElement("dd");
    termino.textContent = etiqueta;
    descripcion.textContent = valor;
    fila.append(termino, descripcion);
    lista.append(fila);
  }

  seccion.append(encabezado, lista);
  contenedor.append(seccion);
}

function mostrarConstancia(registro, datos) {
  document.querySelector("#libro-registro-codigo").textContent = registro.correlativo;
  libroRegistroFecha.textContent = libroFechaFormato.format(new Date(registro.registradoEn));
  document.querySelector("#libro-registro-nota").hidden = true;
  if (/^\d{4}-\d{2}-\d{2}$/.test(registro.venceEn)) {
    document.querySelector("#libro-constancia-plazo").textContent = `Pendiente de atención. El colegio debe responder por escrito hasta el ${registro.venceEn.split("-").reverse().join("/")} (15 días hábiles).`;
  }
  document.querySelector("#libro-constancia-correo").textContent = mensajesCorreo[registro.estadoCorreo];

  const contenedor = document.querySelector("#libro-constancia-datos");
  contenedor.replaceChildren();
  agregarDatosConstancia(contenedor, "Datos de quien presenta el caso", [
    ["Nombres y apellidos", datos.nombre],
    ["Documento", `${datos.tipoDocumento} ${datos.documento}`],
    ["Domicilio", datos.domicilio],
    ["Teléfono", datos.telefono],
    ["Correo electrónico", datos.correo]
  ]);
  if (datos.representacion === "estudiante") {
    const estudiante = [["Nombres y apellidos", datos.estudianteNombre]];
    if (datos.estudianteDocumento) estudiante.push(["Documento", datos.estudianteDocumento]);
    agregarDatosConstancia(contenedor, "Datos del estudiante", estudiante);
  }
  if (datos.representacion === "menor") {
    agregarDatosConstancia(contenedor, "Datos del padre, madre o apoderado", [
      ["Nombres y apellidos", datos.apoderadoNombre]
    ]);
  }
  agregarDatosConstancia(contenedor, "Bien o servicio", [
    ["Tipo", datos.bien === "servicio" ? "Servicio" : "Producto"],
    ["Descripción", datos.bienDescripcion],
    ["Monto reclamado", datos.monto ? libroMontoFormato.format(Number(datos.monto)) : "No indicado"]
  ]);
  agregarDatosConstancia(contenedor, "Detalle y pedido", [
    ["Tipo de registro", datos.tipo === "reclamo" ? "Reclamo" : "Queja"],
    ["Detalle", datos.detalle],
    ["Pedido", datos.pedido]
  ]);

  libroFormulario.hidden = true;
  libroFormulario.reset();
  libroConstancia.hidden = false;
  libroEncabezado.focus();
}

function registroConfirmado(registro) {
  const formatoIsoConZona = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
  return registro?.ok === true &&
    typeof registro.correlativo === "string" && registro.correlativo.trim().length > 0 &&
    formatoIsoConZona.test(registro.registradoEn) && Number.isFinite(Date.parse(registro.registradoEn)) &&
    Object.hasOwn(mensajesCorreo, registro.estadoCorreo);
}

function mostrarError(mensaje) {
  libroError.textContent = mensaje;
  libroError.hidden = false;
}

libroTipoDocumento.addEventListener("change", actualizarDocumento);
libroRepresentacion.addEventListener("change", actualizarRepresentacion);
document.querySelector("#libro-imprimir").addEventListener("click", () => window.print());
actualizarDocumento();
actualizarRepresentacion();
libroRegistroFecha.textContent = new Date().toLocaleDateString("es-PE", libroFechaOpciones);

if (RECLAMACIONES_ENDPOINT) {
  libroEnviar.disabled = false;
  libroDisponibilidad.hidden = true;
}

libroFormulario.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!RECLAMACIONES_ENDPOINT || libroEnviando) return;

  libroError.hidden = true;
  for (const campo of libroFormulario.querySelectorAll("input[required], textarea[required]")) {
    if (campo.willValidate && campo.type !== "radio" && !campo.value.trim()) campo.value = "";
  }
  if (!libroFormulario.reportValidity()) return;

  const cuerpo = new URLSearchParams();
  for (const [campo, valor] of new FormData(libroFormulario)) {
    cuerpo.set(campo, valor.trim());
  }
  const datos = Object.fromEntries(cuerpo);
  const clave = cuerpo.toString();
  const controlador = new AbortController();
  const timeout = window.setTimeout(() => controlador.abort(), 20000);
  libroEnviando = true;
  libroEnviar.disabled = true;
  libroEnviar.textContent = "Registrando…";
  libroFormulario.setAttribute("aria-busy", "true");

  try {
    if (ultimoIntento?.clave !== clave) {
      ultimoIntento = {
        clave,
        id: Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("")
      };
    }
    cuerpo.set("solicitudId", ultimoIntento.id);
    const respuesta = await fetch(RECLAMACIONES_ENDPOINT, {
      method: "POST",
      body: cuerpo,
      signal: controlador.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
    const registro = await respuesta.json().catch(() => null);
    // Estos avisos los escribe la intranet para la persona: qué dato corregir o cuándo volver a intentar.
    if ([400, 429].includes(respuesta.status) && typeof registro?.message === "string") {
      mostrarError(registro.message);
      return;
    }
    if (!respuesta.ok) throw new Error("Respuesta del servicio");
    if (!registroConfirmado(registro)) throw new Error("Registro sin confirmar");

    ultimoIntento = undefined;
    mostrarConstancia(registro, datos);
  } catch {
    mostrarError("No pudimos confirmar el registro. Vuelve a pulsar Registrar sin cambiar los datos: no se duplicará. Si sigue fallando, pide el libro físico en el colegio.");
  } finally {
    window.clearTimeout(timeout);
    libroEnviando = false;
    libroEnviar.disabled = false;
    libroEnviar.textContent = "Registrar";
    libroFormulario.removeAttribute("aria-busy");
  }
});
