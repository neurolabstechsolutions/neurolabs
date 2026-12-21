export const MissionVision = () => {
  return (
    <section
      id="mision"
      className="py-20 md:py-24 bg-[#FAF8F4] px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]"
    >
      <div className="max-w-6xl mx-auto">
        {/* Editorial Manifesto Quote */}
        <div className="max-w-4xl mb-16">
          <p className="text-sm font-medium text-[#1F4E3D] mb-4">
            Nuestra filosofía
          </p>
          <blockquote className="font-serif text-2xl sm:text-4xl font-normal text-[#191816] leading-[1.25] tracking-[-0.015em] m-0">
            “La tecnología empresarial solo vale cuando simplifica el trabajo real de quienes facturan, atienden clientes y toman decisiones todos los días.”
          </blockquote>
        </div>

        {/* Clean Typographic Two-Column Misión & Visión */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 pt-10 border-t border-[#E3DED4]">
          <div>
            <h2 className="text-sm font-semibold text-[#191816] mb-3">
              Misión
            </h2>
            <p className="text-base text-[#57534B] leading-relaxed">
              Impulsar la operación de empresas y entidades colombianas mediante software contable, gestión documental e inteligencia artificial aplicada, con ingeniería propia nacida desde Sitionuevo, Magdalena, hacia todo el país.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#191816] mb-3">
              Visión
            </h2>
            <p className="text-base text-[#57534B] leading-relaxed">
              Consolidarnos como un laboratorio latinoamericano referente en automatización práctica y sistemas empresariales confiables, reconocidos por nuestro rigor técnico, cercanía y resultados tangibles.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
