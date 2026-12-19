-- ==============================================================================
-- ESQUEMA MULTI-EMPRESA (MULTI-TENANT) 24/7 — NEON POSTGRESQL + CLOUDFLARE WORKER
-- Ejecutar una sola vez en el SQL Editor de Neon (console.neon.tech)
-- ==============================================================================

-- 1. Catálogo de Empresas Cliente (Control de licencias y aislamiento estricto)
CREATE TABLE IF NOT EXISTS empresas (
    id TEXT PRIMARY KEY,
    nit TEXT NOT NULL UNIQUE,
    razon_social TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'PRO',
    estado TEXT NOT NULL DEFAULT 'ACTIVO', -- 'ACTIVO' | 'SUSPENDIDO'
    fecha_vencimiento DATE,
    max_usuarios INT NOT NULL DEFAULT 10,
    token_version INT NOT NULL DEFAULT 1,
    aviso_mensaje TEXT,
    aviso_tipo TEXT NOT NULL DEFAULT 'INFO',
    ultima_version_app TEXT,
    ultimo_acceso_en TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Usuarios por Empresa (Autenticación PBKDF2 con sal + control de rol)
CREATE TABLE IF NOT EXISTS empresa_usuarios (
    id TEXT PRIMARY KEY,
    empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL, -- Formato: pbkdf2$<saltHex>$<hashHex>
    nombre_completo TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'ADMIN',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (empresa_id, username)
);

-- 3. Configuración Global por Empresa (Perfil, Parámetros DIAN, Caja Menor)
CREATE TABLE IF NOT EXISTS empresa_configs (
    empresa_id TEXT PRIMARY KEY REFERENCES empresas(id) ON DELETE CASCADE,
    empresa_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    dian_config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    fondo_caja_menor_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Almacén Multi-Tenant Unificado de Registros Contables y Comerciales
-- Cada fila pertenece estrictamente a (empresa_id, coleccion, registro_id)
CREATE TABLE IF NOT EXISTS empresa_registros (
    empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    coleccion TEXT NOT NULL,
    registro_id TEXT NOT NULL,
    datos JSONB NOT NULL,
    eliminado BOOLEAN NOT NULL DEFAULT FALSE,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (empresa_id, coleccion, registro_id)
);

CREATE INDEX IF NOT EXISTS idx_empresa_registros_lookup
    ON empresa_registros (empresa_id, coleccion)
    WHERE eliminado = FALSE;

-- 5. Vistas SQL Analíticas (para auditoría directa desde la consola SQL de Neon)
CREATE OR REPLACE VIEW v_facturas AS
SELECT
    empresa_id,
    registro_id AS id,
    datos->>'numeroCompleto' AS numero_completo,
    datos->>'fecha' AS fecha,
    datos->'cliente'->>'razonSocial' AS cliente_nombre,
    datos->'cliente'->>'numeroDocumento' AS cliente_nit,
    (datos->>'totalPagar')::NUMERIC(18,2) AS total_pagar,
    datos->>'estadoDian' AS estado_dian,
    datos->>'cufe' AS cufe,
    actualizado_en
FROM empresa_registros
WHERE coleccion = 'facturas' AND eliminado = FALSE;

CREATE OR REPLACE VIEW v_asientos_contables AS
SELECT
    empresa_id,
    registro_id AS id,
    (datos->>'numero')::INT AS numero,
    datos->>'fecha' AS fecha,
    datos->>'tipoComprobante' AS tipo_comprobante,
    datos->>'concepto' AS concepto,
    (datos->>'totalDebito')::NUMERIC(18,2) AS total_debito,
    (datos->>'totalCredito')::NUMERIC(18,2) AS total_credito,
    (datos->>'balanceado')::BOOLEAN AS balanceado,
    actualizado_en
FROM empresa_registros
WHERE coleccion = 'asientos' AND eliminado = FALSE;

CREATE OR REPLACE VIEW v_movimientos_tesoreria AS
SELECT
    empresa_id,
    registro_id AS id,
    datos->>'tipo' AS tipo,
    datos->>'consecutivoTipo' AS consecutivo,
    datos->>'fecha' AS fecha,
    datos->>'terceroNombre' AS tercero_nombre,
    datos->>'cuentaBancariaOCaja' AS cuenta,
    (datos->>'valor')::NUMERIC(18,2) AS valor,
    datos->>'concepto' AS concepto,
    actualizado_en
FROM empresa_registros
WHERE coleccion = 'movimientosTesoreria' AND eliminado = FALSE;
