# Conectar el Libro de Reclamaciones

El acceso está en el pie de página. `libro-de-reclamaciones.html` muestra el formulario con los datos confirmados del proveedor. Cuando esté lista la aplicación receptora, configurar su URL en `RECLAMACIONES_ENDPOINT` dentro de `libro-de-reclamaciones.js`.

## Solicitud

La página usa un `POST` con `application/x-www-form-urlencoded` y sin credenciales. Si la aplicación receptora está en otro origen, debe autorizar el origen del sitio mediante CORS.

| Campo | Contenido |
| --- | --- |
| `solicitudId` | Identificador de 32 caracteres hexadecimales. Se repite si la persona reintenta con los mismos datos durante la visita. |
| `tipo` | `reclamo` o `queja`. |
| `nombre`, `tipoDocumento`, `documento`, `domicilio`, `telefono`, `correo` | Identificación y contacto de quien presenta el caso. El correo recibe la constancia. |
| `representacion` | `propio`, `estudiante` o `menor`. Para `estudiante` se envían `estudianteNombre` y `estudianteDocumento` (opcional). Para `menor` se envía `apoderadoNombre`. |
| `bien`, `bienDescripcion`, `monto` | Producto o servicio, descripción y monto en soles. El monto vacío significa que no se indicó un importe. |
| `detalle`, `pedido` | Descripción del hecho y solución solicitada. |

## Respuesta

La aplicación receptora valida y guarda el caso, asigna un correlativo único y registra la fecha y hora en el servidor. Debe procesar `solicitudId` de forma idempotente. Un reintento del mismo caso debe devolver la constancia original. La copia por correo debe salir de los datos guardados e incluir la hoja completa, el correlativo y la fecha y hora.

La respuesta exitosa usa este formato:

```json
{
  "ok": true,
  "correlativo": "000000001-2026",
  "registradoEn": "2026-12-09T14:05:30-05:00",
  "estadoCorreo": "enviado"
}
```

`registradoEn` es una fecha ISO 8601 con zona horaria. La pantalla la muestra en la hora de Perú. `estadoCorreo` acepta `enviado`, `pendiente` o `fallido`. La página permite imprimir o guardar la constancia en PDF desde que el servidor confirma el registro, incluso si el correo todavía está pendiente. El servicio receptor debe reintentar los correos pendientes.

Ante un rechazo, responder con estado de error HTTP o con `{"ok":false}`. Mientras la URL esté vacía, la página muestra que el envío está pendiente de conexión y mantiene deshabilitado el botón de registro.

Antes de habilitar el enlace en un sitio publicado, probar un reclamo y una queja con datos de prueba. Confirmar que el caso se guarde, se vea la hoja, llegue el correo y un reintento conserve el correlativo. [Referencia de Indecopi sobre el Libro de Reclamaciones](https://consumidor.gob.pe/libro-de-reclamaciones/).
