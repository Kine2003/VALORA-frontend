import { useCallback, useEffect, useRef, useState } from "react";
import { esEquipo } from "../../js/modelos/sesion.js";
import { solicitarApi, urlApi } from "../../js/modelos/api.js";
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
  resumen: {
    title: "Inicio",
    group: "Tu jornada",
    description: "Revisa lo importante y continúa con tus tareas.",
  },
  pedidos: {
    title: "Pedidos",
    group: "Tu jornada",
    description: "Revisa solicitudes, fechas y pagos de tus clientes.",
  },
  inventario: {
    title: "Ingredientes",
    group: "Menú y cocina",
    description: "Consulta existencias, compras y proveedores.",
  },
  cocina: {
    title: "Platos y recetas",
    group: "Menú y cocina",
    description: "Organiza los platos, sus ingredientes y la producción.",
  },
  catalogo: {
    title: "Menú y paquetes",
    group: "Menú y cocina",
    description: "Elige qué opciones están disponibles para tus clientes.",
  },
  personas: {
    title: "Clientes",
    group: "Personas",
    description: "Consulta la información y actividad de tus clientes.",
  },
  finanzas: {
    title: "Facturación",
    group: "Administración",
    description: "Consulta y administra las facturas de los pedidos.",
  },
  notificaciones: {
    title: "Avisos",
    group: "Administración",
    description:
      "Consulta cambios de pedidos, pagos e inventario; los avisos nuevos llegan automáticamente.",
  },
  registros: {
    title: "Listas y cuentas",
    group: "Administración",
    description: "Administra las listas y accesos del negocio.",
  },
};
const navigationGroups = [
  { title: "Tu jornada", sections: ["resumen", "pedidos"] },
  {
    title: "Menú y cocina",
    sections: ["catalogo", "inventario", "cocina"],
  },
  { title: "Personas", sections: ["personas"] },
  {
    title: "Administración",
    sections: ["finanzas", "notificaciones", "registros"],
  },
];
const urls = {
  resumen: "admin/resumen",
  pedidos: "admin/solicitudes",
  inventario: "admin/cocina",
  cocina: "admin/cocina",
  catalogo: "admin/catalogo",
  personas: "admin/clientes",
};
function Stats({ stats }) {
  const metrics = [
    ["Pedidos recibidos", stats.pedidos ?? 0, "En todas las etapas"],
    ["Por revisar", stats.nuevas ?? 0, "Esperan una respuesta"],
    ["Próximos servicios", stats.proximos ?? 0, "Fechas por atender"],
    [
      "Ingresos confirmados",
      money(stats.ingresoConfirmadoCentavos),
      "Pedidos confirmados",
    ],
  ];
  return (
    <div className="va-stats">
      {metrics.map(([title, value, detail], i) => (
        <div className={"va-stat va-stat-" + i} key={title}>
          <span>{title}</span>
          <strong>{value}</strong>
          <small>{detail}</small>
        </div>
      ))}
    </div>
  );
}
function QuickTasks({ sections, go }) {
  const priority = ["pedidos", "catalogo", "inventario", "cocina", "notificaciones"];
  const tasks = priority
    .filter((id) => sections.includes(id))
    .slice(0, 3);
  if (!tasks.length) return null;
  return (
    <section className="va-quick-tasks" aria-labelledby="va-quick-title">
      <div className="va-section-title">
        <div>
          <p className="va-eyebrow">Accesos directos</p>
          <h2 id="va-quick-title">¿Qué necesitas hacer?</h2>
        </div>
      </div>
      <div className="va-task-grid">
        {tasks.map((id) => (
          <button
            className="va-task-card"
            key={id}
            onClick={() => go(id)}
          >
            <span className="va-task-dot" aria-hidden="true" />
            <span className="va-task-copy">
              <strong>{navigation[id].title}</strong>
              <small>{navigation[id].description}</small>
            </span>
            <span className="va-task-arrow" aria-hidden="true">
              →
            </span>
          </button>
        ))}
      </div>
    </section>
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
        empty="No se encontraron clientes con esos datos de búsqueda."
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
            empty="No hay servicios para mostrar hoy."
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
            empty="No hay entregas pendientes."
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
    [sub, switchSub] = useState(""),
    [noticeRev, setNoticeRev] = useState(0),
    [noticeToast, setNoticeToast] = useState(null),
    [eventsDisconnected, setEventsDisconnected] = useState(false),
    [eventsError, setEventsError] = useState("");
  const menuButton = useRef(null),
    knownNoticeIds = useRef(null);
  const refresh = () => setRev((v) => v + 1);
  const admin = usuario.roles.includes("ADMINISTRADOR"),
    team = esEquipo({ usuario }),
    profile = useData(team ? "equipo/panel" : null, rev),
    noticeState = useData(admin ? "admin/avisos" : null, noticeRev),
    noticesReady = Boolean(noticeState.data),
    perm = profile.data?.permisos || [],
    roles = usuario.roles;
  const refreshNotices = useCallback(
    () => setNoticeRev((value) => value + 1),
    [],
  );
  const noticeCount = noticeState.data?.noLeidos || 0;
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
  const current = navigation[active];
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
    if (!noticeState.data) return;
    const avisos = noticeState.data.avisos || [];
    if (knownNoticeIds.current) {
      const nuevos = avisos.filter(
        (aviso) => !aviso.leido && !knownNoticeIds.current.has(aviso.id),
      );
      if (nuevos.length) {
        setNoticeToast({
          count: nuevos.length,
          title: nuevos[0].motivo || label(nuevos[0].tipo),
          message: nuevos[0].mensaje,
        });
      }
    }
    knownNoticeIds.current = new Set(avisos.map((aviso) => aviso.id));
  }, [noticeState.data]);
  useEffect(() => {
    if (!admin || !noticesReady) return;
    if (typeof EventSource === "undefined") {
      setEventsDisconnected(true);
      setEventsError("Este navegador no admite avisos en vivo.");
      return;
    }
    let consultandoSesion = false;
    let consultoSesion = false;
    const events = new EventSource(urlApi("admin/avisos/eventos").toString(), {
      withCredentials: true,
    });
    const refresh = () => refreshNotices();
    let active = true;
    events.addEventListener("aviso", refresh);
    events.onopen = () => {
      setEventsDisconnected(false);
      setEventsError("");
      consultoSesion = false;
      refresh();
    };
    events.onerror = () => {
      setEventsDisconnected(true);
      if (consultoSesion || consultandoSesion) return;
      consultoSesion = true;
      consultandoSesion = true;
      void solicitarApi("auth/sesion")
        .catch((error) => {
          if (active) setEventsError(error.message);
        })
        .finally(() => {
          consultandoSesion = false;
        });
    };
    return () => {
      active = false;
      events.close();
    };
  }, [admin, noticesReady, refreshNotices]);
  useEffect(() => {
    if (!noticeToast) return;
    const timer = setTimeout(() => setNoticeToast(null), 8000);
    return () => clearTimeout(timer);
  }, [noticeToast]);
  useEffect(() => {
    function sync() {
      setSection(location.hash.slice(1) || "resumen");
      switchSub("");
      setMenu(false);
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (!menu) return;
    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setMenu(false);
        menuButton.current?.focus();
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menu]);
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
  const closeMenu = () => setMenu(false);
  return (
    <div className="va-panel">
      <aside className={"va-side" + (menu ? " va-open" : "")}>
        <a className="va-brand" href="./index.html">
          <img src="assets/logo-valora.svg" alt="" />
          <span>Válora</span>
        </a>
        <div className="va-side-intro">
          <span>ADMINISTRACIÓN</span>
          <strong>Tu negocio, en orden.</strong>
        </div>
        <nav id="admin-navigation" aria-label="Secciones de administración">
          {navigationGroups.map((group) => {
            const sections = group.sections.filter((id) =>
              allowed.includes(id),
            );
            if (!sections.length) return null;
            return (
              <div className="va-nav-group" key={group.title}>
                <p>{group.title}</p>
                {sections.map((id) => (
                  <button
                    key={id}
                    data-vista={id}
                    aria-current={active === id ? "page" : undefined}
                    aria-label={
                      id === "notificaciones" && noticeCount
                        ? `Avisos, ${noticeCount} sin leer`
                        : undefined
                    }
                    onClick={() => go(id)}
                  >
                    <span className="va-nav-dot" aria-hidden="true" />
                    {navigation[id].title}
                    {id === "notificaciones" && noticeCount > 0 && (
                      <span className="va-nav-count" aria-hidden="true">
                        {noticeCount > 99 ? "99+" : noticeCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="va-profile">
          <span className="va-profile-avatar" aria-hidden="true">
            {usuario.nombre.trim().slice(0, 1).toLocaleUpperCase()}
          </span>
          <div className="va-profile-copy">
            <strong>{usuario.nombre}</strong>
            <small>{profile.data?.perfil.nombre || label(roles[0])}</small>
          </div>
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
            type="button"
            ref={menuButton}
            aria-controls="admin-navigation"
            aria-expanded={menu}
            aria-label={menu ? "Cerrar navegación" : "Abrir navegación"}
            onClick={() => setMenu(!menu)}
          >
            <span aria-hidden="true">{menu ? "×" : "☰"}</span>
            <span className="va-menu-label">{menu ? "Cerrar" : "Menú"}</span>
          </button>
          <div className="va-breadcrumb">
            <span>Válora</span>
            <span aria-hidden="true">/</span>
            <strong>{current.title}</strong>
          </div>
          <a className="va-site-link" href="./index.html">
            Ver sitio <span aria-hidden="true">↗</span>
          </a>
          {eventsDisconnected && (
            <span className="va-events-status" role="status">
              {eventsError || "Reconectando avisos…"}
            </span>
          )}
        </header>
        <main id="principal">
          <div className="va-heading">
            <div>
              <p className="va-eyebrow">
                {active === "resumen" ? "Tu día en Válora" : current.group}
              </p>
              <h1>
                {active === "resumen"
                  ? `Hola, ${usuario.nombre.trim().split(/\s+/)[0]}`
                  : current.title}
              </h1>
              <p>{current.description}</p>
            </div>
            <button className="va-refresh" type="button" onClick={refresh}>
              <span aria-hidden="true">↻</span> Actualizar
            </button>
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
          ) : active === "notificaciones" ? (
            <FetchState state={noticeState}>
              {(d) => (
                <Notices data={d} refresh={refreshNotices} />
              )}
            </FetchState>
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
                    <QuickTasks sections={allowed} go={go} />
                    <div className="va-section-title">
                      <div>
                        <p className="va-eyebrow">Actividad reciente</p>
                        <h2>Últimos pedidos</h2>
                      </div>
                      {allowed.includes("pedidos") && (
                        <button
                          className="va-link-button"
                          type="button"
                          onClick={() => go("pedidos")}
                        >
                          Ver todos <span aria-hidden="true">→</span>
                        </button>
                      )}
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
      {noticeToast && (
        <aside className="va-notification-toast">
          <div
            className="va-notification-copy"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <strong>
              {noticeToast.count > 1
                ? `${noticeToast.count} avisos nuevos`
                : "Nuevo aviso"}
            </strong>
            <span>{noticeToast.title}</span>
            <p>{noticeToast.message}</p>
          </div>
          <div className="va-notification-actions">
            <button
              type="button"
              onClick={() => {
                setNoticeToast(null);
                go("notificaciones");
              }}
            >
              Ver avisos
            </button>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setNoticeToast(null)}
            >
              ×
            </button>
          </div>
        </aside>
      )}
      {menu && (
        <button
          className="va-menu-scrim"
          type="button"
          aria-label="Cerrar navegación"
          onClick={closeMenu}
        />
      )}
    </div>
  );
}
