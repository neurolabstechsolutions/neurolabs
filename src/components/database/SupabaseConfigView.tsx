import React, { useState } from 'react';
import { 
  Database, 
  Cloud, 
  CloudOff, 
  RefreshCw, 
  UploadCloud, 
  DownloadCloud, 
  Trash2, 
  Copy, 
  Check, 
  AlertTriangle, 
  Key, 
  Globe, 
  ExternalLink,
  ShieldCheck,
  FileCode2,
  Lock,
  Sparkles,
  Server
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { SupabaseService } from '../../services/supabase/supabaseClient';
import { NeonWorkerService, DEFAULT_NEON_WORKER_URL } from '../../services/cloud/neonWorkerClient';
import { CloudProviderType } from '../../types';

export const SupabaseConfigView: React.FC = () => {
  const { 
    state, 
    configurarSupabase, 
    sincronizarConSupabase,
    seleccionarCloudProvider,
    configurarCloudNeon,
    iniciarSesionCloudNeon,
    sincronizarConNeon,
    migrarANeon,
    limpiarDatosSimuladosParaProduccion 
  } = useAppStore();

  const proveedorActivo: CloudProviderType = state.cloudProvider || 'NEON_WORKER';

  const supabaseConfig = state.supabaseConfig || {
    url: '',
    anonKey: '',
    conectado: false,
    modoDatosReales: false,
  };

  const neonConfig = state.cloudNeonConfig || {
    workerUrl: DEFAULT_NEON_WORKER_URL,
    empresaIdOrNit: state.empresa?.nit || '',
    username: 'admin',
    conectado: false,
  };

  const [url, setUrl] = useState(supabaseConfig.url || '');
  const [anonKey, setAnonKey] = useState(supabaseConfig.anonKey || '');
  const [probando, setProbando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error' | 'info'; texto: string } | null>(null);
  const [pestaña, setPestaña] = useState<'conexion' | 'script_sql'>('conexion');
  const [sqlCopiado, setSqlCopiado] = useState(false);
  const [modalLimpiarAbierto, setModalLimpiarAbierto] = useState(false);

  // Estados para Conexión Cliente Neon Cloud 24/7
  const [workerUrl, setWorkerUrl] = useState(neonConfig.workerUrl || DEFAULT_NEON_WORKER_URL);
  const [empresaIdOrNit, setEmpresaIdOrNit] = useState(neonConfig.empresaIdOrNit || state.empresa?.nit || '');
  const [neonUsername, setNeonUsername] = useState(neonConfig.username || 'admin');
  const [neonPassword, setNeonPassword] = useState('');
  const [neonProbando, setNeonProbando] = useState(false);
  const [neonLogueando, setNeonLogueando] = useState(false);
  const [neonSincronizando, setNeonSincronizando] = useState(false);

  const handleCambiarProveedor = (prov: CloudProviderType) => {
    seleccionarCloudProvider(prov);
    setMensaje(null);
  };

  const handleProbarNeonHealth = async () => {
    setNeonProbando(true);
    setMensaje(null);
    try {
      const res = await NeonWorkerService.testHealth(workerUrl);
      if (res.ok) {
        configurarCloudNeon({ workerUrl: workerUrl.trim().replace(/\/+$/, '') });
        setMensaje({ tipo: 'exito', texto: res.mensaje });
      } else {
        setMensaje({ tipo: 'error', texto: res.mensaje });
      }
    } finally {
      setNeonProbando(false);
    }
  };

  const handleLoginNeon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerUrl.trim() || !empresaIdOrNit.trim() || !neonUsername.trim() || !neonPassword) {
      setMensaje({ tipo: 'error', texto: 'Completa URL del Servidor Cloud, NIT/ID de Empresa, Usuario y Contraseña.' });
      return;
    }
    setNeonLogueando(true);
    setMensaje(null);
    try {
      const res = await iniciarSesionCloudNeon({
        workerUrl,
        empresaIdOrNit,
        username: neonUsername,
        password: neonPassword,
      });
      if (res.ok) {
        setNeonPassword('');
        setMensaje({
          tipo: 'exito',
          texto: `Sesión 24/7 conectada para ${res.empresa?.razonSocial || empresaIdOrNit} (Plan ${res.empresa?.plan || 'PYME'} — Licencia ${res.empresa?.estado || 'ACTIVO'}).`,
        });
      } else {
        setMensaje({ tipo: 'error', texto: res.error || 'Credenciales inválidas o licencia suspendida.' });
      }
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: `Error conectando con la nube: ${err.message}` });
    } finally {
      setNeonLogueando(false);
    }
  };

  const handleNeonSincronizar = async (direccion: 'SUBIR' | 'BAJAR' | 'MIGRAR') => {
    setNeonSincronizando(true);
    setMensaje(null);
    try {
      const res = direccion === 'MIGRAR' ? await migrarANeon() : await sincronizarConNeon(direccion);
      if (res.success) {
        setMensaje({ tipo: 'exito', texto: res.message || 'Operación en Neon PostgreSQL completada.' });
      } else {
        setMensaje({ tipo: 'error', texto: res.error || res.message || 'No se pudo completar la sincronización en Neon.' });
      }
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: err.message });
    } finally {
      setNeonSincronizando(false);
    }
  };

  // Probar conexión en vivo
  const handleProbarConexion = async () => {
    if (!url.trim() || !anonKey.trim()) {
      setMensaje({ tipo: 'error', texto: 'Debes ingresar la URL del Proyecto y la Anon Key.' });
      return;
    }

    if (anonKey.trim().startsWith('sb_secret_')) {
      setMensaje({ 
        tipo: 'error', 
        texto: 'Por seguridad, Supabase bloquea las Secret Keys en aplicaciones cliente/navegador. Por favor usa tu Publishable Key (empieza por sb_publishable_).' 
      });
      return;
    }

    setProbando(true);
    setMensaje(null);
    try {
      const res = await SupabaseService.testConnection(url, anonKey);
      if (res.ok) {
        await configurarSupabase({
          url: url.trim(),
          anonKey: anonKey.trim(),
          conectado: true,
        });
        setMensaje({ tipo: 'exito', texto: res.message });
      } else {
        await configurarSupabase({ conectado: false });
        setMensaje({ tipo: 'error', texto: res.message });
      }
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: `Error de conexión: ${err.message}` });
    } finally {
      setProbando(false);
    }
  };

  // Guardar configuración
  const handleGuardarConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await configurarSupabase({
      url: url.trim(),
      anonKey: anonKey.trim(),
    });
    setMensaje({ tipo: 'info', texto: 'Configuración guardada en el almacenamiento local.' });
  };

  // Sincronizar datos (Push / Pull)
  const handleSincronizar = async (direccion: 'SUBIR' | 'BAJAR') => {
    setSincronizando(true);
    setMensaje(null);
    try {
      const res = await sincronizarConSupabase(direccion);
      if (res.success) {
        setMensaje({
          tipo: 'exito',
          texto: direccion === 'SUBIR' 
            ? '¡Datos locales sincronizados y respaldados exitosamente en Supabase!' 
            : '¡Datos descargados exitosamente desde Supabase hacia tu base local!'
        });
      } else {
        setMensaje({ tipo: 'error', texto: `Error en la sincronización: ${res.error}` });
      }
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: err.message });
    } finally {
      setSincronizando(false);
    }
  };

  // Limpiar datos simulados
  const handleLimpiarDatos = () => {
    limpiarDatosSimuladosParaProduccion();
    setModalLimpiarAbierto(false);
    setMensaje({
      tipo: 'exito',
      texto: 'Se han eliminado los datos simulados. El sistema está 100% limpio y listo para operar con datos reales de NeuroLabs.'
    });
  };

  // Script SQL para copiar
  const scriptSql = `-- NEUROLABS TECH SOLUTIONS S.A.S. - ESQUEMA SUPABASE POSTGRESQL
-- Ejecutar en el SQL Editor de Supabase:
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

CREATE TABLE IF NOT EXISTS dian_config (
    id TEXT PRIMARY KEY DEFAULT 'principal',
    ambiente TEXT NOT NULL DEFAULT '2',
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

CREATE TABLE IF NOT EXISTS puc (
    codigo TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    clase INT NOT NULL,
    grupo INT NOT NULL,
    cuenta INT,
    subcuenta INT,
    nivel INT NOT NULL,
    naturaleza TEXT NOT NULL,
    permite_movimiento BOOLEAN NOT NULL DEFAULT TRUE,
    saldo_actual NUMERIC(18, 2) DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS terceros (
    id TEXT PRIMARY KEY,
    tipo_documento TEXT NOT NULL,
    numero_documento TEXT NOT NULL UNIQUE,
    dv TEXT,
    nombre_razon_social TEXT NOT NULL,
    nombre_comercial TEXT,
    tipo_persona TEXT NOT NULL,
    regimen TEXT NOT NULL,
    tipo_tercero TEXT NOT NULL,
    direccion TEXT NOT NULL,
    ciudad TEXT NOT NULL,
    departamento TEXT NOT NULL,
    correo TEXT,
    telefono TEXT,
    datos JSONB
);

CREATE TABLE IF NOT EXISTS productos (
    id TEXT PRIMARY KEY,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    tipo TEXT NOT NULL DEFAULT 'SERVICIO',
    precio_unitario NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    costo_unitario NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    tarifa_iva NUMERIC(5, 2) NOT NULL DEFAULT 19.00,
    cuenta_ingreso_puc TEXT NOT NULL DEFAULT '417505',
    cuenta_costo_puc TEXT DEFAULT '613505',
    stock_actual INT DEFAULT 0,
    unidad_medida TEXT DEFAULT 'WSD',
    datos JSONB
);

CREATE TABLE IF NOT EXISTS facturas (
    id TEXT PRIMARY KEY,
    numero_completo TEXT NOT NULL UNIQUE,
    prefijo TEXT NOT NULL,
    numero INT NOT NULL,
    fecha DATE NOT NULL,
    hora TEXT NOT NULL,
    fecha_vencimiento DATE,
    tercero_id TEXT,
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
    items JSONB NOT NULL,
    xml_ubl TEXT,
    asiento_id TEXT
);

CREATE TABLE IF NOT EXISTS compras (
    id TEXT PRIMARY KEY,
    proveedor_id TEXT,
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
    total_pagar NUMERIC(18, 2) NOT NULL,
    saldo_pendiente NUMERIC(18, 2) NOT NULL,
    estado_pago TEXT NOT NULL DEFAULT 'PENDIENTE',
    asiento_id TEXT
);

CREATE TABLE IF NOT EXISTS asientos_contables (
    id TEXT PRIMARY KEY,
    numero INT NOT NULL UNIQUE,
    fecha DATE NOT NULL,
    tipo_comprobante TEXT NOT NULL,
    concepto TEXT NOT NULL,
    origen_tipo TEXT,
    origen_id TEXT,
    lineas JSONB NOT NULL,
    total_debito NUMERIC(18, 2) NOT NULL,
    total_credito NUMERIC(18, 2) NOT NULL,
    balanceado BOOLEAN NOT NULL DEFAULT TRUE
);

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
    clase_riesgo_arl TEXT NOT NULL DEFAULT 'I',
    fecha_ingreso DATE NOT NULL,
    datos JSONB
);

CREATE TABLE IF NOT EXISTS movimientos_tesoreria (
    id TEXT PRIMARY KEY,
    tipo TEXT NOT NULL,
    clasificacion_dian TEXT DEFAULT 'NO_OPERACIONAL_INTERNO',
    consecutivo_tipo TEXT,
    numero INT NOT NULL,
    fecha DATE NOT NULL,
    tercero_id TEXT,
    tercero_nombre TEXT,
    cuenta_bancaria_o_caja TEXT NOT NULL,
    cuenta_contrapartida TEXT,
    motivo_ingreso TEXT,
    forma_pago TEXT NOT NULL DEFAULT 'Transferencia',
    valor NUMERIC(18, 2) NOT NULL,
    concepto TEXT NOT NULL,
    factura_afectada_id TEXT,
    compra_afectada_id TEXT,
    asiento_id TEXT,
    soporte_url TEXT,
    soporte_nombre TEXT,
    es_caja_menor BOOLEAN DEFAULT FALSE,
    es_aporte_especie BOOLEAN DEFAULT FALSE,
    descripcion_activo_especie TEXT,
    tarjeta_profesional TEXT,
    documento_beneficiario TEXT,
    porcentaje_retefuente NUMERIC(5, 2) DEFAULT 0.00,
    valor_retefuente NUMERIC(18, 2) DEFAULT 0.00,
    valor_neto_pagado NUMERIC(18, 2),
    proyecto_inversion_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- Actualización segura si movimientos_tesoreria ya existía previamente:
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS clasificacion_dian TEXT DEFAULT 'NO_OPERACIONAL_INTERNO';
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS consecutivo_tipo TEXT;
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS es_aporte_especie BOOLEAN DEFAULT FALSE;
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS descripcion_activo_especie TEXT;
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS tarjeta_profesional TEXT;
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS documento_beneficiario TEXT;
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS porcentaje_retefuente NUMERIC(5, 2) DEFAULT 0.00;
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS valor_retefuente NUMERIC(18, 2) DEFAULT 0.00;
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS valor_neto_pagado NUMERIC(18, 2);
ALTER TABLE movimientos_tesoreria ADD COLUMN IF NOT EXISTS proyecto_inversion_id TEXT;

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

CREATE TABLE IF NOT EXISTS gastos_caja_menor (
    id TEXT PRIMARY KEY,
    numero_vale INT NOT NULL,
    fecha DATE NOT NULL,
    proveedor TEXT NOT NULL,
    proveedor_documento TEXT,
    es_no_obligado_facturar BOOLEAN DEFAULT TRUE,
    documento_soporte_id TEXT,
    tarjeta_profesional TEXT,
    concepto TEXT NOT NULL,
    cuenta_gasto_puc TEXT NOT NULL DEFAULT '519595',
    valor NUMERIC(18, 2) NOT NULL,
    soporte_url TEXT,
    soporte_nombre TEXT,
    estado TEXT NOT NULL DEFAULT 'PENDIENTE_REEMBOLSO',
    fecha_legalizacion DATE,
    reembolso_id TEXT,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE gastos_caja_menor ADD COLUMN IF NOT EXISTS proveedor_documento TEXT;
ALTER TABLE gastos_caja_menor ADD COLUMN IF NOT EXISTS es_no_obligado_facturar BOOLEAN DEFAULT TRUE;
ALTER TABLE gastos_caja_menor ADD COLUMN IF NOT EXISTS documento_soporte_id TEXT;
ALTER TABLE gastos_caja_menor ADD COLUMN IF NOT EXISTS tarjeta_profesional TEXT;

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

CREATE TABLE IF NOT EXISTS documentos_soporte (
    id TEXT PRIMARY KEY,
    numero_completo TEXT NOT NULL UNIQUE,
    fecha DATE NOT NULL,
    proveedor_id TEXT,
    proveedor_nombre TEXT NOT NULL,
    proveedor_nit TEXT NOT NULL,
    descripcion_servicio TEXT NOT NULL,
    cuenta_gasto_puc TEXT NOT NULL DEFAULT '513530',
    valor_bruto NUMERIC(18, 2) NOT NULL,
    porcentaje_retefuente NUMERIC(5, 2) DEFAULT 0.00,
    valor_retefuente NUMERIC(18, 2) DEFAULT 0.00,
    valor_neto_pagar NUMERIC(18, 2) NOT NULL,
    cuds TEXT,
    estado_dian TEXT NOT NULL DEFAULT 'ACEPTADA',
    xml_ubl TEXT,
    asiento_id TEXT,
    datos JSONB,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ventas_rapidas (
    id TEXT PRIMARY KEY,
    numero_ticket INT NOT NULL,
    fecha DATE NOT NULL,
    hora TEXT NOT NULL,
    concepto TEXT NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    valor_unitario NUMERIC(18, 2) NOT NULL,
    valor_base_venta NUMERIC(18, 2),
    porcentaje_participacion NUMERIC(5, 2) DEFAULT 100.00,
    reportable_dian BOOLEAN DEFAULT FALSE,
    cuenta_ingreso_puc TEXT DEFAULT '429505',
    tarifa_iva NUMERIC(5, 2) DEFAULT 0.00,
    iva_valor NUMERIC(18, 2) DEFAULT 0.00,
    total NUMERIC(18, 2) NOT NULL,
    cuenta_destino_puc TEXT NOT NULL DEFAULT '110510',
    estado TEXT NOT NULL DEFAULT 'REGISTRADO_INTERNO',
    factura_consolidada_id TEXT,
    factura_consolidada_numero TEXT,
    asiento_id TEXT,
    proyecto_inversion_id TEXT,
    porcentaje_ahorro_aplicado NUMERIC(5, 2) DEFAULT 0.00,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE ventas_rapidas ADD COLUMN IF NOT EXISTS valor_base_venta NUMERIC(18, 2);
ALTER TABLE ventas_rapidas ADD COLUMN IF NOT EXISTS porcentaje_participacion NUMERIC(5, 2) DEFAULT 100.00;
ALTER TABLE ventas_rapidas ADD COLUMN IF NOT EXISTS reportable_dian BOOLEAN DEFAULT FALSE;
ALTER TABLE ventas_rapidas ADD COLUMN IF NOT EXISTS cuenta_ingreso_puc TEXT DEFAULT '429505';
ALTER TABLE ventas_rapidas ADD COLUMN IF NOT EXISTS proyecto_inversion_id TEXT;
ALTER TABLE ventas_rapidas ADD COLUMN IF NOT EXISTS porcentaje_ahorro_aplicado NUMERIC(5, 2) DEFAULT 0.00;

-- NUEVA TABLA: PROYECTOS Y METAS DE INVERSIÓN, COMPRAS Y AHORRO (PAPELERÍA / EQUIPOS / REVENTA)
CREATE TABLE IF NOT EXISTS proyectos_inversion (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    fecha_creacion DATE NOT NULL,
    frecuencia TEXT NOT NULL DEFAULT 'MENSUAL',
    numero_periodos INT NOT NULL DEFAULT 6,
    gasto_operativo_periodo NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    porcentaje_ahorro NUMERIC(5, 2) NOT NULL DEFAULT 25.00,
    aplicar_regla_6040 BOOLEAN NOT NULL DEFAULT TRUE,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    datos JSONB,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- NUEVA TABLA: ACTAS DE ASAMBLEA GENERAL DE ACCIONISTAS Y DICTAMEN PERICIAL
CREATE TABLE IF NOT EXISTS actas_asamblea (
    id TEXT PRIMARY KEY,
    numero_acta TEXT NOT NULL,
    tipo_reunion TEXT NOT NULL DEFAULT 'ORDINARIA',
    fecha DATE NOT NULL,
    hora TEXT,
    ciudad TEXT,
    presidente_nombre TEXT,
    secretario_nombre TEXT,
    contador_nombre TEXT,
    tarjeta_profesional_contador TEXT,
    quorum_pct NUMERIC(5, 2) NOT NULL DEFAULT 100.00,
    puntaje_integridad_pct NUMERIC(5, 2) NOT NULL DEFAULT 100.00,
    dictamen_general TEXT,
    utilidad_neta_distribuible NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    liquidez_neta_disponible NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    porcentaje_empresa NUMERIC(5, 2) NOT NULL DEFAULT 60.00,
    porcentaje_socios NUMERIC(5, 2) NOT NULL DEFAULT 40.00,
    observaciones TEXT,
    datos JSONB,
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- Políticas RLS abiertas para conexión por API Key:
ALTER TABLE empresa_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE dian_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE puc ENABLE ROW LEVEL SECURITY;
ALTER TABLE terceros ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE facturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE compras ENABLE ROW LEVEL SECURITY;
ALTER TABLE asientos_contables ENABLE ROW LEVEL SECURITY;
ALTER TABLE empleados ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos_tesoreria ENABLE ROW LEVEL SECURITY;
ALTER TABLE fondo_caja_menor ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos_caja_menor ENABLE ROW LEVEL SECURITY;
ALTER TABLE accionistas ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentos_soporte ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas_rapidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE proyectos_inversion ENABLE ROW LEVEL SECURITY;
ALTER TABLE actas_asamblea ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acceso publico" ON empresa_config;
DROP POLICY IF EXISTS "Acceso publico" ON dian_config;
DROP POLICY IF EXISTS "Acceso publico" ON puc;
DROP POLICY IF EXISTS "Acceso publico" ON terceros;
DROP POLICY IF EXISTS "Acceso publico" ON productos;
DROP POLICY IF EXISTS "Acceso publico" ON facturas;
DROP POLICY IF EXISTS "Acceso publico" ON compras;
DROP POLICY IF EXISTS "Acceso publico" ON asientos_contables;
DROP POLICY IF EXISTS "Acceso publico" ON empleados;
DROP POLICY IF EXISTS "Acceso publico" ON movimientos_tesoreria;
DROP POLICY IF EXISTS "Acceso publico" ON fondo_caja_menor;
DROP POLICY IF EXISTS "Acceso publico" ON gastos_caja_menor;
DROP POLICY IF EXISTS "Acceso publico" ON accionistas;
DROP POLICY IF EXISTS "Acceso publico" ON documentos_soporte;
DROP POLICY IF EXISTS "Acceso publico" ON ventas_rapidas;
DROP POLICY IF EXISTS "Acceso publico" ON proyectos_inversion;
DROP POLICY IF EXISTS "Acceso publico" ON actas_asamblea;

CREATE POLICY "Acceso publico" ON empresa_config FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON dian_config FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON puc FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON terceros FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON productos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON facturas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON compras FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON asientos_contables FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON empleados FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON movimientos_tesoreria FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON fondo_caja_menor FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON gastos_caja_menor FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON accionistas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON documentos_soporte FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON ventas_rapidas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON proyectos_inversion FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acceso publico" ON actas_asamblea FOR ALL USING (true) WITH CHECK (true);

-- Permisos de lectura y escritura para API Keys
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;

-- Carga inicial de Accionistas oficiales (21.097 Acciones = $21.097.000 COP, $0 saldo pendiente)
INSERT INTO accionistas (id, nombre_completo, tipo_documento, numero_documento, domicilio, acciones, valor_nominal, valor_pagado, saldo_pendiente, porcentaje_participacion, cargo_representacion, fecha_ingreso)
VALUES 
('acc-1', 'Jesús David Cantillo Parejo', 'CC', '1.080.022.532', 'Sitionuevo (Magdalena)', 12000, 1000.00, 12000000.00, 0.00, 56.88, 'Representante Legal Principal', '2026-01-02'),
('acc-2', 'Richard Nixon Acosta Almarales', 'CC', '1.080.671.023', 'Sitionuevo (Magdalena)', 8000, 1000.00, 8000000.00, 0.00, 37.92, 'Accionista', '2026-01-02'),
('acc-3', 'Jafet Asaf Navarro Gómez', 'CC', '1.192.906.318', 'Barranquilla (Atlántico)', 1097, 1000.00, 1097000.00, 0.00, 5.20, 'Accionista', '2026-01-02')
ON CONFLICT (numero_documento) DO UPDATE 
SET valor_pagado = EXCLUDED.valor_pagado, saldo_pendiente = EXCLUDED.saldo_pendiente, acciones = EXCLUDED.acciones;`;

  const handleCopiarSql = () => {
    navigator.clipboard.writeText(scriptSql);
    setSqlCopiado(true);
    setTimeout(() => setSqlCopiado(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Cabecera Ejecutiva + Selector de Motor Nube */}
      <div className="bg-slate-50/90 rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0F5132] text-white flex items-center justify-center shadow-sm">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Sincronización Cloud 24/7 (Respaldo Empresarial)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Conecta tu empresa con tus credenciales asignadas para respaldo automático y acceso seguro 24/7
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {proveedorActivo === 'NEON_WORKER' ? (
              neonConfig.bloqueoMensaje || neonConfig.licenciaEstado === 'SUSPENDIDO' ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-bold font-mono">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                  <span>Licencia Suspendida / Vencida</span>
                </div>
              ) : neonConfig.conectado ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0F5132] text-xs font-bold font-mono">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Cloud 24/7 Activo • {neonConfig.empresaNombre || neonConfig.empresaIdOrNit}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold font-mono">
                  <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                  <span>Sin Sesión Cloud</span>
                </div>
              )
            ) : supabaseConfig.conectado ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold font-mono">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Supabase Conectado</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold font-mono">
                <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                <span>Modo Local (Offline)</span>
              </div>
            )}

            {supabaseConfig.modoDatosReales && (
              <span className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold font-mono">
                Operación Contable Real
              </span>
            )}
          </div>
        </div>

        {/* Selector de Proveedor Cloud */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200/90">
          <button
            type="button"
            onClick={() => handleCambiarProveedor('NEON_WORKER')}
            className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3 ${
              proveedorActivo === 'NEON_WORKER'
                ? 'bg-white border-[#0F5132] ring-2 ring-[#0F5132]/15 shadow-sm'
                : 'bg-[#F3F6FA] border-slate-200/90 hover:bg-white'
            }`}
          >
            <div className={`p-2 rounded-lg ${proveedorActivo === 'NEON_WORKER' ? 'bg-[#0F5132] text-white' : 'bg-slate-200 text-slate-600'}`}>
              <Server className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">Nube Empresarial NeuroLabs 24/7</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-[#0F5132]">PRINCIPAL</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Conexión cifrada multi-empresa con respaldo automático en tiempo real y alta disponibilidad 24/7.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCambiarProveedor('SUPABASE')}
            className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3 ${
              proveedorActivo === 'SUPABASE'
                ? 'bg-white border-slate-900 ring-2 ring-slate-900/10 shadow-sm'
                : 'bg-[#F3F6FA] border-slate-200/90 hover:bg-white'
            }`}
          >
            <div className={`p-2 rounded-lg ${proveedorActivo === 'SUPABASE' ? 'bg-[#0F5132] text-white' : 'bg-slate-200 text-slate-600'}`}>
              <Cloud className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">Supabase Cloud (Respaldo Alterno)</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">LEGACY</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Conexión directa a un proyecto Supabase propio (útil solo si deseas mantener un respaldo paralelo).
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Alerta de Bloqueo de Licencia Remoto */}
      {proveedorActivo === 'NEON_WORKER' && neonConfig.bloqueoMensaje && (
        <div className="p-4 rounded-xl border border-red-300 bg-red-50 text-red-900 text-xs flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Sincronización en la Nube Bloqueada por Administración SaaS</p>
            <p className="mt-1">{neonConfig.bloqueoMensaje} Comunícate con el equipo de soporte de NeuroLabs para reactivar o renovar tu licencia.</p>
          </div>
        </div>
      )}

      {/* Alerta de Mensaje */}
      {mensaje && (
        <div className={`p-4 rounded-xl border text-xs flex items-center justify-between ${
          mensaje.tipo === 'exito' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
          mensaje.tipo === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
          'bg-blue-50 border-blue-200 text-blue-800'
        }`}>
          <span>{mensaje.texto}</span>
          <button onClick={() => setMensaje(null)} className="font-bold underline ml-4">
            Cerrar
          </button>
        </div>
      )}

      {/* ==================== PROVEEDOR 1: NUBE EMPRESARIAL 24/7 (SOLO CLIENTE) ==================== */}
      {proveedorActivo === 'NEON_WORKER' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#0F5132]" />
                Credenciales Asignadas a tu Empresa
              </h3>
              {neonConfig.conectado && (
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
                  Plan {neonConfig.plan || 'PYME'} • {neonConfig.licenciaEstado || 'ACTIVO'}
                  {neonConfig.fechaVencimiento ? ` • Vence ${neonConfig.fechaVencimiento.slice(0, 10)}` : ''}
                </span>
              )}
            </div>

            <form onSubmit={handleLoginNeon} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Servidor Cloud Asignado (URL)
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    value={workerUrl}
                    onChange={(e) => setWorkerUrl(e.target.value)}
                    placeholder="https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200/90 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132] font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    NIT o ID Empresa
                  </label>
                  <input
                    type="text"
                    value={empresaIdOrNit}
                    onChange={(e) => setEmpresaIdOrNit(e.target.value)}
                    placeholder="902100749-9"
                    className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132] font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Usuario Cloud
                  </label>
                  <input
                    type="text"
                    value={neonUsername}
                    onChange={(e) => setNeonUsername(e.target.value)}
                    placeholder="admin"
                    className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132] font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Contraseña Cloud
                  </label>
                  <input
                    type="password"
                    value={neonPassword}
                    onChange={(e) => setNeonPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 text-xs border border-slate-200/90 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132] font-mono"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleProbarNeonHealth}
                  disabled={neonProbando}
                  className="flex items-center gap-2 px-4 py-2 border border-slate-200/90 bg-slate-50/90 text-slate-800 rounded-lg text-xs font-bold hover:bg-slate-100 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${neonProbando ? 'animate-spin' : ''}`} />
                  <span>{neonProbando ? 'Verificando...' : 'Probar Conexión'}</span>
                </button>

                <button
                  type="submit"
                  disabled={neonLogueando}
                  className="flex items-center gap-2 px-4 py-2 bg-[#0F5132] hover:bg-[#0c4128] text-white rounded-lg text-xs font-bold disabled:opacity-50 shadow-sm"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>{neonLogueando ? 'Autenticando...' : 'Conectar & Iniciar Sesión'}</span>
                </button>
              </div>
            </form>

            {/* Panel de Sincronización */}
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0F5132]" />
                Sincronización Contable en Tiempo Real
              </h4>

              <p className="text-xs text-slate-500 leading-relaxed">
                Cada cambio que registras en facturas, asientos, nómina o caja menor se respalda automáticamente en la nube de tu empresa. Usa estos botones si cambias de equipo o deseas forzar un respaldo inmediato.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleNeonSincronizar('MIGRAR')}
                  disabled={neonSincronizando || !neonConfig.conectado}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#0F5132] hover:bg-[#0c4128] text-white rounded-lg text-xs font-bold disabled:opacity-40 shadow-sm"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{neonSincronizando ? 'Sincronizando...' : 'Subir / Respaldar a la Nube (Push)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNeonSincronizar('BAJAR')}
                  disabled={neonSincronizando || !neonConfig.conectado}
                  className="flex items-center gap-2 px-4 py-2.5 bg-slate-50/90 hover:bg-slate-100 border border-slate-200/90 text-slate-800 rounded-lg text-xs font-bold disabled:opacity-40"
                >
                  <DownloadCloud className="w-4 h-4 text-[#0F5132]" />
                  <span>Descargar de la Nube (Pull)</span>
                </button>
              </div>

              {neonConfig.ultimaSincronizacion && (
                <p className="text-[11px] text-slate-400 font-mono">
                  Última sincronización: {new Date(neonConfig.ultimaSincronizacion).toLocaleString('es-CO')}
                </p>
              )}
            </div>
          </div>

          {/* Columna Derecha Cliente */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0F5132]" />
                Activación de tu Empresa
              </h3>
              <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
                <li>Solicita al área de tecnología de <strong>NeuroLabs</strong> tus credenciales de acceso (NIT, Usuario y Contraseña).</li>
                <li>Ingrésalas en el formulario y presiona <strong>Conectar &amp; Iniciar Sesión</strong>.</li>
                <li>Al conectar, el sistema cargará automáticamente la contabilidad de tu empresa (o preparará tu PUC limpio si es tu primer ingreso).</li>
              </ol>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-red-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-red-600 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4" />
                <span>Transición a Datos Reales</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Limpia registros de prueba en local y en la nube activa dejando intactos el PUC, tu empresa y tus catálogos base.
              </p>
              <button
                type="button"
                onClick={() => setModalLimpiarAbierto(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
              >
                <Trash2 className="w-4 h-4" />
                <span>Limpiar Datos Simulados (Modo Real)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PROVEEDOR 2: SUPABASE LEGACY / RESPALDO ==================== */}
      {proveedorActivo === 'SUPABASE' && (
        <>
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <button
              onClick={() => setPestaña('conexion')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                pestaña === 'conexion'
                  ? 'bg-[#0F5132] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Cloud className="w-4 h-4" />
              <span>Configuración & Sincronización</span>
            </button>

            <button
              onClick={() => setPestaña('script_sql')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                pestaña === 'script_sql'
                  ? 'bg-[#0F5132] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileCode2 className="w-4 h-4" />
              <span>Script SQL de Tablas Supabase</span>
            </button>
          </div>

      {/* PESTAÑA 1: CONFIGURACIÓN Y SINCRONIZACIÓN */}
      {pestaña === 'conexion' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Formulario de Credenciales */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Key className="w-4 h-4 text-slate-600" />
                Credenciales de tu Proyecto Supabase
              </h3>
              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 font-medium"
              >
                <span>Ir al Panel de Supabase</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <form onSubmit={handleGuardarConfig} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Project URL (URL del Proyecto)
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://xyzabcdefg.supabase.co"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 font-mono"
                    required
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Se encuentra en Supabase: *Project Settings &gt; Configuration &gt; API &gt; Project URL*.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Anon Public Key (Clave Pública Anon)
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    value={anonKey}
                    onChange={(e) => setAnonKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    autoComplete="current-password"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 font-mono"
                    required
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Clave anónima pública de tu proyecto en *Project Settings &gt; Configuration &gt; API*.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleProbarConexion}
                  disabled={probando}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition-all shadow-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${probando ? 'animate-spin' : ''}`} />
                  <span>{probando ? 'Probando...' : 'Probar Conexión'}</span>
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 transition-all"
                >
                  Guardar Credenciales
                </button>
              </div>
            </form>

            {/* Panel de Sincronización */}
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Sincronización de Información
              </h4>
              <p className="text-xs text-slate-500">
                Sube tus datos locales hacia la base de datos de Supabase o descarga la información centralizada en caso de usar múltiples equipos.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleSincronizar('SUBIR')}
                  disabled={sincronizando || !supabaseConfig.conectado}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-lg text-xs font-bold disabled:opacity-40 transition-all"
                >
                  <UploadCloud className="w-4 h-4 text-slate-700" />
                  <span>Subir Datos a Supabase (Push)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSincronizar('BAJAR')}
                  disabled={sincronizando || !supabaseConfig.conectado}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-lg text-xs font-bold disabled:opacity-40 transition-all"
                >
                  <DownloadCloud className="w-4 h-4 text-slate-700" />
                  <span>Descargar de Supabase (Pull)</span>
                </button>
              </div>

              {supabaseConfig.ultimaSincronizacion && (
                <p className="text-[11px] text-slate-400 font-mono">
                  Última sincronización exitosa: {new Date(supabaseConfig.ultimaSincronizacion).toLocaleString('es-CO')}
                </p>
              )}
            </div>
          </div>

          {/* Columna Derecha: Modo Producción & Limpieza */}
          <div className="space-y-6">
            {/* Tarjeta Paso a Paso */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Pasos para Conectar
              </h3>
              <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
                <li>Ve a la pestaña <strong>Script SQL de Tablas</strong> y cópialo.</li>
                <li>En tu proyecto de Supabase, entra a <strong>SQL Editor</strong>.</li>
                <li>Pega el script y presiona <strong>Run</strong> (se crearán todas las tablas).</li>
                <li>Copia tu <strong>URL</strong> y <strong>Anon Key</strong> desde *Project Settings &gt; API*.</li>
                <li>Pégalas a la izquierda y presiona <strong>Probar Conexión</strong>.</li>
              </ol>
            </div>

            {/* Zona de Limpieza para Datos Reales */}
            <div className="bg-white rounded-2xl p-5 border border-red-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-red-600 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4" />
                <span>Transición a Datos Reales</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Si deseas comenzar a facturar y registrar tu empresa real sin ver los ejemplos simulados (facturas de prueba, compras de prueba), puedes limpiar la base de datos dejando únicamente el catálogo del PUC y la configuración de NeuroLabs.
              </p>

              <button
                type="button"
                onClick={() => setModalLimpiarAbierto(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
              >
                <Trash2 className="w-4 h-4" />
                <span>Limpiar Datos Simulados (Modo Real)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: VISOR DEL SCRIPT SQL */}
      {pestaña === 'script_sql' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Script SQL de Creación de Tablas para Supabase
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Copia este script completo y pégalo en el **SQL Editor** de tu proyecto Supabase para inicializar la base de datos PostgreSQL.
              </p>
            </div>

            <button
              onClick={handleCopiarSql}
              className="flex items-center gap-2 px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-lg text-xs font-bold transition-all shadow-sm"
            >
              {sqlCopiado ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>¡Copiado al Portapapeles!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copiar Script SQL</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto text-[11px] font-mono text-emerald-400 max-h-[500px] leading-relaxed">
            <pre>{scriptSql}</pre>
          </div>
        </div>
      )}
        </>
      )}

      {/* Modal de Confirmación de Limpieza */}
      {modalLimpiarAbierto && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">
                ¿Limpiar datos simulados para Producción?
              </h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Esta acción eliminará todas las facturas, notas de crédito, compras, cotizaciones y nóminas de prueba generadas por el sistema. 
                <br /><br />
                <strong>Se conservarán:</strong> el Plan Único de Cuentas (PUC Colombia completo), los datos fiscales de <strong>NEUROLABS TECH SOLUTIONS S.A.S.</strong> y los parámetros de la DIAN.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalLimpiarAbierto(false)}
                className="flex-1 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleLimpiarDatos}
                className="flex-1 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm"
              >
                Sí, Limpiar e Iniciar Real
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
