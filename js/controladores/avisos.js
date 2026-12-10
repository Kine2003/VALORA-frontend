import { solicitarApi } from "../modelos/api.js";
import { formatoMoneda } from "../modelos/carrito.js";
import { cantidadMedida, dineroUSD } from "../modelos/formato.js";
import { nodo, boton, campo } from "../vistas/formularios.js";
import { abrirComprobanteCompra } from "./compras-cocina.js";

function presentarRegistro(datos) {
  const lista = nodo("dl", "aviso-datos");
  const unidad = datos.unidad_base || datos.unidadBase || datos.unidad || '';
  const importesUSD = new Set(["costo_unitario", "costoUnitario", "precio_unitario_base", "precioUnitarioBase", "precio_referencia_base", "precioReferenciaBase", "importe_compra", "importeCompra", "importe", "precioUnitario", "subtotal", "total"]);
  for (const [clave,valor] of Object.entries(datos)) {
    if (valor == null) continue;
    const termino = nodo("dt", "", clave.replaceAll("_"," ").replace(/([a-z])([A-Z])/g,"$1 $2"));
    const detalle = nodo("dd");
    if (typeof valor === "object") detalle.append(presentarRegistro(valor));
    else if (/(?:_centavos|Centavos)$/.test(clave)) detalle.textContent = dineroUSD(Number(valor) / 100);
    else if (importesUSD.has(clave)) detalle.textContent = dineroUSD(valor);
    else if (/cantidad|stock|saldo|contenido|faltante/i.test(clave) && /^-?\d+(?:\.\d+)?$/.test(String(valor))) detalle.textContent = cantidadMedida(valor,unidad);
    else detalle.textContent = String(valor);
    lista.append(termino, detalle);
  }
  return lista;
}

async function irAInventario(id) {
  const destino = await solicitarApi("admin/avisos/" + encodeURIComponent(id) + "/registro");
  if (destino.compraId) return abrirComprobanteCompra(destino.compraId);
  const dialogo = nodo("dialog","dialogo-gestion");
  dialogo.setAttribute("aria-label", destino.titulo);
  dialogo.append(nodo("h2","",destino.titulo), presentarRegistro(destino.registro), boton("Cerrar",()=>dialogo.close()));
  dialogo.addEventListener("close",()=>dialogo.remove(),{once:true});
  document.body.append(dialogo);
  dialogo.showModal();
}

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
      const detalle = nodo("details");
      const resumen = nodo("summary");
      item.classList.toggle("aviso-nuevo", !aviso.leido);
      const meta = nodo("small");
      const fecha = new Date(aviso.creadoEn);
      meta.textContent = [aviso.tipo === "INVENTARIO" ? "Inventario" : "Pedidos",
        Number.isNaN(fecha.getTime()) ? "" : new Intl.DateTimeFormat("es-EC", {dateStyle:"medium",timeStyle:"short",timeZone:"America/Guayaquil"}).format(fecha)].filter(Boolean).join(" · ");
      resumen.append(meta);
      if (aviso.pedidoId) resumen.append(nodo("strong", "", [aviso.motivo, "Solicitud #" + aviso.pedidoId].filter(Boolean).join(" · ")));
      resumen.append(nodo("p", "", aviso.mensaje));
      detalle.append(resumen);
      item.append(detalle);
      if (admin && aviso.resumen) {
        const r = aviso.resumen;
        const datos = [r.fecha?.slice(0,10), r.hora?.slice(0,5), r.personas && r.personas + " personas",
          r.entrega, r.estado, r.estadoPago, r.totalCentavos != null && formatoMoneda(Number(r.totalCentavos))];
        detalle.append(nodo("p", "ayuda", datos.filter(Boolean).map(s=>String(s).replaceAll("_"," ")).join(" · ")));
      }
      if (aviso.pedidoId && abrirPedido) detalle.append(boton("Ir a la solicitud #" + aviso.pedidoId, () => abrirPedido(aviso.pedidoId), "boton boton-borde"));
      else if (admin) detalle.append(boton("Ir al registro",async()=>{try{await irAInventario(aviso.id);}catch(error){estado.textContent=error.message;}}));
      if (admin) {
        const leido = boton(aviso.leido ? "✓" : "×", async () => {
          leido.disabled = true;
          try {
            await solicitarApi("admin/avisos/leidos", {metodo:"POST", cuerpo:{ids:[aviso.id]}});
            aviso.leido = true;
            leido.textContent = "✓";
            leido.title = "Visto";
            leido.setAttribute("aria-label","Visto");
            item.classList.remove("aviso-nuevo");
          } catch (error) { estado.textContent = error.message; leido.disabled = false; }
        });
        leido.className = "aviso-visto";
        leido.disabled = aviso.leido;
        leido.title = aviso.leido ? "Visto" : "Marcar como visto";
        leido.setAttribute("aria-label",leido.title);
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
