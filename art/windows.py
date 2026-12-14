"""Bake eight miniature interiors. Run from the repo root with
blender -b --factory-startup -P art/windows.py
The normal npm build uses only the resulting JPEG.
"""
import math
import random
from functools import cache
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

cos, sin, pi, tau = math.cos, math.sin, math.pi, math.tau
rng = random.Random(25)
scene = bpy.data.scenes.new("Christmas window displays")
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 3
scene.cycles.sample_clamp_indirect = 8
scene.render.resolution_percentage = 100
scene.render.resolution_x = 4 * 288
scene.render.resolution_y = 2 * 360
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 91
scene.render.filepath = str(Path(__file__).resolve().parents[1] / "src-globe" / "windows.jpg")
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
prefs = bpy.context.preferences.addons["cycles"].preferences
for api, *_ in prefs.get_device_types(bpy.context):
    if api == "OPTIX":
        devices = prefs.get_devices_for_type(api)
        if any(d.type == api for d in devices):
            prefs.compute_device_type = api
            for d in devices:
                d.use = d.type == api
            scene.cycles.device = "GPU"
        break

camera = bpy.data.cameras.new("Display camera")
camera.type = "ORTHO"
camera.ortho_scale = 16
scene.camera = bpy.data.objects.new(camera.name, camera)
scene.collection.objects.link(scene.camera)
scene.camera.location = (0, -10, 5)
scene.camera.rotation_euler.x = pi / 2

oak, walnut, pine = "8a4220", "441b0d", "0e5237"
scarlet, wine, teal = "c21423", "730d1b", "12525e"
gold, cream, brass = "ffbe4d", "fff0cc", "bf7726"
black, pearl, tan = "201521", "fffaf3", "d9894c"
light, fire = "ffe286", "ff761e"


@cache
def material(hexcolor):
    m = bpy.data.materials.new(hexcolor)
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    color = [pow(v / 255, 2.2) for v in bytes.fromhex(hexcolor)] + [1]
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = .38
    if hexcolor in (gold, brass):
        bsdf.inputs["Metallic"].default_value = .68
        bsdf.inputs["Roughness"].default_value = .22
    if hexcolor in (light, fire):
        bsdf.inputs["Emission Color"].default_value = color
        bsdf.inputs["Emission Strength"].default_value = 8 if hexcolor == light else 5
    return m


@cache
def primitive(kind, col, radius=1):
    mesh = bpy.data.meshes.new(kind)
    bm = bmesh.new()
    if kind == "sphere":
        bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1)
    elif kind == "box":
        bmesh.ops.create_cube(bm, size=1)
    else:
        bmesh.ops.create_cone(bm, cap_ends=True, segments=36, radius1=1, radius2=radius, depth=1)
    bm.to_mesh(mesh)
    bm.free()
    if kind != "box":
        for face in mesh.polygons:
            face.use_smooth = len(face.vertices) <= 4
    mesh.materials.append(material(col))
    return mesh


def put(data, x, y, z, scale=(1, 1, 1), angle=0, bevel=0):
    ob = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(ob)
    ob.location = (x + ox, y, z + oz)
    ob.scale = scale
    ob.rotation_euler.y = angle
    if bevel:
        mod = ob.modifiers.new("Soft edges", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        mod.harden_normals = True
    return ob


def box(col, x, y, z, w, d, h, angle=0, bevel=.045):
    return put(primitive("box", col), x, y, z, (w, d, h), angle, bevel)


def ball(col, x, y, z, r, d=None, h=None, angle=0):
    return put(primitive("sphere", col), x, y, z, (r, d or r, h or r), angle)


def drum(col, x, y, z, r, h, taper=1):
    return put(primitive("cone", col, taper), x, y, z, (r, r, h), bevel=.024)


def tube(col, points, r):
    data = bpy.data.curves.new("Fillet", "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = r
    data.bevel_resolution = 2
    poly = data.splines.new("POLY")
    poly.points.add(len(points) - 1)
    for p, xyz in zip(poly.points, points):
        p.co = (*xyz, 1)
    data.materials.append(material(col))
    put(data, 0, 0, 0)


def lamp(x, y, z, watts, radius=.3, tint=(1, .54, .21)):
    data = bpy.data.lights.new("Candlelight", "POINT")
    data.energy = watts
    data.color = tint
    data.shadow_soft_size = radius
    put(data, x, y, z)


def star(x, y, z, r, col=gold):
    # Faceted tin star.
    vs = [(0, -.3*r, 0)]
    for i in range(10):
        a = tau*i/10
        size = r if i % 2 == 0 else r*.44
        vs.append((size*sin(a), 0, size*cos(a)))
    mesh = bpy.data.meshes.new("Star")
    mesh.from_pydata(vs, [], [(0, i+1, (i+1) % 10+1) for i in range(10)])
    mesh.materials.append(material(col))
    put(mesh, x, y, z)


def parcel(x, y, z, w, h, col, tie=gold):
    box(col, x, y, z+h*.5, w, w*.76, h)
    box(col, x, y, z+h*.92, w*1.06, w*.82, h*.18)
    box(tie, x, y, z+h*.52, w*.19, w*.84, h*1.05)
    box(tie, x, y, z+h*.53, w*1.015, w*.8, h*.12)
    for s in [-1, 1]:
        ball(tie, x+s*.128*w, y, z+h+.082*w, .16*w, .09*w, .072*w, -s*.46)


def candles(x, y, z, h):
    drum(brass, x, y, z, .23, .1)
    drum(cream, x, y, z+h*.5, .135, h)
    ball(light, x, y, z+h+.14, .055, .05, .135, .12)
    lamp(x, y-.04, z+h+.18, 16, .09)


def surround(i):
    wall = ["bd7635", "a9643c", "266258", "b96d36", "ecd094", "b55d2b", "9e552c", "2a6761"][i]
    box(wall, 0, 2, 2.5, 4, .15, 5)
    for j in range(-7, 8):
        box(wall, j*.28, 1.9, 2.5, .014, .041, 5)
    for s in [-1, 1]:
        box(oak, 1.99*s, .35, 2.5, .08, 3.3, 5)
        box(walnut, 0, .35, 2.5+s*2.495, 4, 3.3, .08)
        # Velvet drapes, curved toward the tiebacks.
        cloth = [wine, pine, scarlet, teal][i % 4]
        for j in range(5):
            def fold(u):
                return (s*(2.04-(j+1)*(.067+.069*abs(u-.42)**.75+
                                       .11*max(0, u-.42)**1.4)),
                        -.87+.043*(j % 2), 5*u)
            tube(cloth, [fold(k/40) for k in range(41)], .102)
        for j in range(2):
            tube(gold, [(s*2, -1.06, 1.97+j*.05), (s*1.58, -1.04, 2.11+j*.05)], .028)
        ball(gold, 1.58*s, -1.03, 2.1, .067)
        drum(brass, 1.57*s, -1.01, 1.91, .078, .24, .33)
    for j in range(27):
        x = j*.15-1.95
        z = 4.91-.38*cos(1.2*x)
        ball(pine if j % 3 else "15422a", x, -.57, z, .2, .17, rng.uniform(.15, .28))
        if j % 2:
            ball(light, x, -.754, z-.105, .044)
        else:
            ball(scarlet if j % 4 else gold, x, -.713, z-.12, .092)
    box(oak, 0, 0, .12, 4, 2.5, .24)
    box(brass, 0, -1.25, .21, 4, .04, .05)
    lamp(-.85, -2.65, 3.7, 195, 1.1, (1, .74, .49))
    lamp(1.18, -.7, 3.94, 92, .61)
    lamp(.05, .86, 3.51, 154, .68)


def tree():
    drum(walnut, 0, .2, .6, .224, 1.1)
    for i in range(5):
        r = 1.39-.22*i
        z = .66+i*.587
        drum(pine, 0, .26, z+.55, r, 1.19, .064)
        for j in range(13):
            a = (j+.5)*pi/13
            x, y = r*.88*cos(a), .24-r*.88*sin(a)
            h = z+.21-.082*cos(a*4+i)
            if j % 2 == 1:
                ball([gold, scarlet, cream][(i+j) % 3], x, y, h, .123-.009*i)
            else:
                ball(light, x, y, h, .046)
        lamp(.43*r*(-1)**i, .12-r, z+.23, 7, .16)
    star(0, -.22, 4.12, .458, light)
    for j, col in enumerate([scarlet, teal, cream, wine]):
        parcel(-1.14+j*.74, -.63, .22, .672, [.62, .42, .53, .76][j], col)


def fireplace():
    box("793b24", 0, .66, 1.43, 3.4, 1.06, 2.48)
    box(black, 0, .045, 1.08, 2.31, .17, 1.66)
    for s in [-1, 1]:
        box(tan, 1.36*s, .02, 1.36, .404, .49, 2.32)
        box(cream, 1.36*s, -.04, 2.31, .58, .58, .21)
        candles(1.24*s, -.08, 2.77, .56)
        ball(wine, .8*s, -.56, 1.99, .2, .18, .48, -.21*s)
        ball(scarlet, .67*s, -.56, 1.61, .314, .2, .194, .22*s)
        drum(cream, .88*s, -.56, 2.38, .248, .224)
    box(oak, 0, .14, 2.591, 3.63, 1.017, .27)
    box(gold, 0, -.396, 2.55, 3.55, .078, .06)
    for i in range(7):
        x = -.78+.258*i
        h = rng.uniform(.52, 1.11)
        flame = drum(fire, x, -.27, .48+h*.5, .221, h, .02)
        flame.rotation_euler.y = .18*(-1)**i
        ball(light, x, -.45, .57, .106, .076, rng.uniform(.14, .34))
    for s in [-1, 1]:
        box(walnut, .364*s, -.66, .457, 1.12, .17, .19, -.13*s, .1)
    lamp(0, -.62, .77, 68, .41, (1, .24, .036))
    for i in range(24):
        a = i*tau/24
        ball(pine, .62*cos(a), 1.36, 3.61+.62*sin(a), .199)
        if i % 3 == 0:
            ball(scarlet if i % 2 else gold, .62*cos(a), 1.17, 3.61+.62*sin(a), .103)
    star(0, 1, 3.59, .34)

def train():
    for i, x in enumerate([-1.08, 0, 1.08]):
        w = .88
        box(walnut, x, 0, .954, w*1.156, .69, .207)
        for s in [-1, 1]:
            ball(black, x+.254*s, -.36, .578, .259, .121, .259)
            ball(brass, x+.254*s, -.486, .578, .148, .043, .148)
        if i == 0:
            box(scarlet, x, 0, 1.52, w, .74, .916)
            drum(black, x-.15, 0, 2.2, .167, .63, 1.32)
            drum(gold, x-.15, 0, 2.51, .28, .132)
            star(x, -.4, 1.54, .358)
            for j in range(5):
                ball(cream, x-.15+.31*j, .1, 2.97+.188*j, .144+.038*j)
        elif i == 1:
            box(oak, x, 0, 1.95, w, .72, 1.88)
            box(light, x, -.37, 2.24, .61, .04, .81)
            box(brass, x, -.428, 2.24, .064, .061, .83)
            box(wine, x, 0, 2.95, 1.16, .94, .21)
        else:
            box(pine, x, 0, 1.38, w, .72, .71)
            parcel(x, .13, 1.73, .71, .72, scarlet)
            parcel(x-.094, .13, 2.48, .48, .44, cream)
    for x, z in [(-.83, 3.92), (.58, 3.56), (1.29, 4.05)]:
        tube(brass, [(x, .84, z), (x, .84, 5)], .016)
        star(x, .81, z, .319, light)


def drummer():
    for s in [-1, 1]:
        drum(teal, s*.32, 0, 1.01, .226, 1.44)
        drum(black, s*.32, 0, .62, .254, .684)
        drum(gold, s*.32, 0, .92, .266, .106)
        drum(wine, s*.76, 0, 2.02, .218, 1.16)
        drum(gold, s*.76, 0, 2.52, .266, .196)
        ball(cream, s*.76, 0, 1.34, .21)
        ball(cream, s*.52, .16, 2.91, .249, .24, .446)
    drum(scarlet, 0, 0, 2.03, .56, 1.32, 1.11)
    drum(black, 0, 0, 1.616, .594, .208)
    box(brass, 0, -.601, 1.639, .347, .09, .231)
    for i in range(3):
        box(gold, 0, -.598, 1.89+.224*i, .766, .083, .054)
        for s in [-1, 1]:
            ball(brass, .392*s, -.59, 1.89+.224*i, .077)
    drum("ec995e", 0, 0, 3.05, .565, .856)
    drum(black, 0, 0, 3.91, .61, .966, 1.14)
    drum(gold, 0, 0, 3.53, .64, .113)
    star(0, -.72, 3.981, .344)
    for s in [-1, 1]:
        ball(black, .247*s, -.532, 3.206, .072, .046, .097)
        ball(wine, .348*s, -.483, 3.04, .092)
        ball(black, .142*s, -.59, 2.922, .177, .078, .074, -.31*s)
        parcel(1.1*s, -.45, .24, .84, .66+.16*s, pine if s > 0 else wine)
    ball(tan, 0, -.621, 3.039, .103, .146, .157)


def bakery():
    for j, z in enumerate([.35, 1.63, 2.96]):
        box(oak, 0, .23, z, 3.93, 1.48, .176)
        box(gold, 0, -.536, z-.047, 3.91, .05, .047)
        for k in range(j+2):
            x = ((k+.5)/(j+2)-.5)*3.18
            r = 1.26/(j+2)
            h = rng.uniform(.34, .55)
            drum(pearl, x, .17, z+.13, r*1.13, .08)
            drum(walnut if k % 2 else tan, x, .17, z+.18+h*.5, r, h)
            for f in [.48, 1]:
                drum(cream, x, .17, z+.172+h*f, r*1.02, .092)
            for n in range(11):
                a = tau*n/11
                ball(scarlet, x+r*.79*cos(a), .17+r*.79*sin(a), z+.303+h, .094)
            if j == 0:
                star(x, .16, z+.52+h, .21, light)


def library():
    for i in range(5):
        z = .38+i*.834
        box(oak, 0, 1.17, z, 3.98, .987, .121)
        x = -1.82
        while x < 1.84:
            w = rng.uniform(.143, .315)
            h = rng.uniform(.497, .759)
            col = rng.choice([wine, pine, scarlet, teal, tan, cream, walnut])
            box(col, x+w*.5, 1.16, z+.059+h*.5, w-.01, .6, h)
            for y in [.14, .78]:
                box(brass, x+w*.5, .852, z+.06+h*y, w-.02, .033, .038)
            x += w
    # Wingback chair and reading lamp.
    box(wine, .54, .148, 1.384, 1.61, .42, 2.22, bevel=.2)
    for s in [-1, 1]:
        box(scarlet, .54+s*.726, -.244, .84, .363, 1.25, 1.18, bevel=.25)
    box(wine, .54, -.44, .58, 1.39, .83, .57, bevel=.26)
    box(pine, .521, -.316, 1.394, 1, .33, 1.013, .209, .19)
    star(.521, -.49, 1.394, .402)
    drum(gold, -.91, -.22, 1.81, .047, 3.08)
    drum(brass, -.91, -.22, .33, .39, .17)
    drum(light, -.91, -.22, 2.96, .597, .871, .56)
    lamp(-.91, -.25, 2.44, 61)


def presents():
    for i, col in enumerate([wine, teal, pine]):
        x = i*1.05-1.05
        z = .246
        for j in range([2, 4, 3][i]):
            h = rng.uniform(.61, .94)
            parcel(x+.077*(-1)**j, .21, z, 1.088-j*.127, h, [col, cream, scarlet, teal][j],
                   gold if j != 1 else wine)
            z += h*1.018
        tube(gold, [(x, -.08, 4.63), (x, -.08, z+.476)], .012)
        star(x, -.09, z+.57, .439, light)


def baubles():
    for i in range(5):
        x = (i-2)*.682
        z = [3.16, 2.43, 3.49, 2.78, 3.73][i]
        r = [.39, .416, .599, .376, .315][i]
        tube(brass, [(x, 0, 5), (x, 0, z)], .018)
        drum(brass, x, 0, z+r, .126, .177)
        ball([scarlet, gold, wine, gold, pine][i], x, 0, z, r)
        star(x, -r, z, r*.654, gold if i % 2 == 0 else cream)
    for i in range(5):
        candles((i-2)*.557, -.15, .29, [1.26, .71, 1.45, 1.09, .684][i])


for index, display in enumerate([tree, fireplace, train, drummer, bakery, library, presents, baubles]):
    ox, oz = -6+4*(index % 4), 5-5*(index//4)
    surround(index)
    display()

bpy.ops.render.render(scene=scene.name, write_still=True)
