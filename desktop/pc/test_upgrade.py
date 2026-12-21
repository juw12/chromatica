"""Upgrade in place: play the first session in an older package, unzip this one over it, resume.

This is what a player does when a new preview arrives: the same folder, the same profile,
new files. The first session runs the older package's own checks; the resume runs this
package's checks on the profile the older build wrote.
"""
from pathlib import Path
from zipfile import ZipFile
import argparse
import json
import re
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[2]
REQUIRED = {'Chromatica.exe', 'Play.txt', 'Notices.txt', 'Microsoft.Web.WebView2.Core.dll',
            'Microsoft.Web.WebView2.WinForms.dll', 'WebView2Loader.dll'}


def unpack(package, dest):
    """Copy every file of the package into dest, replacing what is there (an unzip over the old folder)."""
    with ZipFile(package) as archive:
        assert archive.testzip() is None
        names = sorted(archive.namelist())
        assert names == sorted('Chromatica/'+f for f in REQUIRED), names
        for f in REQUIRED:
            (dest / f).write_bytes(archive.read('Chromatica/'+f))


def version(exe):
    """The game version embedded in the player: the newest preview number named in its resource."""
    numbers = [int(n) for n in re.findall(rb'4\.0\.0-preview\.(\d+)', exe.read_bytes())]
    return '4.0.0-preview.'+str(max(numbers)) if numbers else 'unknown'


def run(exe, folder, mode):
    print('Launch: '+mode+' with '+version(exe), flush=True)
    result = subprocess.run([str(exe), '--verify-'+mode], cwd=folder, timeout=200)
    log = exe.parent / 'playtest-checks' / (mode+'.log')
    text = log.read_text(encoding='utf-8-sig') if log.exists() else ''
    print(text, flush=True)
    if result.returncode or 'FAIL ' in text or 'PASS close checkpoint' not in text:
        raise SystemExit('Test failed: '+mode+', process code '+str(result.returncode))
    return json.loads(next(line[9:] for line in text.splitlines() if line.startswith('POSITION ')))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('old', type=Path, help='package of an earlier preview')
    ap.add_argument('new', type=Path, help='package built from this checkout')
    ap.add_argument('output', type=Path)
    args = ap.parse_args()
    folder = args.output.resolve()
    folder.mkdir(parents=True, exist_ok=False)
    dest = folder / 'Chromatica'
    dest.mkdir()
    exe = dest / 'Chromatica.exe'

    unpack(args.old, dest)
    before = version(exe)
    try:
        first = run(exe, folder, 'first')
    except SystemExit as failure:
        # The older package carries its own, older checks; their timing can miss on a saturated
        # host. Start that profile again once and say so.
        print('NOTE '+before+' first session failed ('+str(failure)+'); clean profile, one more try', flush=True)
        shutil.rmtree(dest / 'playtest-checks', ignore_errors=True)
        first = run(exe, folder, 'first')
    profile = sorted(p.name for p in (dest / 'playtest-checks').iterdir())
    print('PASS '+before+' first session saved into the profile:', profile, flush=True)

    unpack(args.new, dest)
    after = version(exe)
    assert (ROOT / 'Chromatica.html').read_bytes() in exe.read_bytes(), 'new package does not hold this build'
    assert after != before, (before, after)
    resume = run(exe, folder, 'resume')
    assert abs(first[0]-resume[0]) < 0.6 and abs(first[2]-resume[2]) < 0.6, (first, resume)
    print('PASS upgrade in place '+before+' -> '+after+': same folder and profile, the new build continued '
          'the journey, garden, notes and harbour from the older save.', [first, resume], flush=True)


if __name__ == '__main__':
    main()
