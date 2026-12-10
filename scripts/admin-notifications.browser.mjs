import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = new URL(
  process.env.VALORA_TEST_BASE_URL || "http://127.0.0.1:3002",
);
assert.equal(base.protocol, "http:");
assert(["127.0.0.1", "localhost"].includes(base.hostname));

const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } });
  const errors = [];
  const unhandledRoutes = [];
  let avisoRequests = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    class MockEventSource extends EventTarget {
      constructor(url) {
        super();
        this.url = url;
        this.readyState = 0;
        setTimeout(() => {
          if (this.readyState === 2) return;
          this.readyState = 1;
          const abierto = new Event("open");
          this.dispatchEvent(abierto);
          this.onopen?.(abierto);
          setTimeout(() => this.dispatchEvent(new Event("aviso")), 80);
        }, 600);
      }

      close() {
        this.readyState = 2;
      }
    }

    window.EventSource = MockEventSource;
  });
  await page.route("**/api/v1/**", async (route) => {
    const recurso = new URL(route.request().url()).pathname.replace(
      "/api/v1/",
      "",
    );
    let data;
    if (recurso === "auth/sesion") {
      data = {
        usuario: {
          id: "1",
          nombre: "Administración de prueba",
          correo: "admin@example.invalid",
          roles: ["ADMINISTRADOR"],
        },
      };
    } else if (recurso === "admin/resumen") {
      data = {
        pedidos: 1,
        nuevas: 1,
        proximos: 0,
        ingresoConfirmadoCentavos: 0,
        recientes: [],
      };
    } else if (recurso === "admin/avisos") {
      avisoRequests += 1;
      const avisos = [
        {
          id: "p-1",
          tipo: "PEDIDOS",
          mensaje: "Pedido recibido.",
          motivo: "Pedido inicial",
          creadoEn: "2026-12-01T12:00:00Z",
          pedidoId: "1",
          leido: false,
        },
      ];
      if (avisoRequests > 1) {
        avisos.unshift({
          id: "p-2",
          tipo: "PEDIDOS",
          mensaje: "Pedido recibido.",
          motivo: "Pedido nuevo",
          creadoEn: "2026-12-02T12:00:00Z",
          pedidoId: "2",
          leido: false,
        });
      }
      data = { avisos, noLeidos: avisos.length };
    } else {
      unhandledRoutes.push(recurso);
      data = { error: "Ruta no configurada en esta prueba." };
    }
    await route.fulfill({
      status: unhandledRoutes.includes(recurso) ? 404 : 200,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  });

  await page.goto(new URL("/admin.html", base).toString());
  await page.getByRole("button", { name: "Avisos, 1 sin leer" }).waitFor();
  await page.getByText("Nuevo aviso", { exact: true }).waitFor();
  await page.getByText("Pedido nuevo", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Avisos, 2 sin leer" }).waitFor();

  const desktop = await page
    .locator(".va-notification-toast")
    .evaluate((element) => ({
      position: getComputedStyle(element).position,
      top: getComputedStyle(element).top,
      left: getComputedStyle(element).left,
    }));
  assert.deepEqual(desktop, {
    position: "fixed",
    top: "16px",
    left: "280px",
  });

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileLeft = await page
    .locator(".va-notification-toast")
    .evaluate((element) => getComputedStyle(element).left);
  assert.equal(mobileLeft, "16px");

  await page.getByRole("button", { name: "Ver avisos" }).click();
  await page.getByRole("heading", { name: "Avisos", level: 1 }).waitFor();
  await page.getByText("Pedido nuevo", { exact: true }).waitFor();
  assert.equal(await page.locator(".va-notice-unread").count(), 2);
  assert.deepEqual(errors, []);
  assert.deepEqual(unhandledRoutes, []);
  assert(avisoRequests >= 2);
  console.log("Aviso SSE, contador, emergente y bandeja del administrador: correctos.");
} finally {
  await browser.close();
}
