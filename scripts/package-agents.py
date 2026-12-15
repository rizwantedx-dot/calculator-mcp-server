"""Build review archives using an explicit file list. Run from the repository root."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path("integrations/calculator-mcp")
out = Path("dist")
out.mkdir(exist_ok=True)
skill = "skills/calculator-mcp/SKILL.md"
for platform in ("codex", "claude"):
    manifest = f".{platform}-plugin/plugin.json"
    config = json.loads((root / ".mcp.json").read_text(encoding="utf-8-sig"))
    server = config["mcpServers"]["calculator-mcp"]
    assert server["url"] == "https://calculatormcp.store/mcp"
    prefix = "calculator-mcp/" if platform == "codex" else ""
    if platform == "claude":
        server.pop("extensions")
    with ZipFile(out / f"calculator-mcp-{platform}.zip", "w", ZIP_DEFLATED) as archive:
        for name in (manifest, skill):
            content = (root / name).read_text(encoding="utf-8-sig")
            if name == manifest:
                assert json.loads(content)["name"] == "calculator-mcp"
            archive.writestr(prefix + name, content)
        archive.writestr(prefix + ".mcp.json", json.dumps(config, indent=2))
with ZipFile(out / "calculator-mcp-integrations.zip", "w", ZIP_DEFLATED) as archive:
    for name in ("README.md", "automation/n8n.json", "automation/make.json",
                 "clients/calculator.mjs", "clients/calculator.py"):
        archive.write(Path("integrations") / name, name)
    archive.write("LICENSE")
