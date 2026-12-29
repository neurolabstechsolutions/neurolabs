import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Download } from 'lucide-react';
import { ToolPageShell } from '../../components/ToolPageShell';
import { findPageByPath } from '../../data/toolsCatalog';
import { generateDerechoPeticionPdf } from '../../lib/colombiaDocsPdf';
import { setupAccessibleValidation } from '../../lib/formValidation';

const TODAY = new Date().toISOString().slice(0, 10);

export function DerechoPeticionPage() {
  const meta = findPageByPath('/derecho-de-peticion-colombia');
  const formRef = useRef<HTMLFormElement>(null);

  const [ciudad, setCiudad] = useState('Santa Marta');
  const [fecha, setFecha] = useState(TODAY);
  const [entidadDestino, setEntidadDestino] = useState('');
  const [referencia, setReferencia] = useState('Solicitud de información y corrección formal');
  const [peticionarioNombre, setPeticionarioNombre] = useState('');
  const [peticionarioDocumento, setPeticionarioDocumento] = useState('');
  const [hechos, setHechos] = useState('1. El día __ ocurrió ...\n2. A la fecha no se ha recibido solución definitiva.');
  const [peticiones, setPeticiones] = useState('1. Solicito respetuosamente ...\n2. Copia de los soportes correspondientes.');
  const [anexos, setAnexos] = useState('Copia de documento de identidad y soportes adjuntos.');
  const [correoNotificacion, setCorreoNotificacion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!formRef.current) return;
    return setupAccessibleValidation(formRef.current);
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.querySelector<HTMLElement>(':invalid')?.focus();
      return;
    }
    setBusy(true);
    try {
      await generateDerechoPeticionPdf({
        ciudad,
        fecha,
        entidadDestino,
        referencia,
        peticionarioNombre,
        peticionarioDocumento,
        hechos,
        peticiones,
        anexos,
        correoNotificacion,
        telefono,
        direccion,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolPageShell meta={meta}>
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4 rounded-2xl bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="dp-ciudad" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Ciudad *
              </label>
              <input
                id="dp-ciudad"
                type="text"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                required
                data-error="err-dp-ciudad"
                className="nl-input"
              />
              <div id="err-dp-ciudad" className="error-msg">Error: Ingresa la ciudad.</div>
            </div>
            <div>
              <label htmlFor="dp-fecha" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Fecha *
              </label>
              <input
                id="dp-fecha"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
                className="nl-input"
              />
            </div>
            <div>
              <label htmlFor="dp-entidad" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Entidad / Empresa *
              </label>
              <input
                id="dp-entidad"
                type="text"
                value={entidadDestino}
                onChange={(e) => setEntidadDestino(e.target.value)}
                required
                placeholder="Ej: EPS / Banco / Alcaldía"
                data-error="err-dp-entidad"
                className="nl-input"
              />
              <div id="err-dp-entidad" className="error-msg">Error: Indica la entidad o empresa destinataria.</div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="dp-nombre" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Tu nombre completo *
              </label>
              <input
                id="dp-nombre"
                type="text"
                value={peticionarioNombre}
                onChange={(e) => setPeticionarioNombre(e.target.value)}
                required
                autoComplete="name"
                data-error="err-dp-nombre"
                className="nl-input"
              />
              <div id="err-dp-nombre" className="error-msg">Error: Ingresa tu nombre completo.</div>
            </div>
            <div>
              <label htmlFor="dp-doc" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Cédula / NIT *
              </label>
              <input
                id="dp-doc"
                type="text"
                value={peticionarioDocumento}
                onChange={(e) => setPeticionarioDocumento(e.target.value)}
                required
                data-error="err-dp-doc"
                className="nl-input font-mono"
              />
              <div id="err-dp-doc" className="error-msg">Error: Ingresa tu número de documento.</div>
            </div>
          </div>

          <div>
            <label htmlFor="dp-ref" className="mb-1 block text-sm font-semibold text-[#1F2329]">
              Asunto o referencia *
            </label>
            <input
              id="dp-ref"
              type="text"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              required
              data-error="err-dp-ref"
              className="nl-input"
            />
            <div id="err-dp-ref" className="error-msg">Error: Escribe un asunto claro para el radicado.</div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="dp-hechos" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                I. Hechos (numerados) *
              </label>
              <textarea
                id="dp-hechos"
                rows={5}
                value={hechos}
                onChange={(e) => setHechos(e.target.value)}
                required
                data-error="err-dp-hechos"
                className="nl-textarea"
              />
              <div id="err-dp-hechos" className="error-msg">Error: Describe brevemente los hechos.</div>
            </div>
            <div>
              <label htmlFor="dp-peticiones" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                II. Peticiones concretas *
              </label>
              <textarea
                id="dp-peticiones"
                rows={5}
                value={peticiones}
                onChange={(e) => setPeticiones(e.target.value)}
                required
                data-error="err-dp-peticiones"
                className="nl-textarea"
              />
              <div id="err-dp-peticiones" className="error-msg">Error: Indica qué solicitas exactamente.</div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="dp-correo" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Correo notificación *
              </label>
              <input
                id="dp-correo"
                type="email"
                value={correoNotificacion}
                onChange={(e) => setCorreoNotificacion(e.target.value)}
                required
                autoComplete="email"
                data-error="err-dp-correo"
                className="nl-input"
              />
              <div id="err-dp-correo" className="error-msg">Error: Ingresa un correo válido.</div>
            </div>
            <div>
              <label htmlFor="dp-tel" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Teléfono
              </label>
              <input
                id="dp-tel"
                type="tel"
                autoComplete="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="nl-input"
              />
            </div>
            <div>
              <label htmlFor="dp-dir" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Dirección (opcional)
              </label>
              <input
                id="dp-dir"
                type="text"
                autoComplete="street-address"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                className="nl-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dp-anexos" className="mb-1 block text-sm font-semibold text-[#1F2329]">
              Anexos / pruebas adjuntas
            </label>
            <input
              id="dp-anexos"
              type="text"
              value={anexos}
              onChange={(e) => setAnexos(e.target.value)}
              className="nl-input"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] transition hover:bg-[#0B3D26] disabled:opacity-50"
          >
            <Download className="h-5 w-5" aria-hidden="true" />
            <span>{busy ? 'Generando PDF...' : 'Descargar Derecho de Petición PDF'}</span>
          </button>
        </form>

        <aside aria-label="Vista previa Derecho de Petición" className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="aspect-[8.5/11] w-full rounded-lg bg-white p-7 text-[11.5px] leading-relaxed text-[#1F2329] shadow-[0_12px_36px_rgba(0,0,0,0.08)] sm:p-9">
            <p className="text-[#5B616E]">{ciudad || 'Colombia'}, {fecha}</p>
            <p className="mt-4">Señores</p>
            <p className="font-extrabold uppercase">{entidadDestino || 'ENTIDAD DESTINATARIA'}</p>
            <p>E. S. D.</p>

            <p className="mt-4 font-bold">
              ASUNTO: DERECHO DE PETICIÓN (Art. 23 C.P. y Ley 1755 de 2015) — {referencia}
            </p>

            <p className="mt-3 text-[#374151]">
              Yo, <strong>{peticionarioNombre || 'El Peticionario'}</strong>, identificado(a) con documento N.°{' '}
              <span className="font-mono">{peticionarioDocumento || '—'}</span>, en ejercicio del Art. 23 C.P., presento:
            </p>

            <p className="mt-3 font-bold">I. HECHOS</p>
            <p className="whitespace-pre-line text-[#374151]">{hechos}</p>

            <p className="mt-3 font-bold">II. PETICIONES</p>
            <p className="whitespace-pre-line text-[#374151]">{peticiones}</p>

            {correoNotificacion && (
              <p className="mt-4 text-[11px] text-[#5B616E]">
                <strong>Notificaciones:</strong> {correoNotificacion}
              </p>
            )}
          </div>
        </aside>
      </div>
    </ToolPageShell>
  );
}
