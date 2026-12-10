import { useState } from "react";
import {
  crearLinea,
  calcularLinea,
  nombreComida,
  formatoMoneda,
  calcularTotales,
  validarCliente,
} from "../../js/modelos/carrito.js";
import { registrarSolicitud } from "../../js/modelos/api.js";
import {
  leerPreferenciaEntrega,
  guardarPreferenciaEntrega,
} from "../../js/modelos/repositorio-tienda.js";
import {
  METODOS_PAGO,
  simularPago,
  descripcionPago,
} from "../../js/modelos/pagos.js";
import { Field, Modal } from "./Account.jsx";

export function Catalog({ productos, configurar }) {
  return (
    <section id="paquetes" className="seccion paquetes">
      <div className="contenedor">
        <h2>Paquetes de catering</h2>
        <p>Elige tu paquete y personaliza el menú para tu equipo.</p>
        <div className="store-cards">
          {productos.map((p) => (
            <article key={p.id} className="store-card">
              <img src={p.imagen} alt={p.imagenAlt} loading="lazy" />
              <div>
                <h3>{p.nombre}</h3>
                <p>{p.descripcion}</p>
                <p>
                  Desde{" "}
                  {formatoMoneda(
                    Math.min(
                      ...p.ofertas.flatMap((o) =>
                        o.menus.map((m) => o.precioCentavos + m.extraCentavos),
                      ),
                    ),
                  )}{" "}
                  por persona
                </p>
                <button
                  className="boton boton-morado"
                  onClick={() => configurar(p)}
                >
                  Configurar paquete
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Configure({ producto, initial, onClose, guardar }) {
  const [tipo, setTipo] = useState(
    initial?.tipoComida || producto.ofertas[0].tipoComida,
  );
  const oferta = producto.ofertas.find((o) => o.tipoComida === tipo);
  const [menu, setMenu] = useState(initial?.menuId || oferta.menus[0].id),
    [extras, setExtras] = useState(initial?.extrasIds || []),
    [personas, setPersonas] = useState(initial?.personas || oferta.minPersonas),
    [notas, setNotas] = useState(initial?.notas || ""),
    [error, setError] = useState("");
  const precio =
    oferta.precioCentavos +
    (oferta.menus.find((m) => m.id === menu)?.extraCentavos || 0) +
    oferta.extras
      .filter((e) => extras.includes(e.id))
      .reduce((t, e) => t + e.precioCentavos, 0);
  function cambiar(t) {
    const o = producto.ofertas.find((x) => x.tipoComida === t);
    setTipo(t);
    setMenu(o.menus[0].id);
    setPersonas(o.minPersonas);
    setExtras([]);
  }
  function enviar(e) {
    e.preventDefault();
    try {
      guardar(
        crearLinea(
          producto,
          {
            tipoComida: tipo,
            menuId: menu,
            extrasIds: extras,
            personas: Number(personas),
            notas,
          },
          initial?.id,
        ),
      );
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <Modal title={producto.nombre} onClose={onClose}>
      <form onSubmit={enviar}>
        <p>{producto.incluye.join(" · ")}</p>
        <label>
          Jornada
          <select value={tipo} onChange={(e) => cambiar(e.target.value)}>
            {producto.ofertas.map((o) => (
              <option key={o.tipoComida} value={o.tipoComida}>
                {nombreComida(o.tipoComida)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Menú
          <select value={menu} onChange={(e) => setMenu(e.target.value)}>
            {oferta.menus.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre} ·{" "}
                {formatoMoneda(oferta.precioCentavos + m.extraCentavos)}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Complementos</legend>
          {oferta.extras.map((x) => (
            <label className="store-check" key={x.id}>
              <input
                type="checkbox"
                checked={extras.includes(x.id)}
                onChange={(e) =>
                  setExtras(
                    e.target.checked
                      ? [...extras, x.id]
                      : extras.filter((id) => id !== x.id),
                  )
                }
              />
              {x.nombre} · {formatoMoneda(x.precioCentavos)}
            </label>
          ))}
        </fieldset>
        <Field
          label="Número de personas"
          type="number"
          min={oferta.minPersonas}
          max={oferta.maxPersonas}
          value={personas}
          onChange={(e) => setPersonas(e.target.value)}
          required
        />
        <label>
          Indicaciones opcionales
          <textarea
            maxLength={180}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
          />
        </label>
        <strong>Total {formatoMoneda(precio * Number(personas))}</strong>
        <p role="alert">{error}</p>
        <button className="boton boton-morado">
          {initial ? "Guardar cambios" : "Añadir a mis órdenes"}
        </button>
      </form>
    </Modal>
  );
}
export function Checkout({
  usuario,
  productos,
  lineas,
  onClose,
  editar,
  quitar,
  vaciar,
  acceso,
  actualizar,
}) {
  const [entrega, setEntrega] = useState(leerPreferenciaEntrega() || "retiro"),
    [orden, setOrden] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [pago, setPago] = useState(null),
    [metodo, setMetodo] = useState("TRANSFERENCIA");
  const total = calcularTotales(lineas, productos, entrega).totalCentavos;
  const fechaMin = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
  }).format(new Date(Date.now() + 15 * 86400000));
  async function enviar(e) {
    e.preventDefault();
    if (!usuario) {
      acceso();
      return;
    }
    if (busy) return;
    const contacto = Object.fromEntries(new FormData(e.currentTarget));
    const errores = validarCliente(contacto, fechaMin);
    if (Object.keys(errores).length) {
      setError(Object.values(errores)[0]);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await registrarSolicitud("pedidos", {
        contacto,
        lineas,
        totalEsperado: total,
      });
      setOrden(r);
      vaciar();
    } catch (err) {
      setError(err.message);
      if (err.estado === 409) actualizar();
    } finally {
      setBusy(false);
    }
  }
  async function pagar(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const resultado = await simularPago(orden.id, metodo);
      setPago(resultado);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={orden ? "Pedido #" + orden.id : "Mis órdenes"}
      onClose={onClose}
      wide
    >
      {orden ? (
        <>
          <h3>
            {pago
              ? descripcionPago(pago)
              : "Pedido registrado · Pendiente de pago"}
          </h3>
          <p>{orden.motivo}</p>
          <p>Total {formatoMoneda(orden.totalCentavos)}</p>
          {orden.resumen && (
            <details>
              <summary>Ver detalle del pedido</summary>
              <pre className="store-summary">{orden.resumen}</pre>
            </details>
          )}
          {!pago && (
            <form onSubmit={pagar}>
              <label>
                Método de pago simulado
                <select
                  name="metodo"
                  value={metodo}
                  onChange={(e) => setMetodo(e.target.value)}
                >
                  {METODOS_PAGO.map((m) => (
                    <option value={m.id} key={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {metodo === "EFECTIVO"
                  ? "Al elegir efectivo, el pago queda pendiente."
                  : metodo === "TARJETA"
                    ? "Tarjeta de demostración terminada en 4242."
                    : "Confirma la transferencia de prueba por " +
                      formatoMoneda(orden.totalCentavos) +
                      "."}
              </p>
              <button disabled={busy}>
                {metodo === "EFECTIVO"
                  ? "Elegir efectivo"
                  : "Registrar pago simulado"}
              </button>
            </form>
          )}
          <a href="pedidos.html">
            {pago
              ? pago.metodoPago === "EFECTIVO"
                ? "Ver estado en Mis pedidos"
                : "Ver pedido y factura"
              : "Pagar después en Mis pedidos"}
          </a>
        </>
      ) : lineas.length ? (
        <>
          <ul className="store-lines">
            {lineas.map((l) => {
              const x = calcularLinea(l, productos);
              return (
                <li key={l.id}>
                  <strong>
                    {x.producto.nombre} · {x.menu.nombre}
                  </strong>
                  <span>
                    {l.personas} personas · {formatoMoneda(x.subtotalCentavos)}
                  </span>
                  <button onClick={() => editar(l)}>Modificar</button>
                  <button onClick={() => quitar(l)}>Quitar</button>
                </li>
              );
            })}
          </ul>
          {usuario ? (
            <form onSubmit={enviar}>
              <Field
                label="Nombre de la orden"
                name="motivo"
                maxLength={120}
                required
              />
              <Field
                label="Nombre y apellido"
                name="nombre"
                defaultValue={usuario.nombre}
                required
              />
              <Field
                label="Correo"
                type="email"
                name="correo"
                defaultValue={usuario.correo}
                required
              />
              <Field
                label="Teléfono"
                name="telefono"
                type="tel"
                defaultValue={usuario.telefono}
                required
              />
              <Field
                label="Fecha del servicio"
                name="fecha"
                type="date"
                min={fechaMin}
                required
              />
              <Field
                label="Hora del servicio"
                name="hora"
                type="time"
                required
              />
              <label>
                Entrega
                <select
                  name="entrega"
                  value={entrega}
                  onChange={(e) => {
                    setEntrega(e.target.value);
                    guardarPreferenciaEntrega(e.target.value);
                  }}
                >
                  <option value="retiro">Retiro coordinado</option>
                  <option value="domicilio">Entrega en Quito · $8,00</option>
                </select>
              </label>
              {entrega === "domicilio" && (
                <Field
                  label="Dirección de entrega"
                  name="direccion"
                  minLength={8}
                  maxLength={180}
                  required
                />
              )}
              <label>
                Indicaciones
                <textarea name="notas" maxLength={300} />
              </label>
              <p>
                Paga al menos 15 días antes del evento para mantener tu reserva.
              </p>
              <button className="boton boton-morado" disabled={busy}>
                Confirmar pedido · {formatoMoneda(total)}
              </button>
            </form>
          ) : (
            <button onClick={acceso}>Iniciar sesión para continuar</button>
          )}
        </>
      ) : (
        <p>Tu orden está vacía. Elige un paquete para empezar.</p>
      )}
      <p role="alert">{error}</p>
    </Modal>
  );
}
