import { ArrowUpRight, Building2, MapPin, ShoppingBag } from "lucide-react";
import { getWhatsAppUrl } from "@/lib/brand";

const IMPACT_STATS = [
  {
    value: "5+",
    label: "Sistemas en producción",
    description: "Plataformas contables, portales web y agentes activos para empresas e instituciones.",
  },
  {
    value: "70%",
    label: "Ahorro en carga operativa",
    description: "Reducción en tiempos de respuesta y gestión administrativa al automatizar flujos clave.",
  },
  {
    value: "100%",
    label: "Soberanía tecnológica",
    description: "Arquitectura propia en React, Cloudflare Workers y PostgreSQL sin rentas abusivas.",
  },
];

const SECTORS = [
  { icon: Building2, label: "Sector Público", desc: "Alcaldías, secretarías y entidades descentralizadas" },
  { icon: ShoppingBag, label: "PYMEs & Contadores", desc: "Comercios, distribuidoras y firmas contables" },
  { icon: MapPin, label: "Sitionuevo → Colombia", desc: "Ingeniería local con alcance nacional" },
];

export const Impact = () => {
  return (
    <section id="impacto" className="py-20 md:py-24 bg-[#F3F1EC] px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <p className="text-xs font-mono font-semibold tracking-[0.2em] uppercase text-[#0F5132] mb-3">
            Impacto &amp; Alcance
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-[#111827] tracking-tight leading-tight mb-4">
            Tecnología construida para{" "}
            <span className="text-[#4B5563] font-medium">dar resultados reales.</span>
          </h2>
          <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed">
            Cada solución nace para resolver un problema concreto: facturar sin errores, atender clientes al instante o controlar documentos sin pérdida de información.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {IMPACT_STATS.map((stat, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-[#D8D4CA] p-7 shadow-xs"
            >
              <p className="text-4xl font-extrabold text-[#111827] tracking-tight font-mono mb-2">{stat.value}</p>
              <p className="text-sm font-bold text-[#111827] mb-1.5">{stat.label}</p>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">{stat.description}</p>
            </div>
          ))}
        </div>

        {/* Sectors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-14">
          {SECTORS.map((sector, idx) => {
            const Icon = sector.icon;
            return (
              <div key={idx} className="flex items-start gap-4 p-5 bg-white rounded-xl border border-[#D8D4CA]">
                <div className="w-10 h-10 rounded-lg bg-[#FAF9F6] border border-[#E6E3DC] flex items-center justify-center flex-shrink-0">
                  <Icon aria-hidden="true" className="w-5 h-5 text-[#0F5132]" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#111827] mb-0.5">{sector.label}</h3>
                  <p className="text-xs text-[#4B5563]">{sector.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dark Obsidian Final CTA */}
        <div className="relative bg-[#0A0E17] rounded-3xl p-8 sm:p-12 overflow-hidden border border-white/15 isolate">
          <div aria-hidden="true" className="absolute inset-0 studio-aura-gradient pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <p className="text-xs font-mono font-semibold tracking-[0.2em] uppercase text-emerald-300 mb-3">
                ¿Listo para comenzar?
              </p>
              <h3 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight mb-3">
                Moderniza tu empresa con IA y software contable propio.
              </h3>
              <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
                Agenda una demostración en vivo sin compromiso. Revisamos tu operación y te mostramos exactamente cómo implementarlo.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 w-full sm:w-auto">
              <a
                id="impact-cta-whatsapp"
                href={getWhatsAppUrl("Hola NeuroLabs, quiero agendar una demostración gratuita")}
                target="_blank"
                rel="noopener noreferrer"
                data-track="cta:whatsapp"
                className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-white text-[#0A0E17] font-bold rounded-xl hover:bg-emerald-300 transition-colors text-sm whitespace-nowrap"
              >
                WhatsApp · Consulta Gratis
                <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
              <p className="text-[11px] font-mono text-gray-300 text-center">
                Respuesta en menos de 24 horas
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
