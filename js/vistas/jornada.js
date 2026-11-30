import { nodo, boton } from './formularios.js';

export function fechaTrabajo(valor) {
  if (!valor) return 'Fecha por confirmar';
  const fecha = new Date(String(valor).slice(0, 10) + 'T12:00:00');
  return Number.isNaN(fecha.getTime()) ? 'Fecha por confirmar' : new Intl.DateTimeFormat('es-EC', {day:'numeric',month:'long'}).format(fecha);
}

/** Renders only the operational projection supplied by the server. */
export function pintarTrabajo(contenedor, solicitudes = [], {entregas = false, confirmar} = {}) {
  if (!solicitudes.length) { contenedor.append(nodo('p','equipo-vacio', entregas ? 'No tienes entregas pendientes.' : 'No hay servicios programados para hoy.')); return; }
  const lista = nodo('div','equipo-servicios');
  for (const servicio of solicitudes) {
    const tarjeta = nodo('article','equipo-servicio');
    tarjeta.append(nodo('p','admin-etiqueta',servicio.estado.replaceAll('_',' ')), nodo('h3','',`Servicio #${servicio.id}`), nodo('p','',fechaTrabajo(servicio.fechaEvento) + (servicio.horaEvento ? ` · ${servicio.horaEvento}` : '')));
    if (entregas) {
      tarjeta.append(nodo('p','',servicio.direccion || 'Dirección pendiente'));
      if (servicio.cliente) tarjeta.append(nodo('p','',servicio.cliente));
      if (servicio.telefono) tarjeta.append(nodo('p','',`Teléfono: ${servicio.telefono}`));
      if (servicio.estado === 'EN_PROCESO') {
        const accion = boton('Confirmar entrega', async () => {
          if (!globalThis.confirm('¿Confirmar que este pedido fue entregado?')) return;
          accion.disabled = true;
          try { await confirmar(servicio.id); } finally { accion.disabled = false; }
        },'boton');
        tarjeta.append(accion);
      }
    } else {
      if (servicio.personas !== undefined) tarjeta.append(nodo('p','',`${servicio.personas} personas`));
      for (const linea of servicio.lineas ?? []) tarjeta.append(nodo('p','',`${linea.menu} · ${linea.personas} personas`));
    }
    lista.append(tarjeta);
  }
  contenedor.append(lista);
}
