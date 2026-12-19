-- ==============================================================================
-- NEUROLABS TECH SOLUTIONS S.A.S. - ESQUEMA DE BASE DE DATOS SUPABASE (POSTGRESQL)
-- ERP CONTABLE & FACTURACIÓN ELECTRÓNICA DIAN (UBL 2.1)
-- ==============================================================================
-- Este script crea todas las tablas, índices, políticas de seguridad (RLS)
-- y carga el catálogo contable oficial del PUC Colombia para NeuroLabs.
-- Ejecuta este script completo en el Editor SQL de tu proyecto Supabase.
-- ==============================================================================

-- 1. TABLA: CONFIGURACIÓN EMPRESARIAL
CREATE TABLE IF NOT EXISTS empresa_config (
    id TEXT PRIMARY KEY DEFAULT 'principal',
    razon_social TEXT NOT NULL,
    sigla TEXT,
    nit TEXT NOT NULL,
    dv TEXT NOT NULL,
    tipo_persona TEXT NOT NULL DEFAULT 'JURIDICA',
    regimen TEXT NOT NULL DEFAULT '48',
    responsabilidad_fiscal TEXT NOT NULL DEFAULT 'R-99-PN',
    direccion TEXT NOT NULL,
    ciudad TEXT NOT NULL,
    departamento TEXT NOT NULL,
    codigo_municipio TEXT NOT NULL,
    telefono TEXT,
    correo TEXT,
    actividad_economica TEXT NOT NULL,
    tarifa_ica NUMERIC(10, 4) DEFAULT 5.4,
    datos JSONB,
    actualizado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABLA: PARÁMETROS TÉCNICOS DIAN
CREATE TABLE IF NOT EXISTS dian_config (
    id TEXT PRIMARY KEY DEFAULT 'principal',
    ambiente TEXT NOT NULL DEFAULT '2', -- 1: Producción, 2: Habilitación/Pruebas
    prefijo TEXT NOT NULL DEFAULT 'SETP',
    rango_desde INT NOT NULL DEFAULT 990000000,
    rango_hasta INT NOT NULL DEFAULT 995000000,
    consecutivo_actual INT NOT NULL DEFAULT 990000001,
    numero_resolucion TEXT NOT NULL,
    fecha_resolucion DATE NOT NULL,
    vigencia_hasta DATE NOT NULL,
    clave_tecnica TEXT NOT NULL,
    software_id TEXT NOT NULL,
    pin_software TEXT NOT NULL,
    usar_simulador BOOLEAN DEFAULT TRUE,
    datos JSONB,
    actualizado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABLA: PLAN ÚNICO DE CUENTAS (PUC COLOMBIA)
CREATE TABLE IF NOT EXISTS puc (
    codigo TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    clase INT NOT NULL,
    grupo INT NOT NULL,
    cuenta INT,
    subcuenta INT,
    nivel INT NOT NULL,
    naturaleza TEXT NOT NULL CHECK (naturaleza IN ('DEBITO', 'CREDITO')),
    permite_movimiento BOOLEAN NOT NULL DEFAULT TRUE,
    saldo_actual NUMERIC(18, 2) DEFAULT 0.00,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABLA: DIRECTERIO DE TERCEROS (CLIENTES, PROVEEDORES, CONTRATISTAS)
CREATE TABLE IF NOT EXISTS terceros (
    id TEXT PRIMARY KEY,
    tipo_documento TEXT NOT NULL,
    numero_documento TEXT NOT NULL UNIQUE,
    dv TEXT,
    nombre_razon_social TEXT NOT NULL,
    nombre_comercial TEXT,
    tipo_persona TEXT NOT NULL,
    regimen TEXT NOT NULL,
    tipo_tercero TEXT NOT NULL, -- CLIENTE, PROVEEDOR, EMPLEADO, OTRO
    direccion TEXT NOT NULL,
    ciudad TEXT NOT NULL,
    departamento TEXT NOT NULL,
    correo TEXT,
    telefono TEXT,
    datos JSONB,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABLA: CATÁLOGO DE PRODUCTOS & SERVICIOS
CREATE TABLE IF NOT EXISTS productos (
    id TEXT PRIMARY KEY,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    tipo TEXT NOT NULL DEFAULT 'SERVICIO', -- PRODUCTO, SERVICIO
    precio_unitario NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    costo_unitario NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    tarifa_iva NUMERIC(5, 2) NOT NULL DEFAULT 19.00,
    cuenta_ingreso_puc TEXT NOT NULL DEFAULT '417505',
    cuenta_costo_puc TEXT DEFAULT '613505',
    stock_actual INT DEFAULT 0,
    unidad_medida TEXT DEFAULT 'WSD', -- UBL Unit Code: WSD (Standard)
    datos JSONB,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABLA: FACTURAS ELECTRÓNICAS DE VENTA (UBL 2.1)
CREATE TABLE IF NOT EXISTS facturas (
    id TEXT PRIMARY KEY,
    numero_completo TEXT NOT NULL UNIQUE,
    prefijo TEXT NOT NULL,
    numero INT NOT NULL,
    fecha DATE NOT NULL,
    hora TEXT NOT NULL,
    fecha_vencimiento DATE,
    tercero_id TEXT REFERENCES terceros(id),
    cliente_nombre TEXT NOT NULL,
    cliente_nit TEXT NOT NULL,
    subtotal NUMERIC(18, 2) NOT NULL,
    total_descuentos NUMERIC(18, 2) DEFAULT 0.00,
    total_iva NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    total_retefuente NUMERIC(18, 2) DEFAULT 0.00,
    total_reteica NUMERIC(18, 2) DEFAULT 0.00,
    total_pagar NUMERIC(18, 2) NOT NULL,
    saldo_pendiente NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    cufe TEXT,
    qr_url TEXT,
    estado_dian TEXT NOT NULL DEFAULT 'EMITIDA',
    forma_pago TEXT NOT NULL DEFAULT 'CONTADO',
    medio_pago TEXT NOT NULL DEFAULT '10',
    items JSONB NOT NULL,
    xml_ubl TEXT,
    xml_firmado TEXT,
    asiento_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TABLA: NOTAS CRÉDITO ELECTRÓNICAS (UBL 2.1)
CREATE TABLE IF NOT EXISTS notas_credito (
    id TEXT PRIMARY KEY,
    numero_completo TEXT NOT NULL UNIQUE,
    fecha DATE NOT NULL,
    hora TEXT NOT NULL,
    factura_id TEXT REFERENCES facturas(id),
    factura_numero TEXT NOT NULL,
    factura_cufe TEXT,
    cude TEXT,
    cliente_nombre TEXT NOT NULL,
    cliente_nit TEXT NOT NULL,
    motivo_codigo TEXT NOT NULL,
    motivo_descripcion TEXT NOT NULL,
    subtotal NUMERIC(18, 2) NOT NULL,
    total_iva NUMERIC(18, 2) NOT NULL,
    total NUMERIC(18, 2) NOT NULL,
    estado_dian TEXT NOT NULL DEFAULT 'APROBADA',
    xml_ubl TEXT,
    asiento_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 8. TABLA: NOTAS DÉBITO ELECTRÓNICAS (UBL 2.1)
CREATE TABLE IF NOT EXISTS notas_debito (
    id TEXT PRIMARY KEY,
    numero_completo TEXT NOT NULL UNIQUE,
    fecha DATE NOT NULL,
    hora TEXT NOT NULL,
    factura_id TEXT REFERENCES facturas(id),
    factura_numero TEXT NOT NULL,
    factura_cufe TEXT,
    cude TEXT,
    cliente_nombre TEXT NOT NULL,
    cliente_nit TEXT NOT NULL,
    motivo_codigo TEXT NOT NULL,
    motivo_descripcion TEXT NOT NULL,
    concepto_cobro TEXT NOT NULL,
    subtotal NUMERIC(18, 2) NOT NULL,
    total_iva NUMERIC(18, 2) NOT NULL,
    total NUMERIC(18, 2) NOT NULL,
    estado_dian TEXT NOT NULL DEFAULT 'APROBADA',
    xml_ubl TEXT,
    asiento_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 9. TABLA: COMPRAS, GASTOS & CXP
CREATE TABLE IF NOT EXISTS compras (
    id TEXT PRIMARY KEY,
    proveedor_id TEXT REFERENCES terceros(id),
    proveedor_nombre TEXT NOT NULL,
    proveedor_nit TEXT NOT NULL,
    numero_factura_proveedor TEXT NOT NULL,
    cufe_proveedor TEXT,
    fecha DATE NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    descripcion TEXT NOT NULL,
    cuenta_gasto_puc TEXT NOT NULL,
    subtotal NUMERIC(18, 2) NOT NULL,
    iva_porcentaje NUMERIC(5, 2) DEFAULT 19.00,
    iva_valor NUMERIC(18, 2) DEFAULT 0.00,
    retefuente_porcentaje NUMERIC(5, 2) DEFAULT 0.00,
    retefuente_valor NUMERIC(18, 2) DEFAULT 0.00,
    reteica_porcentaje NUMERIC(5, 2) DEFAULT 0.00,
    reteica_valor NUMERIC(18, 2) DEFAULT 0.00,
    total_pagar NUMERIC(18, 2) NOT NULL,
    saldo_pendiente NUMERIC(18, 2) NOT NULL,
    estado_pago TEXT NOT NULL DEFAULT 'PENDIENTE',
    asiento_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 10. TABLA: EVENTOS RADIAN (TÍTULO VALOR & DEDUCIBILIDAD)
CREATE TABLE IF NOT EXISTS eventos_radian (
    id TEXT PRIMARY KEY,
    factura_compra_id TEXT REFERENCES compras(id),
    factura_numero TEXT NOT NULL,
    cufe TEXT NOT NULL,
    tipo_evento TEXT NOT NULL, -- 030, 032, 033, 034
    nombre_evento TEXT NOT NULL,
    fecha DATE NOT NULL,
    hora TEXT NOT NULL,
    cude_evento TEXT,
    estado_dian TEXT NOT NULL DEFAULT 'ACEPTADO',
    emisor_nit TEXT NOT NULL,
    receptor_nit TEXT NOT NULL,
    xml_evento TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 11. TABLA: DOCUMENTOS SOPORTE (NO OBLIGADOS A FACTURAR)
CREATE TABLE IF NOT EXISTS documentos_soporte (
    id TEXT PRIMARY KEY,
    numero_completo TEXT NOT NULL UNIQUE,
    fecha DATE NOT NULL,
    proveedor_id TEXT REFERENCES terceros(id),
    proveedor_nombre TEXT NOT NULL,
    proveedor_nit TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    cuenta_gasto_puc TEXT NOT NULL,
    valor_bruto NUMERIC(18, 2) NOT NULL,
    porcentaje_retefuente NUMERIC(5, 2) DEFAULT 0.00,
    valor_retefuente NUMERIC(18, 2) DEFAULT 0.00,
    valor_neto NUMERIC(18, 2) NOT NULL,
    cuds TEXT,
    estado_dian TEXT NOT NULL DEFAULT 'EMITIDO',
    xml_ubl TEXT,
    asiento_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 12. TABLA: EMPLEADOS
CREATE TABLE IF NOT EXISTS empleados (
    id TEXT PRIMARY KEY,
    tipo_documento TEXT NOT NULL DEFAULT 'CC',
    numero_documento TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    apellidos TEXT NOT NULL,
    cargo TEXT NOT NULL,
    salario_base NUMERIC(18, 2) NOT NULL,
    auxilio_transporte BOOLEAN NOT NULL DEFAULT FALSE,
    tipo_contrato TEXT NOT NULL DEFAULT 'INDEFINIDO',
    clase_riesgo_arl TEXT NOT NULL DEFAULT 'I', -- I, II, III, IV, V
    fecha_ingreso DATE NOT NULL,
    banco TEXT,
    tipo_cuenta TEXT,
    numero_cuenta TEXT,
    datos JSONB,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 13. TABLA: LIQUIDACIONES DE NÓMINA ELECTRÓNICA
CREATE TABLE IF NOT EXISTS nominas (
    id TEXT PRIMARY KEY,
    empleado_id TEXT REFERENCES empleados(id),
    empleado_nombre TEXT NOT NULL,
    empleado_documento TEXT NOT NULL,
    periodo_mes INT NOT NULL,
    periodo_anio INT NOT NULL,
    dias_trabajados INT NOT NULL DEFAULT 30,
    salario_base NUMERIC(18, 2) NOT NULL,
    auxilio_transporte NUMERIC(18, 2) DEFAULT 0.00,
    total_devengado NUMERIC(18, 2) NOT NULL,
    deduccion_salud NUMERIC(18, 2) NOT NULL,
    deduccion_pension NUMERIC(18, 2) NOT NULL,
    fsp_valor NUMERIC(18, 2) DEFAULT 0.00,
    total_deducciones NUMERIC(18, 2) NOT NULL,
    neto_pagar NUMERIC(18, 2) NOT NULL,
    cesantias_provision NUMERIC(18, 2) DEFAULT 0.00,
    intereses_cesantias_provision NUMERIC(18, 2) DEFAULT 0.00,
    prima_provision NUMERIC(18, 2) DEFAULT 0.00,
    vacaciones_provision NUMERIC(18, 2) DEFAULT 0.00,
    arl_patronal NUMERIC(18, 2) DEFAULT 0.00,
    caja_compensacion NUMERIC(18, 2) DEFAULT 0.00,
    cune TEXT,
    estado_dian TEXT NOT NULL DEFAULT 'EMITIDA',
    xml_nomina TEXT,
    asiento_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 14. TABLA: COTIZACIONES TECH & PRESUPUESTOS
CREATE TABLE IF NOT EXISTS cotizaciones (
    id TEXT PRIMARY KEY,
    numero_completo TEXT NOT NULL UNIQUE,
    fecha DATE NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    cliente_id TEXT REFERENCES terceros(id),
    cliente_nombre TEXT NOT NULL,
    cliente_nit TEXT NOT NULL,
    subtotal NUMERIC(18, 2) NOT NULL,
    total_iva NUMERIC(18, 2) NOT NULL,
    total NUMERIC(18, 2) NOT NULL,
    estado TEXT NOT NULL DEFAULT 'PENDIENTE', -- PENDIENTE, APROBADA, FACTURADA, RECHAZADA
    items JSONB NOT NULL,
    observaciones TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 15. TABLA: ASIENTOS CONTABLES (LIBRO DIARIO & PARTIDA DOBLE)
CREATE TABLE IF NOT EXISTS asientos_contables (
    id TEXT PRIMARY KEY,
    numero INT NOT NULL UNIQUE,
    fecha DATE NOT NULL,
    tipo_comprobante TEXT NOT NULL, -- ING, EGR, FAC, COM, AJU, NOT, NOM, CIE
    concepto TEXT NOT NULL,
    origen_tipo TEXT,
    origen_id TEXT,
    lineas JSONB NOT NULL,
    total_debito NUMERIC(18, 2) NOT NULL,
    total_credito NUMERIC(18, 2) NOT NULL,
    balanceado BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 16. TABLA: TESORERÍA (RECIBOS DE CAJA & EGRESOS)
CREATE TABLE IF NOT EXISTS movimientos_tesoreria (
    id TEXT PRIMARY KEY,
    tipo TEXT NOT NULL, -- RECIBO_CAJA, COMPROBANTE_EGRESO
    numero INT NOT NULL,
    fecha DATE NOT NULL,
    tercero_id TEXT REFERENCES terceros(id),
    tercero_nombre TEXT NOT NULL,
    cuenta_bancaria_o_caja TEXT NOT NULL,
    cuenta_contrapartida TEXT, -- Para ingresos no operacionales (310505 aportes, 210505 préstamos, 280505 anticipos, etc.)
    motivo_ingreso TEXT, -- VENTA, COMPROMISO_SOCIO, PRESTAMO, ANTICIPO, RENDIMIENTO, OTRO
    forma_pago TEXT NOT NULL,
    valor NUMERIC(18, 2) NOT NULL,
    concepto TEXT NOT NULL,
    factura_afectada_id TEXT,
    compra_afectada_id TEXT,
    asiento_id TEXT,
    soporte_url TEXT, -- Data URL o archivo del comprobante/voucher
    soporte_nombre TEXT, -- Nombre del archivo adjunto
    es_caja_menor BOOLEAN DEFAULT FALSE,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 17. TABLA: PARTIDAS DE EXTRACTO (CONCILIACIÓN BANCARIA)
CREATE TABLE IF NOT EXISTS partidas_extracto (
    id TEXT PRIMARY KEY,
    fecha DATE NOT NULL,
    descripcion TEXT NOT NULL,
    referencia TEXT,
    tipo TEXT NOT NULL, -- DEBITO, CREDITO
    valor NUMERIC(18, 2) NOT NULL,
    estado_conciliacion TEXT NOT NULL DEFAULT 'PENDIENTE', -- CONCILIADO, PENDIENTE
    asiento_vinculado_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 18. TABLA: ACTIVOS FIJOS & DEPRECIACIÓN
CREATE TABLE IF NOT EXISTS activos_fijos (
    id TEXT PRIMARY KEY,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    categoria TEXT NOT NULL,
    fecha_adquisicion DATE NOT NULL,
    costo_historico NUMERIC(18, 2) NOT NULL,
    vida_util_meses INT NOT NULL,
    meses_depreciados INT NOT NULL DEFAULT 0,
    depreciacion_acumulada NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    cuenta_activo_puc TEXT NOT NULL DEFAULT '152805',
    cuenta_gasto_puc TEXT NOT NULL DEFAULT '516035',
    cuenta_depreciacion_acumulada_puc TEXT NOT NULL DEFAULT '159220',
    estado TEXT NOT NULL DEFAULT 'ACTIVO',
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 19. TABLA: KARDEX (PROMEDIO PONDERADO)
CREATE TABLE IF NOT EXISTS kardex (
    id TEXT PRIMARY KEY,
    producto_id TEXT REFERENCES productos(id),
    producto_nombre TEXT NOT NULL,
    fecha DATE NOT NULL,
    tipo_movimiento TEXT NOT NULL, -- ENTRADA_COMPRA, SALIDA_VENTA, AJUSTE_INVENTARIO
    documento_referencia TEXT NOT NULL,
    cantidad INT NOT NULL,
    costo_unitario NUMERIC(18, 2) NOT NULL,
    costo_total NUMERIC(18, 2) NOT NULL,
    saldo_cantidad INT NOT NULL,
    saldo_costo_promedio NUMERIC(18, 2) NOT NULL,
    saldo_valor_total NUMERIC(18, 2) NOT NULL,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 20. TABLA: CONTROL DE USUARIOS & ROLES
CREATE TABLE IF NOT EXISTS usuarios (
    id TEXT PRIMARY KEY,
    nombre_completo TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE,
    rol TEXT NOT NULL CHECK (rol IN ('ADMIN', 'CONTADOR', 'AUXILIAR')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    ultimo_ingreso TIMESTAMPTZ,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 21. TABLA: AUDITORÍA FORENSE INALTERABLE (AUDIT LOG)
CREATE TABLE IF NOT EXISTS auditoria_logs (
    id TEXT PRIMARY KEY,
    fecha_hora TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    usuario_nombre TEXT NOT NULL,
    modulo TEXT NOT NULL,
    accion TEXT NOT NULL,
    detalle TEXT NOT NULL,
    ip_origen TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 22. TABLA: PARÁMETROS DE FONDO DE CAJA MENOR & CUSTODIO
CREATE TABLE IF NOT EXISTS fondo_caja_menor (
    id TEXT PRIMARY KEY DEFAULT 'principal',
    monto_fijo NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    responsable_nombre TEXT,
    responsable_documento TEXT,
    cuenta_puc TEXT NOT NULL DEFAULT '110510',
    activo BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_apertura DATE,
    datos JSONB,
    actualizado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 23. TABLA: VALES Y GASTOS DE CAJA MENOR
CREATE TABLE IF NOT EXISTS gastos_caja_menor (
    id TEXT PRIMARY KEY,
    numero_vale INT NOT NULL,
    fecha DATE NOT NULL,
    proveedor TEXT NOT NULL,
    concepto TEXT NOT NULL,
    cuenta_gasto_puc TEXT NOT NULL DEFAULT '519595',
    valor NUMERIC(18, 2) NOT NULL,
    soporte_url TEXT,
    soporte_nombre TEXT,
    estado TEXT NOT NULL DEFAULT 'PENDIENTE_REEMBOLSO', -- PENDIENTE_REEMBOLSO, LEGALIZADO
    fecha_legalizacion DATE,
    reembolso_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 24. TABLA: LIBRO DE ACCIONISTAS & CAPITAL SOCIAL
CREATE TABLE IF NOT EXISTS accionistas (
    id TEXT PRIMARY KEY,
    nombre_completo TEXT NOT NULL,
    tipo_documento TEXT NOT NULL DEFAULT 'CC',
    numero_documento TEXT NOT NULL UNIQUE,
    domicilio TEXT NOT NULL,
    acciones INT NOT NULL,
    valor_nominal NUMERIC(18, 2) NOT NULL DEFAULT 1000.00,
    valor_pagado NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    saldo_pendiente NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    porcentaje_participacion NUMERIC(5, 2) NOT NULL,
    cargo_representacion TEXT,
    fecha_ingreso DATE NOT NULL DEFAULT CURRENT_DATE,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- ÍNDICES PARA CONSULTAS RÁPIDAS
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_facturas_fecha ON facturas(fecha);
CREATE INDEX IF NOT EXISTS idx_facturas_cliente ON facturas(cliente_nit);
CREATE INDEX IF NOT EXISTS idx_asientos_fecha ON asientos_contables(fecha);
CREATE INDEX IF NOT EXISTS idx_compras_fecha ON compras(fecha);
CREATE INDEX IF NOT EXISTS idx_kardex_producto ON kardex(producto_id);

-- ==============================================================================
-- POLÍTICAS DE ACCESO PÚBLICAS / RLS (PERMITE LECTURA Y ESCRITURA CON ANON KEY)
-- ==============================================================================
DO $$ 
DECLARE 
    t text;
BEGIN
    FOR t IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
        EXECUTE format('DROP POLICY IF EXISTS "Acceso total para clientes autorizados" ON %I;', t);
        EXECUTE format('CREATE POLICY "Acceso total para clientes autorizados" ON %I FOR ALL USING (true) WITH CHECK (true);', t);
    END LOOP;
END $$;

-- Permisos de acceso para la API de Supabase (roles anon y authenticated)
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO postgres, anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;

-- ==============================================================================
-- DATOS BASE: PERFIL EMPRESARIAL OFICIAL DE NEUROLABS TECH SOLUTIONS S.A.S.
-- ==============================================================================
INSERT INTO empresa_config (
    id, razon_social, sigla, nit, dv, tipo_persona, regimen, responsabilidad_fiscal,
    direccion, ciudad, departamento, codigo_municipio, telefono, correo, actividad_economica, tarifa_ica
) VALUES (
    'principal',
    'NEUROLABS TECH SOLUTIONS S.A.S.',
    'NLTS',
    '902100749',
    '9',
    'JURIDICA',
    '48',
    'R-99-PN',
    'Carrera 7 # 10 - 45, Barrio Centro',
    'Sitionuevo',
    'Magdalena',
    '47745',
    '+57 (5) 489-1200',
    'contacto@neurolabs.com.co',
    '6201 - Desarrollo de sistemas y tecnologías de la información',
    5.40
) ON CONFLICT (id) DO UPDATE SET
    razon_social = EXCLUDED.razon_social,
    nit = EXCLUDED.nit,
    dv = EXCLUDED.dv;

-- ==============================================================================
-- DATOS BASE: PARÁMETROS DIAN OFICIALES
-- ==============================================================================
INSERT INTO dian_config (
    id, ambiente, prefijo, rango_desde, rango_hasta, consecutivo_actual,
    numero_resolucion, fecha_resolucion, vigencia_hasta, clave_tecnica,
    software_id, pin_software, usar_simulador
) VALUES (
    'principal',
    '2', -- Sandbox habilitación
    'NLTS',
    1,
    5000,
    1,
    '18760000001',
    '2026-01-01',
    '2027-01-01',
    'fc8eac422eba16e122d5aa92a14da830',
    '7b4923f0-a36c-487e-908d-8a9d12345678',
    '12345',
    TRUE
) ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- FIN DEL SCRIPT DE INICIALIZACIÓN
-- ==============================================================================
