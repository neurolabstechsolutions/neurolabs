import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Download } from 'lucide-react';
import { ToolPageShell } from '../../components/ToolPageShell';
import { findPageByPath } from '../../data/toolsCatalog';
import { generateCuentaCobroPdf } from '../../lib/colombiaDocsPdf';
import { setupAccessibleValidation } from '../../lib/formValidation';
import { formatCOP, numeroAPesosLetras } from '../../lib/numberToWordsEs';

const TODAY = new Date().toISOString().slice(0, 10);

export function CuentaCobroPage() {
  const meta = findPageByPath('/cuenta-de-cobro-colombia');
  const formRef = useRef<HTMLFormElement>(null);

  const [consecutivo, setConsecutivo] = useState('001');
  const [ciudad, setCiudad] = useState('Bogotá D.C.');
  const [fecha, setFecha] = useState(TODAY);
  const [deudorNombre, setDeudorNombre] = useState('');
  const [deudorNit, setDeudorNit] = useState('');
  const [acreedorNombre, setAcreedorNombre] = useState('');
  const [acreedorDocumento, setAcreedorDocumento] = useState('');
  const [acreedorTelefono, setAcreedorTelefono] = useState('');
  const [acreedorCorreo, setAcreedorCorreo] = useState('');
  const [concepto, setConcepto] = useState('Prestación de servicios profesionales correspondientes al mes en curso.');
  const [valorStr, setValorStr] = useState('1500000');
  const [medioPago, setMedioPago] = useState('Bancolombia Ahorros N.° ... / Nequi ...');
  const [noResponsableIva, setNoResponsableIva] = useState(true);
  const [declaracionArt383, setDeclaracionArt383] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!formRef.current) return;
    return setupAccessibleValidation(formRef.current);
  }, []);

  const valor = Number(valorStr.replace(/\D/g, '')) || 0;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.querySelector<HTMLElement>(':invalid')?.focus();
      return;
    }
    setBusy(true);
    try {
      await generateCuentaCobroPdf({
        consecutivo,
        ciudad,
        fecha,
        deudorNombre,
        deudorNit,
        acreedorNombre,
        acreedorDocumento,
        acreedorTelefono,
        acreedorCorreo,
        concepto,
        valor,
        medioPago,
        declaracionArt383,
        noResponsableIva,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolPageShell meta={meta}>
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6 rounded-2xl bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="cc-num" className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B616E]">
                N.° Cuenta
              </label>
              <input
                id="cc-num"
                type="text"
                inputMode="numeric"
                value={consecutivo}
                onChange={(e) => setConsecutivo(e.target.value)}
                required
                data-error="err-cc-num"
                className="nl-input font-mono"
              />
              <div id="err-cc-num" className="error-msg">Error: Ingresa un número consecutivo.</div>
            </div>
            <div>
              <label htmlFor="cc-ciudad" className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B616E]">
                Ciudad
              </label>
              <input
                id="cc-ciudad"
                type="text"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                required
                autoComplete="address-level2"
                data-error="err-cc-ciudad"
                className="nl-input"
              />
              <div id="err-cc-ciudad" className="error-msg">Error: Indica la ciudad.</div>
            </div>
            <div>
              <label htmlFor="cc-fecha" className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B616E]">
                Fecha
              </label>
              <input
                id="cc-fecha"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
                data-error="err-cc-fecha"
                className="nl-input"
              />
              <div id="err-cc-fecha" className="error-msg">Error: Selecciona la fecha.</div>
            </div>
          </div>

          <fieldset className="space-y-3 border-t border-[#E5E7EB] pt-5">
            <legend className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
              1. Quien paga (Deudor / Empresa)
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cc-deudor" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                  Nombre o Razón Social *
                </label>
                <input
                  id="cc-deudor"
                  type="text"
                  value={deudorNombre}
                  onChange={(e) => setDeudorNombre(e.target.value)}
                  required
                  placeholder="Ej: Comercializadora Andina S.A.S."
                  data-error="err-cc-deudor"
                  className="nl-input"
                />
                <div id="err-cc-deudor" className="error-msg">Error: Ingresa el nombre o razón social del pagador.</div>
              </div>
              <div>
                <label htmlFor="cc-deudor-nit" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                  NIT o Cédula *
                </label>
                <input
                  id="cc-deudor-nit"
                  type="text"
                  value={deudorNit}
                  onChange={(e) => setDeudorNit(e.target.value)}
                  required
                  placeholder="Ej: 901.234.567-8"
                  data-error="err-cc-deudor-nit"
                  className="nl-input font-mono"
                />
                <div id="err-cc-deudor-nit" className="error-msg">Error: Ingresa el NIT o documento del pagador.</div>
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-3 border-t border-[#E5E7EB] pt-5">
            <legend className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
              2. Quien cobra (Prestador del servicio)
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cc-acreedor" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                  Tu nombre completo *
                </label>
                <input
                  id="cc-acreedor"
                  type="text"
                  value={acreedorNombre}
                  onChange={(e) => setAcreedorNombre(e.target.value)}
                  required
                  autoComplete="name"
                  placeholder="Ej: Laura Camila Gómez"
                  data-error="err-cc-acreedor"
                  className="nl-input"
                />
                <div id="err-cc-acreedor" className="error-msg">Error: Ingresa tu nombre completo.</div>
              </div>
              <div>
                <label htmlFor="cc-acreedor-doc" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                  Tu Cédula o RUT *
                </label>
                <input
                  id="cc-acreedor-doc"
                  type="text"
                  value={acreedorDocumento}
                  onChange={(e) => setAcreedorDocumento(e.target.value)}
                  required
                  placeholder="Ej: 1.082.345.678"
                  data-error="err-cc-acreedor-doc"
                  className="nl-input font-mono"
                />
                <div id="err-cc-acreedor-doc" className="error-msg">Error: Ingresa tu cédula o RUT.</div>
              </div>
              <div>
                <label htmlFor="cc-tel" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                  Teléfono / WhatsApp
                </label>
                <input
                  id="cc-tel"
                  type="tel"
                  autoComplete="tel"
                  value={acreedorTelefono}
                  onChange={(e) => setAcreedorTelefono(e.target.value)}
                  placeholder="Ej: 300 123 4567"
                  className="nl-input"
                />
              </div>
              <div>
                <label htmlFor="cc-mail" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                  Correo electrónico
                </label>
                <input
                  id="cc-mail"
                  type="email"
                  autoComplete="email"
                  value={acreedorCorreo}
                  onChange={(e) => setAcreedorCorreo(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  data-error="err-cc-mail"
                  className="nl-input"
                />
                <div id="err-cc-mail" className="error-msg">Error: Ingresa un correo electrónico válido.</div>
              </div>
            </div>
          </fieldset>

          <div className="grid gap-4 border-t border-[#E5E7EB] pt-5 sm:grid-cols-2">
            <div>
              <label htmlFor="cc-valor" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Valor a cobrar en COP *
              </label>
              <input
                id="cc-valor"
                type="text"
                inputMode="numeric"
                value={valorStr}
                onChange={(e) => setValorStr(e.target.value.replace(/\D/g, ''))}
                required
                data-error="err-cc-valor"
                className="nl-input font-mono font-bold"
              />
              <div id="err-cc-valor" className="error-msg">Error: Ingresa el valor en pesos colombianos.</div>
            </div>
            <div>
              <label htmlFor="cc-pago" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Cuenta bancaria / Nequi para el pago
              </label>
              <input
                id="cc-pago"
                type="text"
                value={medioPago}
                onChange={(e) => setMedioPago(e.target.value)}
                className="nl-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cc-concepto" className="mb-1 block text-sm font-semibold text-[#1F2329]">
              Concepto detallado *
            </label>
            <textarea
              id="cc-concepto"
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              required
              data-error="err-cc-concepto"
              className="nl-textarea"
            />
            <div id="err-cc-concepto" className="error-msg">Error: Describe el servicio o concepto cobrado.</div>
          </div>

          <div className="space-y-2.5 pt-1 text-sm">
            <div className="flex items-start gap-2.5">
              <input
                id="cc-no-iva"
                type="checkbox"
                checked={noResponsableIva}
                onChange={(e) => setNoResponsableIva(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#0F5132]"
              />
              <label htmlFor="cc-no-iva" className="text-[#1F2329]">
                Incluir declaración de no responsable de IVA y no obligado a facturar.
              </label>
            </div>
            <div className="flex items-start gap-2.5">
              <input
                id="cc-art383"
                type="checkbox"
                checked={declaracionArt383}
                onChange={(e) => setDeclaracionArt383(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#0F5132]"
              />
              <label htmlFor="cc-art383" className="text-[#1F2329]">
                Incluir constancia para retención en la fuente Art. 383 E.T.
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] transition hover:bg-[#0B3D26] disabled:opacity-50"
          >
            <Download className="h-5 w-5" aria-hidden="true" />
            <span>{busy ? 'Generando PDF...' : 'Descargar Cuenta de Cobro PDF'}</span>
          </button>
        </form>

        <aside aria-label="Hoja tamaño Carta en vivo" className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="aspect-[8.5/11] w-full rounded-lg bg-white p-7 text-xs leading-relaxed text-[#1F2329] shadow-[0_12px_36px_rgba(0,0,0,0.08)] sm:p-9">
            <div className="flex justify-between text-[11px] text-[#5B616E]">
              <span>{ciudad || 'Colombia'}, {fecha}</span>
              <span className="font-mono font-semibold">N.° {consecutivo || '001'}</span>
            </div>
            <p className="mt-6 text-center text-base font-extrabold tracking-wide">CUENTA DE COBRO</p>
            <p className="mt-5 text-center text-sm font-bold uppercase">{deudorNombre || 'EMPRESA PAGADORA'}</p>
            <p className="text-center text-[11px] text-[#5B616E]">NIT / C.C.: {deudorNit || '—'}</p>
            <p className="mt-4 text-center text-[11px] font-bold tracking-wider">DEBE A:</p>
            <p className="mt-1 text-center text-sm font-bold uppercase">{acreedorNombre || 'TU NOMBRE COMPLETO'}</p>
            <p className="text-center text-[11px] text-[#5B616E]">C.C. / NIT: {acreedorDocumento || '—'}</p>

            <div className="mt-6 rounded-lg bg-[#F5F6FA] p-4">
              <div className="flex items-center justify-between">
                <span className="font-bold">LA SUMA DE:</span>
                <span className="font-mono text-base font-extrabold text-[#0F5132]">{formatCOP(valor)}</span>
              </div>
              <p className="mt-1 text-[10.5px] font-medium text-[#5B616E]">{numeroAPesosLetras(valor)}</p>
            </div>

            <p className="mt-5 font-bold">POR CONCEPTO DE:</p>
            <p className="mt-1 text-[#374151]">{concepto}</p>
            {medioPago && (
              <p className="mt-4 text-[11px] text-[#5B616E]">
                <strong>Datos de pago:</strong> {medioPago}
              </p>
            )}
          </div>
        </aside>
      </div>
    </ToolPageShell>
  );
}
