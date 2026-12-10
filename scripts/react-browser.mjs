import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const base = process.env.VALORA_BASE_URL || "http://127.0.0.1:43158";
assert(
  ["http://127.0.0.1:43158", "https://valora-api-9thl.onrender.com"].includes(
    base,
  ),
);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await page
    .getByRole("button", { name: "Configurar paquete" })
    .first()
    .click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page.goto(base + "/pedidos.html");
  await page.getByRole("heading", { name: "Inicia sesión" }).waitFor();
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto(base);
    await page.locator("#abrir-acceso").click();
    await page.getByRole("dialog").waitFor();
    await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  }
  if (process.env.ADMIN_CORREO && process.env.ADMIN_PASSWORD) {
    const login = await context.request.post(base + "/api/v1/auth/login", {
      headers: { Origin: base },
      data: {
        correo: process.env.ADMIN_CORREO,
        password: process.env.ADMIN_PASSWORD,
      },
    });
    assert.equal(login.status(), 200);
    for (const name of [
      "resumen",
      "pedidos",
      "inventario",
      "cocina",
      "catalogo",
      "personas",
      "finanzas",
      "notificaciones",
      "registros",
    ]) {
      await page.goto(base + "/admin.html#" + name);
      await page.locator("main h1").first().waitFor();
      await page.waitForTimeout(600);
      const alert = (await page.getByRole("alert").allTextContents()).filter(
        Boolean,
      );
      assert.deepEqual(alert, [], name);
      console.log(name, await page.locator("main h1").first().innerText());
    }
    await context.request.post(base + "/api/v1/auth/logout", {
      headers: { Origin: base },
      data: {},
    });
  }
  assert.deepEqual(errors, []);
  console.log("Portada, configuración, acceso y rutas verificadas con Edge.");
} finally {
  await browser.close();
}
