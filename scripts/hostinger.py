"""Build the optional upload archive after npm run build."""
import json
import os
import re
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

package = json.loads(Path("package.json").read_text(encoding="utf-8"))
package["scripts"] = {"start": "node server.js", "build": "node --check dist/server.js"}
package.pop("devDependencies")
lock = json.loads(Path("package-lock.json").read_text(encoding="utf-8"))
lock["packages"] = {key: entry for key, entry in lock["packages"].items() if not entry.get("dev")}
lock["packages"][""].pop("devDependencies")
with ZipFile("Calculator-MCP-Hostinger.zip", "w", ZIP_DEFLATED) as archive:
    revision = os.environ.get("DEPLOY_REVISION")
    if revision:
        if not re.fullmatch(r"[a-f0-9]{40}", revision):
            raise ValueError("Expected a full Git revision")
        archive.writestr("public/revision.json", json.dumps({"revision": revision}))
    for name, config in [("package.json", package), ("package-lock.json", lock)]:
        archive.writestr(name, json.dumps(config, indent=2))
    for filename in ["server.json","LICENSE","server.js", "HOSTINGER.md", "DATA.md"]:
        archive.write(filename)
    for folder in ["dist", "public"]:
        for path in sorted(Path(folder).rglob("*")):
            if path.is_file() and (path.name in {"BingSiteAuth.xml","af19ff9c-e7dd-4ec3-879c-29d93c8782a4.txt"} or path.suffix in {".js",".css",".svg",".png",".json",".html"}):
                archive.write(path, path.as_posix())
