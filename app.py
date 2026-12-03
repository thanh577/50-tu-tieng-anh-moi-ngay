import os, sys, threading, functools, http.server, socketserver, webview
def get_base():
    if getattr(sys, 'frozen', False):
        return os.path.join(sys._MEIPASS, "dist")
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist")
BASE = get_base()
socketserver.TCPServer.allow_reuse_address = True
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
httpd = socketserver.TCPServer(("127.0.0.1", 0), Handler)
PORT = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
print(f"Running on http://127.0.0.1:{PORT}")
webview.create_window("Mỗi ngày một từ mới", url=f"http://127.0.0.1:{PORT}", width=1100, height=750)
webview.start()
