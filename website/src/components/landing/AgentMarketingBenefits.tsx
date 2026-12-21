import { ArrowRight, BarChart3, CheckCircle, Clock, MessageCircle, Settings, TrendingUp, Zap } from "lucide-react";
import { getWhatsAppUrl } from "@/lib/brand";

const BENEFITS = [
  {
    icon: Clock,
    metric: "70%",
    label: "Menos tiempo en atención inicial",
    description: "Los agentes resuelven preguntas frecuentes y filtran prospectos antes de pasar a tu equipo.",
  },
  {
    icon: TrendingUp,
    metric: "< 60",
    metricSuffix: "días",
    label: "Retorno de inversión estimado",
    description: "Implementación por fases pensada para generar ahorro y ventas desde las primeras semanas.",
  },
  {
    icon: Zap,
    metric: "24/7",
    label: "Operación continua en la nube",
    description: "Atención en madrugadas, fines de semana y festivos sin recargos operativos.",
  },
  {
    icon: MessageCircle,
    metric: "3x",
    label: "Capacidad simultánea de respuesta",
    description: "Atiende múltiples conversaciones paralelas con tono corporativo consistente.",
  },
];

const STEPS = [
  {
    number: "01",
    icon: BarChart3,
    title: "Diagnóstico",
    description: "Identificamos cuellos de botella en ventas, facturación o archivo y definimos el alcance.",
  },
  {
    number: "02",
    icon: Settings,
    title: "Configuración",
    description: "Conectamos reglas de negocio, documentos, catálogo de productos y tonos de respuesta.",
  },
  {
    number: "03",
    icon: Zap,
    title: "Despliegue",
    description: "Integramos en WhatsApp, Web, ERP o Cloudflare Edge con pruebas reales supervisadas.",
  },
  {
    number: "04",
    icon: CheckCircle,
    title: "Medición",
    description: "Monitoreamos visitas, conversiones y métricas de uso para optimizar semana a semana.",
  },
];

export const AgentMarketingBenefits = () => {
  return (
    <section id="beneficios" className="relative py-20 md:py-24 bg-[#0A0E17] text-white px-4 sm:px-6 lg:px-8 overflow-hidden isolate">
      <div aria-hidden="true" className="absolute inset-0 studio-aura-gradient pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <p className="text-xs font-mono font-semibold tracking-[0.22em] uppercase text-emerald-300 mb-4">
            Impacto Operativo Medible
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight mb-5">
            Lo que cambia cuando{" "}
            <span className="text-gray-300 font-normal">tu infraestructura trabaja sola.</span>
          </h2>
          <p className="text-base sm:text-lg text-gray-300 leading-relaxed">
            Diseñado para pymes, contadores y entidades que necesitan velocidad sin perder control contable ni seguridad.
          </p>
        </div>

        {/* Dark Studio Benefits Grid (High Contrast) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-20">
          {BENEFITS.map((benefit, idx) => {
            const Icon = benefit.icon;
            return (
              <div
                key={idx}
                className="editorial-card-hover rounded-2xl p-6 bg-[#111827]/90 border border-white/15 flex flex-col gap-4"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
                  <Icon aria-hidden="true" className="w-5 h-5 text-emerald-300" strokeWidth={1.9} />
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5 mb-1.5">
                    <span className="text-4xl font-extrabold tracking-tight text-white font-mono">
                      {benefit.metric}
                    </span>
                    {benefit.metricSuffix && (
                      <span className="text-base font-mono font-semibold text-emerald-300">
                        {benefit.metricSuffix}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold mb-2 text-white">{benefit.label}</p>
                  <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">{benefit.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Process Steps */}
        <div className="border-t border-white/15 pt-16">
          <div className="text-center mb-12">
            <p className="text-xs font-mono font-semibold tracking-[0.22em] uppercase text-emerald-300 mb-3">
              Metodología de Implementación
            </p>
            <h3 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">
              Del diagnóstico a producción{" "}
              <span className="text-gray-300 font-normal">en semanas, no meses.</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, idx) => {
              const StepIcon = step.icon;
              return (
                <div key={idx} className="relative p-6 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                      <StepIcon aria-hidden="true" className="w-5 h-5 text-emerald-300" strokeWidth={1.75} />
                    </div>
                    <span className="text-xs font-mono font-bold text-gray-300">{step.number}</span>
                  </div>
                  <h4 className="text-base font-bold text-white mb-2">{step.title}</h4>
                  <p className="text-sm text-gray-300 leading-relaxed">{step.description}</p>
                </div>
              );
            })}
          </div>

          {/* CTA Final */}
          <div className="mt-14 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              id="cta-empezar-ahora"
              href={getWhatsAppUrl("Hola, quiero empezar con una solución de NeuroLabs para mi empresa")}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              className="group inline-flex items-center gap-2 px-8 py-4 bg-white text-[#0A0E17] font-bold rounded-xl hover:bg-emerald-300 transition-colors text-sm"
            >
              Empezar Ahora
              <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </a>
            <a
              href="#software"
              className="text-sm text-gray-200 hover:text-white transition-colors font-semibold underline underline-offset-4"
            >
              Explorar ERP y software empresarial
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
