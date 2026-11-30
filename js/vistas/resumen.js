import { ETIQUETAS_ESTADO } from '../modelos/panel.js';
import { nodo as crear } from './formularios.js';

const $ = id => document.getElementById(id);
const moneda = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });
export const entero = new Intl.NumberFormat("es-EC");

export function fechaHora(valor) {
  if (!valor) return "Sin fecha";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-EC", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(fecha);
}

export function fechaDia(valor) {
  if (!valor) return "Por definir";
  const fecha = new Date(String(valor).slice(0, 10) + "T12:00:00");
  if (Number.isNaN(fecha.getTime())) return "Por definir";
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "short", year: "numeric" }).format(fecha);
}

export function fechaEvento(solicitud) {
  if (!solicitud.fechaEvento) return "Por definir";
  return fechaDia(solicitud.fechaEvento) + (solicitud.horaEvento ? ` · ${solicitud.horaEvento}` : "");
}

export function monto(centavos) {
  return moneda.format(Number(centavos ?? 0) / 100);
}

export function pastillaEstado(estado) {
  const pastilla = crear("span", `pastilla-estado estado-${String(estado).toLowerCase()}`, ETIQUETAS_ESTADO[estado] ?? estado);
  return pastilla;
}

export function renderMetricas(resumen) {
  if (!resumen) return;
  const valores = {
    solicitudes: entero.format(resumen.solicitudes),
    nuevas: entero.format(resumen.nuevas),
    ingreso: monto(resumen.ingresoConfirmadoCentavos),
    clientes: entero.format(resumen.clientes),
    proximos: entero.format(resumen.proximos),
    personas: entero.format(resumen.personas),
  };
  for (const [clave, valor] of Object.entries(valores)) {
    const nodo = document.querySelector(`[data-metrica="${clave}"]`);
    if (nodo) nodo.textContent = valor;
  }
  const detalles = {
    solicitudes: `${entero.format(resumen.pedidos)} pedidos · ${entero.format(resumen.cotizaciones)} cotizaciones`,
    nuevas: resumen.nuevas ? "Requieren revisión" : "Todo al día",
    ingreso: `${entero.format(resumen.confirmadas)} solicitudes confirmadas o en proceso`,
    clientes: "Con pedidos o cotizaciones registradas",
    proximos: "Eventos desde hoy",
    personas: "Suma de personas en los pedidos",
  };
  for (const [clave, valor] of Object.entries(detalles)) {
    const nodo = document.querySelector(`[data-detalle="${clave}"]`);
    if (nodo) nodo.textContent = valor;
  }
  const contador = $("contador-solicitudes");
  contador.textContent = entero.format(resumen.nuevas);
  contador.hidden = !resumen.nuevas;
}

export function renderGrafico(resumen) {
  const contenedor = $("grafico-estados");
  if (!contenedor || !resumen) return;
  contenedor.replaceChildren();
  const datos = resumen.porEstado ?? [];
  if (!datos.some(fila => fila.cantidad > 0)) {
    contenedor.append(crear("p", "admin-ayuda", "Todavía no hay solicitudes registradas."));
    return;
  }
  const maximo = Math.max(1, ...datos.map(fila => fila.cantidad));
  for (const fila of datos) {
    const envoltura = crear("div", "grafico-fila");
    const etiqueta = crear("span", "", ETIQUETAS_ESTADO[fila.estado] ?? fila.estado);
    const barra = crear("span", "grafico-barra");
    const relleno = document.createElement("i");
    relleno.style.width = `${Math.round((fila.cantidad / maximo) * 100)}%`;
    barra.append(relleno);
    const cantidad = crear("b", "", entero.format(fila.cantidad));
    envoltura.append(etiqueta, barra, cantidad);
    contenedor.append(envoltura);
  }
}

export function renderRecientes(resumen) {
  const contenedor = $("lista-recientes");
  if (!contenedor || !resumen) return;
  contenedor.replaceChildren();
  const recientes = resumen.recientes ?? [];
  if (!recientes.length) {
    contenedor.append(crear("p", "admin-ayuda", "Las nuevas solicitudes aparecerán aquí."));
    return;
  }
  for (const solicitud of recientes) {
    const fila = crear("div", "reciente");
    const principal = crear("div");
    principal.append(crear("strong", "", `${solicitud.tipo === "PEDIDO" ? "Pedido" : "Cotización"} #${solicitud.id} · ${solicitud.cliente}`));
    principal.append(crear("span", "", `${fechaHora(solicitud.creadoEn)} · ${monto(solicitud.totalCentavos)}`));
    fila.append(principal, pastillaEstado(solicitud.estado));
    contenedor.append(fila);
  }
}
