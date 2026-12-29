const UNIDADES = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
const ESPECIALES = [
  'DIEZ',
  'ONCE',
  'DOCE',
  'TRECE',
  'CATORCE',
  'QUINCE',
  'DIECISÉIS',
  'DIECISIETE',
  'DIECIOCHO',
  'DIECINUEVE',
];
const DECENAS = [
  '',
  'DIEZ',
  'VEINTE',
  'TREINTA',
  'CUARENTA',
  'CINCUENTA',
  'SESENTA',
  'SETENTA',
  'OCHENTA',
  'NOVENTA',
];
const CENTENAS = [
  '',
  'CIENTO',
  'DOSCIENTOS',
  'TRESCIENTOS',
  'CUATROCIENTOS',
  'QUINIENTOS',
  'SEISCIENTOS',
  'SETECIENTOS',
  'OCHOCIENTOS',
  'NOVECIENTOS',
];

function convertirGrupo(n: number): string {
  if (n === 0) return '';
  if (n === 100) return 'CIEN';

  const c = Math.floor(n / 100);
  const resto = n % 100;
  const d = Math.floor(resto / 10);
  const u = resto % 10;

  let texto = CENTENAS[c];
  if (resto === 0) return texto;

  let parteDecena = '';
  if (resto < 10) {
    parteDecena = UNIDADES[u];
  } else if (resto < 20) {
    parteDecena = ESPECIALES[resto - 10];
  } else if (resto < 30) {
    parteDecena = u === 0 ? 'VEINTE' : `VEINTI${UNIDADES[u].toLowerCase()}`.toUpperCase();
  } else {
    parteDecena = u === 0 ? DECENAS[d] : `${DECENAS[d]} Y ${UNIDADES[u]}`;
  }

  return texto ? `${texto} ${parteDecena}` : parteDecena;
}

export function numeroAPesosLetras(valor: number): string {
  const entero = Math.max(0, Math.round(valor));
  if (entero === 0) return 'CERO PESOS M/CTE';

  const millones = Math.floor(entero / 1_000_000);
  const restoMillones = entero % 1_000_000;
  const miles = Math.floor(restoMillones / 1000);
  const unidades = restoMillones % 1000;

  const partes: string[] = [];

  if (millones > 0) {
    if (millones === 1) partes.push('UN MILLÓN');
    else partes.push(`${convertirGrupo(millones)} MILLONES`);
  }

  if (miles > 0) {
    if (miles === 1) partes.push('MIL');
    else partes.push(`${convertirGrupo(miles)} MIL`);
  }

  if (unidades > 0) {
    partes.push(convertirGrupo(unidades));
  }

  const sufijoDe = restoMillones === 0 && millones > 0 ? ' DE PESOS M/CTE' : entero === 1 ? ' PESO M/CTE' : ' PESOS M/CTE';
  return `${partes.join(' ')}${sufijoDe}`.replace(/\s+/g, ' ').trim();
}

export function formatCOP(valor: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Math.round(valor || 0));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
