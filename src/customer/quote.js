import { PRECIO_ENTREGA_CENTAVOS } from "../../js/modelos/carrito.js";

export function conservaMenu(anteriores, propuestas) {
  if (anteriores.length !== propuestas.length) return false;
  return propuestas.every((linea, indice) => {
    const original = anteriores[indice];
    const extras = original.extrasIds || [];
    return (
      linea.productoId === original.productoId &&
      linea.tipoComida === original.tipoComida &&
      linea.menuId === original.menuId &&
      Number(linea.personas) === Number(original.personas) &&
      linea.extrasIds.length === extras.length &&
      linea.extrasIds.every((id) => extras.includes(id))
    );
  });
}

export function totalHistorico(pedido, entrega) {
  if (entrega === pedido.entrega?.toLowerCase())
    return Number(pedido.totalCentavos);
  const subtotal = pedido.lineas.reduce(
    (suma, linea) => suma + Number(linea.totalCentavos),
    0,
  );
  return subtotal + (entrega === "domicilio" ? PRECIO_ENTREGA_CENTAVOS : 0);
}
