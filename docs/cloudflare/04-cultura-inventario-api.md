# 04. `cultura-inventario-api` — Worker Backend Sector Público (Secretaría de Cultura)

| Atributo | Valor verificado |
| :--- | :--- |
| **Nombre en Cloudflare** | `cultura-inventario-api` |
| **Tipo** | Cloudflare Worker (API Backend) |
| **Endpoint productivo** | `https://cultura-inventario-api.neurolabs-tech-solutions.workers.dev` |
| **Categoría en cPanel** | `Sector Público` (Preset `Plantilla SICP Cultura`, subdominio sugerido `cultura-api`) |
| **Ubicación de código fuente** | Repositorio externo fuera de este workspace (`C:\Users\jafet\Pictures\Cultura`) |

---

## 1. Evidencia Verificada en Producción

Respuesta real observada en `GET https://cultura-inventario-api.neurolabs-tech-solutions.workers.dev/health`:

```json
{
  "ok": true,
  "status": "UP",
  "service": "cultura-inventario-api",
  "database": "neon-postgresql",
  "pingMs": 1170,
  "timestamp": "2026-12-21T21:38:10.001Z"
}
```

Lo anterior confirma de forma directa:
1. El Worker está activo y desplegado en Cloudflare bajo la cuenta `293804fd29a27ee7eb8a8afa5a716493`.
2. Expone `GET /health` con diagnóstico real de latencia (`pingMs`) contra **Neon PostgreSQL** (`"database": "neon-postgresql"`).
3. Sirve como API backend compañera del frontend `cultura-inventario-web`.

---

## 2. Integración Real con `neurolabs-saas-admin`

En `saas-admin/index.html` existe el botón preset **"Plantilla SICP Cultura"** (`#btn-preset-cultura`), que registra este sistema con:
- **Nombre:** `SICP Secretaría de Cultura`
- **Categoría:** `Sector Público`
- **Worker API URL:** `https://cultura-inventario-api.neurolabs-tech-solutions.workers.dev`
- **Web URL:** `https://cultura-inventario-web.pages.dev`
- **Subdominio API / Web:** `cultura-api` / `cultura`

### Comportamiento Diferencial Importante
- El cPanel consulta `GET /health` para mostrar disponibilidad en vivo (`UP`) dentro de la vista **Sistemas** e **Infraestructura**.
- A diferencia de `neurolabs-erp-cloud`, este Worker **no** implementa los endpoints administrativos multi-tenant propios del ERP (`/admin/tenants`, `/admin/telemetry`, `/admin/web-analytics`, `/admin/domains/*`), por lo que la administración avanzada de tenants y telemetría en `saas-admin` permanece orientada a `neurolabs-erp-cloud` salvo que esos endpoints se implementen en el repositorio de Cultura.

---

## 3. Alcance y Límites de esta Ficha

Dado que el código fuente de `cultura-inventario-api` reside fuera del repositorio `SoftawareContable` (`C:\Users\jafet\Pictures\Cultura`), aquí **no** se inventan rutas internas, tablas SQL ni variables de entorno no inspeccionadas. Para detallar endpoints internos de inventario patrimonial, se debe abrir o documentar directamente desde el workspace de Cultura.
