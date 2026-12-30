"""Create a portable, offline Windows ZIP from the current game build."""
import json
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
DEST = ROOT / "NightFlight70-Windows.zip"
FOLDER = "NightFlight70"
LAUNCHER = "Play-NightFlight70.bat"
HTML = "game/NightFlight70.html"
LICENSE = "game/THREE-LICENSE.txt"

GUIDE = f"""夜航 70  |  NIGHT FLIGHT 70  |  Windows 离线版 v{VERSION}

开始游戏
1. 右键点击 ZIP，选择“全部解压”。打开解压后的 NightFlight70 文件夹。
2. 双击 Play-NightFlight70.bat，默认浏览器会打开游戏。
3. 首次点击或按键开启声音。建议先选“飞行教学”，再挑战 70 秒竞速。

也可直接打开
启动器仅用于打开本地网页。若系统提示风险、限制运行批处理文件，
或默认浏览器无法启动，直接将 game\\NightFlight70.html 拖入 Edge 或 Chrome。
无需关闭安全防护、管理员权限、联网或安装额外软件。

飞行操作（默认街机模式）
W 前进，S 刹车或后退，A / D 转向，Q / E 平移。
空格升高，C 降低，左 Shift 超频，R 高速翻滚，X 筋斗。
V 切换视角，P 摄影，F 复位，T 重新起飞，Esc 暂停或返回。
主菜单按 G 进入机库，方向键选外观，回车装备，Esc 放弃试装。
追黄环，顺蓝环预判路线，紫环可获得隐藏奖励。最后十秒积分翻倍。

运行提示
游戏需要 WebGL 2。画面卡顿时可将画质设为“性能”。
成绩与设置保存在当前浏览器中。移动游戏文件、切换浏览器或清理
浏览数据后，原纪录可能不再显示。请先在「飞行档案 → 存档」导出备份。
主菜单按 M 选赛道，J 查档案，U 进航线工坊，暂停时可查看完整操作手册。
手机浏览器在线游玩 https://nameyl.github.io/night-flight-70/
"""


def crlf(text):
    """Normalize script and guide endings even from an LF-only checkout."""
    return "\r\n".join(text.splitlines()) + "\r\n"


def main():
    files = {
        LAUNCHER: crlf((ROOT / LAUNCHER).read_text(encoding="ascii")).encode("ascii"),
        "README-Windows.txt": crlf(GUIDE).encode("utf-8-sig"),
        HTML: (ROOT / HTML).read_bytes(),
        LICENSE: (ROOT / LICENSE).read_bytes(),
    }
    if not all(files.values()) or b"/*BUNDLE*/" in files[HTML]:
        raise ValueError("Run the build before packaging the Windows release.")

    # Whitelist only the files players need. Fixed ZIP metadata avoids host paths,
    # user names, filesystem flags and timestamp variation between builds.
    stream = BytesIO()
    with ZipFile(stream, "w") as archive:
        for name, data in files.items():
            item = ZipInfo(f"{FOLDER}/{name}")
            item.create_system = 0
            item.external_attr = 0x20
            archive.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=9)

    with ZipFile(stream) as archive:
        if archive.testzip() is not None or len(archive.namelist()) != len(files):
            raise ValueError("Windows ZIP integrity check failed")
        for name, data in files.items():
            if archive.read(f"{FOLDER}/{name}") != data:
                raise ValueError(f"Corrupt entry: {name}")

    payload = stream.getvalue()
    DEST.parent.mkdir(parents=True, exist_ok=True)
    DEST.write_bytes(payload)
    if DEST.read_bytes() != payload:
        raise OSError("Written ZIP does not match verified payload")
    print(f"{DEST.relative_to(ROOT)}   {len(payload)} bytes   integrity PASS")
    print("SHA256", sha256(payload).hexdigest())


if __name__ == "__main__":
    main()
