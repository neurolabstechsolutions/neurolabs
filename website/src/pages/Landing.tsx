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
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />
      <Hero />
      <Ecosystem />
      <SoftwareCatalog />
      <AgentCatalog />
      <AgentMarketingBenefits />
      <MissionVision />
      <Impact />
      <Footer />
      <AgentDemoWidget />
    </div>
  );
};

export default Landing;
