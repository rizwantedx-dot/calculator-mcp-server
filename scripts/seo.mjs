import assert from "node:assert/strict";
import { once } from "node:events";
let base = process.argv[2],
  service,
  server;
if (!base) {
  process.env.PORT = "19383";
  base = process.env.PUBLIC_ORIGIN = "http://127.0.0.1:19383";
  const { createApp } = await import("../dist/server.js");
  service = createApp(":memory:");
  server = service.app.listen(19383, "127.0.0.1");
  await once(server, "listening");
}
async function read(url) {
  const response = await fetch(url, { redirect: "error" });
  assert.equal(response.status, 200, url);
  return response.text();
}
try {
  assert.ok(
    (await read(base + "/robots.txt")).includes(
      "Sitemap: " + base + "/sitemap.xml",
    ),
  );
  const urls = Array.from(
    (await read(base + "/sitemap.xml")).matchAll(/<loc>(.*?)<\/loc>/g),
    (m) => m[1],
  );
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.length >= 26);
  for (const path of [
    "/blog/",
    "/agents/",
    "/research/",
    "/blog/setup-guides/",
    "/blog/use-cases/",
    "/blog/mcp-lists/",
    "/blog/tutorials/",
  ])
    assert.ok(urls.includes(base + path));
  const titles = new Set(),
    descriptions = new Set();
  for (const url of urls) {
    assert.equal(new URL(url).origin, base);
    const html = await read(url);
    assert.equal(html.match(/<h1\b/g)?.length, 1, url);
    for (const value of [
      'rel="canonical" href="' + url + '"',
      'property="og:url" content="' + url + '"',
      'content="' + base + '/share.png"',
      'name="twitter:card"',
      'class="repo"',
      "github.com/rizwantedx-dot/calculator-mcp-server",
    ])
      assert.ok(html.includes(value), url + " missing " + value);
    const schema = html.match(
      /<script type="application\/ld\+json">(.*?)<\/script>/s,
    )?.[1];
    JSON.parse(schema);
    for (const [, value] of html.matchAll(
      /<script type="application\/ld\+json">(.*?)<\/script>/gs,
    ))
      JSON.parse(value);
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) {
      if (href.endsWith("/") || href.startsWith("/tools/"))
        assert.ok(urls.includes(base + href), url + " broken link " + href);
    }
    if (html.includes('class="reading"')) {
      assert.ok(html.includes('href="/tools/'));
      assert.ok(html.includes('class="byline"'));
      assert.equal(html.match(/Copy the server URL/g)?.length, 1);
      assert.ok(html.includes('src="/reading.js"'));
    }
    assert.ok(schema.includes(url));
    assert.ok(
      schema.includes(
        url.includes("/tools/")
          ? "BreadcrumbList"
          : url === base + "/"
            ? "ItemList"
            : "WebPage",
      ),
    );
    if (url.includes("/tools/")) {
      assert.match(html, /<h1>[^<]*Calculator[^<]*<\/h1>/);
      assert.ok(html.includes("<h2>How it works</h2>"));
      assert.ok(!html.includes("<ul></ul>"));
    }
    titles.add(html.match(/<title>([^<]+)</)[1]);
    descriptions.add(html.match(/name="description"\s+content="([^"]+)"/)[1]);
  }
  assert.equal(titles.size, urls.length);
  assert.equal(descriptions.size, urls.length);
  const image = await fetch(base + "/share.png");
  assert.equal(image.headers.get("content-type"), "image/png");
  const buf = Buffer.from(await image.arrayBuffer());
  assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [1200, 630]);
  console.log(
    "SEO checks passed for all " + urls.length + " pages and preview image",
    base,
  );
} finally {
  server?.close();
  service?.close();
}
