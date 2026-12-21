import { BRAND, getWhatsAppUrl } from "@/lib/brand";

export const Footer = () => {
  return (
    <footer className="bg-[#FAF9F6] pt-14 pb-8 border-t border-[#E6E3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start gap-10 mb-10">
          {/* Brand */}
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-11 h-11 bg-white border border-[#E6E3DC] rounded-xl overflow-hidden">
              <img src="/logo.png" alt="Logo de NeuroLabs" className="w-9 h-9 object-contain" />
            </div>
            <div className="flex flex-col notranslate" translate="no">
              <span className="text-[#111827] font-extrabold tracking-tight leading-none mb-1 text-lg">
                {BRAND.name}
              </span>
              <span className="text-[10px] font-mono font-semibold tracking-[0.2em] text-[#4B5563] uppercase leading-none">
                {BRAND.tagline}
              </span>
              <span className="mt-2.5 text-xs text-[#4B5563] max-w-[260px] leading-relaxed">
                Centro de Investigación en Inteligencia Artificial y Software Empresarial. {BRAND.location}.
              </span>
            </div>
          </div>

          {/* Nav Columns */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-sm">
            <div>
              <h4 className="font-mono font-bold text-[#111827] mb-3 text-xs uppercase tracking-widest">Soluciones</h4>
              <ul className="space-y-2 list-none m-0 p-0">
                <li><a href="#agentes" className="text-[#4B5563] hover:text-[#111827] transition-colors">Agentes de IA</a></li>
                <li><a href="#software" className="text-[#4B5563] hover:text-[#111827] transition-colors">ERP &amp; Facturación DIAN</a></li>
                <li><a href="#software" className="text-[#4B5563] hover:text-[#111827] transition-colors">Gestión Documental</a></li>
                <li><a href="#software" className="text-[#4B5563] hover:text-[#111827] transition-colors">E-Commerce</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono font-bold text-[#111827] mb-3 text-xs uppercase tracking-widest">Empresa</h4>
              <ul className="space-y-2 list-none m-0 p-0">
                <li><a href="#mision" className="text-[#4B5563] hover:text-[#111827] transition-colors">Misión &amp; Visión</a></li>
                <li><a href="/portfolio" className="text-[#4B5563] hover:text-[#111827] transition-colors">Portafolio</a></li>
                <li><a href="/docs" className="text-[#4B5563] hover:text-[#111827] transition-colors">Documentación API</a></li>
                <li><a href="#impacto" className="text-[#4B5563] hover:text-[#111827] transition-colors">Impacto</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono font-bold text-[#111827] mb-3 text-xs uppercase tracking-widest">Contacto</h4>
              <ul className="space-y-2 list-none m-0 p-0">
                <li>
                  <a
                    href={getWhatsAppUrl("Hola NeuroLabs, quiero información sobre sus soluciones")}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="cta:whatsapp"
                    className="text-[#4B5563] hover:text-[#111827] transition-colors"
                  >
                    WhatsApp Comercial
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${BRAND.email}`}
                    className="text-[#4B5563] hover:text-[#111827] transition-colors"
                  >
                    {BRAND.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-[#E6E3DC] flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[#4B5563] text-center font-medium notranslate" translate="no">
            © 2026 {BRAND.legalName} — {BRAND.location}. Todos los derechos reservados.
          </p>
          <div className="flex gap-4 text-xs text-[#4B5563]">
            <a href="#mision" className="hover:text-[#111827] transition-colors">Propósito</a>
            <span aria-hidden="true">·</span>
            <a href="/portfolio" className="hover:text-[#111827] transition-colors">Casos de Uso</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
