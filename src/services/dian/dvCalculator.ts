/**
 * Algoritmo Oficial de la DIAN para el cálculo del Dígito de Verificación (DV)
 * Basado en el Módulo 11 con ponderaciones primas.
 */
export function calcularDigitoVerificacion(nit: string): string {
  // Limpiar cualquier carácter no numérico
  const nitLimpio = nit.replace(/\D/g, '');
  if (!nitLimpio) return '0';

  const primos = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];
  let suma = 0;
  const longitud = nitLimpio.length;

  for (let i = 0; i < longitud; i++) {
    const digito = parseInt(nitLimpio.charAt(longitud - 1 - i), 10);
    suma += digito * primos[i];
  }

  const residuo = suma % 11;

  if (residuo <= 1) {
    return residuo.toString();
  } else {
    return (11 - residuo).toString();
  }
}

/**
 * Valida si un NIT con su DV es matemáticamente correcto según la DIAN
 */
export function validarNitConDv(nit: string, dv: string): boolean {
  return calcularDigitoVerificacion(nit) === dv.trim();
}
