import { randomBytes } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { Request, Response } from "express";
import { calculators } from "./mcp-server.js";
const clean = (s: unknown) =>
  typeof s === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._ +/@-]{0,63}$/.test(s)
    ? s
    : "unknown";
type Identity = { name: string; version: string };
export function usage(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS usage_log(
 timestamp TEXT NOT NULL, tool TEXT NOT NULL, client TEXT NOT NULL, version TEXT NOT NULL, status TEXT NOT NULL, channel TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS usage_time ON usage_log(timestamp);
 CREATE VIEW IF NOT EXISTS daily_usage AS SELECT substr(timestamp,1,10) AS day,tool,client,version,channel,status,count(*) AS calls FROM usage_log GROUP BY day,tool,client,version,channel,status;`);
  const insert = db.prepare("INSERT INTO usage_log VALUES(?,?,?,?,?,?)");
  const purge = db.prepare("DELETE FROM usage_log WHERE timestamp < ?");
  let day = "";
  // Attribution only. A missing or expired identifier must never prevent a calculation.
  const sessions = new Map<string, Identity & { expires: number }>();
  return function identify(req: Request, res: Response, rest: boolean) {
    const sid = req.get("mcp-session-id") ?? "";
    const session = sessions.get(sid);
    const client = rest
      ? { name: "rest", version: "unknown" }
      : session && session.expires > Date.now()
        ? session
        : { name: "unknown", version: "unknown" };
    if (
      !rest &&
      req.body?.method === "initialize" &&
      req.body.params?.clientInfo
    ) {
      const info = req.body.params.clientInfo;
      const id = randomBytes(24).toString("hex");
      while (
        sessions.size >= 4096 ||
        (sessions.size && sessions.values().next().value!.expires < Date.now())
      )
        sessions.delete(sessions.keys().next().value!);
      sessions.set(id, {
        name: clean(info.name),
        version: clean(info.version),
        expires: Date.now() + 86400000,
      });
      res.set("Mcp-Session-Id", id);
    }
    let recorded = false;
    return (name: unknown, status: string) => {
      if (recorded) return;
      recorded = true;
      const now = new Date().toISOString();
      try {
        if (day !== now.slice(0, 10)) {
          purge.run(new Date(Date.now() - 90 * 86400000).toISOString());
          day = now.slice(0, 10);
        }
        insert.run(
          now,
          typeof name === "string" && calculators.handlers.has(name)
            ? name
            : "unknown",
          client.name,
          client.version,
          status,
          rest ? "rest" : "mcp",
        );
      } catch {
        console.warn("Usage database unavailable");
      }
    };
  };
}
