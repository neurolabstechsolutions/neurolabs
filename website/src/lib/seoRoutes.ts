export interface SeoRouteMeta {
  path: string;
  title: string;
  description: string;
  keywords?: string;
  priority?: string;
  changefreq?: "daily" | "weekly" | "monthly" | "yearly";
  noindex?: boolean;
}

export const SITE_ORIGIN = "https://neurolabsolutions.org";

export const PUBLIC_SEO_ROUTES: SeoRouteMeta[] = [
  {
    path: "/",
    title: "NeuroLabs | Inteligencia Artificial, ERP DIAN y Software Empresarial en Colombia",
    description:
      "NeuroLabs Tech Solutions S.A.S. diseña software empresarial a medida, ERP contable con facturación electrónica DIAN, gestión documental Ley 594 y agentes de inteligencia artificial en Colombia.",
    keywords:
      "NeuroLabs, NeuroLabs Tech Solutions, inteligencia artificial Colombia, ERP contable DIAN, software empresarial Colombia, facturación electrónica UBL 2.1, gestión documental Ley 594, agentes IA",
    priority: "1.0",
    changefreq: "weekly",
  },
  {
    path: "/soluciones",
    title: "Soluciones Tecnológicas | NeuroLabs ERP DIAN, Agentes IA y Ley 594",
    description:
      "Conoce nuestras soluciones en producción: NeuroLabs ERP contable y nómina DIAN, gestión documental SGDEA Ley 594, plataformas e-commerce y agentes de inteligencia artificial aplicados.",
    keywords:
      "ERP Colombia DIAN, software contable NIIF, gestión documental Ley 594, agentes de IA WhatsApp, comercio electrónico Colombia, NeuroLabs soluciones",
    priority: "0.95",
    changefreq: "weekly",
  },
  {
    path: "/erp-dian",
    title: "Software Contable y Facturación Electrónica DIAN en Colombia | NeuroLabs ERP",
    description:
      "Emite factura electrónica DIAN UBL 2.1, nómina electrónica, documento soporte y partida doble automática PUC/NIIF con firma XAdES-BES y respaldo en la nube.",
    keywords:
      "software facturacion electronica dian colombia, programa contable partida doble puc niif, nomina electronica dian pymes, documento soporte electronico, erp barranquilla magdalena",
    priority: "0.9",
    changefreq: "weekly",
  },
  {
    path: "/agentes-ia",
    title: "Agentes de Inteligencia Artificial para WhatsApp y Ventas | NeuroLabs IA",
    description:
      "Asistentes de IA conectados a tu catálogo real para responder clientes por WhatsApp y web en segundos, calificar prospectos y automatizar soporte 24/7 en Colombia.",
    keywords:
      "agentes ia whatsapp colombia, chatbot inteligencia artificial ventas pymes, automatizacion atencion al cliente ia, asistente virtual empresa colombia",
    priority: "0.9",
    changefreq: "weekly",
  },
  {
    path: "/gestion-documental-ley-594",
    title: "Software de Gestión Documental Ley 594 AGN para Alcaldías | NeuroLabs SGDEA",
    description:
      "Radicación consecutiva, tablas de retención documental TRD, control por dependencia y custodia criptográfica SHA-256 bajo Ley 594 para alcaldías y entidades públicas.",
    keywords:
      "software gestion documental ley 594, sgdea alcaldias colombia, tablas retencion documental trd agn, archivo digital entidades publicas",
    priority: "0.9",
    changefreq: "weekly",
  },
  {
    path: "/control-patrimonial-cultura",
    title: "SICP Control Patrimonial e Inventario Público con QR | NeuroLabs Cultura",
    description:
      "Plataforma de inventario institucional y patrimonio cultural para secretarías y alcaldías: placas QR SEC-CULT, cuentadantes RBAC, préstamos, comité de bajas y Paz y Salvo SHA-256.",
    keywords:
      "control patrimonial inventario publico colombia, software inventario secretaria de cultura, placas qr bienes publicos, paz y salvo almacenista sha-256, sicp cultura neurolabs",
    priority: "0.9",
    changefreq: "weekly",
  },
  {
    path: "/neurodoc-tools",
    title: "NeuroDoc Tools | Utilidades PDF Gratis y Documentos Colombia — NeuroLabs",
    description:
      "Plataforma propia de NeuroLabs Tech Solutions con 18+ herramientas gratuitas en navegador: unir, comprimir y firmar PDF, Cuenta de Cobro, Liquidación Laboral y Derecho de Petición.",
    keywords:
      "neurodoc tools, comprimir unir firmar pdf gratis colombia, cuenta de cobro pdf colombia, calculadora liquidacion laboral pdf, derecho de peticion pdf, herramientas neurolabs",
    priority: "0.9",
    changefreq: "weekly",
  },
  {
    path: "/desarrollo-web-ecommerce",
    title: "Desarrollo Web Corporativo y Tiendas E-Commerce Colombia | NeuroLabs",
    description:
      "Páginas web profesionales, portales cloud rápidos sobre Cloudflare Edge y tiendas online con pagos Wompi, PSE, Bold y PayU listas para posicionar en Google.",
    keywords:
      "desarrollo web colombia, tiendas virtuales ecommerce wompi pse bold, paginas web empresas barranquilla magdalena, posicionamiento seo colombia",
    priority: "0.9",
    changefreq: "weekly",
  },
  {
    path: "/marketing-digital",
    title: "Marketing Digital, SEO, Branding y Pauta en Colombia | NeuroLabs Growth",
    description:
      "Agencia y sistema de crecimiento digital en Colombia: posicionamiento en Google y Bing, marca visual de alta confianza, embudos por WhatsApp y pauta medible.",
    keywords:
      "marketing digital colombia, posicionamiento seo google colombia, agencia marketing barranquilla magdalena, embudos ventas whatsapp ia, pauta meta ads google ads colombia",
    priority: "0.9",
    changefreq: "weekly",
  },
  {
    path: "/nosotros",
    title: "Nosotros | NeuroLabs Tech Solutions S.A.S. — Visión y Equipo Directivo",
    description:
      "Conoce la misión, visión, propósito institucional y equipo directivo joven de NeuroLabs Tech Solutions S.A.S. desde el Magdalena hacia toda Colombia.",
    keywords:
      "NeuroLabs Tech Solutions S.A.S., sobre NeuroLabs, equipo directivo NeuroLabs, tecnología Sitionuevo Magdalena, empresa de software Colombia",
    priority: "0.9",
    changefreq: "monthly",
  },
  {
    path: "/portfolio",
    title: "Portafolio y Casos Reales | NeuroLabs Tech Solutions S.A.S.",
    description:
      "Explora plataformas y sistemas reales construidos por NeuroLabs: ERP Contable v3.4, Puntaje Perfecto ICFES, IBL Connect, Control Patrimonial Cultura y SGDEA Alcaldías.",
    keywords:
      "portafolio NeuroLabs, casos de éxito software Colombia, Puntaje Perfecto ICFES, IBL Connect, SGDEA Alcaldías, sistema patrimonio cultural",
    priority: "0.9",
    changefreq: "weekly",
  },
  {
    path: "/talento-magdalena",
    title: "Talento Magdalena · SENA y MinTIC | NeuroLabs Tech Solutions",
    description:
      "Iniciativa regional de NeuroLabs junto al SENA, MinTIC, colegios e instituciones para formar talento digital joven y transformar el Magdalena con tecnología real.",
    keywords:
      "Talento Magdalena, NeuroLabs SENA, MinTIC Magdalena, formación software jóvenes Magdalena, semillero tecnología Colombia",
    priority: "0.85",
    changefreq: "monthly",
  },
  {
    path: "/alianzas",
    title: "Alianzas Institucionales e Inversión | NeuroLabs Tech Solutions",
    description:
      "Programas de articulación tecnológica, transformación digital pública y alianzas estratégicas con instituciones y empresas en Colombia.",
    keywords:
      "alianzas tecnológicas Colombia, transformación digital alcaldías, inversión software Colombia, NeuroLabs alianzas",
    priority: "0.85",
    changefreq: "monthly",
  },
  {
    path: "/docs",
    title: "Documentación Pública y Arquitectura API | NeuroLabs",
    description:
      "Guías públicas de integración, arquitectura en la nube, estándares de facturación electrónica DIAN y consulta técnica de los servicios NeuroLabs.",
    keywords:
      "documentación NeuroLabs, API NeuroLabs, arquitectura Cloudflare Neon, integración facturación DIAN Colombia",
    priority: "0.8",
    changefreq: "monthly",
  },
  {
    path: "/marketplace",
    title: "Marketplace B2B de Proveedores y Servicios | NeuroLabs",
    description:
      "Directorio comercial y marketplace empresarial impulsado por NeuroLabs Tech Solutions para conectar proveedores y negocios en Colombia.",
    keywords:
      "marketplace B2B Colombia, proveedores NeuroLabs, comercio digital Colombia",
    priority: "0.8",
    changefreq: "weekly",
  },
  {
    path: "/proveedores/registro",
    title: "Registro de Proveedores | Marketplace NeuroLabs",
    description:
      "Inscribe tu empresa o portafolio comercial en la red de proveedores verificados del ecosistema NeuroLabs.",
    keywords:
      "registro proveedores NeuroLabs, alta proveedores Colombia, red comercial NeuroLabs",
    priority: "0.7",
    changefreq: "monthly",
  },
];

export const PRIVATE_NOINDEX_PREFIXES = [
  "/ventas",
  "/contabilidad",
  "/admin",
  "/dashboard",
  "/gestion-documental",
  "/documentos",
  "/analytics",
  "/automations",
];

export function resolveSeoForPath(pathname: string): SeoRouteMeta {
  const clean = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const exact = PUBLIC_SEO_ROUTES.find((r) => r.path === clean);
  if (exact) return exact;

  if (PRIVATE_NOINDEX_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`))) {
    return {
      path: clean,
      title: "Acceso Privado | NeuroLabs Tech Solutions",
      description: "Área operativa privada de NeuroLabs Tech Solutions S.A.S.",
      noindex: true,
    };
  }

  return PUBLIC_SEO_ROUTES[0];
}
