import { solicitarApi } from '../modelos/api.js';
import { nodo, boton, campo } from '../vistas/formularios.js';
import { tabla } from '../vistas/tabla.js';

export function opcionesUnidad(base, compra=false) {
  const opciones={G:[['G','Gramos'],['KG','Kilogramos'],['LB','Libras']],ML:[['ML','Mililitros'],['L','Litros']],UNIDAD:[['UNIDAD','Unidades'],['DOCENA','Docenas']]};
  const lista=opciones[base]||[];
  return (compra && lista.length ? [...lista,['PACA','Paca / caja']] : lista).map(([id,nombre])=>({id,nombre}));
}

export function cantidadVisible(valor, unidad) {
  const numero=Number(valor);
  const cantidad=Number.isFinite(numero) ? numero.toFixed(2).replace(/\.?0+$/u,'') : String(valor);
  const etiquetas={G:'g',ML:'ml',UNIDAD:'unid.'};
  return cantidad+' '+(etiquetas[unidad]||unidad||'');
}

function mostrarFactura(factura) {
  const dialogo = nodo('dialog','dialogo-gestion');
  const titulo = 'Comprobante de compra ' + factura.numero;
  dialogo.setAttribute('aria-label', titulo);
  dialogo.append(nodo('h2','',titulo), nodo('p','',factura.proveedor + ' · ' + factura.fecha),
    tabla(['Ingrediente','Unidad','Cantidad','Costo unitario (USD)','Subtotal (USD)'],
      factura.lineas.map(l => [l.nombre,l.unidadCompra==='PACA' ? `Paca de ${l.contenido} ${l.unidad}` : l.unidadCompra||l.unidad,l.cantidadCompra||l.cantidad,l.precioCompra||l.precioUnitario,l.subtotal])),
    nodo('p','','Total USD ' + factura.total), boton('Cerrar',() => dialogo.close()));
  document.body.append(dialogo);
  dialogo.addEventListener('close',() => dialogo.remove(),{once:true});
  dialogo.showModal();
}

export async function abrirComprobanteCompra(id) {
  const { factura } = await solicitarApi('admin/cocina/compras/' + encodeURIComponent(id));
  mostrarFactura(factura);
}

export function mostrarCompras({ zona, datos, rutaBase, guardarEdicion, ingrediente, proveedor }) {
  const form = nodo('form','gestion-form');
  const elegir = campo('idProveedor','text',proveedor || datos.proveedores.find(p=>p.insumos.includes(String(ingrediente)))?.id,datos.proveedores.filter(p => Number(p.activo ?? 1)));
  elegir.input.required = true;
  const filas = nodo('div','receta-filas');
  const entradas = new Map();
  function agregar(idInsumo) {
    const fila = nodo('fieldset','gestion-grid');
    const insumo=campo('idInsumo','text',idInsumo,datos.ingredientes.filter(i => Number(i.activo)).map(i => ({id:i.id,nombre:i.nombre + ' (' + i.unidad + ')'})));
    const unidad=campo('unidad','text','',[]), contenido=campo('contenido','number');
    const cantidad=campo('cantidad','number'), precio=campo('Precio por unidad (USD)','number'), vencimiento=campo('fechaVencimiento','date');
    precio.input.name='precioUnitario';
    cantidad.input.min='0.01'; cantidad.input.step='0.01'; cantidad.input.required=true;
    precio.input.min='0'; precio.input.step='0.01'; precio.input.required=true;
    vencimiento.input.required=false;
    const presentacion=nodo('details','compra-presentacion');
    presentacion.append(nodo('summary','','¿Compras en una presentación distinta?'));
    unidad.label.firstChild.textContent='Presentación';
    contenido.input.min='0.01'; contenido.input.step='0.01';
    const mostrarPaca=()=>{contenido.label.hidden=unidad.input.value!=='PACA';contenido.input.required=!contenido.label.hidden;if(contenido.label.hidden)contenido.input.value='';};
    const actualizarEtiquetas=()=>{
      const base=datos.ingredientes.find(i=>i.id===insumo.input.value)?.unidad || '';
      cantidad.label.firstChild.textContent='Cantidad ('+(unidad.input.value||base)+')';
      precio.label.firstChild.textContent='Costo por '+(unidad.input.value||base)+' (USD)';
      contenido.label.firstChild.textContent='Contenido de cada empaque ('+base+')';
    };
    const actualizar=()=>{
      const base=datos.ingredientes.find(i=>i.id===insumo.input.value)?.unidad;
      unidad.input.replaceChildren(...opcionesUnidad(base,true).map(o=>new Option(o.nombre,o.id)));
      unidad.input.value=base || '';
      mostrarPaca();
      actualizarEtiquetas();
    };
    insumo.input.required=true;
    unidad.input.required=true;
    unidad.input.addEventListener('change',()=>{mostrarPaca();actualizarEtiquetas();});
    insumo.input.addEventListener('change',actualizar);actualizar();
    presentacion.append(unidad.label,contenido.label);
    fila.append(insumo.label,cantidad.label,precio.label,vencimiento.label,presentacion);
    entradas.set(fila,[insumo,unidad,contenido,cantidad,precio,vencimiento]);
    fila.append(boton('Quitar ingrediente',() => { entradas.delete(fila); fila.remove(); }));
    filas.append(fila);
  }
  elegir.input.addEventListener('change',()=>{entradas.clear();filas.replaceChildren();agregar();});
  agregar(ingrediente);
  const referencia = crypto.randomUUID();
  form.append(nodo('h3','','Registrar compra'),elegir.label,filas,boton('Añadir otra línea',() => agregar()));
  guardarEdicion(form,'Registrar compra',async () => {
    if (!entradas.size) throw new Error('Añade al menos un ingrediente.');
    const lineas = Array.from(entradas.values(), campos => Object.fromEntries(campos.filter(c => c.input.value !== '').map(c => [c.input.name,c.input.value])));
    const { factura } = await solicitarApi(rutaBase+'/compras',{metodo:'POST',cuerpo:{idProveedor:elegir.input.value,referencia,lineas}});
    mostrarFactura(factura);
  });
  zona.replaceChildren(form);
  const facturas = datos.facturasCompra || [];
  if (facturas.length) zona.append(nodo('h3','','Compras recientes'),tabla(['Comprobante','Proveedor','Fecha','Total (USD)'],
    facturas.map(f => [boton(String(f.numero),() => mostrarFactura(f)),f.proveedor,f.fecha,f.total])));
}

export function mostrarProveedores({zona,datos,guardarEdicion,retirar,comprar}) {
  const editor = nodo('div');
  function editar(p) {
    const form = nodo('form','gestion-form');
    const campos = {};
    for (const [clave,etiqueta,limite] of [['identificacion','Identificación',30],['razon_social','Razón social',180],['contacto','Contacto',120],['telefono','Teléfono',30],['correo','Correo electrónico',254],['direccion','Dirección',500]]) {
      const f = campo(etiqueta,clave === 'correo' ? 'email' : 'text',clave === 'razon_social' ? p?.nombre : p?.[clave]);
      f.input.maxLength = limite;
      f.input.required = ['identificacion','razon_social'].includes(clave);
      campos[clave] = f.input;
      form.append(f.label);
    }
    guardarEdicion(form,p ? 'Guardar proveedor' : 'Crear proveedor',() => {
      const valores = Object.fromEntries(Object.entries(campos).map(([k,input]) => [k,input.value.trim() || null]));
      return solicitarApi('admin/tablas/proveedor' + (p ? '/' + encodeURIComponent(p.id) : ''),{metodo:p ? 'PATCH' : 'POST',cuerpo:{valores}});
    });
    if (p) retirar(form,'Eliminar proveedor','¿Dar de baja a '+p.nombre+'? Sus compras seguirán en el historial.',()=>solicitarApi('admin/tablas/proveedor/'+encodeURIComponent(p.id),{metodo:'DELETE'}));
    editor.replaceChildren(nodo('h3','',p ? 'Editar ' + p.nombre : 'Nuevo proveedor'),form);
    form.querySelector('input').focus();
  }
  function asignar(p) {
    const form=nodo('form','gestion-form');
    const disponibles=datos.ingredientes.filter(i=>i.activo && !p.insumos.includes(i.id));
    const ingrediente=campo('Ingrediente','text','',disponibles);
    ingrediente.input.required=true;
    form.append(nodo('h3','','Asignar ingrediente a '+p.nombre),ingrediente.label);
    guardarEdicion(form,'Asignar ingrediente',()=>solicitarApi('admin/cocina/asignar-proveedor',{metodo:'POST',cuerpo:{idProveedor:p.id,idInsumo:ingrediente.input.value}}));
    editor.replaceChildren(form);
  }
  zona.replaceChildren(nodo('h3','','Proveedores'),boton('Nuevo proveedor',() => editar()),tabla(['Razón social','Identificación','Contacto','Ingredientes asignados','Acciones'],datos.proveedores.map(p => {
    const acciones = nodo('div','gestion-acciones');
    acciones.append(boton('Registrar compra',() => comprar(p.id)),boton('Asignar ingrediente',()=>asignar(p)),boton('Editar',() => editar(p)),boton('Eliminar',() => {
      const form = nodo('form','gestion-form');
      form.append(nodo('p','','¿Dar de baja a ' + p.nombre + '? Sus compras seguirán en el historial.'),boton('Cancelar',() => editor.replaceChildren()));
      guardarEdicion(form,'Confirmar baja',() => solicitarApi('admin/tablas/proveedor/' + encodeURIComponent(p.id),{metodo:'DELETE'}));
      editor.replaceChildren(form); form.querySelector('button').focus();
    }));
    return [p.nombre,p.identificacion,p.contacto || p.telefono || 'Sin contacto',datos.ingredientes.filter(i=>p.insumos.includes(i.id)).map(i=>i.nombre).join(', ') || 'Sin ingredientes asignados',acciones];
  })),editor);
}
