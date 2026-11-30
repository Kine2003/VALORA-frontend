import { solicitarApi } from "./api.js";

export const METODOS_PAGO = [
  { id: "TRANSFERENCIA", nombre: "Transferencia" },
  { id: "TARJETA", nombre: "Tarjeta" },
  { id: "EFECTIVO", nombre: "Efectivo" },
];

export function descripcionPago(pedido) {
  if (pedido.estadoPago === "SIMULADO") return "Pago simulado";
  if (pedido.estadoPago === "PAGADO") return "Pago registrado";
  if (pedido.metodoPago === "EFECTIVO") return "Efectivo pendiente";
  return "Pendiente de pago";
}

export function admiteSimulacion(pedido) {
  return pedido.tipo === "PEDIDO" &&
    !["SIMULADO", "PAGADO"].includes(pedido.estadoPago) &&
    !["CANCELADA", "RECHAZADA", "ENTREGADA"].includes(pedido.estado);
}

export function simularPago(id, metodo) {
  return solicitarApi("cuenta/ordenes/" + encodeURIComponent(id) + "/pago", {
    metodo: "POST",
    cuerpo: { metodo },
  });
}
