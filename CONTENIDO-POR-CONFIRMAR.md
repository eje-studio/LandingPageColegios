# Contenido por confirmar con el colegio

Datos que la propuesta no publica como hechos, o que se escribieron de forma provisional. Confirmarlos antes de publicar.

| Dato | Estado en la página | Qué hace falta |
|---|---|---|
| Número de estudiantes y docentes | Retirado (antes "+1300" y "+200") | Cifras oficiales, si se quieren mostrar |
| Testimonios de familias | Sección retirada | Testimonios reales con permiso (nombre de pila y nivel) |
| Destino del formulario | Envía por WhatsApp | Cuenta de Google del colegio para conectar Google Sheets (`INTEGRACION-FORMULARIO.md`) |
| Política de privacidad (`privacidad.html`) | Borrador basado en la Ley 29733 | Razón social, RUC y revisión del colegio |
| Fotos | Públicas de Facebook, con cintillo | Originales en alta calidad, si el colegio acepta. La portada de la Escolta mide solo 1024 px de ancho y se ve algo borrosa en pantallas grandes |
| Dominio definitivo | Sin dominio | Para poner `og:image` y `og:url` absolutos (vista previa en WhatsApp) |
| Preguntas frecuentes (Fase 2) | Pendiente | Pensiones, horarios, movilidad, uniformes y fechas de visita. Se escribirán sin montos ni horarios exactos hasta confirmarlos |
| "Vacantes limitadas" | Publicado | Confirmar que es real |

## Publicación de demostración

La página está en https://eje-studio.github.io/LandingPageColegios/ como propuesta: muestra un aviso arriba y no aparece en Google. Cuando el colegio la apruebe:

1. Quitar `<p class="demo-notice">` de las tres páginas y su estilo en `styles.css`.
2. Quitar `<meta name="robots" content="noindex">` de `index.html` y «Propuesta de demostración.» de `og:description`.
3. Cambiar `og:url` y `og:image` si hay un dominio propio.
