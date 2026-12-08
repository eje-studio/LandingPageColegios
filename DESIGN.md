---
name: Colegio Dios es Amor · Admisión 2027
description: Landing institucional cálida y confiable, con los colores del escudo y fotos reales de la vida escolar.
colors:
  blue: "#0146cf"
  blue-bright: "#0b5be8"
  blue-deep: "#0634a0"
  navy: "#0a1a4a"
  night: "#06122f"
  gold: "#fdc300"
  gold-soft: "#ffd84d"
  gold-deep: "#f2a900"
  gold-light: "#ffe597"
  green: "#08a24b"
  green-ink: "#067a3a"
  whatsapp: "#0b7a37"
  red: "#e3262f"
  error: "#b91c1c"
  paper: "#fbfcff"
  surface: "#ffffff"
  ink: "#0a1a4a"
  muted: "#3f4a66"
  tint: "#eef3ff"
  rule: "#d3dbee"
typography:
  display:
    fontFamily: "Archivo, DM Sans, sans-serif"
    fontWeight: 900
    lineHeight: 0.93
    letterSpacing: "-0.025em"
  heading:
    fontFamily: "DM Serif Text, Georgia, serif"
    fontWeight: 400
    fontSize: "clamp(1.95rem, 1.2rem + 2.3vw, 3.6rem)"
    lineHeight: 1.12
    letterSpacing: "-0.035em"
  body:
    fontFamily: "DM Sans, Arial, sans-serif"
    fontWeight: 400
    fontSize: "1.0625rem"
    lineHeight: 1.6
  lead:
    fontFamily: "DM Sans, Arial, sans-serif"
    fontSize: "1.125rem"
    lineHeight: 1.65
  small:
    fontFamily: "DM Sans, Arial, sans-serif"
    fontSize: "0.9375rem"
    lineHeight: 1.45
rounded:
  sm: "12px"
  md: "16px"
  lg: "22px"
  pill: "99px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    height: "50px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.blue-deep}"
    rounded: "{rounded.pill}"
    height: "50px"
  input:
    backgroundColor: "#f8faff"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "52px"
---

# Design System: Colegio Dios es Amor

## Overview

Landing de admisión con la identidad del escudo: azul institucional profundo como base, dorado como acento y verde como señal de confirmación. El tono es cálido, ordenado y confiable. El público incluye adultos mayores que usan el celular, así que la legibilidad y la calma mandan sobre el efecto.

## Colors

### Primary
- **Azul institucional** `#0146cf` y su escala (`blue-bright`, `blue-deep`, `navy`, `night`): fondos de portada, admisión y footer; enlaces y títulos en fondos claros.

### Secondary
- **Dorado** `#fdc300`: botones principales (con texto `navy`), subrayados y detalles. **Sobre fondos azules nunca se usa dorado puro para texto pequeño**: se usa `gold-light` `#ffe597` (contraste ≥ 4.5:1).

### Tertiary
- **Verde** `#08a24b`: confirmaciones y acentos de Secundaria. El botón de WhatsApp usa `whatsapp` `#0b7a37` para mantener 4.5:1 con texto blanco.

### Neutral
- `paper`, `tint` y `surface` para fondos claros; `muted` `#3f4a66` para texto secundario (≥ 7:1 sobre blanco).

### Named Rules
- **Un color por nivel:** Inicial = dorado, Primaria = azul, Secundaria = verde.
- **Texto en color sólido.** No hay texto con degradado.

## Typography

- **Display (Archivo 900):** solo títulos de portada y números grandes.
- **Títulos (DM Serif Text):** h2 y h3 de sección.
- **Cuerpo (DM Sans):** 17 px como mínimo (`1.0625rem`), entradillas en 18 px, textos secundarios nunca por debajo de 15 px.
- Fuentes autoalojadas en WOFF2 con `font-display: swap`.

## Layout

- Contenedor `min(100% - 2·gutter, 80rem)`, gutter `clamp(1.125rem, 4.5vw, 5rem)`.
- En el celular todo va en una columna, con botones a todo el ancho.
- El botón flotante de WhatsApp nunca tapa controles: se oculta cuando la sección de admisión está a la vista y respeta `safe-area-inset`.

## Elevation & Depth

Sombras suaves con desplazamiento vertical (`0 14px 30px -22px` en tono navy). Sin brillos de color de desplazamiento cero.

## Shapes

Radios de 12 a 22 px en tarjetas e imágenes; píldora (`99px`) en botones y etiquetas.

## Components

### Buttons
- Primario: píldora dorada con texto navy, 50 px de alto mínimo.
- Secundario: píldora blanca con borde `rule`, texto `blue-deep`.
- WhatsApp: verde `#0b7a37` con texto blanco.

### Inputs / Fields
Etiqueta visible encima, 52 px de alto en pantallas táctiles, error en rojo `#b91c1c` debajo del campo y con la indicación de cómo corregirlo.

### Formulario de admisión
Dos pasos: (1) datos del apoderado y consentimiento; (2) estudiante, nivel y grado. Solo muestra "¡Gracias!" después de un envío real. Sin servidor configurado, el envío se hace por WhatsApp y el botón lo dice.

## Do's and Don'ts

### Do:
- Usar fotos reales del colegio, con su cintillo de actividad.
- Mantener el teléfono y WhatsApp visibles y grandes.
- Respetar `prefers-reduced-motion`; usar movimiento solo cuando el usuario actúa.

### Don't:
- Animaciones infinitas (giros, pulsos, marquesinas) ni carruseles que avanzan solos sin control.
- Texto con degradado, brillos de color, cuadrículas decorativas.
- Testimonios, cifras o precios inventados.
- Dorado puro como color de texto sobre azul.
