import { solicitarApi } from "../modelos/api.js";
import { nodo, boton, campo } from "../vistas/formularios.js";

export function prepararAvisos(panel, admin = false, abrirPedido) {
  const lista = nodo("ul", "avisos-lista");
  const estado = nodo("p", "ayuda");
  estado.setAttribute("role", "status");
  const filtro = campo("Categoría", "text", "", [{id:"PEDIDOS", nombre:"Pedidos"}, {id:"INVENTARIO", nombre:"Inventario"}]);
  filtro.input.options[0].textContent = "Todas las categorías";
  const barra = nodo("div", "avisos-barra");
  const actualizar = boton("Actualizar avisos", cargar, "boton boton-borde");
  if (admin) barra.append(filtro.label);
  barra.append(actualizar);
  panel.append(barra, estado, lista);
  let avisos = [];
  function pintar() {
    const filas = avisos.filter(a => !filtro.input.value || a.tipo === filtro.input.value);
    lista.replaceChildren();
    for (const aviso of filas) {
      const item = nodo("li", "aviso-fila");
      const meta = nodo("small");
      const fecha = new Date(aviso.creadoEn);
      meta.textContent = [aviso.tipo === "INVENTARIO" ? "Inventario" : "Pedidos",
        Number.isNaN(fecha.getTime()) ? "" : new Intl.DateTimeFormat("es-EC", {dateStyle:"medium",timeStyle:"short",timeZone:"America/Guayaquil"}).format(fecha)].filter(Boolean).join(" · ");
      item.append(meta, nodo("p", "", aviso.mensaje));
      if (aviso.pedidoId && abrirPedido) item.append(boton("Ver pedido #" + aviso.pedidoId, () => abrirPedido(aviso.pedidoId), "boton boton-borde"));
      lista.append(item);
    }
    estado.textContent = filas.length ? "" : "No tienes avisos en esta categoría.";
  }
  async function cargar() {
    actualizar.disabled = true;
    estado.textContent = "Cargando avisos…";
    try { ({avisos} = await solicitarApi((admin ? "admin" : "cuenta") + "/avisos")); pintar(); }
    catch (error) { estado.textContent = error.message; }
    finally { actualizar.disabled = false; }
  }
  filtro.input.addEventListener("change", pintar);
  return cargar;
}
