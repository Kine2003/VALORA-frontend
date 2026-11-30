import { campo, nodo, boton, botonEliminar } from "./formularios.js";
import { formatoMoneda, TIPOS_COMIDA } from "../modelos/carrito.js";
import { presentarFecha } from "../modelos/pedidos.js";

export function mostrarPropuesta(cambio, productos = []) {
  const caja = nodo("section", "cambio-propuesto");
  caja.append(nodo("h3", "", "Cambios pendientes de aprobación"));
  const c = cambio.contacto;
  if (c.motivo) caja.append(nodo("strong", "", c.motivo));
  caja.append(nodo("p", "", [c.nombre, c.correo, c.telefono].filter(Boolean).join(" · ")),
    nodo("p", "", presentarFecha(c.fecha) + " · " + c.hora),
    nodo("p", "", c.entrega === "domicilio" ? "Entrega en " + c.direccion : "Retiro coordinado"));
  if (c.notas) caja.append(nodo("p", "", c.notas));
  const lista = nodo("ul");
  for (const l of cambio.lineas) {
    const producto = productos.find(p => p.id === l.productoId);
    const oferta = producto?.ofertas?.find(o => o.tipoComida === l.tipoComida);
    const nombre = id => id?.split("/").at(-1)?.replaceAll("-", " ");
    const complementos = l.extrasIds?.map(id => oferta?.extras.find(e => e.id === id)?.nombre || nombre(id)) || [];
    const detalle = [l.personas + " personas", TIPOS_COMIDA[l.tipoComida], producto?.nombre || nombre(l.productoId),
      oferta?.menus.find(m => m.id === l.menuId)?.nombre || nombre(l.menuId), ...complementos, l.notas];
    lista.append(nodo("li", "", detalle.filter(Boolean).join(" · ")));
  }
  caja.append(lista, nodo("strong", "", "Total propuesto · " + formatoMoneda(Number(cambio.totalCentavos))));
  return caja;
}

export function editorCotizacion(s, servicios, guardar, retirar) {
  const dialogo = nodo("dialog", "editor-pedido"), form = nodo("form", "pedido-form");
  dialogo.setAttribute("aria-label", "Editar cotización");
  form.append(nodo("h2", "", "Editar cotización #" + s.id));
  const grid = nodo("div", "pedido-campos"), inputs = {};
  for (const [clave, etiqueta, tipo, valor, opciones] of [
    ["nombre","Nombre y apellido","text",s.cliente],["empresa","Empresa","text",s.empresa],["correo","Correo electrónico","email",s.correo],
    ["telefono","Teléfono","tel",s.telefono],["servicio","Servicio","text",s.servicio,Object.entries(servicios).map(([id,v])=>({id,nombre:v.nombre}))],
    ["tipoComida","Tipo de comida","text",s.tipoComida,Object.entries(TIPOS_COMIDA).map(([id,nombre])=>({id,nombre}))],
    ["personas","Personas","number",s.personas],["fecha","Fecha del servicio","date",s.fechaEvento?.slice(0,10)],
    ["mensaje","Mensaje","text",s.mensaje]
  ]) {
    const f = campo(etiqueta, tipo, valor, opciones);
    f.input.required = ["nombre","empresa","correo","telefono","servicio","mensaje"].includes(clave);
    if (clave === "mensaje") Object.assign(f.input,{minLength:20,maxLength:1200});
    if (clave === "personas") Object.assign(f.input,{min:1,max:100000,step:1});
    inputs[clave] = f.input;
    grid.append(f.label);
  }
  const error = nodo("p", "gestion-error");
  error.setAttribute("role", "alert");
  const enviar = nodo("button", "boton boton-morado", "Guardar cotización");
  enviar.type = "submit";
  form.append(grid,error,enviar,boton("Cancelar",()=>dialogo.close(),"boton boton-borde"));
  if (retirar) form.append(botonEliminar('Eliminar cotización','¿Cancelar la cotización #'+s.id+'? El cliente verá el cambio en su historial.',async()=>{
    await retirar(); dialogo.close();
  }, mensaje=>{error.textContent=mensaje;}));
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    enviar.disabled=true;
    try {
      const datos=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]));
      await guardar(datos);
      dialogo.close();
    } catch(e) { error.textContent=e.message; }
    finally { enviar.disabled=false; }
  });
  dialogo.append(form);
  document.body.append(dialogo);
  dialogo.addEventListener("close",()=>dialogo.remove(),{once:true});
  dialogo.showModal();
}
