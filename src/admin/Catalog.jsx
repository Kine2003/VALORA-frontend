import {centavosDesdeUSD} from "../../js/modelos/formato.js";
import { useState } from "react";
import {
  Action,
  Field,
  Form,
  Modal,
  money,
  Table,
  useData,
  write,
} from "./ui.jsx";
const packageImages = [
  { id: "assets/catering-hero.jpg", nombre: "Mesa de catering" },
  { id: "assets/catering-hero-small.jpg", nombre: "Detalle del servicio" },
];
export default function Catalog({ data, refresh }) {
  const [edit, set] = useState(undefined),
    [q, search] = useState("");
  const services = useData("servicios");
  const offer = edit?.ofertas?.[0];
  const imageOptions =
    edit?.imagen && !packageImages.some((image) => image.id === edit.imagen)
      ? [...packageImages, { id: edit.imagen, nombre: "Imagen actual" }]
      : packageImages;
  return (
    <>
      <p className="va-help">
        Activa los paquetes que ofreces y elige cuáles aparecen en la página
        principal.
      </p>
      <div className="va-tools">
        <input
          aria-label="Buscar paquete"
          placeholder="Buscar paquete"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <button className="primary" onClick={() => set(null)}>
          Añadir paquete
        </button>
      </div>
      <Table
        heads={["Paquete", "Precio por persona", "Disponibilidad", "Acciones"]}
        empty="No hay paquetes que coincidan. Prueba otra búsqueda o añade un paquete."
        rows={data.productos
          .filter((p) => p.nombre.toLowerCase().includes(q.toLowerCase()))
          .map((p) => [
            p.nombre,
            money(p.ofertas?.[0]?.precioCentavos),
            p.activo ? "Disponible" : "Retirado",
            <div className="va-actions">
              <button onClick={() => set(p)}>Editar</button>
              <Action
                confirm={"¿Retirar " + p.nombre + " del catálogo?"}
                onClick={async () => {
                  await write("admin/catalogo/" + p.id, {}, "DELETE");
                  refresh();
                }}
              >
                Quitar del menú
              </Action>
            </div>,
          ])}
      />
      {edit !== undefined && (
        <Modal
          title={edit ? "Editar paquete" : "Añadir paquete"}
          onClose={() => set(undefined)}
        >
          <Form
            onSave={async (v) => {
              await write(
                "admin/catalogo" + (edit ? "/" + edit.id : ""),
                {
                  ...v,
                  id: edit?.id || crypto.randomUUID(),
                  ordenInicio: Number(v.ordenInicio),
                  precioCentavos: centavosDesdeUSD(v.precio),
                  minPersonas: Number(v.minPersonas),
                  maxPersonas: Number(v.maxPersonas),
                  activo: v.activo === "1",
                  mostrarInicio: v.mostrarInicio === "1",
                },
                edit ? "PATCH" : "POST",
              );
              set(undefined);
              refresh();
            }}
          >
            <Field
              name="nombre"
              title="Nombre del paquete"
              value={edit?.nombre}
              required
              minLength={3}
            />
            <Field
              name="descripcion"
              title="Descripción para tus clientes"
              value={edit?.descripcion}
              required
              minLength={10}
            />
            <Field
              name="servicioId"
              title="Tipo de servicio"
              options={Object.entries(services.data?.servicios || {}).map(
                ([id, s]) => ({ id, nombre: s.nombre }),
              )}
              value={edit?.servicioId}
              required
            />
            <Field
              name="etiqueta"
              title="Etiqueta que verán tus clientes"
              value={edit?.etiqueta || "Menú del día"}
              required
            />
            <Field
              name="imagen"
              title="Imagen del paquete"
              options={imageOptions}
              value={edit?.imagen || packageImages[0].id}
              required
            />
            <Field
              name="imagenAlt"
              title="Descripción de la imagen para lectores de pantalla"
              value={
                edit?.imagenAlt ||
                "Mesa de catering preparada para un servicio de Válora"
              }
              required
            />
            <Field
              name="tipoComida"
              title="Jornada"
              options={["DESAYUNO", "ALMUERZO", "MERIENDA"]}
              value={offer?.tipoComida || "ALMUERZO"}
            />
            <Field
              name="precio"
              title="Precio por persona (USD)"
              type="number"
              min="0"
              step=".01"
              value={(offer?.precioCentavos || 0) / 100}
            />
            <Field
              name="minPersonas"
              title="Mínimo de personas"
              type="number"
              min="1"
              value={offer?.minPersonas ?? 10}
            />
            <Field
              name="maxPersonas"
              title="Máximo de personas"
              type="number"
              min="1"
              value={offer?.maxPersonas ?? 500}
            />
            <Field
              name="ordenInicio"
              title="Orden en la página principal"
              type="number"
              min="0"
              value={edit?.ordenInicio ?? 100}
            />
            {["activo", "mostrarInicio"].map((k) => (
              <Field
                key={k}
                name={k}
                title={
                  k === "activo"
                    ? "Disponible para clientes"
                    : "Mostrar en la página principal"
                }
                options={[
                  { id: "1", nombre: "Sí" },
                  { id: "0", nombre: "No" },
                ]}
                value={String(Number(edit?.[k] ?? true))}
              />
            ))}
          </Form>
        </Modal>
      )}
    </>
  );
}
