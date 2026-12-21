export interface ExecutiveMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  image: string;
}

const EXECUTIVES: ExecutiveMember[] = [
  {
    id: "jesus-cantillo",
    name: "Jesús David Cantillo Parejo",
    role: "Representante Legal · CEO y CTO",
    bio: "Lidera la visión estratégica de la empresa y el desarrollo tecnológico de sus soluciones.",
    image: "/team/jesus-cantillo.jpg",
  },
  {
    id: "richard-acosta",
    name: "Richard Nixon Acosta Almarales",
    role: "Director Comercial · Head of Sales",
    bio: "Lidera la estrategia comercial, las alianzas y la relación con los clientes.",
    image: "/team/richard-acosta.jpg",
  },
  {
    id: "jafet-navarro",
    name: "Jafet Asaf Navarro Gómez",
    role: "Director de Marketing · CMO",
    bio: "Lidera la marca, la comunicación y el marketing digital de NeuroLabs.",
    image: "/team/jafet-navarro.jpg",
  },
];

export const ExecutiveTeam = () => {
  return (
    <section
      id="equipo"
      className="py-20 md:py-24 bg-[#FAF8F4] border-b border-[#E3DED4] px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-14">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
          {EXECUTIVES.map((person) => (
            <article key={person.id} className="group flex flex-col">
              <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-[#F2EFE8] border border-[#E3DED4] mb-5">
                <img
                  src={person.image}
                  alt={`${person.name} — ${person.role}`}
                  loading="lazy"
                  className="w-full h-full object-cover object-top scale-[1.03]"
                />
              </div>

              <h3 className="text-lg font-semibold text-[#191816] leading-snug">
                {person.name}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-[#1F4E3D] mt-1 mb-2.5">
                {person.role}
              </p>
              <p className="text-sm text-[#57534B] leading-relaxed">
                {person.bio}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
