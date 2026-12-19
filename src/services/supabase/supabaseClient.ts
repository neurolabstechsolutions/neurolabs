import { AppState, SupabaseConfig } from '../../types';

/**
 * Cliente REST ligero y nativo para Supabase PostgREST
 * Diseñado para operar en Electron / React sin dependencias externas
 */
export class SupabaseService {
  private static cleanUrl(url: string): string {
    return url.trim().replace(/\/+$/, '');
  }

  /**
   * Prueba la conexión a la instancia de Supabase
   */
  public static async testConnection(url: string, anonKey: string): Promise<{ ok: boolean; message: string; pingMs?: number }> {
    const baseUrl = this.cleanUrl(url);
    if (!baseUrl || !anonKey) {
      return { ok: false, message: 'URL o Clave Anon vacías.' };
    }

    const start = performance.now();
    try {
      // Consultamos la tabla empresa_config para verificar conectividad y permisos
      const resp = await fetch(`${baseUrl}/rest/v1/empresa_config?select=id&limit=1`, {
        method: 'GET',
        headers: {
          'apikey': anonKey.trim(),
          'Authorization': `Bearer ${anonKey.trim()}`,
        },
      });

      const pingMs = Math.round(performance.now() - start);

      if (resp.ok || resp.status === 200 || resp.status === 204) {
        return { ok: true, message: `Conexión exitosa con Supabase (${pingMs} ms). Base de datos activa y en línea.`, pingMs };
      } else {
        const errorText = await resp.text().catch(() => resp.statusText);
        if (resp.status === 401 && errorText.includes('permission denied')) {
          return { 
            ok: false, 
            message: `Servidor conectado (${pingMs} ms), pero falta otorgar permisos a las tablas. Ejecuta en tu SQL Editor: GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;` 
          };
        }
        return { ok: false, message: `Error ${resp.status}: ${errorText}` };
      }
    } catch (err: any) {
      return { ok: false, message: `No se pudo conectar a Supabase: ${err.message}` };
    }
  }

  /**
   * Sube todos los datos locales a Supabase (Push completo)
   */
  public static async pushAllData(config: SupabaseConfig, state: AppState): Promise<{ success: boolean; counts: Record<string, number>; error?: string }> {
    const baseUrl = this.cleanUrl(config.url);
    const key = config.anonKey.trim();
    const counts: Record<string, number> = {};

    const headers = {
      'apikey': key,
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates',
    };

    try {
      // 1. Empresa Config
      const empresaPayload = [{
        id: 'principal',
        razon_social: state.empresa.razonSocial,
        sigla: state.empresa.sigla,
        nit: state.empresa.nit,
        dv: state.empresa.dv,
        tipo_persona: state.empresa.tipoPersona,
        regimen: state.empresa.regimen,
        responsabilidad_fiscal: state.empresa.responsabilidadFiscal,
        direccion: state.empresa.direccion,
        ciudad: state.empresa.ciudad,
        departamento: state.empresa.departamento,
        codigo_municipio: state.empresa.codigoDaneMunicipio,
        telefono: state.empresa.telefono,
        correo: state.empresa.email,
        actividad_economica: state.empresa.actividadEconomicaCIIU,
        tarifa_ica: 5.4,
        datos: state.empresa,
      }];
      await this.upsertTable(baseUrl, headers, 'empresa_config', empresaPayload);
      counts['empresa_config'] = 1;

      // 2. DIAN Config
      const dianPayload = [{
        id: 'principal',
        ambiente: state.dianConfig.ambiente,
        prefijo: state.dianConfig.prefijo,
        rango_desde: state.dianConfig.rangoDesde,
        rango_hasta: state.dianConfig.rangoHasta,
        consecutivo_actual: state.dianConfig.consecutivoActual,
        numero_resolucion: state.dianConfig.resolucionNumero,
        fecha_resolucion: state.dianConfig.resolucionFecha,
        vigencia_hasta: state.dianConfig.resolucionFechaHasta,
        clave_tecnica: state.dianConfig.claveTecnica,
        software_id: state.dianConfig.softwareId,
        pin_software: state.dianConfig.softwarePin,
        usar_simulador: state.dianConfig.usarSimuladorDian,
        datos: state.dianConfig,
      }];
      await this.upsertTable(baseUrl, headers, 'dian_config', dianPayload);
      counts['dian_config'] = 1;

      const tercerosIdsValidos = new Set((state.terceros || []).map(t => t.id));
      const facturasIdsValidos = new Set((state.facturas || []).map(f => f.id));
      const comprasIdsValidos = new Set((state.compras || []).map(c => c.id));

      // 3. Terceros
      if (state.terceros.length > 0) {
        const payload = state.terceros.map(t => ({
          id: t.id,
          tipo_documento: t.tipoDocumento || '31',
          numero_documento: t.numeroDocumento || '',
          dv: t.dv || '0',
          nombre_razon_social: t.razonSocial || '',
          nombre_comercial: t.nombreComercial || t.razonSocial || '',
          tipo_persona: t.tipoPersona || '1',
          regimen: t.regimen || '48',
          tipo_tercero: t.esCliente ? 'CLIENTE' : t.esProveedor ? 'PROVEEDOR' : 'TERCERO',
          direccion: t.direccion || '',
          ciudad: t.ciudad || '',
          departamento: t.departamento || '',
          correo: t.email || '',
          telefono: t.telefono || '',
          datos: t,
        }));
        await this.upsertTable(baseUrl, headers, 'terceros', payload);
        counts['terceros'] = payload.length;
      }

      // 4. Productos
      if (state.productos.length > 0) {
        const payload = state.productos.map(p => ({
          id: p.id,
          codigo: p.codigo || '',
          nombre: p.nombre || '',
          descripcion: p.descripcion || '',
          tipo: p.esServicio ? 'SERVICIO' : 'PRODUCTO',
          precio_unitario: Number(p.precioVenta || 0),
          costo_unitario: Number(p.precioCosto || 0),
          tarifa_iva: Number(p.tarifaIva || 0),
          cuenta_ingreso_puc: p.cuentaContableIngreso || '4175',
          cuenta_costo_puc: p.cuentaContableCosto || '6135',
          stock_actual: Number(p.stockActual || 0),
          unidad_medida: p.unidadMedida || '94',
          datos: p,
        }));
        await this.upsertTable(baseUrl, headers, 'productos', payload);
        counts['productos'] = payload.length;
      }

      // 5. Facturas
      if (state.facturas.length > 0) {
        const payload = state.facturas.map(f => ({
          id: f.id,
          numero_completo: f.numeroCompleto || '',
          prefijo: f.prefijo || '',
          numero: Number(f.numero || 0),
          fecha: f.fecha,
          hora: f.hora || '08:00:00',
          fecha_vencimiento: f.fechaVencimiento || f.fecha,
          tercero_id: f.clienteId && tercerosIdsValidos.has(f.clienteId) ? f.clienteId : null,
          cliente_nombre: f.cliente?.razonSocial || '',
          cliente_nit: f.cliente?.numeroDocumento || '',
          subtotal: Number(f.subtotal || 0),
          total_descuentos: Number(f.descuentos || 0),
          total_iva: Number(f.totalIva || 0),
          total_retefuente: Number(f.reteFuenteValor || 0),
          total_reteica: Number(f.reteIcaValor || 0),
          total_pagar: Number(f.totalPagar || 0),
          saldo_pendiente: Number(f.saldoPendiente ?? f.totalPagar ?? 0),
          cufe: f.cufe || '',
          qr_url: f.qrUrl || '',
          estado_dian: f.estadoDian || 'BORRADOR',
          forma_pago: f.formaPago || '1',
          medio_pago: f.medioPago || '10',
          items: Array.isArray(f.detalles) ? f.detalles : [],
          xml_ubl: f.xmlUbl || '',
          xml_firmado: f.xmlFirmado || '',
          asiento_id: f.asientoContableId || '',
        }));
        await this.upsertTable(baseUrl, headers, 'facturas', payload);
        counts['facturas'] = payload.length;
      }

      // 6. Notas Crédito
      if (state.notasCredito.length > 0) {
        const payload = state.notasCredito.map(nc => ({
          id: nc.id,
          numero_completo: nc.numeroCompleto,
          fecha: nc.fecha,
          hora: nc.hora,
          factura_id: nc.facturaId,
          factura_numero: nc.facturaNumero,
          factura_cufe: nc.facturaCufe,
          cude: nc.cude || '',
          cliente_nombre: nc.cliente?.razonSocial || '',
          cliente_nit: nc.cliente?.numeroDocumento || '',
          motivo_codigo: nc.motivoCodigo,
          motivo_descripcion: nc.motivoDescripcion,
          subtotal: nc.subtotal,
          total_iva: nc.totalIva,
          total: nc.total,
          estado_dian: nc.estadoDian,
          xml_ubl: nc.xmlUbl || '',
          asiento_id: nc.asientoContableId || '',
        }));
        await this.upsertTable(baseUrl, headers, 'notas_credito', payload);
        counts['notas_credito'] = payload.length;
      }

      // 7. Notas Débito
      if (state.notasDebito && state.notasDebito.length > 0) {
        const payload = state.notasDebito.map(nd => ({
          id: nd.id,
          numero_completo: nd.numeroCompleto,
          fecha: nd.fecha,
          hora: nd.hora,
          factura_id: nd.facturaId,
          factura_numero: nd.facturaNumero,
          factura_cufe: nd.facturaCufe,
          cude: nd.cude || '',
          cliente_nombre: nd.cliente?.razonSocial || '',
          cliente_nit: nd.cliente?.numeroDocumento || '',
          motivo_codigo: nd.motivoCodigo,
          motivo_descripcion: nd.motivoDescripcion,
          concepto_cobro: nd.conceptoCobro,
          subtotal: nd.subtotal,
          total_iva: nd.totalIva,
          total: nd.total,
          estado_dian: nd.estadoDian,
          xml_ubl: nd.xmlUbl || '',
          asiento_id: nd.asientoContableId || '',
        }));
        await this.upsertTable(baseUrl, headers, 'notas_debito', payload);
        counts['notas_debito'] = payload.length;
      }

      // 8. Compras
      if (state.compras.length > 0) {
        const payload = state.compras.map(c => ({
          id: c.id,
          proveedor_id: c.proveedorId && tercerosIdsValidos.has(c.proveedorId) ? c.proveedorId : null,
          proveedor_nombre: c.proveedor?.razonSocial || '',
          proveedor_nit: c.proveedor?.numeroDocumento || '',
          numero_factura_proveedor: c.numeroFacturaProveedor || '',
          cufe_proveedor: '',
          fecha: c.fecha,
          fecha_vencimiento: c.fechaVencimiento || c.fecha,
          descripcion: c.concepto || '',
          cuenta_gasto_puc: c.cuentaGastoPuc || '519530',
          subtotal: Number(c.subtotal || 0),
          iva_porcentaje: Number(c.ivaPorcentaje || 0),
          iva_valor: Number(c.ivaValor || 0),
          retefuente_porcentaje: Number(c.reteFuentePorcentaje || 0),
          retefuente_valor: Number(c.reteFuenteValor || 0),
          reteica_porcentaje: Number(c.reteIcaPorcentaje || 0),
          reteica_valor: Number(c.reteIcaValor || 0),
          total_pagar: Number(c.totalPagar || 0),
          saldo_pendiente: Number(c.saldoPendiente ?? c.totalPagar ?? 0),
          estado_pago: c.estadoPago || 'PENDIENTE',
          asiento_id: c.asientoContableId || '',
        }));
        await this.upsertTable(baseUrl, headers, 'compras', payload);
        counts['compras'] = payload.length;
      }

      // 9. Asientos Contables (evitando colisión 23505 en numero único + llaves estrictas PGRST102)
      if (state.asientos.length > 0) {
        const cloudAsientos: Array<{ id: string; numero: number }> = await fetch(
          `${baseUrl}/rest/v1/asientos_contables?select=id,numero`,
          {
            headers: {
              'apikey': key,
              'Authorization': `Bearer ${key}`,
            },
          }
        )
          .then(r => (r.ok ? r.json() : []))
          .catch(() => []);

        const cloudNumToId = new Map<number, string>();
        let maxNum = 0;
        if (Array.isArray(cloudAsientos)) {
          cloudAsientos.forEach(ca => {
            const n = Number(ca.numero || 0);
            if (n > 0) {
              cloudNumToId.set(n, ca.id);
              if (n > maxNum) maxNum = n;
            }
          });
        }
        state.asientos.forEach(a => {
          const n = Number(a.numero || 0);
          if (n > maxNum) maxNum = n;
        });

        const usadosEnBatch = new Set<number>();
        const payload = state.asientos.map((a, idx) => {
          let num = Number(a.numero || idx + 1);
          const ownerInCloud = cloudNumToId.get(num);
          if (usadosEnBatch.has(num) || (ownerInCloud && ownerInCloud !== a.id)) {
            num = ++maxNum;
          }
          usadosEnBatch.add(num);
          return {
            id: a.id,
            numero: num,
            fecha: a.fecha,
            tipo_comprobante: a.tipoComprobante || 'DIA',
            concepto: a.concepto || 'Movimiento contable',
            origen_tipo: a.origenTipo || 'MANUAL',
            origen_id: a.origenId ?? null,
            lineas: Array.isArray(a.lineas) ? a.lineas : [],
            total_debito: Number(a.totalDebito || 0),
            total_credito: Number(a.totalCredito || 0),
            balanceado: a.balanceado !== false,
          };
        });
        await this.upsertTable(baseUrl, headers, 'asientos_contables', payload);
        counts['asientos_contables'] = payload.length;
      }

      // 10. Empleados (llaves estrictas para evitar PGRST102)
      if (state.empleados.length > 0) {
        const payload = state.empleados.map(e => ({
          id: e.id,
          tipo_documento: e.tipoDocumento || '13',
          numero_documento: e.numeroDocumento || '',
          nombre: e.nombres || '',
          apellidos: e.apellidos || '',
          cargo: e.cargo || '',
          salario_base: Number(e.salarioBaseMensual || 0),
          auxilio_transporte: Boolean(e.aplicaAuxilioTransporte),
          tipo_contrato: e.tipoContrato || 'INDEFINIDO',
          clase_riesgo_arl: e.claseRiesgoArl || '1',
          fecha_ingreso: e.fechaIngreso || null,
          banco: e.banco || '',
          tipo_cuenta: 'AHORROS',
          numero_cuenta: e.cuentaBancaria || '',
          datos: e,
        }));
        await this.upsertTable(baseUrl, headers, 'empleados', payload);
        counts['empleados'] = payload.length;
      }

      // 11. Movimientos de Tesorería (validando FKs contra terceros, facturas y compras)
      if (state.movimientosTesoreria.length > 0) {
        const payload = state.movimientosTesoreria.map(m => ({
          id: m.id,
          tipo: m.tipo,
          clasificacion_dian: m.clasificacionDian || 'NO_OPERACIONAL_INTERNO',
          consecutivo_tipo: m.consecutivoTipo || null,
          numero: Number(m.numero || 0),
          fecha: m.fecha,
          tercero_id: m.terceroId && tercerosIdsValidos.has(m.terceroId) ? m.terceroId : null,
          tercero_nombre: m.terceroNombre || '',
          cuenta_bancaria_o_caja: m.cuentaBancariaOCaja || '110505',
          cuenta_contrapartida: m.cuentaContrapartida || null,
          motivo_ingreso: m.motivoIngreso || null,
          forma_pago: m.formaPago || 'Efectivo',
          valor: Number(m.valor || 0),
          concepto: m.concepto || '',
          factura_afectada_id: m.facturaAfectadaId && facturasIdsValidos.has(m.facturaAfectadaId) ? m.facturaAfectadaId : null,
          compra_afectada_id: m.compraAfectadaId && comprasIdsValidos.has(m.compraAfectadaId) ? m.compraAfectadaId : null,
          asiento_id: m.asientoId || null,
          soporte_url: m.soporteUrl || null,
          soporte_nombre: m.soporteNombre || null,
          es_caja_menor: Boolean(m.esCajaMenor),
          es_aporte_especie: Boolean(m.esAporteEspecie),
          descripcion_activo_especie: m.descripcionActivoEspecie || null,
          tarjeta_profesional: m.tarjetaProfesional || null,
          documento_beneficiario: m.documentoBeneficiario || null,
          porcentaje_retefuente: Number(m.porcentajeRetefuente || 0),
          valor_retefuente: Number(m.valorRetefuente || 0),
          valor_neto_pagado: Number(m.valorNetoPagado ?? m.valor),
          proyecto_inversion_id: m.proyectoInversionId || null,
        }));
        await this.upsertTable(baseUrl, headers, 'movimientos_tesoreria', payload);
        counts['movimientos_tesoreria'] = payload.length;
      }

      // 12. Fondo de Caja Menor (Parámetros y Custodio Oficial)
      if (state.fondoCajaMenor) {
        const payload = [{
          id: 'principal',
          monto_fijo: state.fondoCajaMenor.montoFijo || 0,
          responsable_nombre: state.fondoCajaMenor.responsableNombre || '',
          responsable_documento: state.fondoCajaMenor.responsableDocumento || '',
          cuenta_puc: state.fondoCajaMenor.cuentaPuc || '110510',
          activo: Boolean(state.fondoCajaMenor.activo),
          fecha_apertura: state.fondoCajaMenor.fechaApertura || null,
          datos: state.fondoCajaMenor,
        }];
        await this.upsertTable(baseUrl, headers, 'fondo_caja_menor', payload);
        counts['fondo_caja_menor'] = 1;
      }

      // 13. Vales de Gasto de Caja Menor
      if (state.gastosCajaMenor && state.gastosCajaMenor.length > 0) {
        const payload = state.gastosCajaMenor.map(g => ({
          id: g.id,
          numero_vale: g.numeroVale,
          fecha: g.fecha,
          proveedor: g.proveedor,
          proveedor_documento: g.proveedorDocumento || null,
          es_no_obligado_facturar: g.esNoObligadoFacturar !== false,
          documento_soporte_id: g.documentoSoporteId || null,
          tarjeta_profesional: g.tarjetaProfesional || null,
          concepto: g.concepto,
          cuenta_gasto_puc: g.cuentaGastoPuc,
          valor: g.valor,
          soporte_url: g.soporteUrl || null,
          soporte_nombre: g.soporteNombre || null,
          estado: g.estado,
          fecha_legalizacion: g.fechaLegalizacion || null,
          reembolso_id: g.reembolsoId || null,
        }));
        await this.upsertTable(baseUrl, headers, 'gastos_caja_menor', payload);
        counts['gastos_caja_menor'] = payload.length;
      }

      // 14. Libro de Accionistas & Capital Social
      if (state.accionistas && state.accionistas.length > 0) {
        const payload = state.accionistas.map(a => ({
          id: a.id,
          nombre_completo: a.nombreCompleto,
          tipo_documento: a.tipoDocumento,
          numero_documento: a.numeroDocumento,
          domicilio: a.domicilio,
          acciones: a.acciones,
          valor_nominal: a.valorNominal,
          valor_pagado: a.valorPagado,
          saldo_pendiente: a.saldoPendiente,
          porcentaje_participacion: a.porcentajeParticipacion,
          cargo_representacion: a.cargoRepresentacion || null,
          fecha_ingreso: a.fechaIngreso || null,
        }));
        await this.upsertTable(baseUrl, headers, 'accionistas', payload);
        counts['accionistas'] = payload.length;
      }

      // 15. Documentos Soporte (No Obligados a Facturar)
      if (state.documentosSoporte && state.documentosSoporte.length > 0) {
        const payload = state.documentosSoporte.map(d => ({
          id: d.id,
          numero_completo: d.numeroCompleto || '',
          fecha: d.fecha,
          proveedor_id: d.proveedorId && tercerosIdsValidos.has(d.proveedorId) ? d.proveedorId : null,
          proveedor_nombre: d.proveedor?.razonSocial || '',
          proveedor_nit: d.proveedor?.numeroDocumento || '',
          descripcion_servicio: d.descripcionServicio,
          cuenta_gasto_puc: d.cuentaGastoPuc,
          valor_bruto: d.valorBruto,
          porcentaje_retefuente: d.porcentajeReteFuente,
          valor_retefuente: d.valorReteFuente,
          valor_neto_pagar: d.valorNetoPagar,
          cuds: d.cuds || null,
          estado_dian: d.estadoDian,
          xml_ubl: d.xmlUbl || null,
          asiento_id: d.asientoContableId || null,
          datos: d,
        }));
        await this.upsertTable(baseUrl, headers, 'documentos_soporte', payload);
        counts['documentos_soporte'] = payload.length;
      }

      // 16. Ingresos Rápidos / Participación (%) & Proyectos
      if (state.ventasRapidas && state.ventasRapidas.length > 0) {
        const payload = state.ventasRapidas.map(v => ({
          id: v.id,
          numero_ticket: v.numeroTicket,
          fecha: v.fecha,
          hora: v.hora,
          concepto: v.concepto,
          cantidad: v.cantidad,
          valor_unitario: v.valorUnitario,
          valor_base_venta: Number(v.valorBaseVenta ?? v.total),
          porcentaje_participacion: Number(v.porcentajeParticipacion ?? 100),
          reportable_dian: Boolean(v.reportableDian),
          cuenta_ingreso_puc: v.cuentaIngresoPuc || '429505',
          tarifa_iva: v.tarifaIva,
          iva_valor: v.ivaValor,
          total: v.total,
          cuenta_destino_puc: v.cuentaDestinoPuc,
          estado: v.estado,
          factura_consolidada_id: v.facturaConsolidadaId || null,
          factura_consolidada_numero: v.facturaConsolidadaNumero || null,
          asiento_id: v.asientoId || null,
          proyecto_inversion_id: v.proyectoInversionId || null,
          porcentaje_ahorro_aplicado: Number(v.porcentajeAhorroAplicado ?? 0),
        }));
        await this.upsertTable(baseUrl, headers, 'ventas_rapidas', payload);
        counts['ventas_rapidas'] = payload.length;
      }

      // 17. Proyectos / Metas de Inversión, Compras y Ahorro
      if (state.escenariosSimulador && state.escenariosSimulador.length > 0) {
        const payload = state.escenariosSimulador.map(p => ({
          id: p.id,
          nombre: p.nombre,
          fecha_creacion: p.fechaCreacion,
          frecuencia: p.frecuencia,
          numero_periodos: p.numeroPeriodos,
          gasto_operativo_periodo: p.gastoOperativoPeriodo,
          porcentaje_ahorro: p.porcentajeAhorro,
          aplicar_regla_6040: Boolean(p.aplicarRegla6040),
          items: p.items || [],
          datos: p,
        }));
        await this.upsertTable(baseUrl, headers, 'proyectos_inversion', payload);
        counts['proyectos_inversion'] = payload.length;
      }

      // 18. Actas de Asamblea General de Accionistas & Peritaje Forense
      if (state.actasAsamblea && state.actasAsamblea.length > 0) {
        const payload = state.actasAsamblea.map(a => ({
          id: a.id,
          numero_acta: a.numeroActa,
          tipo_reunion: a.tipoReunion,
          fecha: a.fecha,
          hora: a.hora,
          ciudad: a.ciudad,
          presidente_nombre: a.presidenteNombre,
          secretario_nombre: a.secretarioNombre,
          contador_nombre: a.contadorNombre || null,
          tarjeta_profesional_contador: a.tarjetaProfesionalContador || null,
          quorum_pct: Number(a.quorumPct || 100),
          puntaje_integridad_pct: Number(a.puntajeIntegridadPct || 100),
          dictamen_general: a.dictamenGeneral,
          utilidad_neta_distribuible: Number(a.utilidadNetaDistribuible || 0),
          liquidez_neta_disponible: Number(a.liquidezNetaDisponible || 0),
          porcentaje_empresa: Number(a.porcentajeEmpresa || 60),
          porcentaje_socios: Number(a.porcentajeSocios || 40),
          observaciones: a.observaciones || null,
          datos: a,
        }));
        await this.upsertTable(baseUrl, headers, 'actas_asamblea', payload);
        counts['actas_asamblea'] = payload.length;
      }

      return { success: true, counts };
    } catch (err: any) {
      console.error('Error al subir datos a Supabase:', err);
      return { success: false, counts, error: err.message };
    }
  }

  /**
   * Descarga todos los datos de Supabase para llenar la base de datos local (Pull completo)
   */
  public static async pullAllData(config: SupabaseConfig): Promise<{ success: boolean; data?: Partial<AppState>; error?: string }> {
    const baseUrl = this.cleanUrl(config.url);
    const key = config.anonKey.trim();

    const headers = {
      'apikey': key,
      'Authorization': `Bearer ${key}`,
    };

    try {
      const [
        resTerceros, 
        resProductos,
        resMovimientos,
        resFondo,
        resGastos,
        resAccionistas,
        resCompras,
        resFacturas,
        resAsientos,
        resEmpleados,
        resDocsSoporte,
        resVentasRapidas,
        resProyectos,
        resActas
      ] = await Promise.all([
        fetch(`${baseUrl}/rest/v1/terceros?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/productos?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/movimientos_tesoreria?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/fondo_caja_menor?select=*&limit=1`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/gastos_caja_menor?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/accionistas?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/compras?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/facturas?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/asientos_contables?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/empleados?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/documentos_soporte?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/ventas_rapidas?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/proyectos_inversion?select=*`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`${baseUrl}/rest/v1/actas_asamblea?select=*`, { headers }).then(r => r.json()).catch(() => []),
      ]);

      const partial: Partial<AppState> = {};

      if (Array.isArray(resTerceros) && resTerceros.length > 0) {
        partial.terceros = resTerceros.map(row => row.datos || {
          id: row.id,
          tipoDocumento: row.tipo_documento,
          numeroDocumento: row.numero_documento,
          dv: row.dv,
          razonSocial: row.nombre_razon_social,
          nombreComercial: row.nombre_comercial,
          tipoPersona: row.tipo_persona,
          regimen: row.regimen,
          esCliente: row.tipo_tercero === 'CLIENTE' || row.tipo_tercero === 'AMBOS',
          esProveedor: row.tipo_tercero === 'PROVEEDOR' || row.tipo_tercero === 'AMBOS',
          direccion: row.direccion,
          ciudad: row.ciudad,
          codigoDaneMunicipio: '47745',
          departamento: row.departamento,
          codigoDaneDepartamento: '47',
          telefono: row.telefono,
          email: row.correo,
          emailFacturacion: row.correo,
          responsabilidadFiscal: 'R-99-PN',
        });
      }

      if (Array.isArray(resProductos) && resProductos.length > 0) {
        partial.productos = resProductos.map(row => row.datos || {
          id: row.id,
          codigo: row.codigo,
          nombre: row.nombre,
          descripcion: row.descripcion,
          unidadMedida: row.unidad_medida || '94',
          precioVenta: Number(row.precio_unitario),
          precioCosto: Number(row.costo_unitario),
          stockActual: row.stock_actual || 0,
          stockMinimo: 1,
          tarifaIva: Number(row.tarifa_iva || 19),
          porcentajeReteFuente: 2.5,
          porcentajeReteIca: 0.0054,
          cuentaContableIngreso: row.cuenta_ingreso_puc || '4175',
          cuentaContableInventario: '1435',
          cuentaContableCosto: row.cuenta_costo_puc || '6135',
          esServicio: row.tipo === 'SERVICIO',
        });
      }

      if (Array.isArray(resMovimientos) && resMovimientos.length > 0) {
        partial.movimientosTesoreria = resMovimientos.map(row => ({
          id: row.id,
          tipo: row.tipo,
          clasificacionDian: row.clasificacion_dian || undefined,
          consecutivoTipo: row.consecutivo_tipo || undefined,
          numero: row.numero,
          fecha: row.fecha,
          terceroId: row.tercero_id,
          terceroNombre: row.tercero_nombre,
          cuentaBancariaOCaja: row.cuenta_bancaria_o_caja,
          cuentaContrapartida: row.cuenta_contrapartida,
          motivoIngreso: row.motivo_ingreso,
          formaPago: row.forma_pago,
          valor: Number(row.valor),
          concepto: row.concepto,
          facturaAfectadaId: row.factura_afectada_id,
          compraAfectadaId: row.compra_afectada_id,
          asientoId: row.asiento_id,
          soporteUrl: row.soporte_url,
          soporteNombre: row.soporte_nombre,
          esCajaMenor: Boolean(row.es_caja_menor),
          esAporteEspecie: Boolean(row.es_aporte_especie),
          descripcionActivoEspecie: row.descripcion_activo_especie || undefined,
          tarjetaProfesional: row.tarjeta_profesional || undefined,
          documentoBeneficiario: row.documento_beneficiario || undefined,
          porcentajeRetefuente: row.porcentaje_retefuente ? Number(row.porcentaje_retefuente) : undefined,
          valorRetefuente: row.valor_retefuente ? Number(row.valor_retefuente) : undefined,
          valorNetoPagado: row.valor_neto_pagado ? Number(row.valor_neto_pagado) : undefined,
          proyectoInversionId: row.proyecto_inversion_id || undefined,
        }));
      }

      if (Array.isArray(resFondo) && resFondo.length > 0 && resFondo[0].monto_fijo > 0) {
        const f = resFondo[0];
        partial.fondoCajaMenor = f.datos || {
          montoFijo: Number(f.monto_fijo),
          responsableNombre: f.responsable_nombre,
          responsableDocumento: f.responsable_documento,
          cuentaPuc: f.cuenta_puc || '110510',
          activo: Boolean(f.activo),
          fechaApertura: f.fecha_apertura,
        };
      }

      if (Array.isArray(resGastos) && resGastos.length > 0) {
        partial.gastosCajaMenor = resGastos.map(row => ({
          id: row.id,
          numeroVale: row.numero_vale,
          fecha: row.fecha,
          proveedor: row.proveedor,
          proveedorDocumento: row.proveedor_documento || undefined,
          esNoObligadoFacturar: row.es_no_obligado_facturar !== false,
          documentoSoporteId: row.documento_soporte_id || undefined,
          tarjetaProfesional: row.tarjeta_profesional || undefined,
          concepto: row.concepto,
          cuentaGastoPuc: row.cuenta_gasto_puc,
          valor: Number(row.valor),
          soporteUrl: row.soporte_url,
          soporteNombre: row.soporte_nombre,
          estado: row.estado,
          fechaLegalizacion: row.fecha_legalizacion,
          reembolsoId: row.reembolso_id,
        }));
      }

      if (Array.isArray(resAccionistas) && resAccionistas.length > 0) {
        partial.accionistas = resAccionistas.map(row => ({
          id: row.id,
          nombreCompleto: row.nombre_completo,
          tipoDocumento: row.tipo_documento,
          numeroDocumento: row.numero_documento,
          domicilio: row.domicilio,
          acciones: Number(row.acciones),
          valorNominal: Number(row.valor_nominal),
          valorPagado: Number(row.valor_pagado),
          saldoPendiente: Number(row.saldo_pendiente),
          porcentajeParticipacion: Number(row.porcentaje_participacion),
          cargoRepresentacion: row.cargo_representacion,
          fechaIngreso: row.fecha_ingreso,
        }));
      }

      if (Array.isArray(resCompras) && resCompras.length > 0) {
        partial.compras = resCompras
          .filter(row => row.id !== 'comp-1' && row.numero_factura_proveedor !== 'AWS-2026-9812')
          .map(row => ({
          id: row.id,
          numeroFacturaProveedor: row.numero_factura_proveedor,
          fecha: row.fecha,
          fechaVencimiento: row.fecha_vencimiento,
          proveedorId: row.proveedor_id,
          proveedor: {
            id: row.proveedor_id || 'tercero-prov',
            tipoDocumento: '31',
            numeroDocumento: row.proveedor_nit || '',
            dv: '0',
            tipoPersona: '1',
            razonSocial: row.proveedor_nombre || '',
            esCliente: false,
            esProveedor: true,
            direccion: '',
            ciudad: '',
            codigoDaneMunicipio: '',
            departamento: '',
            codigoDaneDepartamento: '',
            telefono: '',
            email: '',
            emailFacturacion: '',
            responsabilidadFiscal: 'R-99-PN',
            regimen: '48',
          },
          concepto: row.descripcion || '',
          cuentaGastoPuc: row.cuenta_gasto_puc || '513550',
          subtotal: Number(row.subtotal),
          ivaPorcentaje: Number(row.iva_porcentaje || 0),
          ivaValor: Number(row.iva_valor || 0),
          reteFuentePorcentaje: Number(row.retefuente_porcentaje || 0),
          reteFuenteValor: Number(row.retefuente_valor || 0),
          reteIcaPorcentaje: Number(row.reteica_porcentaje || 0),
          reteIcaValor: Number(row.reteica_valor || 0),
          totalPagar: Number(row.total_pagar),
          saldoPendiente: Number(row.saldo_pendiente),
          estadoPago: row.estado_pago || 'PENDIENTE',
          asientoContableId: row.asiento_id,
        }));
      }

      if (Array.isArray(resFacturas) && resFacturas.length > 0) {
        partial.facturas = resFacturas.map(row => ({
          id: row.id,
          tipoDocumento: '01' as const,
          numeroCompleto: row.numero_completo,
          prefijo: row.prefijo,
          numero: Number(row.numero),
          fecha: row.fecha,
          hora: row.hora || '08:00:00',
          fechaVencimiento: row.fecha_vencimiento || row.fecha,
          clienteId: row.tercero_id,
          cliente: {
            id: row.tercero_id || 'tercero-cli',
            tipoDocumento: '31',
            numeroDocumento: row.cliente_nit || '',
            dv: '0',
            tipoPersona: '1',
            razonSocial: row.cliente_nombre || '',
            esCliente: true,
            esProveedor: false,
            direccion: '',
            ciudad: '',
            codigoDaneMunicipio: '',
            departamento: '',
            codigoDaneDepartamento: '',
            telefono: '',
            email: '',
            emailFacturacion: '',
            responsabilidadFiscal: 'R-99-PN',
            regimen: '48',
          },
          detalles: Array.isArray(row.items) ? row.items : [],
          subtotal: Number(row.subtotal),
          descuentos: Number(row.total_descuentos || 0),
          baseGravableIva: Number(row.subtotal),
          totalIva: Number(row.total_iva),
          reteFuentePorcentaje: 0,
          reteFuenteValor: Number(row.total_retefuente || 0),
          reteIcaPorcentaje: 0,
          reteIcaValor: Number(row.total_reteica || 0),
          reteIvaValor: 0,
          totalPagar: Number(row.total_pagar),
          saldoPendiente: Number(row.saldo_pendiente),
          estadoCobro: (Number(row.saldo_pendiente) === 0 ? 'PAGADA' : 'PENDIENTE') as any,
          plazoDias: 0,
          formaPago: row.forma_pago || '1',
          medioPago: row.medio_pago || '10',
          estadoDian: row.estado_dian || 'ACEPTADA',
          cufe: row.cufe,
          qrUrl: row.qr_url,
          xmlUbl: row.xml_ubl,
          xmlFirmado: row.xml_firmado,
          asientoContableId: row.asiento_id,
        }));
      }

      if (Array.isArray(resAsientos) && resAsientos.length > 0) {
        partial.asientos = resAsientos.map(row => ({
          id: row.id,
          numero: Number(row.numero),
          fecha: row.fecha,
          tipoComprobante: row.tipo_comprobante,
          concepto: row.concepto,
          origenTipo: row.origen_tipo,
          origenId: row.origen_id,
          lineas: Array.isArray(row.lineas) ? row.lineas : [],
          totalDebito: Number(row.total_debito),
          totalCredito: Number(row.total_credito),
          balanceado: Boolean(row.balanceado),
        }));
      }

      if (Array.isArray(resEmpleados) && resEmpleados.length > 0) {
        partial.empleados = resEmpleados.map(row => row.datos || {
          id: row.id,
          tipoDocumento: row.tipo_documento,
          numeroDocumento: row.numero_documento,
          nombres: row.nombre,
          apellidos: row.apellidos || '',
          cargo: row.cargo,
          salarioBaseMensual: Number(row.salario_base),
          aplicaAuxilioTransporte: Boolean(row.auxilio_transporte),
          tipoContrato: row.tipo_contrato,
          claseRiesgoArl: row.clase_riesgo_arl,
          fechaIngreso: row.fecha_ingreso,
          banco: row.banco || 'Bancolombia',
          cuentaBancaria: row.numero_cuenta || '',
        });
      }

      if (Array.isArray(resDocsSoporte) && resDocsSoporte.length > 0) {
        partial.documentosSoporte = resDocsSoporte.map((row: any) => row.datos || {
          id: row.id,
          prefijo: 'DS',
          numero: Number(String(row.numero_completo || '1').split('-')[1] || 1),
          numeroCompleto: row.numero_completo,
          fecha: row.fecha,
          proveedorId: row.proveedor_id,
          proveedor: {
            id: row.proveedor_id || 'tercero-no-obl',
            tipoDocumento: '13',
            numeroDocumento: row.proveedor_nit || '',
            dv: '0',
            tipoPersona: '2',
            razonSocial: row.proveedor_nombre || '',
            esCliente: false,
            esProveedor: true,
            direccion: '',
            ciudad: '',
            codigoDaneMunicipio: '47745',
            departamento: '',
            codigoDaneDepartamento: '47',
            telefono: '',
            email: '',
            emailFacturacion: '',
            responsabilidadFiscal: 'R-99-PN',
            regimen: '49',
          },
          descripcionServicio: row.descripcion_servicio,
          cuentaGastoPuc: row.cuenta_gasto_puc || '513530',
          valorBruto: Number(row.valor_bruto),
          porcentajeReteFuente: Number(row.porcentaje_retefuente || 0),
          valorReteFuente: Number(row.valor_retefuente || 0),
          valorNetoPagar: Number(row.valor_neto_pagar),
          cuds: row.cuds,
          xmlUbl: row.xml_ubl,
          estadoDian: row.estado_dian || 'ACEPTADA',
          asientoContableId: row.asiento_id,
        });
      }

      if (Array.isArray(resVentasRapidas) && resVentasRapidas.length > 0) {
        partial.ventasRapidas = resVentasRapidas.map((row: any) => ({
          id: row.id,
          numeroTicket: Number(row.numero_ticket),
          fecha: row.fecha,
          hora: row.hora,
          concepto: row.concepto,
          cantidad: Number(row.cantidad),
          valorUnitario: Number(row.valor_unitario),
          valorBaseVenta: row.valor_base_venta ? Number(row.valor_base_venta) : undefined,
          porcentajeParticipacion: row.porcentaje_participacion ? Number(row.porcentaje_participacion) : 100,
          reportableDian: Boolean(row.reportable_dian),
          cuentaIngresoPuc: row.cuenta_ingreso_puc || '429505',
          tarifaIva: Number(row.tarifa_iva || 0),
          ivaValor: Number(row.iva_valor || 0),
          total: Number(row.total),
          cuentaDestinoPuc: row.cuenta_destino_puc || '110510',
          estado: row.estado || 'REGISTRADO_INTERNO',
          facturaConsolidadaId: row.factura_consolidada_id || undefined,
          facturaConsolidadaNumero: row.factura_consolidada_numero || undefined,
          asientoId: row.asiento_id || undefined,
          proyectoInversionId: row.proyecto_inversion_id || undefined,
          porcentajeAhorroAplicado: row.porcentaje_ahorro_aplicado ? Number(row.porcentaje_ahorro_aplicado) : undefined,
        }));
      }

      if (Array.isArray(resProyectos) && resProyectos.length > 0) {
        partial.escenariosSimulador = resProyectos.map((row: any) => row.datos || {
          id: row.id,
          nombre: row.nombre,
          fechaCreacion: row.fecha_creacion,
          frecuencia: row.frecuencia || 'MENSUAL',
          numeroPeriodos: Number(row.numero_periodos || 6),
          gastoOperativoPeriodo: Number(row.gasto_operativo_periodo || 0),
          porcentajeAhorro: Number(row.porcentaje_ahorro || 25),
          aplicarRegla6040: Boolean(row.aplicar_regla_6040),
          items: Array.isArray(row.items) ? row.items : [],
        });
      }

      if (Array.isArray(resActas) && resActas.length > 0) {
        partial.actasAsamblea = resActas.map((row: any) => row.datos || {
          id: row.id,
          numeroActa: row.numero_acta,
          tipoReunion: row.tipo_reunion || 'ORDINARIA',
          fecha: row.fecha,
          hora: row.hora || '09:00 AM',
          ciudad: row.ciudad || '',
          presidenteNombre: row.presidente_nombre || '',
          secretarioNombre: row.secretario_nombre || '',
          contadorNombre: row.contador_nombre || '',
          tarjetaProfesionalContador: row.tarjeta_profesional_contador || '',
          quorumPct: Number(row.quorum_pct || 100),
          puntajeIntegridadPct: Number(row.puntaje_integridad_pct || 100),
          dictamenGeneral: row.dictamen_general || 'APROBADO PARA ASAMBLEA',
          utilidadNetaDistribuible: Number(row.utilidad_neta_distribuible || 0),
          liquidezNetaDisponible: Number(row.liquidez_neta_disponible || 0),
          porcentajeEmpresa: Number(row.porcentaje_empresa || 60),
          porcentajeSocios: Number(row.porcentaje_socios || 40),
          accionistasPresentesIds: [],
          observaciones: row.observaciones || '',
        });
      }

      return { success: true, data: partial };
    } catch (err: any) {
      console.error('Error al descargar de Supabase:', err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Elimina un registro específico de una tabla en Supabase por su ID
   */
  public static async deleteRecord(config: SupabaseConfig | undefined, table: string, id: string): Promise<boolean> {
    if (!config?.conectado || !config.url || !config.anonKey) return false;
    const baseUrl = this.cleanUrl(config.url);
    const key = config.anonKey.trim();

    try {
      const resp = await fetch(`${baseUrl}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          'apikey': key,
          'Authorization': `Bearer ${key}`,
        },
      });
      return resp.ok || resp.status === 204;
    } catch (err) {
      console.error(`Error eliminando registro ${id} de tabla ${table} en Supabase:`, err);
      return false;
    }
  }

  /**
   * Limpia completamente las tablas transaccionales de Supabase al purgar datos de prueba
   */
  public static async clearTransactionalTables(config: SupabaseConfig | undefined): Promise<{ success: boolean; cleared: string[] }> {
    if (!config?.conectado || !config.url || !config.anonKey) {
      return { success: false, cleared: [] };
    }
    const baseUrl = this.cleanUrl(config.url);
    const key = config.anonKey.trim();
    const headers = {
      'apikey': key,
      'Authorization': `Bearer ${key}`,
    };

    const tablasTransaccionales = [
      'facturas',
      'notas_credito',
      'notas_debito',
      'eventos_radian',
      'compras',
      'documentos_soporte',
      'nominas',
      'cotizaciones',
      'movimientos_tesoreria',
      'ventas_rapidas',
      'gastos_caja_menor',
      'proyectos_inversion',
      'actas_asamblea',
      'kardex',
      'partidas_extracto',
      'asientos_contables',
    ];

    const cleared: string[] = [];
    for (const tabla of tablasTransaccionales) {
      try {
        const resp = await fetch(`${baseUrl}/rest/v1/${tabla}?id=not.is.null`, {
          method: 'DELETE',
          headers,
        });
        if (resp.ok || resp.status === 204) {
          cleared.push(tabla);
        }
      } catch (e) {
        console.warn(`Error vaciando tabla ${tabla}:`, e);
      }
    }

    return { success: true, cleared };
  }

  /**
   * Helper genérico para insertar o actualizar en una tabla de Supabase.
   * Normaliza todas las llaves de los objetos para evitar el error PostgREST PGRST102.
   */
  private static async upsertTable(baseUrl: string, headers: Record<string, string>, table: string, records: any[]): Promise<void> {
    if (records.length === 0) return;

    const allKeys = Array.from(new Set(records.flatMap(r => Object.keys(r || {}))));
    const normalized = records.map(r => {
      const obj: Record<string, any> = {};
      allKeys.forEach(k => {
        obj[k] = r[k] === undefined ? null : r[k];
      });
      return obj;
    });

    const resp = await fetch(`${baseUrl}/rest/v1/${table}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(normalized),
    });

    if (!resp.ok && resp.status !== 201 && resp.status !== 204) {
      const errText = await resp.text().catch(() => resp.statusText);
      console.warn(`Aviso en tabla ${table}: ${errText}`);
    }
  }
}
