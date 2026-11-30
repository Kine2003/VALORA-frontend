import { solicitarApi } from "../modelos/api.js";
import { restaurarSesion } from "../modelos/sesion.js";
import { simularPago } from "../modelos/pagos.js";
import { guardarEdicion } from "../modelos/pedidos.js";
import { cargarProductos } from "../modelos/repositorio-tienda.js";
import { pintarPedidos } from "../vistas/pedidos.js";
import { abrirEditorPedido } from "../vistas/editor-pedido.js";
import { inicializarCampana } from "./campana.js";

const lista = document.getElementById("lista-pedidos");
const estado = document.getElementById("estado-pedidos");
const campana = inicializarCampana();
let mostrarPedido;

try {
  const tema = localStorage.getItem("valora-theme");
  if (["light", "dark"].includes(tema)) document.documentElement.dataset.theme = tema;
} catch { /* Se usa el tema del sistema. */ }

function navegar() {
  if (location.hash === "#avisos") campana.abrir();
  const destino = /^#pedido-(\d+)$/.exec(location.hash);
  if (destino && mostrarPedido) mostrarPedido(destino[1]);
}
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
    mostrarPedido = pintarPedidos(lista, solicitudes, {
      alEditar: editar,
      async alPagar(id, metodo) {
        try {
          await simularPago(id, metodo);
          await cargar(metodo === "EFECTIVO" ? "Pago en efectivo pendiente." : "Pago simulado registrado.");
        } catch (e) { estado.textContent = e.message; }
      }
    });
    estado.textContent = mensaje;
  } catch (e) { estado.textContent = e.message; }
}
async function iniciar() {
  try {
    if (await restaurarSesion()) {
      void campana.cargar();
      await cargar();
    } else {
      estado.textContent = "";
      document.getElementById("entrar-pedidos").hidden = false;
    }
    navegar();
  } catch (e) { estado.textContent = e.message; }
}
window.addEventListener("hashchange", navegar);
void iniciar();
