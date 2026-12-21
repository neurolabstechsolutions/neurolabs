import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

export interface AIAgentProduct {
  id: string;
  number: string;
  title: string;
  channels: string;
  pain: string;
  solution: string;
  roi: string;
  capabilities: string[];
  cta: string;
  ctaEventName: string;
}

const AI_AGENTS: AIAgentProduct[] = [
  {
    id: "comercial",
    number: "01",
    title: "Agente Comercial Automático",
    channels: "WhatsApp · Web · Instagram",
    pain: "Muchos prospectos escriben fuera de horario laboral o esperan minutos por una respuesta básica y terminan yéndose con otro proveedor.",
    solution: "Un asistente entrenado con tu catálogo y tarifas conversa en español natural, califica la necesidad del cliente y agenda una reunión o envía cotización al instante.",
    roi: "Hasta +40% de aprovechamiento en leads recibidos al eliminar demoras en la primera respuesta.",
    capabilities: ["Calificación automática de leads", "Conexión a WhatsApp Business", "Envío de cotizaciones base"],
    cta: "Solicitar demostración",
    ctaEventName: "cta_agent_comercial",
  },
  {
    id: "rag-soporte",
    number: "02",
    title: "Agente de Manuales y Soporte Interno",
    channels: "Documentación privada · PDFs · Inventarios",
    pain: "Los equipos pierden horas buscando procedimientos en manuales extensos, reglamentos internos o fichas técnicas para resolver dudas cotidianas.",
    solution: "Conectamos un asistente exclusivamente a tus documentos autorizados para responder consultas técnicas en segundos, citando exactamente de dónde proviene el dato.",
    roi: "Reduce hasta un 70% el tiempo de búsqueda y consultas repetitivas dentro de la operación.",
    capabilities: ["Lectura privada de PDFs y manuales", "Respuestas verificables sin inventar datos", "Control de acceso interno"],
    cta: "Explorar caso de uso",
    ctaEventName: "cta_agent_rag",
  },
  {
    id: "multi-agente",
    number: "03",
    title: "Flujos Multi-Agente para Administración",
    channels: "Finanzas · RRHH · Reportes · Compras",
    pain: "Conciliar reportes, revisar soportes o consolidar novedades entre áreas consume tiempo valioso de personal calificado en tareas mecánicas.",
    solution: "Coordinamos flujos donde un módulo recopila la información, otro valida reglas contables o de cumplimiento y entrega un resumen listo para aprobación humana.",
    roi: "Automatiza hasta el 80% del trabajo operativo repetitivo manteniendo trazabilidad y revisión final.",
    capabilities: ["Integración con ERP y hojas de cálculo", "Validación de reglas de negocio", "Bitácora auditable de ejecuciones"],
    cta: "Conversar proyecto corporativo",
    ctaEventName: "cta_agent_multiagente",
  },
];

export const AgentCatalog = () => {
  const [selectedId, setSelectedId] = useState<string>(AI_AGENTS[0].id);
  const activeAgent = AI_AGENTS.find((a) => a.id === selectedId) || AI_AGENTS[0];

  return (
    <section id="agentes" className="py-20 md:py-24 bg-white px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-14">
          <p className="text-sm font-medium text-[#1F4E3D] mb-3">
            Agentes de Inteligencia Artificial
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#191816] tracking-tight leading-[1.1] mb-4">
            Asistentes diseñados para una tarea concreta.
          </h2>
          <p className="text-base text-[#57534B] leading-relaxed">
            Selecciona una línea para ver cómo aborda un problema real de operación sin prometer magia innecesaria.
          </p>
        </div>

        {/* Interactive Asymmetric Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Selector List */}
          <div role="tablist" aria-label="Tipos de agentes de IA" className="lg:col-span-5 divide-y divide-[#E3DED4] border-t border-b border-[#E3DED4]">
            {AI_AGENTS.map((agent) => {
              const selected = agent.id === selectedId;
              return (
                <button
                  key={agent.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedId(agent.id)}
                  className={`w-full text-left py-6 px-4 transition-colors flex items-start justify-between gap-4 focus-visible:outline-2 focus-visible:outline-[#191816] ${
                    selected ? "bg-[#FAF8F4]" : "bg-white hover:bg-[#FAF8F4]/60"
                  }`}
                >
                  <div className="flex items-baseline gap-3.5">
                    <span className={`text-xs font-medium ${selected ? "text-[#B55233]" : "text-[#8C857B]"}`}>
                      {agent.number}
                    </span>
                    <div>
                      <span className={`block text-base sm:text-lg font-semibold ${selected ? "text-[#191816]" : "text-[#4A4740]"}`}>
                        {agent.title}
                      </span>
                      <span className="block text-xs text-[#57534B] mt-1">
                        {agent.channels}
                      </span>
                    </div>
                  </div>
                  <ArrowRight
                    aria-hidden="true"
                    className={`w-4 h-4 mt-1 flex-shrink-0 transition-transform ${
                      selected ? "text-[#191816] translate-x-0.5" : "text-[#CEC7BA]"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right Calm Editorial Detail Sheet */}
          <div role="tabpanel" className="lg:col-span-7 bg-[#FAF8F4] border border-[#E3DED4] rounded-2xl p-7 sm:p-10">
            <p className="text-xs font-medium text-[#B55233] mb-2">
              {activeAgent.channels}
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] leading-snug mb-6">
              {activeAgent.title}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-t border-b border-[#E3DED4] mb-6">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#57534B] mb-2">
                  Situación habitual
                </h4>
                <p className="text-sm text-[#4A4740] leading-relaxed">
                  {activeAgent.pain}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1F4E3D] mb-2">
                  Cómo lo resolvemos
                </h4>
                <p className="text-sm text-[#191816] leading-relaxed">
                  {activeAgent.solution}
                </p>
              </div>
            </div>

            <div className="mb-7">
              <p className="text-sm font-semibold text-[#191816] mb-3">
                Impacto esperado: <span className="font-normal text-[#57534B]">{activeAgent.roi}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {activeAgent.capabilities.map((cap, idx) => (
                  <span
                    key={idx}
                    className="text-xs px-3 py-1.5 rounded-md bg-white border border-[#E3DED4] text-[#4A4740]"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                id={`cta-${activeAgent.id}`}
                href={getWhatsAppUrl(`Hola, me interesa conocer sobre ${activeAgent.title} de NeuroLabs`)}
                target="_blank"
                rel="noopener noreferrer"
                data-track="cta:solicitar_demo"
                onClick={() => trackLandingEvent(activeAgent.ctaEventName, "agentes_ia", activeAgent.id)}
                className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-[#191816] text-[#FAF8F4] hover:bg-[#32302C] transition-colors"
              >
                <span>{activeAgent.cta}</span>
                <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
              <a
                href={getWhatsAppUrl("Hola, no sé qué automatización necesita mi empresa")}
                target="_blank"
                rel="noopener noreferrer"
                data-track="cta:solicitar_demo"
                className="text-sm font-medium text-[#57534B] hover:text-[#191816] underline underline-offset-4"
              >
                ¿Dudas? Conversemos 15 min
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
