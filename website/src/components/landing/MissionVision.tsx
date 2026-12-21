export const MissionVision = () => {
  return (
    <section
      id="mision"
      className="py-20 md:py-24 bg-[#F2EFE8] px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]"
    >
      <div className="max-w-6xl mx-auto">
        {/* Editorial Manifesto Quote */}
        <div className="max-w-4xl mb-16">
          <p className="text-sm font-medium text-[#1F4E3D] mb-4">
            Nuestra filosofía
          </p>
          <blockquote className="font-serif text-2xl sm:text-4xl font-normal text-[#191816] leading-[1.25] tracking-[-0.015em] m-0">
            “Demostrar desde Sitionuevo y el Caribe colombiano que el talento joven del país puede construir inteligencia artificial y software empresarial de estándar nacional e internacional.”
          </blockquote>
        </div>

        {/* Clean Typographic Two-Column Misión & Visión */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 pt-10 border-t border-[#D8D2C6]">
          <div>
            <h2 className="text-sm font-semibold text-[#191816] mb-3">
              Misión
            </h2>
            <p className="text-base text-[#4A4740] leading-relaxed">
              Cerrar la brecha tecnológica de pymes, firmas contables y entidades públicas mediante software propio, facturación electrónica, gestión documental e inteligencia artificial aplicada con ingeniería joven nacida en Sitionuevo, Magdalena.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#191816] mb-3">
              Visión
            </h2>
            <p className="text-base text-[#4A4740] leading-relaxed">
              Consolidarnos como un referente latinoamericano en automatización práctica y tecnología empresarial soberana, articulando talento joven regional, inversión estratégica y alianzas institucionales que escalen nuestro impacto desde Colombia hacia la región.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
