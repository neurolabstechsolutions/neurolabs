import { Navbar } from "@/components/landing/Navbar";
import { SoftwareCatalog } from "@/components/landing/SoftwareCatalog";
import { AgentCatalog } from "@/components/landing/AgentCatalog";
import { AgentMarketingBenefits } from "@/components/landing/AgentMarketingBenefits";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";
import { BRAND } from "@/lib/brand";

const SolutionsPage = () => {
  return (
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />

      <main>
        <section className="nl-drafting-grid pt-16 pb-12 md:pt-24 md:pb-14 px-4 sm:px-6 lg:px-8 border-b border-[#DCD6CA]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1F4E3D] mb-4">
                <span className="w-4 h-[2px] bg-[#C25E3E]" aria-hidden="true" />
                <span>01 / SOLUCIONES · {BRAND.legalName}</span>
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.25rem] font-medium text-[#191816] tracking-[-0.02em] leading-[1.08]">
                Software empresarial y automatización diseñados para producir.
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm sm:text-base text-[#57534B] leading-relaxed">
                Explora en detalle nuestro Software Financiero y ERP DIAN, Control Patrimonial e Inventario SICP, gestión documental Ley 594, comercio digital y agentes de inteligencia artificial.
              </p>
            </div>
          </div>
        </section>

        <SoftwareCatalog />
        <AgentCatalog />
        <AgentMarketingBenefits />
      </main>

      <Footer />
      <AgentDemoWidget />
    </div>
  );
};

export default SolutionsPage;
