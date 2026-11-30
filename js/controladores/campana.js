import { solicitarApi } from "../modelos/api.js";
import { leerSesion } from "../modelos/sesion.js";
import { boton, nodo } from "../vistas/formularios.js";

const fechaAviso = new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Guayaquil" });

export function inicializarCampana() {
  const campana = document.getElementById("campana-avisos");
  if (!campana) return;
  const contador = nodo("span", "campana-contador");
  contador.hidden = true;
  contador.setAttribute("aria-hidden", "true");
  campana.append(contador);
  campana.setAttribute("aria-haspopup", "dialog");
  campana.setAttribute("aria-controls", "avisos");
  const dialogo = nodo("dialog", "centro-avisos");
  dialogo.id = "avisos";
  dialogo.setAttribute("aria-labelledby", "titulo-avisos");
  const cabecera = nodo("div", "cuenta-dialogo-cabecera");
  const titulo = nodo("h2", "", "Notificaciones");
  titulo.id = "titulo-avisos";
  const cerrar = boton("Cerrar", () => dialogo.close(), "cuenta-control");
  cabecera.append(titulo, cerrar);
  const estado = nodo("p", "campana-estado");
  estado.setAttribute("role", "status");
  const lista = nodo("ul", "campana-lista");
  const pie = nodo("div", "campana-acciones");
  const leer = boton("Marcar como leídos", marcar, "cuenta-control");
  const actualizar = boton("Actualizar", () => cargar(), "cuenta-control");
  const entrar = nodo("a", "boton boton-morado", "Iniciar sesión");
  entrar.href = "index.html?acceso=1&destino=pedidos";
  pie.append(leer, actualizar, entrar);
  dialogo.append(cabecera, estado, lista, pie);
  const anuncio = nodo("div", "campana-anuncio");
  anuncio.setAttribute("role", "status");
  anuncio.setAttribute("aria-atomic", "true");
  anuncio.setAttribute("popover", "manual");
  document.body.append(dialogo, anuncio);
  let avisos = [], conocidos = null, generacion = 0, temporizador;
  const avisosDeAdministracion = () => leerSesion()?.usuario?.roles?.includes("ADMINISTRADOR");
  const recurso = () => (avisosDeAdministracion() ? "admin" : "cuenta") + "/avisos";

  function insignia(cantidad) {
    contador.hidden = !cantidad;
    contador.textContent = cantidad > 99 ? "99+" : String(cantidad);
    campana.setAttribute("aria-label", cantidad ? "Notificaciones, " + cantidad + " sin leer" : "Ver notificaciones");
  }
  function anunciar(aviso) {
    anuncio.textContent = [aviso.motivo, aviso.mensaje].filter(Boolean).join(" · ");
    anuncio.showPopover?.();
    anuncio.classList.add("visible");
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      anuncio.hidePopover?.();
      anuncio.classList.remove("visible");
      anuncio.textContent = "";
    }, 6500);
  }
  function pintar() {
    const usuario = leerSesion();
    lista.replaceChildren();
    leer.hidden = !usuario || !avisos.some(aviso => !aviso.leido);
    actualizar.hidden = !usuario;
    entrar.hidden = Boolean(usuario);
    estado.textContent = usuario ? (avisos.length ? "" : "Todavía no tienes notificaciones.") : "Inicia sesión para ver los avisos de tus pedidos.";
    if (!usuario) return;
    for (const aviso of avisos) {
      const fila = nodo("li", aviso.leido ? "" : "sin-leer");
      const fecha = new Date(aviso.creadoEn);
      const tipo = aviso.pedidoId ? "Pedido #" + aviso.pedidoId : aviso.tipo === "INVENTARIO" ? "Inventario" : "Pedido";
      fila.append(nodo("small", "", [tipo, aviso.leido ? "" : "Sin leer", Number.isNaN(fecha.getTime()) ? "" : fechaAviso.format(fecha)].filter(Boolean).join(" · ")));
      if (aviso.motivo) fila.append(nodo("strong", "", aviso.motivo));
      fila.append(nodo("p", "", aviso.mensaje));
      if (aviso.pedidoId) {
        const enlace = nodo("a", "aviso-enlace", avisosDeAdministracion() ? "Ver en el panel" : "Ver pedido");
        enlace.href = avisosDeAdministracion() ? "admin.html#notificaciones" : "pedidos.html#pedido-" + encodeURIComponent(aviso.pedidoId);
        enlace.addEventListener("click", () => dialogo.close());
        fila.append(enlace);
      }
      lista.append(fila);
    }
  }
  async function cargar(notificar = false) {
    const solicitud = ++generacion;
    if (!leerSesion()) { insignia(0); pintar(); return; }
    try {
      const respuesta = await solicitarApi(recurso());
      if (solicitud !== generacion || !leerSesion()) return;
      avisos = respuesta.avisos ?? [];
      const nuevo = avisos.find(a => !a.leido && (conocidos ? !conocidos.has(a.id) : notificar));
      conocidos = new Set(avisos.map(a => a.id));
      insignia(respuesta.noLeidos ?? avisos.filter(a => !a.leido).length);
      if (nuevo && !dialogo.open) anunciar(nuevo);
      if (dialogo.open) pintar();
    } catch (error) {
      if (solicitud === generacion && dialogo.open) {
        pintar();
        estado.textContent = error.message;
      }
    }
  }
  async function marcar() {
    leer.disabled = true;
    try {
      const ids = avisos.filter(a => !a.leido).map(a => a.id);
      for (let i = 0; i < ids.length; i += 200) {
        await solicitarApi(recurso() + "/leidos", { metodo: "POST", cuerpo: { ids: ids.slice(i, i + 200) } });
      }
      await cargar();
    } catch (error) { estado.textContent = error.message; }
    finally { leer.disabled = false; }
  }
  function abrir() {
    if (!dialogo.open) dialogo.showModal();
    pintar();
    if (leerSesion() && !conocidos) estado.textContent = "Cargando notificaciones…";
    void cargar();
  }
  campana.addEventListener("click", evento => {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    abrir();
  });
  dialogo.addEventListener("click", e => { if (e.target === dialogo) {
    const r = dialogo.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialogo.close();
  } });
  document.addEventListener("valora:sesion-actualizada", () => {
    conocidos = null; avisos = [];
    insignia(0);
    anuncio.hidePopover?.();
    anuncio.textContent = "";
    if (dialogo.open) pintar();
    void cargar();
  });
  document.addEventListener("valora:avisos-actualizados", () => void cargar(true));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) void cargar(); });
  window.addEventListener("focus", () => void cargar());
  window.setInterval(() => { if (!document.hidden && leerSesion()) void cargar(); }, 30000);
  return { abrir, cargar };
}
