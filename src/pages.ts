import { destinations, zipAreas, fresh, ohioRange } from "./coverage.js";
import { questions } from "./assistant.js";
import type { Express } from "express";
import { readFileSync } from "node:fs";
import { guides, publicOrigin, toolPath, brand, version } from "./catalog.js";

const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function pages(app: Express) {
  const origin = publicOrigin();
  const index = readFileSync(
    new URL("../public/index.html", import.meta.url),
    "utf8",
  );
  app.get("/coverage.json", (_, res) =>
    res.json({ destinations, zipAreas, fresh, ohioRange }),
  );
  const list = Object.entries(guides)
    .map(
      ([key, [label]]) =>
        '<a href="' + toolPath(key) + '">' + escape(label) + "</a>",
    )
    .join("");
  const meta = (path: string, title: string, desc: string) =>
    '<link rel="canonical" href="' +
    origin +
    path +
    '"><meta property="og:title" content="' +
    escape(title) +
    '"><meta property="og:url" content="' +
    origin +
    path +
    '"><meta property="og:description" content="' +
    escape(desc) +
    '">';
  const home = index
    .replace(
      "<!--questions-->",
      Object.entries(questions)
        .map(
          ([key, q]) =>
            `<option value="${key}">${escape(guides[key][0])}</option>`,
        )
        .join(""),
    )
    .replace(
      "<!--prompts-->",
      Object.entries(questions)
        .map(
          ([key, q]) => `<template id="prompt-${key}">${escape(q)}</template>`,
        )
        .join(""),
    )
    .replace("<!--methods-->", list)
    .replace(
      "<!--metadata-->",
      meta(
        "/",
        brand,
        "Ten calculators for MCP clients and the web. Try an example, check the sources or connect a client.",
      ),
    );
  app.get(["/", "/index.html"], (_, res) => res.type("html").send(home));
  const paths = ["/"];
  function page(path: string, title: string, desc: string, body: string) {
    paths.push(path);
    const full = title + " | " + brand;
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(full)}</title><meta name="description" content="${escape(desc)}">${meta(path, full, desc)}<link rel="stylesheet" href="/style.css"><link rel="icon" href="/icon.svg"></head><body><header><a href="/"><strong><span>∑</span> Calculator MCP</strong></a><a href="/#connect">Connect to AI ↗</a></header><main class="guide"><h1>${escape(title)}</h1><p>${escape(desc)}</p>${body}<footer><a href="/#methods">All methods</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></footer></main></body></html>`;
    app.get(path, (_, res) => res.type("html").send(html));
  }
  for (const [key, [title, method, example, limits, ...urls]] of Object.entries(
    guides,
  )) {
    page(
      toolPath(key),
      title,
      method,
      `<section><h2>Worked example</h2><p>${escape(example)}</p><a href="/#${key}">Try this calculator →</a></section><h2>What to check</h2><p>${escape(limits)}</p><h2>Sources</h2><ul>${urls.map((url) => '<li><a href="' + escape(url) + '">' + new URL(url).hostname + "</a></li>").join("")}</ul><p>Calculator MCP · Method v${version} · Reviewed December 14, 2026</p><p>Use this page to cite the calculation method. It contains no saved user inputs or personalized results.</p>`,
    );
  }
  page(
    "/privacy",
    "Privacy",
    "Calculator MCP processes the numbers and locations you submit to calculate a result.",
    "<p>The application does not save calculation inputs or results. It uses temporary IP counters to limit requests and stores daily totals. Hosting providers may process IP addresses and request metadata in their own logs.</p><p>Do not submit names, account numbers or exact street addresses. Your AI client may store conversations. External calculator links include the tool name for attribution. Their own policies apply.</p>",
  );
  page(
    "/terms",
    "Terms of use",
    "Use Calculator MCP for planning and comparison.",
    "<p>Estimates depend on your inputs, assumptions and date coverage. Check official rates and professional advice before filing taxes or making a financial commitment. Freight estimates are not binding quotes.</p><p>Respect request limits. Tools and datasets may change or become unavailable.</p>",
  );
  app.get("/robots.txt", (_, res) =>
    res
      .type("text")
      .send(
        "User-agent: *\nAllow: /\nDisallow: /mcp\nSitemap: " +
          origin +
          "/sitemap.xml\n",
      ),
  );
  app.get("/sitemap.xml", (_, res) =>
    res
      .type("application/xml")
      .send(
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          paths
            .map((path) => "<url><loc>" + origin + path + "</loc></url>")
            .join("") +
          "</urlset>",
      ),
  );
}
