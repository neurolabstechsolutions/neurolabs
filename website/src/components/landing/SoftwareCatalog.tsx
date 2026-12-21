import { ArrowRight, Check } from "lucide-react";
import { getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

const ERP_FEATURES = [
  "Facturación electrónica DIAN UBL 2.1 con firma XAdES-BES y CUFE",
  "Contabilidad automática por partida doble bajo PUC Colombia y NIIF",
  "Notas crédito/débito, eventos RADIAN, Documento Soporte y Nómina",
  "Tesorería, caja menor, conciliación bancaria y reportes PDF ejecutivos",
];

const SECONDARY_PLATFORMS = [
  {
    id: "gestion-documental",
    category: "Sector público y archivo central",
    title: "Sistema de Gestión Documental (Ley 594 / AGN)",
    description:
      "Radicación consecutiva, series documentales TRD, control de acceso por dependencia y sellado criptográfico SHA-256 para alcaldías, secretarías y entidades.",
    highlights: ["Trazabilidad completa de expedientes", "Bitácora inmutable de auditoría", "Integración con flujos SIGEP / SECOP"],
    cta: "Solicitar propuesta institucional",
    event: "cta_software_documental",
  },
  {
    id: "ecommerce",
    category: "Comercio digital y web a medida",
    title: "E-Commerce y Portales Empresariales",
    description:
      "Tiendas en línea y plataformas rápidas sobre Cloudflare Edge conectadas a pasarelas colombianas, control de inventario y tablero de demanda comercial.",
    highlights: ["Pagos con PSE, Wompi, PayU y Bold", "Analítica de visitas y conversión propia", "Diseño adaptado a teléfono y escritorio"],
    cta: "Cotizar tienda o portal",
    event: "cta_software_ecommerce",
  },
];

export const SoftwareCatalog = () => {
  return (
    <section id="software" className="py-20 md:py-24 bg-[#FAF8F4] px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-14">
          <p className="text-sm font-medium text-[#1F4E3D] mb-3">
            Software Empresarial
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#191816] tracking-tight leading-[1.1] mb-4">
            Plataformas propias listas para producción.
          </h2>
          <p className="text-base text-[#57534B] leading-relaxed">
            Desarrollos sólidos para cumplir con la normativa colombiana y operar sin dependencias externas.
          </p>
        </div>

        {/* Flagship Horizontal Showcase: ERP & DIAN */}
        <div className="rounded-2xl bg-[#F2EFE8] border border-[#DFD9CE] p-7 sm:p-10 mb-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-[#1F4E3D] mb-2">
              Plataforma insignia · PYMEs y Contadores
            </p>
            <h3 className="font-serif text-2xl sm:text-4xl font-medium text-[#191816] leading-tight mb-4">
              NeuroLabs ERP Contable y Facturación DIAN
            </h3>
            <p className="text-sm sm:text-base text-[#4A4740] leading-relaxed mb-6">
              Unifica la operación comercial y contable en Windows y en la nube: emite documentos electrónicos oficiales, controla inventarios y genera estados financieros certificados sin hojas de cálculo paralelas.
            </p>
            <ul className="space-y-2.5 mb-7 list-none m-0 p-0">
              {ERP_FEATURES.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#191816]">
                  <Check aria-hidden="true" className="w-4 h-4 text-[#1F4E3D] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a
              id="cta-erp-dian"
              href={getWhatsAppUrl("Hola, quiero ver una demostración de NeuroLabs ERP y Facturación DIAN")}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              onClick={() => trackLandingEvent("cta_software_erp", "software_empresarial", "erp_dian")}
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-[#191816] text-[#FAF8F4] hover:bg-[#32302C] transition-colors"
            >
              <span>Solicitar demo del ERP</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </a>
          </div>

          {/* Calm Mock Accounting Summary */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#DFD9CE] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#EFECE5] pb-4">
              <div>
                <p className="text-xs text-[#57534B]">Comprobante electrónico</p>
                <p className="text-base font-bold text-[#191816]">FEV-1042 · Validado DIAN</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#ECFDF5] text-[#1F4E3D]">
                Aceptado
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-[#4A4740]">
                <span>130505 · Clientes nacionales</span>
                <span className="font-mono text-[#191816]">$2.380.000</span>
              </div>
              <div className="flex justify-between text-[#4A4740]">
                <span>413595 · Venta de servicios</span>
                <span className="font-mono text-[#191816]">$2.000.000</span>
              </div>
              <div className="flex justify-between text-[#4A4740]">
                <span>240805 · IVA generado 19%</span>
                <span className="font-mono text-[#191816]">$380.000</span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFECE5] flex items-center justify-between text-xs text-[#57534B]">
              <span>Partida doble balanceada</span>
              <span className="font-semibold text-[#1F4E3D]">Diferencia $0</span>
            </div>
          </div>
        </div>

        {/* Two Calm Editorial Columns (NO heavy boxed cards) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14">
          {SECONDARY_PLATFORMS.map((prod) => (
            <div key={prod.id} className="pt-8 border-t border-[#D8D2C6] flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#57534B] mb-2">{prod.category}</p>
                <h3 className="font-serif text-2xl font-medium text-[#191816] mb-3 leading-snug">
                  {prod.title}
                </h3>
                <p className="text-sm text-[#4A4740] leading-relaxed mb-5">
                  {prod.description}
                </p>
                <ul className="space-y-2 mb-6 list-none m-0 p-0">
                  {prod.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-[#191816]">
                      <Check aria-hidden="true" className="w-4 h-4 text-[#1F4E3D] flex-shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <a
                  id={`cta-${prod.id}`}
                  href={getWhatsAppUrl(`Hola, quiero información sobre ${prod.title} de NeuroLabs`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="cta:solicitar_demo"
                  onClick={() => trackLandingEvent(prod.event, "software_empresarial", prod.id)}
                  className="group inline-flex items-center gap-2 text-sm font-semibold text-[#191816] underline underline-offset-4 decoration-[#CEC7BA] hover:decoration-[#191816]"
                >
                  <span>{prod.cta}</span>
                  <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
