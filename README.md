# Válora · Frontend

Interfaz de catering para clientes, personal operativo y administración. La interfaz interactiva utiliza React 19, módulos ES y la cuadrícula de Bootstrap. Las fuentes, las fotografías del catálogo y los estilos se sirven desde el proyecto.

## Inicio local

Usa Node.js 24 o posterior. Con PostgreSQL y las variables del backend ya configurados, ejecuta desde la carpeta que contiene los dos repositorios:

```powershell
cd VALORA-frontend
npm ci
npm run build
cd ../VALORA-backend
npm start
```

Abre [el sitio local](http://127.0.0.1:3001). La API sirve la interfaz y las rutas `/api/v1/` en el mismo origen. Para trabajar con el servidor de desarrollo del frontend, deja el backend activo y ejecuta `npm start` en otra terminal desde `VALORA-frontend`. Abre [el frontend de desarrollo](http://127.0.0.1:3002). Su proxy admite un backend HTTP local mediante `API_BASE_URL`.

## Arquitectura del cliente

El punto de entrada en `src/main.jsx` restaura la sesión desde la API. La portada es pública, Mis pedidos requiere sesión y el panel comprueba los roles. El servidor vuelve a validar la autorización en cada operación. React carga por separado las vistas de `src/store`, `src/customer` y `src/admin`.

Los componentes gestionan formularios, errores y datos visibles con hooks. Los modelos de `js/modelos` conservan las reglas de importes y el cliente Fetch que envía las cookies HttpOnly al mismo origen. El backend conserva las operaciones REST, los permisos y la persistencia en PostgreSQL.

`npm run validate` ejecuta las comprobaciones de código y recursos, ESLint y la compilación con esbuild. Render sirve los módulos de producción desde `dist/assets/app` con nombres basados en su contenido. Al cambiar una vista se puede descargar la nueva versión sin invalidar todos los archivos del sitio.
## Recorridos de la presentación

Al registrar una orden, escribe el nombre del evento (por ejemplo, «Almuerzo de aniversario»). En **Mis pedidos** puedes seguirla por nombre y número, abrir sus avisos y consultar la factura de demostración después del pago. La campana indica los avisos sin leer. En el panel administrativo, **Avisos** muestra el contador de pendientes, resalta los no leídos y notifica al instante con un aviso emergente; **Facturación → Facturas de pedidos** reúne los comprobantes de pagos y permite corregir datos de facturación indicando el motivo.

En **Mis órdenes** se prepara la selección. En [Mis pedidos](https://valora-api-9thl.onrender.com/pedidos.html) se consultan pedidos, pagos y avisos, y se envían propuestas de cambio. El administrador abre **Avisos**, revisa la propuesta y puede aprobarla o rechazarla. El plazo de pago de los pedidos nuevos se muestra según la fecha del evento en Ecuador. La sección de cocina permite editar los costos por unidad y el factor de venta o establecer un precio manual.

- Desde la portada se consultan paquetes por comida y se solicita una cotización. El cliente autenticado personaliza un paquete, indica la fecha y la entrega, registra su pedido y puede consultarlo en su cuenta.
- Transferencia y tarjeta usan datos de muestra. Con la simulación habilitada en el backend se registra `SIMULADO`. Efectivo queda pendiente. En la cuenta, las órdenes antiguas con `PAGADO` conservan su etiqueta. No se introducen datos bancarios.
- El administrador revisa pedidos, clientes y catálogo. En cocina puede definir cantidades por porción, planificar varios platos y registrar producción. Una receta sin cantidades aparece pendiente. En inventario se gestionan ingredientes, lotes y proveedores. En facturación se preparan documentos y se emiten o anulan según su estado.
- Los quince cargos operativos entran a «Mi jornada». La API indica qué tareas y tablas corresponden a cada cargo. El conductor confirma entregas pendientes, el personal de cocina consulta recetas según sus permisos y contabilidad trabaja con facturas. El servidor valida cada operación.
- El menú se recorre con Tab. En pantallas pequeñas, Escape cierra la navegación y devuelve el foco al botón que la abrió. Los diálogos se pueden cerrar con el teclado.

## Comprobación

Desde esta carpeta, `npm run validate` comprueba sintaxis JavaScript, documentos HTML, catálogos y referencias locales. `npm test` cubre la sesión, los campos dinámicos, las capacidades de los cargos, los filtros del panel y las reglas de la simulación de pago. Estas pruebas usan respuestas de la API en memoria. Con el servidor local de desarrollo activo, `npm run test:admin-notifications` prueba en Edge el contador, el aviso emergente y la bandeja con datos simulados.

La consulta de catálogos puede usar una copia de IndexedDB de hasta siete días tras un fallo de red. Registrar pedidos, consultar cuentas y trabajar en los paneles requiere conexión con la API. La sesión utiliza cookies HttpOnly y el frontend conserva el perfil público en memoria.

Los pasos de publicación están en [DESPLIEGUE.md](DESPLIEGUE.md).
