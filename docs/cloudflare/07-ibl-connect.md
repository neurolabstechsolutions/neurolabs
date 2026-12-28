# 07 · IBL Connect (`ibl-connect`)

Plataforma integral **LMS + ERP Escolar + Finanzas** para el **Instituto Bíblico Latinoamericano (IBL)**, migrada al ecosistema **NeuroLabs** sobre **Cloudflare Workers (TanStack Start SSR + Vite)** y **Supabase (PostgreSQL + Auth + Storage)**.

---

## 1. Despliegue en Cloudflare

| Componente | Nombre Cloudflare | Tipo | URL de Producción |
| :--- | :--- | :--- | :--- |
| **App Full-Stack SSR + Assets** | `ibl-connect` | Cloudflare Worker (`@cloudflare/vite-plugin` + TanStack Start) | `https://ibl.neurolabsolutions.org` |
| **Endpoint de Salud** | `ibl-connect` (`/health`) | JSON Healthcheck Edge | `https://ibl.neurolabsolutions.org/health` |
| **Base de Datos y Storage** | Supabase (`vqtwoqkjlupbnunszufj`) | PostgreSQL + RLS + GoTrue + Storage (`student-docs`) | Gestionado en Supabase Cloud |

---

## 2. Arquitectura y Directorios en el Repositorio

- `ibl-connect/wrangler.jsonc`: Configuración del Worker `ibl-connect`, dominio personalizado `ibl.neurolabsolutions.org`, flag `nodejs_compat` y variables públicas (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).
- `ibl-connect/src/server.ts`: Entrypoint Worker en Edge con ruta `/health`, normalización de errores SSR (`h3`) e inyección de cabeceras de seguridad (`HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `CSP`).
- `ibl-connect/public/_headers`: Hardening de cabeceras HTTP para assets estáticos servidos desde el Worker.
- `ibl-connect/src/routes/`:
  - Portales de acceso por rol (`/login`, `/admin/login`, `/admin/register`, `/tutor/login`, `/register`).
  - **LMS Estudiantes (`/_authenticated/dashboard/*`):** Materias estilo Canvas, biblioteca, horarios, autoevaluación, calificaciones, certificados, pagos, PEI y quejas.
  - **Portal Tutores (`/_authenticated/tutor/*`):** Gestión de materias, recursos, tareas, calificaciones y sesiones en vivo.
  - **Panel Administrativo / Secretaría (`/_authenticated/admin/*`):** Estudiantes, matrículas, tutores, materias, notas, asistencia, pagos, certificados, seguimiento, horarios y configuración.
- `ibl-connect/supabase/`: Scripts SQL de esquema, RLS por roles (`admin`, `director`, `secretary`, `academic`, `tutor`, `student`), RPCs y buckets de almacenamiento.

---

## 3. Reglas de Seguridad y Secretos

1. **Variables públicas vs. secretos:** `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` (clave pública `anon`) residen en `wrangler.jsonc` (`vars`) y `.env` local (ignorado en Git). `SUPABASE_SERVICE_ROLE_KEY` nunca se almacena en Git ni en `wrangler.jsonc`; se configura cifrada como secret del Worker (`wrangler secret put SUPABASE_SERVICE_ROLE_KEY`).
2. **Row-Level Security (RLS):** El aislamiento multi-rol opera directamente en PostgreSQL/Supabase.

---

## 4. Comandos de Operación

```powershell
# Instalar dependencias y compilar SSR + Client Bundle
npm --prefix ibl-connect ci
npm --prefix ibl-connect run build

# Desplegar Worker ibl-connect a Cloudflare (ibl.neurolabsolutions.org)
.\ibl-connect\node_modules\.bin\wrangler.cmd deploy --config ibl-connect/dist/server/wrangler.json
```
