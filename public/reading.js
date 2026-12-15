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
