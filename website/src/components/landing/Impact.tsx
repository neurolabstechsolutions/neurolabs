import { ArrowUpRight, Mail } from "lucide-react";
import { BRAND, getMailtoUrl, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

const SECTORS = [
  {
    title: "Entidades Públicas",
    desc: "Alcaldías, secretarías y entidades descentralizadas con archivo digital y control normativo.",
  },
  {
    title: "PYMEs y Contadores",
    desc: "Comercios, distribuidoras y firmas contables que facturan ante la DIAN y consolidan NIIF.",
  },
  {
    title: "Sitionuevo para toda Colombia",
    desc: "Ingeniería construida localmente con despliegue inmediato en cualquier ciudad del país.",
  },
];

export const Impact = () => {
  return (
    <section id="impacto" className="py-20 md:py-24 bg-[#F2EFE8] px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-14 items-end">
          <div className="lg:col-span-6">
            <p className="text-sm font-medium text-[#1F4E3D] mb-3">
              Sectores que atendemos
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#191816] tracking-tight leading-[1.15]">
              Pensado para la realidad operativa y tributaria de Colombia.
            </h2>
          </div>
          <p className="lg:col-span-6 text-sm sm:text-base text-[#57534B] leading-relaxed">
            Acompañamos desde pequeños negocios que emiten su primera factura electrónica hasta equipos institucionales que digitalizan expedientes completos.
          </p>
        </div>

        {/* Clean Hairline Sector Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-[#D8D2C6] mb-16">
          {SECTORS.map((sector, idx) => (
            <div key={idx}>
              <h3 className="text-base font-semibold text-[#191816] mb-1.5">{sector.title}</h3>
              <p className="text-sm text-[#57534B] leading-relaxed">{sector.desc}</p>
            </div>
          ))}
        </div>

        {/* Calm Warm Charcoal Closing Banner */}
        <div className="rounded-2xl bg-[#191816] text-[#FAF8F4] p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h3 className="font-serif text-2xl sm:text-4xl font-normal text-[#FAF8F4] leading-snug mb-3">
              Hablemos sobre lo que necesita tu empresa hoy.
            </h3>
            <p className="text-sm sm:text-base text-[#CFCAC0] leading-relaxed">
              Agenda una conversación breve sin compromiso. Revisamos tu caso y te mostramos el sistema funcionando en vivo.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 w-full lg:w-auto">
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                id="impact-cta-whatsapp"
                href={getWhatsAppUrl("Hola NeuroLabs, quiero conversar sobre una demo gratuita")}
                target="_blank"
                rel="noopener noreferrer"
                data-track="cta:whatsapp"
                className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#FAF8F4] text-[#191816] font-semibold rounded-lg hover:bg-[#E6E1D6] transition-colors text-sm whitespace-nowrap"
              >
                <span>Escribir por WhatsApp</span>
                <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
              <a
                id="impact-cta-email"
                href={getMailtoUrl(BRAND.emails.sales, "Solicitud de Demo / Cotización — NeuroLabs Tech")}
                data-track="cta:email_ventas"
                onClick={() => trackLandingEvent("cta_impact_email_sales", "contacto", "ventas")}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 border border-white/25 text-[#FAF8F4] font-semibold rounded-lg hover:bg-white/10 transition-colors text-sm whitespace-nowrap"
              >
                <Mail aria-hidden="true" className="w-4 h-4 text-[#E09278]" />
                <span>Cotizar por correo</span>
              </a>
            </div>
            <p className="text-xs text-[#A8A298] sm:text-right">
              Atención directa · Respuesta en menos de 24 h
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
