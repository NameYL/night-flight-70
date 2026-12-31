#!/usr/bin/env python3
"""Private LAN game host. One in-memory match, two seats, no filesystem routes."""
import json
import secrets
import socket
import sys
import threading
import time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from ipaddress import ip_address
from localwifi import wifi_address, qr

TRACKS = ('classic', 'lantern', 'sky', 'undertow', 'xipu', 'emei', 'east', 'tangshan')
TIMEOUT = 8.0

def checked_pose(value):
    if not isinstance(value, list) or len(value) != 9:
        return False
    if any(type(n) not in (int, float) or not -1e7 <= n <= 1e7 for n in value):
        return False
    t, x, y, z, qx, qy, qz, qw, score = value
    return (0 <= t <= 70 and abs(x) < 662 and 0 <= y < 342 and -1552 < z < 467
            and .99 < qx*qx+qy*qy+qz*qz+qw*qw < 1.01
            and type(score) is int and 0 <= score < 10000000)

class Match:
    def __init__(self):
        self.seats = {}
        self.track = 'classic'
        self.round = 0
        self.reset()

    def reset(self):
        self.phase = 'wait'
        self.start = 0
        self.at = 0
        self.round += 1
        for seat in self.seats.values():
            seat.update(ready=False, pose=None)

    def poll(self, packet, now):
        for token, seat in list(self.seats.items()):
            if now-seat['seen'] > TIMEOUT:
                del self.seats[token]
                self.reset()
        token, action = packet.get('token'), packet.get('act')
        if not isinstance(token, str) or len(token) != 32:
            return {'error': 'expired'}
        if action == 'join' and token not in self.seats:
            if len(self.seats) >= 2:
                return {'error': 'full'}
            self.seats[token] = dict(seen=now, ready=False, pose=None)
        if token not in self.seats:
            return {'error': 'expired'}
        if action == 'leave':
            del self.seats[token]
            self.reset()
            return {'left': True}
        seat = self.seats[token]
        seat['seen'] = now
        guests = list(self.seats.values())
        index = list(self.seats).index(token)
        peer = guests[1-index] if len(guests) == 2 else None
        if packet.get('round') == self.round:
            if self.phase in ('wait','done') and action == 'track' and index == 0 and packet.get('track') in TRACKS:
                self.track = packet['track']
                self.reset()
            if self.phase == 'go':
                value = packet.get('pose')
                elapsed = now-self.start
                if (checked_pose(value) and value[0] <= elapsed+.22 and
                    (not seat['pose'] or (value[0] >= seat['pose'][0] and value[-1] >= seat['pose'][-1]))):
                    seat['pose'] = value
                if all(s['pose'] and s['pose'][0] == 70 for s in guests):
                    self.phase = 'done'
                    for s in guests:
                        s['ready'] = False
                elif elapsed > 78:
                    self.reset()
                elif action == 'pause' and elapsed < 69.65:
                    self.at = max(0, elapsed)
                    self.phase = 'hold'
                    for s in guests:
                        s['ready'] = False
            elif action in ('ready','cancel'):
                seat['ready'] = action == 'ready'
                if len(guests) == 2 and all(s['ready'] for s in guests):
                    if self.phase != 'hold':
                        self.round += 1
                        self.at = 0
                        for s in guests:
                            s['pose'] = None
                    self.start = now+3.65-self.at
                    self.phase = 'go'
        elapsed = now-self.start if self.phase == 'go' else self.at
        return dict(round=self.round, track=self.track, phase=self.phase, elapsed=elapsed,
                    at=self.at, index=index, ready=[s['ready'] for s in guests],
                    scores=[s['pose'][-1] if s['pose'] else 0 for s in guests],
                    peer=peer and peer['pose'])

class Host(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = False
    def verify_request(self, request, client_address):
        return ip_address(client_address[0]).is_private

class Game(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def setup(self):
        super().setup()
        self.request.settimeout(5)
        self.request.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)

    def log_message(self, *args):
        pass

    def send(self, status=404, body=b'', kind='text/plain'):
        if status != 200:
            self.close_connection = True
        self.send_response(status)
        if self.close_connection:
            self.send_header('Connection', 'close')
        self.send_header('Content-Type', kind+'; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy', "frame-ancestors 'none'; connect-src 'self'; base-uri 'none'")
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if body:
            self.wfile.write(body)

    def do_GET(self):
        if self.headers.get('Host') == host and self.path == route:
            self.send(200, game, 'text/html')
        elif self.path in ('/favicon.ico','/apple-touch-icon.png'):
            self.send(204)
        else:
            self.send()

    def do_POST(self):
        if (self.headers.get('Host') != host or self.path != route+'sync'
                or self.headers.get('Origin') != 'http://'+host
                or self.headers.get('Content-Type') != 'application/json'
                or self.headers.get('Transfer-Encoding')):
            return self.send(403)
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length < 1 or length > 1024:
                raise ValueError()
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError()
            with lock:
                result = match.poll(data, time.monotonic())
        except (ValueError, UnicodeError, RecursionError, TypeError):
            return self.send(400)
        self.send(200, json.dumps(result, separators=(',', ':')).encode(), 'application/json')

if __name__ == '__main__':
    game = (Path(__file__).resolve().parent/'game/NightFlight70.html').read_bytes()
    match, lock = Match(), threading.Lock()
    local = '--local-test' in sys.argv
    addr = '127.0.0.1' if local else wifi_address()
    route = '/nf70/'+secrets.token_urlsafe(18)+'/'
    with Host((addr, 0), Game) as server:
        host = addr+':'+str(server.server_port)
        url = 'http://'+host+route
        if not local:
            print('夜航 70    私人联飞    两位飞手请接入同一个可信的 Wi-Fi')
            qr(url)
            print('在两台设备上扫码或打开下方地址。请勿转发到公共群。')
            print('按 Control + C 关闭房间，空闲房间随本窗口关闭。')
        print(url, flush=True)
        if not local:
            try:
                if sys.platform == 'darwin':
                    import subprocess
                    subprocess.run(['/usr/bin/open', url], check=False)
                elif sys.platform == 'win32':
                    import os
                    os.startfile(url)
            except OSError:
                print('请复制以上地址到浏览器。')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
