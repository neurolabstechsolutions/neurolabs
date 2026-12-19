import { Empresa, DianConfig, LiquidacionNomina } from '../../types';

export function generarXmlNominaElectronica(empresa: Empresa, config: DianConfig, nomina: LiquidacionNomina, cune: string): string {
  const f2 = (n: number) => (n || 0).toFixed(2);
  const nitEmisorLimpio = empresa.nit.replace(/\D/g, '');
  const docEmpleadoLimpio = nomina.empleadoDocumento.replace(/\D/g, '');

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<NominaIndividual xmlns="dian:gov:co:facturaelectronica:NominaIndividual"
  xmlns:xs="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:ds="http://www.w3.org/2000/09/xmldsig#"
  xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"
  SchemaLocation="dian:gov:co:facturaelectronica:NominaIndividual NominaIndividualElectronicaXSD.xsd">
  <Novedad CCCNovedad="false"/>
  <Periodo FechaIngreso="${nomina.fechaLiquidacion}" FechaLiquidacionInicio="${nomina.periodoAnio}-${String(nomina.periodoMes).padStart(2, '0')}-01" FechaLiquidacionFin="${nomina.fechaLiquidacion}" TiempoLaborado="${nomina.diasTrabajados}.00" FechaGen="${nomina.fechaLiquidacion}"/>
  <NumeroSecuenciaXML CodigoTrabajador="${nomina.empleadoId}" Prefijo="NOM" Consecutivo="${nomina.id.replace(/\D/g, '') || '1'}" Numero="NOM-${nomina.id.replace(/\D/g, '') || '1'}"/>
  <LugarGeneracionXML Pais="CO" DepartamentoEstado="${empresa.codigoDaneDepartamento}" MunicipioCiudad="${empresa.codigoDaneMunicipio}" Idioma="es"/>
  <InformacionGeneral Version="V1.0: Documento Soporte de Pago de Nómina Electrónica" Ambiente="${config.ambiente}" TipoXML="102" CUNE="${cune}" EncripCUNE="CUNE-SHA384" FechaGen="${nomina.fechaLiquidacion}" HoraGen="12:00:00-05:00" PeriodoNomina="4" TipoMoneda="COP"/>
  <Empleador RazonSocial="${empresa.razonSocial}" NIT="${nitEmisorLimpio}" DV="${empresa.dv}" Pais="CO" DepartamentoEstado="${empresa.codigoDaneDepartamento}" MunicipioCiudad="${empresa.codigoDaneMunicipio}" Direccion="${empresa.direccion}"/>
  <Trabajador TipoTrabajador="01" SubTipoTrabajador="00" AltoRiesgoPension="false" TipoDocumento="13" NumeroDocumento="${docEmpleadoLimpio}" PrimerApellido="${nomina.empleadoNombre.split(' ').slice(-1)[0] || ''}" PrimerNombre="${nomina.empleadoNombre.split(' ')[0] || ''}" LugarTrabajoPais="CO" LugarTrabajoDepartamentoEstado="${empresa.codigoDaneDepartamento}" LugarTrabajoMunicipioCiudad="${empresa.codigoDaneMunicipio}" LugarTrabajoDireccion="${empresa.direccion}" SalarioIntegral="false" TipoContrato="1" Sueldo="${f2(nomina.sueldoBasicoDevengado)}"/>
  <Pago Forma="1" Metodo="47" Banco="Bancolombia" TipoCuenta="Ahorros" NumeroCuenta="0000000000"/>
  <FechasPagos>
    <FechaPago>${nomina.fechaLiquidacion}</FechaPago>
  </FechasPagos>
  <Devengados>
    <Basico DiasTrabajados="${nomina.diasTrabajados}" SueldoTrabajado="${f2(nomina.sueldoBasicoDevengado)}"/>
    ${nomina.auxilioTransporteDevengado > 0 ? `<Transporte AuxilioTransporte="${f2(nomina.auxilioTransporteDevengado)}"/>` : ''}
  </Devengados>
  <Deducciones>
    <Salud Porcentaje="4.00" Deduccion="${f2(nomina.deduccionSalud4Porc)}"/>
    <FondoPension Porcentaje="4.00" Deduccion="${f2(nomina.deduccionPension4Porc)}"/>
  </Deducciones>
  <DevengadosTotal>${f2(nomina.totalDevengado)}</DevengadosTotal>
  <DeduccionesTotal>${f2(nomina.totalDeducciones)}</DeduccionesTotal>
  <ComprobanteTotal>${f2(nomina.netoPagar)}</ComprobanteTotal>
</NominaIndividual>`;
}
