# 07 · IBL Connect (`ibl-connect`)

Plataforma integral **LMS + ERP Escolar + Finanzas** para el **Instituto Bíblico Latinoamericano (IBL)**, migrada al ecosistema **NeuroLabs** sobre **Cloudflare Workers (TanStack Start SSR + Vite)** y **Neon PostgreSQL** (sin dependencia de Supabase).

---

## 1. Despliegue en Cloudflare

| Componente | Nombre Cloudflare | Tipo | URL de Producción |
| :--- | :--- | :--- | :--- |
| **App Full-Stack + Edge API** | `ibl-connect` | Cloudflare Worker (`@cloudflare/vite-plugin` + TanStack Start + `/api/*`) | `https://ibl.neurolabsolutions.org` |
| **Endpoint de Salud** | `ibl-connect` (`/health`) | JSON Healthcheck Edge + Ping Neon `SELECT 1` | `https://ibl.neurolabsolutions.org/health` |
| **Base de Datos y Archivos** | Neon PostgreSQL (`DATABASE_URL`) | `@neondatabase/serverless` (28 tablas académicas/LMS + `stored_files`) | Configurado vía Secret en Worker |

---

## 2. Arquitectura y Directorios en el Repositorio

- `ibl-connect/wrangler.jsonc`: Configuración del Worker `ibl-connect`, dominio personalizado `ibl.neurolabsolutions.org` y flag `nodejs_compat`.
- `ibl-connect/schema_neon.sql` y `ibl-connect/scripts/apply-neon-schema.mjs`: Esquema PostgreSQL consolidado para Neon (`users`, `user_roles`, `campuses`, `programs`, `subjects`, `profiles`, `enrollments`, `payments`, `subject_units`, `unit_resources`, `unit_activities`, `activity_submissions`, `attendance_*`, `certificate_requests`, `stored_files`, triggers y semillas).
- `ibl-connect/src/integrations/neon/apiServer.ts`: Backend Edge REST en `/api/auth/*`, `/api/db`, `/api/rpc`, `/api/storage/*` y `/api/files/*` conectado a Neon con PBKDF2-SHA256, JWT HS256 (`AUTH_SECRET`) y control de acceso por roles (`admin`, `director`, `secretary`, `finance`, `academic`, `tutor`, `student`).
- `ibl-connect/src/integrations/neon/client.ts`: Cliente tipado compatible con el frontend React/TanStack Router sin llamadas externas a Supabase.
- `ibl-connect/src/server.ts`: Entrypoint Worker en Edge con ruta `/health`, router `/api/*`, normalización de errores SSR y cabeceras de seguridad (`HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `CSP`).
- `ibl-connect/public/_headers`: Hardening de cabeceras HTTP para assets estáticos servidos desde el Worker.

---

## 3. Reglas de Seguridad y Secretos

1. **Secretos fuera de Git:** `DATABASE_URL` (connection string de Neon) y `AUTH_SECRET` se cargan cifrados en Cloudflare Workers (`wrangler secret put ... --name ibl-connect`) y nunca se guardan en el repositorio.
2. **RBAC en servidor:** Toda lectura/escritura en `/api/db`, `/api/rpc` y `/api/storage` valida JWT HS256 y permisos por rol en `public.user_roles`.

---

## 4. Comandos de Operación

```powershell
# Aplicar esquema consolidado en Neon PostgreSQL
node .\ibl-connect\scripts\apply-neon-schema.mjs

# Cargar secretos cifrados en Cloudflare
.\ibl-connect\node_modules\.bin\wrangler.cmd secret put DATABASE_URL --name ibl-connect
.\ibl-connect\node_modules\.bin\wrangler.cmd secret put AUTH_SECRET --name ibl-connect

# Compilar y desplegar Worker ibl-connect (ibl.neurolabsolutions.org)
npm --prefix ibl-connect run build
.\ibl-connect\node_modules\.bin\wrangler.cmd deploy --config ibl-connect/dist/server/wrangler.json
```
