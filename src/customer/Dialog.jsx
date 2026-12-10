import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

export default function Dialog({
  title,
  onClose,
  children,
  className = "editor-pedido",
}) {
  const ref = useRef(null);
  const heading = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="cuenta-dialogo-cabecera">
        <h2 id={heading}>{title}</h2>
        <button type="button" className="cuenta-control" onClick={onClose}>
          Cerrar
        </button>
      </header>
      {children}
    </dialog>,
    document.body,
  );
}
