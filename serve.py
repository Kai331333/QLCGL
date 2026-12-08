"""用免安装 Python 打开现有前端。页面文件保持原样，只改启动方式。"""

import mimetypes
import socket
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "dist"
HOST = "127.0.0.1"
PORT = 5173

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        relative = self.path.split("?", 1)[0].split("#", 1)[0].lstrip("/")
        target = (ROOT / relative).resolve()
        try:
            target.relative_to(ROOT.resolve())
        except ValueError:
            self.send_error(403)
            return
        if relative and not target.is_file():
            self.path = "/index.html"
        return super().do_GET()


def port_in_use(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.4)
        return sock.connect_ex((HOST, port)) == 0


def main() -> None:
    index = ROOT / "index.html"
    if not index.exists():
        raise SystemExit(f"还没有可查看的页面，缺少 {index}")

    url = f"http://{HOST}:{PORT}/"
    if port_in_use(PORT):
        print(f"页面已经在运行: {url}")
        webbrowser.open(url)
        return

    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"前端页面: {url}", flush=True)
    print("关闭这个窗口即可停止服务。", flush=True)
    webbrowser.open(url)
    server.serve_forever()


if __name__ == "__main__":
    main()
