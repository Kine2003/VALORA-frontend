import { solicitarApi } from "./api.js";
import { centavosDesdeUSD } from "./formato.js";

export function rutaRegistro(tabla, fila) {
  const base = "admin/tablas/" + encodeURIComponent(tabla.nombre);
  if (!fila) return base;
  const valores = tabla.claves.map(clave => encodeURIComponent(fila[clave]));
  return [base, ...valores].join("/");
}

export function leerRegistros(tabla, pagina, buscar) {
  const filtros = new URLSearchParams({ pagina: String(pagina), buscar });
  return solicitarApi(rutaRegistro(tabla) + "?" + filtros, { signal: AbortSignal.timeout(20000) });
}

export function guardarRegistro(tabla, fila, valores) {
  return solicitarApi(rutaRegistro(tabla, fila), {
    metodo: fila ? "PATCH" : "POST", cuerpo: { valores },
  });
}

export function eliminarRegistro(tabla, fila) {
  return solicitarApi(rutaRegistro(tabla, fila), { metodo: "DELETE" });
}

export function valoresFormulario(entradas, nuevo) {
  const valores = {};
  for (const { c, input } of entradas) {
    if (!nuevo && input._valorVisibleOriginal !== undefined && !input._valorRedondeadoEditado && input.value === input._valorVisibleOriginal) continue;
    if (nuevo && input.value === "" && !c.requerido) continue;
    if (input.value === "") valores[c.nombre] = null;
    else if (input._centavosUSD) {
      valores[c.nombre] = centavosDesdeUSD(input.value);
    }
    else if (/int/.test(c.tipo)) {
      const numero = Number(input.value);
      if (!Number.isSafeInteger(numero)) throw new Error("El campo " + c.nombre + " requiere un entero válido.");
      valores[c.nombre] = numero;
    } else valores[c.nombre] = input.value;
  }
  return valores;
}
