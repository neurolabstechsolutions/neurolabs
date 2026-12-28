import { useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { LANDING_FAQ_ITEMS } from "@/lib/seoLandings";

export const FaqSection = () => {
  useEffect(() => {
    const id = "neurolabs-faq-jsonld";
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: LANDING_FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    });

    return () => {
      document.getElementById(id)?.remove();
    };
  }, []);

  return (
    <section
      id="preguntas-frecuentes"
      aria-labelledby="faq-heading"
      className="py-20 md:py-24 bg-[#FAF8F4] border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-4xl mx-auto">
        <div className="mb-12">
          <p className="text-sm font-medium text-[#1F4E3D] mb-3">
            Preguntas frecuentes
          </p>
          <h2
            id="faq-heading"
            className="font-serif text-3xl sm:text-4xl font-medium text-[#191816] tracking-tight leading-[1.15] mb-3"
          >
            Respuestas claras antes de tomar una decisión.
          </h2>
          <p className="text-sm sm:text-base text-[#57534B] leading-relaxed">
            Todo lo que empresas, contadores y entidades nos consultan sobre facturación DIAN, seguridad de datos, gestión documental e inteligencia artificial en Colombia.
          </p>
        </div>

        <div className="nl-faq-list divide-y divide-[#DFD9CE] border-t border-b border-[#DFD9CE]">
          {LANDING_FAQ_ITEMS.map((item) => (
            <details key={item.question} className="nl-faq-item group">
              <summary className="nl-faq-summary py-5 flex items-center gap-3 text-left text-base font-semibold text-[#191816] hover:text-[#1F4E3D] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#191816]">
                <ChevronDown
                  aria-hidden="true"
                  className="nl-faq-chevron w-4 h-4 text-[#57534B] shrink-0"
                />
                <span>{item.question}</span>
              </summary>
              <div className="pb-5 pl-7 pr-2 text-sm sm:text-[15px] text-[#4A4740] leading-relaxed">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};
