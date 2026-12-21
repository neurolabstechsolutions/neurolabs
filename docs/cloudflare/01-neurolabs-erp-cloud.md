# 01. `neurolabs-erp-cloud` — Worker API Multi-Tenant, Sincronización, Telemetría y cPanel

| Atributo | Valor verificado |
| :--- | :--- |
| **Nombre en Cloudflare** | `neurolabs-erp-cloud` |
| **Tipo** | Cloudflare Worker (TypeScript) |
| **Endpoint productivo** | `https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev` |
| **Último deployment observado** | `bd1c4979-6706-424c-96e0-588db00dddf3` |
| **Archivos fuente** | `cloudflare-worker/src/index.ts`, `cloudflare-worker/wrangler.toml`, `cloudflare-worker/schema_neon.sql`, `cloudflare-worker/package.json` |
| **Compatibilidad y runtime** | `compatibility_date = "2025-02-01"`, flag `nodejs_compat`, `@neondatabase/serverless ^0.10.4`, `wrangler ^3.109.0` |

---

## 1. Propósito y Alcance Real

Es el núcleo backend serverless de NeuroLabs en Cloudflare. Cumple cuatro funciones en producción:

1. **Autenticación y aislamiento multi-empresa (`empresas` + `empresa_usuarios`)** para el ERP de escritorio (`v3.4.1`).
2. **Sincronización bidireccional de datos ERP** en Neon PostgreSQL (`empresa_configs` + `empresa_registros`) mediante upsert por lotes.
3. **Recolección de demanda web y telemetría de consumo** (`web_metricas_diarias`, `web_referrers_diarios`, `api_metricas_diarias`) sin bloquear respuestas (`ctx.waitUntil`).
4. **Plano de control administrativo (`X-Master-Key`)** para `neurolabs-saas-admin`: gestión de tenants, licencias, revocación de sesiones, respaldos JSON, estado persistente multi-sistema (`cpanel_estado`) y búsqueda/registro/verificación de dominios en Cloudflare Registrar.

---

## 2. Variables de Entorno y Secretos (`Env`)

> Solo se documentan nombres de variables declarados en `cloudflare-worker/src/index.ts`; nunca valores ni credenciales.

| Variable / Secreto | Requerido | Uso real en el Worker |
| :--- | :--- | :--- |
| `DATABASE_URL` | Sí | Cadena de conexión a Neon PostgreSQL (`@neondatabase/serverless`). |
| `AUTH_SECRET` | Sí | Secreto HMAC-SHA256 para firmar y verificar tokens JWT de sesión (`7` días de vigencia). |
| `MASTER_ADMIN_KEY` | Sí | Llave maestra comparada contra el header `X-Master-Key` para rutas `/auth/bootstrap-tenant` y `/admin/*`. |
| `CLOUDFLARE_ACCOUNT_ID` | Opcional | ID de cuenta Cloudflare usado por `/admin/domains/*` para consultar Cloudflare Registrar. |
| `CLOUDFLARE_API_TOKEN` | Opcional | Token API de Cloudflare usado por `/admin/domains/*` para buscar, validar y registrar dominios. |

---

## 3. Base de Datos Neon PostgreSQL

### Tablas Base (`cloudflare-worker/schema_neon.sql`)
- `empresas`: maestro de organizaciones / tenants, estado de licencia, plan, vigencia y control.
- `empresa_usuarios`: usuarios por empresa con contraseña derivada en **PBKDF2-SHA256 (`100000` iteraciones)**, rol, estado `activo` y `token_version` para revocación inmediata de sesiones.
- `empresa_configs`: configuración por empresa sincronizada desde el ERP.
- `empresa_registros`: almacenamiento polimórfico por colección y registro, optimizado con el índice `idx_empresa_registros_lookup`.

### Vistas SQL (`schema_neon.sql`)
- `v_facturas`
- `v_asientos_contables`
- `v_movimientos_tesoreria`

### Tablas y Evolución Automática (`ensureSchemaUpgrades` en `index.ts`)
El Worker ejecuta `ensureSchemaUpgrades` para garantizar columnas adicionales en `empresas` y crear las tablas operativas:
- `api_metricas_diarias`: conteo diario de peticiones clasificadas por `classifyPath` y registradas vía `recordRequestMetric` en `ctx.waitUntil`.
- `cpanel_estado`: persistencia compartida de sistemas registrados en `neurolabs-saas-admin`.
- `web_metricas_diarias`: hits diarios web (`pageview`, `cta:*`), rutas y países.
- `web_referrers_diarios`: fuentes de referencia diarias por servicio web.

---

## 4. Seguridad y Mecanismos Internos

- **Hashing de contraseñas:** PBKDF2 con SHA-256 e `100000` iteraciones (Web Crypto API).
- **Sesiones JWT:** HS256 con expiración de `7` días. En cada petición protegida (`/auth/session`, `/sync/*`) se verifica en base de datos `token_version`, estado `activo` del usuario y licencia de la empresa.
- **Lotes de sincronización (`POST /sync/push`):** procesa arreglos en bloques de **150 registros** mediante `UNNEST` en PostgreSQL.
- **Telemetría no bloqueante:** `recordRequestMetric` clasifica el endpoint con `classifyPath` y persiste métricas en segundo plano usando `ctx.waitUntil`.

---

## 5. Inventario Completo de Rutas HTTP (24 Endpoints)

### A. Rutas Públicas (sin token)
| Método | Ruta | Función real |
| :--- | :--- | :--- |
| `GET` | `/health` | Verifica disponibilidad del Worker y conectividad contra Neon PostgreSQL. |
| `POST` | `/public/web-hit` | Recibe beacons de vistas (`pageview`) y clics (`cta:*`) desde `neurolabs-web` u otros frontends autorizados. |

### B. Rutas de Autenticación y Sincronización ERP (`Authorization: Bearer <JWT>`)
| Método | Ruta | Función real |
| :--- | :--- | :--- |
| `POST` | `/auth/login` | Autentica usuario por empresa + correo/usuario + contraseña PBKDF2 y emite JWT HS256. |
| `GET` | `/auth/session` | Valida el JWT actual, `token_version`, estado `activo` y vigencia de licencia de la empresa. |
| `GET` | `/sync/pull` | Descarga configuración y colecciones ERP de la empresa autenticada. |
| `POST` | `/sync/push` | Sube o actualiza colecciones/configuración ERP por lotes de 150 registros vía `UNNEST`. |
| `DELETE` | `/sync/record` | Elimina un registro puntual sincronizado perteneciente a la empresa del token. |
| `POST` | `/sync/clear-transactional` | Limpia tablas/registros transaccionales de la empresa autenticada manteniendo integridad de aislamiento. |

### C. Rutas Administrativas (`Header: X-Master-Key`)
| Método | Ruta | Función real |
| :--- | :--- | :--- |
| `POST` | `/auth/bootstrap-tenant` | Crea una nueva empresa tenant y su usuario administrador inicial. |
| `GET` | `/admin/tenants` | Lista todas las empresas registradas, su estado de licencia, conteos y metadatos. |
| `POST` | `/admin/tenants/status` | Cambia estado de licencia (`ACTIVA`, `PRUEBA`, `SUSPENDIDA`, etc.), fechas de vencimiento, avisos o plan. |
| `POST` | `/admin/tenants/reset-password` | Restablece contraseña de usuario de un tenant e incrementa seguridad de acceso. |
| `GET` | `/admin/tenants/users` | Lista usuarios pertenecientes a un tenant específico. |
| `POST` | `/admin/tenants/users` | Crea un usuario adicional dentro de un tenant con su rol. |
| `POST` | `/admin/tenants/users/toggle` | Activa o desactiva un usuario dentro del tenant y fuerza cierre de sesión (`token_version`). |
| `GET` | `/admin/tenants/backup` | Exporta respaldo JSON completo de configuración y registros de un tenant. |
| `GET` | `/admin/telemetry` | Devuelve uso diario de requests desde `api_metricas_diarias` y tamaño/cuotas de almacenamiento en Neon. |
| `GET` | `/admin/web-analytics` | Consulta métricas agregadas de demanda web (`web_metricas_diarias`, `web_referrers_diarios`) por ventana (7/30/90d) y servicio. |
| `GET` | `/admin/domains/status` | Informa si `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_API_TOKEN` están configurados en el Worker. |
| `GET` | `/admin/domains/search` | Consulta búsqueda de dominios mediante integración Cloudflare Registrar. |
| `POST` | `/admin/domains/check` | Verifica disponibilidad y condiciones de un dominio específico en Cloudflare Registrar. |
| `POST` | `/admin/domains/register` | Ejecuta solicitud de registro de dominio en Cloudflare Registrar. |
| `GET` | `/admin/cpanel-state` | Lee el estado compartido del cPanel (`cpanel_estado`: lista de sistemas/servicios y configuraciones asociadas). |
| `POST` | `/admin/cpanel-state` | Persiste en `cpanel_estado` los sistemas registrados desde `neurolabs-saas-admin`. |

---

## 6. Clientes Conectados

1. **ERP Desktop Electron (`v3.4.1`):** vía `src/services/cloud/neonWorkerClient.ts` (`DEFAULT_NEON_WORKER_URL`), sincronizando 25 `COLLECTION_KEYS` + `PUBLIC_SECTOR_ARRAY_KEYS` y operando 31 módulos en `TabActiva` (28 privados + 3 `PUBLICO_ALCALDIA`: `pub_presupuesto`, `pub_tributario`, `pub_control`).
2. **cPanel SaaS (`neurolabs-saas-admin`):** consume todas las rutas `/admin/*` y `/health`.
3. **Web Corporativa (`neurolabs-web`):** envía eventos a `POST /public/web-hit` desde `WebDemandTracker`.
