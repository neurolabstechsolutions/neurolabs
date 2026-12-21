import { Bot, FileText, Microscope } from "lucide-react";

const PILLARS = [
  {
    icon: Bot,
    label: "Línea 01 · Agentes IA",
    title: "Automatización Empresarial con IA Aplicada",
    desc: "Diseñamos e implementamos agentes de inteligencia artificial que automatizan procesos comerciales, operativos y de soporte, generando retorno medible desde el primer mes.",
    dark: true,
  },
  {
    icon: FileText,
    label: "Línea 02 · Software Propietario",
    title: "ERP Contable, Gestión Documental y Sector Público",
    desc: "Construimos plataformas institucionales y contables adaptadas a la normativa colombiana (DIAN UBL 2.1, NIIF, Ley 594/2000 AGN) con arquitectura escalable en la nube.",
    dark: false,
  },
];

export const MissionVision = () => {
  return (
    <section
      id="mision"
      className="py-20 md:py-24 bg-white px-4 sm:px-6 lg:px-8 border-b border-[#E6E3DC]"
    >
      <div className="max-w-7xl mx-auto">
        {/* Top Editorial Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 mb-16 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-mono font-semibold tracking-[0.2em] uppercase text-[#0F5132] mb-3">
              Propósito · Misión · Visión
            </p>
            <h2 className="text-3xl md:text-5xl font-extrabold text-[#111827] tracking-tight leading-[1.08]">
              Centro de Investigación{" "}
              <span className="text-[#4B5563] font-medium">
                en Inteligencia Artificial.
              </span>
            </h2>
          </div>

          <div className="lg:col-span-7 lg:pl-10 lg:border-l border-[#E6E3DC] grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xs font-mono font-bold tracking-widest uppercase text-[#0F5132] mb-2.5">
                Misión
              </h3>
              <p className="text-base text-[#374151] leading-relaxed">
                Impulsar la transformación digital de organizaciones mediante investigación aplicada en inteligencia artificial y software contable, generando valor medible y sostenible desde Sitionuevo, Magdalena, hacia toda Colombia.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-mono font-bold tracking-widest uppercase text-[#0F5132] mb-2.5">
                Visión
              </h3>
              <p className="text-base text-[#374151] leading-relaxed">
                Ser referente latinoamericano en sistemas de IA aplicada y software empresarial, reconocidos por nuestro rigor técnico, soberanía de código y resultados reales en sectores público y privado.
              </p>
            </div>
          </div>
        </div>

        {/* Pillars */}
        <div className="mb-12">
          <div className="flex items-center gap-2.5 mb-6">
            <Microscope aria-hidden="true" className="w-4 h-4 text-[#0F5132]" strokeWidth={1.75} />
            <p className="text-xs font-mono font-semibold tracking-[0.2em] uppercase text-[#4B5563]">
              Arquitectura de Soluciones
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl p-8 sm:p-10 flex flex-col gap-5 border editorial-card-hover ${
                    pillar.dark
                      ? "bg-[#0A0E17] text-white border-white/15"
                      : "bg-[#FAF9F6] text-[#111827] border-[#D8D4CA]"
                  }`}
                >
                  <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
                    <Icon aria-hidden="true" className="w-3.5 h-3.5" />
                    <span className={pillar.dark ? "text-emerald-300" : "text-[#0F5132]"}>
                      {pillar.label}
                    </span>
                  </div>
                  <div>
                    <h3 className={`text-2xl font-bold mb-3 leading-snug ${pillar.dark ? "text-white" : "text-[#111827]"}`}>
                      {pillar.title}
                    </h3>
                    <p className={`text-base leading-relaxed ${pillar.dark ? "text-gray-300" : "text-[#4B5563]"}`}>
                      {pillar.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clean Stats Strip */}
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#E6E3DC] rounded-2xl overflow-hidden border border-[#D8D4CA]">
          {[
            { value: "100%", label: "Código Propietario" },
            { value: "< 60 días", label: "Retorno de Inversión" },
            { value: "24/7", label: "Operación en la Nube" },
            { value: "DIAN + AGN", label: "Normativa Colombiana" },
          ].map((stat, i) => (
            <div key={i} className="bg-[#FAF9F6] px-6 py-7 flex flex-col gap-1">
              <dd className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight font-mono">
                {stat.value}
              </dd>
              <dt className="text-xs text-[#4B5563] font-semibold uppercase tracking-wider">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};
