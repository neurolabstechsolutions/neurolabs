import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";
import { BRAND, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

const ARTICULATION_LINES = [
  {
    code: "01",
    title: "Laboratorios Prácticos de Ingeniería Real",
    summary:
      "Espacios formativos donde aprendices y estudiantes trabajan sobre arquitectura real en producción: TypeScript, React, APIs en Cloudflare Workers, PostgreSQL y automatización contable/normativa.",
    target: "SENA · Programas de Software y Análisis de Datos",
  },
  {
    code: "02",
    title: "Escuelas de Inteligencia Artificial Aplicada",
    summary:
      "Talleres de adopción tecnológica para jóvenes y emprendedores del Magdalena enfocados en productividad empresarial, asistentes conversacionales, manejo responsable de datos y digitalización de pymes.",
    target: "MinTIC · Rutas de Talento Digital e Innovación",
  },
  {
    code: "03",
    title: "Semillero Juvenil y Ruta de Primer Empleo Tech",
    summary:
      "Acompañamiento cercano por parte de un equipo directivo joven del territorio para convertir el aprendizaje técnico en experiencia verificable, mentoría de código y proyectos regionales reales.",
    target: "Colegios Técnicos · Universidades · Jóvenes del Magdalena",
  },
  {
    code: "04",
    title: "Transformación Digital para Municipios y Escuelas",
    summary:
      "Pilotos académicos y de infraestructura sin barreras de licenciamiento por estudiante, acercando herramientas modernas a veredas, cabeceras municipales y centros de formación local.",
    target: "Gobernación del Magdalena · Alcaldías · Secretarías",
  },
];

const NEUROLABS_CONTRIBUTION = [
  "Mentoría técnica directa con desarrolladores y líderes jóvenes radicados en Sitionuevo, Magdalena.",
  "Acceso guiado a entornos prácticos de software empresarial, nube serverless y bases de datos.",
  "Metodología basada en problemas reales del comercio, el agro, la contabilidad y la gestión pública.",
  "Disposición para estructurar pilotos presenciales e híbridos junto a instructores y docentes locales.",
];

const ENTITIES_CONTRIBUTION = [
  "Articulación con centros de formación, Tecnoacademias, nodos digitales y aulas institucionales.",
  "Integración con programas de formación tecnológica, bilingüismo técnico y certificación de competencias.",
  "Convocatoria a jóvenes aprendices, egresados y emprendedores de municipios ribereños y del Magdalena.",
  "Canales de fomento (MinTIC, Fondo Emprender SENA, Gobernación) para escalar el alcance regional.",
];

const TARGET_ENTITIES = [
  "SENA · Regional Magdalena",
  "MinTIC · Talento Tech & Economía Digital",
  "Fondo Emprender",
  "Gobernación del Magdalena",
  "Secretarías de Educación y TIC",
  "Instituciones Educativas y Universidades",
];

const MagdalenaTalentPage = () => {
  const institutionalSubject = encodeURIComponent(
    "Propuesta de Articulación Educativa y Talento Joven (Magdalena) — NeuroLabs Tech Solutions"
  );
  const institutionalBody = encodeURIComponent(
    "Hola equipo de NeuroLabs Tech Solutions S.A.S.,\n\nNos interesa conversar sobre una alianza formativa o piloto de impulso al talento tecnológico joven en el departamento del Magdalena.\n\nEntidad / Institución:\nPersona de contacto:\nMunicipio:"
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="pt-16 pb-14 md:pt-24 md:pb-16 px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
          <div className="max-w-6xl mx-auto">
            <p className="text-sm font-medium text-[#1F4E3D] mb-4">
              Iniciativa Educativa y Regional · Sitionuevo, Magdalena
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.35rem] font-medium text-[#191816] tracking-[-0.025em] leading-[1.07] max-w-4xl mb-6">
              Talento joven rompiendo paradigmas tecnológicos desde el Magdalena.
            </h1>
            <p className="text-base sm:text-lg text-[#57534B] leading-relaxed max-w-3xl mb-8">
              En <strong className="font-semibold text-[#191816]">{BRAND.legalName}</strong> demostramos con software real en producción que la ingeniería de alto nivel no es exclusiva de las grandes capitales. Invitamos al <strong className="font-semibold text-[#191816]">SENA, MinTIC y entidades educativas</strong> a unir esfuerzos para impulsar la educación tecnológica de los jóvenes del departamento.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <a
                href={`mailto:${BRAND.email}?subject=${institutionalSubject}&body=${institutionalBody}`}
                data-track="cta:contacto_directo"
                onClick={() =>
                  trackLandingEvent("cta_talento_magdalena_email", "educacion", "propuesta_entidad")
                }
                className="group inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#191816] text-[#FAF8F4] text-sm font-semibold hover:bg-[#32302C] transition-colors"
              >
                <span>Proponer mesa de trabajo / convenio</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                />
              </a>
              <a
                href={getWhatsAppUrl(
                  "Hola NeuroLabs, represento una entidad o institución y quiero conversar sobre la iniciativa Talento Magdalena."
                )}
                target="_blank"
                rel="noopener noreferrer"
                data-track="cta:whatsapp"
                onClick={() =>
                  trackLandingEvent("cta_talento_magdalena_wa", "educacion", "whatsapp_entidad")
                }
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#CEC7BA] text-[#191816] text-sm font-semibold hover:border-[#191816] transition-colors"
              >
                <span>Contactar vía WhatsApp</span>
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* Manifiesto: Rompiendo paradigmas */}
        <section className="py-16 md:py-20 bg-white border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B55233] mb-2">
                  Por qué desde el territorio
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#191816] tracking-tight leading-[1.12]">
                  Cambiar la narrativa del Magdalena frente a la tecnología.
                </h2>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-8 pt-2 lg:pt-0">
                <div className="pt-4 border-t border-[#E3DED4]">
                  <h3 className="text-base font-semibold text-[#191816] mb-2">
                    El paradigma que queremos romper
                  </h3>
                  <p className="text-sm text-[#57534B] leading-relaxed">
                    Durante años se asumió que el talento joven de municipios del Magdalena debía migrar para acceder a proyectos reales de programación, nube e inteligencia artificial, dejando brechas productivas en la región.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E3DED4]">
                  <h3 className="text-base font-semibold text-[#191816] mb-2">
                    Hechos reales desde Sitionuevo
                  </h3>
                  <p className="text-sm text-[#57534B] leading-relaxed">
                    Hoy desarrollamos plataformas propias en producción —ERP contable y DIAN, analítica cloud, control patrimonial para sector público y web corporativa— y queremos abrir ese aprendizaje a más jóvenes del departamento.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Líneas de Impulso Educativo */}
        <section className="py-16 md:py-20 bg-[#FAF8F4] border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-medium text-[#1F4E3D] mb-2">
                Agenda Formativa Propuesta
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#191816] tracking-tight leading-[1.12]">
                Cuatro vías concretas para trabajar con SENA, MinTIC y academia.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
              {ARTICULATION_LINES.map((line) => (
                <article
                  key={line.code}
                  className="pt-6 border-t border-[#D6D0C4] flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="font-mono text-xs font-semibold text-[#1F4E3D]">
                        LÍNEA {line.code}
                      </span>
                      <span className="text-xs text-[#57534B]">{line.target}</span>
                    </div>
                    <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#191816] mb-2.5">
                      {line.title}
                    </h3>
                    <p className="text-sm text-[#57534B] leading-relaxed">
                      {line.summary}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Modelo de Co-Creación */}
        <section className="py-16 md:py-20 bg-white border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 mb-12">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1F4E3D] mb-2">
                  Nuestro aporte técnico
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-5">
                  Qué pone NeuroLabs sobre la mesa
                </h2>
                <ul className="space-y-3 list-none m-0 p-0">
                  {NEUROLABS_CONTRIBUTION.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-[#4A4740] leading-relaxed"
                    >
                      <Check
                        aria-hidden="true"
                        className="w-4 h-4 text-[#1F4E3D] flex-shrink-0 mt-0.5"
                        strokeWidth={2}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B55233] mb-2">
                  Articulación pública y educativa
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-5">
                  Cómo sumamos con SENA, MinTIC y región
                </h2>
                <ul className="space-y-3 list-none m-0 p-0">
                  {ENTITIES_CONTRIBUTION.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-[#4A4740] leading-relaxed"
                    >
                      <Check
                        aria-hidden="true"
                        className="w-4 h-4 text-[#B55233] flex-shrink-0 mt-0.5"
                        strokeWidth={2}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl bg-[#FAF8F4] border border-[#E3DED4] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#57534B]">
                  Entidades e instancias convocadas en esta ruta
                </p>
                <div className="flex flex-wrap gap-2">
                  {TARGET_ENTITIES.map((entity) => (
                    <span
                      key={entity}
                      className="text-xs font-medium px-3 py-1.5 rounded-md bg-white border border-[#E3DED4] text-[#191816]"
                    >
                      {entity}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
                <a
                  href="/portfolio"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#CEC7BA] text-[#191816] text-sm font-semibold hover:border-[#191816] transition-colors whitespace-nowrap"
                >
                  <span>Ver sistemas desarrollados</span>
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </a>
                <a
                  href={`mailto:${BRAND.email}?subject=${institutionalSubject}&body=${institutionalBody}`}
                  data-track="cta:contacto_directo"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1F4E3D] text-[#FAF8F4] text-sm font-semibold hover:bg-[#16382B] transition-colors whitespace-nowrap"
                >
                  <span>Escribir a Dirección</span>
                  <ArrowUpRight aria-hidden="true" className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <AgentDemoWidget />
    </div>
  );
};

export default MagdalenaTalentPage;
