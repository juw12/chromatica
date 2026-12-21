"""Build an x64 Windows player from the offline release; all input must already exist locally."""
from pathlib import Path
import argparse
import os
import shutil
import subprocess
import hashlib
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DLL = 'Microsoft.Web.WebView2.'
VERSION = '1.0.3856.49'


def libraries(override):
    if override:
        sdk = override.resolve()
        managed = sdk / 'lib' / 'net462'
    else:
        import webview
        sdk = managed = Path(webview.__file__).resolve().parent / 'lib'
    paths = [managed/(DLL+name+'.dll') for name in ['Core','WinForms']]
    paths.append(sdk/'runtimes'/'win-x64'/'native'/'WebView2Loader.dll')
    for lib in paths:
        if not lib.is_file():
            raise RuntimeError('Missing required SDK component: '+str(lib))
        cmd = """$ErrorActionPreference='Stop'
$path=$env:CHROMATICA_LIB
$signature = Get-AuthenticodeSignature -LiteralPath $path
$file = Get-Item -LiteralPath $path
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Microsoft Corporation' -or $file.VersionInfo.FileVersion -ne $env:SDK_VER) { throw 'Invalid SDK file or version' }
"""
        subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',cmd],
                       env=dict(os.environ,CHROMATICA_LIB=str(lib),SDK_VER=VERSION),check=True)
    return paths


def main():
    # Stop before packaging if the Blender pass is missing or stale.
    from runpy import run_path
    run_path(str(ROOT / 'tools' / 'blender_gate.py'))['verify'](ROOT)
    parser = argparse.ArgumentParser()
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--sdk',type=Path,help='Optional extracted Microsoft.Web.WebView2 1.0.3856.49 package')
    args = parser.parse_args()
    out = args.out.resolve()
    dist = out/'Chromatica'
    dist.mkdir(parents=True,exist_ok=True)
    compiler = Path(os.environ['WINDIR'])/'Microsoft.NET'/'Framework64'/'v4.0.30319'/'csc.exe'
    game = ROOT/'Chromatica.html'
    text = game.read_text(encoding='utf-8')
    if "CH.VERSION = '4.0.0-preview.6'" not in text or 'class="shores-link"' in text or 'CH.Garden=' not in text or 'CH.NightjarAsset=' not in text or 'CH.Wake = {}' not in text or 'CH.Channel = ' not in text:
        raise ValueError('Use the unlinked Lanternwake build')
    refs = libraries(args.sdk)
    for lib in refs:
        shutil.copyfile(lib,dist/lib.name)
    icon = out/'Chromatica.ico'
    Image.open(ROOT/'desktop'/'icon-512.png').convert('RGBA').save(icon, sizes=[(s,s) for s in (16,24,32,48,64,128,256)])
    exe = dist/'Chromatica.exe'
    command = [str(compiler),'/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001',
               '/out:'+str(exe),'/win32icon:'+str(icon),'/win32manifest:'+str(HERE/'app.manifest'),
               '/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Core.dll',
               '/reference:'+str(refs[0]),'/reference:'+str(refs[1]),
               '/resource:'+str(game)+',Chromatica.Game',
               '/resource:'+str(HERE/'Player.js')+',Chromatica.Controls',
               str(HERE/'Player.cs'),str(HERE/'Verification.cs')]
    subprocess.run(command,check=True)
    if game.read_bytes() not in exe.read_bytes():
        raise RuntimeError('Embedded game differs from the release')
    notices = (ROOT/'vendor'/'notices.txt').read_text(encoding='utf-8')
    notices += '\n\nMicrosoft WebView2 SDK '+VERSION+'\n\n'+(HERE/'WebView2-LICENSE.txt').read_text(encoding='utf-8')
    (dist/'Notices.txt').write_text(notices,encoding='utf-8')
    shutil.copyfile(HERE/'Play.txt',dist/'Play.txt')
    names = ['Chromatica.exe','Notices.txt','Play.txt']+[p.name for p in refs]
    bundle = out/'Chromatica-PC-Playtest.zip'
    with ZipFile(bundle,'w',compression=ZIP_DEFLATED,compresslevel=8) as z:
        for name in names:
            z.write(dist/name,'Chromatica/'+name)
    print('CHECK: 3 signed dependencies; release embedded verbatim; 6 files in playtest ZIP.')
    print('GAME',hashlib.sha256(game.read_bytes()).hexdigest())
    print('EXE ',hashlib.sha256(exe.read_bytes()).hexdigest())
    print(bundle)


if __name__=='__main__':
    main()
