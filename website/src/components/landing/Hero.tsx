import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

type PreviewKey = "erp" | "agent" | "sgd";

interface PreviewCase {
  id: PreviewKey;
  tabLabel: string;
  context: string;
  headline: string;
  summary: string;
  highlights: string[];
  outcomeLabel: string;
  outcomeValue: string;
}

const PREVIEW_CASES: PreviewCase[] = [
  {
    id: "erp",
    tabLabel: "ERP y DIAN",
    context: "Contabilidad y facturación oficial",
    headline: "Emite una factura DIAN y cuadra el libro diario en el mismo paso.",
    summary:
      "Cada venta, compra, nómina o movimiento de caja menor genera su asiento contable balanceado bajo PUC Colombia, listo para reportes gerenciales y cierre fiscal.",
    highlights: [
      "XML UBL 2.1 con firma XAdES-BES y cálculo de CUFE",
      "Balance General, PyG y Formularios 300 / 350 al instante",
      "Control multi-empresa con respaldo local y en la nube",
    ],
    outcomeLabel: "Ahorro contable",
    outcomeValue: "Sin reprocesos manuales",
  },
  {
    id: "agent",
    tabLabel: "Agentes de IA",
    context: "Atención comercial y operativa",
    headline: "Responde en segundos y filtra oportunidades reales sin saturar al equipo.",
    summary:
      "Entrenamos asistentes conectados a tu catálogo, manuales y agenda para atender clientes por WhatsApp o web con lenguaje natural y criterio comercial.",
    highlights: [
      "Calificación de prospectos antes de pasar a un asesor",
      "Respuestas basadas únicamente en tu documentación privada",
      "Disponibilidad continua en horarios extendidos y fines de semana",
    ],
    outcomeLabel: "Velocidad",
    outcomeValue: "Respuesta en < 3 segundos",
  },
  {
    id: "sgd",
    tabLabel: "Gestión Documental",
    context: "Entidades públicas y archivo central",
    headline: "Radica, clasifica y custodia expedientes con trazabilidad completa.",
    summary:
      "Organiza series documentales bajo Tablas de Retención (TRD), controla permisos por dependencia y verifica integridad de archivos bajo Ley 594 de 2000.",
    highlights: [
      "Radicación consecutiva y bitácora de auditoría por usuario",
      "Verificación criptográfica SHA-256 contra alteraciones",
      "Búsqueda ágil para secretarías, alcaldías y archivos centrales",
    ],
    outcomeLabel: "Cumplimiento",
    outcomeValue: "Lineamientos AGN / Ley 594",
  },
];

export const Hero = () => {
  const [selectedId, setSelectedId] = useState<PreviewKey>("erp");
  const activeCase = PREVIEW_CASES.find((c) => c.id === selectedId) || PREVIEW_CASES[0];

  const demoUrl = getWhatsAppUrl("Hola, me gustaría conocer las soluciones de NeuroLabs para mi empresa");

  return (
    <section className="bg-[#FAF8F4] border-b border-[#E3DED4] pt-14 pb-20 md:pt-24 md:pb-28 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 pt-2">
          <p className="text-sm font-medium text-[#1F4E3D] mb-5">
            NeuroLabs Tech Solutions · Colombia
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-medium text-[#191816] tracking-[-0.02em] leading-[1.08] mb-6">
            Software contable e inteligencia artificial hechos con criterio humano.
          </h1>

          <p className="text-base sm:text-lg text-[#57534B] leading-relaxed mb-9 max-w-xl">
            Construimos sistemas propios para empresas e instituciones en Colombia: desde{" "}
            <strong className="font-semibold text-[#191816]">facturación electrónica DIAN</strong> y{" "}
            <strong className="font-semibold text-[#191816]">gestión documental</strong>, hasta{" "}
            <strong className="font-semibold text-[#191816]">agentes de IA</strong> que atienden y ordenan tu operación diaria.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 mb-12">
            <a
              id="hero-cta-primary"
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              onClick={() => trackLandingEvent("cta_hero_demo", "hero", "solicitar_demo")}
              className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] bg-[#191816] rounded-lg hover:bg-[#32302C] transition-colors"
            >
              <span>Solicitar demostración</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </a>

            <a
              id="hero-cta-secondary"
              href="#soluciones"
              data-track="cta:ver_agentes"
              className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold text-[#191816] bg-[#F2EFE8] border border-[#D8D2C6] rounded-lg hover:border-[#191816] transition-colors"
            >
              Explorar líneas de trabajo
            </a>
          </div>

          <div className="pt-6 border-t border-[#E3DED4] flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#57534B]">
            <span>Código 100% propietario</span>
            <span>Normativa DIAN &amp; AGN</span>
            <span>Implementación acompañada</span>
          </div>
        </div>

        {/* Right Warm Charcoal Editorial Showcase */}
        <div className="lg:col-span-6 w-full">
          <div className="rounded-2xl bg-[#191816] text-[#FAF8F4] border border-[#2F2D29] overflow-hidden">
            {/* Calm Tab Bar */}
            <div
              role="tablist"
              aria-label="Áreas de solución"
              className="flex items-center gap-1 px-4 sm:px-6 pt-4 border-b border-white/10 overflow-x-auto"
            >
              {PREVIEW_CASES.map((item) => {
                const isSelected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedId(item.id)}
                    className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#FAF8F4] ${
                      isSelected
                        ? "border-[#D97757] text-[#FAF8F4]"
                        : "border-transparent text-[#A8A298] hover:text-[#FAF8F4]"
                    }`}
                  >
                    {item.tabLabel}
                  </button>
                );
              })}
            </div>

            {/* Quiet Editorial Content */}
            <div role="tabpanel" className="p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#E09278] mb-2">
                  {activeCase.context}
                </p>
                <h2 className="font-serif text-2xl sm:text-[1.75rem] font-normal text-[#FAF8F4] leading-snug mb-3">
                  {activeCase.headline}
                </h2>
                <p className="text-sm text-[#CFCAC0] leading-relaxed">
                  {activeCase.summary}
                </p>
              </div>

              <ul className="space-y-3 pt-4 border-t border-white/10 list-none m-0 p-0">
                {activeCase.highlights.map((line, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-[#EAE6DE]">
                    <Check aria-hidden="true" className="w-4 h-4 text-[#D97757] flex-shrink-0 mt-0.5" strokeWidth={2} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4 text-xs">
                <span className="text-[#A8A298]">{activeCase.outcomeLabel}</span>
                <span className="font-semibold text-[#FAF8F4]">{activeCase.outcomeValue}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
