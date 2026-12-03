const monedaUSD = new Intl.NumberFormat('es-EC', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const numeroMedida = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 2 });
const unidades = { G:'g', KG:'kg', LB:'lb', ML:'ml', L:'l', UNIDAD:'unid.', DOCENA:'doc.', PACA:'paca' };

export function dineroUSD(valor) {
  if (valor === null || valor === undefined || valor === '') return 'Pendiente';
  const numero = Number(valor);
  return Number.isFinite(numero) ? monedaUSD.format(numero) : 'Pendiente';
}

export function centavosDesdeUSD(valor) {
  const coincidencia = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(valor).trim());
  if (!coincidencia || coincidencia[1].length > 14) throw new Error('Ingresa un importe en USD con máximo dos decimales.');
  const centavos = BigInt(coincidencia[1]) * 100n + BigInt((coincidencia[2] || '').padEnd(2, '0') || '0');
  if (centavos > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('El importe supera el límite permitido.');
  return Number(centavos);
}

export function cantidadMedida(valor, unidad = '') {
  if (valor === null || valor === undefined || valor === '') return 'Pendiente';
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return 'Pendiente';
  const medida = numeroMedida.format(numero);
  const etiqueta = unidades[unidad] || unidad;
  return etiqueta ? medida + ' ' + etiqueta : medida;
}