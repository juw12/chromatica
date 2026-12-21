"""Package the ferry as an offline file. No network, external fonts, or build dependencies."""
import argparse
import base64
from pathlib import Path

HERE = Path(__file__).resolve().parent


def bundle():
    html = (HERE / 'index.html').read_text(encoding='utf-8')
    for name in ('Figtree', 'Unbounded'):
        url = f'../../fonts/{name}.woff2'
        data = base64.b64encode((HERE / url).read_bytes()).decode('ascii')
        html = html.replace(url, 'data:font/woff2;base64,' + data)
    css = (HERE / 'ferry.css').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="ferry.css">', '<style>\n' + css + '\n</style>')
    for url in ('../../src/02b-colours.js', 'story.js', 'lake.js', 'ferry.js'):
        script = (HERE / url).read_text(encoding='utf-8')
        html = html.replace(f'<script src="{url}"></script>', '<script>\n' + script + '\n</script>')
    if '<script src=' in html or '<link rel="stylesheet"' in html or '../../fonts/' in html:
        raise ValueError('A file was not bundled')
    return html


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    content = bundle().encode('utf-8')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_bytes(content)
    print(f'{len(content):,} bytes: {args.output.resolve()}')
