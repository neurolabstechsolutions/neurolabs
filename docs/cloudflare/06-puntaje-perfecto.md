# 06 · Puntaje Perfecto (`puntajeperfecto-api` + `puntajeperfecto-web`)

Plataforma educativa **Puntaje Perfecto** para preparación **ICFES Saber 11°**, migrada desde la aplicación heredada PHP/MySQL hacia arquitectura serverless en Cloudflare Workers, Cloudflare D1 y React + TypeScript.

---

## 1. Despliegue en Cloudflare

| Componente | Nombre Cloudflare | Tipo | URL de Producción |
| :--- | :--- | :--- | :--- |
| **API Backend** | `puntajeperfecto-api` | Cloudflare Worker + D1 | `https://puntajeperfecto-api.neurolabsolutions.org` |
| **Base de Datos** | `puntajeperfecto-db` | Cloudflare D1 (`ENAM`) | Binding `DB` (`5876fe17-e6a1-4647-a420-1c0ddfecf2be`) |
| **Frontend SPA** | `puntajeperfecto-web` | Worker Static Assets (Vite + React + Tailwind) | `https://puntajeperfecto.neurolabsolutions.org` |

---

## 2. Arquitectura y Directorios en el Repositorio

- `puntaje-perfecto/worker/`
  - `wrangler.toml`: Configuración del Worker, dominio personalizado `puntajeperfecto-api.neurolabsolutions.org` y binding D1 `DB`.
  - `schema.sql`: Esquema de 18 tablas en SQLite/D1 (`usuarios`, `dominios`, `recursos`, `videos`, `video_progreso`, `quizzes`, `quiz_preguntas`, `quiz_intentos`, `quiz_respuestas_error`, `clases_envivo`, `clase_chat`, `clase_reacciones`, `clase_asistencia`, `buzon_mensajes`, `buzon_respuestas`, `sistema_config`, `telemetria_tiempo`) + siembra inicial de los 25 dominios ICFES (5 por materia).
  - `seed_materials.sql`: Siembra de 8 guías ICFES 2026-A en `recursos` y el video de inducción en `videos`.
  - `src/index.ts`: API REST completa con autenticación JWT HMAC-SHA256 (`AUTH_SECRET`), hashing de contraseñas PBKDF2-SHA256 con salt, control de roles (`admin`, `tutor`, `estudiante`), bootstrap único de Dirección (`POST /auth/bootstrap-director`) cuando no existe ningún administrador activo, gestión de estudiantes/tutores, simulacros con calificación ponderada ICFES, videoteca, clases en vivo, buzón y analíticas.
- `puntaje-perfecto/web/`
  - `wrangler.jsonc`: Configuración de Static Assets SPA (`not_found_handling: "single-page-application"`) y dominio `puntajeperfecto.neurolabsolutions.org`.
  - `public/materiales/` y `public/img/`: Guías académicas (`.pdf`, `.docx`, `.mp4`) e identidad visual de Puntaje Perfecto.
  - `src/`: Componentes modulares (`LandingView`, `UsersPanel`, `SubjectsPanel`, `VideosPanel`, `QuizzesPanel`, `LiveAndBuzonPanel`, `ReportsAndRankingPanel`, `App`).

---

## 3. Reglas Operativas y Nueva Temporada

1. **Inicio limpio para nueva temporada:** La base D1 inicia sin estudiantes ni administradores heredados. Al abrir `https://puntajeperfecto.neurolabsolutions.org` por primera vez (`hasAdmin: false`), se muestra el formulario único **Configuración Inicial de Dirección** para crear la cuenta del Director con su propia contraseña.
2. **Almacenamiento de materiales:** Como Cloudflare R2 aún no está activado en la cuenta, los archivos propios de la temporada se sirven desde Static Assets (`/materiales/...`) y los enlaces externos (Google Drive, YouTube, Vimeo, Meet, Zoom) se registran sin límite de peso desde la plataforma.
3. **Respaldo de secretos:** `AUTH_SECRET` está guardado cifrado como secret en el Worker (`wrangler secret put AUTH_SECRET`) y nunca se almacena en el repositorio Git.

---

## 4. Comandos de Operación

```powershell
# Reaplicar esquema en D1 (solo si se requiere en entorno nuevo)
.\cloudflare-worker\node_modules\.bin\wrangler.cmd d1 execute puntajeperfecto-db --remote --file=puntaje-perfecto/worker/schema.sql

# Desplegar Worker API
.\cloudflare-worker\node_modules\.bin\wrangler.cmd deploy --config puntaje-perfecto/worker/wrangler.toml

# Compilar y desplegar Frontend Web
npm --prefix puntaje-perfecto/web run build
.\cloudflare-worker\node_modules\.bin\wrangler.cmd deploy --config puntaje-perfecto/web/wrangler.jsonc
```
