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

### Comportamiento de Integración Multi-Tenant
- El cPanel consulta `GET /health` para disponibilidad en vivo (`UP`) y también consume las rutas multi-tenant protegidas con `X-Master-Key` implementadas en `C:\Users\jafet\Pictures\Cultura\cloudflare-worker\src\routes\tenants.ts` y `auth.ts` (`/admin/tenants`, `/admin/tenants/users`, `/admin/tenants/users/toggle`, `/admin/tenants/status`, `/admin/tenants/reset-password`, `/admin/tenants/backup` y `/auth/bootstrap-tenant`), permitiendo gestionar entidades y usuarios (`SUPER_ADMIN`, `ALMACENISTA`, `AUDITOR`, `CUENTADANTE`) directamente desde `admin.neurolabsolutions.org`.

---

## 3. Alcance y Límites de esta Ficha

Dado que el código fuente de `cultura-inventario-api` reside fuera del repositorio `SoftawareContable` (`C:\Users\jafet\Pictures\Cultura`), aquí **no** se inventan rutas internas, tablas SQL ni variables de entorno no inspeccionadas. Para detallar endpoints internos de inventario patrimonial, se debe abrir o documentar directamente desde el workspace de Cultura.
