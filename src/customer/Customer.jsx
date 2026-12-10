import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { solicitarApi } from "../../js/modelos/api.js";
import { formatoMoneda } from "../../js/modelos/carrito.js";
import {
  avisoPlazo,
  guardarEdicion,
  presentarFecha,
} from "../../js/modelos/pedidos.js";
import {
  admiteSimulacion,
  descripcionPago,
  METODOS_PAGO,
  simularPago,
} from "../../js/modelos/pagos.js";
import Bell from "./Bell.jsx";

const OrderEditor = lazy(() => import("./OrderEditor.jsx"));
const InvoiceDialog = lazy(() => import("./InvoiceDialog.jsx"));
const estados = {
  NUEVA: "Recibida",
  EN_REVISION: "En revisión",
  COTIZADA: "Cotizada",
  CONFIRMADA: "Confirmada",
  EN_PROCESO: "En preparación",
  ENTREGADA: "Entregada",
  RECHAZADA: "Rechazada",
  CANCELADA: "Cancelada",
};
const pasos = Object.keys(estados).slice(0, 6);
const terminales = ["ENTREGADA", "RECHAZADA", "CANCELADA"];

function Campo({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Pedido({ p, onEdit, onInvoice, onPaid }) {
  const esPedido = p.tipo === "PEDIDO";
  const [metodo, cambiarMetodo] = useState(p.metodoPago || "TRANSFERENCIA"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function pagar() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await simularPago(p.id, metodo);
      await onPaid(
        metodo === "EFECTIVO"
          ? "Pago en efectivo pendiente."
          : "Pago simulado registrado.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const personas =
    p.personas || p.lineas?.reduce((s, l) => s + Number(l.personas || 0), 0);
  return (
    <article className="orden-ficha" id={"pedido-" + p.id} tabIndex={-1}>
      <header className="orden-cabeza">
        <div>
          <small className="orden-folio">
            {esPedido ? "Pedido" : "Cotización"} #{p.id}
          </small>
          <h3>
            {p.motivo || p.lineas?.[0]?.paquete || "Servicio de catering"}
          </h3>
        </div>
        <div className="orden-importe">
          <small>{esPedido ? "Total del pedido" : "Total de referencia"}</small>
          <strong>
            {esPedido || p.totalCentavos
              ? formatoMoneda(Number(p.totalCentavos || 0))
              : "Por cotizar"}
          </strong>
        </div>
      </header>
      <dl className="orden-datos">
        <Campo label="Fecha del servicio">
          {p.fechaEvento ? presentarFecha(p.fechaEvento) : "Por confirmar"}{" "}
          {p.horaEvento?.slice(0, 5)}
        </Campo>
        {personas > 0 && <Campo label="Personas">{personas}</Campo>}
        {p.entrega && (
          <Campo label="Entrega">
            {p.entrega === "DOMICILIO" ? "A domicilio" : "Retiro coordinado"}
          </Campo>
        )}
        {esPedido && <Campo label="Pago">{descripcionPago(p)}</Campo>}
      </dl>
      <section className="orden-tracking">
        <div className="orden-tracking-cabecera">
          <h4>Seguimiento</h4>
          <span className={"pastilla-estado estado-" + p.estado.toLowerCase()}>
            {estados[p.estado] || p.estado}
          </span>
        </div>
        {pasos.includes(p.estado) && (
          <ol className="orden-pasos" aria-label="Etapas del servicio">
            {pasos.map((x, i) => (
              <li
                key={x}
                className={i <= pasos.indexOf(p.estado) ? "alcanzado" : ""}
                aria-current={x === p.estado ? "step" : undefined}
              >
                {estados[x]}
              </li>
            ))}
          </ol>
        )}
      </section>
      <details className="orden-detalle">
        <summary>Menú y datos del servicio</summary>
        {p.lineas?.map((l, i) => (
          <div key={l.id || i} className="pedido-linea">
            <div>
              <strong>{l.paquete || l.nombre}</strong>
              <p>{l.menu}</p>
              {!!l.extras?.length && (
                <p>Complementos · {l.extras.map((x) => x.nombre).join(", ")}</p>
              )}
              {l.notas && <p>{l.notas}</p>}
            </div>
            <small>{l.personas} pers.</small>
          </div>
        ))}
        <dl className="orden-contacto">
          <Campo label="Contacto">
            {[p.cliente, p.empresa, p.correo, p.telefono]
              .filter(Boolean)
              .join(" · ")}
          </Campo>
          {p.direccion && <Campo label="Dirección">{p.direccion}</Campo>}
          {p.mensaje && <Campo label="Indicaciones">{p.mensaje}</Campo>}
        </dl>
      </details>
      {p.cambioPendiente && (
        <details className="orden-detalle orden-propuesta">
          <summary>Cambio pendiente de aprobación</summary>
          <p>
            Tu pedido conserva los datos actuales hasta que el equipo apruebe el
            cambio.
          </p>
          <pre>{p.cambioPendiente.resumen}</pre>
        </details>
      )}
      {admiteSimulacion(p) && !p.cambioPendiente && (
        <details className="orden-detalle orden-cobro">
          <summary>Opciones de pago</summary>
          {p.limitePago && p.fechaEvento && (
            <p className="pedido-plazo">
              {avisoPlazo(p.fechaEvento)} Si vence el plazo sin pago, el pedido
              se cancela.
            </p>
          )}
          <div className="orden-pago-acciones">
            <label>
              Método de prueba
              <select
                value={metodo}
                onChange={(e) => cambiarMetodo(e.target.value)}
              >
                {METODOS_PAGO.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="boton boton-morado"
              disabled={busy}
              onClick={pagar}
            >
              {busy ? "Registrando…" : "Simular pago"}
            </button>
          </div>
          <small>Este pago de prueba no mueve dinero.</small>
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      {esPedido && (
        <div className="orden-acciones">
          <button className="cuenta-control" onClick={onInvoice}>
            Ver facturas
          </button>
          {p.editable && !p.cambioPendiente && (
            <button className="cuenta-control" onClick={onEdit}>
              Solicitar cambios
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default function Customer({ usuario }) {
  const [rows, setRows] = useState(null),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [tipo, setTipo] = useState(""),
    [estado, setEstado] = useState("");
  const [edit, setEdit] = useState(null),
    [invoice, setInvoice] = useState(null),
    [target, setTarget] = useState(null);
  const reload = useCallback(async (mensaje = "", signal) => {
    try {
      const { solicitudes } = await solicitarApi("cuenta/solicitudes", {
        signal,
      });
      if (!signal?.aborted) {
        setRows(solicitudes);
        setError("");
        setStatus(mensaje);
      }
    } catch (e) {
      if (!signal?.aborted) setError(e.message);
    }
  }, []);
  useEffect(() => {
    const ac = new AbortController();
    if (usuario) void reload("", ac.signal);
    return () => ac.abort();
  }, [usuario, reload]);
  useEffect(() => {
    function locate(e) {
      const id = e.detail || /^#pedido-(\d+)$/.exec(location.hash)?.[1];
      if (id) {
        setTipo("");
        setEstado("");
        setTarget(String(id));
      }
    }
    locate({});
    window.addEventListener("hashchange", locate);
    window.addEventListener("valora:ver-pedido", locate);
    return () => {
      window.removeEventListener("hashchange", locate);
      window.removeEventListener("valora:ver-pedido", locate);
    };
  }, []);
  useEffect(() => {
    if (rows && target) {
      const card = document.getElementById("pedido-" + target);
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "start" });
      setTarget(null);
    }
  }, [rows, target]);
  const filtered = (rows || []).filter(
    (p) => (!tipo || p.tipo === tipo) && (!estado || p.estado === estado),
  );
  return (
    <div className="cuenta-pagina">
      <a className="skip-link" href="#contenido">
        Saltar a mis pedidos
      </a>
      <header className="cabecera">
        <div className="contenedor pedidos-nav">
          <a className="marca" href="index.html" aria-label="Válora, inicio">
            <img
              className="logo-simbolo"
              src="assets/logo-valora.svg"
              alt=""
              width="48"
              height="48"
            />
            <span className="marca-wordmark">
              Válora<small>CATERING EMPRESARIAL</small>
            </span>
          </a>
          <nav className="cuenta-navegacion" aria-label="Navegación principal">
            <a href="index.html#paquetes">Catálogo</a>
          </nav>
          <a className="acceso-pedidos" aria-current="page" href="pedidos.html">
            Mis pedidos ↗
          </a>
          <Bell usuario={usuario} />
        </div>
      </header>
      <main id="contenido">
        <section className="cuenta-portada">
          <img
            src="assets/catering-hero-small.jpg"
            alt=""
            width="960"
            height="640"
          />
          <div className="contenedor">
            <p className="cuenta-ruta">
              <a href="index.html">Inicio</a> / Mi cuenta
            </p>
            <h1>
              Mis <em>pedidos</em>
            </h1>
            <p>Consulta tus eventos, revisa el menú y descarga tus facturas.</p>
          </div>
        </section>
        <div className="contenedor pedidos-pagina">
          {!usuario ? (
            <a href="index.html?acceso=1&destino=pedidos">
              Inicia sesión para consultar tus pedidos
            </a>
          ) : (
            <>
              <p role="status">
                {status || (!rows && !error ? "Cargando tus pedidos…" : "")}
              </p>
              {error && (
                <p role="alert">
                  {error}{" "}
                  <button className="cuenta-control" onClick={() => reload()}>
                    Reintentar
                  </button>
                </p>
              )}
              {rows && (
                <>
                  <div className="cuenta-cifras">
                    {[
                      ["Solicitudes", rows.length],
                      [
                        "En curso",
                        rows.filter((s) => !terminales.includes(s.estado))
                          .length,
                      ],
                      [
                        "Total de referencia",
                        formatoMoneda(
                          rows.reduce(
                            (sum, s) => sum + Number(s.totalCentavos || 0),
                            0,
                          ),
                        ),
                      ],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <small>{k}</small>
                        <strong>{v}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="orden-barra">
                    <h2>Historial</h2>
                    <div className="orden-filtros">
                      <label>
                        Tipo
                        <select
                          value={tipo}
                          onChange={(e) => setTipo(e.target.value)}
                        >
                          <option value="">Todos</option>
                          <option value="PEDIDO">Pedidos</option>
                          <option value="COTIZACION">Cotizaciones</option>
                        </select>
                      </label>
                      <label>
                        Estado
                        <select
                          value={estado}
                          onChange={(e) => setEstado(e.target.value)}
                        >
                          <option value="">Todos</option>
                          {Object.entries(estados).map(([k, v]) => (
                            <option value={k} key={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                  <div className="pedidos-tarjetas">
                    {filtered.map((p) => (
                      <Pedido
                        key={p.id}
                        p={p}
                        onPaid={reload}
                        onEdit={() => setEdit(p)}
                        onInvoice={() => setInvoice(p.id)}
                      />
                    ))}
                  </div>
                  {!filtered.length && (
                    <div className="cuenta-bienvenida">
                      <h3>
                        {rows.length
                          ? "Ninguna solicitud coincide"
                          : "Aún no tienes pedidos"}
                      </h3>
                      {rows.length ? (
                        <button
                          className="cuenta-control"
                          onClick={() => {
                            setTipo("");
                            setEstado("");
                          }}
                        >
                          Quitar filtros
                        </button>
                      ) : (
                        <a
                          href="index.html#paquetes"
                          className="boton boton-morado"
                        >
                          Explorar el catálogo
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </main>
      <Suspense fallback={<p role="status">Abriendo…</p>}>
        {edit && (
          <OrderEditor
            pedido={edit}
            onClose={() => setEdit(null)}
            onSave={async (datos) => {
              await guardarEdicion(edit.id, datos, false);
              await reload("Solicitud de cambio enviada.");
            }}
          />
        )}
        {invoice && (
          <InvoiceDialog pedidoId={invoice} onClose={() => setInvoice(null)} />
        )}
      </Suspense>
    </div>
  );
}
