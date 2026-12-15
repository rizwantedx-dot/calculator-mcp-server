for (const button of document.querySelectorAll("[data-clip]")) {
  const label = button.textContent;
  button.onclick = async () => {
    const block = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(block.textContent);
      document.dispatchEvent(
        new CustomEvent("calculator-copy", {
          detail: {
            action: button.dataset.client
              ? "copy_config"
              : /citation/i.test(label)
                ? "copy_citation"
                : /prompt/i.test(label)
                  ? "copy_prompt"
                  : "copy_code",
            label: button.dataset.client,
          },
        }),
      );
      button.textContent = "Copied ✓";
    } catch {
      window.getSelection().selectAllChildren(block);
      button.textContent = "Selected — copy manually";
    }
    setTimeout(() => (button.textContent = label), 2200);
  };
}
const salary = document.getElementById("salary");
if (salary)
  salary.onchange = () => {
    const { gap, ky, md, wv } = salary.selectedOptions[0].dataset;
    for (const [id, value] of Object.entries({ difference: gap, ky, md, wv }))
      document.getElementById(id).textContent = value;
  };

for (const form of document.querySelectorAll("form.mini")) {
  form.addEventListener("input", () =>
    form.querySelector("output").replaceChildren(),
  );
  form.onsubmit = async (event) => {
    event.preventDefault();
    const output = form.querySelector("output"),
      submit = form.querySelector("button");
    const args = {};
    for (const input of form.elements)
      if (input.name)
        args[input.name] =
          input.type === "number" ? input.valueAsNumber : input.value;
    if (args.gross_pay) args.tax_year = 2026;
    const report = (action) =>
      window.dispatchEvent(
        new CustomEvent("calculator-event", {
          detail: { action, label: form.dataset.tool },
        }),
      );
    submit.disabled = true;
    output.textContent = "Calculating…";
    try {
      const r = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(args),
      });
      const body = await r.json();
      if (!output.textContent) return;
      if (!r.ok) {
        report("calculation_error");
        output.textContent = body.message || body.error;
        return;
      }
      const heading = document.createElement("strong");
      heading.textContent = body.summary;
      output.replaceChildren(heading);
      report("calculation_success");
      for (const line of body.breakdown) {
        const row = document.createElement("div");
        row.textContent = line.label + " · " + line.value + " " + line.unit;
        output.append(row);
      }
    } catch {
      report("calculation_error");
      output.textContent = "Unable to reach the calculator. Try again.";
    } finally {
      submit.disabled = false;
    }
  };
}

async function startExplorer() {
  const byId = (id) => document.getElementById(id);
  const picker = byId("tool-picker"),
    editor = byId("agent-json"),
    query = byId("tool-query"),
    run = byId("run-agent"),
    result = byId("agent-result"),
    details = byId("agent-response"),
    schema = byId("agent-schema"),
    reset = byId("reset-agent");
  let tools;
  try {
    tools = (await (await fetch("/agents.json")).json()).tools;
  } catch {
    result.textContent = "The catalog is unavailable. Reload to try again.";
    return;
  }
  const clear = () => {
    details.hidden = true;
    details.open = false;
    result.textContent = "";
  };
  function choose() {
    clear();
    const tool = tools.find((t) => t.name === picker.value);
    run.disabled = reset.disabled = editor.disabled = !tool;
    editor.value = tool
      ? JSON.stringify(tool.example.params.arguments, null, 2)
      : "";
    schema.hidden = !tool;
    schema.href = "/agents/tools/" + picker.value + ".json";
    byId("agent-path").textContent = tool
      ? "POST /api/" + picker.value
      : "No matches. Try another search.";
  }
  function search() {
    const words = query.value.toLowerCase().trim().split(/\s+/);
    picker.replaceChildren();
    for (const t of tools) {
      const text = [
        t.name.replaceAll("_", " "),
        t.title,
        t.description.split(" Example:")[0],
      ]
        .join(" ")
        .toLowerCase();
      if (words.every((word) => text.includes(word)))
        picker.add(new Option(t.title || t.name, t.name));
    }
    choose();
  }
  query.oninput = search;
  picker.onchange = reset.onclick = choose;
  editor.oninput = clear;
  search();
  run.onclick = async () => {
    clear();
    let fields;
    try {
      fields = JSON.parse(editor.value);
      if (!fields || Array.isArray(fields) || typeof fields !== "object")
        throw Error();
    } catch {
      result.textContent = "Enter a JSON object or reset the example.";
      return;
    }
    const label = picker.value;
    const track = (action) =>
      window.dispatchEvent(
        new CustomEvent("calculator-event", { detail: { action, label } }),
      );
    const controls = [editor, run, picker, query, reset];
    controls.forEach((c) => (c.disabled = true));
    result.textContent = "Calculating…";
    track("calculate_click");
    try {
      const res = await fetch("/api/" + label, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json();
      result.textContent = res.ok ? data.summary : data.message || data.error;
      details.querySelector("pre").textContent = JSON.stringify(data, null, 2);
      details.hidden = false;
      track(res.ok ? "calculation_success" : "calculation_error");
    } catch {
      result.textContent = "Unable to reach the server. Try again.";
      track("calculation_error");
    } finally {
      controls.forEach((c) => (c.disabled = false));
    }
  };
}
if (document.getElementById("tool-picker")) startExplorer();
