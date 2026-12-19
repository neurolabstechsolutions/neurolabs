import { CuentaPuc } from '../types';
import {
  PublicSectorState,
  RubroCCPET,
  CuentaBancariaPublica,
  RegistroPAC,
  FuenteFinanciacionPublica,
} from '../types/publicSector';

/**
 * Cuentas base del Catálogo General de Cuentas (CGN Resolución 533 / NICSP)
 * para contabilidad pública territorial en Colombia.
 */
export const CUENTAS_CGN_RES_533: CuentaPuc[] = [
  { codigo: '11100501', nombre: 'Bancos Recursos Propios (ICLD) - NICSP', nivel: 4, naturaleza: 'D', tipo: 'ACTIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '11100502', nombre: 'Bancos Sistema General Participaciones (SGP) - NICSP', nivel: 4, naturaleza: 'D', tipo: 'ACTIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '11100503', nombre: 'Bancos Regalías (SGR) - NICSP', nivel: 4, naturaleza: 'D', tipo: 'ACTIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '130507', nombre: 'Impuesto Predial Unificado por Cobrar (CGN)', nivel: 4, naturaleza: 'D', tipo: 'ACTIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '130508', nombre: 'Industria y Comercio por Cobrar (CGN)', nivel: 4, naturaleza: 'D', tipo: 'ACTIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '130590', nombre: 'Otras Rentas y Multas por Cobrar (CGN)', nivel: 4, naturaleza: 'D', tipo: 'ACTIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '1605', nombre: 'Propiedad, Planta y Equipo Pública (NICSP)', nivel: 3, naturaleza: 'D', tipo: 'ACTIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '1685', nombre: 'Depreciación Acumulada PPE Pública (NICSP)', nivel: 3, naturaleza: 'C', tipo: 'ACTIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '240101', nombre: 'Bienes y Servicios por Pagar / Obligaciones Presupuestales (CGN)', nivel: 4, naturaleza: 'C', tipo: 'PASIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '243605', nombre: 'Retención en la Fuente por Pagar DIAN (CGN)', nivel: 4, naturaleza: 'C', tipo: 'PASIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '243615', nombre: 'Estampillas y Retenciones Municipales por Pagar (CGN)', nivel: 4, naturaleza: 'C', tipo: 'PASIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '2511', nombre: 'Beneficios a Empleados Públicos / Nómina por Pagar (NICSP)', nivel: 3, naturaleza: 'C', tipo: 'PASIVO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '3105', nombre: 'Hacienda Pública / Capital Fiscal Entidad Territorial (CGN)', nivel: 3, naturaleza: 'C', tipo: 'PATRIMONIO', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '410501', nombre: 'Ingresos Fiscales - Impuesto Predial Unificado (CGN)', nivel: 4, naturaleza: 'C', tipo: 'INGRESOS', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '410502', nombre: 'Ingresos Fiscales - Industria y Comercio y Avisos (CGN)', nivel: 4, naturaleza: 'C', tipo: 'INGRESOS', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '410590', nombre: 'Ingresos Fiscales - Estampillas, Sobretasas y Multas (CGN)', nivel: 4, naturaleza: 'C', tipo: 'INGRESOS', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '4428', nombre: 'Transferencias SGP y Regalías Recibidas (CGN)', nivel: 3, naturaleza: 'C', tipo: 'INGRESOS', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '5101', nombre: 'Sueldos, Salarios y Prestaciones Planta Pública (CGN)', nivel: 3, naturaleza: 'D', tipo: 'GASTOS', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '5111', nombre: 'Gastos Generales y Contratación de Funcionamiento (CGN)', nivel: 3, naturaleza: 'D', tipo: 'GASTOS', permiteMovimiento: true, saldoActual: 0 },
  { codigo: '5201', nombre: 'Gastos de Inversión Social e Infraestructura (CGN)', nivel: 3, naturaleza: 'D', tipo: 'GASTOS', permiteMovimiento: true, saldoActual: 0 },
];

export function crearCatalogoCCPETInicial(vigencia: number): RubroCCPET[] {
  const mk = (
    id: string,
    codigoCCPET: string,
    nombre: string,
    tipo: 'INGRESO' | 'GASTO',
    categoria: 'INGRESO' | 'FUNCIONAMIENTO' | 'INVERSION' | 'DEUDA',
    fuente: FuenteFinanciacionPublica,
    inicial: number,
    cuentaContableCGN: string
  ): RubroCCPET => ({
    id,
    codigoCCPET,
    nombre,
    tipo,
    categoria,
    fuente,
    vigencia,
    apropiacionInicial: inicial,
    adiciones: 0,
    reducciones: 0,
    trasladosCredito: 0,
    trasladosContracredito: 0,
    apropiacionDefinitiva: inicial,
    valorCDP: 0,
    valorRP: 0,
    valorObligado: 0,
    valorPagado: 0,
    cuentaContableCGN,
  });

  return [
    // INGRESOS CCPET
    mk('ccpet-ing-1', '1.1.01.01.014', 'Impuesto Predial Unificado', 'INGRESO', 'INGRESO', 'PROPIOS', 450_000_000, '410501'),
    mk('ccpet-ing-2', '1.1.01.02.200', 'Impuesto de Industria y Comercio (ICA) y Avisos', 'INGRESO', 'INGRESO', 'PROPIOS', 380_000_000, '410502'),
    mk('ccpet-ing-3', '1.1.01.02.109', 'Sobretasa a la Gasolina y Estampillas Municipales', 'INGRESO', 'INGRESO', 'PROPIOS', 190_000_000, '410590'),
    mk('ccpet-ing-4', '1.1.02.06.001', 'Multas, Comparendos, Alumbrado y Delineación Urbana', 'INGRESO', 'INGRESO', 'PROPIOS', 120_000_000, '410590'),
    mk('ccpet-ing-5', '1.1.02.06.009', 'Transferencias SGP - Propósito General, Educación y Salud', 'INGRESO', 'INGRESO', 'SGP', 2_400_000_000, '4428'),
    mk('ccpet-ing-6', '1.2.06.01.001', 'Asignaciones Sistema General de Regalías (SGR)', 'INGRESO', 'INGRESO', 'REGALIAS', 950_000_000, '4428'),

    // GASTOS CCPET
    mk('ccpet-gas-1', '2.1.1.01.01.001', 'Servicios Personales Planta (Salarios y Prestaciones)', 'GASTO', 'FUNCIONAMIENTO', 'PROPIOS', 520_000_000, '5101'),
    mk('ccpet-gas-2', '2.1.2.02.02.008', 'Gastos Generales y Prestación de Servicios (Funcionamiento)', 'GASTO', 'FUNCIONAMIENTO', 'PROPIOS', 420_000_000, '5111'),
    mk('ccpet-gas-3', '2.3.1.01.01.001', 'Inversión Infraestructura Vial y Espacio Público', 'GASTO', 'INVERSION', 'REGALIAS', 950_000_000, '5201'),
    mk('ccpet-gas-4', '2.3.2.02.02.009', 'Inversión Programas SGP Educación, Salud y Agua Potable', 'GASTO', 'INVERSION', 'SGP', 2_400_000_000, '5201'),
    mk('ccpet-gas-5', '2.3.4.01.01.001', 'Dotación Bienes Devolutivos, Equipos TIC y Almacén Municipal', 'GASTO', 'INVERSION', 'PROPIOS', 200_000_000, '1605'),
  ];
}

export function crearCuentasBancariasPublicasIniciales(): CuentaBancariaPublica[] {
  return [
    { id: 'cta-pub-prop', banco: 'Banco Agrario de Colombia', numeroCuenta: '3001-0001-8812', tipoCuenta: 'CORRIENTE', fuente: 'PROPIOS', cuentaPucCGN: '11100501', saldoDisponible: 450_000_000 },
    { id: 'cta-pub-sgp', banco: 'Banco de Bogotá (Cuenta Maestra SGP)', numeroCuenta: '4412-9012-0010', tipoCuenta: 'AHORROS', fuente: 'SGP', cuentaPucCGN: '11100502', saldoDisponible: 1_200_000_000 },
    { id: 'cta-pub-sgr', banco: 'Bancolombia (Cuenta Única Regalías SGR)', numeroCuenta: '8820-7710-3301', tipoCuenta: 'AHORROS', fuente: 'REGALIAS', cuentaPucCGN: '11100503', saldoDisponible: 650_000_000 },
  ];
}

export function crearPACInicial(vigencia: number): RegistroPAC[] {
  const fuentes: Array<{ f: FuenteFinanciacionPublica; anual: number }> = [
    { f: 'PROPIOS', anual: 1_140_000_000 },
    { f: 'SGP', anual: 2_400_000_000 },
    { f: 'REGALIAS', anual: 950_000_000 },
  ];
  const rows: RegistroPAC[] = [];
  for (const { f, anual } of fuentes) {
    const mensual = Math.round(anual / 12);
    for (let mes = 1; mes <= 12; mes++) {
      rows.push({
        id: `pac-${vigencia}-${f}-${mes}`,
        vigencia,
        mes,
        fuente: f,
        cupoProgramado: mensual,
        valorEjecutado: 0,
      });
    }
  }
  return rows;
}

export function crearEstadoPublicoInicial(vigencia: number = new Date().getFullYear()): PublicSectorState {
  return {
    vigenciaActual: vigencia,
    codigoEntidadCHIP: '214774500',
    categoriaMunicipio: '6',
    cuentasBancarias: crearCuentasBancariasPublicasIniciales(),
    rubros: crearCatalogoCCPETInicial(vigencia),
    modificaciones: [],
    cdps: [],
    rps: [],
    obligaciones: [],
    ordenesPago: [],
    pac: crearPACInicial(vigencia),
    contratos: [],
    predios: [],
    liquidacionesTributarias: [],
    pqrsd: [],
    bienesAlmacen: [],
  };
}
