import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sidebar, TabActiva } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { CommandPaletteModal } from './components/layout/CommandPaletteModal';
import { DashboardView } from './components/dashboard/DashboardView';
import { InvoicesListView } from './components/invoicing/InvoicesListView';
import { NewInvoiceModal } from './components/invoicing/NewInvoiceModal';
import { InvoiceDetailModal } from './components/invoicing/InvoiceDetailModal';
import { CreditNotesView } from './components/creditNotes/CreditNotesView';
import { QuotesView } from './components/quotes/QuotesView';
import { PurchasesView } from './components/purchases/PurchasesView';
import { SupportDocView } from './components/supportDoc/SupportDocView';
import { PayrollView } from './components/payroll/PayrollView';
import { ContactsListView } from './components/contacts/ContactsListView';
import { ProductsListView } from './components/inventory/ProductsListView';
import { PucTreeView } from './components/accounting/PucTreeView';
import { AccountingEntriesView } from './components/accounting/AccountingEntriesView';
import { FinancialReportsView } from './components/accounting/FinancialReportsView';
import { AssemblyAndForensicsView } from './components/assembly/AssemblyAndForensicsView';
import { InvestmentSimulatorView } from './components/simulator/InvestmentSimulatorView';
import { TreasuryView } from './components/treasury/TreasuryView';
import { TaxCertificatesView } from './components/taxCertificates/TaxCertificatesView';
import { ExogenaView } from './components/exogena/ExogenaView';
import { CompanySettingsView } from './components/settings/CompanySettingsView';
import { DianSettingsView } from './components/settings/DianSettingsView';
import { BackupView } from './components/settings/BackupView';
import { DebitNotesView } from './components/debitNotes/DebitNotesView';
import { RadianEventsView } from './components/radian/RadianEventsView';
import { BankReconciliationView } from './components/reconciliation/BankReconciliationView';
import { FiscalClosingView } from './components/closing/FiscalClosingView';
import { TaxFormsView } from './components/taxForms/TaxFormsView';
import { AuditLogView } from './components/audit/AuditLogView';
import { AssetsAndKardexView } from './components/assets/AssetsAndKardexView';
import { SupabaseConfigView } from './components/database/SupabaseConfigView';
import { PublicBudgetView } from './components/publicSector/PublicBudgetView';
import { MunicipalTaxesView } from './components/publicSector/MunicipalTaxesView';
import { PublicProcurementAndControlView } from './components/publicSector/PublicProcurementAndControlView';
import { LoginView } from './components/auth/LoginView';
import { Factura, Usuario } from './types';
import { useAppStore } from './db/store';
import { NeonWorkerService, ERP_APP_VERSION } from './services/cloud/neonWorkerClient';
import { isWebCloudRuntime } from './services/cloud/runtimeEnv';
import { verificarPermisoModulo } from './services/auth/rbac';
import { ShieldAlert, Clock, AlertTriangle, Info, X } from 'lucide-react';

const SESSION_KEY = 'neurolabs_erp_session_v1';

export const App: React.FC = () => {
  const {
    state,
    registrarAuditoria,
    actualizarEstadoLicenciaCloud,
    configurarCloudNeon,
    cerrarSesionWebCloud,
  } = useAppStore();

  const [usuarioActual, setUsuarioActual] = useState<Usuario | null>(() => {
    try {
      const sesionGuardada = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      if (sesionGuardada) {
        const parsed: Usuario = JSON.parse(sesionGuardada);
        if (parsed.nombreCompleto === 'Laura Restrepo (C.P. 129840-T)') {
          parsed.nombreCompleto = 'Contador Público (NeuroLabs)';
        } else if (parsed.nombreCompleto === 'Andrés Gómez') {
          parsed.nombreCompleto = 'Auxiliar Contable (NeuroLabs)';
        }
        return parsed;
      }
    } catch (e) {
      console.error('Error restaurando sesión:', e);
    }
    return null;
  });

  const [motivoLogout, setMotivoLogout] = useState<string | null>(null);
  const [avisoDescartado, setAvisoDescartado] = useState(false);
  const [segundosRestantesAviso, setSegundosRestantesAviso] = useState<number | null>(null);
  const ultimaActividadRef = useRef<number>(Date.now());

  const [tabActiva, setTabActiva] = useState<TabActiva>('dashboard');
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const cambiarTab = (nuevaTab: TabActiva) => {
    setMenuMovilAbierto(false);
    if (tabActiva === nuevaTab) return;
    if (!(document as any).startViewTransition) {
      setTabActiva(nuevaTab);
      return;
    }
    (document as any).startViewTransition(() => {
      setTabActiva(nuevaTab);
    });
  };

  const [modalNuevaFacturaAbierto, setModalNuevaFacturaAbierto] = useState(false);
  const [facturaSeleccionada, setFacturaSeleccionada] = useState<Factura | null>(null);
  const [modalDetalleFacturaAbierto, setModalDetalleFacturaAbierto] = useState(false);
  const [commandPaletteAbierto, setCommandPaletteAbierto] = useState(false);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteAbierto((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  const handleLogin = (user: Usuario, recordar: boolean) => {
    setMotivoLogout(null);
    setAvisoDescartado(false);
    setSegundosRestantesAviso(null);
    ultimaActividadRef.current = Date.now();
    setUsuarioActual(user);
    try {
      if (recordar) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } else {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
      }
    } catch (e) {
      console.error('Error guardando sesión:', e);
    }
  };

  const handleCerrarSesion = useCallback((razon?: string) => {
    if (razon) {
      setMotivoLogout(razon);
      registrarAuditoria('SISTEMA', 'EDITAR', `Cierre de sesión automático: ${razon}`);
    } else if (usuarioActual) {
      registrarAuditoria('SISTEMA', 'EDITAR', `Cierre de sesión manual de ${usuarioActual.nombreCompleto}`);
    }
    setSegundosRestantesAviso(null);
    setUsuarioActual(null);
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {
      console.error('Error cerrando sesión:', e);
    }
    if (isWebCloudRuntime()) {
      cerrarSesionWebCloud(false);
    }
  }, [registrarAuditoria, usuarioActual, cerrarSesionWebCloud]);

  // 1. Cierre automático de sesión por inactividad (configurable, por defecto 15 minutos)
  const inactividadMinutos = state.inactividadMinutos || 15;

  useEffect(() => {
    if (!usuarioActual) return;

    ultimaActividadRef.current = Date.now();
    const registrarActividad = () => {
      // Si ya apareció el conteo regresivo final, exigimos clic explícito en "Seguir trabajando"
      if (segundosRestantesAviso === null) {
        ultimaActividadRef.current = Date.now();
      }
    };

    const eventos: Array<keyof WindowEventMap> = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    eventos.forEach((ev) => window.addEventListener(ev, registrarActividad, { passive: true }));

    const timer = window.setInterval(() => {
      const limiteSeg = inactividadMinutos * 60;
      const transcurridoSeg = Math.floor((Date.now() - ultimaActividadRef.current) / 1000);
      const restanteSeg = limiteSeg - transcurridoSeg;

      if (restanteSeg <= 0) {
        window.clearInterval(timer);
        handleCerrarSesion(`Tu sesión se cerró tras ${inactividadMinutos} min de inactividad por seguridad.`);
      } else if (restanteSeg <= 60) {
        setSegundosRestantesAviso(restanteSeg);
      } else if (segundosRestantesAviso !== null) {
        setSegundosRestantesAviso(null);
      }
    }, 1000);

    return () => {
      eventos.forEach((ev) => window.removeEventListener(ev, registrarActividad));
      window.clearInterval(timer);
    };
  }, [usuarioActual, inactividadMinutos, segundosRestantesAviso, handleCerrarSesion]);

  // 2. Heartbeat Cloud 24/7: verifica licencia activa, vencimiento, revocación y comunicados remotos
  useEffect(() => {
    if (!usuarioActual) return;
    if (state.cloudProvider !== 'NEON_WORKER' || !state.cloudNeonConfig?.jwtToken || !state.cloudNeonConfig?.workerUrl) {
      return;
    }

    const verificarLicenciaEnVivo = async () => {
      const res = await NeonWorkerService.checkSession(state.cloudNeonConfig!, ERP_APP_VERSION);
      if (!res.ok) {
        if (res.bloqueado || res.revocado) {
          configurarCloudNeon({
            jwtToken: undefined,
            conectado: false,
            ...(res.bloqueado ? { licenciaEstado: 'SUSPENDIDO', bloqueoMensaje: res.mensaje } : {}),
          });
          handleCerrarSesion(res.mensaje || 'Tu sesión fue cerrada por administración SaaS.');
        }
        return;
      }
      if (res.empresa) {
        actualizarEstadoLicenciaCloud({
          estado: res.empresa.estado,
          plan: res.empresa.plan,
          fechaVencimiento: res.empresa.fechaVencimiento || undefined,
          maxUsuarios: res.empresa.maxUsuarios,
          avisoMensaje: res.empresa.avisoMensaje || undefined,
          avisoTipo: res.empresa.avisoTipo || 'INFO',
          bloqueoMensaje: undefined,
        });
      }
    };

    verificarLicenciaEnVivo();
    const hb = window.setInterval(verificarLicenciaEnVivo, 180_000); // Cada 3 minutos
    return () => window.clearInterval(hb);
  }, [usuarioActual?.id, state.cloudProvider, state.cloudNeonConfig?.jwtToken, state.cloudNeonConfig?.workerUrl]);

  useEffect(() => {
    const esAlcaldia = state.empresa?.perfilNormativo === 'PUBLICO_ALCALDIA';
    const tabsSoloPrivado: TabActiva[] = [
      'dashboard',
      'cotizaciones',
      'notas_debito',
      'compras',
      'radian',
      'tesoreria',
      'asamblea',
      'simulador',
      'impuestos_dian',
      'inventario',
      'kardex_activos',
    ];
    if (esAlcaldia && tabsSoloPrivado.includes(tabActiva)) {
      setTabActiva('pub_presupuesto');
    } else if (!esAlcaldia && tabActiva.startsWith('pub_')) {
      setTabActiva('dashboard');
    }
  }, [state.empresa?.perfilNormativo, tabActiva]);

  const titulosTabs: Record<TabActiva, { titulo: string; subtitulo: string }> = {
    dashboard: {
      titulo: 'Resumen Gerencial',
      subtitulo: 'Liquidez disponible, facturación, cartera y centros de informe',
    },
    facturacion: {
      titulo: 'Facturación Electrónica',
      subtitulo: 'Emisión, firma digital XAdES-BES, CUFE y validación directa ante la DIAN',
    },
    notas_credito: {
      titulo: 'Notas Crédito Electrónicas',
      subtitulo: 'Devoluciones, anulaciones y reversión contable sincronizada',
    },
    notas_debito: {
      titulo: 'Notas Débito Electrónicas',
      subtitulo: 'Ajustes por mayor valor, intereses moratorios y cobros adicionales',
    },
    cotizaciones: {
      titulo: 'Cotizaciones y Propuestas',
      subtitulo: 'Presupuestos comerciales convertibles a factura electrónica',
    },
    compras: {
      titulo: 'Compras y Cuentas por Pagar',
      subtitulo: 'Causación de facturas de proveedores, retenciones y pagos',
    },
    radian: {
      titulo: 'Eventos RADIAN (Título Valor)',
      subtitulo: 'Acuse de recibo (030), recibo de bien (032) y aceptación (033) ante la DIAN',
    },
    soporte_doc: {
      titulo: 'Documento Soporte Electrónico',
      subtitulo: 'Soporte fiscal para compras a personas no obligadas a facturar',
    },
    nomina: {
      titulo: 'Talento Humano y Nómina',
      subtitulo: 'Liquidación salarial, prestaciones sociales, aportes y nómina electrónica',
    },
    terceros: {
      titulo: 'Directorio de Terceros',
      subtitulo: 'Clientes, proveedores y contratistas con verificación de NIT',
    },
    inventario: {
      titulo: 'Catálogo de Productos y Servicios',
      subtitulo: 'Precios, costos, tarifas de IVA y cuentas contables asociadas',
    },
    kardex_activos: {
      titulo: 'Inventario Kardex y Activos Fijos',
      subtitulo: 'Valuación por promedio ponderado y depreciación mensual',
    },
    puc: {
      titulo: 'Plan Único de Cuentas',
      subtitulo: 'Estructura contable colombiana por clases, grupos y cuentas auxiliares',
    },
    asientos: {
      titulo: 'Libro Diario y Asientos',
      subtitulo: 'Comprobantes contables registrados con control de partida doble',
    },
    reportes: {
      titulo: 'Estados Financieros y Socios',
      subtitulo: 'Balance General, PyG, comprobación, libro de accionistas y reparto 60/40',
    },
    asamblea: {
      titulo: 'Junta de Socios y Auditoría',
      subtitulo: 'Quórum accionario, dictamen financiero, reparto 60/40 y actas formales',
    },
    simulador: {
      titulo: 'Planeación Financiera e Inversión',
      subtitulo: 'Metas de compra, rotación de inventario, ahorro por períodos y control real',
    },
    conciliacion: {
      titulo: 'Conciliación Bancaria',
      subtitulo: 'Cruce entre extractos bancarios y movimientos contables de bancos',
    },
    cierre_fiscal: {
      titulo: 'Cierre Contable Anual',
      subtitulo: 'Cierre de ingresos, costos y gastos hacia utilidad o pérdida del ejercicio',
    },
    tesoreria: {
      titulo: 'Tesorería, Cajas y Bancos',
      subtitulo: 'Caja General, Caja Menor, Bancos, ingresos internos y comprobantes de egreso',
    },
    impuestos_dian: {
      titulo: 'Declaraciones Tributarias',
      subtitulo: 'Borradores de IVA (300), Retención en la Fuente (350) e ICA municipal',
    },
    certificados_tributarios: {
      titulo: 'Certificados de Retención',
      subtitulo: 'Expedición en PDF de retenciones practicadas a terceros (Art. 381 E.T.)',
    },
    exogena: {
      titulo: 'Información Exógena DIAN',
      subtitulo: 'Formatos 1001, 1007, 1008 y 1009 listos para exportación',
    },
    auditoria: {
      titulo: 'Auditoría y Control de Usuarios',
      subtitulo: 'Bitácora de movimientos, roles y permisos del equipo',
    },
    config_empresa: {
      titulo: 'Perfil Corporativo',
      subtitulo: 'Razón social, NIT, responsabilidades fiscales y domicilio tributario',
    },
    config_dian: {
      titulo: 'Conexión Directa DIAN',
      subtitulo: 'Certificado .p12, Software ID, resoluciones autorizadas y estado de envíos',
    },
    respaldos: {
      titulo: 'Copias de Seguridad',
      subtitulo: 'Respaldo y restauración local de la información contable',
    },
    supabase: {
      titulo: 'Respaldo en la Nube',
      subtitulo: 'Sincronización centralizada de la base de datos en la nube 24/7',
    },
    pub_presupuesto: {
      titulo: 'Presupuesto Público CCPET & Cadena Presupuestal',
      subtitulo: 'Apropiaciones CCPET, CDP, RP, Obligaciones NICSP, Órdenes de Pago y PAC por fuente',
    },
    pub_tributario: {
      titulo: 'Rentas Municipales, Predial IGAC & Asobancaria',
      subtitulo: 'Catastro IGAC, Predial Unificado, ICA, Estampillas y lectura de archivos bancarios',
    },
    pub_control: {
      titulo: 'SECOP II, Entes de Control (CHIP/FUT/SIA), Almacén & PQRSD',
      subtitulo: 'Contratación pública, exportadores oficiales CGN/DNP/Contraloría, PPE NICSP y TRD',
    },
  };

  const verDetalleFactura = (factura: Factura) => {
    setFacturaSeleccionada(factura);
    setModalDetalleFacturaAbierto(true);
  };

  // Si no hay usuario autenticado, mostrar exclusivamente la pantalla de Login
  if (!usuarioActual) {
    return <LoginView onLogin={handleLogin} avisoExterno={motivoLogout} />;
  }

  const permisoTab = verificarPermisoModulo(usuarioActual.rol, tabActiva);
  const fechaVenc = state.cloudNeonConfig?.fechaVencimiento;
  const diasParaVencer = fechaVenc
    ? Math.ceil((new Date(fechaVenc).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const mostrarAvisoVencimiento = diasParaVencer !== null && diasParaVencer <= 7 && diasParaVencer >= 0;
  const avisoRemoto = state.cloudNeonConfig?.avisoMensaje;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F6F5F1] text-slate-900 font-sans">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-1.5 focus:bg-[#0F5132] focus:text-white focus:text-xs focus:font-bold focus:rounded-[4px]"
      >
        Saltar al contenido principal
      </a>
      {/* Barra Lateral Izquierda (Escritorio + Drawer Móvil) */}
      <Sidebar 
        tabActiva={tabActiva} 
        setTabActiva={cambiarTab} 
        menuMovilAbierto={menuMovilAbierto}
        onCerrarMenuMovil={() => setMenuMovilAbierto(false)}
        rolUsuario={usuarioActual.rol}
        onAbrirBuscador={() => setCommandPaletteAbierto(true)}
      />

      {/* Área de Trabajo Principal */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Encabezado Superior */}
        <Header
          titulo={titulosTabs[tabActiva].titulo}
          subtitulo={titulosTabs[tabActiva].subtitulo}
          onNuevaFactura={() => setModalNuevaFacturaAbierto(true)}
          onNavegar={cambiarTab}
          usuarioActual={usuarioActual}
          onCerrarSesion={() => handleCerrarSesion()}
          onToggleMenuMovil={() => setMenuMovilAbierto(!menuMovilAbierto)}
          menuMovilAbierto={menuMovilAbierto}
          onAbrirBuscador={() => setCommandPaletteAbierto(true)}
        />

        {/* Banner de Comunicado Remoto o Próximo Vencimiento SaaS */}
        {!avisoDescartado && (avisoRemoto || mostrarAvisoVencimiento) && (
          <div className={`px-4 py-2 text-xs border-b flex items-center justify-between gap-3 ${
            state.cloudNeonConfig?.avisoTipo === 'CRITICAL'
              ? 'bg-red-50 border-red-200 text-red-900'
              : state.cloudNeonConfig?.avisoTipo === 'WARNING' || mostrarAvisoVencimiento
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-center gap-2 font-semibold">
              {state.cloudNeonConfig?.avisoTipo === 'INFO' && !mostrarAvisoVencimiento ? (
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {avisoRemoto
                  ? avisoRemoto
                  : `Aviso de suscripción: tu licencia vence en ${diasParaVencer} día(s) (${fechaVenc?.slice(0, 10)}). Renueva a tiempo para evitar interrupciones en la nube.`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAvisoDescartado(true)}
              className="p-1 rounded-[4px] hover:bg-black/5 shrink-0"
              aria-label="Ocultar aviso"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Vista Activa (Protegida por RBAC según rol) */}
        <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 lg:p-5 w-full focus:outline-none">
          {!permisoTab.permitido ? (
            <div className="max-w-lg mx-auto mt-10 bg-white border border-[#E6E3DC] rounded-[5px] p-6 text-center space-y-4">
              <div className="w-10 h-10 rounded-[4px] bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Módulo Restringido por Perfil ({usuarioActual.rol})</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{permisoTab.motivo}</p>
              <button
                type="button"
                onClick={() => cambiarTab('dashboard')}
                className="px-4 py-2 bg-[#0F5132] text-white text-xs font-bold rounded-[5px] hover:bg-[#0B3D26]"
              >
                Volver al Resumen Gerencial
              </button>
            </div>
          ) : (
            <>
          {tabActiva === 'dashboard' && (
            <DashboardView
              onNuevaFactura={() => setModalNuevaFacturaAbierto(true)}
              onVerFactura={verDetalleFactura}
              onIrAFacturacion={() => cambiarTab('facturacion')}
              onIrAModulo={(tab) => cambiarTab(tab)}
            />
          )}

          {tabActiva === 'facturacion' && (
            <InvoicesListView
              onNuevaFactura={() => setModalNuevaFacturaAbierto(true)}
              onVerFactura={verDetalleFactura}
            />
          )}

          {tabActiva === 'notas_credito' && <CreditNotesView />}

          {tabActiva === 'notas_debito' && <DebitNotesView />}

          {tabActiva === 'cotizaciones' && <QuotesView />}

          {tabActiva === 'compras' && <PurchasesView />}

          {tabActiva === 'radian' && <RadianEventsView />}

          {tabActiva === 'soporte_doc' && <SupportDocView />}

          {tabActiva === 'nomina' && <PayrollView />}

          {tabActiva === 'terceros' && <ContactsListView />}

          {tabActiva === 'inventario' && <ProductsListView />}

          {tabActiva === 'kardex_activos' && <AssetsAndKardexView />}

          {tabActiva === 'puc' && <PucTreeView />}

          {tabActiva === 'asientos' && <AccountingEntriesView />}

          {tabActiva === 'reportes' && <FinancialReportsView />}

          {tabActiva === 'asamblea' && <AssemblyAndForensicsView />}

          {tabActiva === 'simulador' && <InvestmentSimulatorView />}

          {tabActiva === 'conciliacion' && <BankReconciliationView />}

          {tabActiva === 'cierre_fiscal' && <FiscalClosingView />}

          {tabActiva === 'tesoreria' && <TreasuryView />}

          {tabActiva === 'impuestos_dian' && <TaxFormsView />}

          {tabActiva === 'certificados_tributarios' && <TaxCertificatesView />}

          {tabActiva === 'exogena' && <ExogenaView />}

          {tabActiva === 'auditoria' && <AuditLogView />}

          {tabActiva === 'config_empresa' && <CompanySettingsView />}

          {tabActiva === 'config_dian' && <DianSettingsView />}

          {tabActiva === 'supabase' && <SupabaseConfigView />}

          {tabActiva === 'pub_presupuesto' && <PublicBudgetView />}

          {tabActiva === 'pub_tributario' && <MunicipalTaxesView />}

          {tabActiva === 'pub_control' && <PublicProcurementAndControlView />}

          {tabActiva === 'respaldos' && <BackupView />}
            </>
          )}
        </main>
      </div>

      {/* Aviso de Cierre Automático de Sesión por Inactividad (últimos 60 segundos) */}
      {segundosRestantesAviso !== null && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-[#E6E3DC] shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Bloqueo Automático por Seguridad</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Tu sesión lleva inactiva casi {inactividadMinutos} minutos y se cerrará en{' '}
                <span className="font-mono font-bold text-red-600">{segundosRestantesAviso}s</span>.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleCerrarSesion()}
                className="flex-1 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cerrar Ahora
              </button>
              <button
                type="button"
                onClick={() => {
                  ultimaActividadRef.current = Date.now();
                  setSegundosRestantesAviso(null);
                }}
                className="flex-1 py-2 text-xs font-bold text-white bg-[#0F5132] hover:bg-[#0c4128] rounded-lg shadow-sm"
              >
                Seguir Trabajando
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Emisión de Nueva Factura */}
      <NewInvoiceModal
        isOpen={modalNuevaFacturaAbierto}
        onClose={() => setModalNuevaFacturaAbierto(false)}
        onFacturaCreada={(nuevaFactura) => {
          verDetalleFactura(nuevaFactura);
        }}
      />

      {/* Modal para Ver Detalle y XML de Factura */}
      <InvoiceDetailModal
        factura={facturaSeleccionada}
        isOpen={modalDetalleFacturaAbierto}
        onClose={() => {
          setModalDetalleFacturaAbierto(false);
          setFacturaSeleccionada(null);
        }}
      />

      {/* Paleta Rápida de Navegación (Ctrl+K) */}
      <CommandPaletteModal
        isOpen={commandPaletteAbierto}
        onClose={() => setCommandPaletteAbierto(false)}
        onSelectTab={cambiarTab}
        onNuevaFactura={() => setModalNuevaFacturaAbierto(true)}
        rolUsuario={usuarioActual.rol}
        esAlcaldia={state.empresa?.perfilNormativo === 'PUBLICO_ALCALDIA'}
      />
    </div>
  );
};

export default App;
