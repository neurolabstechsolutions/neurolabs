import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  Download, 
  Layers, 
  CheckCircle2, 
  HelpCircle,
  Database
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { 
  generarDatosFormato1001, 
  generarDatosFormato1007, 
  generarDatosFormato1008, 
  generarDatosFormato1009, 
  exportarAFormatoCsv 
} from '../../services/accounting/exogenaExport';

export const ExogenaView: React.FC = () => {
  const { state } = useAppStore();
  const [formatoActivo, setFormatoActivo] = useState<'1001' | '1007' | '1008' | '1009'>('1001');

  const datos1001 = generarDatosFormato1001(state);
  const datos1007 = generarDatosFormato1007(state);
  const datos1008 = generarDatosFormato1008(state);
  const datos1009 = generarDatosFormato1009(state);

  const handleDescargarCsv = () => {
    let contenidoCsv = '';
    let nombreArchivo = '';

    if (formatoActivo === '1001') {
      const cabeceras = [
        'Concepto', 'TipoDoc', 'NumeroDoc', 'DV', 'PrimerApellido', 'SegundoApellido',
        'PrimerNombre', 'OtrosNombres', 'RazonSocial', 'Direccion', 'Depto', 'Municipio',
        'PagoDeducible', 'PagoNoDeducible', 'IvaMayorCosto', 'ReteFuentePracticada', 'ReteFuenteAsumida'
      ];
      contenidoCsv = exportarAFormatoCsv(datos1001, cabeceras);
      nombreArchivo = 'DIAN_Formato_1001_Pagos_y_Retenciones.csv';
    } else if (formatoActivo === '1007') {
      const cabeceras = ['Concepto', 'TipoDoc', 'NumeroDoc', 'DV', 'RazonSocial', 'Pais', 'IngresoBruto', 'Devoluciones'];
      contenidoCsv = exportarAFormatoCsv(datos1007, cabeceras);
      nombreArchivo = 'DIAN_Formato_1007_Ingresos_Propios.csv';
    } else if (formatoActivo === '1008') {
      const cabeceras = ['Concepto', 'TipoDoc', 'NumeroDoc', 'DV', 'RazonSocial', 'Pais', 'SaldoCuentaPorCobrar'];
      contenidoCsv = exportarAFormatoCsv(datos1008, cabeceras);
      nombreArchivo = 'DIAN_Formato_1008_Cuentas_Por_Cobrar.csv';
    } else {
      const cabeceras = ['Concepto', 'TipoDoc', 'NumeroDoc', 'DV', 'RazonSocial', 'Pais', 'SaldoCuentaPorPagar'];
      contenidoCsv = exportarAFormatoCsv(datos1009, cabeceras);
      nombreArchivo = 'DIAN_Formato_1009_Cuentas_Por_Pagar.csv';
    }

    const blob = new Blob([contenidoCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-slate-900" />
            Información Exógena DIAN (Medios Magnéticos)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Generador oficial de los formatos anuales exigidos por la Dirección de Impuestos y Aduanas Nacionales con estructura DIAN para prevalidador.
          </p>
        </div>

        <button
          onClick={handleDescargarCsv}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold rounded-lg shadow-sm transition"
        >
          <Download className="w-4 h-4" />
          <span>Descargar Formato {formatoActivo} (.CSV / Excel)</span>
        </button>
      </div>

      {/* Selector de Formatos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setFormatoActivo('1001')}
          className={`p-4 rounded-xl border text-left transition ${
            formatoActivo === '1001'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="font-mono font-bold text-sm">Formato 1001</span>
          <p className={`text-[11px] mt-1 ${formatoActivo === '1001' ? 'text-slate-300' : 'text-slate-500'}`}>
            Pagos o abonos en cuenta y retenciones en la fuente practicadas
          </p>
        </button>

        <button
          onClick={() => setFormatoActivo('1007')}
          className={`p-4 rounded-xl border text-left transition ${
            formatoActivo === '1007'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="font-mono font-bold text-sm">Formato 1007</span>
          <p className={`text-[11px] mt-1 ${formatoActivo === '1007' ? 'text-slate-300' : 'text-slate-500'}`}>
            Ingresos propios facturados y devoluciones en ventas
          </p>
        </button>

        <button
          onClick={() => setFormatoActivo('1008')}
          className={`p-4 rounded-xl border text-left transition ${
            formatoActivo === '1008'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="font-mono font-bold text-sm">Formato 1008</span>
          <p className={`text-[11px] mt-1 ${formatoActivo === '1008' ? 'text-slate-300' : 'text-slate-500'}`}>
            Saldos de cuentas por cobrar a clientes (Deudores / Cartera)
          </p>
        </button>

        <button
          onClick={() => setFormatoActivo('1009')}
          className={`p-4 rounded-xl border text-left transition ${
            formatoActivo === '1009'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="font-mono font-bold text-sm">Formato 1009</span>
          <p className={`text-[11px] mt-1 ${formatoActivo === '1009' ? 'text-slate-300' : 'text-slate-500'}`}>
            Saldos de cuentas por pagar a proveedores (Pasivos)
          </p>
        </button>
      </div>

      {/* Tabla Vista Previa */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {formatoActivo === '1001' && (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-3">Concepto</th>
                <th className="py-3 px-3">NIT / C.C.</th>
                <th className="py-3 px-3">Beneficiario / Razón Social</th>
                <th className="py-3 px-3">Municipio</th>
                <th className="py-3 px-3 text-right">Pago Deducible</th>
                <th className="py-3 px-3 text-right">ReteFuente</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datos1001.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No hay registros de compras o pagos para el Formato 1001.
                  </td>
                </tr>
              ) : (
                datos1001.map((f, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono font-bold">{f.concepto}</td>
                    <td className="py-2.5 px-3 font-mono">{f.numeroDoc}-{f.dv}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{f.razonSocial}</td>
                    <td className="py-2.5 px-3 text-slate-500">{f.municipio}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      $ {f.pagoDeducible.toLocaleString('es-CO')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-rose-600">
                      $ {f.reteFuentePracticada.toLocaleString('es-CO')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {formatoActivo === '1007' && (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">Concepto</th>
                <th className="py-3 px-4">NIT / C.C.</th>
                <th className="py-3 px-4">Cliente / Adquiriente</th>
                <th className="py-3 px-4 text-right">Ingreso Bruto</th>
                <th className="py-3 px-4 text-right">Devoluciones (Notas Crédito)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datos1007.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No hay registros de ingresos facturados para el Formato 1007.
                  </td>
                </tr>
              ) : (
                datos1007.map((f, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-bold">{f.concepto}</td>
                    <td className="py-2.5 px-4 font-mono">{f.numeroDoc}-{f.dv}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{f.razonSocial}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                      $ {f.ingresoBruto.toLocaleString('es-CO')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-rose-600">
                      $ {f.devoluciones.toLocaleString('es-CO')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {formatoActivo === '1008' && (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">Concepto</th>
                <th className="py-3 px-4">NIT / C.C.</th>
                <th className="py-3 px-4">Cliente Deudor</th>
                <th className="py-3 px-4 text-right">Saldo de Cartera (Por Cobrar)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datos1008.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    No hay cuentas por cobrar pendientes (Cartera al día).
                  </td>
                </tr>
              ) : (
                datos1008.map((f, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-bold">{f.concepto}</td>
                    <td className="py-2.5 px-4 font-mono">{f.numeroDoc}-{f.dv}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{f.razonSocial}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                      $ {f.saldoCuentaPorCobrar.toLocaleString('es-CO')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {formatoActivo === '1009' && (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">Concepto</th>
                <th className="py-3 px-4">NIT / C.C.</th>
                <th className="py-3 px-4">Proveedor Acreedor</th>
                <th className="py-3 px-4 text-right">Saldo de Pasivo (Por Pagar)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datos1009.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    No hay cuentas por pagar pendientes a proveedores.
                  </td>
                </tr>
              ) : (
                datos1009.map((f, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-bold">{f.concepto}</td>
                    <td className="py-2.5 px-4 font-mono">{f.numeroDoc}-{f.dv}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{f.razonSocial}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-rose-600">
                      $ {f.saldoCuentaPorPagar.toLocaleString('es-CO')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
