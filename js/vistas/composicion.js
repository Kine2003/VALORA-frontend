import { cantidadMedida, dineroUSD } from '../modelos/formato.js';

export function mostrarComposicion(contenedor, opciones) {
  contenedor.replaceChildren();
  for (const { nombre, receta } of opciones) {
    const titulo = document.createElement("h4");
    titulo.textContent = nombre;
    contenedor.append(titulo);
    if (!receta?.ingredientes?.length) {
      const pendiente = document.createElement("p");
      pendiente.textContent = "Composición pendiente de registrar.";
      contenedor.append(pendiente);
      continue;
    }
    const lista = document.createElement("ul");
    for (const ingrediente of receta.ingredientes) {
      const item = document.createElement("li");
      const medida = cantidadMedida(ingrediente.cantidad, ingrediente.unidad);
      item.textContent = ingrediente.nombre + " · " + medida;
      if (receta.modoPrecio === "RECETA" && ingrediente.importe != null) {
        item.textContent += " · " + dineroUSD(ingrediente.importe);
      }
      lista.append(item);
    }
    const nota = document.createElement("p");
    nota.textContent = (receta.demostracion ? "Cantidades de referencia. " : "") +
      (receta.alergenos ? "Alérgenos declarados: " + receta.alergenos : "Consulta con cocina si necesitas confirmar alérgenos.");
    contenedor.append(lista, nota);
  }
}
