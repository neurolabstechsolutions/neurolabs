import { EscenarioSimulador } from '../../types';

export interface FilaPeriodoSimulador {
  periodo: number;
  etiqueta: string;
  unidadesVendidasPeriodo: number;
  stockFinalPeriodo: number;
  compraRecompraPeriodo: number; // Efectivo desembolsado en este periodo por recompra de lote (+ fletes)
  ingresosPeriodo: number;
  costoMercanciaVendidaPeriodo: number;
  costoReposicionPeriodo: number; // Alias compatible: compraRecompraPeriodo
  gastoOperativoPeriodo: number;
  utilidadContablePeriodo: number;
  flujoCajaPeriodo: number; // ingresos - compraRecompra - gastoOperativo
  gananciaNetaPeriodo: number; // Utilidad neta contable real del periodo
  ahorroPeriodo: number;
  ahorroAcumulado: number;
  fondoReinversionAcumulado: number;
  gananciaNetaAcumulada: number;
  flujoRecuperacionAcumulado: number; // -InversionInicial + sum(flujoCajaPeriodo)
  inversionRecuperada: boolean;
}

export interface ResultadoSimuladorInversion {
  inversionInicialTotal: number;
  viabilidadLiquidez: boolean;
  diferenciaLiquidez: number; // liquidezActual - inversionInicialTotal
  unidadesCompradasInicial: number;
  unidadesTotalesVendidasHorizonte: number;
  unidadesTotalesCompradasHorizonte: number;
  stockFinalHorizonte: number;
  valorInventarioFinalHorizonte: number;
  cantidadRecompras: number;
  gastoFijoContableBasePeriodo: number;
  ingresosPorPeriodo: number; // Promedio del horizonte
  costoReposicionPorPeriodo: number;
  gastoOperativoPorPeriodo: number; // Promedio automático o manual
  gananciaNetaPorPeriodo: number;
  margenBrutoPct: number;
  margenNetoPct: number;
  ahorroPorPeriodo: number;
  puntoEquilibrioPeriodos: number | null; // Periodo exacto donde flujo neto acumulado >= 0
  ingresosTotalesHorizonte: number;
  costoMercanciaVendidaHorizonte: number;
  utilidadBrutaHorizonte: number;
  gastoVariableHorizonte: number;
  gastoFijoProrrateadoHorizonte: number;
  gastosOperativosTotalesHorizonte: number;
  totalRecomprasHorizonte: number;
  gananciaTotalHorizonte: number; // Suma de utilidad contable neta del horizonte
  flujoCajaNetoHorizonte: number; // -InversionInicial + sum(flujoCajaPeriodo)
  ahorroTotalAcumulado: number;
  fondoReinversionFinal: number;
  remanenteDespuesAhorro: number;
  parteEmpresa60: number;
  parteSocios40: number;
  roiHorizontePct: number;
  indicePaybackMultiple: number;
  tablaPeriodos: FilaPeriodoSimulador[];
}

export interface ComparativaEstrategiaItem {
  estrategia: NonNullable<EscenarioSimulador['estrategiaCrecimiento']>;
  titulo: string;
  subtitulo: string;
  resultado: ResultadoSimuladorInversion;
}

export interface UnitEconomicsItem {
  id: string;
  nombre: string;
  tipoItem: 'REVENTA' | 'EQUIPO_PRODUCTIVO';
  inversionInicial: number;
  costoUnitario: number;
  precioVenta: number;
  margenUnitario: number;
  margenPct: number;
  participacionInversionPct: number;
}

export interface DictamenProyeccion {
  nivel: 'OPTIMO' | 'MODERADO' | 'AJUSTAR';
  titulo: string;
  resumen: string;
  recomendaciones: string[];
}

export function simularInversionYAhorro(
  escenario: EscenarioSimulador,
  liquidezDisponibleActual: number,
  gastoRealMensualPuc51: number = 0
): ResultadoSimuladorInversion {
  const items = escenario.items || [];
  const numeroPeriodos = Math.max(1, Math.min(60, Math.round(escenario.numeroPeriodos || 6)));
  const pctAhorro = Math.max(0, Math.min(100, Number(escenario.porcentajeAhorro || 0)));

  const estrategia = escenario.estrategiaCrecimiento || 'FIJA';
  const pctIncremento = Math.max(0, Math.min(200, Number(escenario.porcentajeIncrementoPeriodo ?? (estrategia === 'FIJA' ? 0 : 10))));
  const pctReinversion = estrategia === 'REINVERSION_INCREMENTO'
    ? Math.max(0, Math.min(100 - pctAhorro, Number(escenario.porcentajeReinversionUtilidad ?? Math.min(40, 100 - pctAhorro))))
    : 0;

  const modoGastos = escenario.modoGastosOperativos || 'AUTOMATICO';
  const pctVariableVenta = Math.max(0, Math.min(80, Number(escenario.porcentajeGastoVariableVenta ?? 4)));
  const usarGastoPuc51 = escenario.usarGastosRealesContabilidad !== false;
  const pctProrrateo = Math.max(0, Math.min(100, Number(escenario.porcentajeProrrateoGastoFijo ?? 20)));

  const factorFrecuencia =
    escenario.frecuencia === 'SEMANAL'
      ? 0.25
      : escenario.frecuencia === 'QUINCENAL'
        ? 0.5
        : 1;

  const gastoFijoContableBasePeriodo = usarGastoPuc51
    ? Math.round(Math.max(0, gastoRealMensualPuc51) * factorFrecuencia * (pctProrrateo / 100))
    : 0;

  // Inicialización de inventario vivo por ítem
  let inversionInicialTotal = 0;
  let unidadesCompradasInicial = 0;

  interface EstadoItem {
    nombre: string;
    tipoItem: 'REVENTA' | 'EQUIPO_PRODUCTIVO';
    stockActual: number;
    loteBase: number;
    costoUnitario: number;
    fleteLote: number;
    precioVenta: number;
    demandaBase: number;
    unidadesCompradasAcum: number;
    unidadesVendidasAcum: number;
  }

  const estadoItems: EstadoItem[] = items.map((it) => {
    const cant = Math.max(0, Number(it.cantidadCompra || 0));
    const costo = Math.max(0, Number(it.costoUnitarioCompra || 0));
    const extras = Math.max(0, Number(it.gastosAdicionalesCompra || 0));
    const precio = Math.max(0, Number(it.precioVentaUnidad || 0));
    const demandaBase = Math.max(0, Number(it.unidadesPorPeriodo || 0));

    inversionInicialTotal += cant * costo + extras;
    if (it.tipoItem === 'REVENTA') {
      unidadesCompradasInicial += cant;
    }

    return {
      nombre: it.nombre,
      tipoItem: it.tipoItem,
      stockActual: cant,
      loteBase: Math.max(1, cant),
      costoUnitario: costo,
      fleteLote: extras,
      precioVenta: precio,
      demandaBase,
      unidadesCompradasAcum: it.tipoItem === 'REVENTA' ? cant : 0,
      unidadesVendidasAcum: 0,
    };
  });

  const prefijoPeriodo =
    escenario.frecuencia === 'SEMANAL'
      ? 'Semana'
      : escenario.frecuencia === 'QUINCENAL'
        ? 'Quincena'
        : 'Mes';

  const tablaPeriodos: FilaPeriodoSimulador[] = [];
  let ahorroAcumulado = 0;
  let fondoReinversionAcumulado = 0;
  let gananciaNetaAcumulada = 0;
  let flujoCajaAcumuladoSinInvInicial = 0;
  let puntoEquilibrioPeriodos: number | null = null;
  let cantidadRecompras = 0;
  let totalRecomprasHorizonte = 0;
  let costoMercanciaVendidaHorizonte = 0;
  let gastoVariableHorizonte = 0;
  let gastoFijoProrrateadoHorizonte = 0;
  let gastosOperativosTotalesHorizonte = 0;
  let ingresosTotalesHorizonte = 0;

  for (let i = 1; i <= numeroPeriodos; i++) {
    const factorCrecimiento =
      estrategia === 'FIJA' ? 1 : Math.pow(1 + pctIncremento / 100, i - 1);

    let unidadesVendidasPeriodo = 0;
    let stockFinalPeriodo = 0;
    let compraRecompraPeriodo = 0;
    let ingresosPeriodo = 0;
    let costoMercanciaVendidaPeriodo = 0;

    estadoItems.forEach((st) => {
      if (st.tipoItem === 'REVENTA') {
        // Demanda objetivo para este periodo (con incremento si aplica)
        let demandaObjetivo = Math.max(0, Math.round(st.demandaBase * factorCrecimiento));

        // En estrategia REINVERSION_INCREMENTO, si hay fondo de reinversión, ampliamos capacidad de lote al reponer
        if (st.stockActual < demandaObjetivo) {
          const faltante = demandaObjetivo - st.stockActual;
          let unidadesARecomprar = Math.max(st.loteBase, faltante);

          if (estrategia === 'REINVERSION_INCREMENTO' && fondoReinversionAcumulado > st.costoUnitario && st.costoUnitario > 0) {
            const extraUnidades = Math.floor((fondoReinversionAcumulado * 0.5) / st.costoUnitario);
            if (extraUnidades > 0) {
              unidadesARecomprar += extraUnidades;
              fondoReinversionAcumulado = Math.max(0, fondoReinversionAcumulado - extraUnidades * st.costoUnitario);
              demandaObjetivo = Math.min(st.stockActual + unidadesARecomprar, Math.max(demandaObjetivo, Math.round(demandaObjetivo * 1.1)));
            }
          }

          const costoLote = unidadesARecomprar * st.costoUnitario + st.fleteLote;
          st.stockActual += unidadesARecomprar;
          st.unidadesCompradasAcum += unidadesARecomprar;
          compraRecompraPeriodo += costoLote;
          cantidadRecompras += 1;
        }

        const vendidas = Math.min(st.stockActual, demandaObjetivo);
        st.stockActual -= vendidas;
        st.unidadesVendidasAcum += vendidas;

        unidadesVendidasPeriodo += vendidas;
        stockFinalPeriodo += st.stockActual;
        ingresosPeriodo += vendidas * st.precioVenta;
        costoMercanciaVendidaPeriodo += vendidas * st.costoUnitario;
      } else {
        // Equipo productivo: genera ingresos cada periodo sin recomprar el equipo
        const usos = Math.max(0, Math.round(st.demandaBase * factorCrecimiento));
        unidadesVendidasPeriodo += usos;
        ingresosPeriodo += usos * st.precioVenta;
      }
    });

    const gastoVarPeriodo = modoGastos === 'AUTOMATICO' ? Math.round(ingresosPeriodo * (pctVariableVenta / 100)) : 0;
    const gastoFijoPeriodo = modoGastos === 'AUTOMATICO' ? gastoFijoContableBasePeriodo : 0;
    const gastoOperativoPeriodo =
      modoGastos === 'AUTOMATICO'
        ? gastoVarPeriodo + gastoFijoPeriodo
        : Math.max(0, Number(escenario.gastoOperativoPeriodo || 0));

    // Utilidad Contable (Ingresos - Costo de lo efectivamente vendido - Gastos Operativos)
    const utilidadContablePeriodo = Math.round(
      ingresosPeriodo - costoMercanciaVendidaPeriodo - gastoOperativoPeriodo
    );

    // Flujo de Caja Real del periodo (Entradas por ventas - Desembolsos reales de recompra - Gastos Operativos)
    const flujoCajaPeriodo = Math.round(
      ingresosPeriodo - compraRecompraPeriodo - gastoOperativoPeriodo
    );

    // El ahorro del periodo se aplica sobre el flujo/ganancia real disponible positiva
    const baseAhorro = Math.max(0, utilidadContablePeriodo);
    const ahorroPeriodo = Math.round(baseAhorro * (pctAhorro / 100));

    if (estrategia === 'REINVERSION_INCREMENTO' && baseAhorro > 0) {
      fondoReinversionAcumulado += Math.round(baseAhorro * (pctReinversion / 100));
    }

    ahorroAcumulado += ahorroPeriodo;
    gananciaNetaAcumulada += utilidadContablePeriodo;
    flujoCajaAcumuladoSinInvInicial += flujoCajaPeriodo;
    totalRecomprasHorizonte += compraRecompraPeriodo;
    costoMercanciaVendidaHorizonte += costoMercanciaVendidaPeriodo;
    gastoVariableHorizonte += gastoVarPeriodo;
    gastoFijoProrrateadoHorizonte += gastoFijoPeriodo;
    gastosOperativosTotalesHorizonte += gastoOperativoPeriodo;
    ingresosTotalesHorizonte += ingresosPeriodo;

    const flujoRecuperacionAcumulado = flujoCajaAcumuladoSinInvInicial - inversionInicialTotal;

    if (puntoEquilibrioPeriodos === null && flujoRecuperacionAcumulado >= 0 && flujoCajaPeriodo > 0) {
      const flujoPrevio = flujoRecuperacionAcumulado - flujoCajaPeriodo;
      const fraccion = Math.max(0, Math.min(1, Math.abs(flujoPrevio) / flujoCajaPeriodo));
      puntoEquilibrioPeriodos = Number(((i - 1) + fraccion).toFixed(2));
    }

    tablaPeriodos.push({
      periodo: i,
      etiqueta: `${prefijoPeriodo} ${i}`,
      unidadesVendidasPeriodo,
      stockFinalPeriodo,
      compraRecompraPeriodo: Math.round(compraRecompraPeriodo),
      ingresosPeriodo: Math.round(ingresosPeriodo),
      costoMercanciaVendidaPeriodo: Math.round(costoMercanciaVendidaPeriodo),
      costoReposicionPeriodo: Math.round(compraRecompraPeriodo),
      gastoOperativoPeriodo,
      utilidadContablePeriodo,
      flujoCajaPeriodo,
      gananciaNetaPeriodo: utilidadContablePeriodo,
      ahorroPeriodo,
      ahorroAcumulado: Math.round(ahorroAcumulado),
      fondoReinversionAcumulado: Math.round(fondoReinversionAcumulado),
      gananciaNetaAcumulada: Math.round(gananciaNetaAcumulada),
      flujoRecuperacionAcumulado: Math.round(flujoRecuperacionAcumulado),
      inversionRecuperada: flujoRecuperacionAcumulado >= 0,
    });
  }

  const unidadesTotalesVendidasHorizonte = estadoItems.reduce((s, st) => s + st.unidadesVendidasAcum, 0);
  const unidadesTotalesCompradasHorizonte = estadoItems.reduce((s, st) => s + st.unidadesCompradasAcum, 0);
  const stockFinalHorizonte = estadoItems.reduce((s, st) => (st.tipoItem === 'REVENTA' ? s + st.stockActual : s), 0);
  const valorInventarioFinalHorizonte = Math.round(
    estadoItems.reduce((s, st) => (st.tipoItem === 'REVENTA' ? s + st.stockActual * st.costoUnitario : s), 0)
  );

  const ingresosPorPeriodo = Math.round(ingresosTotalesHorizonte / numeroPeriodos);
  const costoReposicionPorPeriodo = Math.round(totalRecomprasHorizonte / numeroPeriodos);
  const gastoOperativoPorPeriodo = Math.round(gastosOperativosTotalesHorizonte / numeroPeriodos);
  const gananciaNetaPorPeriodo = Math.round(gananciaNetaAcumulada / numeroPeriodos);
  const ahorroPorPeriodo = Math.round(ahorroAcumulado / numeroPeriodos);

  const utilidadBrutaHorizonte = Math.round(ingresosTotalesHorizonte - costoMercanciaVendidaHorizonte);
  const margenBrutoPct =
    ingresosTotalesHorizonte > 0
      ? Number(((utilidadBrutaHorizonte / ingresosTotalesHorizonte) * 100).toFixed(2))
      : 0;

  const margenNetoPct =
    ingresosTotalesHorizonte > 0
      ? Number(((gananciaNetaAcumulada / ingresosTotalesHorizonte) * 100).toFixed(2))
      : 0;

  const gananciaTotalHorizonte = Math.round(gananciaNetaAcumulada);
  const ahorroTotalAcumulado = Math.round(ahorroAcumulado);
  const fondoReinversionFinal = Math.round(fondoReinversionAcumulado);
  const flujoCajaNetoHorizonte = Math.round(flujoCajaAcumuladoSinInvInicial - inversionInicialTotal);

  const remanenteDespuesAhorro = Math.max(0, gananciaTotalHorizonte - ahorroTotalAcumulado);
  const base6040 = escenario.aplicarRegla6040 ? remanenteDespuesAhorro : 0;
  const parteEmpresa60 = Math.round(base6040 * 0.6);
  const parteSocios40 = base6040 - parteEmpresa60;

  const roiHorizontePct =
    inversionInicialTotal > 0
      ? Number((((flujoCajaNetoHorizonte + valorInventarioFinalHorizonte) / inversionInicialTotal) * 100).toFixed(1))
      : 0;
  const indicePaybackMultiple =
    inversionInicialTotal > 0
      ? Number((((flujoCajaNetoHorizonte + inversionInicialTotal + valorInventarioFinalHorizonte) / inversionInicialTotal)).toFixed(2))
      : 0;

  return {
    inversionInicialTotal: Math.round(inversionInicialTotal),
    viabilidadLiquidez: liquidezDisponibleActual >= inversionInicialTotal,
    diferenciaLiquidez: Math.round(liquidezDisponibleActual - inversionInicialTotal),
    unidadesCompradasInicial,
    unidadesTotalesVendidasHorizonte,
    unidadesTotalesCompradasHorizonte,
    stockFinalHorizonte,
    valorInventarioFinalHorizonte,
    cantidadRecompras,
    gastoFijoContableBasePeriodo,
    ingresosPorPeriodo,
    costoReposicionPorPeriodo,
    gastoOperativoPorPeriodo,
    gananciaNetaPorPeriodo,
    margenBrutoPct,
    margenNetoPct,
    ahorroPorPeriodo,
    puntoEquilibrioPeriodos,
    ingresosTotalesHorizonte: Math.round(ingresosTotalesHorizonte),
    costoMercanciaVendidaHorizonte: Math.round(costoMercanciaVendidaHorizonte),
    utilidadBrutaHorizonte,
    gastoVariableHorizonte: Math.round(gastoVariableHorizonte),
    gastoFijoProrrateadoHorizonte: Math.round(gastoFijoProrrateadoHorizonte),
    gastosOperativosTotalesHorizonte: Math.round(gastosOperativosTotalesHorizonte),
    totalRecomprasHorizonte: Math.round(totalRecomprasHorizonte),
    gananciaTotalHorizonte,
    flujoCajaNetoHorizonte,
    ahorroTotalAcumulado,
    fondoReinversionFinal,
    remanenteDespuesAhorro,
    parteEmpresa60,
    parteSocios40,
    roiHorizontePct,
    indicePaybackMultiple,
    tablaPeriodos,
  };
}

/**
 * Simula las 3 estrategias de crecimiento sobre el mismo plan de compras y gastos
 * para ofrecer una matriz comparativa ejecutiva en pantalla y en PDF.
 */
export function compararEstrategiasEscenario(
  escenario: EscenarioSimulador,
  liquidezDisponibleActual: number,
  gastoRealMensualPuc51: number = 0
): ComparativaEstrategiaItem[] {
  const pctIncBase = Math.max(5, Number(escenario.porcentajeIncrementoPeriodo || 10));
  const pctReinvMax = Math.max(0, 100 - Math.max(0, Math.min(100, Number(escenario.porcentajeAhorro || 0))));
  const pctReinvBase = Math.min(pctReinvMax, Math.max(15, Number(escenario.porcentajeReinversionUtilidad || 35)));

  const variantes: Array<{
    estrategia: NonNullable<EscenarioSimulador['estrategiaCrecimiento']>;
    titulo: string;
    subtitulo: string;
    patch: Partial<EscenarioSimulador>;
  }> = [
    {
      estrategia: 'FIJA',
      titulo: 'Rotación Fija',
      subtitulo: 'Demanda constante por lote',
      patch: { estrategiaCrecimiento: 'FIJA', porcentajeIncrementoPeriodo: 0, porcentajeReinversionUtilidad: 0 },
    },
    {
      estrategia: 'CRECIMIENTO_VENTAS',
      titulo: 'Incremento Comercial',
      subtitulo: `+${pctIncBase}% ventas / período`,
      patch: {
        estrategiaCrecimiento: 'CRECIMIENTO_VENTAS',
        porcentajeIncrementoPeriodo: pctIncBase,
        porcentajeReinversionUtilidad: 0,
      },
    },
    {
      estrategia: 'REINVERSION_INCREMENTO',
      titulo: 'Bola de Nieve',
      subtitulo: `+${pctIncBase}% ventas + ${pctReinvBase}% reinversión`,
      patch: {
        estrategiaCrecimiento: 'REINVERSION_INCREMENTO',
        porcentajeIncrementoPeriodo: pctIncBase,
        porcentajeReinversionUtilidad: pctReinvBase,
      },
    },
  ];

  return variantes.map((v) => ({
    estrategia: v.estrategia,
    titulo: v.titulo,
    subtitulo: v.subtitulo,
    resultado: simularInversionYAhorro({ ...escenario, ...v.patch }, liquidezDisponibleActual, gastoRealMensualPuc51),
  }));
}

/**
 * Calcula la rentabilidad unitaria (Unit Economics) de cada ítem del escenario.
 */
export function analizarUnitEconomics(
  escenario: EscenarioSimulador,
  inversionTotal: number
): UnitEconomicsItem[] {
  return (escenario.items || []).map((it) => {
    const cant = Math.max(0, Number(it.cantidadCompra || 0));
    const costo = Math.max(0, Number(it.costoUnitarioCompra || 0));
    const extras = Math.max(0, Number(it.gastosAdicionalesCompra || 0));
    const precio = Math.max(0, Number(it.precioVentaUnidad || 0));
    const inversionInicial = Math.round(cant * costo + extras);
    const costoRealUnit = it.tipoItem === 'REVENTA' ? costo : 0;
    const margenUnitario = Math.round(precio - costoRealUnit);
    const margenPct = precio > 0 ? Number(((margenUnitario / precio) * 100).toFixed(1)) : 0;
    const participacionInversionPct =
      inversionTotal > 0 ? Number(((inversionInicial / inversionTotal) * 100).toFixed(1)) : 0;

    return {
      id: it.id,
      nombre: it.nombre,
      tipoItem: it.tipoItem,
      inversionInicial,
      costoUnitario: costo,
      precioVenta: precio,
      margenUnitario,
      margenPct,
      participacionInversionPct,
    };
  });
}

/**
 * Genera un dictamen financiero automático con alertas y recomendaciones ejecutivas.
 */
export function generarDictamenProyeccion(
  escenario: EscenarioSimulador,
  resultado: ResultadoSimuladorInversion,
  unitEconomics: UnitEconomicsItem[]
): DictamenProyeccion {
  const recomendaciones: string[] = [];

  if (!resultado.viabilidadLiquidez) {
    recomendaciones.push(
      `La liquidez actual no cubre la inversión inicial de $${resultado.inversionInicialTotal.toLocaleString('es-CO')}; falta respaldo de $${Math.abs(resultado.diferenciaLiquidez).toLocaleString('es-CO')} (aporte de socios o ajuste de lote).`
    );
  } else {
    recomendaciones.push(
      `Cobertura de liquidez favorable: tras ejecutar la inversión inicial queda un colchón operativo de $${resultado.diferenciaLiquidez.toLocaleString('es-CO')}.`
    );
  }

  if (resultado.puntoEquilibrioPeriodos !== null) {
    recomendaciones.push(
      `Recuperación de capital estimada en ${resultado.puntoEquilibrioPeriodos} períodos (${escenario.frecuencia.toLowerCase()}) con ${resultado.cantidadRecompras} recompra(s) de inventario.`
    );
  } else {
    recomendaciones.push(
      `El flujo de caja no alcanza a recuperar la inversión inicial dentro de ${escenario.numeroPeriodos} períodos; evalúa ampliar el horizonte o mejorar el margen.`
    );
  }

  const bajosMargen = unitEconomics.filter((u) => u.tipoItem === 'REVENTA' && u.margenPct < 20);
  if (bajosMargen.length > 0) {
    recomendaciones.push(
      `Revisar precio de venta en ${bajosMargen.map((b) => b.nombre).join(', ')} (margen bruto unitario menor al 20%).`
    );
  }

  if (resultado.valorInventarioFinalHorizonte > 0) {
    recomendaciones.push(
      `Al cierre del período ${escenario.numeroPeriodos} permanecen ${resultado.stockFinalHorizonte} unidades en bodega valorizadas al costo en $${resultado.valorInventarioFinalHorizonte.toLocaleString('es-CO')}.`
    );
  }

  let nivel: DictamenProyeccion['nivel'] = 'OPTIMO';
  let titulo = 'PROYECCIÓN FINANCIERA VIABLE Y RENTABLE';

  if (resultado.gananciaTotalHorizonte <= 0 || resultado.puntoEquilibrioPeriodos === null) {
    nivel = 'AJUSTAR';
    titulo = 'REQUIERE AJUSTE DE MARGEN, GASTOS U HORIZONTE';
  } else if (!resultado.viabilidadLiquidez || resultado.margenNetoPct < 10) {
    nivel = 'MODERADO';
    titulo = 'PROYECCIÓN VIABLE CON VIGILANCIA DE LIQUIDEZ Y MARGEN';
  }

  const resumen =
    `Sobre ${escenario.numeroPeriodos} períodos (${escenario.frecuencia}), el proyecto genera ventas por $${resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}, utilidad neta de $${resultado.gananciaTotalHorizonte.toLocaleString('es-CO')} (margen neto ${resultado.margenNetoPct}%), reserva de ahorro por $${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')} y un múltiplo de retorno total de ${resultado.indicePaybackMultiple}x (ROI ${resultado.roiHorizontePct}%).`;

  return { nivel, titulo, resumen, recomendaciones };
}
