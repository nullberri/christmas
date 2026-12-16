"""Render a small cratered moon for the sky above Mateo.

Run blender -b --factory-startup -P art/moon.py from the repository root.
"""
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector


scene = bpy.data.scenes.new("Winter moon")
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.cycles.max_bounces = 2
scene.render.resolution_percentage = 100
scene.render.resolution_x = scene.render.resolution_y = 320
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.color_mode = "BW"
scene.render.image_settings.quality = 94
scene.render.filepath = str(Path(__file__).resolve().parents[1] / "src-globe" / "moon.jpg")


def place(data, location):
    obj = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(obj)
    obj.location = location
    return obj


camera = bpy.data.cameras.new("Lunar disc")
camera.type = "ORTHO"
camera.ortho_scale = 2.08
scene.camera = place(camera, (0, 0, 4))
for energy, direction in [(5, (-.63, .48, 1)), (1.15, (.7, -.35, .3))]:
    light = bpy.data.lights.new("Sun", "SUN")
    light.energy = energy
    light.angle = .09
    place(light, (0, 0, 5)).rotation_euler = Vector(direction).to_track_quat("Z", "Y").to_euler()

# Start with a regular sphere, then sculpt in object space so the bowls
# foreshorten at the limb. Only the front and a strip past the rim are seen.
rng = np.random.default_rng(1225)
rings, sides = 288, 768
lat, lon = np.mgrid[0:rings+1, 0:sides].astype(float)
lat *= 1.69 / rings
lon *= 2 * np.pi / sides
x, y, z = np.sin(lat)*np.cos(lon), np.sin(lat)*np.sin(lon), np.cos(lat)


def rock(freq):
    result = np.zeros_like(x)
    for a, b, c in rng.normal(size=(24, 3)) * freq:
        result += np.sin(a*x + b*y + c*z)
    return result / np.sqrt(12)


grain = rock(37) + .76*rock(88) + .58*rock(204)
height = .00094*grain + .002*rock(14)
# Broad overlapping lava plains, with broken coastlines and brighter uplands.
basins = np.full_like(x, 2)
for u, v, radius in [(-.7, .11, .36), (-.52, .32, .33), (-.32, .48, .29),
                     (-.52, -.24, .16), (.16, .34, .18), (.38, .16, .2),
                     (.55, -.04, .14), (.72, .35, .11), (.02, -.05, .1)]:
    basins = np.minimum(basins, np.hypot(x-u, y-v) - radius)
seas = np.clip(.48 - (basins + .064*rock(11) + .019*grain)*12, 0, 1)
albedo = (.68 + .044*grain + .045*rock(21)) * (1 - .72*seas)
height -= .005*seas

# A few large impacts scatter pale rays across the darker plains.
impacts = [(-.22, -.54, .105), (-.34, .08, .074), (.41, -.37, .061),
           (.1, .61, .082), (.29, -.51, .04), (-.71, -.42, .052)]
for i in range(320):
    a, b = rng.uniform(-1, 1, 2)
    if a*a + b*b < .99:
        impacts.append((a, b, .011 + .042*rng.random()**3))
for i, (a, b, radius) in enumerate(impacts):
    c = np.sqrt(1-a*a-b*b)
    d2 = (x-a)**2 + (y-b)**2 + (z-c)**2
    near = d2 < (radius*1.52)**2
    d = np.sqrt(d2[near])/radius + .024*grain[near]
    lip = np.exp(-((d-1)*6)**2)
    floor = np.maximum(0, 1-d*d)
    height[near] += radius*(.1*lip - .19*floor + .08*np.exp(-d*d*46))
    albedo[near] += .26*lip - .08*floor
    if i < 2:
        angle = np.arctan2(y-b, x-a)
        rays = np.maximum(0, np.sin(21*angle + 3*np.sin(9*angle) + .14*grain))**6
        rays *= .64 + .36*np.cos(8*angle + grain*.34)
        albedo += .72*rays*np.exp(-d2/(radius*4.2)**2)

vertices = np.stack([x, y, z], axis=-1) * (1+height[..., None])
idx = np.arange(rings*sides).reshape(rings, sides)
nxt = np.roll(idx, -1, axis=1)
quads = np.stack([idx, idx+sides, nxt+sides, nxt], axis=-1)[1:] - sides + 1
faces = [[0, j+1, (j+1) % sides+1] for j in range(sides)]
faces.extend(quads.reshape(-1, 4).tolist())
mesh = bpy.data.meshes.new("Highlands and maria")
mesh.from_pydata(vertices.reshape(-1, 3)[sides-1:].tolist(), [], faces)
mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
rock_color = mesh.color_attributes.new("Regolith", "FLOAT_COLOR", "POINT")
rgba = np.ones((albedo.size, 4), dtype=np.float32)
rgba[:, :3] = np.clip(albedo.reshape(-1, 1), .06, 1)
rock_color.data.foreach_set("color", rgba[sides-1:].ravel())
material = bpy.data.materials.new("Moon dust")
nodes = material.node_tree.nodes
dust = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
dust.inputs["Roughness"].default_value = 1
color = nodes.new("ShaderNodeVertexColor")
color.layer_name = rock_color.name
material.node_tree.links.new(color.outputs["Color"], dust.inputs["Base Color"])
mesh.materials.append(material)
place(mesh, (0, 0, 0))
bpy.ops.render.render(scene=scene.name, write_still=True)
