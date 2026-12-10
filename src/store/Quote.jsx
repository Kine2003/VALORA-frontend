import { useState } from "react";
import { registrarSolicitud } from "../../js/modelos/api.js";
import { Field } from "./Account.jsx";

export function Services({ servicios, elegir }) {
  const [filtro, setFiltro] = useState("");
  return (
    <section id="servicios" className="seccion servicios">
      <div className="contenedor">
        <h2>Servicios para empresas</h2>
        <label>
          Filtrar servicios{" "}
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries({
              diario: "Servicio diario",
              eventos: "Eventos",
              bienestar: "Bienestar",
              abastecimiento: "Abastecimiento",
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <div className="store-cards">
          {Object.entries(servicios)
            .filter(([, s]) => !filtro || s.categoria === filtro)
            .map(([id, s]) => (
              <article className="store-card" key={id}>
                <div>
                  <small>{s.etiqueta}</small>
                  <h3>{s.nombre}</h3>
                  <p>{s.resumen}</p>
                  <details>
                    <summary>Ver qué incluye</summary>
                    <p>{s.descripcion}</p>
                    <ul>
                      {s.incluye.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                  </details>
                  <a href="#contacto" onClick={() => elegir(id)}>
                    Cotizar este servicio ↗
                  </a>
                </div>
              </article>
            ))}
        </div>
      </div>
    </section>
  );
}
export function Quote({ servicios, usuario, servicio, elegir }) {
  const [estado, setEstado] = useState(""),
    [busy, setBusy] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const datos = Object.fromEntries(new FormData(form));
    setBusy(true);
    setEstado("");
    try {
      const r = await registrarSolicitud("cotizaciones", datos);
      setEstado("Cotización registrada con el número " + r.id + ".");
      form.reset();
      elegir("");
    } catch (err) {
      setEstado(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section id="contacto" className="seccion contacto">
      <div className="contenedor contacto-grid">
        <div>
          <p>Válora Catering Empresarial</p>
          <h2>Cuéntanos sobre tu evento</h2>
          <p>
            Comparte el lugar, el número de personas y el servicio que necesitas
            para recibir una cotización.
          </p>
        </div>
        <form className="formulario-panel store-quote" onSubmit={enviar}>
          <Field
            label="Nombre y apellido"
            name="nombre"
            defaultValue={usuario?.nombre}
            minLength={3}
            maxLength={100}
            required
          />
          <Field
            label="Empresa"
            name="empresa"
            minLength={2}
            maxLength={120}
            required
          />
          <Field
            label="Correo"
            type="email"
            name="correo"
            defaultValue={usuario?.correo}
            required
          />
          <Field
            label="Teléfono"
            type="tel"
            name="telefono"
            minLength={9}
            maxLength={25}
            required
          />
          <label>
            Servicio
            <select
              name="servicio"
              value={servicio}
              onChange={(e) => elegir(e.target.value)}
              required
            >
              <option value="">Selecciona un servicio</option>
              {Object.entries(servicios).map(([id, s]) => (
                <option key={id} value={id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tipo de comida
            <select name="tipoComida">
              <option value="">Por definir</option>
              {["DESAYUNO", "ALMUERZO", "MERIENDA"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <Field
            label="Personas (opcional)"
            type="number"
            min={1}
            max={999999}
            name="personas"
          />
          <Field label="Fecha (opcional)" type="date" name="fecha" />
          <label>
            Cuéntanos un poco más
            <textarea name="mensaje" minLength={20} maxLength={1200} required />
          </label>
          <button className="boton boton-morado" disabled={busy}>
            Enviar cotización
          </button>
          <p role="status">{estado}</p>
        </form>
      </div>
    </section>
  );
}
