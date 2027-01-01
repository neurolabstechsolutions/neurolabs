import { BRAND, getMailtoUrl, getWhatsAppUrl } from "@/lib/brand";

const FOOTER_EMAILS = [
  { label: "Ventas", email: BRAND.emails.sales, subject: "Cotización / Demo — NeuroLabs Tech" },
  { label: "Marketing", email: BRAND.emails.marketing, subject: "Marketing y Prensa — NeuroLabs Tech" },
  { label: "Soporte", email: BRAND.emails.support, subject: "Soporte Técnico — NeuroLabs Tech" },
  { label: "Admin", email: BRAND.emails.admin, subject: "Asunto Administrativo — NeuroLabs Tech" },
  { label: "General", email: BRAND.emails.general, subject: "Contacto General — NeuroLabs Tech" },
];

export const Footer = () => {
  return (
    <footer className="bg-[#FAF8F4] pt-14 pb-8 border-t border-[#E3DED4]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row justify-between items-start gap-10 mb-10">
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-10 h-10 bg-white border border-[#D4CEC1] rounded-[2px] overflow-hidden shrink-0">
              <img src="/logo.png" alt="Logo de NeuroLabs" width={32} height={32} loading="lazy" decoding="async" className="w-8 h-8 object-contain" />
            </div>
            <div className="flex flex-col notranslate" translate="no">
              <span className="text-[#191816] font-bold tracking-tight leading-none text-base">
                {BRAND.name}
              </span>
              <span className="text-xs text-[#57534B] mt-1">
                {BRAND.tagline}
              </span>
              <span className="mt-2.5 text-xs text-[#57534B] max-w-[260px] leading-relaxed">
                Software empresarial e inteligencia artificial aplicada. {BRAND.location}.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm w-full lg:w-auto">
            <div>
              <h4 className="font-semibold text-[#191816] mb-3 text-xs">Soluciones</h4>
              <ul className="space-y-2 list-none m-0 p-0">
                <li><a href="/erp-dian" className="text-[#57534B] hover:text-[#191816] transition-colors">ERP y Facturación DIAN</a></li>
                <li><a href="/agentes-ia" className="text-[#57534B] hover:text-[#191816] transition-colors">Agentes de IA WhatsApp</a></li>
                <li><a href="/gestion-documental-ley-594" className="text-[#57534B] hover:text-[#191816] transition-colors">Gestión Documental Ley 594</a></li>
                <li><a href="/control-patrimonial-cultura" className="text-[#57534B] hover:text-[#191816] transition-colors">Control Patrimonial &amp; Inventario</a></li>
                <li><a href="/neurodoc-tools" className="text-[#57534B] hover:text-[#191816] transition-colors">NeuroDoc Tools (PDF &amp; Legal)</a></li>
                <li><a href="/desarrollo-web-ecommerce" className="text-[#57534B] hover:text-[#191816] transition-colors">Web y E-Commerce</a></li>
                <li><a href="/marketing-digital" className="text-[#57534B] hover:text-[#191816] transition-colors">Marketing Digital y SEO</a></li>
                <li><a href="/marketplace" className="text-[#57534B] hover:text-[#191816] transition-colors">Marketplace B2B</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-[#191816] mb-3 text-xs">Plataformas</h4>
              <ul className="space-y-2 list-none m-0 p-0">
                <li><a href={BRAND.urls.contabilidad} target="_blank" rel="noopener noreferrer" className="font-medium text-[#1F4E3D] hover:text-[#191816] transition-colors">Software Financiero Web</a></li>
                <li><a href="https://tools.neurolabsolutions.org" target="_blank" rel="noopener noreferrer" className="text-[#57534B] hover:text-[#191816] transition-colors">NeuroDoc PDF Gratis</a></li>
                <li><a href="https://puntajeperfecto.neurolabsolutions.org" target="_blank" rel="noopener noreferrer" className="text-[#57534B] hover:text-[#191816] transition-colors">Puntaje Perfecto ICFES</a></li>
                <li><a href="https://ibl.neurolabsolutions.org" target="_blank" rel="noopener noreferrer" className="text-[#57534B] hover:text-[#191816] transition-colors">IBL Connect Académico</a></li>
                <li><a href="https://cultura.neurolabsolutions.org" target="_blank" rel="noopener noreferrer" className="text-[#57534B] hover:text-[#191816] transition-colors">Cultura Patrimonio</a></li>
                <li><a href="https://sgdea.neurolabsolutions.org" target="_blank" rel="noopener noreferrer" className="text-[#57534B] hover:text-[#191816] transition-colors">SGDEA Alcaldías</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-[#191816] mb-3 text-xs">Empresa</h4>
              <ul className="space-y-2 list-none m-0 p-0">
                <li><a href="/nosotros" className="text-[#57534B] hover:text-[#191816] transition-colors">Nosotros y Visión</a></li>
                <li><a href="/talento-magdalena" className="text-[#57534B] hover:text-[#191816] transition-colors">Talento Magdalena (SENA / MinTIC)</a></li>
                <li><a href="/alianzas" className="text-[#57534B] hover:text-[#191816] transition-colors">Inversión y Alianzas</a></li>
                <li><a href="/portfolio" className="text-[#57534B] hover:text-[#191816] transition-colors">Portafolio</a></li>
                <li><a href="/docs" className="text-[#57534B] hover:text-[#191816] transition-colors">Documentación</a></li>
              </ul>
            </div>
            <div className="col-span-2 md:col-span-1">
              <h4 className="font-semibold text-[#191816] mb-3 text-xs">Canales de Contacto</h4>
              <ul className="space-y-2 list-none m-0 p-0">
                <li>
                  <a
                    href={getWhatsAppUrl("Hola NeuroLabs, quiero información")}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="cta:whatsapp"
                    className="font-medium text-[#1F4E3D] hover:text-[#191816] transition-colors"
                  >
                    WhatsApp directo →
                  </a>
                </li>
                {FOOTER_EMAILS.map((item) => (
                  <li key={item.email} className="text-xs leading-snug">
                    <span className="text-[#8C857B]">{item.label}: </span>
                    <a
                      href={getMailtoUrl(item.email, item.subject)}
                      className="text-[#57534B] hover:text-[#191816] transition-colors"
                    >
                      {item.email}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-[#E3DED4] flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[#57534B] text-center notranslate" translate="no">
            © 2026 {BRAND.legalName} — {BRAND.location}.
          </p>
          <div className="flex gap-4 text-xs text-[#57534B]">
            <a href="/nosotros" className="hover:text-[#191816] transition-colors">Misión y Visión</a>
            <span aria-hidden="true">·</span>
            <a href="/portfolio" className="hover:text-[#191816] transition-colors">Casos reales</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
