import { ArrowUpRight, FileCheck2, GlobeLock, LockKeyhole, ShieldCheck } from "lucide-react";
import { getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    badge: "Normativa DIAN",
    title: "Firma Digital XML XAdES-BES",
    description:
      "Los comprobantes electrónicos se firman con tu propio certificado .p12 y calculan CUFE/CUDE oficiales bajo UBL 2.1 antes de enviarse por canales directos.",
  },
  {
    icon: LockKeyhole,
    badge: "Ley 594 · AGN",
    title: "Custodia Criptográfica SHA-256",
    description:
      "Cada expediente o soporte contable conserva trazabilidad por usuario, fecha y huella digital SHA-256 para prevenir modificaciones silenciosas.",
  },
  {
    icon: GlobeLock,
    badge: "Cloudflare + Neon",
    title: "Cifrado TLS 1.3 y Aislamiento Real",
    description:
      "Infraestructura en red Edge global con encabezados estrictos de seguridad, copias de respaldo automáticas y separación lógica por empresa cliente.",
  },
  {
    icon: FileCheck2,
    badge: "Respaldo Directo",
    title: "Código Propietario y Soporte Humano",
    description:
      "Sin terceros ni dependencias ocultas: cuentas con atención técnica directa en Colombia para auditorías, migraciones y continuidad operativa.",
  },
];

const COMPLIANCE_STANDARDS = [
  "DIAN Facturación y Nómina UBL 2.1",
  "Contabilidad NIIF y PUC Colombia",
  "Ley 594 de 2000 · TRD / AGN",
  "Ley 1581 Protección de Datos",
  "Cifrado HTTPS / TLS 1.3",
  "Integridad SHA-256",
];

export const SecurityTrust = () => {
  return (
    <section
      id="seguridad"
      aria-labelledby="seguridad-heading"
      className="py-20 md:py-24 bg-[#191816] text-[#FAF8F4] border-b border-[#2F2D29] px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-14">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#E09278] mb-3">
              Seguridad, Cumplimiento y Respaldo
            </p>
            <h2
              id="seguridad-heading"
              className="font-serif text-3xl sm:text-5xl font-medium text-[#FAF8F4] tracking-tight leading-[1.1]"
            >
              Tecnología construida para inspirar confianza en cada operación.
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base text-[#CFCAC0] leading-relaxed">
              Cuando manejas contabilidad, impuestos DIAN, nómina o archivo público, la seguridad no es un adorno: es la base de cada línea de código que operamos para nuestros clientes.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
          {TRUST_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="rounded-xl bg-[#22201D] border border-white/10 p-6 flex flex-col justify-between gap-5 hover:border-[#E09278]/50 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#2D2A25] border border-white/10 text-[#E09278]">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-mono font-medium px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[#CFCAC0]">
                      {pillar.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#FAF8F4] mb-2">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#BDB7AC] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="rounded-xl bg-[#22201D] border border-white/10 px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {COMPLIANCE_STANDARDS.map((item) => (
              <span
                key={item}
                className="text-xs font-mono px-2.5 py-1 rounded-md bg-[#191816] border border-white/10 text-[#EAE6DE]"
              >
                {item}
              </span>
            ))}
          </div>

          <a
            href={getWhatsAppUrl("Hola NeuroLabs, quiero conocer los detalles de seguridad e implementación para mi empresa.")}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackLandingEvent("cta_security_whatsapp", "seguridad", "whatsapp")}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#FAF8F4] hover:text-[#E09278] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Hablar con ingeniería</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};
