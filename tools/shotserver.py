import http.server, base64, os, sys, urllib.parse
ROOT = sys.argv[1]; OUT = sys.argv[2]
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def do_POST(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query); name = os.path.basename(q['name'][0])
        data = self.rfile.read(int(self.headers['Content-Length'])).decode()
        open(os.path.join(OUT, name), 'wb').write(base64.b64decode(data.split(',',1)[1]))
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
http.server.ThreadingHTTPServer(('127.0.0.1', 8766), H).serve_forever()
