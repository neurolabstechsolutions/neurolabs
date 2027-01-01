import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Mail } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";
import { BRAND, getMailtoUrl, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

interface ProjectEntry {
  id: string;
  category: "erp" | "ia" | "gov" | "commerce" | "edu" | "health";
  categoryLabel: string;
  title: string;
  clientScope: string;
  description: string;
  outcome: string;
  stack: string[];
  liveUrl?: string;
}

const CATEGORIES = [
  { id: "all", label: "Todos" },
  { id: "erp", label: "ERP y Finanzas" },
  { id: "ia", label: "Inteligencia Artificial" },
  { id: "gov", label: "Sector Público" },
  { id: "commerce", label: "Comercio y Nube" },
  { id: "edu", label: "Educación" },
  { id: "health", label: "Salud" },
] as const;

const FEATURED_CASES = [
  {
    id: "erp-dian",
    label: "Sistema Insignia · Software Financiero y DIAN",
    title: "NeuroLabs Software Financiero & ERP Contable",
    summary:
      "Plataforma financiera web (contabilidad.neurolabsolutions.org) y de escritorio Windows con sincronización en la nube para emitir facturación electrónica UBL 2.1, nómina, documento soporte, tesorería, control real de caja menor y estados financieros NIIF bajo PUC Colombia.",
    highlights: [
      "Firma digital XAdES-BES y envío directo WCF a la DIAN",
      "Partida doble automática en ventas, compras, caja menor y nómina",
      "Informes ejecutivos PDF, formularios 300/350 y simulador financiero",
    ],
    metrics: [
      { label: "Norma", value: "DIAN + NIIF" },
      { label: "Módulos", value: "28 activos" },
    ],
    dark: true,
  },
  {
    id: "sgd-agn",
    label: "Sector Público · Gestión Documental",
    title: "Archivo Digital y Custodia SHA-256",
    summary:
      "Sistema institucional para radicación consecutiva, clasificación por Tablas de Retención Documental (TRD) y custodia criptográfica de expedientes públicos con bitácora inmutable por dependencia.",
    highlights: [
      "Cumplimiento Ley 594 de 2000 y lineamientos AGN",
      "Integración preparada para flujos SIGEP y SECOP",
      "Control estricto de permisos y verificación SHA-256",
    ],
    metrics: [
      { label: "Integridad", value: "SHA-256" },
      { label: "Cumplimiento", value: "Ley 594" },
    ],
    dark: false,
  },
];

const PROJECTS: ProjectEntry[] = [
  {
    id: "agentes-comerciales",
    category: "ia",
    categoryLabel: "Inteligencia Artificial",
    title: "Agentes Comerciales 24/7 en WhatsApp y Web",
    clientScope: "PYMEs de servicios y comercio",
    description:
      "Asistentes entrenados con catálogo, precios y preguntas frecuentes para calificar prospectos en menos de 3 segundos y agendar reuniones comerciales.",
    outcome: "Menor pérdida de leads fuera de horario laboral",
    stack: ["Llama 3.3", "WhatsApp API", "TypeScript"],
  },
  {
    id: "rag-operaciones",
    category: "ia",
    categoryLabel: "Inteligencia Artificial",
    title: "Asistente RAG sobre Manuales y Normativa",
    clientScope: "Equipos operativos y soporte interno",
    description:
      "Consulta conversacional sobre documentos PDF internos, reglamentos e inventarios con respuestas verificables y citas a la fuente original.",
    outcome: "Búsqueda técnica inmediata sin revisar carpetas manualmente",
    stack: ["RAG Vectorial", "PDF Parsing", "Control de acceso"],
  },
  {
    id: "cpanel-cloud",
    category: "erp",
    categoryLabel: "ERP y Finanzas",
    title: "Consola Multi-Empresa y Analítica SaaS",
    clientScope: "Contadores y administración central",
    description:
      "Panel central web para gestionar licencias, cupos de usuarios, respaldos y analítica de demanda en tiempo real.",
    outcome: "Operación multi-cliente centralizada desde navegador o móvil",
    stack: ["API Cloud", "PostgreSQL", "Panel Web"],
  },
  {
    id: "sicp-cultura-inventario",
    category: "gov",
    categoryLabel: "Sector Público",
    title: "SICP Cultura — Control Patrimonial e Inventario Público",
    clientScope: "Secretarías de Cultura, Casas de Cultura y Alcaldías",
    description:
      "Sistema multi-tenant de inventario físico, custodia por cuentadantes RBAC, etiquetado QR SEC-CULT, semáforo de préstamos a eventos, comité de bajas y ventanilla ciudadana de Paz y Salvo con hash SHA-256.",
    outcome: "Cero borrado físico, trazabilidad auditora y verificación pública por QR",
    stack: ["Next.js", "Workers", "Neon PostgreSQL", "SHA-256"],
    liveUrl: BRAND.urls.cultura,
  },
  {
    id: "auditoria-publica",
    category: "gov",
    categoryLabel: "Sector Público",
    title: "Módulo de Presupuesto, SECOP e Impuestos Territoriales",
    clientScope: "Alcaldías y secretarías",
    description:
      "Control de CDP, RP, obligaciones presupuestales, contratación pública y liquidación de tributos municipales dentro de una misma base contable.",
    outcome: "Trazabilidad presupuestal alineada con ejecución contable",
    stack: ["TypeScript", "SQL", "Reportes PDF"],
  },
  {
    id: "neurodoc-tools",
    category: "commerce",
    categoryLabel: "Comercio y Nube",
    title: "NeuroDoc Tools — Suite PDF y Documentos Colombia",
    clientScope: "Pymes, contadores, independientes y público general",
    description:
      "Plataforma propia de 18+ herramientas gratuitas ejecutadas 100% en el navegador (comprimir, unir, dividir, firmar PDF, Word/JPG y generadores de Cuenta de Cobro, Liquidación Laboral y Derecho de Petición) que genera tráfico SEO orgánico y monetización mientras conecta usuarios al ERP NeuroLabs.",
    outcome: "Propiedad 100% NeuroLabs · Privacidad local sin subir archivos a servidor",
    stack: ["React", "PDF Engine", "SEO Prerender", "Edge CDN"],
    liveUrl: BRAND.urls.tools,
  },
  {
    id: "ecommerce-colombia",
    category: "commerce",
    categoryLabel: "Comercio y Nube",
    title: "Motor de E-Commerce con Pasarelas Locales",
    clientScope: "Tiendas, distribuidoras y marcas propias",
    description:
      "Catálogo web rápido optimizado para móvil con carrito de compras, inventario sincronizado y soporte para pagos locales mediante PSE, Wompi y PayU.",
    outcome: "Ventas digitales integradas al control de inventario",
    stack: ["React", "PSE / Wompi", "Edge CDN"],
  },
  {
    id: "cerebroquant",
    category: "ia",
    categoryLabel: "Inteligencia Artificial",
    title: "CerebroQuant Portal de Inteligencia Económica",
    clientScope: "Lectores e inversionistas",
    description:
      "Portal editorial financiero y tecnológico optimizado para velocidad de lectura, indexación SEO y monitoreo de señales macroeconómicas.",
    outcome: "Carga rápida y arquitectura preparada para audiencias amplias",
    stack: ["React", "Vite", "SEO / Schema.org"],
  },
  {
    id: "lms-educativo",
    category: "edu",
    categoryLabel: "Educación",
    title: "Plataforma LMS y Analítica Académica Saber 11",
    clientScope: "Instituciones educativas",
    description:
      "Entorno propio de aulas virtuales, evaluaciones en línea y modelos estadísticos para identificar riesgos tempranos de deserción escolar.",
    outcome: "Seguimiento académico continuo sin licencias por alumno",
    stack: ["React", "PostgreSQL", "Modelado de datos"],
  },
  {
    id: "gestion-clinica",
    category: "health",
    categoryLabel: "Salud",
    title: "Sistema de Gestión de Citas e Historias Clínicas",
    clientScope: "Consultorios y centros médicos",
    description:
      "Agenda médica, historia clínica electrónica estructurada, control de facturación y reportes administrativos en entorno seguro.",
    outcome: "Orden en agenda clínica y trazabilidad de atenciones",
    stack: ["React", "REST API", "PostgreSQL"],
  },
];

const Portfolio = () => {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const filtered =
    activeCategory === "all"
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === activeCategory);

  return (
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />

      <main>
        {/* Editorial Intro */}
        <section className="nl-drafting-grid pt-16 pb-14 md:pt-24 md:pb-16 px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <p className="text-sm font-medium text-[#1F4E3D] mb-4">
                Portafolio · {BRAND.legalName}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.25rem] font-medium text-[#191816] tracking-[-0.02em] leading-[1.08]">
                Sistemas reales construidos para operar todos los días.
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm sm:text-base text-[#57534B] leading-relaxed">
                Cada proyecto combina código propietario, interfaz clara y adaptación directa a la operación contable, pública o comercial en Colombia.
              </p>
            </div>
          </div>
        </section>

        {/* Two Contrasting Flagship Case Studies */}
        <section className="py-14 md:py-16 px-4 sm:px-6 lg:px-8 bg-[#F2EFE8] border-b border-[#E3DED4]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
            {FEATURED_CASES.map((item) => (
              <article
                key={item.id}
                className={`rounded-[2px] p-7 sm:p-9 flex flex-col justify-between border ${
                  item.dark
                    ? "lg:col-span-7 nl-obsidian-grid text-[#FAF8F4] border-[#2F2D29]"
                    : "lg:col-span-5 bg-[#FAF8F4] text-[#191816] border-[#D6D0C4]"
                }`}
              >
                <div>
                  <p className={`text-xs font-medium mb-3 ${item.dark ? "text-[#E09278]" : "text-[#1F4E3D]"}`}>
                    {item.label}
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium leading-snug mb-4">
                    {item.title}
                  </h2>
                  <p className={`text-sm sm:text-base leading-relaxed mb-6 ${item.dark ? "text-[#CFCAC0]" : "text-[#57534B]"}`}>
                    {item.summary}
                  </p>
                  <ul className="space-y-2.5 mb-8 list-none m-0 p-0">
                    {item.highlights.map((hl, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm">
                        <Check
                          aria-hidden="true"
                          className={`w-4 h-4 flex-shrink-0 mt-0.5 ${item.dark ? "text-[#D97757]" : "text-[#1F4E3D]"}`}
                        />
                        <span className={item.dark ? "text-[#EAE6DE]" : "text-[#191816]"}>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`pt-5 border-t flex flex-wrap items-center justify-between gap-4 ${item.dark ? "border-white/10" : "border-[#E3DED4]"}`}>
                  <div className="flex gap-6">
                    {item.metrics.map((m, idx) => (
                      <div key={idx}>
                        <span className={`block text-[11px] ${item.dark ? "text-[#A8A298]" : "text-[#57534B]"}`}>
                          {m.label}
                        </span>
                        <span className="text-sm font-semibold">{m.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    {item.id === "erp-dian" && (
                      <a
                        href={BRAND.urls.contabilidad}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackLandingEvent("cta_portfolio_erp_live", "portafolio", "contabilidad_web")}
                        className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#5EEAD4] underline underline-offset-4 decoration-[#5EEAD4]/50 hover:decoration-[#5EEAD4]"
                      >
                        <span>Ver sistema en línea</span>
                        <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </a>
                    )}
                    <a
                      href={getWhatsAppUrl(`Hola NeuroLabs, quiero ver una muestra de ${item.title}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-track="cta:solicitar_demo"
                      onClick={() => trackLandingEvent("cta_portfolio_featured", "portafolio", item.id)}
                      className={`group inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4 ${
                        item.dark
                          ? "text-[#FAF8F4] decoration-white/30 hover:decoration-white"
                          : "text-[#191816] decoration-[#CEC7BA] hover:decoration-[#191816]"
                      }`}
                    >
                      <span>Solicitar demo</span>
                      <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Filterable Editorial Directory (Non-repetitive hairline layout) */}
        <section className="py-16 md:py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-sm font-medium text-[#1F4E3D] mb-2">
                  Archivo de soluciones
                </p>
                <h2 className="font-serif text-3xl font-medium text-[#191816]">
                  Implementaciones por sector
                </h2>
              </div>

              {/* Single-row scrollable filter bar */}
              <div
                role="group"
                aria-label="Filtrar proyectos por sector"
                className="nl-tablist gap-1.5 pb-1"
              >
                {CATEGORIES.map((cat) => {
                  const pressed = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`font-mono px-3.5 py-2 rounded-[2px] text-xs font-medium whitespace-nowrap flex-none transition-colors border ${
                        pressed
                          ? "bg-[#191816] text-[#FAF8F4] border-[#191816]"
                          : "bg-white text-[#57534B] border-[#E3DED4] hover:border-[#191816] hover:text-[#191816]"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-[#E3DED4] border-t border-b border-[#E3DED4]">
              {filtered.map((project, idx) => (
                <article
                  key={project.id}
                  className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start"
                >
                  <div className="lg:col-span-4">
                    <div className="flex items-center gap-2.5 text-xs text-[#57534B] mb-1.5">
                      <span className="font-mono text-[#8C857B]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#1F4E3D]">{project.categoryLabel}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#191816] leading-snug">
                      {project.title}
                    </h3>
                    <p className="text-xs text-[#57534B] mt-1">{project.clientScope}</p>
                  </div>

                  <div className="lg:col-span-5">
                    <p className="text-sm text-[#4A4740] leading-relaxed mb-2.5">
                      {project.description}
                    </p>
                    <p className="text-xs font-semibold text-[#191816]">
                      Resultado: <span className="font-normal text-[#57534B]">{project.outcome}</span>
                    </p>
                  </div>

                  <div className="lg:col-span-3 flex flex-col lg:items-end justify-between gap-3">
                    <div className="flex flex-wrap lg:justify-end gap-1.5">
                      {project.stack.map((tag) => (
                        <span
                          key={tag}
                          className="font-mono text-[11px] px-2.5 py-1 rounded-[2px] bg-white border border-[#D6D0C4] text-[#4A4740]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap lg:justify-end gap-4">
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackLandingEvent("cta_portfolio_live", "portafolio", project.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F4E3D] hover:text-[#191816] underline underline-offset-4"
                        >
                          <span>Ver en vivo</span>
                          <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <a
                        href={getWhatsAppUrl(`Hola NeuroLabs, me interesa el proyecto: ${project.title}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-track="cta:solicitar_demo"
                        onClick={() => trackLandingEvent("cta_portfolio_item", "portafolio", project.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#191816] hover:text-[#1F4E3D] underline underline-offset-4"
                      >
                        <span>Consultar solución</span>
                        <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Calm Closing CTA */}
        <section className="pb-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto rounded-[2px] nl-obsidian-grid border border-[#2F2D29] text-[#FAF8F4] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[#E09278] mb-2">
                Desarrollo a medida
              </p>
              <h2 className="font-serif text-2xl sm:text-4xl font-normal leading-snug mb-3">
                ¿Necesitas adaptar uno de estos sistemas a tu empresa?
              </h2>
              <p className="text-sm sm:text-base text-[#CFCAC0] leading-relaxed">
                Agenda una conversación técnica para revisar alcance, tiempos de entrega y esquema de implementación.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <a
                href={getWhatsAppUrl("Hola NeuroLabs, quiero cotizar un proyecto personalizado")}
                target="_blank"
                rel="noopener noreferrer"
                data-track="cta:whatsapp"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#FAF8F4] text-[#191816] font-semibold rounded-lg hover:bg-[#E6E1D6] transition-colors text-sm whitespace-nowrap"
              >
                <span>Escribir por WhatsApp</span>
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </a>
              <a
                href={getMailtoUrl(BRAND.emails.sales, "Solicitud de Proyecto Personalizado — NeuroLabs Tech")}
                data-track="cta:email_ventas"
                onClick={() => trackLandingEvent("cta_portfolio_email_sales", "portafolio", "ventas")}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 border border-white/25 text-[#FAF8F4] font-semibold rounded-lg hover:bg-white/10 transition-colors text-sm whitespace-nowrap"
              >
                <Mail aria-hidden="true" className="w-4 h-4 text-[#E09278]" />
                <span>Cotizar por correo</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <AgentDemoWidget />
    </div>
  );
};

export default Portfolio;
