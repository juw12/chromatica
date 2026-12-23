"""Export Lanternwake's runtime-generated props for the Blender pass.

The game builds these meshes in src/09l-wake.js, src/09m-channel.js and src/08-player.js.
This reads the exact geometry from the offline build so Blender can inspect and edit it.
"""
from pathlib import Path
import argparse
import json
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests'))
from run_tests import launch  # noqa: E402

PORTS = [('ray', 'Starwell'), ('ember', 'Kilnwick'), ('cerulean', 'Windmere'), ('rose', 'Thornwake')]
GRAB = r"""spec => {
  const scenes = [CH.R.scene, CH.Nightjar.view.scene];
  const find = name => {
    for (const scene of scenes) {
      const found = scene.getObjectByName(name);
      if (found) return found;
    }
    throw new Error('Missing ' + name);
  };
  const encode = array => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return btoa(text);
  };
  const v = new THREE.Vector3();
  const pack = (mesh, name, group, source, matrix) => {
    const geometry = mesh.geometry;
    const position = geometry.getAttribute('position');
    const colour = geometry.getAttribute('color');
    const count = position.count;
    const xyz = new Float32Array(count * 3);
    const rgb = new Float32Array(count * 3);
    const base = mesh.material.color;
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(position, i);
      if (matrix) v.applyMatrix4(matrix);
      xyz.set([v.x, v.y, v.z], i * 3);
      rgb.set(colour ? [colour.getX(i), colour.getY(i), colour.getZ(i)] : [base.r, base.g, base.b], i * 3);
    }
    const index = geometry.index ? Uint32Array.from(geometry.index.array) : Uint32Array.from({length: count}, (_, i) => i);
    return {name, group, source, vertices: count, triangles: index.length / 3,
      p: encode(xyz), c: encode(rgb), i: encode(index)};
  };
  const out = spec.named.map(([name, group, source]) => pack(find(name), name, group, source, null));
  for (const [name, group, source] of spec.relative) {
    const mesh = find(name);
    mesh.updateMatrix();
    out.push(pack(mesh, name, group, source, mesh.matrix));
  }
  const body = CH.Player.av.g;
  body.updateMatrixWorld(true);
  const inverse = body.matrixWorld.clone().invert();
  let n = 0;
  body.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.type !== 'MeshBasicMaterial') return;
    const kind = mesh.geometry.type.replace('Geometry', '').toLowerCase();
    const local = inverse.clone().multiply(mesh.matrixWorld);
    out.push(pack(mesh, 'Traveller / ' + kind + ' ' + (++n), 'Traveller trim', 'src/08-player.js', local));
  });
  return out;
}"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('--file', type=Path, default=ROOT / 'Chromatica.html')
    args = parser.parse_args()
    named = [('Ray / boardwalk', 'Ray bridge', 'src/09l-wake.js')]
    named += [(f'Boat song / {i}', 'Ray bridge', 'src/09l-wake.js') for i in (1, 2, 3)]
    named += [('Leading light', 'Signals', 'src/09m-channel.js'), ('Chime / ripple', 'Signals', 'src/09m-channel.js')]
    relative = []
    for _, town in PORTS:
        named += [(f'Ferry lights / {town}', 'Channel / ' + town, 'src/09m-channel.js'),
                  (f'{town} / open gate', 'Channel / ' + town, 'src/09m-channel.js'),
                  (f'{town} / distant gate', 'Channel / ' + town, 'src/09m-channel.js'),
                  (f'Landmark / {town}', 'Channel / ' + town, 'src/09m-channel.js')]
        relative += [(f'Ship bell / {town}', 'Ship bells', 'src/09l-wake.js'),
                     (f'Gold rim / {town}', 'Ship bells', 'src/09l-wake.js')]
    errors = []
    with sync_playwright() as engine:
        browser = launch(engine)
        page = browser.new_page(viewport={'width': 1280, 'height': 800}, offline=True)
        page.set_default_timeout(30000)
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.goto(args.file.resolve().as_uri() + '?mute')
        page.click('#b-begin')
        for i, (port, _) in enumerate(PORTS):
            page.click('#b-sail')
            page.click('#wake-' + port)
            page.click('#wake-start')
            page.wait_for_function("document.querySelector('#s-helm').dataset.state==='playing'")
            page.keyboard.press('Escape')
            page.wait_for_function("document.querySelector('#s-helm').dataset.state==='paused'")
            if i == len(PORTS) - 1:
                props = page.evaluate(GRAB, {'named': named, 'relative': relative})
            page.click('#wake-leave')
            page.wait_for_function("CH.Game.state==='title'")
        browser.close()
    assert not errors, errors
    args.output.write_text(json.dumps({'schema': 1, 'props': props}), encoding='utf-8')
    print('Exported', len(props), 'props,', sum(p['triangles'] for p in props), 'triangles to', args.output)


if __name__ == '__main__':
    main()
