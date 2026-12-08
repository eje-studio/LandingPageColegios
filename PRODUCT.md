# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

HTML, CSS y JS puros (`index.html`, `styles.css`, `app.js`, `assets/`). Sin frameworks ni dependencias de build. Se mantiene así.

## Users

- **Principal:** padres, madres y apoderados de Ancón y Lima Norte que buscan colegio para Inicial, Primaria o Secundaria (Matrícula 2027). Navegan sobre todo desde el celular, muchas veces de gama media y con datos móviles.
- **Muchos son adultos mayores** (abuelos y abuelas que acompañan la matrícula). Leen con dificultad textos pequeños y se pierden con interfaces que se mueven solas.
- **Su tarea:** convencerse de que el colegio es ordenado, seguro y con valores, y luego consultar vacantes o agendar una visita guiada sin fricción (formulario, llamada o WhatsApp).

## Product Purpose

Landing de admisión del Colegio Dios es Amor (Ancón, Lima, Perú). Debe transmitir confianza y respaldo, y convertir la visita en un contacto real del área de admisión. El éxito es un registro que llega al colegio, no solo un clic.

## Positioning

33 años formando en Ancón, con una comunidad visible en sus actividades: Banda Escolar DEA y Escolta DEA tricampeones (2026), olimpiadas, concursos de canto, baile, declamación, ajedrez y Cubo Rubik. La prueba es la vida escolar real, documentada en las publicaciones del propio colegio.

## Operating Context

- Este sitio es una **propuesta** que se presentará al colegio. Si la aceptan, llegarán las fotos originales y los datos oficiales.
- Destino de los registros: **pendiente**. La propuesta es Google Sheets mediante Apps Script; mientras no exista, el formulario envía la solicitud por WhatsApp de forma explícita (ver `INTEGRACION-FORMULARIO.md`).
- Canal principal del colegio: WhatsApp (985 791 255) y Facebook.

## Capabilities and Constraints

- Contacto: teléfono y WhatsApp 985 791 255; correo `colegiodiosesamor@hotmail.com` (confirmado, se mantiene); dirección Mz. D, Lt. 8, Carlos Manuel Cox, Ancón, con su enlace de Google Maps (confirmado).
- Niveles: Inicial (3 a 5 años), Primaria (1.º a 6.º), Secundaria (1.º a 5.º).
- **Sin confirmar:** número de estudiantes y docentes, pensiones, horarios, vacantes, razón social y RUC. No se publican como hechos; ver `CONTENIDO-POR-CONFIRMAR.md`.
- Rendimiento: debe cargar rápido en celulares de gama media; nada de WebGL, video de fondo ni efectos pesados.

## Brand Commitments

- Nombre: Colegio Dios es Amor (también "DEA"; comunidad "diosamorsina").
- Escudo oficial: `assets/escudo-dios-es-amor.svg`.
- Colores del escudo, uniforme y banners: azul institucional, dorado, verde y rojo.
- Lema oficial: "Disciplina, Estudio y Triunfo." (y entradilla de portada: "Formamos con amor, disciplina y valores para la vida.")
- Las fotos públicas de Facebook se usan **con su cintillo**, porque identifica la actividad. No se recortan.

## Evidence on Hand

- Fotos públicas del Facebook del colegio en `assets/galeria/` (con cintillo), `assets/portada/` y `assets/niveles/`.
- Logros comprobables: 33 años en Ancón; Banda Escolar DEA, 1.º puesto y tricampeona 2026; Escolta DEA, 1.º puesto en el Desfile Cívico por el 152.º aniversario de Ancón y tricampeón distrital 2026.
- **No hay** testimonios reales ni cifras verificadas de alumnos o docentes. No se inventan.

## Product Principles

1. Confianza antes que espectáculo: cada elemento debe ayudar a un padre a decidir, no a impresionar.
2. Nada que no sea verdad: ni testimonios, cifras ni precios inventados; lo supuesto se marca y se lista para confirmar.
3. Ningún contacto perdido: el formulario solo agradece cuando el registro realmente salió.
4. Legible para un abuelo con un celular de gama media.
5. Lo real primero: fotos de la vida escolar del colegio, no imágenes genéricas.

## Accessibility & Inclusion

- WCAG 2.2 AA como mínimo; texto principal con contraste alto (meta AAA en cuerpo de texto).
- Texto base de 17–18 px en el celular, controles de 48 px o más, etiquetas siempre visibles.
- Sin movimiento automático continuo; todo lo que se mueve se puede pausar y respeta `prefers-reduced-motion`.
- Diseño "nada futurista ni con demasiados efectos", pensado para adultos mayores.
