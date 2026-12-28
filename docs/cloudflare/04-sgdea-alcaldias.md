# 04 · NeuroLabs SGDEA (Microservicios Ley 594 / Alcaldías)

- **Repositorio independiente:** `C:\Users\jafet\Neurolasb-SGDA` (`Nuerolabs/Neurolasb-SGDA`)
- **Dominios en Cloudflare (`neurolabsolutions.org`):**
  - Web: `https://sgdea.neurolabsolutions.org`
  - SSO (Keycloak 24): `https://sso.neurolabsolutions.org`
  - API Gateway (Kong): `https://sgdea-api.neurolabsolutions.org`
- **Cloudflare Tunnel (`neurolabs-sgdea-demo`):** ID `1cab3cf3-8b36-463b-bb9b-0a3fcb2fec3c`

## Estado Actual (Demo Real en PC + Catálogo Comercial)
- Mientras se firma el primer contrato municipal, los 9 microservicios Java 21 / Node + Kong + Keycloak + PostgreSQL + MinIO + RabbitMQ + Elasticsearch corren en Docker local y se exponen de forma segura mediante `sgdea-cloudflared` (costo servidor: **\$0/mes**).
- Integrado en **Mapa Tecnológico** de `admin.neurolabsolutions.org` (filtro `SGDEA Alcaldías`) y en el **Tarifario & Proyectos 2027** de `comercial.neurolabsolutions.org`.
- Ver guía detallada de migración a VPS 24/7, endurecimiento de seguridad y tabla de costos en `C:\Users\jafet\Neurolasb-SGDA\docs\PRODUCCION_VPS_Y_COSTOS.md`.
