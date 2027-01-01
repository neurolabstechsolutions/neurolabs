import { useState, type KeyboardEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

type PreviewKey = "erp" | "agent" | "sgd" | "cultura";

interface PreviewCase {
  id: PreviewKey;
  tabLabel: string;
  context: string;
  headline: string;
  summary: string;
  highlights: string[];
  telemetryLine: string;
  outcomeLabel: string;
  outcomeValue: string;
}

const PREVIEW_CASES: PreviewCase[] = [
  {
    id: "erp",
    tabLabel: "ERP y DIAN",
    context: "01 · CONTABILIDAD & FACTURACIÓN OFICIAL",
    headline: "Emite una factura DIAN y cuadra el libro diario en el mismo paso.",
    summary:
      "Cada venta, compra, nómina o movimiento de caja menor genera su asiento contable balanceado bajo PUC Colombia, listo para reportes gerenciales y cierre fiscal.",
    highlights: [
      "XML UBL 2.1 con firma XAdES-BES y cálculo oficial de CUFE",
      "Balance General, PyG y Formularios 300 / 350 al instante",
      "Control multi-empresa con respaldo local y en la nube",
    ],
    telemetryLine: "UBL 2.1 · XAdES-BES · PUC 4135 → 1105/1305 · CUFE SHA-384",
    outcomeLabel: "Ahorro contable",
    outcomeValue: "Partida doble automática",
  },
  {
    id: "agent",
    tabLabel: "Agentes de IA",
    context: "02 · ATENCIÓN COMERCIAL & OPERATIVA",
    headline: "Responde en segundos y filtra oportunidades reales sin saturar al equipo.",
    summary:
      "Entrenamos asistentes conectados a tu catálogo, manuales y agenda para atender clientes por WhatsApp o web con lenguaje natural y criterio comercial.",
    highlights: [
      "Calificación de prospectos antes de pasar a un asesor",
      "Respuestas basadas únicamente en tu documentación privada",
      "Disponibilidad continua 24/7 con trazabilidad en panel comercial",
    ],
    telemetryLine: "WHATSAPP / WEB → RAG PRIVADO → CALIFICACIÓN → CRM COMERCIAL",
    outcomeLabel: "Tiempo de respuesta",
    outcomeValue: "< 3 segundos",
  },
  {
    id: "sgd",
    tabLabel: "Gestión Documental",
    context: "03 · ENTIDADES PÚBLICAS & ARCHIVO CENTRAL",
    headline: "Radica, clasifica y custodia expedientes con trazabilidad completa.",
    summary:
      "Organiza series documentales bajo Tablas de Retención (TRD), controla permisos por dependencia y verifica integridad de archivos bajo Ley 594 de 2000.",
    highlights: [
      "Radicación consecutiva y bitácora de auditoría por usuario",
      "Verificación criptográfica SHA-256 contra alteraciones",
      "Búsqueda ágil para secretarías, alcaldías y archivos centrales",
    ],
    telemetryLine: "LEY 594 · TRD / AGN · RADICACIÓN → FIRMA SHA-256 · R2/NEON",
    outcomeLabel: "Cumplimiento",
    outcomeValue: "Lineamientos AGN / Ley 594",
  },
  {
    id: "cultura",
    tabLabel: "Control Patrimonial",
    context: "04 · INVENTARIO PÚBLICO & PATRIMONIO CULTURAL",
    headline: "Placas QR, custodia por cuentadante y Paz y Salvo fiscal en segundos.",
    summary:
      "Sistema SICP para alcaldías y secretarías de cultura: controla activos devolutivos, consumibles y patrimonio artístico sin borrado físico, con actas y semáforo de préstamos.",
    highlights: [
      "Placas consecutivas SEC-CULT con etiqueta QR térmica y consulta ciudadana",
      "Custodia RBAC por sede y cuentadante, comité de bajas y kardex inmutable",
      "Certificados de Paz y Salvo PDF verificables con hash criptográfico SHA-256",
    ],
    telemetryLine: "SICP CULTURA · PLACA QR → CUSTODIA RBAC → PAZ Y SALVO SHA-256",
    outcomeLabel: "Auditoría",
    outcomeValue: "Cero borrado físico",
  },
];

const HERO_METRICS = [
  { label: "Plataformas en producción", value: "7 Sistemas" },
  { label: "Facturación oficial", value: "DIAN UBL 2.1" },
  { label: "Custodia documental", value: "Ley 594 · SHA-256" },
];

export const Hero = () => {
  const [selectedId, setSelectedId] = useState<PreviewKey>("erp");
  const activeCase = PREVIEW_CASES.find((c) => c.id === selectedId) || PREVIEW_CASES[0];

  const demoUrl = getWhatsAppUrl("Hola, me gustaría conocer las soluciones de NeuroLabs para mi empresa");

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % PREVIEW_CASES.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + PREVIEW_CASES.length) % PREVIEW_CASES.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = PREVIEW_CASES.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      const next = PREVIEW_CASES[nextIdx];
      setSelectedId(next.id);
      document.getElementById(`hero-tab-${next.id}`)?.focus();
    }
  };

  return (
    <section className="nl-drafting-grid border-b border-[#DCD6CA] pt-12 pb-16 md:pt-20 md:pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 pt-1">
          <p className="inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1F4E3D] mb-5">
            <span className="w-5 h-[2px] bg-[#C25E3E]" aria-hidden="true" />
            <span>01 / NEUROLABS TECH SOLUTIONS · COLOMBIA</span>
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.55rem] font-medium text-[#191816] tracking-[-0.025em] leading-[1.06] mb-6">
            Software e inteligencia artificial hechos con criterio humano.
          </h1>

          <p className="text-base sm:text-[17px] text-[#4A4740] leading-relaxed mb-9 max-w-xl">
            Construimos infraestructura propia para empresas e instituciones en Colombia: desde{" "}
            <strong className="font-semibold text-[#191816]">facturación electrónica DIAN</strong> y{" "}
            <strong className="font-semibold text-[#191816]">gestión documental Ley 594</strong>, hasta{" "}
            <strong className="font-semibold text-[#191816]">agentes de IA</strong> que atienden y ordenan tu operación diaria.
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-11">
            <a
              id="hero-cta-primary"
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              onClick={() => trackLandingEvent("cta_hero_demo", "hero", "solicitar_demo")}
              className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] bg-[#09101D] border-t-2 border-t-[#C25E3E] rounded-[2px] hover:bg-[#14223B] transition-colors"
            >
              <span>Solicitar demostración</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </a>

            <a
              id="hero-cta-secondary"
              href="/soluciones"
              data-track="cta:ver_agentes"
              className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold text-[#191816] bg-white border border-[#BEB7A8] rounded-[2px] hover:border-[#191816] transition-colors"
            >
              Explorar soluciones
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-b border-[#D4CEC1] bg-white/80 divide-y sm:divide-y-0 sm:divide-x divide-[#D4CEC1]">
            {HERO_METRICS.map((m) => (
              <div key={m.label} className="px-4 py-3.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6A645B] mb-1">
                  {m.label}
                </div>
                <div className="text-sm font-semibold text-[#191816] font-mono">
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Architectural Obsidian Console (Zero generic rounded card) */}
        <div className="lg:col-span-6 w-full">
          <div className="nl-obsidian-grid text-[#FAF8F4] border border-[#1E293B] border-t-2 border-t-[#C25E3E] rounded-[2px] overflow-hidden">
            {/* Console Header */}
            <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between gap-3 bg-[#070D17]/80">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#93A1B8]">
                ARQUITECTURA ACTIVA · PRODUCCIÓN
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#5EEAD4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6]" aria-hidden="true" />
                CLOUDFLARE · NEON
              </span>
            </div>

            {/* Single-Row Accessible Tab Bar */}
            <div
              role="tablist"
              aria-label="Áreas de solución"
              className="nl-tablist items-stretch border-b border-white/10 bg-[#0B1220]"
            >
              {PREVIEW_CASES.map((item, idx) => {
                const isSelected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    id={`hero-tab-${item.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setSelectedId(item.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`nl-tab px-4 py-3 text-xs sm:text-[13px] font-medium whitespace-nowrap border-r border-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FAF8F4] ${
                      isSelected
                        ? "bg-[#09101D] text-[#FAF8F4] font-semibold"
                        : "text-[#93A1B8] hover:text-[#FAF8F4] hover:bg-white/5"
                    }`}
                  >
                    {item.tabLabel}
                  </button>
                );
              })}
            </div>

            {/* Precision Specification Content */}
            <div role="tabpanel" aria-labelledby={`hero-tab-${activeCase.id}`} className="p-6 sm:p-7 space-y-5">
              <div>
                <p className="font-mono text-[11px] tracking-[0.06em] uppercase text-[#E07A53] mb-2.5">
                  {activeCase.context}
                </p>
                <h2 className="font-serif text-2xl sm:text-[1.72rem] font-normal text-[#FAF8F4] leading-snug mb-3">
                  {activeCase.headline}
                </h2>
                <p className="text-sm text-[#BCC6D6] leading-relaxed">
                  {activeCase.summary}
                </p>
              </div>

              <div className="px-3.5 py-2.5 bg-[#060A13] border border-white/10 font-mono text-[11px] text-[#5EEAD4] overflow-x-auto whitespace-nowrap">
                {activeCase.telemetryLine}
              </div>

              <ul className="divide-y divide-white/10 border-t border-b border-white/10 list-none m-0 p-0">
                {activeCase.highlights.map((line, i) => (
                  <li key={i} className="py-2.5 flex items-start gap-3 text-sm text-[#EAE6DE]">
                    <Check aria-hidden="true" className="w-4 h-4 text-[#E07A53] flex-shrink-0 mt-0.5" strokeWidth={2} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono uppercase tracking-[0.05em] text-[#93A1B8]">{activeCase.outcomeLabel}:</span>
                  <span className="font-mono font-semibold text-[#FAF8F4]">{activeCase.outcomeValue}</span>
                </div>
                {activeCase.id === "erp" && (
                  <a
                    href="https://contabilidad.neurolabsolutions.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackLandingEvent("cta_hero_erp_live", "hero", "contabilidad_web")}
                    className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#5EEAD4] hover:text-white underline underline-offset-4 transition-colors"
                  >
                    <span>Ver sistema en vivo (contabilidad.neurolabsolutions.org)</span>
                    <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                  </a>
                )}
                {activeCase.id === "cultura" && (
                  <a
                    href="https://cultura.neurolabsolutions.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackLandingEvent("cta_hero_cultura_live", "hero", "cultura_web")}
                    className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#5EEAD4] hover:text-white underline underline-offset-4 transition-colors"
                  >
                    <span>Ver sistema en vivo (cultura.neurolabsolutions.org)</span>
                    <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
