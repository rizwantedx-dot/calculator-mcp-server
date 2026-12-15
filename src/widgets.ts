export function install(origin: string) {
  const url = origin + "/mcp",
    entry = { type: "http", url };
  const configs: Record<string, unknown> = {
    ChatGPT: url,
    Claude: url,
    Codex: "codex mcp add calculator-mcp --url " + url,
    "Claude Code": "claude mcp add --transport http calculator-mcp " + url,
    Antigravity: { mcpServers: { "calculator-mcp": { serverUrl: url } } },
    Cursor: { mcpServers: { "calculator-mcp": { url } } },
    "VS Code": { servers: { "calculator-mcp": entry } },
  };
  return `<div class="install-tools"><a data-install="cursor" href="https://cursor.com/install-mcp?name=calculator-mcp&amp;config=${encodeURIComponent(Buffer.from(JSON.stringify({ url })).toString("base64"))}">Add to Cursor ↗</a><a data-install="vs-code" href="vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: "calculator-mcp", ...entry }))}">Add to VS Code ↗</a></div><details><summary>Copy setup for your assistant</summary>${Object.entries(
    configs,
  )
    .map(
      ([name, value]) =>
        `<strong>${name}</strong><div class="snippet"><pre>${typeof value === "string" ? value : JSON.stringify(value, null, 2)}</pre><button data-clip data-client="${name.toLowerCase().replaceAll(" ", "-")}">Copy for ${name}</button></div>`,
    )
    .join("")}</details>`;
}
export function calculatorForm(name: string) {
  if (
    ![
      "claude_token_cost",
      "new_jersey_paycheck",
      "west_virginia_paycheck",
    ].includes(name)
  )
    return "";
  const token = name === "claude_token_cost";
  const number = (
    label: string,
    key: string,
    value: number,
    min = 0,
    max = 1e12,
  ) =>
    `<label>${label}<input type="number" required name="${key}" min="${min}" max="${max}" step="${key === "gross_pay" ? "0.01" : "1"}" value="${value}"></label>`;
  const pick = (label: string, key: string, options: string[]) =>
    `<label>${label}<select name="${key}">${options.map((x) => `<option>${x}</option>`).join("")}</select></label>`;
  return `<form class="mini" data-tool="${name}" method="post" action="/api/${name}"><strong>${token ? "Standard API prices · 15 Dec 2026" : "Single filer · 2026 · one job"}</strong>
 ${
   token
     ? pick("Model", "model", [
         "claude-sonnet-4-6",
         "claude-haiku-4-5",
         "claude-opus-4-6",
       ]) +
       number("Uncached input tokens", "input_tokens", 10000) +
       number("Output tokens", "output_tokens", 2000) +
       number("Cache hits", "cache_read_tokens", 0) +
       number("5-minute writes", "cache_write_5m_tokens", 0) +
       number("1-hour writes", "cache_write_1h_tokens", 0)
     : number("Annual gross (USD)", "gross_pay", 60000, 20000, 200000) +
       pick("Pay interval", "pay_frequency", [
         "annual",
         "monthly",
         "semimonthly",
         "biweekly",
         "weekly",
       ]) +
       (name === "new_jersey_paycheck"
         ? pick("Personal exemption", "personal_exemption", ["self", "none"])
         : number("WV exemptions", "allowances", 1, 0, 10) +
           number(
             "Weeks subject to Charleston fee",
             "charleston_weeks",
             52,
             0,
             52,
           ))
 }
 <button>Calculate</button><output aria-live="polite"></output></form>`;
}
