import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { Ecosystem } from "@/components/landing/Ecosystem";
import { MissionVision } from "@/components/landing/MissionVision";
import { AgentCatalog } from "@/components/landing/AgentCatalog";
import { AgentMarketingBenefits } from "@/components/landing/AgentMarketingBenefits";
import { SoftwareCatalog } from "@/components/landing/SoftwareCatalog";
import { Impact } from "@/components/landing/Impact";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";

const Landing = () => {
  return (
    <div className="min-h-screen bg-[#FAF9F6] selection:bg-[#111827] selection:text-white font-sans text-[#111827]">
      <Navbar />
      {/* 1. Hero — Editorial AI Studio con Showcase Interactivo */}
      <Hero />

      {/* 2. Ecosistema — 4 pilares (IA, ERP DIAN, SGD, E-Commerce) */}
      <Ecosystem />

      {/* 3. Misión & Visión — Centro de Investigación en IA */}
      <MissionVision />

      {/* 4. Catálogo de Agentes de IA — Reto, Solución y ROI */}
      <AgentCatalog />

      {/* 5. Banda Oscura Studio — Impacto Operativo y Metodología */}
      <AgentMarketingBenefits />

      {/* 6. Software Empresarial — ERP DIAN, SGD Ley 594 y E-Commerce */}
      <SoftwareCatalog />

      {/* 7. Alcance & CTA Final */}
      <Impact />

      <Footer />

      {/* Floating AI Chat Widget */}
      <AgentDemoWidget />
    </div>
  );
};

export default Landing;
