import { solicitarApi } from "../modelos/api.js";
import { formatoMoneda } from "../modelos/carrito.js";
import { METODOS_PAGO } from "../modelos/pagos.js";
import { boton, nodo } from "./formularios.js";

const fechaLocal = new Intl.DateTimeFormat("es-EC", { dateStyle: "long", timeZone: "America/Guayaquil" });

function documento(factura) {
  const hoja = nodo("article", "factura-hoja");
  const marca = nodo("div", "factura-marca");
  const logo = nodo("img");
  logo.src = "assets/logo-valora.svg";
  logo.alt = "";
  marca.append(logo, nodo("span", "", "Válora"));
  const encabezado = nodo("header");
  const numero = nodo("div");
  numero.append(nodo("small", "", "Factura de pedido"), nodo("h3", "", factura.numero), nodo("p", "", "Pedido #" + factura.pedidoId));
  encabezado.append(marca, numero);
  hoja.append(encabezado);
  const fecha = new Date(factura.fechaEmision);
  const datos = nodo("dl", "factura-datos");
  const metodo = METODOS_PAGO.find(m => m.id === factura.metodoPago)?.nombre || factura.metodoPago;
  for (const [nombre, valor] of [["Cliente", factura.cliente], ["Identificación", factura.identificacion],
    ["Correo", factura.correo], ["Dirección", factura.direccion], ["Fecha de emisión", Number.isNaN(fecha.getTime()) ? "" : fechaLocal.format(fecha)],
    ["Método de pago", metodo], ["Estado", factura.estado === "ANULADA" ? "Anulada" : "Emitida"]]) {
    if (!valor) continue;
    const dato = nodo("div");
    dato.append(nodo("dt", "", nombre), nodo("dd", "", valor));
    datos.append(dato);
  }
  hoja.append(datos);
  const tabla = nodo("table", "factura-lineas"), cabeza = nodo("thead"), titulos = nodo("tr"), cuerpo = nodo("tbody");
  for (const etiqueta of ["Detalle", "Cant.", "Unitario", "Importe"]) {
    const th = nodo("th", "", etiqueta);
    th.scope = "col"; titulos.append(th);
  }
  cabeza.append(titulos);
  for (const linea of factura.lineas ?? []) {
    const fila = nodo("tr");
    for (const texto of [linea.descripcion, linea.cantidad, formatoMoneda(linea.precioUnitarioCentavos), formatoMoneda(linea.totalCentavos)]) fila.append(nodo("td", "", texto));
    cuerpo.append(fila);
  }
  tabla.append(cabeza, cuerpo);
  const total = nodo("div", "factura-total");
  total.append(nodo("span", "", "Total " + (factura.moneda || "USD")), nodo("strong", "", formatoMoneda(factura.totalCentavos)));
  hoja.append(tabla, total);
  hoja.append(nodo("p", "factura-leyenda", "Comprobante de pago simulado · Sin validez tributaria"));
  if (factura.motivoAnulacion) hoja.append(nodo("p", "", "Motivo de anulación: " + factura.motivoAnulacion));
  if (factura.observaciones) hoja.append(nodo("p", "", factura.observaciones));
  return hoja;
}

export async function abrirFacturasPedido(id) {
  const dialogo = nodo("dialog", "factura-dialogo");
  dialogo.setAttribute("aria-labelledby", "titulo-facturas");
  const cabecera = nodo("div", "cuenta-dialogo-cabecera"), titulo = nodo("h2", "", "Facturas del pedido #" + id);
  titulo.id = "titulo-facturas";
  cabecera.append(titulo, boton("Cerrar", () => dialogo.close(), "cuenta-control"));
  const estado = nodo("p", "", "Consultando facturas…");
  estado.setAttribute("role", "status");
  const seleccion = nodo("label", "factura-selector", "Factura");
  const versiones = nodo("select");
  seleccion.append(versiones);
  seleccion.hidden = true;
  const contenido = nodo("div", "factura-contenido");
  const imprimir = boton("Imprimir o guardar PDF", () => window.print(), "boton boton-morado");
  imprimir.hidden = true;
  dialogo.append(cabecera, estado, seleccion, contenido, imprimir);
  document.body.append(dialogo);
  dialogo.addEventListener("close", () => dialogo.remove(), { once: true });
  dialogo.showModal();
  try {
    const { facturas } = await solicitarApi("cuenta/ordenes/" + encodeURIComponent(id) + "/facturas");
    if (!dialogo.open) return;
    estado.textContent = facturas.length ? "" : "Este pedido todavía no tiene factura.";
    if (!facturas.length) return;
    for (const [i, factura] of facturas.entries()) versiones.append(new Option(factura.numero + (factura.estado === "ANULADA" ? " · Anulada" : " · Emitida"), String(i)));
    seleccion.hidden = facturas.length === 1;
    const pintar = () => contenido.replaceChildren(documento(facturas[Number(versiones.value)]));
    versiones.addEventListener("change", pintar);
    pintar();
    imprimir.hidden = false;
  } catch (error) { estado.textContent = error.message; }
}
