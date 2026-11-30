import { nodo } from "./formularios.js";

export function tabla(titulos, filas) {
  const scroll = nodo("div", "tabla-scroll");
  const tabla = nodo("table", "tabla-admin");
  const cabecera = nodo("thead");
  const encabezados = nodo("tr");
  for (const titulo of titulos) {
    const celda = nodo("th", "", titulo);
    celda.scope = "col";
    encabezados.append(celda);
  }
  cabecera.append(encabezados);
  const cuerpo = nodo("tbody");
  for (const valores of filas) {
    const fila = nodo("tr");
    for (const valor of valores) {
      const celda = nodo("td");
      celda.append(valor instanceof Node ? valor : document.createTextNode(String(valor ?? "Pendiente")));
      fila.append(celda);
    }
    cuerpo.append(fila);
  }
  tabla.append(cabecera, cuerpo);
  scroll.append(tabla);
  return scroll;
}

export function tablaRegistros(definicion, registros, crearAcciones) {
  const titulos = definicion.campos.map(c => c.nombre.replaceAll("_", " "));
  titulos.push("Acciones");
  const filas = registros.map(registro => [
    ...definicion.campos.map(c => registro[c.nombre] ?? "Sin valor"),
    crearAcciones(registro),
  ]);
  return tabla(titulos, filas);
}
