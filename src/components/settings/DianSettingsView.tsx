import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Save,
  Wifi,
  RefreshCw,
  Search,
  KeyRound,
  DownloadCloud,
  Server
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { DianConfig } from '../../types';
import { inspeccionarCertificadoP12 } from '../../services/dian/signer';
import {
  isElectronDianAvailable,
  testConnectionDianDirecto,
  getNumberingRangeDianDirecto,
  getStatusDianDirecto,
  DianConnectionTestResult,
  DianNumberingRangeItem,
  DianDirectSendResult,
} from '../../services/dian/dianBridge';

export const DianSettingsView: React.FC = () => {
  const { state, actualizarDianConfig, sincronizarPendientesDian } = useAppStore();
  const [form, setForm] = useState<DianConfig>({ ...state.dianConfig });
  const [passwordCert, setPasswordCert] = useState(state.dianConfig.certificadoPassword || '');
  const [guardadoExitoso, setGuardadoExitoso] = useState(false);
  const [infoCert, setInfoCert] = useState<{
    valido?: boolean;
    sujeto?: string;
    emisor?: string;
    validoHasta?: string;
    error?: string;
  } | null>(() => {
    if (state.dianConfig.certificadoP12Base64) {
      return inspeccionarCertificadoP12(
        state.dianConfig.certificadoP12Base64,
        state.dianConfig.certificadoPassword || ''
      );
    }
    return null;
  });

  const [probandoConexion, setProbandoConexion] = useState(false);
  const [resultadoTest, setResultadoTest] = useState<DianConnectionTestResult | null>(null);

  const [sincronizandoRangos, setSincronizandoRangos] = useState(false);
  const [rangosDian, setRangosDian] = useState<DianNumberingRangeItem[]>([]);
  const [mensajeRangos, setMensajeRangos] = useState<string | null>(null);

  const [trackIdConsulta, setTrackIdConsulta] = useState('');
  const [consultandoTrack, setConsultandoTrack] = useState(false);
  const [resultadoTrack, setResultadoTrack] = useState<DianDirectSendResult | null>(null);
  const [sincronizandoPendientes, setSincronizandoPendientes] = useState(false);
  const [resumenPendientes, setResumenPendientes] = useState<string | null>(null);

  const electronDisponible = isElectronDianAvailable();

  const checklistAlistamiento = useMemo(() => {
    const tieneCert = Boolean(form.certificadoP12Base64) && Boolean(infoCert?.valido);
    const tieneSoftwareReal =
      Boolean(form.softwareId?.trim()) &&
      !form.softwareId.includes('a1b2c3d4') &&
      Boolean(form.softwarePin?.trim());
    const tieneResolucion =
      Boolean(form.resolucionNumero?.trim()) &&
      Boolean(form.prefijo?.trim()) &&
      Boolean(form.claveTecnica?.trim()) &&
      form.rangoHasta >= form.rangoDesde;
    const tieneNit = Boolean(state.empresa.nit) && state.empresa.nit.replace(/\D/g, '').length >= 8;

    return [
      { label: 'Certificado Digital .p12/.pfx vigente + Llave Privada', ok: tieneCert },
      { label: 'Software ID (UUID) y PIN asignados por Portal DIAN', ok: tieneSoftwareReal },
      { label: 'Resolución, Prefijo, Rangos y Clave Técnica DIAN', ok: tieneResolucion },
      { label: 'NIT, DV y Datos Fiscales del Emisor', ok: tieneNit },
      { label: 'Motor Directo Electron (XAdES-BES + WS-Security)', ok: electronDisponible },
    ];
  }, [form, infoCert, state.empresa, electronDisponible]);

  const handleSubirCertificado = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const buffer = event.target?.result as ArrayBuffer;
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);

      const resultado = inspeccionarCertificadoP12(base64, passwordCert);
      setInfoCert(resultado);

      setForm((prev) => ({
        ...prev,
        certificadoP12Base64: base64,
        certificadoNombre: file.name,
        certificadoPassword: passwordCert,
        certificadoVencimiento: resultado.validoHasta,
      }));
    };
    reader.readAsArrayBuffer(file);
  };

  const handleVerificarCertificadoActual = () => {
    if (!form.certificadoP12Base64) {
      setInfoCert({ valido: false, error: 'Primero selecciona un archivo .p12 o .pfx.' });
      return;
    }
    const res = inspeccionarCertificadoP12(form.certificadoP12Base64, passwordCert);
    setInfoCert(res);
    if (res.valido && res.validoHasta) {
      setForm((prev) => ({ ...prev, certificadoPassword: passwordCert, certificadoVencimiento: res.validoHasta }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    actualizarDianConfig({
      ...form,
      certificadoPassword: passwordCert,
    });
    setGuardadoExitoso(true);
    setTimeout(() => setGuardadoExitoso(false), 2500);
  };

  const handleProbarConexionDian = async () => {
    const configActual: DianConfig = { ...form, certificadoPassword: passwordCert };
    actualizarDianConfig(configActual);
    setProbandoConexion(true);
    try {
      const res = await testConnectionDianDirecto(configActual);
      setResultadoTest(res);
    } finally {
      setProbandoConexion(false);
    }
  };

  const handleSincronizarResoluciones = async () => {
    const configActual: DianConfig = { ...form, certificadoPassword: passwordCert };
    actualizarDianConfig(configActual);
    setSincronizandoRangos(true);
    setMensajeRangos(null);
    try {
      const res = await getNumberingRangeDianDirecto({ config: configActual, empresa: state.empresa });
      setRangosDian(res.rangos || []);
      setMensajeRangos(
        res.ok
          ? `DIAN respondió (${res.operationCode}): ${res.operationDescription}`
          : `Respuesta DIAN (${res.operationCode}): ${res.operationDescription}`
      );
    } finally {
      setSincronizandoRangos(false);
    }
  };

  const aplicarRangoDian = (r: DianNumberingRangeItem) => {
    const actualizado: DianConfig = {
      ...form,
      certificadoPassword: passwordCert,
      resolucionNumero: r.resolucionNumero || form.resolucionNumero,
      prefijo: r.prefijo || form.prefijo,
      rangoDesde: r.rangoDesde || form.rangoDesde,
      rangoHasta: r.rangoHasta || form.rangoHasta,
      consecutivoActual: Math.max(form.consecutivoActual, r.rangoDesde || 1),
      resolucionFecha: r.fechaDesde || r.resolucionFecha || form.resolucionFecha,
      resolucionFechaHasta: r.fechaHasta || form.resolucionFechaHasta,
      claveTecnica: r.claveTecnica || form.claveTecnica,
    };
    setForm(actualizado);
    actualizarDianConfig(actualizado);
    setGuardadoExitoso(true);
    setTimeout(() => setGuardadoExitoso(false), 2500);
  };

  const handleConsultarTrackId = async () => {
    if (!trackIdConsulta.trim()) return;
    const configActual: DianConfig = { ...form, certificadoPassword: passwordCert };
    setConsultandoTrack(true);
    setResultadoTrack(null);
    try {
      const clean = trackIdConsulta.trim();
      const res = await getStatusDianDirecto({
        config: configActual,
        trackId: clean,
        useZip: clean.length !== 96,
      });
      setResultadoTrack(res);
    } catch (err: any) {
      setResultadoTrack({
        esValido: false,
        codigo: 'ERR',
        descripcion: err.message || 'Error consultando TrackId',
      });
    } finally {
      setConsultandoTrack(false);
    }
  };

  const handleSincronizarPendientes = async () => {
    actualizarDianConfig({ ...form, certificadoPassword: passwordCert });
    setSincronizandoPendientes(true);
    setResumenPendientes(null);
    try {
      const r = await sincronizarPendientesDian();
      setResumenPendientes(
        `Revisadas: ${r.total} • Aceptadas DIAN: ${r.aceptadas} • Rechazadas: ${r.rechazadas} • Pendientes/Error: ${r.errores}`
      );
    } finally {
      setSincronizandoPendientes(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-5 text-xs">
      {/* Cabecera */}
      <div className="p-5 rounded-[5px] bg-white border border-[#E6E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-slate-900" />
            Conexión Directa DIAN (Software Propio UBL 2.1)
          </h3>
          <p className="text-slate-500 text-xs mt-1">
            Firma electrónica real XAdES-BES (.p12), empaquetado ZIP y transmisión directa WS-Security a WcfDianCustomerServices.
          </p>
        </div>
        <span
          className={`px-3 py-1.5 rounded-[4px] font-bold text-[11px] border shrink-0 ${
 form.usarSimuladorDian
 ? 'bg-amber-50 text-amber-800 border-amber-200'
 : 'bg-emerald-50 text-emerald-800 border-emerald-200'
 }`}
        >
          {form.usarSimuladorDian
            ? 'Modo: Simulador Sandbox Local'
            : form.ambiente === '1'
              ? 'Modo: DIAN Producción Directa'
              : 'Modo: DIAN Habilitación Directa'}
        </span>
      </div>

      {!electronDisponible && (
        <div className="p-4 rounded-[5px] bg-[#FAF9F6] border border-[#D3CEC3] flex items-start gap-3 text-xs text-slate-800">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold text-slate-900">
              Sesión en Navegador Web Cloud — Transmisión SOAP DIAN
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
              Desde el navegador web puedes generar tus facturas, CUFE/CUDE, XML UBL 2.1, PDFs, contabilidad y sincronización en Neon PostgreSQL. Por seguridad TLS/CORS de la DIAN, la prueba directa con certificado <strong>.p12</strong> hacia <code>vpfe.dian.gov.co</code> se ejecuta desde la aplicación de escritorio Windows.
            </p>
          </div>
        </div>
      )}

      {/* Checklist de Alistamiento + Acciones de Sincronización Directa */}
      <div className="p-5 rounded-[5px] bg-slate-900 text-white space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <h4 className="font-bold text-sm flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-400" />
              <span>Centro de Diagnóstico y Sincronización Directa DIAN</span>
            </h4>
            <p className="text-slate-300 text-[11px] mt-0.5">
              Prueba tu certificado .p12 contra los servidores oficiales de la DIAN y descarga tus resoluciones autorizadas sin digitarlas manualmente.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleProbarConexionDian}
              disabled={probandoConexion}
              className="px-3 py-2 rounded-[4px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1.5 disabled:opacity-50"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>{probandoConexion ? 'Probando TLS...' : 'Probar Conexión DIAN'}</span>
            </button>
            <button
              type="button"
              onClick={handleSincronizarResoluciones}
              disabled={sincronizandoRangos}
              className="px-3 py-2 rounded-[4px] bg-white text-slate-900 hover:bg-[#EFECE6] font-bold text-[11px] flex items-center gap-1.5 disabled:opacity-50"
            >
              <DownloadCloud className="w-3.5 h-3.5" />
              <span>{sincronizandoRangos ? 'Consultando...' : 'Sincronizar Resoluciones'}</span>
            </button>
          </div>
        </div>

        {/* Checklist */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {checklistAlistamiento.map((item, idx) => (
            <div
              key={idx}
              className={`px-3 py-2 rounded-[4px] border text-[11px] flex items-center gap-2 ${
 item.ok
 ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
 : 'bg-slate-800 border-slate-700 text-amber-200'
 }`}
            >
              {item.ok ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        {/* Resultado Test Conexión */}
        {resultadoTest && (
          <div
            className={`p-3.5 rounded-[4px] border text-[11px] space-y-1.5 ${
 resultadoTest.ok
 ? 'bg-emerald-950/70 border-emerald-600 text-emerald-100'
 : 'bg-rose-950/60 border-rose-600 text-rose-100'
 }`}
          >
            <div className="font-bold flex flex-wrap items-center justify-between gap-2">
              <span>
                {resultadoTest.ok
                  ? '✓ Conexión Directa DIAN Lista (TLS + WCF + Certificado Válido)'
                  : '⚠ Diagnóstico de Conexión Directa DIAN'}
              </span>
              <span className="font-mono text-[10px]">
                HTTP {resultadoTest.httpStatus || 0} • {resultadoTest.latencyMs}ms • {resultadoTest.tlsProtocol || 'N/A'}
              </span>
            </div>
            <div className="font-mono text-[10.5px] opacity-90">Endpoint: {resultadoTest.endpointUrl}</div>
            {resultadoTest.networkError && (
              <div className="text-rose-200">Red/WCF: {resultadoTest.networkError}</div>
            )}
            {resultadoTest.certError && (
              <div className="text-amber-200">Certificado .p12: {resultadoTest.certError}</div>
            )}
            {resultadoTest.certInfo && (
              <div className="text-[10.5px] opacity-95">
                Certificado: {resultadoTest.certInfo.sujeto} • Vence: {resultadoTest.certInfo.validoHasta}
              </div>
            )}
          </div>
        )}

        {/* Resoluciones devueltas por GetNumberingRange */}
        {mensajeRangos && (
          <div className="p-3 rounded-[4px] bg-slate-800 border border-slate-700 space-y-2">
            <div className="text-[11px] font-bold text-emerald-300">{mensajeRangos}</div>
            {rangosDian.length > 0 && (
              <div className="space-y-1.5">
                {rangosDian.map((r, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded bg-slate-900 border border-slate-700 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]"
                  >
                    <div>
                      <strong className="text-white">
                        Prefijo {r.prefijo} • Res. {r.resolucionNumero}
                      </strong>{' '}
                      <span className="text-slate-300">
                        ({r.rangoDesde} → {r.rangoHasta}) • Vigencia: {r.fechaDesde} a {r.fechaHasta}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => aplicarRangoDian(r)}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-bold text-[10.5px]"
                    >
                      Aplicar Resolución
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Consultar TrackId / Sincronizar facturas pendientes */}
        <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={trackIdConsulta}
              onChange={(e) => setTrackIdConsulta(e.target.value)}
              placeholder="Consultar TrackId / ZipKey o CUFE/CUDE directo en DIAN (GetStatus)..."
              className="w-full pl-8 pr-3 py-1.5 rounded-[4px] bg-slate-800 border border-slate-700 text-white font-mono text-[11px] placeholder:text-slate-400"
            />
          </div>
          <button
            type="button"
            onClick={handleConsultarTrackId}
            disabled={consultandoTrack || !trackIdConsulta.trim()}
            className="px-3 py-1.5 rounded-[4px] bg-slate-700 hover:bg-slate-600 text-white font-bold text-[11px] disabled:opacity-50"
          >
            {consultandoTrack ? 'Consultando...' : 'Consultar GetStatus'}
          </button>
          <button
            type="button"
            onClick={handleSincronizarPendientes}
            disabled={sincronizandoPendientes}
            className="px-3 py-1.5 rounded-[4px] bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${sincronizandoPendientes ? 'animate-spin' : ''}`} />
            <span>{sincronizandoPendientes ? 'Sincronizando...' : 'Sincronizar Pendientes'}</span>
          </button>
        </div>

        {resumenPendientes && (
          <div className="text-[11px] font-mono text-emerald-300 bg-slate-800 px-3 py-2 rounded border border-slate-700">
            {resumenPendientes}
          </div>
        )}

        {resultadoTrack && (
          <div
            className={`p-3 rounded-[4px] border text-[11px] space-y-1 ${
 resultadoTrack.esValido
 ? 'bg-emerald-950/70 border-emerald-600 text-emerald-100'
 : 'bg-amber-950/70 border-amber-600 text-amber-100'
 }`}
          >
            <div className="font-bold">
              Código DIAN: {resultadoTrack.codigo} — {resultadoTrack.descripcion}
            </div>
            {resultadoTrack.reglasValidacion && resultadoTrack.reglasValidacion.length > 0 && (
              <ul className="list-disc pl-4 text-[10.5px] opacity-90">
                {resultadoTrack.reglasValidacion.map((reg, idx) => (
                  <li key={idx}>{reg}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Formulario Principal de Parámetros DIAN */}
      <form onSubmit={handleSubmit} className="p-6 rounded-[5px] bg-white border border-[#E6E3DC] space-y-6">
        <div className="p-4 rounded-[5px] bg-[#FAF9F6] border border-[#E6E3DC] space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="font-bold text-slate-900 text-sm">Modo Simulador / Sandbox Local</span>
              <p className="text-slate-500 text-xs mt-0.5">
                Desactívalo para firmar con XAdES-BES real y transmitir directamente a los servidores WebService (WCF) de la DIAN.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={form.usarSimuladorDian}
                onChange={(e) => setForm({ ...form, usarSimuladorDian: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E6E3DC]">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ambiente DIAN *</label>
              <select
                value={form.ambiente}
                onChange={(e) => setForm({ ...form, ambiente: e.target.value as '1' | '2' })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
              >
                <option value="2">2 - Habilitación / Set de Pruebas (vpfe-hab.dian.gov.co)</option>
                <option value="1">1 - Producción en Vivo (vpfe.dian.gov.co)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">TestSetId (Set de Pruebas)</label>
              <input
                type="text"
                value={form.testSetId}
                onChange={(e) => setForm({ ...form, testSetId: e.target.value })}
                placeholder="ID entregado por el portal DIAN"
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Credenciales de Software */}
        <div className="space-y-4">
          <h4 className="font-bold text-slate-900 uppercase text-xs tracking-wider border-b border-[#E6E3DC] pb-2">
            Identificación del Software Propio en la DIAN
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Software ID (UUID) *</label>
              <input
                type="text"
                value={form.softwareId}
                onChange={(e) => setForm({ ...form, softwareId: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">PIN del Software *</label>
              <input
                type="password"
                value={form.softwarePin}
                onChange={(e) => setForm({ ...form, softwarePin: e.target.value })}
                autoComplete="current-password"
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Clave Técnica de la Resolución *</label>
            <input
              type="text"
              value={form.claveTecnica}
              onChange={(e) => setForm({ ...form, claveTecnica: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>
        </div>

        {/* Resolución y Rangos de Facturación */}
        <div className="space-y-4 pt-2">
          <h4 className="font-bold text-slate-900 uppercase text-xs tracking-wider border-b border-[#E6E3DC] pb-2">
            Resolución de Numeración DIAN
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Número de Resolución</label>
              <input
                type="text"
                value={form.resolucionNumero}
                onChange={(e) => setForm({ ...form, resolucionNumero: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Prefijo Autorizado</label>
              <input
                type="text"
                value={form.prefijo}
                onChange={(e) => setForm({ ...form, prefijo: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-bold font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Consecutivo Actual</label>
              <input
                type="number"
                value={form.consecutivoActual}
                onChange={(e) => setForm({ ...form, consecutivoActual: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Rango Desde</label>
              <input
                type="number"
                value={form.rangoDesde}
                onChange={(e) => setForm({ ...form, rangoDesde: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Rango Hasta</label>
              <input
                type="number"
                value={form.rangoHasta}
                onChange={(e) => setForm({ ...form, rangoHasta: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vigencia Desde</label>
              <input
                type="date"
                value={form.resolucionFecha}
                onChange={(e) => setForm({ ...form, resolucionFecha: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vigencia Hasta</label>
              <input
                type="date"
                value={form.resolucionFechaHasta}
                onChange={(e) => setForm({ ...form, resolucionFechaHasta: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Certificado Digital .p12 / .pfx */}
        <div className="space-y-4 pt-2">
          <h4 className="font-bold text-slate-900 uppercase text-xs tracking-wider border-b border-[#E6E3DC] pb-2">
            Certificado Digital de Firma Electrónica (.p12 / .pfx)
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <label className="block font-semibold text-slate-700 mb-1">Contraseña del Certificado</label>
              <input
                type="password"
                value={passwordCert}
                onChange={(e) => setPasswordCert(e.target.value)}
                placeholder="Contraseña del archivo .p12"
                autoComplete="current-password"
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="block font-semibold text-slate-700 mb-1">Cargar Archivo .p12 o .pfx</label>
              <label className="flex items-center justify-center gap-2 px-3 py-2 bg-[#FAF9F6] hover:bg-slate-200 text-slate-700 rounded-[4px] cursor-pointer transition border border-[#D3CEC3] font-medium">
                <Upload className="w-4 h-4 text-slate-700" />
                <span className="truncate max-w-[200px]">{form.certificadoNombre || 'Seleccionar Certificado...'}</span>
                <input
                  type="file"
                  accept=".p12,.pfx"
                  onChange={handleSubirCertificado}
                  className="hidden"
                />
              </label>
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={handleVerificarCertificadoActual}
                className="w-full px-3 py-2 bg-white hover:bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] font-bold text-slate-800 flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Validar .p12</span>
              </button>
            </div>
          </div>

          {infoCert && (
            <div
              className={`p-4 rounded-[5px] border text-xs ${
 infoCert.valido
 ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
 : 'bg-rose-50 border-rose-200 text-rose-800'
 }`}
            >
              {infoCert.valido ? (
                <div>
                  <p className="font-bold">✓ Certificado Digital Válido, Vigente y con Llave Privada RSA</p>
                  <p className="text-[11px] mt-0.5">Sujeto: {infoCert.sujeto}</p>
                  {infoCert.emisor && <p className="text-[11px]">Emisor: {infoCert.emisor}</p>}
                  <p className="text-[11px]">Vigencia hasta: {infoCert.validoHasta}</p>
                </div>
              ) : (
                <div>
                  <p className="font-bold">⚠ Revisa el certificado digital:</p>
                  <p className="text-[11px]">{infoCert.error}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-[#E6E3DC]">
          {guardadoExitoso ? (
            <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Parámetros DIAN actualizados correctamente</span>
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            className="px-6 py-2.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-[4px] flex items-center gap-2 transition"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Parámetros DIAN</span>
          </button>
        </div>
      </form>
    </div>
  );
};
