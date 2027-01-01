import { ArrowUpRight } from "lucide-react";

const CAPABILITIES = [
  {
    number: "01",
    title: "Software Financiero, ERP y Facturación DIAN",
    area: "Contabilidad, Tesorería & NIIF",
    description:
      "Sistema financiero de partida doble automática bajo PUC Colombia: facturación UBL 2.1, nómina electrónica, tesorería y caja menor real, conciliación bancaria, impuestos 300/350 y balances PDF ejecutivos.",
    href: "/erp-dian",
  },
  {
    number: "02",
    title: "Agentes de IA para Ventas y Soporte",
    area: "Automatización aplicada",
    description:
      "Asistentes entrenados con la información real de tu negocio para atender WhatsApp o web, responder preguntas técnicas sobre manuales y calificar prospectos.",
    href: "/agentes-ia",
  },
  {
    number: "03",
    title: "Gestión Documental Sector Público",
    area: "Ley 594 de 2000 · AGN",
    description:
      "Radicación, series documentales TRD, custodia criptográfica SHA-256 y control de acceso por dependencia para alcaldías, secretarías y entidades.",
    href: "/gestion-documental-ley-594",
  },
  {
    number: "04",
    title: "SICP Control Patrimonial e Inventario",
    area: "Sector Público & Cultura",
    description:
      "Placas consecutivas QR, asignación a cuentadantes RBAC, préstamos con semáforo de retorno, comité de bajas, balances y Paz y Salvo fiscal con sello SHA-256.",
    href: "/control-patrimonial-cultura",
  },
  {
    number: "05",
    title: "E-Commerce y Plataformas a Medida",
    area: "Comercio y nube",
    description:
      "Tiendas en línea y portales corporativos conectados a pasarelas colombianas (Wompi, PSE, PayU, Bold) con métricas de demanda en tiempo real.",
    href: "/desarrollo-web-ecommerce",
  },
  {
    number: "06",
    title: "NeuroDoc Tools · Suite PDF y Documentos CO",
    area: "Herramienta propia & captación orgánica",
    description:
      "18+ utilidades gratuitas en navegador sin subir archivos a terceros (unir, comprimir, firmar PDF, Cuenta de Cobro, Liquidación Laboral y Derecho de Petición) que atraen tráfico diario hacia el ecosistema NeuroLabs.",
    href: "/neurodoc-tools",
  },
];

const LIVE_PLATFORMS = [
  { name: "Software Financiero ERP", host: "contabilidad.neurolabsolutions.org", scope: "Contabilidad NIIF, Tesorería & DIAN", href: "https://contabilidad.neurolabsolutions.org/" },
  { name: "NeuroDoc Tools", host: "tools.neurolabsolutions.org", scope: "18+ Utilidades PDF & Documentos CO", href: "https://tools.neurolabsolutions.org/" },
  { name: "Puntaje Perfecto", host: "puntajeperfecto.neurolabsolutions.org", scope: "Entrenamiento ICFES IA", href: "https://puntajeperfecto.neurolabsolutions.org" },
  { name: "IBL Connect", host: "ibl.neurolabsolutions.org", scope: "Campus Académico & ERP", href: "https://ibl.neurolabsolutions.org" },
  { name: "SICP Cultura", host: "cultura.neurolabsolutions.org", scope: "Sector Público & Patrimonio", href: "https://cultura.neurolabsolutions.org" },
  { name: "SGDEA Alcaldías", host: "sgdea.neurolabsolutions.org", scope: "Archivo Ley 594 · Microservicios", href: "https://sgdea.neurolabsolutions.org" },
];

export const Ecosystem = () => {
  return (
    <section id="soluciones" className="py-20 md:py-24 bg-[#F2EFE8] border-b border-[#DCD6CA] px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1F4E3D] mb-3">
              <span className="w-4 h-[2px] bg-[#C25E3E]" aria-hidden="true" />
              <span>02 / QUÉ CONSTRUIMOS</span>
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#191816] tracking-tight leading-[1.15] mb-4">
              Tecnología útil, sin adornos innecesarios.
            </h2>
            <p className="text-sm sm:text-base text-[#57534B] leading-relaxed mb-6">
              En lugar de ofrecer herramientas genéricas, diseñamos sistemas propios que resuelven tareas concretas de contabilidad, archivo y atención comercial.
            </p>
            <a
              href="/soluciones"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#191816] hover:text-[#1F4E3D] underline underline-offset-4 decoration-[#BEB7A8] hover:decoration-[#191816]"
            >
              <span>Ver soluciones en detalle</span>
              <ArrowUpRight aria-hidden="true" className="w-4 h-4" />
            </a>
          </div>

          {/* Clean Hairline Index List (zero repetitive boxes) */}
          <div className="lg:col-span-8 divide-y divide-[#D4CEC1] border-t border-b border-[#D4CEC1]">
            {CAPABILITIES.map((item) => (
              <a
                key={item.number}
                href={item.href}
                className="group py-7 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-white/75 px-3 sm:px-4 transition-colors border-l-2 border-l-transparent hover:border-l-[#C25E3E]"
              >
                <div className="flex items-baseline gap-4 sm:w-5/12 flex-shrink-0">
                  <span className="font-mono text-xs font-semibold text-[#8C857B]">{item.number}</span>
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-[#191816] group-hover:text-[#1F4E3D] transition-colors">
                      {item.title}
                    </h3>
                    <p className="font-mono text-[11px] text-[#57534B] mt-0.5">{item.area}</p>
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

        {/* Live Ecosystem Ledger (Architectural Matrix, Zero Floating Cards) */}
        <div className="border-t border-[#D4CEC1] pt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#57534B]">
                ECOSISTEMA ACTIVO EN PRODUCCIÓN
              </p>
              <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#191816] mt-1">
                Plataformas propias operando hoy en Cloudflare &amp; Neon.
              </h3>
            </div>
            <a
              href="/portfolio"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#191816] hover:text-[#C25E3E] transition-colors"
            >
              <span>VER PORTAFOLIO COMPLETO</span>
              <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[#D4CEC1] border border-[#D4CEC1]">
            {LIVE_PLATFORMS.map((plat) => {
              const isExternal = plat.href.startsWith("http");
              return (
                <a
                  key={plat.name}
                  href={plat.href}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  className="group bg-[#FAF8F4] hover:bg-white p-5 flex items-start justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] shrink-0" aria-hidden="true" />
                      <span className="text-sm font-semibold text-[#191816] group-hover:text-[#1F4E3D] transition-colors truncate">
                        {plat.name}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534B] mt-1">{plat.scope}</p>
                    <p className="font-mono text-[11px] text-[#7A7469] mt-2 truncate">{plat.host}</p>
                  </div>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="w-4 h-4 text-[#7A7469] group-hover:text-[#C25E3E] shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
