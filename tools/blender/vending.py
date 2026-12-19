"""CARDRAW card vending machine (카드 자판기), built from code in Blender.

The site owner does not use Blender, so this script is the only source of the model: change it here, then run
    blender-launcher.exe -b --factory-startup --python tools/blender/vending.py -- <out_dir> [render]
It writes <out_dir>/vending.glb (the machine only) and, with "render", a preview still <out_dir>/vending-preview.png.
The site loads assets/3d/vending.glb, so export there:  ... vending.py -- D:/tcg-dex/assets/3d

Look (owner 2026-12-19): fixed camera, subtle semi-real. An original machine, no real brand or logo.
Runtime parts the web page fills in (named so three.js can find them):
  slot_00 .. slot_11  pack faces behind the glass, 4 rows x 3 columns, top-left first (pack art from game_shop)
  screen              the small display on the control panel
  pick_flap           the flap of the pickup tray (the 1+1 pack drops behind it)
Sizes are in meters: about 0.92 wide, 1.83 tall, 0.74 deep.
"""
import bpy, json, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.dirname(os.path.abspath(__file__))
RENDER = 'render' in argv
log = {'steps': []}


def step(s):
    log['steps'].append(s)


def save_log():
    os.makedirs(OUT, exist_ok=True)
    # the log goes next to the preview; a plain export (into assets/3d) logs to the temp folder instead
    import tempfile
    path = OUT if RENDER else tempfile.gettempdir()
    json.dump(log, open(os.path.join(path, 'vending-log.json'), 'w'), indent=1)


# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
machine = bpy.data.collections.new('machine')
scene.collection.children.link(machine)
stage = bpy.data.collections.new('stage')       # floor, wall, lights, camera: preview only, not exported
scene.collection.children.link(stage)


def mat(name, color, rough=0.5, metal=0.0, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if 'emit' in kw:
        b.inputs['Emission Color'].default_value = (*kw['emit'], 1)
        b.inputs['Emission Strength'].default_value = kw.get('strength', 4.0)
    if 'trans' in kw:
        b.inputs['Transmission Weight'].default_value = kw['trans']
        b.inputs['IOR'].default_value = 1.45
    if 'coat' in kw:
        b.inputs['Coat Weight'].default_value = kw['coat']
        b.inputs['Coat Roughness'].default_value = 0.08
    return m


M = {
    'body': mat('body_cobalt', (0.004, 0.032, 0.36), 0.4, coat=0.25),       # cobalt paint (owner 2026-12-19)
    'trim': mat('trim_graphite', (0.045, 0.05, 0.058), 0.42),
    'inner': mat('inner_slate', (0.11, 0.125, 0.15), 0.62),
    'shelf': mat('shelf_satin', (0.55, 0.57, 0.6), 0.28, 0.9),
    'chrome': mat('chrome', (0.9, 0.91, 0.93), 0.12, 1.0),
    'glass': mat('glass', (0.96, 0.98, 1.0), 0.03, trans=1.0),
    'led': mat('led_cool', (1, 1, 1), 0.5, emit=(0.88, 0.93, 1.0), strength=6.0),
    'screen': mat('screen', (0.02, 0.03, 0.05), 0.2, emit=(0.18, 0.32, 0.9), strength=1.2),
    'key': mat('key_soft', (0.86, 0.87, 0.89), 0.45),
    'rubber': mat('rubber', (0.025, 0.027, 0.03), 0.8),
    'pack': mat('pack_blank', (0.9, 0.9, 0.92), 0.35),
    'accent': mat('accent_pearl', (0.86, 0.88, 0.9), 0.3),
    'sign': mat('sign_glow', (0.92, 0.94, 0.98), 0.3, emit=(0.9, 0.94, 1.0), strength=1.6),
    'flap': mat('flap_smoke', (0.06, 0.07, 0.09), 0.08, trans=0.6),
}


def own(o, coll):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    coll.objects.link(o)
    return o


def box(name, size, loc, material, bevel=0.0, segs=3, coll=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bv = o.modifiers.new('bevel', 'BEVEL')
        bv.width = bevel
        bv.segments = segs
        bv.limit_method = 'ANGLE'
        o.modifiers.new('wn', 'WEIGHTED_NORMAL').keep_sharp = True
        bpy.ops.object.shade_smooth()
    o.data.materials.append(material)
    return own(o, coll or machine)


def plane(name, w, h, loc, material, rot=(math.pi / 2, 0, 0), coll=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)
    return own(o, coll or machine)


def cut(target, size, loc):
    """carve a recess out of target (the cutter lives in the stage collection and is not exported)"""
    c = box(target.name + '_cut', size, loc, M['inner'], coll=stage)
    c.hide_render = True
    c.display_type = 'WIRE'
    m = target.modifiers.new('cut', 'BOOLEAN')
    m.object = c
    m.operation = 'DIFFERENCE'
    m.solver = 'EXACT'
    return c


def coil(name, loc, length=0.44, radius=0.042, turns=6, wire=0.0035):
    """the spiral that pushes packs forward, along -y (toward the glass)"""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = wire
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    n = turns * 20
    sp.points.add(n)
    for i in range(n + 1):
        t = i / n
        a = t * turns * 2 * math.pi
        sp.points[i].co = (radius * math.cos(a), -t * length, radius * math.sin(a), 1)
    o = bpy.data.objects.new(name, cu)
    o.location = loc
    machine.objects.link(o)
    o.data.materials.append(M['chrome'])
    for x in bpy.context.view_layer.objects:
        x.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o.select_set(False)
    return o


try:
    # ---------------------------------------------------------------- the machine
    W, H, D = 0.92, 1.83, 0.74
    FRONT = -D / 2                       # front face y
    shell = box('shell', (W, D, H - 0.08), (0, 0, 0.08 + (H - 0.08) / 2), M['body'], bevel=0.055, segs=8)
    box('plinth', (W - 0.06, D - 0.08, 0.08), (0, 0.01, 0.04), M['trim'], bevel=0.03, segs=6)
    box('header', (W - 0.06, 0.02, 0.11), (0, FRONT - 0.008, H - 0.11), M['trim'], bevel=0.03, segs=6)
    plane('sign', W - 0.1, 0.075, (0, FRONT - 0.0185, H - 0.11), M['sign'])
    box('header_line', (W * 0.86, 0.006, 0.004), (0, FRONT - 0.028, H - 0.2), M['accent'])
    WIN_W, WIN_H = 0.6, 1.08
    WIN_X, WIN_Z = -W / 2 + 0.04 + WIN_W / 2, 0.5 + WIN_H / 2
    wf = box('window_frame', (WIN_W + 0.05, 0.03, WIN_H + 0.05), (WIN_X, FRONT - 0.012, WIN_Z), M['trim'], bevel=0.024, segs=6)
    cut(wf, (WIN_W, 0.1, WIN_H), (WIN_X, FRONT - 0.012, WIN_Z))
    cut(shell, (WIN_W, 0.56, WIN_H), (WIN_X, FRONT + 0.25, WIN_Z))
    box('cavity_back', (WIN_W, 0.01, WIN_H), (WIN_X, FRONT + 0.535, WIN_Z), M['inner'])
    box('cavity_l', (0.01, 0.56, WIN_H), (WIN_X - WIN_W / 2 + 0.005, FRONT + 0.26, WIN_Z), M['inner'])
    box('cavity_r', (0.01, 0.56, WIN_H), (WIN_X + WIN_W / 2 - 0.005, FRONT + 0.26, WIN_Z), M['inner'])
    box('cavity_top', (WIN_W, 0.56, 0.01), (WIN_X, FRONT + 0.26, WIN_Z + WIN_H / 2 - 0.005), M['inner'])
    box('cavity_floor', (WIN_W, 0.56, 0.01), (WIN_X, FRONT + 0.26, WIN_Z - WIN_H / 2 + 0.005), M['inner'])
    plane('glass', WIN_W + 0.01, WIN_H + 0.01, (WIN_X, FRONT - 0.03, WIN_Z), M['glass'])
    box('led', (WIN_W - 0.04, 0.012, 0.006), (WIN_X, FRONT + 0.03, WIN_Z + WIN_H / 2 - 0.012), M['led'])

    ROWS, COLS = 4, 3
    PACK_W = 0.105
    PACK_H = PACK_W * 446 / 220                  # pack art is 220 x 446
    cell_w, cell_h = WIN_W / COLS, WIN_H / ROWS
    slots = []
    for r in range(ROWS):
        zr = WIN_Z + WIN_H / 2 - (r + 1) * cell_h
        box(f'shelf_{r}', (WIN_W - 0.01, 0.46, 0.012), (WIN_X, FRONT + 0.27, zr + 0.006), M['shelf'], bevel=0.003)
        box(f'shelf_lip_{r}', (WIN_W - 0.01, 0.01, 0.026), (WIN_X, FRONT + 0.045, zr + 0.016), M['chrome'])
        for c in range(COLS):
            x = WIN_X - WIN_W / 2 + (c + 0.5) * cell_w
            coil(f'coil_{r}{c}', (x, FRONT + 0.5, zr + 0.012 + 0.045))
            i = r * COLS + c
            for k, dy in enumerate((0.07, 0.14, 0.21)):
                p = plane(f'slot_{i:02d}' if k == 0 else f'slot_{i:02d}_back{k}', PACK_W, PACK_H,
                          (x, FRONT + dy, zr + 0.016 + PACK_H / 2), M['pack'], rot=(math.pi / 2 - 0.08, 0, 0))
                if k == 0:
                    slots.append(p.name)
            box(f'tag_{i:02d}', (0.07, 0.004, 0.016), (x, FRONT + 0.039, zr + 0.016), M['key'])

    CX = W / 2 - 0.04 - 0.11
    box('panel', (0.2, 0.02, 0.62), (CX, FRONT - 0.008, 1.12), M['trim'], bevel=0.03, segs=6)
    plane('screen', 0.15, 0.075, (CX, FRONT - 0.0195, 1.35), M['screen'])
    for i in range(12):
        rx, rz = i % 3, i // 3
        box(f'key_{i:02d}', (0.038, 0.012, 0.03), (CX - 0.048 + rx * 0.048, FRONT - 0.022, 1.24 - rz * 0.042),
            M['key'], bevel=0.008, segs=4)
    box('coin_plate', (0.13, 0.012, 0.07), (CX, FRONT - 0.022, 1.0), M['chrome'], bevel=0.006)
    box('coin_slot', (0.006, 0.014, 0.04), (CX - 0.03, FRONT - 0.026, 1.0), M['rubber'])
    box('card_reader', (0.05, 0.014, 0.03), (CX + 0.03, FRONT - 0.026, 1.0), M['rubber'], bevel=0.004)
    box('return_cup', (0.07, 0.04, 0.045), (CX, FRONT - 0.03, 0.88), M['rubber'], bevel=0.008)
    box('accent_bar', (0.004, 0.01, 0.5), (CX - 0.1, FRONT - 0.019, 1.12), M['accent'])

    tf = box('tray_frame', (W - 0.12, 0.03, 0.2), (0, FRONT - 0.012, 0.27), M['trim'], bevel=0.03, segs=6)
    cut(tf, (W - 0.2, 0.1, 0.13), (0, FRONT - 0.012, 0.27))
    cut(shell, (W - 0.2, 0.2, 0.13), (0, FRONT + 0.06, 0.27))
    box('tray_hole', (W - 0.2, 0.01, 0.13), (0, FRONT + 0.155, 0.27), M['rubber'])
    box('pick_flap', (W - 0.2, 0.008, 0.13), (0, FRONT - 0.03, 0.27), M['flap'], bevel=0.004)
    box('kick_plate', (W - 0.04, 0.012, 0.06), (0, FRONT - 0.006, 0.12), M['chrome'], bevel=0.004)
    step(f'machine: {len(machine.objects)} objects, slots {len(slots)}')

    # ---------------------------------------------------------------- export (machine only)
    os.makedirs(OUT, exist_ok=True)
    for o in bpy.context.view_layer.objects:
        o.select_set(o.name in machine.objects)
    glb = os.path.join(OUT, 'vending.glb')
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True)
    log['glb_kb'] = round(os.path.getsize(glb) / 1024, 1)
    step('exported glb')

    # ---------------------------------------------------------------- preview render
    if RENDER:
        plane('floor', 8, 8, (0, 0, 0), mat('floor', (0.78, 0.79, 0.81), 0.55), rot=(0, 0, 0), coll=stage)
        plane('wall', 8, 5, (0, D / 2 + 0.25, 2.5), mat('wall', (0.86, 0.87, 0.885), 0.8), coll=stage)

        def area(name, loc, rot, size, power, color=(1, 1, 1)):
            ld = bpy.data.lights.new(name, 'AREA')
            ld.size, ld.energy, ld.color = size, power, color
            lo = bpy.data.objects.new(name, ld)
            lo.location, lo.rotation_euler = loc, rot
            stage.objects.link(lo)

        area('key', (-1.6, -2.2, 2.6), (math.radians(60), 0, math.radians(-35)), 2.2, 240)
        area('fill', (2.0, -1.8, 1.4), (math.radians(75), 0, math.radians(48)), 2.5, 70, (0.92, 0.95, 1.0))
        area('top', (0, -0.6, 3.4), (0, 0, 0), 1.5, 60)
        area('inside', (WIN_X, FRONT + 0.12, WIN_Z + WIN_H / 2 - 0.03), (0, 0, 0), 0.5, 9, (0.9, 0.94, 1.0))
        world = bpy.data.worlds.new('world')
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes['Background']
        bg.inputs['Color'].default_value = (0.9, 0.92, 0.95, 1)
        bg.inputs['Strength'].default_value = 0.22

        cd = bpy.data.cameras.new('cam')
        cd.lens = 50
        cam = bpy.data.objects.new('cam', cd)
        stage.objects.link(cam)
        cam.location = (0.95, -3.55, 1.25)
        tgt = Vector((0.0, 0.0, 0.93))
        cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.camera = cam
        log['camera'] = {'loc': list(cam.location), 'target': list(tgt), 'lens': cd.lens}

        scene.render.engine = 'CYCLES'
        try:
            prefs = bpy.context.preferences.addons['cycles'].preferences
            prefs.compute_device_type = 'OPTIX'
            prefs.refresh_devices()
            for dv in prefs.devices:
                dv.use = dv.type == 'OPTIX'
            scene.cycles.device = 'GPU'
        except Exception as e:
            log['gpu_err'] = str(e)
        scene.cycles.samples = 160
        scene.cycles.use_denoising = True
        looks = [i.identifier for i in scene.view_settings.bl_rna.properties['look'].enum_items]
        scene.view_settings.view_transform = 'AgX'
        log['looks'] = looks
        scene.render.resolution_x, scene.render.resolution_y = 1100, 1400
        scene.render.filepath = os.path.join(OUT, 'vending-preview.png')
        bpy.ops.render.render(write_still=True)
        step('rendered preview')
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'vending.blend'))
except Exception as e:
    import traceback
    log['error'] = traceback.format_exc()
save_log()
