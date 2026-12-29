"""Open one of the skill's pages in headless Chrome for a project folder and collect what it saves in PROJECT/out."""
import base64, json, os, shutil, subprocess, tempfile, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
KIND = {"html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "json": "application/json"}


def chrome():
    if os.environ.get("CHROME"):
        return os.environ["CHROME"]
    roots = [os.environ.get(k) for k in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA")]
    paths = [os.path.join(r, "Google", "Chrome", "Application", "chrome.exe") for r in roots if r]
    paths.append("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    for p in paths + [shutil.which(n) or "" for n in ("google-chrome", "google-chrome-stable", "chromium")]:
        if os.path.isfile(p):
            return p
    raise SystemExit("Chrome tidak ketemu. Isi variabel CHROME dengan alamat file programnya")


def page_info(proj):
    """What short.html must know before it starts: picture size, frame rates, where the face is."""
    path = os.path.join(proj, "info.json")
    return json.load(open(path, encoding="utf-8")) if os.path.isfile(path) else {}


def run(proj, page, query, timeout=100, say=print):
    """Returns (ok, [log lines])."""
    conf = json.load(open(os.path.join(proj, "proyek.json"), encoding="utf-8"))
    media = {"clip": conf["klip"], "lagu": conf.get("lagu") or "", **conf.get("broll", {})}
    out, lines = os.path.join(proj, "out"), []
    done, failed = threading.Event(), threading.Event()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def reply(self, body, kind="application/octet-stream"):
            self.send_response(200)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            url = urllib.parse.urlparse(self.path)
            q = {k: v[0] for k, v in urllib.parse.parse_qs(url.query).items()}
            name = os.path.basename(url.path)
            if url.path == "/read":
                with open(media[q["v"]], "rb") as f:
                    f.seek(int(q["at"]))
                    self.reply(f.read(int(q["n"])))
                return
            if url.path == "/size":
                self.reply(str(os.path.getsize(media[q["v"]])).encode())
                return
            for folder in ([out] if url.path.startswith("/out/") else [proj, HERE]):     # the project's own file wins
                path = os.path.join(folder, name)
                if os.path.isfile(path):
                    with open(path, "rb") as f:
                        body = f.read()
                    if name == "short.html":
                        body = body.replace(b"@INFO@", base64.b64encode(json.dumps(page_info(proj)).encode()))
                    self.reply(body, KIND.get(name.split(".")[-1], "application/octet-stream"))
                    return
            self.send_error(404)

        def do_POST(self):
            url = urllib.parse.urlparse(self.path)
            body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
            if url.path == "/log":
                text = body.decode("utf-8", "replace")
                lines.append(text)
                say(text)
                if text.startswith("ERROR"):
                    failed.set()
                    done.set()
            elif url.path == "/save":
                name = os.path.basename(urllib.parse.parse_qs(url.query)["name"][0])
                with open(os.path.join(out, name), "wb") as f:
                    f.write(body)
            elif url.path == "/done":
                done.set()
            self.send_response(204)
            self.end_headers()

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    profile = tempfile.mkdtemp(prefix="short-")
    proc = subprocess.Popen([chrome(), "--headless=new", f"--user-data-dir={profile}", "--no-first-run", "--disable-extensions",
                             "--ignore-gpu-blocklist", "--enable-gpu", *(["--use-angle=d3d11"] if os.name == "nt" else []), "--disable-background-timer-throttling",
                             "--disable-renderer-backgrounding", f"http://127.0.0.1:{server.server_port}/{page}?{query}"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ok = done.wait(timeout)
    finally:
        proc.terminate()
        try:
            proc.wait(15)
        except subprocess.TimeoutExpired:
            proc.kill()
        server.shutdown()
        server.server_close()
        shutil.rmtree(profile, ignore_errors=True)
    if not ok:
        say(f"TIMEOUT {page} {query}")
    return ok and not failed.is_set(), lines
