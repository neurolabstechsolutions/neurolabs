import type { PerfilNormativo, PublicSectorState } from './publicSector';
export * from './publicSector';

export type TipoDocumentoIdentidad = '13' | '31' | '21' | '22' | '41' | '42' | '11'; 
// 13: Cédula de ciudadanía, 31: NIT, 21: Tarjeta de extranjería, 22: Cédula de extranjería, 41: Pasaporte, 42: Documento de identificación extranjero, 11: Registro civil

export interface Empresa {
  razonSocial: string;
  sigla: string;
  nit: string;
  dv: string;
  tipoDocumento: TipoDocumentoIdentidad;
  tipoPersona: '1' | '2'; // 1: Jurídica, 2: Natural
  regimen: string; // 48: Responsable de IVA, 49: No responsable de IVA
  responsabilidadFiscal: string; // O-13, O-15, O-23, O-47, R-99-PN
  actividadEconomicaCIIU: string;
  direccion: string;
  ciudad: string;
  codigoDaneMunicipio: string; // Ej: 47745 (Sitionuevo)
  departamento: string;
  codigoDaneDepartamento: string; // Ej: 47 (Magdalena)
  pais: string; // CO
  codigoPais: string; // 169
  telefono: string;
  email: string;
  emailFacturacion: string;
  logoUrl?: string;
  perfilNormativo?: PerfilNormativo;
}

export interface DianConfig {
  ambiente: '1' | '2'; // 1: Producción, 2: Habilitación / Pruebas
  softwareId: string;
  softwarePin: string;
  testSetId: string; // ID del set de pruebas para habilitación
  prefijo: string; // Ej: SETP, FE, NLTS
  resolucionNumero: string;
  resolucionFecha: string;
  resolucionFechaHasta: string;
  rangoDesde: number;
  rangoHasta: number;
  consecutivoActual: number;
  claveTecnica: string;
  certificadoP12Base64?: string;
  certificadoPassword?: string;
  certificadoNombre?: string;
  certificadoVencimiento?: string;
  usarSimuladorDian: boolean;
}

export interface Tercero {
  id: string;
  tipoDocumento: TipoDocumentoIdentidad;
  numeroDocumento: string;
  dv: string;
  tipoPersona: '1' | '2';
  razonSocial: string;
  nombres?: string;
  apellidos?: string;
  nombreComercial?: string;
  esCliente: boolean;
  esProveedor: boolean;
  direccion: string;
  ciudad: string;
  codigoDaneMunicipio: string;
  departamento: string;
  codigoDaneDepartamento: string;
  telefono: string;
  email: string;
  emailFacturacion: string;
  responsabilidadFiscal: string;
  regimen: string;
}

export interface Producto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  unidadMedida: string;
  precioVenta: number;
  precioCosto: number;
  stockActual: number;
  stockMinimo: number;
  tarifaIva: number;
  porcentajeReteFuente: number;
  porcentajeReteIca: number;
  cuentaContableIngreso: string;
  cuentaContableInventario: string;
  cuentaContableCosto: string;
  esServicio: boolean;
}

export interface FacturaDetalle {
  id: string;
  productoId: string;
  codigo: string;
  descripcion: string;
  unidadMedida: string;
  cantidad: number;
  precioUnitario: number;
  descuentoPorcentaje: number;
  descuentoValor: number;
  subtotal: number;
  tarifaIva: number;
  valorIva: number;
  total: number;
}

export type TipoDocumentoDian = '01' | '91' | '92'; // 01: Factura, 91: Nota Crédito, 92: Nota Débito
export type EstadoFacturaDian = 'BORRADOR' | 'FIRMADA' | 'ENVIADA' | 'ACEPTADA' | 'RECHAZADA' | 'ERROR_TRANSMISION';

export interface Factura {
  id: string;
  tipoDocumento: TipoDocumentoDian;
  prefijo: string;
  numero: number;
  numeroCompleto: string;
  fecha: string;
  hora: string;
  fechaVencimiento: string;
  medioPago: '10' | '48' | '49' | '42' | '1';
  formaPago: '1' | '2';
  plazoDias: number;
  clienteId: string;
  cliente: Tercero;
  detalles: FacturaDetalle[];
  subtotal: number;
  descuentos: number;
  baseGravableIva: number;
  totalIva: number;
  reteFuentePorcentaje: number;
  reteFuenteValor: number;
  reteIcaPorcentaje: number;
  reteIcaValor: number;
  reteIvaValor: number;
  totalPagar: number;
  observaciones?: string;
  
  cufe?: string;
  qrUrl?: string;
  xmlUbl?: string;
  xmlFirmado?: string;
  estadoDian: EstadoFacturaDian;
  codigoRespuestaDian?: string;
  mensajeRespuestaDian?: string;
  reglasValidacionDian?: string[];
  trackIdDian?: string;
  fechaEnvioDian?: string;
  
  facturaReferenciaId?: string;
  facturaReferenciaNumero?: string;
  facturaReferenciaCufe?: string;
  motivoNota?: string;

  asientoContableId?: string;
  estadoCobro: 'PENDIENTE' | 'PARCIAL' | 'PAGADA';
  saldoPendiente: number;
}

// ----------------------------------------------------
// 1. NOTAS CRÉDITO Y DÉBITO ELECTRÓNICAS (UBL 2.1)
// ----------------------------------------------------
export type MotivoNotaCreditoDian = '1' | '2' | '3' | '4' | '5';
export type MotivoNotaDebitoDian = '1' | '2' | '3' | '4';
// Nota Débito: 1: Intereses de mora, 2: Gastos por cobrar, 3: Cambio de valor, 4: Otros

export interface NotaCredito {
  id: string;
  prefijo: string;
  numero: number;
  numeroCompleto: string;
  fecha: string;
  hora: string;
  facturaId: string;
  facturaNumero: string;
  facturaCufe: string;
  clienteId: string;
  cliente: Tercero;
  motivoCodigo: MotivoNotaCreditoDian;
  motivoDescripcion: string;
  detalles: FacturaDetalle[];
  subtotal: number;
  totalIva: number;
  reteFuenteValor: number;
  reteIcaValor: number;
  total: number;
  cude?: string;
  qrUrl?: string;
  xmlUbl?: string;
  xmlFirmado?: string;
  estadoDian: EstadoFacturaDian;
  asientoContableId?: string;
}

export interface NotaDebito {
  id: string;
  prefijo: string; // Ej: ND
  numero: number;
  numeroCompleto: string; // Ej: ND-101
  fecha: string;
  hora: string;
  facturaId: string;
  facturaNumero: string;
  facturaCufe: string;
  clienteId: string;
  cliente: Tercero;
  motivoCodigo: MotivoNotaDebitoDian;
  motivoDescripcion: string;
  conceptoCobro: string;
  subtotal: number;
  tarifaIva: number;
  totalIva: number;
  total: number;
  cude?: string;
  qrUrl?: string;
  xmlUbl?: string;
  xmlFirmado?: string;
  estadoDian: EstadoFacturaDian;
  asientoContableId?: string;
}

// ----------------------------------------------------
// 2. RADIAN: EVENTOS DE FACTURA ELECTRÓNICA COMO TÍTULO VALOR
// ----------------------------------------------------
export type TipoEventoRadian = '030' | '032' | '033' | '034';
// 030: Acuse de recibo de Factura Electrónica
// 032: Recibo del bien o prestación del servicio
// 033: Aceptación expresa
// 034: Aceptación tácita

export interface EventoRadian {
  id: string;
  facturaCompraId: string;
  facturaNumero: string;
  cufe: string;
  proveedorNit: string;
  proveedorNombre: string;
  tipoEvento: TipoEventoRadian;
  nombreEvento: string;
  fecha: string;
  hora: string;
  responsableNombre: string;
  responsableCargo: string;
  xmlUbl?: string;
  cude?: string;
  estadoDian: 'REGISTRADO_DIAN' | 'PENDIENTE';
}

// ----------------------------------------------------
// 3. COMPRAS, GASTOS & CUENTAS POR PAGAR (CxP)
// ----------------------------------------------------
export interface FacturaCompra {
  id: string;
  numeroFacturaProveedor: string;
  fecha: string;
  fechaVencimiento: string;
  proveedorId: string;
  proveedor: Tercero;
  concepto: string;
  cuentaGastoPuc: string;
  subtotal: number;
  ivaPorcentaje: number;
  ivaValor: number;
  reteFuentePorcentaje: number;
  reteFuenteValor: number;
  reteIcaPorcentaje: number;
  reteIcaValor: number;
  totalPagar: number;
  saldoPendiente: number;
  estadoPago: 'PENDIENTE' | 'PARCIAL' | 'PAGADA';
  asientoContableId?: string;
}

export interface DocumentoSoporte {
  id: string;
  prefijo: string;
  numero: number;
  numeroCompleto: string;
  fecha: string;
  proveedorId: string;
  proveedor: Tercero;
  descripcionServicio: string;
  cuentaGastoPuc: string;
  valorBruto: number;
  porcentajeReteFuente: number;
  valorReteFuente: number;
  valorNetoPagar: number;
  cuds?: string;
  xmlUbl?: string;
  xmlFirmado?: string;
  estadoDian: EstadoFacturaDian;
  asientoContableId?: string;
}

// ----------------------------------------------------
// 4. TALENTO HUMANO & NÓMINA INTEGRAL CON PROVISIONES Y NOVEDADES
// ----------------------------------------------------
export interface Empleado {
  id: string;
  tipoDocumento: TipoDocumentoIdentidad;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  cargo: string;
  salarioBaseMensual: number;
  aplicaAuxilioTransporte: boolean;
  claseRiesgoArl: 'I' | 'II' | 'III' | 'IV' | 'V'; // I: 0.522% oficina/software
  tipoContrato: 'INDEFINIDO' | 'FIJO' | 'OBRA_LABOR' | 'PRESTACION' | 'HONORARIOS' | 'PRESTACION_SERVICIOS';
  cuentaBancaria: string;
  banco: string;
  fechaIngreso: string;
  telefono: string;
  email: string;
}

export interface LiquidacionNomina {
  id: string;
  periodoMes: number;
  periodoAnio: number;
  fechaLiquidacion: string;
  empleadoId: string;
  empleadoNombre: string;
  empleadoDocumento: string;
  cargo: string;
  diasTrabajados: number;
  
  // Devengados ordinarios
  sueldoBasicoDevengado: number;
  auxilioTransporteDevengado: number;
  
  // Novedades de Horas Extras y Recargos
  horasExtrasDiurnas: number; // 25%
  valorHorasExtrasDiurnas: number;
  horasExtrasNocturnas: number; // 75%
  valorHorasExtrasNocturnas: number;
  horasExtrasFestivas: number; // 100%
  valorHorasExtrasFestivas: number;
  recargoNocturnoHoras: number; // 35%
  valorRecargoNocturno: number;
  otrosDevengados?: number;
  totalDevengado: number;
  
  // Deducciones del Empleado
  deduccionSalud4Porc: number;
  deduccionPension4Porc: number;
  fspPorcentaje?: number;
  fspValor: number; // Fondo Solidaridad Pensional (1% si >= 4 SMMLV)
  otrasDeducciones: number;
  totalDeducciones: number;
  netoPagar: number;

  // Carga Prestacional Patronal (Provisiones de Ley)
  provisionCesantias: number; // 8.33%
  provisionInteresesCesantias: number; // 1% (12% anual)
  provisionPrima: number; // 8.33%
  provisionVacaciones: number; // 4.17% (sin aux transporte)
  totalProvisiones: number;

  // Seguridad Social & Parafiscales del Empleador
  tarifaArl: number; // Ej: 0.00522
  valorArl: number;
  valorCajaCompensacion: number; // 4%
  exoneradoArt114_1: boolean; // True si gana < 10 SMMLV
  valorSaludPatronal: number; // 8.5% si no exonerado
  valorSena: number; // 2% si no exonerado
  valorIcbf: number; // 3% si no exonerado
  totalSeguridadSocialEmpleador: number;

  // Costo Total Real para NeuroLabs
  totalCostoEmpresa: number;

  cune?: string;
  estadoDian: 'BORRADOR' | 'TRANSMITIDA' | 'ACEPTADA';
  asientoContableId?: string;
}

// ----------------------------------------------------
// 5. COTIZACIONES / PROPUESTAS COMERCIALES
// ----------------------------------------------------
export interface Cotizacion {
  id: string;
  prefijo: string;
  numero: number;
  numeroCompleto: string;
  fecha: string;
  fechaVencimiento: string;
  clienteId: string;
  cliente: Tercero;
  detalles: FacturaDetalle[];
  subtotal: number;
  totalIva: number;
  total: number;
  condicionesComerciales: string;
  estado: 'BORRADOR' | 'ENVIADA' | 'ACEPTADA' | 'FACTURADA' | 'RECHAZADA';
  facturaGeneradaId?: string;
}

// ----------------------------------------------------
// 6. CONCILIACIÓN BANCARIA
// ----------------------------------------------------
export interface PartidaExtracto {
  id: string;
  fecha: string;
  descripcion: string;
  referencia: string;
  monto: number; // Positivo para abonos, negativo para cargos
  tipo: 'ENTRADA' | 'SALIDA';
  estadoConciliacion: 'CONCILIADO' | 'PENDIENTE';
  movimientoTesoreriaId?: string;
}

// ----------------------------------------------------
// 7. DECLARACIONES TRIBUTARIAS (BORRADORES DIAN)
// ----------------------------------------------------
export interface Formulario300Iva {
  periodoBimestre: number; // 1 a 6
  anoGravable: number;
  fechaGeneracion: string;
  ingresosBrutosTarifaGeneral: number; // Renglón 27
  ingresosExcluidos: number; // Renglón 34
  totalIngresosBrutos: number; // Renglón 41
  ivaGenerado19: number; // Renglón 59
  totalIvaGenerado: number; // Renglón 64
  ivaDescontableCompras: number; // Renglón 67
  totalIvaDescontable: number; // Renglón 78
  saldoAPagar: number; // Renglón 82
}

export interface Formulario350ReteFuente {
  periodoMes: number; // 1 a 12
  anoGravable: number;
  fechaGeneracion: string;
  baseRentasTrabajo: number;
  retencionRentasTrabajo: number; // Renglón 31
  baseHonorarios: number;
  retencionHonorarios: number; // Renglón 34
  baseServicios: number;
  retencionServicios: number; // Renglón 37
  baseCompras: number;
  retencionCompras: number; // Renglón 48
  totalRetencionesRenta: number; // Renglón 68
  retencionIva: number; // Renglón 75
  totalAPagarDian: number; // Renglón 84
}

// ----------------------------------------------------
// 8. CONTROL DE USUARIOS, ROLES & AUDITORÍA
// ----------------------------------------------------
export type RolUsuario = 'ADMIN' | 'CONTADOR' | 'AUXILIAR';

export interface Usuario {
  id: string;
  username: string;
  password?: string;
  nombreCompleto: string;
  rol: RolUsuario;
  email: string;
  activo: boolean;
  ultimoIngreso?: string;
}

export interface RegistroAuditoria {
  id: string;
  timestamp: string;
  usuarioNombre: string;
  usuarioRol: string;
  modulo: string;
  accion: 'CREAR' | 'EDITAR' | 'ANULAR' | 'ELIMINAR' | 'TRANSMITIR_DIAN' | 'CIERRE_ANUAL' | 'PAGO';
  detalle: string;
}

// ----------------------------------------------------
// 9. KARDEX PONDERADO & ACTIVOS FIJOS
// ----------------------------------------------------
export interface MovimientoKardex {
  id: string;
  productoId: string;
  productoNombre: string;
  fecha: string;
  documentoReferencia: string; // Ej: FAC-1001 o COMP-9812
  tipo: 'ENTRADA_COMPRA' | 'SALIDA_VENTA' | 'AJUSTE';
  cantidad: number;
  costoUnitario: number;
  costoTotal: number;
  saldoCantidad: number;
  saldoCostoTotal: number;
  costoPromedioPonderado: number;
}

export interface ActivoFijo {
  id: string;
  codigo: string;
  nombre: string;
  categoria: 'EQUIPO_COMPUTO' | 'MUEBLES_ENSERES' | 'VEHICULOS' | 'MAQUINARIA';
  fechaCompra: string;
  costoHistorico: number;
  vidaUtilMeses: number; // 60 meses computadores (5 años)
  mesesDepreciados: number;
  depreciacionAcumulada: number;
  saldoEnLibros: number;
  estado: 'ACTIVO' | 'DEPRECIADO_TOTAL' | 'DADO_DE_BAJA';
}

// ----------------------------------------------------
// MOTOR CONTABLE PUC & ESTADO GLOBAL
// ----------------------------------------------------
export interface CuentaPuc {
  codigo: string;
  nombre: string;
  nivel: 1 | 2 | 3 | 4 | 5;
  naturaleza: 'D' | 'C';
  tipo: 'ACTIVO' | 'PASIVO' | 'PATRIMONIO' | 'INGRESOS' | 'GASTOS' | 'COSTOS';
  permiteMovimiento: boolean;
  saldoActual: number;
}

export interface AsientoLinea {
  id: string;
  cuentaCodigo: string;
  cuentaNombre: string;
  terceroId?: string;
  terceroNombre?: string;
  detalle: string;
  debito: number;
  credito: number;
}

export interface AsientoContable {
  id: string;
  numero: number;
  fecha: string;
  tipoComprobante: 'ING' | 'EGR' | 'FAC' | 'COM' | 'AJU' | 'NOT' | 'NOM' | 'CIE'; 
  concepto: string;
  origenTipo?: 'FACTURA' | 'PAGO' | 'COMPRA' | 'NOTA_CREDITO' | 'NOTA_DEBITO' | 'NOMINA' | 'CIERRE_ANUAL' | 'DEPRECIACION' | 'MANUAL';
  origenId?: string;
  lineas: AsientoLinea[];
  totalDebito: number;
  totalCredito: number;
  balanceado: boolean;
}

export interface MovimientoTesoreria {
  id: string;
  tipo: 'RECIBO_CAJA' | 'COMPROBANTE_EGRESO';
  clasificacionDian?: 'OPERACIONAL_DIAN' | 'NO_OPERACIONAL_INTERNO' | 'TRASLADO_INTERNO';
  numero: number;
  consecutivoTipo?: string; // Ej. RC-1, ACT-1, TR-1, CE-1
  fecha: string;
  terceroId: string;
  terceroNombre: string;
  cuentaBancariaOCaja: string;
  cuentaContrapartida?: string; // Para ingresos no operacionales, aportes (310505/311505), préstamos (2105/2355), etc.
  motivoIngreso?: 'VENTA' | 'COMPROMISO_SOCIO' | 'APORTE_ESPECIE' | 'PRESTAMO' | 'PRESTAMO_SOCIO' | 'ANTICIPO' | 'RENDIMIENTO' | 'TRASLADO_CAJA' | 'OTRO';
  formaPago: string;
  valor: number;
  concepto: string;
  facturaAfectadaId?: string;
  compraAfectadaId?: string;
  asientoId?: string;
  soporteUrl?: string; // Data URL o Base64 del soporte de pago / voucher
  soporteNombre?: string; // Nombre del archivo adjunto
  esCajaMenor?: boolean;
  esAporteEspecie?: boolean;
  activoFijoId?: string;
  descripcionActivoEspecie?: string;
  tarjetaProfesional?: string; // Ej. T.P. 129840-T del Contador o profesional por firma/honorarios
  documentoBeneficiario?: string; // Cédula o NIT cuando se ingresa manualmente
  porcentajeRetefuente?: number; // Ej. 0, 4, 6, 10, 11
  valorRetefuente?: number;
  valorNetoPagado?: number;
  proyectoInversionId?: string; // Vínculo real con Proyecto / Meta de Inversión (ej. Papelería)
}

export interface GastoCajaMenor {
  id: string;
  numeroVale: number;
  fecha: string;
  proveedor: string;
  terceroId?: string;
  proveedorDocumento?: string;
  esNoObligadoFacturar?: boolean;
  documentoSoporteId?: string;
  cudsDocumentoSoporte?: string;
  concepto: string;
  cuentaGastoPuc: string; // ej. 513540, 519530, 513555, 519595
  valor: number;
  soporteUrl?: string;
  soporteNombre?: string;
  estado: 'PENDIENTE_REEMBOLSO' | 'LEGALIZADO';
  fechaLegalizacion?: string;
  reembolsoId?: string;
  tarjetaProfesional?: string;
}

export interface VentaRapida {
  id: string;
  numeroTicket: number;
  fecha: string;
  hora: string;
  productoId?: string;
  concepto: string;
  cantidad: number;
  valorUnitario: number;
  valorBaseVenta?: number; // Venta total de referencia antes de aplicar %
  porcentajeParticipacion?: number; // Ej: 30 (para 30%) o 100 (valor directo)
  reportableDian?: boolean; // false = Solo reporte interno de ingreso
  cuentaIngresoPuc?: string; // Ej: 429505 o 417515
  tarifaIva: number;
  ivaValor: number;
  total: number; // Monto neto que ingresa a Caja (ej. el 30%)
  cuentaDestinoPuc: '110505' | '110510'; // Caja General o Caja Menor
  estado: 'REGISTRADO_INTERNO' | 'PENDIENTE_CONSOLIDACION' | 'FACTURADA';
  facturaConsolidadaId?: string;
  facturaConsolidadaNumero?: string;
  asientoId?: string;
  proyectoInversionId?: string; // Vínculo real con Proyecto / Meta de Inversión (ej. Papelería)
  porcentajeAhorroAplicado?: number; // % de ahorro meta aplicado sobre este ingreso real
}

export interface FondoCajaMenor {
  montoFijo: number;
  responsableNombre: string;
  responsableDocumento?: string;
  responsableId?: string;
  cuentaPuc: string; // 110510
  activo?: boolean;
  fechaApertura?: string;
}

export interface Accionista {
  id: string;
  nombreCompleto: string;
  tipoDocumento: string;
  numeroDocumento: string;
  domicilio: string;
  acciones: number;
  valorNominal: number;
  valorPagado: number;
  saldoPendiente: number;
  porcentajeParticipacion: number;
  cargoRepresentacion?: string;
  fechaIngreso?: string;
}

export type TipoMovimientoAccionario =
  | 'SUSCRIPCION_NUEVA'          // Socio actual o nuevo suscribe nuevas acciones
  | 'PAGO_CUOTA'                 // Pago parcial o total de acciones suscritas no pagadas
  | 'TRANSFERENCIA_SALIDA'       // Venta / cesión de acciones (salida)
  | 'TRANSFERENCIA_ENTRADA'      // Recepción de acciones cedidas
  | 'NUEVO_ACCIONISTA'           // Admisión de un nuevo socio (con suscripción inicial)
  | 'CAPITALIZACION'             // Capitalización de utilidades a capital social
  | 'DIVIDENDO';                 // Pago de dividendos

export interface MovimientoAccionario {
  id: string;
  fecha: string;
  tipo: TipoMovimientoAccionario;
  accionistaId: string;
  accionistaNombre: string;
  accionesAntes: number;
  accionesDelta: number;          // positivo = entrada, negativo = salida
  accionesDespues: number;
  valorNominalAccion: number;     // $1.000 COP por defecto
  valorTotalMovimiento: number;   // accionesDelta * valorNominalAccion
  valorPagadoEnEsteMov: number;   // cuánto se pagó en este movimiento
  saldoPendienteDespues: number;
  accionistaDestinoId?: string;   // para transferencias
  accionistaDestinoNombre?: string;
  descripcion: string;
  asientoContableId?: string;     // ID del asiento contable generado
  registradoPor: string;
  observaciones?: string;
}

export interface ItemSimuladorInversion {
  id: string;
  nombre: string;
  tipoItem: 'REVENTA' | 'EQUIPO_PRODUCTIVO';
  cantidadCompra: number;
  costoUnitarioCompra: number;
  gastosAdicionalesCompra: number; // Flete, instalación o adecuación inicial
  precioVentaUnidad: number; // En REVENTA: precio de venta c/u; en EQUIPO_PRODUCTIVO: ingreso promedio por servicio/uso o periodo
  unidadesPorPeriodo: number; // En REVENTA: unidades vendidas por periodo; en EQUIPO_PRODUCTIVO: servicios/usos por periodo (ej. 1 mes = 1 si precioVentaUnidad es ingreso mensual)
}

export interface EscenarioSimulador {
  id: string;
  nombre: string;
  fechaCreacion: string;
  frecuencia: 'SEMANAL' | 'QUINCENAL' | 'MENSUAL';
  numeroPeriodos: number;
  gastoOperativoPeriodo: number; // Manual de respaldo cuando modoGastosOperativos === 'MANUAL'
  porcentajeAhorro: number; // % de flujo/ganancia neta que va directo a Reserva / Ahorro Empresarial
  aplicarRegla6040: boolean;
  estrategiaCrecimiento?: 'FIJA' | 'CRECIMIENTO_VENTAS' | 'REINVERSION_INCREMENTO';
  porcentajeIncrementoPeriodo?: number; // % crecimiento compuesto de ventas por periodo
  porcentajeReinversionUtilidad?: number; // % de utilidad neta reinvertida para comprar lotes mayores
  modoGastosOperativos?: 'AUTOMATICO' | 'MANUAL';
  porcentajeGastoVariableVenta?: number; // % variable proporcional a ventas (empaque, bolsas, insumos, envío)
  usarGastosRealesContabilidad?: boolean; // Si toma el promedio real de PUC 51xx
  porcentajeProrrateoGastoFijo?: number; // % de gastos fijos PUC 51xx asignado al proyecto
  items: ItemSimuladorInversion[];
}

export interface ActaAsambleaResumen {
  id: string;
  numeroActa: string;
  tipoReunion: 'ORDINARIA' | 'EXTRAORDINARIA';
  fecha: string;
  hora: string;
  ciudad: string;
  presidenteNombre: string;
  secretarioNombre: string;
  contadorNombre: string;
  tarjetaProfesionalContador?: string;
  quorumPct: number;
  puntajeIntegridadPct: number;
  dictamenGeneral: string;
  utilidadNetaDistribuible: number;
  liquidezNetaDisponible: number;
  porcentajeEmpresa: number;
  porcentajeSocios: number;
  accionistasPresentesIds: string[];
  observaciones?: string;
  creadoEn?: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  conectado: boolean;
  ultimaSincronizacion?: string;
  modoDatosReales: boolean;
}

export type CloudProviderType = 'SUPABASE' | 'NEON_WORKER';

export interface CloudNeonConfig {
  workerUrl: string;
  empresaIdOrNit: string;
  empresaNombre?: string;
  empresaId?: string;
  username: string;
  jwtToken?: string;
  conectado: boolean;
  licenciaEstado?: 'ACTIVO' | 'SUSPENDIDO';
  fechaVencimiento?: string;
  plan?: string;
  ultimaSincronizacion?: string;
  bloqueoMensaje?: string;
  avisoMensaje?: string;
  avisoTipo?: 'INFO' | 'WARNING' | 'CRITICAL';
  maxUsuarios?: number;
}

export interface AppState {
  empresa: Empresa;
  dianConfig: DianConfig;
  terceros: Tercero[];
  productos: Producto[];
  facturas: Factura[];
  notasCredito: NotaCredito[];
  notasDebito: NotaDebito[];
  eventosRadian: EventoRadian[];
  compras: FacturaCompra[];
  documentosSoporte: DocumentoSoporte[];
  empleados: Empleado[];
  nominas: LiquidacionNomina[];
  cotizaciones: Cotizacion[];
  partidasExtracto: PartidaExtracto[];
  usuarios: Usuario[];
  auditoriaLogs: RegistroAuditoria[];
  kardex: MovimientoKardex[];
  activosFijos: ActivoFijo[];
  puc: CuentaPuc[];
  asientos: AsientoContable[];
  movimientosTesoreria: MovimientoTesoreria[];
  ventasRapidas?: VentaRapida[];
  gastosCajaMenor?: GastoCajaMenor[];
  fondoCajaMenor?: FondoCajaMenor;
  accionistas?: Accionista[];
  movimientosAccionarios?: MovimientoAccionario[];
  escenariosSimulador?: EscenarioSimulador[];
  actasAsamblea?: ActaAsambleaResumen[];
  supabaseConfig?: SupabaseConfig;
  cloudProvider?: CloudProviderType;
  cloudNeonConfig?: CloudNeonConfig;
  inactividadMinutos?: number;
  publicSector?: PublicSectorState;
}
