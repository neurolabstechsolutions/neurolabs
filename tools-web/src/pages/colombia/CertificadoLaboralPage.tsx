import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Download } from 'lucide-react';
import { ToolPageShell } from '../../components/ToolPageShell';
import { findPageByPath } from '../../data/toolsCatalog';
import { generateCertificadoLaboralPdf } from '../../lib/colombiaDocsPdf';
import { setupAccessibleValidation } from '../../lib/formValidation';
import { formatCOP, numeroAPesosLetras } from '../../lib/numberToWordsEs';

const TODAY = new Date().toISOString().slice(0, 10);

export function CertificadoLaboralPage() {
  const meta = findPageByPath('/certificado-laboral-colombia');
  const formRef = useRef<HTMLFormElement>(null);

  const [ciudad, setCiudad] = useState('Bogotá D.C.');
  const [fecha, setFecha] = useState(TODAY);
  const [empresaNombre, setEmpresaNombre] = useState('');
  const [empresaNit, setEmpresaNit] = useState('');
  const [trabajadorNombre, setTrabajadorNombre] = useState('');
  const [trabajadorDocumento, setTrabajadorDocumento] = useState('');
  const [cargo, setCargo] = useState('');
  const [tipoContrato, setTipoContrato] = useState('a término indefinido');
  const [fechaIngreso, setFechaIngreso] = useState('2024-02-01');
  const [vigente, setVigente] = useState(true);
  const [fechaRetiro, setFechaRetiro] = useState(TODAY);
  const [incluirSalario, setIncluirSalario] = useState(true);
  const [salarioStr, setSalarioStr] = useState('2600000');
  const [firmanteNombre, setFirmanteNombre] = useState('Dirección de Talento Humano');
  const [firmanteCargo, setFirmanteCargo] = useState('Gestión Humana');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!formRef.current) return;
    return setupAccessibleValidation(formRef.current);
  }, []);

  const salario = Number(salarioStr.replace(/\D/g, '')) || 0;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.querySelector<HTMLElement>(':invalid')?.focus();
      return;
    }
    setBusy(true);
    try {
      await generateCertificadoLaboralPdf({
        ciudad,
        fecha,
        empresaNombre,
        empresaNit,
        trabajadorNombre,
        trabajadorDocumento,
        cargo,
        tipoContrato,
        fechaIngreso,
        vigente,
        fechaRetiro,
        incluirSalario,
        salario,
        firmanteNombre,
        firmanteCargo,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolPageShell meta={meta}>
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cl-emp" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Empresa empleadora *
              </label>
              <input
                id="cl-emp"
                type="text"
                value={empresaNombre}
                onChange={(e) => setEmpresaNombre(e.target.value)}
                required
                data-error="err-cl-emp"
                className="nl-input"
              />
              <div id="err-cl-emp" className="error-msg">Error: Ingresa el nombre de la empresa.</div>
            </div>
            <div>
              <label htmlFor="cl-nit" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                NIT empresa *
              </label>
              <input
                id="cl-nit"
                type="text"
                value={empresaNit}
                onChange={(e) => setEmpresaNit(e.target.value)}
                required
                data-error="err-cl-nit"
                className="nl-input font-mono"
              />
              <div id="err-cl-nit" className="error-msg">Error: Ingresa el NIT de la empresa.</div>
            </div>
            <div>
              <label htmlFor="cl-trab" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Nombre del trabajador *
              </label>
              <input
                id="cl-trab"
                type="text"
                value={trabajadorNombre}
                onChange={(e) => setTrabajadorNombre(e.target.value)}
                required
                autoComplete="name"
                data-error="err-cl-trab"
                className="nl-input"
              />
              <div id="err-cl-trab" className="error-msg">Error: Ingresa el nombre del trabajador.</div>
            </div>
            <div>
              <label htmlFor="cl-doc" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Cédula / Documento *
              </label>
              <input
                id="cl-doc"
                type="text"
                value={trabajadorDocumento}
                onChange={(e) => setTrabajadorDocumento(e.target.value)}
                required
                data-error="err-cl-doc"
                className="nl-input font-mono"
              />
              <div id="err-cl-doc" className="error-msg">Error: Ingresa el documento de identidad.</div>
            </div>
            <div>
              <label htmlFor="cl-cargo" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Cargo desempeñado *
              </label>
              <input
                id="cl-cargo"
                type="text"
                value={cargo}
                onChange={(e) => setCargo(e.target.value)}
                required
                placeholder="Ej: Auxiliar Contable"
                data-error="err-cl-cargo"
                className="nl-input"
              />
              <div id="err-cl-cargo" className="error-msg">Error: Ingresa el cargo desempeñado.</div>
            </div>
            <div>
              <label htmlFor="cl-contrato" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Tipo de contrato
              </label>
              <select
                id="cl-contrato"
                value={tipoContrato}
                onChange={(e) => setTipoContrato(e.target.value)}
                className="nl-select"
              >
                <option value="a término indefinido">A término indefinido</option>
                <option value="a término fijo">A término fijo</option>
                <option value="por obra o labor">Por obra o labor</option>
                <option value="de prestación de servicios">Prestación de servicios</option>
              </select>
            </div>
            <div>
              <label htmlFor="cl-ingreso" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Fecha de ingreso *
              </label>
              <input
                id="cl-ingreso"
                type="date"
                value={fechaIngreso}
                onChange={(e) => setFechaIngreso(e.target.value)}
                required
                className="nl-input"
              />
            </div>
            <div>
              <label htmlFor="cl-ciudad" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Ciudad de expedición
              </label>
              <input
                id="cl-ciudad"
                type="text"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                className="nl-input"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-[#E5E7EB] pt-4 text-sm">
            <div className="flex items-center gap-2.5">
              <input
                id="cl-vigente"
                type="checkbox"
                checked={vigente}
                onChange={(e) => setVigente(e.target.checked)}
                className="h-4 w-4 accent-[#0F5132]"
              />
              <label htmlFor="cl-vigente" className="font-medium text-[#1F2329]">
                El contrato se encuentra vigente actualmente
              </label>
            </div>

            {!vigente && (
              <div>
                <label htmlFor="cl-retiro" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                  Fecha de terminación
                </label>
                <input
                  id="cl-retiro"
                  type="date"
                  value={fechaRetiro}
                  onChange={(e) => setFechaRetiro(e.target.value)}
                  className="nl-input"
                />
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <input
                id="cl-inc-sal"
                type="checkbox"
                checked={incluirSalario}
                onChange={(e) => setIncluirSalario(e.target.checked)}
                className="h-4 w-4 accent-[#0F5132]"
              />
              <label htmlFor="cl-inc-sal" className="font-medium text-[#1F2329]">
                Incluir salario mensual devengado
              </label>
            </div>

            {incluirSalario && (
              <div>
                <label htmlFor="cl-sal" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                  Salario mensual en COP
                </label>
                <input
                  id="cl-sal"
                  type="text"
                  inputMode="numeric"
                  value={salarioStr}
                  onChange={(e) => setSalarioStr(e.target.value.replace(/\D/g, ''))}
                  className="nl-input font-mono font-bold"
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 border-t border-[#E5E7EB] pt-4 sm:grid-cols-3">
            <div>
              <label htmlFor="cl-firmante" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Nombre quien firma
              </label>
              <input
                id="cl-firmante"
                type="text"
                value={firmanteNombre}
                onChange={(e) => setFirmanteNombre(e.target.value)}
                className="nl-input"
              />
            </div>
            <div>
              <label htmlFor="cl-fcargo" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Cargo quien firma
              </label>
              <input
                id="cl-fcargo"
                type="text"
                value={firmanteCargo}
                onChange={(e) => setFirmanteCargo(e.target.value)}
                className="nl-input"
              />
            </div>
            <div>
              <label htmlFor="cl-fexp" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Fecha expedición
              </label>
              <input
                id="cl-fexp"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="nl-input"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] transition hover:bg-[#0B3D26] disabled:opacity-50"
          >
            <Download className="h-5 w-5" aria-hidden="true" />
            <span>{busy ? 'Generando PDF...' : 'Descargar Certificado Laboral PDF'}</span>
          </button>
        </form>

        <aside aria-label="Hoja tamaño Carta del certificado" className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="aspect-[8.5/11] w-full rounded-lg bg-white p-8 text-xs leading-relaxed text-[#1F2329] shadow-[0_12px_36px_rgba(0,0,0,0.08)] sm:p-10">
            <p className="text-center text-sm font-extrabold uppercase">{empresaNombre || 'EMPRESA EMPLEADORA'}</p>
            <p className="text-center text-[11px] text-[#5B616E]">NIT: {empresaNit || '—'}</p>
            <p className="mt-8 text-center text-xs font-extrabold tracking-widest">CERTIFICA QUE:</p>
            <p className="mt-6 text-[13px] leading-relaxed">
              <strong>{trabajadorNombre.toUpperCase() || 'NOMBRE DEL TRABAJADOR'}</strong>, identificado(a) con documento N.°{' '}
              <span className="font-mono">{trabajadorDocumento || '—'}</span>,{' '}
              {vigente
                ? `labora actualmente en nuestra compañía desde el ${fechaIngreso}`
                : `laboró en nuestra compañía desde el ${fechaIngreso} hasta el ${fechaRetiro}`}
              , desempeñando el cargo de <strong>{cargo || 'Cargo'}</strong>, mediante contrato {tipoContrato}.
            </p>
            {incluirSalario && salario > 0 && (
              <p className="mt-4 text-[13px] leading-relaxed">
                {vigente ? 'Devenga' : 'Devengó'} una asignación básica mensual de{' '}
                <strong className="font-mono text-[#0F5132]">{formatCOP(salario)}</strong> ({numeroAPesosLetras(salario)}).
              </p>
            )}
            <p className="mt-6 text-[11px] text-[#5B616E]">Expedido en {ciudad}, {fecha}.</p>
          </div>
        </aside>
      </div>
    </ToolPageShell>
  );
}
