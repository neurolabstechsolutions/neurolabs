import { ArrowRight, Bot, FolderOpen, Receipt, ShoppingCart } from "lucide-react";

const CARDS = [
  {
    icon: Bot,
    title: "Agentes de IA Empresariales",
    description:
      "Agentes conversacionales y flujos autónomos que trabajan 24/7 calificando leads en WhatsApp, respondiendo soporte técnico con tus manuales y agendando reuniones.",
    tag: "IA Aplicada",
    accent: "bg-[#111827] text-white",
    href: "#agentes",
  },
  {
    icon: Receipt,
    title: "NeuroLabs ERP & Facturación DIAN",
    description:
      "Contabilidad automática por partida doble NIIF, facturación electrónica UBL 2.1, nómina electrónica, tesorería y reportes ejecutivos PDF listos para gerencia.",
    tag: "ERP + DIAN",
    accent: "bg-[#0F5132] text-white",
    href: "#software",
  },
  {
    icon: FolderOpen,
    title: "Gestión Documental Sector Público",
    description:
      "Radicación, tablas de retención documental (TRD), custodia criptográfica SHA-256 y trazabilidad integral bajo la Ley 594 de 2000 y lineamientos AGN.",
    tag: "Sector Público",
    accent: "bg-[#1E3A8A] text-white",
    href: "#software",
  },
  {
    icon: ShoppingCart,
    title: "E-Commerce & Plataformas Cloud",
    description:
      "Tiendas online y portales a medida conectados a pasarelas colombianas (Wompi, PSE, PayU, Bold) sobre arquitectura Edge rápida en Cloudflare.",
    tag: "Comercio Digital",
    accent: "bg-[#374151] text-white",
    href: "#software",
  },
];

export const Ecosystem = () => {
  return (
    <section id="soluciones" className="py-20 md:py-24 bg-[#F3F1EC] border-b border-[#E6E3DC] px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold tracking-[0.2em] text-[#0F5132] uppercase mb-3">
              Ecosistema Tecnológico
            </p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#111827] tracking-tight leading-tight">
              Cuatro pilares diseñados para operar sin fricción.
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#4B5563] max-w-md leading-relaxed">
            Combinamos investigación en inteligencia artificial con software administrativo y tributario listo para producción en Colombia.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {CARDS.map((card, index) => {
            const Icon = card.icon;
            return (
              <a
                key={index}
                href={card.href}
                className="group editorial-card-hover p-7 bg-white border border-[#D8D4CA] hover:border-[#111827] rounded-2xl flex flex-col shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div className="p-2.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-xl">
                    <Icon aria-hidden="true" className="w-5 h-5 text-[#111827]" strokeWidth={1.75} />
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full ${card.accent}`}>
                    {card.tag}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#111827] mb-2.5 leading-snug">
                  {card.title}
                </h3>
                <p className="text-[#4B5563] text-sm leading-relaxed flex-grow">
                  {card.description}
                </p>
                <div className="mt-6 pt-4 border-t border-[#F3F1EC] text-xs font-bold text-[#111827] tracking-wider uppercase flex items-center gap-1.5 group-hover:text-[#0F5132] transition-colors">
                  <span>Ver detalle</span>
                  <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
