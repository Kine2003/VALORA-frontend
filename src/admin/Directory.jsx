import {dineroUSD,cantidadMedida,centavosDesdeUSD} from "../../js/modelos/formato.js";
import { useState } from "react";
import {
  eliminarRegistro,
  guardarRegistro,
  valoresFormulario,
} from "../../js/modelos/registros.js";
import {
  Action,
  Field,
  Form,
  FetchState,
  label,
  Modal,
  Pager,
  Table,
  useData,
  write,
} from "./ui.jsx";

const financial = new Set(["costo_unitario","precio_unitario_base","precio_referencia_base","importe_compra"]);
const yesNo = new Set([
  "activo",
  "bloqueado",
  "correo_verificado",
  "mostrar_inicio",
  "requiere_vencimiento",
  "verificado",
]);
const singularNames = {
  cliente: "cliente",
  compra: "compra",
  composicion_opcion: "ingrediente de receta",
  contrato: "contrato",
  detalle_compra: "detalle de compra",
  detalle_solicitud: "detalle de pedido",
  extra_solicitud: "adicional de pedido",
  factura: "factura",
  insumo: "ingrediente",
  opcion_paquete: "plato",
  paquete: "paquete",
  recepcion_compra: "recepción de compra",
  proveedor: "proveedor",
  proveedor_insumo: "ingrediente de proveedor",
  rol: "rol",
  servicio: "tipo de servicio",
  solicitud: "pedido",
  tipo_comida: "jornada de comida",
  usuario: "cuenta",
  usuario_rol: "permiso de cuenta",
};
function entityName(name) {
  return singularNames[name] || label(name).toLocaleLowerCase("es");
}
function cell(c,row) {
 const v=row[c.nombre];
 if(v==null)return "—";
 if(yesNo.has(c.nombre))return Number(v)?"Sí":"No";
 if(c.nombre==="estado"||c.nombre.startsWith("estado_"))return label(v);
 if(c.tipo==="date"){
  const [year,month,day]=String(v).slice(0,10).split("-");
  return year&&month&&day?`${day}/${month}/${year}`:String(v);
 }
 if(c.tipo.includes("timestamp")){
  const date=new Date(v);
  return Number.isNaN(date.getTime())?String(v):new Intl.DateTimeFormat("es-EC",{
   dateStyle:"medium",timeStyle:"short",timeZone:"America/Guayaquil",
  }).format(date);
 }
 if(c.nombre.endsWith("_centavos"))return dineroUSD(Number(v)/100);
 if(financial.has(c.nombre))return dineroUSD(v);
 if(/numeric|decimal|real|double/.test(c.tipo))return cantidadMedida(v,row.unidad_base||row.unidad||"");
 return String(v);
}
function RecordForm({ table, row, close, done }) {
  const entity = entityName(table.nombre);
  const fields = table.campos.filter(
    (c) =>
      c.editable !== false &&
      !(row ? table.claves.includes(c.nombre) : c.identidad),
  );
  return (
    <Modal
      title={(row ? "Editar " : "Añadir ") + entity}
      onClose={close}
    >
      <Form
        submit={row ? "Guardar cambios" : "Añadir " + entity}
        onSave={async (vals) => {
          const data = valoresFormulario(
            fields.map((c) => ({ c, input: { value: c.nombre.endsWith("_centavos") && vals[c.nombre]!=="" ? String(centavosDesdeUSD(vals[c.nombre])) : vals[c.nombre] } })),
            !row,
          );
          await guardarRegistro(table, row, data);
          done();
          close();
        }}
      >
        {fields.map((c) => {
          const type = c.tipo.includes("timestamp")
            ? "datetime-local"
            : c.tipo === "date"
              ? "date"
              : /int|numeric|decimal/.test(c.tipo)
                ? "number"
                : "text";
          let v = row?.[c.nombre] ?? "";
          if(c.nombre.endsWith("_centavos") && v!=="") v=(Number(v)/100).toFixed(2);
          if (type.includes("date"))
            v = String(v).slice(0, type === "date" ? 10 : 16);
          return (
            <Field
              key={c.nombre}
              name={c.nombre}
              title={c.nombre.endsWith("_centavos")?label(c.nombre.replace("_centavos",""))+" (USD)":label(c.nombre)}
              value={v}
              type={type}
              required={c.requerido}
              maxLength={c.longitud ?? undefined}
              step={c.nombre.endsWith("_centavos")?"0.01":type === "number" ? "any" : undefined}
              options={
                c.referencia || c.opciones?.length ? c.opciones : undefined
              }
            />
          );
        })}
      </Form>
    </Modal>
  );
}
export function Records({ table, revision, refresh }) {
  const [page, setPage] = useState(1),
    [query, search] = useState(""),
    [edit, setEdit] = useState(undefined);
  const state = useData(
    "admin/tablas/" +
      table.nombre +
      "?" +
      new URLSearchParams({ pagina: page, buscar: query }),
    revision,
  );
  return (
    <>
      <div className="va-tools">
        <input
          type="search"
          aria-label="Buscar registros"
          placeholder="Buscar en esta lista"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            setPage(1);
          }}
        />
        {table.crear && (
          <button className="primary" onClick={() => setEdit(null)}>
            Añadir {entityName(table.nombre)}
          </button>
        )}
      </div>
      <FetchState state={state}>
        {({ filas, total, tamano }) => (
          <>
            <Table
              heads={[...table.campos.map((c) => c.nombre.endsWith("_centavos")? label(c.nombre.replace("_centavos",""))+" (USD)":label(c.nombre)), "Acciones"]}
              rows={filas.map((row) => [
                ...table.campos.map((c) => cell(c,row)),
                <div className="va-actions">
                  {table.editar &&
                    (table.nombre !== "factura" ||
                      row.estado === "BORRADOR") && (
                      <button onClick={() => setEdit(row)}>Editar</button>
                    )}
                  {table.eliminar && (
                    <Action
                      confirm={
                        "¿Deseas dar de baja " +
                        (row.nombre || row.razon_social || "este elemento") +
                        "?"
                      }
                      onClick={async () => {
                        await eliminarRegistro(table, row);
                        if (filas.length === 1 && page > 1) setPage(page - 1);
                        refresh();
                      }}
                    >
                      Dar de baja
                    </Action>
                  )}
                  {table.nombre === "sesion_usuario" && !row.revocada_en && (
                    <Action
                      confirm="¿Cerrar esta sesión?"
                      onClick={async () => {
                        await write(
                          "admin/sesiones/" + row[table.claves[0]] + "/revocar",
                        );
                        refresh();
                      }}
                    >
                      Revocar
                    </Action>
                  )}
                  {table.nombre === "factura" &&
                    ["BORRADOR", "EMITIDA"].includes(row.estado) && (
                      <Action
                        confirm="¿Confirmas el cambio de estado de esta factura?"
                        onClick={async () => {
                          await write(
                            "admin/facturas/" +
                              row[table.claves[0]] +
                              "/" +
                              (row.estado === "BORRADOR" ? "emitir" : "anular"),
                          );
                          refresh();
                        }}
                      >
                        {row.estado === "BORRADOR" ? "Emitir" : "Anular"}
                      </Action>
                    )}
                </div>,
              ])}
            />
            <Pager page={page} setPage={setPage} total={total} size={tamano} />
          </>
        )}
      </FetchState>
      {edit !== undefined && (
        <RecordForm
          table={table}
          row={edit}
          done={refresh}
          close={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
export default function Directory({ meta, revision, refresh }) {
  const [resource, set] = useState("");
  const tables = meta.secciones.flatMap((s) => s.tablas),
    table = tables.find((t) => t.nombre === resource) || tables[0];
  const [creating, create] = useState(false);
  if (!table) return <p>No hay listas asignadas a tu cargo.</p>;
  return (
    <>
      <div className="va-tools">
        <label>
          ¿Qué quieres administrar?
          <select value={table.nombre} onChange={(e) => set(e.target.value)}>
            {meta.secciones.map((s) => (
              <optgroup key={s.id} label={s.nombre}>
                {s.tablas.map((t) => (
                  <option key={t.nombre} value={t.nombre}>
                    {label(t.nombre)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {meta.rolesDisponibles?.length > 0 && (
          <button className="primary" onClick={() => create(true)}>
            Crear cuenta de acceso
          </button>
        )}
      </div>
      <Records
        key={table.nombre}
        table={table}
        revision={revision}
        refresh={refresh}
      />
      {creating && (
        <Modal title="Crear cuenta de acceso" onClose={() => create(false)}>
          <Form
            submit="Crear cuenta"
            onSave={async ({ rol, ...v }) => {
              await write("admin/usuarios", { ...v, roles: [rol] });
              create(false);
              refresh();
            }}
          >
            <Field name="nombre" title="Nombre completo" required />
            <Field name="correo" title="Correo o usuario" required />
            <Field
              name="password"
              title="Contraseña inicial"
              type="password"
              minLength={8}
              maxLength={128}
              required
            />
            <Field
              name="rol"
              title="Cargo o permiso"
              required
              options={meta.rolesDisponibles.map((r) => ({
                id: r.codigo,
                nombre: r.nombre,
              }))}
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
