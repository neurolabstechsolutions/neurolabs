import React, { useMemo, useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  FileCheck2,
  Package,
  FileText,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShoppingBag,
  Users2,
  FileSpreadsheet,
  ShieldCheck,
  Wallet,
  Presentation,
  PieChart,
  Users,
  Landmark,
  Briefcase,
  Plus,
  BookOpen
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { isWebCloudRuntime } from '../../services/cloud/runtimeEnv';
import { Factura } from '../../types';
import { TabActiva } from '../layout/Sidebar';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';
import { ACCIONISTAS_INICIALES, FONDO_CAJA_MENOR_INICIAL } from '../../db/initialData';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../ui/table';

import { calcularBalanceGeneral, calcularEstadoResultados } from '../../services/accounting/reports';
import { ejecutarPeritajeFinanciero } from '../../services/accounting/financialForensics';
import { simularInversionYAhorro } from '../../services/accounting/investmentSimulator';
import {
  calcularSaldoCuentaAsientos,
  consolidarGastosYComprasPagadas,
} from '../../services/accounting/treasuryBalances';

import { generarPdfFactura } from '../../services/pdf/invoicePdf';
import { generarPdfBalanceYPyG } from '../../services/pdf/financialStatementsPdf';
import { generarPdfActaYDossierAsamblea } from '../../services/pdf/assemblyReportPdf';
import { generarPdfProyeccionUtilidades } from '../../services/pdf/profitDistributionPdf';
import { generarPdfReporteGastosAdministrativos, ItemGastoAdministrativo } from '../../services/pdf/adminExpensesReportPdf';
import { generarPdfReporteIngresosRapidos } from '../../services/pdf/quickIncomeReportPdf';
import { generarPdfLibroAccionistas } from '../../services/pdf/shareholderLedgerPdf';
import { generarPdfPlanInversionYAhorro } from '../../services/pdf/investmentPlanPdf';
import { generarPdfPlanillaCajaMenor } from '../../services/pdf/pettyCashPdf';
import { generarPdfReporteClientes, generarPdfReporteProductos } from '../../services/pdf/catalogReportsPdf';

interface DashboardViewProps {
  onNuevaFactura: () => void;
  onVerFactura: (factura: Factura) => void;
  onIrAFacturacion: () => void;
  onIrAModulo?: (tab: TabActiva) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNuevaFactura,
  onVerFactura,
  onIrAFacturacion,
  onIrAModulo,
}) => {
  const { state } = useAppStore();
  const {
    facturas,
    compras,
    empleados,
    cotizaciones,
    terceros,
    productos,
    dianConfig,
    empresa,
    puc,
    asientos,
    movimientosTesoreria = [],
    gastosCajaMenor = [],
    ventasRapidas = [],
    escenariosSimulador = [],
    fondoCajaMenor: fondoCajaMenorRaw,
  } = state;

  const fondoCajaMenor = fondoCajaMenorRaw || FONDO_CAJA_MENOR_INICIAL;
  const esWebCloud = isWebCloudRuntime();

  const accionistas = state.accionistas && state.accionistas.length > 0 ? state.accionistas : ACCIONISTAS_INICIALES;
  const [descargandoKey, setDescargandoKey] = useState<string | null>(null);

  const totalFacturado = facturas.reduce((acc, f) => acc + f.totalPagar, 0);
  const totalIvaRecaudado = facturas.reduce((acc, f) => acc + f.totalIva, 0);
  const facturasAceptadas = facturas.filter((f) => f.estadoDian === 'ACEPTADA').length;
  const carteraPendiente = facturas.reduce((acc, f) => acc + f.saldoPendiente, 0);
  const totalCompras = compras.reduce((acc, c) => acc + c.totalPagar, 0);
  const cuentasPorPagar = compras.reduce((acc, c) => acc + c.saldoPendiente, 0);
  const inventarioBajoStock = productos.filter((p) => !p.esServicio && p.stockActual <= p.stockMinimo);

  const balGeneral = useMemo(() => calcularBalanceGeneral(puc, asientos), [puc, asientos]);
  const pyg = useMemo(() => calcularEstadoResultados(puc, asientos), [puc, asientos]);
  const peritaje = useMemo(() => ejecutarPeritajeFinanciero(state, 60, 0, 0), [state]);

  const gastosAdmin = useMemo<ItemGastoAdministrativo[]>(
    () =>
      consolidarGastosYComprasPagadas({
        movimientosTesoreria,
        gastosCajaMenor,
        compras,
      }),
    [movimientosTesoreria, gastosCajaMenor, compras]
  );

  const totalGastosAdmin = gastosAdmin.reduce((s, g) => s + g.valor, 0);
  const totalIngresosRapidos = ventasRapidas.reduce((s, v) => s + v.total, 0);

  const descargarPdfFactura = async (factura: Factura) => {
    try {
      const doc = await generarPdfFactura(empresa, dianConfig, factura);
      doc.save(`Factura_${factura.numeroCompleto}.pdf`);
    } catch (e) {
      console.error('Error al generar PDF:', e);
      alert('No se pudo generar el PDF de la factura.');
    }
  };

  const descargarInformeDependencia = async (key: string) => {
    setDescargandoKey(key);
    try {
      const fechaHoy = new Date().toISOString().slice(0, 10);
      if (key === 'contabilidad') {
        const doc = await generarPdfBalanceYPyG(empresa, balGeneral, pyg);
        doc.save(`Informe_Contable_Balance_PyG_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'asamblea') {
        const doc = await generarPdfActaYDossierAsamblea(empresa, accionistas, peritaje, balGeneral, pyg, {
          numeroActa: `ASAM-${new Date().getFullYear()}-01`,
          tipoReunion: 'ORDINARIA',
          fecha: fechaHoy,
          hora: '09:00 AM',
          ciudad: `${empresa.ciudad}, ${empresa.departamento}`,
          presidenteNombre: accionistas[0]?.nombreCompleto || 'Representación Legal',
          secretarioNombre: accionistas[1]?.nombreCompleto || 'Secretaría de Asamblea',
          contadorNombre: `Contador Público (${empresa.sigla || empresa.razonSocial})`,
          tarjetaProfesionalContador: '',
          accionistasPresentesIds: accionistas.map((a) => a.id),
        });
        doc.save(`Informe_Asamblea_Auditoria_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'finanzas') {
        const doc = await generarPdfProyeccionUtilidades(empresa, peritaje.proyeccion6040, `Corte ${fechaHoy}`);
        doc.save(`Informe_Financiero_Reparto_6040_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'gastos') {
        const doc = await generarPdfReporteGastosAdministrativos(
          empresa,
          gastosAdmin,
          peritaje.indicadores.cajaGeneral
        );
        doc.save(`Informe_Tesoreria_Gastos_Adm_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'ingresos') {
        const doc = await generarPdfReporteIngresosRapidos(empresa, ventasRapidas);
        doc.save(`Informe_Ingresos_Internos_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'accionistas') {
        const doc = await generarPdfLibroAccionistas(empresa, accionistas);
        doc.save(`Libro_Oficial_Accionistas_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'caja_menor') {
        const saldoContable110510 = calcularSaldoCuentaAsientos(asientos, '110510');
        const doc = await generarPdfPlanillaCajaMenor(
          empresa,
          fondoCajaMenor,
          gastosCajaMenor,
          undefined,
          saldoContable110510
        );
        doc.save(`Informe_Arqueo_Caja_Menor_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'proyecciones') {
        const esc = escenariosSimulador[0] || {
          id: 'base-exec',
          nombre: 'Plan Estratégico General',
          fechaCreacion: fechaHoy,
          frecuencia: 'MENSUAL' as const,
          numeroPeriodos: 6,
          gastoOperativoPeriodo: 0,
          porcentajeAhorro: 25,
          aplicarRegla6040: true,
          estrategiaCrecimiento: 'REINVERSION_INCREMENTO' as const,
          porcentajeIncrementoPeriodo: 10,
          porcentajeReinversionUtilidad: 35,
          modoGastosOperativos: 'AUTOMATICO' as const,
          porcentajeGastoVariableVenta: 4,
          usarGastosRealesContabilidad: true,
          porcentajeProrrateoGastoFijo: 20,
          items: [
            {
              id: 'it-exec-1',
              nombre: 'Lote Operativo Papelería / Servicios',
              tipoItem: 'REVENTA' as const,
              cantidadCompra: 30,
              costoUnitarioCompra: 25000,
              gastosAdicionalesCompra: 30000,
              precioVentaUnidad: 42000,
              unidadesPorPeriodo: 10,
            },
          ],
        };
        const sim = simularInversionYAhorro(esc, peritaje.indicadores.disponibleTesoreria);
        const doc = await generarPdfPlanInversionYAhorro(
          empresa,
          esc,
          sim,
          peritaje.indicadores.disponibleTesoreria
        );
        doc.save(`Informe_Ejecutivo_Proyecciones_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'clientes') {
        const doc = await generarPdfReporteClientes(empresa, terceros, facturas);
        doc.save(`Reporte_Clientes_Cartera_${empresa.sigla}_${fechaHoy}.pdf`);
      } else if (key === 'productos') {
        const doc = await generarPdfReporteProductos(empresa, productos);
        doc.save(`Reporte_Productos_Servicios_${empresa.sigla}_${fechaHoy}.pdf`);
      }
    } catch (e) {
      console.error('Error generando informe de dependencia:', e);
      alert('No se pudo generar el informe PDF.');
    } finally {
      setDescargandoKey(null);
    }
  };

  const informesDependencias: Array<{
    key: string;
    dependencia: string;
    titulo: string;
    metrica: string;
    detalle: string;
    tab: TabActiva;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'contabilidad',
      dependencia: 'Contabilidad NIIF',
      titulo: 'Balance General & PyG',
      metrica: `$${balGeneral.totalActivos.toLocaleString('es-CO')}`,
      detalle: `Utilidad neta: $${pyg.utilidadNeta.toLocaleString('es-CO')}`,
      tab: 'reportes',
      icon: Landmark,
    },
    {
      key: 'asamblea',
      dependencia: 'Junta de Socios',
      titulo: 'Acta y Auditoría Integral',
      metrica: `${peritaje.puntajeIntegridadPct}% integridad`,
      detalle: peritaje.dictamenGeneral,
      tab: 'asamblea',
      icon: Presentation,
    },
    {
      key: 'finanzas',
      dependencia: 'Dirección Financiera',
      titulo: 'Reparto 60% / 40%',
      metrica: `$${peritaje.proyeccion6040.utilidadNetaDistribuible.toLocaleString('es-CO')}`,
      detalle: `Socios 40%: $${peritaje.proyeccion6040.utilidadRepartirSocios40.toLocaleString('es-CO')}`,
      tab: 'reportes',
      icon: PieChart,
    },
    {
      key: 'proyecciones',
      dependencia: 'Planeación e Inversión',
      titulo: 'Proyecciones & Ahorro',
      metrica: `${escenariosSimulador.length || 1} plan(es)`,
      detalle: 'Stock vivo, retorno y ahorro',
      tab: 'simulador',
      icon: TrendingUp,
    },
    {
      key: 'gastos',
      dependencia: 'Tesorería y Egresos',
      titulo: 'Gastos Administrativos',
      metrica: `$${totalGastosAdmin.toLocaleString('es-CO')}`,
      detalle: `${gastosAdmin.length} egresos clase 51`,
      tab: 'tesoreria',
      icon: Briefcase,
    },
    {
      key: 'ingresos',
      dependencia: 'Ingresos Internos',
      titulo: 'Participaciones y Caja',
      metrica: `$${totalIngresosRapidos.toLocaleString('es-CO')}`,
      detalle: `${ventasRapidas.length} ingresos registrados`,
      tab: 'tesoreria',
      icon: Wallet,
    },
    {
      key: 'caja_menor',
      dependencia: 'Caja Menor',
      titulo: 'Arqueo y Legalización',
      metrica: `$${peritaje.indicadores.cajaMenor.toLocaleString('es-CO')}`,
      detalle: `Fondo: $${fondoCajaMenor.montoFijo.toLocaleString('es-CO')}`,
      tab: 'tesoreria',
      icon: FileSpreadsheet,
    },
    {
      key: 'accionistas',
      dependencia: 'Secretaría General',
      titulo: 'Libro de Accionistas',
      metrica: `${accionistas.length} socios`,
      detalle: `${accionistas.reduce((s, a) => s + a.acciones, 0).toLocaleString('es-CO')} acciones`,
      tab: 'reportes',
      icon: Users,
    },
    {
      key: 'clientes',
      dependencia: 'Comercial y Cartera',
      titulo: 'Clientes y Facturación',
      metrica: `${terceros.filter((t) => t.esCliente).length} clientes`,
      detalle: `Cartera: $${carteraPendiente.toLocaleString('es-CO')}`,
      tab: 'terceros',
      icon: Users2,
    },
    {
      key: 'productos',
      dependencia: 'Catálogo e Inventario',
      titulo: 'Productos y Servicios',
      metrica: `${productos.length} ítems`,
      detalle: `${productos.filter((p) => p.esServicio).length} servicios · ${productos.filter((p) => !p.esServicio).length} físicos`,
      tab: 'inventario',
      icon: Package,
    },
  ];

  const esAlcaldia = empresa?.perfilNormativo === 'PUBLICO_ALCALDIA';

  const accesosRapidos = esAlcaldia
    ? [
        { label: 'Presupuesto CCPET', sub: 'CDP, RP y Órdenes', icon: Landmark, onClick: () => onIrAModulo?.('pub_presupuesto'), primary: true },
        { label: 'Predial & Rentas', sub: 'Catastro e ICA', icon: FileSpreadsheet, onClick: () => onIrAModulo?.('pub_tributario') },
        { label: 'SECOP II & Control', sub: 'CHIP / FUT / SIA', icon: ShieldCheck, onClick: () => onIrAModulo?.('pub_control') },
        { label: 'Tesorería PAC', sub: 'Cuentas y bancos', icon: Wallet, onClick: () => onIrAModulo?.('tesoreria') },
        { label: 'Estados NICSP', sub: 'Balance y libros', icon: PieChart, onClick: () => onIrAModulo?.('reportes') },
        { label: 'Terceros', sub: 'Contratistas', icon: Users, onClick: () => onIrAModulo?.('terceros') },
      ]
    : [
        { label: 'Emitir Factura', sub: 'Electrónica DIAN', icon: Plus, onClick: onNuevaFactura, primary: true },
        { label: 'Registrar Compra', sub: 'Proveedores y gastos', icon: ShoppingBag, onClick: () => onIrAModulo?.('compras') },
        { label: 'Tesorería y Caja', sub: 'Bancos y egresos', icon: Wallet, onClick: () => onIrAModulo?.('tesoreria') },
        { label: 'Nuevo Tercero', sub: 'Clientes / Proveedores', icon: Users, onClick: () => onIrAModulo?.('terceros') },
        { label: 'Estados NIIF', sub: 'Balance y PyG', icon: PieChart, onClick: () => onIrAModulo?.('reportes') },
        { label: 'Asientos Diario', sub: 'Libro contable', icon: BookOpen, onClick: () => onIrAModulo?.('asientos') },
      ];

  return (
    <div className="space-y-4 animate-fade-in" style={{ containerType: 'inline-size' }}>
      {/* Cabecera Institucional: Versión Web SaaS Stripe/Mercury vs Escritorio Ejecutivo */}
      {esWebCloud ? (
        <div className="rounded-[14px] overflow-hidden border border-[#E3E8EE] bg-white shadow-[rgba(0,55,112,0.08)_0_8px_24px,rgba(0,55,112,0.04)_0_2px_6px]">
          <div className="stripe-mesh-backdrop px-5 py-5 sm:px-6 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-[10px] bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                <img
                  src={empresa.logoUrl || LOGO_NEUROLABS_BASE64}
                  alt={`Logo ${empresa.razonSocial || 'Corporativo'}`}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-white/15 text-[#E0E7FF] border border-white/20">
                    {dianConfig.usarSimuladorDian
                      ? 'DIAN: Entorno Pruebas'
                      : dianConfig.ambiente === '1'
                        ? 'DIAN: Producción'
                        : 'DIAN: Habilitación'}
                  </span>
                  <span className="text-[11px] font-mono text-slate-300 capitalize">
                    {new Date().toLocaleDateString('es-CO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-light tracking-[-0.025em] text-white truncate">
                  {empresa.razonSocial}
                </h2>
                <p className="text-[11px] text-slate-300 font-mono">
                  NIT {empresa.nit}-{empresa.dv} · {empresa.ciudad || 'Colombia'} · Consola Cloud Multi-Empresa
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onIrAModulo && (
                <button
                  type="button"
                  onClick={() => onIrAModulo('reportes')}
                  className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
                >
                  <PieChart className="w-3.5 h-3.5 text-[#C7D2FE]" aria-hidden="true" />
                  <span>Estados NIIF</span>
                </button>
              )}
              {!esAlcaldia && (
                <button
                  type="button"
                  onClick={onNuevaFactura}
                  className="px-4 py-2 rounded-full bg-[#533AFD] hover:bg-[#4434D4] text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-[0_8px_20px_-6px_rgba(83,58,253,0.65)] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Emitir Factura Electrónica</span>
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-[#E3E8EE] bg-[#E3E8EE] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px">
            {accesosRapidos.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`group flex items-center gap-2.5 px-3.5 py-3 text-left transition-colors cursor-pointer ${
                    item.primary
                      ? 'bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#0D253D]'
                      : 'bg-white hover:bg-[#F6F9FC] text-[#273951]'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 border ${
                      item.primary
                        ? 'bg-[#533AFD] text-white border-[#533AFD]'
                        : 'bg-[#F6F9FC] border-[#E3E8EE] text-[#533AFD]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold text-[#0D253D] truncate">{item.label}</div>
                    <div className="text-[10px] text-[#64748D] truncate">{item.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] overflow-hidden">
        <div className="px-4 py-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-[4px] bg-white p-1 flex items-center justify-center shrink-0 border border-[#E6E3DC]">
              <img
                src={empresa.logoUrl || LOGO_NEUROLABS_BASE64}
                alt={`Logo ${empresa.razonSocial || 'Corporativo'}`}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <Badge variant="default" className="gap-1.5 font-mono text-[10px]">
                  <ShieldCheck className="w-3 h-3 text-[#0F5132]" aria-hidden="true" />
                  <span>
                    {dianConfig.usarSimuladorDian
                      ? 'DIAN: Entorno de Pruebas'
                      : dianConfig.ambiente === '1'
                        ? 'DIAN: Producción Directa'
                        : 'DIAN: Habilitación Directa'}
                  </span>
                </Badge>
                <span className="text-[10.5px] font-mono text-slate-500 capitalize">
                  {new Date().toLocaleDateString('es-CO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                {empresa.razonSocial}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                NIT <span className="font-mono text-slate-800 font-semibold">{empresa.nit}-{empresa.dv}</span> · {empresa.ciudad}, {empresa.departamento}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onIrAModulo && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onIrAModulo('reportes')}
                className="gap-1.5 font-semibold"
              >
                <PieChart className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                <span>Estados Financieros</span>
              </Button>
            )}
            {!esAlcaldia && (
              <Button
                size="sm"
                onClick={onNuevaFactura}
                className="gap-1.5 font-bold"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Emitir Factura Electrónica</span>
              </Button>
            )}
          </div>
        </div>

        {/* Matriz Hairline 1px de Accesos Rápidos */}
        <div className="border-t border-[#E6E3DC] bg-[#E6E3DC] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px">
          {accesosRapidos.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`group flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors cursor-pointer ${
 item.primary
 ? 'bg-[#0F5132] text-white hover:bg-[#0B3D26]'
 : 'bg-[#FAF9F6] hover:bg-white text-slate-800'
 }`}
              >
                <div className={`w-7 h-7 rounded-[4px] flex items-center justify-center shrink-0 border ${
 item.primary
 ? 'bg-white/10 text-white border-white/20'
 : 'bg-white border-[#E6E3DC] text-[#0F5132]'
 }`}>
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className={`text-[11.5px] font-bold truncate ${item.primary ? 'text-white' : 'text-slate-900'}`}>
                    {item.label}
                  </div>
                  <div className={`text-[10px] truncate ${item.primary ? 'text-emerald-100' : 'text-slate-500'}`}>
                    {item.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Matriz Continua de Pulso Financiero (1px hairline grid sin tarjetas) */}
      <div className="border border-[#E6E3DC] rounded-[5px] overflow-hidden bg-[#E6E3DC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
        <div className="bg-white p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              Liquidez Real Disponible
            </span>
            <Wallet className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 tracking-tight mt-2">
            ${peritaje.indicadores.disponibleTesoreria.toLocaleString('es-CO')}
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1.5">
            Bancos ${peritaje.indicadores.bancos.toLocaleString('es-CO')} · Cajas ${(peritaje.indicadores.cajaGeneral + peritaje.indicadores.cajaMenor).toLocaleString('es-CO')}
          </div>
        </div>

        <div className="bg-white p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              Total Facturado
            </span>
            <DollarSign className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 tracking-tight mt-2">
            ${totalFacturado.toLocaleString('es-CO')}
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1.5 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-[#0F5132]" aria-hidden="true" />
            <span>IVA generado: ${totalIvaRecaudado.toLocaleString('es-CO')}</span>
          </div>
        </div>

        <div className="bg-white p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              Cartera vs Cuentas x Pagar
            </span>
            <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 tracking-tight mt-2">
            ${carteraPendiente.toLocaleString('es-CO')}
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1.5">
            CxP: ${cuentasPorPagar.toLocaleString('es-CO')} · {terceros.filter((t) => t.esCliente).length} clientes
          </div>
        </div>

        <div className="bg-white p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              Integridad &amp; DIAN
            </span>
            <FileCheck2 className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 tracking-tight mt-2">
            {peritaje.puntajeIntegridadPct}% · {facturasAceptadas}/{facturas.length}
          </div>
          <div className="text-[11px] text-slate-600 mt-1.5 font-medium">
            {facturas.length > 0
              ? `${Math.round((facturasAceptadas / facturas.length) * 100)}% aceptadas ante DIAN`
              : 'Libros cuadrados y listos'}
          </div>
        </div>
      </div>

      {/* Centro de Informes de Alta Dirección — Matriz Continua 4x2 */}
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] overflow-hidden">
        <div className="px-4 py-3 bg-[#FAF9F6] border-b border-[#E6E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
              Centro de Informes Ejecutivos por Dependencia
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Reportes PDF certificados de cada área operativa con cifras contables en tiempo real.
            </p>
          </div>
          <span className="text-[10px] font-mono font-bold text-[#0F5132] bg-white border border-[#E6E3DC] px-2 py-0.5 rounded-[4px] self-start sm:self-auto">
            8 DEPENDENCIAS ACTIVAS
          </span>
        </div>

        <div className="bg-[#E6E3DC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
          {informesDependencias.map((dep) => {
            const Icon = dep.icon;
            const cargando = descargandoKey === dep.key;
            return (
              <div
                key={dep.key}
                className="p-3.5 bg-white hover:bg-[#FAF9F6] transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-[#0F5132]">
                      {dep.dependencia}
                    </span>
                    <Icon className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  </div>
                  <div className="font-bold text-slate-900 text-xs">{dep.titulo}</div>
                  <div className="font-mono font-bold text-base text-slate-900 mt-1">{dep.metrica}</div>
                  <div className="text-[10.5px] text-slate-500 truncate mt-0.5">{dep.detalle}</div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-[#EFECE6]">
                  <button
                    type="button"
                    disabled={cargando}
                    onClick={() => descargarInformeDependencia(dep.key)}
                    className="flex-1 py-1.5 px-2.5 rounded-[4px] bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold text-[10.5px] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <Download className="w-3 h-3" aria-hidden="true" />
                    <span>{cargando ? 'Generando...' : 'Informe PDF'}</span>
                  </button>
                  {onIrAModulo && (
                    <button
                      type="button"
                      onClick={() => onIrAModulo(dep.tab)}
                      className="py-1.5 px-2.5 rounded-[4px] bg-white hover:bg-[#FAF9F6] text-slate-700 border border-[#D3CEC3] font-semibold text-[10.5px] cursor-pointer transition-colors"
                    >
                      Abrir
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Franja de Indicadores Operativos (Matriz 3 columnas) */}
      <div className="border border-[#E6E3DC] rounded-[5px] overflow-hidden bg-[#E6E3DC] grid grid-cols-1 sm:grid-cols-3 gap-px">
        <div className="bg-white px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Talento Humano</p>
            <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">{empleados.length} Colaboradores</p>
          </div>
          <Users2 className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
        </div>

        <div className="bg-white px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Gestión Comercial</p>
            <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">{cotizaciones.length} Cotizaciones</p>
          </div>
          <FileSpreadsheet className="w-4 h-4 text-slate-500" aria-hidden="true" />
        </div>

        <div className="bg-white px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Alertas de Inventario</p>
            <p className="text-sm font-bold font-mono text-slate-900 mt-0.5">
              {inventarioBajoStock.length} {inventarioBajoStock.length === 1 ? 'Producto bajo mínimo' : 'Productos bajo mínimo'}
            </p>
          </div>
          <Package className="w-4 h-4 text-amber-700" aria-hidden="true" />
        </div>
      </div>

      {/* Tabla de Facturas Recientes */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-3 px-4 bg-[#FAF9F6] border-b border-[#E6E3DC]">
          <div>
            <CardTitle className="text-xs font-extrabold uppercase tracking-wide">Últimas Facturas Electrónicas Emitidas</CardTitle>
            <CardDescription className="text-[11px] mt-0.5">Documentos sincronizados contablemente ({totalCompras > 0 ? `Compras causadas: $${totalCompras.toLocaleString('es-CO')}` : 'Registro comercial al día'})</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onIrAFacturacion}
            className="text-xs font-semibold gap-1 text-[#0F5132]"
          >
            <span>Ver directorio</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {facturas.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <FileText className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              <h4 className="text-xs font-bold text-slate-700">Aún no hay facturas emitidas</h4>
              <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                Emite tu primera factura electrónica para comenzar el registro comercial y tributario.
              </p>
              <Button
                size="sm"
                onClick={onNuevaFactura}
                className="mt-3.5 font-semibold"
              >
                Crear Factura Inicial
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-center">Estado DIAN</TableHead>
                  <TableHead>CUFE</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {facturas.slice(0, 5).map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-mono font-bold text-slate-900">
                      {f.numeroCompleto}
                    </TableCell>
                    <TableCell className="text-slate-600 font-mono">
                      {f.fecha}
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900 max-w-[200px] truncate">
                      {f.cliente.razonSocial}
                      <span className="block text-[10px] text-slate-400 font-mono">
                        NIT: {f.cliente.numeroDocumento}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-slate-900">
                      ${f.totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-center">
                      {f.estadoDian === 'ACEPTADA' ? (
                        <Badge variant="default" className="gap-1 font-bold bg-emerald-800 text-white">
                          <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                          Aceptada
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          {f.estadoDian}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-[10px] text-slate-500 max-w-[140px] truncate" title={f.cufe}>
                      {f.cufe ? `${f.cufe.slice(0, 10)}...${f.cufe.slice(-6)}` : 'Pendiente'}
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onVerFactura(f)}
                        title="Ver detalle y XML"
                        className="text-slate-600 hover:text-slate-900"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => descargarPdfFactura(f)}
                        title="Descargar PDF oficial"
                        className="text-slate-600 hover:text-slate-900"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
