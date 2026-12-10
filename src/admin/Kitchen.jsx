import { dineroUSD, centavosDesdeUSD, cantidadMedida } from "../../js/modelos/formato.js";
import { useState } from "react";
import { Action, Field, Form, Modal, Table, write } from "./ui.jsx";
const options = {
  G: ["G", "KG", "LB"],
  ML: ["ML", "L"],
  UNIDAD: ["UNIDAD", "DOCENA"],
};
const unitNames = {
  G: "Gramos",
  KG: "Kilogramos",
  LB: "Libras",
  ML: "Mililitros",
  L: "Litros",
  UNIDAD: "Unidades",
  DOCENA: "Docena",
  PACA: "Paquete",
};
function Items({ items, set, ingredients, purchase = false }) {
  const change = (i, newValues) =>
    set(items.map((v, j) => (i === j ? { ...v, ...newValues } : v)));
  return (
    <fieldset>
      <legend>
        {purchase ? "Ingredientes recibidos" : "Ingredientes por porción"}
      </legend>
      {items.map((v, i) => {
        const ingredient = ingredients.find(
          (a) => String(a.id) === String(v.idInsumo),
        );
        return (
          <div className="va-line" key={v.key}>
            <label>
              Ingrediente
              <select
                required
                value={v.idInsumo || ""}
                onChange={(e) =>
                  change(i, {
                    idInsumo: e.target.value,
                    unidad: ingredients.find(
                      (g) => String(g.id) === e.target.value,
                    )?.unidad,
                  })
                }
              >
                <option value="">Seleccionar</option>
                {ingredients.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Presentación
              <select
                value={v.unidad || ingredient?.unidad || ""}
                onChange={(e) => change(i, { unidad: e.target.value })}
              >
                {[
                  ...(options[ingredient?.unidad] || []),
                  ...(purchase ? ["PACA"] : []),
                ].map((o) => (
                  <option key={o} value={o}>
                    {unitNames[o] || o}
                  </option>
                ))}
              </select>
            </label>
            {v.unidad === "PACA" && (
              <label>
                Contenido por paquete ({unitNames[ingredient?.unidad] || ingredient?.unidad})
                <input
                  type="number"
                  step="any"
                  required
                  min=".000001"
                  value={v.contenido || ""}
                  onChange={(e) => change(i, { contenido: e.target.value })}
                />
              </label>
            )}
            <label>
              Cantidad
              <input
                required
                value={v.cantidad || ""}
                placeholder={purchase ? "Ej. 2" : "Ej. 1/4"}
                onChange={(e) => change(i, { cantidad: e.target.value })}
              />
            </label>
            {purchase && (
              <>
                <label>
                  Precio por esta presentación (USD)
                  <input
                    required
                    type="number"
                    min="0"
                    step=".0001"
                    value={v.precioUnitario ?? ""}
                    onChange={(e) =>
                      change(i, { precioUnitario: e.target.value })
                    }
                  />
                </label>
                <label>
                  Vencimiento
                  <input
                    type="date"
                    value={v.fechaVencimiento || ""}
                    onChange={(e) =>
                      change(i, { fechaVencimiento: e.target.value })
                    }
                  />
                </label>
              </>
            )}
            <button
              type="button"
              onClick={() => set(items.filter((_, j) => j !== i))}
            >
              Quitar
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => set([...items, { key: crypto.randomUUID() }])}
      >
        Añadir ingrediente
      </button>
    </fieldset>
  );
}
const clean = (items) =>
  items.map((item) =>
    Object.fromEntries(
      Object.entries(item).filter(
        ([key, v]) => key !== "key" && v !== "" && v != null,
      ),
    ),
  );
function KitchenForm({ mode, record, d, base, close, refresh }) {
  const [supplier, choose] = useState(record?.supplier || ""),
    [items, setItems] = useState(
      (record?.ingredientes || []).map((i) => ({
        ...i,
        key: crypto.randomUUID(),
      })),
    ),
    [ref] = useState(() => crypto.randomUUID()),
    [plan, setPlan] = useState(null);
  const providers = d.proveedores || [],
    ingredients = d.ingredientes,
    recipes = d.recetas.map((r) => ({
      id: r.idOpcion,
      nombre: [r.nombre, r.paquete, r.tipoComida].filter(Boolean).join(" · "),
    }));
  const [planRows, setPlanRows] = useState([{ key: crypto.randomUUID() }]);
  const formTitle = {
    "Crear proveedor": "Añadir proveedor",
    "Editar proveedor": "Editar proveedor",
    "Crear ingrediente": "Añadir ingrediente",
    "Editar ingrediente": "Editar ingrediente",
    "Editar precio del plato": "Cambiar precio del plato",
    "Ajustar existencias": "Corregir existencias",
    "Crear plato": "Añadir plato al menú",
    "Asignar ingrediente": "Añadir ingrediente al proveedor",
    "Registrar compra": "Registrar una compra",
    "Editar receta": "Editar ingredientes del plato",
    "Registrar producción": "Registrar producción",
    "Calcular capacidad": "Revisar ingredientes necesarios",
  }[mode] || mode;
  const submitLabel = {
    "Crear proveedor": "Añadir proveedor",
    "Editar proveedor": "Guardar cambios",
    "Crear ingrediente": "Añadir ingrediente",
    "Editar ingrediente": "Guardar cambios",
    "Editar precio del plato": "Guardar precio",
    "Ajustar existencias": "Guardar movimiento",
    "Crear plato": "Añadir plato",
    "Asignar ingrediente": "Asignar ingrediente",
    "Registrar compra": "Guardar compra",
    "Editar receta": "Guardar receta",
    "Registrar producción": "Registrar producción",
    "Calcular capacidad": "Revisar disponibilidad",
  }[mode] || mode;
  const save = async (v) => {
    if (mode === "Crear proveedor" || mode === "Editar proveedor")
      await write(
        "admin/tablas/proveedor" + (record ? "/" + record.id : ""),
        {
          valores: {
            identificacion: v.identificacion,
            razon_social: v.nombre,
            contacto: v.contacto || null,
            telefono: v.telefono || null,
            correo: v.correo || null,
            direccion: v.direccion || null,
          },
        },
        record ? "PATCH" : "POST",
      );
    if (mode === "Crear ingrediente") await write("admin/tablas/insumo", {valores:{nombre:v.nombre.trim(),unidad_base:v.unidad_base,stock_minimo:"0",requiere_vencimiento:0,activo:1}});
    if (mode === "Editar ingrediente")
      await write(
        "admin/tablas/insumo/" + record.id,
        {
          valores: {
            activo: Number(v.activo),
            ...(v.costo === "" ? {} : { costo_unitario: v.costo }),
          },
        },
        "PATCH",
      );
    if (mode === "Editar precio del plato")
      await write(
        "admin/tablas/opcion_paquete/" + encodeURIComponent(record.idOpcion),
        {
          valores: {
            nombre: v.nombre,
            modo_precio: v.modo,
            ...(v.modo === "RECETA"
              ? { factor_venta: v.factor }
              : { precio_manual_centavos: centavosDesdeUSD(v.precio) }),
          },
        },
        "PATCH",
      );
    if (mode === "Ajustar existencias")
      await write(base + "/ajustes-stock", { ...v, referencia: ref });
    if (mode === "Registrar compra") {
      if (!items.length) throw Error("Añade al menos un ingrediente.");
      await write(base + "/compras", {
        idProveedor: supplier,
        lineas: clean(items),
        referencia: ref,
      });
    }
    if (mode === "Editar receta")
      await write(base + "/recetas", {
        idOpcion: record.idOpcion,
        ingredientes: clean(items),
      });
    if (mode === "Crear plato")
      await write(base + "/platos", {
        ...v,
        precioAdicionalCentavos: centavosDesdeUSD(v.precio),
        ingredientes: clean(items),
      });
    if (mode === "Asignar ingrediente")
      await write(base + "/asignar-proveedor", {
        idProveedor: record.id,
        idInsumo: v.idInsumo,
      });
    if (mode === "Registrar producción")
      await write(base + "/produccion", {
        ...v,
        porciones: Number(v.porciones),
        referencia: ref,
      });
    if (mode === "Calcular capacidad") {
      setPlan(
        await write(base + "/planificar", {
          platos: planRows.map((r, i) => ({
            idOpcion: v["plato" + i],
            porciones: Number(v["porciones" + i]),
          })),
        }),
      );
      return;
    }
    close();
    refresh();
  };
  return (
    <Modal title={formTitle} onClose={close}>
      <Form onSave={save} submit={submitLabel}>
        {["Crear proveedor", "Editar proveedor"].includes(mode) && (
          <>
            {[
              "identificacion",
              "nombre",
              "contacto",
              "telefono",
              "correo",
              "direccion",
            ].map((k) => (
              <Field
                key={k}
                name={k}
                value={record?.[k]}
                title={k === "identificacion" ? "RUC o identificación" : undefined}
                required={["identificacion", "nombre"].includes(k)}
              />
            ))}
          </>
        )}
        {mode === "Registrar compra" && (
          <>
            <label>
              Proveedor
              <select
                required
                value={supplier}
                onChange={(e) => {
                  choose(e.target.value);
                  setItems([]);
                }}
              >
                <option value="">Seleccionar proveedor</option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>
            <Items
              purchase
              items={items}
              set={setItems}
              ingredients={ingredients.filter(
                (i) =>
                  Number(i.activo) &&
                  providers
                    .find((p) => String(p.id) === supplier)
                    ?.insumos.includes(String(i.id)),
              )}
            />
          </>
        )}
        {mode === "Crear ingrediente" && <><Field name="nombre" title="Nombre del ingrediente" maxLength={150} required/><Field name="unidad_base" title="Unidad base" options={[{id:"G",nombre:"Gramos"},{id:"ML",nombre:"Mililitros"},{id:"UNIDAD",nombre:"Unidades"}]} required/></>}
        {mode === "Editar ingrediente" && (
          <>
            <Field
              name="costo"
              title="Costo por unidad (USD)"
              value={record.costoUnitario}
              type="number"
              min="0"
              step="any"
            />
            <Field
              name="activo"
              title="Estado"
              options={[
                { id: "1", nombre: "Activo" },
                { id: "0", nombre: "Retirado" },
              ]}
              value={String(Number(record.activo))}
              required
            />
          </>
        )}
        {mode === "Editar precio del plato" && (
          <>
            <Field name="nombre" value={record.nombre} required />
            <Field
              name="modo"
              title="Cálculo de precio"
              options={[
                { id: "MANUAL", nombre: "Precio manual" },
                { id: "RECETA", nombre: "Según ingredientes" },
              ]}
              value={record.modoPrecio || "MANUAL"}
              required
            />
            <Field
              name="factor"
              title="Factor de venta por costo"
              type="number"
              step="any"
              min="0.0001"
              value={record.factorVenta || 1}
            />
            <Field
              name="precio"
              title="Precio manual (USD)"
              type="number"
              min="0"
              step=".01"
              value={(record.precioManualCentavos || 0) / 100}
            />
          </>
        )}
        {mode === "Calcular capacidad" && (
          <>
            {planRows.map((r, i) => (
              <fieldset key={r.key}>
                <Field
                  name={"plato" + i}
                  title="Plato"
                  options={recipes}
                  required
                />
                <Field
                  name={"porciones" + i}
                  title="Porciones"
                  type="number"
                  min="1"
                  required
                />
              </fieldset>
            ))}
            <button
              type="button"
              onClick={() =>
                setPlanRows([...planRows, { key: crypto.randomUUID() }])
              }
            >
              Añadir plato al plan
            </button>
          </>
        )}
        {mode === "Ajustar existencias" && (
          <>
            <strong>
              {record.nombre} · {record.stock} {record.unidad}
            </strong>
            <Field
              name="idLote"
              title="Lote"
              required
              options={d.lotes
                .filter((l) => String(l.idInsumo) === String(record.id))
                .map((l) => ({
                  id: l.id,
                  nombre: l.codigoLote + " · " + l.stock,
                }))}
            />
            <Field
              name="tipo"
              title="Movimiento"
              options={[
                { id: "AJUSTE_E", nombre: "Entrada" },
                { id: "AJUSTE_S", nombre: "Salida" },
              ]}
              required
            />
            <Field
              name="cantidad"
              type="number"
              min=".000001"
              step="any"
              required
            />
            <Field name="motivo" required />
          </>
        )}
        {mode === "Crear plato" && (
          <>
            <Field name="nombre" required />
            <Field
              name="idPaquete"
              title="Paquete"
              options={d.paquetes}
              required
            />
            <Field
              name="idTipoComida"
              title="Jornada"
              options={d.tiposComida}
              required
            />
            <Field name="tipo" options={["MENU", "EXTRA"]} value="MENU" />
            <Field
              name="precio"
              title="Precio adicional (USD)"
              type="number"
              min="0"
              step=".01"
              value="0"
              required
            />
            <Field name="alergenos" title="Alérgenos" />
          </>
        )}
        {["Editar receta", "Crear plato"].includes(mode) && (
          <Items items={items} set={setItems} ingredients={ingredients} />
        )}
        {mode === "Asignar ingrediente" && (
          <Field
            name="idInsumo"
            title="Ingrediente"
            options={ingredients.filter(
              (i) => Number(i.activo) && !record.insumos.includes(String(i.id)),
            )}
            required
          />
        )}
        {mode === "Registrar producción" && (
          <>
            <Field name="idOpcion" title="Plato" options={recipes} required />
            <Field name="porciones" type="number" required min="1" />
          </>
        )}
      </Form>
      {plan && (
        <>
          <h3>
            {plan.listo ? "Ingredientes disponibles" : "Faltan ingredientes"}
          </h3>
          <Table
            heads={["Ingrediente", "Necesario", "Disponible", "Faltante"]}
            rows={plan.ingredientes.map((i) => [
              i.nombre,
              cantidadMedida(i.necesario,i.unidad),
              cantidadMedida(i.stock,i.unidad),
              cantidadMedida(i.faltante,i.unidad),
            ])}
          />
        </>
      )}
    </Modal>
  );
}
export default function Kitchen({
  d,
  permissions,
  admin,
  base,
  refresh,
  group,
}) {
  const [tab, setTab] = useState(""),
    [mode, setMode] = useState(""),
    [record, setRecord] = useState(null),
    [q, setQ] = useState("");
  const can = (s) => admin || permissions.includes(s),
    start = (m, r) => {
      setRecord(r);
      setMode(m);
    };
  const tabs =
    group === "inventario"
      ? ["Ingredientes", ...(d.proveedores ? ["Proveedores", "Compras"] : [])]
      : ["Platos del menú", ...(d.estadisticas ? ["Costos y ganancias"] : [])];
  const selected = tabs.includes(tab) ? tab : tabs[0];
  const recipesTab = selected === "Platos del menú";
  const marginTab = selected === "Costos y ganancias";
  const guidance = {
    Ingredientes: "Revisa las existencias y el costo de cada ingrediente.",
    Proveedores: "Mantén al día los contactos y los ingredientes de cada proveedor.",
    Compras: "Consulta las compras recibidas y sus comprobantes.",
    "Platos del menú": "Actualiza los ingredientes y precios que se ofrecen a tus clientes.",
    "Costos y ganancias": "Consulta costos y ganancias calculados con los pedidos registrados.",
  }[selected];
  const filter = (rows) =>
    rows.filter((r) =>
      r.nombre.toLocaleLowerCase().includes(q.toLocaleLowerCase()),
    );
  return (
    <>
      <div className="va-tabs">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={selected === t}
            onClick={() => {
              setTab(t);
              setQ("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="va-tools">
        <input
          aria-label="Buscar por nombre"
          type="search"
          placeholder="Buscar por nombre"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {group === "inventario" && can("compras") && (
          <button className="primary" onClick={() => start("Registrar compra")}>
            Nueva compra
          </button>
        )}
        {selected === "Ingredientes" && admin && <button className="primary" onClick={()=>start("Crear ingrediente")}>Añadir ingrediente</button>}
        {selected === "Proveedores" && admin && (
          <button className="primary" onClick={() => start("Crear proveedor")}>
            Añadir proveedor
          </button>
        )}
        {group === "cocina" &&
          ["platos", "produccion", "planificar"].map(
            (p, i) =>
              can(p) && (
                <button
                  key={p}
                  onClick={() =>
                    start(
                      [
                        "Crear plato",
                        "Registrar producción",
                        "Calcular capacidad",
                      ][i],
                    )
                  }
                >
                  {
                    [
                      "Añadir plato",
                      "Registrar producción",
                      "Revisar disponibilidad",
                    ][i]
                  }
                </button>
              ),
          )}
      </div>
      <p className="va-help">{guidance}</p>
      {selected === "Ingredientes" && (
        <Table
          heads={[
            "Ingrediente",
            "Disponible",
            "Costo por unidad (USD)",
            "Proveedor",
            "",
          ]}
          empty="Aún no hay ingredientes. Añade uno para empezar a registrar existencias."
          rows={filter(d.ingredientes).map((i) => [
            i.nombre,
            cantidadMedida(i.stock,i.unidad),
            dineroUSD(i.costoUnitario),
            d.proveedores
              ?.filter((p) => p.insumos.includes(String(i.id)))
              .map((p) => p.nombre)
              .join(", ") || "Sin proveedor asignado",
            <div className="va-actions">
              {can("compras") && (
                <button onClick={() => start("Ajustar existencias", i)}>
                  Corregir existencias
                </button>
              )}
              {admin && (
                <button onClick={() => start("Editar ingrediente", i)}>
                  Editar
                </button>
              )}
            </div>,
          ])}
        />
      )}
      {selected === "Proveedores" && (
        <Table
          heads={["Proveedor", "Contacto", "Ingredientes", ""]}
          empty="Aún no hay proveedores registrados."
          rows={filter(d.proveedores).map((p) => [
            p.nombre,
            p.telefono || p.correo,
            d.ingredientes
              .filter((i) => p.insumos.includes(String(i.id)))
              .map((i) => i.nombre)
              .join(", "),
            admin && (
              <div className="va-actions">
                <button onClick={() => start("Editar proveedor", p)}>
                  Editar
                </button>
                <button onClick={() => start("Asignar ingrediente", p)}>
                  Asignar ingrediente
                </button>
                <Action
                  confirm={
                    "¿Dar de baja a " +
                    p.nombre +
                    " y liberar sus ingredientes?"
                  }
                  onClick={async () => {
                    await write("admin/tablas/proveedor/" + p.id, {}, "DELETE");
                    refresh();
                  }}
                >
                  Eliminar
                </Action>
              </div>
            ),
          ])}
        />
      )}
      {selected === "Compras" && (
        <Table
          heads={["Comprobante", "Proveedor", "Fecha", "Total (USD)", ""]}
          empty="Todavía no hay compras registradas."
          rows={(d.facturasCompra || [])
            .filter((f) => f.proveedor.toLowerCase().includes(q.toLowerCase()))
            .map((f) => [
              f.numero,
              f.proveedor,
              f.fecha,
              dineroUSD(f.total),
              <button onClick={() => start("Comprobante", f)}>
                Ver compra
              </button>,
            ])}
        />
      )}
      {recipesTab && (
        <Table
          heads={["Plato", "Paquete", "Porciones disponibles", "Receta", ""]}
          empty="Aún no hay platos. Añade un plato y define sus ingredientes."
          rows={filter(d.recetas).map((r) => [
            r.nombre,
            r.paquete,
            r.capacidad ?? "Pendiente",
            r.ingredientes
              .map((i) => i.nombre + " · " + cantidadMedida(i.cantidad,i.unidad))
              .join(", "),
            <div className="va-actions">
              {can("recetas") && (
                <button onClick={() => start("Editar receta", r)}>
                  Cambiar ingredientes
                </button>
              )}
              {admin && (
                <>
                  <button onClick={() => start("Editar precio del plato", r)}>
                    Cambiar precio
                  </button>
                  <Action
                    confirm={"¿Quieres quitar " + r.nombre + " del menú?"}
                    onClick={async () => {
                      await write(
                        "admin/tablas/opcion_paquete/" +
                          encodeURIComponent(r.idOpcion),
                        {},
                        "DELETE",
                      );
                      refresh();
                    }}
                  >
                    Retirar
                  </Action>
                </>
              )}
            </div>,
          ])}
        />
      )}
      {marginTab && (
        <Table
          heads={[
            "Plato",
            "Costo promedio",
            "Precio promedio",
            "Ganancia por porción",
          ]}
          empty="Aún no hay datos de ventas suficientes para calcular rentabilidad."
          rows={filter(d.estadisticas).map((r) => [
            r.nombre,
            dineroUSD(r.costoPromedio),
            dineroUSD(r.precioVentaPromedio),
            dineroUSD(r.ganancia),
          ])}
        />
      )}
      {mode === "Comprobante" ? (
        <Modal title={record.numero} onClose={() => setMode("")}>
          <p>
            {record.proveedor} · {record.fecha}
          </p>
          <Table
            heads={["Ingrediente", "Cantidad", "Presentación", "Costo por presentación", "Subtotal"]}
            rows={record.lineas.map((l) => [
              l.nombre,
              cantidadMedida(l.cantidadCompra ?? l.cantidad,l.unidadCompra ?? l.unidad),
              l.unidadCompra==="PACA"?"Paca de "+cantidadMedida(l.contenido,l.unidad):l.unidadCompra ?? l.unidad,
              dineroUSD(l.precioCompra ?? l.precioUnitario), dineroUSD(l.subtotal),
            ])}
          />
          <strong>Total {dineroUSD(record.total)}</strong>
        </Modal>
      ) : (
        mode && (
          <KitchenForm
            mode={mode}
            record={record}
            d={d}
            base={base}
            close={() => setMode("")}
            refresh={refresh}
          />
        )
      )}
    </>
  );
}
