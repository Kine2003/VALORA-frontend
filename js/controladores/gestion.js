import { paginacion } from '../vistas/paginacion.js';
import { tablaRegistros } from '../vistas/tabla.js';
import { leerRegistros, guardarRegistro, eliminarRegistro, valoresFormulario } from '../modelos/registros.js';
import { solicitarApi } from '../modelos/api.js';
import { abrirFacturasPedidos } from './facturas-pedidos.js';
import { leerSesion } from '../modelos/sesion.js';
import { nodo, boton, botonEliminar, campo, campoTabla, camposRoles } from "../vistas/formularios.js";
export async function inicializarGestion({ registrar, aviso }) {
 const { secciones, rolesDisponibles } = await solicitarApi('admin/gestion');
 for (const seccion of secciones) {
  const panel = nodo('section', 'vista-admin gestion-seccion'); panel.dataset.panel = seccion.id; panel.hidden = true;
  const titulo = nodo('h2', '', seccion.nombre);
  const tabs = nodo('div', 'gestion-tabs'); tabs.setAttribute('aria-label', 'Tablas de ' + seccion.nombre);
  const contenido = nodo('div', 'gestion-contenido'); panel.append(titulo, tabs, contenido); registrar(seccion.id, seccion.nombre, panel);
  let tablaActual, pagina = 1, buscar = '', turno = 0;
  function accionEliminar(tabla, registro, cerrar, fallo) {
    const esSolicitud = tabla.nombre === 'solicitud' && tabla.cambiarEstado && leerSesion()?.usuario?.roles.includes('ADMINISTRADOR');
    if (esSolicitud && ['CANCELADA','ENTREGADA','RECHAZADA'].includes(registro.estado)) return null;
    if (!esSolicitud && !tabla.eliminar) return null;
    if (tabla.nombre === 'factura' && registro.estado !== 'BORRADOR') return null;
    const explicacion = {
      solicitud:'El pedido o la cotización quedará cancelado y seguirá en el historial.',
      contrato:'El contrato quedará cancelado.',
      lote_insumo:'El lote quedará bloqueado para cocina. Sus movimientos se conservarán.',
      compra:'La compra pendiente quedará anulada.',
      factura:'Se eliminará el borrador. Si contiene líneas, retíralas primero.'
    }[tabla.nombre] || 'Confirma que quieres retirar el registro.';
    const identidad=tabla.claves.map(k=>registro[k]).join(' / ');
    return botonEliminar('Eliminar', '¿Eliminar '+tabla.etiqueta+' '+identidad+'? '+explicacion, async () => {
      if (esSolicitud) await solicitarApi('admin/solicitudes/'+encodeURIComponent(registro.id_solicitud),{metodo:'PATCH',cuerpo:{estado:'CANCELADA'}});
      else await eliminarRegistro(tabla,registro);
      cerrar?.();
      await cargar();
      aviso(esSolicitud ? 'Solicitud cancelada.' : 'Operación registrada.');
    }, fallo || (mensaje => aviso(mensaje,'error')));
  }
  async function cargar(tabla = tablaActual) {
   tablaActual = tabla; const actual = ++turno;
   for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.tabla === tabla.nombre));
   contenido.replaceChildren(nodo('p', 'admin-ayuda', 'Cargando registros…'));
   try {
    const datos = await leerRegistros(tabla, pagina, buscar); if(actual !== turno) return;
    contenido.replaceChildren(); const barra = nodo('div', 'gestion-barra'); const busqueda = campo('Buscar registros', 'search', buscar); busqueda.input.maxLength = 100;
    const formulario = nodo('form', 'gestion-busqueda'); formulario.append(busqueda.label, boton('Buscar', () => { buscar = busqueda.input.value; pagina = 1; void cargar(); })); formulario.addEventListener('submit', e => {e.preventDefault();buscar=busqueda.input.value;pagina=1;void cargar();}); barra.append(formulario);
    if(tabla.crear) barra.append(boton('Crear registro', () => editar(tabla)));
    if(tabla.nombre==='usuario' && rolesDisponibles?.length) barra.append(boton('Crear cuenta',()=>crearCuenta()));
    contenido.append(barra); if(tabla.motivo) contenido.append(nodo('p','admin-ayuda',tabla.motivo));
    const registros = tablaRegistros(tabla, datos.filas, registro => {
      const acciones=nodo('div','gestion-acciones');
      if(tabla.cambiarEstado && !['ENTREGADA','RECHAZADA','CANCELADA'].includes(registro.estado)) {
        const estados=['NUEVA','EN_REVISION','COTIZADA','CONFIRMADA','EN_PROCESO','ENTREGADA','RECHAZADA','CANCELADA'];
        const selector=campo('Estado de solicitud','text',registro.estado,estados.map(id=>({id,nombre:id.replaceAll('_',' ')})));
        const guardar=boton('Actualizar estado',async()=>{
          if(!confirm('¿Actualizar el estado de esta solicitud?'))return;
          guardar.disabled=true;
          try{await solicitarApi('admin/solicitudes/'+encodeURIComponent(registro[tabla.claves[0]]),{metodo:'PATCH',cuerpo:{estado:selector.input.value}});await cargar();aviso('Estado actualizado.');}
          catch(e){aviso(e.message,'error');}finally{guardar.disabled=false;}
        });
        acciones.append(selector.label,guardar);
      }
      const operar = async (ruta, mensaje) => { if(!confirm(mensaje))return;try{await solicitarApi(ruta,{metodo:'POST',cuerpo:{}});await cargar();aviso('Operación guardada.');}catch(e){aviso(e.message,'error');} };
      if(tabla.nombre==='sesion_usuario' && !registro.revocada_en) acciones.append(boton('Revocar sesión',()=>operar('admin/sesiones/'+encodeURIComponent(registro[tabla.claves[0]])+'/revocar','¿Revocar esta sesión?')));
      if(tabla.nombre==='factura') for(const accion of (registro.estado==='BORRADOR'?['emitir']:registro.estado==='EMITIDA'?['anular']:[]))acciones.append(boton(accion==='emitir'?'Emitir factura':'Anular factura',()=>operar('admin/facturas/'+encodeURIComponent(registro[tabla.claves[0]])+'/'+accion,'¿'+(accion==='emitir'?'Emitir':'Anular')+' esta factura?')));
      if(tabla.editar && (tabla.nombre !== 'factura' || registro.estado === 'BORRADOR'))acciones.append(boton('Editar',()=>editar(tabla,registro)));const eliminar=accionEliminar(tabla,registro);if(eliminar)acciones.append(eliminar);return acciones;
    });
    contenido.append(registros);if(!datos.filas.length)contenido.append(nodo('p','admin-ayuda','No se encontraron registros.'));
    contenido.append(paginacion(pagina, datos.total, datos.tamano || 25, 'registros', nueva => {
      pagina = nueva;
      void cargar();
    }));
   }catch(e){if(actual!==turno)return;contenido.replaceChildren(nodo('p','admin-ayuda',e.message),boton('Reintentar',()=>void cargar()));}
  }
  function crearCuenta(){
   const dialogo=nodo('dialog','dialogo-gestion'),form=nodo('form','gestion-form');dialogo.setAttribute('aria-label','Crear cuenta');form.append(nodo('h2','','Crear cuenta'));const entradas={};for(const [nombre,tipo]of [['nombre','text'],['correo','text'],['password','password']]){const f=campo(nombre,tipo);f.input.required=true;if(nombre==='password'){f.input.minLength=8;f.input.maxLength=128;f.input.autocomplete='new-password';}else f.input.maxLength=200;entradas[nombre]=f.input;form.append(f.label);}const {roles,checks}=camposRoles(rolesDisponibles);const error=nodo('p','gestion-error');error.setAttribute('role','alert');const enviar=nodo('button','boton','Crear cuenta');enviar.type='submit';form.append(roles,error,enviar,boton('Cancelar',()=>dialogo.close()));dialogo.append(form);document.body.append(dialogo);dialogo.addEventListener('close',()=>dialogo.remove());form.addEventListener('submit',async e=>{e.preventDefault();enviar.disabled=true;try{await solicitarApi('admin/usuarios',{metodo:'POST',cuerpo:{...Object.fromEntries(Object.entries(entradas).map(([k,v])=>[k,v.value])),roles:checks.filter(c=>c.checked).map(c=>c.value)}});dialogo.close();await cargar();aviso('Cuenta creada.');}catch(e){error.textContent=e.message;}finally{enviar.disabled=false;}});dialogo.showModal();entradas.nombre.focus();
  }
  async function editar(tabla,registro){
   if (!registro && tabla.nombre === 'proveedor_insumo') {
     try {
       const gestion = await solicitarApi('admin/gestion');
       tabla = gestion.secciones.flatMap(seccion => seccion.tablas).find(t => t.nombre === tabla.nombre);
     } catch (error) { aviso(error.message, 'error'); return; }
   }
   const dialogo=nodo('dialog','dialogo-gestion');const form=nodo('form','gestion-form');const titulo=`${registro?'Editar':'Crear'} ${tabla.etiqueta}`;dialogo.setAttribute('aria-label',titulo);form.append(nodo('h2','',titulo));const grid=nodo('div','gestion-grid'),entradas=[];
   for(const c of tabla.campos){if(c.editable===false || (registro && tabla.claves.includes(c.nombre)) || (!registro && c.identidad))continue;
    const f=campoTabla(c,registro?.[c.nombre]);grid.append(f.label);entradas.push({c,input:f.input});}
   const error=nodo('p','gestion-error');error.setAttribute('role','alert');const enviar=nodo('button','boton','Guardar registro');enviar.type='submit';form.append(grid,error,enviar);const eliminar=registro && accionEliminar(tabla,registro,()=>dialogo.close(),mensaje=>{error.textContent=mensaje;});if(eliminar)form.append(eliminar);form.append(boton('Cancelar',()=>dialogo.close()));dialogo.append(form);document.body.append(dialogo);dialogo.addEventListener('close',()=>dialogo.remove());form.addEventListener('submit',async e=>{e.preventDefault();enviar.disabled=true;try{const valores = valoresFormulario(entradas, !registro);await guardarRegistro(tabla, registro, valores);dialogo.close();await cargar();aviso('Registro guardado.');}catch(e){error.textContent=e.message;}finally{enviar.disabled=false;}});dialogo.showModal();form.querySelector('input,select')?.focus();
  }
  for(const tabla of seccion.tablas){const b=boton(tabla.etiqueta,()=>{pagina=1;buscar='';void cargar(tabla);});b.dataset.tabla=tabla.nombre;tabs.append(b);}
  if(seccion.id==='finanzas' && leerSesion()?.usuario?.roles.some(rol=>['ADMINISTRADOR','CONTADORA','FINANZAS'].includes(rol))) {
    const pedidos=nodo('section','gestion-facturas-pedidos');
    const manuales=nodo('details','facturacion-manual');
    manuales.append(nodo('summary','','Facturación manual y registros contables'), tabs, contenido);
    panel.append(pedidos, manuales);
    const esAdmin=leerSesion().usuario.roles.includes('ADMINISTRADOR');
    const recargar=abrirFacturasPedidos(pedidos,esAdmin);
    panel.addEventListener('valora:actualizar',recargar);
    manuales.addEventListener('toggle',()=>{
      if(manuales.open && !tablaActual && seccion.tablas.length) void cargar(seccion.tablas[0]);
    });
  } else if(seccion.tablas.length)void cargar(seccion.tablas[0]);
 }
}
