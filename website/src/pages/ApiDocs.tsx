import { useId, useRef, useState } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { AgentDemoWidget } from "@/components/landing/AgentDemoWidget";
import { getWhatsAppUrl } from "@/lib/brand";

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
    label: "cURL · Autenticación multi-empresa",
    code: `curl -X POST https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{
    "nit": "902100749",
    "username": "admin",
    "password": "tu_password"
  }'`,
  },
  ts: {
    label: "TypeScript · Consulta de registros sincronizados",
    code: `const res = await fetch(
  "https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev/sync/pull",
  {
    headers: {
      Authorization: \`Bearer \${jwtToken}\`,
    },
  }
);
const { empresa, registros } = await res.json();`,
  },
  json: {
    label: "JSON · Respuesta de sesión verificada",
    code: `{
  "ok": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "empresa": {
    "id": "emp-902100749",
    "nit": "902100749",
    "razonSocial": "NEUROLABS TECH SOLUTIONS S.A.S.",
    "plan": "EMPRESARIAL",
    "estado": "ACTIVO"
  }
}`,
  },
};

const TELEMETRY_SNIPPET = `POST https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev/public/web-hit
Content-Type: text/plain;charset=UTF-8

{
  "siteId": "neurolabs-web",
  "ruta": "/portfolio",
  "evento": "pageview",
  "referrer": "https://google.com"
}`;

const ENDPOINTS = [
  { method: "GET", path: "/health", auth: "Público", desc: "Verifica disponibilidad de Cloudflare Worker y latencia hacia Neon PostgreSQL." },
  { method: "POST", path: "/auth/login", auth: "NIT + PBKDF2", desc: "Autentica un usuario de la empresa y emite un JWT firmado con HS256 y versión de token." },
  { method: "GET", path: "/sync/pull", auth: "Bearer JWT", desc: "Descarga el estado contable, configuración DIAN y registros de la empresa autorizada." },
  { method: "POST", path: "/sync/push", auth: "Bearer JWT", desc: "Sincroniza facturas, asientos, tesorería y terceros en PostgreSQL JSONB." },
  { method: "POST", path: "/public/web-hit", auth: "Público (Edge)", desc: "Registra visitas agregadas por ruta, país (request.cf) y señales CTA sin cookies." },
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
              Documentación Técnica
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#191816] tracking-[-0.02em] leading-[1.08] mb-5 max-w-3xl">
              Arquitectura, sincronización en la nube y estándares DIAN.
            </h1>
            <p className="text-base sm:text-lg text-[#57534B] max-w-2xl leading-relaxed">
              Guía técnica de cómo operan las plataformas de NeuroLabs sobre Cloudflare Workers, Neon PostgreSQL, escritorio Windows y normativa electrónica colombiana.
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
                  1. Arquitectura
                </a>
                <a href="#autenticacion" className="px-3.5 py-2 text-sm font-medium text-[#57534B] hover:text-[#191816] hover:bg-[#F2EFE8]/60 rounded-lg whitespace-nowrap transition-colors">
                  2. Autenticación y Sync
                </a>
                <a href="#endpoints" className="px-3.5 py-2 text-sm font-medium text-[#57534B] hover:text-[#191816] hover:bg-[#F2EFE8]/60 rounded-lg whitespace-nowrap transition-colors">
                  3. Endpoints Cloud
                </a>
                <a href="#dian-agn" className="px-3.5 py-2 text-sm font-medium text-[#57534B] hover:text-[#191816] hover:bg-[#F2EFE8]/60 rounded-lg whitespace-nowrap transition-colors">
                  4. Estándares DIAN y AGN
                </a>
              </nav>
            </aside>

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-16">
              {/* 1. Arquitectura */}
              <section id="arquitectura" className="scroll-mt-28">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                  1. Arquitectura en tres capas
                </h2>
                <p className="text-sm sm:text-base text-[#4A4740] leading-relaxed mb-8 max-w-3xl">
                  Nuestros sistemas separan la interfaz de usuario, la lógica contable/normativa y el almacenamiento aislado por empresa para funcionar tanto en red local como sincronizados 24/7 en la nube.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="p-6 rounded-xl bg-white border border-[#E3DED4]">
                    <p className="text-xs font-medium text-[#1F4E3D] mb-2">Capa 01 · Cliente</p>
                    <h3 className="text-base font-semibold text-[#191816] mb-2">React + Electron</h3>
                    <p className="text-sm text-[#57534B] leading-relaxed">
                      Interfaz web y aplicación de escritorio Windows con operación local inmediata y firma criptográfica nativa en Node.js.
                    </p>
                  </div>
                  <div className="p-6 rounded-xl bg-white border border-[#E3DED4]">
                    <p className="text-xs font-medium text-[#1F4E3D] mb-2">Capa 02 · Edge API</p>
                    <h3 className="text-base font-semibold text-[#191816] mb-2">Cloudflare Workers</h3>
                    <p className="text-sm text-[#57534B] leading-relaxed">
                      Rutas REST rápidas sin servidores que mantener, validación JWT y recolección ligera de visitas web.
                    </p>
                  </div>
                  <div className="p-6 rounded-xl bg-white border border-[#E3DED4]">
                    <p className="text-xs font-medium text-[#1F4E3D] mb-2">Capa 03 · Datos</p>
                    <h3 className="text-base font-semibold text-[#191816] mb-2">Neon PostgreSQL</h3>
                    <p className="text-sm text-[#57534B] leading-relaxed">
                      Persistencia multi-empresa aislada por <code className="font-mono text-xs">empresa_id</code> con soporte de respaldos completos en JSON.
                    </p>
                  </div>
                </div>
              </section>

              {/* 2. Autenticación y ejemplos */}
              <section id="autenticacion" className="scroll-mt-28 pt-12 border-t border-[#E3DED4]">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                  2. Autenticación y sincronización multi-empresa
                </h2>
                <p className="text-sm sm:text-base text-[#4A4740] leading-relaxed mb-6 max-w-3xl">
                  Cada empresa se identifica por su NIT y autentica usuarios mediante hash PBKDF2 (SHA-256 con sal única). El servidor emite un token JWT HS256 vinculado a <code className="font-mono text-xs">token_version</code>, lo que permite revocar sesiones remotamente desde el panel de control.
                </p>

                {/* Accessible Tabs */}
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

              {/* 3. Endpoints */}
              <section id="endpoints" className="scroll-mt-28 pt-12 border-t border-[#E3DED4]">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                  3. Endpoints principales del Worker
                </h2>
                <p className="text-sm sm:text-base text-[#4A4740] leading-relaxed mb-6 max-w-3xl">
                  URL base en producción:{" "}
                  <code className="font-mono text-xs bg-[#F2EFE8] px-2 py-1 rounded border border-[#E3DED4]">
                    https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev
                  </code>
                </p>

                <div className="rounded-xl bg-white border border-[#E3DED4] overflow-x-auto mb-8">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F2EFE8] border-b border-[#E3DED4] text-xs font-semibold text-[#57534B]">
                        <th className="py-3 px-4">Método</th>
                        <th className="py-3 px-4">Ruta</th>
                        <th className="py-3 px-4">Acceso</th>
                        <th className="py-3 px-4">Descripción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3DED4]">
                      {ENDPOINTS.map((ep) => (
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
                  Ejemplo de telemetría web sin cookies
                </h3>
                <CodeSnippet
                  id={`${baseId}-code-telemetry`}
                  label="HTTP · Registro ligero de demanda"
                  code={TELEMETRY_SNIPPET}
                  copyLabel="Copiar ejemplo de telemetría web"
                />
              </section>

              {/* 4. Estándares DIAN & AGN */}
              <section id="dian-agn" className="scroll-mt-28 pt-12 border-t border-[#E3DED4]">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#191816] mb-4">
                  4. Cumplimiento DIAN UBL 2.1 y Gestión Documental AGN
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-6 rounded-xl bg-[#F2EFE8] border border-[#DFD9CE]">
                    <h3 className="text-base font-semibold text-[#191816] mb-2">
                      Facturación y Nómina DIAN
                    </h3>
                    <ul className="space-y-2 text-sm text-[#4A4740] list-disc pl-5 m-0">
                      <li>Generación XML UBL 2.1 (Factura, Nota Crédito/Débito, Documento Soporte y RADIAN).</li>
                      <li>Cálculo oficial <code className="font-mono text-xs">SHA-384</code> de CUFE, CUDE, CUNE y <code className="font-mono text-xs">SoftwareSecurityCode</code>.</li>
                      <li>Firma <code className="font-mono text-xs">XAdES-BES</code> con certificado <code className="font-mono text-xs">.p12</code> y envío SOAP WS-Security desde Electron.</li>
                    </ul>
                  </div>

                  <div className="p-6 rounded-xl bg-[#F2EFE8] border border-[#DFD9CE]">
                    <h3 className="text-base font-semibold text-[#191816] mb-2">
                      Custodia Documental (Ley 594 / 2000)
                    </h3>
                    <ul className="space-y-2 text-sm text-[#4A4740] list-disc pl-5 m-0">
                      <li>Estructura jerárquica de series y subseries acorde a Tablas de Retención Documental (TRD).</li>
                      <li>Huella criptográfica <code className="font-mono text-xs">SHA-256</code> por cada documento radicado.</li>
                      <li>Bitácora de auditoría por usuario, rol y dependencia institucional.</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-8 p-6 rounded-xl bg-white border border-[#E3DED4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#191816]">
                      ¿Necesitas integrar el ERP, los agentes o el módulo documental con tus sistemas?
                    </p>
                    <p className="text-xs sm:text-sm text-[#57534B] mt-1">
                      Nuestro equipo revisa tu arquitectura y te acompaña en el despliegue.
                    </p>
                  </div>
                  <a
                    href={getWhatsAppUrl("Hola NeuroLabs, tengo una consulta técnica sobre integración")}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="cta:whatsapp"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#191816] text-[#FAF8F4] text-sm font-semibold hover:bg-[#32302C] transition-colors whitespace-nowrap"
                  >
                    <span>Hablar con ingeniería</span>
                    <ArrowRight aria-hidden="true" className="w-4 h-4" />
                  </a>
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
