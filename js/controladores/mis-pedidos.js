import { solicitarApi } from "../modelos/api.js";
import { restaurarSesion } from "../modelos/sesion.js";
import { simularPago } from "../modelos/pagos.js";
import { guardarEdicion } from "../modelos/pedidos.js";
import { cargarProductos } from "../modelos/repositorio-tienda.js";
import { pintarPedidos } from "../vistas/pedidos.js";
import { abrirEditorPedido } from "../vistas/editor-pedido.js";
import { prepararAvisos } from "./avisos.js";

const lista = document.getElementById("lista-pedidos");
const estado = document.getElementById("estado-pedidos");
const avisos = document.getElementById("avisos");
let cargarAvisos;
async function editar(pedido) {
  try {
    const { productos } = await cargarProductos();
    abrirEditorPedido(pedido, productos, false, async datos => {
      await guardarEdicion(pedido.id, { ...datos, version: pedido.version }, false);
      await cargar("Solicitud de cambio enviada.");
    });
  } catch (e) { estado.textContent = e.message; }
}
async function cargar(mensaje = "") {
  try {
    const { solicitudes } = await solicitarApi("cuenta/solicitudes");
    pintarPedidos(lista, solicitudes, {
      alEditar: editar,
      async alPagar(id, metodo) {
        try {
          await simularPago(id, metodo);
          await cargar(metodo === "EFECTIVO" ? "Pago en efectivo pendiente." : "Pago simulado registrado.");
        } catch (e) { estado.textContent = e.message; }
      }
    });
    estado.textContent = mensaje;
    await cargarAvisos();
  } catch (e) { estado.textContent = e.message; }
}
async function iniciar() {
  try {
    if (!await restaurarSesion()) {
      avisos.hidden = true;
      estado.textContent = "Inicia sesión para consultar tus pedidos y avisos.";
      document.getElementById("entrar-pedidos").hidden = false;
      return;
    }
    cargarAvisos = prepararAvisos(avisos, false);
    await cargar();
    if (location.hash === "#avisos") avisos.scrollIntoView();
  } catch (e) { estado.textContent = e.message; }
}
void iniciar();
