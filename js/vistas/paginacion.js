import { nodo, boton } from './formularios.js';

export function paginacion(pagina, total, tamano, unidad, cambiar) {
  const paginas = Math.max(1, Math.ceil(total / tamano));
  const nav = nodo('nav', 'gestion-paginacion');
  nav.setAttribute('aria-label', 'Páginas de ' + unidad);
  const estado = nodo('span', '', total + ' ' + unidad + ' · Página ' + pagina + ' de ' + paginas);
  const anterior = boton('Anterior', () => cambiar(pagina - 1));
  const siguiente = boton('Siguiente', () => cambiar(pagina + 1));
  anterior.disabled = pagina <= 1;
  siguiente.disabled = pagina >= paginas;
  nav.append(anterior, estado, siguiente);
  return nav;
}
