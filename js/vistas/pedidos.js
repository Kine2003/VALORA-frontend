import { avisoPlazo } from "../modelos/pedidos.js";
import { nodo, boton, campo } from "./formularios.js";
import { admiteSimulacion, descripcionPago, METODOS_PAGO } from "../modelos/pagos.js";
import { formatoMoneda } from "../modelos/carrito.js";

const etiquetas = {
  NUEVA: "Recibida", EN_REVISION: "En revisión", COTIZADA: "Cotizada", CONFIRMADA: "Confirmada",
  EN_PROCESO: "En preparación", ENTREGADA: "Entregada", RECHAZADA: "Rechazada", CANCELADA: "Cancelada",
};
const pasos = ["NUEVA", "EN_REVISION", "COTIZADA", "CONFIRMADA", "EN_PROCESO", "ENTREGADA"];
const terminales = ["ENTREGADA", "CANCELADA", "RECHAZADA"];

export function fechaPedido(valor) {
  if (!valor) return "Fecha por confirmar";
  const fecha = new Date(String(valor).slice(0, 10) + "T12:00:00");
  if (Number.isNaN(fecha.getTime())) return "Fecha por confirmar";
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "short", year: "numeric" }).format(fecha);
}

function detallePedido(pedido) {
  const detalle = nodo("details");
  detalle.append(nodo("summary", "", "Ver platos y detalles"));
  for (const plato of pedido.lineas ?? []) {
    const linea = nodo("div", "pedido-linea");
    linea.append(nodo("strong", "", plato.paquete || plato.nombre || "Menú contratado"), nodo("p", "", plato.menu || ""));
    if (plato.personas) linea.append(nodo("small", "", plato.personas + " personas"));
    if (plato.extras?.length) linea.append(nodo("p", "", plato.extras.map(e => e.nombre).join(", ")));
    if (plato.notas) linea.append(nodo("p", "", plato.notas));
    detalle.append(linea);
  }
  if (!pedido.lineas?.length) detalle.append(nodo("p", "", "El equipo confirmará el menú durante la revisión."));
  if (pedido.cliente) detalle.append(nodo("p", "", [pedido.cliente, pedido.correo, pedido.telefono].filter(Boolean).join(" · ")));
  if (pedido.entrega) detalle.append(nodo("p", "", pedido.entrega === "DOMICILIO" ? "Entrega a domicilio · " + (pedido.direccion || "Por confirmar") : "Retiro coordinado"));
  if (pedido.mensaje) detalle.append(nodo("p", "", pedido.mensaje));
  return detalle;
}

function controlesPago(pedido, alPagar) {
  const acciones = nodo("div", "orden-pago-acciones");
  const metodo = campo("Método de prueba", "text", "TRANSFERENCIA", METODOS_PAGO);
  const pagar = boton("Simular pago", async () => {
    pagar.disabled = true;
    try { await alPagar(pedido.id, metodo.input.value); }
    finally { pagar.disabled = false; }
  }, "boton boton-borde");
  acciones.append(metodo.label, pagar);
  return acciones;
}

function tarjetaPedido(pedido, alPagar, alEditar) {
  const card = nodo("article", "pedido-tarjeta");
  const cabecera = nodo("div", "pedido-cabecera"), titulo = nodo("div");
  titulo.append(nodo("small", "", pedido.tipo === "PEDIDO" ? "Pedido" : "Cotización"), nodo("h4", "", "#" + pedido.id));
  cabecera.append(titulo, nodo("span", "pastilla-estado estado-" + String(pedido.estado).toLowerCase(), etiquetas[pedido.estado] || pedido.estado));
  const datos = nodo("div", "pedido-datos");
  datos.append(nodo("p", "", fechaPedido(pedido.fechaEvento) + (pedido.horaEvento ? " · " + pedido.horaEvento : "")), nodo("strong", "", formatoMoneda(Number(pedido.totalCentavos || 0))));
  if (pedido.personas) datos.append(nodo("small", "", pedido.personas + " personas"));
  card.append(cabecera, datos);
  if (pasos.includes(pedido.estado)) {
    const progreso = nodo("ol", "pedido-progreso");
    progreso.setAttribute("aria-label", "Progreso de la solicitud");
    for (const [orden, paso] of pasos.entries()) {
      const item = nodo("li", orden <= pasos.indexOf(pedido.estado) ? "completo" : "", etiquetas[paso]);
      if (paso === pedido.estado) item.setAttribute("aria-current", "step");
      progreso.append(item);
    }
    card.append(progreso);
  }
  card.append(detallePedido(pedido));
  if (pedido.tipo === "PEDIDO") card.append(nodo("p", "pedido-pago", descripcionPago(pedido)));
  if (pedido.cambioPendiente) {
    card.append(nodo("p", "pedido-plazo", "Cambios pendientes de aprobación. Aquí se muestran los datos vigentes."));
    if (pedido.cambioPendiente.resumen) {
      const propuesta = nodo("details");
      propuesta.append(nodo("summary", "", "Ver cambios solicitados"), nodo("pre", "pedido-resumen-cambio", pedido.cambioPendiente.resumen));
      card.append(propuesta);
    }
  }
  if (pedido.tipo === "PEDIDO" && pedido.editable && !pedido.cambioPendiente && alEditar) card.append(boton("Solicitar cambios", () => alEditar(pedido), "boton boton-borde"));
  if (admiteSimulacion(pedido) && pedido.limitePago) card.append(nodo("p", "pedido-plazo", avisoPlazo(pedido.fechaEvento) + " Si el pago sigue pendiente al vencer el plazo, el pedido se cancela."));
  if (admiteSimulacion(pedido)) card.append(controlesPago(pedido, alPagar), nodo("small", "pedido-nota", "Demostración sin movimiento de dinero."));
  return card;
}

export function pintarPedidos(lista, solicitudes, { alPagar, alEditar }) {
  const herramientas = nodo("li", "pedidos-herramientas");
  const resumen = nodo("div", "pedidos-resumen");
  const enCurso = solicitudes.filter(s => !terminales.includes(s.estado)).length;
  const total = solicitudes.reduce((suma, s) => suma + Number(s.totalCentavos || 0), 0);
  for (const [titulo, valor] of [["Solicitudes", solicitudes.length], ["En curso", enCurso], ["Total de referencia", formatoMoneda(total)]]) {
    const dato = nodo("div");
    dato.append(nodo("small", "", titulo), nodo("strong", "", valor));
    resumen.append(dato);
  }
  const filtros = nodo("div", "pedidos-filtros");
  const tipo = campo("Tipo de solicitud", "text", "", [{ id: "PEDIDO", nombre: "Pedidos" }, { id: "COTIZACION", nombre: "Cotizaciones" }]);
  const filtro = campo("Estado", "text", "", Object.entries(etiquetas).map(([id, nombre]) => ({ id, nombre })));
  tipo.input.options[0].textContent = "Todos los tipos";
  filtro.input.options[0].textContent = "Todos los estados";
  filtros.append(tipo.label, filtro.label);
  herramientas.append(resumen, filtros);
  const tarjetas = nodo("li", "pedidos-tarjetas");
  lista.replaceChildren(herramientas, tarjetas);
  function render() {
    const filas = solicitudes.filter(s => (!tipo.input.value || s.tipo === tipo.input.value) && (!filtro.input.value || s.estado === filtro.input.value));
    tarjetas.replaceChildren(...filas.map(s => tarjetaPedido(s, alPagar, alEditar)));
    if (!filas.length) tarjetas.append(nodo("p", "cuenta-vacia", solicitudes.length ? "No hay solicitudes con estos filtros." : "Aquí aparecerán tus pedidos y cotizaciones."));
  }
  tipo.input.addEventListener("change", render);
  filtro.input.addEventListener("change", render);
  render();
}
