import { opcionesUnidad, mostrarCompras, mostrarProveedores } from './compras-cocina.js';
import { cantidadMedida, centavosDesdeUSD, dineroUSD } from '../modelos/formato.js';
import { paginacion } from '../vistas/paginacion.js';
import { solicitarApi } from '../modelos/api.js';
import { nodo, boton, botonEliminar, campo } from '../vistas/formularios.js';
import { tabla } from '../vistas/tabla.js';
export function estadoReceta(r) { return r.capacidad === null ? 'Receta pendiente' : Number(r.capacidad) === 0 ? 'Sin existencias suficientes' : 'Receta completa'; }
function cantidadEditable(valor) { const numero=Number(valor);return Number.isFinite(numero)?numero.toFixed(2).replace(/\.?0+$/u,''):String(valor??''); }
export async function inicializarCocina({registrar,aviso, ruta = 'admin/cocina', permisos = null, datosIniciales = null, soloInventario = false}) {
 const rutaBase = ruta;
 const permite = capacidad => !permisos || permisos.includes(capacidad);
 let vistaActual = 'Ingredientes';
 let platoActivo = null;
 const panel=nodo('section','vista-admin');panel.dataset.panel='cocina-operacion';panel.hidden=true;panel.append(nodo('h2','','Cocina e inventario'),nodo('p','admin-descripcion',permisos ? 'Consulta las recetas y existencias para organizar tu trabajo.' : 'Recetas por porción, compras y capacidad según las existencias disponibles.'));const contenido=nodo('div','cocina-contenido');panel.append(contenido);
 const zonaProveedores = !soloInventario && rutaBase === 'admin/cocina' && !permisos ? nodo('div','cocina-proveedores') : null;
 if (zonaProveedores) panel.append(zonaProveedores);
 registrar('cocina-operacion','Cocina e inventario',panel);
 async function cargar(){contenido.replaceChildren(nodo('p','admin-ayuda','Cargando cocina…'));try{const datos=datosIniciales ?? await solicitarApi(ruta === 'equipo' ? 'equipo/panel' : ruta);datosIniciales=null;render(datos.cocina ?? datos);}catch(e){contenido.replaceChildren(nodo('p','admin-ayuda',e.message),boton('Reintentar',()=>void cargar()));}}

 function nombrePlato(r) { return [r.nombre, r.paquete, r.tipoComida, r.tipo].filter(Boolean).join(' · '); }
 function render(datos){contenido.replaceChildren();const tabs=nodo('div','gestion-tabs'),zona=nodo('div','cocina-zona');contenido.append(tabs,zona);
  const ingredientes=datos.ingredientes.map(i=>({id:i.id,nombre:`${i.nombre} (${i.unidad})`})),platos=datos.recetas.map(r=>({id:r.idOpcion,nombre:nombrePlato(r)}));
  function formulario(titulo,campos,ruta,extra={}){const form=nodo('form','gestion-form');form.append(nodo('h3','',titulo));const grid=nodo('div','gestion-grid'),inputs={};for(const [nombre,tipo,opciones,requerido=true]of campos){const f=campo(nombre,tipo,'',opciones);f.input.required=requerido;if(tipo==='number'){f.input.min=['precioUnitario','precioAdicionalCentavos'].includes(nombre)?'0':'0.000001';}grid.append(f.label);inputs[nombre]=f.input;}const error=nodo('p','gestion-error');error.setAttribute('role','alert');const guardar=nodo('button','boton','Guardar '+titulo.toLowerCase());guardar.type='submit';form.append(grid,error,guardar);let referencia=globalThis.crypto.randomUUID();form.addEventListener('submit',async e=>{e.preventDefault();guardar.disabled=true;try{const cuerpo={...extra};for(const [nombre,input]of Object.entries(inputs))if(input.value!=='')cuerpo[nombre]=nombre==='precioAdicionalCentavos'?centavosDesdeUSD(input.value):nombre==='porciones'?Number(input.value):input.value;if(ruta==='platos')cuerpo.ingredientes=form.leerReceta();if(ruta==='compras'||ruta==='produccion')cuerpo.referencia=referencia;await solicitarApi(rutaBase+'/'+ruta,{metodo:'POST',cuerpo});referencia=globalThis.crypto.randomUUID();aviso('Operación guardada.');await cargar();}catch(e){error.textContent=e.message;}finally{guardar.disabled=false;}});return {form,inputs};}
  function guardarEdicion(form, etiqueta, operar) {
    const error = nodo('p', 'gestion-error');
    error.setAttribute('role', 'alert');
    const guardar = nodo('button', 'boton', etiqueta);
    guardar.type = 'submit';
    form.append(error, guardar);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      guardar.disabled = true;
      try { await operar(); aviso('Cambios guardados.'); await cargar(); }
      catch (e) { error.textContent = e.message; }
      finally { guardar.disabled = false; }
    });
  }
  function retirar(form, etiqueta, pregunta, operar) {
    form.append(botonEliminar(etiqueta, pregunta, async () => {
      await operar();
      await cargar();
      aviso('Cambio registrado.');
    }, mensaje => { form.querySelector('[role="alert"]').textContent=mensaje; }));
  }
  function darDeBaja(tabla,id) {
    return solicitarApi('admin/tablas/'+tabla+'/'+encodeURIComponent(id),{metodo:'DELETE'});
  }
  function actualizarTabla(tabla, id, valores) {
    return solicitarApi('admin/tablas/' + tabla + '/' + encodeURIComponent(id), { metodo: 'PATCH', cuerpo: { valores } });
  }
  function existencias() {
    zona.replaceChildren(nodo('h3', '', 'Ingredientes disponibles'));
    const editable = rutaBase === 'admin/cocina' && !permisos;
    const editor = nodo('div');
    if (editable) {
      const alta = nodo('form','gestion-form');
      const nombre = campo('nombre','text');
      const unidad = campo('unidad_base','text','G',[{id:'G',nombre:'Gramos'},{id:'ML',nombre:'Mililitros'},{id:'UNIDAD',nombre:'Unidades'}]);
      nombre.input.maxLength = 150;
      nombre.input.required = true;
      unidad.input.required = true;
      alta.append(nodo('h3','','Nuevo ingrediente'),nombre.label,unidad.label);
      guardarEdicion(alta,'Crear ingrediente',async()=>solicitarApi('admin/tablas/insumo',{metodo:'POST',cuerpo:{valores:{
        codigo:'INS-'+crypto.randomUUID().replaceAll('-','').slice(0,20).toUpperCase(),
        nombre:nombre.input.value.trim(),unidad_base:unidad.input.value,stock_minimo:'0',requiere_vencimiento:0,activo:1,
      }}}));
      zona.append(alta);
    }
    function abrir(i) {
      const form = nodo('form','gestion-form');
      const costoOriginal = i.costoUnitario == null ? '' : Number(i.costoUnitario).toFixed(2);
      const costo = campo('Costo por unidad base (USD)','number',costoOriginal);
      costo.input.min = '0'; costo.input.step = '0.01';
      costo.input.addEventListener('input',() => { costo.input._redondeadoEditado = true; });
      const estado = campo('Estado','text',String(Number(i.activo)),[{id:'1',nombre:'Activo'},{id:'0',nombre:'Inactivo'}]);
      estado.input.required = true;
      form.append(costo.label,estado.label);
      guardarEdicion(form,'Guardar costo y estado',() => actualizarTabla('insumo',i.id,{
        activo:Number(estado.input.value), ...(costo.input.value !== '' && (costo.input.value !== costoOriginal || costo.input._redondeadoEditado) ? {costo_unitario:costo.input.value} : {})
      }));
      if (Number(i.activo)) retirar(form,'Eliminar ingrediente','¿Retirar '+i.nombre+' del inventario activo? Se conservarán las compras y los lotes.',()=>darDeBaja('insumo',i.id));
      editor.replaceChildren(nodo('h3','',i.nombre),form);
      const asignar=nodo('form','gestion-form');
      const proveedores=datos.proveedores.filter(p=>!p.insumos.includes(i.id));
      const actual=datos.proveedores.filter(p=>p.insumos.includes(i.id)).map(p=>p.nombre).join(', ');
      editor.append(nodo('p','',actual ? 'Proveedores: '+actual : 'Sin proveedor asignado'));
      if (i.activo && proveedores.length){
        const p=campo('Asignar proveedor','text','',proveedores);
        p.input.required=true;asignar.append(p.label);
        guardarEdicion(asignar,'Asignar proveedor',()=>solicitarApi('admin/cocina/asignar-proveedor',{metodo:'POST',cuerpo:{idInsumo:i.id,idProveedor:p.input.value}}));
        editor.append(asignar);
      }
      if (Number(i.activo)) editor.append(boton('Registrar entrada por compra',() => irACompras(i.id)));
      const lotes = (datos.lotes || []).filter(l => String(l.idInsumo) === String(i.id));
      if (!lotes.length) { editor.append(nodo('p','admin-ayuda','Registra una compra para crear el primer lote.')); return; }
      const ajuste = nodo('form','gestion-form');
      const lote = campo('Lote','text',lotes[0].id,lotes.map(l => ({id:l.id,nombre:l.codigoLote + ' · ' + cantidadMedida(l.stock,i.unidad)})));
      const tipo = campo('Movimiento','text','AJUSTE_S',[{id:'AJUSTE_S',nombre:'Salida'},{id:'AJUSTE_E',nombre:'Entrada'}]);
      const cantidad = campo('cantidad','number'), motivo = campo('Motivo del ajuste');
      cantidad.input.min = '0.01'; cantidad.input.step = '0.01';
      for (const f of [lote,tipo,cantidad,motivo]) { f.input.required = true; ajuste.append(f.label); }
      const referencia = crypto.randomUUID();
      guardarEdicion(ajuste,'Registrar ajuste',() => solicitarApi(rutaBase+'/ajustes-stock',{metodo:'POST',cuerpo:{
        referencia,idLote:lote.input.value,tipo:tipo.input.value,cantidad:cantidad.input.value,motivo:motivo.input.value
      }}));
      editor.append(ajuste);
    }
    zona.append(tabla(['Ingrediente','Stock disponible','Costo por unidad base (USD)','Estado'],
      datos.ingredientes.map(i => [editable ? boton(i.nombre,() => { abrir(i); editor.querySelector('input')?.focus(); }) : i.nombre,
        cantidadMedida(i.stock,i.unidad),dineroUSD(i.costoUnitario),Number(i.activo)?'Activo':'Inactivo'])),editor);
  }
  function camposReceta(form,componentes=[]) {
      const filas = nodo('div','receta-filas'), entradas = [];
      function agregar(valor={}) {
        const fila = nodo('div','receta-fila'), insumo = campo('Ingrediente','text',valor.idInsumo,ingredientes);
          const cantidadOriginal = valor.cantidad ?? '';
          const cantidadInicial = cantidadOriginal === '' ? '' : cantidadEditable(cantidadOriginal);
          const cantidad = campo('Cantidad por porción','text',cantidadInicial);
          cantidad.input.addEventListener('input',() => { cantidad.input._cantidadEditada = true; });
        insumo.input.required = true; cantidad.input.required = true; cantidad.input.placeholder = 'Ej. 0.25 o 1/4';
        const unidad=campo('Unidad de receta','text','',[]);
        const actualizar=()=>unidad.input.replaceChildren(...opcionesUnidad(datos.ingredientes.find(i=>i.id===insumo.input.value)?.unidad).map(o=>new Option(o.nombre,o.id)));
        actualizar();insumo.input.addEventListener('change',actualizar);
        const entrada = { insumo: insumo.input, cantidad: cantidad.input, cantidadOriginal, cantidadInicial, unidad:unidad.input };
        entradas.push(entrada);
        fila.append(insumo.label,cantidad.label,unidad.label,boton('Quitar',() => { entradas.splice(entradas.indexOf(entrada),1); fila.remove(); }));
        filas.append(fila);
      }
      componentes.forEach(agregar);
      form.append(nodo('h3','','Ingredientes por porción'),filas,boton('Añadir ingrediente',() => agregar()));
    return ()=>entradas.map(i=>({idInsumo:i.insumo.value,cantidad:i.cantidad._cantidadEditada||i.cantidad.value!==i.cantidadInicial?i.cantidad.value:i.cantidadOriginal,unidad:i.unidad.value}));
  }
  function platosNuevos() {
    const {form,inputs} = formulario('Plato', [
      ['nombre','text'],
      ['idPaquete','text',datos.paquetes || []],
      ['idTipoComida','text',datos.tiposComida || []],
      ['tipo','text',[{id:'MENU',nombre:'Menú'},{id:'EXTRA',nombre:'Extra'}]],
      ['precioAdicionalCentavos','number'],
      ['alergenos','text',null,false],
    ], 'platos');
    form.leerReceta=camposReceta(form);
    form.append(form.querySelector('[type=submit]'));
    inputs.tipo.value = 'MENU';
    inputs.precioAdicionalCentavos.value = '0';
    inputs.precioAdicionalCentavos.step = '0.01';
    inputs.precioAdicionalCentavos.max = '100000';
    inputs.nombre.maxLength = 200;
    inputs.alergenos.maxLength = 500;
    zona.replaceChildren(nodo('h3','','Añadir un plato'), nodo('p','admin-ayuda','Selecciona el paquete y el tipo de comida. Su oferta debe estar activa. El código del plato se asigna al guardar.'), form, nodo('p','admin-ayuda','El precio adicional por persona se ingresa en USD. Usa 0 si el plato no lleva adicional.'));
  }
  function recetas() {
    zona.replaceChildren();
    if (!platos.length) { zona.append(nodo('p','admin-ayuda','Todavía no hay platos registrados.')); return; }
    const selector = campo('Plato','text',platoActivo || platos[0].id,platos), editor = nodo('div');
    zona.append(selector.label,editor);
    function mostrar() {
      platoActivo = selector.input.value;
      const receta = datos.recetas.find(r => r.idOpcion === platoActivo);
      editor.replaceChildren();
      if (!receta) return;
      const { desglose } = receta;
      if (desglose.demostracion) editor.append(nodo('p','admin-ayuda','Receta de referencia. Las cantidades y los costos iniciales son de ejemplo.'));
      editor.append(nodo('p','admin-ayuda', receta.alergenos ? 'Alérgenos declarados: ' + receta.alergenos : 'Alérgenos pendientes de confirmar.'),
        nodo('p','admin-ayuda', receta.capacidad === null ? 'Receta pendiente.' : receta.capacidad + ' porciones disponibles.'),
        tabla(['Ingrediente','Cantidad por persona','Costo por unidad (USD)','Venta por porción (USD)'],
          receta.ingredientes.map((i,k) => [i.nombre,cantidadMedida(i.cantidad,i.unidad),dineroUSD(i.costoUnitario),dineroUSD(desglose.ingredientes[k].importe)])),
        nodo('p','admin-ayuda',desglose.modoPrecio === 'MANUAL' ? 'Precio manual por persona: ' + dineroUSD(receta.precioManualCentavos / 100) :
          desglose.importePorPorcion === null ? 'Completa la receta y los costos para publicar este plato.' : 'Precio por persona: ' + dineroUSD(Number(desglose.importePorPorcion))));
      if (rutaBase === 'admin/cocina') {
        const tarifa = nodo('form','gestion-form'), nombre = campo('Nombre del plato','text',receta.nombre);
        const modo = campo('Cálculo del precio','text',desglose.modoPrecio,[{id:'RECETA',nombre:'Por ingredientes'},{id:'MANUAL',nombre:'Precio manual'}]);
        const factor = campo('Factor de venta','number',receta.factorVenta), manual = campo('Precio manual por persona (USD)','number',(receta.precioManualCentavos / 100).toFixed(2));
        nombre.input.required = true; nombre.input.maxLength = 180;
        factor.input.min='0.0001'; factor.input.max='9999.9999'; factor.input.step='0.0001'; factor.input.required=true;
        manual.input.min='0'; manual.input.max='100000'; manual.input.step='0.01'; manual.input.required=true;
        const alternar = () => { factor.label.hidden = modo.input.value !== 'RECETA'; manual.label.hidden = !factor.label.hidden; };
        modo.input.required = true;
        modo.input.addEventListener('change',alternar); alternar();
        tarifa.append(nodo('h3','','Plato y precio'),nombre.label,modo.label,factor.label,manual.label,nodo('p','admin-ayuda','El factor multiplica el costo de los ingredientes de una porción.'));
        guardarEdicion(tarifa,'Guardar plato y precio',() => actualizarTabla('opcion_paquete',receta.idOpcion,{
            nombre:nombre.input.value, modo_precio:modo.input.value, ...(modo.input.value === 'RECETA' ? {factor_venta:factor.input.value} : {precio_manual_centavos:centavosDesdeUSD(manual.input.value)})
        }));
        retirar(tarifa,'Eliminar plato','¿Retirar '+receta.nombre+' del menú? Los pedidos existentes conservarán su detalle.',async()=>{
          await darDeBaja('opcion_paquete',receta.idOpcion);
          platoActivo=null;
        });
        editor.append(tarifa);
      }
      if (!permite('recetas')) return;
      const form=nodo('form','gestion-form'), leer=camposReceta(form,receta.ingredientes);
      guardarEdicion(form,'Guardar receta',() => solicitarApi(rutaBase+'/recetas',{metodo:'POST',cuerpo:{
        idOpcion:receta.idOpcion,ingredientes:leer(),
      }}));
      if (receta.ingredientes.length && rutaBase==='admin/cocina') retirar(form,'Eliminar receta','¿Quitar todos los ingredientes de la receta de '+receta.nombre+'? El plato quedará pendiente de receta.',()=>solicitarApi(rutaBase+'/recetas',{metodo:'POST',cuerpo:{idOpcion:receta.idOpcion,ingredientes:[]}}));
      editor.append(form);
    }
    selector.input.addEventListener('change',mostrar);
    mostrar();
  }
  function compras(ingrediente,proveedor) {
    mostrarCompras({zona,datos,rutaBase,guardarEdicion,ingrediente,proveedor});
  }
  function irACompras(ingrediente,proveedor) {
    vistaActual = 'Compras';
    for (const t of tabs.children) t.setAttribute('aria-pressed',String(t.textContent === vistaActual));
    compras(ingrediente,proveedor);
  }
  function proveedores() {
    mostrarProveedores({zona:zonaProveedores,datos,guardarEdicion,retirar,comprar:id => {
      mostrarCompras({zona:zonaProveedores,datos,rutaBase,guardarEdicion,proveedor:id});
      zonaProveedores.prepend(boton('Volver a proveedores',proveedores));
    }});
  }
  function estadisticas() {
    const filas = datos.estadisticas || [];
    zona.replaceChildren(nodo('h3','','Ganancia por porción'),nodo('p','admin-ayuda','La ganancia descuenta el costo actual de los ingredientes al precio promedio de las porciones vendidas en pedidos pagados.'),tabla(
      ['Plato','Costo promedio (USD)','Venta promedio (USD)','Ganancia bruta (USD)'],
      filas.map(r => [r.nombre,dineroUSD(r.costoPromedio),dineroUSD(r.precioVentaPromedio),dineroUSD(r.ganancia)])));
    if (!filas.length) zona.append(nodo('p','admin-ayuda','Todavía no hay datos para calcular la ganancia.'));
  }
  function capacidad() {
    zona.replaceChildren(nodo('h3', '', 'Capacidad por plato'));
    const buscar = campo('Buscar plato', 'search');
    const resumen = nodo('div');
    zona.append(buscar.label, resumen);
    let pagina = 1;
    function mostrarCapacidades() {
      const texto = buscar.input.value.trim().toLocaleLowerCase('es');
      const filas = datos.recetas.filter(r => nombrePlato(r).toLocaleLowerCase('es').includes(texto));
      const totalPaginas = Math.max(1, Math.ceil(filas.length / 15));
      pagina = Math.min(pagina, totalPaginas);
      const pie = paginacion(pagina, filas.length, 15, 'platos', nueva => {
        pagina = nueva;
        mostrarCapacidades();
      });
      resumen.replaceChildren(tabla(['Plato', 'Porciones disponibles', 'Receta'], filas.slice((pagina - 1) * 15, pagina * 15).map(r => [nombrePlato(r), r.capacidad ?? 'Sin calcular', estadoReceta(r)])), pie);
    }
    buscar.input.addEventListener('input', () => { pagina = 1; mostrarCapacidades(); });
    mostrarCapacidades();
    const form = nodo('form', 'gestion-form');
    form.append(nodo('h3', '', 'Planificar varios platos'), nodo('p', 'admin-ayuda', 'Añade los platos y las porciones del mismo servicio para comprobar los ingredientes compartidos.'));
    const filas = nodo('div', 'receta-filas'), entradas = [];
    function agregar() {
      const fila = nodo('div', 'receta-fila');
      const plato = campo('Plato', 'text', '', platos), porciones = campo('porciones', 'number', 1);
      plato.input.required = true;
      porciones.input.required = true;
      porciones.input.min = '1';
      porciones.input.step = '1';
      const entrada = { plato: plato.input, porciones: porciones.input };
      entradas.push(entrada);
      fila.append(plato.label, porciones.label, boton('Quitar', () => { entradas.splice(entradas.indexOf(entrada), 1); fila.remove(); }));
      filas.append(fila);
    }
    agregar();
    const resultado = nodo('div');
    resultado.setAttribute('aria-live', 'polite');
    const enviar = nodo('button', 'boton', 'Calcular ingredientes');
    enviar.type = 'submit';
    form.append(filas, boton('Añadir plato', agregar), enviar, resultado);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!entradas.length) { resultado.textContent = 'Añade al menos un plato al plan.'; return; }
      enviar.disabled = true;
      try {
        const plan = await solicitarApi(rutaBase+'/planificar', { metodo: 'POST', cuerpo: { platos: entradas.map(i => ({ idOpcion: i.plato.value, porciones: Number(i.porciones.value) })) } });
        resultado.replaceChildren(nodo('p', 'admin-ayuda', plan.listo ? 'Hay ingredientes para este plan.' : plan.advertencia || 'Faltan ingredientes para este plan.'), tabla(['Ingrediente', 'Necesario', 'Disponible', 'Faltante'], plan.ingredientes.map(i => [i.nombre, cantidadMedida(i.necesario,i.unidad), cantidadMedida(i.stock,i.unidad), cantidadMedida(i.faltante,i.unidad)])));
      } catch (error) { resultado.textContent = error.message; }
      finally { enviar.disabled = false; }
    });
    if (permite('planificar')) zona.append(form);
    const produccion = formulario('Producción', [['idOpcion', 'text', platos], ['porciones', 'number']], 'produccion');
    produccion.inputs.porciones.step = '1';
    if (permite('produccion')) zona.append(produccion.form, nodo('p', 'admin-ayuda', 'Registrar producción descuenta los ingredientes de los lotes disponibles.'));
  }
  if (zonaProveedores) proveedores();
  for(const[nombre,accion]of [['Ingredientes',existencias],['Platos',platosNuevos],['Recetas',recetas],['Compras',compras],['Estadísticas',estadisticas],['Capacidad y producción',capacidad]]){if (soloInventario && !['Ingredientes','Compras'].includes(nombre)) continue;if (nombre === 'Estadísticas' && (rutaBase !== 'admin/cocina' || permisos)) continue;if (nombre !== 'Recetas' && !permite({'Ingredientes':'ingredientes','Platos':'platos','Recetas':'recetas','Compras':'compras','Capacidad y producción':permite('planificar')?'planificar':'produccion'}[nombre])) continue;const b=boton(nombre,()=>{vistaActual=nombre;for(const t of tabs.children)t.setAttribute('aria-pressed',String(t===b));accion();});tabs.append(b);if(nombre===vistaActual)b.dataset.activa='true';}const seleccionada=[...tabs.children].find(b=>b.dataset.activa==='true')||tabs.firstChild;seleccionada?.click();
 }
 contenido.addEventListener('valora:actualizar',()=>void cargar());
 await cargar();
}
