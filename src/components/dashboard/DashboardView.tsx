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

import { generarPdfFactura } from '../../services/pdf/invoicePdf';
import { generarPdfBalanceYPyG } from '../../services/pdf/financialStatementsPdf';
import { generarPdfActaYDossierAsamblea } from '../../services/pdf/assemblyReportPdf';
import { generarPdfProyeccionUtilidades } from '../../services/pdf/profitDistributionPdf';
import { generarPdfReporteGastosAdministrativos, ItemGastoAdministrativo } from '../../services/pdf/adminExpensesReportPdf';
import { generarPdfReporteIngresosRapidos } from '../../services/pdf/quickIncomeReportPdf';
import { generarPdfLibroAccionistas } from '../../services/pdf/shareholderLedgerPdf';
import { generarPdfPlanInversionYAhorro } from '../../services/pdf/investmentPlanPdf';
import { generarPdfPlanillaCajaMenor } from '../../services/pdf/pettyCashPdf';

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

  const gastosAdmin = useMemo<ItemGastoAdministrativo[]>(() => {
    const movs = movimientosTesoreria
      .filter((m) => m.tipo === 'COMPROBANTE_EGRESO' && (m.cuentaContrapartida?.startsWith('51') || m.cuentaContrapartida?.startsWith('52')))
      .map((m) => ({
        comprobante: m.consecutivoTipo || `CE-${m.numero}`,
        fecha: m.fecha,
        origenCuenta: m.cuentaBancariaOCaja || '110505',
        origenLabel:
          m.cuentaBancariaOCaja === '110505'
            ? 'Caja General (110505)'
            : m.cuentaBancariaOCaja === '111005'
              ? 'Bancos (111005)'
              : 'Caja Menor (110510)',
        cuentaPuc: m.cuentaContrapartida || '519595',
        beneficiario: m.terceroNombre,
        tarjetaProfesional: m.tarjetaProfesional,
        concepto: m.concepto,
        valor: m.valor,
        valorRetefuente: m.valorRetefuente,
      }));
    const vales = gastosCajaMenor
      .filter((g) => g.cuentaGastoPuc?.startsWith('51') || g.cuentaGastoPuc?.startsWith('52'))
      .map((g) => ({
        comprobante: `VCM-${g.numeroVale}`,
        fecha: g.fecha,
        origenCuenta: '110510',
        origenLabel: 'Caja Menor (110510)',
        cuentaPuc: g.cuentaGastoPuc || '519530',
        beneficiario: g.proveedor,
        tarjetaProfesional: g.tarjetaProfesional,
        concepto: g.concepto,
        valor: g.valor,
      }));
    return [...movs, ...vales].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  }, [movimientosTesoreria, gastosCajaMenor]);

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
          contadorNombre: 'Contador Público NeuroLabs',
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
        const doc = await generarPdfPlanillaCajaMenor(empresa, fondoCajaMenor, gastosCajaMenor);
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
    <div className="space-y-5 animate-fade-in" style={{ containerType: 'inline-size' }}>
      {/* Cabecera Institucional + Accesos Rápidos Estilo Suite SaaS */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 border border-slate-200 shadow-2xs">
              <img
                src={LOGO_NEUROLABS_BASE64}
                alt="Logo Corporativo"
                className="w-9 h-9 object-contain"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge variant="default" className="gap-1.5 font-semibold text-[10px] tracking-wide">
                  <ShieldCheck className="w-3 h-3 text-[#0F5132]" />
                  <span>
                    {dianConfig.usarSimuladorDian
                      ? 'DIAN: Entorno de Pruebas'
                      : dianConfig.ambiente === '1'
                        ? 'DIAN: Producción Directa'
                        : 'DIAN: Habilitación Directa'}
                  </span>
                </Badge>
                <span className="text-[11px] text-slate-400 font-medium capitalize">
                  {new Date().toLocaleDateString('es-CO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                {empresa.razonSocial}
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                NIT <span className="font-mono text-slate-800 font-semibold">{empresa.nit}-{empresa.dv}</span> • {empresa.ciudad}, {empresa.departamento}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onIrAModulo && (
              <Button
                variant="outline"
                onClick={() => onIrAModulo('reportes')}
                className="gap-2 font-semibold border-slate-200 hover:bg-slate-50"
              >
                <PieChart className="w-3.5 h-3.5 text-[#0F5132]" />
                <span>Estados Financieros</span>
              </Button>
            )}
            {!esAlcaldia && (
              <Button
                onClick={onNuevaFactura}
                className="gap-2 font-bold shadow-2xs"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Emitir Factura Electrónica</span>
              </Button>
            )}
          </div>
        </div>

        {/* Barra de Accesos Rápidos "¿Qué deseas hacer hoy?" */}
        <div className="pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Accesos Rápidos de Operación
            </span>
            <span className="text-[10.5px] font-medium text-slate-400 hidden sm:inline">
              Flujo contable y tributario en un clic
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {accesosRapidos.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`group flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    item.primary
                      ? 'bg-[#0F5132] border-[#0F5132] text-white hover:bg-[#0B3D26] shadow-2xs'
                      : 'bg-slate-50/80 border-slate-200/80 hover:bg-white hover:border-[#0F5132]/40 hover:shadow-2xs text-slate-800'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition ${
                    item.primary
                      ? 'bg-white/15 text-white'
                      : 'bg-white border border-slate-200 text-[#0F5132] group-hover:bg-emerald-50'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold truncate ${item.primary ? 'text-white' : 'text-slate-900'}`}>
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
      </div>

      {/* Tarjetas de Pulso Financiero con Indicador Superior por Categoría */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/90 border-t-[3px] border-t-[#0F5132] rounded-xl p-4 sm:p-5 shadow-[var(--shadow-card)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
              Liquidez Real Disponible
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#0F5132] flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 tracking-tight mt-2">
            ${peritaje.indicadores.disponibleTesoreria.toLocaleString('es-CO')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 font-medium">
            Bancos ${peritaje.indicadores.bancos.toLocaleString('es-CO')} • Cajas ${(peritaje.indicadores.cajaGeneral + peritaje.indicadores.cajaMenor).toLocaleString('es-CO')}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 border-t-[3px] border-t-sky-600 rounded-xl p-4 sm:p-5 shadow-[var(--shadow-card)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
              Total Facturado
            </span>
            <div className="w-7 h-7 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 tracking-tight mt-2">
            ${totalFacturado.toLocaleString('es-CO')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3 h-3 text-sky-700" />
            <span>IVA generado: ${totalIvaRecaudado.toLocaleString('es-CO')}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 border-t-[3px] border-t-amber-500 rounded-xl p-4 sm:p-5 shadow-[var(--shadow-card)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
              Cartera vs Cuentas x Pagar
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 tracking-tight mt-2">
            ${carteraPendiente.toLocaleString('es-CO')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 font-medium">
            CxP proveedores: ${cuentasPorPagar.toLocaleString('es-CO')} ({terceros.filter((t) => t.esCliente).length} clientes)
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 border-t-[3px] border-t-teal-600 rounded-xl p-4 sm:p-5 shadow-[var(--shadow-card)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
              Integridad &amp; DIAN
            </span>
            <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <FileCheck2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 tracking-tight mt-2">
            {peritaje.puntajeIntegridadPct}% • {facturasAceptadas}/{facturas.length}
          </div>
          <div className="text-[11px] text-slate-600 mt-1.5 font-medium">
            {facturas.length > 0
              ? `${Math.round((facturasAceptadas / facturas.length) * 100)}% aceptadas ante DIAN`
              : 'Libros cuadrados y listos'}
          </div>
        </div>
      </div>

      {/* Centro de Informes de Alta Dirección — Todas las Dependencias */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Centro de Informes de Alta Dirección por Dependencia
            </h3>
            <p className="text-[11.5px] text-slate-500">
              Genera los reportes ejecutivos certificados en PDF de cada área operativa con cifras reales en tiempo real.
            </p>
          </div>
          <span className="text-[10.5px] font-bold text-[#0F5132] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full self-start sm:self-auto">
            8 Dependencias Activas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {informesDependencias.map((dep) => {
            const Icon = dep.icon;
            const cargando = descargandoKey === dep.key;
            return (
              <div
                key={dep.key}
                className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-[#0F5132]/40 transition flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F5132]">
                      {dep.dependencia}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="font-bold text-slate-900 text-xs">{dep.titulo}</div>
                  <div className="font-mono font-extrabold text-base text-slate-900 mt-1">{dep.metrica}</div>
                  <div className="text-[10.5px] text-slate-500 truncate mt-0.5">{dep.detalle}</div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/70">
                  <button
                    type="button"
                    disabled={cargando}
                    onClick={() => descargarInformeDependencia(dep.key)}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold text-[10.5px] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>{cargando ? 'Generando...' : 'Informe PDF'}</span>
                  </button>
                  {onIrAModulo && (
                    <button
                      type="button"
                      onClick={() => onIrAModulo(dep.tab)}
                      className="py-1.5 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-[10.5px] cursor-pointer transition"
                      title={`Ir a ${dep.dependencia}`}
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

      {/* Franja de Indicadores Operativos */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 grid grid-cols-1 sm:grid-cols-3 shadow-[var(--shadow-card)]">
        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Talento Humano</p>
            <p className="text-base font-bold font-mono text-slate-900 mt-0.5">{empleados.length} Colaboradores</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-50 text-[#0F5132] flex items-center justify-center border border-slate-200/80">
            <Users2 className="w-4 h-4" />
          </div>
        </div>

        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Gestión Comercial</p>
            <p className="text-base font-bold font-mono text-slate-900 mt-0.5">{cotizaciones.length} Cotizaciones</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-50 text-sky-700 flex items-center justify-center border border-slate-200/80">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
        </div>

        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Alertas de Inventario</p>
            <p className="text-base font-bold font-mono text-slate-900 mt-0.5">
              {inventarioBajoStock.length} {inventarioBajoStock.length === 1 ? 'Producto bajo mínimo' : 'Productos bajo mínimo'}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-50 text-amber-700 flex items-center justify-center border border-slate-200/80">
            <Package className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Tabla de Facturas Recientes */}
      <Card className="border-slate-200/90 rounded-2xl shadow-[var(--shadow-card)]">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100">
          <div>
            <CardTitle className="text-sm font-extrabold">Últimas Facturas Electrónicas Emitidas</CardTitle>
            <CardDescription>Documentos electrónicos emitidos y sincronizados contablemente ({totalCompras > 0 ? `Compras causadas: $${totalCompras.toLocaleString('es-CO')}` : 'Registro comercial al día'})</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onIrAFacturacion}
            className="text-xs font-semibold gap-1 text-[#0F5132] hover:bg-emerald-50"
          >
            <span>Ver directorio completo</span>
            <ArrowRight className="w-3.5 h-3.5" />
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
