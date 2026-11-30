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

function imagenFactura(hoja, factura) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const fondo = document.createElementNS(ns, "rect");
  fondo.setAttribute("width", "100%");
  fondo.setAttribute("height", "100%");
  fondo.setAttribute("fill", "#fffcf5");
  svg.append(fondo);
  let y = 64;
  function escribir(texto, destacado = false) {
    const palabras = String(texto).match(/\S{1,56}/gu) || [];
    let linea = "";
    function dibujar() {
      const t = document.createElementNS(ns, "text");
      t.setAttribute("x", "40");
      t.setAttribute("y", String(y));
      t.setAttribute("fill", destacado ? "#725525" : "#25211d");
      t.setAttribute("font-family", "monospace");
      t.setAttribute("font-size", destacado ? "24" : "20");
      t.textContent = linea;
      svg.append(t);
      y += destacado ? 38 : 30;
    }
    for (const palabra of palabras) {
      if (linea && linea.length + palabra.length + 1 > 56) { dibujar(); linea = ""; }
      linea += (linea ? " " : "") + palabra;
    }
    if (linea) dibujar();
  }
  escribir("VÁLORA   /   FACTURA DE PEDIDO", true);
  escribir(factura.numero + "   ·   Pedido #" + factura.pedidoId, true);
  for (const dato of hoja.querySelectorAll(".factura-datos > div")) escribir(dato.firstChild.textContent + ": " + dato.lastChild.textContent);
  y += 20;
  escribir("CONCEPTOS", true);
  for (const fila of hoja.querySelectorAll("tbody tr")) {
    const [nombre, cantidad, precio, importe] = [...fila.cells].map(celda => celda.textContent);
    escribir(nombre);
    escribir(cantidad + " × " + precio + " = " + importe);
    y += 10;
  }
  escribir("TOTAL " + factura.moneda + "   " + formatoMoneda(factura.totalCentavos), true);
  for (const parrafo of hoja.querySelectorAll(":scope > p")) escribir(parrafo.textContent);
  svg.setAttribute("width","840"); svg.setAttribute("height",String(y + 20));
  svg.setAttribute("viewBox","0 0 840 " + (y + 20));
  const img = nodo("img", "factura-imagen");
  img.alt = "Imagen de la factura " + factura.numero + " del pedido #" + factura.pedidoId;
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  const descargar = nodo("a","cuenta-control","Descargar imagen");
  descargar.href = img.src;
  descargar.download = factura.numero + ".svg";
  const bloque = nodo("div","factura-vista-imagen");
  bloque.append(img, descargar);
  return bloque;
}

export async function abrirFacturasPedido(id, disponibles, vistaInicial = "texto") {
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
    const facturas = disponibles ?? (await solicitarApi("cuenta/ordenes/" + encodeURIComponent(id) + "/facturas")).facturas;
    if (!dialogo.open) return;
    estado.textContent = facturas.length ? "" : "Este pedido todavía no tiene factura.";
    if (!facturas.length) return;
    for (const [i, factura] of facturas.entries()) versiones.append(new Option(factura.numero + (factura.estado === "ANULADA" ? " · Anulada" : " · Emitida"), String(i)));
    seleccion.hidden = facturas.length === 1;
    let vista = vistaInicial;
    const controles = nodo("div", "factura-formatos");
    const opciones = ["texto", "imagen"].map(tipo => {
      const accion = boton(tipo === "texto" ? "Ver texto" : "Ver imagen", () => { vista = tipo; pintar(); }, "cuenta-control");
      controles.append(accion);
      return accion;
    });
    dialogo.insertBefore(controles, contenido);
    const pintar = () => {
      const factura = facturas[Number(versiones.value)];
      const hoja = documento(factura);
      contenido.replaceChildren(vista === "texto" ? hoja : imagenFactura(hoja, factura));
      opciones.forEach((op,i) => op.setAttribute("aria-pressed",String((i === 0) === (vista === "texto"))));
    };
    versiones.addEventListener("change", pintar);
    pintar();
    imprimir.hidden = false;
  } catch (error) { estado.textContent = error.message; }
}
