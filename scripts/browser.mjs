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
  const check = await browser.newPage();
  const hits = [];
  let requests = 0;
  const domain = "https://calculatormcp.store";
  await check.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== domain) {
      if (u.hostname === "www.googletagmanager.com") requests++;
      return route.fulfill({ contentType: "application/javascript", body: "" });
    }
    if (u.pathname === "/events") {
      hits.push(route.request().postDataJSON());
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({
      response: await check.request.get(base + u.pathname),
    });
  });
  await check.goto(domain + "/?private=secret123");
  await check.getByText("Decline", { exact: true }).click({ timeout: 3000 });
  assert.equal(requests, 0);
  await check.goto(domain + "/privacy");
  await check.locator("#change-analytics").click({ timeout: 3000 });
  await check.getByText("Allow", { exact: true }).click({ timeout: 3000 });
  await check.goto(domain + "/?private=secret123");
  await check.locator("#search").fill("secret123");
  await check.waitForTimeout(850);
  assert.ok(requests > 0);
  assert.ok(hits.some((x) => x.event === "search_empty"));
  assert.ok(!JSON.stringify(hits).includes("secret123"));
  assert.ok(
    !(await check.evaluate(() => JSON.stringify(window.dataLayer))).includes(
      "secret123",
    ),
  );
  await check.close();
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(base);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  assert.equal(await page.locator("article").count(), 13);
  assert.equal(await page.locator("form").count(), 0);
  await page.locator("#search").fill("DSCR");
  assert.equal(
    await page.locator("article:visible").getAttribute("id"),
    "debt_yield",
  );
  await page.locator("#search").fill("boat");
  assert.equal(await page.locator("article:visible").count(), 1);
  await page.locator("article:visible button").click();
  await page.locator("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#search").fill("unknownxyz");
  await page.locator("#showall").click();
  await page.locator("#filters").getByText("Tax", { exact: true }).click();
  assert.equal(await page.locator("article:visible").count(), 2);
  assert.equal(
    new URL(
      await page.locator("#ohio_sales_tax_reverse .open").getAttribute("href"),
    ).searchParams.get("mode"),
    "reverse",
  );
  assert.equal(await page.locator("#clients button:visible").count(), 4);
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "home overflow " + width,
      );
    }
    for (const tab of await page.locator("#demo-tabs button").all()) {
      await tab.click();
      const name = await page.locator("#used-tool").innerText();
      assert.equal(
        await page.locator("#proof").getAttribute("href"),
        "/tools/" + name.replaceAll("_", "-"),
      );
    }
  }
  await page.locator("#check-connection").click();
  await page
    .locator("#check-result")
    .filter({ hasText: "Server ready" })
    .waitFor();
  await page.locator("#more-clients").click();
  for (const button of await page.locator("#clients button").all()) {
    await button.click();
    assert.equal(await page.locator("#connect details:visible").count(), 1);
  }
  assert.equal(await page.locator("#clients button").count(), 7);
  for (const id of [
    "chatgpt",
    "claude",
    "codex",
    "claude-code",
    "antigravity",
    "vs-code",
    "cursor",
  ]) {
    await page.goto(base + "/#connect-" + id);
    await page.locator("#connect details#" + id).waitFor();
    assert.equal(
      await page.locator("#url-box").isVisible(),
      ["chatgpt", "claude"].includes(id),
    );
    assert.equal(await page.locator('[id="' + id + '"]').count(), 1);
  }
  const cursor = new URL(
    await page.locator("#install-cursor").getAttribute("href"),
  );
  assert.equal(
    JSON.parse(atob(cursor.searchParams.get("config"))).url,
    base + "/mcp",
  );
  const vscode = await page.locator("#vscode").getAttribute("href");
  assert.equal(
    JSON.parse(decodeURIComponent(vscode.split("?")[1])).url,
    base + "/mcp",
  );
  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  assert.deepEqual(errors, []);
  await page
    .context()
    .grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  for (const path of [
    "/blog/",
    "/agents/",
    "/guides/cursor-mcp-servers/",
    "/guides/chatgpt-mcp-server/",
    "/guides/how-to-add-mcp-server-to-claude/",
    "/research/baltimore-louisville-take-home-pay/",
    "/blog/use-cases/",
    "/blog/mcp-lists/",
  ]) {
    await page.goto(base + path);
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + " overflow " + width,
      );
    }
    if (path === "/agents/") {
      await page.locator("#tool-query").fill("debt yield");
      await page.locator("#run-agent").click();
      await page.locator("#agent-response").waitFor();
      assert.match(await page.locator("#agent-result").innerText(), /8%/);
    }
    if (path.startsWith("/guides/"))
      console.log(
        path,
        (await page.locator(".reading").innerText()).split(/\s+/).length,
      );
    if (path.startsWith("/research/")) {
      await page.selectOption("#salary", { index: 2 });
      assert.equal(
        await page.locator("#difference").textContent(),
        "$3,780.30",
      );
    }
    if (path === "/agents/") {
      await page.getByRole("button", { name: "Copy the server URL" }).click();
      await page.getByText("Copied ✓", { exact: true }).waitFor();
      assert.equal(
        await page.evaluate(() => navigator.clipboard.readText()),
        base + "/mcp",
      );
    }
  }
  assert.deepEqual(errors, []);
  await page.goto(base + "/playground");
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
  assert.equal(await page.locator(".methods a").count(), 13);
  assert.equal(await page.locator("#prompt-tool option").count(), 13);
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
  assert.equal(await page.locator("#inputs input[name^='loan.']").count(), 6);
  await page.getByRole("button", { name: "Remove last loan" }).click();
  assert.equal(await page.locator("#inputs input[name^='loan.']").count(), 4);
  assert.equal(await page.locator("nav button").count(), 13);
  await page
    .getByRole("button", { name: "Ohio Sales Tax", exact: true })
    .click();
  await page.locator('[name="zip"]').fill("43017");
  assert.match(
    await page.locator("#zip-feedback").innerText(),
    /Delaware.*Franklin.*Union/,
  );
  await page.locator('[name="county"]').fill("Delaware");
  assert.ok(await page.locator('[name="transit"]').isVisible());
  await page.locator('[name="zip"]').fill("43215");
  await page.locator("#submit").click();
  await page.waitForSelector("#answer dl");
  assert.match(await page.locator("#answer").innerText(), /Franklin County/);
  await page
    .getByRole("button", { name: "Boat Shipping Route Estimates" })
    .click();
  await page.locator('[name="from_city"]').selectOption("Orlando, FL");
  assert.equal(await page.locator('[name="to_city"] option').count(), 2);
  await page.locator('[name="from_city"]').selectOption("Annapolis, MD");
  await page.locator('[name="to_city"]').selectOption("Boston, MA");
  await page.locator("#submit").click();
  await page.waitForSelector("#answer dl");
  assert.match(await page.locator("#answer").innerText(), /427 mi/);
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
