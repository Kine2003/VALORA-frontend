export function nodo(tag, clase, texto) { const el = document.createElement(tag); if (clase) el.className = clase; if (texto !== undefined) el.textContent = texto; return el; }
export function boton(texto, accion, clase = 'boton-tabla') { const el = nodo('button', clase, texto); el.type = 'button'; el.addEventListener('click', accion); return el; }
export function botonEliminar(etiqueta, pregunta, operar, fallo) {
  const control = boton(etiqueta, async () => {
    if (control.disabled || !window.confirm(pregunta)) return;
    control.disabled = true;
    try { await operar(); }
    catch (error) { if (fallo) fallo(error.message); else window.alert(error.message); }
    finally { control.disabled = false; }
  }, 'boton-tabla boton-peligro');
  return control;
}
export function campo(nombre, tipo = 'text', valor = '', opciones) {
  const etiquetas = {idPaquete:'Paquete', idTipoComida:'Tipo de comida', tipo:'Tipo de plato', alergenos:'Alérgenos (opcional)', precioAdicionalCentavos:'Precio adicional por persona (USD)', idOpcion:'Plato', idInsumo:'Ingrediente', idProveedor:'Proveedor', precioUnitario:'Costo por unidad base (USD)', codigoLote:'Código de lote', fechaVencimiento:'Vencimiento (opcional)', unidad_base:'Unidad base', porciones:'Porciones', cantidad:'Cantidad', password:'Contraseña', correo:'Correo o usuario', nombre:'Nombre'};
  const label = nodo('label', 'gestion-campo', etiquetas[nombre] || nombre.replaceAll('_', ' '));
  const input = opciones ? document.createElement('select') : document.createElement('input');
  if (opciones) { input.append(new Option('Seleccionar', '')); for (const op of opciones) input.append(new Option(op.etiqueta ?? op.nombre ?? op, op.valor ?? op.id ?? op)); }
  else { input.type = tipo; if (tipo === 'number') input.step = 'any'; }
  input.name = nombre; input.value = valor ?? ''; label.append(input); return { label, input };
}
export function campoTabla(c, original = '') {
  const tipo = /date/.test(c.tipo) && !c.tipo.includes('timestamp') ? 'date' : /timestamp/.test(c.tipo) ? 'datetime-local' : /int|numeric|decimal|real|double/.test(c.tipo) ? 'number' : 'text';
  const centavos = c.nombre.endsWith('_centavos');
  const valor = original != null && tipo === 'date' ? String(original).slice(0, 10) : original != null && tipo === 'datetime-local' ? String(original).slice(0, 16) : original;
  const f = campo(c.nombre, tipo, valor, c.referencia || c.opciones?.length ? c.opciones : undefined);
  if (f.input.type === 'number' && centavos) {
    f.input.value = original == null || original === '' ? '' : (Number(original) / 100).toFixed(2);
    f.input.step = '0.01';
    f.input._centavosUSD = true;
    if (f.label.firstChild) f.label.firstChild.textContent = c.nombre.slice(0, -'_centavos'.length).replaceAll('_', ' ') + ' (USD)';
    if (original != null && original !== '') marcarValorRedondeado(f.input);
  } else if (/int/.test(c.tipo) && f.input.type === 'number') f.input.step = '1';
  else if (/numeric|decimal|real|double/.test(c.tipo) && f.input.type === 'number') {
    f.input.step = '0.01';
    const numero = Number(original);
    if (original != null && original !== '' && Number.isFinite(numero)) {
      f.input.value = numero.toFixed(2);
      marcarValorRedondeado(f.input);
    }
  }
  f.input.required = Boolean(c.requerido);
  if (c.longitud) f.input.maxLength = c.longitud;
  return f;
}

function marcarValorRedondeado(input) {
  input._valorVisibleOriginal = input.value;
  input.addEventListener?.('input', () => { input._valorRedondeadoEditado = true; });
}
export function camposRoles(rolesDisponibles = ['USUARIO','CATALOGO','OPERACIONES','FINANZAS','ADMINISTRADOR'].map(codigo => ({codigo,nombre:codigo}))) {
 const roles=nodo('fieldset');roles.append(nodo('legend','','Permisos'));const checks=[];
 for(const rol of rolesDisponibles){const label=nodo('label','gestion-rol',rol.nombre),input=document.createElement('input');input.type='checkbox';input.value=rol.codigo;input.checked=rol.codigo==='USUARIO';label.prepend(input);roles.append(label);checks.push(input);}
 return {roles,checks};
}
