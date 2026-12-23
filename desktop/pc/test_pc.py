"""Test only a locally-built Chromatica archive in a new, isolated folder."""
from pathlib import Path
from zipfile import ZipFile
import argparse
import json
import subprocess
import struct


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('package',type=Path)
    ap.add_argument('output',type=Path)
    args = ap.parse_args()
    folder = args.output.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    dest = folder / 'Chromatica'
    dest.mkdir()
    required = {'Chromatica.exe','Play.txt','Notices.txt','Microsoft.Web.WebView2.Core.dll',
                'Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll'}
    with ZipFile(args.package) as archive:
        assert archive.testzip() is None
        assert sorted(archive.namelist()) == sorted('Chromatica/'+f for f in required)
        for f in required:
            (dest / f).write_bytes(archive.read('Chromatica/'+f))
    exe=dest/'Chromatica.exe'
    data=exe.read_bytes()
    header=struct.unpack_from('<I',data,60)[0]
    assert data[:2]==b'MZ' and data[header:header+4]==b'PE\0\0' and struct.unpack_from('<H',data,header+4)[0]==0x8664
    assert (Path(__file__).resolve().parents[2]/'Chromatica.html').read_bytes() in data
    print('PASS extracted complete package, verified x64 player and exact game resource', flush=True)
    logs=dest/'playtest-checks'
    points=[]
    for mode in ('first','resume'):
        print('Launch: '+mode, flush=True)
        result = subprocess.run([str(exe),'--verify-'+mode],cwd=folder,timeout=160)
        log = logs/(mode+'.log')
        text = log.read_text(encoding='utf-8-sig') if log.exists() else ''
        print(text,flush=True)
        if result.returncode or 'FAIL ' in text or 'PASS close checkpoint' not in text:
            raise SystemExit('Test failed: '+mode+', process code '+str(result.returncode))
        points.append(json.loads(next(line[9:] for line in text.splitlines() if line.startswith('POSITION '))))
    assert abs(points[0][0]-points[1][0])<0.6 and abs(points[0][2]-points[1][2])<0.6, points
    print('PASS new process resumed on the same stretch of bridge.',points,flush=True)


if __name__=='__main__':
    main()
