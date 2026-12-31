import React, { useState } from 'react';
import {
  MapPin,
  Receipt,
  Upload,
  CheckCircle2,
  AlertCircle,
  Calculator,
  Building,
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { crearEstadoPublicoInicial } from '../../db/publicCatalogs';
import { TipoRentaMunicipal } from '../../types/publicSector';

const fmt = (n: number) => `$${Math.round(n).toLocaleString('es-CO')}`;

const EJEMPLO_ASOBANCARIA = `0100000000090210074920261219
064774500001000012000150000000125000000PREDIAL
0610800225320000000000000000085000000ICA
0610806710230000000000000000032000000ESTAMPILL`;

export const MunicipalTaxesView: React.FC = () => {
  const {
    state,
    guardarPredioCatastral,
    registrarLiquidacionRenta,
    importarArchivoAsobancaria,
  } = useAppStore();

  const pub = state.publicSector || crearEstadoPublicoInicial();
  const [subTab, setSubTab] = useState<'predial' | 'rentas' | 'asobancaria'>('predial');
  const [alerta, setAlerta] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);

  // Predio IGAC
  const [codCatastral, setCodCatastral] = useState('');
  const [matricula, setMatricula] = useState('');
  const [propDoc, setPropDoc] = useState('');
  const [propNombre, setPropNombre] = useState('');
  const [dirPredio, setDirPredio] = useState('');
  const [destino, setDestino] = useState<'RESIDENCIAL' | 'COMERCIAL' | 'INDUSTRIAL' | 'RURAL_AGROPECUARIO' | 'LOTE'>('RESIDENCIAL');
  const [avaluo, setAvaluo] = useState('');
  const [tarifaMil, setTarifaMil] = useState('6.5');

  // Liquidación Predial
  const [predioSelId, setPredioSelId] = useState('');
  const [descProntoPct, setDescProntoPct] = useState('10');
  const [moraValor, setMoraValor] = useState('0');
  const [esAcuerdo, setEsAcuerdo] = useState(false);

  // Otras Rentas / ICA
  const [tipoRenta, setTipoRenta] = useState<TipoRentaMunicipal>('ICA');
  const [contribDoc, setContribDoc] = useState('');
  const [contribNombre, setContribNombre] = useState('');
  const [baseGravable, setBaseGravable] = useState('');
  const [tarifaPct, setTarifaPct] = useState('0.7');
  const [incluirAvisos, setIncluirAvisos] = useState(true);
  const [marcarPagado, setMarcarPagado] = useState(true);
  const [bancoId, setBancoId] = useState(pub.cuentasBancarias[0]?.id || '');

  // Asobancaria
  const [textoAso, setTextoAso] = useState('');

  const handleRegistrarPredio = (e: React.FormEvent) => {
    e.preventDefault();
    guardarPredioCatastral({
      id: `pred-${Date.now()}`,
      codigoCatastral: codCatastral.trim(),
      matriculaInmobiliaria: matricula.trim(),
      propietarioDocumento: propDoc.trim(),
      propietarioNombre: propNombre.trim(),
      direccionPredio: dirPredio.trim(),
      destinoEconomico: destino,
      avaluoCatastral: Number(avaluo) || 0,
      tarifaPorMil: Number(tarifaMil) || 6.5,
      ultimoAnioPagado: pub.vigenciaActual - 1,
    });
    setCodCatastral('');
    setMatricula('');
    setPropDoc('');
    setPropNombre('');
    setDirPredio('');
    setAvaluo('');
    setAlerta({ tipo: 'ok', texto: 'Predio IGAC registrado en el catastro municipal.' });
  };

  const handleLiquidarPredial = (pagarYa: boolean) => {
    const predio = pub.predios.find((p) => p.id === (predioSelId || pub.predios[0]?.id));
    if (!predio) return;
    const impuesto = Math.round((predio.avaluoCatastral * predio.tarifaPorMil) / 1000);
    const desc = Math.round((impuesto * (Number(descProntoPct) || 0)) / 100);
    const mora = Number(moraValor) || 0;
    const total = Math.max(0, impuesto - desc + mora);

    const res = registrarLiquidacionRenta(
      {
        fecha: new Date().toISOString().slice(0, 10),
        tipoRenta: 'PREDIAL',
        contribuyenteDocumento: predio.propietarioDocumento,
        contribuyenteNombre: predio.propietarioNombre,
        predioId: predio.id,
        codigoCatastral: predio.codigoCatastral,
        baseGravable: predio.avaluoCatastral,
        tarifaAplicada: `${predio.tarifaPorMil} x 1000`,
        impuestoLiquidado: impuesto,
        descuentoProntoPago: desc,
        interesesMora: mora,
        totalLiquidado: total,
        esAcuerdoPago: esAcuerdo,
        cuotasAcuerdo: esAcuerdo ? 6 : undefined,
        estado: pagarYa ? 'PAGADO' : 'LIQUIDADO',
      },
      pagarYa,
      bancoId
    );
    setAlerta({
      tipo: 'ok',
      texto: `Predial ${res.numeroRecibo} ${pagarYa ? 'recaudado con asiento NICSP' : 'liquidado'} por ${fmt(res.totalLiquidado)}.`,
    });
  };

  const handleLiquidarRentaMunicipal = (e: React.FormEvent) => {
    e.preventDefault();
    const base = Number(baseGravable) || 0;
    const pct = Number(tarifaPct) || 0;
    const impBase = Math.round((base * pct) / 100);
    const avisos = tipoRenta === 'ICA' && incluirAvisos ? Math.round(impBase * 0.15) : 0;
    const total = impBase + avisos;

    const res = registrarLiquidacionRenta(
      {
        fecha: new Date().toISOString().slice(0, 10),
        tipoRenta,
        contribuyenteDocumento: contribDoc.trim(),
        contribuyenteNombre: contribNombre.trim(),
        baseGravable: base,
        tarifaAplicada: `${pct}%${avisos > 0 ? ' + 15% Avisos' : ''}`,
        impuestoLiquidado: impBase + avisos,
        descuentoProntoPago: 0,
        interesesMora: 0,
        totalLiquidado: total,
        estado: marcarPagado ? 'PAGADO' : 'LIQUIDADO',
      },
      marcarPagado,
      bancoId
    );
    setContribDoc('');
    setContribNombre('');
    setBaseGravable('');
    setAlerta({
      tipo: 'ok',
      texto: `Liquidación ${res.numeroRecibo} (${tipoRenta}) registrada por ${fmt(total)}.`,
    });
  };

  const handleImportarAsobancaria = (contenido: string, archivo: string) => {
    try {
      const r = importarArchivoAsobancaria(contenido, archivo, bancoId);
      setAlerta({
        tipo: 'ok',
        texto: `Asobancaria procesado (${archivo}): ${r.cantidad} pagos aplicados a Banco, CCPET e ingresos NICSP por ${fmt(r.totalRecaudado)}.`,
      });
    } catch (e: any) {
      setAlerta({ tipo: 'err', texto: e.message });
    }
  };

  const totalRecaudado = pub.liquidacionesTributarias
    .filter((l) => l.estado === 'PAGADO')
    .reduce((s, l) => s + l.totalLiquidado, 0);

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="bg-white rounded-[5px] p-5 border border-[#E6E3DC] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[4px] bg-[#0F5132] text-white flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Rentas Municipales, Catastro Predial IGAC & Recaudo Asobancaria
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Liquidación tributaria integrada al presupuesto de ingresos CCPET y contabilidad NICSP
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="bg-[#FAF9F6] px-4 py-2 rounded-[4px] border border-[#E6E3DC]">
            <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Total Recaudado</span>
            <span className="font-mono tabular-nums font-extrabold text-[#0F5132] text-sm">{fmt(totalRecaudado)}</span>
          </div>
        </div>
      </div>

      {alerta && (
        <div className={`p-3.5 rounded-[5px] border text-xs flex justify-between items-center ${
 alerta.tipo === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
 }`}>
          <span className="font-semibold flex items-center gap-2">
            {alerta.tipo === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {alerta.texto}
          </span>
          <button onClick={() => setAlerta(null)} className="font-bold underline">Cerrar</button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-[#E6E3DC] pb-2">
        {[
          { id: 'predial', label: 'Impuesto Predial Unificado (IGAC)', icon: MapPin },
          { id: 'rentas', label: 'ICA, Estampillas, Sobretasa & Comparendos', icon: Building },
          { id: 'asobancaria', label: 'Recaudo Masivo Asobancaria / PSE', icon: Upload },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-[4px] text-xs font-bold ${
 subTab === t.id ? 'bg-[#0F5132] text-white' : 'text-slate-600 hover:bg-[#EFECE6]'
 }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'predial' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleRegistrarPredio} className="bg-white rounded-[5px] p-5 border border-[#E6E3DC] space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
              1. Registrar Predio Catastral (IGAC / Gestor Catastral)
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Código Catastral *</label>
                <input type="text" value={codCatastral} onChange={(e) => setCodCatastral(e.target.value)} placeholder="47745010000120001" className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" required />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Matrícula Inmobiliaria *</label>
                <input type="text" value={matricula} onChange={(e) => setMatricula(e.target.value)} placeholder="228-10421" className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" required />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Doc. Propietario *</label>
                <input type="text" value={propDoc} onChange={(e) => setPropDoc(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" required />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre Propietario *</label>
                <input type="text" value={propNombre} onChange={(e) => setPropNombre(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px]" required />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Destino</label>
                <select value={destino} onChange={(e) => setDestino(e.target.value as any)} className="w-full px-2 py-2 text-xs border border-[#E6E3DC] rounded-[4px] bg-white">
                  <option value="RESIDENCIAL">Residencial</option>
                  <option value="COMERCIAL">Comercial</option>
                  <option value="INDUSTRIAL">Industrial</option>
                  <option value="RURAL_AGROPECUARIO">Rural</option>
                  <option value="LOTE">Lote</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Avalúo IGAC ($) *</label>
                <input type="number" min={1} value={avaluo} onChange={(e) => setAvaluo(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" required />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tarifa (x 1000) *</label>
                <input type="number" step="0.1" value={tarifaMil} onChange={(e) => setTarifaMil(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" required />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Dirección del Predio *</label>
              <input type="text" value={dirPredio} onChange={(e) => setDirPredio(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px]" required />
            </div>
            <button type="submit" className="w-full py-2 bg-slate-900 text-white text-xs font-bold rounded-[4px]">
              Guardar Predio en Catastro
            </button>
          </form>

          <div className="bg-white rounded-[5px] p-5 border border-[#E6E3DC] space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#0F5132]" />
              2. Facturar / Recaudar Predial Unificado
            </h3>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Seleccionar Predio ({pub.predios.length})</label>
              <select
                value={predioSelId || pub.predios[0]?.id || ''}
                onChange={(e) => setPredioSelId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E6E3DC] rounded-[4px] bg-white"
              >
                {pub.predios.length === 0 ? (
                  <option value="">-- Registra primero un predio IGAC --</option>
                ) : (
                  pub.predios.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigoCatastral} • {p.propietarioNombre} (Avalúo: {fmt(p.avaluoCatastral)})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">% Pronto Pago</label>
                <input type="number" min={0} max={50} value={descProntoPct} onChange={(e) => setDescProntoPct(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Interés Mora ($)</label>
                <input type="number" min={0} value={moraValor} onChange={(e) => setMoraValor(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={esAcuerdo} onChange={(e) => setEsAcuerdo(e.target.checked)} />
                  <span>Acuerdo 6 cuotas</span>
                </label>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={pub.predios.length === 0} onClick={() => handleLiquidarPredial(false)} className="flex-1 py-2 border border-[#E6E3DC] bg-[#FAF9F6] text-xs font-bold rounded-[4px] disabled:opacity-40">
                Solo Liquidar Recibo
              </button>
              <button type="button" disabled={pub.predios.length === 0} onClick={() => handleLiquidarPredial(true)} className="flex-1 py-2 bg-[#0F5132] text-white text-xs font-bold rounded-[4px] disabled:opacity-40">
                Recaudar en Banco (NICSP)
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'rentas' && (
        <form onSubmit={handleLiquidarRentaMunicipal} className="bg-white rounded-[5px] p-6 border border-[#E6E3DC] space-y-4 max-w-3xl">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
            Liquidación de ICA, Avisos y Tableros, Estampillas, Sobretasa y Multas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo de Renta Municipal *</label>
              <select value={tipoRenta} onChange={(e) => setTipoRenta(e.target.value as any)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] bg-white">
                <option value="ICA">Industria y Comercio (ICA)</option>
                <option value="SOBRETASA_GASOLINA">Sobretasa a la Gasolina</option>
                <option value="ALUMBRADO_PUBLICO">Alumbrado Público</option>
                <option value="ESTAMPILLAS">Estampillas Municipales</option>
                <option value="DELINEACION_URBANA">Delineación Urbana</option>
                <option value="DEGUELLO_GANADO">Degüello de Ganado</option>
                <option value="MULTAS_COMPARENDOS">Multas y Comparendos</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">NIT / Cédula Contribuyente *</label>
              <input type="text" value={contribDoc} onChange={(e) => setContribDoc(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre / Razón Social *</label>
              <input type="text" value={contribNombre} onChange={(e) => setContribNombre(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px]" required />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Base Gravable ($ COP) *</label>
              <input type="number" min={1} value={baseGravable} onChange={(e) => setBaseGravable(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Tarifa (%) *</label>
              <input type="number" step="0.01" value={tarifaPct} onChange={(e) => setTarifaPct(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-[#E6E3DC] rounded-[4px] font-mono" required />
            </div>
            <div className="space-y-1 text-xs">
              {tipoRenta === 'ICA' && (
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={incluirAvisos} onChange={(e) => setIncluirAvisos(e.target.checked)} />
                  <span>+15% Avisos y Tableros</span>
                </label>
              )}
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={marcarPagado} onChange={(e) => setMarcarPagado(e.target.checked)} />
                <span>Recaudar directo en Banco</span>
              </label>
            </div>
          </div>
          <button type="submit" className="px-5 py-2.5 bg-[#0F5132] text-white text-xs font-bold rounded-[4px]">
            Generar Liquidación Tributaria
          </button>
        </form>
      )}

      {subTab === 'asobancaria' && (
        <div className="bg-white rounded-[5px] p-6 border border-[#E6E3DC] space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Importador Automático de Recaudo Bancario (Formato Plano Asobancaria)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Soporta registros estándar tipo <code>06</code> y formato delimitado <code>DOC;NOMBRE;TIPO_RENTA;VALOR</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTextoAso(EJEMPLO_ASOBANCARIA)}
              className="px-3 py-1.5 border border-[#E6E3DC] bg-[#FAF9F6] rounded-[4px] text-xs font-bold"
            >
              Cargar Archivo Ejemplo Asobancaria
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Cuenta Bancaria Destino</label>
              <select value={bancoId} onChange={(e) => setBancoId(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E6E3DC] rounded-[4px] bg-white">
                {pub.cuentasBancarias.map((cb) => (
                  <option key={cb.id} value={cb.id}>{cb.banco} • {cb.fuente}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">O subir archivo .txt / .csv</label>
              <input
                type="file"
                accept=".txt,.csv,.aso"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then((txt) => handleImportarAsobancaria(txt, file.name));
                }}
                className="text-xs"
              />
            </div>
          </div>

          <textarea
            rows={5}
            value={textoAso}
            onChange={(e) => setTextoAso(e.target.value)}
            placeholder="Pega aquí las líneas del archivo plano Asobancaria..."
            className="w-full p-3 text-xs font-mono border border-[#E6E3DC] rounded-[5px] bg-slate-950 text-emerald-400"
          />

          <button
            type="button"
            disabled={!textoAso.trim()}
            onClick={() => handleImportarAsobancaria(textoAso, 'carga_manual_asobancaria.txt')}
            className="px-5 py-2.5 bg-[#0F5132] text-white text-xs font-bold rounded-[4px] disabled:opacity-40"
          >
            Procesar y Contabilizar Recaudo Asobancaria
          </button>
        </div>
      )}

      {/* Historial Tributario */}
      <div className="bg-white rounded-[5px] border border-[#E6E3DC] overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#FAF9F6] border-b border-[#E6E3DC] text-[10.5px] uppercase text-slate-600">
            <tr>
              <th className="p-3 text-left">Recibo</th>
              <th className="p-3 text-left">Renta</th>
              <th className="p-3 text-left">Contribuyente</th>
              <th className="p-3 text-left">Tarifa</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3 text-left">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {pub.liquidacionesTributarias.map((l) => (
              <tr key={l.id}>
                <td className="p-3 font-mono font-bold text-[#0F5132]">{l.numeroRecibo}</td>
                <td className="p-3 font-bold">{l.tipoRenta}</td>
                <td className="p-3">{l.contribuyenteNombre} <span className="font-mono text-slate-400">({l.contribuyenteDocumento})</span></td>
                <td className="p-3 font-mono text-[11px]">{l.tarifaAplicada}</td>
                <td className="p-3 text-right font-mono font-bold">{fmt(l.totalLiquidado)}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded-[4px] text-[10.5px] font-bold ${l.estado === 'PAGADO' ? 'bg-emerald-100 text-[#0F5132]' : 'bg-amber-100 text-amber-800'}`}>
                    {l.estado}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
