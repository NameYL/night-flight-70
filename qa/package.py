"""Build a deterministic offline ZIP with a macOS launcher and verify every file."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
from hashlib import sha256

game = Path(__file__).resolve().parents[1]
version = json.loads((game / "package.json").read_text(encoding="utf-8"))["version"]
archive = game / "夜航70-离线游玩.zip"
launcher = "启动夜航70.command"
page = "game/NightFlight70.html"
guide = f"""夜航 70  |  NIGHT FLIGHT 70  |  macOS 离线版 v{version}

解压整个文件夹。双击「启动夜航70.command」即可在浏览器中打开游戏。
启动器优先使用本机 Chrome，否则调用默认浏览器。无需安装其他软件。
若 macOS 阻止运行未签名脚本，直接用 Chrome 或 Safari 打开 game/NightFlight70.html 即可。
不必更改系统安全设置。浏览器须支持 WebGL 2。

首次游玩建议点「飞行教学」。街机模式默认操作如下。
W 前进，S 刹车或后退，A / D 转向，Q / E 平移。
空格升高，C 降低，左 Shift 超频，R 翻滚，X 筋斗。
V 切换视角，P 摄影，F 复位，Esc 暂停。暂停时可查看「操作手册」。
主菜单上 M 选赛道，G 进机库，J 进飞行档案。
追黄环，蓝环提示后续路线，紫环是隐藏航线。最后十秒积分翻倍。

存档保存在当前浏览器中。更换路径、浏览器或设备前，
请在「飞行档案 → 存档」中导出备份，新版可以从同一位置导入。
手机浏览器在线游玩 https://nameyl.github.io/night-flight-70/
"""
files = {key: (game / key).read_bytes() for key in [page, "game/THREE-LICENSE.txt", launcher]}
files["开始游玩.txt"] = guide.encode("utf-8")
if not all(files.values()) or b"/*BUNDLE*/" in files[page]:
    raise ValueError("Build the standalone game before packaging.")
with ZipFile(archive, "w") as output:
    for item, payload in files.items():
        info = ZipInfo("夜航70/" + item)
        info.create_system = 3
        info.external_attr = (0o100755 if item == launcher else 0o100644) << 16
        output.writestr(info, payload, compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(archive) as saved:
    assert saved.testzip() is None
    assert len(saved.namelist()) == len(files)
    for item, payload in files.items():
        name = "夜航70/" + item
        assert saved.read(name) == payload
        if item == launcher:
            assert (saved.getinfo(name).external_attr >> 16) & 0o111
print(archive.name, archive.stat().st_size, "bytes, integrity PASS")
print("SHA256", sha256(archive.read_bytes()).hexdigest())
