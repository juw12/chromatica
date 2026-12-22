"""Export the twelve keepsake miniatures for the Blender pass.

The game builds these meshes in src/09e-keepsakes.js. This reads the exact geometry from the
running page so Blender can inspect and edit it. Reads index.html, so it needs no packaged build.
"""
from pathlib import Path
import argparse
import json
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests'))
from run_tests import launch  # noqa: E402

GRAB = r"""() => {
  const K = CH.Keepsakes;
  const encode = array => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return btoa(text);
  };
  const acts = CH.Story.acts;
  const out = [];
  try {
    for (const site of K.sites) {
      const chapter = CH.Colours.CHAPTERS[site.id][0];
      for (let k = 0; k < K.book[site.id].length; k++) {
        CH.Story.acts = () => [{ i: chapter, k }];
        K.reveal(chapter);
        const parts = site.body.children.map(mesh => {
          const position = mesh.geometry.getAttribute('position');
          const fill = mesh.material.uniforms.uFill.value;
          return {
            slot: site.materials.indexOf(mesh.material),
            fill: [fill.r, fill.g, fill.b],
            vertices: position.count,
            p: encode(new Float32Array(position.array)),
          };
        });
        out.push({ road: site.id, k, title: K.book[site.id][k].title.en, parts });
      }
    }
  } finally {
    CH.Story.acts = acts;
    K.reset();
  }
  return out;
}"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    errors = []
    with sync_playwright() as engine:
        browser = launch(engine)
        page = browser.new_page(viewport={'width': 1280, 'height': 800})
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.goto((ROOT / 'index.html').as_uri() + '?mute')
        page.wait_for_function("window.CH && CH.Keepsakes && CH.Keepsakes.sites.length === 3")
        props = page.evaluate(GRAB)
        browser.close()
    assert not errors, errors
    assert len(props) == 12, len(props)
    args.output.write_text(json.dumps({'schema': 1, 'props': props}), encoding='utf-8')
    print('Exported', len(props), 'keepsakes,',
          sum(part['vertices'] for prop in props for part in prop['parts']) // 3, 'triangles to', args.output)


if __name__ == '__main__':
    main()
