"""Build the Lanternwake props scene with the official bpy module (background only).

Input: JSON from export_props.py. Output: an editable, inspected .blend and review renders.
Three.js is Y-up; Blender is Z-up, so (x, y, z) becomes (x, -z, y).
"""
from pathlib import Path
import argparse
import base64
import json
import math

import bpy
import numpy as np
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('props', type=Path)
parser.add_argument('blend', type=Path)
parser.add_argument('--renders', type=Path)
args = parser.parse_args()
if not bpy.app.background or bpy.data.filepath or args.blend.exists():
    raise RuntimeError('Use an empty background bpy session and a new output path.')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'CHROMATICA | Lanternwake props'
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 10
scene.cycles.use_denoising = True
scene.render.resolution_x = 760
scene.render.resolution_y = 470
scene.view_settings.view_transform = 'AgX'
world = bpy.data.worlds.new('Lanternwake night')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.006, 0.011, 0.034, 1)
scene.world = world

material = bpy.data.materials.new('Lanternwake | runtime vertex light')
material.use_nodes = True
nodes = material.node_tree.nodes
nodes.clear()
attribute = nodes.new('ShaderNodeAttribute')
attribute.attribute_name = 'Col'
emit = nodes.new('ShaderNodeEmission')
emit.inputs['Strength'].default_value = 1.0
output = nodes.new('ShaderNodeOutputMaterial')
material.node_tree.links.new(attribute.outputs['Color'], emit.inputs['Color'])
material.node_tree.links.new(emit.outputs['Emission'], output.inputs['Surface'])

data = json.loads(args.props.read_text(encoding='utf-8'))
assert data['schema'] == 1
groups = {}
report = []


def decode(text, kind, width):
    return np.frombuffer(base64.b64decode(text), dtype=kind).reshape(-1, width)


for item in data['props']:
    p = decode(item['p'], '<f4', 3).astype(np.float64)
    c = decode(item['c'], '<f4', 3)
    tris = decode(item['i'], '<u4', 3)
    assert np.isfinite(p).all() and np.isfinite(c).all() and tris.max() < len(p)
    verts = np.column_stack([p[:, 0], -p[:, 2], p[:, 1]])
    low, high = verts.min(axis=0), verts.max(axis=0)
    centre = np.array([(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, low[2]])
    verts -= centre
    a, b, d = verts[tris[:, 0]], verts[tris[:, 1]], verts[tris[:, 2]]
    flat = int((np.linalg.norm(np.cross(b - a, d - a), axis=1) < 1e-10).sum())
    mesh = bpy.data.meshes.new(item['name'])
    mesh.vertices.add(len(verts))
    mesh.vertices.foreach_set('co', verts.ravel())
    mesh.loops.add(tris.size)
    mesh.loops.foreach_set('vertex_index', tris.ravel().astype(np.int32))
    mesh.polygons.add(len(tris))
    mesh.polygons.foreach_set('loop_start', np.arange(0, tris.size, 3, dtype=np.int32))
    mesh.polygons.foreach_set('loop_total', np.full(len(tris), 3, dtype=np.int32))
    mesh.update(calc_edges=True)
    colour = mesh.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    colour.data.foreach_set('color', np.column_stack([c, np.ones(len(c), np.float32)]).ravel())
    mesh.materials.append(material)
    changed = mesh.validate(verbose=False)
    folder = groups.get(item['group'])
    if folder is None:
        folder = groups[item['group']] = bpy.data.collections.new(item['group'])
        scene.collection.children.link(folder)
    obj = bpy.data.objects.new(item['name'], mesh)
    obj['generated_by'] = item['source']
    obj['runtime_triangles'] = int(item['triangles'])
    folder.objects.link(obj)
    report.append({'name': item['name'], 'group': item['group'], 'triangles': len(mesh.polygons),
                   'runtime_triangles': item['triangles'], 'flat': flat, 'validate_changed': bool(changed),
                   'size_m': [round(float(v), 3) for v in high - low]})

# A row per collection, laid out on the ground plane for editing.
y = 0.0
for folder in groups.values():
    x = 0.0
    depth = 0.0
    for obj in folder.objects:
        size = obj.dimensions
        obj.location = (x + size.x / 2, y, 0)
        x += size.x + max(1.5, 0.25 * size.x)
        depth = max(depth, size.y)
    y -= depth + max(3.0, 0.25 * depth)

camera = bpy.data.objects.new('Review camera', bpy.data.cameras.new('Review lens'))
scene.collection.objects.link(camera)
camera.data.lens = 50
scene.camera = camera
bpy.context.view_layer.update()


def frame(objects):
    points = [obj.matrix_world @ Vector(corner) for obj in objects for corner in obj.bound_box]
    low = Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points)))
    high = Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points)))
    centre = (low + high) / 2
    radius = max((high - low).length / 2, 0.3)
    direction = Vector((0.62, -1.0, 0.58)).normalized()
    fov = 2 * math.atan(18 / camera.data.lens * scene.render.resolution_y / scene.render.resolution_x)
    camera.location = centre + direction * radius / math.tan(fov / 2) * 1.08
    camera.rotation_euler = (centre - camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.clip_end = 2000


bpy.context.preferences.filepaths.save_version = 0
args.blend.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(args.blend), compress=True)
if args.renders:
    args.renders.mkdir(parents=True, exist_ok=True)
    for name, folder in groups.items():
        for other in groups.values():
            other.hide_render = other is not folder
        frame(list(folder.objects))
        scene.render.filepath = str(args.renders / (name.replace(' / ', '-').replace(' ', '-') + '.png'))
        bpy.ops.render.render(write_still=True)
print('REPORT ' + json.dumps(report))
print('SAVED', args.blend)
