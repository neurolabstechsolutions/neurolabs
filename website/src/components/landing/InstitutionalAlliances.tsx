import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { BRAND, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

const INVESTOR_PILLARS = [
  "Producto propio en producción: ERP contable DIAN, gestión documental Ley 594 y agentes de IA.",
  "Mercado con demanda obligatoria y recurrente en pymes, contadores y entidades territoriales.",
  "Arquitectura en la nube liviana y escalable, diseñada para operar con márgenes saludables desde el inicio.",
];

const PUBLIC_ECOSYSTEM_PILLARS = [
  "Pilotos de transformación digital para pymes locales, secretarías y alcaldías municipales.",
  "Participación activa en convocatorias de innovación, I+D+i y emprendimiento juvenil.",
  "Transferencia de conocimiento e impulso al talento tecnológico joven desde el Magdalena para Colombia.",
];

const ECOSYSTEM_ENTITIES = [
  "MinTIC",
  "iNNpulsa Colombia",
  "MinCiencias",
  "Fondo Emprender · SENA",
  "Cámaras de Comercio",
  "Fondos Semilla & Ángel",
];

export const InstitutionalAlliances = () => {
  const mailSubject = encodeURIComponent("Solicitud de Dossier Institucional / Inversión — NeuroLabs Tech");
  const mailBody = encodeURIComponent(
    "Hola equipo de NeuroLabs Tech Solutions S.A.S.,\n\nNos gustaría conocer su dossier corporativo, métricas de producto y oportunidades de alianza o inversión."
  );

  return (
    <section
      id="alianzas"
      className="py-20 md:py-24 bg-white border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-14">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#1F4E3D] mb-3">
              Visión, Inversión y Alianzas
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#191816] tracking-tight leading-[1.1]">
              Talento joven construyendo tecnología país desde las regiones.
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base text-[#57534B] leading-relaxed">
              Buscamos aliados estratégicos, capital semilla y articulación con programas públicos de innovación para acelerar la adopción de IA y software formal en Colombia.
            </p>
          </div>
        </div>

        {/* Two Clean Editorial Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 pt-10 border-t border-[#E3DED4] mb-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1F4E3D] mb-2">
              Inversión y escalamiento
            </p>
            <h3 className="font-serif text-2xl font-medium text-[#191816] mb-4">
              Para inversionistas y aliados privados
            </h3>
            <ul className="space-y-3 list-none m-0 p-0">
              {INVESTOR_PILLARS.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#4A4740] leading-relaxed">
                  <Check aria-hidden="true" className="w-4 h-4 text-[#1F4E3D] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B55233] mb-2">
              Impacto regional y fomento
            </p>
            <h3 className="font-serif text-2xl font-medium text-[#191816] mb-4">
              Para entidades públicas y programas de innovación
            </h3>
            <ul className="space-y-3 list-none m-0 p-0">
              {PUBLIC_ECOSYSTEM_PILLARS.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#4A4740] leading-relaxed">
                  <Check aria-hidden="true" className="w-4 h-4 text-[#B55233] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Calm Ecosystem Alignment Strip */}
        <div className="rounded-2xl bg-[#FAF8F4] border border-[#E3DED4] p-6 sm:p-8 flex flex-col gap-6">
          <div className="space-y-3 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#57534B]">
              Ecosistemas con los que buscamos articular pilotos y convocatorias
            </p>
            <div className="flex flex-wrap gap-2">
              {ECOSYSTEM_ENTITIES.map((entity) => (
                <span
                  key={entity}
                  className="text-xs font-medium px-3 py-1.5 rounded-md bg-white border border-[#E3DED4] text-[#191816]"
                >
                  {entity}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
            <a
              href="/talento-magdalena"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#1F4E3D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#16382B] transition-colors whitespace-nowrap"
            >
              <span>Ruta SENA / MinTIC</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </a>
            <a
              href={`mailto:${BRAND.email}?subject=${mailSubject}&body=${mailBody}`}
              onClick={() => trackLandingEvent("cta_dossier_inversion", "alianzas", "pitch_deck")}
              className="group inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#191816] text-[#FAF8F4] text-sm font-semibold hover:bg-[#32302C] transition-colors whitespace-nowrap"
            >
              <span>Solicitar Dossier Corporativo</span>
              <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
            <a
              href={getWhatsAppUrl("Hola NeuroLabs, nos interesa conversar sobre inversión o alianza institucional")}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:whatsapp"
              onClick={() => trackLandingEvent("cta_alianza_whatsapp", "alianzas", "whatsapp")}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#CEC7BA] text-[#191816] text-sm font-semibold hover:border-[#191816] transition-colors whitespace-nowrap"
            >
              <span>Conversar alianza</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
