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
  const avisosLeidos = new Set();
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
      avisos.forEach((aviso) => {
        aviso.leido = avisosLeidos.has(aviso.id);
      });
      data = {
        avisos,
        noLeidos: avisos.filter((aviso) => !aviso.leido).length,
      };
    } else if (recurso === "admin/avisos/leidos") {
      const { ids = [] } = route.request().postDataJSON();
      ids.forEach((id) => avisosLeidos.add(id));
      data = { leidos: true };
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

  const toastColors = await page
    .locator(".va-notification-toast")
    .evaluate((element) => {
      const action = getComputedStyle(
        element.querySelector(".va-notification-actions button"),
      );
      return {
        background: getComputedStyle(element).backgroundColor,
        actionColor: action.color,
        actionBackground: action.backgroundColor,
      };
    });
  assert.equal(toastColors.background, "rgb(25, 61, 48)");
  assert.equal(toastColors.actionColor, "rgb(25, 61, 48)");
  assert.equal(toastColors.actionBackground, "rgb(231, 201, 130)");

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

  const noticeActionColors = await page
    .getByRole("button", { name: "Marcar como leído" })
    .first()
    .evaluate((button) => ({
      text: getComputedStyle(button).color,
      background: getComputedStyle(button).backgroundColor,
      card: getComputedStyle(button.closest(".va-notice")).backgroundColor,
    }));
  assert.deepEqual(noticeActionColors, {
    text: "rgb(255, 255, 255)",
    background: "rgb(25, 61, 48)",
    card: "rgb(255, 253, 247)",
  });

  const darkThemeSummaryColors = await page
    .locator(".va-notice summary")
    .first()
    .evaluate((summary) => {
      document.documentElement.dataset.theme = "dark";
      const readColors = () => [
        getComputedStyle(summary).color,
        getComputedStyle(summary.querySelector("small")).color,
        getComputedStyle(summary.querySelector("strong")).color,
      ];
      const closed = readColors();
      summary.parentElement.open = true;
      return { closed, open: readColors() };
    });
  const expectedNoticeTextColors = [
    "rgb(32, 44, 37)",
    "rgb(32, 44, 37)",
    "rgb(32, 44, 37)",
  ];
  assert.deepEqual(darkThemeSummaryColors, {
    closed: expectedNoticeTextColors,
    open: expectedNoticeTextColors,
  });

  const response = page.waitForResponse((result) =>
    result.url().endsWith("/api/v1/admin/avisos/leidos"),
  );
  await page.getByRole("button", { name: "Marcar como leído" }).first().click();
  assert.equal((await response).status(), 200);
  await page.getByText("Leído", { exact: true }).waitFor();
  assert.equal(await page.locator(".va-notice-unread").count(), 1);
  assert.deepEqual(errors, []);
  assert.deepEqual(unhandledRoutes, []);
  assert(avisoRequests >= 2);
  console.log("Aviso SSE, contador, emergente y bandeja del administrador: correctos.");
} finally {
  await browser.close();
}
