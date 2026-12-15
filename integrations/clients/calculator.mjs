const origin = "https://calculatormcp.store";
export class CalculatorError extends Error {
  constructor(status, body, retryAfter) {
    super(body.message || body.error || "Calculator unavailable");
    this.status = status;
    this.code = body.error;
    this.retryAfter = retryAfter;
  }
}
async function request(path, options = {}) {
  const response = await fetch(origin + path, {
    ...options,
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok)
    throw new CalculatorError(
      response.status,
      body || {},
      response.headers.get("retry-after") || body?.retry,
    );
  if (!body) throw new Error("Invalid calculator response");
  return body;
}
export async function tools() {
  return (await request("/agents.json")).tools;
}
export async function calculate(tool, fields) {
  if (!/^[a-z][a-z0-9_]*$/.test(tool))
    throw new TypeError("Invalid calculator name");
  return request("/api/" + tool, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
}
