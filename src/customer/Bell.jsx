import { useCallback, useEffect, useRef, useState } from "react";
import { solicitarApi } from "../../js/modelos/api.js";
import Dialog from "./Dialog.jsx";

export default function Bell({ usuario }) {
  const [open, setOpen] = useState(location.hash === "#avisos");
  const [items, setItems] = useState([]),
    [unread, setUnread] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [announcement, announce] = useState("");
  const known = useRef(null),
    sequence = useRef(0);
  const admin = usuario?.roles?.includes("ADMINISTRADOR");
  const api = (admin ? "admin" : "cuenta") + "/avisos";
  const load = useCallback(async () => {
    if (!usuario) return;
    const request = ++sequence.current;
    try {
      const data = await solicitarApi(api);
      if (request !== sequence.current) return;
      const next = data.avisos || [];
      const recent = next.find(
        (x) => !x.leido && known.current && !known.current.has(x.id),
      );
      if (recent)
        announce([recent.motivo, recent.mensaje].filter(Boolean).join(" · "));
      known.current = new Set(next.map((x) => x.id));
      setItems(next);
      setUnread(data.noLeidos || 0);
      setError("");
    } catch (e) {
      if (request === sequence.current) setError(e.message);
    }
  }, [api, usuario]);
  useEffect(() => {
    known.current = null;
    setItems([]);
    setUnread(0);
    announce("");
    void load();
    const visible = () => {
      if (!document.hidden) void load();
    };
    const hash = () => {
      if (location.hash === "#avisos") {
        setOpen(true);
        void load();
      }
    };
    const timer = setInterval(visible, 30000);
    window.addEventListener("focus", visible);
    window.addEventListener("hashchange", hash);
    document.addEventListener("valora:avisos-actualizados", load);
    document.addEventListener("visibilitychange", visible);
    return () => {
      ++sequence.current;
      clearInterval(timer);
      window.removeEventListener("focus", visible);
      window.removeEventListener("hashchange", hash);
      document.removeEventListener("valora:avisos-actualizados", load);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [load]);
  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => announce(""), 6000);
    return () => clearTimeout(timer);
  }, [announcement]);
  async function mark() {
    setBusy(true);
    try {
      const ids = items.filter((x) => !x.leido).map((x) => x.id);
      for (let i = 0; i < ids.length; i += 200)
        await solicitarApi(api + "/leidos", {
          metodo: "POST",
          cuerpo: { ids: ids.slice(i, i + 200) },
        });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="boton-icono"
        id="campana-avisos"
        aria-label={
          "Notificaciones" + (unread ? ", " + unread + " sin leer" : "")
        }
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          void load();
        }}
      >
        <svg
          className="icono"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 20a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span className="campana-contador">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {announcement && !open && (
        <aside className="campana-anuncio visible" role="status">
          {announcement}
        </aside>
      )}
      {open && (
        <Dialog
          className="centro-avisos"
          title="Notificaciones"
          onClose={() => setOpen(false)}
        >
          {error && <p role="alert">{error}</p>}
          {!usuario ? (
            <a
              className="boton boton-morado"
              href="index.html?acceso=1&destino=pedidos"
            >
              Iniciar sesión
            </a>
          ) : (
            <>
              {!items.length && <p>Todavía no tienes notificaciones.</p>}
              <ul className="campana-lista">
                {items.map((x) => (
                  <li key={x.id} className={x.leido ? "" : "sin-leer"}>
                    <small>
                      {x.pedidoId ? "Pedido #" + x.pedidoId : x.tipo} ·{" "}
                      {new Date(x.creadoEn).toLocaleString("es-EC", {
                        timeZone: "America/Guayaquil",
                      })}
                      {!x.leido && " · Sin leer"}
                    </small>
                    <strong>{x.motivo}</strong>
                    <p>{x.mensaje}</p>
                    {x.pedidoId && (
                      <a
                        className="aviso-enlace"
                        href={
                          admin
                            ? "admin.html#notificaciones"
                            : "pedidos.html#pedido-" +
                              encodeURIComponent(x.pedidoId)
                        }
                        onClick={() => {
                          setOpen(false);
                          if (!admin)
                            window.dispatchEvent(
                              new CustomEvent("valora:ver-pedido", {
                                detail: String(x.pedidoId),
                              }),
                            );
                        }}
                      >
                        Ver {admin ? "en el panel" : "pedido"}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              <div className="campana-acciones">
                {unread > 0 && (
                  <button
                    disabled={busy}
                    className="cuenta-control"
                    onClick={mark}
                  >
                    Marcar como leídos
                  </button>
                )}
                <button className="cuenta-control" onClick={load}>
                  Actualizar
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
