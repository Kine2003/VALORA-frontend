const entidades = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

export function imagenComprobante(textos) {
  const filas = textos.flatMap(
    (texto) => String(texto).match(/.{1,54}(?:\s|$)|.{1,54}/gu) || [],
  );
  const alto = 120 + filas.length * 30;
  const contenido = ["VÁLORA  /  FACTURA DE PEDIDO", ...filas]
    .map((fila, indice) => {
      const texto = fila.replace(
        /[&<>"']/gu,
        (caracter) => entidades[caracter],
      );
      return (
        '<text x="40" y="' +
        (55 + indice * 30) +
        '" font-size="' +
        (indice ? 20 : 26) +
        '" fill="' +
        (indice ? "#30271f" : "#785526") +
        '">' +
        texto +
        "</text>"
      );
    })
    .join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="820" height="' +
    alto +
    '" viewBox="0 0 820 ' +
    alto +
    '" font-family="monospace"><rect width="100%" height="100%" fill="#fffaf1"/>' +
    contenido +
    "</svg>";
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
