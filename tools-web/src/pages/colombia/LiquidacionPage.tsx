import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ToolPageShell } from '../../components/ToolPageShell';
import { findPageByPath } from '../../data/toolsCatalog';
import { generateLiquidacionPdf } from '../../lib/colombiaDocsPdf';
import { calcularLiquidacionColombia, type TerminationReason } from '../../lib/laborCalc';
import { formatCOP } from '../../lib/numberToWordsEs';

const TODAY = new Date().toISOString().slice(0, 10);

export function LiquidacionPage() {
  const meta = findPageByPath('/calculadora-liquidacion-colombia');

  const [salarioStr, setSalarioStr] = useState('1750905');
  const [aplicaAuxilio, setAplicaAuxilio] = useState(true);
  const [auxilioStr, setAuxilioStr] = useState('249095');
  const [fechaIngreso, setFechaIngreso] = useState('2026-01-01');
  const [fechaRetiro, setFechaRetiro] = useState(TODAY);
  const [diasPrimaPagadosStr, setDiasPrimaPagadosStr] = useState('0');
  const [diasCesantiasLiqStr, setDiasCesantiasLiqStr] = useState('0');
  const [diasVacTomadasStr, setDiasVacTomadasStr] = useState('0');
  const [motivo, setMotivo] = useState<TerminationReason>('renuncia');
  const [busy, setBusy] = useState(false);

  const input = useMemo(
    () => ({
      salarioMensual: Number(salarioStr.replace(/\D/g, '')) || 0,
      aplicaAuxilio,
      auxilioTransporte: Number(auxilioStr.replace(/\D/g, '')) || 0,
      fechaIngreso,
      fechaRetiro,
      diasPrimaYaPagados: Number(diasPrimaPagadosStr.replace(/\D/g, '')) || 0,
      diasCesantiasYaLiquidadas: Number(diasCesantiasLiqStr.replace(/\D/g, '')) || 0,
      diasVacacionesTomadas: Number(diasVacTomadasStr.replace(/[^\d.]/g, '')) || 0,
      motivo,
    }),
    [
      salarioStr,
      aplicaAuxilio,
      auxilioStr,
      fechaIngreso,
      fechaRetiro,
      diasPrimaPagadosStr,
      diasCesantiasLiqStr,
      diasVacTomadasStr,
      motivo,
    ],
  );

  const result = useMemo(() => calcularLiquidacionColombia(input), [input]);

  const handleDownloadPdf = async () => {
    setBusy(true);
    try {
      await generateLiquidacionPdf(input, result);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolPageShell meta={meta}>
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="liq-sal" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Salario mensual base (COP)
              </label>
              <input
                id="liq-sal"
                type="text"
                inputMode="numeric"
                value={salarioStr}
                onChange={(e) => setSalarioStr(e.target.value.replace(/\D/g, ''))}
                className="nl-input font-mono font-bold"
              />
            </div>

            <div>
              <label htmlFor="liq-aux" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Auxilio de transporte (COP)
              </label>
              <input
                id="liq-aux"
                type="text"
                inputMode="numeric"
                disabled={!aplicaAuxilio}
                value={auxilioStr}
                onChange={(e) => setAuxilioStr(e.target.value.replace(/\D/g, ''))}
                className="nl-input font-mono disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <input
              id="liq-aplica-aux"
              type="checkbox"
              checked={aplicaAuxilio}
              onChange={(e) => setAplicaAuxilio(e.target.checked)}
              className="h-4 w-4 accent-[#0F5132]"
            />
            <label htmlFor="liq-aplica-aux" className="text-sm font-medium text-[#1F2329]">
              Incluir auxilio de transporte (para prima y cesantías)
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="liq-ing" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Fecha de ingreso
              </label>
              <input
                id="liq-ing"
                type="date"
                value={fechaIngreso}
                onChange={(e) => setFechaIngreso(e.target.value)}
                className="nl-input"
              />
            </div>
            <div>
              <label htmlFor="liq-ret" className="mb-1 block text-sm font-semibold text-[#1F2329]">
                Fecha de retiro
              </label>
              <input
                id="liq-ret"
                type="date"
                value={fechaRetiro}
                onChange={(e) => setFechaRetiro(e.target.value)}
                className="nl-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="liq-prima-pag" className="mb-1 block text-xs font-semibold text-[#1F2329]">
                Días prima ya pagados
              </label>
              <input
                id="liq-prima-pag"
                type="text"
                inputMode="numeric"
                value={diasPrimaPagadosStr}
                onChange={(e) => setDiasPrimaPagadosStr(e.target.value.replace(/\D/g, ''))}
                className="nl-input font-mono"
              />
            </div>
            <div>
              <label htmlFor="liq-ces-pag" className="mb-1 block text-xs font-semibold text-[#1F2329]">
                Días cesantías consignados
              </label>
              <input
                id="liq-ces-pag"
                type="text"
                inputMode="numeric"
                value={diasCesantiasLiqStr}
                onChange={(e) => setDiasCesantiasLiqStr(e.target.value.replace(/\D/g, ''))}
                className="nl-input font-mono"
              />
            </div>
            <div>
              <label htmlFor="liq-vac-tom" className="mb-1 block text-xs font-semibold text-[#1F2329]">
                Días vacaciones tomadas
              </label>
              <input
                id="liq-vac-tom"
                type="text"
                inputMode="decimal"
                value={diasVacTomadasStr}
                onChange={(e) => setDiasVacTomadasStr(e.target.value.replace(/[^\d.]/g, ''))}
                className="nl-input font-mono"
              />
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-[#1F2329]">Motivo de terminación del contrato</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3.5 text-sm font-semibold ${
                  motivo === 'renuncia' ? 'border-[#0F5132] bg-[#EAF4EE] text-[#0F5132]' : 'border-[#E5E7EB]'
                }`}
              >
                <input
                  type="radio"
                  name="motivo-retiro"
                  checked={motivo === 'renuncia'}
                  onChange={() => setMotivo('renuncia')}
                  className="accent-[#0F5132]"
                />
                <span>Renuncia voluntaria / Mutuo acuerdo</span>
              </label>
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3.5 text-sm font-semibold ${
                  motivo === 'sin_justa_causa' ? 'border-[#0F5132] bg-[#EAF4EE] text-[#0F5132]' : 'border-[#E5E7EB]'
                }`}
              >
                <input
                  type="radio"
                  name="motivo-retiro"
                  checked={motivo === 'sin_justa_causa'}
                  onChange={() => setMotivo('sin_justa_causa')}
                  className="accent-[#0F5132]"
                />
                <span>Sin justa causa (Art. 64)</span>
              </label>
            </div>
          </fieldset>
        </div>

        <aside aria-label="Resultado de la liquidación" className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm sm:p-8 lg:sticky lg:top-24 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#5B616E]">
                Desglose estimado
              </span>
              <span className="font-mono text-xs font-bold text-[#1F2329]">
                {result.diasTotales} días (base 360)
              </span>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B616E]">Cesantías ({result.diasCesantias} d)</dt>
                <dd className="font-mono font-bold text-[#1F2329]">{formatCOP(result.cesantias)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B616E]">Intereses cesantías (12%)</dt>
                <dd className="font-mono font-bold text-[#1F2329]">{formatCOP(result.interesesCesantias)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B616E]">Prima de servicios ({result.diasPrima} d)</dt>
                <dd className="font-mono font-bold text-[#1F2329]">{formatCOP(result.prima)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B616E]">Vacaciones ({result.diasVacacionesPendientes.toFixed(1)} d)</dt>
                <dd className="font-mono font-bold text-[#1F2329]">{formatCOP(result.vacaciones)}</dd>
              </div>
              {result.indemnizacion > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="font-semibold text-[#0F5132]">Indemnización Art. 64 CST</dt>
                  <dd className="font-mono font-bold text-[#0F5132]">{formatCOP(result.indemnizacion)}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 rounded-xl bg-[#1F2329] p-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-300">Total aproximado</p>
              <p className="mt-1 font-mono text-2xl font-extrabold">{formatCOP(result.total)}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy || result.diasTotales <= 0}
            onClick={handleDownloadPdf}
            className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] transition hover:bg-[#0B3D26] disabled:opacity-50"
          >
            <Download className="h-5 w-5" aria-hidden="true" />
            <span>{busy ? 'Exportando PDF...' : 'Descargar desglose en PDF'}</span>
          </button>
        </aside>
      </div>
    </ToolPageShell>
  );
}
