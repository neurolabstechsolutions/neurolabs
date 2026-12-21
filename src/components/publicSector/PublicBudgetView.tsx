import React, { useState } from 'react';
import {
  Landmark,
  FileText,
  CheckCircle2,
  ArrowRight,
  Download,
  Plus,
  Calendar,
  AlertCircle,
  Wallet,
  SlidersHorizontal,
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { crearEstadoPublicoInicial } from '../../db/publicCatalogs';
import {
  FuenteFinanciacionPublica,
  TipoModificacionPresupuestal,
  RubroCCPET,
} from '../../types/publicSector';
import {
  generarPdfCDP,
  generarPdfRP,
  generarPdfOrdenPagoPublica,
} from '../../services/pdf/publicSectorPdf';

const fmt = (n: number) => `$${Math.round(n).toLocaleString('es-CO')}`;

export const PublicBudgetView: React.FC = () => {
  const {
    state,
    guardarRubroCCPET,
    registrarModificacionPresupuestal,
    expedirCDP,
    expedirRP,
    registrarObligacionPresupuestal,
    emitirOrdenPagoPublica,
    actualizarCupoPAC,
  } = useAppStore();

  const pub = state.publicSector || crearEstadoPublicoInicial();
  const [subTab, setSubTab] = useState<'ccpet' | 'cadena' | 'pac' | 'modificaciones'>('cadena');
  const [alerta, setAlerta] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);

  // Estados Expedir CDP
  const rubrosGasto = pub.rubros.filter((r) => r.tipo === 'GASTO');
  const [cdpRubroId, setCdpRubroId] = useState(rubrosGasto[0]?.id || '');
  const [cdpDep, setCdpDep] = useState('Secretaría de Planeación e Infraestructura');
  const [cdpObjeto, setCdpObjeto] = useState('');
  const [cdpValor, setCdpValor] = useState('');

  // Estados Expedir RP
  const cdpsVigentes = pub.cdps.filter((c) => c.estado === 'VIGENTE' && c.saldoDisponible > 0);
  const [rpCdpId, setRpCdpId] = useState('');
  const [rpDoc, setRpDoc] = useState('');
  const [rpNombre, setRpNombre] = useState('');
  const [rpContrato, setRpContrato] = useState('');
  const [rpObjeto, setRpObjeto] = useState('');
  const [rpValor, setRpValor] = useState('');

  // Estados Obligación NICSP
  const rpsVigentes = pub.rps.filter((r) => r.estado === 'VIGENTE' && r.saldoPorObligar > 0);
  const [oblRpId, setOblRpId] = useState('');
  const [oblFactura, setOblFactura] = useState('');
  const [oblConcepto, setOblConcepto] = useState('');
  const [oblBruto, setOblBruto] = useState('');
  const [oblReteF, setOblReteF] = useState('0');
  const [oblEstamp, setOblEstamp] = useState('0');

  // Estados Orden de Pago + PAC
  const oblsPendientes = pub.obligaciones.filter((o) => o.saldoPorPagar > 0);
  const [opOblId, setOpOblId] = useState('');
  const [opBancoId, setOpBancoId] = useState(pub.cuentasBancarias[0]?.id || '');
  const [opMesPac, setOpMesPac] = useState(new Date().getMonth() + 1);
  const [opValor, setOpValor] = useState('');

  // Estados Nuevo Rubro CCPET
  const [nuevoCod, setNuevoCod] = useState('');
  const [nuevoNom, setNuevoNom] = useState('');
  const [nuevoTipo, setNuevoTipo] = useState<'GASTO' | 'INGRESO'>('GASTO');
  const [nuevaCat, setNuevaCat] = useState<'FUNCIONAMIENTO' | 'INVERSION' | 'INGRESO'>('INVERSION');
  const [nuevaFuente, setNuevaFuente] = useState<FuenteFinanciacionPublica>('PROPIOS');
  const [nuevoInicial, setNuevoInicial] = useState('');

  // Estados Modificación Presupuestal
  const [modActo, setModActo] = useState('');
  const [modTipo, setModTipo] = useState<TipoModificacionPresupuestal>('ADICION');
  const [modOrigId, setModOrigId] = useState('');
  const [modDestId, setModDestId] = useState(rubrosGasto[0]?.id || '');
  const [modValor, setModValor] = useState('');
  const [modJust, setModJust] = useState('');

  const totalIngresosDef = pub.rubros.filter((r) => r.tipo === 'INGRESO').reduce((s, r) => s + r.apropiacionDefinitiva, 0);
  const totalGastosDef = rubrosGasto.reduce((s, r) => s + r.apropiacionDefinitiva, 0);
  const totalRP = rubrosGasto.reduce((s, r) => s + r.valorRP, 0);
  const totalObligado = rubrosGasto.reduce((s, r) => s + r.valorObligado, 0);
  const totalPagado = rubrosGasto.reduce((s, r) => s + r.valorPagado, 0);

  const runAction = (fn: () => void, okMsg: string) => {
    try {
      fn();
      setAlerta({ tipo: 'ok', texto: okMsg });
    } catch (e: any) {
      setAlerta({ tipo: 'err', texto: e.message });
    }
  };

  const handleCrearRubro = (e: React.FormEvent) => {
    e.preventDefault();
    const ini = Number(nuevoInicial) || 0;
    const item: RubroCCPET = {
      id: `ccpet-${Date.now()}`,
      codigoCCPET: nuevoCod.trim(),
      nombre: nuevoNom.trim(),
      tipo: nuevoTipo,
      categoria: nuevoTipo === 'INGRESO' ? 'INGRESO' : nuevaCat,
      fuente: nuevaFuente,
      vigencia: pub.vigenciaActual,
      apropiacionInicial: ini,
      adiciones: 0,
      reducciones: 0,
      trasladosCredito: 0,
      trasladosContracredito: 0,
      apropiacionDefinitiva: ini,
      valorCDP: 0,
      valorRP: 0,
      valorObligado: 0,
      valorPagado: 0,
      cuentaContableCGN: nuevoTipo === 'INGRESO' ? '410590' : nuevaCat === 'FUNCIONAMIENTO' ? '5111' : '5201',
    };
    runAction(() => {
      guardarRubroCCPET(item);
      setNuevoCod('');
      setNuevoNom('');
      setNuevoInicial('');
    }, `Rubro CCPET ${item.codigoCCPET} registrado correctamente.`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Cabecera Ejecutiva */}
      <div className="bg-slate-50/90 rounded-2xl p-6 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0F5132] text-white flex items-center justify-center">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Presupuesto Público CCPET, Cadena Presupuestal & PAC (Vigencia {pub.vigenciaActual})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Código CHIP: <span className="font-mono font-bold text-slate-800">{pub.codigoEntidadCHIP}</span> • Categoría {pub.categoriaMunicipio} • Causación NICSP Res. 533 CGN
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {pub.cuentasBancarias.map((cb) => (
            <div key={cb.id} className="px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 text-[11px]">
              <div className="font-bold text-[#0F5132]">{cb.fuente}</div>
              <div className="font-mono text-slate-800 font-semibold">{fmt(cb.saldoDisponible)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* KPIs Cadena Presupuestal */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200/90">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">Presup. Ingresos</div>
          <div className="text-lg font-extrabold font-mono text-slate-900 mt-1">{fmt(totalIngresosDef)}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/90">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">Aprop. Def. Gastos</div>
          <div className="text-lg font-extrabold font-mono text-slate-900 mt-1">{fmt(totalGastosDef)}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/90">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">Compromisos (RP)</div>
          <div className="text-lg font-extrabold font-mono text-[#0F5132] mt-1">{fmt(totalRP)}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/90">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">Obligado (NICSP)</div>
          <div className="text-lg font-extrabold font-mono text-slate-900 mt-1">{fmt(totalObligado)}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/90">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">Pagado (OP + PAC)</div>
          <div className="text-lg font-extrabold font-mono text-emerald-700 mt-1">{fmt(totalPagado)}</div>
        </div>
      </div>

      {alerta && (
        <div className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
          alerta.tipo === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
        }`}>
          <span className="font-semibold flex items-center gap-2">
            {alerta.tipo === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {alerta.texto}
          </span>
          <button onClick={() => setAlerta(null)} className="font-bold underline">Cerrar</button>
        </div>
      )}

      {/* Sub-Navegación */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200/90 pb-2">
        {[
          { id: 'cadena', label: '1. Cadena Presupuestal (CDP → RP → Obligación → OP)', icon: ArrowRight },
          { id: 'ccpet', label: '2. Catálogo & Ejecución CCPET', icon: FileText },
          { id: 'modificaciones', label: '3. Adiciones, Traslados y Vigencias Futuras', icon: SlidersHorizontal },
          { id: 'pac', label: '4. PAC Mensual por Fuente', icon: Calendar },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                subTab === t.id ? 'bg-[#0F5132] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: CADENA PRESUPUESTAL ==================== */}
      {subTab === 'cadena' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Paso 1: CDP */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => {
                  const res = expedirCDP({
                    rubroId: cdpRubroId,
                    dependenciaSolicitante: cdpDep,
                    objeto: cdpObjeto,
                    valorSolicitado: Number(cdpValor),
                  });
                  setRpCdpId(res.id);
                  setCdpObjeto('');
                  setCdpValor('');
                }, 'CDP expedido y descontado del saldo disponible del rubro CCPET.');
              }}
              className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-3 shadow-sm"
            >
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
                Paso 1 • Expedir CDP (Disponibilidad Presupuestal)
              </h3>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Rubro CCPET de Gasto *</label>
                <select
                  value={cdpRubroId}
                  onChange={(e) => setCdpRubroId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg bg-white"
                  required
                >
                  {rubrosGasto.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.codigoCCPET} • {r.nombre} (Disp: {fmt(r.apropiacionDefinitiva - r.valorCDP)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Dependencia Solicitante</label>
                  <input
                    type="text"
                    value={cdpDep}
                    onChange={(e) => setCdpDep(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Valor CDP ($ COP) *</label>
                  <input
                    type="number"
                    min={1}
                    value={cdpValor}
                    onChange={(e) => setCdpValor(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg font-mono"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Objeto de la Disponibilidad *</label>
                <input
                  type="text"
                  value={cdpObjeto}
                  onChange={(e) => setCdpObjeto(e.target.value)}
                  placeholder="Ej. Mantenimiento vial zona rural / Prestación de servicios"
                  className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg"
                  required
                />
              </div>
              <button type="submit" className="w-full py-2 bg-[#0F5132] hover:bg-[#0c4128] text-white text-xs font-bold rounded-lg">
                Expedir CDP Oficial
              </button>
            </form>

            {/* Paso 2: RP */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => {
                  const res = expedirRP({
                    cdpId: rpCdpId || cdpsVigentes[0]?.id,
                    terceroDocumento: rpDoc,
                    terceroNombre: rpNombre,
                    contratoNumero: rpContrato,
                    objeto: rpObjeto,
                    valorRegistro: Number(rpValor),
                  });
                  setOblRpId(res.id);
                  setRpDoc('');
                  setRpNombre('');
                  setRpContrato('');
                  setRpObjeto('');
                  setRpValor('');
                }, 'Registro Presupuestal (RP) comprometido contra el CDP.');
              }}
              className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-3 shadow-sm"
            >
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Paso 2 • Expedir RP (Registro Presupuestal)
              </h3>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">CDP Vigente Origen *</label>
                <select
                  value={rpCdpId || cdpsVigentes[0]?.id || ''}
                  onChange={(e) => setRpCdpId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg bg-white"
                  required
                >
                  {cdpsVigentes.length === 0 ? (
                    <option value="">-- Primero expide un CDP --</option>
                  ) : (
                    cdpsVigentes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.numero} • {c.codigoCCPET} (Saldo: {fmt(c.saldoDisponible)})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">NIT / CC Tercero *</label>
                  <input type="text" value={rpDoc} onChange={(e) => setRpDoc(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Contratista / Beneficiario *</label>
                  <input type="text" value={rpNombre} onChange={(e) => setRpNombre(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">N° Contrato</label>
                  <input type="text" value={rpContrato} onChange={(e) => setRpContrato(e.target.value)} placeholder="CTO-015" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Valor RP *</label>
                  <input type="number" min={1} value={rpValor} onChange={(e) => setRpValor(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Objeto *</label>
                  <input type="text" value={rpObjeto} onChange={(e) => setRpObjeto(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
                </div>
              </div>
              <button type="submit" disabled={cdpsVigentes.length === 0} className="w-full py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold rounded-lg disabled:opacity-40">
                Registrar RP Comprometido
              </button>
            </form>

            {/* Paso 3: Obligación NICSP */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => {
                  const res = registrarObligacionPresupuestal({
                    rpId: oblRpId || rpsVigentes[0]?.id,
                    numeroFacturaOSoporte: oblFactura,
                    concepto: oblConcepto,
                    valorBruto: Number(oblBruto),
                    reteFuenteValor: Number(oblReteF) || 0,
                    estampillasValor: Number(oblEstamp) || 0,
                  });
                  setOpOblId(res.id);
                  setOblFactura('');
                  setOblConcepto('');
                  setOblBruto('');
                }, 'Obligación causada con asiento automático NICSP (CGN Res. 533).');
              }}
              className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-3 shadow-sm"
            >
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Paso 3 • Causar Obligación (Contabilidad NICSP Automática)
              </h3>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">RP Vigente *</label>
                <select
                  value={oblRpId || rpsVigentes[0]?.id || ''}
                  onChange={(e) => setOblRpId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg bg-white"
                  required
                >
                  {rpsVigentes.length === 0 ? (
                    <option value="">-- Primero expide un RP --</option>
                  ) : (
                    rpsVigentes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.numero} • {r.terceroNombre} (Saldo: {fmt(r.saldoPorObligar)})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Factura / Doc. Soporte *</label>
                  <input type="text" value={oblFactura} onChange={(e) => setOblFactura(e.target.value)} placeholder="DS-102 / FE-44" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Valor Bruto ($ COP) *</label>
                  <input type="number" min={1} value={oblBruto} onChange={(e) => setOblBruto(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">ReteFuente ($)</label>
                  <input type="number" min={0} value={oblReteF} onChange={(e) => setOblReteF(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Estampillas ($)</label>
                  <input type="number" min={0} value={oblEstamp} onChange={(e) => setOblEstamp(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Concepto *</label>
                  <input type="text" value={oblConcepto} onChange={(e) => setOblConcepto(e.target.value)} placeholder="Acta parcial #1" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
                </div>
              </div>
              <button type="submit" disabled={rpsVigentes.length === 0} className="w-full py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold rounded-lg disabled:opacity-40">
                Causar Obligación NICSP
              </button>
            </form>

            {/* Paso 4: Orden de Pago + PAC */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => {
                  emitirOrdenPagoPublica({
                    obligacionId: opOblId || oblsPendientes[0]?.id,
                    cuentaBancariaId: opBancoId || pub.cuentasBancarias[0]?.id,
                    mesPAC: opMesPac,
                    valorGirado: Number(opValor),
                  });
                  setOpValor('');
                }, 'Orden de Pago girada: afectó Banco, PAC del mes, Ejecución CCPET y Libro Diario NICSP.');
              }}
              className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-3 shadow-sm"
            >
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                Paso 4 • Emitir Orden de Pago (Tesorería + Control PAC)
              </h3>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Obligación Pendiente de Pago *</label>
                <select
                  value={opOblId || oblsPendientes[0]?.id || ''}
                  onChange={(e) => {
                    setOpOblId(e.target.value);
                    const found = oblsPendientes.find((o) => o.id === e.target.value);
                    if (found) setOpValor(String(found.saldoPorPagar));
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg bg-white"
                  required
                >
                  {oblsPendientes.length === 0 ? (
                    <option value="">-- Sin obligaciones pendientes --</option>
                  ) : (
                    oblsPendientes.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.numero} • {o.terceroNombre} ({o.fuente}) • Neto: {fmt(o.saldoPorPagar)}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Cuenta Bancaria (por Fuente) *</label>
                  <select
                    value={opBancoId}
                    onChange={(e) => setOpBancoId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white"
                    required
                  >
                    {pub.cuentasBancarias.map((cb) => (
                      <option key={cb.id} value={cb.id}>
                        [{cb.fuente}] {cb.banco} ({fmt(cb.saldoDisponible)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Mes PAC *</label>
                  <select
                    value={opMesPac}
                    onChange={(e) => setOpMesPac(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>Mes {m}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Valor a Girar ($ COP) *</label>
                <input type="number" min={1} value={opValor} onChange={(e) => setOpValor(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
              </div>
              <button type="submit" disabled={oblsPendientes.length === 0} className="w-full py-2 bg-[#0F5132] hover:bg-[#0c4128] text-white text-xs font-bold rounded-lg disabled:opacity-40">
                Autorizar y Girar Orden de Pago
              </button>
            </form>
          </div>

          {/* Historial Trazable con PDF Oficiales */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Documentos Expedidos (Descarga PDF Oficial con Firmas)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-bold text-slate-700 mb-2">CDPs ({pub.cdps.length})</div>
                <div className="space-y-1.5 max-h-48 overflow-auto">
                  {pub.cdps.map((c) => (
                    <div key={c.id} className="p-2.5 rounded-lg border border-slate-200/90 bg-slate-50/90 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono font-bold">{c.numero}</div>
                        <div className="text-[11px] text-slate-500">{fmt(c.valorSolicitado)} • Disp: {fmt(c.saldoDisponible)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => generarPdfCDP(state.empresa, c).save(`${c.numero}.pdf`)}
                        className="px-2 py-1 rounded bg-[#0F5132] text-white text-[10.5px] font-bold flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> PDF
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-700 mb-2">RPs ({pub.rps.length})</div>
                <div className="space-y-1.5 max-h-48 overflow-auto">
                  {pub.rps.map((r) => (
                    <div key={r.id} className="p-2.5 rounded-lg border border-slate-200/90 bg-slate-50/90 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono font-bold">{r.numero} ({r.cdpNumero})</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[160px]">{r.terceroNombre} • {fmt(r.valorRegistro)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => generarPdfRP(state.empresa, r).save(`${r.numero}.pdf`)}
                        className="px-2 py-1 rounded bg-slate-900 text-white text-[10.5px] font-bold flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> PDF
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-700 mb-2">Órdenes de Pago ({pub.ordenesPago.length})</div>
                <div className="space-y-1.5 max-h-48 overflow-auto">
                  {pub.ordenesPago.map((o) => (
                    <div key={o.id} className="p-2.5 rounded-lg border border-slate-200/90 bg-slate-50/90 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono font-bold">{o.numero}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[160px]">{o.terceroNombre} • {fmt(o.valorGirado)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => generarPdfOrdenPagoPublica(state.empresa, o).save(`${o.numero}.pdf`)}
                        className="px-2 py-1 rounded bg-emerald-700 text-white text-[10.5px] font-bold flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> PDF
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: CATALOGO CCPET ==================== */}
      {subTab === 'ccpet' && (
        <div className="space-y-5">
          <form onSubmit={handleCrearRubro} className="bg-white rounded-2xl p-5 border border-slate-200/90 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Código CCPET *</label>
              <input type="text" value={nuevoCod} onChange={(e) => setNuevoCod(e.target.value)} placeholder="2.3.5.01.01" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre del Rubro *</label>
              <input type="text" value={nuevoNom} onChange={(e) => setNuevoNom(e.target.value)} placeholder="Mejoramiento Acueducto Municipal" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo / Fuente</label>
              <div className="flex gap-1">
                <select value={nuevoTipo} onChange={(e) => setNuevoTipo(e.target.value as any)} className="w-1/2 px-2 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                  <option value="GASTO">GASTO</option>
                  <option value="INGRESO">INGRESO</option>
                </select>
                <select value={nuevaFuente} onChange={(e) => setNuevaFuente(e.target.value as any)} className="w-1/2 px-2 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                  <option value="PROPIOS">PROPIOS</option>
                  <option value="SGP">SGP</option>
                  <option value="REGALIAS">REGALIAS</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Apropiación Inicial</label>
              <input type="number" min={0} value={nuevoInicial} onChange={(e) => setNuevoInicial(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <button type="submit" className="py-2 px-4 bg-[#0F5132] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Agregar Rubro
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200/90 text-slate-600 uppercase text-[10.5px]">
                <tr>
                  <th className="p-3 text-left">Código CCPET</th>
                  <th className="p-3 text-left">Rubro</th>
                  <th className="p-3 text-left">Tipo / Fuente</th>
                  <th className="p-3 text-right">Aprop. Definitiva</th>
                  <th className="p-3 text-right">CDP</th>
                  <th className="p-3 text-right">RP</th>
                  <th className="p-3 text-right">Obligado</th>
                  <th className="p-3 text-right">Pagado / Recaudado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pub.rubros.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-[#0F5132]">{r.codigoCCPET}</td>
                    <td className="p-3 font-medium text-slate-900">{r.nombre}</td>
                    <td className="p-3 font-mono text-[11px]">{r.tipo} • {r.fuente}</td>
                    <td className="p-3 text-right font-mono font-bold">{fmt(r.apropiacionDefinitiva)}</td>
                    <td className="p-3 text-right font-mono">{fmt(r.valorCDP)}</td>
                    <td className="p-3 text-right font-mono">{fmt(r.valorRP)}</td>
                    <td className="p-3 text-right font-mono">{fmt(r.valorObligado)}</td>
                    <td className="p-3 text-right font-mono font-bold text-emerald-700">{fmt(r.valorPagado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: MODIFICACIONES PRESUPUESTALES ==================== */}
      {subTab === 'modificaciones' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const dest = pub.rubros.find((r) => r.id === modDestId);
              const orig = pub.rubros.find((r) => r.id === modOrigId);
              runAction(() => {
                registrarModificacionPresupuestal({
                  numeroActo: modActo,
                  fecha: new Date().toISOString().slice(0, 10),
                  tipo: modTipo,
                  rubroOrigenId: modTipo === 'TRASLADO' ? orig?.id : undefined,
                  rubroOrigenCodigo: modTipo === 'TRASLADO' ? orig?.codigoCCPET : undefined,
                  rubroDestinoId: dest?.id || '',
                  rubroDestinoCodigo: dest?.codigoCCPET || '',
                  valor: Number(modValor),
                  justificacion: modJust,
                });
                setModActo('');
                setModValor('');
                setModJust('');
              }, `Modificación presupuestal (${modTipo}) aplicada al presupuesto CCPET.`);
            }}
            className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-3"
          >
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Registrar Modificación Presupuestal (Decreto / Acuerdo)
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo *</label>
                <select value={modTipo} onChange={(e) => setModTipo(e.target.value as any)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                  <option value="ADICION">Adición Presupuestal</option>
                  <option value="REDUCCION">Reducción / Aplazamiento</option>
                  <option value="TRASLADO">Traslado (Crédito / Contracrédito)</option>
                  <option value="VIGENCIA_FUTURA">Vigencia Futura</option>
                  <option value="RESERVA_PRESUPUESTAL">Reserva Presupuestal</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">N° Decreto / Acuerdo *</label>
                <input type="text" value={modActo} onChange={(e) => setModActo(e.target.value)} placeholder="DEC-045-2026" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
              </div>
            </div>
            {modTipo === 'TRASLADO' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Rubro Origen (Contracrédito) *</label>
                <select value={modOrigId} onChange={(e) => setModOrigId(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white" required>
                  <option value="">-- Seleccionar origen --</option>
                  {pub.rubros.map((r) => (
                    <option key={r.id} value={r.id}>{r.codigoCCPET} • {r.nombre}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Rubro Destino *</label>
                <select value={modDestId} onChange={(e) => setModDestId(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white" required>
                  {pub.rubros.map((r) => (
                    <option key={r.id} value={r.id}>{r.codigoCCPET} • {r.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Valor ($ COP) *</label>
                <input type="number" min={1} value={modValor} onChange={(e) => setModValor(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Justificación *</label>
              <input type="text" value={modJust} onChange={(e) => setModJust(e.target.value)} placeholder="Incorporación mayor recaudo / superávit" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <button type="submit" className="w-full py-2 bg-[#0F5132] text-white text-xs font-bold rounded-lg">
              Aplicar Acto Presupuestal
            </button>
          </form>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Historial de Actos Presupuestales ({pub.modificaciones.length})
            </h3>
            <div className="space-y-2 max-h-80 overflow-auto">
              {pub.modificaciones.map((m) => (
                <div key={m.id} className="p-3 rounded-xl border border-slate-200/90 bg-slate-50/90 text-xs">
                  <div className="flex justify-between font-bold">
                    <span className="text-[#0F5132]">{m.tipo} • {m.numeroActo}</span>
                    <span className="font-mono">{fmt(m.valor)}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    {m.rubroOrigenCodigo ? `${m.rubroOrigenCodigo} → ${m.rubroDestinoCodigo}` : `Rubro: ${m.rubroDestinoCodigo}`} • {m.justificacion}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: PAC MENSUAL ==================== */}
      {subTab === 'pac' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Wallet className="w-4 h-4 text-[#0F5132]" />
            <span>Plan Anual Mensualizado de Caja (PAC {pub.vigenciaActual}) — Control por Fuente</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200/90 text-[10.5px] uppercase text-slate-600">
                <tr>
                  <th className="p-2.5 text-left">Mes</th>
                  <th className="p-2.5 text-left">Fuente</th>
                  <th className="p-2.5 text-right">Cupo Programado (Editable)</th>
                  <th className="p-2.5 text-right">Ejecutado OP</th>
                  <th className="p-2.5 text-right">Saldo PAC Disponible</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pub.pac.slice(0, 18).map((p) => (
                  <tr key={p.id}>
                    <td className="p-2.5 font-mono font-bold">Mes {p.mes}</td>
                    <td className="p-2.5 font-bold text-[#0F5132]">{p.fuente}</td>
                    <td className="p-2.5 text-right">
                      <input
                        type="number"
                        value={p.cupoProgramado}
                        onChange={(e) => actualizarCupoPAC(p.id, Number(e.target.value))}
                        className="w-36 px-2 py-1 text-right font-mono border border-slate-200/90 rounded"
                      />
                    </td>
                    <td className="p-2.5 text-right font-mono">{fmt(p.valorEjecutado)}</td>
                    <td className="p-2.5 text-right font-mono font-bold text-emerald-700">
                      {fmt(Math.max(0, p.cupoProgramado - p.valorEjecutado))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
