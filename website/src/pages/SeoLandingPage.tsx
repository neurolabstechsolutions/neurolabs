import { ArrowRight, ArrowUpRight, Check, Mail, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";
import { BRAND, getMailtoUrl, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";
import { SEO_LANDINGS } from "@/lib/seoLandings";

interface SeoLandingPageProps {
  slug: keyof typeof SEO_LANDINGS;
}

const SeoLandingPage = ({ slug }: SeoLandingPageProps) => {
  const data = SEO_LANDINGS[slug];

  return (
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />

      <main>
        <section className="pt-16 pb-14 md:pt-24 md:pb-20 px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
          <div className="max-w-5xl mx-auto">
            <p className="text-sm font-medium text-[#1F4E3D] mb-4">{data.eyebrow}</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#191816] tracking-[-0.02em] leading-[1.08] mb-6 max-w-4xl">
              {data.h1}
            </h1>
            <p className="text-base sm:text-lg text-[#57534B] leading-relaxed max-w-3xl mb-8">
              {data.lead}
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={getWhatsAppUrl(data.whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackLandingEvent("cta_seo_landing_whatsapp", "seo_landing", data.slug)}
                className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FAF8F4] bg-[#191816] rounded-lg hover:bg-[#32302C] transition-colors"
              >
                <span>{data.ctaText}</span>
                <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
              <a
                href={getMailtoUrl(BRAND.emails.sales, `Información sobre ${data.eyebrow} — ${BRAND.name}`)}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#191816] bg-[#F2EFE8] border border-[#D8D2C6] rounded-lg hover:border-[#191816] transition-colors"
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

            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                {data.featuresTitle}
              </h2>
              {data.features.map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-xl bg-[#FAF8F4] border border-[#E3DED4] p-5"
                >
                  <h3 className="text-base font-semibold text-[#191816] mb-1.5">{feat.title}</h3>
                  <p className="text-sm text-[#57534B] leading-relaxed">{feat.detail}</p>
                </div>
              ))}
            </div>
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
