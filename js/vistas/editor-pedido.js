import { nodo, boton, campo, botonEliminar } from "./formularios.js";
import { crearLinea, calcularTotales, formatoMoneda, nombreComida, validarCliente, MAX_LINEAS } from "../modelos/carrito.js";
import { primeraFechaServicio, hoyEnQuito, avisoPlazo } from "../modelos/pedidos.js";

function opciones(select, lista, valor) {
  select.replaceChildren(...lista.map(item => new Option(item.nombre, item.id)));
  if (valor && lista.some(item => item.id === valor)) select.value = valor;
}

function filaPaquete(productos, inicial, quitar, actualizar) {
  const idLinea = inicial.id ? String(inicial.id) : undefined;
  const caja = nodo("fieldset", "edicion-paquete");
  caja.append(nodo("legend", "", "Paquete del pedido"));
  const grid = nodo("div", "pedido-campos");
  valores.motivo = pedido.motivo || "";
  const producto = campo("Paquete", "text", inicial.productoId, productos);
  producto.input.required = true;
  const comida = campo("Comida", "text", "", []);
  const menu = campo("Menú", "text", "", []);
  const cantidad = campo("Personas", "number", inicial.personas);
  Object.assign(cantidad.input, { step: "1", required: true });
  const notas = campo("Indicaciones del paquete", "text", inicial.notas);
  notas.input.maxLength = 180;
  const extras = nodo("fieldset", "pedido-extras");
  function verOferta(cargar = false) {
    const actual = productos.find(p => p.id === producto.input.value);
    const oferta = actual?.ofertas.find(o => o.tipoComida === comida.input.value);
    extras.replaceChildren();
    opciones(menu.input, oferta?.menus || [], cargar && inicial.menuId);
    if (cargar && inicial.menuId && !oferta?.menus.some(m => m.id === inicial.menuId)) {
      menu.input.prepend(new Option("Selecciona un menú disponible", ""));
      menu.input.value = "";
    }
    menu.input.required = true;
    if (!oferta) return;
    cantidad.input.min = oferta.minPersonas;
    cantidad.input.max = oferta.maxPersonas;
    if (!cargar || !cantidad.input.value) cantidad.input.value = oferta.minPersonas;
    if (oferta.extras.length) extras.append(nodo("legend", "", "Complementos por persona"));
    for (const extra of oferta.extras) {
      const label = nodo("label");
      const check = nodo("input");
      check.type = "checkbox";
      check.value = extra.id;
      check.checked = cargar && (inicial.extrasIds || inicial.extras?.map(e => e.id) || []).includes(extra.id);
      label.append(check, document.createTextNode(extra.nombre + " · " + formatoMoneda(extra.precioCentavos)));
      extras.append(label);
    }
  }
  function verProducto(cargar = false) {
    const actual = productos.find(p => p.id === producto.input.value);
    opciones(comida.input, (actual?.ofertas || []).map(o => ({ id: o.tipoComida, nombre: nombreComida(o.tipoComida) })), cargar && inicial.tipoComida);
    verOferta(cargar);
  }
  producto.input.addEventListener("change", () => { verProducto(); actualizar(); });
  comida.input.addEventListener("change", () => { verOferta(); actualizar(); });
  verProducto(true);
  grid.append(producto.label, comida.label, menu.label, cantidad.label, notas.label);
  caja.append(grid, extras, boton("Quitar paquete", quitar, "boton boton-borde"));
  if (inicial.productoId && !productos.some(p => p.id === inicial.productoId)) caja.prepend(nodo("p", "", "Este paquete ya no está disponible. Elige otro o quítalo del pedido."));
  function leer() {
    return crearLinea(productos.find(p => p.id === producto.input.value), {
      tipoComida: comida.input.value, menuId: menu.input.value, personas: cantidad.input.valueAsNumber,
      extrasIds: [...extras.querySelectorAll("input:checked")].map(i => i.value), notas: notas.input.value,
    }, idLinea);
  }
  return { caja, leer };
}

export function abrirEditorPedido(pedido, productos, admin, guardar, retirar) {
  const dialogo = nodo("dialog", "editor-pedido");
  dialogo.setAttribute("aria-labelledby", "titulo-edicion");
  const form = nodo("form", "pedido-form");
  const titulo = nodo("h2", "", (admin ? "Editar pedido #" : "Solicitar cambios al pedido #") + pedido.id);
  titulo.id = "titulo-edicion";
  const cerrar = boton("Cerrar", () => dialogo.close(), "boton boton-borde");
  const cabecera = nodo("div", "pedido-cabecera");
  cabecera.append(titulo, cerrar);
  form.append(cabecera);
  if (!admin) form.append(nodo("p", "", "Tu pedido conserva sus datos actuales hasta que Válora apruebe el cambio."));
  const pagado = ["SIMULADO", "PAGADO"].includes(pedido.estadoPago);
  if (pagado) form.append(nodo("p", "pedido-plazo", "Si cambia el total, tendrás que volver a confirmar el pago de prueba."));
  const valores = { nombre: pedido.cliente, correo: pedido.correo, telefono: pedido.telefono, fecha: pedido.fechaEvento?.slice(0,10), hora: pedido.horaEvento?.slice(0,5), entrega: pedido.entrega?.toLowerCase(), direccion: pedido.direccion, notas: pedido.mensaje };
  const grid = nodo("div", "pedido-campos");
  const inputs = {};
  const campos = [
    ["motivo", "Nombre de la orden", "text", 120],
    ["nombre", "Nombre y apellido", "text", 80], ["correo", "Correo electrónico", "email", 120], ["telefono", "Teléfono", "tel", 30],
    ["fecha", "Fecha del servicio", "date"], ["hora", "Hora del servicio", "time"], ["entrega", "Forma de entrega", "text"],
    ["direccion", "Dirección de entrega", "text", 180], ["notas", "Indicaciones generales", "text", 300],
  ];
  for (const [clave, texto, tipo, max] of campos) {
    const f = campo(texto, tipo, valores[clave], clave === "entrega" ? [{ id: "retiro", nombre: "Retiro coordinado" }, { id: "domicilio", nombre: "Entrega en Quito" }] : undefined);
    f.input.name = clave;
    f.input.required = !["notas", "direccion"].includes(clave);
    if (max) f.input.maxLength = max;
    inputs[clave] = f.input;
    grid.append(f.label);
  }
  inputs.fecha.min = pagado || !pedido.limitePago ? hoyEnQuito() : primeraFechaServicio();
  const plazo = nodo("p", "pedido-plazo", avisoPlazo(inputs.fecha.value));
  plazo.hidden = pagado || !pedido.limitePago;
  inputs.fecha.addEventListener("change", () => { plazo.textContent = avisoPlazo(inputs.fecha.value); });
  function verDireccion() {
    inputs.direccion.required = inputs.entrega.value === "domicilio";
    inputs.direccion.parentElement.hidden = !inputs.direccion.required;
  }
  inputs.entrega.addEventListener("change", verDireccion);
  verDireccion();
  const lineas = nodo("div", "edicion-lineas"), filas = [];
  const total = nodo("strong");
  const error = nodo("p", "gestion-error");
  error.setAttribute("role", "alert");
  const agregar = boton("Añadir paquete", () => agregarFila({}), "boton boton-borde");
  function actualizar() {
    agregar.disabled = filas.length >= MAX_LINEAS;
    try {
      total.textContent = "Total de referencia · " + formatoMoneda(calcularTotales(filas.map(f => f.leer()), productos, inputs.entrega.value).totalCentavos);
    } catch { total.textContent = "Completa los paquetes para ver el total."; }
  }
  function agregarFila(inicial) {
    const fila = filaPaquete(productos, inicial, () => {
      filas.splice(filas.indexOf(fila), 1);
      fila.caja.remove();
      actualizar();
      agregar.focus();
    }, actualizar);
    filas.push(fila);
    lineas.append(fila.caja);
    actualizar();
  }
  for (const linea of pedido.lineas || []) agregarFila(linea);
  form.addEventListener("input", actualizar);
  const enviar = nodo("button", "boton boton-morado", admin ? "Guardar pedido" : "Enviar para aprobación");
  enviar.type = "submit";
  form.append(grid, plazo, lineas, agregar, total, error, enviar);
  if (retirar) form.append(botonEliminar('Eliminar pedido','¿Cancelar el pedido #'+pedido.id+'? El cliente verá el cambio en su historial.',async()=>{
    await retirar(); dialogo.close();
  }, mensaje=>{error.textContent=mensaje;}));
  dialogo.append(form);
  document.body.append(dialogo);
  dialogo.addEventListener("close", () => dialogo.remove(), { once: true });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    error.textContent = "";
    enviar.disabled = true;
    try {
      const contacto = Object.fromEntries(Object.entries(inputs).map(([k, input]) => [k, input.value.trim()]));
      if (contacto.entrega === "retiro") contacto.direccion = "";
      const errores = validarCliente(contacto, inputs.fecha.min);
      if (Object.keys(errores).length) { inputs[Object.keys(errores)[0]].focus(); throw new Error(Object.values(errores)[0]); }
      if (!filas.length) throw new Error("Agrega al menos un paquete al pedido.");
      const seleccion = filas.map(f => f.leer());
      calcularTotales(seleccion, productos, contacto.entrega);
      await guardar({ contacto, lineas: seleccion });
      dialogo.close();
    } catch (e) { error.textContent = e.message; }
    finally { enviar.disabled = false; }
  });
  dialogo.showModal();
}
