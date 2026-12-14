import { destinations, zipAreas, fresh, ohioRange } from "./coverage.js";
import { questions } from "./assistant.js";
import type { Express } from "express";
import { readFileSync, existsSync } from "node:fs";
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
  const tools: Record<string, [string, string, string]> = {
    ohio_sales_tax: [
      "Tax",
      "ohiosalestaxcalculator.com",
      "Find the tax and total for a purchase by ZIP or county.",
    ],
    ohio_sales_tax_reverse: [
      "Tax",
      "ohiosalestaxcalculator.com",
      "Work backward from a receipt to the price before tax.",
    ],
    maryland_paycheck: [
      "Paychecks",
      "marylandsalarycalculator.com",
      "Estimate take-home pay with state and county deductions.",
    ],
    kentucky_paycheck: [
      "Paychecks",
      "kentuckypaycheckcalculator.com",
      "Enter a local occupational rate to estimate net wages.",
    ],
    lease_vs_buy_car: [
      "Transport",
      "leasevsbuycarcalculator.com",
      "Compare lease payments with ownership costs and resale equity.",
    ],
    boat_shipping_estimate: [
      "Transport",
      "www.boatshippingcostcalculator.org",
      "Check a seasonal freight range or plan a custom route on the site.",
    ],
    roof_square_footage: [
      "Property",
      "www.roofsquarefootagecalculator.com",
      "Turn roof dimensions and pitch into area and shingle bundles.",
    ],
    square_foot_price: [
      "Property",
      "www.squarefootpricecalculator.com",
      "Compare property prices by area or estimate a total price.",
    ],
    debt_yield: [
      "Finance",
      "debtyieldcalculation.com",
      "Check a commercial loan against annual operating income.",
    ],
    blended_rate: [
      "Finance",
      "blendedratecalculator.net",
      "Combine loan balances into one weighted interest rate.",
    ],
  };
  const link = (key: string) => {
    const url = new URL("https://" + tools[key][1] + "/");
    if (key === "ohio_sales_tax_reverse")
      url.searchParams.set("mode", "reverse");
    url.searchParams.set("utm_source", "calculator_mcp");
    url.searchParams.set("utm_medium", "referral");
    url.searchParams.set("utm_campaign", key);
    return escape(url.href);
  };
  const icons: Record<string, string> = {
    Tax: "M4 20 20 4 M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M21 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    Paychecks: "M3 6h18v13H3z M6 10h5 M6 14h3 M16 10v5 M14 12h4",
    Finance: "M3 19V5 M3 19h18 M6 14l5-5 4 3 6-8 M16 4h5v5",
    Property: "M2 11l10-8 10 8 M5 9v12h14V9 M10 21v-7h4v7",
    Transport:
      "M4 16H2V6h12v10H9 M14 9h4l4 4v3h-2 M14 16h1 M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M20 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  };
  const keywords: Record<string, string> = {
    ohio_sales_tax: "OH purchase checkout discount quantity",
    ohio_sales_tax_reverse: "OH reverse tax included receipt",
    maryland_paycheck: "MD salary payroll hourly wages",
    kentucky_paycheck: "KY salary payroll hourly wages",
    lease_vs_buy_car: "auto finance vehicle mileage",
    boat_shipping_estimate: "transport boat freight marina map route",
    roof_square_footage: "shingles roofing overhang bundles",
    square_foot_price: "real estate home sq ft sqft square meters",
    debt_yield: "NOI DSCR LTV property commercial real estate",
    blended_rate: "weighted average refinance APR loans",
  };
  const cards = Object.entries(tools)
    .map(
      ([key, [group, site, desc]]) =>
        `<article id="${key}" data-keywords="${keywords[key]}" data-group="${group}"><div class="label"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[group]}"/></svg>${group}</div><h3>${escape(guides[key][0])}</h3><p>${escape(desc)}</p><small>${site.replace(/^www\./, "")}</small><div class="row"><a class="open" href="${link(key)}" target="_blank" rel="noopener noreferrer">Open calculator ↗</a><button data-example="${escape(questions[key])}">AI prompt</button><a href="${toolPath(key)}">Method</a></div></article>`,
    )
    .join("");
  const render = (playground: string) =>
    index
      .replace("<!--cards-->", cards)
      .replace("<!--playground-->", playground)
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
            ([key, q]) =>
              `<template id="prompt-${key}">${escape(q)}</template>`,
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
  const home = render("");
  if (
    process.env.NODE_ENV !== "production" &&
    existsSync(new URL("../src/playground.html", import.meta.url))
  ) {
    const sandbox = readFileSync(
      new URL("../src/playground.html", import.meta.url),
      "utf8",
    );
    app.get("/playground", (_, res) => res.type("html").send(render(sandbox)));
  }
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
      `<section><h2>Worked example</h2><p>${escape(example)}</p><a href="${link(key)}">Open full calculator ↗</a> · <a href="/#${key}">Find in directory</a></section><h2>What to check</h2><p>${escape(limits)}</p><h2>Sources</h2><ul>${urls.map((url) => '<li><a href="' + escape(url) + '">' + new URL(url).hostname + "</a></li>").join("")}</ul><p>Calculator MCP · Method v${version} · Reviewed December 14, 2026</p><p>Use this page to cite the calculation method. It contains no saved user inputs or personalized results.</p>`,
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
