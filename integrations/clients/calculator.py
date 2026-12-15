"""Calculator MCP REST client. Requires only Python 3.9+."""
import json
from http.client import HTTPSConnection


class CalculatorError(Exception):
    def __init__(self, status, body, retry_after):
        self.status = status
        self.code = body.get("error")
        self.retry_after = retry_after or body.get("retry")
        super().__init__(body.get("message") or self.code or "Calculator unavailable")


def _request(path, fields=None):
    connection = HTTPSConnection("calculatormcp.store", timeout=15)
    try:
        data = None if fields is None else json.dumps(fields, allow_nan=False)
        connection.request("GET" if data is None else "POST", path, data,
                           {"Content-Type": "application/json"})
        response = connection.getresponse()
        try:
            body = json.loads(response.read())
        except ValueError:
            if response.status == 200:
                raise
            body = {}
        if response.status != 200:
            raise CalculatorError(response.status, body, response.getheader("Retry-After"))
        return body
    finally:
        connection.close()


def tools():
    return _request("/agents.json")["tools"]


def calculate(tool, fields):
    import re
    if not re.fullmatch("[a-z][a-z0-9_]*", tool) or not isinstance(fields, dict):
        raise ValueError("Expected a calculator name and field dictionary")
    return _request("/api/" + tool, fields)
