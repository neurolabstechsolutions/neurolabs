import { useId, useRef, useState } from "react";
import { ArrowRight, Check, Copy, Mail } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";
import { BRAND, getMailtoUrl, getWhatsAppUrl, trackLandingEvent } from "@/lib/brand";

interface CodeBlockProps {
  id: string;
  label: string;
  code: string;
  copyLabel: string;
}

let lastAnnouncedCopy = "";

function legacyCopyText(text: string): boolean {
  const prev = document.activeElement as HTMLElement | null;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(area);
  area.select();
  try {
    return document.execCommand("copy");
  } finally {
    area.remove();
    prev?.focus?.({ preventScroll: true });
  }
}

const CodeSnippet = ({ id, label, code, copyLabel }: CodeBlockProps) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const preEl = document.getElementById(id);
    const text = preEl ? preEl.innerText.trim() : code.trim();
    if (!text) return;

    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = legacyCopyText(text);
    }

    const btn = btnRef.current;
    const tip = tipRef.current;
    if (!btn || !tip) return;

    window.clearTimeout(timerRef.current);
    btn.removeAttribute("data-copied");
    btn.removeAttribute("data-failed");
    tip.textContent = "";
    void btn.offsetWidth;

    let message = ok ? "Copiado" : "No se pudo copiar";
    if (message === lastAnnouncedCopy) message += "\u00A0";
    lastAnnouncedCopy = message;

    btn.setAttribute(ok ? "data-copied" : "data-failed", "");
    setCopied(ok);
    requestAnimationFrame(() => {
      tip.textContent = message;
    });

    timerRef.current = window.setTimeout(() => {
      btn.removeAttribute("data-copied");
      btn.removeAttribute("data-failed");
      tip.textContent = "";
      setCopied(false);
    }, 2000);
  };

  return (
    <div className="rounded-xl bg-[#191816] text-[#FAF8F4] border border-[#2F2D29] overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/10 bg-[#23211E]">
        <span className="text-xs font-mono text-[#CFCAC0]">{label}</span>
        <span className="nl-copy-wrap gap-2">
          <button
            ref={btnRef}
            type="button"
            onClick={handleCopy}
            aria-label={copyLabel}
            className="nl-copy-btn inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-md border border-white/15 bg-[#191816] text-xs font-medium text-[#FAF8F4] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FAF8F4]"
          >
            {copied ? (
              <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#D97757]" />
            ) : (
              <Copy aria-hidden="true" className="w-3.5 h-3.5 text-[#CFCAC0]" />
            )}
            <span className="sr-only">Copiar</span>
          </button>
          <span
            ref={tipRef}
            role="status"
            className="nl-copy-tip text-[11px] font-medium text-[#E09278]"
          />
        </span>
      </div>
      <div className="p-4 overflow-x-auto">
        <pre id={id} tabIndex={0} className="text-xs sm:text-[13px] font-mono text-[#EAE6DE] leading-relaxed m-0">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

type LangTab = "curl" | "ts" | "json";

const AUTH_SNIPPETS: Record<LangTab, { label: string; code: string }> = {
  curl: {
    label: "cURL · Solicitud autenticada",
    code: `curl -X POST https://api.neurolabs.com.co/v1/auth/token \\
  -H "Content-Type: application/json" \\
  -d '{
    "client_id": "cli_ejemplo_empresa",
    "client_secret": "nl_sec_••••••••••••"
  }'`,
  },
  ts: {
    label: "TypeScript · Consulta de estado documental",
    code: `const response = await fetch("https://api.neurolabs.com.co/v1/documents/status", {
  method: "GET",
  headers: {
    Authorization: \`Bearer \${accessToken}\`,
    Accept: "application/json",
  },
});

const status = await response.json();`,
  },
  json: {
    label: "JSON · Respuesta estándar de integración",
    code: `{
  "ok": true,
  "environment": "production",
  "document": {
    "reference": "DOC-2026-0048",
    "status": "VALIDATED",
    "verified_at": "2026-12-21T15:30:00Z"
  }
}`,
  },
};

const WEBHOOK_SNIPPET = `{
  "event": "document.validated",
  "timestamp": "2026-12-21T15:30:05Z",
  "data": {
    "reference": "DOC-2026-0048",
    "status": "ACCEPTED"
  }
}`;

const INTEGRATION_SCOPES = [
  {
    method: "POST",
    path: "/v1/auth/token",
    auth: "Credenciales de cliente",
    desc: "Emite un token temporal de acceso para integraciones autorizadas.",
  },
  {
    method: "GET",
    path: "/v1/documents/status",
    auth: "Bearer Token",
    desc: "Consulta el estado de validación o trazabilidad de un documento.",
  },
  {
    method: "POST",
    path: "/v1/agents/webhook",
    auth: "Firma HMAC",
    desc: "Recibe eventos conversacionales o notificaciones hacia tu CRM.",
  },
  {
    method: "GET",
    path: "/v1/reports/summary",
    auth: "Bearer Token",
    desc: "Entrega resúmenes operativos estructurados para tableros externos.",
  },
];

const ApiDocs = () => {
  const [selectedLang, setSelectedLang] = useState<LangTab>("curl");
  const baseId = useId();

  return (
    <div className="min-h-screen bg-[#FAF8F4] selection:bg-[#191816] selection:text-[#FAF8F4] font-sans text-[#191816]">
      <Navbar />

      <main>
        {/* Header */}
        <section className="pt-16 pb-12 md:pt-24 md:pb-14 px-4 sm:px-6 lg:px-8 border-b border-[#E3DED4]">
          <div className="max-w-6xl mx-auto">
            <p className="text-sm font-medium text-[#1F4E3D] mb-4">
              Documentación e Integración
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#191816] tracking-[-0.02em] leading-[1.08] mb-5 max-w-3xl">
              Principios de arquitectura, integración segura y cumplimiento normativo.
            </h1>
            <p className="text-base sm:text-lg text-[#57534B] max-w-2xl leading-relaxed">
              Guía general para equipos técnicos y auditores sobre cómo se integran nuestras soluciones empresariales con canales, ERPs y normativa colombiana.
            </p>
          </div>
        </section>

        {/* Docs Layout */}
        <section className="py-14 md:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-12 lg:gap-16">
            {/* Sidebar */}
            <aside className="w-full lg:w-60 shrink-0">
              <nav aria-label="Índice de documentación" className="lg:sticky lg:top-28 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
                <a href="#arquitectura" className="px-3.5 py-2 text-sm font-semibold text-[#191816] bg-[#F2EFE8] rounded-lg whitespace-nowrap">
                  1. Arquitectura y Privacidad
                </a>
                <a href="#autenticacion" className="px-3.5 py-2 text-sm font-medium text-[#57534B] hover:text-[#191816] hover:bg-[#F2EFE8]/60 rounded-lg whitespace-nowrap transition-colors">
                  2. Autenticación API
                </a>
                <a href="#integraciones" className="px-3.5 py-2 text-sm font-medium text-[#57534B] hover:text-[#191816] hover:bg-[#F2EFE8]/60 rounded-lg whitespace-nowrap transition-colors">
                  3. Integraciones y Webhooks
                </a>
                <a href="#dian-agn" className="px-3.5 py-2 text-sm font-medium text-[#57534B] hover:text-[#191816] hover:bg-[#F2EFE8]/60 rounded-lg whitespace-nowrap transition-colors">
                  4. Estándares DIAN y AGN
                </a>
              </nav>
            </aside>

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-16">
              {/* 1. Arquitectura y Privacidad */}
              <section id="arquitectura" className="scroll-mt-28">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                  1. Diseño orientado a privacidad y continuidad
                </h2>
                <p className="text-sm sm:text-base text-[#4A4740] leading-relaxed mb-8 max-w-3xl">
                  Nuestras plataformas separan la experiencia de usuario, la lógica de negocio y el almacenamiento para proteger la confidencialidad operativa de cada organización, tanto en entornos de escritorio como en la nube.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="p-6 rounded-xl bg-white border border-[#E3DED4]">
                    <p className="text-xs font-medium text-[#1F4E3D] mb-2">Principio 01 · Cifrado</p>
                    <h3 className="text-base font-semibold text-[#191816] mb-2">Protección en tránsito y reposo</h3>
                    <p className="text-sm text-[#57534B] leading-relaxed">
                      Toda comunicación externa viaja cifrada bajo HTTPS/TLS y las credenciales operativas se almacenan mediante algoritmos criptográficos unidireccionales.
                    </p>
                  </div>
                  <div className="p-6 rounded-xl bg-white border border-[#E3DED4]">
                    <p className="text-xs font-medium text-[#1F4E3D] mb-2">Principio 02 · Aislamiento</p>
                    <h3 className="text-base font-semibold text-[#191816] mb-2">Entornos independientes</h3>
                    <p className="text-sm text-[#57534B] leading-relaxed">
                      Cada cliente opera sobre espacios de datos aislados con permisos granulares por usuario, rol y dependencia administrativa.
                    </p>
                  </div>
                  <div className="p-6 rounded-xl bg-white border border-[#E3DED4]">
                    <p className="text-xs font-medium text-[#1F4E3D] mb-2">Principio 03 · Soberanía</p>
                    <h3 className="text-base font-semibold text-[#191816] mb-2">Portabilidad y respaldos</h3>
                    <p className="text-sm text-[#57534B] leading-relaxed">
                      Los registros contables y documentales pueden exportarse en formatos estándar auditables para garantizar propiedad total de tu información.
                    </p>
                  </div>
                </div>
              </section>

              {/* 2. Autenticación */}
              <section id="autenticacion" className="scroll-mt-28 pt-12 border-t border-[#E3DED4]">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                  2. Autenticación para integraciones autorizadas
                </h2>
                <p className="text-sm sm:text-base text-[#4A4740] leading-relaxed mb-6 max-w-3xl">
                  Las organizaciones con plan corporativo reciben credenciales dedicadas para conectar sistemas externos, ERPs propios o canales de mensajería mediante tokens firmados con vigencia controlada.
                </p>

                <div className="mb-4 border-b border-[#E3DED4]">
                  <div role="tablist" aria-label="Formato de ejemplo" className="nl-tablist gap-2">
                    {(
                      [
                        { id: "curl", label: "cURL" },
                        { id: "ts", label: "TypeScript" },
                        { id: "json", label: "Respuesta JSON" },
                      ] as const
                    ).map((tab) => {
                      const selected = selectedLang === tab.id;
                      return (
                        <button
                          key={tab.id}
                          id={`${baseId}-tab-${tab.id}`}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setSelectedLang(tab.id)}
                          className={`nl-tab px-4 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                            selected ? "text-[#191816] font-semibold" : "text-[#57534B] hover:text-[#191816]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(["curl", "ts", "json"] as const).map((lang) => (
                  <div
                    key={lang}
                    role="tabpanel"
                    aria-labelledby={`${baseId}-tab-${lang}`}
                    hidden={selectedLang !== lang}
                  >
                    <CodeSnippet
                      id={`${baseId}-code-${lang}`}
                      label={AUTH_SNIPPETS[lang].label}
                      code={AUTH_SNIPPETS[lang].code}
                      copyLabel={`Copiar ejemplo ${lang}`}
                    />
                  </div>
                ))}
              </section>

              {/* 3. Integraciones y Webhooks */}
              <section id="integraciones" className="scroll-mt-28 pt-12 border-t border-[#E3DED4]">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                  3. Capacidades de integración y webhooks
                </h2>
                <p className="text-sm sm:text-base text-[#4A4740] leading-relaxed mb-6 max-w-3xl">
                  Los puntos de acceso específicos y las llaves de producción se entregan únicamente bajo acuerdo técnico a cada cliente autorizado. A modo de referencia, este es el contrato general de integración:
                </p>

                <div className="rounded-xl bg-white border border-[#E3DED4] overflow-x-auto mb-8">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F2EFE8] border-b border-[#E3DED4] text-xs font-semibold text-[#57534B]">
                        <th className="py-3 px-4">Método</th>
                        <th className="py-3 px-4">Recurso</th>
                        <th className="py-3 px-4">Seguridad</th>
                        <th className="py-3 px-4">Propósito</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3DED4]">
                      {INTEGRATION_SCOPES.map((ep) => (
                        <tr key={ep.path}>
                          <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#1F4E3D] whitespace-nowrap">
                            {ep.method}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[#191816] whitespace-nowrap">
                            {ep.path}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#57534B] whitespace-nowrap">
                            {ep.auth}
                          </td>
                          <td className="py-3.5 px-4 text-xs sm:text-sm text-[#4A4740]">
                            {ep.desc}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h3 className="text-base font-semibold text-[#191816] mb-3">
                  Formato ilustrativo de evento Webhook
                </h3>
                <CodeSnippet
                  id={`${baseId}-code-webhook`}
                  label="JSON · Notificación de evento"
                  code={WEBHOOK_SNIPPET}
                  copyLabel="Copiar ejemplo de evento webhook"
                />
              </section>

              {/* 4. Estándares DIAN & AGN */}
              <section id="dian-agn" className="scroll-mt-28 pt-12 border-t border-[#E3DED4]">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                  4. Estándares normativos en Colombia
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-6 rounded-xl bg-[#F2EFE8] border border-[#DFD9CE]">
                    <h3 className="text-base font-semibold text-[#191816] mb-2">
                      Facturación y Nómina DIAN (UBL 2.1)
                    </h3>
                    <ul className="space-y-2 text-sm text-[#4A4740] list-disc pl-5 m-0">
                      <li>Construcción XML UBL 2.1 para Factura Electrónica, Notas Crédito/Débito, Documento Soporte y Eventos RADIAN.</li>
                      <li>Cálculo oficial de CUFE, CUDE y CUNE conforme al anexo técnico vigente.</li>
                      <li>Firma digital con certificado autorizado y representación gráfica con código QR verificable.</li>
                    </ul>
                  </div>

                  <div className="p-6 rounded-xl bg-[#F2EFE8] border border-[#DFD9CE]">
                    <h3 className="text-base font-semibold text-[#191816] mb-2">
                      Gestión Documental (Ley 594 / AGN)
                    </h3>
                    <ul className="space-y-2 text-sm text-[#4A4740] list-disc pl-5 m-0">
                      <li>Organización por series y subseries acorde a Tablas de Retención Documental (TRD).</li>
                      <li>Verificación de integridad mediante huella criptográfica por documento radicado.</li>
                      <li>Trazabilidad completa de accesos, aprobaciones y descargas por rol institucional.</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-8 p-6 rounded-xl bg-white border border-[#E3DED4] flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#191816]">
                      ¿Requieres acceso técnico o ficha de seguridad para tu equipo?
                    </p>
                    <p className="text-xs sm:text-sm text-[#57534B] mt-1">
                      Compartimos la guía de integración completa directamente con los responsables autorizados de tu proyecto.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
                    <a
                      href={getWhatsAppUrl("Hola NeuroLabs, solicitamos información técnica para integración")}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-track="cta:whatsapp"
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#191816] text-[#FAF8F4] text-sm font-semibold hover:bg-[#32302C] transition-colors whitespace-nowrap"
                    >
                      <span>Solicitar acceso técnico</span>
                      <ArrowRight aria-hidden="true" className="w-4 h-4" />
                    </a>
                    <a
                      href={getMailtoUrl(BRAND.emails.support, "Acceso Técnico / Integración API — NeuroLabs Tech")}
                      data-track="cta:email_soporte"
                      onClick={() => trackLandingEvent("cta_docs_email_support", "documentacion", "soporte")}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#CEC7BA] text-[#191816] text-sm font-semibold hover:border-[#191816] transition-colors whitespace-nowrap"
                    >
                      <Mail aria-hidden="true" className="w-4 h-4 text-[#1F4E3D]" />
                      <span>Soporte por correo</span>
                    </a>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <AgentDemoWidget />
    </div>
  );
};

export default ApiDocs;
