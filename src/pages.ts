import { outcomes } from "./tools.js";
import { calculatorForm, install } from "./widgets.js";
import { library, csv } from "./library.js";
import { discovery } from "./discovery.js";
import { examples } from "./examples.js";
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
  discovery(app, origin);
  const reading = library(origin);
  app.get("/research/paychecks-2026.csv", (_, res) =>
    res.type("text/csv").send(csv),
  );
  const list = Object.entries(guides)
    .map(
      ([key, [label]]) =>
        '<a href="' + toolPath(key) + '">' + escape(label) + "</a>",
    )
    .join("");
  const repo = "https://github.com/rizwantedx-dot/calculator-mcp-server";
  const navigation = `<header class="mast"><a class="brand" href="/"><img src="/icon.svg" alt="" width="30" height="30">Calculator MCP</a><nav aria-label="Main"><a href="/#connect">Connect</a><a href="/#library">Calculators</a><a href="/#methods">Methods</a><a class="journal" href="/blog/">Blog</a><a class="agent-nav" href="/agents/">Developers</a><a class="repo" href="${repo}" target="_blank" rel="noopener">GitHub ↗</a></nav></header>`;
  const meta = (path: string, title: string, desc: string) => {
    const url = origin + path,
      root = origin + "/",
      key = Object.keys(guides).find((k) => toolPath(k) === path);
    const graph: object[] = [
      {
        "@type": "WebSite",
        "@id": root + "#site",
        name: brand,
        url: root,
        publisher: { "@id": root + "#org" },
      },
      {
        "@type": "Organization",
        "@id": root + "#org",
        name: brand,
        url: root,
        logo: origin + "/icon.svg",
        sameAs: [repo],
      },
      {
        "@type": path === "/" ? "CollectionPage" : "WebPage",
        "@id": url + "#page",
        name: title,
        url,
        description: desc,
        inLanguage: "en",
        isPartOf: { "@id": root + "#site" },
        ...(key
          ? {
              breadcrumb: { "@id": url + "#trail" },
              citation: guides[key].slice(4),
              about: guides[key][0],
            }
          : {}),
      },
    ];
    if (path === "/") {
      graph.push(
        {
          "@type": "SoftwareApplication",
          "@id": root + "#server",
          name: brand,
          url: root,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Cross-platform",
          softwareVersion: version,
          description: desc,
          sameAs: repo,
          featureList: Object.values(guides).map((g) => g[0]),
        },
        {
          "@type": "ItemList",
          name: "Calculator MCP tools",
          itemListElement: Object.keys(guides).map((k, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: guides[k][0],
            url: origin + toolPath(k),
          })),
        },
      );
    }
    if (key)
      graph.push({
        "@type": "WebApplication",
        "@id": url + "#app",
        name: guides[key][0],
        url,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        publisher: { "@id": root + "#org" },
      });
    if (key)
      graph.push({
        "@type": "BreadcrumbList",
        "@id": url + "#trail",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: brand, item: root },
          { "@type": "ListItem", position: 2, name: guides[key][0], item: url },
        ],
      });
    const json = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": graph,
    }).replaceAll("<", "\\u003c");
    return `<script defer src="/metrics.js"></script><link rel="alternate" type="application/json" title="Calculator MCP tool catalog" href="/agents.json"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="Calculator MCP"><meta property="og:title" content="${escape(title)}"><meta property="og:url" content="${url}"><meta property="og:description" content="${escape(desc)}"><meta property="og:image" content="${origin}/share.png"><meta property="og:image:alt" content="Calculator MCP — thirteen calculators for AI assistants"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${json}</script>`;
  };
  const tools: Record<string, [string, string, string]> = {
    west_virginia_paycheck: [
      "Paychecks",
      "wvpaycheckcalculator.com",
      "Estimate single-filer pay with Charleston service fees.",
    ],
    new_jersey_paycheck: [
      "Paychecks",
      "calculatormcp.store/tools/new-jersey-paycheck",
      "Estimate pay with New Jersey worker contributions.",
    ],
    claude_token_cost: [
      "Developer",
      "calculatormcp.store/tools/claude-token-cost",
      "Price Claude API input, output and cached tokens.",
    ],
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
    const url = new URL(
      "https://" + tools[key][1] + (tools[key][1].includes("/") ? "" : "/"),
    );
    if (key === "ohio_sales_tax_reverse")
      url.searchParams.set("mode", "reverse");
    url.searchParams.set("utm_source", "calculator_mcp");
    url.searchParams.set("utm_medium", "referral");
    url.searchParams.set("utm_campaign", key);
    return escape(url.href);
  };
  const icons: Record<string, string> = {
    Developer: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
    Tax: "M4 20 20 4 M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M21 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    Paychecks: "M3 6h18v13H3z M6 10h5 M6 14h3 M16 10v5 M14 12h4",
    Finance: "M3 19V5 M3 19h18 M6 14l5-5 4 3 6-8 M16 4h5v5",
    Property: "M2 11l10-8 10 8 M5 9v12h14V9 M10 21v-7h4v7",
    Transport:
      "M4 16H2V6h12v10H9 M14 9h4l4 4v3h-2 M14 16h1 M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M20 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  };
  const keywords: Record<string, string> = {
    west_virginia_paycheck: "WV Charleston payroll",
    new_jersey_paycheck: "NJ pay payroll",
    claude_token_cost: "Anthropic AI price API cost",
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
        `<article id="${key}" data-outcome="${escape(key === "debt_yield" ? "8% debt yield" : outcomes[key])}" data-keywords="${keywords[key]}" data-group="${group}"><div class="label"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[group]}"/></svg>${group}</div><h3>${escape(guides[key][0])}</h3><p>${escape(desc)}</p><small>${new URL("https://" + site).hostname.replace(/^www\./, "")}</small><div class="row"><button data-example="${escape(questions[key])}">Use in AI ↗</button><a href="${toolPath(key)}">Method</a><a class="open" href="${link(key)}" target="_blank" rel="noopener noreferrer">Calculator ↗</a></div></article>`,
    )
    .join("");
  const render = (playground: string) =>
    index
      .replaceAll("<!--version-->", version)
      .replace("<!--samples-->", JSON.stringify(examples))
      .replace("<!--navigation-->", navigation)
      .replace("<!--endpoint-->", origin + "/mcp")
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
          "Calculator MCP Server | 13 Calculators for AI Assistants",
          "Connect Calculator MCP to ChatGPT, Claude, Codex and other AI assistants. Get thirteen tools for US taxes, payroll, loans, property and shipping. No API key required.",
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
  app.get("/index.html", (_, res) => res.redirect(301, "/"));
  app.get("/", (_, res) => res.type("html").send(home));
  const paths = ["/"];
  for (const item of reading.pages)
    page(item.path, item.title, item.desc, item.body);
  function page(path: string, title: string, desc: string, body: string) {
    paths.push(path);
    const full = title + " | " + brand;
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(full)}</title><meta name="description" content="${escape(desc)}">${meta(path, full, desc)}<link rel="stylesheet" href="/style.css"><link rel="icon" href="/icon.svg"><script src="/reading.js" defer></script></head><body>${navigation}<main class="guide editorial"><div class="crumb"><a href="/">Calculator MCP</a> / ${escape(title)}</div><h1>${escape(title)}</h1><p>${escape(desc)}</p>${body}<footer><a href="/#methods">All methods</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></footer></main></body></html>`;
    app.get(path, (req, res) =>
      req.path !== path ? res.redirect(301, path) : res.type("html").send(html),
    );
  }
  const searchTitles: Record<string, string> = {
    west_virginia_paycheck: "West Virginia Paycheck Calculator 2026",
    new_jersey_paycheck: "New Jersey Paycheck Calculator 2026",
    maryland_paycheck: "Maryland Paycheck Calculator by County 2026",
    kentucky_paycheck: "Kentucky Paycheck Calculator 2026",
    ohio_sales_tax: "Ohio Sales Tax Calculator by ZIP or County",
    ohio_sales_tax_reverse: "Reverse Ohio Sales Tax Calculator",
    lease_vs_buy_car: "Lease vs. Buy Car Calculator",
    boat_shipping_estimate: "Boat Shipping Cost Calculator",
    roof_square_footage: "Roof Square Footage and Shingle Calculator",
    square_foot_price: "Price per Square Foot Calculator",
    debt_yield: "Debt Yield Calculator and Formula",
    blended_rate: "Blended Interest Rate Calculator",
    claude_token_cost: "Claude API Token Cost Calculator",
  };
  for (const [key, [title, method, example, limits, ...urls]] of Object.entries(
    guides,
  )) {
    const inline = key === "new_jersey_paycheck" || key === "claude_token_cost";
    page(
      toolPath(key),
      searchTitles[key] ?? title,
      tools[key][2] +
        " See the formula, a worked example and a prompt for your AI assistant.",
      `${calculatorForm(key)}<h2>How it works</h2><p>${escape(method)}</p><section><h2>Worked example</h2><p>${escape(example)}</p>${inline ? "" : `<a href="${link(key)}">Open full calculator ↗</a>`} · <a href="/#${key}">Find in directory</a></section><h2>Try this in your AI assistant</h2><blockquote>${escape(questions[key])}</blockquote><a href="/#connect">Connect Calculator MCP →</a>${install(origin)}<h2>What to check</h2><p>${escape(limits)}</p><h2>Sources</h2><ul>${urls.map((url) => '<li><a href="' + escape(url) + '">' + new URL(url).hostname + "</a></li>").join("")}</ul><h2>Related resources</h2><ul>${
        key === "claude_token_cost"
          ? '<li><a href="/agents/">Call the token cost calculator from an agent</a></li><li><a href="/guides/how-to-add-mcp-server-to-claude/">Connect Calculator MCP to Claude</a></li>'
          : Object.keys(tools)
              .filter((k) => k !== key && tools[k][0] === tools[key][0])
              .map(
                (k) =>
                  `<li><a href="${toolPath(k)}">${escape(guides[k][0])}</a></li>`,
              )
              .join("")
      }</ul><p>Calculator MCP · Method v${version} · Reviewed December ${["west_virginia_paycheck", "new_jersey_paycheck", "claude_token_cost"].includes(key) ? 15 : 14}, 2026</p><p>Use this page to cite the calculation method. It contains no saved user inputs or personalized results.</p>${reading.related(key)}`,
    );
  }
  page(
    "/tools/",
    "All calculators",
    "Every Calculator MCP calculator, grouped by topic, with its formula, worked example and sources.",
    [...new Set(Object.values(tools).map((t) => t[0]))]
      .map(
        (group) =>
          `<h2>${escape(group)}</h2><ul>${Object.keys(tools)
            .filter((k) => tools[k][0] === group)
            .map(
              (k) =>
                `<li><a href="${toolPath(k)}">${escape(searchTitles[k] ?? guides[k][0])}</a> — ${escape(tools[k][2])}</li>`,
            )
            .join("")}</ul>`,
      )
      .join(""),
  );
  page(
    "/changelog/",
    "Calculator MCP changelog",
    "Release history, compatibility notes and calculation coverage.",
    `<h2>0.7.1 · 15 December 2026</h2><p>Agents can <a href="/agents/tools.json">choose a calculator</a> before loading its schema. Added <a href="https://github.com/rizwantedx-dot/calculator-mcp-server/tree/main/integrations">plugin packages, clients and workflows</a> and clarified tool selection.</p><h2>0.7.0 · 15 December 2026</h2><p>Added West Virginia and New Jersey single-filer estimates, Claude API token costs, REST and OpenAPI access, worked examples and installation shortcuts. The original ten tools retain their inputs and calculation rules. Referral tags have changed. See <a href="/privacy">usage logging</a>.</p><p><a href="/agents/">Agent quick start</a> · <a href="/openapi.json">OpenAPI</a></p><h2>0.6.0 · 14 December 2026</h2><p>Ten calculators using Streamable HTTP and local stdio, with method references, data sources and example prompts.</p>`,
  );
  page(
    "/privacy",
    "Privacy",
    "Calculator MCP processes the numbers and locations you submit to calculate a result.",
    '<p>The application does not save calculation inputs or results. It uses temporary IP counters to limit requests and keeps up to 90 days of tool activity (UTC time, calculator, channel, client software and version, outcome) and daily website counts (page, action, selection and screen size category). We skip website statistics when Global Privacy Control or Do Not Track is enabled. Optional Google Analytics uses cookies to measure visits and interactions. We exclude calculator fields, prompts and search text.</p><button id="change-analytics">Analytics preferences</button><p> Hosting providers may process IP addresses and request metadata in their own logs.</p><p>Do not submit names, account numbers or exact street addresses. Your AI client may store conversations. External calculator links include the tool name for attribution. Their own policies apply.</p>',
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
  return paths;
}
