# Conectar el formulario de admisión a Google Sheets

Mientras `REGISTRATION_ENDPOINT` (al inicio de la sección del formulario en `app.js`) esté vacío, el formulario **envía la solicitud por WhatsApp**: abre WhatsApp con los datos ya escritos y le pide al padre que toque «Enviar». No muestra un "¡Gracias!" falso.

Cuando el colegio tenga una cuenta de Google, estos pasos guardan cada registro en una hoja de cálculo (gratis, sin servidor):

1. Crear una hoja de Google Sheets llamada **Admisión 2027** con esta primera fila:
   `fecha | nombre | apellido | celular | estudiante | nivel | grado | consentimiento | origen`
2. En la hoja: **Extensiones → Apps Script**, borrar el contenido y pegar:

   ```js
   const CAMPOS = ["fecha", "nombre", "apellido", "celular", "estudiante", "nivel", "grado", "consentimiento", "origen"];
   const AVISO_CORREO = "colegiodiosesamor@hotmail.com"; // deja "" para no recibir correo

   function doPost(e) {
     const lock = LockService.getScriptLock();
     lock.waitLock(10000);
     try {
       const p = e.parameter || {};
       if (!/^9\d{8}$/.test(p.celular || "") || !p.nombre || !p.estudiante || p.consentimiento !== "Sí") {
         return json({ ok: false, error: "Datos incompletos" });
       }
       const fila = CAMPOS.map((c) => String(p[c] || "").slice(0, 200));
       SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow(fila);
       if (AVISO_CORREO) {
         MailApp.sendEmail(AVISO_CORREO, "Nuevo registro Admisión 2027: " + p.estudiante,
           CAMPOS.map((c, i) => c + ": " + fila[i]).join("\n"));
       }
       return json({ ok: true });
     } finally {
       lock.releaseLock();
     }
   }

   function json(obj) {
     return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
   }
   ```

3. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: *yo*. Quién tiene acceso: *Cualquier usuario*. Autorizar los permisos.
4. Copiar la URL que termina en `/exec` y pegarla en `app.js`:

   ```js
   const REGISTRATION_ENDPOINT = "https://script.google.com/macros/s/XXXX/exec";
   ```

5. Probar un registro desde el celular y revisar que aparezca la fila en la hoja.

Con la URL puesta, el botón pasa a decir «Enviar registro», muestra «Enviando…» mientras espera, y si falla la conexión ofrece reintentar o enviar por WhatsApp sin perder lo escrito.
