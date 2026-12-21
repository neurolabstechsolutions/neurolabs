import React, { useState } from 'react';
import {
  Briefcase,
  FileSpreadsheet,
  Boxes,
  Inbox,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { crearEstadoPublicoInicial } from '../../db/publicCatalogs';
import {
  generarArchivoPlanoCHIP,
  generarArchivoPlanoFUT,
  generarArchivoSIA,
  generarExportacionSECOPII,
  generarArchivoPlanoPILA,
} from '../../services/accounting/publicReportsExport';
import { ContratoPublico, BienAlmacenPublico, TipoPQRSD } from '../../types/publicSector';

const fmt = (n: number) => `$${Math.round(n).toLocaleString('es-CO')}`;

function descargarTexto(nombre: string, contenido: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([contenido], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const PublicProcurementAndControlView: React.FC = () => {
  const {
    state,
    guardarContratoPublico,
    guardarBienAlmacenPublico,
    depreciarBienesPublicosNICSP,
    registrarPQRSD,
    cambiarEstadoPQRSD,
  } = useAppStore();

  const pub = state.publicSector || crearEstadoPublicoInicial();
  const [subTab, setSubTab] = useState<'contratacion' | 'reportes' | 'almacen' | 'pqrsd'>('reportes');
  const [aviso, setAviso] = useState<string | null>(null);

  // Contratación SECOP II
  const [secopProc, setSecopProc] = useState('');
  const [numCto, setNumCto] = useState('');
  const [modalidad, setModalidad] = useState<ContratoPublico['modalidad']>('CONTRATACION_DIRECTA');
  const [etapa, setEtapa] = useState<ContratoPublico['etapa']>('CONTRACTUAL');
  const [ctoCdpId, setCtoCdpId] = useState(pub.cdps[0]?.id || '');
  const [ctoRpId, setCtoRpId] = useState(pub.rps[0]?.id || '');
  const [ctoDoc, setCtoDoc] = useState('');
  const [ctoNombre, setCtoNombre] = useState('');
  const [ctoObj, setCtoObj] = useState('');
  const [ctoValor, setCtoValor] = useState('');
  const [ctoSupervisor, setCtoSupervisor] = useState('Secretario de Planeación');

  // Almacén & Devolutivos
  const [bienCod, setBienCod] = useState('');
  const [bienNom, setBienNom] = useState('');
  const [bienTipo, setBienTipo] = useState<'DEVOLUTIVO' | 'CONSUMO'>('DEVOLUTIVO');
  const [bodega, setBodega] = useState('Almacén Central Alcaldía');
  const [depAsig, setDepAsig] = useState('Despacho / Hacienda');
  const [funcAsig, setFuncAsig] = useState('');
  const [bienCant, setBienCant] = useState('1');
  const [bienValU, setBienValU] = useState('');

  // Ventanilla PQRSD
  const [pqrTipo, setPqrTipo] = useState<TipoPQRSD>('PETICION');
  const [pqrDoc, setPqrDoc] = useState('');
  const [pqrNombre, setPqrNombre] = useState('');
  const [pqrAsunto, setPqrAsunto] = useState('');
  const [pqrDep, setPqrDep] = useState('Secretaría de Gobierno');
  const [pqrTrd, setPqrTrd] = useState('100.12.04');

  const handleGuardarContrato = (e: React.FormEvent) => {
    e.preventDefault();
    const cdp = pub.cdps.find((c) => c.id === (ctoCdpId || pub.cdps[0]?.id));
    const rp = pub.rps.find((r) => r.id === ctoRpId);
    guardarContratoPublico({
      id: `cto-${Date.now()}`,
      numeroProcesoSECOP: secopProc.trim(),
      numeroContrato: numCto.trim(),
      modalidad,
      etapa,
      objeto: ctoObj.trim(),
      contratistaDocumento: ctoDoc.trim(),
      contratistaNombre: ctoNombre.trim(),
      cdpId: cdp?.id || '',
      cdpNumero: cdp?.numero || 'SIN_CDP',
      rpId: rp?.id,
      rpNumero: rp?.numero,
      valorContrato: Number(ctoValor) || 0,
      fechaInicio: new Date().toISOString().slice(0, 10),
      fechaFin: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
      supervisorNombre: ctoSupervisor,
      plazoDias: 90,
    });
    setSecopProc('');
    setNumCto('');
    setCtoDoc('');
    setCtoNombre('');
    setCtoObj('');
    setCtoValor('');
    setAviso('Contrato público vinculado a CDP/RP y listo para reporte SECOP II / SIA.');
  };

  const handleGuardarBien = (e: React.FormEvent) => {
    e.preventDefault();
    const cant = Number(bienCant) || 1;
    const vu = Number(bienValU) || 0;
    const item: BienAlmacenPublico = {
      id: `bien-${Date.now()}`,
      codigo: bienCod.trim(),
      nombre: bienNom.trim(),
      tipoBien: bienTipo,
      bodega,
      dependenciaAsignada: depAsig,
      funcionarioResponsable: funcAsig.trim(),
      cantidad: cant,
      valorUnitario: vu,
      valorTotal: cant * vu,
      vidaUtilMeses: bienTipo === 'DEVOLUTIVO' ? 60 : undefined,
      depreciacionAcumuladaNICSP: 0,
      estadoFisico: 'BUENO',
    };
    guardarBienAlmacenPublico(item);
    setBienCod('');
    setBienNom('');
    setFuncAsig('');
    setBienValU('');
    setAviso(`Bien ${item.nombre} registrado en ${item.bodega} (${item.tipoBien}).`);
  };

  const handleRadicarPQRSD = (e: React.FormEvent) => {
    e.preventDefault();
    const hoy = new Date();
    const vence = new Date(hoy.getTime() + 21 * 86400000).toISOString().slice(0, 10);
    const r = registrarPQRSD({
      fechaRadicacion: hoy.toISOString().slice(0, 10),
      fechaVencimiento: vence,
      tipo: pqrTipo,
      solicitanteDocumento: pqrDoc.trim(),
      solicitanteNombre: pqrNombre.trim(),
      asunto: pqrAsunto.trim(),
      dependenciaAsignada: pqrDep,
      codigoTRD: pqrTrd,
      estado: 'RADICADO',
    });
    setPqrDoc('');
    setPqrNombre('');
    setPqrAsunto('');
    setAviso(`Radicado ${r.radicado} generado con TRD ${r.codigoTRD} (Vence ${r.fechaVencimiento}).`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-slate-50/90 rounded-2xl p-6 border border-slate-200/90 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Contratación SECOP II, Entes de Control (CHIP / FUT / SIA), Almacén NICSP & Ventanilla PQRSD
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Trazabilidad contractual pública, planos normativos oficiales, bienes por dependencia y gestión documental TRD
        </p>
      </div>

      {aviso && (
        <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs flex justify-between items-center">
          <span className="font-semibold flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{aviso}</span>
          <button onClick={() => setAviso(null)} className="font-bold underline">Cerrar</button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200/90 pb-2">
        {[
          { id: 'reportes', label: 'Entes de Control (CHIP, FUT, SIA, PILA, SECOP II)', icon: FileSpreadsheet },
          { id: 'contratacion', label: 'Contratación Pública & SECOP II', icon: Briefcase },
          { id: 'almacen', label: 'Almacén, Devolutivos & PPE NICSP', icon: Boxes },
          { id: 'pqrsd', label: 'Ventanilla Única (PQRSD & TRD)', icon: Inbox },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold ${
                subTab === t.id ? 'bg-[#0F5132] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== REPORTES ENTES DE CONTROL ==================== */}
      {subTab === 'reportes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              titulo: 'CHIP — CGN Ejecución Presupuestal',
              desc: 'Archivo plano CCPET + Cuenta CGN Resolución 533 listo para cargar al Consolidador CHIP.',
              accion: () => descargarTexto(`CHIP_CCPET_${pub.codigoEntidadCHIP}_${pub.vigenciaActual}.txt`, generarArchivoPlanoCHIP(state, pub)),
            },
            {
              titulo: 'FUT — Formulario Único Territorial',
              desc: 'Ejecución de Ingresos y Gastos territoriales por fuente (Propios, SGP, Regalías).',
              accion: () => descargarTexto(`FUT_${pub.codigoEntidadCHIP}_${pub.vigenciaActual}.csv`, generarArchivoPlanoFUT(state, pub), 'text/csv;charset=utf-8'),
            },
            {
              titulo: 'SIA Observa & SIA Contraloría',
              desc: 'Relación de contratos, modalidades SECOP II, CDP, RP, Obligaciones y Pagos.',
              accion: () => descargarTexto(`SIA_OBSERVA_CONTRALORIA_${pub.vigenciaActual}.txt`, generarArchivoSIA(state, pub)),
            },
            {
              titulo: 'Exportación SECOP II (JSON)',
              desc: 'Paquete estructurado de procesos y contratos vinculados a respaldo presupuestal CDP/RP.',
              accion: () => descargarTexto(`SECOP_II_${pub.vigenciaActual}.json`, generarExportacionSECOPII(state, pub), 'application/json'),
            },
            {
              titulo: 'Planilla PILA (Seguridad Social)',
              desc: 'Archivo plano de aportes a Salud, Pensión, ARL y Parafiscales sobre la planta registrada.',
              accion: () => descargarTexto(`PILA_${new Date().toISOString().slice(0, 7)}.txt`, generarArchivoPlanoPILA(state)),
            },
          ].map((rep) => (
            <div key={rep.titulo} className="bg-white rounded-2xl p-5 border border-slate-200/90 flex flex-col justify-between gap-4 shadow-sm">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{rep.titulo}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{rep.desc}</p>
              </div>
              <button
                type="button"
                onClick={rep.accion}
                className="w-full py-2.5 bg-[#0F5132] hover:bg-[#0c4128] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Generar y Descargar Plano</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ==================== CONTRATACIÓN SECOP II ==================== */}
      {subTab === 'contratacion' && (
        <div className="space-y-5">
          <form onSubmit={handleGuardarContrato} className="bg-white rounded-2xl p-5 border border-slate-200/90 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Proceso SECOP II *</label>
              <input type="text" value={secopProc} onChange={(e) => setSecopProc(e.target.value)} placeholder="CO1.REQ.2026-01" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">N° Contrato *</label>
              <input type="text" value={numCto} onChange={(e) => setNumCto(e.target.value)} placeholder="CTO-PS-012-2026" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Modalidad</label>
              <select value={modalidad} onChange={(e) => setModalidad(e.target.value as any)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                <option value="MINIMA_CUANTIA">Mínima Cuantía</option>
                <option value="CONTRATACION_DIRECTA">Contratación Directa</option>
                <option value="SELECCION_ABREVIADA">Selección Abreviada</option>
                <option value="LICITACION">Licitación Pública</option>
                <option value="CONCURSO_MERITOS">Concurso de Méritos</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Etapa Contractual</label>
              <select value={etapa} onChange={(e) => setEtapa(e.target.value as any)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                <option value="PRECONTRACTUAL">Precontractual</option>
                <option value="CONTRACTUAL">Contractual</option>
                <option value="EJECUCION">En Ejecución</option>
                <option value="LIQUIDADO">Liquidado</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">CDP Respaldo</label>
              <select value={ctoCdpId} onChange={(e) => setCtoCdpId(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                <option value="">-- CDP --</option>
                {pub.cdps.map((c) => <option key={c.id} value={c.id}>{c.numero}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">RP Vinculado</label>
              <select value={ctoRpId} onChange={(e) => setCtoRpId(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                <option value="">-- Sin RP aún --</option>
                {pub.rps.map((r) => <option key={r.id} value={r.id}>{r.numero}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">NIT/CC Contratista *</label>
              <input type="text" value={ctoDoc} onChange={(e) => setCtoDoc(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Contratista *</label>
              <input type="text" value={ctoNombre} onChange={(e) => setCtoNombre(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Objeto Contractual *</label>
              <input type="text" value={ctoObj} onChange={(e) => setCtoObj(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Valor Contrato ($ COP) *</label>
              <input type="number" min={1} value={ctoValor} onChange={(e) => setCtoValor(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Supervisor *</label>
              <input type="text" value={ctoSupervisor} onChange={(e) => setCtoSupervisor(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div className="md:col-span-4">
              <button type="submit" className="px-5 py-2 bg-[#0F5132] text-white text-xs font-bold rounded-lg">
                Registrar Contrato Público
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200/90 text-[10.5px] uppercase text-slate-600">
                <tr>
                  <th className="p-3 text-left">Contrato / SECOP II</th>
                  <th className="p-3 text-left">Etapa</th>
                  <th className="p-3 text-left">Contratista</th>
                  <th className="p-3 text-left">CDP / RP</th>
                  <th className="p-3 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pub.contratos.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3 font-mono font-bold text-[#0F5132]">{c.numeroContrato} <span className="text-slate-400">({c.numeroProcesoSECOP})</span></td>
                    <td className="p-3 font-bold">{c.etapa}</td>
                    <td className="p-3">{c.contratistaNombre}</td>
                    <td className="p-3 font-mono">{c.cdpNumero} / {c.rpNumero || 'Pend.'}</td>
                    <td className="p-3 text-right font-mono font-bold">{fmt(c.valorContrato)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ALMACÉN Y PPE NICSP ==================== */}
      {subTab === 'almacen' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                const res = depreciarBienesPublicosNICSP();
                setAviso(`Depreciación NICSP contabilizada por ${fmt(res.totalDepreciado)}.`);
              }}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg"
            >
              Ejecutar Depreciación Mensual PPE (NICSP)
            </button>
          </div>
          <form onSubmit={handleGuardarBien} className="bg-white rounded-2xl p-5 border border-slate-200/90 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Código Inventario *</label>
              <input type="text" value={bienCod} onChange={(e) => setBienCod(e.target.value)} placeholder="DEV-001" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción del Bien *</label>
              <input type="text" value={bienNom} onChange={(e) => setBienNom(e.target.value)} placeholder="Portátil Secretaría Hacienda" className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Clasificación</label>
              <select value={bienTipo} onChange={(e) => setBienTipo(e.target.value as any)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                <option value="DEVOLUTIVO">Devolutivo (PPE NICSP)</option>
                <option value="CONSUMO">Bien de Consumo</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Bodega</label>
              <input type="text" value={bodega} onChange={(e) => setBodega(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Dependencia *</label>
              <input type="text" value={depAsig} onChange={(e) => setDepAsig(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Funcionario Responsable *</label>
              <input type="text" value={funcAsig} onChange={(e) => setFuncAsig(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Cantidad</label>
              <input type="number" min={1} value={bienCant} onChange={(e) => setBienCant(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Valor Unitario ($ COP) *</label>
              <input type="number" min={1} value={bienValU} onChange={(e) => setBienValU(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
            </div>
            <div className="md:col-span-4">
              <button type="submit" className="px-5 py-2 bg-[#0F5132] text-white text-xs font-bold rounded-lg">
                Ingresar a Almacén / Inventario Público
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200/90 text-[10.5px] uppercase text-slate-600">
                <tr>
                  <th className="p-3 text-left">Código / Bien</th>
                  <th className="p-3 text-left">Tipo / Bodega</th>
                  <th className="p-3 text-left">Dependencia / Responsable</th>
                  <th className="p-3 text-right">Valor Total</th>
                  <th className="p-3 text-right">Deprec. NICSP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pub.bienesAlmacen.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3 font-mono font-bold">{b.codigo} • <span className="font-sans">{b.nombre}</span></td>
                    <td className="p-3">{b.tipoBien} • {b.bodega}</td>
                    <td className="p-3">{b.dependenciaAsignada} ({b.funcionarioResponsable})</td>
                    <td className="p-3 text-right font-mono font-bold">{fmt(b.valorTotal)}</td>
                    <td className="p-3 text-right font-mono text-slate-500">{fmt(b.depreciacionAcumuladaNICSP || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== VENTANILLA PQRSD & TRD ==================== */}
      {subTab === 'pqrsd' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleRadicarPQRSD} className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
              Radicación Ventanilla Única PQRSD (Tabla Retención TRD)
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo Solicitud</label>
                <select value={pqrTipo} onChange={(e) => setPqrTipo(e.target.value as any)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg bg-white">
                  <option value="PETICION">Derecho de Petición</option>
                  <option value="QUEJA">Queja</option>
                  <option value="RECLAMO">Reclamo</option>
                  <option value="SUGERENCIA">Sugerencia</option>
                  <option value="DENUNCIA">Denuncia</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Código Serie TRD *</label>
                <input type="text" value={pqrTrd} onChange={(e) => setPqrTrd(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Doc. Ciudadano *</label>
                <input type="text" value={pqrDoc} onChange={(e) => setPqrDoc(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg font-mono" required />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre Solicitante *</label>
                <input type="text" value={pqrNombre} onChange={(e) => setPqrNombre(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Dependencia Asignada *</label>
              <input type="text" value={pqrDep} onChange={(e) => setPqrDep(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Asunto *</label>
              <input type="text" value={pqrAsunto} onChange={(e) => setPqrAsunto(e.target.value)} className="w-full px-2.5 py-2 text-xs border border-slate-200/90 rounded-lg" required />
            </div>
            <button type="submit" className="w-full py-2 bg-[#0F5132] text-white text-xs font-bold rounded-lg">
              Radicar en Ventanilla Única
            </button>
          </form>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Radicados Registrados ({pub.pqrsd.length})
            </h3>
            <div className="space-y-2 max-h-96 overflow-auto">
              {pub.pqrsd.map((p) => (
                <div key={p.id} className="p-3 rounded-xl border border-slate-200/90 bg-slate-50/90 text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="font-mono text-[#0F5132]">{p.radicado} • {p.tipo}</span>
                    <select
                      value={p.estado}
                      onChange={(e) => cambiarEstadoPQRSD(p.id, e.target.value as any)}
                      className="text-[11px] font-bold border border-slate-200/90 rounded px-2 py-0.5 bg-white"
                    >
                      <option value="RADICADO">RADICADO</option>
                      <option value="EN_TRAMITE">EN TRÁMITE</option>
                      <option value="RESPONDIDO">RESPONDIDO</option>
                    </select>
                  </div>
                  <div className="font-semibold text-slate-800">{p.asunto}</div>
                  <div className="text-[11px] text-slate-500">
                    {p.solicitanteNombre} • TRD {p.codigoTRD} • Vence: {p.fechaVencimiento}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
