import { useEffect, useState } from "react";
import { solicitarApi } from "../../js/modelos/api.js";
import { formatoMoneda } from "../../js/modelos/carrito.js";
import { METODOS_PAGO } from "../../js/modelos/pagos.js";
import Dialog from "./Dialog.jsx";
import { imagenComprobante } from "./invoiceImage.js";

function datos(f) {
  const fecha = new Date(f.fechaEmision);
  return [
    ["Cliente", f.cliente],
    ["Identificación", f.identificacion],
    ["Correo", f.correo],
    ["Dirección", f.direccion],
    [
      "Fecha de emisión",
      Number.isNaN(fecha.getTime())
        ? ""
        : fecha.toLocaleDateString("es-EC", { timeZone: "America/Guayaquil" }),
    ],
    [
      "Pago",
      METODOS_PAGO.find((m) => m.id === f.metodoPago)?.nombre || f.metodoPago,
    ],
    ["Estado", f.estado],
    ["Anulación", f.motivoAnulacion],
    ["Observaciones", f.observaciones],
  ].filter(([, valor]) => valor);
}
const leyenda = "Comprobante de pago simulado · Sin validez tributaria";
function Imagen({ factura: f }) {
  const textos = [
    f.numero,
    "Pedido #" + f.pedidoId,
    ...datos(f).map((par) => par.join(": ")),
    ...f.lineas.flatMap((l) => [
      l.descripcion,
      l.cantidad +
        " × " +
        formatoMoneda(l.precioUnitarioCentavos) +
        " = " +
        formatoMoneda(l.totalCentavos),
    ]),
    "Total USD " + formatoMoneda(f.totalCentavos),
    leyenda,
  ];
  const src = imagenComprobante(textos);
  return (
    <div className="factura-vista-imagen">
      <img
        className="factura-imagen"
        alt={"Factura " + f.numero + " del pedido " + f.pedidoId}
        src={src}
      />
      <a className="cuenta-control" href={src} download={f.numero + ".svg"}>
        Descargar imagen
      </a>
    </div>
  );
}
function Documento({ f }) {
  return (
    <article className="factura-hoja">
      <header>
        <div className="factura-marca">Válora</div>
        <div>
          <small>Factura de pedido</small>
          <h3>{f.numero}</h3>
          <p>Pedido #{f.pedidoId}</p>
        </div>
      </header>
      <dl className="factura-datos">
        {datos(f).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <table className="factura-lineas">
        <thead>
          <tr>
            {["Detalle", "Cant.", "Unitario", "Importe"].map((x) => (
              <th key={x} scope="col">
                {x}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {f.lineas.map((l, i) => (
            <tr key={i}>
              <td>{l.descripcion}</td>
              <td>{l.cantidad}</td>
              <td>{formatoMoneda(l.precioUnitarioCentavos)}</td>
              <td>{formatoMoneda(l.totalCentavos)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="factura-total">
        Total {f.moneda || "USD"}{" "}
        <strong>{formatoMoneda(f.totalCentavos)}</strong>
      </div>
      <p className="factura-leyenda">{leyenda}</p>
    </article>
  );
}
export default function InvoiceDialog({
  facturas,
  pedidoId,
  inicial = "texto",
  onClose,
}) {
  const [lista, setLista] = useState(facturas || null),
    [error, setError] = useState(""),
    [version, setVersion] = useState(0),
    [vista, setVista] = useState(inicial);
  useEffect(() => {
    if (facturas) return;
    const ac = new AbortController();
    solicitarApi(
      "cuenta/ordenes/" + encodeURIComponent(pedidoId) + "/facturas",
      { signal: ac.signal },
    )
      .then((r) => {
        if (!ac.signal.aborted) setLista(r.facturas);
      })
      .catch((e) => {
        if (!ac.signal.aborted) setError(e.message);
      });
    return () => ac.abort();
  }, [facturas, pedidoId]);
  const f = lista?.[version];
  return (
    <Dialog
      className="factura-dialogo"
      title={"Facturas del pedido #" + (pedidoId || f?.pedidoId || "")}
      onClose={onClose}
    >
      {error ? (
        <p role="alert">{error}</p>
      ) : !lista ? (
        <p role="status">Consultando facturas…</p>
      ) : !f ? (
        <p>Este pedido todavía no tiene factura.</p>
      ) : (
        <>
          {lista.length > 1 && (
            <label className="factura-selector">
              Factura
              <select
                value={version}
                onChange={(e) => setVersion(Number(e.target.value))}
              >
                {lista.map((v, i) => (
                  <option key={v.id} value={i}>
                    {v.numero} · {v.estado}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="factura-formatos">
            {["texto", "imagen"].map((v) => (
              <button
                key={v}
                className="cuenta-control"
                aria-pressed={v === vista}
                onClick={() => setVista(v)}
              >
                Ver {v}
              </button>
            ))}
          </div>
          <div className="factura-contenido">
            {vista === "imagen" ? <Imagen factura={f} /> : <Documento f={f} />}
          </div>
          <button className="boton boton-morado" onClick={() => window.print()}>
            Imprimir o guardar PDF
          </button>
        </>
      )}
    </Dialog>
  );
}
