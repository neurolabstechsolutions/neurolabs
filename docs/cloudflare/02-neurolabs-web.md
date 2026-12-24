# 02. `neurolabs-web` — Sitio Web Corporativo, Portafolio y Telemetría de Demanda

| Atributo | Valor verificado |
| :--- | :--- |
| **Nombre en Cloudflare** | `neurolabs-web` |
| **Tipo** | Cloudflare Worker con Static Assets (SPA) |
| **URL productiva** | `https://neurolabs-web.neurolabs-tech-solutions.workers.dev` |
| **Último deployment observado** | `2a2438c1-fa41-40a3-8d36-e9bbb2be6622` |
| **Archivos fuente y config** | `website/wrangler.jsonc`, `website/package.json`, `website/vite.config.ts`, `website/src/App.tsx`, `website/src/lib/webTelemetry.ts`, `website/src/lib/brand.ts`, `website/api/chat.ts` |
| **Configuración `wrangler.jsonc`** | `assets.directory = "./dist"`, `not_found_handling = "single-page-application"` |

---

## 1. Propósito y Arquitectura Real

Es el sitio web principal de **NEUROLABS TECH SOLUTIONS S.A.S.** compilado con Vite + React (React Router v6) y servido como aplicación estática SPA desde el edge de Cloudflare (`./dist`).

Separa la presentación corporativa editorial de la documentación privada e incluye recolección ligera de demanda web hacia el Worker `neurolabs-erp-cloud`.

---

## 2. Rutas Corporativas Principales (Diseño Editorial Actualizado)

| Ruta | Función real |
| :--- | :--- |
| `/` | Portada corporativa ejecutiva: presentación institucional de la compañía, propuesta de valor, acceso a soluciones y contacto. |
| `/soluciones` | Catálogo de soluciones tecnológicas, ERP contable/DIAN, plataformas sector público y automatización. |
| `/nosotros` | Identidad corporativa, equipo directivo, visión de crecimiento e innovación tecnológica. |
| `/portfolio` | Portafolio de sistemas desplegados y casos de ingeniería presentados al mercado. |
| `/docs` | Documentación pública de nivel general (mantiene privacidad de arquitectura interna y endpoints administrativos). |

---

## 3. Rutas Adicionales Presentes en `website/src/App.tsx`

> Heredadas de la base original `neurometric-insights` dentro del mismo paquete React Router:

- **Dashboards y automatización:** `/dashboard/usage`, `/dashboard/billing`, `/dashboard/automations`, `/automations`, `/dashboard/analytics`, `/analytics`
- **Marketplace y Core AI:** `/marketplace`, `/marketplace/:domain`, `/admin/core-ai`
- **Registro de proveedores:** `/proveedores/registro`, `/:domain/proveedores/registro`, `/marketplace/proveedores/registro`
- **Módulo web de ventas:** `/ventas/login`, `/ventas`, `/ventas/nueva`, `/ventas/gastos`, `/ventas/pendientes`, `/ventas/historial`, `/ventas/business`
- **Módulo web contable (`/contabilidad/*`):** `/contabilidad/login`, índice `/contabilidad`, `reportes`, `patrimonio`, `cuentas`, `asientos`, `activos`, `facturacion`, `conciliacion`, `cxp`, `caja-menor`, `impuestos`, `certificados`, `nomina`, `terceros`, `exogena`, `tesoreria`, `recibos`, `egresos`, `asientos-niif`, `periodos`, `centros-costos`, `documentos`, `gestion-documental`
- **Acceso directo documental:** `/gestion-documental`, `/documentos`

---

## 4. Telemetría Web (`WebDemandTracker`)

Implementada en `website/src/lib/webTelemetry.ts`:

- Registra `pageview` en cada navegación y clics de conversión sobre CTAs identificados:
  - `cta:whatsapp`
  - `cta:solicitar_demo`
  - `cta:ver_agentes`
  - `cta:portafolio`
  - `cta:chat_ia`
  - `cta:contacto_directo`
- Envía eventos por `navigator.sendBeacon` (con fallback `fetch` + `keepalive`) al endpoint `POST /public/web-hit` de `neurolabs-erp-cloud`.
- Omite envíos automáticamente cuando el origen es `localhost` o `127.0.0.1` para no contaminar métricas productivas.

---

## 5. Limitaciones y Pendientes Verificados

1. **Asistente `/api/chat` (`website/api/chat.ts`):** este archivo es un handler estilo Vercel serverless que depende de variables (`VITE_GROQ_API_KEY` / `GEMINI_API_KEYS`). Al desplegar `neurolabs-web` como **Worker Static Assets puro** (`./dist`), `/api/chat` **no** se ejecuta en Cloudflare salvo que se configure un endpoint backend compatible o se monte como Worker dinámico.
2. **Número de WhatsApp en `website/src/lib/brand.ts`:** contiene aún el valor placeholder `whatsappNumber: "573001234567"`, pendiente de reemplazo por la línea comercial definitiva de la empresa.
3. **Dominio personalizado:** `neurolabsolutions.org` y `www.neurolabsolutions.org` ya están enlazados como Worker Custom Domains en Cloudflare (adicionalmente conserva `neurolabs-web.neurolabs-tech-solutions.workers.dev`).
