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
        <section className="pt-16 pb-12 md:pt-24 md:pb-14 px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <p className="text-sm font-medium text-[#1F4E3D] mb-4">
                Soluciones · {BRAND.legalName}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.25rem] font-medium text-[#191816] tracking-[-0.02em] leading-[1.08]">
                Software empresarial y automatización diseñados para producir.
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm sm:text-base text-[#57534B] leading-relaxed">
                Explora en detalle nuestro ERP con facturación DIAN, gestión documental Ley 594, comercio digital y agentes de inteligencia artificial.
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
