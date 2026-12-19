-- ==============================================================================
-- NEUROLABS TECH SOLUTIONS S.A.S. - MIGRACIÓN SQL SUPABASE / POSTGRESQL
-- MÓDULOS: TESORERÍA (CONTRAPARTIDAS & SOPORTES), CAJA MENOR Y LIBRO DE ACCIONISTAS
-- ==============================================================================
-- Instrucciones:
-- 1. Abre tu proyecto en Supabase (https://supabase.com/dashboard)
-- 2. Dirígete a la sección "SQL Editor" en el menú izquierdo.
-- 3. Crea una "New Query", pega todo este script y haz clic en "RUN".
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. ACTUALIZAR TABLA DE TESORERÍA (movimientos_tesoreria)
--    Agrega campos para:
--    - Ingresos no derivados de ventas (aportes 310505, préstamos 210505, anticipos 280505)
--    - Soportes y vouchers digitales adjuntos (Data URL / Archivo)
--    - Bandera de control para arqueos de caja menor
-- ------------------------------------------------------------------------------
ALTER TABLE IF EXISTS movimientos_tesoreria 
    ADD COLUMN IF NOT EXISTS cuenta_contrapartida TEXT,
    ADD COLUMN IF NOT EXISTS motivo_ingreso TEXT,
    ADD COLUMN IF NOT EXISTS soporte_url TEXT,
    ADD COLUMN IF NOT EXISTS soporte_nombre TEXT,
    ADD COLUMN IF NOT EXISTS es_caja_menor BOOLEAN DEFAULT FALSE;

COMMENT ON COLUMN movimientos_tesoreria.cuenta_contrapartida IS 'Cuenta PUC de contrapartida (ej: 310505 Capital, 210505 Préstamos, 280505 Anticipos)';
COMMENT ON COLUMN movimientos_tesoreria.motivo_ingreso IS 'Naturaleza del ingreso: VENTA, COMPROMISO_SOCIO, PRESTAMO, ANTICIPO, RENDIMIENTO, OTRO';
COMMENT ON COLUMN movimientos_tesoreria.soporte_url IS 'Comprobante o voucher de pago escaneado (Data URL Base64 o URL de almacenamiento)';
COMMENT ON COLUMN movimientos_tesoreria.soporte_nombre IS 'Nombre original del archivo adjunto (JPG, PNG, PDF)';

-- ------------------------------------------------------------------------------
-- 2. NUEVA TABLA: PARÁMETROS DEL FONDO DE CAJA MENOR (fondo_caja_menor)
--    Controla el monto rotatorio autorizado, el custodio asignado y la cuenta PUC.
--    No quemamos datos: el contador o encargado configura y apertura los valores reales.
-- ------------------------------------------------------------------------------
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

COMMENT ON TABLE fondo_caja_menor IS 'Parámetros del Fondo Fijo Rotatorio de Caja Menor y Custodio Responsable';

-- ------------------------------------------------------------------------------
-- 3. NUEVA TABLA: VALES Y RECIBOS MENORES DE GASTO (gastos_caja_menor)
--    Almacena cada vale de gasto individual con proveedor, concepto, PUC clase 51,
--    soporte de tirilla/factura y estado de reembolso contable.
-- ------------------------------------------------------------------------------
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
    estado TEXT NOT NULL DEFAULT 'PENDIENTE_REEMBOLSO' CHECK (estado IN ('PENDIENTE_REEMBOLSO', 'LEGALIZADO')),
    fecha_legalizacion DATE,
    reembolso_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE gastos_caja_menor IS 'Registro individual de vales de gastos menores sujetos a arqueo y reembolso';

-- ------------------------------------------------------------------------------
-- 4. NUEVA TABLA: LIBRO OFICIAL DE ACCIONISTAS & CAPITAL (accionistas)
--    Registro mercantil societario de socios, número de acciones, valor pagado
--    y porcentaje de participación sobre el capital social ($21.097.000 COP).
-- ------------------------------------------------------------------------------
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

COMMENT ON TABLE accionistas IS 'Libro de Accionistas oficial de NeuroLabs Tech Solutions S.A.S.';

-- ------------------------------------------------------------------------------
-- 5. ÍNDICES DE RENDIMIENTO PARA CONSULTAS
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_mov_tesoreria_contrapartida ON movimientos_tesoreria(cuenta_contrapartida);
CREATE INDEX IF NOT EXISTS idx_mov_tesoreria_motivo ON movimientos_tesoreria(motivo_ingreso);
CREATE INDEX IF NOT EXISTS idx_gastos_cm_fecha ON gastos_caja_menor(fecha);
CREATE INDEX IF NOT EXISTS idx_gastos_cm_estado ON gastos_caja_menor(estado);
CREATE INDEX IF NOT EXISTS idx_accionistas_documento ON accionistas(numero_documento);

-- ------------------------------------------------------------------------------
-- 6. POLÍTICAS DE ACCESO ROW LEVEL SECURITY (RLS) & PERMISOS SUPABASE API
-- ------------------------------------------------------------------------------
ALTER TABLE movimientos_tesoreria ENABLE ROW LEVEL SECURITY;
ALTER TABLE fondo_caja_menor ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos_caja_menor ENABLE ROW LEVEL SECURITY;
ALTER TABLE accionistas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acceso total para clientes autorizados" ON movimientos_tesoreria;
CREATE POLICY "Acceso total para clientes autorizados" ON movimientos_tesoreria FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acceso total para clientes autorizados" ON fondo_caja_menor;
CREATE POLICY "Acceso total para clientes autorizados" ON fondo_caja_menor FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acceso total para clientes autorizados" ON gastos_caja_menor;
CREATE POLICY "Acceso total para clientes autorizados" ON gastos_caja_menor FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acceso total para clientes autorizados" ON accionistas;
CREATE POLICY "Acceso total para clientes autorizados" ON accionistas FOR ALL USING (true) WITH CHECK (true);

-- Otorgar privilegios globales y específicos a roles Supabase
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 7. CARGA DE ACCIONISTAS OFICIALES DE NEUROLABS TECH SOLUTIONS S.A.S.
-- ------------------------------------------------------------------------------
INSERT INTO accionistas (
    id, nombre_completo, tipo_documento, numero_documento, domicilio,
    acciones, valor_nominal, valor_pagado, saldo_pendiente, porcentaje_participacion,
    cargo_representacion, fecha_ingreso
) VALUES 
(
    'acc-1',
    'Jesús David Cantillo Parejo',
    'CC',
    '1.080.022.532',
    'Sitionuevo (Magdalena)',
    12000,
    1000.00,
    12000000.00,
    0.00,
    56.88,
    'Representante Legal Principal',
    '2026-01-02'
),
(
    'acc-2',
    'Richard Nixon Acosta Almarales',
    'CC',
    '1.080.671.023',
    'Sitionuevo (Magdalena)',
    8000,
    1000.00,
    8000000.00,
    0.00,
    37.92,
    'Accionista',
    '2026-01-02'
),
(
    'acc-3',
    'Jafet Asaf Navarro Gómez',
    'CC',
    '1.192.906.318',
    'Barranquilla (Atlántico)',
    1097,
    1000.00,
    1097000.00,
    0.00,
    5.20,
    'Accionista',
    '2026-01-02'
)
ON CONFLICT (numero_documento) DO UPDATE SET
    nombre_completo = EXCLUDED.nombre_completo,
    valor_pagado = EXCLUDED.valor_pagado,
    saldo_pendiente = EXCLUDED.saldo_pendiente,
    porcentaje_participacion = EXCLUDED.porcentaje_participacion,
    cargo_representacion = EXCLUDED.cargo_representacion;

-- ==============================================================================
-- FIN DEL SCRIPT DE MIGRACIÓN
-- ==============================================================================
