import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  GraduationCap,
  Target,
  Eye,
  Compass,
  Award,
  BookOpen,
  Layers,
  Sparkles,
  Calendar,
  MapPin,
  Monitor,
  Phone,
  Mail,
  IdCard,
  Camera,
  FileText,
  ScrollText,
  CheckCircle2,
  ArrowRight,
  LogIn,
  Cross,
  Menu,
} from "lucide-react";
import iblLogo from "@/assets/ibl-logo.jpeg";
import heroBg from "@/assets/hero-bible.jpg";
import { Button } from "@/components/ui/button";
import grad1 from "../imagenes/WhatsApp Image 2026-06-12 at 5.51.56 PM.jpeg";
import grad2 from "../imagenes/WhatsApp Image 2026-06-12 at 5.51.57 PM.jpeg";
import grad3 from "../imagenes/WhatsApp Image 2026-06-12 at 5.51.57 PM (1).jpeg";
import grad4 from "../imagenes/WhatsApp Image 2026-06-12 at 5.51.57 PM (2).jpeg";
import grad5 from "../imagenes/WhatsApp Image 2026-06-12 at 5.51.57 PM (3).jpeg";
import grad6 from "../imagenes/WhatsApp Image 2026-06-12 at 5.51.57 PM (4).jpeg";
import grad7 from "../imagenes/WhatsApp Image 2026-06-12 at 5.51.57 PM (5).jpeg";
import grad8 from "../imagenes/WhatsApp Image 2026-06-12 at 5.51.58 PM.jpeg";
import grad9 from "../imagenes/WhatsApp Image 2026-06-12 at 6.53.40 PM.jpeg";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <Hero />
      <About />
      <Graduate />
      <GraduationGallery />
      <Programs />
      <Schedules />
      <Requirements />
      <CTA />
      <Footer />
    </div>
  );
}

/* ---------- Header ---------- */
function Header() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden -ml-2 text-primary">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Menú</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] sm:w-[360px] p-6 flex flex-col justify-between">
              <SheetTitle className="sr-only">Menú de Navegación</SheetTitle>
              <SheetDescription className="sr-only">Enlaces para navegar por el sitio IBL</SheetDescription>
              <div>
                <div className="flex items-center gap-3 pb-6 border-b border-border/60">
                  <img src={iblLogo} alt="Escudo IBL" width={40} height={40} className="h-10 w-10 object-contain" />
                  <div className="leading-tight">
                    <p className="text-sm font-bold text-primary">Instituto Bíblico</p>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Latinoamericano</p>
                  </div>
                </div>
                <nav className="flex flex-col gap-1 mt-6">
                  <a href="#nosotros" onClick={() => setIsOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors">
                    Nosotros
                  </a>
                  <a href="#programas" onClick={() => setIsOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors">
                    Programas
                  </a>
                  <a href="#modalidades" onClick={() => setIsOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors">
                    Modalidades
                  </a>
                  <a href="#requisitos" onClick={() => setIsOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors">
                    Requisitos
                  </a>
                  <a href="#contacto" onClick={() => setIsOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors">
                    Contacto
                  </a>
                </nav>
                <div className="mt-6 pt-6 border-t border-border/60 flex flex-col gap-2.5">
                  <p className="text-xs uppercase font-semibold text-muted-foreground px-3 tracking-wider">Portales de acceso</p>
                  <Button asChild variant="outline" onClick={() => setIsOpen(false)} className="justify-start w-full border-primary/20 hover:bg-primary/10">
                    <Link to="/login"><LogIn className="mr-2 h-4 w-4 text-primary" /> Portal Estudiantes</Link>
                  </Button>
                  <Button asChild variant="outline" onClick={() => setIsOpen(false)} className="justify-start w-full border-primary/20 hover:bg-primary/10 text-xs">
                    <Link to="/tutor/login"><LogIn className="mr-2 h-4 w-4 text-blue-600" /> Portal Tutores / Docentes</Link>
                  </Button>
                  <Button asChild variant="ghost" onClick={() => setIsOpen(false)} className="justify-start w-full text-xs text-muted-foreground">
                    <Link to="/admin/login">Acceso Administrativo</Link>
                  </Button>
                </div>
              </div>
              <div className="pt-4 border-t border-border/60">
                <Button asChild className="w-full bg-gold-gradient text-gold-foreground shadow-gold hover:opacity-95" onClick={() => setIsOpen(false)}>
                  <a href="#inscribete">¡Inscríbete ya!</a>
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <a href="#top" className="flex items-center gap-3">
            <img src={iblLogo} alt="Escudo IBL" width={40} height={40} className="h-9 w-9 sm:h-10 sm:w-10 object-contain" />
            <div className="leading-tight hidden sm:block">
              <p className="text-sm font-semibold text-primary">Instituto Bíblico</p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Latinoamericano</p>
            </div>
          </a>
        </div>

        <nav className="hidden items-center gap-6 xl:gap-8 text-sm font-medium text-muted-foreground lg:flex">
          <a href="#nosotros" className="hover:text-primary transition-colors">Nosotros</a>
          <a href="#programas" className="hover:text-primary transition-colors">Programas</a>
          <a href="#modalidades" className="hover:text-primary transition-colors">Modalidades</a>
          <a href="#requisitos" className="hover:text-primary transition-colors">Requisitos</a>
          <a href="#contacto" className="hover:text-primary transition-colors">Contacto</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden lg:inline-flex">
            <Link to="/login">
              <LogIn className="mr-1 h-4 w-4" /> Portal
            </Link>
          </Button>
          <Button asChild size="sm" className="bg-gold-gradient text-gold-foreground shadow-gold hover:opacity-95">
            <a href="#inscribete">Inscríbete</a>
          </Button>
        </div>
      </div>
    </header>
  );
}

/* ---------- Hero ---------- */
function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-hero-gradient text-primary-foreground">
      <div
        className="absolute inset-0 opacity-20 mix-blend-overlay"
        style={{ backgroundImage: `url(${heroBg})`, backgroundSize: "cover", backgroundPosition: "center" }}
        aria-hidden
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-primary-deep/70" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl gap-8 sm:gap-12 px-4 sm:px-6 py-12 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28 items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/5 px-3.5 py-1 text-xs font-medium uppercase tracking-[0.16em] sm:tracking-[0.18em] text-gold-soft backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 shrink-0" /> Concilio Internacional Latinoamericano
          </span>
          <h1 className="mt-5 sm:mt-6 font-display text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.08]">
            Instituto <span className="text-gold-gradient">Bíblico</span> Latinoamericano
          </h1>
          <p className="mt-4 sm:mt-6 max-w-xl text-base sm:text-lg md:text-xl text-white/85 leading-relaxed">
            Una enseñanza inspiradora al modelo de Jesús — formación teológica integral con
            fundamentos bíblicos, carácter cristiano y compromiso ministerial.
          </p>
          <div className="mt-8 sm:mt-10 flex flex-wrap items-center gap-3 sm:gap-4">
            <Button asChild size="lg" className="bg-gold-gradient text-gold-foreground shadow-gold hover:opacity-95 text-sm sm:text-base px-6 sm:px-8">
              <a href="#inscribete">
                ¡Inscríbete ya! <ArrowRight className="ml-1.5 h-4 w-4" />
              </a>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white text-sm sm:text-base px-6 sm:px-8">
              <a href="#programas">Ver programas</a>
            </Button>
          </div>
          <dl className="mt-8 sm:mt-12 grid max-w-md grid-cols-3 gap-3 sm:gap-6 border-t border-white/15 pt-6 sm:pt-8 text-white">
            <Stat value="48" label="Materias" />
            <Stat value="3" label="Niveles" />
            <Stat value="2" label="Sedes" />
          </dl>
        </div>
        <div className="relative mx-auto w-full max-w-[260px] sm:max-w-xs md:max-w-sm lg:max-w-md">
          <div className="absolute -inset-4 sm:-inset-6 rounded-full bg-gold/25 blur-3xl" aria-hidden />
          <div className="relative aspect-square overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] border-[6px] sm:border-[8px] border-white/10 bg-white p-6 sm:p-8 md:p-10 lg:p-12 shadow-2xl flex items-center justify-center">
            <img
              src={iblLogo}
              alt="Escudo Instituto Bíblico Latinoamericano"
              width={512}
              height={512}
              className="h-full w-full object-contain mix-blend-multiply"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dt className="font-display text-3xl font-bold text-white">{value}</dt>
      <dd className="mt-1 text-xs uppercase tracking-widest text-white/70">{label}</dd>
    </div>
  );
}

/* ---------- About ---------- */
function About() {
  const items = [
    {
      icon: Target,
      title: "Misión",
      text: "Institución educativa de carácter cristiano que forma integralmente al ser humano mediante una educación personalizada, académicamente orientada y fundamentada en la Palabra de Dios, los valores bíblicos y los principios éticos, en coherencia con los fines y objetivos de la ley de educación en Colombia.",
    },
    {
      icon: Eye,
      title: "Visión",
      text: "Con la ayuda de Dios para el año 2030 nos proyectamos como la institución formadora que impacta integralmente al menos el 90% de los miembros de la iglesia Concilio Internacional Latinoamericano, siendo referente en educación teológica a nivel local, regional e internacional, sustentados en los valores eternos y en los principios bíblicos.",
    },
    {
      icon: Compass,
      title: "Objetivo General",
      text: "Formar integralmente a los miembros de la Iglesia Concilio Internacional Latinoamericano, mediante una educación cristiana personalizada y de calidad, fundamentada en la Palabra de Dios y los principios bíblicos.",
    },
  ];
  return (
    <section id="nosotros" className="mx-auto max-w-7xl px-6 py-24">
      <SectionTitle eyebrow="Sobre nosotros" title="Quiénes somos" />
      <div className="mt-14 flex snap-x snap-mandatory scroll-smooth gap-6 overflow-x-auto pb-8 md:grid md:grid-cols-3 md:overflow-visible md:pb-0 [&::-webkit-scrollbar]:hidden">
        {items.map((it) => (
          <article
            key={it.title}
            className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/50 p-6 backdrop-blur-sm transition-all hover:-translate-y-1 hover:border-gold/60 hover:bg-card hover:shadow-elegant min-w-[85vw] snap-center md:min-w-0"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gold-gradient opacity-0 transition group-hover:opacity-100" />
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <it.icon className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-semibold text-primary">{it.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{it.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function SectionTitle({ eyebrow, title, center }: { eyebrow: string; title: string; center?: boolean }) {
  return (
    <div className={center ? "text-center" : ""}>
      <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">{eyebrow}</span>
      <h2 className="mt-3 font-display text-4xl font-bold text-primary md:text-5xl">{title}</h2>
    </div>
  );
}

/* ---------- Graduate Profile ---------- */
function Graduate() {
  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <div className="absolute inset-0 bg-hero-gradient opacity-90" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 md:grid-cols-[auto_1fr]">
        <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-gold-gradient text-gold-foreground shadow-gold">
          <Award className="h-12 w-12" />
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-soft">Perfil del egresado</span>
          <p className="mt-4 font-display text-2xl leading-snug text-white md:text-3xl">
            "El egresado es una persona formada integralmente, con fundamentos bíblicos y teológicos sólidos,
            carácter cristiano, sensibilidad ministerial y compromiso con la Iglesia y la sociedad."
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Graduation Gallery ---------- */
const galleryImages = [
  { src: grad1, span: "col-span-2 row-span-2" },
  { src: grad2, span: "col-span-1 row-span-1" },
  { src: grad3, span: "col-span-1 row-span-1" },
  { src: grad4, span: "col-span-1 row-span-2" },
  { src: grad5, span: "col-span-1 row-span-1" },
  { src: grad6, span: "col-span-1 row-span-1" },
  { src: grad7, span: "col-span-1 row-span-1" },
  { src: grad8, span: "col-span-1 row-span-1" },
  { src: grad9, span: "col-span-2 row-span-1" },
];

function GraduationGallery() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <>
      <section className="bg-muted/40 py-20">
        <div className="mx-auto max-w-7xl px-6">
          {/* Heading */}
          <SectionTitle eyebrow="Ceremonias de Graduación" title="Momentos que perduran" center />
          <p className="mx-auto mt-4 max-w-xl text-center text-muted-foreground">
            Cada graduación es el testimonio fiel del esfuerzo, la fe y el compromiso de nuestros egresados
            con la Palabra de Dios y el ministerio.
          </p>

          {/* Masonry grid */}
          <div className="mt-8 sm:mt-12 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3 auto-rows-[120px] sm:auto-rows-[140px] md:auto-rows-[160px]">
            {galleryImages.map((img, i) => (
              <button
                key={i}
                onClick={() => setSelected(img.src)}
                className={`group relative overflow-hidden rounded-xl border border-border/50 bg-card/50 transition-all duration-500 hover:scale-[1.02] hover:border-gold/60 hover:shadow-elegant focus:outline-none ${img.span}`}
                aria-label={`Ver imagen de graduación ${i + 1}`}
              >
                <img
                  src={img.src}
                  alt={`Ceremonia de graduación IBL ${i + 1}`}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  loading="lazy"
                />
                {/* Subtle overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                {/* Gold top line */}
                <div className="absolute inset-x-0 top-0 h-0.5 bg-gold-gradient opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              </button>
            ))}
          </div>

          {/* Divider */}
          <div className="mt-12 flex items-center gap-4">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
            <GraduationCap className="h-4 w-4 text-gold/50" />
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
          </div>
        </div>
      </section>

      {/* Lightbox */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal
          aria-label="Imagen ampliada"
        >
          <div
            className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-2xl border border-[#b8860b]/40 shadow-[0_0_80px_rgba(184,134,11,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selected}
              alt="Ceremonia de graduación"
              className="block max-h-[88vh] max-w-[88vw] object-contain"
            />
            <button
              onClick={() => setSelected(null)}
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white/80 backdrop-blur-sm transition hover:bg-[#b8860b] hover:text-white"
              aria-label="Cerrar imagen"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- Programs ---------- */
function Programs() {
  const programs = [
    {
      level: "Nivel 1",
      name: "Teología Básica",
      count: 18,
      icon: BookOpen,
      highlight: false,
      subjects: ["Bibliología", "Pentateuco", "Evangelismo Personal", "Vida Cristiana", "Doctrinas Básicas", "Historia de la Iglesia"],
    },
    {
      level: "Nivel 2",
      name: "Teología Ministerial",
      count: 16,
      icon: Layers,
      highlight: true,
      subjects: ["Teología Sistemática", "Homilética", "Liderazgo I", "Hermenéutica", "Consejería Pastoral", "Misiología"],
    },
    {
      level: "Nivel 3",
      name: "Profundización Vocacional",
      count: 14,
      icon: GraduationCap,
      highlight: false,
      subjects: ["Psicología Pastoral", "Idioma Hebreo", "Idioma Griego", "Ética Ministerial", "Apologética", "Investigación Teológica"],
    },
  ];
  return (
    <section id="programas" className="bg-muted/40 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <SectionTitle eyebrow="Nuestros programas" title="Tres niveles de formación" center />
        <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
          Un recorrido progresivo desde los fundamentos bíblicos hasta la profundización vocacional.
        </p>
        <div className="mt-14 flex snap-x snap-mandatory scroll-smooth gap-6 overflow-x-auto pb-8 md:grid md:grid-cols-3 md:overflow-visible md:pb-0 [&::-webkit-scrollbar]:hidden">
          {programs.map((p) => (
            <article
              key={p.name}
              className={`group relative flex flex-col overflow-hidden rounded-xl border bg-card/60 p-6 backdrop-blur-sm transition-all hover:shadow-elegant min-w-[85vw] snap-center md:min-w-0 ${p.highlight ? "border-gold ring-1 ring-gold/40 md:-translate-y-3" : "border-border/50 hover:-translate-y-1 hover:border-gold/30 hover:bg-card"
                }`}
            >
              {p.highlight && (
                <span className="absolute right-5 top-5 rounded-full bg-gold-gradient px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-gold-foreground">
                  Más popular
                </span>
              )}
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <p.icon className="h-6 w-6" />
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">{p.level}</p>
              <h3 className="mt-1 font-display text-2xl font-bold text-primary">{p.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.count} materias incluidas</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {p.subjects.map((s) => (
                  <li key={s} className="flex items-start gap-2 text-foreground/80">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {s}
                  </li>
                ))}
              </ul>
              <Button
                asChild
                className={`mt-8 ${p.highlight
                  ? "bg-gold-gradient text-gold-foreground shadow-gold hover:opacity-95"
                  : "bg-primary text-primary-foreground hover:bg-primary-deep"
                  }`}
              >
                <a href="#inscribete">Inscribirme</a>
              </Button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Schedules ---------- */
function Schedules() {
  return (
    <section id="modalidades" className="mx-auto max-w-7xl px-6 py-24">
      <SectionTitle eyebrow="Modalidades y horarios" title="Estudia donde estés" center />
      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <ModalityCard
          icon={MapPin}
          tag="Presencial"
          title="Sede Barranquilla"
          subtitle="Calle 70C # 23C-36 · Iglesia El Sinaí"
          rows={[
            { label: "Nocturno", value: "Lunes y miércoles · 6:30 – 8:30 pm" },
            { label: "Diurno", value: "Sábados · 2:00 – 6:00 pm" },
          ]}
        />
        <ModalityCard
          icon={Monitor}
          tag="Virtual"
          title="Sede N.Y. / Zoom"
          subtitle="Conéctate desde cualquier lugar del mundo"
          rows={[{ label: "Online", value: "Miércoles · 6:30 – 8:30 pm" }]}
          gold
        />
      </div>
    </section>
  );
}

function ModalityCard({
  icon: Icon, tag, title, subtitle, rows, gold,
}: {
  icon: typeof MapPin; tag: string; title: string; subtitle: string;
  rows: { label: string; value: string }[]; gold?: boolean;
}) {
  return (
    <article className={`group relative overflow-hidden rounded-xl border p-6 transition-all hover:-translate-y-1 hover:shadow-elegant backdrop-blur-sm ${gold ? "border-gold/50 bg-card/80" : "border-border/50 bg-card/50"}`}>
      <div className="flex items-center gap-4">
        <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${gold ? "bg-gold-gradient text-gold-foreground" : "bg-primary text-primary-foreground"}`}>
          <Icon className="h-7 w-7" />
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{tag}</span>
          <h3 className="font-display text-2xl font-bold text-primary">{title}</h3>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{subtitle}</p>
      <div className="mt-6 divide-y divide-border rounded-xl border border-border">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 text-gold" />
              <span className="text-sm font-semibold text-primary">{r.label}</span>
            </div>
            <span className="text-right text-sm text-foreground/80">{r.value}</span>
          </div>
        ))}
      </div>
    </article>
  );
}

/* ---------- Requirements ---------- */
function Requirements() {
  const reqs = [
    { icon: IdCard, label: "Fotocopia de cédula" },
    { icon: Camera, label: "Foto tamaño carnet" },
    { icon: FileText, label: "Fotocopia diploma de bachiller" },
    { icon: ScrollText, label: "Carta pastoral" },
  ];
  return (
    <section id="requisitos" className="bg-muted/40 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <SectionTitle eyebrow="Inscripción" title="Requisitos para matricularte" center />
        <div className="mt-14 flex snap-x snap-mandatory scroll-smooth gap-4 overflow-x-auto pb-8 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
          {reqs.map((r) => (
            <div
              key={r.label}
              className="group flex items-center gap-4 rounded-xl border border-border/50 bg-card/50 p-5 backdrop-blur-sm transition-all hover:-translate-y-1 hover:border-gold/60 hover:bg-card hover:shadow-elegant min-w-[75vw] snap-center sm:min-w-0"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
                <r.icon className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-foreground">{r.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- CTA ---------- */
function CTA() {
  return (
    <section id="inscribete" className="px-6 py-24">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-hero-gradient p-12 text-center text-primary-foreground shadow-elegant md:p-16">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gold/30 blur-3xl" aria-hidden />
        <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-primary-glow/40 blur-3xl" aria-hidden />
        <Cross className="mx-auto h-10 w-10 text-gold-soft" />
        <h2 className="mt-6 font-display text-4xl font-bold md:text-5xl">
          Da el primer paso en tu <span className="text-gold-gradient">llamado</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-white/85">
          Únete a la próxima cohorte del Instituto Bíblico Latinoamericano y forma parte de una comunidad
          comprometida con la Palabra y el servicio.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Button size="lg" className="bg-gold-gradient text-gold-foreground shadow-gold hover:opacity-95">
            ¡Inscríbete ya! <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
          <Button size="lg" variant="outline" className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white">
            <Phone className="mr-2 h-4 w-4" /> 300 818 0511
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */
function Footer() {
  return (
    <footer id="contacto" className="border-t border-border bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white p-1.5 shadow-md">
              <img src={iblLogo} alt="IBL" width={48} height={48} className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="font-display text-lg font-bold">Instituto Bíblico Latinoamericano</p>
            </div>
          </div>
          <p className="mt-5 max-w-md text-sm text-white/75">
            Una enseñanza inspiradora al modelo de Jesús. Formación teológica al servicio de la Iglesia
            Concilio Internacional Latinoamericano.
          </p>
        </div>

        <div>
          <h4 className="font-display text-base font-semibold text-gold-soft">Contacto</h4>
          <ul className="mt-4 space-y-3 text-sm text-white/80">
            <li className="flex items-start gap-2"><Phone className="mt-0.5 h-4 w-4 text-gold" /><span>300 818 0511<br />301 566 2144</span></li>
            <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 text-gold" /><span>Calle 70C # 23C-36<br />Iglesia El Sinaí, Barranquilla</span></li>
            <li className="flex items-start gap-2"><Mail className="mt-0.5 h-4 w-4 text-gold" /><span>iblcilacol@gmail.com</span></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-base font-semibold text-gold-soft">Acceso</h4>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <Link to="/login" className="inline-flex items-center gap-2 text-white/80 hover:text-gold">
                <LogIn className="h-4 w-4" /> Portal de Estudiantes
              </Link>
            </li>
            <li><a href="#programas" className="text-white/80 hover:text-gold">Programas</a></li>
            <li><a href="#requisitos" className="text-white/80 hover:text-gold">Requisitos</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 md:flex-row">
          <p className="text-center text-xs text-white/60 md:text-left">
            © {new Date().getFullYear()} Instituto Bíblico Latinoamericano · Concilio Internacional Latinoamericano
          </p>

        </div>
      </div>
    </footer>
  );
}
