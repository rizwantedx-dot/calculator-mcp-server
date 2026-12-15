import { readFile, writeFile, rename } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import assert from "node:assert/strict";

const root = join(process.env.LOCALAPPDATA, "CalculatorMCP");
const file = join(root, "indexnow-state.json");
const host = "calculatormcp.store",
  base = "https://" + host;
const key = "af19ff9c-e7dd-4ec3-879c-29d93c8782a4";
const sha = (
  await readFile(join(root, "Deploy", "deployed.txt"), "utf8")
).trim();
assert.match(sha, /^[a-f0-9]{40}$/);
let old;
try {
  old = JSON.parse(await readFile(file, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
if (old?.sha === sha) {
  console.log("Already checked", sha);
  process.exit(0);
}
async function get(path) {
  const r = await fetch(base + path, {
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(r.status, 200, path);
  return r.text();
}
async function verify() {
  assert.equal(
    JSON.parse(await get("/revision.json?v=" + Date.now())).revision,
    sha,
  );
  assert.equal(JSON.parse(await get("/health")).status, "ok");
}
await verify();
const paths = [
  ...(await get("/sitemap.xml")).matchAll(/<loc>([^<]+)<\/loc>/g),
].map((m) => {
  const u = new URL(m[1]);
  assert.equal(u.href, base + u.pathname);
  assert.match(u.pathname, /^\/[a-z0-9/-]*$/);
  return u.pathname;
});
assert(
  paths.includes("/") &&
    paths.length >= 13 &&
    paths.length === new Set(paths).size,
);
const pages = {};
const queue = [...paths];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const path = queue.shift();
      const html = await get(path);
      assert(html.includes('<link rel="canonical" href="' + base + path + '"'));
      pages[path] = createHash("sha256").update(html).digest("hex");
    }
  }),
);
await verify();
const changed = old
  ? [...new Set([...Object.keys(old.pages), ...paths])].filter(
      (p) => old.pages[p] !== pages[p],
    )
  : [];
const urlList = changed.map((p) => {
  assert.match(p, /^\/[a-z0-9/-]*$/);
  return base + p;
});
if (urlList.length) {
  assert.equal((await get("/" + key + ".txt")).trim(), key);
  const response = await fetch("https://www.bing.com/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      host,
      key,
      keyLocation: base + "/" + key + ".txt",
      urlList,
    }),
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  assert(
    [200, 202].includes(response.status),
    "IndexNow HTTP " + response.status,
  );
  console.log("IndexNow HTTP", response.status, urlList.join(" "));
}
await writeFile(
  file + ".tmp",
  JSON.stringify({ sha, pages, changed, checked: new Date() }),
);
await rename(file + ".tmp", file);
console.log(
  old ? "Updated" : "Baseline",
  sha,
  paths.length,
  "pages",
  changed.length,
  "submitted",
);
