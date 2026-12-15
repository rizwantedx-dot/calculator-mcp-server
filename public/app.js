const el = (id) => document.getElementById(id);
const form = document.querySelector("form");
let coverage;
const examples = JSON.parse(el("sample-inputs").textContent);
let current,
  revision = 0,
  id = 0;
const endpoint = location.origin + "/mcp";
el("endpoint").textContent = endpoint;
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(endpoint);
    document.dispatchEvent(
      new CustomEvent("calculator-copy", { detail: { action: "copy_url" } }),
    );
    el("copy").textContent = "Copied ✓";
    setTimeout(() => (el("copy").textContent = "Copy URL"), 2000);
  } catch {
    el("endpoint").focus();
    window.getSelection()?.selectAllChildren(el("endpoint"));
    el("check-result").textContent =
      "Use your device’s copy command on the selected URL.";
  }
};
function add(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
const friendly = (k) =>
  ({
    biweekly: "Every two weeks",
    semimonthly: "Twice a month",
    income_frequency: "How is pay quoted?",
    pay_frequency: "Show take-home pay",
    occupational_tax_percent: "Confirmed local tax (%)",
    amount: "Price before tax ($)",
    total: "Tax-inclusive total ($)",
    apr_sep: "April – September",
    oct_mar: "October – March",
    price_per_sq_ft: "Price per square foot",
    ltv_percent: "Loan-to-value",
  })[k] ?? k.replaceAll("_", " ").replace(/^[a-z]/, (s) => s.toUpperCase());
async function rpc(method, params = {}) {
  const res = await fetch(endpoint, {
    signal: AbortSignal.timeout(12000),
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
  });
  if (!res.ok)
    throw Error(
      res.status === 429
        ? "Limit reached. Try again after " +
            res.headers.get("Retry-After") +
            " seconds."
        : "Connection failed (" + res.status + "). Please retry.",
    );
  const body = await res.json();
  if (body.error) throw Error(body.error.message);
  if (body.result.isError)
    throw Error(body.result._meta?.question ?? body.result.content[0].text);
  return body.result;
}
function clear() {
  revision++;
  el("answer").replaceChildren();
  add(el("answer"), "h2", "Your result");
  add(
    el("answer"),
    "p",
    "Check the example values and choose Calculate to see the breakdown.",
  );
}
function select(tool, initial = false) {
  current = tool;
  clear();
  if (
    !initial ||
    (location.hash !== "#connect" &&
      location.hash !== "#try" &&
      location.hash !== "#methods")
  )
    history.replaceState(null, "", "#" + tool.name);
  el("prompt-tool").value = tool.name;
  showQuestion();
  for (const b of el("tools").children)
    b.setAttribute("aria-pressed", String(b.textContent === tool.title));
  el("title").textContent = tool.title;
  el("detail").textContent = tool.description.split(" Example: {")[0];
  const box = el("inputs");
  box.replaceChildren();
  const example = examples[tool.name];
  function field(k, s, v, required) {
    const label = add(
      box,
      "label",
      friendly(k.replaceAll(".", " ")) +
        (required ||
        [
          "occupational_tax_percent",
          "transit",
          "total_price",
          "price_per_sq_ft",
          "mode",
        ].includes(k)
          ? ""
          : " (optional)"),
    );
    if (s.description) add(label, "small", s.description);
    const input = add(label, s.enum ? "select" : "input", "");
    input.name = k;
    input.required =
      required || k === "mode" || k === "occupational_tax_percent";
    if (s.enum) {
      add(input, "option", "Choose…").value = "";
      for (const choice of s.enum)
        add(input, "option", friendly(choice.replaceAll("-", " "))).value =
          choice;
    } else if (["integer", "number"].includes(s.type)) {
      input.type = "number";
      input.step = s.type === "integer" ? 1 : (s.multipleOf ?? "any");
      if (s.minimum !== undefined) input.min = s.minimum;
      if (s.maximum !== undefined) input.max = s.maximum;
    } else if (s.format === "date") input.type = "date";
    input.value = v ?? s.default ?? "";
    return input;
  }
  for (const [key, s] of Object.entries(tool.inputSchema.properties)) {
    if (key === "route" && coverage) continue;
    if (key === "from_city" && coverage) {
      field(
        key,
        { enum: Object.keys(coverage.destinations) },
        example.from_city,
        true,
      );
      continue;
    }
    if (key === "to_city" && coverage) {
      field(
        key,
        { enum: coverage.destinations[example.from_city] },
        example.to_city,
        true,
      );
      continue;
    }
    if (key === "zip") {
      const input = field(key, s, "", false);
      input.inputMode = "numeric";
      input.maxLength = 5;
      input.pattern = "[0-9]{5}";
      add(input.parentElement, "small", "").id = "zip-feedback";
      continue;
    }
    if (key === "loans") {
      let count = 0;
      const addLoan = () => {
        count++;
        for (const k of ["balance", "rate_percent"])
          field(
            "loan." + count + "." + k,
            s.items.properties[k],
            example.loans[count - 1]?.[k],
            true,
          );
      };
      addLoan();
      addLoan();
      const more = add(box, "button", "+ Add loan");
      const remove = add(box, "button", "Remove last loan");
      remove.type = "button";
      remove.disabled = true;
      remove.onclick = () => {
        if (count <= 2) return;
        clear();
        for (const key of ["balance", "rate_percent"])
          form.elements
            .namedItem("loan." + count + "." + key)
            .parentElement.remove();
        count--;
        more.disabled = false;
        remove.disabled = count === 2;
      };
      more.type = "button";
      more.onclick = () => {
        clear();
        addLoan();
        box.append(more, remove);
        remove.disabled = false;
        more.disabled = count === 10;
      };
    } else
      field(key, s, example[key], tool.inputSchema.required?.includes(key));
  }
  sync();
  el("submit").disabled = false;
}
function sync() {
  const f = form.elements;
  function toggle(key, hide, required = false) {
    const input = f.namedItem(key);
    if (input) {
      input.disabled = hide;
      input.parentElement.hidden = hide;
      input.required = required && !hide;
    }
  }
  if (f.mode) {
    toggle("total_price", f.mode.value === "total_price", true);
    toggle("price_per_sq_ft", f.mode.value !== "total_price", true);
  }
  if (f.zip && coverage) {
    const matches = coverage.zipAreas[f.zip.value] ?? [];
    const note = el("zip-feedback");
    note.textContent = !f.zip.value
      ? ""
      : matches.length === 1
        ? "Estimated county: " +
          matches[0] +
          ". Verify the address before relying on this rate."
        : matches.length
          ? "Select the county: " + matches.join(", ")
          : "ZIP not found. Clear ZIP and enter a county instead.";
    f.county.required = matches.length !== 1;
    f.county.placeholder = matches.length === 1 ? matches[0] : "Enter county";
    f.county.setAttribute("list", "county-options");
    let dl =
      el("county-options") ?? add(f.county.parentElement, "datalist", "");
    dl.id = "county-options";
    dl.replaceChildren();
    for (const county of matches) add(dl, "option", county).value = county;
  }
  if (f.transit) {
    const county = (
      f.county.value ||
      (coverage?.zipAreas[f.zip.value]?.length === 1
        ? coverage.zipAreas[f.zip.value][0]
        : "")
    )
      .trim()
      .replace(/ county$/i, "")
      .toLowerCase();
    const split = [
      "delaware",
      "fairfield",
      "licking",
      "union",
      "wood",
    ].includes(county);
    toggle("transit", !split, split);
    for (const opt of f.transit.options)
      opt.disabled = opt.value === (county === "wood" ? "COTA" : "TARTA");
    if (!split || f.transit.selectedOptions[0]?.disabled) f.transit.value = "";
  }
  if (f.income_frequency)
    toggle("hours_per_week", f.income_frequency.value !== "hourly");
}
if (form)
  form.oninput = (event) => {
    if (event.target.name === "zip") {
      form.elements.county.value = "";
      form.elements.transit.value = "";
    }
    if (event.target.name === "from_city" && coverage) {
      const input = form.elements.to_city;
      input.replaceChildren();
      add(input, "option", "Choose a destination").value = "";
      for (const city of coverage.destinations[event.target.value] ?? [])
        add(input, "option", city).value = city;
    }
    if (event.target.name === "county" && form.elements.transit)
      form.elements.transit.value = "";
    sync();
    clear();
  };
if (form)
  el("reset").onclick = () => {
    if (current) select(current);
  };
if (form)
  form.onsubmit = async (e) => {
    e.preventDefault();
    const request = ++revision,
      box = el("answer"),
      args = {};
    box.textContent = "Calculating…";
    for (const input of form.elements) {
      if (!input.name || input.disabled || input.value === "") continue;
      const value = input.type === "number" ? input.valueAsNumber : input.value;
      if (input.name.startsWith("loan.")) {
        const [, i, k] = input.name.split(".");
        args.loans ??= [];
        args.loans[i - 1] ??= {};
        args.loans[i - 1][k] = value;
      } else args[input.name] = value;
    }
    try {
      const r = (
        await rpc("tools/call", { name: current.name, arguments: args })
      ).structuredContent;
      if (request !== revision) return;
      box.replaceChildren();
      const usd = (value) =>
        new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
        }).format(value);
      const v = r.result;
      const headlines = {
        ohio_sales_tax: () => usd(v.total) + " total",
        ohio_sales_tax_reverse: () => usd(v.pre_tax_amount) + " before tax",
        maryland_paycheck: () => usd(v.net_per_period) + " take-home",
        west_virginia_paycheck: () => usd(v.net_per_period) + " take-home",
        new_jersey_paycheck: () => usd(v.net_per_period) + " take-home",
        claude_token_cost: () => "$" + v.total_cost + " API cost",
        kentucky_paycheck: () => usd(v.net_per_period) + " take-home",
        boat_shipping_estimate: () =>
          usd(v.estimate_low) + " – " + usd(v.estimate_high),
        lease_vs_buy_car: () =>
          v.cheaper_option === "tie"
            ? "Equal costs"
            : (v.cheaper_option === "buy" ? "Buying" : "Leasing") +
              " saves " +
              usd(v.difference),
        roof_square_footage: () => v.bundle_estimate + " bundles",
        square_foot_price: () =>
          args.mode === "total_price"
            ? usd(v.total_price) + " total"
            : usd(v.price_per_sq_ft) + " per ft²",
        debt_yield: () => v.debt_yield_percent + "% debt yield",
        blended_rate: () => v.blended_rate_percent + "% blended rate",
      };
      add(box, "h2", headlines[current.name]());
      const dl = add(box, "dl", "");
      const money = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      });
      for (const row of r.breakdown) {
        const line = add(dl, "div", "");
        add(line, "dt", friendly(row.label));
        add(
          line,
          "dd",
          row.unit.startsWith("USD")
            ? money.format(row.value) + row.unit.slice(3)
            : row.value.toLocaleString("en-US", { maximumFractionDigits: 6 }) +
                " " +
                row.unit,
        );
      }
      for (const message of r.assumptions) add(box, "p", message);
      if (r.data_source)
        add(
          box,
          "a",
          r.data_source + " · " + r.data_effective_date + " ↗",
        ).href = r.data_source_url;
      add(box, "a", "Full calculator ↗").href = r.source_url;
      add(box, "a", "Method and sources ↗").href = new URL(
        r.citation.url,
      ).pathname;
      const summary =
        box.innerText +
        "\n" +
        [...box.querySelectorAll("a")].map((a) => a.href).join("\n");
      const copy = add(box, "button", "Copy breakdown");
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(summary);
          copy.textContent = "Copied ✓";
        } catch {
          copy.textContent = "Select the result to copy";
        }
      };
    } catch (err) {
      if (request === revision) box.textContent = err.message;
    }
    if (request === revision && innerWidth < 690)
      box.scrollIntoView({ block: "nearest" });
  };
if (form)
  Promise.all([
    rpc("tools/list"),
    fetch("/coverage.json", { signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ])
    .then(([{ tools }, options]) => {
      coverage = options;
      for (const key of Object.keys(examples)) {
        const tool = tools.find((t) => t.name === key);
        if (tool)
          add(el("tools"), "button", tool.title).onclick = () => select(tool);
      }
      const chosen = tools.find((t) => t.name === location.hash.slice(1));
      if (chosen) select(chosen);
      else
        select(
          tools.find((t) => t.name === Object.keys(examples)[0]),
          true,
        );
    })
    .catch((err) => {
      el("title").textContent = err.message;
    });

el("connection-note").textContent =
  location.protocol === "https:"
    ? ""
    : "This local URL works only on this computer. Hosted AI clients need a public HTTPS endpoint.";
const serverConfig = { name: "calculator-mcp", type: "http", url: endpoint };
el("vscode").href =
  "vscode:mcp/install?" + encodeURIComponent(JSON.stringify(serverConfig));
for (const [id, config] of Object.entries({
  codex: "codex mcp add calculator-mcp --url " + endpoint,
  claude: "claude mcp add --transport http calculator-mcp " + endpoint,
  agy: { mcpServers: { "calculator-mcp": { serverUrl: endpoint } } },
  vs: { servers: { "calculator-mcp": { type: "http", url: endpoint } } },
  cursor: { mcpServers: { "calculator-mcp": { url: endpoint } } },
})) {
  const text =
    typeof config === "string" ? config : JSON.stringify(config, null, 2);
  el(id + "config").textContent = text;
  const button = el("copy" + id);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      document.dispatchEvent(
        new CustomEvent("calculator-copy", {
          detail: { action: "copy_config" },
        }),
      );
      button.textContent = "Copied ✓";
    } catch {
      button.textContent = "Select the text above to copy";
    }
  };
}

function showQuestion() {
  el("question").textContent = el(
    "prompt-" + el("prompt-tool").value,
  ).content.textContent;
  el("copyquestion").textContent = "Copy example question";
}
if (form) {
  showQuestion();
  el("prompt-tool").onchange = showQuestion;
  el("copyquestion").onclick = async () => {
    try {
      await navigator.clipboard.writeText(el("question").textContent);
      document.dispatchEvent(
        new CustomEvent("calculator-copy", {
          detail: { action: "copy_prompt" },
        }),
      );
      el("copyquestion").textContent = "Copied ✓";
    } catch {
      el("copyquestion").textContent = "Select the example above to copy";
    }
  };
}
el("check-connection").onclick = async () => {
  const output = el("check-result");
  el("check-connection").disabled = true;
  output.textContent = "Checking the tool list and one example…";
  try {
    const { tools } = await rpc("tools/list");
    const sample = await rpc("tools/call", {
      name: "debt_yield",
      arguments: { net_operating_income: 120000, loan_amount: 1500000 },
    });
    if (
      sample.structuredContent?.result?.debt_yield_percent !== 8 ||
      tools.length !== Object.keys(examples).length
    )
      throw Error("Unexpected result. Refresh the page and try again.");
    output.textContent =
      "Server ready. All 13 tools found. Sample debt yield verified at 8%. Check your AI client separately.";
    window.dispatchEvent(
      new CustomEvent("calculator-event", {
        detail: { action: "server_ready" },
      }),
    );
  } catch (err) {
    window.dispatchEvent(
      new CustomEvent("calculator-event", {
        detail: { action: "server_error" },
      }),
    );
    output.textContent = err.message;
  } finally {
    el("check-connection").disabled = false;
  }
};

const cards = [...document.querySelectorAll(".directory article")];
const filterButtons = el("filters");
let group = "All";
function filterCards() {
  const words = el("search").value.trim().toLowerCase().split(/\s+/);
  let n = 0;
  for (const card of cards) {
    const text = [
      card.id.replaceAll("_", " "),
      card.textContent,
      card.querySelector("[data-example]").dataset.example,
      card.dataset.keywords,
    ]
      .join(" ")
      .toLowerCase();
    card.hidden =
      (group !== "All" && group !== card.dataset.group) ||
      !words.every((word) => text.includes(word));
    if (!card.hidden) n++;
  }
  el("count").textContent = n + " calculators found";
  el("empty").hidden = n > 0;
  for (const b of filterButtons.children)
    b.setAttribute("aria-pressed", String(b.textContent === group));
}
for (const name of new Set(["All", ...cards.map((c) => c.dataset.group)])) {
  const button = add(filterButtons, "button", name);
  button.onclick = () => {
    group = name;
    filterCards();
  };
}
el("search").oninput = filterCards;
el("showall").onclick = () => {
  group = "All";
  el("search").value = "";
  filterCards();
  el("search").focus();
};
filterCards();
const promptDialog = document.querySelector("dialog");
for (const card of cards) {
  const b = card.querySelector("[data-example]");
  b.onclick = () => {
    el("prompt-title").textContent = card.querySelector("h3").textContent;
    el("sample").textContent =
      "Use Calculator MCP. " +
      b.dataset.example +
      " Show the assumptions and source.";
    el("expected").textContent = card.dataset.outcome;
    el("copy-sample").textContent = "Copy prompt";
    promptDialog.showModal();
  };
}
el("copy-sample").onclick = async () => {
  try {
    await navigator.clipboard.writeText(el("sample").textContent);
    document.dispatchEvent(
      new CustomEvent("calculator-copy", { detail: { action: "copy_prompt" } }),
    );
    el("copy-sample").textContent = "Copied ✓";
  } catch {
    el("copy-sample").textContent = "Select the text above to copy";
  }
};
el("close").onclick = el("setup-link").onclick = () => promptDialog.close();
const panels = [...document.querySelectorAll("#connect details")];
const bar = el("clients");
el("install-cursor").href =
  "https://cursor.com/install-mcp?name=calculator-mcp&config=" +
  encodeURIComponent(btoa(JSON.stringify({ url: endpoint })));
function choose(panel) {
  for (const item of panels) {
    item.hidden = item !== panel;
    item.open = item === panel;
  }
  for (const child of bar.children)
    child.setAttribute(
      "aria-pressed",
      String(child.getAttribute("aria-controls") === panel.id),
    );
  if (["claude-code", "antigravity", "vs-code"].includes(panel.id))
    expandClients(true);
  el("url-box").hidden = !["chatgpt", "claude"].includes(panel.id);
  el("connection-note").hidden =
    location.protocol === "https:" || el("url-box").hidden;
}
const more = el("more-clients");
more.hidden = false;
function expandClients(show) {
  bar.classList.toggle("expanded", show);
  more.setAttribute("aria-expanded", String(show));
  more.textContent = show ? "Fewer assistants −" : "More assistants +";
}
more.onclick = () => {
  const expanded = bar.classList.contains("expanded");
  if (expanded && bar.querySelector(".additional[aria-pressed=true]")) {
    choose(el("chatgpt"));
    history.replaceState(null, "", "#connect-chatgpt");
  }
  expandClients(!expanded);
};
const featured = ["ChatGPT", "Claude", "Codex", "Cursor"];
const priority = (panel) =>
  Number(!featured.includes(panel.querySelector("summary").textContent.trim()));
for (const panel of panels.sort((a, b) => priority(a) - priority(b))) {
  const summary = panel.querySelector("summary");
  const button = add(bar, "button", summary.textContent.trim());
  panel.id = summary.textContent.trim().toLowerCase().replaceAll(" ", "-");
  button.setAttribute("aria-controls", panel.id);
  const logo = document.createElement("img");
  logo.width = 18;
  logo.height = 18;
  logo.alt = "";
  logo.src =
    "/client-" +
    {
      chatgpt: "openai",
      claude: "claude-color",
      codex: "codex",
      cursor: "cursor",
      "claude-code": "claudecode-color",
      antigravity: "antigravity-color",
      "vs-code": "vscode",
    }[panel.id] +
    ".svg";
  button.prepend(logo);
  if (priority(panel)) button.classList.add("additional");
  summary.hidden = true;
  button.onclick = () => {
    choose(panel);
    history.replaceState(null, "", "#connect-" + panel.id);
  };
}
function fromHash() {
  const requested = panels.find((p) => location.hash === "#connect-" + p.id);
  if (requested) {
    choose(requested);
    el("connect").scrollIntoView({ behavior: "instant", block: "start" });
  } else if (!bar.querySelector('[aria-pressed="true"]'))
    choose(el(location.protocol === "https:" ? "chatgpt" : "codex"));
}
fromHash();
window.addEventListener("hashchange", fromHash);
el("try-prompt").onclick = async () => {
  const text =
    "Use Calculator MCP to calculate debt yield for $120,000 in annual net operating income and a $1.5 million loan. Show the formula.";
  try {
    await navigator.clipboard.writeText(text);
    document.dispatchEvent(
      new CustomEvent("calculator-copy", {
        detail: { action: "copy_prompt", label: "debt_yield" },
      }),
    );
    el("check-result").textContent =
      "Copied. Paste into a new chat and check for a Calculator MCP tool call and an 8% result.";
  } catch {
    el("check-result").textContent = text;
  }
};
