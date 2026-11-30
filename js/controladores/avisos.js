import { solicitarApi } from "../modelos/api.js";
import { formatoMoneda } from "../modelos/carrito.js";
import { nodo, boton, campo } from "../vistas/formularios.js";

export function prepararAvisos(panel, admin = false, abrirPedido) {
  const lista = nodo("ul", "avisos-lista");
  const estado = nodo("p", "ayuda");
  estado.setAttribute("role", "status");
  const filtro = campo("Categoría", "text", "", [{id:"PEDIDOS", nombre:"Pedidos"}, {id:"INVENTARIO", nombre:"Inventario"}]);
  filtro.input.options[0].textContent = "Todas las categorías";
  const barra = nodo("div", "avisos-barra");
  const actualizar = boton("Actualizar avisos", cargar, "boton boton-borde");
  const busqueda = campo("Buscar por orden, nombre o aviso", "search");
  if (admin) barra.append(filtro.label, busqueda.label);
  barra.append(actualizar);
  panel.append(barra, estado, lista);
  let avisos = [];
  function pintar() {
    const texto = busqueda.input.value.trim().toLocaleLowerCase("es");
    const filas = avisos.filter(a => (!filtro.input.value || a.tipo === filtro.input.value) &&
      (!texto || [a.pedidoId,a.motivo,a.mensaje].filter(Boolean).join(" ").toLocaleLowerCase("es").includes(texto)));
    lista.replaceChildren();
    for (const aviso of filas) {
      const item = nodo("li", "aviso-fila");
      item.classList.toggle("aviso-nuevo", !aviso.leido);
      const meta = nodo("small");
      const fecha = new Date(aviso.creadoEn);
      meta.textContent = [aviso.tipo === "INVENTARIO" ? "Inventario" : "Pedidos",
        Number.isNaN(fecha.getTime()) ? "" : new Intl.DateTimeFormat("es-EC", {dateStyle:"medium",timeStyle:"short",timeZone:"America/Guayaquil"}).format(fecha)].filter(Boolean).join(" · ");
      item.append(meta);
      if (aviso.pedidoId) item.append(nodo("strong", "", [aviso.motivo, "Solicitud #" + aviso.pedidoId].filter(Boolean).join(" · ")));
      item.append(nodo("p", "", aviso.mensaje));
      if (admin && aviso.resumen) {
        const r = aviso.resumen;
        const datos = [r.fecha?.slice(0,10), r.hora?.slice(0,5), r.personas && r.personas + " personas",
          r.entrega, r.estado, r.estadoPago, r.totalCentavos != null && formatoMoneda(Number(r.totalCentavos))];
        item.append(nodo("p", "ayuda", datos.filter(Boolean).map(s=>String(s).replaceAll("_"," ")).join(" · ")));
      }
      if (aviso.pedidoId && abrirPedido) item.append(boton("Ver solicitud #" + aviso.pedidoId, () => abrirPedido(aviso.pedidoId), "boton boton-borde"));
      if (admin && !aviso.leido) {
        const leido = boton("Marcar leído", async () => {
          leido.disabled = true;
          try {
            await solicitarApi("admin/avisos/leidos", {metodo:"POST", cuerpo:{ids:[aviso.id]}});
            aviso.leido = true;
            pintar();
          } catch (error) { estado.textContent = error.message; leido.disabled = false; }
        });
        item.append(leido);
      }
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
  busqueda.input.addEventListener("input", pintar);
  return cargar;
}
