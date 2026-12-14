import { host, production, publicOrigin, version } from "./catalog.js";
import { pages } from "./pages.js";
import { homedir } from "node:os";
import { join } from "node:path";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL, fileURLToPath } from "node:url";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { makeServer } from "./mcp-server.js";

export function createApp(
  file = production
    ? join(homedir(), ".calculator-mcp.sqlite")
    : "calculator-mcp.sqlite",
  cap = Number(process.env.DAILY_REQUEST_CAP ?? 5000),
) {
  if (!Number.isSafeInteger(cap) || cap < 1) throw Error("Invalid daily cap");
  const db = new DatabaseSync(file);
  db.exec(
    "PRAGMA busy_timeout=1000; CREATE TABLE IF NOT EXISTS quota(day TEXT PRIMARY KEY, calls INTEGER NOT NULL)",
  );
  const reserve = db.prepare(
    "INSERT INTO quota VALUES (?,1) ON CONFLICT(day) DO UPDATE SET calls=calls+1 WHERE calls<? RETURNING calls",
  );
  const app = express();
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "upgrade-insecure-requests":
            process.env.NODE_ENV === "production" ? [] : null,
        },
      },
    }),
  );
  app.use((req, res, next) => {
    if (
      production &&
      req.hostname.toLowerCase() === "www.calculatormcp.store" &&
      publicOrigin() === "https://calculatormcp.store"
    ) {
      res.redirect(308, publicOrigin() + req.originalUrl);
      return;
    }
    if (
      host === "127.0.0.1" &&
      !["127.0.0.1", "localhost"].includes(req.hostname)
    ) {
      res.sendStatus(403);
      return;
    }
    next();
  });
  if (process.env.TRUSTED_PROXIES)
    app.set(
      "trust proxy",
      process.env.TRUSTED_PROXIES.split(",").map((v) => v.trim()),
    );
  pages(app);
  app.get("/health", (_, res) => {
    res.set("Cache-Control", "no-store");
    try {
      db.prepare("SELECT 1 FROM quota LIMIT 1").get();
      res.json({ status: "ok", version });
    } catch {
      res.status(503).json({ status: "unavailable" });
    }
  });
  app.use(express.static(fileURLToPath(new URL("../public", import.meta.url))));
  const port = process.env.PORT ?? 8788;
  const origins = [
    publicOrigin(),
    ...(
      process.env.ALLOWED_ORIGINS ??
      (production
        ? ""
        : "http://127.0.0.1:" + port + ",http://localhost:" + port)
    )
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  ];
  app.use(
    "/mcp",
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      if (
        req.headers.origin !== undefined &&
        !origins.includes(req.headers.origin)
      ) {
        res.sendStatus(403);
        return;
      }
      next();
    },
    rateLimit({
      windowMs: 60000,
      limit: Number(process.env.RATE_LIMIT_PER_MINUTE ?? 60),
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.post("/mcp", express.json({ limit: "32kb" }), async (req, res) => {
    if (Array.isArray(req.body)) {
      res.sendStatus(400);
      return;
    }
    if (req.body?.method === "tools/call") {
      const now = new Date();
      try {
        const reservation = reserve.get(now.toISOString().slice(0, 10), cap);
        if (
          reservation &&
          cap >= 10 &&
          [Math.ceil(cap * 0.7), Math.ceil(cap * 0.9)].includes(
            Number(reservation.calls),
          )
        )
          console.warn("Daily call count", reservation.calls, "of", cap);
        if (!reservation) {
          res.set(
            "Retry-After",
            String(Math.ceil((86400000 - (now.getTime() % 86400000)) / 1000)),
          );
          res.status(429).json({ error: "rate_limited", retry: "00:00 UTC" });
          return;
        }
      } catch {
        res.sendStatus(503);
        return;
      }
    }
    const deadline = setTimeout(() => {
      if (!res.headersSent) res.sendStatus(504);
    }, 5000);
    res.once("close", () => clearTimeout(deadline));
    const server = makeServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    res.once("close", () => {
      void server.close().catch(() => {});
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });
  app.all("/mcp", (_, res) => {
    res.set("Allow", "POST").sendStatus(405);
  });
  const errors: express.ErrorRequestHandler = (err, _req, res, _next) => {
    if (!res.headersSent)
      res.sendStatus([400, 413, 415].includes(err.status) ? err.status : 500);
  };
  app.use(errors);
  return { app, close: () => db.close() };
}

export function start() {
  const port = Number(process.env.PORT ?? 8788);

  createApp(process.env.QUOTA_DB).app.listen(port, host, () =>
    console.log("Calculator MCP listening on " + host + ":" + port),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  start();
