import { useEffect, useRef, useState } from "react";
import { solicitarApi } from "../../js/modelos/api.js";

export const api = solicitarApi;
export const write = (path, body = {}, method = "POST") =>
  api(path, { metodo: method, cuerpo: body });
export const money = (c) =>
  c == null
    ? "Por definir"
    : new Intl.NumberFormat("es-EC", {
        style: "currency",
        currency: "USD",
      }).format(Number(c || 0) / 100);
const names = {
  id: "Número",
  id_proveedor: "Proveedor",
  id_insumo: "Ingrediente",
  id_usuario: "Cuenta",
  id_rol: "Rol",
  id_cliente: "Cliente",
  id_servicio: "Servicio",
  id_paquete: "Paquete",
  id_solicitud: "Pedido",
  id_compra: "Compra",
  id_factura: "Factura",
  id_tipo_comida: "Jornada",
  razon_social: "Nombre del proveedor",
  identificacion: "RUC o identificación",
  codigo: "Código",
  codigo_lote: "Código del lote",
  fecha_vencimiento: "Vence el",
  fecha_creacion: "Fecha de registro",
  creado_en: "Creado el",
  actualizado_en: "Actualizado el",
  ultimo_acceso: "Último acceso",
  revocada_en: "Cerrada el",
  correo_verificado: "Correo verificado",
  costo_unitario: "Costo por unidad",
  precio_unitario_base: "Precio de compra por unidad",
  precio_base: "Precio base",
  insumo: "Ingredientes",
  proveedor: "Proveedores",
  proveedor_insumo: "Ingredientes por proveedor",
  lote_insumo: "Lotes",
  kardex: "Movimientos de inventario",
  servicio: "Tipos de servicio",
  servicio_incluye: "Servicios incluidos",
  paquete: "Paquetes de menú",
  paquete_incluye: "Elementos del paquete",
  tipo_comida: "Jornadas de comida",
  paquete_tipo_comida: "Jornadas por paquete",
  contrato: "Contratos",
  solicitud: "Pedidos",
  servicio_contratado: "Servicios de cada pedido",
  servicio_dia: "Jornadas de servicio",
  extra_solicitud: "Adicionales de pedido",
  compra: "Compras",
  recepcion_compra: "Recepciones de compra",
  detalle_factura: "Detalle de factura",
  opcion_paquete: "Platos del menú",
  composicion_opcion: "Ingredientes por plato",
  usuario: "Cuentas",
  usuario_rol: "Permisos de cuentas",
  rol: "Roles",
  cliente: "Clientes",
  verificado: "Verificado",
  detalle_compra: "Detalle de compra",
  detalle_solicitud: "Detalle del pedido",
  precio_adicional: "Precio adicional",
  estado_pago: "Pago",
  precio_referencia_base: "Precio por unidad",
  requiere_vencimiento: "Requiere vencimiento",
  stock_minimo: "Existencia mínima",
  bloqueado: "Bloqueado",
  activo: "Disponible",
  mostrar_inicio: "Mostrar en la página principal",
  sesion_usuario: "Sesiones",
  factura: "Facturas manuales",
};
export function label(s) {
  const t =
    names[s] ||
    String(s)
      .replace(/_/g, " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}
export function useData(path, revision = 0) {
  const [state, set] = useState({});
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();

    api(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) set({ data, path, revision });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          set({ error: e.message, path, revision });
      });
    return () => controller.abort();
  }, [path, revision]);
  return state.path === path ? state : {};
}
export function FetchState({ state, children }) {
  if (state.error) return <p role="alert">{state.error}</p>;
  if (!state.data) return <p role="status">Cargando…</p>;
  return children(state.data);
}
export function Form({ onSave, children, submit = "Guardar cambios", after }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="va-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const values = Object.fromEntries(new FormData(e.currentTarget));
        setBusy(true);
        setError("");
        try {
          await onSave(values);
          after?.();
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? "Guardando…" : submit}
      </button>
    </form>
  );
}
export function Field({
  name,
  title = label(name),
  value = "",
  options,
  type = "text",
  required = false,
  ...rest
}) {
  return (
    <label>
      {title}
      {options ? (
        <select
          name={name}
          defaultValue={value ?? ""}
          required={required}
          {...rest}
        >
          <option value="">Seleccionar</option>
          {options.map((o) => {
            const id = o.id ?? o.valor ?? o;
            return (
              <option key={id} value={id}>
                {o.nombre ?? o.etiqueta ?? o}
              </option>
            );
          })}
        </select>
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value ?? ""}
          required={required}
          {...rest}
        />
      )}
    </label>
  );
}
export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="va-dialog"
      aria-label={title}
      ref={ref}
      onCancel={onClose}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar">
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Action({ children, onClick, confirm: question }) {
  const [busy, set] = useState(false),
    [err, setErr] = useState("");
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (busy || (question && !window.confirm(question))) return;
          set(true);
          setErr("");
          try {
            await onClick();
          } catch (e) {
            setErr(e.message);
          } finally {
            set(false);
          }
        }}
      >
        {children}
      </button>
      {err && <span role="alert">{err}</span>}
    </>
  );
}
export function Table({
  heads,
  rows,
  empty = "No hay elementos para mostrar. Cuando se registren, aparecerán aquí.",
}) {
  return rows.length ? (
    <div className={"va-scroll" + (heads.length >= 6 ? " va-scroll-wide" : "")}>
      <table>
        <thead>
          <tr>
            {heads.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c ?? "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="va-empty">{empty}</p>
  );
}
export function Pager({ page, setPage, total, size }) {
  return (
    <div className="va-pages">
      <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
        Anterior
      </button>
      <span>
        Página {page} de {Math.max(1, Math.ceil(total / size))}
      </span>
      <button disabled={page * size >= total} onClick={() => setPage(page + 1)}>
        Siguiente
      </button>
    </div>
  );
}
