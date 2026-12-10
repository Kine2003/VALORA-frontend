import { useEffect, useRef, useState } from "react";
import { solicitarApi } from "../../js/modelos/api.js";
import { esAdmin } from "../../js/modelos/sesion.js";

export function Field({ label, ...props }) {
  return (
    <label className="campo">
      {label}
      <input {...props} />
    </label>
  );
}
export function Modal({ title, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"store-dialog" + (wide ? " amplio" : "")}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" onClick={onClose}>
          Cerrar
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Account({ usuario, refrescarSesion, onClose, onSuccess }) {
  const [registro, setRegistro] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(e.currentTarget));
    if (registro && datos.password !== datos.confirmar) {
      setError("Las contraseñas deben coincidir.");
      return;
    }
    delete datos.confirmar;
    setBusy(true);
    setError("");
    try {
      if (usuario) {
        await solicitarApi("auth/logout", { metodo: "POST", cuerpo: {} });
        await refrescarSesion();
        onClose();
      } else {
        const sesion = await solicitarApi(
          registro ? "auth/registro" : "auth/login",
          { metodo: "POST", cuerpo: datos },
        );
        await refrescarSesion();
        onSuccess(sesion.usuario);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={
        usuario ? "Mi cuenta" : registro ? "Crear cuenta" : "Iniciar sesión"
      }
      onClose={onClose}
    >
      <form key={String(registro)} onSubmit={enviar}>
        {usuario ? (
          <>
            <strong>{usuario.nombre}</strong>
            <p>{usuario.correo}</p>
            <a href="pedidos.html">Mis pedidos</a>
            {esAdmin({ usuario }) && (
              <a href="admin.html">Abrir panel de trabajo</a>
            )}
          </>
        ) : (
          <>
            {registro && (
              <>
                <Field
                  label="Nombre y apellido"
                  name="nombre"
                  autoComplete="name"
                  required
                  minLength={3}
                />
                <Field label="Teléfono" type="tel" name="telefono" required />
                <Field label="Empresa (opcional)" name="empresa" />
              </>
            )}
            <Field
              label={registro ? "Correo electrónico" : "Correo o usuario"}
              name="correo"
              type={registro ? "email" : "text"}
              autoComplete="username"
              required
            />
            <Field
              label="Contraseña"
              name="password"
              type="password"
              minLength={8}
              maxLength={128}
              autoComplete={registro ? "new-password" : "current-password"}
              required
            />
            {registro && (
              <Field
                label="Confirmar contraseña"
                name="confirmar"
                type="password"
                minLength={8}
                autoComplete="new-password"
                required
              />
            )}
          </>
        )}
        <p role="alert">{error}</p>
        <button className="boton boton-morado" disabled={busy}>
          {usuario ? "Cerrar sesión" : registro ? "Crear cuenta" : "Ingresar"}
        </button>
        {!usuario && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setRegistro(!registro);
              setError("");
            }}
          >
            {registro ? "Ya tengo una cuenta" : "Crear una cuenta"}
          </button>
        )}
      </form>
    </Modal>
  );
}
