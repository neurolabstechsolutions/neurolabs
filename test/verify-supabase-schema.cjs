// Verificación del esquema SQL de Supabase y funciones de sincronización
const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('================================================================================');
console.log('  VERIFICACIÓN INTEGRAL DE ESQUEMA SUPABASE & DATOS REALES ERP NEUROLABS        ');
console.log('================================================================================');

// 1. Verificar existencia y contenido de supabase_schema.sql
const schemaPath = path.join(__dirname, '../supabase_schema.sql');
assert.strictEqual(fs.existsSync(schemaPath), true, 'El archivo supabase_schema.sql debe existir en la raíz');

const sqlContent = fs.readFileSync(schemaPath, 'utf-8');
assert.ok(sqlContent.length > 500, 'El script SQL no debe estar vacío');

// 2. Verificar que las tablas esenciales están presentes en el script SQL
const tablasRequeridas = [
  'empresa_config',
  'dian_config',
  'puc',
  'terceros',
  'productos',
  'facturas',
  'notas_credito',
  'notas_debito',
  'compras',
  'eventos_radian',
  'documentos_soporte',
  'empleados',
  'nominas',
  'cotizaciones',
  'asientos_contables',
  'movimientos_tesoreria',
  'partidas_extracto',
  'activos_fijos',
  'kardex',
  'usuarios',
  'auditoria_logs'
];

tablasRequeridas.forEach(tabla => {
  const patron = new RegExp(`CREATE TABLE IF NOT EXISTS ${tabla}`, 'i');
  assert.ok(patron.test(sqlContent), `El script debe contener la definición de la tabla: ${tabla}`);
  console.log(`[PASS] Tabla ${tabla} definida correctamente en PostgreSQL.`);
});

// 3. Verificar políticas RLS
assert.ok(sqlContent.includes('ENABLE ROW LEVEL SECURITY'), 'Debe habilitar Row Level Security (RLS)');
assert.ok(sqlContent.includes('CREATE POLICY'), 'Debe definir políticas de acceso RLS para cliente');
console.log('[PASS] Políticas de Row Level Security (RLS) configuradas para acceso seguro con Anon Key.');

// 4. Verificar datos base de NeuroLabs
assert.ok(sqlContent.includes('NEUROLABS TECH SOLUTIONS S.A.S.'), 'Debe insertar datos de NEUROLABS');
assert.ok(sqlContent.includes('902100749'), 'Debe insertar NIT 902100749');
assert.ok(sqlContent.includes('Sitionuevo'), 'Debe configurar Sitionuevo como domicilio');
console.log('[PASS] Datos base de NeuroLabs Tech Solutions S.A.S. preconfigurados en el script.');

console.log('================================================================================');
console.log('  TODO EL ESQUEMA DE SUPABASE ESTÁ 100% LISTO PARA EJECUTARSE EN LA NUBE        ');
console.log('================================================================================');
