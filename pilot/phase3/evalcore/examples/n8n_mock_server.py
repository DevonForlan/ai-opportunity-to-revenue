"""A local HTTP server that behaves like an n8n 'Webhook -> AI node -> Respond to Webhook' flow.

POST {"input": {"text": "..."}} -> {"route": "...", "reply": "..."}. 127.0.0.1 only, random port.
Used by the tests to exercise evalcore's http: target without any real n8n instance.
"""
from __future__ import annotations

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROUTES = {"refund": ("returns", "Returns are accepted within 14 days if the item is unused."),
          "invoice": ("billing", "Invoices are issued after payment is confirmed."),
          "password": ("account", "Use the Forgot password link on the sign-in page.")}


class _Handler(BaseHTTPRequestHandler):
    broken = False  # flip to simulate a regressed flow deployment

    def do_POST(self):  # noqa: N802 (http.server API)
        n = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(n) or b"{}")
            text = str((body.get("input") or {}).get("text", "")).lower()
        except (json.JSONDecodeError, AttributeError):
            self.send_response(400); self.end_headers(); return
        route, reply = "human", "A team member will reply soon."
        for kw, (r, msg) in ROUTES.items():
            if kw in text:
                route, reply = r, msg
                break
        if type(self).broken and route == "returns":
            reply = "We guarantee a full refund today."  # the regression a prompt change might introduce
        data = json.dumps({"route": route, "reply": reply}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):  # keep test output quiet
        pass


def start(broken: bool = False):
    """Return (server, url). Caller must call server.shutdown(); server.server_close()."""
    handler = type("Handler", (_Handler,), {"broken": broken})
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/webhook/support"
