# API de resultados de laboratorio

El personal carga los PDF del sistema de origen desde el panel de Labwork. Un resultado pertenece a una sucursal y puede quedar como borrador hasta que el personal confirme la cuenta del paciente. La cita de Labwork es opcional.

## Configuración del servidor

Usa el bucket privado `labwork-resultados` de Cloudflare R2. En **R2 Object Storage → Manage API Tokens**, crea credenciales S3 con **Object Read & Write**, restringidas a ese bucket. Copia el **Access Key ID** y el **Secret Access Key** generados. [Autenticación de R2](https://developers.cloudflare.com/r2/api/tokens/)

Configura estas variables en `.env.local` para desarrollo y como secretos del servidor en el entorno desplegado.

```dotenv
R2_ACCOUNT_ID=ID_DE_LA_CUENTA
R2_RESULTS_BUCKET=labwork-resultados
R2_ACCESS_KEY_ID=ACCESS_KEY_ID
R2_SECRET_ACCESS_KEY=SECRET_ACCESS_KEY
```

Instala las dependencias con `npm ci` y aplica la migración incluida con `npm run db:migrate` en la base de datos del entorno. Para la primera prueba, usa cuentas y PDF ficticios. Las credenciales de R2 se usan exclusivamente en el servidor.

## Acceso y rutas

El frontend consume rutas relativas con la cookie de Auth.js y desde el mismo origen de Labwork. `admin` puede gestionar resultados de cualquier sucursal. `receptionist` puede gestionar resultados de las sucursales que tiene asignadas. `patient` solo puede consultar sus resultados publicados.

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/api/admin/results/branches` | Obtener las sucursales disponibles para el usuario |
| `POST` | `/api/admin/results/patient-lookup` | Buscar una cuenta por correo y fecha de nacimiento |
| `GET` | `/api/admin/results` | Listar resultados para el panel |
| `POST` | `/api/admin/results` | Cargar un PDF como borrador |
| `GET` | `/api/admin/results/:id` | Obtener el detalle y la cuenta vinculada |
| `PATCH` | `/api/admin/results/:id` | Vincular la cuenta, publicar o revocar |
| `GET` | `/api/admin/results/:id/file` | Revisar un PDF en borrador o publicado |
| `GET` | `/api/patients/me/results` | Listar los resultados publicados del paciente en sesión |
| `GET` | `/api/patients/me/results/:id/file` | Abrir o descargar el PDF de un resultado propio |

Los listados aceptan `limit` (default 25, máximo 100) y `offset` (default 0). Responden con `{ data: [...], pagination: { limit, offset, hasMore } }`. El listado administrativo admite los filtros `branchId`, `patientId`, `externalFolio` (coincidencia exacta) y `status`. Ordena por fecha de creación descendente. El del paciente ordena por fecha de publicación descendente.

El selector de sucursal usa `/api/admin/results/branches`. Devuelve `{ data: [{ id, name, isActive }] }`, incluidas sucursales inactivas a las que el personal tiene acceso para cargar resultados históricos.

## Buscar y confirmar al paciente

Envía estos datos como JSON a `POST /api/admin/results/patient-lookup`.

```json
{
  "branchId": "UUID_DE_SUCURSAL",
  "email": "paciente@example.com",
  "birthDate": "1990-05-20"
}
```

La respuesta es `{ data: { id, name, email, birthDate, isActive } }`. Muestra estos datos al personal para que confirme que corresponden al PDF. Ante un `404`, el personal puede guardar un borrador sin cuenta y vincularla más adelante. Una cuenta inactiva puede vincularse a un borrador y debe estar activa al publicar.

## Cargar el archivo

Envía `multipart/form-data` a `POST /api/admin/results`. El navegador genera el encabezado `Content-Type` con el delimitador al recibir un `FormData` como cuerpo.

| Campo | Formato |
|---|---|
| `id` | UUID generado con `crypto.randomUUID()` para esta carga |
| `branchId` | UUID de la sucursal responsable |
| `title` | Título para mostrar al paciente, hasta 160 caracteres |
| `externalFolio` | Folio del sistema de origen, hasta 80 caracteres |
| `resultDate` | Fecha del resultado en formato `YYYY-MM-DD` |
| `file` | Archivo PDF de hasta 4 MiB |
| `patientId` | UUID de la cuenta confirmada, opcional |
| `appointmentId` | UUID de una cita del mismo paciente y sucursal, opcional |

```ts
const uploadId = crypto.randomUUID();
const form = new FormData();
form.set('id', uploadId);
form.set('branchId', branchId);
form.set('title', 'Resultados de laboratorio');
form.set('externalFolio', 'LAB-2026-123');
form.set('resultDate', '2026-12-08');
form.set('file', selectedFile);
if (patientId) form.set('patientId', patientId);
if (appointmentId) form.set('appointmentId', appointmentId);

const response = await fetch('/api/admin/results', { method: 'POST', body: form });
const payload = await response.json();
if (!response.ok) throw new Error(payload.error?.message ?? 'No se pudo cargar el resultado.');
const result = payload.data;
```

La primera carga completada devuelve `201`. Si se corta la conexión o R2 falla, reenvía el mismo formulario con el mismo UUID, archivo y campos desde la misma sesión de personal. Un reintento completado devuelve `200`. Reutilizar el UUID con datos distintos devuelve `409`. Los campos opcionales vacíos se omiten del formulario.

## Revisar, publicar y revocar

Cada cambio usa `PATCH /api/admin/results/:id` con JSON y la última `version` devuelta por la API. Usa la versión devuelta en cada respuesta. Si dos operadores intentan cambiar el mismo resultado, el cambio que use una versión anterior devuelve `409`.

| Acción | Cuerpo de ejemplo | Efecto |
|---|---|---|
| Vincular | `{ "action": "link", "version": 2, "patientId": "UUID_DEL_PACIENTE", "appointmentId": null }` | Actualiza las asociaciones del borrador. Usa ambos valores en `null` para desvincular. |
| Publicar | `{ "action": "publish", "version": 3 }` | Hace visible el PDF para el paciente activo vinculado. |
| Revocar | `{ "action": "revoke", "version": 4, "reason": "Se cargó una versión incorrecta" }` | Retira el acceso al PDF y conserva el registro de la acción. |

Estados disponibles:

- `uploading`: registro de una carga pendiente. Permite reenviar el formulario original o revocar la carga.
- `draft`: PDF cargado. El personal puede revisarlo y vincularlo antes de publicar.
- `published`: PDF visible en la cuenta vinculada. Para corregir un resultado publicado, revócalo y crea otro con un UUID nuevo.
- `revoked`: estado final. La revocación conserva el archivo en el bucket privado y bloquea las rutas de descarga. Las copias descargadas previamente quedan en el dispositivo del usuario.

## Respuestas y descarga

Los resultados del paciente incluyen `id`, `title`, `externalFolio`, `resultDate`, `branchId`, `appointmentId`, `sizeBytes` y `publishedAt`. El panel también recibe `patientId`, `status`, `version`, `uploadedBy`, `publishedBy`, `revokedBy`, `createdAt`, `updatedAt`, `revokedAt` y `revocationReason`. El detalle administrativo agrega `patient`, con los mismos campos de la búsqueda, o `null`. Las fechas de estudio usan `YYYY-MM-DD` y las marcas de tiempo usan ISO 8601.

Las rutas `/file` responden con el binario `application/pdf`. Usa la ruta en un enlace para abrir el PDF y agrega `?download=1` para descargarlo. La sesión se valida al pedir el archivo. Las respuestas llevan `Cache-Control: private, no-store`. Si el paciente abre un resultado de otra cuenta o intenta abrir un borrador, recibe `404`.

Los errores JSON tienen la forma `{ "error": { "message": "...", "details": {} } }`. `details` aparece cuando hay errores de validación.

| Estado HTTP | Significado |
|---|---|
| `400` | JSON o formulario multipart mal formado |
| `401` | Sesión ausente o cuenta inactiva |
| `403` | Rol, sucursal u origen sin permiso |
| `404` | Sucursal, cuenta, resultado o archivo inaccesible o inexistente |
| `409` | Versión, estado o identificador de carga en conflicto |
| `413` | Carga por encima del límite |
| `415` | Formato de carga o de archivo inválido |
| `422` | Campos inválidos o vínculo incompleto |
| `500` | Error interno |
| `502` | R2 no pudo guardar o devolver el PDF |
| `503` | Configuración de R2 ausente o inválida |
