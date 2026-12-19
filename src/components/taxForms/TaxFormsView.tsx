import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  Printer, 
  Calendar, 
  Building2, 
  ShieldCheck, 
  FileText, 
  TrendingUp, 
  Download,
  AlertCircle
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { 
  calcularFormulario300Iva, 
  calcularFormulario350ReteFuente, 
  calcularIcaMunicipal 
} from '../../services/accounting/taxFormsEngine';

export const TaxFormsView: React.FC = () => {
  const { state } = useAppStore();
  const [formActivo, setFormActivo] = useState<'300_IVA' | '350_RETEFUENTE' | 'ICA'>('300_IVA');
  const [periodoBimestre, setPeriodoBimestre] = useState<number>(1);
  const [periodoMes, setPeriodoMes] = useState<number>(2);
  const [anoGravable, setAnoGravable] = useState<number>(2026);

  const form300 = calcularFormulario300Iva(state, periodoBimestre, anoGravable);
  const form350 = calcularFormulario350ReteFuente(state, periodoMes, anoGravable);
  const formIca = calcularIcaMunicipal(state, periodoBimestre, anoGravable);

  const bimestresNombres = [
    '1 (Enero - Febrero)',
    '2 (Marzo - Abril)',
    '3 (Mayo - Junio)',
    '4 (Julio - Agosto)',
    '5 (Septiembre - Octubre)',
    '6 (Noviembre - Diciembre)',
  ];

  const mesesNombres = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  return (
    <div className="space-y-6">
      {/* Selector de Formularios Oficiales */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFormActivo('300_IVA')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              formActivo === '300_IVA'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Formulario DIAN 300 (IVA)
          </button>

          <button
            onClick={() => setFormActivo('350_RETEFUENTE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              formActivo === '350_RETEFUENTE'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            Formulario DIAN 350 (ReteFuente)
          </button>

          <button
            onClick={() => setFormActivo('ICA')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              formActivo === 'ICA'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            ICA Sitionuevo (CIIU 6201)
          </button>
        </div>

        {/* Controles de Periodo */}
        <div className="flex items-center gap-3">
          {formActivo === '300_IVA' && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Bimestre:</span>
              <select
                value={periodoBimestre}
                onChange={(e) => setPeriodoBimestre(Number(e.target.value))}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 font-bold"
              >
                {bimestresNombres.map((nom, idx) => (
                  <option key={idx + 1} value={idx + 1}>{nom}</option>
                ))}
              </select>
            </div>
          )}

          {formActivo === '350_RETEFUENTE' && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Mes Gravable:</span>
              <select
                value={periodoMes}
                onChange={(e) => setPeriodoMes(Number(e.target.value))}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 font-bold"
              >
                {mesesNombres.map((nom, idx) => (
                  <option key={idx + 1} value={idx + 1}>{nom}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Año:</span>
            <select
              value={anoGravable}
              onChange={(e) => setAnoGravable(Number(e.target.value))}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 font-bold font-mono"
            >
              <option value="2025">2025</option>
              <option value="2026">2026</option>
            </select>
          </div>

          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            Imprimir Borrador
          </button>
        </div>
      </div>

      {/* Cabecera DIAN del Borrador Oficial */}
      <div className="bg-white border-2 border-slate-900 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b-2 border-slate-900 gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-slate-900 text-white font-black flex items-center justify-center text-xl shrink-0">
              DIAN
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest font-bold text-slate-500">República de Colombia • DIAN</p>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                {formActivo === '300_IVA' && `Formulario 300: Declaración del Impuesto sobre las Ventas (IVA)`}
                {formActivo === '350_RETEFUENTE' && `Formulario 350: Declaración Mensual de Retenciones en la Fuente`}
                {formActivo === 'ICA' && `Declaración Anual de Industria y Comercio - Alcaldía de Sitionuevo`}
              </h2>
              <p className="text-xs text-slate-600 font-medium mt-0.5">
                Borrador generado automáticamente a partir del Libro Mayor y Comprobantes Fiscales
              </p>
            </div>
          </div>

          <div className="text-right font-mono bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
            <p className="text-slate-400 text-[10px] font-bold uppercase">Año Gravable</p>
            <p className="font-black text-slate-900 text-base">{anoGravable}</p>
            <p className="text-slate-600 font-semibold text-[11px]">
              {formActivo === '300_IVA' && `Periodo Bimestre 0${periodoBimestre}`}
              {formActivo === '350_RETEFUENTE' && `Periodo Mes 0${periodoMes}`}
              {formActivo === 'ICA' && `CIIU 6201 • 5.4 ‰`}
            </p>
          </div>
        </div>

        {/* Identificación del Contribuyente */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-mono">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">5. NIT del Declarante:</span>
            <span className="font-bold text-slate-900">{state.empresa.nit}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">6. DV:</span>
            <span className="font-bold text-slate-900">{state.empresa.dv}</span>
          </div>
          <div className="md:col-span-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">11. Razón Social:</span>
            <span className="font-bold text-slate-900 font-sans">{state.empresa.razonSocial}</span>
          </div>
        </div>

        {/* 1. FORMULARIO 300: IVA BIMESTRAL */}
        {formActivo === '300_IVA' && (
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-xs text-slate-700 uppercase">
                Sección 1: Ingresos por Operaciones Gravadas y Excluidas
              </div>
              <div className="divide-y divide-slate-100 text-xs font-mono">
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">27. Ingresos brutos gravados a la tarifa general (19%)</span>
                  <span className="font-bold text-slate-900">${form300.ingresosBrutosTarifaGeneral.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">34. Ingresos por operaciones no gravadas o excluidas</span>
                  <span className="font-bold text-slate-900">${form300.ingresosExcluidos.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center bg-slate-50 font-bold text-slate-900">
                  <span>41. Total Ingresos Brutos (Suma 27 + 34)</span>
                  <span>${form300.totalIngresosBrutos.toLocaleString('es-CO')}</span>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-xs text-slate-700 uppercase">
                Sección 2: Liquidación del Impuesto Generado y Descontable
              </div>
              <div className="divide-y divide-slate-100 text-xs font-mono">
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">59. Impuesto generado a la tarifa general (19%)</span>
                  <span className="font-bold text-slate-900">${form300.ivaGenerado19.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center bg-slate-50 font-bold text-slate-900">
                  <span>64. Total Impuesto Generado</span>
                  <span>${form300.totalIvaGenerado.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">67. IVA descontable por compras y servicios nacionales gravados</span>
                  <span className="font-bold text-slate-900">${form300.ivaDescontableCompras.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center bg-slate-50 font-bold text-slate-900">
                  <span>78. Total Impuestos Descontables</span>
                  <span>${form300.totalIvaDescontable.toLocaleString('es-CO')}</span>
                </div>
              </div>
            </div>

            {/* Total a Pagar o Saldo a Favor */}
            <div className="bg-slate-900 text-white rounded-xl p-5 flex items-center justify-between font-mono">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold">Renglón 82 • DIAN</p>
                <p className="text-sm font-bold mt-0.5">Saldo a Pagar por el Periodo Fiscal</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black">${form300.saldoAPagar.toLocaleString('es-CO')}</span>
              </div>
            </div>
          </div>
        )}

        {/* 2. FORMULARIO 350: RETENCIÓN EN LA FUENTE */}
        {formActivo === '350_RETEFUENTE' && (
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-xs text-slate-700 uppercase">
                Retenciones a Título de Renta
              </div>
              <div className="divide-y divide-slate-100 text-xs font-mono">
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">31. Rentas de trabajo (Base: ${form350.baseRentasTrabajo.toLocaleString('es-CO')})</span>
                  <span className="font-bold text-slate-900">${form350.retencionRentasTrabajo.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">34. Honorarios profesionales (Base: ${form350.baseHonorarios.toLocaleString('es-CO')})</span>
                  <span className="font-bold text-slate-900">${form350.retencionHonorarios.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">37. Servicios técnicos y cloud (Base: ${form350.baseServicios.toLocaleString('es-CO')})</span>
                  <span className="font-bold text-slate-900">${form350.retencionServicios.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">48. Compras generales (Base: ${form350.baseCompras.toLocaleString('es-CO')})</span>
                  <span className="font-bold text-slate-900">${form350.retencionCompras.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center bg-slate-50 font-bold text-slate-900">
                  <span>68. Total Retenciones a Título de Renta</span>
                  <span>${form350.totalRetencionesRenta.toLocaleString('es-CO')}</span>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-xs text-slate-700 uppercase">
                Retenciones a Título de IVA (ReteIVA)
              </div>
              <div className="divide-y divide-slate-100 text-xs font-mono">
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">75. Retención en la fuente por IVA practicada a proveedores (15%)</span>
                  <span className="font-bold text-slate-900">${form350.retencionIva.toLocaleString('es-CO')}</span>
                </div>
              </div>
            </div>

            {/* Total ReteFuente */}
            <div className="bg-slate-900 text-white rounded-xl p-5 flex items-center justify-between font-mono">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold">Renglón 84 • DIAN</p>
                <p className="text-sm font-bold mt-0.5">Total Retenciones por Pagar a la DIAN</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black">${form350.totalAPagarDian.toLocaleString('es-CO')}</span>
              </div>
            </div>
          </div>
        )}

        {/* 3. FORMULARIO ICA SITIONUEVO */}
        {formActivo === 'ICA' && (
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-xs text-slate-700 uppercase">
                Impuesto de Industria y Comercio - Municipio de Sitionuevo (Magdalena)
              </div>
              <div className="divide-y divide-slate-100 text-xs font-mono">
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">Ingresos Brutos en Sitionuevo (CIIU 6201)</span>
                  <span className="font-bold text-slate-900">${formIca.ingresosBrutosMunicipio.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">Base Gravable Neta ICA</span>
                  <span className="font-bold text-slate-900">${formIca.baseGravable.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">Tarifa Municipal por Mil (5.4 ‰)</span>
                  <span className="font-bold text-slate-900">5.40 ‰</span>
                </div>
                <div className="p-3 flex justify-between items-center bg-slate-50 font-bold text-slate-900">
                  <span>Impuesto de Industria y Comercio Liquidado</span>
                  <span>${formIca.impuestoIcaLiquidado.toLocaleString('es-CO')}</span>
                </div>
                <div className="p-3 flex justify-between items-center hover:bg-slate-50">
                  <span className="text-slate-700">Sobretasa Bomberil (5%)</span>
                  <span className="font-bold text-slate-900">${formIca.sobretasaBomberil.toLocaleString('es-CO')}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 text-white rounded-xl p-5 flex items-center justify-between font-mono">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold">Secretaría de Hacienda Municipal</p>
                <p className="text-sm font-bold mt-0.5">Total Impuesto ICA a Declarar</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black">${formIca.totalPagarIca.toLocaleString('es-CO')}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
