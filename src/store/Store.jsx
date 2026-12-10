import { useCallback, useEffect, useRef, useState } from "react";
import {
  cargarProductos,
  guardarCarrito,
  leerCarrito,
} from "../../js/modelos/repositorio-tienda.js";
import {
  normalizarCarrito,
  validarCombinacion,
} from "../../js/modelos/carrito.js";
import { cargarCatalogo } from "../../js/modelos/catalogo.js";
import { esAdmin } from "../../js/modelos/sesion.js";
import Bell from "../customer/Bell.jsx";
import { Account } from "./Account.jsx";
import { Catalog, Configure, Checkout } from "./Shop.jsx";
import { Services, Quote } from "./Quote.jsx";
import {
  Symbols,
  Intro,
  Occasions,
  About,
  Benefits,
  Process,
  Questions,
  Footer,
} from "./Presentation.jsx";
import "./store.css";

function Header({ usuario, access, openCart, count }) {
  const [menu, setMenu] = useState(false),
    [claro, setClaro] = useState(false);
  const header = useRef(null);
  useEffect(() => {
    let raf;
    function recalcular() {
      raf = 0;
      const y = header.current.getBoundingClientRect().bottom + 1;
      const zona = [
        ...document.querySelectorAll("main > section,main > aside,footer"),
      ].find((s) => s.getBoundingClientRect().bottom > y);
      setClaro(Boolean(zona && !zona.matches(".hero,.contacto,.pie-pagina")));
    }
    const scroll = () => {
      if (!raf) raf = requestAnimationFrame(recalcular);
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <header
      className="cabecera"
      ref={header}
      data-tono={claro ? "claro" : "oscuro"}
    >
      <div className="contenedor barra-navegacion">
        <a className="marca" href="#inicio">
          <img className="logo-simbolo" src="assets/logo-valora.svg" alt="" />
          <span className="marca-wordmark">
            Válora<small>Catering empresarial</small>
          </span>
        </a>
        <nav
          id="menu-principal"
          className={"navegacion-principal" + (menu ? " menu-abierto" : "")}
          aria-label="Navegación principal"
        >
          <ul>
            {Object.entries({
              inicio: "Inicio",
              paquetes: "Paquetes",
              servicios: "Servicios",
              nosotros: "Sobre Válora",
            }).map(([id, v]) => (
              <li key={id}>
                <a href={"#" + id} onClick={() => setMenu(false)}>
                  {v}
                </a>
              </li>
            ))}
            <li className="nav-pedidos-movil">
              <a href="pedidos.html">Mis pedidos</a>
            </li>
          </ul>
        </nav>
        <div className="nav-acciones">
          <a className="acceso-pedidos" href="pedidos.html">
            Mis pedidos ↗
          </a>
          <button
            id="abrir-acceso"
            className="acceso-cuenta"
            aria-label={usuario ? "Mi cuenta" : "Iniciar sesión"}
            onClick={access}
          >
            <svg className="icono" aria-hidden="true">
              <use href="#i-user" />
            </svg>
            <span className="acceso-cuenta-texto">
              {usuario ? usuario.nombre.split(" ")[0] : "Iniciar sesión"}
            </span>
          </button>
          <button
            id="abrir-carrito"
            className="acceso-carrito"
            aria-label={"Mis órdenes, " + count + " paquetes"}
            onClick={openCart}
          >
            <svg className="icono" aria-hidden="true">
              <use href="#i-cart" />
            </svg>
            <span className="carrito-texto">Mis órdenes</span>
            <span id="cuenta-carrito">{count}</span>
          </button>
          <a className="cabecera-cotizar boton" href="#contacto">
            Cotizar evento
          </a>
          <button
            className="boton-menu"
            id="menu-toggle"
            aria-label="Menú de navegación"
            aria-controls="menu-principal"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <span />
            <span />
            <span />
          </button>
          <Bell usuario={usuario} />
        </div>
      </div>
    </header>
  );
}

export default function Store({ usuario, refrescarSesion }) {
  const [productos, setProductos] = useState([]),
    [servicios, setServicios] = useState({}),
    [carrito, setCarrito] = useState({ version: 2, lineas: [] }),
    [estado, setEstado] = useState("Cargando catálogo…"),
    [servicio, setServicio] = useState("");
  const [modal, setModal] = useState(() =>
      new URLSearchParams(location.search).has("acceso") ? "cuenta" : "",
    ),
    [config, setConfig] = useState(null),
    [retorno, setRetorno] = useState("");
  const version = useRef(0),
    carritoRef = useRef(null);
  const cargar = useCallback(async () => {
    const actual = ++version.current;
    const [p, s] = await Promise.allSettled([
      cargarProductos(),
      cargarCatalogo(),
    ]);
    if (actual !== version.current) return;
    const mensajes = [];
    if (p.status === "fulfilled") {
      const { productos: lista, desdeCache } = p.value;
      const nuevo = carritoRef.current
        ? normalizarCarrito(carritoRef.current, lista)
        : leerCarrito(lista).carrito;
      setProductos(lista);
      setCarrito(nuevo);
      carritoRef.current = nuevo;
      if (desdeCache)
        mensajes.push(
          "Catálogo guardado. Los precios se comprueban al confirmar.",
        );
    } else mensajes.push(p.reason.message);
    if (s.status === "fulfilled") setServicios(s.value.servicios);
    else mensajes.push(s.reason.message);
    setEstado(mensajes.join(" "));
  }, []);
  useEffect(() => {
    document.body.classList.add("pagina-inicio");
    document.documentElement.classList.add("js");
    void cargar();
    const visible = () => {
      if (!document.hidden) void cargar();
    };
    const storage = (e) => {
      if (e.key === "valora-catalogo-modificado") void cargar();
    };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("storage", storage);
    return () => {
      version.current++;
      document.body.classList.remove("pagina-inicio");
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("storage", storage);
    };
  }, [cargar]);
  function cambiar(lineas) {
    validarCombinacion(lineas);
    const next = {
      version: 2,
      lineas,
      actualizadoEn: new Date().toISOString(),
    };
    carritoRef.current = next;
    setCarrito(next);
    guardarCarrito(next);
  }
  function configurar(producto, linea) {
    setConfig({ producto, linea });
    setModal("config");
  }
  function acceder(origen = "") {
    setRetorno(origen);
    setModal("cuenta");
  }
  function entrar(u) {
    if (esAdmin({ usuario: u })) {
      location.assign("admin.html");
      return;
    }
    if (new URLSearchParams(location.search).get("destino") === "pedidos") {
      location.assign("pedidos.html");
      return;
    }
    setModal(retorno);
  }
  return (
    <>
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>
      <Symbols />
      <Header
        usuario={usuario}
        access={() => acceder()}
        openCart={() => setModal("carrito")}
        count={carrito.lineas.length}
      />
      <main id="main-content">
        <Intro />
        <Occasions />
        {estado && (
          <div className="contenedor" role="status">
            {estado} <button onClick={cargar}>Actualizar catálogo</button>
          </div>
        )}
        <Catalog productos={productos} configurar={configurar} />
        <Services servicios={servicios} elegir={setServicio} />
        <About />
        <Benefits />
        <Process />
        <Questions />
        <Quote
          usuario={usuario}
          servicios={servicios}
          servicio={servicio}
          elegir={setServicio}
        />
      </main>
      <Footer />
      {modal === "cuenta" && (
        <Account
          usuario={usuario}
          refrescarSesion={refrescarSesion}
          onClose={() => setModal(retorno)}
          onSuccess={entrar}
        />
      )}
      {modal === "config" && config && (
        <Configure
          producto={config.producto}
          initial={config.linea}
          onClose={() => setModal(config.linea ? "carrito" : "")}
          guardar={(linea) => {
            cambiar(
              config.linea
                ? carrito.lineas.map((l) => (l.id === linea.id ? linea : l))
                : [...carrito.lineas, linea],
            );
            setModal("carrito");
          }}
        />
      )}
      {modal === "carrito" && (
        <Checkout
          usuario={usuario}
          productos={productos}
          lineas={carrito.lineas}
          onClose={() => setModal("")}
          editar={(l) =>
            configurar(
              productos.find((p) => p.id === l.productoId),
              l,
            )
          }
          quitar={(l) => cambiar(carrito.lineas.filter((x) => x.id !== l.id))}
          vaciar={() => cambiar([])}
          acceso={() => acceder("carrito")}
          actualizar={cargar}
        />
      )}
    </>
  );
}
