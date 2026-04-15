import json
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Iterable
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

OLLAMA_BASE_URL = "http://127.0.0.1:11434"
DEFAULT_MODEL = "llama3.2:latest"
ROOT = Path(__file__).resolve().parent


class VoiceAgentHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self) -> None:
        if self.path == "/api/models":
            self._handle_models()
            return
        super().do_GET()

    def do_POST(self) -> None:
        if self.path == "/api/chat":
            self._handle_chat()
            return
        self._send_json({"error": "Not found"}, status=HTTPStatus.NOT_FOUND)

    def _handle_models(self) -> None:
        try:
            payload = self._ollama_get("/api/tags")
            models = [item["name"] for item in payload.get("models", [])]
            self._send_json({"models": models, "defaultModel": DEFAULT_MODEL})
        except RuntimeError as exc:
            self._send_json({"error": str(exc), "models": [], "defaultModel": DEFAULT_MODEL}, status=HTTPStatus.BAD_GATEWAY)

    def _handle_chat(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length)
        try:
            body = json.loads(raw_body.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json({"error": "Invalid JSON body."}, status=HTTPStatus.BAD_REQUEST)
            return

        message = str(body.get("message", "")).strip()
        model = str(body.get("model", DEFAULT_MODEL)).strip() or DEFAULT_MODEL
        system_prompt = str(
            body.get(
                "systemPrompt",
                "You are a concise, helpful local voice assistant. Reply clearly and naturally.",
            )
        ).strip()

        if not message:
            self._send_json({"error": "Message is required."}, status=HTTPStatus.BAD_REQUEST)
            return

        payload = {
            "model": model,
            "stream": False,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": message},
            ],
        }

        try:
            response = self._ollama_post("/api/chat", payload)
        except RuntimeError as exc:
            self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_GATEWAY)
            return

        assistant_message = (
            response.get("message", {}).get("content", "").strip()
        )
        self._send_json({"response": assistant_message, "model": model})

    def _ollama_get(self, path: str) -> dict:
        request = Request(f"{OLLAMA_BASE_URL}{path}", method="GET")
        return self._read_json(request)

    def _ollama_post(self, path: str, payload: dict) -> dict:
        request = Request(
            f"{OLLAMA_BASE_URL}{path}",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        return self._read_json(request)

    def _read_json(self, request: Request) -> dict:
        try:
            with urlopen(request, timeout=180) as response:
                return json.loads(response.read().decode("utf-8"))
        except HTTPError as exc:
            details = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"Ollama request failed: {details or exc.reason}") from exc
        except URLError as exc:
            raise RuntimeError(
                "Could not reach Ollama at http://127.0.0.1:11434. Start Ollama and try again."
            ) from exc

    def _send_json(self, payload: dict, status: HTTPStatus = HTTPStatus.OK) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def start_server(host: str, ports: Iterable[int]) -> None:
    last_error: OSError | None = None

    for port in ports:
        try:
            server = ThreadingHTTPServer((host, port), VoiceAgentHandler)
            print(f"Serving Voice Agent Studio at http://{host}:{port}")
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                print("\nServer stopped.")
            finally:
                server.server_close()
            return
        except OSError as exc:
            last_error = exc

    raise RuntimeError(f"Could not start server on any requested port: {last_error}")


def main() -> None:
    host = "127.0.0.1"
    start_server(host, (8000, 8080, 8501, 8888, 9000))


if __name__ == "__main__":
    main()
