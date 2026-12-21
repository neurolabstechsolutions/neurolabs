import { Navbar } from "@/components/landing/Navbar";
import { MissionVision } from "@/components/landing/MissionVision";
import { ExecutiveTeam } from "@/components/landing/ExecutiveTeam";
import { InstitutionalAlliances } from "@/components/landing/InstitutionalAlliances";
import { Impact } from "@/components/landing/Impact";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";
import { BRAND } from "@/lib/brand";

const AboutPage = () => {
  return (
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />

      <main>
        <section className="pt-16 pb-12 md:pt-24 md:pb-14 px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
          <div className="max-w-6xl mx-auto">
            <p className="text-sm font-medium text-[#1F4E3D] mb-4">
              Sobre Nosotros · {BRAND.legalName}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#191816] tracking-[-0.02em] leading-[1.08] max-w-3xl">
              Propósito institucional, dirección ejecutiva y visión de impacto regional.
            </h1>
          </div>
        </section>

        <MissionVision />
        <ExecutiveTeam />
        <InstitutionalAlliances />
        <Impact />
      </main>

      <Footer />
      <AgentDemoWidget />
    </div>
  );
};

export default AboutPage;
