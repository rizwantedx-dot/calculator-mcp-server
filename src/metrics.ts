import { createHash, timingSafeEqual } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { guides, publicOrigin } from "./catalog.js";

const actions = new Set(
  "page_view client_selected copy_url copy_config copy_prompt copy_code copy_citation copy_failed install_click server_test server_ready server_error tool_open tool_method prompt_open filter_used search_results search_empty guide_open docs_open github_click glama_click connect_click download salary_changed calculate_click calculation_success calculation_error read_half read_end faq_open".split(
    " ",
  ),
);
const labels = new Set([
  "none",
  "chatgpt",
  "claude",
  "claude-code",
  "cursor",
  "codex",
  "antigravity",
  "vs-code",
  "all",
  "tax",
  "developer",
  "transport",
  "paychecks",
  "finance",
  "property",
  "openapi",
  "catalog",
  "llms",
  "rest",
  "csv",
  "javascript",
  ...Object.keys(guides),
]);
export function metrics(
  app: express.Express,
  db: DatabaseSync,
  paths: string[],
) {
  db.exec(
    `CREATE TABLE IF NOT EXISTS activity(day TEXT NOT NULL,page TEXT NOT NULL,event TEXT NOT NULL,label TEXT NOT NULL,device TEXT NOT NULL,hits INTEGER NOT NULL,PRIMARY KEY(day,page,event,label,device)) WITHOUT ROWID;`,
  );
  const hit = db.prepare(
    "INSERT INTO activity VALUES(?,?,?,?,?,1) ON CONFLICT(day,page,event,label,device) DO UPDATE SET hits=hits+1",
  );
  const purge = db.prepare(
    "DELETE FROM activity WHERE day < date('now','-90 days')",
  );
  let last = "";
  const valid = new Set(paths);
  const limit = rateLimit({
    windowMs: 60000,
    limit: 180,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "rate_limited", message: "Wait one minute and retry." },
  });
  app.post("/events", limit, express.json({ limit: "1kb" }), (req, res) => {
    const { page, event, label, device } = req.body ?? {};
    if (
      req.get("origin") !== publicOrigin() ||
      !valid.has(page) ||
      !actions.has(event) ||
      !labels.has(label) ||
      !["mobile", "desktop"].includes(device)
    ) {
      res.sendStatus(400);
      return;
    }
    const d = new Date().toISOString().slice(0, 10);
    if (d !== last) {
      purge.run();
      last = d;
    }
    hit.run(d, page, event, label, device);
    res.status(204).end();
  });
  app.get("/reports/usage", limit, (req, res) => {
    res.set("Cache-Control", "private, no-store");
    const digest =
      process.env.REPORT_KEY_SHA256 ??
      (publicOrigin() === "https://calculatormcp.store"
        ? "50a61dcdcc14adf7e83f0b74232b149541f893a4b9cdacae52aae3816fa6e4b7"
        : "");
    const key = req.get("Authorization")?.match(/^Bearer ([A-F0-9]{64})$/)?.[1];
    if (
      !key ||
      !/^[a-f0-9]{64}$/.test(digest) ||
      !timingSafeEqual(
        Buffer.from(digest, "hex"),
        createHash("sha256").update(key).digest(),
      )
    ) {
      res.sendStatus(404);
      return;
    }
    const days = Math.min(
      90,
      Math.max(1, Number.parseInt(String(req.query.days), 10) || 7),
    );
    const since = new Date(Date.now() - (days - 1) * 86400000)
      .toISOString()
      .slice(0, 10);
    res.json({
      since,
      timezone: "UTC",
      calls: db
        .prepare(
          "SELECT * FROM daily_usage WHERE day>=? ORDER BY day DESC,calls DESC",
        )
        .all(since),
      clicks: db
        .prepare(
          "SELECT * FROM activity WHERE day>=? ORDER BY day DESC,hits DESC",
        )
        .all(since),
    });
  });
}
