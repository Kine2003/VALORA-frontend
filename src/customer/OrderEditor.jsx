import { useEffect, useState } from "react";
import { cargarProductos } from "../../js/modelos/repositorio-tienda.js";
import {
  calcularTotales,
  crearLinea,
  formatoMoneda,
  MAX_LINEAS,
  nombreComida,
  validarCliente,
} from "../../js/modelos/carrito.js";
import {
  avisoPlazo,
  hoyEnQuito,
  primeraFechaServicio,
} from "../../js/modelos/pedidos.js";
import Dialog from "./Dialog.jsx";
import { conservaMenu, totalHistorico } from "./quote.js";

const campos = [
  ["motivo", "Nombre del evento", "text", 120],
  ["nombre", "Nombre y apellido", "text", 80],
  ["correo", "Correo electrónico", "email", 120],
  ["telefono", "Teléfono", "tel", 30],
  ["fecha", "Fecha del servicio", "date"],
  ["hora", "Hora del servicio", "time"],
  ["direccion", "Dirección de entrega", "text", 180],
  ["notas", "Indicaciones generales", "text", 300],
];
function lineaBase(producto, tipo) {
  const oferta =
    producto?.ofertas.find((o) => o.tipoComida === tipo) ||
    producto?.ofertas[0];
  return {
    productoId: producto?.id || "",
    tipoComida: oferta?.tipoComida || "",
    menuId: oferta?.menus[0]?.id || "",
    personas: oferta?.minPersonas || 1,
    extrasIds: [],
    notas: "",
  };
}
function LineEditor({ linea: l, productos, onChange, quitar }) {
  const p = productos.find((p) => p.id === l.productoId),
    oferta = p?.ofertas.find((o) => o.tipoComida === l.tipoComida);
  function replace(v) {
    onChange({ ...l, ...v });
  }
  return (
    <fieldset className="edicion-paquete">
      <legend>Paquete del pedido</legend>
      <div className="pedido-campos">
        <label>
          Paquete
          <select
            value={l.productoId}
            required
            onChange={(e) =>
              replace(lineaBase(productos.find((x) => x.id === e.target.value)))
            }
          >
            {!p && (
              <option value={l.productoId}>
                {l.paquete || "Elige un paquete disponible"}
              </option>
            )}
            {productos.map((x) => (
              <option value={x.id} key={x.id}>
                {x.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Comida
          <select
            value={l.tipoComida}
            onChange={(e) => replace(lineaBase(p, e.target.value))}
          >
            {(p?.ofertas || []).map((x) => (
              <option key={x.tipoComida} value={x.tipoComida}>
                {nombreComida(x.tipoComida)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Menú
          <select
            value={l.menuId}
            onChange={(e) => replace({ menuId: e.target.value })}
          >
            {!oferta?.menus.some((x) => x.id === l.menuId) && (
              <option value={l.menuId}>{l.menu || "Menú anterior"}</option>
            )}
            {(oferta?.menus || []).map((x) => (
              <option key={x.id} value={x.id}>
                {x.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Personas
          <input
            type="number"
            min="1"
            step="1"
            value={l.personas}
            required
            onChange={(e) => replace({ personas: e.target.value })}
          />
        </label>
        <label>
          Indicaciones del paquete
          <input
            value={l.notas || ""}
            maxLength={180}
            onChange={(e) => replace({ notas: e.target.value })}
          />
        </label>
      </div>
      {!!oferta?.extras.length && (
        <fieldset className="pedido-extras">
          <legend>Complementos por persona</legend>
          {oferta.extras.map((x) => (
            <label key={x.id}>
              <input
                type="checkbox"
                checked={l.extrasIds.includes(x.id)}
                onChange={(e) =>
                  replace({
                    extrasIds: e.target.checked
                      ? [...l.extrasIds, x.id]
                      : l.extrasIds.filter((id) => id !== x.id),
                  })
                }
              />
              {x.nombre} · {formatoMoneda(x.precioCentavos)}
            </label>
          ))}
        </fieldset>
      )}
      <button type="button" className="cuenta-control" onClick={quitar}>
        Quitar paquete
      </button>
    </fieldset>
  );
}

export default function OrderEditor({
  pedido: p,
  admin = false,
  onClose,
  onSave,
}) {
  const [productos, setProductos] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [contacto, setContacto] = useState(() => ({
    motivo: p.motivo || "",
    nombre: p.cliente || "",
    correo: p.correo || "",
    telefono: p.telefono || "",
    fecha: p.fechaEvento?.slice(0, 10) || "",
    hora: p.horaEvento?.slice(0, 5) || "",
    entrega: p.entrega?.toLowerCase() || "retiro",
    direccion: p.direccion || "",
    notas: p.mensaje || "",
  }));
  const [lineas, setLineas] = useState(() =>
    p.lineas.map((l) => ({
      ...l,
      id: String(l.id),
      extrasIds: l.extrasIds || l.extras?.map((x) => x.id) || [],
    })),
  );
  useEffect(() => {
    let active = true;
    cargarProductos()
      .then((r) => {
        if (active) setProductos(r.productos);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  const pagado = ["SIMULADO", "PAGADO"].includes(p.estadoPago);
  const minFecha =
    pagado || !p.limitePago ? hoyEnQuito() : primeraFechaServicio();
  const unchanged = conservaMenu(p.lineas, lineas);
  function seleccion() {
    if (!lineas.length) throw Error("Agrega al menos un paquete.");
    return lineas.map((l) => {
      const opciones = {
        tipoComida: l.tipoComida,
        menuId: l.menuId,
        extrasIds: l.extrasIds,
        personas: Number(l.personas),
        notas: l.notas || "",
      };
      if (unchanged) return { id: l.id, productoId: l.productoId, ...opciones };
      return crearLinea(
        productos.find((x) => x.id === l.productoId),
        opciones,
        l.id,
      );
    });
  }
  let total;
  try {
    total = unchanged
      ? totalHistorico(p, contacto.entrega)
      : calcularTotales(seleccion(), productos, contacto.entrega).totalCentavos;
  } catch {
    total = null;
  }
  function field(k, v) {
    setContacto((c) => ({ ...c, [k]: v }));
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const c = Object.fromEntries(
        Object.entries(contacto).map(([k, v]) => [k, v.trim()]),
      );
      if (c.entrega === "retiro") c.direccion = "";
      const errores = validarCliente(c, minFecha);
      if (Object.keys(errores).length) throw Error(Object.values(errores)[0]);
      await onSave({ contacto: c, lineas: seleccion(), version: p.version });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={
        (admin ? "Editar pedido #" : "Solicitar cambios al pedido #") + p.id
      }
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form className="pedido-form" onSubmit={submit}>
        {!admin && (
          <p>
            Válora revisará tu propuesta. Puedes consultar su estado desde Mis
            pedidos.
          </p>
        )}
        {pagado && (
          <p className="pedido-plazo">
            Si cambia el total, tendrás que volver a confirmar el pago de
            prueba.
          </p>
        )}
        <div className="pedido-campos">
          <label>
            Forma de entrega
            <select
              value={contacto.entrega}
              onChange={(e) => field("entrega", e.target.value)}
            >
              <option value="retiro">Retiro coordinado</option>
              <option value="domicilio">Entrega en Quito</option>
            </select>
          </label>
          {campos
            .filter(
              ([k]) => k !== "direccion" || contacto.entrega === "domicilio",
            )
            .map(([k, label, type, max]) => (
              <label key={k}>
                {label}
                <input
                  type={type}
                  value={contacto[k]}
                  maxLength={max}
                  required={k !== "notas"}
                  min={k === "fecha" ? minFecha : undefined}
                  onChange={(e) => field(k, e.target.value)}
                />
              </label>
            ))}
        </div>
        {!pagado && p.limitePago && (
          <p className="pedido-plazo">{avisoPlazo(contacto.fecha)}</p>
        )}
        {!productos && <p role="status">Consultando el catálogo…</p>}
        {productos &&
          lineas.map((l, i) => (
            <LineEditor
              key={l.id}
              linea={l}
              productos={productos}
              onChange={(v) =>
                setLineas((rows) => rows.map((row, j) => (i === j ? v : row)))
              }
              quitar={() => setLineas((rows) => rows.filter((_, j) => j !== i))}
            />
          ))}
        <button
          type="button"
          className="cuenta-control"
          disabled={!productos?.length || lineas.length >= MAX_LINEAS}
          onClick={() =>
            setLineas((rows) => [
              ...rows,
              { ...lineaBase(productos[0]), id: crypto.randomUUID() },
            ])
          }
        >
          Añadir paquete
        </button>
        {total != null && (
          <strong>Total de referencia · {formatoMoneda(total)}</strong>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="boton boton-morado" disabled={busy || !productos}>
          {busy
            ? "Guardando…"
            : admin
              ? "Guardar pedido"
              : "Enviar para aprobación"}
        </button>
      </form>
    </Dialog>
  );
}
