import { nodo } from "./formularios.js";
import { cantidadMedida, dineroUSD } from "../modelos/formato.js";

const importesUSD = new Set(["costo_unitario", "precio_unitario_base", "precio_referencia_base", "importe_compra"]);

function tituloCampo(campo) {
  if (campo.nombre.endsWith("_centavos")) return campo.nombre.slice(0, -"_centavos".length).replaceAll("_", " ") + " (USD)";
  if (importesUSD.has(campo.nombre)) return campo.nombre.replaceAll("_", " ") + " (USD)";
  return campo.nombre.replaceAll("_", " ");
}

function valorCampo(campo, valor, registro) {
  if (valor == null) return "Sin valor";
  if (campo.nombre.endsWith("_centavos")) return dineroUSD(Number(valor) / 100);
  if (importesUSD.has(campo.nombre)) return dineroUSD(valor);
  if (/numeric|decimal|real|double/.test(campo.tipo)) return cantidadMedida(valor, registro.unidad_base || registro.unidad || "");
  return valor;
}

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
  const titulos = definicion.campos.map(tituloCampo);
  titulos.push("Acciones");
  const filas = registros.map(registro => [
    ...definicion.campos.map(c => valorCampo(c, registro[c.nombre], registro)),
    crearAcciones(registro),
  ]);
  return tabla(titulos, filas);
}
