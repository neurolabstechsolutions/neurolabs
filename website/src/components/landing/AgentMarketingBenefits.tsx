import { ArrowRight } from "lucide-react";
import { getWhatsAppUrl } from "@/lib/brand";

const METRICS = [
  {
    value: "70%",
    label: "Menos tiempo en atención inicial",
    note: "Consultas frecuentes filtradas antes de pasar al equipo humano.",
  },
  {
    value: "< 60 d",
    label: "Retorno estimado",
    note: "Implementación gradual orientada a recuperar inversión rápido.",
  },
  {
    value: "24/7",
    label: "Operación continua",
    note: "Disponibilidad constante en horarios nocturnos y fines de semana.",
  },
  {
    value: "100%",
    label: "Código propio",
    note: "Sin depender de licencias cerradas ni plataformas intermediarias.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Diagnóstico",
    description: "Escuchamos tu flujo actual de ventas, facturación o archivo y definimos qué vale la pena automatizar.",
  },
  {
    number: "02",
    title: "Configuración",
    description: "Adaptamos el sistema o entrenamos el agente con tus documentos, tarifas y reglas reales.",
  },
  {
    number: "03",
    title: "Despliegue",
    description: "Publicamos en tu infraestructura o Cloudflare Edge con pruebas supervisadas junto a tu equipo.",
  },
  {
    number: "04",
    title: "Medición",
    description: "Revisamos visitas, demanda y rendimiento real para afinar cada detalle con el tiempo.",
  },
];

export const AgentMarketingBenefits = () => {
  return (
    <section id="beneficios" className="py-20 md:py-24 bg-[#191816] text-[#FAF8F4] px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="max-w-2xl mb-16">
          <p className="text-sm font-medium text-[#E09278] mb-3">
            Cómo trabajamos
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#FAF8F4] tracking-tight leading-[1.1]">
            Resultados claros, sin exageraciones técnicas.
          </h2>
        </div>

        {/* Hairline Typographic Metrics (NO cards) */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-white/15 divide-y sm:divide-y-0 sm:divide-x divide-white/15 mb-20">
          {METRICS.map((item, idx) => (
            <div key={idx} className="py-8 sm:px-6 first:sm:pl-0 last:sm:pr-0">
              <dd className="font-serif text-4xl sm:text-5xl font-normal text-[#FAF8F4] tracking-tight mb-3">
                {item.value}
              </dd>
              <dt className="text-sm font-semibold text-[#FAF8F4] mb-1.5">
                {item.label}
              </dt>
              <p className="text-xs sm:text-sm text-[#A8A298] leading-relaxed">
                {item.note}
              </p>
            </div>
          ))}
        </dl>

        {/* Horizontal Editorial Steps */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-14">
          {STEPS.map((step) => (
            <div key={step.number} className="space-y-2.5">
              <span className="text-xs font-medium text-[#D97757]">{step.number}</span>
              <h3 className="text-base font-semibold text-[#FAF8F4]">{step.title}</h3>
              <p className="text-sm text-[#B8B2A6] leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>

        <div className="pt-8 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#CFCAC0]">
            ¿Quieres ver cómo aplicaría esto en tu empresa?
          </p>
          <a
            id="cta-empezar-ahora"
            href={getWhatsAppUrl("Hola, quiero revisar un proyecto con NeuroLabs")}
            target="_blank"
            rel="noopener noreferrer"
            data-track="cta:solicitar_demo"
            className="group inline-flex items-center gap-2 px-6 py-3 bg-[#FAF8F4] text-[#191816] font-semibold rounded-lg hover:bg-[#E6E1D6] transition-colors text-sm self-start sm:self-auto"
          >
            <span>Agendar revisión inicial</span>
            <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>
      </div>
    </section>
  );
};
