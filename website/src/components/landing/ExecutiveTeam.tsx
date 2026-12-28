import { Mail } from "lucide-react";
import { BRAND, getMailtoUrl } from "@/lib/brand";

export interface ExecutiveMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  image: string;
  objectPosition: string;
  email: string;
  subject: string;
}

const EXECUTIVES: ExecutiveMember[] = [
  {
    id: "jesus-cantillo",
    name: "Jesús David Cantillo Parejo",
    role: "Representante Legal · CEO y CTO",
    bio: "Lidera la visión estratégica de la empresa y el desarrollo tecnológico de sus soluciones.",
    image: "/team/jesus-cantillo.jpg",
    objectPosition: "50% 20%",
    email: BRAND.emails.general,
    subject: "Contacto Dirección General / Tecnología — NeuroLabs Tech",
  },
  {
    id: "richard-acosta",
    name: "Richard Nixon Acosta Almarales",
    role: "Director Comercial · Head of Sales",
    bio: "Lidera la estrategia comercial, las alianzas y la relación con los clientes.",
    image: "/team/richard-acosta.jpg",
    objectPosition: "50% 18%",
    email: BRAND.emails.richard,
    subject: "Consulta Comercial — Richard Acosta · NeuroLabs Tech",
  },
  {
    id: "jafet-navarro",
    name: "Jafet Asaf Navarro Gómez",
    role: "Director de Marketing · CMO",
    bio: "Lidera la marca, la comunicación y el marketing digital de NeuroLabs.",
    image: "/team/jafet-navarro.jpg",
    objectPosition: "50% 15%",
    email: BRAND.emails.jafet,
    subject: "Contacto Marketing y Marca — Jafet Navarro · NeuroLabs Tech",
  },
];

export const ExecutiveTeam = () => {
  return (
    <section
      id="equipo"
      className="py-16 md:py-24 bg-[#FAF8F4] border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#1F4E3D] mb-3">
              Dirección Ejecutiva
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#191816] tracking-tight leading-[1.1]">
              Liderazgo técnico, comercial y estratégico.
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base text-[#57534B] leading-relaxed">
              Un equipo directivo que combina ingeniería de software, gestión comercial y posicionamiento digital para acompañar a cada cliente de principio a fin.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
          {EXECUTIVES.map((person) => (
            <article
              key={person.id}
              className="flex flex-col items-start pt-7 border-t border-[#DCD6CA]"
            >
              <div className="w-24 h-24 sm:w-28 sm:h-28 aspect-square rounded-full overflow-hidden bg-[#EFECE4] border border-[#D4CEC1] shadow-xs mb-5 shrink-0">
                <img
                  src={person.image}
                  alt={`${person.name} — ${person.role}`}
                  width={112}
                  height={112}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: person.objectPosition }}
                  className="w-full h-full object-cover"
                />
              </div>

              <h3 className="text-base sm:text-lg font-semibold text-[#191816] leading-snug">
                {person.name}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-[#1F4E3D] mt-1 mb-2.5">
                {person.role}
              </p>
              <p className="text-sm text-[#57534B] leading-relaxed mb-3.5">
                {person.bio}
              </p>

              <a
                href={getMailtoUrl(person.email, person.subject)}
                className="mt-auto inline-flex items-center gap-1.5 text-xs font-mono text-[#57534B] hover:text-[#1F4E3D] transition-colors"
              >
                <Mail aria-hidden="true" className="w-3.5 h-3.5 text-[#1F4E3D] shrink-0" />
                <span>{person.email}</span>
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
