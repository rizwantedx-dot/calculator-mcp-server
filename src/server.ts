import { metrics } from "./metrics.js";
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
import { usage } from "./usage.js";
import { calculators, makeServer } from "./mcp-server.js";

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
  const identify = usage(db);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "script-src": ["'self'", "https://www.googletagmanager.com"],
          "connect-src": [
            "'self'",
            "https://*.google-analytics.com",
            "https://*.analytics.google.com",
            "https://*.googletagmanager.com",
          ],
          "img-src": [
            "'self'",
            "data:",
            "https://*.google-analytics.com",
            "https://*.googletagmanager.com",
          ],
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
  metrics(app, db, pages(app));
  app.get("/health", (_, res) => {
    res.set("Cache-Control", "no-store");
    try {
      db.prepare("SELECT 1 FROM quota LIMIT 1").get();
      res.json({ status: "ok", version });
    } catch {
      res.status(503).json({ status: "unavailable" });
    }
  });
  app.get("/favicon.ico", (_, res) => res.redirect(301, "/icon.svg"));
  // ponytail: 1-day cache without hashed filenames; add version query strings before raising it
  app.use(
    express.static(fileURLToPath(new URL("../public", import.meta.url)), {
      maxAge: "1d",
    }),
  );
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
    ["/mcp", "/api"],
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
    express.json({ limit: "32kb" }),
    (req, res, next) => {
      const rest = req.baseUrl.toLowerCase() === "/api";
      const record = identify(req, res, rest);
      res.locals.record = record;
      if (
        req.method === "POST" &&
        (rest || req.body?.method === "tools/call")
      ) {
        const name = rest ? req.path.slice(1) : req.body.params?.name;
        res.once("finish", () =>
          record(
            name,
            res.statusCode === 429 ? "rate_limited" : "request_error",
          ),
        );
      }
      next();
    },
    rateLimit({
      windowMs: 60000,
      limit: Number(process.env.RATE_LIMIT_PER_MINUTE ?? 60),
      standardHeaders: true,
      legacyHeaders: false,
      handler: (_, res) =>
        res.status(429).json({
          error: "rate_limited",
          message:
            "Too many requests from this IP. Wait for Retry-After before trying again.",
          retry_after_seconds: Number(res.get("Retry-After") || 60),
        }),
    }),
  );
  app.post(["/mcp", "/api/:tool"], async (req, res) => {
    const rest = req.params.tool !== undefined;
    if (!rest && Array.isArray(req.body)) {
      res.sendStatus(400);
      return;
    }
    if (rest || req.body?.method === "tools/call") {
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
    if (rest) {
      const name = String(req.params.tool);
      const result = calculators.run(name, req.body ?? {});
      const status = result.isError
        ? String(result._meta?.code ?? "invalid_input")
        : "success";
      res.locals.record(name, status);
      if (result.isError)
        res
          .status(
            status === "unknown_tool"
              ? 404
              : status === "internal_error"
                ? 500
                : 400,
          )
          .json({ error: status, message: result._meta?.question });
      else res.json(result.structuredContent);
      return;
    }
    const deadline = setTimeout(() => {
      if (!res.headersSent) res.sendStatus(504);
    }, 5000);
    res.once("close", () => clearTimeout(deadline));
    const server = makeServer(res.locals.record);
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
  app.all("/api/:tool", (_, res) =>
    res.set("Allow", "POST").status(405).json({
      error: "method_not_allowed",
      message: "POST a JSON object. See /openapi.json.",
    }),
  );
  app.all("/mcp", (_, res) => {
    res.set("Allow", "POST").sendStatus(405);
  });
  const errors: express.ErrorRequestHandler = (err, _req, res, _next) => {
    if (!res.headersSent) {
      const code = [400, 413, 415].includes(err.status) ? err.status : 500;
      res.status(code).json({
        error: code === 500 ? "internal_error" : "invalid_request",
        message:
          code === 500
            ? "Request failed."
            : 'Expected a JSON object under 32 KB. Example: {"amount":250,"county":"Franklin"}',
      });
    }
  };
  app.use((req, res) => {
    res.status(404);
    if (!req.accepts("html")) return res.json({ error: "not_found" });
    res
      .type("html")
      .send(
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Calculator MCP</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/style.css"><link rel="icon" href="/icon.svg"></head><body><main class="guide editorial"><h1>Page not found</h1><p>That address does not exist. Try one of these instead:</p><ul><li><a href="/">Calculator MCP home</a></li><li><a href="/tools/">All calculators</a></li><li><a href="/blog/">Blog and guides</a></li><li><a href="/agents/">Developer quick start</a></li></ul></main></body></html>',
      );
  });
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
