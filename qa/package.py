"""Package only the offline build, license and executable macOS launcher."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

game = Path(__file__).resolve().parents[1]
archive = game / '夜航70-离线游玩.zip'
items = ['game/NightFlight70.html', 'game/THREE-LICENSE.txt', '启动夜航70.command']
with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=9) as output:
    for item in items:
        output.write(game / item, '夜航70/' + item)
with ZipFile(archive) as saved:
    assert saved.testzip() is None
    assert len(saved.namelist()) == len(items)
    for item in items:
        name = '夜航70/' + item
        assert saved.read(name) == (game / item).read_bytes()
        if item.endswith('.command'):
            assert (saved.getinfo(name).external_attr >> 16) & 0o111
print(archive.name, archive.stat().st_size, 'bytes, integrity PASS')
