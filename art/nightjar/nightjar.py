"""Build Nightjar in the Blender 5.3 Python module. X = bow, Z = up, Z=0 is the waterline.
Run with the official bpy module in an empty Python process, never on an open user scene.
The native editable rig, GLB and offline triangle stream are exports of the same meshes.
"""
from math import sin, cos, pi, tau, radians
from pathlib import Path
import argparse
import random

import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('out', type=Path)
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
source = args.out / 'Chromatica-Nightjar.blend'
if not bpy.app.background or bpy.data.filepath or source.exists():
    raise RuntimeError('Build a new design in an empty, background-only session and a new output location.')

bpy.ops.wm.read_factory_settings(use_empty=True)
ctx = bpy.context
scene = ctx.scene
scene.name = 'CHROMATICA | Nightjar at Starwell'
scene.unit_settings.system = 'METRIC'
scene.render.fps = 24
scene.frame_start = 1
scene.frame_end = 120
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 20
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 2
scene.cycles.use_adaptive_sampling = True
scene.render.threads_mode = 'FIXED'
scene.render.threads = 6
scene.render.resolution_x = 1680
scene.render.resolution_y = 1120
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.filepath = '//Nightjar.png'
ctx.preferences.filepaths.save_version = 0


def collection(name, parent=None):
    folder = bpy.data.collections.new(name)
    (parent or scene.collection).children.link(folder)
    return folder


boat = collection('NIGHTJAR   /   5 s seam loop')
hull = collection('01   •   Hull & fittings', boat)
salon = collection('02   •   The lantern house', boat)
canvas = collection('03   •   Wing & jib', boat)
signals = collection('04   •   Promise lanterns', boat)
set_dressing = collection('LAKE   /   portrait only')
lighting = collection('LENS   /   Cycles')


def attach(name, data, group):
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    return obj


rig = attach('Nightjar   •   float control', None, boat)
rig.empty_display_type = 'CIRCLE'
rig.empty_display_size = 1.5
rig['Animation'] = 'Frames 1 to 120 at 24 fps. Frame 121 matches the start. Port is +Y.'
rig['Use'] = 'Starwell • Kilnwick • Windmere • Thornwake. The bottom of the keel sits below the water.'


def linear(hexcode):
    values = [int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in values)


palette = {}


def paint(name, color, metal=0, rough=.46, glow=0, runtime=None):
    color = (*linear(color), 1)
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.metallic = metal
    mat.roughness = rough
    mat.use_nodes = True
    bs = mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = color
    bs.inputs['Metallic'].default_value = metal
    bs.inputs['Roughness'].default_value = rough
    if glow:
        bs.inputs['Emission Color'].default_value = color
        bs.inputs['Emission Strength'].default_value = glow
    mat['nightjar_glow'] = glow if runtime is None else runtime
    palette[name] = mat
    return name


ink = paint('Midnight lacquer','101831',.17,.28)
shale = paint('Indigo strakes','243457',.19,.38)
teal = paint('Kingfisher enamel','08707C',.24,.32)
jade = paint('Malachite','18AAA8',.27,.35)
blue = paint('Blue slate','174459',.21)
copper = paint('Aged copper','B46732',.58,.38)
bronze = paint('Honey bronze','E19946',.66,.32,.055)
gold = paint('Gilded edges','FFCF78',.68,.26,.27)
thread = paint('Spun starlight','FFE49F',.28,.34,1.35,1.55)
silk = paint('Parchment','FFEDC6',0,.61,.14)
loom = paint('Burnt cedar','482036',.05)
cedar = paint('Cedar','A35139',.02)
maple = paint('Maple','CA8353',.02)
rope = paint('Braided flax','D6A66C',.02)
coral = paint('Madder silk','F14B46',0,.53,.17)
plum = paint('Damson','992046',.03)
petrol = paint('Sail 01 • deep water','13375A',0,.47,.12)
lagoon = paint('Sail 02 • tide','126084',0,.49,.15)
azure = paint('Sail 03 • wave','1596A6',0,.55,.16)
foam = paint('Sail 04 • foam','63E3CD',0,.54,.20)
pearl = paint('Sail 05 • nacre','B7F4DF',0,.48,.18)
orange = paint('Jib • papaya','F97E46',0,.51,.19)
honey = paint('Jib • apricot','FFB65E',0,.52,.23)
flame = paint('Paper light','FF9340',.02,.42,3.8,2.1)
yolk = paint('Lantern heart','FFCC66',.03,.42,5.6,3.3)
mote = paint('Soul light','FFF4BA',.02,.26,6.4,3.1)
seafoam = paint('Sea glass','66FFDE',.08,.26,2.8,1.5)
rose = paint('Orchard light','FF6996',0,.32,3.55,2.6)
wind = paint('Glass choir','61D8FF',0,.28,3.3,2.4)


class Part:
    """An editable subassembly. Sweep, lathe and loft keep their cross sections intact."""
    def __init__(self, name, folder, role='shell'):
        self.name = name
        self.folder = folder
        self.role = role
        self.vertices = []
        self.faces = []
        self.coats = []

    def vertex(self, p):
        self.vertices.append(tuple(p))
        return len(self.vertices)-1

    def face(self, pts, coat):
        self.pol([self.vertex(p) for p in pts],coat)

    def pol(self, idx, coat):
        self.faces.append(idx)
        self.coats.append(coat)

    def loft(self, rows, coat, caps=True, closed=True):
        ids = [[self.vertex(p) for p in ring] for ring in rows]
        if not callable(coat):
            fixed = coat
            coat = lambda i,j: fixed
        width = len(ids[0])
        for i, (a,b) in enumerate(zip(ids,ids[1:])):
            for j in range(width if closed else width-1):
                k = (j+1) % width
                self.pol([a[j],a[k],b[k],b[j]],coat(i,j))
        if caps:
            self.pol(list(reversed(ids[0])),coat(0,0))
            self.pol(ids[-1],coat(len(ids)-2,0))

    def rail(self, path, r, coat, sides=6):
        pts = [Vector(p) for p in path]
        rings = []
        prev = None
        for i,p in enumerate(pts):
            direction = (pts[min(i+1,len(pts)-1)] - pts[max(i-1,0)]).normalized()
            if prev is None:
                prev = Vector((0,0,1)) if abs(direction.z)<.88 else Vector((0,1,0))
            a = (prev - direction*prev.dot(direction)).normalized()
            b = direction.cross(a)
            size = r[i] if isinstance(r,(tuple,list)) else r
            rings.append([p + size*(a*cos(tau*j/sides)+b*sin(tau*j/sides)) for j in range(sides)])
            prev = a
        self.loft(rings,coat)

    def lathe(self,x,y,levels,coat,n=8):
        sections = [[(x+r*cos(tau*i/n),y+r*sin(tau*i/n),z) for i in range(n)] for z,r in levels]
        self.loft(sections,coat)

    def cube(self, center, size, coat):
        x,y,z = center
        a,b,h = [v*.5 for v in size]
        self.loft([[(x+i*a,y+j*b,z+k*h) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))] for k in (-1,1)],coat)

    def star(self,x,y,z,w,h,coat,n=4):
        rim = []
        for i in range(n*2):
            a = pi*i/n
            k = .27 if i%2 else 1
            rim.append((x+w*k*sin(a),y,z+h*k*cos(a)))
        for j,p in enumerate(rim):
            self.face([(x,y,z),rim[j-1],p],coat)

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices,[],self.faces)
        ordered = list(dict.fromkeys(self.coats))
        for m in ordered:
            mesh.materials.append(palette[m])
        indices = {m:i for i,m in enumerate(ordered)}
        for face,coat in zip(mesh.polygons,self.coats):
            face.material_index = indices[coat]
        if mesh.validate():
            raise ValueError('Invalid polygons: '+self.name)
        mesh.update()
        obj = attach(self.name,mesh,self.folder)
        if self.folder != set_dressing:
            obj.parent = rig
            obj['stream'] = self.role
        return obj


def arc(a,b,sag,segments=8):
    a,b = Vector(a),Vector(b)
    return [a.lerp(b,i/segments)-Vector((0,0,sag*sin(pi*i/segments))) for i in range(segments+1)]


# X stations, half-beams, sheer heights and keel heights, in metres.
stations = [
    (-4.14,.065,1.94,1.46),(-3.84,.47,1.57,.48),(-3.36,.824,1.30,-.065),
    (-2.74,1.05,1.15,-.32),(-1.92,1.173,1.045,-.47),(-.86,1.235,1.01,-.51),
    (.32,1.23,1.01,-.52),(1.4,1.15,1.065,-.47),(2.26,1.015,1.18,-.34),
    (3.02,.8,1.40,-.054),(3.69,.505,1.74,.38),(4.15,.206,2.185,1.06),
    (4.45,.047,2.64,1.91),
]


def shape(x):
    for a,b in zip(stations,stations[1:]):
        if a[0]-.00001<=x<=b[0]+.00001:
            k = (x-a[0])/(b[0]-a[0])
            return tuple(q+k*(r-q) for q,r in zip(a,b))[1:]
    raise ValueError('Outside the gunwale')


skin = Part('01.01 | Twelve-bay hull',hull)
section = [(.04,0),(.57,.204),(.825,.41),(.91,.526),(.945,.57),(.97,.74),(1,.90),(1,1)]
sections = []
for x,w,high,low in stations:
    band = [(x,w*u,low+(high-low)*v) for u,v in section]
    sections.append(band+[(x,-y,z) for x,y,z in reversed(band)])

strakes = [ink,shale,teal,gold,blue,shale,copper,maple,copper,shale,blue,gold,teal,shale,ink,ink]
skin.loft(sections,lambda i,j:strakes[j])
skin.finish()
trim = Part('01.02 | Swept kingfisher rails',hull)
for s in (-1,1):
    trim.rail([(x,s*w,high+.027) for x,w,high,low in stations],.067,gold,6)
    trim.rail([(x,s*w*1.005,high-.108) for x,w,high,low in stations],.052,teal,6)
    trim.rail([(x,s*w*.979,low+(high-low)*.745) for x,w,high,low in stations],.021,bronze,5)
    xs = [-3.35,-2.68,-1.96,-1.16,-.39,.39,1.17,1.92,2.57,3.10,3.56]
    for j,x in enumerate(xs):
        w,high,low = shape(x)
        z = low+(high-low)*.64
        r = (.112 if j%2 else .081) * (1 if abs(x)<2.7 else .75)
        yy = s*w*.968
        normal = Vector((x*.14,s,-.20)).normalized()
        center = Vector((x,yy,z))
        trim.rail([center-normal*.035,center+normal*.034],r,bronze,8)
        trim.rail([center+normal*.029,center+normal*.040],r*.68,flame if j%2 else seafoam,8)
    for x in [-2.85,-2.26,-1.57,-.81,0,.81,1.57,2.26,2.85]:
        w,high,low = shape(x)
        trim.rail([(x,s*w*.954,high-.162),(x,s*w*1.019,high+.031)],.036,gold,5)
trim.finish()

deck = Part('01.03 | Cedar deck and bollards',hull)
for j in range(10):
    rows = []
    for x,w,z,_ in stations:
        y0 = (-.94+.188*j)*w
        y1 = y0+.182*w
        rows.append([(x,y0,z+.018),(x,y1,z+.018)])
    deck.loft(rows,cedar if j%3 else maple,caps=False,closed=False)
for x in (-3.24,2.52):
    w,z,_ = shape(x)
    for s in (-1,1):
        deck.lathe(x,s*w*.82,[(z,.117),(z+.21,.088),(z+.24,.135),(z+.32,.115)],bronze)
deck.finish()


def lamp(part,x,y,z,k,light,frame=bronze):
    def turn(profile,coat):
        part.lathe(x,y,[(z+off*k,r*k) for off,r in profile],coat,8)
    turn([(-.34,.102),(-.236,.195),(.04,.229),(.238,.188),(.302,.112)],light)
    turn([(.237,.174),(.266,.278),(.385,.106),(.463,.048)],frame)
    turn([(-.426,.042),(-.345,.181),(-.281,.209)],frame)
    turn([(-.686,.011),(-.548,.055),(-.44,.019)],light)
    for j in range(4):
        a = j*pi/2
        part.rail([(x+k*r*cos(a),y+k*r*sin(a),z+k*h) for r,h in ((.179,-.315),(.235,.04),(.185,.28))],.013*k,frame,4)


figure = Part('01.04 | Crane prow and guiding lamp',hull)
figure.rail([(3.92,0,1.69),(4.26,0,1.982),(4.47,0,2.55),(4.73,0,2.81),(5.13,0,2.88),(5.37,0,2.805)],
            [.17,.154,.111,.09,.057,.013],gold)
figure.rail([(4.56,0,2.57),(4.97,0,2.73),(5.2,0,2.738)], [.10,.06,.015],ink)
figure.rail([(5.035,0,2.825),(5.035,0,2.298)],.018,bronze,5)
lamp(figure,5.035,0,1.877,.966,yolk)
for s in (-1,1):
    figure.rail([(4.24,.151*s,2.061),(4.13,.243*s,2.407),(3.92,.36*s,2.703)], [.082,.105,.012],jade,5)
    figure.rail([(4.42,.10*s,2.48),(4.26,.15*s,2.89),(4.08,.164*s,3.125)], [.075,.066,.011],gold,5)
    for j in range(3):
        t = j*.14
        figure.rail([(-3.46,.498*s,1.248),(-3.92-t,(.41+t)*s,1.68),(-4.445-t,(.635+t)*s,2.187-.332*j)],
                    [.086,.175,.014],(teal,gold,coral)[j],5)
figure.finish()

# A lantern maker's covered seat: curved tile rows, windows, transoms, and porch lights.
cabin = Part('02.01 | Lantern makers’ cabin',salon)
cabin.cube((-1.719,0,1.49),(2.39,1.614,.759),loom)
cabin.cube((-1.719,0,1.827),(2.256,1.651,.688),flame)
for y in (-.828,.828):
    for j in range(7):
        x = -2.866+.382*j
        cabin.cube((x,y,1.704),(.066,.092,1.045),loom)
        cabin.cube((x,y,1.571),(.096,.121,.075),gold)
    for z in (1.345,1.505,1.975,2.153):
        cabin.cube((-1.719,y,z),(2.423,.088,.058),copper if z==1.505 else ink)
for x in (-2.92,-.518):
    cabin.cube((x,0,1.736),(.079,1.609,.92),teal)
    for y in (-.49,.49):
        cabin.cube((x+.053,y,1.803),(.09,.38,.473),yolk)
    cabin.cube((x+.07,0,1.585),(.091,.484,1.096),loom)
cabin.finish()
roof = Part('02.02 | Tiled swept canopy',salon)
roof_x = [-3.188,-2.959,-2.58,-2.078,-1.7,-1.275,-.892,-.53,-.292]
roof_y = [-1.105,-.875,-.593,-.329,0,.329,.593,.875,1.105]


def tile(x,y):
    return (x,y,2.267+.345*(1-abs(y)/1.105)**1.6+.143*((x+1.735)/1.45)**4+.063*(abs(y)/1.1)**5)


roof.loft([[tile(x,y) for y in roof_y] for x in roof_x],lambda i,j: (teal,blue,teal,blue)[(i+j//2)%4],caps=False,closed=False)
for y in (-1.105,0,1.105):
    roof.rail([tile(x,y) for x in roof_x],.047 if y else .062,gold if y else bronze)
for j,x in enumerate(roof_x):
    roof.rail([tile(x,y) for y in roof_y],.048 if j in (0,8) else .024,bronze if j in (0,8) else jade,5)
roof.finish()
for idx, (city,light) in enumerate([('Kilnwick',flame),('Windmere',wind),('Thornwake',rose)]):
    housing = Part('04.0'+str(idx+1)+' | '+city+' • return lamp',signals,'light'+str(idx))
    for s in (-1,1):
        lamp(housing,-2.576+.836*idx,s*1.102,2.003,.623,light)
    housing.finish()

# A hollow spar, two tensioned sails with five reefing lines, and a swallowtail vane.
spars = Part('03.01 | Mast, shrouds and roller',canvas)


def mast(z):
    return .405-(z-1)*.043


spars.rail([(mast(z),0,z) for z in (1.03,4.8,7.67)],[.121,.085,.043],loom,8)
for z in (1.1,1.4,2.65,2.85,4.55,6.62,7.28,7.44,7.64):
    r = .114 if z<5 else .089
    spars.lathe(mast(z),0,[(z-.058,r+.013),(z+.045,r)],gold)
spars.lathe(mast(7.77),0,[(7.624,.016),(7.80,.119),(8.014,.011)],mote)
for s in (-1,1):
    spars.rail(arc((mast(6.87),0,6.87),(.42,s*1.21,1.07),.01),.012,rope,4)
spars.rail([(.098,0,7.51),(-4.102,0,1.89)],.018,bronze,5)
spars.rail([(.125,0,7.42),(4.385,0,2.578)],.019,thread,5)
spars.finish()


def wing(u,v):
    z = 2.94+4.367*v+.35*u**2*(1-v)-.163*sin(u*pi)*(1-v)
    x = mast(z)-.142-u*(3.98*(1-v)**.53+.073)
    y = -.42*sin(pi*u)*(.61+.39*sin(pi*v))+.058*v
    return Vector((x,y,z))


def jib(u,v):
    z = 2.19+4.48*v+.227*u*(1-v)+.104*sin(pi*u)*(1-v)
    x = mast(z)+.247+.23*(1-v)+u*(3.08*(1-v)+.108)
    y = -.286*sin(pi*u)*(.89-.751*v)+.119*v
    return Vector((x,y,z))


for project, name, dyes, bars in [
        (wing,'03.02 | The south wind', [petrol,lagoon,azure,azure,foam,pearl,silk], [0,.14,.32,.52,.71,.85,.955,1]),
        (jib,'03.03 | Dawn jib',[plum,coral,orange,honey,silk],[0,.112,.314,.582,.775,1])]:
    cloth = Part(name,canvas)
    us = [0,.034,.166,.333,.5,.667,.834,.953,1]
    def dye(i,j):
        if j in [0,len(us)-2]:
            return copper if project==wing else silk
        return dyes[i]
    cloth.loft([[project(u,v) for u in us] for v in bars],dye,caps=False,closed=False)
    cloth.finish()
    stays = Part(name+' • reef lines',canvas)
    for i,v in enumerate(bars):
        heavy = not i or i==len(bars)-1
        stays.rail([project(u,v) for u in us],.046 if heavy else .014,gold if heavy else bronze,5)
    for u in (0,1):
        stays.rail([project(u,v) for v in bars],.029,thread if u==1 else gold,5)
    if project==wing:
        stays.rail([wing(1,0),(-4.207,.02,3.225),(-4.425,.03,3.024)], [.064,.047,.011],gold,6)
        lamp(stays,-4.23,.025,2.807,.803,flame)
        for i in range(3):
            v = bars[i+1]
            point = wing(1,v)
            offset = Vector((-.072,0,-.205))
            stays.rail([point,point+offset],.014,bronze,4)
            x,y,z = point+offset
            stays.lathe(x,y,[(z-.161,.007),(z-.064,.046),(z,.01)],yolk,5)
    stays.finish()

# Raised appliqué, fitted to both faces of the billowing sail.
# Cut it on the sail's own lattice, not a camera-facing sticker.

def cloth_point(x,z,s):
    v = (z-2.94)/4.367
    for _ in range(3):
        u = (mast(z)-.142-x)/(3.98*max(.001,1-v)**.53+.073)
        v += (z-wing(u,v).z)/4.367
    p = wing(u,v)
    return Vector((x,p.y+s*.047,z))


inlay = Part('03.04 | Compass rosette • twelve roads',canvas)
windrose = Part('03.05 | First colour • guiding star',canvas,'aura')
xc,zc = -1.412,4.707
for s in (-1,1):
    def polar(a,r):
        return cloth_point(xc+r*sin(a),zc+r*cos(a),s)
    for j in range(12):
        angle = tau*j/12
        for r,d in ((.823,.011),(1.006,.018)):
            inlay.rail([polar(angle+tau/12*f,r) for f in (.062,.345,.655,.938)],d,thread if r>1 else gold,4)
        x,y,z = polar(angle,1.009)
        inlay.star(x,y,z,.053,.094,thread)
    for j in range(8):
        a = tau*j/8
        top = polar(a,1.244 if j%4==0 else 1.129 if j%2==0 else .77)
        left = polar(a-tau/16,.31)
        right = polar(a+tau/16,.31)
        mid = polar(a,.34)
        inlay.face([left,mid,top],thread)
        windrose.face([right,mid,top],seafoam)
        inlay.face([left,mid,polar(0,0)],gold)
        windrose.face([right,mid,polar(0,0)],mote)
    for x,z in [(-.314,5.949),(-3.082,3.50),(-3.173,3.946),(-2.605,3.40),(-.666,6.52),(-1.089,6.201)]:
        inlay.star(*cloth_point(x,z,s),.055,.117,thread)
inlay.finish()
windrose.finish()

# Independent second-colour pennant. The baked stream uses the lash point for its wind pivot.
vane = Part('03.06 | Second colour • forked vane',canvas,'vane')
strip = [(.1,0,7.504),(-.43,-.105,7.482),(-1.08,.126,7.644),(-1.635,.24,7.686),(-2.16,.078,7.52)]
for j,(a,b) in enumerate(zip(strip,strip[1:])):
    u,v = Vector(a),Vector(b)
    if j==3:
        vane.face([u+Vector((0,0,.204)),v+Vector((0,0,.154)),u],coral)
        vane.face([u-Vector((0,0,.204)),v-Vector((.136,0,.404)),u],coral)
    else:
        vane.face([u+Vector((0,0,.204)),v+Vector((0,0,.204)),v-Vector((0,0,.204)),u-Vector((0,0,.204))],coral)
flag = vane.finish()
pivot = Vector((.10,0,7.504))
for v in flag.data.vertices:
    v.co -= pivot
flag.location = pivot

# The traveller from the game, at the rail. Outline, free-floating soul and trailing scarf.
traveller = Part('01.05 | The traveller',hull)
traveller.lathe(1.355,-.454,[(1.09,.298),(1.553,.205),(1.858,.105)],ink)
traveller.lathe(1.355,-.454,[(1.094,.308),(1.127,.301)],gold)
traveller.lathe(1.355,-.454,[(1.694,.173),(1.808,.193),(1.857,.105)],coral)
traveller.lathe(1.397,-.454,[(1.84,.041),(1.907,.151),(2.041,.213),(2.166,.151),(2.216,.033)],mote)
traveller.rail([(1.273,-.575,1.771),(1.02,-.661,1.763),(.742,-.667,1.59),(.393,-.623,1.673)], [.048,.057,.076,.012],coral,4)
traveller.finish()
ties = Part('01.06 | Rope rail & fairleads',hull)
for s in (-1,1):
    last = None
    for x in (-.321,.272,.991,1.717,2.48,3.15):
        w,z,_ = shape(x)
        y = w*.948*s
        p = (x,y,z+.381)
        ties.rail([(x,y,z),p],.025,copper,5)
        ties.lathe(x,y,[(z+.35,.053),(z+.414,.036)],gold,5)
        if last:
            ties.rail(arc(last,p,.124,5),.014,rope,4)
        last=p
ties.finish()

# One seamless swell at 24 fps. Preserve the reference mesh transform at frame 1.
for frame in range(1,122,5):
    t = tau*(frame-1)/120
    rig.location.z = .105*sin(t)
    rig.rotation_euler.x = radians(1.74)*sin(t)
    rig.rotation_euler.y = radians(.875)*sin(2*t)
    flag.rotation_euler.z = .19*sin(2*t)+.077*sin(3*t)
    flag.rotation_euler.y = .052*sin(3*t)
    rig.keyframe_insert(data_path='location',frame=frame)
    rig.keyframe_insert(data_path='rotation_euler',frame=frame)
    flag.keyframe_insert(data_path='rotation_euler',frame=frame)
scene.frame_set(1)
ctx.view_layer.update()

# The lake, stars and distant harbour belong to the portrait. They never enter the game payload.
world = bpy.data.worlds.new('Dusk • sunglass')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.047,.09,.223,1)
world.node_tree.nodes['Background'].inputs[1].default_value = .56
cam_data = bpy.data.cameras.new('Starwell • 40.5 mm')
cam = attach('Nightjar | Portrait camera',cam_data,lighting)
cam.location = (6.31,-17.4,4.44)
cam.data.lens = 40.5
cam.data.clip_end = 450
look = Vector((.307,0,3.485))
cam.rotation_euler = (look-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera = cam
forward = Vector((look.x-cam.location.x,look.y-cam.location.y,0)).normalized()
right = Vector((forward.y,-forward.x,0))


def lake_point(x,y,z):
    return right*x + forward*y + Vector((0,0,z))


def light(name,typ,position,color,power,size,target=(0,0,2)):
    data = bpy.data.lights.new(name,typ)
    data.energy = power
    data.color = linear(color)
    obj = attach(name,data,lighting)
    obj.location = position
    if typ=='AREA':
        data.shape = 'DISK'
        data.size = size
        obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    else:
        data.shadow_soft_size = size
    return obj


light('01 | Solar silk','AREA',(3.9,-6.8,10.7),'FFE2BE',1180,7.4,(0,0,2.86))
light('02 | Moon rim','AREA',(-4.62,3.1,8.5),'7EDFFF',1770,5.3)
light('03 | Pier fill','AREA',(-5.27,-4.34,4.2),'91C6FF',585,4.1)
light('04 | Prow','POINT',(5.075,-.178,1.742),'FFB35B',53,.43)
light('05 | Cabin','POINT',(-1.818,-1.419,1.913),'FFAE49',42,.58)
light('06 | Soul','POINT',(1.417,-.601,2.151),'FFC36D',18,.32)

water = paint('Lake • indigo','0B2740',.34,.19)
mat = palette[water]
net = mat.node_tree
coord = net.nodes.new('ShaderNodeTexCoord')
scale = net.nodes.new('ShaderNodeVectorMath')
scale.operation = 'MULTIPLY'
scale.inputs[1].default_value = (.53,2.4,1)
noise = net.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 2.78
noise.inputs['Detail'].default_value = 2.75
noise.inputs['Roughness'].default_value = .48
bump = net.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = .266
bump.inputs['Distance'].default_value = .08
net.links.new(coord.outputs['Object'],scale.inputs[0])
net.links.new(scale.outputs[0],noise.inputs[0])
net.links.new(noise.outputs['Fac'],bump.inputs['Height'])
net.links.new(bump.outputs['Normal'],net.nodes['Principled BSDF'].inputs['Normal'])
water_mesh = Part('Starwell lake',set_dressing)
water_mesh.face([(-160,-160,0),(160,-160,0),(160,160,0),(-160,160,0)],water)
water_mesh.finish()


def emission(name,col,strength=1):
    paint(name,col)
    m = palette[name]
    graph = m.node_tree
    graph.nodes.clear()
    emit = graph.nodes.new('ShaderNodeEmission')
    emit.inputs[0].default_value = (*linear(col),1)
    emit.inputs[1].default_value = strength
    graph.links.new(emit.outputs[0],graph.nodes.new('ShaderNodeOutputMaterial').inputs['Surface'])
    return emit


sky = 'Night into dawn'
emit = emission(sky,'FFFFFF',.92)
net = palette[sky].node_tree
coord = net.nodes.new('ShaderNodeTexCoord')
split = net.nodes.new('ShaderNodeSeparateXYZ')
ramp = net.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.interpolation = 'EASE'
points = ramp.color_ramp.elements
points[0].color = (*linear('DC8095'),1)
points[1].color = (*linear('060B28'),1)
for at,col in ((.092,'A85C85'),(.247,'514686'),(.458,'1C3066'),(.81,'0C183B')):
    points.new(at).color = (*linear(col),1)
net.links.new(coord.outputs['Generated'],split.inputs[0])
net.links.new(split.outputs['Z'],ramp.inputs[0])
net.links.new(ramp.outputs[0],emit.inputs[0])
scenery = Part('Velvet sky',set_dressing)
scenery.face([lake_point(x,58,z) for x,z in ((-61,-1),(61,-1),(61,25),(-61,25))],sky)
scenery.finish()

rng = random.Random(1212)
emission('Far hills','524173',.83)
emission('Near hills','253466',.75)
emission('Sleeping coast','101B3C',.71)
emission('Amber afterlight','FF9550',3.2)
emission('Dust of stars','B6E2FF',2.6)
emission('Gleaming','FFDB8A',4.2)
emission('Window dusk','FFBC62',2.6)
hills = Part('Distant shores',set_dressing)
for y,material in ((45,'Far hills'),(31,'Near hills'),(19,'Sleeping coast')):
    pts = []
    for j in range(52):
        x = j*1.45-37
        height = (1.72+.58*sin(x*.75)+1.088*sin(x*.309+1.7)+1.48*rng.random()+max(0,abs(x)-4)*.146)*y/49
        pts.append([lake_point(x,y,-.34),lake_point(x,y,height)])
    hills.loft(pts,material,caps=False,closed=False)
hills.finish()


def speck(target,x,y,z,r,coat,star=False):
    pos = lake_point(x,y,z)
    up = Vector((0,0,1))
    if not star:
        target.face([pos-right*r,pos+up*r*1.15,pos+right*r,pos-up*r*1.15],coat)
    else:
        for k in range(4):
            u = tau*k/4
            v = u+pi/4
            p = right*(r*.66*sin(u))+up*(r*cos(u))
            q = right*(r*sin(v))+up*(r*cos(v))
            target.face([pos,p*.95+pos,q*.21+pos],coat)
            target.face([pos,p*.95+pos,q.cross(forward)*.21+pos],coat)


stars = Part('The long shore • starlights',set_dressing)
for j in range(329):
    x = rng.uniform(-28,28)
    z = rng.uniform(3.56,19.52)
    flash = j%31==0
    speck(stars,x,48,z,rng.uniform(.097,.204) if flash else rng.uniform(.009,.031),
          'Dust of stars' if j%9 else 'Gleaming',flash)
for j in range(95):
    x = rng.uniform(-17,17)
    z = rng.uniform(.1,.52)
    speck(stars,x,17.5,z,rng.uniform(.018,.057),'Window dusk')
for i in range(31):
    x = rng.uniform(-12,12)
    y = rng.uniform(4.9,15.6)
    z = rng.uniform(.07,.38)
    p = lake_point(x,y,0)
    stars.lathe(p.x,p.y,[(z-.068,.048),(z,.091),(z+.169,.073),(z+.229,.026)],'Amber afterlight',5)
    stars.lathe(p.x,p.y,[(z+.148,.104),(z+.282,.016)],copper,5)
stars.finish()

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.overlay.show_overlays = False
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
            area.spaces.active.shading.color_type = 'MATERIAL'
            area.spaces.active.shading.light = 'STUDIO'

scene.timeline_markers.new('Ebb',frame=1)
scene.timeline_markers.new('Crest',frame=31)
scene.timeline_markers.new('Trough',frame=91)
scene.timeline_markers.new('Loop',frame=121)
ctx.view_layer.update()
scene.frame_set(1)
for obj in ctx.selected_objects:
    obj.select_set(False)
rig.select_set(True)
ctx.view_layer.objects.active = rig
print('Saving',source,flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
