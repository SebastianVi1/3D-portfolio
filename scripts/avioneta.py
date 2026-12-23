"""Models the small plane of the opening scene.

Blender -b --factory-startup --python scripts/avioneta.py -- <output folder>

It writes avioneta.glb. Then run `bun scripts/avioneta.ts <output folder>` to compress it into public/models.
The nose points to +X, up is +Z, and the propeller is its own object.
"""
import math
import sys

import bpy
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, roughness=0.5):
    rgb = [int(color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (*linear, 1)
    shader.inputs['Roughness'].default_value = roughness
    return m


# The colours of the lighthouse and of the world's yellow details.
WHITE = material('blanco', 'F6F6F4')
RED = material('rojo', 'EE4035')
YELLOW = material('amarillo', 'FFC93A')
DARK = material('oscuro', '3A3A44')
GLASS = material('vidrio', '9FD8F2', 0.15)


def add(obj, *materials):
    obj.data.materials.clear()
    for m in materials:
        obj.data.materials.append(m)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def loft(sections, segments, *materials, rule=None):
    """A closed body along X. Each section is (x, z of the centre, half width, half height)."""
    verts, faces = [], []
    for x, z, w, h in sections:
        for k in range(segments):
            a = 2 * math.pi * k / segments
            verts.append((x, w * math.cos(a), z + h * math.sin(a)))
    for i in range(len(sections) - 1):
        for k in range(segments):
            n = (k + 1) % segments
            faces.append((i * segments + k, i * segments + n, (i + 1) * segments + n, (i + 1) * segments + k))
    faces.append(tuple(reversed(range(segments))))
    faces.append(tuple(range((len(sections) - 1) * segments, len(sections) * segments)))
    me = bpy.data.meshes.new('cuerpo')
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new('cuerpo', me)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    add(o, *materials)
    if rule:
        for p in o.data.polygons:
            p.material_index = rule(p.center)
    bpy.ops.object.select_all(action='DESELECT')
    return o


def slab(center, size, m, bevel, rotation=(0, 0, 0)):
    """A box with round edges."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=center, rotation=rotation)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL')
    b.width = bevel
    b.segments = 4
    bpy.ops.object.modifier_apply(modifier='b')
    return add(o, m)


def wing(center, chord, span, thickness, m):
    """A wing with round tips: an ellipsoid-edged plate."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.5, depth=1, location=(0, 0, 0))
    o = bpy.context.object
    half = span / 2 - chord / 2
    for v in o.data.vertices:
        side = 1 if v.co.y > 1e-4 else -1 if v.co.y < -1e-4 else 0
        v.co = Vector((v.co.x * chord, v.co.y * chord + side * half, v.co.z * thickness))
    o.location = center
    b = o.modifiers.new('b', 'BEVEL')
    b.width = thickness * 0.45
    b.segments = 3
    bpy.ops.object.modifier_apply(modifier='b')
    return add(o, m)


def ball(center, radius, m, scale=(1, 1, 1), segments=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=radius, location=center)
    o = bpy.context.object
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return add(o, m)


body = [
    loft(
        [(0.98, 0, 0.10, 0.10), (0.95, 0, 0.22, 0.22), (0.86, 0, 0.29, 0.29), (0.70, 0, 0.33, 0.33), (0.52, 0.0, 0.35, 0.36),
         (0.2, 0.01, 0.36, 0.38), (-0.2, 0.03, 0.32, 0.34), (-0.6, 0.08, 0.23, 0.25), (-0.95, 0.13, 0.14, 0.16),
         (-1.2, 0.17, 0.07, 0.09), (-1.26, 0.18, 0.03, 0.04)],
        24, WHITE, RED,
        rule=lambda c: 1 if c.x > 0.6 or (c.x < 0.5 and -0.06 < c.z - 0.06 < 0.07 and c.x > -1.1) else 0),
    # Cabin.
    ball((0.12, 0, 0.33), 0.34, GLASS, (1.15, 0.8, 0.85)),
    slab((0.13, 0, 0.45), (0.06, 0.6, 0.42), WHITE, 0.025),
    # High wing over the cabin, with yellow tips, and its struts.
    wing((0.16, 0, 0.66), 0.62, 2.9, 0.12, RED),
    wing((0.16, 0, 0.665), 0.3, 1.9, 0.135, WHITE),
    # Tail.
    wing((-1.08, 0, 0.24), 0.36, 1.1, 0.075, RED),
    slab((-1.12, 0, 0.47), (0.34, 0.075, 0.5), RED, 0.035, (0, -0.32, 0)),
    slab((-1.16, 0, 0.6), (0.3, 0.085, 0.1), WHITE, 0.03, (0, -0.32, 0)),
]
for side in (-1, 1):
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.028, depth=0.92, location=(0.16, side * 0.6, 0.33), rotation=(side * -0.98, 0, 0))
    body.append(add(bpy.context.object, WHITE))
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.035, depth=0.4, location=(0.38, side * 0.28, -0.42), rotation=(side * 0.55, 0, 0))
    body.append(add(bpy.context.object, WHITE))
    bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=10, major_radius=0.105, minor_radius=0.062, location=(0.38, side * 0.39, -0.58), rotation=(math.pi / 2, 0, 0))
    body.append(add(bpy.context.object, DARK))
    body.append(ball((0.38, side * 0.39, -0.58), 0.075, YELLOW, (1, 0.8, 1), 12))
ball_engine = ball((0.97, 0, 0), 0.13, DARK, (0.5, 1, 1), 16)
body.append(ball_engine)

blades = [ball((0, 0, 0), 0.105, YELLOW, (1.25, 1, 1), 16)]
for turn in (0, 1):
    blade = slab((0, 0, 0), (0.035, 0.12, 1.0), DARK, 0.017, (math.pi / 2 * turn, 0, 0))
    blades.append(blade)


def join(parts, name, origin):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = o.data.name = name
    o.location = origin
    return o


plane = join(body, 'avioneta', (0, 0, 0))
propeller = join(blades, 'helice', (1.07, 0, 0))
propeller.parent = plane
print('TRIS', sum(len(p.vertices) - 2 for o in (plane, propeller) for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=f'{OUT}/avioneta.glb', export_format='GLB', export_animations=False)
