# Exports fake mode's 3D desk from the Movitera Blender scene (desk, MacBook,
# mouse, chair - not the cats or the bee) to docs/art/desk/, with the hand
# markers fakeArm aims at. Run with Blender, never saves the .blend:
#   blender -b Movitera_final_en_corrigido.blend --python tools/export-desk.py -- docs/art/desk/desk.gltf 2290 2673
# (output path, a frame with both wrists on the keys, a frame with the right
# wrist on the mouse)
import bpy, mathutils, math, sys, json
OUT = sys.argv[sys.argv.index('--')+1]
sc = bpy.context.scene
arm = bpy.data.objects['JEFERSON']
def bone_head(name):
    pb = arm.pose.bones[name]
    return arm.matrix_world @ pb.head
def snap(frame):
    sc.frame_set(frame); bpy.context.view_layer.update()
TYPE_F, MOUSE_F = int(sys.argv[-2]), int(sys.argv[-1])
snap(MOUSE_F)
mouse_hand = bone_head('Right wrist').copy()
mouse_obj_at_mouse = bpy.data.objects['Mouse'].matrix_world.translation.copy()
snap(TYPE_F)
shL, shR = bone_head('Left arm').copy(), bone_head('Right arm').copy()
tL, tR = bone_head('Left wrist').copy(), bone_head('Right wrist').copy()
mouse_obj = bpy.data.objects['Mouse'].matrix_world.translation.copy()
# the hand rests where it held the mouse, moved with the mouse to its frame-TYPE spot
mouse_hand = mouse_hand + (mouse_obj - mouse_obj_at_mouse)
mid = (shL + shR) / 2
print('INFO', json.dumps({'shL': list(shL), 'shR': list(shR), 'tL': list(tL), 'tR': list(tR), 'mouseHand': list(mouse_hand), 'mouse': list(mouse_obj)}))
# move the shoulder midpoint to the origin, then turn half way round so the
# avatar's front (+Y here) becomes glTF +Z after the Y-up conversion
X = mathutils.Matrix.Rotation(math.pi, 4, 'Z') @ mathutils.Matrix.Translation(-mid)
dg = bpy.context.evaluated_depsgraph_get()
coll = bpy.data.collections.new('PSX_EXPORT'); sc.collection.children.link(coll)
dark = bpy.data.materials.new('psx_screen'); dark.use_nodes = True
bs = dark.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value = (0.02, 0.02, 0.025, 1)
def export_mat(m):
    img = None
    for nd in m.node_tree.nodes:
        if nd.type == 'TEX_IMAGE' and nd.image: img = nd.image; break
    nm = bpy.data.materials.new('psx_' + m.name.replace(' | ', '_').replace(' ', '_'))
    nm.use_nodes = True
    nt = nm.node_tree; b = nt.nodes.get('Principled BSDF')
    if img:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; tx.interpolation = 'Closest'
        nt.links.new(tx.outputs['Color'], b.inputs['Base Color'])
        if img.name.startswith('atlas_foto'):
            nt.links.new(tx.outputs['Alpha'], b.inputs['Alpha'])
    return nm
made = []
for name in ['Mesa', 'Corpo', 'Tela', 'Mouse', 'CADEIRA']:
    src = bpy.data.objects[name]
    me = bpy.data.meshes.new_from_object(src.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.transform(X @ src.matrix_world)
    if me.color_attributes:
        ca = me.color_attributes[0]
        me.color_attributes.active_color = ca
        me.color_attributes.render_color_index = 0
    for i, m in enumerate(me.materials):
        if not m: continue
        me.materials[i] = dark if 'Telas' in m.name else export_mat(m)
    ob = bpy.data.objects.new('psx_' + name.lower(), me); coll.objects.link(ob); made.append(ob)
for key, p in [('psx_type_L', tL), ('psx_type_R', tR), ('psx_mouse_R', mouse_hand), ('psx_sh_L', shL), ('psx_sh_R', shR)]:
    e = bpy.data.objects.new(key, None); e.location = X @ p; coll.objects.link(e); made.append(e)
bpy.ops.object.select_all(action='DESELECT')
for o in made: o.select_set(True)
bpy.context.view_layer.objects.active = made[0]
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLTF_SEPARATE', use_selection=True,
    export_vertex_color='ACTIVE', export_apply=True, export_materials='EXPORT', export_yup=True,
    export_image_format='AUTO', export_animations=False, export_skins=False, export_cameras=False, export_lights=False)
print('DONE')
