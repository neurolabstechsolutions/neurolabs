import { Archive, ArrowRight, CheckCircle2, CreditCard, FolderOpen, Receipt, Shield, ShoppingCart } from "lucide-react";
import { getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

export interface SoftwareProduct {
  id: string;
  icon: React.ElementType;
  category: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  integrations: string[];
  integrationLabel: string;
  targetBadge: string;
  cta: string;
  ctaEventName: string;
  accentBar: string;
}

const SOFTWARE_PRODUCTS: SoftwareProduct[] = [
  {
    id: "erp-dian",
    icon: Receipt,
    category: "PYMEs & Contadores",
    badge: "Edición v3.4",
    title: "NeuroLabs ERP & Facturación DIAN",
    subtitle: "Partida Doble · UBL 2.1 · Nómina · NIIF",
    description:
      "Sistema contable de escritorio y nube con emisión electrónica oficial DIAN, asientos automáticos PUC Colombia, tesorería, exógena y reportes ejecutivos PDF.",
    features: [
      "Facturación Electrónica DIAN (CUFE, QR y firma XAdES-BES)",
      "Contabilidad por partida doble automática y Balance NIIF",
      "Notas crédito/débito, RADIAN, Documento Soporte y Nómina",
      "Caja menor, conciliación bancaria y simulador de inversión",
      "Respaldo multi-empresa en la nube y app Windows instalable",
    ],
    integrations: ["DIAN WCF", "UBL 2.1", "Exógena", "PUC Colombia", "PDF Ejecutivo"],
    integrationLabel: "Estándares & Normativa",
    targetBadge: "PYMEs · Contadores Multi-Empresa · Distribuidoras",
    cta: "Solicitar Demo ERP",
    ctaEventName: "cta_software_erp",
    accentBar: "bg-[#0F5132]",
  },
  {
    id: "gestion-documental",
    icon: Archive,
    category: "Sector Público",
    badge: "Ley 594 / AGN",
    title: "Sistema de Gestión Documental",
    subtitle: "Radicación · TRD · Custodia SHA-256",
    description:
      "Plataforma institucional para radicación, trazabilidad y archivo digital de expedientes con cumplimiento estricto de normativa colombiana.",
    features: [
      "Radicación única y series documentales TRD configurables",
      "Flujos de aprobación y control de acceso por dependencia",
      "Custodia criptográfica SHA-256 y bitácora inmutable",
      "Búsqueda instantánea sobre metadatos y expedientes",
      "Cumplimiento Ley 594 de 2000 y lineamientos AGN",
    ],
    integrations: ["SIGEP", "SECOP", "SGR", "SUIT", "AGN"],
    integrationLabel: "Ecosistema Público",
    targetBadge: "Alcaldías · Secretarías · Entidades Descentralizadas",
    cta: "Solicitar Propuesta",
    ctaEventName: "cta_software_documental",
    accentBar: "bg-[#1D4ED8]",
  },
  {
    id: "ecommerce",
    icon: ShoppingCart,
    category: "Comercio Digital",
    badge: "Cloudflare Edge",
    title: "E-Commerce & Portales a Medida",
    subtitle: "Tienda Online · Pagos · Inventario · Analytics",
    description:
      "Comercio electrónico de alta velocidad integrado a pasarelas colombianas, control de inventario y analítica de demanda en tiempo real.",
    features: [
      "Catálogo responsive optimizado para buscadores y móvil",
      "Checkout ágil con inventario sincronizado en tiempo real",
      "Integración con pasarelas locales y enlaces de pago",
      "Panel administrativo de pedidos, clientes y métricas",
      "Infraestructura Edge veloz y código 100% propietario",
    ],
    integrations: ["PSE", "Wompi", "PayU", "Bold", "Mercado Pago"],
    integrationLabel: "Pasarelas de Pago",
    targetBadge: "Comercios · Retail · Emprendimientos Escalables",
    cta: "Cotizar Plataforma",
    ctaEventName: "cta_software_ecommerce",
    accentBar: "bg-[#111827]",
  },
];

export const SoftwareCatalog = () => {
  return (
    <section id="software" className="py-20 md:py-24 bg-[#FAF9F6] px-4 sm:px-6 lg:px-8 border-b border-[#E6E3DC]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 mb-4 px-3 py-1 rounded-full bg-white border border-[#D8D4CA]">
            <FolderOpen aria-hidden="true" className="w-3.5 h-3.5 text-[#0F5132]" strokeWidth={2} />
            <span className="text-[11px] font-mono font-bold tracking-[0.16em] text-[#111827] uppercase">
              Software Empresarial Propietario
            </span>
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold text-[#111827] tracking-tight leading-tight mb-4">
            Plataformas listas para{" "}
            <span className="text-[#4B5563] font-medium">facturar, controlar y escalar.</span>
          </h2>
          <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed">
            Soluciones construidas sobre código propietario, sin ataduras externas y adaptadas a la operación real en Colombia.
          </p>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {SOFTWARE_PRODUCTS.map((product) => {
            const ProductIcon = product.icon;
            const waUrl = getWhatsAppUrl(`Hola, me interesa conocer más sobre ${product.title} de NeuroLabs`);
            return (
              <article
                key={product.id}
                className="editorial-card-hover flex flex-col bg-white rounded-2xl border border-[#D8D4CA] hover:border-[#111827] shadow-xs overflow-hidden"
              >
                <div className={`h-1.5 w-full ${product.accentBar}`} />

                <div className="p-7 flex flex-col gap-5 flex-grow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] flex items-center justify-center">
                      <ProductIcon aria-hidden="true" className="w-6 h-6 text-[#111827]" strokeWidth={1.75} />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#111827] text-white">
                        {product.badge}
                      </span>
                      <span className="text-[10px] font-mono font-semibold text-[#4B5563] uppercase tracking-wider text-right">
                        {product.category}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-[#111827] mb-1 leading-tight">
                      {product.title}
                    </h3>
                    <p className="text-[11px] font-mono font-semibold text-[#0F5132] tracking-wider uppercase mb-2.5">
                      {product.subtitle}
                    </p>
                    <p className="text-sm text-[#4B5563] leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <ul className="space-y-2 list-none m-0 p-0">
                    {product.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2 aria-hidden="true" className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#0F5132]" strokeWidth={2} />
                        <span className="text-xs sm:text-sm text-[#374151] leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <div>
                    <div className="flex items-center gap-1.5 mb-2.5">
                      {product.id === "ecommerce" ? (
                        <CreditCard aria-hidden="true" className="w-3.5 h-3.5 text-[#4B5563]" />
                      ) : (
                        <Shield aria-hidden="true" className="w-3.5 h-3.5 text-[#4B5563]" />
                      )}
                      <span className="text-[10px] font-mono font-bold text-[#4B5563] uppercase tracking-wider">
                        {product.integrationLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {product.integrations.map((intg, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-mono font-semibold px-2.5 py-1 rounded-md bg-[#FAF9F6] text-[#111827] border border-[#D8D4CA]"
                        >
                          {intg}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto p-3.5 bg-[#F3F1EC] rounded-xl border border-[#E6E3DC]">
                    <p className="text-[10px] font-mono font-bold text-[#4B5563] uppercase tracking-wider mb-0.5">
                      Ideal para
                    </p>
                    <p className="text-xs font-semibold text-[#111827]">{product.targetBadge}</p>
                  </div>
                </div>

                <div className="px-7 pb-7">
                  <a
                    id={`cta-${product.id}`}
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="cta:solicitar_demo"
                    onClick={() => trackLandingEvent(product.ctaEventName, "software_empresarial", product.id)}
                    className="group/btn w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold bg-[#111827] text-white hover:bg-[#0F5132] transition-colors"
                  >
                    {product.cta}
                    <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Note */}
        <div className="mt-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 px-6 sm:px-8 py-5 rounded-2xl border border-[#D8D4CA] bg-white">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-[#0F5132] flex-shrink-0" />
            <p className="text-sm text-[#374151] font-medium">
              Todos nuestros sistemas incluyen acompañamiento técnico, capacitación al equipo y propiedad tecnológica para tu empresa.
            </p>
          </div>
          <a
            id="cta-software-general"
            href={getWhatsAppUrl("Hola, quiero una propuesta de software personalizado")}
            target="_blank"
            rel="noopener noreferrer"
            data-track="cta:solicitar_demo"
            onClick={() => trackLandingEvent("cta_software_personalizado", "software_empresarial", "footer_banner")}
            className="group flex-shrink-0 inline-flex items-center gap-2 text-sm font-bold text-[#111827] underline underline-offset-4 hover:text-[#0F5132] transition-colors"
          >
            Cotizar desarrollo a medida
            <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>
      </div>
    </section>
  );
};
