import { useEffect, useRef, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { getWhatsAppUrl, BRAND, trackLandingEvent } from "@/lib/brand";

const NAV_LINKS = [
  { href: "/", label: "Inicio", isCurrent: true },
  { href: "#agentes", label: "Agentes IA" },
  { href: "#software", label: "ERP & Software" },
  { href: "#mision", label: "Misión" },
  { href: "/portfolio", label: "Portafolio" },
  { href: "/docs", label: "Docs" },
];

export const Navbar = () => {
  const drawerRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openDrawer = () => {
    const dlg = drawerRef.current;
    if (!dlg || dlg.open) return;
    dlg.showModal();
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    const dlg = drawerRef.current;
    if (!dlg || !dlg.open) return;
    dlg.close();
    setDrawerOpen(false);
  };

  useEffect(() => {
    const dlg = drawerRef.current;
    if (!dlg) return;
    const handleClose = () => setDrawerOpen(false);
    dlg.addEventListener("close", handleClose);
    return () => dlg.removeEventListener("close", handleClose);
  }, []);

  const agendaUrl = getWhatsAppUrl("Hola, quiero agendar una consulta con NeuroLabs");

  return (
    <header className="sticky top-0 z-50 w-full bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#E6E3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 sm:h-20 gap-4">
          {/* Brand */}
          <a href="/" className="flex items-center gap-3 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F5132] rounded-xl">
            <div className="flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 bg-white border border-[#E6E3DC] rounded-xl overflow-hidden shadow-xs">
              <img src="/logo.png" alt="Logo de NeuroLabs" className="w-9 h-9 sm:w-10 sm:h-10 object-contain" />
            </div>
            <div className="flex flex-col justify-center notranslate" translate="no">
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#111827] leading-none mb-1">
                {BRAND.name}
              </span>
              <span className="text-[10px] font-mono font-semibold tracking-[0.22em] text-[#4B5563] uppercase leading-none">
                {BRAND.tagline}
              </span>
            </div>
          </a>

          {/* Single semantic navigation landmark */}
          <nav aria-label="Navegación principal" className="flex items-center gap-3">
            <ul className="hidden lg:flex items-center gap-1 list-none m-0 p-0">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={link.isCurrent ? "page" : undefined}
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] ${
                      link.isCurrent
                        ? "text-[#111827] font-semibold bg-[#EFECE5] border border-[#DFDBD2]"
                        : "text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F1EC]"
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            <a
              id="navbar-cta-agenda"
              href={agendaUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              onClick={() => trackLandingEvent("cta_navbar_agenda", "navegacion", "agenda_consulta")}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-[#111827] rounded-full hover:bg-[#0F5132] transition-colors shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Agenda Consulta
              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Abrir menú de navegación"
              aria-controls="mobile-nav-drawer"
              aria-expanded={drawerOpen}
              className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D4CA] bg-white text-[#111827] text-xs font-semibold hover:bg-[#F3F1EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              <Menu aria-hidden="true" className="w-4 h-4" />
              <span>Menú</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Modal Navigation Drawer (<dialog>) */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Menú de navegación"
        className="nl-drawer"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeDrawer();
        }}
        onCancel={(e) => {
          e.preventDefault();
          closeDrawer();
        }}
      >
        <div className="nl-drawer-sheet">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6E3DC]">
            <div className="flex flex-col notranslate" translate="no">
              <span className="text-base font-extrabold text-[#111827] leading-none">{BRAND.name}</span>
              <span className="text-[10px] font-mono tracking-[0.2em] text-[#4B5563] uppercase mt-1">
                {BRAND.tagline}
              </span>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              autoFocus
              onClick={closeDrawer}
              aria-label="Cerrar menú"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#D8D4CA] bg-white text-[#111827] hover:bg-[#F3F1EC]"
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Enlaces móviles" className="p-4">
            <ul className="space-y-1.5 list-none m-0 p-0">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={link.isCurrent ? "page" : undefined}
                    onClick={closeDrawer}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                      link.isCurrent
                        ? "bg-[#111827] text-white"
                        : "text-[#111827] hover:bg-[#EFECE5]"
                    }`}
                  >
                    <span>{link.label}</span>
                    <ArrowRight aria-hidden="true" className="w-4 h-4 opacity-70" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="p-5 border-t border-[#E6E3DC] bg-[#F3F1EC]">
            <a
              href={agendaUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              onClick={closeDrawer}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-bold text-white bg-[#0F5132] hover:bg-[#0B3D26] transition-colors"
            >
              Agenda Consulta por WhatsApp
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </a>
            <p className="mt-3 text-[11px] font-mono text-[#4B5563] text-center">
              {BRAND.location}
            </p>
          </div>
        </div>
      </dialog>
    </header>
  );
};
