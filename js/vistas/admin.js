import { mostrarPropuesta } from "./revision-solicitud.js";
import { boton } from "./formularios.js";
import { ESTADOS, ETIQUETAS_ESTADO, solicitudesFiltradas } from '../modelos/panel.js';
import { descripcionPago } from '../modelos/pagos.js';
import { fechaHora, fechaEvento, entero, monto, pastillaEstado } from './resumen.js';
import { nodo as crear } from './formularios.js';

const $ = id => document.getElementById(id);
const TIPOS_COMIDA = { DESAYUNO: "Desayuno", ALMUERZO: "Almuerzo", MERIENDA: "Merienda" };

export function pintarUsuario(sesion) {
  const nombre = sesion.usuario?.nombre ?? "Administrador";
  $("admin-nombre").textContent = nombre;
  $("admin-correo").textContent = sesion.usuario?.correo ?? "";
  const iniciales = nombre.split(/\s+/u).filter(Boolean).slice(0, 2).map(parte => parte[0].toUpperCase()).join("");
  $("admin-avatar").textContent = iniciales || "AV";
}

export function poblarEstados() {
  for (const id of ["filtro-estado", "detalle-estado"]) {
    const select = $(id);
    if (!select) continue;
    for (const estado of ESTADOS) {
      select.append(new Option(ETIQUETAS_ESTADO[estado], estado));
    }
  }
  $("fecha-panel").textContent = new Intl.DateTimeFormat("es-EC", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date());
}

function crearSelectorEstado(solicitud, { editable, actualizarEstado }) {
  if (!editable) return pastillaEstado(solicitud.estado);
  const select = document.createElement("select");
  select.className = "selector-estado";
  select.dataset.id = solicitud.id;
  select.setAttribute("aria-label", `Estado de la solicitud ${solicitud.id}`);
  for (const estado of ESTADOS) {
    const opcion = new Option(ETIQUETAS_ESTADO[estado], estado, false, estado === solicitud.estado);
    select.append(opcion);
  }
  select.addEventListener("change", () => void actualizarEstado(solicitud, select));
  return select;
}

export function renderSolicitudes(estadoApp, acciones) {
  const contenedor = $("tabla-solicitudes");
  const vacio = $("vacio-solicitudes");
  if (!contenedor) return;
  const filas = solicitudesFiltradas(estadoApp);
  contenedor.replaceChildren();
  $("resumen-filtro").textContent = `${entero.format(filas.length)} de ${entero.format(estadoApp.solicitudes.length)} solicitudes.`;
  if (!filas.length) {
    vacio.hidden = false;
    contenedor.hidden = true;
    return;
  }
  vacio.hidden = true;
  contenedor.hidden = false;

  const tabla = crear("table", "tabla-admin");
  const thead = document.createElement("thead");
  const filaCabecera = document.createElement("tr");
  for (const titulo of ["Solicitud", "Cliente", "Evento", "Total", "Estado", ""]) {
    filaCabecera.append(crear("th", "", titulo));
  }
  thead.append(filaCabecera);
  const tbody = document.createElement("tbody");

  for (const solicitud of filas) {
    const fila = document.createElement("tr");

    const celdaSolicitud = crear("td", "celda-principal");
    celdaSolicitud.append(
      crear("strong", "", [solicitud.motivo, `${solicitud.tipo === "PEDIDO" ? "Pedido" : "Cotización"} #${solicitud.id}`].filter(Boolean).join(" · ")),
      crear("small", "", `Registrada ${fechaHora(solicitud.creadoEn)}`),
    );

    const celdaCliente = crear("td", "celda-principal");
    celdaCliente.append(crear("strong", "", solicitud.cliente));
    const detalleCliente = [solicitud.empresa, solicitud.correo].filter(Boolean).join(" · ");
    if (detalleCliente) celdaCliente.append(crear("small", "", detalleCliente));

    const celdaEvento = crear("td", "celda-principal");
    celdaEvento.append(crear("strong", "", fechaEvento(solicitud)));
    const datosEvento = [
      solicitud.personas ? `${entero.format(solicitud.personas)} personas` : null,
      solicitud.entrega === "DOMICILIO" ? "Domicilio" : solicitud.entrega === "RETIRO" ? "Retiro" : null,
    ].filter(Boolean).join(" · ");
    if (datosEvento) celdaEvento.append(crear("small", "", datosEvento));

    const celdaTotal = crear("td", "numero", monto(solicitud.totalCentavos));
    if (solicitud.tipo === "PEDIDO") celdaTotal.append(crear("small", "pago-tabla", descripcionPago(solicitud)));
    const celdaEstado = crear("td");
    celdaEstado.append(crearSelectorEstado(solicitud, acciones));
    if (solicitud.tipo === "PEDIDO") celdaEstado.append(crear("small", "", ["SIMULADO","PAGADO"].includes(solicitud.estadoPago) ? "Pagado" : "Pendiente de pago"));
    const celdaAccion = crear("td");
    const ver = crear("button", "boton-tabla", "Ver detalle");
    ver.type = "button";
    ver.addEventListener("click", () => acciones.abrirDetalle(solicitud.id));
    celdaAccion.append(ver);

    fila.append(celdaSolicitud, celdaCliente, celdaEvento, celdaTotal, celdaEstado, celdaAccion);
    tbody.append(fila);
  }
  tabla.append(thead, tbody);
  contenedor.append(tabla);
}

export function renderClientes(estadoApp) {
  const contenedor = $("tabla-clientes");
  const vacio = $("vacio-clientes");
  if (!contenedor) return;
  const texto = estadoApp.filtroCliente.trim().toLowerCase();
  const filas = estadoApp.clientes.filter(cliente => !texto ||
    [cliente.nombre, cliente.empresa, cliente.correo].some(valor => String(valor ?? "").toLowerCase().includes(texto)));
  contenedor.replaceChildren();
  if (!filas.length) {
    vacio.hidden = false;
    contenedor.hidden = true;
    return;
  }
  vacio.hidden = true;
  contenedor.hidden = false;

  const tabla = crear("table", "tabla-admin");
  const thead = document.createElement("thead");
  const filaCabecera = document.createElement("tr");
  for (const titulo of ["Cliente", "Contacto", "Solicitudes", "Total histórico", "Última actividad"]) {
    filaCabecera.append(crear("th", "", titulo));
  }
  thead.append(filaCabecera);
  const tbody = document.createElement("tbody");
  for (const cliente of filas) {
    const fila = document.createElement("tr");
    const celdaCliente = crear("td", "celda-principal");
    celdaCliente.append(crear("strong", "", cliente.nombre));
    if (cliente.empresa) celdaCliente.append(crear("small", "", cliente.empresa));
    const celdaContacto = crear("td", "celda-principal");
    celdaContacto.append(crear("small", "", cliente.correo), crear("small", "", cliente.telefono));
    const celdaSolicitudes = crear("td", "numero", entero.format(cliente.solicitudes));
    const celdaTotal = crear("td", "numero", monto(cliente.totalCentavos));
    const celdaUltima = crear("td", "celda-principal");
    celdaUltima.append(crear("small", "", cliente.ultimaSolicitud ? fechaHora(cliente.ultimaSolicitud) : "Sin solicitudes"));
    fila.append(celdaCliente, celdaContacto, celdaSolicitudes, celdaTotal, celdaUltima);
    tbody.append(fila);
  }
  tabla.append(thead, tbody);
  contenedor.append(tabla);
}

export function renderCatalogo(productos, { abrirProducto, actualizarDisponibilidadProducto, eliminarProducto }) {
  const contenedor = $("grid-catalogo");
  if (!contenedor) return;
  contenedor.replaceChildren();
  if (!productos.length) {
    contenedor.append(crear("p", "admin-ayuda", "Aún no hay productos en el catálogo."));
    return;
  }
  for (const producto of productos) {
    const tarjeta = crear("article", "catalogo-tarjeta");
    const imagen = document.createElement("img");
    imagen.src = producto.imagen;
    imagen.alt = producto.imagenAlt ?? "";
    imagen.loading = "lazy";
    imagen.width = 960;
    imagen.height = 600;
    const cuerpo = crear("div", "catalogo-cuerpo");
    cuerpo.append(crear("h3", "", producto.nombre));
    cuerpo.append(crear("p", "", producto.descripcion));

    const datos = crear("div", "catalogo-datos");
    const comidas = [...new Set((producto.ofertas ?? []).map(oferta => TIPOS_COMIDA[oferta.tipoComida] ?? oferta.tipoComida))];
    for (const comida of comidas) datos.append(crear("span", "", comida));
    datos.append(crear("span", "", producto.etiqueta));
    cuerpo.append(datos);

    const precios = (producto.ofertas ?? []).map(oferta => oferta.precioCentavos);
    const desde = precios.length ? Math.min(...precios) : 0;
    const precio = crear("p", "catalogo-precio");
    precio.append(document.createTextNode(`Desde ${monto(desde)} `), crear("small", "", "por persona"));
    cuerpo.append(precio);

    const estados = crear("div", "catalogo-estados");
    estados.append(crear("span", producto.activo ? "estado-publicacion disponible" : "estado-publicacion oculto",
      producto.activo ? "Disponible" : "No disponible"));
    estados.append(crear("span", producto.mostrarInicio ? "estado-publicacion portada" : "estado-publicacion oculto",
      producto.mostrarInicio ? "En inicio" : "Fuera de inicio"));
    cuerpo.append(estados);

    const acciones = crear("div", "catalogo-acciones");
    const editar = crear("button", "boton-tabla", "Editar");
    editar.type = "button";
    editar.addEventListener("click", () => abrirProducto(producto));
    const disponibilidad = crear("button", "boton-tabla", producto.activo ? "Ocultar" : "Activar");
    disponibilidad.type = "button";
    disponibilidad.addEventListener("click", () => actualizarDisponibilidadProducto(producto, !producto.activo));
    const eliminar = crear("button", "boton-tabla boton-peligro", "Eliminar");
    eliminar.type = "button";
    eliminar.addEventListener("click", () => eliminarProducto(producto));
    acciones.append(editar, disponibilidad, eliminar);
    cuerpo.append(acciones);

    tarjeta.append(imagen, cuerpo);
    contenedor.append(tarjeta);
  }
}

export function renderDetalle(solicitud, { editable, actualizarEstado, gestionar, editarSolicitud, decidirCambio, productos }) {
  $("detalle-codigo").textContent = `Solicitud #${solicitud.id}`;
  $("detalle-titulo").textContent = solicitud.motivo || `${solicitud.tipo === "PEDIDO" ? "Pedido" : "Cotización"} de ${solicitud.cliente}`;
  const cuerpo = $("detalle-cuerpo");
  cuerpo.replaceChildren();

  const meta = crear("div", "detalle-meta");
  const datos = [
    ["Cliente", solicitud.cliente],
    ["Empresa", solicitud.empresa || "—"],
    ["Correo", solicitud.correo],
    ["Teléfono", solicitud.telefono],
    ["Evento", fechaEvento(solicitud)],
    ["Personas", solicitud.personas ? entero.format(solicitud.personas) : "Por definir"],
    ["Entrega", solicitud.entrega === "DOMICILIO" ? `Domicilio · ${solicitud.direccion ?? ""}` : solicitud.entrega === "RETIRO" ? "Retiro coordinado" : "Por definir"],
    ...(solicitud.tipo === "PEDIDO" ? [["Pago", descripcionPago(solicitud)]] : []),
    ["Registrada", fechaHora(solicitud.creadoEn)],
  ];
  for (const [titulo, valor] of datos) {
    const bloque = document.createElement("p");
    bloque.append(crear("small", "", titulo), document.createTextNode(valor || "—"));
    meta.append(bloque);
  }
  cuerpo.append(meta);

  if (solicitud.mensaje) {
    const mensaje = crear("p", "detalle-mensaje");
    mensaje.append(crear("strong", "", "Mensaje del cliente: "), document.createTextNode(solicitud.mensaje));
    cuerpo.append(mensaje);
  }

  if (solicitud.lineas?.length) {
    const lineas = crear("div", "detalle-lineas");
    for (const linea of solicitud.lineas) {
      const bloque = crear("div", "detalle-linea");
      const total = crear("b", "", monto(linea.totalCentavos));
      bloque.append(crear("strong", "", linea.paquete));
      bloque.append(crear("span", "", `Menú: ${linea.menu}`));
      bloque.append(crear("small", "", `${entero.format(linea.personas)} personas${(linea.extras ?? []).length ? " · " + (linea.extras ?? []).map(extra => extra.nombre).join(", ") : ""}`));
      if (linea.notas) bloque.append(crear("small", "", `Preferencias: ${linea.notas}`));
      bloque.append(total);
      lineas.append(bloque);
    }
    cuerpo.append(lineas);
  }

  const total = crear("div", "detalle-total");
  total.append(crear("span", "", "Total de referencia"), crear("span", "", monto(solicitud.totalCentavos)));
  cuerpo.append(total);

  if (solicitud.cambioPendiente) {
    const cambio = solicitud.cambioPendiente;
    const propuesta = mostrarPropuesta(cambio, productos);
    if (gestionar) {
      const acciones = crear("div", "cambio-acciones");
      for (const [accion, texto] of [["aprobar", "Aprobar cambios"], ["rechazar", "Rechazar cambios"]]) {
        acciones.append(boton(texto, async () => {
          if (!confirm("¿" + texto + " del pedido #" + solicitud.id + "?")) return;
          for (const b of acciones.children) b.disabled = true;
          try { await decidirCambio(solicitud, cambio, accion); }
          finally { for (const b of acciones.children) b.disabled = false; }
        }, "boton boton-borde"));
      }
      propuesta.append(acciones);
    }
    cuerpo.append(propuesta);
  }
  if (gestionar && !solicitud.cambioPendiente && (solicitud.editable || solicitud.tipo === "COTIZACION")) {
    cuerpo.append(boton(solicitud.tipo === "PEDIDO" ? "Editar pedido" : "Editar cotización", () => editarSolicitud(solicitud), "boton boton-borde"));
  }
  $("detalle-estado").value = solicitud.estado;
  $("detalle-estado").disabled = !editable;
  $("detalle-estado").onchange = evento => {
    const select = evento.currentTarget;
    void actualizarEstado(solicitud, select);
  };
}

export function agruparSeccion(panel, grupos) {
  if (!panel) return;
  const disponibles = grupos.filter(grupo => grupo.nodos.some(Boolean));
  if (disponibles.length < 2) return;
  const titulo = panel.querySelector(':scope > h2');
  const navegacion = crear('nav', 'admin-subnav');
  navegacion.setAttribute('aria-label', 'Vistas de ' + (titulo?.textContent || 'esta sección'));
  const vistas = disponibles.map((grupo, indice) => {
    const vista = crear('div', 'admin-subvista');
    vista.id = 'subvista-' + panel.dataset.panel + '-' + indice;
    vista.hidden = indice !== 0;
    vista.setAttribute('aria-label', grupo.nombre);
    vista.append(...grupo.nodos.filter(Boolean));
    const boton = crear('button', '', grupo.nombre);
    boton.type = 'button';
    boton.setAttribute('aria-controls', vista.id);
    boton.setAttribute('aria-pressed', String(indice === 0));
    boton.addEventListener('click', () => {
      for (const [i, elemento] of vistas.entries()) {
        elemento.hidden = i !== indice;
        navegacion.children[i].setAttribute('aria-pressed', String(i === indice));
      }
    });
    if (grupo.alMostrar) boton.addEventListener('click', grupo.alMostrar);
    navegacion.append(boton);
    return vista;
  });
  panel.replaceChildren(...(titulo ? [titulo] : []), navegacion, ...vistas);
}
