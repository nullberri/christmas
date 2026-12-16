"""Bake a repeating stockinette swatch for Santa's clothes.

From the repo root, run blender -b --factory-startup -P art/knit.py
"""
from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector


scene = bpy.data.scenes.new("Santa's wool")
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = True
scene.render.resolution_percentage = 100
scene.render.resolution_x = scene.render.resolution_y = 384
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.color_mode = "BW"
scene.render.image_settings.quality = 94
scene.render.filepath = str(Path(__file__).resolve().parents[1] / "src-globe" / "knit.jpg")
prefs = bpy.context.preferences.addons["cycles"].preferences
if any(api == "OPTIX" for api, *_ in prefs.get_device_types(bpy.context)):
    devices = prefs.get_devices_for_type("OPTIX")
    if any(d.type == "OPTIX" for d in devices):
        prefs.compute_device_type = "OPTIX"
        for d in devices:
            d.use = d.type == "OPTIX"
        scene.cycles.device = "GPU"


def place(data, position):
    ob = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(ob)
    ob.location = position
    return ob


camera = bpy.data.cameras.new("Eight columns by ten rows")
camera.type = "ORTHO"
camera.ortho_scale = 8
scene.camera = place(camera, (0, 0, 9))

# Parallel rays keep the edges tileable. A grazing light separates the plies.
for energy, direction in [(5, (-.45, .76, .56)), (1.1, (1, -.2, .51))]:
    sun = bpy.data.lights.new("Softbox", "SUN")
    sun.energy = energy
    sun.angle = .53
    place(sun, (0, 0, 6)).rotation_euler = Vector(direction).to_track_quat("Z", "Y").to_euler()

wool = bpy.data.materials.new("Undyed merino")
bsdf = next(n for n in wool.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
bsdf.inputs["Base Color"].default_value = (.59, .59, .59, 1)
bsdf.inputs["Roughness"].default_value = .85
bsdf.inputs["Sheen Weight"].default_value = .3


def loop(t):
    a = tau * t
    return Vector((t + .183*sin(2*a) + .01*sin(a), -.652*cos(a), -.191*cos(2*a)))


# Twist three plies around the stitch tangent. Repeat the yarn well beyond
# the crop so the edge stitches cast and receive the same shadows.
yarn = bpy.data.curves.new("Twisted yarn", "CURVE")
yarn.dimensions = "3D"
yarn.bevel_depth = .127
yarn.bevel_resolution = 2
yarn.materials.append(wool)
for strand in range(3):
    points = []
    for i in range(-6*128, 6*128+1):
        t = i / 128
        tangent = (loop(t+.001) - loop(t-.001)).normalized()
        side = tangent.cross(Vector((0, 0, 1))).normalized()
        normal = side.cross(tangent)
        a = tau * (strand/3 + 4*t - .11*sin(2*tau*t))
        p = loop(t) + .113 * (cos(a)*side + sin(a)*normal)
        points.extend((*p, 1))
    spline = yarn.splines.new("POLY")
    spline.points.add(len(points)//4 - 1)
    spline.points.foreach_set("co", points)

for row in range(-7, 8):
    place(yarn, (0, .8*row, 0))

bpy.ops.render.render(scene=scene.name, write_still=True)
