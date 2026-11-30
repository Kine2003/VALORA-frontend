export const ESTADOS = ["NUEVA", "EN_REVISION", "COTIZADA", "CONFIRMADA", "EN_PROCESO", "ENTREGADA", "RECHAZADA", "CANCELADA"];
export const ETIQUETAS_ESTADO = {
    NUEVA: "Nueva",
  EN_REVISION: "En revisión",
    COTIZADA: "Cotizada",
    CONFIRMADA: "Confirmada",
  EN_PROCESO: "En proceso",
    ENTREGADA: "Entregada",
    RECHAZADA: "Rechazada",
    CANCELADA: "Cancelada",
};

export function crearEstadoPanel() {
  return {
    resumen: null,
    solicitudes: [],
    clientes: [],
    productos: [],
    filtroTexto: "",
    filtroTipo: "",
    filtroEstado: "",
    filtroCliente: "",
    vista: "resumen",
    detalleId: null,
    cargando: false,
  };
}

export function solicitudesFiltradas(estadoApp) {
  const texto = estadoApp.filtroTexto.trim().toLowerCase();
  return estadoApp.solicitudes.filter(solicitud => {
    if (estadoApp.filtroTipo && solicitud.tipo !== estadoApp.filtroTipo) return false;
    if (estadoApp.filtroEstado && solicitud.estado !== estadoApp.filtroEstado) return false;
    if (!texto) return true;
    return [solicitud.id, solicitud.motivo, solicitud.cliente, solicitud.correo, solicitud.empresa]
      .some(valor => String(valor ?? "").toLowerCase().includes(texto));
  });
}
