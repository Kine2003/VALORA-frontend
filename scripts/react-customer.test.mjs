import test from "node:test";
import assert from "node:assert/strict";
import { conservaMenu, totalHistorico } from "../src/customer/quote.js";
import { imagenComprobante } from "../src/customer/invoiceImage.js";

test("una edición de contacto conserva la tarifa y el envío históricos", () => {
  const linea = {
    productoId: "oficina",
    tipoComida: "ALMUERZO",
    menuId: "ensalada",
    personas: 8,
    extrasIds: [],
    totalCentavos: 6400,
  };
  const pedido = { entrega: "DOMICILIO", totalCentavos: 6700, lineas: [linea] };
  assert.ok(conservaMenu(pedido.lineas, [{ ...linea, notas: "Sin sal" }]));
  assert.equal(totalHistorico(pedido, "domicilio"), 6700);
  assert.equal(totalHistorico(pedido, "retiro"), 6400);
  assert.equal(conservaMenu(pedido.lineas, [{ ...linea, personas: 9 }]), false);
});

test("la imagen de la factura conserva importes y escapa el texto del cliente", () => {
  const svg = decodeURIComponent(
    imagenComprobante(["Cocina <A> & B", "Total USD 45.50"]),
  );
  assert.ok(svg.includes("Cocina &lt;A&gt; &amp; B"));
  assert.ok(svg.includes("Total USD 45.50"));
});
