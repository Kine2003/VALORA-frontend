import { useEffect, useState } from "react";
import { esEquipo } from "../../js/modelos/sesion.js";
import {
  Action,
  FetchState,
  label,
  money,
  Table,
  useData,
  write,
} from "./ui.jsx";
import Directory, { Records } from "./Directory.jsx";
import Kitchen from "./Kitchen.jsx";
import Catalog from "./Catalog.jsx";
import { Bills, Notices, Orders } from "./Operations.jsx";
import "./admin.css";
const navigation = {
  resumen: ["Mi jornada", "☀"],
  pedidos: ["Pedidos y cotizaciones", "▤"],
  inventario: ["Inventario y compras", "▦"],
  cocina: ["Cocina y recetas", "◈"],
  catalogo: ["Paquetes de catering", "◇"],
  personas: ["Clientes y cuentas", "◎"],
  finanzas: ["Facturación", "▧"],
  notificaciones: ["Notificaciones", "◌"],
  registros: ["Administrar registros", "▥"],
};
const urls = {
  resumen: "admin/resumen",
  pedidos: "admin/solicitudes",
  inventario: "admin/cocina",
  cocina: "admin/cocina",
  catalogo: "admin/catalogo",
  personas: "admin/clientes",
  notificaciones: "admin/avisos",
};
function Stats({ stats }) {
  return (
    <div className="va-stats">
      {[
        ["Pedidos", stats.pedidos],
        ["Por revisar", stats.nuevas],
        ["Próximos eventos", stats.proximos],
        ["Importe confirmado", money(stats.ingresoConfirmadoCentavos)],
      ].map(([k, n]) => (
        <div key={k}>
          <span>{k}</span>
          <strong>{n ?? 0}</strong>
        </div>
      ))}
    </div>
  );
}
function Customers({ data }) {
  const [q, search] = useState("");
  return (
    <>
      <div className="va-tools">
        <input
          type="search"
          aria-label="Buscar cliente"
          placeholder="Buscar por nombre o correo"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <Table
        heads={["Nombre", "Empresa", "Correo", "Teléfono", "Solicitudes"]}
        rows={data.clientes
          .filter((c) =>
            [c.nombre, c.correo]
              .join(" ")
              .toLowerCase()
              .includes(q.toLowerCase()),
          )
          .map((c) => [
            c.nombre,
            c.empresa,
            c.correo,
            c.telefono,
            c.solicitudes,
          ])}
      />
    </>
  );
}
function TeamDay({ data, refresh, canEdit }) {
  return (
    <>
      <p>{data.perfil.descripcion}</p>
      {data.resumen && (
        <div className="va-stats">
          {data.resumen.solicitudes.map((s) => (
            <div key={s.estado}>
              <span>{label(s.estado)}</span>
              <strong>{s.total}</strong>
            </div>
          ))}
        </div>
      )}
      {data.trabajo && (
        <>
          <h3>Servicios de hoy</h3>
          <Table
            heads={[
              "Servicio",
              "Fecha",
              "Personas",
              "Estado",
              "Menú",
              "Acciones",
            ]}
            rows={data.trabajo.solicitudes.map((o) => [
              "#" + o.id,
              o.fechaEvento,
              o.personas,
              label(o.estado),
              (o.lineas || [])
                .map((l) => l.menu + " × " + l.personas)
                .join(", "),
              canEdit && <TeamStatus order={o} refresh={refresh} />,
            ])}
          />
        </>
      )}
      {data.entregas && (
        <>
          <h3>Entregas</h3>
          <Table
            heads={["Servicio", "Destino", "Fecha", "Acciones"]}
            rows={data.entregas.solicitudes.map((o) => [
              "#" + o.id,
              o.direccion,
              o.fechaEvento,
              <Action
                confirm="¿Confirmar entrega?"
                onClick={async () => {
                  await write(
                    "equipo/entregas/" + o.id,
                    { estado: "ENTREGADA" },
                    "PATCH",
                  );
                  refresh();
                }}
              >
                Confirmar entrega
              </Action>,
            ])}
          />
        </>
      )}
    </>
  );
}
function TeamStatus({ order, refresh }) {
  const [estado, set] = useState(order.estado);
  return (
    <div className="va-actions">
      <select
        aria-label="Estado del servicio"
        value={estado}
        onChange={(e) => set(e.target.value)}
      >
        {[
          "NUEVA",
          "EN_REVISION",
          "COTIZADA",
          "CONFIRMADA",
          "EN_PROCESO",
          "ENTREGADA",
          "RECHAZADA",
          "CANCELADA",
        ].map((s) => (
          <option key={s} value={s}>
            {label(s)}
          </option>
        ))}
      </select>
      <Action
        onClick={async () => {
          await write("equipo/solicitudes/" + order.id, { estado }, "PATCH");
          refresh();
        }}
      >
        Guardar
      </Action>
    </div>
  );
}
export default function Admin({ usuario, refrescarSesion }) {
  const [section, setSection] = useState(
      () => location.hash.slice(1) || "resumen",
    ),
    [rev, setRev] = useState(0),
    [menu, setMenu] = useState(false),
    [sub, switchSub] = useState("");
  const refresh = () => setRev((v) => v + 1);
  const admin = usuario.roles.includes("ADMINISTRADOR"),
    team = esEquipo({ usuario }),
    profile = useData(team ? "equipo/panel" : null, rev),
    perm = profile.data?.permisos || [],
    roles = usuario.roles;
  const allowed = admin
    ? Object.keys(navigation)
    : team
      ? [
          "resumen",
          ...(profile.data?.cocina ? ["inventario", "cocina"] : []),
          ...(perm.includes("finanzas") ? ["finanzas"] : []),
          ...(perm.includes("tablas") ? ["registros"] : []),
        ]
      : [
          "resumen",
          ...(roles.some((r) => ["FINANZAS", "OPERACIONES"].includes(r))
            ? ["pedidos"]
            : []),
          ...(roles.some((r) => ["CATALOGO", "OPERACIONES"].includes(r))
            ? ["cocina", "catalogo"]
            : []),
          ...(roles.includes("FINANZAS") ? ["finanzas"] : []),
          "registros",
        ];
  const active = allowed.includes(section) ? section : allowed[0];
  const source = useData(
      !team &&
        urls[active] &&
        !(active === "resumen" && roles.length === 1 && roles[0] === "CATALOGO")
        ? urls[active]
        : null,
      rev,
    ),
    meta = useData(
      (admin || allowed.includes("registros")) &&
        ["registros", "personas", "inventario", "cocina", "finanzas"].includes(
          active,
        )
        ? "admin/gestion"
        : null,
      rev,
    );
  useEffect(() => {
    function sync() {
      setSection(location.hash.slice(1) || "resumen");
      switchSub("");
      setMenu(false);
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const go = (id) => {
    location.hash = id;
    setSection(id);
    setMenu(false);
    switchSub("");
  };
  const extras =
    {
      inventario: ["insumo"],
      cocina: ["opcion_paquete"],
      personas: ["usuario"],
      finanzas: ["factura"],
    }[active] || [];
  const tables = meta.data?.secciones.flatMap((s) => s.tablas) || [];
  const chosen = extras.includes(sub) && tables.find((t) => t.nombre === sub);
  return (
    <div className="va-panel">
      <aside className={"va-side" + (menu ? " va-open" : "")}>
        <a className="va-brand" href="./index.html">
          <img src="assets/logo-valora.svg" alt="" />
          Válora
        </a>
        <small>Centro de operaciones</small>
        <nav aria-label="Secciones de administración">
          {allowed.map((k) => (
            <button
              key={k}
              data-vista={k}
              aria-current={active === k ? "page" : undefined}
              onClick={() => go(k)}
            >
              <span aria-hidden="true">{navigation[k][1]}</span>
              {navigation[k][0]}
            </button>
          ))}
        </nav>
        <div className="va-profile">
          <strong>{usuario.nombre}</strong>
          <small>{profile.data?.perfil.nombre || label(roles[0])}</small>
          <Action
            onClick={async () => {
              await write("auth/logout");
              await refrescarSesion();
              location.assign("./index.html");
            }}
          >
            Cerrar sesión
          </Action>
        </div>
      </aside>
      <div className="va-main">
        <header className="va-top">
          <button
            className="va-menu"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            Menú
          </button>
          <span>Operaciones / {navigation[active][0]}</span>
          <a href="./index.html">Ver sitio ↗</a>
        </header>
        <main id="principal">
          <div className="va-heading">
            <h1>{navigation[active][0]}</h1>
            <button onClick={refresh}>Actualizar</button>
          </div>
          {extras.some((x) => tables.some((t) => t.nombre === x)) && (
            <div className="va-tabs">
              <button aria-pressed={!chosen} onClick={() => switchSub("")}>
                {
                  {
                    inventario: "Existencias",
                    cocina: "Recetario",
                    personas: "Directorio",
                    finanzas: "Facturas de pedidos",
                  }[active]
                }
              </button>
              {extras
                .filter((x) => tables.some((t) => t.nombre === x))
                .map((x) => (
                  <button
                    key={x}
                    aria-pressed={sub === x}
                    onClick={() => switchSub(x)}
                  >
                    {label(x)}
                  </button>
                ))}
            </div>
          )}
          {chosen ? (
            <Records
              key={chosen.nombre}
              table={chosen}
              revision={rev}
              refresh={refresh}
            />
          ) : active === "registros" ? (
            <FetchState state={meta}>
              {(m) => <Directory meta={m} revision={rev} refresh={refresh} />}
            </FetchState>
          ) : active === "finanzas" ? (
            <Bills admin={admin} revision={rev} refresh={refresh} />
          ) : team ? (
            <FetchState state={profile}>
              {(d) =>
                active === "resumen" ? (
                  <TeamDay
                    data={d}
                    refresh={refresh}
                    canEdit={roles.some((r) =>
                      ["JEFE_OPERACIONES", "VENTAS_MARKETING"].includes(r),
                    )}
                  />
                ) : (
                  <Kitchen
                    d={d.cocina}
                    base="equipo"
                    group={active}
                    permissions={perm}
                    refresh={refresh}
                  />
                )
              }
            </FetchState>
          ) : active === "resumen" &&
            roles.length === 1 &&
            roles[0] === "CATALOGO" ? (
            <button onClick={() => go("catalogo")}>Abrir catálogo</button>
          ) : (
            <FetchState state={source}>
              {(d) =>
                active === "resumen" ? (
                  <>
                    <Stats stats={d} />
                    <div className="va-section-title">
                      <h2>Solicitudes recientes</h2>
                      <button onClick={() => go("pedidos")}>Ver todas →</button>
                    </div>
                    <Orders
                      rows={d.recientes || []}
                      refresh={refresh}
                      admin={admin}
                      canEdit={admin || roles.includes("OPERACIONES")}
                    />
                  </>
                ) : active === "pedidos" ? (
                  <Orders
                    rows={d.solicitudes}
                    refresh={refresh}
                    admin={admin}
                    canEdit={admin || roles.includes("OPERACIONES")}
                  />
                ) : active === "personas" ? (
                  <Customers data={d} />
                ) : active === "catalogo" ? (
                  <Catalog data={d} refresh={refresh} />
                ) : active === "notificaciones" ? (
                  <Notices data={d} refresh={refresh} />
                ) : (
                  <Kitchen
                    group={active}
                    d={d}
                    permissions={
                      roles.includes("OPERACIONES")
                        ? [
                            "ingredientes",
                            "recetas",
                            "platos",
                            "compras",
                            "produccion",
                            "planificar",
                          ]
                        : ["ingredientes", "recetas", "platos"]
                    }
                    admin={admin}
                    base="admin/cocina"
                    refresh={refresh}
                  />
                )
              }
            </FetchState>
          )}
        </main>
      </div>
    </div>
  );
}
