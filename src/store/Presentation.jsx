export function Symbols() {
  return (
    <svg
      className="sprite"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <symbol id="i-arrow" viewBox="0 0 24 24">
        <path d="M4 12h15m-6-6 6 6-6 6" />
      </symbol>
      <symbol id="i-cart" viewBox="0 0 24 24">
        <path d="M2 4h3l2.4 11h11.8l2-7H6" />
        <circle cx="9" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </symbol>
      <symbol id="i-check" viewBox="0 0 24 24">
        <path d="m5 12 4 4L19 6" />
      </symbol>
      <symbol id="i-leaf" viewBox="0 0 24 24">
        <path d="M5 19C3 9 11 4 20 4c0 10-5 16-13 14M4 21 15 10" />
      </symbol>
      <symbol id="i-plate" viewBox="0 0 24 24">
        <circle cx="13" cy="12" r="7" />
        <path d="M2 3v6m3-6v6M2 7h3M3.5 9v12M22 3v18" />
      </symbol>
      <symbol id="i-cup" viewBox="0 0 24 24">
        <path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 8h2a3 3 0 0 1 0 6h-2M7 2v2m5-2v2M2 22h18" />
      </symbol>
      <symbol id="i-box" viewBox="0 0 24 24">
        <path d="m3 7 9-4 9 4v10l-9 4-9-4Zm0 0 9 4 9-4M12 11v10M7 5l10 4v4" />
      </symbol>
      <symbol id="i-shield" viewBox="0 0 24 24">
        <path d="m12 3 8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6Zm-4 8 3 3 5-5" />
      </symbol>
      <symbol id="i-users" viewBox="0 0 24 24">
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3m2-16a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v3" />
      </symbol>
      <symbol id="i-pin" viewBox="0 0 24 24">
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </symbol>
      <symbol id="i-mail" viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 6 9 7 9-7" />
      </symbol>
      <symbol id="i-phone" viewBox="0 0 24 24">
        <path d="M7 3H3c-1 10 8 19 18 18v-5l-5-2-2 3c-3-1-6-4-7-7l3-2Z" />
      </symbol>
      <symbol id="i-close" viewBox="0 0 24 24">
        <path d="m6 6 12 12M6 18 18 6" />
      </symbol>
      <symbol id="i-user" viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </symbol>
      <symbol id="i-lock" viewBox="0 0 24 24">
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </symbol>
    </svg>
  );
}

export function Intro() {
  return (
    <section id="inicio" className="hero" aria-labelledby="titulo-hero">
      <div className="contenedor hero-grid">
        <div className="hero-texto">
          <p className="hero-kicker">
            <svg className="icono" aria-hidden="true">
              <use href="#i-pin" />
            </svg>
            <span>Quito, Ecuador — Gastronomía corporativa</span>
          </p>
          <h1 id="titulo-hero">
            Alta cocina <em>para tu empresa.</em>
          </h1>
          <p className="hero-descripcion">
            Desayunos ejecutivos, almuerzos diarios y coffee breaks preparados
            con ingredientes frescos, puntualidad garantizada y montaje
            impecable para tu equipo.
          </p>
          <div className="hero-acciones">
            <a
              className="boton boton-morado hero-cta-principal"
              href="#paquetes"
            >
              Explorar paquetes{" "}
              <svg className="icono" aria-hidden="true">
                <use href="#i-arrow" />
              </svg>
            </a>
            <a className="boton hero-cta-secundario" href="#contacto">
              Cotizar evento a medida
            </a>
          </div>
          <ul
            className="hero-pilares"
            aria-label="Ventajas del servicio Válora"
          >
            <li>
              <strong>Menús por jornada</strong>
              <span>Desayunos, almuerzos y meriendas</span>
            </li>
            <li>
              <strong>Grupos desde 10 pers.</strong>
              <span>Personalización de platos y extras</span>
            </li>
            <li>
              <strong>Logística en Quito</strong>
              <span>Entrega puntual y servicio en sitio</span>
            </li>
          </ul>
        </div>
        <figure className="hero-visual">
          <picture>
            <img
              src="assets/catering-hero.jpg"
              srcSet="assets/catering-hero-small.jpg 768w, assets/catering-hero.jpg 1440w"
              sizes="(min-width: 992px) 50vw, 100vw"
              alt="Mesa de catering con ensaladas, panes y bocados para compartir"
              width="1440"
              height="960"
              fetchPriority="high"
            />
          </picture>
          <figcaption className="hero-visual-pie">
            <div>
              <strong>Mesas de temporada y coffee breaks</strong>
              <span>
                Propuestas adaptadas al horario y ritmo de tu organización
              </span>
            </div>
            <a className="hero-visual-enlace" href="#paquetes">
              Ver menús{" "}
              <svg className="icono" aria-hidden="true">
                <use href="#i-arrow" />
              </svg>
            </a>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

export function Occasions() {
  return (
    <section className="seccion ocasiones" aria-labelledby="titulo-ocasiones">
      <div className="contenedor">
        <h2 id="titulo-ocasiones">
          De la oficina <em>al evento</em>
        </h2>
        <div className="ocasiones-grid">
          <a className="ocasion" href="#paquetes">
            <div className="ocasion-foto">
              <img
                src="assets/paquetes/buffet-empresarial.jpg"
                width="960"
                height="640"
                alt=""
                loading="lazy"
              />
            </div>
            <div className="ocasion-texto">
              <h3>Alimentación para equipos</h3>
              <p>
                Desayunos, almuerzos y meriendas con menús que puedes
                personalizar.
              </p>
              <span>
                Explorar menús{" "}
                <svg className="icono" aria-hidden="true">
                  <use href="#i-arrow" />
                </svg>
              </span>
            </div>
          </a>
          <a className="ocasion" href="#contacto">
            <div className="ocasion-foto">
              <img
                src="assets/paquetes/coffee-break.jpg"
                width="960"
                height="640"
                alt=""
                loading="lazy"
              />
            </div>
            <div className="ocasion-texto">
              <h3>Eventos y reuniones</h3>
              <p>
                Coffee breaks y propuestas de catering según la fecha y el
                número de invitados.
              </p>
              <span>
                Cotizar un evento{" "}
                <svg className="icono" aria-hidden="true">
                  <use href="#i-arrow" />
                </svg>
              </span>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}

export function About() {
  return (
    <section
      id="nosotros"
      className="seccion nosotros"
      aria-labelledby="titulo-nosotros"
    >
      <div className="contenedor nosotros-grid">
        <div className="nosotros-visual">
          <img
            src="assets/imagenes/cocina-valora.jpg"
            alt="Preparación cuidadosa de platos de catering en una cocina"
            className="nosotros-foto"
            width="960"
            height="640"
            loading="lazy"
          />
        </div>
        <div className="nosotros-texto">
          <h2 id="titulo-nosotros">
            La cocina detrás <em>de Válora</em>
          </h2>
          <p>
            Creemos que una buena alimentación puede transformar el día de una
            persona. Por eso acompañamos a las organizaciones con un servicio
            que une sabor, cuidado y cercanía.
          </p>
          <p>
            Planificamos cada menú, cada entrega y cada encuentro alrededor de
            lo más importante: las personas de tu empresa.
          </p>
          <div className="pilares">
            <div>
              <svg className="icono" aria-hidden="true">
                <use href="#i-shield" />
              </svg>
              <h3>Calidad que se nota</h3>
              <p>Selección cuidadosa y atención en cada preparación.</p>
            </div>
            <div>
              <svg className="icono" aria-hidden="true">
                <use href="#i-leaf" />
              </svg>
              <h3>Bienestar que se siente</h3>
              <p>Opciones equilibradas que se adaptan a tu equipo.</p>
            </div>
          </div>
          <a className="enlace-flecha" href="#contacto">
            Conversemos sobre tu empresa <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function Benefits() {
  return (
    <section
      id="beneficios"
      className="seccion beneficios"
      aria-labelledby="titulo-beneficios"
    >
      <div className="contenedor">
        <div className="encabezado-seccion">
          <div>
            <h2 id="titulo-beneficios">
              Tú enfócate en tu equipo.
              <br />
              <em>Nosotros, en su alimentación.</em>
            </h2>
          </div>
          <a className="boton boton-borde" href="#contacto">
            Hablemos de tu proyecto
            <svg className="icono" aria-hidden="true">
              <use href="#i-arrow" />
            </svg>
          </a>
        </div>
        <div className="beneficios-grid">
          <article>
            <span>01</span>
            <h3>A la medida de tu operación</h3>
            <p>
              Coordinamos horarios, cantidades y necesidades para que el
              servicio encaje en tu jornada.
            </p>
          </article>
          <article>
            <span>02</span>
            <h3>Comunicación directa</h3>
            <p>
              Un contacto cercano para planificar, resolver inquietudes y
              acompañar cada servicio.
            </p>
          </article>
          <article>
            <span>03</span>
            <h3>Responsabilidad compartida</h3>
            <p>
              Planificación de porciones y gestión de insumos para hacer un
              mejor uso de los recursos.
            </p>
          </article>
        </div>
        <details className="detalle-beneficios">
          <summary>
            Descubre qué podemos incluir en tu propuesta
            <span aria-hidden="true">+</span>
          </summary>
          <section
            className="contenedor-tabla"
            tabIndex="0"
            aria-label="Alcance de los servicios de Válora"
          >
            <table>
              <caption>
                El alcance final se acuerda en tu cotización personalizada.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Tu necesidad</th>
                  <th scope="col">Nuestra propuesta</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Alimentación diaria</th>
                  <td>Menús y frecuencia según tu operación.</td>
                </tr>
                <tr>
                  <th scope="row">Necesidades alimentarias</th>
                  <td>
                    Revisión de preferencias y restricciones antes del servicio.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Eventos especiales</th>
                  <td>
                    Formato, presentación y logística coordinados contigo.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Acompañamiento nutricional</th>
                  <td>
                    Planificación y capacitaciones según el servicio acordado.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Abastecimiento</th>
                  <td>
                    Selección de insumos, cantidades y calendario de entregas.
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </details>
      </div>
    </section>
  );
}

export function Process() {
  return (
    <section className="seccion proceso" aria-labelledby="titulo-proceso">
      <div className="contenedor">
        <div className="encabezado-centrado">
          <h2 id="titulo-proceso">
            De una conversación
            <br />
            <em>a una gran experiencia.</em>
          </h2>
        </div>
        <ol className="pasos">
          <li>
            <span className="paso-numero">01</span>
            <h3>Cuéntanos tu idea</h3>
            <p>Conocemos a tu empresa, tu equipo y lo que necesitas.</p>
          </li>
          <li>
            <span className="paso-numero">02</span>
            <h3>Diseñamos tu propuesta</h3>
            <p>Definimos juntos el menú, el formato y los detalles.</p>
          </li>
          <li>
            <span className="paso-numero">03</span>
            <h3>Nos encargamos del servicio</h3>
            <p>Coordinamos la preparación y la entrega para tu equipo.</p>
          </li>
        </ol>
      </div>
    </section>
  );
}

export function Questions() {
  return (
    <aside className="seccion preguntas" aria-labelledby="titulo-preguntas">
      <div className="contenedor preguntas-grid">
        <div>
          <h2 id="titulo-preguntas">
            Buenas preguntas.
            <br />
            <em>Respuestas claras.</em>
          </h2>
          <p>Estamos a una conversación de distancia.</p>
          <a
            className="enlace-flecha"
            href="https://wa.me/593995883856"
            target="_blank"
            rel="noopener noreferrer"
          >
            Escríbenos por WhatsApp
            <span className="sr-only">(abre en otra pestaña)</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="faq-list">
          <details>
            <summary>
              ¿Qué zonas atienden?<span aria-hidden="true">+</span>
            </summary>
            <p>
              Estamos en Quito, Ecuador. Cuéntanos la ubicación de tu empresa o
              evento para confirmar la cobertura y las condiciones de entrega.
            </p>
          </details>
          <details>
            <summary>
              ¿Puedo personalizar el menú?<span aria-hidden="true">+</span>
            </summary>
            <p>
              Sí. Podemos diseñar una propuesta según el formato del servicio,
              las preferencias de tu equipo y tu presupuesto. La disponibilidad
              se confirma al cotizar.
            </p>
          </details>
          <details>
            <summary>
              ¿Atienden restricciones alimentarias?
              <span aria-hidden="true">+</span>
            </summary>
            <p>
              Indica las alergias, restricciones o preferencias al solicitar la
              cotización. Revisaremos las opciones y las condiciones de
              preparación antes de confirmar el servicio.
            </p>
          </details>
          <details>
            <summary>
              ¿Cómo solicito una cotización?<span aria-hidden="true">+</span>
            </summary>
            <p>
              Completa el formulario y revisa el resumen. Después podrás
              compartirlo por WhatsApp o correo. La solicitud no confirma una
              reserva: acordaremos contigo la disponibilidad y el precio.
            </p>
          </details>
        </div>
      </div>
    </aside>
  );
}

export function Footer() {
  return (
    <footer className="pie-pagina">
      <div className="contenedor pie-grid">
        <div className="pie-marca">
          <a className="marca" href="#inicio">
            <img
              src="assets/valoraHD.png"
              alt="Válora Catering Empresarial"
              width="1536"
              height="1024"
              className="logo-pie"
            />
          </a>
          <p>El verdadero valor de alimentarse.</p>
          <span>Buena comida. Bienestar compartido.</span>
        </div>
        <nav aria-label="Explora Válora">
          <h2>EXPLORA</h2>
          <a href="#nosotros">Nosotros</a>
          <a href="#servicios">Nuestros servicios</a>
          <a href="#beneficios">Por qué Válora</a>
        </nav>
        <nav aria-label="Conversemos">
          <h2>CONVERSEMOS</h2>
          <a href="tel:+593995883856">+593 99 588 3856</a>
          <a href="mailto:valoragrup@gmail.com">valoragrup@gmail.com</a>
          <span>Quito, Ecuador</span>
        </nav>
        <div className="pie-cta">
          <p>
            Una buena experiencia
            <br />
            empieza con un hola.
          </p>
          <a href="#contacto" className="enlace-flecha">
            Hablemos <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      <div className="contenedor pie-legal">
        <p>
          ©{" "}
          <time id="copyright-year" dateTime="2026">
            2026
          </time>{" "}
          Válora Catering Empresarial.
        </p>
        <p className="pie-credito">
          Imágenes gastronómicas ilustrativas generadas con IA.
        </p>
        <div className="tw:flex tw:flex-wrap tw:gap-3">
          <a href="privacidad.html">Privacidad</a>
          <a href="condiciones.html">Condiciones del servicio</a>
          <a href="#inicio">Volver arriba ↑</a>
        </div>
      </div>
    </footer>
  );
}
