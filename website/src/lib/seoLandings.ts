export interface FaqEntry {
  question: string;
  answer: string;
}

export const LANDING_FAQ_ITEMS: FaqEntry[] = [
  {
    question: "¿Cómo garantiza NeuroLabs la seguridad y privacidad de los datos contables y documentos?",
    answer:
      "Cada empresa o entidad opera con aislamiento lógico independiente en PostgreSQL (Neon), tráfico cifrado TLS 1.3 sobre la red Cloudflare, verificación de integridad criptográfica SHA-256 para expedientes y firma digital XML XAdES-BES usando el certificado .p12 propio del contribuyente sin terceros opacos.",
  },
  {
    question: "¿El software ERP cumple con la facturación electrónica y nómina ante la DIAN en Colombia?",
    answer:
      "Sí. NeuroLabs ERP Contable emite factura electrónica UBL 2.1, notas crédito y débito, documento soporte para no obligados a facturar, eventos RADIAN y nómina electrónica con cálculo exacto de CUFE/CUDE y generación automática de asientos por partida doble bajo PUC Colombia y NIIF.",
  },
  {
    question: "¿Pueden implementarlo pymes pequeñas, contadores o alcaldías fuera de Bogotá?",
    answer:
      "Sí. Operamos desde Sitionuevo, Magdalena, con despliegue en todo el Caribe y Colombia (Barranquilla, Santa Marta, Cartagena, Bogotá, Medellín, Cali y municipios). La implementación es acompañada directamente por nuestro equipo técnico.",
  },
  {
    question: "¿El sistema de Gestión Documental cumple con la Ley 594 de 2000 y tablas TRD del AGN?",
    answer:
      "Sí. Nuestra arquitectura SGDEA contempla radicación consecutiva de entrada/salida, series y subseries documentales con Tablas de Retención Documental (TRD), control de acceso por dependencia, bitácora inmutable de auditoría y hash SHA-256 por documento.",
  },
  {
    question: "¿Cómo funcionan los Agentes de Inteligencia Artificial para WhatsApp y ventas?",
    answer:
      "Entrenamos un asistente comercial conectado únicamente a tu catálogo real, precios, horarios y manuales. Responde dudas en segundos 24/7, califica prospectos y agenda demostraciones o traslada conversaciones a tu asesor humano por WhatsApp o web.",
  },
  {
    question: "¿Qué pasa si ya tengo contabilidad o tienda en otro sistema?",
    answer:
      "Realizamos migración guiada de terceros, plan de cuentas PUC, catálogos de productos y saldos iniciales, además de integrar pasarelas de pago colombianas como Wompi, PSE, PayU y Bold en portales web y e-commerce.",
  },
  {
    question: "¿El código y la operación dependen de licencias caras por cada usuario?",
    answer:
      "No cobramos sobrecostos abusivos por puesto de trabajo ni amarramos tus datos. Trabajamos con planes transparentes según el tamaño de tu empresa o entidad, con propiedad total de tus registros y respaldo en la nube.",
  },
  {
    question: "¿Cómo solicito una demostración en vivo sin compromiso?",
    answer:
      "Puedes escribirnos directamente por WhatsApp o al correo ventas@neurolabsolutions.org. En una sesión de 20 minutos revisamos tu operación actual y te mostramos el sistema funcionando en tiempo real.",
  },
];

export interface SeoLandingConfig {
  slug: string;
  eyebrow: string;
  h1: string;
  lead: string;
  ctaText: string;
  whatsappMessage: string;
  audienceTitle: string;
  audience: string[];
  featuresTitle: string;
  features: Array<{
    title: string;
    detail: string;
  }>;
  securityNote: string;
  relatedLinks: Array<{
    label: string;
    href: string;
  }>;
}

export const SEO_LANDINGS: Record<string, SeoLandingConfig> = {
  "/erp-dian": {
    slug: "/erp-dian",
    eyebrow: "ERP Contable & DIAN · Colombia",
    h1: "Software contable con facturación electrónica DIAN y partida doble automática.",
    lead: "Controla ventas, compras, nómina electrónica, tesorería, exógena y estados financieros NIIF bajo PUC Colombia en un sistema diseñado para operar con seguridad y cero reprocesos.",
    ctaText: "Ver demo del ERP DIAN",
    whatsappMessage: "Hola NeuroLabs, quiero ver una demostración del ERP Contable y Facturación DIAN.",
    audienceTitle: "Ideal para contadores, pymes, distribuidoras y empresas de servicios",
    audience: [
      "Emisión oficial de Factura Electrónica UBL 2.1 con firma XAdES-BES (.p12) y CUFE",
      "Notas Crédito, Notas Débito, Documento Soporte y eventos RADIAN integrados",
      "Nómina electrónica, caja menor, conciliación bancaria y cuentas por cobrar/pagar",
      "Balance General, Estado de Resultados, Formularios 300/350 y medios magnéticos",
    ],
    featuresTitle: "Arquitectura pensada para responder ante auditoría y revisoría fiscal",
    features: [
      {
        title: "Partida doble sin descuadres",
        detail: "Cada factura, compra, egreso o pago de nómina crea automáticamente su comprobante contable balanceado (débito = crédito).",
      },
      {
        title: "Respaldo híbrido Desktop + Nube",
        detail: "Opera con agilidad en escritorio Windows sincronizado con PostgreSQL en la nube (Neon) y Cloudflare Workers.",
      },
      {
        title: "Certificados e informes ejecutivos PDF",
        detail: "Genera certificados de retención, libros auxiliares y reportes listos para junta o inspección tributaria.",
      },
    ],
    securityNote: "Tu certificado digital .p12 firma localmente en tu entorno con protocolo XMLDSig XAdES-BES antes de transmitir por HTTPS/WS-Security directo a la DIAN.",
    relatedLinks: [
      { label: "Ver todas las soluciones", href: "/soluciones" },
      { label: "Explorar portafolio real", href: "/portfolio" },
      { label: "Solicitar acceso o cotización", href: "/alianzas" },
    ],
  },
  "/agentes-ia": {
    slug: "/agentes-ia",
    eyebrow: "Inteligencia Artificial Aplicada · Ventas 24/7",
    h1: "Agentes de IA para WhatsApp y web que responden y venden con tus datos reales.",
    lead: "Automatiza la atención comercial y técnica de tu negocio con asistentes entrenados exclusivamente con tus catálogos, precios, reglas y agenda — sin respuestas inventadas.",
    ctaText: "Probar agente comercial",
    whatsappMessage: "Hola NeuroLabs, quiero implementar un Agente de IA para ventas y atención en mi empresa.",
    audienceTitle: "Qué resuelve un agente NeuroLabs desde la primera semana",
    audience: [
      "Respuestas inmediatas en menos de 3 segundos en horarios extendidos y fines de semana",
      "Calificación automática de prospectos antes de pasar la conversación a tu equipo humano",
      "Consulta estructurada sobre manuales internos, inventario, tarifas y preguntas frecuentes",
      "Registro ordenado de oportunidades para seguimiento comercial continuo",
    ],
    featuresTitle: "IA controlada, medible y conectada a tu operación",
    features: [
      {
        title: "Cero alucinaciones fuera de tu documentación",
        detail: "El agente responde únicamente con base en la ficha técnica, catálogo y políticas aprobadas por tu empresa.",
      },
      {
        title: "Escalamiento transparente a humano",
        detail: "Cuando el cliente solicita negociación especial o cierre, transfiere el contexto completo a tu asesor comercial.",
      },
      {
        title: "Integración con canales propios",
        detail: "Conecta formularios web, WhatsApp Business y tableros internos sin depender de plataformas cerradas costosas.",
      },
    ],
    securityNote: "Las conversaciones e información privada de catálogo se procesan bajo políticas de acceso restringido, sin entrenar modelos públicos con los secretos comerciales de tu negocio.",
    relatedLinks: [
      { label: "Ver catálogo completo de agentes", href: "/soluciones#agentes" },
      { label: "Conocer ERP Contable DIAN", href: "/erp-dian" },
      { label: "Consultar documentación técnica", href: "/docs" },
    ],
  },
  "/gestion-documental-ley-594": {
    slug: "/gestion-documental-ley-594",
    eyebrow: "Sector Público y Archivo · Ley 594 / AGN",
    h1: "Sistema de Gestión Documental (SGDEA) bajo Ley 594 para alcaldías y entidades.",
    lead: "Digitaliza radicación de correspondencia, expedientes administrativos, Tablas de Retención Documental (TRD) y custodia criptográfica SHA-256 con trazabilidad de auditoría.",
    ctaText: "Solicitar propuesta institucional",
    whatsappMessage: "Hola NeuroLabs, quiero información del Sistema de Gestión Documental SGDEA Ley 594.",
    audienceTitle: "Diseñado para secretarías, alcaldías, personerías y archivos centrales",
    audience: [
      "Ventanilla única con radicación consecutiva automática de comunicaciones oficiales",
      "Organización jerárquica por dependencias, series, subseries y Tablas de Retención (TRD)",
      "Sellado criptográfico SHA-256 y bitácora inmutable de lectura, descarga y transferencia",
      "Control estricto de roles y permisos por secretaría u oficina productora",
    ],
    featuresTitle: "Seguridad jurídica y transparencia documental verificable",
    features: [
      {
        title: "Verificación de integridad SHA-256",
        detail: "Cada documento custodiado registra huella criptográfica para comprobar que no ha sufrido alteraciones posteriores.",
      },
      {
        title: "Búsqueda rápida por expediente o tercero",
        detail: "Localiza actos administrativos, contratos o respuestas ciudadanas en segundos desde cualquier dependencia autorizada.",
      },
      {
        title: "Acompañamiento técnico y migración",
        detail: "Despliegue en infraestructura en la nube o servidor institucional con capacitación presencial o remota.",
      },
    ],
    securityNote: "Cumplimiento técnico alineado con lineamientos del Archivo General de la Nación (Ley 594 de 2000), control de sesiones SSO y respaldo cifrado.",
    relatedLinks: [
      { label: "Ver proyectos sector público", href: "/portfolio" },
      { label: "Control Patrimonial SICP Cultura", href: "/control-patrimonial-cultura" },
      { label: "Explorar todas las soluciones", href: "/soluciones" },
    ],
  },
  "/control-patrimonial-cultura": {
    slug: "/control-patrimonial-cultura",
    eyebrow: "SICP Cultura · Inventario Público y Control Patrimonial",
    h1: "Control patrimonial e inventario institucional con placas QR y Paz y Salvo SHA-256.",
    lead: "Administra bienes devolutivos, consumibles y patrimonio artístico para secretarías, casas de cultura y alcaldías: custodia por cuentadante, semáforo de préstamos, comité de bajas y ventanilla ciudadana.",
    ctaText: "Solicitar demo SICP Cultura",
    whatsappMessage: "Hola NeuroLabs, quiero información y demostración de SICP Control Patrimonial e Inventario (Cultura).",
    audienceTitle: "Diseñado para secretarías de cultura, almacenes generales, alcaldías y control interno",
    audience: [
      "Radicación e incorporación de activos con consecutivo oficial SEC-CULT y ficha técnica o cultural",
      "Etiquetas térmicas con código QR y ventanilla ciudadana pública (/consultar) de placa e inventario",
      "Custodia multi-sede y por cuentadante con roles RBAC (Super Admin, Almacenista, Auditor, Cuentadante)",
      "Actas de traslado masivo, semáforo preventivo de préstamos 24h y certificados de Paz y Salvo SHA-256",
    ],
    featuresTitle: "Trazabilidad pública sin borrado físico ni hojas dispersas",
    features: [
      {
        title: "Auditoría inmutable y cero borrado físico",
        detail: "Cada alta, traslado, préstamo, depreciación lineal y dictamen de baja conserva historial completo de cambios (snapshot diff).",
      },
      {
        title: "Ventanilla pública de Placa y Paz y Salvo",
        detail: "Cualquier ciudadano o auditor verifica en segundos la autenticidad de una placa o certificado mediante su código QR o hash SHA-256.",
      },
      {
        title: "Arquitectura Multi-Tenant lista para municipios",
        detail: "Cada secretaría o entidad opera aislada por NIT sobre Cloudflare Edge y Neon PostgreSQL, con carga masiva por lotes CSV/XLSX.",
      },
    ],
    securityNote: "Trazabilidad estricta por rol RBAC, almacenamiento aislado por NIT institucional y validación criptográfica SHA-256 en actas de custodia y certificados de Paz y Salvo.",
    relatedLinks: [
      { label: "Abrir SICP Cultura en vivo", href: "https://cultura.neurolabsolutions.org/" },
      { label: "Gestión Documental Ley 594", href: "/gestion-documental-ley-594" },
      { label: "Software Financiero y DIAN", href: "/erp-dian" },
    ],
  },
  "/neurodoc-tools": {
    slug: "/neurodoc-tools",
    eyebrow: "NeuroDoc Tools · Producto Propio & Tráfico Orgánico",
    h1: "Suite gratuita de PDF y documentos legales de Colombia con procesamiento 100% privado.",
    lead: "tools.neurolabsolutions.org es una plataforma propia de NeuroLabs Tech Solutions S.A.S. creada para ofrecer 14 utilidades PDF y 4 generadores legales/laborales en el navegador, atrayendo tráfico calificado de empresas y contadores hacia nuestras soluciones SaaS.",
    ctaText: "Solicitar suite o marca propia",
    whatsappMessage: "Hola NeuroLabs, vi NeuroDoc Tools (tools.neurolabsolutions.org) y quiero información sobre sus soluciones o desarrollos a medida.",
    audienceTitle: "Herramientas operativas disponibles gratis hoy en tools.neurolabsolutions.org",
    audience: [
      "14 utilidades PDF sin subir archivos a terceros: unir, dividir, comprimir, firmar, marca de agua, rotar, reordenar y convertir",
      "Generador de Cuenta de Cobro en PDF listo para independientes y contratistas en Colombia",
      "Calculadora y soporte PDF de Liquidación Laboral, Certificado Laboral y Derecho de Petición",
      "Motor SEO prerenderizado que genera tráfico recurrente y dirige prospectos hacia NeuroLabs ERP y SGDEA",
    ],
    featuresTitle: "Por qué construimos herramientas abiertas con marca propia",
    features: [
      {
        title: "Procesamiento local de alta privacidad",
        detail: "Los documentos de nuestros usuarios se procesan directamente en la memoria de su navegador sin almacenarse en servidores externos.",
      },
      {
        title: "Motor de tráfico y posicionamiento orgánico",
        detail: "Cada herramienta cuenta con ruta SEO dedicada en Google para atraer pymes, contadores y talento administrativo todos los días.",
      },
      {
        title: "Integración con marca corporativa y licenciamiento",
        detail: "También implementamos portales de herramientas o flujos documentales personalizados bajo el dominio propio de tu empresa o entidad.",
      },
    ],
    securityNote: "NeuroDoc Tools opera sobre Cloudflare Edge con TLS 1.3, encabezados estrictos de seguridad y procesamiento en cliente para máxima confidencialidad documental.",
    relatedLinks: [
      { label: "Abrir NeuroDoc Tools en línea", href: "https://tools.neurolabsolutions.org/" },
      { label: "Software Financiero y DIAN", href: "/erp-dian" },
      { label: "Marketing Digital y SEO", href: "/marketing-digital" },
    ],
  },
  "/desarrollo-web-ecommerce": {
    slug: "/desarrollo-web-ecommerce",
    eyebrow: "Cloudflare Edge & Comercio Digital",
    h1: "Páginas web corporativas, portales y tiendas E-Commerce rápidas y seguras en Colombia.",
    lead: "Construimos sitios y plataformas a medida que cargan en milisegundos, inspiran confianza desde el primer segundo, posicionan en Google y aceptan Wompi, PSE, PayU y Bold.",
    ctaText: "Cotizar sitio o tienda web",
    whatsappMessage: "Hola NeuroLabs, quiero cotizar una página web o tienda e-commerce profesional.",
    audienceTitle: "Ingeniería web orientada a confianza visual y captación de clientes",
    audience: [
      "Arquitectura sobre Cloudflare Workers y Pages con HTTPS estricto y encabezados de seguridad",
      "Optimización SEO técnica completa: HTML por ruta, Schema.org, sitemaps y Core Web Vitals",
      "Integración con pasarelas colombianas (Wompi, PSE, Bold, PayU) y WhatsApp directo",
      "Panel propio de analítica comercial y demanda web sin depender de plugins vulnerables",
    ],
    featuresTitle: "Diferencia real frente a plantillas lentas e inseguras",
    features: [
      {
        title: "Velocidad extrema en cualquier celular",
        detail: "Interfaces ligeras sin sobrecarga de scripts pesados para no perder clientes con datos móviles lentos.",
      },
      {
        title: "Seguridad sin mantenimiento frágil",
        detail: "Sin plugins vulnerables de terceros: despliegue inmutable con protección DDoS y TLS 1.3 en el borde.",
      },
      {
        title: "Posicionamiento local y nacional",
        detail: "Estructura semántica preparada para aparecer en Google y Bing ante búsquedas específicas de tus servicios.",
      },
    ],
    securityNote: "Todos nuestros portales se despliegan con SSL/TLS estricto, Content-Security-Policy, aislamiento CORS y monitoreo de disponibilidad en tiempo real.",
    relatedLinks: [
      { label: "Ver portafolio real", href: "/portfolio" },
      { label: "Marketing Digital & SEO", href: "/marketing-digital" },
      { label: "Conocer NeuroLabs", href: "/nosotros" },
    ],
  },
  "/marketing-digital": {
    slug: "/marketing-digital",
    eyebrow: "NeuroLabs Growth · Marketing Digital, SEO y Conversión",
    h1: "Atrae clientes reales con marca visual confiable, SEO en Google y embudos automatizados.",
    lead: "Combinamos posicionamiento en buscadores, diseño visual que transmite seguridad, pauta estratégica y Agentes IA en WhatsApp para convertir visitas en ventas medibles.",
    ctaText: "Solicitar diagnóstico de marketing",
    whatsappMessage: "Hola NeuroLabs, quiero un diagnóstico de Marketing Digital, SEO y captación de clientes para mi empresa.",
    audienceTitle: "Ideal para empresas, clínicas, comercios y marcas que quieren crecer con orden",
    audience: [
      "Posicionamiento orgánico en Google y Bing con páginas rápidas y arquitectura SEO técnica",
      "Identidad visual y sitios web enfocados en generar seguridad y confianza inmediata",
      "Campañas rastreables con enlaces UTM en Instagram, Facebook, LinkedIn y Google Ads",
      "Conexión directa a WhatsApp Business y Agentes IA 24/7 para no perder ningún prospecto",
    ],
    featuresTitle: "Marketing conectado con datos reales, no con likes vacíos",
    features: [
      {
        title: "Atribución y analítica propia en tiempo real",
        detail: "Mide qué canal, anuncio o búsqueda en Google está generando más clics, formularios y conversaciones reales de venta.",
      },
      {
        title: "Velocidad Edge que multiplica conversiones",
        detail: "Tus campañas aterrizan en páginas rápidas alojadas sobre Cloudflare sin tiempos muertos que desperdicien presupuesto de pauta.",
      },
      {
        title: "Integración total con tu área comercial",
        detail: "Cada prospecto captado pasa directo con su historial y canal de origen para que tu equipo cierre más rápido.",
      },
    ],
    securityNote: "Cumplimiento de buenas prácticas de privacidad, cifrado TLS 1.3 en todas las páginas de aterrizaje y analítica propia sin scripts invasivos.",
    relatedLinks: [
      { label: "Desarrollo Web y E-Commerce", href: "/desarrollo-web-ecommerce" },
      { label: "Agentes de IA para Ventas", href: "/agentes-ia" },
      { label: "Herramientas NeuroDoc", href: "https://tools.neurolabsolutions.org" },
    ],
  },
};
