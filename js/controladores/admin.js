import { prepararAvisos } from "./avisos.js";
import { abrirEditorPedido } from "../vistas/editor-pedido.js";
import { editorCotizacion } from "../vistas/revision-solicitud.js";
import { guardarEdicion, resolverCambio } from "../modelos/pedidos.js";
import { cargarProductos } from "../modelos/repositorio-tienda.js";
import { cargarCatalogo as cargarServicios } from "../modelos/catalogo.js";
import { pintarUsuario, poblarEstados, renderSolicitudes, renderClientes, renderCatalogo, renderDetalle, agruparSeccion } from '../vistas/admin.js';
import { cerrarMenu, prepararMenu } from './menu-panel.js';
import { inicializarGestion } from "./gestion.js";
import { inicializarCocina } from "./cocina.js";
/* Controlador del panel administrativo de Válora. */
import { solicitarApi } from "../modelos/api.js";
import { borrarSesion, esAdmin, esEquipo, leerSesion, restaurarSesion } from "../modelos/sesion.js";

import { crearEstadoPanel, ETIQUETAS_ESTADO } from '../modelos/panel.js';
import { centavosDesdeUSD } from '../modelos/formato.js';
import { fechaHora, renderMetricas, renderGrafico, renderRecientes } from '../vistas/resumen.js';
import { nodo as crear } from '../vistas/formularios.js';
const TITULOS = { resumen: "Resumen", solicitudes: "Solicitudes", clientes: "Clientes", catalogo: "Catálogo" };

const estadoApp = crearEstadoPanel();
const $ = id => document.getElementById(id);

let temporizadorAviso;
function aviso(mensaje, tono = "") {
  const elemento = $("aviso-admin");
  if (!elemento) return;
  elemento.textContent = mensaje;
  elemento.dataset.tono = tono;
  window.clearTimeout(temporizadorAviso);
  if (tono !== "error") {
    temporizadorAviso = window.setTimeout(() => {
      elemento.textContent = "";
      delete elemento.dataset.tono;
    }, 6000);
  }
}

function manejarError(error) {
  if (error.estado === 401) {
    borrarSesion();
    window.location.replace("index.html?acceso=1");
    return true;
  }
  aviso(error.message || "No pudimos completar la operación.", "error");
  return false;
}

/* ---------------------------- Solicitudes ---------------------------- */

function puedeEditarPedidos() { return leerSesion()?.usuario?.roles?.some(rol => ["ADMINISTRADOR", "OPERACIONES"].includes(rol)); }

function accionesPedidos() {
  return { editable: puedeEditarPedidos(), actualizarEstado, abrirDetalle, productos: estadoApp.productos,
    gestionar: leerSesion()?.usuario?.roles?.includes("ADMINISTRADOR"), editarSolicitud, decidirCambio };
}

async function refrescarSolicitud(id) {
  await cargarTodo();
  const s = estadoApp.solicitudes.find(s => String(s.id) === String(id));
  if (s && $("detalle-solicitud").open) renderDetalle(s, accionesPedidos());
}

async function editarSolicitud(s) {
  try {
    const retirar = ['ENTREGADA','RECHAZADA','CANCELADA'].includes(s.estado) ? null : async () => {
      await solicitarApi('admin/solicitudes/'+encodeURIComponent(s.id),{metodo:'PATCH',cuerpo:{estado:'CANCELADA'}});
      await refrescarSolicitud(s.id);
      aviso('Solicitud #'+s.id+' cancelada.');
    };
    if (s.tipo === "PEDIDO") {
      const { productos } = await cargarProductos();
      abrirEditorPedido(s, productos, true, async datos => {
        await guardarEdicion(s.id, { ...datos, version: s.version }, true);
        await refrescarSolicitud(s.id);
        aviso("Pedido actualizado.");
      }, retirar);
    } else {
      const { servicios } = await cargarServicios();
      editorCotizacion(s, servicios, async datos => {
        await solicitarApi("admin/cotizaciones/" + encodeURIComponent(s.id), { metodo: "PATCH", cuerpo: { ...datos, version: s.version } });
        await refrescarSolicitud(s.id);
        aviso("Cotización actualizada.");
      }, retirar);
    }
  } catch (error) { manejarError(error); }
}

async function decidirCambio(s, cambio, accion) {
  try {
    await resolverCambio(s.id, cambio.id, accion);
    await refrescarSolicitud(s.id);
    aviso(accion === "aprobar" ? "Cambios aprobados." : "Cambios rechazados.");
  } catch (error) { manejarError(error); }
}

async function actualizarEstado(solicitud, select) {
  if (!puedeEditarPedidos()) return;
  const anterior = solicitud.estado;
  const nuevo = select.value;
  if (nuevo === anterior) return;
  select.disabled = true;
  try {
    const resultado = await solicitarApi(`admin/solicitudes/${solicitud.id}`, {
      metodo: "PATCH",
      cuerpo: { estado: nuevo },
    });
    solicitud.estado = resultado.estado;
    aviso(`Solicitud #${solicitud.id} actualizada a ${ETIQUETAS_ESTADO[resultado.estado] ?? resultado.estado}.`);
    renderSolicitudes(estadoApp, accionesPedidos());
    const detalle = estadoApp.solicitudes.find(item => item.id === estadoApp.detalleId);
    if (detalle) renderDetalle(detalle, accionesPedidos());
    void actualizarResumen();
  } catch (error) {
    select.value = anterior;
    manejarError(error);
  } finally {
    select.disabled = false;
  }
}

/* ------------------------------ Catálogo ----------------------------- */

function abrirProducto(producto = null) {
  const dialogo = $("dialogo-producto");
  const formulario = $("formulario-producto");
  if (!dialogo || !formulario) return;
  formulario.reset();
  $("producto-modo").textContent = producto ? "Editar producto" : "Nuevo producto";
  $("titulo-producto").textContent = producto ? "Editar producto" : "Crear producto";
  const eliminar = $("eliminar-producto");
  eliminar.hidden = !producto;
  eliminar.onclick = producto ? () => eliminarProducto(producto) : null;
  formulario.elements.idActual.value = producto?.id ?? "";
  formulario.elements.id.value = producto?.id ?? "";
  formulario.elements.id.disabled = Boolean(producto);
  formulario.elements.nombre.value = producto?.nombre ?? "";
  formulario.elements.descripcion.value = producto?.descripcion ?? "";
  formulario.elements.servicioId.value = producto?.servicioId ?? "alimentacion-equipos";
  formulario.elements.etiqueta.value = producto?.etiqueta ?? "Menú del día";
  formulario.elements.imagen.value = producto?.imagen ?? "";
  formulario.elements.imagenAlt.value = producto?.imagenAlt ?? "";
  formulario.elements.tipoComida.value = producto?.ofertas?.[0]?.tipoComida ?? "ALMUERZO";
  formulario.elements.precioCentavos.value = ((producto?.ofertas?.[0]?.precioCentavos ?? 1000) / 100).toFixed(2);
  formulario.elements.minPersonas.value = producto?.ofertas?.[0]?.minPersonas ?? 10;
  formulario.elements.maxPersonas.value = producto?.ofertas?.[0]?.maxPersonas ?? 500;
  formulario.elements.ordenInicio.value = producto?.ordenInicio ?? 100;
  formulario.elements.activo.checked = producto ? producto.activo : true;
  formulario.elements.mostrarInicio.checked = producto ? producto.mostrarInicio : true;
  dialogo.showModal();
  formulario.elements.nombre.focus();
}

function cerrarProducto() {
  const dialogo = $("dialogo-producto");
  if (dialogo?.open) dialogo.close();
}

async function actualizarDisponibilidadProducto(producto, activo) {
  try {
    await solicitarApi(`admin/catalogo/${encodeURIComponent(producto.id)}`, {
      metodo: "PATCH",
      cuerpo: { ...producto, activo, mostrarInicio: activo ? producto.mostrarInicio : false },
    });
    aviso(activo ? "Producto disponible nuevamente." : "Producto retirado de la venta.");
    await cargarCatalogo();
  } catch (error) {
    manejarError(error);
  }
}

async function eliminarProducto(producto) {
  if (!window.confirm(`¿Eliminar “${producto.nombre}” del catálogo publicado?`)) return;
  try {
    await solicitarApi(`admin/catalogo/${encodeURIComponent(producto.id)}`, { metodo: "DELETE" });
    cerrarProducto();
    aviso("Producto eliminado del catálogo publicado.");
    await cargarCatalogo();
  } catch (error) {
    manejarError(error);
  }
}

function prepararCatalogoAdmin() {
  $("nuevo-producto")?.addEventListener("click", () => abrirProducto());
  $("cerrar-producto")?.addEventListener("click", cerrarProducto);
  $("cancelar-producto")?.addEventListener("click", cerrarProducto);
  $("dialogo-producto")?.addEventListener("click", evento => {
    if (evento.target === $("dialogo-producto")) cerrarProducto();
  });
  $("formulario-producto")?.addEventListener("submit", async evento => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datosCrudos = new FormData(formulario);
    const idActual = String(datosCrudos.get("idActual") ?? "");
    const datos = {
      id: idActual || String(datosCrudos.get("id") ?? "").trim(),
      nombre: String(datosCrudos.get("nombre") ?? "").trim(),
      descripcion: String(datosCrudos.get("descripcion") ?? "").trim(),
      servicioId: String(datosCrudos.get("servicioId") ?? "").trim(),
      etiqueta: String(datosCrudos.get("etiqueta") ?? "").trim(),
      imagen: String(datosCrudos.get("imagen") ?? "").trim(),
      imagenAlt: String(datosCrudos.get("imagenAlt") ?? "").trim(),
      tipoComida: String(datosCrudos.get("tipoComida") ?? ""),
      precioCentavos: Math.round(Number(datosCrudos.get("precioCentavos")) * 100),
        precioCentavos: 0,
      minPersonas: Number(datosCrudos.get("minPersonas")),
      maxPersonas: Number(datosCrudos.get("maxPersonas")),
      ordenInicio: Number(datosCrudos.get("ordenInicio") || 100),
      activo: datosCrudos.has("activo"),
      mostrarInicio: datosCrudos.has("mostrarInicio"),
    };
    const boton = formulario.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
      datos.precioCentavos = centavosDesdeUSD(datosCrudos.get("precioCentavos"));
      if (idActual) {
        await solicitarApi(`admin/catalogo/${encodeURIComponent(idActual)}`, { metodo: "PATCH", cuerpo: datos });
        aviso("Producto actualizado.");
      } else {
        await solicitarApi("admin/catalogo", { metodo: "POST", cuerpo: datos });
        aviso("Producto agregado al catálogo.");
      }
      cerrarProducto();
      await cargarCatalogo();
    } catch (error) {
      manejarError(error);
    } finally {
      boton.disabled = false;
    }
  });
}

/* ------------------------------- Detalle ----------------------------- */

function abrirDetalle(id) {
  const solicitud = estadoApp.solicitudes.find(item => String(item.id) === String(id));
  if (!solicitud) return;
  estadoApp.detalleId = id;
  renderDetalle(solicitud, accionesPedidos());
  const dialogo = $("detalle-solicitud");
  if (dialogo && !dialogo.open) dialogo.showModal();
  $("cerrar-detalle")?.focus();
}

/* ------------------------------ Navegación --------------------------- */

function cambiarVista(vista, actualizarHash = true) {
  const destinos = { solicitudes: "pedidos", clientes: "personas", catalogo: "cocina" };
  if (destinos[vista] && document.querySelector(`.gestion-seccion[data-panel="${destinos[vista]}"]`)) vista = destinos[vista];
  const visible = [...document.querySelectorAll("[data-vista]")].some(b => b.dataset.vista === vista && !b.hidden);
  if (!visible) return;
  estadoApp.vista = vista;
  for (const boton of document.querySelectorAll("[data-vista]")) {
    if (boton.dataset.vista === vista) boton.setAttribute("aria-current", "page");
    else boton.removeAttribute("aria-current");
  }
  for (const panel of document.querySelectorAll("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== vista;
  }
  if (vista === "inventario") document.querySelector('.gestion-seccion[data-panel="inventario"]')?.dispatchEvent(new Event("valora:abrir-inventario"));
  $("titulo-vista").textContent = TITULOS[vista];
  if (actualizarHash) history.replaceState(null, "", "#" + vista);
  cerrarMenu();
  if (actualizarHash) $("titulo-vista").focus({ preventScroll: true });
  $("panel-contenido").scrollIntoView({ block: "start" });
}

function prepararNavegacion() {
  for (const boton of document.querySelectorAll("[data-vista]")) {
    boton.addEventListener("click", () => cambiarVista(boton.dataset.vista));
  }
  for (const boton of document.querySelectorAll("[data-ir]")) {
    boton.addEventListener("click", () => cambiarVista(boton.dataset.ir));
  }

}

function prepararFiltros() {
  $("buscar-solicitud").addEventListener("input", evento => {
    estadoApp.filtroTexto = evento.currentTarget.value;
    renderSolicitudes(estadoApp, accionesPedidos());
  });
  $("filtro-tipo").addEventListener("change", evento => {
    estadoApp.filtroTipo = evento.currentTarget.value;
    renderSolicitudes(estadoApp, accionesPedidos());
  });
  $("filtro-estado").addEventListener("change", evento => {
    estadoApp.filtroEstado = evento.currentTarget.value;
    renderSolicitudes(estadoApp, accionesPedidos());
  });
  $("limpiar-filtros").addEventListener("click", () => {
    estadoApp.filtroTexto = "";
    estadoApp.filtroTipo = "";
    estadoApp.filtroEstado = "";
    $("buscar-solicitud").value = "";
    $("filtro-tipo").value = "";
    $("filtro-estado").value = "";
    renderSolicitudes(estadoApp, accionesPedidos());
  });
  $("buscar-cliente").addEventListener("input", evento => {
    estadoApp.filtroCliente = evento.currentTarget.value;
    renderClientes(estadoApp);
  });
}

function prepararDetalle() {
  const dialogo = $("detalle-solicitud");
  $("cerrar-detalle").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", evento => {
    if (evento.target !== dialogo) return;
    const caja = dialogo.getBoundingClientRect();
    if (evento.clientX < caja.left || evento.clientX > caja.right ||
        evento.clientY < caja.top || evento.clientY > caja.bottom) dialogo.close();
  });
  dialogo.addEventListener("close", () => {
    estadoApp.detalleId = null;
  });
}

function prepararSesion() {
  $("cerrar-sesion-admin").addEventListener("click", async () => {
    const sesion = leerSesion();
    try {
      await solicitarApi("auth/logout", { metodo: "POST", cuerpo: {} });
    } catch (error) {
      aviso(error.message || "No pudimos cerrar la sesión. Inténtalo nuevamente.", "error");
      return;
    }
    borrarSesion();
    window.location.replace("index.html");
  });
}

/* ------------------------------- Carga ------------------------------- */

async function actualizarResumen() {
  try {
    estadoApp.resumen = await solicitarApi("admin/resumen");
    renderMetricas(estadoApp.resumen);
    renderGrafico(estadoApp.resumen);
    renderRecientes(estadoApp.resumen);
  } catch (error) {
    manejarError(error);
  }
}

async function cargarTodo() {
  if (estadoApp.cargando) return;
  estadoApp.cargando = true;
  const boton = $("actualizar-panel");
  boton.disabled = true;
  aviso("Actualizando el panel…");
  try {
    const [resumen, solicitudes, clientes] = await Promise.all([
      solicitarApi("admin/resumen"),
      solicitarApi("admin/solicitudes"),
      leerSesion()?.usuario?.roles?.includes("ADMINISTRADOR") ? solicitarApi("admin/clientes") : Promise.resolve({ clientes: [] }),
    ]);
    estadoApp.resumen = resumen;
    estadoApp.solicitudes = solicitudes.solicitudes ?? [];
    estadoApp.clientes = clientes.clientes ?? [];
    renderMetricas(estadoApp.resumen);
    renderGrafico(estadoApp.resumen);
    renderRecientes(estadoApp.resumen);
    renderSolicitudes(estadoApp, accionesPedidos());
    renderClientes(estadoApp);
    aviso(`Panel actualizado · ${fechaHora(new Date().toISOString())}`);
  } catch (error) {
    manejarError(error);
  } finally {
    estadoApp.cargando = false;
    boton.disabled = false;
  }
}

async function cargarCatalogo() {
  try {
    const catalogo = await solicitarApi("admin/catalogo");
    estadoApp.productos = Array.isArray(catalogo.productos) ? catalogo.productos : [];
    renderCatalogo(estadoApp.productos, { abrirProducto, actualizarDisponibilidadProducto, eliminarProducto });
  } catch (error) {
    manejarError(error);
    renderCatalogo(estadoApp.productos, { abrirProducto, actualizarDisponibilidadProducto, eliminarProducto });
  }
}

async function iniciar() {
  let sesion;
  try { sesion = await restaurarSesion(); } catch (error) { aviso(error.message, "error"); return; }
  if (!esAdmin(sesion)) {
    window.location.replace("index.html?acceso=1");
    return;
  }
  pintarUsuario(sesion);
  prepararMenu();
  if (esEquipo(sesion)) {
    prepararSesion();
    const { inicializarEquipo } = await import('./equipo.js');
    await inicializarEquipo({ aviso });
    return;
  }
  poblarEstados();
  prepararNavegacion();
  prepararFiltros();
  prepararDetalle();
  prepararCatalogoAdmin();
  prepararSesion();

  const solicitada = location.hash.slice(1);

  const registrar = (id, nombre, panel) => {
    if (id === "cocina-operacion") {
      const destino = document.querySelector('.gestion-seccion[data-panel="cocina"]');
      if (destino) { panel.querySelector("h2")?.remove(); destino.prepend(...panel.children); return; }
    }
    TITULOS[id] = nombre;
    $("panel-contenido").append(panel);
    const boton = crear("button", "", nombre); boton.type = "button"; boton.dataset.vista = id;
    boton.addEventListener("click", () => cambiarVista(id));
    document.querySelector(".admin-menu").append(boton);
  };
  const completo = sesion.usuario.roles.includes("ADMINISTRADOR");
  const verPedidos = sesion.usuario.roles.some(rol => ["ADMINISTRADOR", "OPERACIONES", "FINANZAS"].includes(rol));
  const verCatalogo = sesion.usuario.roles.some(rol => ["ADMINISTRADOR", "CATALOGO", "OPERACIONES"].includes(rol));
  for (const boton of document.querySelectorAll("[data-vista]")) {
    const permiso = { resumen: verPedidos, solicitudes: verPedidos, clientes: completo, catalogo: verCatalogo };
    boton.hidden = !permiso[boton.dataset.vista];
  }
  cambiarVista(verPedidos ? "resumen" : "catalogo", false);
  $("actualizar-panel").addEventListener("click", async () => {
    const actualizar = $("actualizar-panel");
    actualizar.disabled = true;
    try {
      const panel = [...document.querySelectorAll("[data-panel]")].find(el => !el.hidden);
      const zona = panel?.querySelector(".admin-subvista:not([hidden])") || panel;
      const tablas = zona?.querySelector(".gestion-tabs [aria-pressed=true]");
      if (["notificaciones","finanzas"].includes(panel?.dataset.panel)) panel.dispatchEvent(new Event("valora:actualizar"));
      else if (zona?.querySelector(".gestion-contenido") && tablas) tablas.click();
      else if (zona?.querySelector(".cocina-contenido") || zona?.classList.contains("cocina-contenido")) zona.querySelector(".cocina-contenido")?.dispatchEvent(new Event("valora:actualizar"));
      else if (zona?.querySelector("#grid-catalogo")) await cargarCatalogo();
      else if (verPedidos) await cargarTodo();
    } finally { actualizar.disabled = false; }
  });
  if (verPedidos) void cargarTodo();
  if (verCatalogo) void cargarCatalogo();

  try {
    if (completo) {
      const panel = crear("section", "vista-admin");
      panel.dataset.panel = "notificaciones";
      panel.hidden = true;
      panel.append(crear("h2", "", "Notificaciones"));
      registrar("notificaciones", "Notificaciones", panel);
      const recargar = prepararAvisos(panel, true, async id => {
        try {
          const {solicitud} = await solicitarApi("admin/solicitudes/" + encodeURIComponent(id));
          const indice = estadoApp.solicitudes.findIndex(s=>String(s.id)===String(id));
          if(indice < 0) estadoApp.solicitudes.push(solicitud);
          else estadoApp.solicitudes[indice] = solicitud;
          abrirDetalle(id);
        } catch(error) { aviso(error.message, "error"); }
      });
      document.querySelector('[data-vista="notificaciones"]').addEventListener("click", recargar);
      panel.addEventListener("valora:actualizar", recargar);
      if (solicitada === "notificaciones") void recargar();
    }
    await inicializarGestion({ registrar, aviso });
    for (const boton of document.querySelectorAll('[data-vista="clientes"], [data-vista="catalogo"], [data-vista="solicitudes"]')) boton.hidden = true;
    if (verPedidos && !document.querySelector('.gestion-seccion[data-panel="pedidos"]')) {
      const panelPedidos = crear('section', 'vista-admin gestion-seccion'); panelPedidos.dataset.panel = 'pedidos'; panelPedidos.hidden = true;
      registrar('pedidos', 'Pedidos y solicitudes', panelPedidos);
    }
    const solicitudesPanel = document.querySelector('[data-panel="solicitudes"]');
    const pedidosPanel = document.querySelector('.gestion-seccion[data-panel="pedidos"]');
    if (verPedidos && solicitudesPanel && pedidosPanel) { solicitudesPanel.hidden = false; solicitudesPanel.removeAttribute('data-panel'); pedidosPanel.prepend(solicitudesPanel); }
    const clientesPanel = document.querySelector('[data-panel="clientes"]');
    const personasPanel = document.querySelector('.gestion-seccion[data-panel="personas"]');
    if (completo && clientesPanel && personasPanel) { clientesPanel.hidden = false; clientesPanel.removeAttribute('data-panel'); personasPanel.append(clientesPanel); }
    const catalogoPanel = document.querySelector('[data-panel="catalogo"]');
    const cocinaPanel = document.querySelector('.gestion-seccion[data-panel="cocina"]');
    if (verCatalogo && catalogoPanel && cocinaPanel) { catalogoPanel.hidden = false; catalogoPanel.removeAttribute('data-panel'); cocinaPanel.append(catalogoPanel); }
    if (verCatalogo) {
      const permisos = completo || sesion.usuario.roles.includes("OPERACIONES") ? null : ["ingredientes", "recetas", "platos"];
      await inicializarCocina({ registrar, aviso, permisos });
    }
    agruparSeccion(cocinaPanel, [
      { nombre: 'Recetas y existencias', alMostrar: () => cocinaPanel.querySelector('.cocina-contenido')?.dispatchEvent(new Event('valora:actualizar')), nodos: [cocinaPanel?.querySelector(':scope > .cocina-contenido')] },
      { nombre: 'Proveedores', alMostrar: () => cocinaPanel.querySelector('.cocina-contenido')?.dispatchEvent(new Event('valora:actualizar')), nodos: [cocinaPanel?.querySelector(':scope > .cocina-proveedores')] },
      { nombre: 'Catálogo', alMostrar: cargarCatalogo, nodos: verCatalogo ? [catalogoPanel] : [] },
      { nombre: 'Tablas avanzadas', alMostrar: () => cocinaPanel.querySelector('.gestion-tabs [data-tabla][aria-pressed="true"]')?.click(), nodos: [cocinaPanel?.querySelector(':scope > .gestion-tabs'), cocinaPanel?.querySelector(':scope > .gestion-contenido')] },
    ]);
    const inventario = document.querySelector('.gestion-seccion[data-panel="inventario"]');
    if (completo && inventario) {
      const existencias = crear("div");
      let iniciado = false;
      const actualizar = () => {
        if (iniciado) existencias.querySelector(".cocina-contenido")?.dispatchEvent(new Event("valora:actualizar"));
        else {
          iniciado = true;
          void inicializarCocina({soloInventario:true, aviso, registrar:(_id,_titulo,panel) => existencias.append(panel.querySelector(".cocina-contenido"))});
        }
      };
      agruparSeccion(inventario, [
        {nombre:"Existencias y compras", nodos:[existencias], alMostrar:actualizar},
        {nombre:"Tablas avanzadas", nodos:[inventario.querySelector(":scope > .gestion-tabs"), inventario.querySelector(":scope > .gestion-contenido")]}
      ]);
      inventario.addEventListener("valora:abrir-inventario", actualizar);
    }
    agruparSeccion(personasPanel, [
      { nombre: 'Cuentas y acceso', nodos: [personasPanel?.querySelector(':scope > .gestion-tabs'), personasPanel?.querySelector(':scope > .gestion-contenido')] },
      { nombre: 'Clientes', alMostrar: async () => {
        try {
          const { clientes } = await solicitarApi('admin/clientes');
          estadoApp.clientes = clientes;
          renderClientes(estadoApp);
        } catch (error) { manejarError(error); }
      }, nodos: completo ? [clientesPanel] : [] },
    ]);
    agruparSeccion(pedidosPanel, [
      { nombre: 'Solicitudes', nodos: verPedidos ? [solicitudesPanel] : [] },
      { nombre: 'Tablas avanzadas', nodos: [pedidosPanel?.querySelector(':scope > .gestion-tabs'), pedidosPanel?.querySelector(':scope > .gestion-contenido')] },
    ]);
    const predeterminada = verPedidos ? "resumen" : "cocina";
    const aliases = { solicitudes: "pedidos", clientes: "personas", catalogo: "cocina" };
    // El administrador puede cambiar de sección mientras se carga la cocina.
    const seccionActual = location.hash.slice(1);
    const destino = aliases[seccionActual] || seccionActual;
    const destinos = [...document.querySelectorAll("[data-vista]")].filter(b => !b.hidden);
    cambiarVista(destinos.some(b => b.dataset.vista === destino) ? destino : predeterminada, false);
  } catch (error) { manejarError(error); }
}

iniciar();
