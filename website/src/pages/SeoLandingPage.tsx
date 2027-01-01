import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";
import { BRAND, getMailtoUrl, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";
import { SEO_LANDINGS } from "@/lib/seoLandings";
import { getCapturedUtms } from "@/lib/webTelemetry";

interface SeoLandingPageProps {
  slug: keyof typeof SEO_LANDINGS;
}

const SeoLandingPage = ({ slug }: SeoLandingPageProps) => {
  const data = SEO_LANDINGS[slug];
  const [nombre, setNombre] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [sendError, setSendError] = useState("");

  const serviceBySlug: Record<string, string> = {
    "/erp-dian": "ERP_DIAN",
    "/agentes-ia": "AGENTE_IA",
    "/gestion-documental-ley-594": "SGDEA_ALCALDIAS",
    "/control-patrimonial-cultura": "SICP_PATRIMONIO",
    "/neurodoc-tools": "GESTION_DOCUMENTAL",
    "/desarrollo-web-ecommerce": "ECOMMERCE",
    "/marketing-digital": "MARKETING_DIGITAL",
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError("");
    setSending(true);
    try {
      const utms = getCapturedUtms();
      const res = await fetch("https://api.neurolabsolutions.org/public/marketing-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          empresa,
          telefono,
          correo,
          ciudad,
          mensaje,
          servicio: serviceBySlug[data.slug] || "CONSULTORIA_GENERAL",
          rutaOrigen: data.slug,
          siteId: "neurolabs-web",
          ...utms,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "No se pudo enviar tu solicitud.");
      setSentOk(true);
      trackLandingEvent("lead_form_submitted", "marketing_lead", data.slug);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Error enviando solicitud.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />

      <main>
        <section className="nl-drafting-grid pt-16 pb-14 md:pt-24 md:pb-20 px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
          <div className="max-w-5xl mx-auto">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#1F4E3D] mb-4">
              {data.eyebrow}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#191816] tracking-[-0.02em] leading-[1.08] mb-6 max-w-4xl">
              {data.h1}
            </h1>
            <p className="text-base sm:text-lg text-[#57534B] leading-relaxed max-w-3xl mb-8">
              {data.lead}
            </p>
            <div className="flex flex-wrap gap-3">
              {data.slug === "/erp-dian" && (
                <a
                  href={BRAND.urls.contabilidad}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackLandingEvent("cta_seo_erp_live", "seo_landing", "contabilidad_web")}
                  className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] bg-[#1F4E3D] rounded-[2px] hover:bg-[#16382B] transition-colors"
                >
                  <span>Abrir Software Financiero Web</span>
                  <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </a>
              )}
              {data.slug === "/control-patrimonial-cultura" && (
                <a
                  href={BRAND.urls.cultura}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackLandingEvent("cta_seo_cultura_live", "seo_landing", "cultura_web")}
                  className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] bg-[#1F4E3D] rounded-[2px] hover:bg-[#16382B] transition-colors"
                >
                  <span>Abrir SICP Cultura Inventario</span>
                  <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </a>
              )}
              {data.slug === "/neurodoc-tools" && (
                <a
                  href={BRAND.urls.tools}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackLandingEvent("cta_seo_tools_live", "seo_landing", "tools_web")}
                  className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] bg-[#1F4E3D] rounded-[2px] hover:bg-[#16382B] transition-colors"
                >
                  <span>Abrir NeuroDoc Tools Gratis</span>
                  <ArrowUpRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </a>
              )}
              <a
                href={getWhatsAppUrl(data.whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackLandingEvent("cta_seo_landing_whatsapp", "seo_landing", data.slug)}
                className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] bg-[#191816] rounded-[2px] hover:bg-[#32302C] transition-colors"
              >
                <span>{data.ctaText}</span>
                <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
              <a
                href={getMailtoUrl(BRAND.emails.sales, `Información sobre ${data.eyebrow} — ${BRAND.name}`)}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#191816] bg-[#F2EFE8] border border-[#D6D0C4] rounded-[2px] hover:border-[#191816] transition-colors"
              >
                <Mail aria-hidden="true" className="w-4 h-4 text-[#B55233]" />
                <span>Escribir a ventas</span>
              </a>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20 bg-white border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-6">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-5">
                {data.audienceTitle}
              </h2>
              <ul className="space-y-3 list-none m-0 p-0">
                {data.audience.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm sm:text-[15px] text-[#3F3C36] leading-relaxed">
                    <Check aria-hidden="true" className="w-4 h-4 text-[#1F4E3D] shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-5">
                {data.featuresTitle}
              </h2>
              <div className="grid grid-cols-1 gap-px bg-[#D6D0C4] border border-[#D6D0C4]">
                {data.features.map((feat, idx) => (
                  <div
                    key={feat.title}
                    className="bg-[#FAF8F4] p-5"
                  >
                    <p className="font-mono text-[11px] text-[#1F4E3D] mb-1">
                      CAPACIDAD {String(idx + 1).padStart(2, "0")}
                    </p>
                    <h3 className="text-base font-semibold text-[#191816] mb-1.5">{feat.title}</h3>
                    <p className="text-sm text-[#57534B] leading-relaxed">{feat.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20 bg-[#FAF8F4] border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto rounded-[2px] bg-white border border-[#D6D0C4] p-6 sm:p-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#1F4E3D] mb-2">
              Atención directa · NeuroLabs Tech Solutions
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-2">
              Solicita tu propuesta o demostración personalizada
            </h2>
            <p className="text-sm text-[#57534B] mb-6">
              Déjanos tus datos y nuestro equipo de Marketing y Consultoría te contactará con una solución adaptada a tu empresa.
            </p>

            {sentOk ? (
              <div className="rounded-[2px] bg-[#ECFDF5] border border-[#1F4E3D]/30 p-5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#1F4E3D] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#191816]">¡Solicitud recibida correctamente!</p>
                  <p className="text-xs text-[#3F3C36] mt-1">
                    Tu requerimiento ya está en el Centro de Marketing de NeuroLabs. Pronto nos comunicaremos contigo.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLeadSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {sendError && (
                  <div className="sm:col-span-2 rounded-[2px] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#B91C1C]">
                    {sendError}
                  </div>
                )}
                <div>
                  <label htmlFor="lead-nombre" className="block text-xs font-semibold text-[#3F3C36] mb-1">Nombre completo *</label>
                  <input
                    id="lead-nombre"
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. María Fernanda López"
                    className="w-full px-3.5 py-2.5 text-sm rounded-[2px] border border-[#D6D0C4] bg-[#FAF8F4] focus:outline-none focus:border-[#191816]"
                  />
                </div>
                <div>
                  <label htmlFor="lead-empresa" className="block text-xs font-semibold text-[#3F3C36] mb-1">Empresa o entidad</label>
                  <input
                    id="lead-empresa"
                    type="text"
                    value={empresa}
                    onChange={(e) => setEmpresa(e.target.value)}
                    placeholder="Ej. Comercializadora del Caribe"
                    className="w-full px-3.5 py-2.5 text-sm rounded-[2px] border border-[#D6D0C4] bg-[#FAF8F4] focus:outline-none focus:border-[#191816]"
                  />
                </div>
                <div>
                  <label htmlFor="lead-telefono" className="block text-xs font-semibold text-[#3F3C36] mb-1">WhatsApp / Celular *</label>
                  <input
                    id="lead-telefono"
                    type="tel"
                    required
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="300 000 0000"
                    className="w-full px-3.5 py-2.5 text-sm rounded-[2px] border border-[#D6D0C4] bg-[#FAF8F4] focus:outline-none focus:border-[#191816]"
                  />
                </div>
                <div>
                  <label htmlFor="lead-correo" className="block text-xs font-semibold text-[#3F3C36] mb-1">Correo electrónico</label>
                  <input
                    id="lead-correo"
                    type="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    placeholder="contacto@empresa.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-[2px] border border-[#D6D0C4] bg-[#FAF8F4] focus:outline-none focus:border-[#191816]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="lead-ciudad" className="block text-xs font-semibold text-[#3F3C36] mb-1">Ciudad / Municipio</label>
                  <input
                    id="lead-ciudad"
                    type="text"
                    value={ciudad}
                    onChange={(e) => setCiudad(e.target.value)}
                    placeholder="Barranquilla, Santa Marta, Cartagena, Bogotá..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-[2px] border border-[#D6D0C4] bg-[#FAF8F4] focus:outline-none focus:border-[#191816]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="lead-mensaje" className="block text-xs font-semibold text-[#3F3C36] mb-1">¿Qué necesitas implementar?</label>
                  <textarea
                    id="lead-mensaje"
                    rows={3}
                    value={mensaje}
                    onChange={(e) => setMensaje(e.target.value)}
                    placeholder="Cuéntanos brevemente tu objetivo o servicio de interés..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-[2px] border border-[#D6D0C4] bg-[#FAF8F4] focus:outline-none focus:border-[#191816]"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-[2px] text-sm font-semibold bg-[#1F4E3D] text-white hover:bg-[#163A2D] disabled:opacity-60 transition-colors"
                  >
                    <span>{sending ? "Enviando solicitud..." : "Enviar solicitud ahora"}</span>
                    <ArrowRight aria-hidden="true" className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        <section className="py-14 bg-[#F2EFE8] px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-3 max-w-2xl">
              <ShieldCheck aria-hidden="true" className="w-5 h-5 text-[#1F4E3D] shrink-0 mt-0.5" />
              <p className="text-sm text-[#3F3C36] leading-relaxed">
                <strong className="font-semibold text-[#191816]">Seguridad garantizada: </strong>
                {data.securityNote}
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm font-medium">
              {data.relatedLinks.map((lnk) => (
                <a
                  key={lnk.href}
                  href={lnk.href}
                  className="inline-flex items-center gap-1 text-[#191816] hover:text-[#1F4E3D] underline underline-offset-4 decoration-[#CEC7BA]"
                >
                  <span>{lnk.label}</span>
                  <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <AgentDemoWidget />
    </div>
  );
};

export default SeoLandingPage;
