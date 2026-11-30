import { avisoPlazo } from "../modelos/pedidos.js";
import { nodo, boton, campo } from "./formularios.js";
import { admiteSimulacion, descripcionPago, METODOS_PAGO } from "../modelos/pagos.js";
import { formatoMoneda } from "../modelos/carrito.js";
import { abrirFacturasPedido } from "./factura-pedido.js";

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

function sumarDato(lista, nombre, valor) {
  const par = nodo("div");
  par.append(nodo("dt", "", nombre), nodo("dd", "", valor));
  lista.append(par);
}

function detallePedido(pedido) {
  const detalle = nodo("details", "orden-detalle");
  detalle.append(nodo("summary", "", "Menú y datos del servicio"));
  for (const plato of pedido.lineas ?? []) {
    const linea = nodo("div", "pedido-linea");
    const texto = nodo("div");
    texto.append(nodo("strong", "", plato.paquete || plato.nombre || "Menú contratado"));
    if (plato.menu) texto.append(nodo("p", "", plato.menu));
    if (plato.extras?.length) texto.append(nodo("p", "", "Extras: " + plato.extras.map(e => e.nombre).join(", ")));
    if (plato.notas) texto.append(nodo("p", "", plato.notas));
    linea.append(texto);
    if (plato.personas) linea.append(nodo("small", "", plato.personas + " pers."));
    detalle.append(linea);
  }
  if (!pedido.lineas?.length) detalle.append(nodo("p", "", "El equipo confirmará el menú durante la revisión."));
  const contacto = [pedido.cliente, pedido.empresa, pedido.correo, pedido.telefono].filter(Boolean);
  if (contacto.length || pedido.direccion || pedido.mensaje) {
    const datos = nodo("dl", "orden-contacto");
    if (contacto.length) sumarDato(datos, "Contacto", contacto.join(" · "));
    if (pedido.direccion) sumarDato(datos, "Dirección", pedido.direccion);
    if (pedido.mensaje) sumarDato(datos, "Indicaciones", pedido.mensaje);
    detalle.append(datos);
  }
  return detalle;
}

function controlesPago(pedido, alPagar) {
  const controles = nodo("details", "orden-detalle orden-cobro");
  controles.append(nodo("summary", "", "Opciones de pago"));
  if (pedido.limitePago && pedido.fechaEvento) controles.append(nodo("p", "pedido-plazo", avisoPlazo(pedido.fechaEvento) + " Si vence el plazo sin pago, se cancela el pedido."));
  const acciones = nodo("div", "orden-pago-acciones");
  const metodo = campo("Método de prueba", "text", pedido.metodoPago || "TRANSFERENCIA", METODOS_PAGO);
  metodo.input.required = true;
  const pagar = boton("Simular pago", async () => {
    if (!metodo.input.reportValidity()) return;
    pagar.disabled = true;
    try { await alPagar(pedido.id, metodo.input.value); }
    finally { pagar.disabled = false; }
  }, "boton boton-morado");
  acciones.append(metodo.label, pagar);
  controles.append(acciones, nodo("small", "pedido-nota", "Este pago de prueba no mueve dinero."));
  return controles;
}

function tarjetaPedido(pedido, alPagar, alEditar) {
  const card = nodo("article", "orden-ficha");
  card.id = "pedido-" + pedido.id;
  card.tabIndex = -1;
  const esPedido = pedido.tipo === "PEDIDO";
  const cabecera = nodo("header", "orden-cabeza");
  const nombre = nodo("div");
  nombre.append(nodo("small", "orden-folio", (esPedido ? "Pedido #" : "Cotización #") + pedido.id),
    nodo("h3", "", pedido.motivo || pedido.lineas?.[0]?.paquete || (esPedido ? "Servicio de catering" : "Cotización de catering")));
  const importe = nodo("div", "orden-importe");
  importe.append(nodo("small", "", esPedido ? "Total del pedido" : "Total de referencia"),
    nodo("strong", "", esPedido || pedido.totalCentavos ? formatoMoneda(Number(pedido.totalCentavos || 0)) : "Por cotizar"));
  cabecera.append(nombre, importe);
  const datos = nodo("dl", "orden-datos");
  sumarDato(datos, "Fecha del servicio", fechaPedido(pedido.fechaEvento) + (pedido.horaEvento ? " · " + pedido.horaEvento.slice(0, 5) : ""));
  const personas = pedido.personas || pedido.lineas?.reduce((s, l) => s + Number(l.personas || 0), 0);
  if (personas) sumarDato(datos, "Personas", String(personas));
  if (pedido.entrega) sumarDato(datos, "Entrega", pedido.entrega === "DOMICILIO" ? "A domicilio" : "Retiro coordinado");
  if (esPedido) sumarDato(datos, "Pago", descripcionPago(pedido));
  card.append(cabecera, datos);
  const tracking = nodo("section", "orden-tracking");
  const encabezado = nodo("div", "orden-tracking-cabecera");
  encabezado.append(nodo("h4", "", "Seguimiento"), nodo("span", "pastilla-estado estado-" + String(pedido.estado).toLowerCase(), etiquetas[pedido.estado] || pedido.estado));
  tracking.append(encabezado);
  if (pasos.includes(pedido.estado)) {
    const progreso = nodo("ol", "orden-pasos");
    progreso.setAttribute("aria-label", "Etapas del servicio");
    for (const [orden, paso] of pasos.entries()) {
      const item = nodo("li", orden <= pasos.indexOf(pedido.estado) ? "alcanzado" : "", etiquetas[paso]);
      if (paso === pedido.estado) item.setAttribute("aria-current", "step");
      progreso.append(item);
    }
    tracking.append(progreso);
  }
  card.append(tracking, detallePedido(pedido));
  if (pedido.cambioPendiente) {
    const propuesta = nodo("details", "orden-detalle orden-propuesta");
    propuesta.append(nodo("summary", "", "Cambio pendiente de aprobación"),
      nodo("p", "", "Tu pedido conserva los datos actuales hasta que el equipo apruebe el cambio."));
    if (pedido.cambioPendiente.resumen) propuesta.append(nodo("pre", "pedido-resumen-cambio", pedido.cambioPendiente.resumen));
    card.append(propuesta);
  }
  if (admiteSimulacion(pedido) && !pedido.cambioPendiente && alPagar) card.append(controlesPago(pedido, alPagar));
  if (esPedido) {
    const acciones = nodo("div", "orden-acciones");
    acciones.append(boton("Ver facturas", () => abrirFacturasPedido(pedido.id), "cuenta-control"));
    if (pedido.editable && !pedido.cambioPendiente && alEditar) acciones.append(boton("Solicitar cambios", () => alEditar(pedido), "cuenta-control"));
    card.append(acciones);
  }
  return card;
}

export function pintarPedidos(lista, solicitudes, { alPagar, alEditar }) {
  const herramientas = nodo("li", "pedidos-herramientas");
  const resumen = nodo("div", "cuenta-cifras");
  const enCurso = solicitudes.filter(s => !terminales.includes(s.estado)).length;
  const total = solicitudes.reduce((suma, s) => suma + Number(s.totalCentavos || 0), 0);
  for (const [titulo, valor] of [["Solicitudes", solicitudes.length], ["En curso", enCurso], ["Total de referencia", formatoMoneda(total)]]) {
    const dato = nodo("div");
    dato.append(nodo("small", "", titulo), nodo("strong", "", valor));
    resumen.append(dato);
  }
  const barra = nodo("div", "orden-barra");
  const filtros = nodo("div", "orden-filtros");
  const tipo = campo("Tipo", "text", "", [{ id: "PEDIDO", nombre: "Pedidos" }, { id: "COTIZACION", nombre: "Cotizaciones" }]);
  const filtro = campo("Estado", "text", "", Object.entries(etiquetas).map(([id, nombre]) => ({ id, nombre })));
  tipo.input.options[0].textContent = "Todos";
  filtro.input.options[0].textContent = "Todos";
  filtros.append(tipo.label, filtro.label);
  barra.append(nodo("h2", "", "Historial"), filtros);
  herramientas.append(resumen, barra);
  const tarjetas = nodo("li", "pedidos-tarjetas");
  lista.replaceChildren(herramientas, tarjetas);
  function render() {
    const filas = solicitudes.filter(s => (!tipo.input.value || s.tipo === tipo.input.value) && (!filtro.input.value || s.estado === filtro.input.value));
    tarjetas.replaceChildren(...filas.map(s => tarjetaPedido(s, alPagar, alEditar)));
    if (!filas.length) {
      const vacio = nodo("div", "cuenta-bienvenida");
      vacio.append(nodo("h3", "", solicitudes.length ? "Ninguna solicitud coincide" : "Aún no tienes pedidos"));
      if (solicitudes.length) vacio.append(boton("Quitar filtros", () => { tipo.input.value = ""; filtro.input.value = ""; render(); }, "cuenta-control"));
      else {
        const catalogo = nodo("a", "boton boton-morado", "Explorar el catálogo");
        catalogo.href = "index.html#paquetes";
        vacio.append(catalogo);
      }
      tarjetas.append(vacio);
    }
  }
  tipo.input.addEventListener("change", render);
  filtro.input.addEventListener("change", render);
  render();
  return id => {
    tipo.input.value = ""; filtro.input.value = ""; render();
    const objetivo = document.getElementById("pedido-" + id);
    objetivo?.focus({ preventScroll: true });
    objetivo?.scrollIntoView({ block: "start" });
  };
}
