import { solicitarApi } from "./api.js";

const fechaQuito = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Guayaquil" });

export function moverFecha(fecha, dias) {
  const dia = new Date(fecha + "T12:00:00Z");
  dia.setUTCDate(dia.getUTCDate() + dias);
  return dia.toISOString().slice(0, 10);
}

export function hoyEnQuito(ahora = new Date()) {
  return fechaQuito.format(ahora);
}

export function primeraFechaServicio(ahora = new Date()) {
  return moverFecha(hoyEnQuito(ahora), 15);
}

export function presentarFecha(fecha) {
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(fecha.slice(0, 10) + "T12:00:00Z"));
}

export function avisoPlazo(fecha) {
  if (!fecha) return "Para reservar, paga al menos 15 días antes del servicio.";
  return "Servicio el " + presentarFecha(fecha) + ". Paga hasta el " + presentarFecha(moverFecha(fecha.slice(0, 10), -15)) + ", 15 días antes del servicio.";
}

export function guardarEdicion(id, datos, admin) {
  const recurso = admin ? "admin/ordenes/" + encodeURIComponent(id) : "cuenta/ordenes/" + encodeURIComponent(id) + "/cambios";
  return solicitarApi(recurso, { metodo: admin ? "PATCH" : "POST", cuerpo: datos });
}

export function resolverCambio(id, cambio, decision) {
  return solicitarApi("admin/ordenes/" + encodeURIComponent(id) + "/cambios/" + encodeURIComponent(cambio) + "/" + decision, { metodo: "POST" });
}
