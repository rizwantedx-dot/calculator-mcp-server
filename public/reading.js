for (const button of document.querySelectorAll("[data-clip]")) {
  const label = button.textContent;
  button.onclick = async () => {
    const block = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(block.textContent);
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
    const { gap, ky, md } = salary.selectedOptions[0].dataset;
    for (const [id, value] of Object.entries({ difference: gap, ky, md }))
      document.getElementById(id).textContent = value;
  };
