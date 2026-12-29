#!/usr/bin/python3 -B
"""Double-click on macOS to serve this one offline game to a phone for 15 minutes."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from ipaddress import IPv4Address, IPv4Network
import json, re, secrets, shutil, subprocess, sys, time

def wifi_address():
    ports = subprocess.run(['/usr/sbin/networksetup', '-listallhardwareports'],
                           capture_output=True, text=True).stdout
    wifi = re.findall(r'(?:Wi-Fi|AirPort|无线局域网)\s*\n[^\n:]+:\s*(en\d+)', ports)
    for dev in wifi or ['en0','en1']:
        value = subprocess.run(['/usr/sbin/ipconfig','getifaddr',dev],
                               capture_output=True,text=True).stdout.strip()
        if value and any(IPv4Address(value) in IPv4Network(net)
                         for net in ('192.168.0.0/16','172.16.0.0/12','10.0.0.0/8')):
            return value
    sys.exit('未找到局域网地址。请让 Mac 和手机连接同一个家庭 Wi-Fi，再双击启动。')

def qr(url):
    # Use the QR encoder included with the local npm installation. No network/API calls.
    roots = [Path.home()/'.local/share/fnm/node-versions', Path.home()/'Library/Application Support/fnm/node-versions']
    candidates = [Path('/opt/homebrew/bin/node'), Path('/usr/local/bin/node')]
    if shutil.which('node'):
        candidates.insert(0, Path(shutil.which('node')).resolve())
    for root in roots:
        candidates += sorted(root.glob('*/installation/bin/node'), reverse=True)
    for node in candidates:
        lib = node.parent.parent/'lib/node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode'
        if not node.is_file() or not lib.is_dir():
            continue
        code = "const Q=require(process.argv[1]),q=new Q(-1,1);q.addData(process.argv[2]);q.make();console.log(JSON.stringify(q.modules))"
        try:
            result = subprocess.run([str(node),'-e',code,str(lib),url],
                                    capture_output=True,text=True,timeout=5,check=True)
            matrix = json.loads(result.stdout)
        except (ValueError,OSError,subprocess.SubprocessError):
            continue
        w = len(matrix) + 8
        white = [False]*w
        rows = [white]*4 + [[False]*4 + line + [False]*4 for line in matrix] + [white]*5
        for j in range(0,len(rows),2):
            print('\033[30;107m' + ''.join(' ▀▄█'[int(a)+2*int(b)] for a,b in zip(rows[j],rows[j+1])) + '\033[0m')
        return True
    return False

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
