import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { BRAND, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

const ERP_FEATURES = [
  "Facturación electrónica DIAN UBL 2.1 con firma XAdES-BES (.p12) y CUFE",
  "Contabilidad automática por partida doble bajo PUC Colombia y NIIF",
  "Tesorería, bancos, control real de caja menor y conciliación automática",
  "Notas crédito/débito, eventos RADIAN, Documento Soporte y Nómina",
  "Estados financieros NIIF, Formularios 300/350, exógena y reportes PDF",
];

const FINANCIAL_MODULES = [
  {
    code: "FIN-01",
    title: "Contabilidad & Libros NIIF",
    detail: "Libro diario automático, balance de comprobación, PyG y Balance General sin hojas paralelas.",
  },
  {
    code: "FIN-02",
    title: "Tesorería, Bancos & Caja Real",
    detail: "Control de Caja General (110505), Bancos (111005) y Caja Menor (110510) con vales y trazabilidad.",
  },
  {
    code: "FIN-03",
    title: "Facturación, Nómina & DIAN",
    detail: "Emisión directa UBL 2.1, Documento Soporte, Notas Crédito/Débito, RADIAN y Nómina Electrónica.",
  },
  {
    code: "FIN-04",
    title: "Impuestos, Auditoría & Planeación",
    detail: "Borradores IVA (300) y Retefuente (350), Medios Magnéticos, Simulador Financiero y Actas con sello SHA-256.",
  },
];

const SECONDARY_PLATFORMS = [
  {
    id: "cultura-inventario",
    category: "Sector público, patrimonio e inventario",
    title: "SICP Control Patrimonial e Inventario (Cultura)",
    description:
      "Plataforma especializada para secretarías, casas de cultura y alcaldías: inventarios devolutivos, consumibles y patrimonio cultural con placa QR térmica, custodia por cuentadante y Paz y Salvo digital.",
    highlights: [
      "Placas SEC-CULT con consulta ciudadana pública (/consultar)",
      "Semáforo de préstamos a eventos, comité de bajas y depreciación",
      "Certificados de Paz y Salvo PDF validables con hash SHA-256",
    ],
    cta: "Solicitar implementación SICP",
    liveUrl: BRAND.urls.cultura,
    liveLabel: "Ver SICP Cultura en línea",
    event: "cta_software_cultura_inventario",
  },
  {
    id: "gestion-documental",
    category: "Sector público y archivo central",
    title: "Sistema de Gestión Documental (Ley 594 / AGN)",
    description:
      "Radicación consecutiva, series documentales TRD, control de acceso por dependencia y sellado criptográfico SHA-256 para alcaldías, secretarías y entidades.",
    highlights: ["Trazabilidad completa de expedientes", "Bitácora inmutable de auditoría", "Integración con flujos SIGEP / SECOP"],
    cta: "Solicitar propuesta institucional",
    liveUrl: BRAND.urls.sgdea,
    liveLabel: "Ver SGDEA en línea",
    event: "cta_software_documental",
  },
  {
    id: "ecommerce",
    category: "Comercio digital y web a medida",
    title: "E-Commerce y Portales Empresariales",
    description:
      "Tiendas en línea y plataformas rápidas sobre Cloudflare Edge conectadas a pasarelas colombianas, control de inventario y tablero de demanda comercial.",
    highlights: ["Pagos con PSE, Wompi, PayU y Bold", "Analítica de visitas y conversión propia", "Diseño adaptado a teléfono y escritorio"],
    cta: "Cotizar tienda o portal",
    event: "cta_software_ecommerce",
  },
];

export const SoftwareCatalog = () => {
  return (
    <section id="software" className="py-20 md:py-24 bg-[#FAF8F4] px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-14">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#1F4E3D] mb-3">
            02 / SOFTWARE EMPRESARIAL
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#191816] tracking-tight leading-[1.1] mb-4">
            Plataformas propias listas para producción.
          </h2>
          <p className="text-base text-[#57534B] leading-relaxed">
            Desarrollos sólidos para cumplir con la normativa colombiana y operar sin dependencias externas.
          </p>
        </div>

        {/* Flagship Horizontal Showcase: Software Financiero, ERP & DIAN */}
        <div className="rounded-[2px] bg-[#F2EFE8]/80 border border-[#D6D0C4] p-7 sm:p-10 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-[#1F4E3D] mb-2">
              Software Financiero Insignia · PYMEs, Contadores y Entidades
            </p>
            <h3 className="font-serif text-2xl sm:text-4xl font-medium text-[#191816] leading-tight mb-4">
              NeuroLabs Software Financiero, Contable y Facturación DIAN
            </h3>
            <p className="text-sm sm:text-base text-[#4A4740] leading-relaxed mb-6">
              Unifica tu operación financiera y tributaria en la nube (<span className="font-mono text-xs text-[#191816]">contabilidad.neurolabsolutions.org</span>) y en escritorio Windows: emite documentos electrónicos oficiales, controla tesorería y caja menor real y genera estados financieros certificados.
            </p>
            <ul className="space-y-2.5 mb-7 list-none m-0 p-0">
              {ERP_FEATURES.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#191816]">
                  <Check aria-hidden="true" className="w-4 h-4 text-[#1F4E3D] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-3">
              <a
                id="cta-erp-live"
                href={BRAND.urls.contabilidad}
                target="_blank"
                rel="noopener noreferrer"
                data-track="cta:abrir_erp_web"
                onClick={() => trackLandingEvent("cta_software_erp_live", "software_financiero", "contabilidad_web")}
                className="group inline-flex items-center gap-2 px-6 py-3 rounded-[2px] text-sm font-semibold bg-[#1F4E3D] text-[#FAF8F4] hover:bg-[#16382B] transition-colors"
              >
                <span>Ver Software Financiero en Línea</span>
                <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
              <a
                id="cta-erp-dian"
                href={getWhatsAppUrl("Hola, quiero ver una demostración del Software Financiero y ERP DIAN de NeuroLabs")}
                target="_blank"
                rel="noopener noreferrer"
                data-track="cta:solicitar_demo"
                onClick={() => trackLandingEvent("cta_software_erp", "software_empresarial", "erp_dian")}
                className="group inline-flex items-center gap-2 px-5 py-3 rounded-[2px] text-sm font-semibold bg-[#191816] text-[#FAF8F4] hover:bg-[#32302C] transition-colors"
              >
                <span>Solicitar demo guiada</span>
                <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </div>

          {/* Calm Mock Accounting Summary */}
          <div className="lg:col-span-5 bg-white rounded-[2px] border border-[#D6D0C4] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#EFECE5] pb-4">
              <div>
                <p className="text-xs text-[#57534B]">Plataforma financiera web</p>
                <p className="text-base font-bold text-[#191816]">contabilidad.neurolabsolutions.org</p>
              </div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-[2px] bg-[#ECFDF5] text-[#1F4E3D] border border-[#1F4E3D]/20">
                En producción
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-[#4A4740]">
                <span>110505 · Caja General &amp; Bancos</span>
                <span className="font-mono text-[#191816]">Control Real</span>
              </div>
              <div className="flex justify-between text-[#4A4740]">
                <span>130505 · Cartera y Facturación UBL 2.1</span>
                <span className="font-mono text-[#191816]">Validado DIAN</span>
              </div>
              <div className="flex justify-between text-[#4A4740]">
                <span>240805 · Impuestos 300 / 350 &amp; Exógena</span>
                <span className="font-mono text-[#191816]">Automático</span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFECE5] flex items-center justify-between text-xs text-[#57534B]">
              <span>Partida doble balanceada · Neon Cloud</span>
              <span className="font-semibold text-[#1F4E3D]">Diferencia $0</span>
            </div>
          </div>
        </div>

        {/* Matriz de Servicios del Software Financiero */}
        <div className="mb-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#D6D0C4] border border-[#D6D0C4]">
          {FINANCIAL_MODULES.map((mod) => (
            <div key={mod.code} className="bg-white p-5 flex flex-col justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[#1F4E3D] block mb-1.5">{mod.code}</span>
                <h4 className="text-sm font-semibold text-[#191816] mb-1.5">{mod.title}</h4>
                <p className="text-xs text-[#57534B] leading-relaxed">{mod.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Calm Editorial Columns (NO heavy boxed cards) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-10">
          {SECONDARY_PLATFORMS.map((prod) => (
            <div key={prod.id} className="pt-8 border-t border-[#D8D2C6] flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#57534B] mb-2">{prod.category}</p>
                <h3 className="font-serif text-2xl font-medium text-[#191816] mb-3 leading-snug">
                  {prod.title}
                </h3>
                <p className="text-sm text-[#4A4740] leading-relaxed mb-5">
                  {prod.description}
                </p>
                <ul className="space-y-2 mb-6 list-none m-0 p-0">
                  {prod.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-[#191816]">
                      <Check aria-hidden="true" className="w-4 h-4 text-[#1F4E3D] flex-shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {prod.liveUrl && (
                  <a
                    href={prod.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackLandingEvent(`${prod.event}_live`, "software_empresarial", prod.id)}
                    className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F4E3D] underline underline-offset-4 decoration-[#1F4E3D]/40 hover:decoration-[#1F4E3D]"
                  >
                    <span>{prod.liveLabel || "Ver en línea"}</span>
                    <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </a>
                )}
                <a
                  id={`cta-${prod.id}`}
                  href={getWhatsAppUrl(`Hola, quiero información sobre ${prod.title} de NeuroLabs`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="cta:solicitar_demo"
                  onClick={() => trackLandingEvent(prod.event, "software_empresarial", prod.id)}
                  className="group inline-flex items-center gap-2 text-sm font-semibold text-[#191816] underline underline-offset-4 decoration-[#CEC7BA] hover:decoration-[#191816]"
                >
                  <span>{prod.cta}</span>
                  <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Proprietary Open-Access Utility & Traffic Engine: NeuroDoc Tools */}
        <div className="mt-14 rounded-[2px] bg-white border border-[#D6D0C4] p-7 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1F4E3D] mb-2">
              Plataforma Propia de Acceso Abierto · tools.neurolabsolutions.org
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-2.5 leading-snug">
              NeuroDoc Tools: Utilidades PDF y Documentos Legales de Colombia
            </h3>
            <p className="text-sm text-[#4A4740] leading-relaxed">
              Suite gratuita desarrollada y operada por NeuroLabs Tech Solutions S.A.S. que procesa documentos localmente en tu navegador (comprimir, unir, dividir, firmar PDF, convertir a Word/JPG/Markdown, Cuenta de Cobro, Liquidación Laboral y Derecho de Petición) para resolver tareas reales de pymes, contadores y ciudadanos mientras impulsa tráfico orgánico hacia nuestro ecosistema empresarial.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-2.5 lg:items-end">
            <a
              id="cta-neurodoc-tools"
              href={BRAND.urls.tools}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackLandingEvent("cta_software_neurodoc_tools", "software_empresarial", "tools_web")}
              className="group inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[2px] text-sm font-semibold bg-[#191816] text-[#FAF8F4] hover:bg-[#32302C] transition-colors whitespace-nowrap"
            >
              <span>Abrir NeuroDoc Tools Gratis</span>
              <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
            <a
              href="/neurodoc-tools"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1F4E3D] underline underline-offset-4"
            >
              <span>Ver herramientas e integración comercial</span>
              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
