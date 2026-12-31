"""Run both packaged hosts ONLY on loopback. Never launch a personal browser."""
from pathlib import Path
import hashlib, http.client, json, os, re, signal, subprocess, sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
PACKAGES = ROOT / '.tools' / ('v210' if '--release' in sys.argv else 'local21') / 'extracted'
digest = hashlib.sha256((ROOT/'game/NightFlight70.html').read_bytes()).digest()

def check(folder, lan):
    where = PACKAGES / folder
    script = 'lan.py' if lan else '手机扫码游玩.command'
    cmd = [sys.executable,'-B','-u',script,'--local-test']
    if not lan:
        cmd = [str(where/script),'--local-test']
    process = subprocess.Popen(cmd, stdout=subprocess.PIPE, cwd=str(where))
    try:
        for row in process.stdout:
            if row.startswith(b'http://127.0.0.1:'):
                url=urlsplit(row.decode().strip())
                break
        else:
            raise ValueError('No room link')
        assert url.hostname=='127.0.0.1'
        conn=http.client.HTTPConnection(url.hostname,url.port,timeout=5)
        def request(path,method='GET',data=None):
            body=json.dumps(data) if data is not None else None
            headers={'Content-Type':'application/json','Origin':'http://'+url.netloc}
            conn.request(method,path,body,headers)
            res=conn.getresponse()
            return res.status,res.read()
        status,data=request(url.path)
        assert status==200 and hashlib.sha256(data).digest()==digest
        assert request('/')[0]==404
        assert request('/localwifi.py')[0]==404
        if lan:
            assert request(url.path+'sync','POST',{'bad':'x'*1500})[0]==400
            for i in range(2):
                status,data=request(url.path+'sync','POST',{'act':'join','token':str(i)*32})
                assert status==200 and json.loads(data)['index']==i
        else:
            assert request(url.path,'HEAD')==(200,b'')
        conn.close()
        print('OK', folder, script, 'exact game bytes and expected routes')
    finally:
        if process.poll() is None:
            process.send_signal(signal.SIGINT)
            process.wait(timeout=8)

check('夜航70',False)
check('夜航70',True)
check('NightFlight70',True)
