"""Publish the editable Nightjar rig as an animated GLB and a compact offline game mesh.
Use the same .blend as the source of truth; this script opens it read-only in the bpy module.
No launch of the desktop, network, JSON loader or glTF loader in game.
"""
from pathlib import Path
from math import isfinite
import argparse
import base64
import json
import struct
import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('--asset', type=Path, default=Path(__file__).resolve().parents[2]/'src'/'09k-nightjar-data.js')
parser.add_argument('--render', type=Path)
args = parser.parse_args()
if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError('Use a new Python process with the official bpy module')
source=args.source.resolve()
bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
scene=bpy.context.scene
boat=bpy.data.collections['NIGHTJAR   /   5 s seam loop']
subjects=sorted(boat.all_objects,key=lambda obj:obj.name)
rig = next(o for o in subjects if o.type=='EMPTY')
flag = next(o for o in subjects if o.get('stream')=='vane')
assert scene.frame_start==1 and scene.frame_end==120 and scene.render.fps==24

# Sample the native controls, including the closing key, in Y-up coordinates.
# The game's XZY Euler order is equivalent to Blender XYZ after axis conversion.
keys=[]
for frame in range(1,122):
    scene.frame_set(frame)
    values=[rig.location.z,rig.rotation_euler.x,-rig.rotation_euler.y,
            flag.rotation_euler.z,-flag.rotation_euler.y]
    assert all(isfinite(v) for v in values)
    keys.append([round(v,7) for v in values])
assert max(abs(a-b) for a,b in zip(keys[0],keys[-1])) < 0.00001
assert max(k[0] for k in keys) > .09
assert max(k[3] for k in keys) > .12
scene.frame_set(1)

# Encode each position once, then one three-index face and a material/light word.
# Normals are baked here. The colour slots remain editable by the real game save.
coordinates={}
materials={}
paints=[]
scale=2048
roles=['shell','aura','light0','light1','light2','vane']
triangles={role:[] for role in roles}
mesh_count=0
for obj in subjects:
    if obj.type!='MESH':
        continue
    mesh_count+=1
    mesh=obj.data
    mesh.calc_loop_triangles()
    for face in mesh.loop_triangles:
        vertices=[]
        for vi in face.vertices:
            x,y,z=mesh.vertices[vi].co
            vertices.append(tuple(round(coord*scale) for coord in (x,z,-y)))
        a,b,c=map(Vector,vertices)
        assert (b-a).cross(c-a).length>0, (obj.name,vertices)
        coat=mesh.materials[face.material_index]
        if coat.name not in materials:
            materials[coat.name]=len(paints)
            color=[round(v,6) for v in coat.diffuse_color[:3]]
            paints.append(color+[round(coat['nightjar_glow'],4)])
        x,y,z=face.normal
        shade=round(128*(.748+.178*abs(y)+.247*z+.104*x))
        assert 0<shade<256
        corners=[coordinates.setdefault(v,len(coordinates)) for v in vertices]
        item=(*corners,materials[coat.name]+256*shade)
        triangles[obj['stream']].append(item)
assert len(coordinates)<65536 and len(paints)<256 and all(triangles.values())
assert mesh_count==19

def encode(fmt,records):
    record=struct.Struct(fmt)
    return base64.b64encode(b''.join(record.pack(*entry) for entry in records)).decode('ascii')


asset={
    'scale':scale,
    'colors':paints,
    'frames':keys,
    'pivot':[round(float(v),6) for v in (flag.location.x,flag.location.z,-flag.location.y)],
    'counts':{key:len(triangles[key]) for key in roles},
    'xyz':encode('<3h',coordinates),
    'faces':encode('<4H',(entry for name in roles for entry in triangles[name]))
}
args.asset.parent.mkdir(exist_ok=True,parents=True)
args.asset.write_text('/* Nightjar: baked from the native Blender rig by art/nightjar/export.py */\n'
                      +'CH.NightjarAsset='+json.dumps(asset,separators=(',',':'))+';\n',encoding='utf-8',newline='\n')
print('CHECK: identical first and closing poses, no degenerate faces after packing.',flush=True)
print('MODEL:',mesh_count,'meshes,',len(coordinates),'positions,',sum(asset['counts'].values()),'triangles',asset['counts'],flush=True)

# Include the closing pose in the portable GLB. The timeline in the .blend stays 1..120.
for obj in bpy.context.selected_objects:
    obj.select_set(False)
for obj in subjects:
    obj.select_set(True)
bpy.context.view_layer.objects.active=rig
scene.frame_end=121
glb=source.with_name('Nightjar.glb')
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',use_selection=True,
                          export_yup=True,export_animations=True,export_animation_mode='SCENE',
                          export_frame_range=True,export_frame_step=1,export_current_frame=False,
                          export_anim_slide_to_zero=True)
scene.frame_end=120

# Some versions of the Blender exporter split one timeline into a clip per controller.
# Group the native channels, leaving all mesh buffers and samples untouched.
blob=glb.read_bytes()
length=struct.unpack_from('<I',blob,12)[0]
meta=json.loads(blob[20:20+length])
combined={'name':'Nightjar • one swell','samplers':[],'channels':[]}
for clip in meta['animations']:
    offset=len(combined['samplers'])
    combined['samplers'].extend(clip['samplers'])
    for entry in clip['channels']:
        entry['sampler']+=offset
        combined['channels'].append(entry)
meta['animations']=[combined]
assert len(combined['channels'])==3
text=json.dumps(meta,separators=(',',':')).encode('utf-8')
text+=b' '*(-len(text)%4)
chunks=struct.pack('<I4s',len(text),b'JSON')+text+blob[20+length:]
glb.write_bytes(struct.pack('<4sII',b'glTF',2,len(chunks)+12)+chunks)
print('SAVED',args.asset,glb,flush=True)
if args.render:
    scene.frame_set(1)
    scene.render.filepath=str(args.render.resolve())
    bpy.ops.render.render(write_still=True)
