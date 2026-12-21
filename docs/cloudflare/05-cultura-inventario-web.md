# 05. `cultura-inventario-web` — Frontend Institucional (Secretaría de Cultura)

| Atributo | Valor verificado |
| :--- | :--- |
| **Nombre en Cloudflare** | `cultura-inventario-web` |
| **Tipo** | Cloudflare Pages (Next.js App Router) |
| **URL productiva** | `https://cultura-inventario-web.pages.dev` |
| **Git Provider en Cloudflare** | `Yes` |
| **Categoría en cPanel** | `Sector Público` (Preset `Plantilla SICP Cultura`, subdominio sugerido `cultura`) |
| **Ubicación de código fuente** | Repositorio externo fuera de este workspace (`C:\Users\jafet\Pictures\Cultura`) |

---

## 1. Evidencia Verificada en Producción

Al inspeccionar el HTML vivo servido en `https://cultura-inventario-web.pages.dev` se verificaron los siguientes metadatos y estructura:

- **Framework:** Next.js App Router.
- **`<title>`:** `Control Patrimonial e Inventario | Secretaría de Cultura`
- **Meta description:** `"Plataforma institucional de gestión, custodia y trazabilidad de bienes públicos y patrimonio cultural."`

---

## 2. Relación con el Ecosistema NeuroLabs

1. **Par frontend de `cultura-inventario-api`:** consume el Worker `https://cultura-inventario-api.neurolabs-tech-solutions.workers.dev` respaldado en Neon PostgreSQL.
2. **Registrado en `neurolabs-saas-admin`:** mediante el preset `SICP Secretaría de Cultura` (`#btn-preset-cultura`), lo que permite monitorear su referencia web, subdominio planeado (`cultura.solutionsneurolabs.com`) y estado del backend asociado desde el cPanel central.
3. **Separación de productos:** mientras `neurolabs-web` presenta el portafolio corporativo de NeuroLabs y el ERP contable/DIAN, `cultura-inventario-web` es una entrega vertical independiente para control patrimonial y bienes culturales del sector público.

---

## 3. Alcance y Límites de esta Ficha

Como el código fuente de `cultura-inventario-web` vive fuera de `SoftawareContable` (`C:\Users\jafet\Pictures\Cultura`), no se listan rutas privadas internas de Next.js ni componentes internos no leídos directamente en este workspace. Esta ficha documenta estrictamente lo verificado en Cloudflare Pages, el HTML público en línea y su configuración en `saas-admin`.
