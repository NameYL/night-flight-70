from ipaddress import IPv4Address, IPv4Network
import json, re, shutil, subprocess, sys, socket
from pathlib import Path

def wifi_address():
    if sys.platform != 'darwin':
        for row in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            value = row[4][0]
            if any(IPv4Address(value) in IPv4Network(net)
                   for net in ('192.168.0.0/16','172.16.0.0/12','10.0.0.0/8')):
                return value
        sys.exit('未找到局域网地址，请先接入家庭 Wi-Fi。')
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
    if sys.platform != "darwin": return False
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
