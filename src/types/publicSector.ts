export type PerfilNormativo = 'PRIVADO_PYME' | 'PUBLICO_ALCALDIA';

export type FuenteFinanciacionPublica =
  | 'PROPIOS'      // Recursos Propios (ICLD)
  | 'SGP'          // Sistema General de Participaciones
  | 'REGALIAS'     // Sistema General de Regalías (SGR)
  | 'CREDITO'      // Recursos del Crédito
  | 'ESPECIFICOS'; // Cofinanciación / Destinación Específica

export type TipoRubroCCPET = 'INGRESO' | 'GASTO';
export type CategoriaGastoPublico = 'FUNCIONAMIENTO' | 'INVERSION' | 'DEUDA' | 'INGRESO';

export interface RubroCCPET {
  id: string;
  codigoCCPET: string; // Ej. 2.1.1.01.01 o 1.1.01.01.014
  nombre: string;
  tipo: TipoRubroCCPET;
  categoria: CategoriaGastoPublico;
  fuente: FuenteFinanciacionPublica;
  vigencia: number;
  apropiacionInicial: number;
  adiciones: number;
  reducciones: number;
  trasladosCredito: number;
  trasladosContracredito: number;
  apropiacionDefinitiva: number;
  valorCDP: number;
  valorRP: number;
  valorObligado: number;
  valorPagado: number; // En INGRESO representa el recaudo efectivo
  cuentaContableCGN: string; // Ej. 5101, 5111, 1605, 4105
  esVigenciaFutura?: boolean;
  esReservaPresupuestal?: boolean;
}

export type TipoModificacionPresupuestal =
  | 'ADICION'
  | 'REDUCCION'
  | 'TRASLADO'
  | 'VIGENCIA_FUTURA'
  | 'RESERVA_PRESUPUESTAL';

export interface ModificacionPresupuestal {
  id: string;
  numeroActo: string; // Acuerdo del Concejo / Decreto de Alcaldía
  fecha: string;
  tipo: TipoModificacionPresupuestal;
  rubroOrigenId?: string;
  rubroOrigenCodigo?: string;
  rubroDestinoId: string;
  rubroDestinoCodigo: string;
  valor: number;
  justificacion: string;
}

export interface CDP {
  id: string;
  numero: string; // CDP-2026-0001
  fecha: string;
  vigencia: number;
  rubroId: string;
  codigoCCPET: string;
  nombreRubro: string;
  fuente: FuenteFinanciacionPublica;
  objeto: string;
  dependenciaSolicitante: string;
  valorSolicitado: number;
  valorComprometidoRP: number;
  saldoDisponible: number;
  estado: 'VIGENTE' | 'AGOTADO' | 'ANULADO';
}

export interface RP {
  id: string;
  numero: string; // RP-2026-0001
  fecha: string;
  vigencia: number;
  cdpId: string;
  cdpNumero: string;
  rubroId: string;
  codigoCCPET: string;
  fuente: FuenteFinanciacionPublica;
  terceroId?: string;
  terceroDocumento: string;
  terceroNombre: string;
  contratoNumero?: string;
  objeto: string;
  valorRegistro: number;
  valorObligado: number;
  saldoPorObligar: number;
  estado: 'VIGENTE' | 'COMPROMETIDO_TOTAL' | 'ANULADO';
}

export interface ObligacionPresupuestal {
  id: string;
  numero: string; // OBL-2026-0001
  fecha: string;
  rpId: string;
  rpNumero: string;
  cdpId: string;
  cdpNumero: string;
  rubroId: string;
  codigoCCPET: string;
  fuente: FuenteFinanciacionPublica;
  terceroDocumento: string;
  terceroNombre: string;
  numeroFacturaOSoporte: string;
  concepto: string;
  valorBruto: number;
  reteFuenteValor: number;
  reteIcaValor: number;
  estampillasValor: number;
  netoAPagar: number;
  valorPagado: number;
  saldoPorPagar: number;
  cuentaGastoCGN: string;
  asientoContableId?: string;
  estado: 'PENDIENTE_PAGO' | 'PAGADA_PARCIAL' | 'PAGADA_TOTAL';
}

export interface CuentaBancariaPublica {
  id: string;
  banco: string;
  numeroCuenta: string;
  tipoCuenta: 'CORRIENTE' | 'AHORROS';
  fuente: FuenteFinanciacionPublica;
  cuentaPucCGN: string; // 11100501, 11100502...
  saldoDisponible: number;
}

export interface OrdenPagoPublica {
  id: string;
  numero: string; // OP-2026-0001
  fecha: string;
  mesPAC: number; // 1..12
  obligacionId: string;
  obligacionNumero: string;
  rpId: string;
  rubroId: string;
  codigoCCPET: string;
  fuente: FuenteFinanciacionPublica;
  cuentaBancariaId: string;
  cuentaBancariaNombre: string;
  terceroDocumento: string;
  terceroNombre: string;
  valorGirado: number;
  concepto: string;
  asientoContableId?: string;
  estado: 'PAGADA' | 'ANULADA';
}

export interface RegistroPAC {
  id: string;
  vigencia: number;
  mes: number; // 1..12
  fuente: FuenteFinanciacionPublica;
  cupoProgramado: number;
  valorEjecutado: number;
}

export type EtapaContratacion = 'PRECONTRACTUAL' | 'CONTRACTUAL' | 'EJECUCION' | 'LIQUIDADO';

export interface ContratoPublico {
  id: string;
  numeroProcesoSECOP: string; // Ej. CO1.REQ.2026-0012
  numeroContrato: string;
  modalidad: 'MINIMA_CUANTIA' | 'SELECCION_ABREVIADA' | 'LICITACION' | 'CONCURSO_MERITOS' | 'CONTRATACION_DIRECTA';
  etapa: EtapaContratacion;
  objeto: string;
  contratistaDocumento: string;
  contratistaNombre: string;
  cdpId: string;
  cdpNumero: string;
  rpId?: string;
  rpNumero?: string;
  valorContrato: number;
  fechaInicio: string;
  fechaFin: string;
  supervisorNombre: string;
  plazoDias: number;
}

export interface PredioCatastral {
  id: string;
  codigoCatastral: string; // 30 dígitos o cédula catastral IGAC
  matriculaInmobiliaria: string;
  propietarioDocumento: string;
  propietarioNombre: string;
  direccionPredio: string;
  destinoEconomico: 'RESIDENCIAL' | 'COMERCIAL' | 'INDUSTRIAL' | 'RURAL_AGROPECUARIO' | 'LOTE';
  avaluoCatastral: number;
  tarifaPorMil: number; // Ej. 6.5 (6.5 x 1000)
  estrato?: number;
  ultimoAnioPagado: number;
}

export type TipoRentaMunicipal =
  | 'PREDIAL'
  | 'ICA'
  | 'AVISOS_TABLEROS'
  | 'SOBRETASA_GASOLINA'
  | 'ALUMBRADO_PUBLICO'
  | 'ESTAMPILLAS'
  | 'DELINEACION_URBANA'
  | 'DEGUELLO_GANADO'
  | 'MULTAS_COMPARENDOS';

export interface LiquidacionRentaMunicipal {
  id: string;
  numeroRecibo: string; // TRIB-2026-0001
  fecha: string;
  tipoRenta: TipoRentaMunicipal;
  contribuyenteDocumento: string;
  contribuyenteNombre: string;
  predioId?: string;
  codigoCatastral?: string;
  baseGravable: number;
  tarifaAplicada: string;
  impuestoLiquidado: number;
  descuentoProntoPago: number;
  interesesMora: number;
  totalLiquidado: number;
  esAcuerdoPago?: boolean;
  cuotasAcuerdo?: number;
  rubroIngresoId?: string;
  codigoCCPETIngreso?: string;
  origenArchivoAsobancaria?: string;
  estado: 'LIQUIDADO' | 'PAGADO';
  asientoContableId?: string;
}

export type TipoPQRSD = 'PETICION' | 'QUEJA' | 'RECLAMO' | 'SUGERENCIA' | 'DENUNCIA';

export interface RadicadoPQRSD {
  id: string;
  radicado: string; // PQR-2026-0001
  fechaRadicacion: string;
  fechaVencimiento: string;
  tipo: TipoPQRSD;
  solicitanteDocumento: string;
  solicitanteNombre: string;
  asunto: string;
  dependenciaAsignada: string;
  codigoTRD: string; // Tabla de Retención Documental (ej. 100.12.04)
  estado: 'RADICADO' | 'EN_TRAMITE' | 'RESPONDIDO';
  fechaRespuesta?: string;
}

export interface BienAlmacenPublico {
  id: string;
  codigo: string;
  nombre: string;
  tipoBien: 'CONSUMO' | 'DEVOLUTIVO';
  bodega: string;
  dependenciaAsignada: string;
  funcionarioResponsable: string;
  cantidad: number;
  valorUnitario: number;
  valorTotal: number;
  vidaUtilMeses?: number;
  depreciacionAcumuladaNICSP?: number;
  estadoFisico: 'BUENO' | 'REGULAR' | 'PARA_BAJA' | 'DADO_DE_BAJA';
}

export interface PublicSectorState {
  vigenciaActual: number;
  codigoEntidadCHIP: string; // Código CGN/CHIP del municipio
  categoriaMunicipio: 'ESPECIAL' | '1' | '2' | '3' | '4' | '5' | '6';
  cuentasBancarias: CuentaBancariaPublica[];
  rubros: RubroCCPET[];
  modificaciones: ModificacionPresupuestal[];
  cdps: CDP[];
  rps: RP[];
  obligaciones: ObligacionPresupuestal[];
  ordenesPago: OrdenPagoPublica[];
  pac: RegistroPAC[];
  contratos: ContratoPublico[];
  predios: PredioCatastral[];
  liquidacionesTributarias: LiquidacionRentaMunicipal[];
  pqrsd: RadicadoPQRSD[];
  bienesAlmacen: BienAlmacenPublico[];
}
