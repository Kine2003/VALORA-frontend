import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
  Component,
} from "react";
import { createRoot } from "react-dom/client";
import { restaurarSesion, esAdmin } from "../js/modelos/sesion.js";

const Store = lazy(() => import("./store/Store.jsx"));
const Customer = lazy(() => import("./customer/Customer.jsx"));
const Admin = lazy(() => import("./admin/Admin.jsx"));
const ruta = location.pathname.split("/").pop();
const protegida = ["admin.html", "pedidos.html"].includes(ruta);

class ErrorDePantalla extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() {
    return { fallo: true };
  }
  componentDidCatch(error) {
    console.error("Error al mostrar la página", error.name);
  }
  render() {
    return this.state.fallo ? (
      <main>
        <p role="alert">No se pudo mostrar la página.</p>
        <button onClick={() => location.reload()}>Volver a cargar</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const refrescarSesion = useCallback(async () => {
    try {
      const sesion = await restaurarSesion();
      setUsuario(sesion?.usuario ?? null);
      setError("");
      return sesion?.usuario ?? null;
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);
  useEffect(() => {
    void refrescarSesion();
  }, [refrescarSesion]);
  if (protegida && cargando) return <p role="status">Comprobando tu sesión…</p>;
  if (error && protegida)
    return (
      <main>
        <p role="alert">{error}</p>
        <button onClick={refrescarSesion}>Reintentar</button>
      </main>
    );
  if (
    protegida &&
    (!usuario || (ruta === "admin.html" && !esAdmin({ usuario })))
  ) {
    return (
      <main className="contenedor">
        <h1>{usuario ? "Acceso restringido" : "Inicia sesión"}</h1>
        <p>
          {usuario
            ? "Esta cuenta tiene acceso al portal de clientes."
            : "Entra con tu cuenta para continuar."}
        </p>
        <a
          className="boton"
          href={usuario ? "pedidos.html" : "index.html?acceso=1"}
        >
          {usuario ? "Ver mis pedidos" : "Entrar a Válora"}
        </a>
      </main>
    );
  }
  const Vista =
    ruta === "admin.html" ? Admin : ruta === "pedidos.html" ? Customer : Store;
  return (
    <Suspense fallback={<p role="status">Cargando Válora…</p>}>
      <Vista usuario={usuario} refrescarSesion={refrescarSesion} />
    </Suspense>
  );
}
createRoot(document.getElementById("root")).render(
  <ErrorDePantalla>
    <App />
  </ErrorDePantalla>,
);
