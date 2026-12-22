"""Build the editable keepsake scene with the official bpy module (background only).

Input: JSON from export_props.py. Output: an inspected .blend and, optionally, review renders.
Three.js is Y-up; Blender is Z-up, so (x, y, z) becomes (x, -z, y).
"""
from pathlib import Path
import argparse
import base64
import json
import math

import bpy
import bmesh  # only importable once bpy has loaded
import numpy as np
from mathutils import Vector

SLOTS = ('Dark frame', 'Road colour', 'Warm light')
SPACING = 5.2

parser = argparse.ArgumentParser()
parser.add_argument('props', type=Path)
parser.add_argument('blend', type=Path)
parser.add_argument('--renders', type=Path)
args = parser.parse_args()
if not bpy.app.background or bpy.data.filepath or args.blend.exists():
    raise RuntimeError('Use an empty background bpy session and a new output path.')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'CHROMATICA | What Remains keepsakes'
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 24
scene.cycles.use_denoising = True
scene.render.resolution_x = 1600
scene.render.resolution_y = 1200
scene.view_settings.view_transform = 'AgX'
world = bpy.data.worlds.new('Roadside evening')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.12, 0.20, 1)
scene.world = world

data = json.loads(args.props.read_text(encoding='utf-8'))
assert data['schema'] == 1
report = []
roads = []


def paint(name, rgb):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    surface = material.node_tree.nodes['Principled BSDF']
    surface.inputs['Base Color'].default_value = (*rgb, 1)
    surface.inputs['Roughness'].default_value = 0.6
    material.diffuse_color = (*rgb, 1)
    return material


def unsupported(solids, gap=0.02):
    """Solids that neither stand on the footing nor touch another part that does."""
    held = [box for box in solids if box[0][2] <= gap]
    waiting = [box for box in solids if box[0][2] > gap]
    while True:
        joined = [box for box in waiting if any(
            all(box[0][n] <= other[1][n] + gap and box[1][n] >= other[0][n] - gap for n in range(3))
            for other in held)]
        if not joined:
            return [[[round(v, 2) for v in corner] for corner in box] for box in waiting]
        held += joined
        waiting = [box for box in waiting if box not in joined]


for item in data['props']:
    if item['road'] not in roads:
        roads.append(item['road'])
        scene.collection.children.link(bpy.data.collections.new(item['road'].title() + ' road'))
    name = f"{item['road'].title()} {item['k'] + 1} | {item['title']}"
    mesh = bpy.data.meshes.new(name)
    work = bmesh.new()
    runtime = flat = 0
    for part in item['parts']:
        points = np.frombuffer(base64.b64decode(part['p']), dtype='<f4').reshape(-1, 3).astype(np.float64)
        assert np.isfinite(points).all() and len(points) % 3 == 0
        points = np.column_stack([points[:, 0], -points[:, 2], points[:, 1]])
        corners = points.reshape(-1, 3, 3)
        runtime += len(corners)
        area = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1) / 2
        slot = len(mesh.materials)
        mesh.materials.append(paint(f"{name} | {SLOTS[part['slot']]}", part['fill']))
        for triangle, size in zip(corners, area):
            if size < 1e-9:
                flat += 1
                continue
            face = work.faces.new([work.verts.new(corner) for corner in triangle])
            face.material_index = slot
    # Rejoin the triangle soup into connected, editable solids without moving a vertex.
    bmesh.ops.remove_doubles(work, verts=work.verts, dist=1e-4)
    work.normal_update()
    open_edges = sum(1 for edge in work.edges if len(edge.link_faces) == 1)
    solids, seen = [], set()
    for start in work.verts:
        if start in seen:
            continue
        stack, low, high = [start], [math.inf] * 3, [-math.inf] * 3
        while stack:
            vert = stack.pop()
            if vert in seen:
                continue
            seen.add(vert)
            low = [min(a, b) for a, b in zip(low, vert.co)]
            high = [max(a, b) for a, b in zip(high, vert.co)]
            stack.extend(edge.other_vert(vert) for edge in vert.link_edges)
        solids.append((low, high))
    floating = unsupported(solids)
    if floating:
        raise RuntimeError(f'{name}: {len(floating)} part(s) touch nothing: {floating}')
    work.to_mesh(mesh)
    work.free()
    changed = mesh.validate(verbose=False)
    obj = bpy.data.objects.new(name, mesh)
    obj['generated_by'] = 'src/09e-keepsakes.js'
    obj['runtime_triangles'] = runtime
    obj.location = (item['k'] * SPACING, -roads.index(item['road']) * SPACING, 0)
    bpy.data.collections[item['road'].title() + ' road'].objects.link(obj)
    low = [min(vert.co[axis] for vert in mesh.vertices) for axis in range(3)]
    high = [max(vert.co[axis] for vert in mesh.vertices) for axis in range(3)]
    report.append({
        'name': name, 'triangles': len(mesh.polygons), 'runtime_triangles': runtime, 'flat': flat,
        'solids': len(solids), 'open_edges': open_edges, 'validate_changed': bool(changed),
        'lowest_m': round(low[2], 3), 'size_m': [round(b - a, 2) for a, b in zip(low, high)],
    })

sun = bpy.data.objects.new('Low sun', bpy.data.lights.new('Low sun', 'SUN'))
sun.data.energy = 3.2
sun.data.angle = 0.2
sun.rotation_euler = (math.radians(52), 0, math.radians(-38))
scene.collection.objects.link(sun)
camera = bpy.data.objects.new('Review camera', bpy.data.cameras.new('Review lens'))
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 23
scene.collection.objects.link(camera)
scene.camera = camera
centre = Vector((1.5 * SPACING, -1.0 * SPACING, 1.2))
direction = Vector((0.42, 1.0, 0.80)).normalized()
camera.location = centre + direction * 40
camera.rotation_euler = (centre - camera.location).to_track_quat('-Z', 'Y').to_euler()

bpy.context.preferences.filepaths.save_version = 0
args.blend.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(args.blend), compress=True)
if args.renders:
    args.renders.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(args.renders.resolve() / 'keepsakes.png')
    bpy.ops.render.render(write_still=True)
for row in report:
    print('REPORT ' + json.dumps(row))
print('SAVED', args.blend)
