"""Build the black Prius and bake the shared half meshes for the card.

blender -b --factory-startup --python-exit-code 1 -P art/prius.py
Pass -- path/to/Prius.blend to keep an editable copy as well.
"""
import base64
import json
import struct
import sys
from math import cos, sin, pi, tau, exp, sqrt, copysign
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
AXLES = (-1.365, 1.385)
HUB, TRACK = .349, .778
scene = bpy.data.scenes.new("Prius | Midnight Black")
bpy.context.window.scene = scene
parts = []
collections = {}


def material(name, rgb, finish=0, rough=.42, metallic=0, coat=0):
    mat = bpy.data.materials.new(name)
    rgb_linear = [((v / 255 + .055) / 1.055)**2.4 if v > 10 else v / 3294.6
                  for v in bytes.fromhex(rgb)]
    mat.diffuse_color = (*rgb_linear, 1)
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = mat.diffuse_color
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Coat Weight'].default_value = coat
    bsdf.inputs['Coat Roughness'].default_value = .105
    if isinstance(finish, (float, int)) and finish > 0:
        bsdf.inputs['Emission Color'].default_value = mat.diffuse_color
        bsdf.inputs['Emission Strength'].default_value = finish
    mat['rgb'], mat['finish'] = int(rgb, 16), finish
    return mat


paint = material('Midnight Black', '101115', 'paint', .21, .55, .55)
glass = material('Privacy glass', '101923', 'glass', .145, .12, .28)
screen = material('Windscreen', '111b24', 'screen', .125, .08, .27)
black = material('Satin black', '151820', 0, .38)
shadow = material('Recess', '050609', 0, .69)
rubber = material('Sidewall', '1b1c20', 0, .65)
piano = material('Gloss black', '0c0f14', -2, .23, .25, .28)
graphite = material('Black alloy', '272b33', -1, .26, .72, .28)
steel = material('Rotor', '383a3e', 0, .49, .58)
satin = material('Satin edge', '575e68', -1, .28, .72)
chrome = material('Brightwork', 'bac3ce', -1, .16, .85)
lens = material('Projector', '708aa3', -1, .17, .55, .36)
red = material('Ruby lens', '81121b', 0, .2, .18, .4)
white_led = material('Daylight', 'c9e8ff', 3.15)
red_led = material('Light bar', 'ff0d04', 2.55)
brake_led = material('Stop', 'ff1606', 4.5)
amber = material('Signal', 'ff8809', 4.2)
marker = material('Side marker', 'ff6505', 1.85)


def mix(a, b, t):
    return a + (b-a)*t


def ramp(x, a, b):
    t = max(0, min(1, (x-a)/(b-a)))
    return t*t*(3-2*t)


def span(a, b, n):
    return [mix(a, b, i/n) for i in range(n+1)]


def spline(table, x):
    """Cubic interpolation of rail coordinates at unevenly spaced stations."""
    i = next((i for i in range(len(table)-1) if x <= table[i+1][0]), len(table)-2)
    p, a, b, q = table[max(0, i-1)], table[i], table[i+1], table[min(len(table)-1, i+2)]
    h = b[0]-a[0]
    t = max(0, min(1, (x-a[0])/h))
    return tuple(mix(u, v, t*t*(3-2*t)) + h*t*(1-t)*(
        (1-t)*(v-start)/(b[0]-p[0]) - t*(end-u)/(q[0]-a[0]))
        for start, u, v, end in zip(p[1:], a[1:], b[1:], q[1:]))


def xyz(p):
    # Profiles are in card coordinates (length, height, half-width).
    x, y, z = p
    return Vector((x, -z, y))


def link(name, data, collection):
    if collection not in collections:
        collections[collection] = bpy.data.collections.new(collection)
        scene.collection.children.link(collections[collection])
    ob = bpy.data.objects.new(name, data)
    collections[collection].objects.link(ob)
    return ob


def panel(name, mat, rows, outward=None, group='body', normals=None, smooth=True):
    """One editable quad patch. Link its opposite side and the repeated wheels."""
    n = len(rows[0])
    assert n > 1 and all(len(row) == n for row in rows), name
    pts = [xyz(p) for row in rows for p in row]
    faces = [(i-n-1, i-1, i, i-n) for i in range(n+1, len(pts)) if i % n]
    if outward is not None:
        a, b, c, d = faces[len(faces)//2]
        if (pts[c]-pts[a]).cross(pts[d]-pts[b]).dot(xyz(outward)) < 0:
            faces = [f[::-1] for f in faces]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(pts, [], faces, shade_flat=not smooth)
    mesh.materials.append(mat)
    mesh.update()
    if normals:
        mesh.normals_split_custom_set_from_vertices([xyz(v).normalized() for v in normals])
    elif mat in (paint, glass, screen) and all(row[0][2] == 0 for row in rows):
        # Tangency across the mirror plane keeps the roof highlight continuous.
        mesh.normals_split_custom_set_from_vertices([
            Vector((v.normal.x, 0, v.normal.z)).normalized() if v.index % n == 0
            else v.normal for v in mesh.vertices])
    parts.append((group, mat, mesh))
    for side in ([1] if group == 'unique' else [1, -1]):
        for x in (AXLES if group == 'wheel' else [0]):
            ob = link(name, mesh, group.title())
            ob.scale.y = side
            if group == 'wheel':
                ob.location = xyz((x, HUB, TRACK*side))
            if group in ('brake', 'signal'):
                ob.hide_render = ob.hide_viewport = True
    return mesh


def tube(name, mat, path, radius, group='body', sides=5):
    path = list(map(Vector, path))
    rows = []
    normal = (path[1]-path[0]).orthogonal().normalized()
    for i, p in enumerate(path):
        tangent = (path[min(len(path)-1, i+1)]-path[max(0, i-1)]).normalized()
        binormal = tangent.cross(normal).normalized()
        normal = binormal.cross(tangent)
        rows.append([p + radius*(normal*cos(a) + binormal*sin(a)) for a in span(0, tau, sides)])
    panel(name, mat, rows[::-1], group=group)


# Each row follows the belt, the centre line, then the rail between the
# roof and side glass. Sweeping the stations in plan rounds both bumpers.
#    belt x, y   centre x, y     rail x, y, half width
rails = [
    (-1.85, .788, -2.300, .676, -2.122, .720, .715),
    (-1.78, .804, -2.196, .743, -2.024, .781, .737),
    (-1.62, .837, -1.947, .833, -1.810, .849, .759),
    (-1.43, .868, -1.644, .915, -1.588, .911, .776),
    (-1.285,.891, -1.412, .967, -1.387, .950, .776),
    (-1.16, .910, -1.270, .994, -1.167, .973, .757),
    (-1.06, .916, -1.151, 1.028,-1.052, 1.002,.745),
    (-.82,  .902, -.891, 1.125, -.810, 1.090, .704),
    (-.51,  .905, -.561, 1.249, -.506, 1.201, .653),
    (-.20,  .921, -.244, 1.345, -.198, 1.292, .609),
    (.135,  .940, .113,  1.413, .135,  1.359, .579),
    (.429,  .956, .427,  1.434, .429,  1.380, .567),
    (.672,  .973, .682,  1.431, .672,  1.377, .569),
    (.944,  .997, .975,  1.400, .944,  1.345, .579),
    (1.186,1.027, 1.242, 1.349, 1.186, 1.291, .599),
    (1.412,1.060, 1.509, 1.285, 1.437, 1.224, .622),
    (1.613,1.063, 1.788, 1.210, 1.698, 1.151, .647),
    (1.777,1.053, 2.052, 1.140, 1.954, 1.094, .673),
    (1.86, 1.046, 2.219, 1.105, 2.112, 1.067, .687),
]
NOSE, TAIL = rails[0][0], rails[-1][0]


def belt(x):
    return spline(rails, x)[0]


def width(x, y):
    """The rocker fold climbs aft. The two wheel shoulders swell independently."""
    h = belt(x) - y
    shoulder = ramp(h, -.025, .12)
    hip = exp(-((x-1.35)/.57)**2) + .82*exp(-((x+1.36)/.48)**2)
    fold = .209+.149*(x+.36)+.044*(x+.35)**2
    arch = min(sqrt((x-c)**2+max(0, y-HUB)**2) for c in AXLES)
    return (.864 + .016*hip + .019*shoulder - .023*(h/.88)**2
            - .012*ramp(h, .14, .285) + .006*ramp(h, .31, .5)
            - .016*ramp(y, fold+.055, fold-.115)*ramp(x, -.64, -.25)*ramp(x, 1.79, .89)
            + .009*exp(-((y-.213)/.031)**2) - .018*ramp(y, .2, .147)
            + .011*ramp(arch, .567, .419) - .006*ramp(x, 1.53, 1.86)
            - .040*ramp(x, 1.275, 1.99)*ramp(y,.655,1.23)**1.4
            - .007*ramp(x, -1.46, -1.85))


def side(x, y, lift=0):
    return (x, y, width(x, y)+lift)


def top(s, u, lift=0):
    by, cx, cy, rx, ry, rz = spline(rails, s)
    if u <= 1:
        # Two raised pressings run out into the corners of the windscreen.
        hood = ramp(s, -1.095, -1.37)
        rib = exp(-((u-.815)/.132)**2)*hood*.018*ramp(s, NOSE, -1.693)
        x = mix(cx, rx, .65*u*u+.35*u**5)
        y = mix(cy, ry, .72*u*u+.28*u**5) + rib
        return x, y+lift, u*rz
    t = u-1
    # Rounded rain rail into a raked, slightly convex glass plane.
    ease = .063*(1-exp(-t*14))
    window = ramp(s, -1.26, -.8)*ramp(s, 1.69, 1.39)
    dy = mix(t*t*(2-t), t-ease*(1-t), window)
    dz = mix(1-(1-t)**1.86, t+.18*sin(pi*t)+ease*(1-t), window)
    dz -= .15*t*t*(1-t)*(1-window)
    return mix(rx, s, t), mix(ry, by, dy)+lift*(1-t), mix(rz, width(s, by), dz)+lift*t


# Columns are shared with the bumper skins including the return at each end.
across = [0, .15, .3, .45, .55, .63, .7, .76, .815, .865, .93, .975, 1,
          1.035, 1.09, 1.18, 1.32, 1.5, 1.68, 1.82, 1.94, 2]
stations = [x for a, b in zip(rails, rails[1:]) for x in span(a[0], b[0], 4)[:-1]] + [TAIL]
roof = [[top(x, u) for u in across] for x in stations]
panel('Bonnet • canopy • deck', paint, roof, (0, 1, 0))

# Cut the wheel openings at their true radii. Differentiate the intact door
# surface at fixed height so the highlights do not climb into the arches.
ARCH = .393
stations_side = span(NOSE, TAIL, 62)
for c in AXLES:
    stations_side = [x for x in stations_side if abs(x-c) > ARCH+.015]
    stations_side += [c+ARCH*cos(a) for a in span(0, pi, 40)]
levels = [0, .038, .068, .095, .135, .18, .23, .29, .35, .41, .47, .53, .60,
          .67, .73, .79, .86, .92, .966, 1]


def lower(x):
    return .153 + .015*ramp(abs(x), 1.73, 1.86) + .019*ramp(abs(x), .86, .962)*ramp(abs(x), 1.15, 1)


def flank(x, t):
    return side(x, mix(lower(x), belt(x), t))


def side_normal(x, y):
    h = .001
    return width(x-h, y)-width(x+h, y), width(x, y-h)-width(x, y+h), 2*h


rows, normals = [], []
for x in sorted(stations_side):
    dx = min(abs(x-c) for c in AXLES)
    cut = HUB+sqrt(max(0, ARCH*ARCH-dx*dx)) if dx < ARCH-1e-6 else lower(x)
    row = []
    for t in levels:
        y = max(mix(lower(x), belt(x), t), cut+(belt(x)-cut)*t*.05)
        row.append(side(x, y))
        normals.append(side_normal(x, y))
    rows.append(row)
panel('Fenders and doors', paint, rows, (0, 0, 1), normals=normals)
for c in AXLES:
    def arch(r, offset):
        return [side(c+r, lower(c+r), offset),
                *[side(c+r*cos(a), HUB+r*sin(a), offset) for a in span(0, pi, 40)],
                side(c-r, lower(c-r), offset)]
    rim = arch(ARCH, .002)
    panel('Wheelhouse', shadow, [rim, [(x, y, .54) for x, y, z in rim],
                                  [(c, .20, .54) for _ in rim]], (0, -1, 0))
    panel('Arch moulding', black, [rim, arch(.403, .011), arch(.432, .009), arch(.439, .002)],
          (0, 0, 1))
    panel('Arch bevel', graphite, [arch(.432, .009), arch(.436, .007)], (0, 0, 1))
panel('Floor pan', shadow, [[(x, .181, z) for z in [0, .64]] for x in [-1.94, 1.94]], (0,-1,0))


# Bumper sections give the change in depth below the leading/trailing edge,
# followed by the outward swell at the corner. Continue into the side skin.
front_profile = [(0, 0, 0), (.013,.008,.001), (.061,.021,.006), (.079,.016,.009),
                 (.111,.005,.012), (.174,.008,.019), (.267,.028,.021),
                 (.336,.042,.017), (.416,.048,.012), (.482,.035,.005), (.55,.087,-.017)]
rear_profile = [(0,0,0), (.014,-.003,.004), (.048,-.025,.009), (.10,-.044,.017),
                (.158,-.056,.025), (.216,-.062,.035), (.274,-.055,.047),
                (.377,-.027,.059), (.426,.003,.066), (.458,.029,.073),
                (.514,.065,.078), (.579,.08,.073), (.725,.061,.061),
                (.801,.049,.052), (.849,.055,.043), (.890,.014,.016), (.941,-.118,-.030)]


def end(s, u, y, lift=0):
    front = s == NOSE
    x, high, z = top(s, u)
    d = (high-y)/(high-lower(s))
    profile = front_profile if front else rear_profile
    dx, dz = spline(profile, d*profile[-1][0])
    corner = ramp(u, .77, 2)
    z += dz*ramp(u, .54, 1.4)*(1-corner) + (width(s, y)-width(s, belt(s)))*corner
    x += dx*(1-corner)
    # The lower glass surround and the bumper roll out around the rear quarters.
    if not front:
        z += .011*sin(pi*corner)*ramp(d, .04, .5)
    return x + (-1 if front else 1)*lift*(1-corner), y, z + lift*ramp(u, .74, 1.6)


def front(u, y, lift=0):
    return end(NOSE, u, y, lift)


def rear(u, y, lift=0):
    return end(TAIL, u, y, lift)


for s, name, profile in [(NOSE, 'Wraparound nose', front_profile), (TAIL, 'Liftgate and rear apron', rear_profile)]:
    fractions = sorted(set(round(f, 5) for f in
        [d/profile[-1][0] for d, *_ in profile] + [1-t for t in levels]))
    rows = [[end(s, u, mix(top(s, u)[1], lower(s), d)) for u in across] for d in fractions]
    ends = panel(name, paint, rows, (s, 0, 0))
    ends.normals_split_custom_set_from_vertices([
        xyz(side_normal(s, v.co.z)).normalized() if (v.index+1)%len(across)==0
        else Vector((v.normal.x, 0, v.normal.z)).normalized() if v.index%len(across)==0
        else v.normal for v in ends.vertices])
    panel('Undertray', shadow, [rows[-1], [(s, .176, z*.74) for x, y, z in rows[-1]]], (0,-1,0))


def glass_panel(name, mat, rows):
    panel(name, mat, rows, (0, 1, 0))
    for edge in [rows[0], rows[-1], [r[-1] for r in rows]]:
        tube('Glass seal', shadow, edge, .0046)


def glazing(s, u, offset=.004):
    x, y, z = top(s, u)
    return x, y+offset, z


# The side glass describes one pointed loop. A slanted B pillar and the
# inset rear handle break the reflections without squaring off the openings.
glass_panel('Windscreen', screen, [[glazing(x, u) for u in across[:13]]
                                  for x in span(-1.15, -.157, 19)])
glass_panel('Backlight', glass, [[glazing(x, .954*u) for u in across[:13]]
                                 for x in span(.929, 1.844, 22)])
panel('Wiper recess', shadow, [[glazing(s, u, .005) for u in across[:13]]
                               for s in [-1.188, -1.15]], (0, 1, 0))
for s in [-1.18, -1.158]:
    tube('Wiper', black, [glazing(s+.027*u, u, .014) for u in span(.025, .88, 10)], .006)
tube('Bonnet side cut', shadow, [top(x, .975, .002) for x in span(-1.771, -1.18, 19)], .0034)
tube('Bonnet front cut', shadow, [top(-1.775-.012*(1-u*u), u, .002) for u in across[:12]], .0035)
tube('Roof channel', shadow, [glazing(s, .978, .003) for s in span(-.164, .934, 22)], .004)


def window(s, v, offset=.009):
    a, b = spline(window_outline, s)
    t = mix(a, b, v)
    x, y, z = top(s, 1+t)
    return x, y+.27*offset, z+offset


window_outline = [
    (-1.041,.482,.513), (-1.01,.357,.623), (-.886,.228,.81), (-.697,.146,.935),
    (-.54,.112,.944), (-.25,.088,.942), (.25,.08,.94), (.8,.092,.936),
    (1.14,.141,.92), (1.285,.216,.884), (1.413,.374,.782),
    (1.489,.527,.67), (1.504,.588,.618)]
xs = sorted(set(span(-1.04, 1.50, 45)+[p[0] for p in window_outline]))
window_rows = [[window(x, v) for v in [0, .12, .29, .54, .80, 1]] for x in xs]
panel('Side glazing', glass, window_rows, (0, 0, 1))
for v in [0, 1]:
    tube('Window frame', black, [window(x, v, .012) for x in xs], .009)
panel('Belt reveal', graphite, [[window(x, v, .021) for v in [.981, 1.005]] for x in xs], (0,0,1))
for a,b,w in [(-.842,-.873,.011), (-.543,-.596,.009), (.307,.198,.054),
              (1.01,.966,.012), (1.205,1.23,.012), (1.291,1.362,.014)]:
    panel('Pillar', black, [[window(mix(a, b, t)+j, t, .014) for j in [-w,0,w]]
                            for t in span(0, 1, 8)], (0, 0, 1))
panel('Concealed rear pull', piano, [[window(1.144+u+.051*t, t, .021) for u in [0,.032,.116]]
                                    for t in [.16, .26, .72, .925]], (0,0,1))
tube('Rear pull edge', graphite, [window(1.171+.067*t, t, .023) for t in [.25,.58,.85]], .006)


def seam(name, path, group='body'):
    tube(name, shadow, [side(x, y, .002) for x,y in path], .0037, group)


for a, b, c in [(-.91, -.932, -.864), (.198, .159, .185), (1.352, 1.400, 1.354)]:
    stop = .781 if a > 1 else .224
    seam('Door shut line', [(a+(b-a)*sin(pi*t)+(c-a)*t, mix(belt(a), stop, t))
                             for t in span(0,1,16)])
    tube('Door to glass', shadow, [top(a, u, .004) for u in [2,1.96,1.91,1.86]], .003)
seam('Rocker joint', [(x, .22+.008*x) for x in span(-.949,.963,32)])
seam('Front return', [(-1.85, .75), (-1.75,.741), (-1.632,.69)])
seam('Rear return', [(1.61,.724), (1.75,.764), (1.86,.798)])


def oval(a, b, n=24, power=1):
    def shape(v):
        return copysign(abs(v)**power, v)
    return [(a*shape(cos(t)), b*shape(sin(t))) for t in span(0,tau,n)]


seam('Fuel door', [(1.579+u, .932+v+.06*u) for u,v in oval(.107,.074,28,.58)], 'unique')
panel('Handle well', black, [[side(.024+r*u,.824+r*v,.005) for u,v in oval(.069,.041,16)]
                             for r in [.012,1]], (0,0,1))
panel('Front door handle', piano,
      [[side(x, .822+y*r+.041*x, .018+z*r) for y,z in oval(.02,.021,10,.78)]
       for x,r in [(-.112,.09),(-.088,.75),(-.046,1),(.101,1),(.128,.78),(.132,.1)]], (0,0,1))
tube('Handle bevel', satin, [side(x,.831+.041*x,.036) for x in [-.086,-.038,.042,.101]], .0027)

# Raised mirror pods taper into a black foot, with a separate glass face.
tube('Mirror support', black, [window(-.737,.87), (-.690,.947,.895), (-.627,.963,.97)], .027, sides=8)


def pod(x, r, a):
    return x, 1.008+.057*r*sin(a)+.011*r*cos(a), .978+.115*r*cos(a)


angles = span(0, tau, 22)
panel('Mirror housing', paint, [[pod(x, r, a) for a in angles]
          for x,r in [(-.729,.04),(-.718,.48),(-.682,.85),(-.63,1),(-.582,.986),(-.573,.9)]], (0,0,-1))
panel('Mirror inset', satin, [[pod(x, r, a) for a in angles]
                             for x,r in [(-.574,.921),(-.569,.03)]], (1,0,0))
tube('Mirror gasket', black, [pod(-.575,.915,a) for a in angles], .008)
tube('Mirror repeater', lens, [(-.719,1.008,.955),(-.714,1.005,1.036),
                                (-.682,1.004,1.077),(-.632,1.004,1.094)], .004)
fin = [(1.016,1.391,.019), (1.079,1.426,.015), (1.124,1.44,.011),
       (1.166,1.44,.009), (1.179,1.347,.025), (1.016,1.367,.019)]
panel('Shark fin', piano, [[(x,y,0),(x,y,z)] for x,y,z in fin], (0,1,0))
panel('Fin cheeks', piano, [[(x,y,z),(1.126,1.386,.021)] for x,y,z in fin], (0,0,1))


# Windowed strips on the aprons. Both edges are sampled on the same skin
# as the paint, including the change of curvature around the lamp corners.
def strip(name, mat, at, bounds, lift, group='body', samples=2, depth=1):
    rows = []
    for (a, b, c), (d, e, f) in zip(bounds, bounds[1:]):
        for t in span(0,1,samples)[:-1]:
            rows.append([at(mix(a,d,t), y, lift) for y in span(mix(b,e,t),mix(c,f,t),depth)])
    rows.append([at(d, y, lift) for y in span(e,f,depth)])
    panel(name, mat, rows, (-1,0,0) if at in (front, headlamp) else (1,0,0), group)


def headlamp(u, h, lift):
    # Positive h climbs back over the sharp leading edge onto the hood.
    if h > 0:
        x,y,z = top(NOSE+h, u)
        return x-lift*.68, y+lift, z+lift*ramp(u,.84,1.28)
    return front(u, top(NOSE,u)[1]+h, lift)


strip('Upper intake', shadow, headlamp, [(0,-.067,-.004),(.26,-.065,-.003),(.50,-.063,-.003)], .005, depth=4)
strip('Air guide', graphite, headlamp, [(.105,-.037,-.032),(.46,-.035,-.03)], .008)
strip('Lamp bezel', piano, headlamp, [
    (.424,-.064,-.003), (.6,-.072,0), (.86,-.078,0), (1,-.075,0),
    (1.13,-.065,0), (1.23,-.028,0), (1.315,-.002,0)], .005, samples=4, depth=6)
strip('Hammerhead surround', black, headlamp, [
    (.652,0,.002), (.81,0,.019), (1,0,.036), (1.19,0,.062),
    (1.295,0,.109), (1.445,.088,.162), (1.62,.195,.228), (1.745,.28,.282)], .006)
for mat, lift, g in [(lens, .011, 'body'),(white_led,.015,'running')]:
    strip('Sickle • lower blade', mat, headlamp, [
        (.493,-.021,-.008), (.70,-.025,-.006), (.93,-.025,-.003),
        (1.076,-.019,-.002), (1.169,-.002,0)], lift, g, 5, 2)
    strip('Sickle • return', mat, headlamp, [
        (.712,.003,.004), (.91,.015,.020), (1.136,.022,.036), (1.169,0,.043),
        (1.233,.003,.055), (1.39,.110,.133), (1.577,.199,.211)], lift, g, 4)
    strip('Projector array', mat, headlamp, [(.544,-.059,-.052),(.769,-.06,-.047),
                                             (.818,-.059,-.047)], lift, g, 5)
    for u in [.905,.978]:
        strip('Projector lens', mat, headlamp, [(u,-.055,-.043),
              (u+.008,-.063,-.034),(u+.035,-.062,-.034),(u+.043,-.052,-.044)], lift, g)
strip('Turn repeater', amber, headlamp, [(.704,-.052,-.038),(1.096,-.05,-.035)], .021, 'signal', 8)
for c, direction in zip(AXLES, [-1,1]):
    for mat, offset, g in [(red,.004,'body'),(marker,.008,'running'),(amber,.011,'signal')]:
        if direction == 1 and mat != red:
            continue
        panel('Wheel arch reflector', mat,
              [[side(c+direction*r*cos(a), HUB+r*sin(a), offset) for r in [.454,.472]]
               for a in span(.17, .54, 7)], (0,0,1), g)

# Blacked-out trapezoidal grille with a chamfered rim, four horizontal
# vanes and inset corner vents. The bright lip is narrow even at the ends.
strip('Lower surround', black, front, [(0,.163,.395),(.653,.164,.395),(.767,.17,.378),
      (.848,.175,.341),(.952,.182,.284),(1.015,.22,.242)], .006, samples=5, depth=7)
strip('Lower intake', shadow, front, [(0,.212,.356),(.644,.21,.355),(.707,.216,.326),
      (.776,.233,.249)], .011, samples=6, depth=4)
strip('Intake bevel', satin, front, [(0,.358,.374),(.636,.358,.373),(.71,.342,.362),
      (.824,.249,.277),(.837,.206,.235)], .016, samples=4)
for i in range(4):
    y = .231+i*.0335
    strip('Lower grille slat', graphite, front, [(0,y,y+.009),(.75-.031*i,y,y+.009)], .019, samples=12)
for u in [.103,.333,.572,.664]:
    strip('Intake fin', black, front, [(u,.215,.348),(u+.009,.215,.348)], .017)
strip('Front splitter', graphite, front, [(0,.161,.183),(.4,.164,.184),(.812,.169,.176),
      (.926,.18,.201)], .015, samples=5)
strip('Corner vent', black, front, [(.881,.206,.267),(1.11,.214,.269),(1.28,.227,.258),
      (1.39,.228,.23)], .012)
strip('Vent blade', graphite, front, [(.938,.246,.259),(1.14,.246,.253),(1.271,.24,.242)], .016)
tube('Bumper return', shadow, [front(u, .75+.042*(u-2), .004) for u in span(1.34,2,10)], .0035)
tube('Quarter return', shadow, [rear(u, .798+.053*(2-u), .004) for u in span(1.38,2,10)], .0035)

# The stamped ovals sit on the slope of the hood, the tail and each hub.
def emblem(at, scale=1, group='body', half=True):
    for w,h,cy in [(.059,.034,0),(.014,.03,0),(.045,.013,.012)]:
        angles = span(-pi/2, pi/2 if half else 1.5*pi, 16)
        tube('Oval emblem', chrome, [at(scale*w*cos(a),scale*(cy+h*sin(a))) for a in angles],
             .0045*scale, group, 5)


emblem(lambda u,v: (-2.252+v*.832, .724+v*.555, u))
# Smoked full-width panel. The last section drops into a thin dark blade
# continuing the hatch outline down the rear corner.
tail_bounds = [(0,.875,1.105),(.46,.874,1.103),(.80,.872,1.09),(.97,.871,1.07),
               (1.105,.868,1.065),(1.196,.851,1.061),(1.332,.786,1.052),
               (1.467,.701,1.036),(1.534,.767,1.002),(1.60,.93,.96)]
# Keep the rib at the top flush with the lip of the deck.
rows = []
for u in sorted(set([p[0] for p in tail_bounds]+span(0,1.59,36))):
    bottom, upper = spline(tail_bounds,u)
    high = min(top(TAIL,u)[1],upper)
    rows.append([rear(u, y, .008) for y in span(bottom,high,11)])
panel('Smoked tail mask', piano, rows, (1,0,0))
tube('Liftback lip', piano, [top(TAIL,u,.005) for u in across[:18]], .009)
tube('Garnish lower edge', graphite, [rear(u,.88,.015) for u in span(0,1.061,22)], .004)
strip('Tail lens', red, rear, [(0,.963,.988),(.575,.958,.987),(.704,.944,.985),
      (.963,.942,.978),(1.076,.939,.97),(1.19,.941,.961)], .017, samples=5)
strip('Rear running light', red_led, rear, [(0,.968,.986),(.548,.966,.984),
      (.726,.953,.975),(.991,.949,.972),(1.13,.947,.966),(1.199,.943,.954)], .021, 'running', 5)
strip('Crystal lens', satin, rear, [(.974,.977,.985),(1.126,.966,.981),(1.206,.94,.972),
      (1.273,.938,.941)], .022)
strip('Rear signal', amber, rear, [(.77,.917,.936),(.966,.916,.935),
      (1.146,.91,.929)], .021, 'signal', 4)
strip('Stop lights', brake_led, rear, [(.657,.944,.966),(.865,.938,.967),
      (1.123,.935,.957)], .025, 'brake', 5)
emblem(lambda u,v: rear(u/.687, 1.032+v,.018), .762)
tube('Liftgate cut', shadow, [rear(.84, y,.016) for y in span(1.074,.743,14)]+
     [rear(u,y,.01) for u,y in [(.821,.716),(.788,.705),(.74,.701),(.61,.699),(.36,.696),(0,.695)]], .004)
tube('Liftgate release', black, [rear(u,.922,.013) for u in [0,.119,.2]], .012)
strip('Rear valance', black, rear, [(0,.255,.515),(.533,.257,.514),(.635,.259,.485),
      (.828,.262,.368),(.904,.264,.337),(1.181,.269,.323),(1.37,.269,.274)], .006, samples=5, depth=8)
strip('Diffuser step', graphite, rear, [(0,.458,.481),(.442,.457,.479),(.529,.444,.471),
      (.661,.316,.368),(.726,.284,.307),(1.24,.278,.289)], .014, samples=5)
strip('Apron recess', shadow, rear, [(0,.27,.446),(.45,.271,.444),(.506,.274,.42),
      (.656,.28,.299)], .011, samples=5, depth=5)
strip('Rear reflector', red, rear, [(.829,.331,.344),(.901,.318,.354),(1.099,.32,.35),
      (1.252,.313,.319)], .015, samples=4)
strip('Diffuser lip', graphite, rear, [(0,.239,.249),(.816,.244,.253),(1.163,.249,.258)], .010, samples=9)


# Wide, low lettering follows the crown of the hatch. One asymmetric mesh
# group also holds the fuel filler on the driver's side.
letters = [
    [(0,0),(0,1),(.9,1),(1,.88),(1,.57),(.9,.49),(0,.49)],
    [(0,0),(0,1),(.9,1),(1,.9),(1,.62),(.89,.52),(0,.52),(.67,.52),(1,0)],
    [(.5,0),(.5,1)],
    [(0,1),(0,.18),(.10,0),(.9,0),(1,.18),(1,1)],
    [(1,1),(.1,1),(0,.88),(0,.63),(.1,.52),(.9,.52),(1,.4),(1,.13),(.9,0),(0,0)]
]
for i, glyph in enumerate(letters):
    path = []
    for a,b in glyph:
        z = (2-i)*.154+(.5-a)*.057
        x,y,_ = rear(abs(z)/.687, .817+.021*b, .011)
        path.append((x,y,z))
    tube('P R I U S'[2*i]+' • hatch script', chrome, path, .0046, 'unique', 6)
strip('Registration surround', shadow, rear, [(0,.275,.437),(.368,.276,.436),(.387,.309,.407)],
      .026, samples=6)


# Build the wheel once in axle space. Keep the rubber, rim barrel, disc,
# split spokes, machined facets and hub in one rotating batch in the card.
def radial(a, r, depth, lateral=0):
    return r*cos(a)-lateral*sin(a), r*sin(a)+lateral*cos(a), depth


def lathe(name, mat, profile, segments=48):
    rows = [[radial(a,r,z) for a in span(0,tau,segments)] for r,z in profile]
    panel(name, mat, rows[::-1] if profile[0][0] > .2 and profile[-1][1] > profile[0][1] else rows,
          group='wheel')


lathe('Tyre', rubber, [(.25,-.089),(.291,-.103),(.321,-.096),(.343,-.078),
      (.349,-.059),(.349,.059),(.343,.078),(.333,.092),(.302,.106),(.276,.106),(.254,.098)])
lathe('Rubber bead', black, [(.269,.104),(.271,.109),(.277,.109),(.28,.105)])
lathe('Sidewall ridge', black, [(.307,.105),(.311,.106),(.314,.101)])
lathe('Rim barrel', shadow, [(.001,-.06),(.242,-.06),(.242,.1)])
lathe('Outer flange', graphite, [(.238,.093),(.242,.109),(.255,.111),(.261,.105),(.263,.097)])
lathe('Rim bevel', satin, [(.252,.1115),(.256,.1115),(.259,.109)])
lathe('Brake disc', steel, [(.072,.058),(.188,.058),(.189,.051)], 36)
lathe('Brake hat', black, [(.001,.069),(.119,.069),(.126,.055)], 32)
lathe('Hub', graphite, [(.001,.116),(.061,.116),(.075,.107),(.077,.071)], 32)
lathe('Centre cap', piano, [(.001,.13),(.034,.13),(.04,.125),(.045,.116)], 24)
emblem(lambda u,v:(u,v,.131),.451,'wheel',False)
for i in range(5):
    a = i*tau/5+pi/2
    panel('Lug', satin, [[radial(a,.055+r*cos(j),d,r*sin(j)) for j in span(0,tau,6)]
                         for r,d in [(.011,.112),(.009,.123),(.001,.124)]], group='wheel')
    for j in [-1,1]:
        for k in [-1,1]:
            angle = a+.236*j
            def spoke(r, width, depth):
                return radial(angle, r, depth, width+k*.058*(r-.064)/.18+j*.012)
            rows = []
            for r,w,z in [(.057,.009,.113),(.109,.012,.128),(.205,.01,.121),(.248,.012,.102)]:
                rows.append([spoke(r,-w,z-.029), spoke(r,-w,z-.006), spoke(r,-.63*w,z),
                             spoke(r,.5*w,z+.002), spoke(r,w,z-.005), spoke(r,w,z-.033)])
            panel('Split spoke', graphite, rows, (0,0,1), 'wheel', smooth=False)


def bake():
    """Share indexed vertices within each finish, preserving Blender split normals.

    The card uses metres, with +Y up. Each block contains signed XYZ at
    0.1 mm, signed normal XYZ, then triangle indices (all 16-bit LE).
    """
    blocks = {}
    for group, mat, mesh in parts:
        vertices, indices = blocks.setdefault((group, mat), ({}, []))
        mesh.calc_loop_triangles()
        normals = mesh.corner_normals
        for tri in mesh.loop_triangles:
            if tri.area < 1e-10:
                continue
            for vi, li in zip(tri.vertices, tri.loops):
                x, y, z = mesh.vertices[vi].co
                a, b, c = normals[li].vector
                assert a*a+b*b+c*c > .99, mesh.name
                data = struct.pack('<6h', round(x*10000), round(z*10000), round(-y*10000),
                                   round(a*32767), round(c*32767), round(-b*32767))
                indices.append(vertices.setdefault(data, len(vertices)))
    out = []
    for (group, mat), (vertices, indices) in blocks.items():
        data = b''.join(vertices) + struct.pack(f'<{len(indices)}H', *indices)
        out.append(json.dumps([group, mat['finish'], mat['rgb'], len(vertices),
                               base64.b64encode(data).decode('ascii')]))
    print(len(parts), 'meshes,', len(out), 'material batches')
    return '[\n'+',\n'.join(out)+'\n]\n'


if __name__ == '__main__':
    (ROOT/'src-globe'/'prius.json').write_text(bake(), encoding='ascii', newline='\n')
    if '--' in sys.argv:
        path = Path(sys.argv[sys.argv.index('--')+1])
        if path.suffix == '.blend':
            bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)
