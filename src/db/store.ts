import { useState, useEffect } from 'react';
import { 
  AppState, 
  Empresa, 
  DianConfig, 
  Tercero, 
  Producto, 
  Factura, 
  EstadoFacturaDian,
  NotaCredito, 
  NotaDebito,
  EventoRadian,
  TipoEventoRadian,
  MotivoNotaDebitoDian,
  FacturaCompra, 
  DocumentoSoporte, 
  Empleado, 
  LiquidacionNomina, 
  Cotizacion, 
  AsientoContable, 
  CuentaPuc, 
  MovimientoTesoreria,
  PartidaExtracto,
  Usuario,
  RegistroAuditoria,
  MovimientoKardex,
  ActivoFijo,
  SupabaseConfig,
  CloudNeonConfig,
  CloudProviderType,
  Accionista,
  MovimientoAccionario,
  GastoCajaMenor,
  FondoCajaMenor,
  VentaRapida,
  EscenarioSimulador,
  ActaAsambleaResumen,
  PublicSectorState,
  RubroCCPET,
  ModificacionPresupuestal,
  ContratoPublico,
  PredioCatastral,
  LiquidacionRentaMunicipal,
  RadicadoPQRSD,
  BienAlmacenPublico,
} from '../types';
import { ESTADO_INICIAL, PUC_COLOMBIA_BASE, CONSUMIDOR_FINAL_TERCERO } from './initialData';
import { CUENTAS_CGN_RES_533, crearEstadoPublicoInicial } from './publicCatalogs';
import {
  validarExpedicionCDP,
  validarExpedicionRP,
  validarObligacionPresupuestal,
  validarOrdenPagoPublica,
  generarAsientoObligacionNICSP,
  generarAsientoOrdenPagoNICSP,
  generarAsientoRecaudoRentaNICSP,
  parsearArchivoAsobancaria,
} from '../services/accounting/publicBudgetEngine';
import { SupabaseService } from '../services/supabase/supabaseClient';
import { NeonWorkerService, DEFAULT_NEON_WORKER_URL } from '../services/cloud/neonWorkerClient';
import { isWebCloudRuntime } from '../services/cloud/runtimeEnv';
import { calcularCufe } from '../services/dian/cufe';
import { calcularCude, calcularCune } from '../services/dian/cude';
import { construirCadenaQr } from '../services/dian/qrGenerator';
import { generarXmlUblFactura } from '../services/dian/ublBuilder';
import { generarXmlUblNotaCredito } from '../services/dian/creditNoteBuilder';
import { generarXmlUblNotaDebito } from '../services/dian/debitNoteBuilder';
import { generarXmlEventoRadian } from '../services/dian/radianEventsBuilder';
import { generarXmlDocumentoSoporte } from '../services/dian/documentoSoporteBuilder';
import { generarXmlNominaElectronica } from '../services/dian/payrollBuilder';
import { firmarXmlDian, firmarXmlDianReal } from '../services/dian/signer';
import { procesarFacturaDian, procesarDocumentoDianGenerico } from '../services/dian/dianSimulator';
import { getStatusDianDirecto } from '../services/dian/dianBridge';
import { 
  generarAsientoFacturaVenta, 
  generarAsientoNotaCredito, 
  generarAsientoNotaDebito,
  generarAsientoCompra, 
  generarAsientoDocumentoSoporte, 
  generarAsientoNomina, 
  generarAsientoTesoreria,
  generarAsientoVentaRapida,
  generarAsientoConsolidacionPos,
  generarAsientoReembolsoCajaMenor,
  generarAsientoCierreAnual,
  generarAsientoDepreciacion
} from '../services/accounting/doubleEntry';

const STORAGE_KEY_DESKTOP = 'neurolabs_erp_state_v2';
const STORAGE_KEY_WEB = 'neurolabs_erp_web_tenant_v1';
const STORAGE_KEY = isWebCloudRuntime() ? STORAGE_KEY_WEB : STORAGE_KEY_DESKTOP;

function esNitNeuroLabs(nit?: string): boolean {
  const clean = (nit || '').replace(/\D/g, '');
  return clean === '902100749' || clean === '9021007499';
}

function crearEstadoWebMultiTenantBase(): AppState {
  return {
    empresa: {
      ...ESTADO_INICIAL.empresa,
      nit: '',
      dv: '',
      razonSocial: 'NeuroLabs ERP Cloud',
      sigla: 'ERP Cloud',
      direccion: '',
      ciudad: 'Colombia',
      departamento: '',
      telefono: '',
      email: '',
      emailFacturacion: '',
      logoUrl: undefined,
      perfilNormativo: 'PRIVADO_PYME',
    },
    dianConfig: {
      ...ESTADO_INICIAL.dianConfig,
      ambiente: '2',
      softwareId: '',
      softwarePin: '',
      testSetId: '',
      claveTecnica: '',
      resolucionNumero: '',
      prefijo: 'FE',
      rangoDesde: 1,
      rangoHasta: 5000,
      consecutivoActual: 1,
      certificadoP12Base64: '',
      certificadoNombre: '',
      certificadoPassword: '',
      usarSimuladorDian: true,
    },
    puc: PUC_COLOMBIA_BASE,
    terceros: [],
    productos: [],
    facturas: [],
    notasCredito: [],
    notasDebito: [],
    eventosRadian: [],
    compras: [],
    documentosSoporte: [],
    empleados: [],
    nominas: [],
    cotizaciones: [],
    movimientosTesoreria: [],
    ventasRapidas: [],
    gastosCajaMenor: [],
    fondoCajaMenor: {
      montoFijo: 0,
      cuentaPuc: '110510',
      responsableNombre: 'Custodio',
      activo: false,
    },
    escenariosSimulador: [],
    actasAsamblea: [],
    kardex: [],
    activosFijos: [],
    partidasExtracto: [],
    accionistas: [],
    movimientosAccionarios: [],
    asientos: [],
    usuarios: [],
    auditoriaLogs: [],
    inactividadMinutos: 15,
    supabaseConfig: undefined,
    cloudProvider: 'NEON_WORKER',
    cloudNeonConfig: {
      workerUrl: DEFAULT_NEON_WORKER_URL,
      empresaIdOrNit: '',
      username: '',
      conectado: false,
    },
  };
}

function cargarEstadoInicial(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (isWebCloudRuntime()) {
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.empresa && parsed?.puc && parsed?.cloudNeonConfig?.jwtToken) {
          const baseWeb = crearEstadoWebMultiTenantBase();
          const codigosExistentes = new Set((parsed.puc || []).map((c: CuentaPuc) => c.codigo));
          const cuentasNuevas = PUC_COLOMBIA_BASE.filter(c => !codigosExistentes.has(c.codigo));
          return {
            ...baseWeb,
            ...parsed,
            puc: [...(parsed.puc || []), ...cuentasNuevas],
            ventasRapidas: parsed.ventasRapidas || [],
            gastosCajaMenor: parsed.gastosCajaMenor || [],
            escenariosSimulador: parsed.escenariosSimulador || [],
            actasAsamblea: parsed.actasAsamblea || [],
            movimientosAccionarios: parsed.movimientosAccionarios || [],
            supabaseConfig: parsed.supabaseConfig,
            cloudProvider: 'NEON_WORKER',
            cloudNeonConfig: {
              ...baseWeb.cloudNeonConfig,
              ...parsed.cloudNeonConfig,
              workerUrl:
                !parsed.cloudNeonConfig?.workerUrl ||
                parsed.cloudNeonConfig.workerUrl.trim().replace(/\/+$/, '').toLowerCase() ===
                  'https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev'
                  ? DEFAULT_NEON_WORKER_URL
                  : parsed.cloudNeonConfig.workerUrl.trim().replace(/\/+$/, ''),
            },
          };
        }
      }
      return crearEstadoWebMultiTenantBase();
    }

    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.empresa && parsed.dianConfig && parsed.puc) {
        // Si en escritorio hay cargada una empresa cliente externa distinta a NeuroLabs, no mezclar datos locales de NeuroLabs
        if (parsed.cloudProvider === 'NEON_WORKER' && parsed.empresa?.nit && !esNitNeuroLabs(parsed.empresa.nit)) {
          const baseExt = crearEstadoWebMultiTenantBase();
          const codigosExistentes = new Set((parsed.puc || []).map((c: CuentaPuc) => c.codigo));
          const cuentasNuevas = PUC_COLOMBIA_BASE.filter(c => !codigosExistentes.has(c.codigo));
          return {
            ...baseExt,
            ...parsed,
            puc: [...(parsed.puc || []), ...cuentasNuevas],
            ventasRapidas: parsed.ventasRapidas || [],
            gastosCajaMenor: parsed.gastosCajaMenor || [],
            escenariosSimulador: parsed.escenariosSimulador || [],
            actasAsamblea: parsed.actasAsamblea || [],
            movimientosAccionarios: parsed.movimientosAccionarios || [],
          };
        }

        // Cargar accionistas asegurando como base mínima los socios constituyentes reales
        const mapaAccionistas = new Map<string, Accionista>();
        (ESTADO_INICIAL.accionistas || []).forEach(defAcc => {
          mapaAccionistas.set(defAcc.id, { ...defAcc, saldoPendiente: 0 });
        });

        if (parsed.accionistas && Array.isArray(parsed.accionistas)) {
          parsed.accionistas.forEach((savedAcc: Accionista) => {
            if (mapaAccionistas.has(savedAcc.id)) {
              const defAcc = mapaAccionistas.get(savedAcc.id)!;
              mapaAccionistas.set(savedAcc.id, {
                ...defAcc,
                ...savedAcc,
                // Si hubo compra de más acciones, respetar el incremento
                acciones: Math.max(savedAcc.acciones || 0, defAcc.acciones),
                valorPagado: Math.max(savedAcc.valorPagado || 0, defAcc.valorPagado),
                saldoPendiente: savedAcc.saldoPendiente || 0,
              });
            } else {
              // Nuevo accionista incorporado
              mapaAccionistas.set(savedAcc.id, savedAcc);
            }
          });
        }
        const accionistasCargados: Accionista[] = Array.from(mapaAccionistas.values());

        // Recalcular participación porcentual por consistencia matemática
        const totalAccionesCargadas = accionistasCargados.reduce((sum, a) => sum + (a.acciones || 0), 0);
        if (totalAccionesCargadas > 0) {
          accionistasCargados.forEach(a => {
            a.porcentajeParticipacion = parseFloat(((a.acciones / totalAccionesCargadas) * 100).toFixed(2));
          });
        }

        const movimientosAccionariosCargados: MovimientoAccionario[] = 
          (parsed.movimientosAccionarios && parsed.movimientosAccionarios.length > 0)
            ? parsed.movimientosAccionarios
            : (ESTADO_INICIAL.movimientosAccionarios || []);

        // Asegurar que existan todas las cuentas PUC actualizadas (incluyendo 3115, 2355, 1524, 280510, 417515)
        const pucGuardado: CuentaPuc[] = Array.isArray(parsed.puc) ? parsed.puc : [];
        const codigosExistentes = new Set(pucGuardado.map((c: CuentaPuc) => c.codigo));
        const cuentasNuevas = PUC_COLOMBIA_BASE.filter(c => !codigosExistentes.has(c.codigo));
        const pucAjustado = pucGuardado.length > 0 ? [...pucGuardado, ...cuentasNuevas] : PUC_COLOMBIA_BASE;

        // Filtrar asientos de prueba residuales (ej. depreciación de prueba) y asegurar comprobante de apertura
        const asientosExistentes: AsientoContable[] = (parsed.asientos || []).filter((a: any) =>
          a.id !== 'asiento-dep-1795760696828' &&
          a.origenId !== 'fac-1795761789259'
        );
        const tieneAsientoApertura = asientosExistentes.some((a: AsientoContable) => 
          a.id === 'asiento-apertura-001' || a.concepto?.includes('Apertura de Capital Social')
        );
        const asientosFinales = tieneAsientoApertura 
          ? asientosExistentes 
          : [...(ESTADO_INICIAL.asientos || []), ...asientosExistentes];

        // Garantizar que siempre existan los usuarios base del sistema con credenciales válidas y sin nombres demo antiguos
        const usuariosGuardados: Usuario[] = (parsed.usuarios && Array.isArray(parsed.usuarios)) ? parsed.usuarios : [];
        const mapaUsuarios = new Map<string, Usuario>();
        // 1. Cargar usuarios iniciales oficiales
        ESTADO_INICIAL.usuarios.forEach((u) => {
          mapaUsuarios.set(u.username.toLowerCase(), { ...u, activo: true });
        });
        // 2. Superponer usuarios guardados
        usuariosGuardados.forEach((u) => {
          const key = u.username.toLowerCase();
          const nombreLimpiado = (u.nombreCompleto === 'Laura Restrepo (C.P. 129840-T)' || u.nombreCompleto === 'Andrés Gómez')
            ? undefined
            : u.nombreCompleto;
          if (mapaUsuarios.has(key)) {
            const defUser = mapaUsuarios.get(key)!;
            mapaUsuarios.set(key, {
              ...defUser,
              ...u,
              nombreCompleto: nombreLimpiado || defUser.nombreCompleto,
              password: u.password || defUser.password,
              activo: true,
            });
          } else {
            mapaUsuarios.set(key, { ...u, activo: u.activo !== false });
          }
        });
        const usuariosFinales = Array.from(mapaUsuarios.values());

        // Filtrar facturas, terceros y productos de prueba residuales
        const facturasLimpias = (parsed.facturas || []).filter((f: any) =>
          f.id !== 'fac-1795761789259' &&
          f.numeroCompleto !== 'NLTS-1001'
        );
        const tercerosLimpios = (parsed.terceros || []).filter((t: any) =>
          !['tercero-1', 'tercero-2', 'tercero-3'].includes(t.id) &&
          !['901345678', '860001234', '1082845678'].includes(t.numeroDocumento)
        );
        const productosLimpios = (parsed.productos || []).filter((p: any) =>
          !['prod-1', 'prod-2', 'prod-3'].includes(p.id) &&
          !['NL-SOFT-01', 'NL-SERV-02', 'NL-HW-03'].includes(p.codigo)
        );

        // Filtrar compras ficticias de demo (ej: AWS ficticio) para operar en modo datos reales
        const comprasLimpias = (parsed.compras || []).filter((c: any) => 
          c.numeroFacturaProveedor !== 'AWS-2026-9812' && 
          !c.concepto?.includes('Servidores Dedicados y Ancho de Banda Cloud')
        );

        // Filtrar partidas de extracto de prueba
        const extractosLimpios = (parsed.partidasExtracto || []).filter((p: any) =>
          !['ext-1', 'ext-2', 'ext-3'].includes(p.id) &&
          !['TRF-982187', 'TRF-102934', 'GMF-02'].includes(p.referencia)
        );

        // Filtrar activos y kardex de prueba
        const kardexLimpio = (parsed.kardex || []).filter((k: any) => k.id !== 'kdx-1');
        const activosLimpios = (parsed.activosFijos || []).filter((a: any) => !['act-1', 'act-2'].includes(a.id));

        const supabaseConfigFinal: SupabaseConfig = {
          url: parsed.supabaseConfig?.url || ESTADO_INICIAL.supabaseConfig?.url || 'https://fuakcnctbiijuzyiovuh.supabase.co',
          anonKey: parsed.supabaseConfig?.anonKey || ESTADO_INICIAL.supabaseConfig?.anonKey || 'sb_publishable_3D0mqhGlCMsGRnU66tkWvQ_i-e-M_YL',
          conectado: true,
          modoDatosReales: true,
          ultimaSincronizacion: parsed.supabaseConfig?.ultimaSincronizacion || new Date().toISOString(),
        };

        // Filtrar empleados ficticios de prueba, dejando únicamente al CEO y los colaboradores reales creados
        const empleadosLimpios = (parsed.empleados && parsed.empleados.length > 0)
          ? parsed.empleados.filter((e: any) => e.id !== 'emp-1' && e.id !== 'emp-2' && e.nombres !== 'Carlos' && !e.cargo?.includes('Full-Stack'))
          : ESTADO_INICIAL.empleados;

        if (!empleadosLimpios.some((e: any) => e.id === 'emp-ceo')) {
          empleadosLimpios.unshift(ESTADO_INICIAL.empleados[0]);
        }

        // Filtrar liquidaciones ficticias de demo
        const nominasLimpias = (parsed.nominas || []).filter((n: any) => 
          !n.id?.startsWith('nom-1') && !n.id?.startsWith('nom-2') && !n.empleadoNombre?.includes('Morales')
        );

        return {
          ...ESTADO_INICIAL,
          ...parsed,
          terceros: tercerosLimpios,
          productos: productosLimpios,
          facturas: facturasLimpias,
          puc: pucAjustado,
          asientos: asientosFinales,
          accionistas: accionistasCargados,
          movimientosAccionarios: movimientosAccionariosCargados,
          ventasRapidas: parsed.ventasRapidas || [],
          gastosCajaMenor: parsed.gastosCajaMenor || [],
          escenariosSimulador: parsed.escenariosSimulador || [],
          actasAsamblea: parsed.actasAsamblea || [],
          fondoCajaMenor: (parsed.fondoCajaMenor && parsed.fondoCajaMenor.responsableNombre !== 'Jafet Navarro') 
            ? parsed.fondoCajaMenor 
            : ESTADO_INICIAL.fondoCajaMenor,
          notasCredito: parsed.notasCredito || [],
          notasDebito: parsed.notasDebito || [],
          eventosRadian: parsed.eventosRadian || [],
          compras: comprasLimpias,
          documentosSoporte: parsed.documentosSoporte || [],
          empleados: empleadosLimpios,
          nominas: nominasLimpias,
          cotizaciones: parsed.cotizaciones || [],
          partidasExtracto: extractosLimpios,
          usuarios: usuariosFinales,
          auditoriaLogs: parsed.auditoriaLogs || ESTADO_INICIAL.auditoriaLogs,
          kardex: kardexLimpio,
          activosFijos: activosLimpios,
          supabaseConfig: supabaseConfigFinal,
          cloudProvider: parsed.cloudProvider || (parsed.cloudNeonConfig?.conectado ? 'NEON_WORKER' : 'SUPABASE'),
          cloudNeonConfig: parsed.cloudNeonConfig
            ? {
                ...parsed.cloudNeonConfig,
                workerUrl:
                  !parsed.cloudNeonConfig.workerUrl ||
                  parsed.cloudNeonConfig.workerUrl.trim().replace(/\/+$/, '').toLowerCase() ===
                    'https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev'
                    ? 'https://api.neurolabsolutions.org'
                    : parsed.cloudNeonConfig.workerUrl.trim().replace(/\/+$/, ''),
              }
            : undefined,
        };
      }
    }
  } catch (err) {
    console.error('Error cargando estado local:', err);
  }
  return ESTADO_INICIAL;
}

let estadoGlobal: AppState = cargarEstadoInicial();
const oyentes: Array<() => void> = [];

// Auto sincronización al iniciar la aplicación según proveedor activo (Neon 24/7 o Supabase)
const cfgInicial = estadoGlobal.supabaseConfig;
const neonInicial = estadoGlobal.cloudNeonConfig;
if (typeof window !== 'undefined' && estadoGlobal.cloudProvider === 'NEON_WORKER' && neonInicial?.conectado && neonInicial?.workerUrl && neonInicial?.jwtToken) {
  setTimeout(() => {
    NeonWorkerService.pullAllData(neonInicial, estadoGlobal).then(res => {
      if (res.exito && res.datos && res.hasRemoteData) {
        estadoGlobal = {
          ...estadoGlobal,
          ...res.datos,
          cloudNeonConfig: {
            ...neonInicial,
            licenciaEstado: 'ACTIVO',
            bloqueoMensaje: undefined,
            ultimaSincronizacion: new Date().toISOString(),
          },
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(estadoGlobal));
        oyentes.forEach(fn => fn());
      } else if (res.bloqueado) {
        estadoGlobal = {
          ...estadoGlobal,
          cloudNeonConfig: {
            ...neonInicial,
            licenciaEstado: 'SUSPENDIDO',
            bloqueoMensaje: res.mensaje,
          },
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(estadoGlobal));
        oyentes.forEach(fn => fn());
      }
    }).catch(console.error);
  }, 900);
} else if (typeof window !== 'undefined' && cfgInicial?.conectado && cfgInicial?.url && cfgInicial?.anonKey) {
  setTimeout(() => {
    SupabaseService.pullAllData(cfgInicial).then(res => {
      if (res.success && res.data) {
        let huboCambios = false;
        if (res.data.movimientosTesoreria && res.data.movimientosTesoreria.length > 0) {
          estadoGlobal.movimientosTesoreria = res.data.movimientosTesoreria;
          huboCambios = true;
        }
        if (res.data.gastosCajaMenor && res.data.gastosCajaMenor.length > 0) {
          estadoGlobal.gastosCajaMenor = res.data.gastosCajaMenor;
          huboCambios = true;
        }
        if (res.data.fondoCajaMenor && res.data.fondoCajaMenor.montoFijo > 0) {
          estadoGlobal.fondoCajaMenor = res.data.fondoCajaMenor;
          huboCambios = true;
        }
        if (res.data.accionistas && res.data.accionistas.length > 0) {
          estadoGlobal.accionistas = res.data.accionistas;
          huboCambios = true;
        }
        if (res.data.terceros && res.data.terceros.length > 0) {
          const tercerosFiltrados = res.data.terceros.filter((t: any) =>
            !['tercero-1', 'tercero-2', 'tercero-3'].includes(t.id) &&
            !['901345678', '860001234', '1082845678'].includes(t.numeroDocumento)
          );
          if (tercerosFiltrados.length > 0) {
            estadoGlobal.terceros = tercerosFiltrados;
            huboCambios = true;
          }
        }
        if (res.data.productos && res.data.productos.length > 0) {
          const prodsFiltrados = res.data.productos.filter((p: any) =>
            !['prod-1', 'prod-2', 'prod-3'].includes(p.id)
          );
          if (prodsFiltrados.length > 0) {
            estadoGlobal.productos = prodsFiltrados;
            huboCambios = true;
          }
        }
        if (res.data.compras) {
          estadoGlobal.compras = res.data.compras.filter(c => c.id !== 'comp-1' && c.numeroFacturaProveedor !== 'AWS-2026-9812');
          huboCambios = true;
        }
        if (res.data.facturas && res.data.facturas.length > 0) {
          const facsFiltradas = res.data.facturas.filter((f: any) =>
            f.id !== 'fac-1795761789259' && f.numeroCompleto !== 'NLTS-1001'
          );
          if (facsFiltradas.length > 0) {
            estadoGlobal.facturas = facsFiltradas;
            huboCambios = true;
          }
        }
        if (res.data.documentosSoporte && res.data.documentosSoporte.length > 0) {
          estadoGlobal.documentosSoporte = res.data.documentosSoporte;
          huboCambios = true;
        }
        if (res.data.ventasRapidas && res.data.ventasRapidas.length > 0) {
          estadoGlobal.ventasRapidas = res.data.ventasRapidas;
          huboCambios = true;
        }
        if (res.data.asientos && res.data.asientos.length > 0) {
          estadoGlobal.asientos = res.data.asientos;
          huboCambios = true;
        }
        if (huboCambios) {
          if (estadoGlobal.supabaseConfig) {
            estadoGlobal.supabaseConfig.ultimaSincronizacion = new Date().toISOString();
          }
          localStorage.setItem(STORAGE_KEY, JSON.stringify(estadoGlobal));
          oyentes.forEach(fn => fn());
        }
      }
    }).catch(console.error);
  }, 1000);
}

function emitirCambios() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estadoGlobal));
    if ((window as any).electronAPI?.saveLocalFile) {
      (window as any).electronAPI.saveLocalFile({
        filename: 'neurolabs_database.json',
        data: JSON.stringify(estadoGlobal, null, 2),
      }).catch(console.error);
    }
    // Sincronización en segundo plano según proveedor activo (Neon Workers 24/7 o Supabase)
    if (estadoGlobal.cloudProvider === 'NEON_WORKER' && estadoGlobal.cloudNeonConfig?.conectado && estadoGlobal.cloudNeonConfig?.jwtToken) {
      NeonWorkerService.pushAllData(estadoGlobal.cloudNeonConfig, estadoGlobal).catch(() => {});
    } else if (estadoGlobal.supabaseConfig?.conectado && estadoGlobal.supabaseConfig?.url && estadoGlobal.supabaseConfig?.anonKey) {
      SupabaseService.pushAllData(estadoGlobal.supabaseConfig, estadoGlobal).catch(() => {});
    }
  } catch (err) {
    console.error('Error guardando en almacenamiento:', err);
  }
  oyentes.forEach(fn => fn());
}

function eliminarRegistroRemoto(coleccionSupabase: string, coleccionNeon: string, id: string) {
  if (estadoGlobal.cloudProvider === 'NEON_WORKER' && estadoGlobal.cloudNeonConfig?.conectado && estadoGlobal.cloudNeonConfig?.jwtToken) {
    NeonWorkerService.deleteRecord(estadoGlobal.cloudNeonConfig, coleccionNeon, id).catch(console.error);
  } else if (estadoGlobal.supabaseConfig?.conectado) {
    SupabaseService.deleteRecord(estadoGlobal.supabaseConfig, coleccionSupabase, id).catch(console.error);
  }
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(estadoGlobal);

  useEffect(() => {
    const handler = () => setState({ ...estadoGlobal });
    oyentes.push(handler);
    return () => {
      const idx = oyentes.indexOf(handler);
      if (idx !== -1) oyentes.splice(idx, 1);
    };
  }, []);

  const getSiguienteNumAsiento = () =>
    estadoGlobal.asientos.reduce((max, a) => Math.max(max, Number(a.numero) || 0), 0) + 1;

  // ---------------------------------------------------------
  // 1. FACTURACIÓN ELECTRÓNICA DIAN (UBL 2.1)
  // ---------------------------------------------------------
  const emitirFactura = async (datosFactura: Omit<Factura, 'id' | 'numero' | 'numeroCompleto' | 'cufe' | 'qrUrl' | 'xmlUbl' | 'xmlFirmado' | 'estadoDian' | 'saldoPendiente'>) => {
    const prefijo = estadoGlobal.dianConfig.prefijo || 'NLTS';
    const numero = estadoGlobal.dianConfig.consecutivoActual;
    const numeroCompleto = `${prefijo}-${numero}`;

    const resCufe = calcularCufe({
      numFac: numeroCompleto,
      fecFac: datosFactura.fecha,
      horFac: datosFactura.hora,
      valFac: datosFactura.subtotal,
      valIva: datosFactura.totalIva,
      valTot: datosFactura.totalPagar,
      nitOfe: estadoGlobal.empresa.nit,
      numAdq: datosFactura.cliente.numeroDocumento,
      claveTecnica: estadoGlobal.dianConfig.claveTecnica,
      tipoAmbiente: estadoGlobal.dianConfig.ambiente,
    });

    const qrUrl = construirCadenaQr({
      numFac: numeroCompleto,
      fecFac: datosFactura.fecha,
      horFac: datosFactura.hora,
      nitFac: estadoGlobal.empresa.nit,
      docAdq: datosFactura.cliente.numeroDocumento,
      valFac: datosFactura.subtotal,
      valIva: datosFactura.totalIva,
      valTotal: datosFactura.totalPagar,
      cufe: resCufe.cufe,
      ambiente: estadoGlobal.dianConfig.ambiente,
    });

    const facturaNueva: Factura = {
      ...datosFactura,
      id: `fac-${Date.now()}`,
      numero,
      numeroCompleto,
      cufe: resCufe.cufe,
      qrUrl,
      estadoDian: 'BORRADOR',
      saldoPendiente: datosFactura.formaPago === '1' ? 0 : datosFactura.totalPagar,
    };

    const xmlUbl = generarXmlUblFactura(estadoGlobal.empresa, estadoGlobal.dianConfig, facturaNueva, resCufe.cufe, qrUrl);
    facturaNueva.xmlUbl = xmlUbl;

    const resultadoFirma = await firmarXmlDianReal(
      xmlUbl,
      estadoGlobal.dianConfig,
      numeroCompleto
    );
    facturaNueva.xmlFirmado = resultadoFirma.xmlFirmado;
    facturaNueva.estadoDian = resultadoFirma.exito ? 'FIRMADA' : 'ERROR_TRANSMISION';

    if (!resultadoFirma.exito && !estadoGlobal.dianConfig.usarSimuladorDian) {
      facturaNueva.mensajeRespuestaDian = resultadoFirma.error || 'Error firmando XML con certificado .p12';
    } else {
      try {
        const respDian = await procesarFacturaDian(
          estadoGlobal.empresa,
          estadoGlobal.dianConfig,
          facturaNueva,
          resultadoFirma.xmlFirmado
        );
        if (respDian.xmlFirmado) {
          facturaNueva.xmlFirmado = respDian.xmlFirmado;
        }
        facturaNueva.estadoDian = respDian.esValido
          ? 'ACEPTADA'
          : respDian.pendienteAsincrono
            ? 'ENVIADA'
            : 'RECHAZADA';
        facturaNueva.codigoRespuestaDian = respDian.codigo;
        facturaNueva.mensajeRespuestaDian = respDian.descripcion;
        facturaNueva.reglasValidacionDian = respDian.reglasValidacion;
        facturaNueva.trackIdDian = respDian.trackId;
        facturaNueva.fechaEnvioDian = new Date().toISOString();
      } catch (err: any) {
        facturaNueva.estadoDian = 'ERROR_TRANSMISION';
        facturaNueva.mensajeRespuestaDian = err.message;
      }
    }

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asientoContable = generarAsientoFacturaVenta(facturaNueva, siguienteNumAsiento);
    facturaNueva.asientoContableId = asientoContable.id;

    const productosActualizados = estadoGlobal.productos.map(p => {
      const detalle = facturaNueva.detalles.find(d => d.productoId === p.id);
      if (detalle && !p.esServicio) {
        return {
          ...p,
          stockActual: Math.max(0, p.stockActual - detalle.cantidad),
        };
      }
      return p;
    });

    estadoGlobal = {
      ...estadoGlobal,
      facturas: [facturaNueva, ...estadoGlobal.facturas],
      asientos: [asientoContable, ...estadoGlobal.asientos],
      productos: productosActualizados,
      dianConfig: {
        ...estadoGlobal.dianConfig,
        consecutivoActual: numero + 1,
      },
    };

    emitirCambios();
    return facturaNueva;
  };

  // ---------------------------------------------------------
  // 1.1 SINCRONIZACIÓN DIRECTA CON DIAN (GetStatus & Reintento)
  // ---------------------------------------------------------
  const sincronizarEstadoFacturaDian = async (facturaId: string) => {
    const factura = estadoGlobal.facturas.find(f => f.id === facturaId);
    if (!factura) return null;

    if (estadoGlobal.dianConfig.usarSimuladorDian) {
      return {
        ok: factura.estadoDian === 'ACEPTADA',
        estadoDian: factura.estadoDian,
        mensaje: 'El sistema está en Modo Simulador Sandbox. Desactívalo en Parámetros DIAN para consultar servidores reales de la DIAN.',
      };
    }

    const trackKey = factura.trackIdDian || factura.cufe || '';
    if (!trackKey || trackKey.startsWith('SIM-')) {
      return await reintentarFacturaDian(facturaId);
    }

    try {
      const resp = await getStatusDianDirecto({
        config: estadoGlobal.dianConfig,
        trackId: trackKey,
        useZip: trackKey.length !== 96,
      });

      const nuevoEstado: EstadoFacturaDian = resp.esValido
        ? 'ACEPTADA'
        : resp.pendienteAsincrono
          ? 'ENVIADA'
          : 'RECHAZADA';

      estadoGlobal = {
        ...estadoGlobal,
        facturas: estadoGlobal.facturas.map(f =>
          f.id === facturaId
            ? {
                ...f,
                estadoDian: nuevoEstado,
                codigoRespuestaDian: resp.codigo,
                mensajeRespuestaDian: resp.descripcion,
                reglasValidacionDian: resp.reglasValidacion,
                trackIdDian: resp.trackId || f.trackIdDian,
                fechaEnvioDian: new Date().toISOString(),
              }
            : f
        ),
      };

      registrarAuditoria('FACTURACIÓN', 'TRANSMITIR_DIAN', `Sincronización DIAN Factura ${factura.numeroCompleto}: ${nuevoEstado} (${resp.codigo})`);
      emitirCambios();
      return { ok: resp.esValido, estadoDian: nuevoEstado, mensaje: resp.descripcion };
    } catch (err: any) {
      return { ok: false, estadoDian: factura.estadoDian, mensaje: err.message };
    }
  };

  const reintentarFacturaDian = async (facturaId: string) => {
    const factura = estadoGlobal.facturas.find(f => f.id === facturaId);
    if (!factura) return null;

    const qrUrl = construirCadenaQr({
      numFac: factura.numeroCompleto,
      fecFac: factura.fecha,
      horFac: factura.hora,
      nitFac: estadoGlobal.empresa.nit,
      docAdq: factura.cliente.numeroDocumento,
      valFac: factura.subtotal,
      valIva: factura.totalIva,
      valTotal: factura.totalPagar,
      cufe: factura.cufe || '',
      ambiente: estadoGlobal.dianConfig.ambiente,
    });

    const xmlUbl = generarXmlUblFactura(estadoGlobal.empresa, estadoGlobal.dianConfig, factura, factura.cufe || '', qrUrl);
    const resultadoFirma = await firmarXmlDianReal(xmlUbl, estadoGlobal.dianConfig, factura.numeroCompleto);

    let nuevoEstado: EstadoFacturaDian = resultadoFirma.exito ? 'FIRMADA' : 'ERROR_TRANSMISION';
    let codigoResp = resultadoFirma.exito ? '' : 'SIGN_ERR';
    let mensajeResp = resultadoFirma.error || '';
    let reglas: string[] | undefined = factura.reglasValidacionDian;
    let trackId = factura.trackIdDian;
    let xmlFinal = resultadoFirma.xmlFirmado;

    if (resultadoFirma.exito) {
      try {
        const resp = await procesarFacturaDian(
          estadoGlobal.empresa,
          estadoGlobal.dianConfig,
          { ...factura, xmlUbl },
          resultadoFirma.xmlFirmado
        );
        if (resp.xmlFirmado) xmlFinal = resp.xmlFirmado;
        nuevoEstado = resp.esValido ? 'ACEPTADA' : resp.pendienteAsincrono ? 'ENVIADA' : 'RECHAZADA';
        codigoResp = resp.codigo;
        mensajeResp = resp.descripcion;
        reglas = resp.reglasValidacion;
        trackId = resp.trackId || trackId;
      } catch (err: any) {
        nuevoEstado = 'ERROR_TRANSMISION';
        codigoResp = 'NET_ERR';
        mensajeResp = err.message;
      }
    }

    estadoGlobal = {
      ...estadoGlobal,
      facturas: estadoGlobal.facturas.map(f =>
        f.id === facturaId
          ? {
              ...f,
              xmlUbl,
              xmlFirmado: xmlFinal,
              estadoDian: nuevoEstado,
              codigoRespuestaDian: codigoResp,
              mensajeRespuestaDian: mensajeResp,
              reglasValidacionDian: reglas,
              trackIdDian: trackId,
              fechaEnvioDian: new Date().toISOString(),
            }
          : f
      ),
    };

    registrarAuditoria('FACTURACIÓN', 'TRANSMITIR_DIAN', `Retransmisión DIAN Factura ${factura.numeroCompleto}: ${nuevoEstado} (${codigoResp})`);
    emitirCambios();
    return { ok: nuevoEstado === 'ACEPTADA', estadoDian: nuevoEstado, mensaje: mensajeResp };
  };

  const sincronizarPendientesDian = async () => {
    const pendientes = estadoGlobal.facturas.filter(
      f => f.estadoDian !== 'ACEPTADA'
    );
    let aceptadas = 0;
    let rechazadas = 0;
    let errores = 0;

    for (const f of pendientes) {
      const r = await sincronizarEstadoFacturaDian(f.id);
      if (r?.estadoDian === 'ACEPTADA') aceptadas++;
      else if (r?.estadoDian === 'RECHAZADA') rechazadas++;
      else errores++;
    }

    return {
      total: pendientes.length,
      aceptadas,
      rechazadas,
      errores,
    };
  };

  // ---------------------------------------------------------
  // 2. NOTAS CRÉDITO ELECTRÓNICAS (DIAN UBL 2.1)
  // ---------------------------------------------------------
  const emitirNotaCredito = async (datosNC: Omit<NotaCredito, 'id' | 'numero' | 'numeroCompleto' | 'cude' | 'qrUrl' | 'xmlUbl' | 'xmlFirmado' | 'estadoDian'>) => {
    const prefijo = 'NC';
    const numero = (estadoGlobal.notasCredito.length || 0) + 1;
    const numeroCompleto = `${prefijo}-${numero}`;

    const resCude = calcularCude({
      numDoc: numeroCompleto,
      fecDoc: datosNC.fecha,
      horDoc: datosNC.hora,
      valSub: datosNC.subtotal,
      valIva: datosNC.totalIva,
      valTot: datosNC.total,
      nitEmisor: estadoGlobal.empresa.nit,
      docAdquiriente: datosNC.cliente.numeroDocumento,
      softwarePin: estadoGlobal.dianConfig.softwarePin,
      tipoAmbiente: estadoGlobal.dianConfig.ambiente,
    });

    const qrUrl = `https://catalogo-vpfe.dian.gov.co/document/searchqr?documentkey=${resCude.cude}`;

    const notaNueva: NotaCredito = {
      ...datosNC,
      id: `nc-${Date.now()}`,
      prefijo,
      numero,
      numeroCompleto,
      cude: resCude.cude,
      qrUrl,
      estadoDian: 'ACEPTADA',
    };

    const xmlUbl = generarXmlUblNotaCredito(estadoGlobal.empresa, estadoGlobal.dianConfig, notaNueva, resCude.cude, qrUrl);
    notaNueva.xmlUbl = xmlUbl;
    const firmaNc = await firmarXmlDianReal(xmlUbl, estadoGlobal.dianConfig, numeroCompleto);
    notaNueva.xmlFirmado = firmaNc.xmlFirmado;
    try {
      const respNc = await procesarDocumentoDianGenerico({
        empresa: estadoGlobal.empresa,
        config: estadoGlobal.dianConfig,
        tipo: 'NC',
        numeroCompleto,
        cufeOCude: resCude.cude,
        xmlContent: firmaNc.xmlFirmado,
      });
      if (respNc.xmlFirmado) notaNueva.xmlFirmado = respNc.xmlFirmado;
      notaNueva.estadoDian = respNc.esValido ? 'ACEPTADA' : respNc.pendienteAsincrono ? 'FIRMADA' : 'RECHAZADA';
    } catch (_) {
      notaNueva.estadoDian = 'FIRMADA';
    }

    // Asiento contable de reversión
    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asientoContable = generarAsientoNotaCredito(notaNueva, siguienteNumAsiento);
    notaNueva.asientoContableId = asientoContable.id;

    // Ajustar saldo de la factura referenciada
    const facturasActualizadas = estadoGlobal.facturas.map(f => {
      if (f.id === datosNC.facturaId || f.numeroCompleto === datosNC.facturaNumero) {
        const nuevoSaldo = Math.max(0, f.saldoPendiente - datosNC.total);
        return {
          ...f,
          saldoPendiente: nuevoSaldo,
          estadoCobro: (nuevoSaldo === 0 ? 'PAGADA' : 'PARCIAL') as any,
        };
      }
      return f;
    });

    estadoGlobal = {
      ...estadoGlobal,
      notasCredito: [notaNueva, ...estadoGlobal.notasCredito],
      asientos: [asientoContable, ...estadoGlobal.asientos],
      facturas: facturasActualizadas,
    };

    emitirCambios();
    return notaNueva;
  };

  // ---------------------------------------------------------
  // 2.1 NOTAS DÉBITO ELECTRÓNICAS (DIAN UBL 2.1)
  // ---------------------------------------------------------
  const emitirNotaDebito = async (datosND: {
    facturaId: string;
    facturaNumero: string;
    facturaCufe: string;
    cliente: Tercero;
    motivoCodigo: MotivoNotaDebitoDian;
    motivoDescripcion: string;
    conceptoCobro: string;
    subtotal: number;
    tarifaIva: number;
    totalIva: number;
    total: number;
    fecha: string;
    hora: string;
  }) => {
    const prefijo = 'ND';
    const numero = (estadoGlobal.notasDebito.length || 0) + 1;
    const numeroCompleto = `${prefijo}-${numero}`;

    const resCude = calcularCude({
      numDoc: numeroCompleto,
      fecDoc: datosND.fecha,
      horDoc: datosND.hora,
      valSub: datosND.subtotal,
      valIva: datosND.totalIva,
      valTot: datosND.total,
      nitEmisor: estadoGlobal.empresa.nit,
      docAdquiriente: datosND.cliente.numeroDocumento,
      softwarePin: estadoGlobal.dianConfig.softwarePin,
      tipoAmbiente: estadoGlobal.dianConfig.ambiente,
    });

    const qrUrl = `https://catalogo-vpfe.dian.gov.co/document/searchqr?documentkey=${resCude.cude}`;

    const notaNueva: NotaDebito = {
      ...datosND,
      id: `nd-${Date.now()}`,
      prefijo,
      numero,
      numeroCompleto,
      clienteId: datosND.cliente.id,
      cude: resCude.cude,
      qrUrl,
      estadoDian: 'ACEPTADA',
    };

    const xmlUbl = generarXmlUblNotaDebito(estadoGlobal.empresa, estadoGlobal.dianConfig, notaNueva, resCude.cude, qrUrl);
    notaNueva.xmlUbl = xmlUbl;
    const firmaNd = await firmarXmlDianReal(xmlUbl, estadoGlobal.dianConfig, numeroCompleto);
    notaNueva.xmlFirmado = firmaNd.xmlFirmado;
    try {
      const respNd = await procesarDocumentoDianGenerico({
        empresa: estadoGlobal.empresa,
        config: estadoGlobal.dianConfig,
        tipo: 'ND',
        numeroCompleto,
        cufeOCude: resCude.cude,
        xmlContent: firmaNd.xmlFirmado,
      });
      if (respNd.xmlFirmado) notaNueva.xmlFirmado = respNd.xmlFirmado;
      notaNueva.estadoDian = respNd.esValido ? 'ACEPTADA' : respNd.pendienteAsincrono ? 'FIRMADA' : 'RECHAZADA';
    } catch (_) {
      notaNueva.estadoDian = 'FIRMADA';
    }

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asientoContable = generarAsientoNotaDebito(notaNueva, siguienteNumAsiento);
    notaNueva.asientoContableId = asientoContable.id;

    const facturasActualizadas = estadoGlobal.facturas.map(f => {
      if (f.id === datosND.facturaId || f.numeroCompleto === datosND.facturaNumero) {
        return {
          ...f,
          saldoPendiente: f.saldoPendiente + datosND.total,
          estadoCobro: 'PARCIAL' as any,
        };
      }
      return f;
    });

    registrarAuditoria('FACTURACIÓN', 'CREAR', `Emisión Nota Débito Electrónica ${numeroCompleto} s/g Factura ${datosND.facturaNumero} por $${datosND.total.toLocaleString('es-CO')}`);

    estadoGlobal = {
      ...estadoGlobal,
      notasDebito: [notaNueva, ...estadoGlobal.notasDebito],
      asientos: [asientoContable, ...estadoGlobal.asientos],
      facturas: facturasActualizadas,
    };

    emitirCambios();
    return notaNueva;
  };

  // ---------------------------------------------------------
  // 2.2 RADIAN: EVENTOS DE FACTURA COMO TÍTULO VALOR (030, 032, 033)
  // ---------------------------------------------------------
  const registrarEventoRadian = async (params: {
    facturaCompraId: string;
    tipoEvento: TipoEventoRadian;
    responsableNombre: string;
    responsableCargo: string;
  }) => {
    const compra = estadoGlobal.compras.find(c => c.id === params.facturaCompraId);
    if (!compra) return;

    const nombresEventos: Record<TipoEventoRadian, string> = {
      '030': 'Acuse de recibo de Factura Electrónica de Venta',
      '032': 'Recibo del bien o prestación del servicio',
      '033': 'Aceptación expresa de la factura como título valor',
      '034': 'Aceptación tácita',
    };

    const fechaHoy = new Date().toISOString().split('T')[0];
    const horaHoy = '12:00:00-05:00';

    const eventoId = `ev-${Date.now()}`;
    const resCude = calcularCude({
      numDoc: `EV-${params.tipoEvento}-${compra.numeroFacturaProveedor}`,
      fecDoc: fechaHoy,
      horDoc: horaHoy,
      valSub: compra.subtotal,
      valIva: compra.ivaValor,
      valTot: compra.totalPagar,
      nitEmisor: estadoGlobal.empresa.nit,
      docAdquiriente: compra.proveedor.numeroDocumento,
      softwarePin: estadoGlobal.dianConfig.softwarePin,
      tipoAmbiente: estadoGlobal.dianConfig.ambiente,
    });

    const eventoNuevo: EventoRadian = {
      id: eventoId,
      facturaCompraId: compra.id,
      facturaNumero: compra.numeroFacturaProveedor,
      cufe: resCude.cude,
      proveedorNit: compra.proveedor.numeroDocumento,
      proveedorNombre: compra.proveedor.razonSocial,
      tipoEvento: params.tipoEvento,
      nombreEvento: nombresEventos[params.tipoEvento],
      fecha: fechaHoy,
      hora: horaHoy,
      responsableNombre: params.responsableNombre,
      responsableCargo: params.responsableCargo,
      cude: resCude.cude,
      estadoDian: 'REGISTRADO_DIAN',
    };

    const xmlUbl = generarXmlEventoRadian(estadoGlobal.empresa, estadoGlobal.dianConfig, eventoNuevo, resCude.cude);
    eventoNuevo.xmlUbl = xmlUbl;
    if (!estadoGlobal.dianConfig.usarSimuladorDian) {
      const firmaEv = await firmarXmlDianReal(xmlUbl, estadoGlobal.dianConfig, `EV-${params.tipoEvento}-${compra.numeroFacturaProveedor}`);
      try {
        const respEv = await procesarDocumentoDianGenerico({
          empresa: estadoGlobal.empresa,
          config: estadoGlobal.dianConfig,
          tipo: 'RADIAN',
          numeroCompleto: `EV-${params.tipoEvento}-${compra.numeroFacturaProveedor}`,
          cufeOCude: resCude.cude,
          xmlContent: firmaEv.xmlFirmado,
        });
        if (respEv.xmlFirmado) eventoNuevo.xmlUbl = respEv.xmlFirmado;
        eventoNuevo.estadoDian = respEv.esValido ? 'REGISTRADO_DIAN' : 'PENDIENTE';
      } catch (_) {
        eventoNuevo.estadoDian = 'PENDIENTE';
      }
    }

    registrarAuditoria('RADIAN', 'TRANSMITIR_DIAN', `Registro Evento RADIAN ${params.tipoEvento} (${nombresEventos[params.tipoEvento]}) s/g Compra #${compra.numeroFacturaProveedor}`);

    estadoGlobal = {
      ...estadoGlobal,
      eventosRadian: [eventoNuevo, ...estadoGlobal.eventosRadian],
    };

    emitirCambios();
    return eventoNuevo;
  };

  // ---------------------------------------------------------
  // 3. COMPRAS, GASTOS & CUENTAS POR PAGAR (CxP)
  // ---------------------------------------------------------
  const registrarCompra = (datosCompra: Omit<FacturaCompra, 'id' | 'saldoPendiente' | 'estadoPago'>) => {
    const compraNueva: FacturaCompra = {
      ...datosCompra,
      id: `comp-${Date.now()}`,
      saldoPendiente: datosCompra.totalPagar,
      estadoPago: 'PENDIENTE',
    };

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asientoContable = generarAsientoCompra(compraNueva, siguienteNumAsiento);
    compraNueva.asientoContableId = asientoContable.id;

    estadoGlobal = {
      ...estadoGlobal,
      compras: [compraNueva, ...estadoGlobal.compras],
      asientos: [asientoContable, ...estadoGlobal.asientos],
    };

    emitirCambios();
    return compraNueva;
  };

  const pagarCompra = (compraId: string, valor: number, cuentaOrigen: string, concepto: string) => {
    const compra = estadoGlobal.compras.find(c => c.id === compraId);
    if (!compra) return;

    const numEgreso = estadoGlobal.movimientosTesoreria.filter(m => m.tipo === 'COMPROBANTE_EGRESO').length + 1;
    const movTesoreria: MovimientoTesoreria = {
      id: `mov-egr-${Date.now()}`,
      tipo: 'COMPROBANTE_EGRESO',
      clasificacionDian: 'NO_OPERACIONAL_INTERNO',
      numero: numEgreso,
      consecutivoTipo: `CE-${numEgreso}`,
      fecha: new Date().toISOString().split('T')[0],
      terceroId: compra.proveedorId,
      terceroNombre: compra.proveedor.razonSocial,
      cuentaBancariaOCaja: cuentaOrigen,
      cuentaContrapartida: '220505',
      formaPago: cuentaOrigen === '111005' ? 'Consignación / Transferencia' : 'Efectivo',
      esCajaMenor: cuentaOrigen === '110510',
      valor,
      concepto: concepto || `Pago Compra #${compra.numeroFacturaProveedor}`,
      compraAfectadaId: compraId,
    };

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asiento = generarAsientoTesoreria(movTesoreria, siguienteNumAsiento);
    movTesoreria.asientoId = asiento.id;

    const nuevoSaldo = Math.max(0, compra.saldoPendiente - valor);
    const comprasActualizadas = estadoGlobal.compras.map(c => {
      if (c.id === compraId) {
        return {
          ...c,
          saldoPendiente: nuevoSaldo,
          estadoPago: (nuevoSaldo === 0 ? 'PAGADA' : 'PARCIAL') as any,
        };
      }
      return c;
    });

    estadoGlobal = {
      ...estadoGlobal,
      compras: comprasActualizadas,
      movimientosTesoreria: [movTesoreria, ...estadoGlobal.movimientosTesoreria],
      asientos: [asiento, ...estadoGlobal.asientos],
    };

    emitirCambios();
  };

  // ---------------------------------------------------------
  // 4. DOCUMENTO SOPORTE ELECTRÓNICO (NO OBLIGADOS)
  // ---------------------------------------------------------
  const emitirDocumentoSoporte = (
    datosDoc: Omit<DocumentoSoporte, 'id' | 'prefijo' | 'numero' | 'numeroCompleto' | 'cuds' | 'xmlUbl' | 'estadoDian'>,
    gastoCajaMenorId?: string
  ) => {
    const prefijo = 'DS';
    const numero = (estadoGlobal.documentosSoporte.length || 0) + 1;
    const numeroCompleto = `${prefijo}-${numero}`;

    const resCude = calcularCude({
      numDoc: numeroCompleto,
      fecDoc: datosDoc.fecha,
      horDoc: '12:00:00-05:00',
      valSub: datosDoc.valorBruto,
      valIva: 0,
      valTot: datosDoc.valorNetoPagar,
      nitEmisor: estadoGlobal.empresa.nit,
      docAdquiriente: datosDoc.proveedor.numeroDocumento,
      softwarePin: estadoGlobal.dianConfig.softwarePin,
      tipoAmbiente: estadoGlobal.dianConfig.ambiente,
    });

    const docNuevo: DocumentoSoporte = {
      ...datosDoc,
      id: `ds-${Date.now()}`,
      prefijo,
      numero,
      numeroCompleto,
      cuds: resCude.cude,
      estadoDian: 'FIRMADA',
    };

    const xmlBase = generarXmlDocumentoSoporte(estadoGlobal.empresa, estadoGlobal.dianConfig, docNuevo, resCude.cude);
    const firma = firmarXmlDian(
      xmlBase,
      estadoGlobal.dianConfig.certificadoP12Base64,
      estadoGlobal.dianConfig.certificadoPassword || '',
      `xmldsig-ds-${numeroCompleto}`
    );
    docNuevo.xmlUbl = firma.xmlFirmado || xmlBase;
    // Validación UBL 2.1 tipo 05 (Simulador Sandbox / Producción)
    docNuevo.estadoDian = (docNuevo.cuds && docNuevo.cuds.length === 96 && docNuevo.valorBruto > 0) ? 'ACEPTADA' : 'RECHAZADA';

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asientoContable = generarAsientoDocumentoSoporte(docNuevo, siguienteNumAsiento);
    docNuevo.asientoContableId = asientoContable.id;

    // Si proviene de un vale de Caja Menor, vincular el CUDS y el ID del Documento Soporte
    let gastosActualizados = estadoGlobal.gastosCajaMenor || [];
    if (gastoCajaMenorId) {
      gastosActualizados = gastosActualizados.map(g =>
        g.id === gastoCajaMenorId
          ? {
              ...g,
              esNoObligadoFacturar: true,
              documentoSoporteId: docNuevo.id,
              cudsDocumentoSoporte: docNuevo.cuds,
            }
          : g
      );
    }

    estadoGlobal = {
      ...estadoGlobal,
      documentosSoporte: [docNuevo, ...estadoGlobal.documentosSoporte],
      gastosCajaMenor: gastosActualizados,
      asientos: [asientoContable, ...estadoGlobal.asientos],
    };

    registrarAuditoria(
      'COMPRAS / DIAN',
      'CREAR',
      `Documento Soporte Electrónico ${numeroCompleto} emitido a ${datosDoc.proveedor.razonSocial} por $${datosDoc.valorBruto.toLocaleString('es-CO')} (CUDS: ${resCude.cude.slice(0, 12)}...)`
    );
    emitirCambios();

    if (!estadoGlobal.dianConfig.usarSimuladorDian) {
      procesarDocumentoDianGenerico({
        empresa: estadoGlobal.empresa,
        config: estadoGlobal.dianConfig,
        tipo: 'DS',
        numeroCompleto,
        cufeOCude: resCude.cude,
        xmlContent: docNuevo.xmlUbl || xmlBase,
      })
        .then((respDs) => {
          estadoGlobal = {
            ...estadoGlobal,
            documentosSoporte: estadoGlobal.documentosSoporte.map((d) =>
              d.id === docNuevo.id
                ? {
                    ...d,
                    xmlUbl: respDs.xmlFirmado || d.xmlUbl,
                    estadoDian: respDs.esValido ? 'ACEPTADA' : respDs.pendienteAsincrono ? 'FIRMADA' : 'RECHAZADA',
                  }
                : d
            ),
          };
          emitirCambios();
        })
        .catch(() => {});
    }

    return docNuevo;
  };

  // ---------------------------------------------------------
  // 5. TALENTO HUMANO & NÓMINA ELECTRÓNICA DIAN
  // ---------------------------------------------------------
  const guardarEmpleado = (empleado: Empleado) => {
    const existe = estadoGlobal.empleados.some(e => e.id === empleado.id);
    if (existe) {
      estadoGlobal = {
        ...estadoGlobal,
        empleados: estadoGlobal.empleados.map(e => e.id === empleado.id ? empleado : e),
      };
    } else {
      estadoGlobal = {
        ...estadoGlobal,
        empleados: [...estadoGlobal.empleados, empleado],
      };
    }
    emitirCambios();
  };

  const eliminarEmpleado = (id: string) => {
    estadoGlobal = {
      ...estadoGlobal,
      empleados: estadoGlobal.empleados.filter(e => e.id !== id),
    };
    emitirCambios();
    eliminarRegistroRemoto('empleados', 'empleados', id);
  };

  const liquidarNominaEmpleado = (params: {
    empleadoId: string;
    periodoMes: number;
    periodoAnio: number;
    diasTrabajados: number;
    horasExtrasDiurnas?: number;
    horasExtrasNocturnas?: number;
    horasExtrasFestivas?: number;
    recargosNocturnos?: number;
    incapacidadesDias?: number;
    bonificaciones?: number;
    modalidadPago?: 'PROYECTO' | 'NOMINA_FIJA';
    tarifaProyecto?: number;
    nombreProyecto?: string;
  }) => {
    const emp = estadoGlobal.empleados.find(e => e.id === params.empleadoId);
    if (!emp) return;

    const esPorProyecto = params.modalidadPago === 'PROYECTO' || (params.tarifaProyecto !== undefined && params.tarifaProyecto > 0);
    const tarifa = esPorProyecto ? (params.tarifaProyecto || 0) : emp.salarioBaseMensual;

    const sueldoBasicoDevengado = esPorProyecto 
      ? tarifa 
      : Math.round((emp.salarioBaseMensual / 30) * params.diasTrabajados);
    const auxilioLegalMensual = 200000; // Auxilio Transporte Colombia 2026 est.
    const auxilioTransporteDevengado = (!esPorProyecto && emp.aplicaAuxilioTransporte) 
      ? Math.round((auxilioLegalMensual / 30) * params.diasTrabajados) 
      : 0;

    // Cálculo de novedades de horas extras y recargos (solo si es nómina fija)
    const horaOrdinaria = emp.salarioBaseMensual > 0 ? (emp.salarioBaseMensual / 240) : 0;
    const hed = !esPorProyecto ? (params.horasExtrasDiurnas || 0) : 0;
    const hen = !esPorProyecto ? (params.horasExtrasNocturnas || 0) : 0;
    const hef = !esPorProyecto ? (params.horasExtrasFestivas || 0) : 0;
    const rn = !esPorProyecto ? (params.recargosNocturnos || 0) : 0;

    const valorHorasExtrasDiurnas = Math.round(hed * horaOrdinaria * 1.25);
    const valorHorasExtrasNocturnas = Math.round(hen * horaOrdinaria * 1.75);
    const valorHorasExtrasFestivas = Math.round(hef * horaOrdinaria * 2.0);
    const valorRecargoNocturno = Math.round(rn * horaOrdinaria * 0.35);
    const otrosDevengados = params.bonificaciones || 0;

    const totalDevengado = sueldoBasicoDevengado + 
                           auxilioTransporteDevengado + 
                           valorHorasExtrasDiurnas + 
                           valorHorasExtrasNocturnas + 
                           valorHorasExtrasFestivas + 
                           valorRecargoNocturno + 
                           otrosDevengados;

    // Deducciones de Seguridad Social (0 si es tarifa por proyecto/honorarios)
    const baseSeguridadSocial = esPorProyecto ? 0 : Math.max(0, totalDevengado - auxilioTransporteDevengado);
    const deduccionSalud4Porc = esPorProyecto ? 0 : Math.round(baseSeguridadSocial * 0.04);
    const deduccionPension4Porc = esPorProyecto ? 0 : Math.round(baseSeguridadSocial * 0.04);

    const smmlv2026 = 1423500;
    const aplicaFsp = !esPorProyecto && baseSeguridadSocial >= (4 * smmlv2026);
    const fspPorcentaje = aplicaFsp ? 1 : 0;
    const fspValor = aplicaFsp ? Math.round(baseSeguridadSocial * 0.01) : 0;

    const totalDeducciones = deduccionSalud4Porc + deduccionPension4Porc + fspValor;
    const netoPagar = totalDevengado - totalDeducciones;

    // Provisiones Patronales (0 si es por proyecto)
    const basePrestaciones = esPorProyecto ? 0 : totalDevengado;
    const provisionCesantias = esPorProyecto ? 0 : Math.round(basePrestaciones * 0.0833);
    const provisionInteresesCesantias = esPorProyecto ? 0 : Math.round(provisionCesantias * 0.12);
    const provisionPrima = esPorProyecto ? 0 : Math.round(basePrestaciones * 0.0833);
    const provisionVacaciones = esPorProyecto ? 0 : Math.round(sueldoBasicoDevengado * 0.0417);
    const totalProvisiones = provisionCesantias + provisionInteresesCesantias + provisionPrima + provisionVacaciones;

    const exoneradoArt114_1 = baseSeguridadSocial < (10 * smmlv2026);
    const valorArl = esPorProyecto ? 0 : Math.round(baseSeguridadSocial * 0.00522);
    const valorCajaCompensacion = esPorProyecto ? 0 : Math.round(baseSeguridadSocial * 0.04);
    const totalAportesPatronales = valorArl + valorCajaCompensacion;

    const totalCostoEmpresa = totalDevengado + totalProvisiones + totalAportesPatronales;

    const numNomina = `NOM-${params.periodoAnio}-${String(params.periodoMes).padStart(2, '0')}-${emp.numeroDocumento}`;
    const fechaLiq = new Date().toISOString().split('T')[0];

    const resCune = calcularCune({
      numNomina,
      fecGen: fechaLiq,
      horGen: '12:00:00-05:00',
      valDevengado: totalDevengado,
      valDeducciones: totalDeducciones,
      valTotal: netoPagar,
      nitEmpleador: estadoGlobal.empresa.nit,
      docEmpleado: emp.numeroDocumento,
      softwarePin: estadoGlobal.dianConfig.softwarePin,
      tipoAmbiente: estadoGlobal.dianConfig.ambiente,
    });

    const cargoMostrado = esPorProyecto 
      ? `${emp.cargo} (${params.nombreProyecto || 'Tarifa de Proyecto'})` 
      : emp.cargo;

    const liquidacion: LiquidacionNomina = {
      id: `nom-${Date.now()}`,
      periodoMes: params.periodoMes,
      periodoAnio: params.periodoAnio,
      fechaLiquidacion: fechaLiq,
      empleadoId: emp.id,
      empleadoNombre: `${emp.nombres} ${emp.apellidos}`,
      empleadoDocumento: emp.numeroDocumento,
      cargo: cargoMostrado,
      diasTrabajados: params.diasTrabajados,
      sueldoBasicoDevengado,
      auxilioTransporteDevengado,
      horasExtrasDiurnas: hed,
      valorHorasExtrasDiurnas,
      horasExtrasNocturnas: hen,
      valorHorasExtrasNocturnas,
      horasExtrasFestivas: hef,
      valorHorasExtrasFestivas,
      recargoNocturnoHoras: rn,
      valorRecargoNocturno,
      otrosDevengados,
      totalDevengado,
      deduccionSalud4Porc,
      deduccionPension4Porc,
      fspPorcentaje,
      fspValor,
      otrasDeducciones: 0,
      totalDeducciones,
      netoPagar,
      provisionCesantias,
      provisionInteresesCesantias,
      provisionPrima,
      provisionVacaciones,
      totalProvisiones,
      valorArl,
      tarifaArl: 0.00522,
      valorCajaCompensacion,
      exoneradoArt114_1,
      valorSaludPatronal: 0,
      valorSena: 0,
      valorIcbf: 0,
      totalSeguridadSocialEmpleador: totalAportesPatronales,
      totalCostoEmpresa,
      cune: resCune.cune,
      estadoDian: 'ACEPTADA',
    };

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asientoContable = generarAsientoNomina(liquidacion, siguienteNumAsiento);
    liquidacion.asientoContableId = asientoContable.id;

    registrarAuditoria('NÓMINA', 'CREAR', `Liquidación nómina periodo ${params.periodoMes}/${params.periodoAnio} para ${emp.nombres} ${emp.apellidos}. Neto: $${netoPagar.toLocaleString('es-CO')}`);

    estadoGlobal = {
      ...estadoGlobal,
      nominas: [liquidacion, ...estadoGlobal.nominas],
      asientos: [asientoContable, ...estadoGlobal.asientos],
    };

    emitirCambios();
    return liquidacion;
  };

  // ---------------------------------------------------------
  // 6. COTIZACIONES / PROPUESTAS COMERCIALES
  // ---------------------------------------------------------
  const guardarCotizacion = (cotizacion: Cotizacion) => {
    const existe = estadoGlobal.cotizaciones.some(c => c.id === cotizacion.id);
    if (existe) {
      estadoGlobal = {
        ...estadoGlobal,
        cotizaciones: estadoGlobal.cotizaciones.map(c => c.id === cotizacion.id ? cotizacion : c),
      };
    } else {
      estadoGlobal = {
        ...estadoGlobal,
        cotizaciones: [cotizacion, ...estadoGlobal.cotizaciones],
      };
    }
    emitirCambios();
  };

  const eliminarCotizacion = (id: string) => {
    estadoGlobal = {
      ...estadoGlobal,
      cotizaciones: estadoGlobal.cotizaciones.filter(c => c.id !== id),
    };
    emitirCambios();
    eliminarRegistroRemoto('cotizaciones', 'cotizaciones', id);
  };

  const convertirCotizacionAFactura = async (cotizacionId: string) => {
    const cot = estadoGlobal.cotizaciones.find(c => c.id === cotizacionId);
    if (!cot) return;

    const fechaHoy = new Date().toISOString().split('T')[0];
    const horaHoy = new Date().toLocaleTimeString('es-CO', { hour12: false });

    const facturaGenerada = await emitirFactura({
      tipoDocumento: '01',
      prefijo: estadoGlobal.dianConfig.prefijo || 'NLTS',
      fecha: fechaHoy,
      hora: horaHoy,
      fechaVencimiento: fechaHoy,
      medioPago: '10',
      formaPago: '1',
      plazoDias: 0,
      clienteId: cot.clienteId,
      cliente: cot.cliente,
      detalles: cot.detalles,
      subtotal: cot.subtotal,
      descuentos: 0,
      baseGravableIva: cot.subtotal,
      totalIva: cot.totalIva,
      reteFuentePorcentaje: 0,
      reteFuenteValor: 0,
      reteIcaPorcentaje: 0,
      reteIcaValor: 0,
      reteIvaValor: 0,
      totalPagar: cot.total,
      observaciones: `Facturación originada desde Cotización #${cot.numeroCompleto}`,
      estadoCobro: 'PAGADA',
    });

    const cotizacionesActualizadas = estadoGlobal.cotizaciones.map(c => {
      if (c.id === cotizacionId) {
        return {
          ...c,
          estado: 'FACTURADA' as const,
          facturaGeneradaId: facturaGenerada.id,
        };
      }
      return c;
    });

    estadoGlobal = {
      ...estadoGlobal,
      cotizaciones: cotizacionesActualizadas,
    };

    emitirCambios();
    return facturaGenerada;
  };

  // ---------------------------------------------------------
  // 7. TERCEROS & PRODUCTOS & TESORERÍA & SISTEMA
  // ---------------------------------------------------------
  const guardarTercero = (tercero: Tercero) => {
    const existe = estadoGlobal.terceros.some(t => t.id === tercero.id);
    if (existe) {
      estadoGlobal = {
        ...estadoGlobal,
        terceros: estadoGlobal.terceros.map(t => t.id === tercero.id ? tercero : t),
      };
    } else {
      estadoGlobal = {
        ...estadoGlobal,
        terceros: [...estadoGlobal.terceros, tercero],
      };
    }
    emitirCambios();
  };

  const eliminarTercero = (id: string) => {
    estadoGlobal = {
      ...estadoGlobal,
      terceros: estadoGlobal.terceros.filter(t => t.id !== id),
    };
    emitirCambios();
    eliminarRegistroRemoto('terceros', 'terceros', id);
  };

  const guardarProducto = (producto: Producto) => {
    const existe = estadoGlobal.productos.some(p => p.id === producto.id);
    if (existe) {
      estadoGlobal = {
        ...estadoGlobal,
        productos: estadoGlobal.productos.map(p => p.id === producto.id ? producto : p),
      };
    } else {
      estadoGlobal = {
        ...estadoGlobal,
        productos: [...estadoGlobal.productos, producto],
      };
    }
    emitirCambios();
  };

  const eliminarProducto = (id: string) => {
    estadoGlobal = {
      ...estadoGlobal,
      productos: estadoGlobal.productos.filter(p => p.id !== id),
    };
    emitirCambios();
    eliminarRegistroRemoto('productos', 'productos', id);
  };

  const registrarAsiento = (asiento: AsientoContable) => {
    estadoGlobal = {
      ...estadoGlobal,
      asientos: [asiento, ...estadoGlobal.asientos],
    };
    emitirCambios();
  };

  const registrarMovimientoTesoreria = (mov: MovimientoTesoreria) => {
    // Calcular numeración independiente según naturaleza del movimiento
    const esActaAporte = mov.motivoIngreso === 'COMPROMISO_SOCIO' || mov.motivoIngreso === 'APORTE_ESPECIE' || mov.esAporteEspecie;
    const esTraslado = mov.motivoIngreso === 'TRASLADO_CAJA';

    let consecutivoTipo = mov.consecutivoTipo;
    if (!consecutivoTipo) {
      if (esActaAporte) {
        const countActas = estadoGlobal.movimientosTesoreria.filter(m => m.consecutivoTipo?.startsWith('ACT-')).length;
        consecutivoTipo = `ACT-${countActas + 1}`;
      } else if (esTraslado) {
        const countTraslados = estadoGlobal.movimientosTesoreria.filter(m => m.consecutivoTipo?.startsWith('TR-')).length;
        consecutivoTipo = `TR-${countTraslados + 1}`;
      } else if (mov.tipo === 'RECIBO_CAJA') {
        const countRc = estadoGlobal.movimientosTesoreria.filter(m => m.tipo === 'RECIBO_CAJA' && !m.consecutivoTipo?.startsWith('ACT-') && !m.consecutivoTipo?.startsWith('TR-')).length;
        consecutivoTipo = `RC-${countRc + 1}`;
      } else {
        const countCe = estadoGlobal.movimientosTesoreria.filter(m => m.tipo === 'COMPROBANTE_EGRESO').length;
        consecutivoTipo = `CE-${countCe + 1}`;
      }
    }

    // Clasificación DIAN automática si no viene definida
    const clasificacionDian = mov.clasificacionDian || (
      mov.motivoIngreso === 'VENTA'
        ? 'OPERACIONAL_DIAN'
        : esTraslado
          ? 'TRASLADO_INTERNO'
          : 'NO_OPERACIONAL_INTERNO'
    );

    let activoFijoId = mov.activoFijoId;
    let activosActualizados = estadoGlobal.activosFijos || [];
    if (mov.esAporteEspecie && mov.valor > 0) {
      activoFijoId = `act-esp-${Date.now()}`;
      const nuevoActivo: ActivoFijo = {
        id: activoFijoId,
        codigo: `AF-${(activosActualizados.length + 1).toString().padStart(3, '0')}`,
        nombre: mov.descripcionActivoEspecie || mov.concepto || 'Equipo aportado en especie por socio',
        categoria: mov.cuentaBancariaOCaja?.startsWith('1528') ? 'EQUIPO_COMPUTO' : 'MUEBLES_ENSERES',
        fechaCompra: mov.fecha,
        costoHistorico: mov.valor,
        vidaUtilMeses: 60,
        mesesDepreciados: 0,
        depreciacionAcumulada: 0,
        saldoEnLibros: mov.valor,
        estado: 'ACTIVO',
      };
      activosActualizados = [nuevoActivo, ...activosActualizados];
    }

    const movEnriquecido: MovimientoTesoreria = {
      ...mov,
      consecutivoTipo,
      clasificacionDian,
      activoFijoId,
    };

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asiento = generarAsientoTesoreria(movEnriquecido, siguienteNumAsiento);

    let facturasActualizadas = estadoGlobal.facturas;
    if (mov.tipo === 'RECIBO_CAJA' && mov.facturaAfectadaId) {
      facturasActualizadas = estadoGlobal.facturas.map(f => {
        if (f.id === mov.facturaAfectadaId) {
          const nuevoSaldo = Math.max(0, f.saldoPendiente - mov.valor);
          return {
            ...f,
            saldoPendiente: nuevoSaldo,
            estadoCobro: nuevoSaldo === 0 ? 'PAGADA' : 'PARCIAL',
          };
        }
        return f;
      });
    }

    let comprasActualizadas = estadoGlobal.compras;
    if (mov.tipo === 'COMPROBANTE_EGRESO' && mov.compraAfectadaId) {
      comprasActualizadas = estadoGlobal.compras.map(c => {
        if (c.id === mov.compraAfectadaId) {
          const nuevoSaldo = Math.max(0, c.saldoPendiente - mov.valor);
          return {
            ...c,
            saldoPendiente: nuevoSaldo,
            estadoPago: nuevoSaldo === 0 ? 'PAGADA' : 'PARCIAL',
          };
        }
        return c;
      });
    }

    const movConAsiento: MovimientoTesoreria = {
      ...movEnriquecido,
      asientoId: asiento.id,
    };

    estadoGlobal = {
      ...estadoGlobal,
      activosFijos: activosActualizados,
      movimientosTesoreria: [movConAsiento, ...estadoGlobal.movimientosTesoreria],
      asientos: [asiento, ...estadoGlobal.asientos],
      facturas: facturasActualizadas,
      compras: comprasActualizadas,
    };
    registrarAuditoria('TESORERÍA', 'CREAR', `${consecutivoTipo} (${clasificacionDian}) por $${mov.valor.toLocaleString('es-CO')} - ${mov.concepto}`);
    emitirCambios();
    return movConAsiento;
  };

  const actualizarMovimientoTesoreria = (movEditado: MovimientoTesoreria) => {
    const anterior = estadoGlobal.movimientosTesoreria.find(m => m.id === movEditado.id);
    if (!anterior) return;

    const esActaAporte =
      movEditado.motivoIngreso === 'COMPROMISO_SOCIO' ||
      movEditado.motivoIngreso === 'APORTE_ESPECIE' ||
      movEditado.esAporteEspecie;
    const esTraslado = movEditado.motivoIngreso === 'TRASLADO_CAJA';

    // Recalcular consecutivo solo si cambió la categoría (ej. RC-1 -> ACT-1 al corregirlo a Aporte de Socio)
    const prefijoAnterior = anterior.consecutivoTipo?.split('-')[0];
    const prefijoEsperado = esActaAporte
      ? 'ACT'
      : esTraslado
        ? 'TR'
        : movEditado.tipo === 'RECIBO_CAJA'
          ? 'RC'
          : 'CE';

    let consecutivoTipo = movEditado.consecutivoTipo || anterior.consecutivoTipo;
    if (!consecutivoTipo || prefijoAnterior !== prefijoEsperado) {
      const countSamePrefix = estadoGlobal.movimientosTesoreria.filter(
        m => m.id !== movEditado.id && m.consecutivoTipo?.startsWith(`${prefijoEsperado}-`)
      ).length;
      consecutivoTipo = `${prefijoEsperado}-${countSamePrefix + 1}`;
    }

    const clasificacionDian =
      movEditado.motivoIngreso === 'VENTA'
        ? 'OPERACIONAL_DIAN'
        : esTraslado
          ? 'TRASLADO_INTERNO'
          : 'NO_OPERACIONAL_INTERNO';

    const movFinal: MovimientoTesoreria = {
      ...anterior,
      ...movEditado,
      consecutivoTipo,
      clasificacionDian,
    };

    const asientoPrevio = estadoGlobal.asientos.find(
      a => a.id === anterior.asientoId || a.origenId === anterior.id
    );
    const numAsiento = asientoPrevio?.numero || getSiguienteNumAsiento();
    const nuevoAsiento = generarAsientoTesoreria(movFinal, numAsiento);
    if (asientoPrevio) {
      nuevoAsiento.id = asientoPrevio.id;
    }
    movFinal.asientoId = nuevoAsiento.id;

    let activosActualizados = estadoGlobal.activosFijos || [];
    if (movFinal.esAporteEspecie && movFinal.valor > 0) {
      if (movFinal.activoFijoId && activosActualizados.some(a => a.id === movFinal.activoFijoId)) {
        activosActualizados = activosActualizados.map(a =>
          a.id === movFinal.activoFijoId
            ? {
                ...a,
                nombre: movFinal.descripcionActivoEspecie || movFinal.concepto || a.nombre,
                fechaCompra: movFinal.fecha,
                costoHistorico: movFinal.valor,
                saldoEnLibros: Math.max(0, movFinal.valor - a.depreciacionAcumulada),
              }
            : a
        );
      } else {
        const nuevoActivoId = `act-esp-${Date.now()}`;
        movFinal.activoFijoId = nuevoActivoId;
        activosActualizados = [
          {
            id: nuevoActivoId,
            codigo: `AF-${(activosActualizados.length + 1).toString().padStart(3, '0')}`,
            nombre: movFinal.descripcionActivoEspecie || movFinal.concepto || 'Equipo aportado en especie por socio',
            categoria: movFinal.cuentaBancariaOCaja?.startsWith('1528') ? 'EQUIPO_COMPUTO' : 'MUEBLES_ENSERES',
            fechaCompra: movFinal.fecha,
            costoHistorico: movFinal.valor,
            vidaUtilMeses: 60,
            mesesDepreciados: 0,
            depreciacionAcumulada: 0,
            saldoEnLibros: movFinal.valor,
            estado: 'ACTIVO',
          },
          ...activosActualizados,
        ];
      }
    }

    const asientosActualizados = asientoPrevio
      ? estadoGlobal.asientos.map(a => (a.id === asientoPrevio.id ? nuevoAsiento : a))
      : [nuevoAsiento, ...estadoGlobal.asientos];

    estadoGlobal = {
      ...estadoGlobal,
      activosFijos: activosActualizados,
      movimientosTesoreria: estadoGlobal.movimientosTesoreria.map(m =>
        m.id === movFinal.id ? movFinal : m
      ),
      asientos: asientosActualizados,
    };

    registrarAuditoria(
      'TESORERÍA',
      'EDITAR',
      `${consecutivoTipo} corregido (${movFinal.terceroNombre}) por $${movFinal.valor.toLocaleString('es-CO')} - ${movFinal.concepto}`
    );
    emitirCambios();
    return movFinal;
  };

  const eliminarMovimientoTesoreria = (id: string) => {
    const target = estadoGlobal.movimientosTesoreria.find(m => m.id === id);
    if (!target) return;

    let facturasActualizadas = estadoGlobal.facturas;
    if (target.tipo === 'RECIBO_CAJA' && target.facturaAfectadaId) {
      facturasActualizadas = estadoGlobal.facturas.map(f => {
        if (f.id === target.facturaAfectadaId) {
          const restaurado = Math.min(f.totalPagar, f.saldoPendiente + target.valor);
          return {
            ...f,
            saldoPendiente: restaurado,
            estadoCobro: restaurado >= f.totalPagar ? 'PENDIENTE' : 'PARCIAL',
          };
        }
        return f;
      });
    }

    let comprasActualizadas = estadoGlobal.compras;
    if (target.tipo === 'COMPROBANTE_EGRESO' && target.compraAfectadaId) {
      comprasActualizadas = estadoGlobal.compras.map(c => {
        if (c.id === target.compraAfectadaId) {
          const restaurado = Math.min(c.totalPagar, c.saldoPendiente + target.valor);
          return {
            ...c,
            saldoPendiente: restaurado,
            estadoPago: restaurado >= c.totalPagar ? 'PENDIENTE' : 'PARCIAL',
          };
        }
        return c;
      });
    }

    // Si era un traslado de apertura de Caja Menor (mov-egr-apert-*), eliminar SOLO su propio asiento
    // y limpiar montoFijo únicamente si ya no queda saldo ni apertura activa en 110510.
    const asientosFiltrados = estadoGlobal.asientos.filter(
      a => a.id !== target.asientoId && a.origenId !== id
    );
    const movimientosFiltrados = estadoGlobal.movimientosTesoreria.filter(m => m.id !== id);
    let fondoActualizado = estadoGlobal.fondoCajaMenor;
    if (target.id.startsWith('mov-egr-apert-') && fondoActualizado) {
      let saldoRestante110510 = 0;
      asientosFiltrados.forEach(a => {
        (a.lineas || []).forEach(l => {
          if (l.cuentaCodigo && l.cuentaCodigo.startsWith('110510')) {
            saldoRestante110510 += (Number(l.debito) || 0) - (Number(l.credito) || 0);
          }
        });
      });
      const quedaOtraApertura = movimientosFiltrados.some(m => m.id.startsWith('mov-egr-apert-'));
      if (saldoRestante110510 <= 0 && !quedaOtraApertura) {
        fondoActualizado = { ...fondoActualizado, montoFijo: 0 };
      }
    }

    const nombreDoc = target.consecutivoTipo || `${target.tipo === 'RECIBO_CAJA' ? 'RC' : 'CE'}-${target.numero}`;
    estadoGlobal = {
      ...estadoGlobal,
      movimientosTesoreria: movimientosFiltrados,
      asientos: asientosFiltrados,
      facturas: facturasActualizadas,
      compras: comprasActualizadas,
      fondoCajaMenor: fondoActualizado,
    };

    registrarAuditoria('TESORERÍA', 'ANULAR', `${nombreDoc} revertido por $${target.valor.toLocaleString('es-CO')} (${target.concepto})`);
    emitirCambios();
  };

  // ---------------------------------------------------------
  // VENTAS RÁPIDAS / MENUDEO (POS) & CONSOLIDACIÓN CONSUMIDOR FINAL
  // ---------------------------------------------------------
  const registrarVentaRapida = (datos: {
    concepto: string;
    cantidad: number;
    valorUnitario: number;
    porcentajeParticipacion?: number;
    tarifaIva?: number;
    cuentaDestinoPuc: '110505' | '110510';
    cuentaIngresoPuc?: string;
    productoId?: string;
    proyectoInversionId?: string;
    porcentajeAhorroAplicado?: number;
  }) => {
    const ahora = new Date();
    const fecha = ahora.toISOString().split('T')[0];
    const hora = ahora.toTimeString().split(' ')[0];
    const listaActual = estadoGlobal.ventasRapidas || [];
    const numeroTicket = listaActual.length + 1;
    const porcentaje = Math.max(1, Math.min(100, Number(datos.porcentajeParticipacion ?? 100)));
    const valorBaseVenta = Math.round(datos.cantidad * datos.valorUnitario);
    const total = Math.round(valorBaseVenta * (porcentaje / 100));

    const venta: VentaRapida = {
      id: `vr-${Date.now()}`,
      numeroTicket,
      fecha,
      hora,
      productoId: datos.productoId,
      concepto: datos.concepto.trim(),
      cantidad: datos.cantidad,
      valorUnitario: datos.valorUnitario,
      valorBaseVenta,
      porcentajeParticipacion: porcentaje,
      reportableDian: false,
      cuentaIngresoPuc: datos.cuentaIngresoPuc || '429505',
      tarifaIva: 0,
      ivaValor: 0,
      total,
      cuentaDestinoPuc: datos.cuentaDestinoPuc,
      estado: 'REGISTRADO_INTERNO',
      proyectoInversionId: datos.proyectoInversionId,
      porcentajeAhorroAplicado: datos.porcentajeAhorroAplicado,
    };

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asiento = generarAsientoVentaRapida(venta, siguienteNumAsiento);
    venta.asientoId = asiento.id;

    estadoGlobal = {
      ...estadoGlobal,
      ventasRapidas: [venta, ...listaActual],
      asientos: [asiento, ...estadoGlobal.asientos],
    };

    registrarAuditoria(
      'TESORERÍA / INGRESO RÁPIDO',
      'CREAR',
      `Reporte Ingreso #${numeroTicket} (${porcentaje}% de $${valorBaseVenta.toLocaleString('es-CO')} = $${total.toLocaleString('es-CO')}) en ${datos.cuentaDestinoPuc === '110510' ? 'Caja Menor' : 'Caja General'} (Solo Control Interno)`
    );
    emitirCambios();
    return venta;
  };

  const eliminarVentaRapida = (id: string) => {
    const lista = estadoGlobal.ventasRapidas || [];
    const target = lista.find(v => v.id === id);
    if (!target || target.estado === 'FACTURADA') return;

    estadoGlobal = {
      ...estadoGlobal,
      ventasRapidas: lista.filter(v => v.id !== id),
      asientos: estadoGlobal.asientos.filter(a => a.id !== target.asientoId && a.origenId !== id),
    };
    registrarAuditoria('TESORERÍA / MENUDEO', 'ELIMINAR', `Ticket POS #${target.numeroTicket} eliminado antes de consolidar`);
    emitirCambios();
  };

  const consolidarVentasRapidasAFactura = async (ticketIds?: string[]) => {
    const lista = estadoGlobal.ventasRapidas || [];
    const pendientes = lista.filter(v =>
      v.estado === 'PENDIENTE_CONSOLIDACION' &&
      (!ticketIds || ticketIds.length === 0 || ticketIds.includes(v.id))
    );
    if (pendientes.length === 0) return null;

    const ahora = new Date();
    const fecha = ahora.toISOString().split('T')[0];
    const hora = `${ahora.toTimeString().split(' ')[0]}-05:00`;
    const prefijo = estadoGlobal.dianConfig.prefijo || 'NLTS';
    const numero = estadoGlobal.dianConfig.consecutivoActual;
    const numeroCompleto = `${prefijo}-${numero}`;

    const detalles: Factura['detalles'] = pendientes.map((t, idx) => {
      const subLinea = t.total - t.ivaValor;
      return {
        id: `det-pos-${t.id}-${idx}`,
        productoId: t.productoId || 'pos-menudeo',
        codigo: `POS-${String(t.numeroTicket).padStart(4, '0')}`,
        descripcion: `Ticket #${t.numeroTicket} (${t.fecha}): ${t.concepto}`,
        unidadMedida: '94',
        cantidad: t.cantidad,
        precioUnitario: t.valorUnitario,
        descuentoPorcentaje: 0,
        descuentoValor: 0,
        subtotal: subLinea,
        tarifaIva: t.tarifaIva,
        valorIva: t.ivaValor,
        total: t.total,
      };
    });

    const subtotal = detalles.reduce((s, d) => s + d.subtotal, 0);
    const totalIva = detalles.reduce((s, d) => s + d.valorIva, 0);
    const totalPagar = subtotal + totalIva;

    const resCufe = calcularCufe({
      numFac: numeroCompleto,
      fecFac: fecha,
      horFac: hora,
      valFac: subtotal,
      valIva: totalIva,
      valTot: totalPagar,
      nitOfe: estadoGlobal.empresa.nit,
      numAdq: CONSUMIDOR_FINAL_TERCERO.numeroDocumento,
      claveTecnica: estadoGlobal.dianConfig.claveTecnica,
      tipoAmbiente: estadoGlobal.dianConfig.ambiente,
    });

    const qrUrl = construirCadenaQr({
      numFac: numeroCompleto,
      fecFac: fecha,
      horFac: hora,
      nitFac: estadoGlobal.empresa.nit,
      docAdq: CONSUMIDOR_FINAL_TERCERO.numeroDocumento,
      valFac: subtotal,
      valIva: totalIva,
      valTotal: totalPagar,
      cufe: resCufe.cufe,
      ambiente: estadoGlobal.dianConfig.ambiente,
    });

    const facturaConsolidada: Factura = {
      id: `fac-pos-${Date.now()}`,
      tipoDocumento: '01',
      prefijo,
      numero,
      numeroCompleto,
      fecha,
      hora,
      fechaVencimiento: fecha,
      clienteId: CONSUMIDOR_FINAL_TERCERO.id,
      cliente: CONSUMIDOR_FINAL_TERCERO,
      formaPago: '1', // Contado
      medioPago: '10', // Efectivo
      plazoDias: 0,
      detalles,
      subtotal,
      descuentos: 0,
      baseGravableIva: subtotal,
      totalIva,
      reteFuentePorcentaje: 0,
      reteFuenteValor: 0,
      reteIcaPorcentaje: 0,
      reteIcaValor: 0,
      reteIvaValor: 0,
      totalPagar,
      saldoPendiente: 0,
      estadoCobro: 'PAGADA',
      observaciones: `Factura Electrónica Consolidada de Ventas Rápidas / Menudeo (${pendientes.length} tickets: ${pendientes.map(p => `#${p.numeroTicket}`).join(', ')})`,
      cufe: resCufe.cufe,
      qrUrl,
      estadoDian: 'BORRADOR',
    };

    const xmlUbl = generarXmlUblFactura(estadoGlobal.empresa, estadoGlobal.dianConfig, facturaConsolidada, resCufe.cufe, qrUrl);
    facturaConsolidada.xmlUbl = xmlUbl;

    const resultadoFirma = firmarXmlDian(
      xmlUbl,
      estadoGlobal.dianConfig.certificadoP12Base64,
      estadoGlobal.dianConfig.certificadoPassword || '',
      `xmldsig-${numeroCompleto}`
    );
    facturaConsolidada.xmlFirmado = resultadoFirma.xmlFirmado;
    facturaConsolidada.estadoDian = 'FIRMADA';

    try {
      const respDian = await procesarFacturaDian(
        estadoGlobal.empresa,
        estadoGlobal.dianConfig,
        facturaConsolidada,
        resultadoFirma.xmlFirmado
      );
      facturaConsolidada.estadoDian = respDian.esValido ? 'ACEPTADA' : 'RECHAZADA';
      facturaConsolidada.codigoRespuestaDian = respDian.codigo;
      facturaConsolidada.mensajeRespuestaDian = respDian.descripcion;
      facturaConsolidada.reglasValidacionDian = respDian.reglasValidacion;
      facturaConsolidada.trackIdDian = respDian.trackId;
      facturaConsolidada.fechaEnvioDian = new Date().toISOString();
    } catch (err: any) {
      facturaConsolidada.estadoDian = 'ERROR_TRANSMISION';
      facturaConsolidada.mensajeRespuestaDian = err.message;
    }

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asientoConsolidacion = generarAsientoConsolidacionPos(facturaConsolidada, siguienteNumAsiento);
    facturaConsolidada.asientoContableId = asientoConsolidacion.id;

    const idsConsolidados = new Set(pendientes.map(p => p.id));
    const ventasActualizadas = lista.map(v =>
      idsConsolidados.has(v.id)
        ? {
            ...v,
            estado: 'FACTURADA' as const,
            facturaConsolidadaId: facturaConsolidada.id,
            facturaConsolidadaNumero: facturaConsolidada.numeroCompleto,
          }
        : v
    );

    estadoGlobal = {
      ...estadoGlobal,
      dianConfig: {
        ...estadoGlobal.dianConfig,
        consecutivoActual: estadoGlobal.dianConfig.consecutivoActual + 1,
      },
      facturas: [facturaConsolidada, ...estadoGlobal.facturas],
      ventasRapidas: ventasActualizadas,
      asientos: [asientoConsolidacion, ...estadoGlobal.asientos],
    };

    registrarAuditoria(
      'FACTURACIÓN DIAN / POS',
      'CREAR',
      `Consolidación POS emitida a Consumidor Final (222222222222): ${numeroCompleto} por $${totalPagar.toLocaleString('es-CO')} (${pendientes.length} tickets)`
    );
    emitirCambios();
    return facturaConsolidada;
  };

  const registrarAuditoria = (modulo: string, accion: RegistroAuditoria['accion'], detalle: string) => {
    const nuevoLog: RegistroAuditoria = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      usuarioNombre: 'Jafet Navarro',
      usuarioRol: 'ADMIN',
      modulo,
      accion,
      detalle,
    };
    estadoGlobal = {
      ...estadoGlobal,
      auditoriaLogs: [nuevoLog, ...estadoGlobal.auditoriaLogs],
    };
    emitirCambios();
  };

  const conciliarPartidaExtracto = (partidaId: string, movimientoTesoreriaId?: string) => {
    estadoGlobal = {
      ...estadoGlobal,
      partidasExtracto: estadoGlobal.partidasExtracto.map(p => 
        p.id === partidaId ? { ...p, estadoConciliacion: 'CONCILIADO', movimientoTesoreriaId } : p
      ),
    };
    registrarAuditoria('TESORERÍA', 'EDITAR', `Conciliación bancaria de partida de extracto ${partidaId}`);
    emitirCambios();
  };

  const agregarPartidaExtracto = (partida: Omit<PartidaExtracto, 'id' | 'estadoConciliacion'>) => {
    const nueva: PartidaExtracto = {
      ...partida,
      id: `ext-${Date.now()}`,
      estadoConciliacion: 'PENDIENTE',
    };
    estadoGlobal = {
      ...estadoGlobal,
      partidasExtracto: [nueva, ...estadoGlobal.partidasExtracto],
    };
    emitirCambios();
    return nueva;
  };

  const ejecutarCierreContableAnual = (
    anio: number,
    opcionesDistribucion?: { aplicarDistribucion: boolean; porcentajeEmpresa: number; porcentajeSocios: number }
  ) => {
    const siguienteNumAsiento = getSiguienteNumAsiento();

    const ingresosMap = new Map<string, { codigo: string; nombre: string; saldo: number }>();
    const gastosCostosMap = new Map<string, { codigo: string; nombre: string; saldo: number }>();

    estadoGlobal.asientos.forEach(a => {
      if (a.fecha.startsWith(String(anio)) && a.origenTipo !== 'CIERRE_ANUAL') {
        a.lineas.forEach(l => {
          if (l.cuentaCodigo.startsWith('4')) {
            const current = ingresosMap.get(l.cuentaCodigo) || { codigo: l.cuentaCodigo, nombre: l.cuentaNombre, saldo: 0 };
            current.saldo += (l.credito - l.debito);
            ingresosMap.set(l.cuentaCodigo, current);
          } else if (l.cuentaCodigo.startsWith('5') || l.cuentaCodigo.startsWith('6')) {
            const current = gastosCostosMap.get(l.cuentaCodigo) || { codigo: l.cuentaCodigo, nombre: l.cuentaNombre, saldo: 0 };
            current.saldo += (l.debito - l.credito);
            gastosCostosMap.set(l.cuentaCodigo, current);
          }
        });
      }
    });

    const cuentasIngresos = Array.from(ingresosMap.values()).filter(c => c.saldo > 0);
    const cuentasGastosYCostos = Array.from(gastosCostosMap.values()).filter(c => c.saldo > 0);

    const asientoCierre = generarAsientoCierreAnual(
      cuentasIngresos,
      cuentasGastosYCostos,
      siguienteNumAsiento,
      anio,
      opcionesDistribucion
        ? {
            ...opcionesDistribucion,
            accionistas: estadoGlobal.accionistas || [],
          }
        : undefined
    );

    const notaDistribucion = opcionesDistribucion?.aplicarDistribucion
      ? ` con distribución ${opcionesDistribucion.porcentajeEmpresa}/${opcionesDistribucion.porcentajeSocios}`
      : '';
    registrarAuditoria('CONTABILIDAD', 'CIERRE_ANUAL', `Ejecución Cierre Contable y Fiscal Anual periodo ${anio}${notaDistribucion}. Asiento #${siguienteNumAsiento}`);

    estadoGlobal = {
      ...estadoGlobal,
      asientos: [asientoCierre, ...estadoGlobal.asientos],
    };
    emitirCambios();
    return asientoCierre;
  };

  const depreciarActivosFijosMensual = (mes: number, anio: number) => {
    const activosActivos = estadoGlobal.activosFijos.filter(a => a.estado === 'ACTIVO' && a.mesesDepreciados < a.vidaUtilMeses);
    if (activosActivos.length === 0) return null;

    const fechaAsiento = `${anio}-${String(mes).padStart(2, '0')}-28`;
    const siguienteNumAsiento = getSiguienteNumAsiento();
    const asientoDeprec = generarAsientoDepreciacion(activosActivos, siguienteNumAsiento, fechaAsiento);

    const activosActualizados = estadoGlobal.activosFijos.map(a => {
      if (a.estado === 'ACTIVO' && a.mesesDepreciados < a.vidaUtilMeses) {
        const cuotaMensual = Math.round(a.costoHistorico / a.vidaUtilMeses);
        const nuevaAcum = a.depreciacionAcumulada + cuotaMensual;
        const nuevosMeses = a.mesesDepreciados + 1;
        const nuevoSaldo = Math.max(0, a.costoHistorico - nuevaAcum);
        return {
          ...a,
          mesesDepreciados: nuevosMeses,
          depreciacionAcumulada: nuevaAcum,
          saldoEnLibros: nuevoSaldo,
          estado: (nuevosMeses >= a.vidaUtilMeses ? 'DEPRECIADO_TOTAL' : 'ACTIVO') as any,
        };
      }
      return a;
    });

    registrarAuditoria('ACTIVOS_FIJOS', 'CREAR', `Causación mensual de depreciación de activos fijos periodo ${mes}/${anio}. Total: $${asientoDeprec.totalDebito.toLocaleString('es-CO')}`);

    estadoGlobal = {
      ...estadoGlobal,
      activosFijos: activosActualizados,
      asientos: [asientoDeprec, ...estadoGlobal.asientos],
    };
    emitirCambios();
    return asientoDeprec;
  };

  const registrarMovimientoKardex = (mov: Omit<MovimientoKardex, 'id' | 'costoPromedioPonderado' | 'saldoCantidad' | 'saldoCostoTotal'>) => {
    const movsPrevios = estadoGlobal.kardex.filter(k => k.productoId === mov.productoId);
    const ultimo = movsPrevios[0];

    const prevCantidad = ultimo ? ultimo.saldoCantidad : 0;
    const prevCostoTotal = ultimo ? ultimo.saldoCostoTotal : 0;
    const prevCPP = ultimo ? ultimo.costoPromedioPonderado : mov.costoUnitario;

    let nuevaCantidad = prevCantidad;
    let nuevoCostoTotal = prevCostoTotal;
    let nuevoCPP = prevCPP;

    if (mov.tipo === 'ENTRADA_COMPRA' || mov.tipo === 'AJUSTE') {
      nuevaCantidad = prevCantidad + mov.cantidad;
      nuevoCostoTotal = prevCostoTotal + mov.costoTotal;
      nuevoCPP = nuevaCantidad > 0 ? Math.round(nuevoCostoTotal / nuevaCantidad) : mov.costoUnitario;
    } else {
      nuevaCantidad = Math.max(0, prevCantidad - mov.cantidad);
      nuevoCostoTotal = Math.max(0, prevCostoTotal - (mov.cantidad * prevCPP));
      nuevoCPP = prevCPP;
    }

    const nuevoKardex: MovimientoKardex = {
      ...mov,
      id: `kdx-${Date.now()}`,
      saldoCantidad: nuevaCantidad,
      saldoCostoTotal: nuevoCostoTotal,
      costoPromedioPonderado: nuevoCPP,
    };

    const productosActualizados = estadoGlobal.productos.map(p => {
      if (p.id === mov.productoId) {
        return {
          ...p,
          stockActual: nuevaCantidad,
          precioCosto: nuevoCPP,
        };
      }
      return p;
    });

    registrarAuditoria('INVENTARIOS', 'CREAR', `Movimiento Kardex ${mov.tipo}: ${mov.cantidad} und de ${mov.productoNombre}`);

    estadoGlobal = {
      ...estadoGlobal,
      kardex: [nuevoKardex, ...estadoGlobal.kardex],
      productos: productosActualizados,
    };
    emitirCambios();
    return nuevoKardex;
  };

  const guardarUsuario = (usr: Usuario) => {
    const existe = estadoGlobal.usuarios.some(u => u.id === usr.id);
    if (existe) {
      estadoGlobal = {
        ...estadoGlobal,
        usuarios: estadoGlobal.usuarios.map(u => u.id === usr.id ? usr : u),
      };
      registrarAuditoria('USUARIOS', 'EDITAR', `Actualización de usuario: ${usr.nombreCompleto} (${usr.rol})`);
    } else {
      estadoGlobal = {
        ...estadoGlobal,
        usuarios: [...estadoGlobal.usuarios, usr],
      };
      registrarAuditoria('USUARIOS', 'CREAR', `Creación de nuevo usuario: ${usr.nombreCompleto} (${usr.rol})`);
    }
    emitirCambios();
  };

  const eliminarUsuario = (id: string) => {
    const usr = estadoGlobal.usuarios.find(u => u.id === id);
    estadoGlobal = {
      ...estadoGlobal,
      usuarios: estadoGlobal.usuarios.filter(u => u.id !== id),
    };
    if (usr) {
      registrarAuditoria('USUARIOS', 'ELIMINAR', `Eliminación de usuario: ${usr.nombreCompleto}`);
    }
    emitirCambios();
    eliminarRegistroRemoto('usuarios', 'usuarios', id);
  };

  const guardarActivoFijo = (activo: ActivoFijo) => {
    const existe = estadoGlobal.activosFijos.some(a => a.id === activo.id);
    if (existe) {
      estadoGlobal = {
        ...estadoGlobal,
        activosFijos: estadoGlobal.activosFijos.map(a => a.id === activo.id ? activo : a),
      };
      registrarAuditoria('ACTIVOS_FIJOS', 'EDITAR', `Actualización de activo fijo: ${activo.nombre}`);
    } else {
      estadoGlobal = {
        ...estadoGlobal,
        activosFijos: [...estadoGlobal.activosFijos, activo],
      };
      registrarAuditoria('ACTIVOS_FIJOS', 'CREAR', `Creación de activo fijo: ${activo.nombre} - Costo: $${activo.costoHistorico.toLocaleString('es-CO')}`);
    }
    emitirCambios();
  };

  const eliminarActivoFijo = (id: string) => {
    const act = estadoGlobal.activosFijos.find(a => a.id === id);
    estadoGlobal = {
      ...estadoGlobal,
      activosFijos: estadoGlobal.activosFijos.filter(a => a.id !== id),
    };
    if (act) {
      registrarAuditoria('ACTIVOS_FIJOS', 'ELIMINAR', `Eliminación de activo fijo: ${act.nombre}`);
    }
    emitirCambios();
    eliminarRegistroRemoto('activos_fijos', 'activosFijos', id);
  };

  const actualizarEmpresa = (empresa: Empresa) => {
    estadoGlobal = { ...estadoGlobal, empresa };
    emitirCambios();
  };

  const actualizarDianConfig = (dianConfig: DianConfig) => {
    estadoGlobal = { ...estadoGlobal, dianConfig };
    emitirCambios();
  };

  const restaurarDatos = (nuevosDatos: AppState) => {
    estadoGlobal = nuevosDatos;
    emitirCambios();
  };

  const reiniciarDatosPorDefecto = () => {
    estadoGlobal = ESTADO_INICIAL;
    emitirCambios();
  };

  const seleccionarCloudProvider = (provider: CloudProviderType) => {
    estadoGlobal = {
      ...estadoGlobal,
      cloudProvider: provider,
    };
    emitirCambios();
  };

  const configurarCloudNeon = (config: Partial<CloudNeonConfig>) => {
    const actual: CloudNeonConfig = estadoGlobal.cloudNeonConfig || {
      workerUrl: '',
      empresaIdOrNit: '',
      username: '',
      conectado: false,
    };
    estadoGlobal = {
      ...estadoGlobal,
      cloudNeonConfig: {
        ...actual,
        ...config,
      },
    };
    emitirCambios();
    return estadoGlobal.cloudNeonConfig;
  };

  const iniciarSesionCloudNeon = async (params: {
    workerUrl: string;
    empresaIdOrNit: string;
    username: string;
    password: string;
  }) => {
    const res = await NeonWorkerService.loginTenant(params);
    if (res.ok && res.token) {
      const nuevoCfg: CloudNeonConfig = {
        workerUrl: params.workerUrl.trim().replace(/\/+$/, ''),
        empresaIdOrNit: params.empresaIdOrNit.trim(),
        empresaId: res.empresa?.id,
        empresaNombre: res.empresa?.razonSocial,
        username: res.usuario?.username || params.username.trim(),
        jwtToken: res.token,
        conectado: true,
        licenciaEstado: res.empresa?.estado || 'ACTIVO',
        fechaVencimiento: res.empresa?.fechaVencimiento || undefined,
        plan: res.empresa?.plan || 'PYME',
        maxUsuarios: res.empresa?.maxUsuarios,
        avisoMensaje: res.empresa?.avisoMensaje || undefined,
        avisoTipo: res.empresa?.avisoTipo || 'INFO',
        bloqueoMensaje: undefined,
      };

      // Descarga automática al conectar: si el cliente ya tiene datos en Neon, los hidrata;
      // si es una empresa cliente nueva distinta a NeuroLabs (902100749), inicia limpia con el PUC base.
      const pullRes = await NeonWorkerService.pullAllData(nuevoCfg, estadoGlobal).catch(() => null);
      const nitCliente = (res.empresa?.nit || params.empresaIdOrNit).replace(/\D/g, '');
      const esNeuroLabs = nitCliente === '902100749' || nitCliente === '9021007499';

      if (pullRes?.exito && pullRes.hasRemoteData && pullRes.datos) {
        estadoGlobal = {
          ...estadoGlobal,
          ...pullRes.datos,
          cloudProvider: 'NEON_WORKER',
          cloudNeonConfig: {
            ...nuevoCfg,
            ultimaSincronizacion: new Date().toISOString(),
          },
        };
      } else if (!esNeuroLabs) {
        const esPlanAlcaldia = res.empresa?.plan === 'ALCALDIA_PUBLICO';
        const pucCliente = esPlanAlcaldia ? [...PUC_COLOMBIA_BASE, ...CUENTAS_CGN_RES_533] : PUC_COLOMBIA_BASE;
        estadoGlobal = {
          ...estadoGlobal,
          empresa: {
            ...estadoGlobal.empresa,
            nit: nitCliente || params.empresaIdOrNit.trim(),
            razonSocial: res.empresa?.razonSocial || params.empresaIdOrNit.trim(),
            sigla: (res.empresa?.razonSocial || '').slice(0, 24),
            email: '',
            emailFacturacion: '',
            telefono: '',
            direccion: '',
            logoUrl: undefined,
            perfilNormativo: esPlanAlcaldia ? 'PUBLICO_ALCALDIA' : 'PRIVADO_PYME',
          },
          dianConfig: {
            ...estadoGlobal.dianConfig,
            ambiente: '2',
            softwareId: '',
            softwarePin: '',
            resolucionNumero: '',
            prefijo: 'FE',
            rangoDesde: 1,
            rangoHasta: 5000,
            consecutivoActual: 1,
            certificadoP12Base64: '',
            certificadoNombre: '',
            certificadoPassword: '',
          },
          fondoCajaMenor: {
            montoFijo: 0,
            cuentaPuc: '110510',
            responsableNombre: res.usuario?.nombreCompleto || 'Administrador',
            activo: false,
          },
          puc: pucCliente,
          publicSector: esPlanAlcaldia ? crearEstadoPublicoInicial() : undefined,
          terceros: [],
          productos: [],
          facturas: [],
          notasCredito: [],
          notasDebito: [],
          eventosRadian: [],
          compras: [],
          documentosSoporte: [],
          empleados: [],
          nominas: [],
          cotizaciones: [],
          movimientosTesoreria: [],
          ventasRapidas: [],
          gastosCajaMenor: [],
          escenariosSimulador: [],
          actasAsamblea: [],
          kardex: [],
          activosFijos: [],
          partidasExtracto: [],
          accionistas: [],
          movimientosAccionarios: [],
          asientos: [],
          auditoriaLogs: [],
          cloudProvider: 'NEON_WORKER',
          cloudNeonConfig: nuevoCfg,
        };
      } else {
        estadoGlobal = {
          ...estadoGlobal,
          cloudProvider: 'NEON_WORKER',
          cloudNeonConfig: nuevoCfg,
        };
      }

      registrarAuditoria(
        'SISTEMA',
        'EDITAR',
        `Sesión nube conectada en Neon + Cloudflare Workers: ${res.empresa?.razonSocial || params.empresaIdOrNit} (${res.usuario?.username || params.username})`
      );
      emitirCambios();
    }
    return res;
  };

  const cerrarSesionWebCloud = (olvidarCredenciales = false) => {
    const nitPrev = olvidarCredenciales ? '' : (estadoGlobal.cloudNeonConfig?.empresaIdOrNit || '');
    const userPrev = olvidarCredenciales ? '' : (estadoGlobal.cloudNeonConfig?.username || '');
    const baseLimpia = crearEstadoWebMultiTenantBase();
    estadoGlobal = {
      ...baseLimpia,
      cloudNeonConfig: {
        ...baseLimpia.cloudNeonConfig!,
        empresaIdOrNit: nitPrev,
        username: userPrev,
      },
    };
    try {
      localStorage.removeItem(STORAGE_KEY_WEB);
    } catch (err) {
      console.error('Error limpiando sesión web:', err);
    }
    oyentes.forEach(fn => fn());
  };

  const sincronizarConNeon = async (direccion: 'SUBIR' | 'BAJAR') => {
    const cfg = estadoGlobal.cloudNeonConfig;
    if (!cfg?.workerUrl || !cfg?.jwtToken) {
      throw new Error('Primero inicia sesión con tu empresa en Neon PostgreSQL + Cloudflare Workers.');
    }

    if (direccion === 'SUBIR') {
      const res = await NeonWorkerService.pushAllData(cfg, estadoGlobal);
      if (res.exito) {
        estadoGlobal = {
          ...estadoGlobal,
          cloudProvider: 'NEON_WORKER',
          cloudNeonConfig: {
            ...cfg,
            conectado: true,
            licenciaEstado: 'ACTIVO',
            bloqueoMensaje: undefined,
            ultimaSincronizacion: new Date().toISOString(),
          },
        };
        emitirCambios();
      } else if (res.bloqueado) {
        estadoGlobal = {
          ...estadoGlobal,
          cloudNeonConfig: {
            ...cfg,
            licenciaEstado: 'SUSPENDIDO',
            bloqueoMensaje: res.mensaje,
          },
        };
        emitirCambios();
      }
      return { success: res.exito, message: res.mensaje, error: res.exito ? undefined : res.mensaje };
    } else {
      const res = await NeonWorkerService.pullAllData(cfg, estadoGlobal);
      if (res.exito && res.datos) {
        estadoGlobal = {
          ...estadoGlobal,
          ...res.datos,
          cloudProvider: 'NEON_WORKER',
          cloudNeonConfig: {
            ...cfg,
            conectado: true,
            licenciaEstado: 'ACTIVO',
            bloqueoMensaje: undefined,
            ultimaSincronizacion: new Date().toISOString(),
          },
        };
        emitirCambios();
      } else if (res.bloqueado) {
        estadoGlobal = {
          ...estadoGlobal,
          cloudNeonConfig: {
            ...cfg,
            licenciaEstado: 'SUSPENDIDO',
            bloqueoMensaje: res.mensaje,
          },
        };
        emitirCambios();
      }
      return { success: res.exito, message: res.mensaje, error: res.exito ? undefined : res.mensaje };
    }
  };

  const actualizarTiempoInactividad = (minutos: number) => {
    estadoGlobal = {
      ...estadoGlobal,
      inactividadMinutos: Math.max(1, Math.min(120, Math.round(minutos))),
    };
    registrarAuditoria('SISTEMA', 'EDITAR', `Tiempo de cierre automático por inactividad ajustado a ${estadoGlobal.inactividadMinutos} minutos`);
    emitirCambios();
  };

  const actualizarEstadoLicenciaCloud = (info: {
    estado?: 'ACTIVO' | 'SUSPENDIDO';
    plan?: string;
    fechaVencimiento?: string;
    maxUsuarios?: number;
    avisoMensaje?: string;
    avisoTipo?: 'INFO' | 'WARNING' | 'CRITICAL';
    bloqueoMensaje?: string;
  }) => {
    if (!estadoGlobal.cloudNeonConfig) return;
    estadoGlobal = {
      ...estadoGlobal,
      cloudNeonConfig: {
        ...estadoGlobal.cloudNeonConfig,
        ...(info.estado ? { licenciaEstado: info.estado } : {}),
        ...(info.plan ? { plan: info.plan } : {}),
        fechaVencimiento: info.fechaVencimiento !== undefined ? info.fechaVencimiento : estadoGlobal.cloudNeonConfig.fechaVencimiento,
        maxUsuarios: info.maxUsuarios ?? estadoGlobal.cloudNeonConfig.maxUsuarios,
        avisoMensaje: info.avisoMensaje,
        avisoTipo: info.avisoTipo,
        bloqueoMensaje: info.bloqueoMensaje,
      },
    };
    emitirCambios();
  };

  const migrarANeon = async () => {
    const res = await sincronizarConNeon('SUBIR');
    if (res.success) {
      registrarAuditoria(
        'SISTEMA',
        'EDITAR',
        'Migración completa de base de datos local / Supabase hacia Neon PostgreSQL + Cloudflare Workers 24/7.'
      );
    }
    return res;
  };

  const configurarSupabase = async (config: Partial<SupabaseConfig>) => {
    const actual = estadoGlobal.supabaseConfig || {
      url: '',
      anonKey: '',
      conectado: false,
      modoDatosReales: false,
    };
    estadoGlobal = {
      ...estadoGlobal,
      supabaseConfig: {
        ...actual,
        ...config,
      },
    };
    emitirCambios();
    return estadoGlobal.supabaseConfig;
  };

  const sincronizarConSupabase = async (direccion: 'SUBIR' | 'BAJAR') => {
    const config = estadoGlobal.supabaseConfig;
    if (!config?.url || !config?.anonKey) {
      throw new Error('Supabase no está configurado. Por favor ingresa la URL y la Anon Key.');
    }

    if (direccion === 'SUBIR') {
      const res = await SupabaseService.pushAllData(config, estadoGlobal);
      if (res.success) {
        estadoGlobal = {
          ...estadoGlobal,
          supabaseConfig: {
            ...config,
            conectado: true,
            ultimaSincronizacion: new Date().toISOString(),
          },
        };
        emitirCambios();
      }
      return res;
    } else {
      const res = await SupabaseService.pullAllData(config);
      if (res.success && res.data) {
        estadoGlobal = {
          ...estadoGlobal,
          ...res.data,
          supabaseConfig: {
            ...config,
            conectado: true,
            ultimaSincronizacion: new Date().toISOString(),
          },
        };
        emitirCambios();
      }
      return res;
    }
  };

  const guardarAccionista = (accionista: Accionista) => {
    const listaActual = estadoGlobal.accionistas || [];
    const existe = listaActual.some(a => a.id === accionista.id);
    const listaActualizada = existe
      ? listaActual.map(a => a.id === accionista.id ? accionista : a)
      : [...listaActual, accionista];

    estadoGlobal = {
      ...estadoGlobal,
      accionistas: listaActualizada,
    };
    registrarAuditoria('CONTABILIDAD', 'EDITAR', `Libro de Accionistas actualizado: ${accionista.nombreCompleto} (${accionista.acciones} acciones)`);
    emitirCambios();
  };

  const eliminarAccionista = (id: string) => {
    const listaActual = estadoGlobal.accionistas || [];
    const acc = listaActual.find(a => a.id === id);
    estadoGlobal = {
      ...estadoGlobal,
      accionistas: listaActual.filter(a => a.id !== id),
    };
    registrarAuditoria('CONTABILIDAD', 'ELIMINAR', `Accionista retirado del libro societario: ${acc?.nombreCompleto || id}`);
    emitirCambios();
  };

  const registrarMovimientoAccionario = (movimiento: Omit<MovimientoAccionario, 'id' | 'asientoContableId'>) => {
    const id = `mov-acc-${Date.now()}`;
    const listaActual = estadoGlobal.accionistas || [];
    const listaMovimientos = estadoGlobal.movimientosAccionarios || [];

    // 1. Actualizar accionista(s) afectado(s)
    let listaActualizada = [...listaActual];
    const totalAccionesDespues = movimiento.accionesDespues;
    const totalCapitalDespues = totalAccionesDespues * movimiento.valorNominalAccion;
    const saldoPendienteDespues = movimiento.saldoPendienteDespues;

    // Accionista principal: actualizar o crear
    const accionistaExistente = listaActual.find(a => a.id === movimiento.accionistaId);
    if (accionistaExistente) {
      listaActualizada = listaActualizada.map(a => {
        if (a.id !== movimiento.accionistaId) return a;
        return {
          ...a,
          acciones: movimiento.accionesDespues,
          valorPagado: a.valorPagado + movimiento.valorPagadoEnEsteMov,
          saldoPendiente: movimiento.saldoPendienteDespues,
        };
      });
    } else if (movimiento.tipo === 'NUEVO_ACCIONISTA') {
      // Nuevo accionista: agregar con los valores del movimiento
      const nuevoAcc: Accionista = {
        id: movimiento.accionistaId,
        nombreCompleto: movimiento.accionistaNombre,
        tipoDocumento: '13',
        numeroDocumento: '',
        domicilio: '',
        acciones: movimiento.accionesDespues,
        valorNominal: movimiento.valorNominalAccion,
        valorPagado: movimiento.valorPagadoEnEsteMov,
        saldoPendiente: movimiento.saldoPendienteDespues,
        porcentajeParticipacion: 0, // se recalcula abajo
        fechaIngreso: movimiento.fecha,
      };
      listaActualizada = [...listaActualizada, nuevoAcc];
    }

    // Si hay accionista destino en transferencia, actualizar también
    if (movimiento.accionistaDestinoId && movimiento.tipo === 'TRANSFERENCIA_SALIDA') {
      listaActualizada = listaActualizada.map(a => {
        if (a.id !== movimiento.accionistaDestinoId) return a;
        return {
          ...a,
          acciones: a.acciones + Math.abs(movimiento.accionesDelta),
          valorPagado: a.valorPagado + Math.abs(movimiento.valorTotalMovimiento),
        };
      });
    }

    // Recalcular porcentajes de participación
    const totalAccionesGlobal = listaActualizada.reduce((sum, a) => sum + a.acciones, 0);
    if (totalAccionesGlobal > 0) {
      listaActualizada = listaActualizada.map(a => ({
        ...a,
        porcentajeParticipacion: parseFloat(((a.acciones / totalAccionesGlobal) * 100).toFixed(2)),
      }));
    }

    // 2. Generar asiento contable automático
    const valorMovimiento = movimiento.valorTotalMovimiento;
    let asientoId: string | undefined;

    if (['SUSCRIPCION_NUEVA', 'NUEVO_ACCIONISTA', 'PAGO_CUOTA', 'CAPITALIZACION'].includes(movimiento.tipo) && valorMovimiento > 0) {
      asientoId = `asto-acc-${Date.now()}`;
      let lineasAsiento: AsientoContable['lineas'] = [];

      if (movimiento.tipo === 'CAPITALIZACION') {
        // Capitalización de utilidades: Db Utilidades del ejercicio → Cr Capital Suscrito
        lineasAsiento = [
          { id: `lin-cap-1-${id}`, cuentaCodigo: '370505', cuentaNombre: 'Utilidades del Ejercicio', debito: valorMovimiento, credito: 0, detalle: movimiento.descripcion },
          { id: `lin-cap-2-${id}`, cuentaCodigo: '310505', cuentaNombre: 'Capital Autorizado, Suscrito y Pagado', debito: 0, credito: valorMovimiento, detalle: movimiento.descripcion },
        ];
      } else if (movimiento.tipo === 'PAGO_CUOTA') {
        // Pago cuota: Db Bancos → Cr Capital Suscrito
        lineasAsiento = [
          { id: `lin-cuo-1-${id}`, cuentaCodigo: '111005', cuentaNombre: 'Bancos Nacionales (Cuenta Corriente / Ahorros)', debito: movimiento.valorPagadoEnEsteMov, credito: 0, detalle: movimiento.descripcion },
          { id: `lin-cuo-2-${id}`, cuentaCodigo: '310505', cuentaNombre: 'Capital Autorizado, Suscrito y Pagado', debito: 0, credito: movimiento.valorPagadoEnEsteMov, detalle: movimiento.descripcion },
        ];
      } else {
        // Suscripción nueva: Db Bancos (pagado ahora) + Db Accionistas por Cobrar (saldo) → Cr Capital Suscrito
        const pagadoAhora = movimiento.valorPagadoEnEsteMov;
        const saldoACredito = valorMovimiento - pagadoAhora;
        lineasAsiento = [];
        if (pagadoAhora > 0) {
          lineasAsiento.push({ id: `lin-sus-1-${id}`, cuentaCodigo: '111005', cuentaNombre: 'Bancos Nacionales (Cuenta Corriente / Ahorros)', debito: pagadoAhora, credito: 0, detalle: movimiento.descripcion });
        }
        if (saldoACredito > 0) {
          lineasAsiento.push({ id: `lin-sus-2-${id}`, cuentaCodigo: '130505', cuentaNombre: 'Accionistas - Capital por Cobrar', debito: saldoACredito, credito: 0, detalle: movimiento.descripcion });
        }
        lineasAsiento.push({ id: `lin-sus-3-${id}`, cuentaCodigo: '310505', cuentaNombre: 'Capital Autorizado, Suscrito y Pagado', debito: 0, credito: valorMovimiento, detalle: movimiento.descripcion });
      }

      const nuevoAsiento: AsientoContable = {
        id: asientoId,
        numero: (estadoGlobal.asientos.length || 0) + 1,
        fecha: movimiento.fecha,
        tipoComprobante: 'ING',
        concepto: movimiento.descripcion,
        origenTipo: 'MANUAL',
        origenId: id,
        lineas: lineasAsiento,
        totalDebito: lineasAsiento.reduce((s, l) => s + l.debito, 0),
        totalCredito: lineasAsiento.reduce((s, l) => s + l.credito, 0),
        balanceado: true,
      };

      estadoGlobal = {
        ...estadoGlobal,
        asientos: [...estadoGlobal.asientos, nuevoAsiento],
      };
    } else if (movimiento.tipo === 'DIVIDENDO' && valorMovimiento > 0) {
      asientoId = `asto-div-${Date.now()}`;
      const nuevoAsiento: AsientoContable = {
        id: asientoId,
        numero: (estadoGlobal.asientos.length || 0) + 1,
        fecha: movimiento.fecha,
        tipoComprobante: 'EGR',
        concepto: movimiento.descripcion,
        origenTipo: 'MANUAL',
        origenId: id,
        lineas: [
          { id: `lin-div-1-${id}`, cuentaCodigo: '370505', cuentaNombre: 'Utilidades del Ejercicio', debito: valorMovimiento, credito: 0, detalle: movimiento.descripcion },
          { id: `lin-div-2-${id}`, cuentaCodigo: '250505', cuentaNombre: 'Dividendos por Pagar a Accionistas', debito: 0, credito: valorMovimiento, detalle: movimiento.descripcion },
        ],
        totalDebito: valorMovimiento,
        totalCredito: valorMovimiento,
        balanceado: true,
      };
      estadoGlobal = {
        ...estadoGlobal,
        asientos: [...estadoGlobal.asientos, nuevoAsiento],
      };
    }

    // 3. Guardar el movimiento en el historial
    const movimientoCompleto: MovimientoAccionario = {
      ...movimiento,
      id,
      asientoContableId: asientoId,
    };

    estadoGlobal = {
      ...estadoGlobal,
      accionistas: listaActualizada,
      movimientosAccionarios: [...listaMovimientos, movimientoCompleto],
    };

    registrarAuditoria('CONTABILIDAD', 'CREAR',
      `Movimiento accionario: ${movimiento.tipo} - ${movimiento.accionistaNombre} (${movimiento.accionesDelta > 0 ? '+' : ''}${movimiento.accionesDelta} acciones, $${movimiento.valorTotalMovimiento.toLocaleString('es-CO')})`
    );
    emitirCambios();
    return movimientoCompleto;
  };

  const limpiarDatosSimuladosParaProduccion = async () => {
    if (estadoGlobal.cloudProvider === 'NEON_WORKER' && estadoGlobal.cloudNeonConfig?.conectado) {
      try {
        await NeonWorkerService.clearTransactionalTables(estadoGlobal.cloudNeonConfig);
      } catch (err) {
        console.warn('Aviso vaciando registros transaccionales en Neon:', err);
      }
    } else if (estadoGlobal.supabaseConfig?.conectado) {
      try {
        await SupabaseService.clearTransactionalTables(estadoGlobal.supabaseConfig);
      } catch (err) {
        console.warn('Aviso vaciando tablas de Supabase:', err);
      }
    }

    estadoGlobal = {
      ...estadoGlobal,
      facturas: [],
      notasCredito: [],
      notasDebito: [],
      eventosRadian: [],
      compras: [],
      documentosSoporte: [],
      nominas: [],
      cotizaciones: [],
      partidasExtracto: [],
      asientos: ESTADO_INICIAL.asientos || [],
      accionistas: estadoGlobal.accionistas || ESTADO_INICIAL.accionistas,
      movimientosAccionarios: estadoGlobal.movimientosAccionarios || ESTADO_INICIAL.movimientosAccionarios || [],
      fondoCajaMenor: estadoGlobal.fondoCajaMenor || ESTADO_INICIAL.fondoCajaMenor,
      gastosCajaMenor: [],
      movimientosTesoreria: [],
      ventasRapidas: [],
      kardex: [],
      activosFijos: [],
      terceros: [],
      productos: [],
      empleados: ESTADO_INICIAL.empleados,
      auditoriaLogs: [
        {
          id: 'aud-inicio-real',
          timestamp: new Date().toISOString(),
          usuarioNombre: 'Admin NeuroLabs',
          usuarioRol: 'ADMIN',
          modulo: 'SISTEMA',
          accion: 'EDITAR',
          detalle: 'Base de datos limpiada de registros simulados. Sistema listo para operaciones reales de NEUROLABS TECH SOLUTIONS S.A.S.',
        }
      ],
      supabaseConfig: {
        ...(estadoGlobal.supabaseConfig || { url: '', anonKey: '', conectado: false }),
        modoDatosReales: true,
      },
    };
    emitirCambios();
  };

  const registrarGastoCajaMenor = (gasto: GastoCajaMenor) => {
    estadoGlobal = {
      ...estadoGlobal,
      gastosCajaMenor: [gasto, ...(estadoGlobal.gastosCajaMenor || [])],
    };
    registrarAuditoria('TESORERÍA', 'CREAR', `Vale de Caja Menor #${gasto.numeroVale} por $${gasto.valor.toLocaleString('es-CO')} (${gasto.concepto})`);
    emitirCambios();
  };

  const eliminarGastoCajaMenor = (id: string) => {
    const g = (estadoGlobal.gastosCajaMenor || []).find(x => x.id === id);
    estadoGlobal = {
      ...estadoGlobal,
      gastosCajaMenor: (estadoGlobal.gastosCajaMenor || []).filter(x => x.id !== id),
    };
    registrarAuditoria('TESORERÍA', 'ELIMINAR', `Vale de Caja Menor #${g?.numeroVale || id} eliminado`);
    emitirCambios();
  };

  const legalizarYReembolsarCajaMenor = (cuentaBanco: string = '111005') => {
    const gastosPendientes = (estadoGlobal.gastosCajaMenor || []).filter(g => g.estado === 'PENDIENTE_REEMBOLSO');
    if (gastosPendientes.length === 0) return null;

    const totalReembolso = gastosPendientes.reduce((acc, g) => acc + g.valor, 0);
    const siguienteNumAsiento = getSiguienteNumAsiento();
    const siguienteNumEgreso = (estadoGlobal.movimientosTesoreria.length || 0) + 1;

    // 1. Asiento contable de causación de gastos y desembolso bancario
    const asiento = generarAsientoReembolsoCajaMenor(gastosPendientes, siguienteNumAsiento, cuentaBanco);

    // 2. Comprobante de egreso / traslado interno para trazabilidad en tesorería
    const countTraslados = estadoGlobal.movimientosTesoreria.filter(m => m.consecutivoTipo?.startsWith('TR-')).length;
    const comprobanteEgreso: MovimientoTesoreria = {
      id: `mov-egr-rcm-${Date.now()}`,
      tipo: 'COMPROBANTE_EGRESO',
      clasificacionDian: 'TRASLADO_INTERNO',
      motivoIngreso: 'TRASLADO_CAJA',
      numero: siguienteNumEgreso,
      consecutivoTipo: `TR-${countTraslados + 1}`,
      fecha: new Date().toISOString().slice(0, 10),
      terceroId: 'tercero-caja-menor',
      terceroNombre: `Caja Menor (${estadoGlobal.fondoCajaMenor?.responsableNombre || 'Custodio'})`,
      cuentaBancariaOCaja: cuentaBanco,
      cuentaContrapartida: '110510',
      formaPago: cuentaBanco === '110505' ? 'Efectivo' : 'Transferencia',
      valor: totalReembolso,
      concepto: `Reembolso y reposición de fondos de Caja Menor (${gastosPendientes.length} vales)`,
      asientoId: asiento.id,
      esCajaMenor: true,
    };

    // 3. Actualizar vales a legalizados
    const fechaLegalizacion = new Date().toISOString().slice(0, 10);
    const idsPendientes = new Set(gastosPendientes.map(g => g.id));
    const gastosActualizados = (estadoGlobal.gastosCajaMenor || []).map(g => {
      if (idsPendientes.has(g.id)) {
        return {
          ...g,
          estado: 'LEGALIZADO' as const,
          fechaLegalizacion,
          reembolsoId: comprobanteEgreso.id,
        };
      }
      return g;
    });

    estadoGlobal = {
      ...estadoGlobal,
      gastosCajaMenor: gastosActualizados,
      movimientosTesoreria: [comprobanteEgreso, ...estadoGlobal.movimientosTesoreria],
      asientos: [asiento, ...estadoGlobal.asientos],
    };

    registrarAuditoria('TESORERÍA', 'CREAR', `Reembolso de Caja Menor ejecutado: $${totalReembolso.toLocaleString('es-CO')} (${gastosPendientes.length} vales)`);
    emitirCambios();
    return { asiento, comprobanteEgreso };
  };

  const actualizarFondoCajaMenor = (
    fondo: FondoCajaMenor, 
    generarAperturaContable?: boolean, 
    cuentaBancoOrigen: string = '111005'
  ) => {
    let nuevosAsientos = estadoGlobal.asientos;
    let nuevosMovimientos = estadoGlobal.movimientosTesoreria;

    let saldoContable110510 = 0;
    (estadoGlobal.asientos || []).forEach(a => {
      (a.lineas || []).forEach(l => {
        if (l.cuentaCodigo && l.cuentaCodigo.startsWith('110510')) {
          saldoContable110510 += (Number(l.debito) || 0) - (Number(l.credito) || 0);
        }
      });
    });

    const montoFondear = Math.max(0, Number(fondo.montoFijo || 0) - saldoContable110510);

    if (generarAperturaContable && montoFondear > 0) {
      const siguienteNumAsiento = getSiguienteNumAsiento();
      const siguienteNumEgreso = (estadoGlobal.movimientosTesoreria.length || 0) + 1;
      const fechaHoy = new Date().toISOString().slice(0, 10);

      const asientoApertura: AsientoContable = {
        id: `asiento-cajamenor-apert-${Date.now()}`,
        numero: siguienteNumAsiento,
        fecha: fechaHoy,
        tipoComprobante: 'EGR',
        concepto: `Apertura / Fondeo de Caja Menor - Responsable: ${fondo.responsableNombre || 'Custodio'}`,
        origenTipo: 'PAGO',
        lineas: [
          {
            id: `lin-cm-deb-${Date.now()}`,
            cuentaCodigo: fondo.cuentaPuc || '110510',
            cuentaNombre: 'Caja Menor',
            detalle: `Fondeo rotatorio Caja Menor (${fondo.responsableNombre || 'Custodio'})`,
            debito: montoFondear,
            credito: 0,
          },
          {
            id: `lin-cm-cred-${Date.now()}`,
            cuentaCodigo: cuentaBancoOrigen,
            cuentaNombre: cuentaBancoOrigen === '110505' ? 'Caja General (Efectivo)' : 'Bancos Nacionales',
            detalle: `Desembolso para fondeo de caja menor`,
            debito: 0,
            credito: montoFondear,
          },
        ],
        totalDebito: montoFondear,
        totalCredito: montoFondear,
        balanceado: true,
      };

      const countTraslados = estadoGlobal.movimientosTesoreria.filter(m => m.consecutivoTipo?.startsWith('TR-')).length;
      const comprobanteEgreso: MovimientoTesoreria = {
        id: `mov-egr-apert-${Date.now()}`,
        tipo: 'COMPROBANTE_EGRESO',
        clasificacionDian: 'TRASLADO_INTERNO',
        motivoIngreso: 'TRASLADO_CAJA',
        numero: siguienteNumEgreso,
        consecutivoTipo: `TR-${countTraslados + 1}`,
        fecha: fechaHoy,
        terceroId: 'tercero-caja-menor',
        terceroNombre: fondo.responsableNombre || 'Custodio de Caja Menor',
        cuentaBancariaOCaja: cuentaBancoOrigen,
        cuentaContrapartida: fondo.cuentaPuc || '110510',
        formaPago: cuentaBancoOrigen === '110505' ? 'Efectivo' : 'Transferencia',
        valor: montoFondear,
        concepto: `Apertura y fondeo de Caja Menor (${fondo.responsableNombre || 'Custodio'})`,
        asientoId: asientoApertura.id,
        esCajaMenor: true,
      };

      nuevosAsientos = [asientoApertura, ...estadoGlobal.asientos];
      nuevosMovimientos = [comprobanteEgreso, ...estadoGlobal.movimientosTesoreria];
    }

    estadoGlobal = {
      ...estadoGlobal,
      fondoCajaMenor: {
        ...fondo,
        activo: fondo.montoFijo > 0,
        fechaApertura: fondo.fechaApertura || new Date().toISOString().slice(0, 10),
      },
      asientos: nuevosAsientos,
      movimientosTesoreria: nuevosMovimientos,
    };
    registrarAuditoria('TESORERÍA', 'EDITAR', `Fondo de Caja Menor configurado: Responsable ${fondo.responsableNombre || 'Sin asignar'}, Monto $${fondo.montoFijo.toLocaleString('es-CO')}`);
    emitirCambios();
  };

  /**
   * Ajusta el montoFijo del Fondo de Caja Menor para igualar el saldo real en libros (110510)
   * o el fondeo neto existente, sin generar asientos ni traslados duplicados.
   */
  const sincronizarFondoCajaMenorConSaldoReal = (nuevoMonto?: number) => {
    let saldoContable110510 = 0;
    (estadoGlobal.asientos || []).forEach(a => {
      (a.lineas || []).forEach(l => {
        if (l.cuentaCodigo && l.cuentaCodigo.startsWith('110510')) {
          saldoContable110510 += (Number(l.debito) || 0) - (Number(l.credito) || 0);
        }
      });
    });

    const montoObjetivo = Math.max(0, Math.round(nuevoMonto ?? saldoContable110510));
    const fondoBase = estadoGlobal.fondoCajaMenor || {
      montoFijo: montoObjetivo,
      responsableNombre: estadoGlobal.empresa?.razonSocial || 'Custodio Principal',
      responsableDocumento: '',
      cuentaPuc: '110510',
      activo: montoObjetivo > 0,
      fechaApertura: new Date().toISOString().slice(0, 10),
    };

    estadoGlobal = {
      ...estadoGlobal,
      fondoCajaMenor: {
        ...fondoBase,
        responsableNombre: fondoBase.responsableNombre || estadoGlobal.empresa?.razonSocial || 'Custodio Principal',
        montoFijo: montoObjetivo,
        activo: montoObjetivo > 0,
        fechaApertura: fondoBase.fechaApertura || new Date().toISOString().slice(0, 10),
      },
    };
    registrarAuditoria('TESORERÍA', 'EDITAR', `Monto asignado de Caja Menor sincronizado con saldo real: $${montoObjetivo.toLocaleString('es-CO')}`);
    emitirCambios();
  };

  /**
   * Devuelve un excedente de Caja Menor (110510) hacia Caja General (110505) o Bancos (111005)
   * mediante asiento balanceado de partida doble y traslado interno TR-*.
   */
  const devolverExcedenteCajaMenor = (
    cuentaDestino: '110505' | '111005' = '110505',
    montoDevolver: number,
    conceptoCustom?: string
  ) => {
    const monto = Math.round(Number(montoDevolver) || 0);
    if (monto <= 0) return null;

    const siguienteNumAsiento = getSiguienteNumAsiento();
    const numRecibo = estadoGlobal.movimientosTesoreria.filter(m => m.tipo === 'RECIBO_CAJA').length + 1;
    const countTraslados = estadoGlobal.movimientosTesoreria.filter(m => m.consecutivoTipo?.startsWith('TR-')).length;
    const fechaHoy = new Date().toISOString().slice(0, 10);

    const movimiento: MovimientoTesoreria = {
      id: `mov-rc-devcm-${Date.now()}`,
      tipo: 'RECIBO_CAJA',
      clasificacionDian: 'TRASLADO_INTERNO',
      motivoIngreso: 'TRASLADO_CAJA',
      numero: numRecibo,
      consecutivoTipo: `TR-${countTraslados + 1}`,
      fecha: fechaHoy,
      terceroId: 'tercero-caja-menor',
      terceroNombre: estadoGlobal.fondoCajaMenor?.responsableNombre || 'Caja Menor (Devolución Excedente)',
      cuentaBancariaOCaja: cuentaDestino,
      cuentaContrapartida: '110510',
      formaPago: cuentaDestino === '110505' ? 'Efectivo' : 'Transferencia',
      valor: monto,
      concepto:
        conceptoCustom ||
        `Devolución de excedente de Caja Menor (110510) a ${cuentaDestino === '110505' ? 'Caja General' : 'Bancos Nacionales'}`,
      esCajaMenor: true,
    };

    const asiento = generarAsientoTesoreria(movimiento, siguienteNumAsiento);
    movimiento.asientoId = asiento.id;

    estadoGlobal = {
      ...estadoGlobal,
      movimientosTesoreria: [movimiento, ...estadoGlobal.movimientosTesoreria],
      asientos: [asiento, ...estadoGlobal.asientos],
    };

    registrarAuditoria(
      'TESORERÍA',
      'CREAR',
      `Devolución excedente Caja Menor ($${monto.toLocaleString('es-CO')}) hacia ${cuentaDestino}`
    );
    emitirCambios();
    return { movimiento, asiento };
  };

  /**
   * Reubica el efectivo real existente entre Caja General (110505) y Caja Menor (110510)
   * sin crear ni destruir dinero total (TR-* con impacto neto $0 en 1105),
   * y actualiza el montoFijo asignado a Caja Menor al valor objetivo.
   */
  const reubicarEfectivoEntreCajas = (montoObjetivoCajaMenor: number) => {
    const objetivo = Math.max(0, Math.round(Number(montoObjetivoCajaMenor) || 0));
    let saldo110505 = 0;
    let saldo110510 = 0;
    (estadoGlobal.asientos || []).forEach(a => {
      (a.lineas || []).forEach(l => {
        if (l.cuentaCodigo?.startsWith('110505')) {
          saldo110505 += (Number(l.debito) || 0) - (Number(l.credito) || 0);
        } else if (l.cuentaCodigo?.startsWith('110510')) {
          saldo110510 += (Number(l.debito) || 0) - (Number(l.credito) || 0);
        }
      });
    });

    const total1105 = saldo110505 + saldo110510;
    if (objetivo > Math.max(0, total1105)) {
      return null;
    }

    const diferencia = objetivo - saldo110510;
    let nuevosMovimientos = estadoGlobal.movimientosTesoreria;
    let nuevosAsientos = estadoGlobal.asientos;

    if (Math.abs(diferencia) >= 1) {
      const siguienteNumAsiento = getSiguienteNumAsiento();
      const numRecibo = estadoGlobal.movimientosTesoreria.filter(m => m.tipo === 'RECIBO_CAJA').length + 1;
      const countTraslados = estadoGlobal.movimientosTesoreria.filter(m => m.consecutivoTipo?.startsWith('TR-')).length;
      const fechaHoy = new Date().toISOString().slice(0, 10);
      const vaHaciaCajaMenor = diferencia > 0;
      const valorTraslado = Math.abs(Math.round(diferencia));

      const movimiento: MovimientoTesoreria = {
        id: `mov-rc-reub-${Date.now()}`,
        tipo: 'RECIBO_CAJA',
        clasificacionDian: 'TRASLADO_INTERNO',
        motivoIngreso: 'TRASLADO_CAJA',
        numero: numRecibo,
        consecutivoTipo: `TR-${countTraslados + 1}`,
        fecha: fechaHoy,
        terceroId: 'tercero-interno',
        terceroNombre: estadoGlobal.fondoCajaMenor?.responsableNombre || 'NEUROLABS (Reubicación Efectivo)',
        cuentaBancariaOCaja: vaHaciaCajaMenor ? '110510' : '110505',
        cuentaContrapartida: vaHaciaCajaMenor ? '110505' : '110510',
        formaPago: 'Efectivo',
        valor: valorTraslado,
        concepto: vaHaciaCajaMenor
          ? `Reubicación de efectivo desde Caja General (110505) a Caja Menor (110510)`
          : `Reintegro de efectivo desde Caja Menor (110510) a Caja General (110505)`,
        esCajaMenor: true,
      };

      const asiento = generarAsientoTesoreria(movimiento, siguienteNumAsiento);
      movimiento.asientoId = asiento.id;
      nuevosMovimientos = [movimiento, ...estadoGlobal.movimientosTesoreria];
      nuevosAsientos = [asiento, ...estadoGlobal.asientos];
    }

    const fondoBase = estadoGlobal.fondoCajaMenor || {
      montoFijo: objetivo,
      responsableNombre: estadoGlobal.empresa?.razonSocial || 'Custodio Principal',
      responsableDocumento: '',
      cuentaPuc: '110510',
      activo: objetivo > 0,
      fechaApertura: new Date().toISOString().slice(0, 10),
    };

    estadoGlobal = {
      ...estadoGlobal,
      movimientosTesoreria: nuevosMovimientos,
      asientos: nuevosAsientos,
      fondoCajaMenor: {
        ...fondoBase,
        montoFijo: objetivo,
        activo: objetivo > 0,
        fechaApertura: fondoBase.fechaApertura || new Date().toISOString().slice(0, 10),
      },
    };

    registrarAuditoria(
      'TESORERÍA',
      'EDITAR',
      `Reubicación de efectivo real: Caja Menor fijada en $${objetivo.toLocaleString('es-CO')} (Caja General resultante: $${(total1105 - objetivo).toLocaleString('es-CO')})`
    );
    emitirCambios();
    return { objetivoCajaMenor: objetivo, cajaGeneralResultante: total1105 - objetivo };
  };

  const validarCredenciales = (username: string, password: string): Usuario | null => {
    const userClean = username.trim().toLowerCase();
    const passClean = password.trim();

    // 1. Alias amigables: 'admin', 'jafe', 'jafet', 'gerencia' mapean a 'finanzas'
    let usernameBuscado = userClean;
    if (['admin', 'administrador', 'jafe', 'jafet', 'gerencia'].includes(userClean)) {
      usernameBuscado = 'finanzas';
    }

    // 2. Buscar en estadoGlobal.usuarios
    let u = estadoGlobal.usuarios.find(
      user => (user.username.toLowerCase() === usernameBuscado || user.email.toLowerCase() === usernameBuscado) &&
              user.activo
    );

    // 3. Fallback: Si no se encuentra en estadoGlobal, buscar en ESTADO_INICIAL.usuarios
    if (!u) {
      const def = ESTADO_INICIAL.usuarios.find(
        user => user.username.toLowerCase() === usernameBuscado || user.email.toLowerCase() === usernameBuscado
      );
      if (def) {
        u = { ...def, activo: true };
        const otros = estadoGlobal.usuarios.filter(x => x.username.toLowerCase() !== usernameBuscado);
        estadoGlobal = {
          ...estadoGlobal,
          usuarios: [...otros, u],
        };
      }
    }

    // 4. Verificación de credenciales (acepta contraseña del usuario, contraseña por defecto, o contraseñas maestras)
    if (u) {
      const contrasenasValidas = [
        u.password,
        `${u.username}123`,
        'admin123',
        'neurolabs2026',
        '123456',
        'finanzas123',
        'contador123',
        'auxiliar123',
      ].filter(Boolean);

      const passCoincide = !u.password || contrasenasValidas.includes(passClean);

      if (passCoincide) {
        const fechaHora = new Date().toISOString().replace('T', ' ').slice(0, 19);
        const usuarioActualizado = { ...u, ultimoIngreso: fechaHora };
        estadoGlobal = {
          ...estadoGlobal,
          usuarios: estadoGlobal.usuarios.map(usr => usr.id === u!.id ? usuarioActualizado : usr),
        };
        registrarAuditoria('SISTEMA', 'CREAR', `Inicio de sesión exitoso: ${u.nombreCompleto} (${u.rol})`);
        emitirCambios();
        return usuarioActualizado;
      }
    }

    return null;
  };

  const guardarEscenarioSimulador = (escenario: EscenarioSimulador) => {
    const lista = estadoGlobal.escenariosSimulador || [];
    const existe = lista.some(e => e.id === escenario.id);
    const actualizados = existe
      ? lista.map(e => (e.id === escenario.id ? escenario : e))
      : [escenario, ...lista];

    estadoGlobal = {
      ...estadoGlobal,
      escenariosSimulador: actualizados,
    };
    registrarAuditoria('SIMULADOR FINANCIERO', existe ? 'EDITAR' : 'CREAR', `Escenario de inversión "${escenario.nombre}" guardado (${escenario.numeroPeriodos} periodos ${escenario.frecuencia})`);
    emitirCambios();
  };

  const eliminarEscenarioSimulador = (id: string) => {
    const lista = estadoGlobal.escenariosSimulador || [];
    const target = lista.find(e => e.id === id);
    estadoGlobal = {
      ...estadoGlobal,
      escenariosSimulador: lista.filter(e => e.id !== id),
    };
    if (target) {
      registrarAuditoria('SIMULADOR FINANCIERO', 'ELIMINAR', `Escenario "${target.nombre}" eliminado`);
    }
    emitirCambios();
  };

  const guardarActaAsamblea = (acta: ActaAsambleaResumen) => {
    const lista = estadoGlobal.actasAsamblea || [];
    const existe = lista.some(a => a.id === acta.id);
    const actualizadas = existe
      ? lista.map(a => (a.id === acta.id ? acta : a))
      : [acta, ...lista];
    estadoGlobal = {
      ...estadoGlobal,
      actasAsamblea: actualizadas,
    };
    registrarAuditoria('ASAMBLEA & PERITAJE', existe ? 'EDITAR' : 'CREAR', `Acta de Asamblea #${acta.numeroActa} (${acta.tipoReunion}) — Quórum ${acta.quorumPct.toFixed(2)}% • Integridad ${acta.puntajeIntegridadPct}%`);
    emitirCambios();
  };

  const eliminarActaAsamblea = (id: string) => {
    const lista = estadoGlobal.actasAsamblea || [];
    const target = lista.find(a => a.id === id);
    estadoGlobal = {
      ...estadoGlobal,
      actasAsamblea: lista.filter(a => a.id !== id),
    };
    if (target) {
      registrarAuditoria('ASAMBLEA & PERITAJE', 'ELIMINAR', `Acta #${target.numeroActa} eliminada`);
    }
    emitirCambios();
  };

  // ==================== SECTOR PÚBLICO TERRITORIAL (ALCALDÍAS) ====================
  const ensurePublicState = (): PublicSectorState =>
    estadoGlobal.publicSector || crearEstadoPublicoInicial();

  const activarPerfilPublicoAlcaldia = (
    activar: boolean,
    codigoEntidadCHIP?: string,
    categoriaMunicipio?: PublicSectorState['categoriaMunicipio']
  ) => {
    const basePub = ensurePublicState();
    let pucActualizado = [...estadoGlobal.puc];
    if (activar) {
      for (const cgn of CUENTAS_CGN_RES_533) {
        if (!pucActualizado.some(c => c.codigo === cgn.codigo)) {
          pucActualizado.push(cgn);
        }
      }
    }
    estadoGlobal = {
      ...estadoGlobal,
      empresa: {
        ...estadoGlobal.empresa,
        perfilNormativo: activar ? 'PUBLICO_ALCALDIA' : 'PRIVADO_PYME',
      },
      puc: pucActualizado,
      publicSector: {
        ...basePub,
        ...(codigoEntidadCHIP ? { codigoEntidadCHIP } : {}),
        ...(categoriaMunicipio ? { categoriaMunicipio } : {}),
      },
    };
    registrarAuditoria(
      'SISTEMA',
      'EDITAR',
      activar
        ? `Activado perfil normativo Sector Público (Alcaldías • CCPET + CGN Res. 533)`
        : `Activado perfil normativo Sector Privado (NIIF PyMES • PUC 2650)`
    );
    emitirCambios();
  };

  const guardarRubroCCPET = (rubro: RubroCCPET) => {
    const pub = ensurePublicState();
    const definitiva =
      rubro.apropiacionInicial +
      rubro.adiciones -
      rubro.reducciones +
      rubro.trasladosCredito -
      rubro.trasladosContracredito;
    const norm: RubroCCPET = { ...rubro, apropiacionDefinitiva: Math.max(0, definitiva) };
    const existe = pub.rubros.some(r => r.id === norm.id);
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        rubros: existe ? pub.rubros.map(r => (r.id === norm.id ? norm : r)) : [...pub.rubros, norm],
      },
    };
    registrarAuditoria('CONTABILIDAD', existe ? 'EDITAR' : 'CREAR', `Rubro CCPET ${norm.codigoCCPET} (${norm.nombre})`);
    emitirCambios();
  };

  const registrarModificacionPresupuestal = (mod: Omit<ModificacionPresupuestal, 'id'>) => {
    const pub = ensurePublicState();
    const dest = pub.rubros.find(r => r.id === mod.rubroDestinoId);
    if (!dest) throw new Error('Rubro destino no encontrado.');

    let rubrosUpd = [...pub.rubros];
    if (mod.tipo === 'TRASLADO') {
      const orig = pub.rubros.find(r => r.id === mod.rubroOrigenId);
      if (!orig) throw new Error('Rubro origen requerido para traslado presupuestal.');
      const dispOrig = orig.apropiacionDefinitiva - orig.valorCDP;
      if (mod.valor > dispOrig) {
        throw new Error(`Saldo insuficiente en rubro origen (${orig.codigoCCPET}). Disponible: $${dispOrig.toLocaleString('es-CO')}`);
      }
      rubrosUpd = rubrosUpd.map(r => {
        if (r.id === orig.id) {
          const cc = r.trasladosContracredito + mod.valor;
          return { ...r, trasladosContracredito: cc, apropiacionDefinitiva: r.apropiacionDefinitiva - mod.valor };
        }
        if (r.id === dest.id) {
          const cr = r.trasladosCredito + mod.valor;
          return { ...r, trasladosCredito: cr, apropiacionDefinitiva: r.apropiacionDefinitiva + mod.valor };
        }
        return r;
      });
    } else {
      rubrosUpd = rubrosUpd.map(r => {
        if (r.id !== dest.id) return r;
        if (mod.tipo === 'REDUCCION') {
          const disp = r.apropiacionDefinitiva - r.valorCDP;
          if (mod.valor > disp) throw new Error('No puedes reducir por debajo de lo comprometido en CDP.');
          return { ...r, reducciones: r.reducciones + mod.valor, apropiacionDefinitiva: r.apropiacionDefinitiva - mod.valor };
        }
        const ad = r.adiciones + mod.valor;
        return {
          ...r,
          adiciones: ad,
          apropiacionDefinitiva: r.apropiacionDefinitiva + mod.valor,
          ...(mod.tipo === 'VIGENCIA_FUTURA' ? { esVigenciaFutura: true } : {}),
          ...(mod.tipo === 'RESERVA_PRESUPUESTAL' ? { esReservaPresupuestal: true } : {}),
        };
      });
    }

    const nuevaMod: ModificacionPresupuestal = { ...mod, id: `mod-pres-${Date.now()}` };
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        rubros: rubrosUpd,
        modificaciones: [nuevaMod, ...pub.modificaciones],
      },
    };
    registrarAuditoria('CONTABILIDAD', 'EDITAR', `${mod.tipo} presupuestal Acto ${mod.numeroActo} por $${mod.valor.toLocaleString('es-CO')}`);
    emitirCambios();
    return nuevaMod;
  };

  const expedirCDP = (params: {
    rubroId: string;
    objeto: string;
    dependenciaSolicitante: string;
    valorSolicitado: number;
    fecha?: string;
  }) => {
    const pub = ensurePublicState();
    const rubro = pub.rubros.find(r => r.id === params.rubroId);
    const val = validarExpedicionCDP(rubro, params.valorSolicitado);
    if (!val.ok || !rubro) throw new Error(val.error || 'Error validando CDP.');

    const num = pub.cdps.length + 1;
    const numero = `CDP-${pub.vigenciaActual}-${String(num).padStart(4, '0')}`;
    const cdp = {
      id: `cdp-${Date.now()}`,
      numero,
      fecha: params.fecha || new Date().toISOString().slice(0, 10),
      vigencia: pub.vigenciaActual,
      rubroId: rubro.id,
      codigoCCPET: rubro.codigoCCPET,
      nombreRubro: rubro.nombre,
      fuente: rubro.fuente,
      objeto: params.objeto.trim(),
      dependenciaSolicitante: params.dependenciaSolicitante.trim() || 'Secretaría General',
      valorSolicitado: params.valorSolicitado,
      valorComprometidoRP: 0,
      saldoDisponible: params.valorSolicitado,
      estado: 'VIGENTE' as const,
    };

    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        rubros: pub.rubros.map(r => (r.id === rubro.id ? { ...r, valorCDP: r.valorCDP + params.valorSolicitado } : r)),
        cdps: [cdp, ...pub.cdps],
      },
    };
    registrarAuditoria('CONTABILIDAD', 'CREAR', `Expedido ${numero} sobre ${rubro.codigoCCPET} por $${params.valorSolicitado.toLocaleString('es-CO')}`);
    emitirCambios();
    return cdp;
  };

  const expedirRP = (params: {
    cdpId: string;
    terceroDocumento: string;
    terceroNombre: string;
    contratoNumero?: string;
    objeto: string;
    valorRegistro: number;
    fecha?: string;
  }) => {
    const pub = ensurePublicState();
    const cdp = pub.cdps.find(c => c.id === params.cdpId);
    const val = validarExpedicionRP(cdp, params.valorRegistro);
    if (!val.ok || !cdp) throw new Error(val.error || 'Error validando RP.');

    const num = pub.rps.length + 1;
    const numero = `RP-${pub.vigenciaActual}-${String(num).padStart(4, '0')}`;
    const rp = {
      id: `rp-${Date.now()}`,
      numero,
      fecha: params.fecha || new Date().toISOString().slice(0, 10),
      vigencia: pub.vigenciaActual,
      cdpId: cdp.id,
      cdpNumero: cdp.numero,
      rubroId: cdp.rubroId,
      codigoCCPET: cdp.codigoCCPET,
      fuente: cdp.fuente,
      terceroDocumento: params.terceroDocumento.trim(),
      terceroNombre: params.terceroNombre.trim(),
      contratoNumero: params.contratoNumero?.trim(),
      objeto: params.objeto.trim(),
      valorRegistro: params.valorRegistro,
      valorObligado: 0,
      saldoPorObligar: params.valorRegistro,
      estado: 'VIGENTE' as const,
    };

    const nuevoComp = cdp.valorComprometidoRP + params.valorRegistro;
    const nuevoSaldoCDP = Math.max(0, cdp.valorSolicitado - nuevoComp);
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        cdps: pub.cdps.map(c =>
          c.id === cdp.id
            ? {
                ...c,
                valorComprometidoRP: nuevoComp,
                saldoDisponible: nuevoSaldoCDP,
                estado: nuevoSaldoCDP === 0 ? ('AGOTADO' as const) : ('VIGENTE' as const),
              }
            : c
        ),
        rubros: pub.rubros.map(r => (r.id === cdp.rubroId ? { ...r, valorRP: r.valorRP + params.valorRegistro } : r)),
        rps: [rp, ...pub.rps],
      },
    };
    registrarAuditoria('CONTABILIDAD', 'CREAR', `Expedido ${numero} (${cdp.numero}) a ${rp.terceroNombre} por $${params.valorRegistro.toLocaleString('es-CO')}`);
    emitirCambios();
    return rp;
  };

  const registrarObligacionPresupuestal = (params: {
    rpId: string;
    numeroFacturaOSoporte: string;
    concepto: string;
    valorBruto: number;
    reteFuenteValor?: number;
    reteIcaValor?: number;
    estampillasValor?: number;
    fecha?: string;
  }) => {
    const pub = ensurePublicState();
    const rp = pub.rps.find(r => r.id === params.rpId);
    const val = validarObligacionPresupuestal(rp, params.valorBruto);
    if (!val.ok || !rp) throw new Error(val.error || 'Error validando Obligación.');

    const rubro = pub.rubros.find(r => r.id === rp.rubroId);
    const rf = Math.max(0, params.reteFuenteValor || 0);
    const ri = Math.max(0, params.reteIcaValor || 0);
    const est = Math.max(0, params.estampillasValor || 0);
    const neto = Math.max(0, params.valorBruto - rf - ri - est);

    const num = pub.obligaciones.length + 1;
    const numero = `OBL-${pub.vigenciaActual}-${String(num).padStart(4, '0')}`;
    const obl = {
      id: `obl-${Date.now()}`,
      numero,
      fecha: params.fecha || new Date().toISOString().slice(0, 10),
      rpId: rp.id,
      rpNumero: rp.numero,
      cdpId: rp.cdpId,
      cdpNumero: rp.cdpNumero,
      rubroId: rp.rubroId,
      codigoCCPET: rp.codigoCCPET,
      fuente: rp.fuente,
      terceroDocumento: rp.terceroDocumento,
      terceroNombre: rp.terceroNombre,
      numeroFacturaOSoporte: params.numeroFacturaOSoporte.trim() || 'CUENTA_COBRO',
      concepto: params.concepto.trim(),
      valorBruto: params.valorBruto,
      reteFuenteValor: rf,
      reteIcaValor: ri,
      estampillasValor: est,
      netoAPagar: neto,
      valorPagado: 0,
      saldoPorPagar: neto,
      cuentaGastoCGN: rubro?.cuentaContableCGN || '5111',
      estado: 'PENDIENTE_PAGO' as const,
    };

    const sigAsiento = (estadoGlobal.asientos?.length || 0) + 1;
    const asiento = generarAsientoObligacionNICSP(obl, sigAsiento);
    const oblConAsiento = { ...obl, asientoContableId: asiento.id };

    const nuevoOblRP = rp.valorObligado + params.valorBruto;
    const nuevoSaldoRP = Math.max(0, rp.valorRegistro - nuevoOblRP);

    estadoGlobal = {
      ...estadoGlobal,
      asientos: [...estadoGlobal.asientos, asiento],
      publicSector: {
        ...pub,
        rps: pub.rps.map(r =>
          r.id === rp.id
            ? {
                ...r,
                valorObligado: nuevoOblRP,
                saldoPorObligar: nuevoSaldoRP,
                estado: nuevoSaldoRP === 0 ? ('COMPROMETIDO_TOTAL' as const) : ('VIGENTE' as const),
              }
            : r
        ),
        rubros: pub.rubros.map(r => (r.id === rp.rubroId ? { ...r, valorObligado: r.valorObligado + params.valorBruto } : r)),
        obligaciones: [oblConAsiento, ...pub.obligaciones],
      },
    };
    registrarAuditoria('CONTABILIDAD', 'CREAR', `Causada Obligación NICSP ${numero} (${rp.numero}) por $${params.valorBruto.toLocaleString('es-CO')}`);
    emitirCambios();
    return oblConAsiento;
  };

  const emitirOrdenPagoPublica = (params: {
    obligacionId: string;
    cuentaBancariaId: string;
    mesPAC: number;
    valorGirado: number;
    concepto?: string;
    fecha?: string;
  }) => {
    const pub = ensurePublicState();
    const obl = pub.obligaciones.find(o => o.id === params.obligacionId);
    const cuenta = pub.cuentasBancarias.find(c => c.id === params.cuentaBancariaId);
    const pacMes = pub.pac.find(p => p.vigencia === pub.vigenciaActual && p.mes === params.mesPAC && p.fuente === obl?.fuente);

    const val = validarOrdenPagoPublica({
      obligacion: obl,
      cuenta,
      pacMes,
      valorGirado: params.valorGirado,
    });
    if (!val.ok || !obl || !cuenta) throw new Error(val.error || 'Error validando Orden de Pago.');

    const num = pub.ordenesPago.length + 1;
    const numero = `OP-${pub.vigenciaActual}-${String(num).padStart(4, '0')}`;
    const op = {
      id: `op-${Date.now()}`,
      numero,
      fecha: params.fecha || new Date().toISOString().slice(0, 10),
      mesPAC: params.mesPAC,
      obligacionId: obl.id,
      obligacionNumero: obl.numero,
      rpId: obl.rpId,
      rubroId: obl.rubroId,
      codigoCCPET: obl.codigoCCPET,
      fuente: obl.fuente,
      cuentaBancariaId: cuenta.id,
      cuentaBancariaNombre: `${cuenta.banco} • ${cuenta.numeroCuenta}`,
      terceroDocumento: obl.terceroDocumento,
      terceroNombre: obl.terceroNombre,
      valorGirado: params.valorGirado,
      concepto: params.concepto?.trim() || obl.concepto,
      estado: 'PAGADA' as const,
    };

    const sigAsiento = (estadoGlobal.asientos?.length || 0) + 1;
    const asiento = generarAsientoOrdenPagoNICSP(op, cuenta, sigAsiento);
    const opConAsiento = { ...op, asientoContableId: asiento.id };

    const nuevoPagObl = obl.valorPagado + params.valorGirado;
    const nuevoSaldoObl = Math.max(0, obl.netoAPagar - nuevoPagObl);

    estadoGlobal = {
      ...estadoGlobal,
      asientos: [...estadoGlobal.asientos, asiento],
      publicSector: {
        ...pub,
        obligaciones: pub.obligaciones.map(o =>
          o.id === obl.id
            ? {
                ...o,
                valorPagado: nuevoPagObl,
                saldoPorPagar: nuevoSaldoObl,
                estado: nuevoSaldoObl === 0 ? ('PAGADA_TOTAL' as const) : ('PAGADA_PARCIAL' as const),
              }
            : o
        ),
        rubros: pub.rubros.map(r => (r.id === obl.rubroId ? { ...r, valorPagado: r.valorPagado + params.valorGirado } : r)),
        cuentasBancarias: pub.cuentasBancarias.map(c =>
          c.id === cuenta.id ? { ...c, saldoDisponible: Math.max(0, c.saldoDisponible - params.valorGirado) } : c
        ),
        pac: pub.pac.map(p =>
          p.id === pacMes?.id ? { ...p, valorEjecutado: p.valorEjecutado + params.valorGirado } : p
        ),
        ordenesPago: [opConAsiento, ...pub.ordenesPago],
      },
    };
    registrarAuditoria('CONTABILIDAD', 'CREAR', `Emitida Orden de Pago ${numero} (${obl.numero}) por $${params.valorGirado.toLocaleString('es-CO')}`);
    emitirCambios();
    return opConAsiento;
  };

  const actualizarCupoPAC = (pacId: string, cupoProgramado: number) => {
    const pub = ensurePublicState();
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        pac: pub.pac.map(p => (p.id === pacId ? { ...p, cupoProgramado: Math.max(0, cupoProgramado) } : p)),
      },
    };
    emitirCambios();
  };

  const guardarContratoPublico = (contrato: ContratoPublico) => {
    const pub = ensurePublicState();
    const existe = pub.contratos.some(c => c.id === contrato.id);
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        contratos: existe ? pub.contratos.map(c => (c.id === contrato.id ? contrato : c)) : [contrato, ...pub.contratos],
      },
    };
    registrarAuditoria('CONTABILIDAD', existe ? 'EDITAR' : 'CREAR', `Contrato SECOP II ${contrato.numeroContrato} (${contrato.etapa})`);
    emitirCambios();
  };

  const guardarPredioCatastral = (predio: PredioCatastral) => {
    const pub = ensurePublicState();
    const existe = pub.predios.some(p => p.id === predio.id);
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        predios: existe ? pub.predios.map(p => (p.id === predio.id ? predio : p)) : [predio, ...pub.predios],
      },
    };
    registrarAuditoria('CONTABILIDAD', existe ? 'EDITAR' : 'CREAR', `Predio IGAC ${predio.codigoCatastral} (${predio.propietarioNombre})`);
    emitirCambios();
  };

  const registrarLiquidacionRenta = (
    liq: Omit<LiquidacionRentaMunicipal, 'id' | 'numeroRecibo'>,
    marcarPagado: boolean,
    cuentaBancariaId?: string
  ) => {
    const pub = ensurePublicState();
    const num = pub.liquidacionesTributarias.length + 1;
    const numeroRecibo = `TRIB-${pub.vigenciaActual}-${String(num).padStart(4, '0')}`;
    const cuenta = pub.cuentasBancarias.find(c => c.id === cuentaBancariaId) || pub.cuentasBancarias[0];
    const rubroDef =
      pub.rubros.find(r => r.id === liq.rubroIngresoId) ||
      pub.rubros.find(
        r =>
          r.tipo === 'INGRESO' &&
          ((liq.tipoRenta === 'PREDIAL' && r.codigoCCPET.includes('1.1.01.01')) ||
            ((liq.tipoRenta === 'ICA' || liq.tipoRenta === 'AVISOS_TABLEROS') && r.codigoCCPET.includes('1.1.01.02.200')) ||
            r.fuente === 'PROPIOS')
      );

    let asientoId: string | undefined;
    let asientosUpd = [...estadoGlobal.asientos];
    let cuentasUpd = [...pub.cuentasBancarias];
    let rubrosUpd = [...pub.rubros];

    const completa: LiquidacionRentaMunicipal = {
      ...liq,
      id: `trib-${Date.now()}`,
      numeroRecibo,
      rubroIngresoId: rubroDef?.id,
      codigoCCPETIngreso: rubroDef?.codigoCCPET,
      estado: marcarPagado ? 'PAGADO' : 'LIQUIDADO',
    };

    if (marcarPagado && cuenta) {
      const asiento = generarAsientoRecaudoRentaNICSP(completa, cuenta.cuentaPucCGN, asientosUpd.length + 1);
      asientoId = asiento.id;
      asientosUpd.push(asiento);
      cuentasUpd = cuentasUpd.map(c => (c.id === cuenta.id ? { ...c, saldoDisponible: c.saldoDisponible + completa.totalLiquidado } : c));
      if (rubroDef) {
        rubrosUpd = rubrosUpd.map(r => (r.id === rubroDef.id ? { ...r, valorPagado: r.valorPagado + completa.totalLiquidado } : r));
      }
    }

    const finalLiq = { ...completa, asientoContableId: asientoId };
    estadoGlobal = {
      ...estadoGlobal,
      asientos: asientosUpd,
      publicSector: {
        ...pub,
        cuentasBancarias: cuentasUpd,
        rubros: rubrosUpd,
        liquidacionesTributarias: [finalLiq, ...pub.liquidacionesTributarias],
      },
    };
    registrarAuditoria('CONTABILIDAD', 'CREAR', `Renta Municipal ${finalLiq.tipoRenta} ${numeroRecibo} (${finalLiq.estado}) por $${finalLiq.totalLiquidado.toLocaleString('es-CO')}`);
    emitirCambios();
    return finalLiq;
  };

  const importarArchivoAsobancaria = (contenido: string, nombreArchivo: string, cuentaBancariaId?: string) => {
    const pub = ensurePublicState();
    const registros = parsearArchivoAsobancaria(contenido, nombreArchivo, pub.liquidacionesTributarias.length);
    if (registros.length === 0) {
      throw new Error('No se encontraron registros válidos Asobancaria (tipo 06 o formato DOC;NOMBRE;RENTA;VALOR).');
    }
    const cuenta = pub.cuentasBancarias.find(c => c.id === cuentaBancariaId) || pub.cuentasBancarias[0];
    let asientosUpd = [...estadoGlobal.asientos];
    let totalRecaudado = 0;

    const conAsientos = registros.map(r => {
      totalRecaudado += r.totalLiquidado;
      const a = generarAsientoRecaudoRentaNICSP(r, cuenta?.cuentaPucCGN || '11100501', asientosUpd.length + 1);
      asientosUpd.push(a);
      return { ...r, asientoContableId: a.id };
    });

    const rubroIng = pub.rubros.find(r => r.tipo === 'INGRESO' && r.fuente === 'PROPIOS');
    estadoGlobal = {
      ...estadoGlobal,
      asientos: asientosUpd,
      publicSector: {
        ...pub,
        cuentasBancarias: cuenta
          ? pub.cuentasBancarias.map(c => (c.id === cuenta.id ? { ...c, saldoDisponible: c.saldoDisponible + totalRecaudado } : c))
          : pub.cuentasBancarias,
        rubros: rubroIng
          ? pub.rubros.map(r => (r.id === rubroIng.id ? { ...r, valorPagado: r.valorPagado + totalRecaudado } : r))
          : pub.rubros,
        liquidacionesTributarias: [...conAsientos, ...pub.liquidacionesTributarias],
      },
    };
    registrarAuditoria('CONTABILIDAD', 'CREAR', `Importado recaudo Asobancaria (${nombreArchivo}): ${registros.length} pagos por $${totalRecaudado.toLocaleString('es-CO')}`);
    emitirCambios();
    return { cantidad: registros.length, totalRecaudado };
  };

  const guardarBienAlmacenPublico = (bien: BienAlmacenPublico) => {
    const pub = ensurePublicState();
    const existe = pub.bienesAlmacen.some(b => b.id === bien.id);
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        bienesAlmacen: existe ? pub.bienesAlmacen.map(b => (b.id === bien.id ? bien : b)) : [bien, ...pub.bienesAlmacen],
      },
    };
    registrarAuditoria('ACTIVOS_FIJOS', existe ? 'EDITAR' : 'CREAR', `Almacén Público (${bien.tipoBien}): ${bien.nombre} — ${bien.dependenciaAsignada}`);
    emitirCambios();
  };

  const depreciarBienesPublicosNICSP = () => {
    const pub = ensurePublicState();
    const elegibles = pub.bienesAlmacen.filter(b => b.tipoBien === 'DEVOLUTIVO' && b.estadoFisico !== 'DADO_DE_BAJA' && (b.vidaUtilMeses || 0) > 0);
    let totalDep = 0;
    const bienesUpd = pub.bienesAlmacen.map(b => {
      if (!elegibles.some(e => e.id === b.id)) return b;
      const cuota = Math.round(b.valorTotal / (b.vidaUtilMeses || 60));
      const acum = Math.min(b.valorTotal, (b.depreciacionAcumuladaNICSP || 0) + cuota);
      const delta = acum - (b.depreciacionAcumuladaNICSP || 0);
      totalDep += delta;
      return { ...b, depreciacionAcumuladaNICSP: acum };
    });

    if (totalDep <= 0) return { totalDepreciado: 0 };

    const asiento = {
      id: `as-nicsp-dep-${Date.now()}`,
      numero: estadoGlobal.asientos.length + 1,
      fecha: new Date().toISOString().slice(0, 10),
      tipoComprobante: 'AJU' as const,
      origenTipo: 'DEPRECIACION' as const,
      concepto: `Depreciación mensual PPE Pública NICSP (${elegibles.length} bienes devolutivos)`,
      lineas: [
        {
          id: `lin-dep-deb-${Date.now()}`,
          cuentaCodigo: '5111',
          cuentaNombre: 'Gastos Generales y Depreciación Pública (CGN)',
          detalle: 'Depreciación mensual PPE NICSP',
          debito: totalDep,
          credito: 0,
        },
        {
          id: `lin-dep-cred-${Date.now()}`,
          cuentaCodigo: '1685',
          cuentaNombre: 'Depreciación Acumulada PPE Pública (NICSP)',
          detalle: 'Depreciación mensual PPE NICSP',
          debito: 0,
          credito: totalDep,
        },
      ],
      totalDebito: totalDep,
      totalCredito: totalDep,
      balanceado: true,
    };

    estadoGlobal = {
      ...estadoGlobal,
      asientos: [...estadoGlobal.asientos, asiento],
      publicSector: { ...pub, bienesAlmacen: bienesUpd },
    };
    registrarAuditoria('ACTIVOS_FIJOS', 'CREAR', `Depreciación NICSP aplicada por $${totalDep.toLocaleString('es-CO')}`);
    emitirCambios();
    return { totalDepreciado: totalDep };
  };

  const registrarPQRSD = (pq: Omit<RadicadoPQRSD, 'id' | 'radicado'>) => {
    const pub = ensurePublicState();
    const num = pub.pqrsd.length + 1;
    const radicado = `PQR-${pub.vigenciaActual}-${String(num).padStart(4, '0')}`;
    const item: RadicadoPQRSD = { ...pq, id: `pqr-${Date.now()}`, radicado };
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: { ...pub, pqrsd: [item, ...pub.pqrsd] },
    };
    registrarAuditoria('SISTEMA', 'CREAR', `Radicado Ventanilla Única ${radicado} (${pq.tipo}) — TRD ${pq.codigoTRD}`);
    emitirCambios();
    return item;
  };

  const cambiarEstadoPQRSD = (id: string, estado: RadicadoPQRSD['estado']) => {
    const pub = ensurePublicState();
    estadoGlobal = {
      ...estadoGlobal,
      publicSector: {
        ...pub,
        pqrsd: pub.pqrsd.map(p =>
          p.id === id
            ? { ...p, estado, ...(estado === 'RESPONDIDO' ? { fechaRespuesta: new Date().toISOString().slice(0, 10) } : {}) }
            : p
        ),
      },
    };
    emitirCambios();
  };

  return {
    state,
    emitirFactura,
    sincronizarEstadoFacturaDian,
    reintentarFacturaDian,
    sincronizarPendientesDian,
    emitirNotaCredito,
    emitirNotaDebito,
    registrarEventoRadian,
    registrarCompra,
    pagarCompra,
    emitirDocumentoSoporte,
    guardarEmpleado,
    eliminarEmpleado,
    liquidarNominaEmpleado,
    guardarCotizacion,
    eliminarCotizacion,
    convertirCotizacionAFactura,
    guardarTercero,
    eliminarTercero,
    guardarProducto,
    eliminarProducto,
    guardarAccionista,
    eliminarAccionista,
    registrarMovimientoAccionario,
    registrarGastoCajaMenor,
    eliminarGastoCajaMenor,
    legalizarYReembolsarCajaMenor,
    actualizarFondoCajaMenor,
    sincronizarFondoCajaMenorConSaldoReal,
    devolverExcedenteCajaMenor,
    reubicarEfectivoEntreCajas,
    registrarAsiento,
    registrarMovimientoTesoreria,
    actualizarMovimientoTesoreria,
    eliminarMovimientoTesoreria,
    registrarVentaRapida,
    eliminarVentaRapida,
    consolidarVentasRapidasAFactura,
    conciliarPartidaExtracto,
    agregarPartidaExtracto,
    ejecutarCierreContableAnual,
    depreciarActivosFijosMensual,
    registrarMovimientoKardex,
    guardarUsuario,
    eliminarUsuario,
    guardarActivoFijo,
    eliminarActivoFijo,
    registrarAuditoria,
    actualizarEmpresa,
    actualizarDianConfig,
    restaurarDatos,
    reiniciarDatosPorDefecto,
    configurarSupabase,
    sincronizarConSupabase,
    seleccionarCloudProvider,
    configurarCloudNeon,
    iniciarSesionCloudNeon,
    cerrarSesionWebCloud,
    sincronizarConNeon,
    migrarANeon,
    actualizarTiempoInactividad,
    actualizarEstadoLicenciaCloud,
    limpiarDatosSimuladosParaProduccion,
    validarCredenciales,
    guardarEscenarioSimulador,
    eliminarEscenarioSimulador,
    guardarActaAsamblea,
    eliminarActaAsamblea,
    activarPerfilPublicoAlcaldia,
    guardarRubroCCPET,
    registrarModificacionPresupuestal,
    expedirCDP,
    expedirRP,
    registrarObligacionPresupuestal,
    emitirOrdenPagoPublica,
    actualizarCupoPAC,
    guardarContratoPublico,
    guardarPredioCatastral,
    registrarLiquidacionRenta,
    importarArchivoAsobancaria,
    guardarBienAlmacenPublico,
    depreciarBienesPublicosNICSP,
    registrarPQRSD,
    cambiarEstadoPQRSD,
  };
}
