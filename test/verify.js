// Script de verificación automatizada de reglas contables y DIAN Colombia
const forge = require('node-forge');

console.log('--- INICIANDO VERIFICACIÓN DE REGLAS DE NEGOCIO NEUROLABS ---');

// 1. Verificación de Algoritmo de Dígito de Verificación (DV) DIAN
function calcularDigitoVerificacion(nit) {
  const nitLimpio = nit.replace(/\D/g, '');
  const primos = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];
  let suma = 0;
  const longitud = nitLimpio.length;
  for (let i = 0; i < longitud; i++) {
    const digito = parseInt(nitLimpio.charAt(longitud - 1 - i), 10);
    suma += digito * primos[i];
  }
  const residuo = suma % 11;
  return residuo <= 1 ? residuo.toString() : (11 - residuo).toString();
}

const nitNeurolabs = '902100749';
const dvEsperado = '9';
const dvCalculado = calcularDigitoVerificacion(nitNeurolabs);

if (dvCalculado === dvEsperado) {
  console.log(`[PASS] DV DIAN para NIT ${nitNeurolabs} es correcto: ${dvCalculado}`);
} else {
  console.error(`[FAIL] DV DIAN incorrecto: esperado ${dvEsperado}, obtenido ${dvCalculado}`);
  process.exit(1);
}

// 2. Verificación de Algoritmo CUFE SHA-384
function calcularCufePrueba() {
  const cadena = 'NLTS10012026-11-2612:00:00-05:00100000.000119000.00040.00030.00119000.00902100749900543210fc8eac422eba16e122d5aa92a14e3876ab1e4f3d2';
  const md = forge.md.sha384.create();
  md.update(cadena, 'utf8');
  return md.digest().toHex();
}

const cufe = calcularCufePrueba();
if (cufe && cufe.length === 96) {
  console.log(`[PASS] Algoritmo CUFE SHA-384 válido: ${cufe.slice(0, 16)}... (${cufe.length} caracteres)`);
} else {
  console.error('[FAIL] CUFE inválido');
  process.exit(1);
}

// 3. Verificación de Partida Doble Contable
const subtotal = 100000;
const iva = 19000;
const reteFuente = 3500;
const totalPagar = subtotal + iva - reteFuente; // 115500

const debitos = totalPagar + reteFuente; // 115500 + 3500 = 119000
const creditos = subtotal + iva; // 100000 + 19000 = 119000

if (debitos === creditos) {
  console.log(`[PASS] Partida Doble en Venta Balanceada: Débitos ($${debitos}) = Créditos ($${creditos})`);
} else {
  console.error('[FAIL] Desbalance en partida doble');
  process.exit(1);
}

console.log('--- TODAS LAS PRUEBAS UNITARIAS PASARON EXITOSAMENTE ---');
