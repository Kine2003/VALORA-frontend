import { Suspense, lazy, useState } from "react";
import {
  Action,
  api,
  FetchState,
  Field,
  Form,
  label,
  Modal,
  money,
  Pager,
  Table,
  useData,
  write,
} from "./ui.jsx";
const Invoice = lazy(() => import("../customer/InvoiceDialog.jsx"));
const Editor = lazy(() => import("../customer/OrderEditor.jsx"));
const statuses = [
  "NUEVA",
  "EN_REVISION",
  "COTIZADA",
  "CONFIRMADA",
  "EN_PROCESO",
  "ENTREGADA",
  "RECHAZADA",
  "CANCELADA",
];
export function Facts({ values }) {
  return (
    <dl className="va-facts">
      {Object.entries(values)
        .filter(([, v]) => v != null && v !== "")
        .map(([k, v]) => (
          <div key={k}>
            <dt>{label(k)}</dt>
            <dd>
              {typeof v === "object" ? (
                Array.isArray(v) ? (
                  v.map((item, i) => (
                    <div key={i}>
                      {typeof item === "object" ? (
                        <Facts values={item} />
                      ) : (
                        String(item)
                      )}
                    </div>
                  ))
                ) : (
                  <Facts values={v} />
                )
              ) : (
                String(v)
              )}
            </dd>
          </div>
        ))}
    </dl>
  );
}
function Order({ order: s, admin, canEdit, base, close, refresh }) {
  const [edit, setEdit] = useState(false);
  const update = async (...args) => {
    await write(...args);
    close();
    refresh();
  };
  if (edit && s.tipo === "PEDIDO")
    return (
      <Suspense fallback={<p>Cargando editor…</p>}>
        <Editor
          pedido={s}
          admin
          onClose={close}
          onSave={(body) => update("admin/ordenes/" + s.id, body, "PATCH")}
        />
      </Suspense>
    );
  return (
    <Modal title={s.motivo || "Solicitud #" + s.id} onClose={close}>
      <Facts
        values={{
          cliente: s.cliente,
          correo: s.correo,
          telefono: s.telefono,
          empresa: s.empresa,
          fecha: s.fechaEvento,
          estado: label(s.estado),
          pago: s.estadoPago && label(s.estadoPago),
          total: money(s.totalCentavos),
          mensaje: s.mensaje,
          direccion: s.direccion,
        }}
      />
      {!!s.lineas?.length && (
        <Table
          heads={["Detalle", "Personas", "Total"]}
          rows={s.lineas.map((l) => [
            l.menu || l.paquete,
            l.personas,
            money(l.totalCentavos),
          ])}
        />
      )}
      {s.cambioPendiente && (
        <details>
          <summary>Revisar modificación solicitada</summary>
          <Facts values={s.cambioPendiente} />
          {admin &&
            ["aprobar", "rechazar"].map((t) => (
              <Action
                key={t}
                confirm={"¿Quieres " + t + " esta modificación?"}
                onClick={() =>
                  update(
                    "admin/ordenes/" +
                      s.id +
                      "/cambios/" +
                      s.cambioPendiente.id +
                      "/" +
                      t,
                  )
                }
              >
                {label(t)}
              </Action>
            ))}
        </details>
      )}
      {canEdit &&
        !["ENTREGADA", "CANCELADA", "RECHAZADA"].includes(s.estado) && (
          <Form
            submit="Actualizar estado"
            onSave={(v) => update(base + "/" + s.id, v, "PATCH")}
          >
            <Field
              name="estado"
              value={s.estado}
              options={statuses.map((id) => ({ id, nombre: label(id) }))}
              required
            />
          </Form>
        )}
      {admin &&
        !s.cambioPendiente &&
        (s.editable || s.tipo === "COTIZACION") &&
        !edit && (
          <button onClick={() => setEdit(true)}>
            Editar {s.tipo === "PEDIDO" ? "pedido" : "cotización"}
          </button>
        )}
      {edit && s.tipo === "COTIZACION" && (
        <Form
          onSave={(v) =>
            update(
              "admin/cotizaciones/" + s.id,
              { ...v, version: s.version },
              "PATCH",
            )
          }
        >
          {Object.entries({
            nombre: s.cliente,
            empresa: s.empresa,
            correo: s.correo,
            telefono: s.telefono,
            servicio: s.servicio,
            tipoComida: s.tipoComida,
            personas: s.personas,
            fecha: s.fechaEvento?.slice(0, 10),
            mensaje: s.mensaje,
          }).map(([k, v]) => (
            <Field
              key={k}
              name={k}
              value={v}
              type={
                k === "fecha" ? "date" : k === "personas" ? "number" : "text"
              }
            />
          ))}
        </Form>
      )}
    </Modal>
  );
}
export function Orders({
  rows,
  refresh,
  admin,
  canEdit,
  base = "admin/solicitudes",
}) {
  const [s, select] = useState(null),
    [q, search] = useState(""),
    [status, setStatus] = useState("");
  return (
    <>
      <div className="va-tools">
        <input
          type="search"
          value={q}
          onChange={(e) => search(e.target.value)}
          aria-label="Buscar pedido"
          placeholder="Buscar cliente, evento o número"
        />
        <select
          aria-label="Filtrar estado"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {statuses.map((v) => (
            <option key={v} value={v}>
              {label(v)}
            </option>
          ))}
        </select>
      </div>
      <Table
        heads={["Evento", "Cliente", "Fecha", "Estado", "Pago", "Total", ""]}
        empty="No se encontraron pedidos con esos filtros."
        rows={rows
          .filter(
            (r) =>
              (!status || r.estado === status) &&
              [r.cliente, r.id, r.motivo]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase()),
          )
          .map((r) => [
            <strong>{r.motivo || label(r.tipo) + " #" + r.id}</strong>,
            r.cliente,
            r.fechaEvento?.slice(0, 10),
            <span className="va-status">{label(r.estado)}</span>,
            r.estadoPago && label(r.estadoPago),
            money(r.totalCentavos),
            <button onClick={() => select(r)}>Ver detalle</button>,
          ])}
      />
      {s && (
        <Order
          order={s}
          canEdit={canEdit}
          admin={admin}
          base={base}
          close={() => select(null)}
          refresh={refresh}
        />
      )}
    </>
  );
}
export function Notices({ data, refresh }) {
  const [target, setTarget] = useState(null),
    [type, setType] = useState("");
  const visible = data.avisos.filter((a) => !type || a.tipo === type);
  return (
    <>
      <div className="va-tools">
        <label>
          Mostrar
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Todos los avisos</option>
            {[...new Set(data.avisos.map((a) => a.tipo))].map((t) => (
              <option key={t} value={t}>
                {label(t)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {visible.map((a) => (
          <article
            className={"va-notice" + (a.leido ? "" : " va-notice-unread")}
            key={a.id}
          >
            <details>
              <summary>
                <small>
                  {label(a.tipo)} ·{" "}
                  {new Date(a.creadoEn).toLocaleDateString("es-EC")}
                </small>
                <strong>{a.motivo || a.mensaje}</strong>
                <span className="va-notice-status">
                  {a.leido ? "Leído" : "Sin leer"}
                </span>
              </summary>
              <p>{a.mensaje}</p>
              {a.resumen && <Facts values={a.resumen} />}
              <Action
                onClick={async () => {
                  if (a.pedidoId)
                    setTarget({
                      order: (await api("admin/solicitudes/" + a.pedidoId))
                        .solicitud,
                    });
                  else
                    setTarget(
                      await api(
                        "admin/avisos/" +
                          encodeURIComponent(a.id) +
                          "/registro",
                      ),
                    );
                }}
              >
                Ir al registro
              </Action>
            </details>
            {a.leido ? (
              <span aria-label="Visto">✓</span>
            ) : (
              <Action
                onClick={async () => {
                  await write("admin/avisos/leidos", { ids: [a.id] });
                  refresh();
                }}
              >
                Marcar como leído
              </Action>
            )}
          </article>
        ))}
      {!visible.length && (
        <p className="va-empty">No hay avisos que coincidan con el filtro.</p>
      )}
      {target?.order ? (
        <Order
          order={target.order}
          admin
          canEdit
          base="admin/solicitudes"
          close={() => setTarget(null)}
          refresh={refresh}
        />
      ) : (
        target && (
          <Modal title={target.titulo} onClose={() => setTarget(null)}>
            <Facts values={target.registro || target} />
          </Modal>
        )
      )}
    </>
  );
}
export function Bills({ revision, refresh, admin }) {
  const [page, set] = useState(1),
    [preview, show] = useState(null),
    [editing, edit] = useState(null);
  const state = useData("admin/facturas-pedido?pagina=" + page, revision);
  return (
    <FetchState state={state}>
      {(data) => (
        <>
          <Table
            heads={[
              "Factura",
              "Cliente",
              "Pedido",
              "Total",
              "Estado",
              "Acciones",
            ]}
            empty="Todavía no hay facturas para mostrar."
            rows={data.filas.map((f) => [
              f.numero,
              f.cliente,
              "#" + f.pedidoId,
              money(f.totalCentavos),
              label(f.estado),
              <div className="va-actions">
                {["texto", "imagen"].map((v) => (
                  <button key={v} onClick={() => show({ f, v })}>
                    Ver {v}
                  </button>
                ))}
                {admin && f.estado !== "ANULADA" && (
                  <button onClick={() => edit(f)}>Corregir</button>
                )}
              </div>,
            ])}
          />
          <Pager
            page={page}
            setPage={set}
            total={data.total}
            size={data.tamano}
          />
          {preview && (
            <Suspense fallback={<p>Cargando factura…</p>}>
              <Invoice
                facturas={[preview.f]}
                inicial={preview.v}
                onClose={() => show(null)}
              />
            </Suspense>
          )}
          {editing && (
            <Modal
              title={"Corregir " + editing.numero}
              onClose={() => edit(null)}
            >
              <Form
                onSave={async (v) => {
                  const changes = Object.fromEntries(
                    Object.entries(v).filter(
                      ([k, x]) => k === "motivo" || x !== (editing[k] ?? ""),
                    ),
                  );
                  await write(
                    "admin/facturas-pedido/" + editing.id,
                    changes,
                    "PATCH",
                  );
                  edit(null);
                  refresh();
                }}
              >
                {[
                  "cliente",
                  "identificacion",
                  "correo",
                  "direccion",
                  "observaciones",
                  "motivo",
                ].map((k) => (
                  <Field
                    name={k}
                    key={k}
                    value={editing[k]}
                    required={["cliente", "motivo"].includes(k)}
                  />
                ))}
              </Form>
              <details>
                <summary>Anular factura</summary>
                <Form
                  submit="Confirmar anulación"
                  onSave={async (v) => {
                    await write(
                      "admin/facturas-pedido/" + editing.id + "/anular",
                      v,
                    );
                    edit(null);
                    refresh();
                  }}
                >
                  <Field name="motivo" title="Motivo de anulación" required />
                </Form>
              </details>
            </Modal>
          )}
        </>
      )}
    </FetchState>
  );
}
