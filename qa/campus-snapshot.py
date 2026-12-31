"""Backup the exact editable, playable campus build without local user data."""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / '本地试玩'
WORK = ROOT / '.tools' / 'art22'
FOLDER = '夜航70-校园精修'
NAME = FOLDER + '-源码.zip'

def sha(data):
    return hashlib.sha256(data).hexdigest()

def selection():
    names = [
        'package.json', 'package-lock.json', 'build.mjs',
        'game/NightFlight70.html', 'game/THREE-LICENSE.txt',
        '本地试玩说明.md', '校园地图开发说明.md', '联机设计.md',
        'lan.py', 'localwifi.py', '从六食堂起飞.html', '交大航线图册.html',
        '启动夜航70.command', '局域网联飞.command', '手机扫码游玩.command',
        'Play-NightFlight70.bat', '局域网联飞.bat',
        'reports/play-qr.png', 'reports/campus-art/photos.json'
    ]
    for directory, allowed in [('src', {'.js','.css','.webp','.html'}), ('qa',{'.mjs','.m','.py'})]:
        for path in sorted((ROOT/directory).iterdir()):
            if path.is_file() and path.suffix in allowed and not path.name.startswith('.'):
                names.append(path.relative_to(ROOT).as_posix())
    photos = json.loads((ROOT/'reports/campus-art/photos.json').read_bytes())
    assert len(set(photos)) == len(photos) == 132
    for photo in photos:
        assert re.fullmatch('[A-Za-z0-9-]+[.]jpg', photo)
        names.append('docs/album/photos/' + Path(photo).with_suffix('.webp').name)
    for filename in ['01-犀浦-26911','02-峨眉-30298','03-东部-21496','04-唐院-23747']:
        sample='本地试玩/示范航迹/'+filename+'.nf70'
        data=json.loads((ROOT/sample).read_bytes())
        assert data['format']=='nf70' and len(data['trail'])==1400 and data['crashes']==0
        names.append(sample)
    assert len(names)==len(set(names))
    return sorted(names)

def snapshot():
    DEST.mkdir(exist_ok=True)
    WORK.mkdir(exist_ok=True,parents=True)
    names = selection()
    checks = {}
    # A private staging area prevents leaving a partially-verified backup in the user folder.
    with tempfile.TemporaryDirectory(dir=WORK,prefix='restore-') as stage:
        work = Path(stage)
        archive = work / NAME
        with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as zipout:
            for name in names:
                file=ROOT / name
                assert file.resolve().is_relative_to(ROOT) and file.is_file() and not file.is_symlink()
                checks[name]=sha(file.read_bytes())
                zipout.write(file,FOLDER+'/'+name,compress_type=zipfile.ZIP_STORED if file.suffix in {'.webp','.jpg'} else zipfile.ZIP_DEFLATED)
            manifest=''.join(digest+'  '+name+'\n' for name,digest in checks.items())
            zipout.writestr(FOLDER+'/SHA256SUMS.txt',manifest)
        with zipfile.ZipFile(archive,'r') as incoming:
            assert incoming.testzip() is None
            assert set(incoming.namelist())=={FOLDER+'/'+s for s in [*names,'SHA256SUMS.txt']}
            for entry in incoming.infolist():
                target = work/entry.filename
                assert target.resolve().is_relative_to(work)
                target.parent.mkdir(parents=True,exist_ok=True)
                target.write_bytes(incoming.read(entry))
                if target.suffix=='.command':
                    assert (entry.external_attr>>16)&0o111
                    target.chmod(0o755)
        game=work/FOLDER
        for name,digest in checks.items():
            assert sha((game/name).read_bytes())==digest,name
        # Reuse the project's already-installed dependencies without installing
        # any software. Only the newly extracted game is rebuilt.
        (game/'node_modules').symlink_to(ROOT/'node_modules',target_is_directory=True)
        def verify(cmd):
            p=subprocess.run(cmd,cwd=game,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
            if p.returncode:
                print(p.stdout[-2000:])
                p.check_returncode()
            return p.stdout
        verify(['node','build.mjs'])
        for name in ['game/NightFlight70.html','game/THREE-LICENSE.txt']:
            assert sha((game/name).read_bytes())==checks[name],name
        tests=verify(['node','--test','--test-concurrency=1',*sorted(i for i in names if i.endswith('.test.mjs'))])
        assert 'pass 82' in tests and 'fail 0' in tests
        room=verify(['python3','-B','qa/lan-match.py','-v'])
        assert 'Ran 5 tests' in room and room.strip().endswith('OK')
        for manual in ['校园地图开发说明.md','本地试玩说明.md','联机设计.md']:
            for link in re.findall(r'\]\(([^)]+)\)',(game/manual).read_text(encoding='utf-8')):
                if not link.startswith(('http:','https:','#')):
                    assert (game/link).exists(),(manual,link)
        result={'archive':NAME,'sha256':sha(archive.read_bytes()),'bytes':archive.stat().st_size,
                'files':len(names)+1,'src':sum(n.startswith('src/') for n in names),
                'album':132,'game':checks['game/NightFlight70.html'],'rebuildIdentical':True,
                'tests':{'javascript':82,'python':5},'dependencies':'existing project node_modules'}
        archive.replace(DEST/NAME)
        (DEST/(NAME+'.sha256')).write_text(result['sha256']+'  '+NAME+'\n',encoding='utf-8')
        out=ROOT/'reports'/'campus-art'/'checks'
        out.mkdir(parents=True,exist_ok=True)
        (out/'source.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        print(json.dumps(result,ensure_ascii=False))
if __name__=='__main__':
    snapshot()
