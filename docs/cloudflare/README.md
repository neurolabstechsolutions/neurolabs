# Documentación Técnica Interna — Ecosistema Cloudflare NeuroLabs

> **Uso interno y administrativo (Privado).** Esta carpeta documenta la realidad exacta de cada proyecto desplegado en la cuenta Cloudflare de **NEUROLABS TECH SOLUTIONS S.A.S.** sin omitir rutas, tablas ni limitaciones verificadas.  
> La ruta pública `/docs` del sitio web corporativo permanece generalizada por privacidad; esta documentación completa se consume únicamente en el repositorio interno y dentro del cPanel SaaS (`neurolabs-saas-admin`) detrás de `X-Master-Key`.

---

## 1. Identidad de Cuenta e Infraestructura Global

| Campo | Valor verificado |
| :--- | :--- |
| **Cuenta Cloudflare** | `Neurolabstechsolutions@gmail.com's Account` |
| **Account ID** | `293804fd29a27ee7eb8a8afa5a716493` |
| **Dominio Principal (Registrar + DNS)** | `neurolabsolutions.org` (Zone ID `0874463b4805d9f65edf1919b8f8c3a1`, estado `active`) |
| **Subdominio Workers** | `neurolabs-tech-solutions.workers.dev` |
| **Repositorio GitHub principal** | `https://github.com/neurolabstechsolutions/neurolabs.git` (rama `main`) |
| **Zona DNS secundaria previa** | `solutionsneurolabs.com` (Zone ID `8040459634f1abebfcc74e6ce2ccda68`, estado `initializing`) |
| **Nameservers asignados** | `kelly.ns.cloudflare.com`, `lochlan.ns.cloudflare.com` |

---

## 2. Inventario Real del Software Principal y Proyectos Desplegados

| # | Proyecto / Sistema | Tipo | URL Pública / Runtime | Repositorio / Código Fuente | Estado Verificado | Documento |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **00** | `NeuroLabs ERP Contable (v3.4.1)` | Software Contable Desktop (Electron + React + DIAN) | App Windows (`dist/` + `electron/main.js`) conectada a `neurolabs-erp-cloud` | `src/`, `electron/`, `package.json` (este repo) | En producción (`31` módulos privados + sector público) | [00-neurolabs-erp-desktop.md](./00-neurolabs-erp-desktop.md) |
| **01** | `neurolabs-erp-cloud` | Cloudflare Worker (API Edge) | `https://api.neurolabsolutions.org` | `cloudflare-worker/` (este repo) | En línea (`bd1c4979-6706-424c-96e0-588db00dddf3`) | [01-neurolabs-erp-cloud.md](./01-neurolabs-erp-cloud.md) |
| **02** | `neurolabs-web` | Cloudflare Worker Static Assets (SPA) | `https://neurolabsolutions.org` | `website/` (este repo) | En línea (`2a2438c1-fa41-40a3-8d36-e9bbb2be6622`) | [02-neurolabs-web.md](./02-neurolabs-web.md) |
| **03** | `neurolabs-saas-admin` | Cloudflare Pages (cPanel) | `https://admin.neurolabsolutions.org` | `saas-admin/` (este repo) | En línea (Git Provider `Yes`, rama `main`) | [03-neurolabs-saas-admin.md](./03-neurolabs-saas-admin.md) |
| **04** | `cultura-inventario-api` | Cloudflare Worker (API Edge) | `https://cultura-api.neurolabsolutions.org` | Externo (`C:\Users\jafet\Pictures\Cultura`) | En línea (`UP` en `/health`, DB `neon-postgresql`) | [04-cultura-inventario-api.md](./04-cultura-inventario-api.md) |
| **05** | `cultura-inventario-web` | Cloudflare Pages (Next.js) | `https://cultura.neurolabsolutions.org` | Externo (`C:\Users\jafet\Pictures\Cultura`) | En línea (Git Provider `Yes`, Next.js App Router) | [05-cultura-inventario-web.md](./05-cultura-inventario-web.md) |
| **06** | `puntajeperfecto-api` + `puntajeperfecto-web` | Cloudflare Worker + D1 + Assets SPA | `https://puntajeperfecto.neurolabsolutions.org` / `https://puntajeperfecto-api.neurolabsolutions.org` | `puntaje-perfecto/` (este repo) | En línea (`puntajeperfecto-db` D1 ENAM) | [06-puntaje-perfecto.md](./06-puntaje-perfecto.md) |
| **07** | `ibl-connect` | Cloudflare Worker (TanStack Start SSR + Neon) | `https://ibl.neurolabsolutions.org` | `ibl-connect/` (este repo) | En línea (LMS + ERP + Finanzas IBL · Neon) | [07-ibl-connect.md](./07-ibl-connect.md) |

---

## 3. Mapa de Interconexión Real

```text
[ERP Desktop Electron v3.4.1 (Windows)]
   │  JWT HS256 (Authorization: Bearer ...)
   ▼
[01. Worker: neurolabs-erp-cloud] ◄── POST /public/web-hit ── [02. Worker Assets: neurolabs-web]
   │  ▲                                                           (SPA React + WebDemandTracker)
   │  │ X-Master-Key (/admin/*)
   │  └────────────────────────── [03. Pages: neurolabs-saas-admin]
   ▼                                    │ (health checks + presets)
[Neon PostgreSQL]                       ├──► [04. Worker: cultura-inventario-api] ──► [Neon DB Cultura]
                                        └──► [05. Pages: cultura-inventario-web] (Next.js App Router)
```

---

## 4. Relación con el ERP de Escritorio (`SoftawareContable` v3.4.1)

El ERP principal (`src/`) se ejecuta en escritorio Windows (Electron + React + Vite + firma DIAN Node.js en `electron/dianClient.js`) y consume al Worker `neurolabs-erp-cloud` a través de `src/services/cloud/neonWorkerClient.ts` (`DEFAULT_NEON_WORKER_URL`):

- **31 módulos en `TabActiva` (`src/components/layout/Sidebar.tsx`):** 28 módulos de sector privado/contable + 3 módulos de `PUBLICO_ALCALDIA` (`pub_presupuesto`, `pub_tributario`, `pub_control`).
- **Sincronización de entidades:** 25 `COLLECTION_KEYS` más `PUBLIC_SECTOR_ARRAY_KEYS` enviadas por lotes de 150 registros vía `POST /sync/push`.

---

## 5. Comandos de Despliegue y Verificación

- **Worker `neurolabs-erp-cloud`:**
  ```powershell
  .\cloudflare-worker\node_modules\.bin\wrangler.cmd deploy --config cloudflare-worker/wrangler.toml
  ```
- **Web `neurolabs-web`:**
  ```powershell
  npm --prefix website run build
  .\cloudflare-worker\node_modules\.bin\wrangler.cmd deploy --config website/wrangler.jsonc
  ```
- **cPanel `neurolabs-saas-admin`:**
  ```powershell
  .\cloudflare-worker\node_modules\.bin\wrangler.cmd pages deploy saas-admin --project-name=neurolabs-saas-admin --branch=main --commit-dirty=true
  ```
- **Puntaje Perfecto (`puntajeperfecto-api` + `puntajeperfecto-web`):**
  ```powershell
  .\cloudflare-worker\node_modules\.bin\wrangler.cmd deploy --config puntaje-perfecto/worker/wrangler.toml
  npm --prefix puntaje-perfecto/web run build
  .\cloudflare-worker\node_modules\.bin\wrangler.cmd deploy --config puntaje-perfecto/web/wrangler.jsonc
  ```

---

## 6. Nota sobre Alcance de Evidencia (Cultura)

Los proyectos `cultura-inventario-api` y `cultura-inventario-web` pertenecen a un repositorio externo (`C:\Users\jafet\Pictures\Cultura`) fuera de este workspace. Su documentación refleja exclusivamente lo observado en Cloudflare (`wrangler`), la configuración registrada en `saas-admin/index.html`, la respuesta viva de `/health` y el HTML servido en producción, sin inventar rutas internas ni esquemas no inspeccionados.
