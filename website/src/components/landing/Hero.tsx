import { useState } from "react";
import { ArrowRight, Bot, CheckCircle2, FileCheck2, Receipt, ShieldCheck, Sparkles } from "lucide-react";
import { getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

type StudioTabId = "agents" | "erp" | "sgd";

interface StudioPreviewTab {
  id: StudioTabId;
  label: string;
  badge: string;
  title: string;
  endpoint: string;
  latency: string;
  metrics: { label: string; value: string }[];
  steps: { tag: string; text: string; status: string }[];
}

const STUDIO_TABS: StudioPreviewTab[] = [
  {
    id: "agents",
    label: "Agentes IA",
    badge: "24/7 Comercial",
    title: "Agente Comercial WhatsApp & Web",
    endpoint: "POST /agent/qualify-lead",
    latency: "1.2 s",
    metrics: [
      { label: "Conversión", value: "+40%" },
      { label: "Disponibilidad", value: "24/7" },
      { label: "Idioma", value: "ES-CO" },
    ],
    steps: [
      { tag: "IN", text: "Prospecto pregunta por automatización y precios.", status: "00:00" },
      { tag: "IA", text: "Califica volumen mensual, CRM y necesidad operativa.", status: "00:01" },
      { tag: "OK", text: "Envía cotización estimada y agenda demo en WhatsApp.", status: "00:02" },
    ],
  },
  {
    id: "erp",
    label: "ERP & DIAN",
    badge: "UBL 2.1 Oficial",
    title: "NeuroLabs ERP Contable + Facturación",
    endpoint: "POST /dian/send-bill-sync",
    latency: "160 ms",
    metrics: [
      { label: "Norma", value: "NIIF + PUC" },
      { label: "Firma", value: "XAdES-BES" },
      { label: "Partida", value: "100% Doble" },
    ],
    steps: [
      { tag: "XML", text: "Genera UBL 2.1 con CUFE SHA-384 y código QR oficial.", status: "Validado" },
      { tag: "DIAN", text: "Transmisión directa WCF y registro en libro diario PUC.", status: "Aceptada" },
      { tag: "PDF", text: "Factura ejecutiva y respaldo multi-empresa en la nube.", status: "Listo" },
    ],
  },
  {
    id: "sgd",
    label: "Gestión Documental",
    badge: "Ley 594 / AGN",
    title: "Archivo Digital & Custodia Criptográfica",
    endpoint: "POST /sgd/radicar-expediente",
    latency: "95 ms",
    metrics: [
      { label: "Custodia", value: "SHA-256" },
      { label: "Norma", value: "TRD + AGN" },
      { label: "Sector", value: "Público" },
    ],
    steps: [
      { tag: "RAD", text: "Radicación única con serie documental y clasificación TRD.", status: "RAD-0891" },
      { tag: "SEC", text: "Sellado criptográfico SHA-256 y control por dependencia.", status: "Íntegro" },
      { tag: "AUD", text: "Bitácora inmutable de descargas, aprobaciones y firmas.", status: "Trazable" },
    ],
  },
];

export const Hero = () => {
  const [activeTab, setActiveTab] = useState<StudioTabId>("agents");
  const current = STUDIO_TABS.find((t) => t.id === activeTab) || STUDIO_TABS[0];

  const demoUrl = getWhatsAppUrl("Hola, quiero solicitar una demo con NeuroLabs Tech");

  return (
    <section className="relative overflow-hidden bg-[#FAF9F6] border-b border-[#E6E3DC] pt-14 pb-20 md:pt-20 md:pb-28 px-4 sm:px-6 lg:px-8 isolate">
      {/* Subtle CSS editorial dot pattern */}
      <div aria-hidden="true" className="absolute inset-0 editorial-dot-grid opacity-55 pointer-events-none" />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
        style={{ background: "linear-gradient(to top var(--in-oklab), #FAF9F6, transparent)" }}
      />

      <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Left Column: Editorial Pitch */}
        <div className="lg:col-span-6 flex flex-col items-start text-left">
          <div className="inline-flex items-center gap-2.5 mb-7 px-3.5 py-1.5 rounded-full bg-white border border-[#D8D4CA] shadow-xs">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#0F5132] text-white">
              <Sparkles aria-hidden="true" className="w-2.5 h-2.5" />
            </span>
            <span className="text-[11px] font-mono font-semibold tracking-[0.14em] text-[#111827] uppercase">
              AI Studio &amp; Software Empresarial · Colombia
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.55rem] font-extrabold text-[#111827] tracking-tight leading-[1.06] mb-6">
            Inteligencia artificial y software contable que{" "}
            <span className="text-[#0F5132]">operan tu empresa.</span>
          </h1>

          <p className="text-lg sm:text-xl text-[#374151] max-w-2xl mb-9 leading-relaxed font-normal">
            Diseñamos <strong>Agentes de IA 24/7</strong>, <strong>ERP con Facturación Electrónica DIAN</strong> y{" "}
            <strong>Gestión Documental</strong> con arquitectura propietaria: control total de tus datos, ROI medible y puesta en marcha en semanas.
          </p>

          <div className="flex flex-col sm:flex-row gap-3.5 w-full sm:w-auto mb-10">
            <a
              id="hero-cta-primary"
              href="#agentes"
              data-track="cta:ver_agentes"
              className="group inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-bold text-white bg-[#111827] rounded-xl hover:bg-[#0F5132] transition-colors shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              Explorar Soluciones
              <ArrowRight aria-hidden="true" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </a>
            <a
              id="hero-cta-secondary"
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-track="cta:solicitar_demo"
              onClick={() => trackLandingEvent("cta_hero_demo", "hero", "solicitar_demo")}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold text-[#111827] bg-white border border-[#C9C4B8] rounded-xl hover:border-[#111827] hover:bg-[#F3F1EC] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              Solicitar Demo Gratis
            </a>
            <a
              href="/portfolio"
              data-track="cta:portafolio"
              className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold text-[#374151] hover:text-[#111827] underline underline-offset-4 decoration-[#C9C4B8] hover:decoration-[#111827]"
            >
              Ver Portafolio
            </a>
          </div>

          {/* Trust bar */}
          <dl className="grid grid-cols-3 gap-4 sm:gap-8 pt-6 border-t border-[#E6E3DC] w-full max-w-xl">
            <div>
              <dt className="text-[11px] font-mono uppercase tracking-wider text-[#4B5563]">Propiedad</dt>
              <dd className="text-base sm:text-lg font-bold text-[#111827] mt-0.5">100% Código Propio</dd>
            </div>
            <div>
              <dt className="text-[11px] font-mono uppercase tracking-wider text-[#4B5563]">Cumplimiento</dt>
              <dd className="text-base sm:text-lg font-bold text-[#111827] mt-0.5">DIAN UBL 2.1 · AGN</dd>
            </div>
            <div>
              <dt className="text-[11px] font-mono uppercase tracking-wider text-[#4B5563]">Retorno</dt>
              <dd className="text-base sm:text-lg font-bold text-[#0F5132] mt-0.5">&lt; 60 días ROI</dd>
            </div>
          </dl>
        </div>

        {/* Right Column: Obsidian Dark AI Studio Interactive Showcase */}
        <div className="lg:col-span-6 w-full">
          <div className="relative rounded-2xl bg-[#0A0E17] text-white border border-white/15 shadow-2xl overflow-hidden isolate">
            <div aria-hidden="true" className="absolute inset-0 studio-aura-gradient pointer-events-none" />

            {/* Top Studio Bar + Interactive Tabs */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10 bg-white/[0.03]">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="text-[11px] font-mono font-semibold text-gray-200 tracking-wide">
                  NEUROLABS STUDIO · LIVE ARCH
                </span>
              </div>

              <div role="tablist" aria-label="Módulos de arquitectura" className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/10">
                {STUDIO_TABS.map((tab) => {
                  const selected = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                        selected
                          ? "bg-white text-[#0A0E17]"
                          : "text-gray-300 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Studio Panel */}
            <div role="tabpanel" className="relative z-10 p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-emerald-300 mb-1.5">
                    {activeTab === "agents" && <Bot aria-hidden="true" className="w-3.5 h-3.5" />}
                    {activeTab === "erp" && <Receipt aria-hidden="true" className="w-3.5 h-3.5" />}
                    {activeTab === "sgd" && <FileCheck2 aria-hidden="true" className="w-3.5 h-3.5" />}
                    {current.badge}
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
                    {current.title}
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap">
                  {current.latency}
                </span>
              </div>

              {/* Endpoint line */}
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-black/50 border border-white/10 font-mono text-xs text-gray-200 overflow-x-auto">
                <code>{current.endpoint}</code>
                <span className="text-emerald-400 flex items-center gap-1 flex-shrink-0">
                  <ShieldCheck aria-hidden="true" className="w-3.5 h-3.5" />
                  200 OK
                </span>
              </div>

              {/* Pipeline steps */}
              <div className="space-y-2.5">
                {current.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/10"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 font-mono text-[10px] font-bold text-emerald-300 flex-shrink-0 mt-0.5">
                        {step.tag}
                      </span>
                      <p className="text-xs sm:text-sm text-gray-200 leading-relaxed">
                        {step.text}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-gray-300 flex-shrink-0">
                      <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5 text-emerald-400" />
                      {step.status}
                    </span>
                  </div>
                ))}
              </div>

              {/* Metrics strip */}
              <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-white/10">
                {current.metrics.map((m, idx) => (
                  <div key={idx} className="px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/10">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-gray-400">{m.label}</p>
                    <p className="text-sm font-bold text-white mt-0.5 font-mono">{m.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
