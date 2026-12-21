import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { Ecosystem } from "@/components/landing/Ecosystem";
import { ExecutiveTeam } from "@/components/landing/ExecutiveTeam";
import { InstitutionalAlliances } from "@/components/landing/InstitutionalAlliances";
import { Impact } from "@/components/landing/Impact";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";

const Landing = () => {
  return (
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />
      <main>
        {/* 1. Presentación ejecutiva */}
        <Hero />

        {/* 2. Líneas de negocio (detalle extendido en /soluciones) */}
        <Ecosystem />

        {/* 3. Equipo directivo joven */}
        <ExecutiveTeam />

        {/* 4. Visión país, inversión y alianzas institucionales */}
        <InstitutionalAlliances />

        {/* 5. Sectores y contacto */}
        <Impact />
      </main>
      <Footer />
      <AgentDemoWidget />
    </div>
  );
};

export default Landing;
