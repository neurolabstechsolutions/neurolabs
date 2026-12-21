import { AlertCircle, ArrowRight, BookOpen, CheckCircle2, Clock, MessageSquare, Network, TrendingUp, Users } from "lucide-react";
import { getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

export interface AIAgentProduct {
  id: string;
  icon: React.ElementType;
  badge: string;
  title: string;
  subtitle: string;
  pain: string;
  solution: string;
  roi: string;
  roiIcon: React.ElementType;
  techBadges: string[];
  cta: string;
  ctaEventName: string;
  featured?: boolean;
}

const AI_AGENTS: AIAgentProduct[] = [
  {
    id: "comercial",
    icon: MessageSquare,
    badge: "Más Solicitado",
    title: "Agente Comercial Automático",
    subtitle: "WhatsApp · Web · Instagram",
    pain: "Tu equipo pierde leads fuera de horario o tarda minutos valiosos en responder consultas simultáneas.",
    solution: "Captura leads, califica presupuesto y necesidad según tus reglas, y agenda citas o cotizaciones 24/7 sin pausas.",
    roi: "Hasta +40% en conversión de prospectos al responder en menos de 3 segundos.",
    roiIcon: TrendingUp,
    techBadges: ["Llama 3.3", "WhatsApp API", "Calificación CRM", "ROI < 60 días"],
    cta: "Solicitar Demo",
    ctaEventName: "cta_agent_comercial",
    featured: true,
  },
  {
    id: "rag-soporte",
    icon: BookOpen,
    badge: "Operaciones",
    title: "Agente de Soporte & Manuales RAG",
    subtitle: "Manuales · Inventarios · Normativas",
    pain: "Tu equipo gasta horas buscando datos en PDFs, reglamentos internos o catálogos extensos.",
    solution: "Agente conectado directamente a tus documentos privados que responde con citas exactas y cero improvisación.",
    roi: "Reduce hasta 70% el tiempo de respuesta en soporte técnico y consultas internas.",
    roiIcon: Clock,
    techBadges: ["RAG Cognitivo", "Búsqueda Vectorial", "Datos Privados", "Citas Verificables"],
    cta: "Ver Caso de Uso",
    ctaEventName: "cta_agent_rag",
    featured: false,
  },
  {
    id: "multi-agente",
    icon: Network,
    badge: "Nivel Corporativo",
    title: "Sistemas Multi-Agente ERP",
    subtitle: "Finanzas · RRHH · Reportes · Compras",
    pain: "Los cierres, conciliaciones y reportes operativos consumen tiempo humano valioso en tareas repetitivas.",
    solution: "Red de agentes especializados conectados a tu ERP/CRM: uno extrae datos, otro valida reglas y otro genera el informe.",
    roi: "Automatiza hasta el 80% de flujos administrativos repetitivos con trazabilidad completa.",
    roiIcon: Users,
    techBadges: ["Orquestación Multi-Agente", "Integración ERP", "Auditoría", "Alta Escala"],
    cta: "Consulta Corporativa",
    ctaEventName: "cta_agent_multiagente",
    featured: false,
  },
];

export const AgentCatalog = () => {
  return (
    <section id="agentes" className="py-20 md:py-24 bg-[#FAF9F6] px-4 sm:px-6 lg:px-8 border-b border-[#E6E3DC]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <p className="text-xs font-mono font-semibold tracking-[0.2em] text-[#0F5132] uppercase mb-3">
            Catálogo de Agentes de IA
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-[#111827] tracking-tight leading-tight mb-4">
            Automatización inteligente{" "}
            <span className="text-[#4B5563] font-medium">para cada área clave.</span>
          </h2>
          <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed">
            Implementamos agentes entrenados con la información real de tu negocio, conectados a tus canales y medidos por resultados.
          </p>
        </div>

        {/* Agent Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {AI_AGENTS.map((agent) => {
            const AgentIcon = agent.icon;
            const RoiIcon = agent.roiIcon;
            const dark = Boolean(agent.featured);
            const ctaUrl = getWhatsAppUrl(`Hola, me interesa el ${agent.title} de NeuroLabs`);

            return (
              <article
                key={agent.id}
                className={`editorial-card-hover relative flex flex-col rounded-2xl border overflow-hidden ${
                  dark
                    ? "bg-[#0A0E17] text-white border-white/15 shadow-xl"
                    : "bg-white text-[#111827] border-[#D8D4CA] shadow-xs"
                }`}
              >
                <div className="p-7 sm:p-8 flex flex-col gap-6 flex-grow">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center ${
                        dark ? "bg-white/10 border-white/15" : "bg-[#FAF9F6] border-[#E6E3DC]"
                      }`}
                    >
                      <AgentIcon aria-hidden="true" className={`w-5 h-5 ${dark ? "text-emerald-300" : "text-[#111827]"}`} strokeWidth={1.75} />
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold px-3 py-1 rounded-full ${
                        dark
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                          : "bg-[#F3F1EC] text-[#111827] border border-[#D8D4CA]"
                      }`}
                    >
                      {agent.badge}
                    </span>
                  </div>

                  {/* Title */}
                  <div>
                    <h3 className={`text-xl font-bold mb-1 leading-tight ${dark ? "text-white" : "text-[#111827]"}`}>
                      {agent.title}
                    </h3>
                    <p className={`text-xs font-mono tracking-wider uppercase ${dark ? "text-gray-300" : "text-[#4B5563]"}`}>
                      {agent.subtitle}
                    </p>
                  </div>

                  {/* Problem & Solution */}
                  <div className="space-y-3">
                    <div
                      className={`rounded-xl p-4 border ${
                        dark ? "bg-white/[0.04] border-white/10" : "bg-[#FAF9F6] border-[#E6E3DC]"
                      }`}
                    >
                      <p className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider mb-1.5 ${dark ? "text-amber-300" : "text-[#92400E]"}`}>
                        <AlertCircle aria-hidden="true" className="w-3.5 h-3.5" />
                        Reto operativo
                      </p>
                      <p className={`text-sm leading-relaxed ${dark ? "text-gray-200" : "text-[#374151]"}`}>
                        {agent.pain}
                      </p>
                    </div>

                    <div
                      className={`rounded-xl p-4 border ${
                        dark ? "bg-emerald-500/10 border-emerald-400/25" : "bg-[#ECFDF5] border-[#A7F3D0]"
                      }`}
                    >
                      <p className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider mb-1.5 ${dark ? "text-emerald-300" : "text-[#0F5132]"}`}>
                        <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5" />
                        Solución NeuroLabs
                      </p>
                      <p className={`text-sm leading-relaxed ${dark ? "text-gray-100" : "text-[#111827]"}`}>
                        {agent.solution}
                      </p>
                    </div>
                  </div>

                  {/* ROI */}
                  <div
                    className={`flex items-start gap-3 p-3.5 rounded-xl border ${
                      dark ? "bg-white/[0.04] border-white/10" : "bg-[#F3F1EC] border-[#E6E3DC]"
                    }`}
                  >
                    <RoiIcon aria-hidden="true" className={`w-4 h-4 mt-0.5 flex-shrink-0 ${dark ? "text-emerald-300" : "text-[#0F5132]"}`} strokeWidth={2} />
                    <p className={`text-xs sm:text-sm font-semibold leading-snug ${dark ? "text-white" : "text-[#111827]"}`}>
                      {agent.roi}
                    </p>
                  </div>

                  {/* Tech Badges */}
                  <div className="flex flex-wrap gap-1.5">
                    {agent.techBadges.map((badge, i) => (
                      <span
                        key={i}
                        className={`text-[10px] font-mono font-semibold px-2.5 py-1 rounded-md border ${
                          dark
                            ? "bg-white/5 text-gray-200 border-white/15"
                            : "bg-[#FAF9F6] text-[#374151] border-[#D8D4CA]"
                        }`}
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>

                {/* CTA */}
                <div className="px-7 sm:px-8 pb-7 sm:pb-8">
                  <a
                    id={`cta-${agent.id}`}
                    href={ctaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="cta:solicitar_demo"
                    onClick={() => trackLandingEvent(agent.ctaEventName, "agentes_ia", agent.id)}
                    className={`group w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] ${
                      dark
                        ? "bg-white text-[#0A0E17] hover:bg-emerald-300"
                        : "bg-[#111827] text-white hover:bg-[#0F5132]"
                    }`}
                  >
                    {agent.cta}
                    <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom CTA Banner */}
        <div className="mt-10 p-7 sm:p-8 rounded-2xl bg-[#111827] text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-white/10">
          <div>
            <p className="text-white font-bold text-lg mb-1">¿No sabes por cuál automatización empezar?</p>
            <p className="text-gray-300 text-sm">
              Analizamos tu flujo comercial o administrativo en 15 minutos y te proponemos la ruta más rentable.
            </p>
          </div>
          <a
            id="cta-consulta-agentes"
            href={getWhatsAppUrl("Hola, quiero una consulta gratuita sobre agentes de IA")}
            target="_blank"
            rel="noopener noreferrer"
            data-track="cta:solicitar_demo"
            onClick={() => trackLandingEvent("cta_consulta_gratuita_agentes", "agentes_ia", "banner")}
            className="group flex-shrink-0 inline-flex items-center gap-2 px-7 py-3.5 bg-white text-[#111827] font-bold rounded-xl hover:bg-emerald-300 transition-colors text-sm"
          >
            Consulta Gratuita
            <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>
      </div>
    </section>
  );
};
