import os
import sys

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from main import app as _fastapi_app  # noqa: E402,F401


class PrefixStripASGI:
    def __init__(self, asgi_app):
        self.asgi_app = asgi_app

    async def __call__(self, scope, receive, send):
        if scope.get("type") in ("http", "websocket"):
            path = scope.get("path", "")
            for prefix in ("/api/index", "/api"):
                if path == prefix:
                    scope = dict(scope, path="/", raw_path=b"/")
                    break
                if path.startswith(prefix + "/"):
                    trimmed = path[len(prefix) :]
                    scope = dict(scope, path=trimmed, raw_path=trimmed.encode("utf-8"))
                    break
        await self.asgi_app(scope, receive, send)


app = PrefixStripASGI(_fastapi_app)