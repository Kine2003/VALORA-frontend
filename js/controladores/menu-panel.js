const lateral = () => document.getElementById("admin-lateral");
const botonMenu = () => document.getElementById("admin-menu-toggle");
const principal = () => document.querySelector(".admin-contenido");
const escritorio = window.matchMedia("(min-width: 1024px)");

export function cerrarMenu({ devolverFoco = false } = {}) {
  document.body.classList.remove("menu-abierto");
  botonMenu().setAttribute("aria-expanded", "false");
  principal().inert = false;
  lateral().inert = !escritorio.matches;
  if (devolverFoco && !escritorio.matches) botonMenu().focus();
}

export function prepararMenu() {
  cerrarMenu();
  botonMenu().addEventListener("click", () => {
    lateral().inert = false;
    document.body.classList.add("menu-abierto");
    botonMenu().setAttribute("aria-expanded", "true");
    principal().inert = true;
    document.getElementById("cerrar-menu-panel").focus();
  });
  document.getElementById("cerrar-menu-panel").addEventListener("click", () => cerrarMenu({ devolverFoco: true }));
  document.addEventListener("keydown", evento => {
    if (!document.body.classList.contains("menu-abierto")) return;
    if (evento.key === "Escape") cerrarMenu({ devolverFoco: true });
    if (evento.key !== "Tab") return;
    const elementos = [...lateral().querySelectorAll("a[href], button:not([disabled])")].filter(el => el.getClientRects().length);
    const primero = elementos[0], ultimo = elementos.at(-1);
    if ((evento.shiftKey && primero === document.activeElement) || (!evento.shiftKey && ultimo === document.activeElement)) {
      evento.preventDefault();
      (evento.shiftKey ? ultimo : primero).focus();
    }
  });
  document.addEventListener("pointerdown", evento => {
    if (document.body.classList.contains("menu-abierto") && !lateral().contains(evento.target)) cerrarMenu({ devolverFoco: true });
  });
  escritorio.addEventListener("change", () => cerrarMenu());
}
