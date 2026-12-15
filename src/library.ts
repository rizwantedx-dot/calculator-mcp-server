import { readFileSync } from "node:fs";
import { guides, toolPath } from "./catalog.js";
import { questions } from "./assistant.js";
import { examples } from "./examples.js";
export const date = "2026-12-15";
const study = "/research/baltimore-louisville-take-home-pay/";
export const pay = [
  [40000, 31462.8, 32157.6, 33120.7],
  [60000, 45942.8, 47087.6, 48367.9],
  [100000, 71552.8, 73597.6, 75333.1],
];
export const csv =
  "gross_usd,baltimore_city_md_net_usd,louisville_ky_net_usd,louisville_minus_baltimore_usd,charleston_wv_net_usd,charleston_minus_baltimore_usd\r\n" +
  pay
    .map(([g, b, l, w]) =>
      [
        g,
        b.toFixed(2),
        l.toFixed(2),
        (l - b).toFixed(2),
        w.toFixed(2),
        (w - b).toFixed(2),
      ].join(","),
    )
    .join("\r\n") +
  "\r\n";
const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const code = (s: string, label = "Copy") =>
  `<div class="snippet"><pre>${s.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</pre><button data-clip>${label}</button></div>`;
const prompt = (k: string) =>
  code(
    "Use Calculator MCP. " +
      questions[k] +
      " Show the inputs, assumptions and method link.",
    "Copy prompt",
  );
const tool = (k: string) => `<a href="${toolPath(k)}">${guides[k][0]}</a>`;
const table = (rows: string[][]) =>
  `<div class="scrollbox" tabindex="0"><table><thead><tr>${rows[0].map((x) => "<th scope=col>" + x + "</th>").join("")}</tr></thead><tbody>${rows
    .slice(1)
    .map(
      ([x, ...r]) =>
        "<tr><th scope=row>" +
        x +
        "</th>" +
        r.map((v) => "<td>" + v + "</td>").join("") +
        "</tr>",
    )
    .join("")}</tbody></table></div>`;
export function library(origin: string) {
  const endpoint = origin + "/mcp";
  const connect = `<aside class="join"><strong>Connect Calculator MCP</strong><p>No Calculator MCP account or API key required. Your assistant may limit custom connections.</p>${code(endpoint, "Copy the server URL")}<a href="/#connect">Choose your assistant →</a></aside>`;
  const pillars = [
    [
      "setup-guides",
      "Setup guides",
      "Connect an assistant, run a known calculation and check that it actually used the tool.",
    ],
    [
      "mcp-lists",
      "MCP lists and comparisons",
      "Three remote servers tested on the same day. See which ones look up documentation and which one computes a result.",
    ],
    [
      "use-cases",
      "Calculators at work",
      "Practical workflows for estimators, agents, brokers and finance teams. Copy a question and check the answer against a baseline.",
    ],
    [
      "tutorials",
      "Tool tutorials and data",
      "Explore the inputs behind a calculation. Reproduce a published number, then change one assumption at a time.",
    ],
  ];
  const pillar = (i: number) => "/blog/" + pillars[i][0] + "/";
  const posts: {
    path: string;
    title: string;
    desc: string;
    body: string;
    keys: string[];
    group: number;
    steps?: string[];
  }[] = [];
  const add = (
    group: number,
    path: string,
    title: string,
    desc: string,
    keys: string[],
    body: string,
    steps?: string[],
  ) => posts.push({ group, path, title, desc, keys, body, steps });
  const clients = [
    [
      "Cursor",
      "cursor-mcp-servers",
      "Cursor MCP servers",
      "debt_yield",
      "8%",
      "https://cursor.com/docs/context/mcp",
      "Open the project where you want to use the calculator. A project configuration makes the connection available while you work in that repository. For a private experiment, start with an empty folder so you can review exactly what the editor reads.",
      "Open or create .cursor/mcp.json in the project root. If it already contains mcpServers, add calculator-mcp inside that object. A second block with the same key can hide your other servers. Keep commas between entries and leave the final entry without a trailing comma.",
      "Save the file. Open Cursor Settings and locate the MCP tools list. Approve the new entry after checking its address. Start a fresh Agent chat in that project and enable the calculator tools for the session.",
      "If the entry is missing, check that .cursor is inside the folder you opened. In a multi-root workspace, confirm which project owns the configuration. If the entry appears twice, inspect both the user and project configuration before editing either.",
      "The denominator is the loan balance. As a check, add a property value of $2 million to the prompt. That gives a 75% loan-to-value ratio while debt yield stays at 8%. If you see 6%, the calculation has used property value instead of debt.",
    ],
    [
      "Claude",
      "how-to-add-mcp-server-to-claude",
      "How to add an MCP server to Claude",
      "blended_rate",
      "6%",
      "https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities",
      "Use the Connectors menu in Claude for a hosted calculation. Claude Code has its own command-line setup. Adding the server in a terminal does not establish that a separate web conversation can use it.",
      "Open Customize → Connectors → Add → Custom → Web. Enter Calculator MCP as the display name and paste the HTTPS address from this page. Leave optional authentication details empty. The connector needs a public URL reachable from Claude, so a localhost address on your laptop will not work here.",
      "Save the connector, review the requested tools and enable it in a new conversation. In a managed workspace, an administrator may need to add it first. Ask whether your account can use custom connectors before trying another installation method.",
      "If the connector is saved but absent in a conversation, check both the current workspace and the conversation’s tool selection. A personal connection may be unavailable when you switch into a team workspace. Reopen the conversation after enabling the connector.",
      "Weight each rate by the balance it applies to. The two loans generate $10,000 and $8,000 of simple annual interest. Divide $18,000 by the $300,000 combined balance. A plain average of 5% and 8% would give 6.5%, overstating annual interest by $1,500.",
    ],
    [
      "ChatGPT",
      "chatgpt-mcp-server",
      "ChatGPT MCP server setup",
      "square_foot_price",
      "$200 per square foot",
      "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
      "Start in ChatGPT on the web. Use this workflow when you want to invoke a calculator inside a conversation. Pasting an address into an ordinary message gives the model text to read but does not install an app.",
      "Go to Plugins → + → Add custom MCP server. In the older interface, use Settings → Apps → Create. Name the app Calculator MCP. Paste the full server address and select No authentication. Confirm that you recognize the domain before approving access.",
      "Read the risk warning and check the permissions before choosing Create as a plugin. Review the discovered tools and open a fresh chat. Choose Calculator MCP from the available apps or tools. If your organization manages the workspace, check whether a workspace administrator needs to publish or enable the app for you.",
      "If Create is missing, check your current workspace and whether custom apps are allowed. The public calculator needs no key, but access to custom apps depends on ChatGPT. If the app appears and a calculation fails, try the small example below before adding more context.",
      "Divide the listing price by the measured living area. The city is useful for a comparison, but it should never change the unit price. Repeat the request with 2,000 square feet and the same price. The new answer should be $180 per square foot.",
    ],
  ];
  for (const [
    name,
    slug,
    title,
    k,
    result,
    docs,
    intro,
    one,
    two,
    fix,
    check,
  ] of clients) {
    const id = name.toLowerCase();
    const config = JSON.stringify(
      { mcpServers: { "calculator-mcp": { url: endpoint } } },
      null,
      2,
    );
    const steps = [
      one,
      two,
      "Run the sample prompt and inspect the " +
        k +
        " tool call. Expect " +
        result +
        ".",
    ];
    add(
      0,
      "/guides/" + slug + "/",
      title + " — connect and test Calculator MCP",
      `Set up Calculator MCP in ${name} with one hosted URL. Run a ${guides[k][0].toLowerCase()} example and check for ${result}.`,
      [k],
      `<p>${intro}</p><nav class="jump"><a href="#setup">Setup</a><a href="#test">Test</a><a href="#fix">Troubleshooting</a></nav>
 <h2 id="setup">1. Add the server in ${name}</h2><p>${one}</p>${id === "cursor" ? code(config, "Copy configuration") : code(endpoint, "Copy address")}<p>${two}</p>
 <p><a href="/#connect-${id}">Open the ${name} setup panel →</a> · <a href="${docs}">Official ${name} instructions ↗</a></p>
 <h2 id="test">2. Run a calculation you can verify</h2>${prompt(k)}
 <p>Look for a call to <code>${k}</code>. The expected answer is <strong>${result}</strong>. ${check}</p>
 <p>Expand the tool activity if your client displays it. Compare the values you supplied with the arguments sent to the server. A plausible answer by itself cannot establish that the connection worked. An assistant can solve a small example without calling a tool.</p>
 ${id === "cursor" ? "<h3>Keep a reusable check in your project</h3><p>Write the sample as a test case in your project notes. Record the two input fields <code>net_operating_income</code> and <code>loan_amount</code> alongside the expected <code>debt_yield_percent</code>. If your code stores rates as fractions, convert the returned 8 to 0.08 exactly once. Formatting 8 directly as a fractional percentage produces 800%.</p>" : id === "claude" ? "<h3>Ask Claude to check a refinance</h3><p>Keep the $300,000 principal and ask for annual interest at a flat 5.5%. The result should be $16,500. Against $18,000 in the original example, the annual saving is $1,500 before fees. A $3,000 fee takes two years to recover if balances remain constant. Ask Claude to distinguish that simplified calculation from a full amortization schedule.</p>" : "<h3>Compare two listings in one chat</h3><p>Ask ChatGPT to add a second listing at $390,000 for 2,000 square feet. The second home costs $30,000 more overall but $5 less per square foot. Request separate columns for purchase price, area and unit price. This makes it easy to spot when a comparison uses gross floor area for one home and living area for the other.</p>"}
 <h2>3. Check the returned evidence</h2>
 <p>Ask ${name} to show the calculation breakdown and the source it used. Open the ${tool(k)} method page. Compare the units in the worked example with your own inputs before reusing the result. The method link describes the calculation and contains no saved copy of your question.</p>
 <p>For a second test, keep the original question in the chat and change just one number. Ask for both scenarios in a table with a column for the difference. Check that the second call carries over all unchanged inputs. This catches cases where an assistant silently drops a balance, changes the time period or rounds an intermediate result.</p>
 <h2 id="fix">If ${name} cannot reach the tools</h2><p>${fix}</p>
 ${table([
   ["Symptom", "Next check"],
   [
     "Browser shows 405",
     "The endpoint expects MCP requests. Open the <a href='/health'>health check</a> for browser access.",
   ],
   [
     "Server is reachable but no tools appear",
     "Check the URL ends in /mcp. Reconnect and refresh the tool list. A working website alone does not test the client connection.",
   ],
   [
     "Tool asks a question",
     "Read the missing input request and supply the exact value. Do not substitute zero for an unknown amount.",
   ],
   [
     "Request limit reached",
     "Pause before retrying. Avoid repeatedly asking the assistant to reconnect.",
   ],
 ])}
 <h2>What does ${name} send?</h2><p>The hosted tool receives the arguments selected by your assistant. Use sample data during setup. When working with a real scenario, send only the figures needed for the calculation. Omit names, account numbers, street addresses and files containing client records. Your assistant and hosting provider may apply separate retention policies.</p>
 <p>When a team needs to reproduce your work, share the inputs, the returned units and the method version together. A link alone cannot recreate your result. Check the <a href="/privacy">privacy notes</a> before processing sensitive work. For development on your own machine, see the <a href="https://github.com/rizwantedx-dot/calculator-mcp-server#local-setup">local setup guide</a>.</p>
 <p class="fine">The sample calculation was checked against the server. The instructions describe the client workflow. Availability and menu names can vary by account.</p>`,
      steps,
    );
  }

  const payroll = (md: boolean, gross_pay: number) => ({
    gross_pay,
    income_frequency: "annual",
    pay_frequency: "annual",
    filing_status: "single",
    tax_year: 2026,
    ...(md
      ? { county: "Baltimore City", allowances: 0 }
      : { occupational_tax_percent: 2.2 }),
  });
  add(
    3,
    study,
    "One $60,000 salary, three paychecks",
    "In this 2026 model, annual take-home pay is $48,367.90 in Charleston, WV, $47,087.60 in Louisville and $45,942.80 in Baltimore City. The largest difference is $2,425.10 a year.",
    ["maryland_paycheck", "kentucky_paycheck", "west_virginia_paycheck"],
    `<h2 id="results">Compare three salaries</h2><p>Choose a gross salary to see the annual gap. Each point is a separate run of all three payroll tools. No values are interpolated.</p>
 <label for="salary">Annual gross pay</label> <select id="salary">${pay.map(([g, b, l, w]) => `<option data-gap="${usd(w - b)}" data-wv="${usd(w)}" data-md="${usd(b)}" data-ky="${usd(l)}" ${g === 60000 ? "selected" : ""}>${usd(g)}</option>`).join("")}</select>
 <div class="finding" aria-live="polite"><strong id="difference">$2,425.10</strong> more per year in Charleston than Baltimore City<p>Charleston <b id="wv">$48,367.90</b> · Louisville <b id="ky">$47,087.60</b> · Baltimore City <b id="md">$45,942.80</b></p></div>
 ${table([["Gross", "Baltimore City", "Louisville", "Charleston", "WV minus MD"], ...pay.map(([g, b, l, w]) => [g, b, l, w, w - b].map(usd))])}
 <a href="/research/paychecks-2026.csv" download>Download the data (CSV) ↓</a>
 <figure class="gaps"><figcaption>Charleston minus Baltimore City by salary</figcaption>${pay.map(([g, b, l, w]) => `<label>${usd(g)} <meter min="0" max="4000" value="${(w - b).toFixed(2)}"></meter> ${usd(w - b)}</label>`).join("")}</figure>
 <h2>What explains the $2,425.10 gap?</h2><p>In Charleston, one $2,000 exemption leaves $58,000 of taxable income. State tax is $1,866.10 and the city service fee is $3 for each of 52 applicable weeks. Baltimore City local tax exceeds that $156 fee by $1,655.20, about 68% of the gap. The remaining $769.90 comes from state tax. These cases use different state exemption rules and compare specific workers, not equivalent tax elections.</p>
 <h3>Charleston inputs</h3>${code(JSON.stringify(examples.west_virginia_paycheck, null, 2), "Copy WV inputs")}
 <h2 id="breakdown">Louisville versus Baltimore City · $95.40 a month</h2>
 <p>All three runs subtract $5,020 in federal withholding, $3,720 in Social Security and $870 in Medicare. That leaves $50,390 before state and local withholding. The monthly difference is the annual difference divided by twelve.</p>
 ${table([
   ["At $60,000", "Baltimore City", "Louisville", "Difference"],
   ["State", "$2,636.00", "$1,982.40", "$653.60"],
   ["Local", "$1,811.20", "$1,320.00", "$491.20"],
   ["Combined", "$4,447.20", "$3,302.40", "$1,144.80"],
 ])}
 <p>The state component accounts for about 57% of this two-city gap. The local calculations use different bases. The Baltimore City model applies 3.2% to $56,600 after a $3,400 deduction. The Louisville scenario applies an assumed 2.20% occupational rate to the full $60,000.</p>
 <h2 id="method">How to reproduce the estimates</h2><p>Use a single filer with one job, no other income, no credits, no elective deductions and no extra withholding. The Maryland case uses zero allowances and no FAMLI contribution. The Kentucky case assumes a Louisville resident working in Jefferson County. Confirm your occupational rate with payroll before applying this scenario.</p>
 <p>These are annualized withholding estimates for tax year 2026, not final tax bills or a cost-of-living comparison. The model omits benefits and differences in housing costs. All three estimates use the same gross wages. Change gross_pay to 40000 or 100000 to reproduce the other rows.</p>
 ${[true, false].map((md) => `<h3>${tool(md ? "maryland_paycheck" : "kentucky_paycheck")}</h3>${code(JSON.stringify(payroll(md, 60000), null, 2), "Copy inputs")}`).join("")}
 <h2>Sources and citation</h2><p>See the linked tool pages for payroll sources and formulas. The local Kentucky rate is a scenario input. The study compares three specific cases and cannot establish a statewide average.</p>
 ${code("Calculator MCP. One $60,000 salary, three paychecks. 15 December 2026. " + origin + study, "Copy citation")}`,
  );
  add(
    3,
    "/blog/debt-yield-explained/",
    "Debt yield explained with a $1.5 million loan",
    "A property generating $120,000 of annual net operating income has an 8% debt yield on a $1.5 million loan. Here is how to work backward from a lender’s target.",
    ["debt_yield"],
    `<h2>Start with annual income</h2><p>Subtract operating expenses from property revenue before loan payments. If the property earns $15,000 a month and costs $5,000 a month to operate, monthly net operating income is $10,000. Multiply by twelve to get $120,000. Using one month alone would understate yield by a factor of twelve.</p>
 <h2>Keep the denominator straight</h2><p>Divide annual net operating income by the outstanding loan and multiply by 100. A $2 million valuation would give a 6% capitalization rate and a 75% loan-to-value ratio. Neither replaces the 8% debt yield.</p>
 ${table([
   ["Loan", "Annual NOI", "Debt yield"],
   ["$1,200,000", "$120,000", "10%"],
   ["$1,500,000", "$120,000", "8%"],
   ["$2,000,000", "$120,000", "6%"],
 ])}
 <h2>Work backward from a target</h2><p>At a target of 10%, divide $120,000 by 0.10. The resulting $1.2 million is $300,000 below the proposed loan. Alternatively, the original loan requires $150,000 in annual income. A lender can apply other limits, including coverage and valuation tests.</p>${prompt("debt_yield")}`,
  );
  add(
    3,
    "/blog/ohio-sales-tax-included/",
    "How to separate Ohio sales tax from a receipt",
    "A $108 tax-inclusive receipt at an assumed 8% rate has $8 of tax. Multiplying the receipt by 8% would overstate it by 64 cents.",
    ["ohio_sales_tax", "ohio_sales_tax_reverse"],
    `<h2>Which amount did you start with?</h2><p>When the amount already includes tax, divide by one plus the decimal rate. For this example $108 ÷ 1.08 gives a $100 taxable base. Subtract $100 from $108 to isolate the $8 tax. Multiplying $108 by 0.08 instead includes tax on the tax.</p>
 ${table([
   ["Known value", "Calculation", "Result"],
   ["$100 before tax", "100 × 1.08", "$108 total"],
   ["$108 including tax", "108 ÷ 1.08", "$100 before tax"],
   ["$108 before tax", "108 × 1.08", "$116.64 total"],
 ])}
 <h2>Check a real receipt</h2><p>Choose the purchase date and confirm the applicable county and district. ZIP boundaries can cross jurisdictions. Separate exempt items and items with different rates before working backward. A receipt that rounds each line may differ by a cent from a calculation on the whole basket.</p><p>Try the dated example below. Check the returned jurisdiction, rate and source before reusing the result for another purchase.</p>${prompt("ohio_sales_tax_reverse")}`,
  );
  const comparison = `<h2>Which server should handle the question?</h2><p>We sent one read-only request to each hosted endpoint on 15 December 2026 using the MCP SDK. We operate Calculator MCP. These tests cover discovery and the specific calls below. They do not measure uptime or performance in a particular assistant.</p>
 ${table([
   ["Server", "Test input", "Observed response"],
   [
     "<a href='https://learn.microsoft.com/api/mcp'>Microsoft Learn</a>",
     "Excel PMT function",
     "WorksheetFunction.Pmt documentation",
   ],
   [
     "<a href='https://docs.mcp.cloudflare.com/mcp'>Cloudflare Docs</a>",
     "DNS MX records",
     "MX/Inline deployment guide",
   ],
   [
     tool("debt_yield"),
     "$120,000 annual NOI and $1.5M balance",
     "8% debt yield",
   ],
 ])}
 <h2>Try a finance workflow</h2><p>Use Microsoft Learn’s <code>microsoft_docs_search</code> to look up how a spreadsheet calculates a fixed loan payment. Write down the payment frequency and confirm that the rate uses the same period. A reference search does not calculate your property’s debt yield. For that, pass annual income and the balance to <code>debt_yield</code>.</p>
 <h2>Where documentation search falls short</h2><p>Cloudflare’s <code>search_cloudflare_documentation</code> returned an email security deployment guide for our broad query. It could explain an MX setup, but could not establish which records our own domain currently publishes. Use a DNS lookup to check the configuration. Pick a server based on what it can observe and the evidence it returns.</p>${prompt("debt_yield")}`;
  const workflows = [
    [
      "Roofing contractors",
      "roof_square_footage",
      "Quote a uniform roof",
      "45 bundles",
      "A 40 × 30 ft footprint gives 1,200 ft². A 6:12 pitch multiplies this by about 1.118. With 10% waste, divide 1,475.8 ft² by 100 and multiply by three bundles per square. Round up once. Include overhangs in the dimensions and measure complex sections separately.",
    ],
    [
      "Real estate agents",
      "square_foot_price",
      "Compare listing prices",
      "$200 per ft²",
      "Divide $360,000 by 1,800 ft². A second property at $390,000 and 2,000 ft² costs $195 per ft² despite its higher asking price. Compare the same area definition on both listings and exclude garages if the other property reports living area only.",
    ],
    [
      "Boat brokers",
      "boat_shipping_estimate",
      "Screen a shipping route",
      "$515 to $772",
      "Check the direction and season before quoting a range. The Miami to Tampa example covers 239 miles. Confirm the beam, trailer and pickup access before requesting a carrier quote. A route estimate cannot confirm availability or permits.",
    ],
    [
      "Car dealers",
      "lease_vs_buy_car",
      "Compare matched terms",
      "Buying saves $1,543.14 in this model",
      "Compare both options at month 36. The lease payments and down payment total $15,500. The purchase still has a loan balance, so subtract that from estimated resale value before crediting equity. Rerun with a lower resale value to see whether the decision changes.",
    ],
    [
      "Accountants",
      "blended_rate",
      "Check a portfolio rate",
      "6%",
      "The larger balance has twice the weight. Combine $10,000 and $8,000 in annual interest before dividing by $300,000. When evaluating a refinance, compare fees and remaining terms separately.",
    ],
    [
      "Ohio sellers",
      "ohio_sales_tax_reverse",
      "Reconcile a receipt",
      "$100 before tax",
      "Start with the amount including tax. Separate exempt items first. Confirm jurisdiction and date, then compare the recovered tax against the original invoice.",
    ],
    [
      "Payroll teams",
      "maryland_paycheck",
      "Check the pay interval",
      "$1,906.26 biweekly",
      "At $65,000 a year, 26 equal paychecks start at $2,500 gross. A semimonthly schedule has 24 paychecks. Confirm the pay interval and residence before comparing deductions.",
    ],
  ];
  const cases =
    `<h2>Choose a workflow</h2>` +
    workflows
      .map(
        ([role, k, t, result, p]) =>
          `<details><summary>${role} · ${t}</summary><p>${p}</p><p>Example result · <strong>${result}</strong> · ${tool(k)}</p>${prompt(k)}</details>`,
      )
      .join("");

  const card = (p: (typeof posts)[number]) =>
    `<a class="story" href="${p.path}"><small>${pillars[p.group][1]} · 15 Dec 2026</small><strong>${p.title} ↗</strong><span>${p.desc}</span></a>`;
  const links = (ps: typeof posts) => ps.map(card).join("");
  const pages: { path: string; title: string; desc: string; body: string }[] =
    [];
  function page(path: string, title: string, desc: string, body: string) {
    pages.push({ path, title, desc, body });
  }
  const hub = '<a href="/blog/">All guides and research</a>';
  const tiles = `<div class="tiles">${pillars.map(([slug, label, d], i) => `<a class="story" href="${pillar(i)}"><strong>${label} →</strong><span>${d}</span></a>`).join("")}</div>`;
  page(
    "/blog/",
    "Guides and research",
    "Set up your assistant, explore tested workflows and check the numbers behind the tools.",
    tiles +
      "<h2>Featured study</h2>" +
      card(posts[3]) +
      "<h2>Guides and tutorials</h2>" +
      links(posts.filter((p) => p.path !== study)) +
      '<p><a href="/agents/">Building an agent? Start here →</a></p>' +
      connect,
  );
  pillars.forEach(([, title, desc], i) =>
    page(
      pillar(i),
      title,
      desc,
      hub +
        links(posts.filter((p) => p.group === i)) +
        [
          `<h2>Developer clients</h2>` +
            table([
              ["Client", "Connect", "Check"],
              [
                "Codex",
                "<a href='/#connect-codex'>Copy CLI command</a>",
                "codex mcp list",
              ],
              [
                "Claude Code",
                "<a href='/#connect-claude-code'>Copy command</a>",
                "/mcp",
              ],
              [
                "VS Code",
                "<a href='/#connect-vs-code'>Install or copy JSON</a>",
                "Review tools in chat",
              ],
              [
                "Antigravity",
                "<a href='/#connect-antigravity'>Copy server entry</a>",
                "Reload the MCP manager",
              ],
            ]) +
            prompt("debt_yield"),
          comparison,
          cases,
          '<p><a href="/research/">Research and downloads →</a></p>',
        ][i] +
        connect,
    ),
  );
  page(
    "/research/",
    "Calculator MCP research",
    "Reproducible studies with calculation inputs, effective dates and downloadable data.",
    hub +
      card(posts[3]) +
      '<h2>How we check a study</h2><p>We run the published inputs through all three tools, compare the annual results to the table and check the differences before release. A passing check means the model reproduces the published result. Tax authorities remain the source for current rules.</p><a href="/research/paychecks-2026.csv">Download the payroll dataset ↓</a>',
  );
  for (const post of posts) {
    const { path, title, desc, group, keys, steps } = post;
    const related = posts
      .filter((p) => p !== post)
      .sort((a, b) => Number(b.group === group) - Number(a.group === group))
      .slice(0, 2);
    const data = {
      "@context": "https://schema.org",
      "@type": steps ? "HowTo" : path === study ? "Dataset" : "Article",
      name: title,
      headline: title,
      description: desc,
      datePublished: date,
      url: origin + path,
      author: { "@type": "Organization", name: "Calculator MCP", url: origin },
      step: steps?.map((text) => ({ "@type": "HowToStep", text })),
      distribution:
        path === study
          ? {
              "@type": "DataDownload",
              encodingFormat: "text/csv",
              contentUrl: origin + "/research/paychecks-2026.csv",
            }
          : undefined,
    };
    page(
      path,
      title,
      desc,
      `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script><div class="byline"><a href="${pillar(group)}">${pillars[group][1]}</a> · Calculator MCP · <time datetime="${date}">15 December 2026</time></div><article class="reading">${post.body}</article><p>Methods · ${keys.map(tool).join(" · ")}</p>${connect}<h2>Read next</h2>${links(related)}`,
    );
  }
  page(
    "/agents/",
    "Calculator MCP for AI agents",
    "Discover thirteen read-only tools, validate a request and return a result with its assumptions and source links.",
    `<p><a href="/agents.json">JSON catalog ↗</a> · <a href="/llms.txt">Plain text index ↗</a> · <a href="/coverage.json">Supported locations and dates ↗</a></p>
 <section class="agent-lab"><h2>Try the live API</h2><p>Choose a sample and edit its JSON. Use test numbers and omit personal details. Only Run sends the fields to the server.</p>
<label for="tool-query">Find a tool</label><input id="tool-query" type="search" placeholder="Search by name or task">
<label for="tool-picker">Calculator</label><select id="tool-picker"></select>
<code id="agent-path"></code><label for="agent-json">Request body</label><textarea id="agent-json" rows="7" spellcheck="false"></textarea>
<div class="agent-buttons"><button id="run-agent" disabled>Run calculation</button><button id="reset-agent">Reset example</button><a id="agent-schema" href="/agents/tools.json">Schema ↗</a></div>
<output id="agent-result" aria-live="polite">Loading tools…</output><details id="agent-response" hidden><summary>View JSON response</summary><pre></pre></details></section>
<h2>Choose a tool before loading its schema</h2><p>Read the <a href="/agents/tools.json">compact index</a>, then follow one schema link for input fields, output, a sample call and the REST body. <a href="/agents/tools/debt_yield.json">See debt yield</a>.</p><p><a href="https://github.com/rizwantedx-dot/calculator-mcp-server/tree/main/integrations">Get the plugin, agent skill, Python and JavaScript clients, n8n workflow and Make blueprint</a></p>
 <h2 id="rest">REST for n8n, Make and custom agents</h2><p>Import the <a href="/openapi.json">OpenAPI 3.1 specification</a> or use an HTTP request action. Choose POST, no authentication and a JSON body. Replace the tool name in the path to choose another calculation. Send only the arguments, without a JSON-RPC wrapper.</p>
 ${code("curl -X POST " + origin + "/api/debt_yield -H 'Content-Type: application/json' -d '" + JSON.stringify(examples.debt_yield) + "'", "Copy curl")}
 <p>Read <code>result.debt_yield_percent</code> for 8 and <code>citation.url</code> for the method. For an invalid input, read the 400 response message before retrying. For 429, wait the number of seconds in Retry-After. The MCP and REST interfaces share one quota.</p>
 <h2>Connect once</h2><p>Use a Streamable HTTP MCP client. Initialize the session, send the initialized notification and request <code>tools/list</code>. Use the returned input schemas as the source of truth. A browser GET on the server URL returns 405.</p>${connect}
 <h2>Try the Node.js client</h2><p>In an empty folder with Node.js 24, save the <a href="/agent-example.js" download="agent.mjs">example client ↓</a> as <code>agent.mjs</code>. The SDK handles initialization. The script checks for the tool, verifies the expected 8% result and prints the source link.</p>${code("npm install @modelcontextprotocol/sdk@1\nnode agent.mjs", "Copy commands")}<details><summary>View the example client</summary>${code(readFileSync(new URL("../public/agent-example.js", import.meta.url), "utf8"), "Copy JavaScript")}</details>
 <h2>Run a known calculation</h2><p>After initialization send this JSON-RPC message with your SDK. Expect <code>structuredContent.result.debt_yield_percent</code> to equal 8.</p>
 ${code(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "debt_yield", arguments: examples.debt_yield } }, null, 2), "Copy request")}
 <h2>Choose a tool</h2>${Object.entries(examples)
   .map(
     ([k, v]) =>
       `<details><summary>${k}</summary><p>${questions[k]}</p>${code(JSON.stringify(v, null, 2), "Copy arguments")}${tool(k)}</details>`,
   )
   .join("")}
 <h2>Return a useful answer</h2><ol><li>Use numbers in USD and percentage points. Send 5 for 5%. Confirm ambiguous jurisdictions, dates and units. Omit personal identifiers.</li><li>For <code>isError</code>, read the text and ask for missing information. Never treat an error as zero. On a rate limit, pause instead of repeating the same call.</li><li>Use <code>structuredContent</code> for numbers, units and assumptions. Keep estimate ranges intact. Report the data date and cite <code>citation.url</code> for the method and <code>data_source_url</code> when available.</li></ol><a href="/blog/use-cases/">See example workflows →</a>`,
  );
  function related(k: string) {
    const items = posts.filter((p) => p.keys.includes(k));
    return (
      "<h2>Guides and tutorials</h2>" +
      links(items) +
      `<p><a href="/blog/use-cases/">Workflows by profession</a> · <a href="/agents/">Agent examples</a> · ${hub}</p>`
    );
  }
  return { pages, related };
}
