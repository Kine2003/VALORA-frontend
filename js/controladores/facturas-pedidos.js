import { paginacion } from '../vistas/paginacion.js';
import { solicitarApi } from "../modelos/api.js";
import { formatoMoneda } from "../modelos/carrito.js";
import { nodo, campo, boton } from "../vistas/formularios.js";

function corregir(factura, actualizar) {
  const dialogo = nodo("dialog", "dialogo-gestion");
  dialogo.setAttribute("aria-label", "Corregir factura " + factura.numero);
  const form = nodo("form", "gestion-form");
  form.append(nodo("h2", "", "Corregir " + factura.numero));
  const campos = new Map();
  for (const [clave, etiqueta] of Object.entries({cliente:"Nombre de facturación", identificacion:"Identificación", correo:"Correo", direccion:"Dirección", observaciones:"Observaciones", motivo:"Motivo de la corrección"})) {
    const f = campo(etiqueta, clave === "correo" ? "email" : "text", factura[clave] ?? "");
    f.input.required = ["cliente", "motivo"].includes(clave);
    campos.set(clave, f.input);
    form.append(f.label);
  }
  const estado = nodo("p", "gestion-error");
  estado.setAttribute("role", "alert");
  const guardar = nodo("button", "boton", "Guardar corrección");
  form.append(estado, guardar, boton("Cancelar", () => dialogo.close()));
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const cuerpo = Object.fromEntries([...campos].map(([k,v])=>[k,v.value.trim()]).filter(([k,v])=>k==="motivo" || v!==(factura[k]??"")));
    if (Object.keys(cuerpo).length === 1) { estado.textContent = "Cambia al menos un dato de facturación."; return; }
    guardar.disabled = true;
    try {
      await solicitarApi("admin/facturas-pedido/" + encodeURIComponent(factura.id), {metodo:"PATCH", cuerpo});
      dialogo.close();
      await actualizar();
    } catch (error) { estado.textContent = error.message; }
    finally { guardar.disabled = false; }
  });
  dialogo.append(form);
  dialogo.addEventListener("close", () => dialogo.remove(), {once:true});
  document.body.append(dialogo);
  dialogo.showModal();
}

export function abrirFacturasPedidos(contenedor) {
  const panel = nodo("div", "facturas-pedidos");
  contenedor.replaceChildren(panel);
  let pagina = 1;
  async function cargar() {
    panel.replaceChildren(nodo("p","admin-ayuda","Cargando facturas…"));
    try {
      const datos = await solicitarApi("admin/facturas-pedido?pagina=" + pagina, { signal: AbortSignal.timeout(20000) });
      panel.replaceChildren(nodo("h3", "", "Facturas de pedidos pagados"));
      if (!datos.filas.length) panel.append(nodo("p", "", "Todavía no hay facturas de pedidos en esta página."));
      for (const f of datos.filas) {
        const fila = nodo("article", "factura-admin");
        const cabecera = nodo("header", "factura-admin-cabecera");
        cabecera.append(nodo("h4", "", f.numero), nodo("span", "factura-admin-estado", f.estado));
        const cliente = nodo("div");
        cliente.append(nodo("strong", "", f.cliente), nodo("p", "", "Pedido #" + f.pedidoId));
        fila.append(cabecera, cliente, nodo("strong", "factura-admin-total", formatoMoneda(Number(f.totalCentavos))));
        const detalle = nodo("details");
        detalle.append(nodo("summary", "", "Ver conceptos"));
        const conceptos = nodo("ul");
        for (const linea of f.lineas) {
          conceptos.append(nodo("li", "", linea.descripcion + " · " + linea.cantidad + " × " +
            formatoMoneda(Number(linea.precioUnitarioCentavos)) + " = " + formatoMoneda(Number(linea.totalCentavos))));
        }
        detalle.append(conceptos);
        if (f.motivoAnulacion) detalle.append(nodo("p", "", f.motivoAnulacion));
        fila.append(detalle);
        if (f.estado !== "ANULADA") fila.append(boton("Corregir datos",()=>corregir(f, cargar)));
        panel.append(fila);
      }
      panel.append(paginacion(pagina, datos.total, datos.tamano, 'facturas', nueva => {
        pagina = nueva;
        void cargar();
      }));
    } catch (error) { panel.replaceChildren(nodo("p","gestion-error",error.message), boton("Reintentar", cargar)); }
  }
  void cargar();
}
