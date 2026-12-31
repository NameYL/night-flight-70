#!/usr/bin/python3 -B
"""Double-click on macOS to serve this one offline game to a phone for 15 minutes."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from localwifi import wifi_address, qr
import secrets, sys, time

class Game(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def do_GET(self):
        if self.path in ('/favicon.ico', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png'):
            self.send_response(204)
            self.end_headers()
            return
        if self.path.split('?',1)[0] != route:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Length',str(len(game)))
        self.end_headers()
        if self.command == 'GET':
            try:
                self.wfile.write(game)
            except (BrokenPipeError,ConnectionResetError):
                pass
    do_HEAD = do_GET

game = (Path(__file__).resolve().parent / 'game/NightFlight70.html').read_bytes()
if '--check' in sys.argv:
    wifi_address()
    print('Wi-Fi address available')
    sys.exit(0)
test = '--local-test' in sys.argv
host = '127.0.0.1' if test else wifi_address()
route = '/' + secrets.token_urlsafe(6)
try:
    server = ThreadingHTTPServer((host,7070),Game)
except OSError:
    server = ThreadingHTTPServer((host,0),Game)
with server:
    url = 'http://'+host+':'+str(server.server_port)+route
    print('夜航 70    同一 Wi-Fi · 用手机相机扫码，或用浏览器打开')
    qr(url)
    print(url, flush=True)
    print('横屏游玩。15 分钟后停止分享，按 Control + C 提前结束。',flush=True)
    server.timeout = 1
    expires = time.monotonic()+900
    try:
        while time.monotonic()<expires:
            server.handle_request()
    except KeyboardInterrupt:
        pass
print('已停止分享。')
