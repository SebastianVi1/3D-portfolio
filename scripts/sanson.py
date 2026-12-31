"""Models Sansón, the golden retriever asleep on the island of Sobre mí, and bakes its lighting.

Blender -b archipielago_pulido.blend --python scripts/sanson.py -- <output folder> [--preview]

It writes sanson.glb. Then run `bun scripts/sanson.ts <output folder>` to compress it into public/models.
The blend file gives the lights, the sky and the shadows of the island. It is not saved.
With --preview it also renders sanson_dormido.png and sanson_despierto.png.

The parts that move are objects of their own, with their origin where they turn. `src/three/sansonPieces.ts`
finds them by name. Up is +Z and Sansón faces -Y, towards the visitor.
"""
import math
import random
import sys

import bpy
from mathutils import Euler, Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index('--') + 1:]
OUT, PREVIEW = args[0], '--preview' in args
random.seed(7)

scene = bpy.context.scene
cat = bpy.data.objects['Gato_dormido']
# Every coordinate below is relative to this point, on the ground under the middle of the body.
ORIGIN = cat.matrix_world.translation.copy()
bpy.data.objects.remove(cat)
# The signs and the clouds are not part of the baked island, so they must not shade Sansón.
for o in scene.objects:
    if o.name.startswith(('Letrero', 'Nube')):
        o.hide_render = True


def rgb(hex_color):
    """Linear RGB."""
    values = [int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return Vector([c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in values])


GOLD = rgb('E59E4E')
HONEY = rgb('F1B465')
RUST = rgb('BC6C2A')
CREAM = rgb('FBE4BC')
PALE = rgb('FFF3DC')
NOSE = rgb('4A2A22')
DARK = rgb('3A2018')
TONGUE = rgb('F27D92')
MOUTH = rgb('6A2630')
WHITE = rgb('FFFFFF')
EYE_WHITE = rgb('F4EDE4')
IRIS = rgb('8A4B1F')


def smooth(edge0, edge1, x):
    t = min(1, max(0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)


def near(p, center, radii, soft=0.35):
    """1 inside the ellipsoid, 0 outside, with a soft edge."""
    d = math.sqrt(sum(((p[i] - center[i]) / radii[i]) ** 2 for i in range(3)))
    return 1 - smooth(1 - soft, 1 + soft, d)


fur = bpy.data.materials.new('sanson')
fur.use_nodes = True
nodes, links = fur.node_tree.nodes, fur.node_tree.links
shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
shader.inputs['Roughness'].default_value = 0.65
attribute = nodes.new('ShaderNodeAttribute')
attribute.attribute_name = 'tinte'
links.new(attribute.outputs['Color'], shader.inputs['Base Color'])


def new_object(name, mesh):
    o = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(o)
    return o


def select(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def ball(center, radii, rotation=(0, 0, 0), segments=24):
    """An ellipsoid, as raw geometry to be fused with others."""
    matrix = Matrix.LocRotScale(Vector(center), Euler(rotation), Vector(radii))
    rings = segments // 2
    verts = [matrix @ Vector((0, 0, 1))]
    for i in range(1, rings):
        a = math.pi * i / rings
        for k in range(segments):
            b = 2 * math.pi * k / segments
            verts.append(matrix @ Vector((math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a))))
    verts.append(matrix @ Vector((0, 0, -1)))
    faces = [(0, 1 + k, 1 + (k + 1) % segments) for k in range(segments)]
    for i in range(rings - 2):
        row = 1 + i * segments
        for k in range(segments):
            n = (k + 1) % segments
            faces.append((row + k, row + segments + k, row + segments + n, row + n))
    last = len(verts) - 1
    row = 1 + (rings - 2) * segments
    faces += [(last, row + (k + 1) % segments, row + k) for k in range(segments)]
    return verts, faces


def tube(points, radii, steps=10):
    """Balls along a smooth line, which fuse into a round limb."""
    pts = [Vector(p) for p in points]
    ext = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]]
    shapes = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1:i + 3]
        for s in range(steps + 1):
            t = s / steps
            p = 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)
            r = radii[i - 1] + (radii[i] - radii[i - 1]) * t
            shapes.append(ball(p, (r, r, r), segments=16))
    return shapes


def fuse(name, shapes, color, voxel=0.03, triangles=3000, soften=6, flow=None, depth=0.011):
    """Melts the shapes into one skin and paints it. `color` gives the linear RGB of a point.

    With `flow`, which gives the way the fur runs at a point, strands are carved along it and shaded.
    """
    verts, faces = [], []
    for v, f in shapes:
        faces += [tuple(i + len(verts) for i in face) for face in f]
        verts += v
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    o = new_object(name, mesh)
    select(o)
    remesh = o.modifiers.new('r', 'REMESH')
    remesh.mode, remesh.voxel_size = 'VOXEL', voxel
    bpy.ops.object.modifier_apply(modifier='r')
    relax = o.modifiers.new('s', 'SMOOTH')
    relax.factor, relax.iterations = 0.6, soften
    bpy.ops.object.modifier_apply(modifier='s')

    def strand(p):
        """From -1 to 1: narrow across the way the fur runs, and long along it."""
        way = Vector(flow(p)).normalized()
        along = p.dot(way)
        across = p - way * along
        return max(-1, min(1, noise.noise(across * 15 + way * (along * 3.2)) * 1.6))

    if flow:
        normals = [v.normal.copy() for v in o.data.vertices]
        for v, n in zip(o.data.vertices, normals):
            v.co += n * (strand(v.co) * depth)
    count = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if count > triangles:
        less = o.modifiers.new('d', 'DECIMATE')
        less.ratio = triangles / count
        bpy.ops.object.modifier_apply(modifier='d')
    mesh = o.data
    tint = mesh.color_attributes.new('tinte', 'FLOAT_COLOR', 'POINT')
    for v in mesh.vertices:
        shade = 1 + strand(v.co) * 0.16 if flow else 1
        tint.data[v.index].color = (*(color(v.co) * shade), 1)
    mesh.materials.clear()
    mesh.materials.append(fur)
    for p in mesh.polygons:
        p.use_smooth = True
    return o


def plain(color):
    return lambda p: color


def mix(a, b, t):
    return a.lerp(b, min(1, max(0, t)))


def join(o, *others):
    select(o)
    for other in others:
        other.select_set(True)
    bpy.ops.object.join()
    return o


# ---------------------------------------------------------------- clumps of fur

def clump(at, way, normal, length, width):
    """A soft lock that starts inside the skin, follows `way` and curls out to a point."""
    way = (way - normal * way.dot(normal)).normalized()
    side = normal.cross(way).normalized()
    rings, segments = 8, 10
    verts, faces = [], []
    for i in range(rings):
        t = i / (rings - 1)
        center = at + way * (length * t) + normal * width * (-0.25 + 0.75 * t + 0.35 * t * t)
        # The curl to one side makes it look combed, not stuck on.
        center += side * (width * 0.35 * math.sin(t * math.pi))
        w = width * max(0.14, math.sin(math.pi * (0.28 + 0.72 * t)) ** 0.8)
        for k in range(segments):
            b = 2 * math.pi * k / segments
            verts.append(center + side * (math.cos(b) * w) + normal * (math.sin(b) * w * 0.55))
    for i in range(rings - 1):
        for k in range(segments):
            n = (k + 1) % segments
            faces.append((i * segments + k, i * segments + n, (i + 1) * segments + n, (i + 1) * segments + k))
    faces.append(tuple(reversed(range(segments))))
    faces.append(tuple(range((rings - 1) * segments, rings * segments)))
    return verts, faces


def clumps(shapes, region, way, spacing, length, width):
    """Locks spread evenly over the skin that `shapes` would make, where `region` holds."""
    skin = fuse('piel', shapes, plain(GOLD), voxel=0.035, triangles=100000, soften=4)
    mesh = skin.data
    mesh.calc_loop_triangles()
    sizes, total = [], 0
    for t in mesh.loop_triangles:
        total += t.area
        sizes.append(total)
    taken, locks = [], []
    for t in random.choices(mesh.loop_triangles, cum_weights=sizes, k=int(total / spacing ** 2 * 14)):
        a, b, c = (mesh.vertices[i].co for i in t.vertices)
        u, v = random.random(), random.random()
        if u + v > 1:
            u, v = 1 - u, 1 - v
        p = a + (b - a) * u + (c - a) * v
        if region(p) and all((p - q).length > spacing for q in taken):
            taken.append(p)
            jitter = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))) * 0.18
            locks.append(clump(p, Vector(way(p)).normalized() + jitter, t.normal.copy(),
                               length * random.uniform(0.8, 1.2), width * random.uniform(0.85, 1.15)))
    bpy.data.objects.remove(skin)
    return locks


# ---------------------------------------------------------------- body

FRONT_PAWS = [Vector((-1.34, -1.08, 0.13)), Vector((-0.44, -1.04, 0.13))]
HIND_PAW = Vector((0.4, -0.56, 0.11))


def body_color(p):
    c = mix(GOLD, HONEY, smooth(0.55, 1.05, p.z))
    c = mix(c, CREAM, near(p, (-0.8, -0.45, 0.45), (0.5, 0.42, 0.55), 0.55))
    c = mix(c, CREAM, near(p, (0.1, -0.15, 0.05), (0.9, 0.5, 0.3), 0.5) * 0.8)
    for paw in (*FRONT_PAWS, HIND_PAW):
        c = mix(c, PALE, near(p, paw, (0.26, 0.3, 0.22), 0.6) * 0.8)
    return c


def body_flow(p):
    if p.y < -0.45 and p.z < 0.35:
        return (0.1, -1, -0.1)
    if p.x < -0.35 and p.y < 0.05:
        return (0, -0.2, -1)
    return (1, 0.05, -0.5)


body = [
    ball((-0.72, -0.02, 0.56), (0.5, 0.46, 0.55)),
    *tube([(-0.62, 0.04, 0.54), (-0.1, 0.22, 0.5), (0.45, 0.3, 0.45), (0.9, 0.27, 0.45)], [0.49, 0.48, 0.44, 0.48], 14),
    ball((0.86, -0.12, 0.36), (0.4, 0.27, 0.36), (0, -0.35, 0)),
    *tube([(1.02, -0.22, 0.2), (0.93, -0.46, 0.12), (0.66, -0.55, 0.11), (0.46, -0.56, 0.11)], [0.18, 0.13, 0.11, 0.12], 8),
    ball(HIND_PAW, (0.19, 0.15, 0.11)),
]
# Chunky front legs stretched forward, with big round paws.
for paw, shoulder, elbow in [
    (FRONT_PAWS[0], (-1.02, -0.12, 0.55), (-1.22, -0.34, 0.22)),
    (FRONT_PAWS[1], (-0.42, -0.16, 0.55), (-0.38, -0.38, 0.22)),
]:
    body += tube([shoulder, elbow, ((elbow[0] + paw.x) / 2, -0.7, 0.15), (paw.x, paw.y + 0.1, paw.z)], [0.26, 0.19, 0.14, 0.15], 10)
    body.append(ball(paw + Vector((0, 0.02, 0)), (0.2, 0.2, 0.125)))
    for toe in (-0.105, 0, 0.105):
        body.append(ball(paw + Vector((toe, -0.15 - (0.025 if not toe else 0), -0.035)), (0.058, 0.085, 0.078), segments=12))

body += [
    # The ruff of the chest, the fringes behind the legs and soft waves on the rump.
    *clumps(body, lambda p: p.x < -0.36 and p.y < -0.14 and 0.3 < p.z < 1.0, lambda p: (0, -0.15, -1), 0.13, 0.3, 0.085),
    *clumps(body, lambda p: -0.36 < p.x < 0.55 and p.y < -0.05 and 0.14 < p.z < 0.3, lambda p: (0.6, -0.15, -0.8), 0.13, 0.22, 0.065),
    *clumps(body, lambda p: p.x > 0.7 and p.y < -0.1 and 0.3 < p.z < 0.56, lambda p: (0.8, -0.1, -0.55), 0.14, 0.27, 0.075),
    *clumps(body, lambda p: p.x > 1.15 and p.z > 0.45, lambda p: (0.8, 0, -0.6), 0.17, 0.25, 0.08),
]
sanson = fuse('sanson_dormido', body, body_color, voxel=0.02, triangles=17000, soften=3, flow=body_flow)

# ---------------------------------------------------------------- tail

# Asleep it curls along the ground in front. Awake, the same shape turns up around its base.
TAIL_BASE = Vector((1.3, 0.0, 0.34))
TAIL_LINE = [(0, 0, 0), (0.16, -0.34, -0.17), (-0.04, -0.66, -0.21), (-0.4, -0.8, -0.22), (-0.82, -0.78, -0.21)]
TAIL_POINTS = [TAIL_BASE + Vector(p) for p in TAIL_LINE]


def tail_color(p):
    far = (p - TAIL_BASE).xy.length
    return mix(mix(GOLD, HONEY, smooth(0.2, 0.6, far)), CREAM, smooth(0.75, 1.3, far) * 0.75)


def tail_flow(p):
    """Along the tail."""
    i = min(range(len(TAIL_POINTS) - 1), key=lambda k: ((TAIL_POINTS[k] + TAIL_POINTS[k + 1]) / 2 - p).length)
    return (TAIL_POINTS[i + 1] - TAIL_POINTS[i]).normalized()


def plume(p):
    """The long feathers of a golden retriever: along the tail and out from it."""
    way = tail_flow(p)
    return way * 0.8 + Vector((way.y, -way.x, -0.1)) * 0.6


tail_shapes = tube(TAIL_POINTS, [0.16, 0.17, 0.16, 0.13, 0.07], 12)
tail_shapes += clumps(tail_shapes, lambda p: True, plume, 0.11, 0.29, 0.08)
tail = fuse('sanson_cola', tail_shapes, tail_color, voxel=0.019, triangles=5000, soften=3, flow=plume)
# The same tail again, to bake the light it gets when it is up.
raised = new_object('sanson_cola_arriba', tail.data.copy())

# ---------------------------------------------------------------- head

# Built looking straight ahead, around `SKULL`, and turned at the end.
SKULL = Vector((-1.08, -0.5, 0.79))
SIZE = 1.32
NECK = SKULL + Vector((0.02, 0.22, -0.2))
YAW = 0.2


def h(x, y, z):
    return SKULL + Vector((x, y, z)) * SIZE


def r(*values):
    return tuple(v * SIZE for v in values)


def local(p):
    """Back from the head's place in the world to the numbers `h` takes."""
    return (p - SKULL) / SIZE


def head_color(p):
    q = local(p)
    c = mix(GOLD, HONEY, smooth(0.1, 0.36, q.z))
    # The pale muzzle and chin, and a soft blaze up between the eyes.
    c = mix(c, CREAM, near(q, (0, -0.52, -0.17), (0.25, 0.28, 0.17), 0.45))
    c = mix(c, PALE, near(q, (0, -0.56, -0.22), (0.2, 0.19, 0.12), 0.7) * 0.6)
    c = mix(c, CREAM, near(q, (0, -0.36, 0.08), (0.06, 0.2, 0.24), 0.9) * 0.5)
    # Light eyebrows.
    for side in (-1, 1):
        c = mix(c, CREAM, near(q, (side * 0.17, -0.31, 0.19), (0.095, 0.11, 0.05), 0.9) * 0.55)
    c = mix(c, CREAM, near(q, (0.02, 0.05, -0.42), (0.3, 0.34, 0.26), 0.6) * 0.8)
    return c


def head_flow(p):
    q = local(p)
    if q.z < -0.2 and q.y > -0.1:
        return (0, 0.2, -1)
    return (q.x * 1.4, 0.6, q.z - 0.1)


head_shapes = [
    ball(SKULL, r(0.36, 0.34, 0.35)),
    ball(h(0, 0.07, 0.05), r(0.31, 0.31, 0.29)),
    # A short round muzzle with two full whisker pads.
    *tube([h(0, -0.22, -0.11), h(0, -0.4, -0.13), h(0, -0.5, -0.135)], r(0.19, 0.145, 0.12), 10),
    ball(h(-0.082, -0.5, -0.17), r(0.115, 0.11, 0.095)),
    ball(h(0.082, -0.5, -0.17), r(0.115, 0.11, 0.095)),
    ball(h(-0.2, -0.12, -0.12), r(0.19, 0.2, 0.18)),
    ball(h(0.2, -0.12, -0.12), r(0.19, 0.2, 0.18)),
    ball(h(-0.165, -0.255, 0.18), r(0.09, 0.06, 0.04), (0, -0.15, 0)),
    ball(h(0.165, -0.255, 0.18), r(0.09, 0.06, 0.04), (0, 0.15, 0)),
    # The neck comes with the head. Its end stays inside the chest.
    *tube([h(0, 0.08, -0.1), h(0.05, 0.23, -0.27), h(0.1, 0.36, -0.46)], r(0.27, 0.29, 0.31), 9),
]


def cheeks_and_mane(p):
    q = local(p)
    return (q.y > -0.02 and q.z < -0.2) or (abs(q.x) > 0.26 and q.z < -0.1 and -0.25 < q.y < 0.05)


head_shapes += clumps(head_shapes, cheeks_and_mane, lambda p: (local(p).x * 1.2, 0.35, -1), 0.13, 0.27, 0.075)
# A little tuft on the forehead.
for x, lean, length in [(-0.035, 0.1, 0.15), (0.035, 0.45, 0.13)]:
    head_shapes.append(clump(h(x, -0.13, 0.31), Vector((lean, -0.8, 0.2)), Vector((0, -0.4, 0.9)).normalized(),
                             length * SIZE, 0.055 * SIZE))
head = fuse('sanson_cabeza', head_shapes, head_color, voxel=0.015, triangles=16000, soften=4, flow=head_flow, depth=0.006)
head_tree = BVHTree.FromPolygons([v.co for v in head.data.vertices], [p.vertices for p in head.data.polygons])


def face(x, z, out=0.0):
    """A point of the face, seen from the front."""
    hit = head_tree.ray_cast(h(x, -2, z), Vector((0, 1, 0)))[0]
    return hit + Vector((0, -out, 0))


nose = fuse('sanson_nariz', [
    ball(h(0, -0.625, -0.09), r(0.115, 0.07, 0.07)),
    ball(h(-0.052, -0.615, -0.1), r(0.07, 0.068, 0.062)),
    ball(h(0.052, -0.615, -0.1), r(0.07, 0.068, 0.062)),
    ball(h(0, -0.62, -0.14), r(0.048, 0.048, 0.055)),
], plain(NOSE), voxel=0.008, triangles=900, soften=2)
join(nose, *[fuse('hueco', [ball(h(side * 0.064, -0.683, -0.1), r(0.025, 0.014, 0.019))], plain(DARK),
                  voxel=0.004, triangles=80, soften=1) for side in (-1, 1)],
     fuse('lustre', [ball(h(-0.03, -0.69, -0.055), r(0.034, 0.012, 0.016), segments=12)], plain(rgb('9A7468')),
          voxel=0.004, triangles=80, soften=1))

# Asleep, a soft smile: down from the nose and up at both corners.
mouth_line = tube([h(0, -0.625, -0.165), face(0, -0.262, 0.006)], r(0.01, 0.012), 6)
for side in (-1, 1):
    mouth_line += tube([face(0, -0.262, 0.006), face(side * 0.075, -0.276, 0.006), face(side * 0.165, -0.212, 0.006)],
                       r(0.013, 0.014, 0.009), 10)
mouth = fuse('sanson_boca', mouth_line, plain(DARK), voxel=0.006, triangles=700, soften=1)

EYE_X, EYE_Z = 0.165, 0.045
lids, eyes, ears = [], [], []
for side, suffix in [(-1, 'izq'), (1, 'der')]:
    x = side * EYE_X
    # A smooth curve just above the face, whatever bumps are under it.
    curve = [(-0.065, 0.008), (-0.034, -0.022), (0, -0.034), (0.035, -0.028), (0.067, -0.006)]
    hits = [face(x + dx * side, EYE_Z + dz, 0.012) for dx, dz in curve]
    first, last = hits[0], hits[-1]
    arc = [Vector((p.x, min(p.y, first.y + (last.y - first.y) * i / 4 - 0.008 * math.sin(math.pi * i / 4)), p.z))
           for i, p in enumerate(hits)]
    lids.append((fuse(f'sanson_parpado_{suffix}', tube(arc, r(0.008, 0.014, 0.017, 0.014, 0.008), 8),
                      plain(DARK), voxel=0.005, triangles=300, soften=1), face(x, EYE_Z)))

    # A big glossy eye: white, amber iris, pupil, two shines and the line of the upper lid.
    at = face(x, EYE_Z, -0.008)
    # A little towards the nose, so both look at the same thing.
    look = Vector((-side * 0.012, 0, 0))

    def disc(label, color, offset, radii, at=at):
        return fuse(label, [ball(at + Vector(offset) * SIZE, r(*radii), (0, 0, side * 0.22))], plain(color),
                    voxel=0.0035, triangles=260, soften=0)

    eye = disc(f'sanson_ojo_{suffix}', EYE_WHITE, (0, 0, 0), (0.076, 0.036, 0.08))
    lid = [at + Vector((dx, dy, dz)) * SIZE for dx, dy, dz in
           [(-0.078, -0.012, 0.022), (-0.045, -0.034, 0.068), (0, -0.04, 0.083), (0.045, -0.034, 0.07), (0.079, -0.012, 0.028)]]
    join(eye,
         disc('iris', IRIS, look + Vector((0, -0.022, -0.004)), (0.058, 0.022, 0.062)),
         disc('pupila', rgb('160C08'), look + Vector((0, -0.038, -0.004)), (0.038, 0.012, 0.042)),
         disc('brillo', WHITE, look + Vector((-0.02, -0.05, 0.022)), (0.018, 0.007, 0.019)),
         disc('brillo', WHITE, look + Vector((0.017, -0.049, -0.026)), (0.009, 0.005, 0.009)),
         fuse('pestana', tube(lid, r(0.007, 0.011, 0.012, 0.011, 0.007), 8), plain(DARK), voxel=0.004, triangles=260, soften=1))
    eyes.append((eye, at))

    # A soft ear hung high on the side of the head, with a feathered lower edge.
    across, down = 9, 12
    verts, faces = [], []
    for j in range(down + 1):
        v = j / down
        width = (0.25 + 0.15 * math.sin(math.pi * min(1, v * 1.15))) * (1 - v ** 4 * 0.7)
        for i in range(across + 1):
            u = i / across - 0.5
            out = 0.33 + 0.11 * math.sin(math.pi * min(1, v * 0.75 + 0.1)) - 0.05 * u * u * 4
            verts.append(h(side * out, 0.04 + u * width - 0.11 * v, 0.2 - 0.6 * v - 0.05 * (1 - v) * abs(u) * 2))
    for j in range(down):
        for i in range(across):
            a = j * (across + 1) + i
            quad = (a, a + 1, a + across + 2, a + across + 1)
            faces.append(quad if side > 0 else quad[::-1])
    flap = new_object('flap', bpy.data.meshes.new('flap'))
    flap.data.from_pydata(verts, [], faces)
    select(flap)
    thick = flap.modifiers.new('t', 'SOLIDIFY')
    thick.thickness, thick.offset = 0.08 * SIZE, 0
    bpy.ops.object.modifier_apply(modifier='t')
    shapes = [([v.co.copy() for v in flap.data.vertices], [tuple(p.vertices) for p in flap.data.polygons])]
    bpy.data.objects.remove(flap)

    top = h(side * 0.33, 0.04, 0.2)

    def ear_color(p, top=top):
        return mix(mix(GOLD, RUST, 0.45), RUST, smooth(0.1, 0.55, top.z - p.z))

    shapes += clumps(shapes, lambda p, side=side, top=top: side * (p.x - SKULL.x) > 0.33 and top.z - p.z > 0.3,
                     lambda p: (0, -0.1, -1), 0.1, 0.2, 0.05)
    ears.append((fuse(f'sanson_oreja_{suffix}', shapes, ear_color, voxel=0.012, triangles=2200, soften=3,
                      flow=lambda p: (0, -0.1, -1), depth=0.007), top))

# Awake, the lower jaw drops into a wide smile with the tongue resting in it.
panting = fuse('sanson_jadeo', [
    ball(h(0, -0.38, -0.255), r(0.15, 0.17, 0.085)),
], plain(MOUTH), voxel=0.008, triangles=700, soften=2)
corners = []
for side in (-1, 1):
    corners += tube([h(side * 0.1, -0.5, -0.235), h(side * 0.165, -0.4, -0.22), h(side * 0.205, -0.31, -0.175)],
                    r(0.022, 0.02, 0.012), 8)
join(panting,
     fuse('labios', corners, plain(DARK), voxel=0.007, triangles=400, soften=1),
     fuse('mandibula', [
         *tube([h(0, -0.24, -0.31), h(0, -0.4, -0.345), h(0, -0.5, -0.33)], r(0.13, 0.115, 0.085), 10),
     ], head_color, voxel=0.01, triangles=800, soften=3))
tongue = fuse('sanson_lengua', [
    *tube([h(0, -0.36, -0.285), h(0, -0.5, -0.27), h(0, -0.575, -0.315)], r(0.082, 0.085, 0.055), 10),
    ball(h(0, -0.545, -0.3), r(0.09, 0.055, 0.035)),
], plain(TONGUE), voxel=0.007, triangles=700, soften=2)
join(tongue, fuse('surco', tube([h(0, -0.4, -0.205), h(0, -0.49, -0.188), h(0, -0.56, -0.23)], r(0.006, 0.008, 0.005), 8),
                  plain(rgb('C9536B')), voxel=0.004, triangles=120, soften=1))

nose, mouth = (nose, h(0, -0.62, -0.09)), (mouth, h(0, -0.52, -0.2))
panting, tongue = (panting, h(0, -0.3, -0.24)), (tongue, h(0, -0.36, -0.27))

# Turn everything that is part of the head.
turn_head = Matrix.Translation(SKULL) @ Matrix.Rotation(YAW, 4, 'Z') @ Matrix.Translation(-SKULL)


def turned(p):
    return turn_head @ p


head.data.transform(turn_head)
for o, _ in [nose, mouth, *lids, *eyes, *ears, panting, tongue]:
    o.data.transform(turn_head)
nose, mouth, panting, tongue = [(o, turned(at)) for o, at in [nose, mouth, panting, tongue]]
lids, eyes, ears = [[(o, turned(at)) for o, at in pair] for pair in (lids, eyes, ears)]


# ---------------------------------------------------------------- pivots and hierarchy

def set_origin(o, pivot):
    o.data.transform(Matrix.Translation(-pivot))
    o.location = ORIGIN + pivot


def adopt(child, parent, pivot, parent_pivot):
    set_origin(child, pivot)
    child.parent = parent
    child.location = pivot - parent_pivot


set_origin(sanson, Vector())
adopt(tail, sanson, TAIL_BASE, Vector())
adopt(raised, sanson, TAIL_BASE, Vector())
adopt(head, sanson, NECK, Vector())
head_parts = [nose, mouth, *lids, *eyes, *ears, panting, tongue]
for o, pivot in head_parts:
    adopt(o, head, pivot, NECK)

everything = [sanson, tail, raised, head, *[o for o, _ in head_parts]]

# ---------------------------------------------------------------- bake

# The same pose as `src/three/Sanson.tsx` when it is awake, so nothing shows a shadow of where it was asleep.
AWAKE_LIFT, AWAKE_BACK, AWAKE_LEAN = 0.42, 0.08, -0.06
# Up first and then out to the side.
TAIL_UP = (Matrix.Rotation(0.7, 3, 'Y') @ Matrix.Rotation(-1.5, 3, 'X')).to_euler()


def pose(awake):
    head.location = NECK + (Vector((0, AWAKE_BACK, AWAKE_LIFT)) if awake else Vector())
    head.rotation_euler = (AWAKE_LEAN if awake else 0, 0, 0)
    raised.rotation_euler = TAIL_UP if awake else (0, 0, 0)


scene.render.engine = 'CYCLES'
scene.cycles.samples = 64 if PREVIEW else 384
scene.render.bake.target = 'VERTEX_COLORS'
for o in everything:
    # The light is baked into the corners of the model, so it needs no texture.
    o.data.color_attributes.active_color = o.data.color_attributes.new('luz', 'FLOAT_COLOR', 'POINT')


def bake(objects, hidden):
    for o in everything:
        o.hide_render = o in hidden
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'})


def relax(o, times):
    """Evens out the noise of the bake between neighbours."""
    values = o.data.color_attributes['luz'].data
    colors = [Vector(v.color) for v in values]
    around = [[] for _ in colors]
    for a, b in (e.vertices for e in o.data.edges):
        around[a].append(b)
        around[b].append(a)
    for _ in range(times):
        colors = [(c * 2 + sum((colors[k] for k in neighbours), Vector((0, 0, 0, 0))) / max(1, len(neighbours)) * 2) / 4
                  if neighbours else c for c, neighbours in zip(colors, around)]
    for value, c in zip(values, colors):
        value.color = c


# Things that are never on screen together must not shade each other.
asleep_only = [tail, mouth[0], *[o for o, _ in lids]]
awake_only = [raised, *[o for o, _ in [*eyes, panting, tongue]]]
def light_of(o):
    return [Vector(v.color) for v in o.data.color_attributes['luz'].data]


def brighten(o, other):
    for value, a in zip(o.data.color_attributes['luz'].data, other):
        value.color = [max(x, y) for x, y in zip(value.color, a)]


skin = [o for o in everything if o not in asleep_only + awake_only + [raised]]
pose(False)
bake(asleep_only, awake_only)
bake(skin, asleep_only + awake_only + [raised])
lying = [light_of(o) for o in skin]
pose(True)
bake(skin, asleep_only + awake_only)
for o, light in zip(skin, lying):
    brighten(o, light)
bake(awake_only, asleep_only)
brighten(raised, light_of(tail))
for o in everything:
    relax(o, 1)
# The eyes keep their own colours, so they shine even in the shade of the brow.
for o, _ in eyes:
    for value, own in zip(o.data.color_attributes['luz'].data, o.data.color_attributes['tinte'].data):
        value.color = own.color

# ---------------------------------------------------------------- preview and export

nodes.remove(shader)
baked = nodes.new('ShaderNodeVertexColor')
baked.layer_name = 'luz'
emission = nodes.new('ShaderNodeEmission')
links.new(baked.outputs['Color'], emission.inputs['Color'])
output = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
links.new(emission.outputs['Emission'], output.inputs['Surface'])

if PREVIEW:
    camera = bpy.data.cameras.new('vista')
    camera.lens = 75
    view = bpy.data.objects.new('vista', camera)
    scene.collection.objects.link(view)
    scene.camera = view
    aim = ORIGIN + Vector((-0.15, -0.3, 0.7))
    # The view of Sobre mí in content/islands.ts.
    view.location = aim + Vector((-1.75, -4.8, 2.3)).normalized() * 9
    view.rotation_euler = (aim - view.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.resolution_x, scene.render.resolution_y = 1200, 850
    scene.cycles.samples = 48
    for awake, name in [(False, 'sanson_dormido'), (True, 'sanson_despierto')]:
        pose(awake)
        for o in everything:
            o.hide_render = o in (asleep_only if awake else awake_only)
        scene.render.filepath = f'{OUT}/{name}.png'
        bpy.ops.render.render(write_still=True)

pose(False)
bpy.ops.object.select_all(action='DESELECT')
for o in everything:
    o.hide_render = False
    attributes = o.data.color_attributes
    attributes.remove(attributes['tinte'])
    # The exporter takes the colours that a render would show.
    attributes.active_color = attributes['luz']
    attributes.render_color_index = attributes.find('luz')
    o.select_set(True)
print('TRIS', sum(len(p.vertices) - 2 for o in everything for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=f'{OUT}/sanson.glb', export_format='GLB', use_selection=True,
                          export_animations=False, export_normals=False, export_texcoords=False,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False)
