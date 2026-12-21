import { ArrowUpRight } from "lucide-react";

const CAPABILITIES = [
  {
    number: "01",
    title: "NeuroLabs ERP y Facturación DIAN",
    area: "Contabilidad e impuestos",
    description:
      "Sistema contable de partida doble automática bajo PUC Colombia, emisión oficial UBL 2.1, nómina electrónica, tesorería y reportes PDF listos para junta o revisoría.",
    href: "/soluciones#software",
  },
  {
    number: "02",
    title: "Agentes de IA para Ventas y Soporte",
    area: "Automatización aplicada",
    description:
      "Asistentes entrenados con la información real de tu negocio para atender WhatsApp o web, responder preguntas técnicas sobre manuales y calificar prospectos.",
    href: "/soluciones#agentes",
  },
  {
    number: "03",
    title: "Gestión Documental Sector Público",
    area: "Ley 594 de 2000 · AGN",
    description:
      "Radicación, series documentales TRD, custodia criptográfica SHA-256 y control de acceso por dependencia para alcaldías, secretarías y entidades.",
    href: "/soluciones#software",
  },
  {
    number: "04",
    title: "E-Commerce y Plataformas a Medida",
    area: "Comercio y nube",
    description:
      "Tiendas en línea y portales corporativos conectados a pasarelas colombianas (Wompi, PSE, PayU, Bold) con métricas de demanda en tiempo real.",
    href: "/soluciones#software",
  },
];

export const Ecosystem = () => {
  return (
    <section id="soluciones" className="py-20 md:py-24 bg-[#F2EFE8] border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-28">
          <p className="text-sm font-medium text-[#1F4E3D] mb-3">
            Qué construimos
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#191816] tracking-tight leading-[1.15] mb-4">
            Tecnología útil, sin adornos innecesarios.
          </h2>
          <p className="text-sm sm:text-base text-[#57534B] leading-relaxed mb-6">
            En lugar de ofrecer herramientas genéricas, diseñamos sistemas que resuelven tareas concretas de contabilidad, archivo y atención comercial.
          </p>
          <a
            href="/soluciones"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#191816] hover:text-[#1F4E3D] underline underline-offset-4 decoration-[#CEC7BA] hover:decoration-[#191816]"
          >
            <span>Ver soluciones en detalle</span>
            <ArrowUpRight aria-hidden="true" className="w-4 h-4" />
          </a>
        </div>

        {/* Clean Hairline Index List (zero repetitive boxes) */}
        <div className="lg:col-span-8 divide-y divide-[#D8D2C6] border-t border-b border-[#D8D2C6]">
          {CAPABILITIES.map((item) => (
            <a
              key={item.number}
              href={item.href}
              className="group py-7 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-[#FAF8F4]/60 px-2 sm:px-4 -mx-2 sm:-mx-4 rounded-lg transition-colors"
            >
              <div className="flex items-baseline gap-4 sm:w-5/12 flex-shrink-0">
                <span className="text-xs font-medium text-[#8C857B]">{item.number}</span>
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-[#191816] group-hover:text-[#1F4E3D] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#57534B] mt-0.5">{item.area}</p>
                </div>
              </div>

              <div className="sm:w-6/12 flex items-start justify-between gap-4">
                <p className="text-sm text-[#57534B] leading-relaxed">
                  {item.description}
                </p>
                <ArrowUpRight
                  aria-hidden="true"
                  className="w-4 h-4 text-[#57534B] group-hover:text-[#191816] flex-shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
