"""Bundle Chromatica into one offline HTML file: Chromatica.html (double-click to play, no server)."""
import base64
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent


def data_uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def main():
    # Blender evidence must be current before packaging any 3D content.
    from pathlib import Path as _ProjectPath
    from runpy import run_path as _load_check
    _project = _ProjectPath(__file__).resolve().parents[0]
    _load_check(str(_project / "tools" / "blender_gate.py"))["verify"](_project)

    page = (ROOT / "index.html").read_text(encoding="utf-8")

    css = (ROOT / "css" / "style.css").read_text(encoding="utf-8")
    for font in ("Unbounded", "Figtree"):
        css = css.replace(f'url("../fonts/{font}.woff2")', f'url("{data_uri(ROOT / "fonts" / (font + ".woff2"), "font/woff2")}")')
    page = page.replace('<link rel="stylesheet" href="css/style.css">', "<style>\n" + css + "\n</style>")

    page = page.replace('<link rel="manifest" href="manifest.webmanifest">\n', "")
    icon = data_uri(ROOT / "icons" / "icon-192.png", "image/png")
    page = page.replace('href="icons/icon-192.png"', f'href="{icon}"')
    page = page.replace('<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n', "")

    for name in ('css/atlas.css', 'css/wake.css', 'lab/ferry/ferry.css'):
        style = (ROOT / name).read_text(encoding='utf-8')
        for art in ('prism-hero', 'prism-pocket'):
            picture = ROOT / 'docs' / 'media' / (art + '.jpg')
            style = style.replace(f'../docs/media/{art}.jpg', data_uri(picture, 'image/jpeg'))
        page = page.replace(f'<link rel="stylesheet" href="{name}">', '<style>\n' + style + '\n</style>')

    versions = json.loads((ROOT / "versions.json").read_text(encoding="utf-8"))
    scripts = re.findall(r'<script src="([^"]+)"></script>', page)
    inlined = 0
    for src in scripts:
        code = (ROOT / src).read_text(encoding="utf-8")
        if "</script" in code.lower():
            raise SystemExit(f"{src} contains a closing script tag and cannot be inlined")
        block = "<script>\n" + code + "\n</script>"
        if src.startswith("src/00-"):
            block = "<script>window.CH_VERSIONS = " + json.dumps(versions) + ";</script>\n" + block
        page = page.replace(f'<script src="{src}"></script>', block)
        inlined += 1

    notices = (ROOT / 'vendor' / 'notices.txt').read_text(encoding='utf-8')
    legal = '<template id="license-notices"><pre>' + html.escape(notices) + '</pre></template>'
    page = page.replace('</body>', legal + '\n</body>')

    out = ROOT / "Chromatica.html"
    out.write_text(page, encoding="utf-8", newline="\n")
    print(f"{out}  {out.stat().st_size / 1024:.0f} KB, {inlined} scripts inlined")

    # the colour test as one file to send to people
    test = (ROOT / "lab" / "m0.html").read_text(encoding="utf-8")
    engine = (ROOT / "src" / "02b-colours.js").read_text(encoding="utf-8")
    test = test.replace('<script src="../src/02b-colours.js"></script>', "<script>\n" + engine + "\n</script>")
    share = ROOT / "lab" / "chromatica-colour-test.html"
    share.write_text(test, encoding="utf-8", newline="\n")
    print(f"{share}  {share.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
