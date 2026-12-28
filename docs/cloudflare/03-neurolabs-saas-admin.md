# 03. `neurolabs-saas-admin` — cPanel SaaS Administrativo Multi-Sistema

| Atributo | Valor verificado |
| :--- | :--- |
| **Nombre en Cloudflare** | `neurolabs-saas-admin` |
| **Tipo** | Cloudflare Pages (Vanilla HTML/CSS/JS) |
| **URL productiva** | `https://neurolabs-saas-admin.pages.dev` |
| **Rama y Git** | Rama `main`, Git Provider `Yes` |
| **Archivo fuente** | `saas-admin/index.html` (aplicación autónoma de archivo único) |
| **Autenticación** | Gate previo con `X-Master-Key` validada contra `neurolabs-erp-cloud` (`/admin/tenants` + `/health`) |

---

## 1. Propósito Real

Es la consola ejecutiva privada de operaciones de **NEUROLABS TECH SOLUTIONS S.A.S.** Permite controlar en un solo panel el catálogo de sistemas desplegados, la demanda web, los dominios, los costos de nube, las empresas clientes (tenants), sus usuarios y la documentación interna real de Cloudflare.

---

## 2. Vistas y Módulos Reales del cPanel

| Vista (`data-view`) | Título en UI | Funciones implementadas |
| :--- | :--- | :--- |
| `overview` | Resumen | Estado general del sistema activo, métricas rápidas de tenants, licencias, telemetría y demanda web. |
| `ecosystem` | Mapa Tecnológico | Topología interactiva de 4 capas, Mapa de Trabajo & Roadmap (Kanban/Tabla con subtareas en Neon), actividad GitHub en vivo, inventario Cloudflare (Workers/Pages/D1/DNS) y sondeo edge de endpoints. |
| `systems` | Sistemas | Directorio multi-sistema (`DEFAULT_SERVICES` + presets como **Plantilla SICP Cultura**), registro/edición de servicios y sincronización bidireccional contra Neon (`GET/POST /admin/cpanel-state`). |
| `web_demand` | Demanda web | Analítica web alimentada por `GET /admin/web-analytics` (ventanas 7d/30d/90d): KPIs, gráfica SVG de 14 días, top páginas, países, referrers y tabla de CTAs. |
| `domains` | Dominios | Integración con `/admin/domains/*` (Cloudflare Registrar: status, búsqueda, check y registro), planificador DNS raíz y marcas personalizadas por cliente. |
| `costs` | Costos y cupos | Seguimiento de almacenamiento Neon (MB) + cuota diaria de Workers + gráfica de 14 días + simulador comercial USD/COP. |
| `tenants` | Empresas | CRUD de empresas (`/auth/bootstrap-tenant`, `/admin/tenants`), control de estado de licencia, vencimientos, avisos, revocación de sesión y descarga de respaldo JSON (`/admin/tenants/backup`). |
| `support` | Soporte y usuarios | Gestión de usuarios por tenant (`/admin/tenants/users`), asignación/consulta de rol, activación/desactivación (`/toggle`) y restablecimiento de contraseña. |
| `infra` | Infraestructura | Monitoreo de `/health` por servicio y contrato de endpoints del Worker principal. |
| `docs` | Documentación | Documentación técnica privada por proyecto Cloudflare con estado en vivo, listado exacto de funciones/rutas, exportación `.md` y copia rápida al portapapeles. |

---

## 3. Reglas de Seguridad y Diseño Aplicadas

- **Sin archivos `.md` sueltos dentro de `saas-admin/`:** como Cloudflare Pages publica todos los archivos estáticos de `saas-admin/`, la documentación vive embebida dentro del `#app-shell` protegido por `X-Master-Key` (y versionada como Markdown en `docs/cloudflare/` en el repo), evitando exposición pública sin autenticación.
- **Responsive móvil:** layouts con `min-width: 0`, `overflow-wrap: anywhere` y navegación lateral deslizable para evitar desbordes horizontales en teléfonos.
- **Compatibilidad multi-sistema:** cada servicio registrado almacena `workerUrl`, `webUrl`, subdominios sugeridos y categoría (`ERP / SaaS`, `Sector Público`, etc.) en `cpanel_estado`.
