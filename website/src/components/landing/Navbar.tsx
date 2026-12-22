import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { BRAND, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

const NAV_LINKS = [
  { href: "/", label: "Inicio", matchPath: "/" },
  { href: "/soluciones", label: "Soluciones", matchPath: "/soluciones" },
  { href: "/portfolio", label: "Portafolio", matchPath: "/portfolio" },
  { href: "/nosotros", label: "Nosotros", matchPath: "/nosotros" },
  { href: "/talento-magdalena", label: "Talento Magdalena", matchPath: "/talento-magdalena" },
  { href: "/docs", label: "Documentación", matchPath: "/docs" },
];

export const Navbar = () => {
  const { pathname } = useLocation();
  const drawerRef = useRef<HTMLDialogElement>(null);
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

  const agendaUrl = getWhatsAppUrl("Hola, quiero agendar una conversación con NeuroLabs");

  return (
    <header className="sticky top-0 z-50 w-full bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#E3DED4]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 sm:h-[72px] gap-4">
          <a
            href="/"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#191816]"
          >
            <div className="flex items-center justify-center w-10 h-10 bg-white border border-[#E3DED4] rounded-lg overflow-hidden">
              <img src="/logo.png" alt="Logo de NeuroLabs" className="w-8 h-8 object-contain" />
            </div>
            <div className="flex flex-col notranslate" translate="no">
              <span className="text-base sm:text-lg font-bold tracking-tight text-[#191816] leading-none">
                {BRAND.name}
              </span>
              <span className="text-xs text-[#57534B] leading-none mt-1">
                {BRAND.tagline}
              </span>
            </div>
          </a>

          <nav aria-label="Navegación principal" className="flex items-center gap-2 sm:gap-4">
            <ul className="hidden lg:flex items-center gap-1 list-none m-0 p-0">
              {NAV_LINKS.map((link) => {
                const isCurrent = Boolean(link.matchPath && pathname === link.matchPath);
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#191816] ${
                        isCurrent
                          ? "text-[#191816] font-semibold underline underline-offset-8 decoration-[#191816]"
                          : "text-[#57534B] hover:text-[#191816] font-medium"
                      }`}
                    >
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>

            <a
              id="navbar-cta-agenda"
              href={agendaUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              onClick={() => trackLandingEvent("cta_navbar_agenda", "navegacion", "agenda_consulta")}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#FAF8F4] bg-[#191816] rounded-lg hover:bg-[#32302C] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#191816]"
            >
              <span>Hablemos</span>
              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Abrir menú de navegación"
              aria-controls="mobile-nav-drawer"
              aria-expanded={drawerOpen}
              className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CEC7BA] bg-white text-[#191816] text-xs font-semibold hover:bg-[#F2EFE8]"
            >
              <Menu aria-hidden="true" className="w-4 h-4" />
              <span>Menú</span>
            </button>
          </nav>
        </div>
      </div>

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
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#E3DED4]">
            <div className="flex flex-col notranslate" translate="no">
              <span className="text-base font-bold text-[#191816] leading-none">{BRAND.name}</span>
              <span className="text-xs text-[#57534B] mt-1">{BRAND.tagline}</span>
            </div>
            <button
              type="button"
              autoFocus
              onClick={closeDrawer}
              aria-label="Cerrar menú"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#CEC7BA] bg-white text-[#191816] hover:bg-[#F2EFE8]"
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Enlaces móviles" className="p-4">
            <ul className="space-y-1 list-none m-0 p-0">
              {NAV_LINKS.map((link) => {
                const isCurrent = Boolean(link.matchPath && pathname === link.matchPath);
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={closeDrawer}
                      className={`flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                        isCurrent
                          ? "bg-[#191816] text-[#FAF8F4] font-semibold"
                          : "text-[#191816] hover:bg-[#F2EFE8]"
                      }`}
                    >
                      <span>{link.label}</span>
                      <ArrowRight aria-hidden="true" className="w-4 h-4 opacity-70" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="p-5 border-t border-[#E3DED4] bg-[#F2EFE8]">
            <a
              href={agendaUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              onClick={closeDrawer}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-[#FAF8F4] bg-[#191816] hover:bg-[#32302C] transition-colors"
            >
              Conversar por WhatsApp
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </a>
            <p className="mt-3 text-xs text-[#57534B] text-center">{BRAND.location}</p>
          </div>
        </div>
      </dialog>
    </header>
  );
};
