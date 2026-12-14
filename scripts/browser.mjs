import { chromium } from "playwright-core";
import { createApp } from "../dist/server.js";
import { once } from "node:events";
import assert from "node:assert/strict";
process.env.PORT = "18978";
const service = createApp(":memory:");
const server = service.app.listen(18978, "127.0.0.1");
await once(server, "listening");
const port = server.address().port;
const base = "http://127.0.0.1:" + port;
// Use the fixture's exact origin during this isolated test.
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(base);
  await page.waitForSelector("nav button");
  const link = await page.locator("#vscode").getAttribute("href");
  assert.equal(
    JSON.parse(decodeURIComponent(link.split("?")[1])).url,
    base + "/mcp",
  );
  assert.equal(
    JSON.parse(await page.locator("#cursorconfig").textContent()).mcpServers[
      "calculator-mcp"
    ].url,
    base + "/mcp",
  );
  assert.equal(await page.locator(".methods a").count(), 10);
  assert.equal(await page.locator("#prompt-tool option").count(), 10);
  assert.equal(
    JSON.parse(await page.locator("#agyconfig").textContent()).mcpServers[
      "calculator-mcp"
    ].serverUrl,
    base + "/mcp",
  );
  assert.equal(
    await page.locator("#codexconfig").textContent(),
    "codex mcp add calculator-mcp --url " + base + "/mcp",
  );
  await page.locator("#check-connection").click();
  await page.getByText(/Server ready/).waitFor();
  await page.locator("#prompt-tool").selectOption("roof_square_footage");
  assert.match(
    await page.locator("#question").textContent(),
    /shingle bundles/,
  );
  await page.getByRole("button", { name: "Blended Rate Calculator" }).click();
  await page.getByRole("button", { name: "+ Add loan" }).click();
  assert.equal(await page.locator("#inputs input").count(), 6);
  await page.getByRole("button", { name: "Remove last loan" }).click();
  assert.equal(await page.locator("#inputs input").count(), 4);
  assert.equal(await page.locator("nav button").count(), 10);
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    for (const button of await page.locator("nav button").all()) {
      await button.click();
      await page.locator("#submit").click();
      await page.waitForSelector("#answer dl");
      const result = await page.locator("#answer").innerText();
      console.log(
        width,
        await button.innerText(),
        result.slice(0, 50).replaceAll("\n", " "),
      );
      assert.ok(await page.locator("#answer dl").count(), result);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
  }
} finally {
  await browser.close();
  server.close();
  service.close();
}
