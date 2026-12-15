(() => {
  const get = (id) => document.getElementById(id);
  const cases = [
    [
      "Debt yield",
      "debt_yield",
      "8% debt yield",
      "Annual net operating income of $120,000 divided by the $1.5 million loan.",
    ],
    [
      "Ohio tax",
      "ohio_sales_tax_reverse",
      "$100 before tax",
      "The $108 receipt includes $8 of tax at the 8% rate used in this example.",
    ],
    [
      "Token cost",
      "claude_token_cost",
      "$0.06 estimated cost",
      "$0.03 for input and $0.03 for output at the December 15, 2026 API prices.",
    ],
  ];
  let selected;
  for (const [label, tool, answer, why] of cases) {
    const tab = document.createElement("button");
    tab.textContent = label;
    get("demo-tabs").append(tab);
    const choose = () => {
      selected = tool;
      for (const item of get("demo-tabs").children)
        item.setAttribute("aria-pressed", String(item === tab));
      get("ask").textContent =
        get(tool).querySelector("[data-example]").dataset.example;
      get("figure").textContent = answer;
      get("used-tool").textContent = tool;
      get("reason").textContent = why;
      get("proof").href = "/tools/" + tool.replaceAll("_", "-");
      get("demo-copy").textContent = "Copy example prompt";
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        get("exchange").animate(
          [
            { opacity: 0, transform: "translateY(5px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 270 },
        );
    };
    tab.onclick = () => {
      choose();
      window.dispatchEvent(
        new CustomEvent("calculator-event", {
          detail: { action: "prompt_open", label: tool },
        }),
      );
    };
    if (!selected) choose();
  }
  get("demo-copy").onclick = async () => {
    const tool = selected;
    try {
      await navigator.clipboard.writeText(
        "Use Calculator MCP. " +
          get("ask").textContent +
          " Show the assumptions and source.",
      );
      if (selected === tool) get("demo-copy").textContent = "Copied ✓";
      document.dispatchEvent(
        new CustomEvent("calculator-copy", {
          detail: { action: "copy_prompt", label: tool },
        }),
      );
    } catch {
      get(tool).querySelector("[data-example]").click();
    }
  };
  fetch("/health", { cache: "no-store", signal: AbortSignal.timeout(6500) })
    .then((r) => r.json())
    .then((r) => {
      if (r.status !== "ok") throw Error();
      get("availability").textContent = "Server online";
      get("availability").parentElement.classList.add("healthy");
    })
    .catch(() => (get("availability").textContent = "Status unavailable"));
  const sticky = document.querySelector(".mobile-connect");
  function position() {
    sticky.hidden =
      get("connect").getBoundingClientRect().bottom > 0 ||
      window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 100;
  }
  window.addEventListener("scroll", position, { passive: true });
  position();
})();
