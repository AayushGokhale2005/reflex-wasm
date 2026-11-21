"""Rebuild Reflex's original, meter-scale Blender test kit and WebGL exports.
Run: Blender -b --factory-startup --python assets/blender/build_assets.py
"""
import bpy, bmesh, math, json, sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'web/assets/models'
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)  # own new headless document only
bpy.context.preferences.filepaths.save_version=0
bpy.context.scene.unit_settings.system='METRIC'
bpy.context.scene.unit_settings.scale_length=1
M={}
for name,color,metal,rough in [
 ('Paint',(.16,.29,.36,1),.65,.28),('Glass',(.075,.14,.19,1),.4,.15),('Rubber',(.033,.041,.049,1),0,.85),
 ('Chrome',(.52,.57,.61,1),.9,.24),('Headlight',(.88,.85,.65,1),.15,.2),('Taillight',(.65,.07,.045,1),.1,.25),
 ('Concrete',(.42,.46,.49,1),0,.9),('Steel',(.21,.27,.30,1),.7,.5),('Safety',(.88,.54,.10,1),.1,.6),('Wood',(.44,.28,.14,1),0,.8)]:
 m=bpy.data.materials.new('M_'+name);m.diffuse_color=color
 n=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');n.inputs['Base Color'].default_value=color;n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough;M[name]=m
assets={}; current=[]
def pos(p):return (p[0],-p[2],p[1])
def finish(name,verts,faces,mat,bevel=0):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(M[mat]);ob.color=M[mat].diffuse_color
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 # UVs are generated on the base mesh before modifiers.
 uv=mesh.uv_layers.new(name='UVMap')
 for poly in mesh.polygons:
  normal=poly.normal;axis=max(range(3),key=lambda i:abs(normal[i]));axes=[i for i in range(3) if i!=axis]
  for li in poly.loop_indices:
   v=mesh.vertices[mesh.loops[li].vertex_index].co;uv.data[li].uv=(v[axes[0]]*.25+.5,v[axes[1]]*.25+.5)
 if bevel:
  mod=ob.modifiers.new('Edge_bevel','BEVEL');mod.width=bevel;mod.segments=2;mod.limit_method='ANGLE';mod.use_clamp_overlap=True
 current.append(ob);return ob
F=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]
def box(name,p,h,mat,bevel=.015):
 verts=[pos((p[0]+x*h[0],p[1]+y*h[1],p[2]+z*h[2])) for x,y,z in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
 return finish(name,verts,F,mat,bevel)
def prism(name,profile,width,mat,bevel=.02):
 # profile = (forward Z, height Y), extruded across X
 verts=[pos((x,y,z)) for x in [-width/2,width/2] for z,y in profile];n=len(profile)
 faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 return finish(name,verts,faces,mat,bevel)
def wheel(name,x,z):
 # One object per wheel: baked spoke/hub/tire colors, pivot retained for steering + rolling.
 n=24;rings=[(-.12,.25),(-.10,.34),(.10,.34),(.12,.25)]
 verts=[pos((x+side,.34+r*math.cos(i*2*math.pi/n),z+r*math.sin(i*2*math.pi/n))) for side,r in rings for i in range(n)]
 faces=[]
 for k in range(3):
  for i in range(n):faces.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
 faces.extend([tuple(range(n-1,-1,-1)),tuple(range(3*n,4*n))])
 ob=finish(name,verts,faces,'Rubber',.007);ob.data.materials.append(M['Chrome'])
 for face in ob.data.polygons:
  if face.index>=3*n:face.material_index=1
 ob['wheel_pivot']=list(pos((x,.34,z)));return ob
# Original generic sedan, not a recreation of a GTA vehicle.
current=[]
body=prism('Sedan_body',[(-2.12,.39),(-2.12,.78),(-1.65,.91),(.9,.91),(2.12,.77),(2.12,.39)],1.76,'Paint',.045)
# Wheel arch cuts into chassis, leaving proper tire clearance.
for x in [-.88,.88]:
 for z in [-1.35,1.35]:
  bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.375,depth=.65,location=pos((x,.34,z)),rotation=(0,math.pi/2,0))
  cutter=bpy.context.object;cutter.name='ARCH_CUTTER'
  mod=body.modifiers.new('Wheel_arch','BOOLEAN');mod.object=cutter;mod.operation='DIFFERENCE';mod.solver='EXACT'
  with bpy.context.temp_override(object=body,active_object=body,selected_objects=[body],selected_editable_objects=[body]):bpy.ops.object.modifier_apply(modifier=mod.name)
  bpy.data.objects.remove(cutter,do_unlink=True)
prism('Sedan_cabin',[(-1.12,.90),(-.78,1.47),(.50,1.47),(1.02,.90)],1.48,'Glass',.025)
box('Sedan_roof',(0,1.49,-.13),(.75,.035,.66),'Paint',.025)
# B pillars and sill; intersect intentionally into cabin, never coplanar.
for x in [-.758,.758]:
 box('Pillar_'+str(x),(x,1.19,-.14),(.026,.28,.055),'Paint',.01)
 box('Sill_'+str(x),(x,.92,-.12),(.032,.035,1.0),'Chrome',.007)
 for z in [-.66,.48]:box('Handle_'+str(x)+str(z),(x*1.17,.83,z),(.025,.022,.095),'Chrome',.008)
 box('Mirror_'+str(x),(x*1.22,1.02,.76),(.12,.07,.13),'Paint',.025)
for z in [-2.13,2.13]:
 box('Bumper_'+str(z),(0,.49,z),(.84,.075,.065),'Chrome',.018)
 for x in [-.59,.59]:box('Lamp_'+str(z)+str(x),(x,.75,z),(.21,.085,.035),'Headlight' if z>0 else 'Taillight',.012)
box('Grille',(0,.69,2.145),(.31,.075,.025),'Rubber',.01)
for x in [-.2,-.1,0,.1,.2]:box('Grille_bar'+str(x),(x,.69,2.177),(.009,.06,.008),'Chrome',.003)
for z in [-1.35,1.35]:box('Axle_'+str(z),(0,.34,z),(.87,.075,.075),'Steel',.008)
for x in [-.758,.758]:box('Mirror_stem_'+str(x),(x*1.08,1.0,.76),(.11,.028,.045),'Paint',.01)
for x in [-.87,.87]:
 for z in [-1.35,1.35]:wheel('Wheel_'+('L' if x<0 else 'R')+('F' if z>0 else 'R'),x,z)
assets['sedan']=current
# Stair dimensions exactly match the eight C++ box colliders.
current=[]
# Single closed staircase mesh avoids internal/copanar stacked cubes.
profile=[(-1.6,0),(1.6,0),(1.6,1.44)]
for i in range(7,-1,-1):profile.extend([(-1.6+i*.4,(i+1)*.18),(-1.6+i*.4,i*.18)])
# remove consecutive duplicate coordinates and repeated closing vertex
clean=[]
for p in profile:
 if not clean or p!=clean[-1]:clean.append(p)
if clean[-1]==clean[0]:clean.pop()
prism('Stairs',clean,2,'Concrete',.009)
# Nosing inserts sit 6 mm above each tread and extend into the step (closed solid).
for i in range(8):box('Tread_nosing'+str(i),(0,(i+1)*.18+.006,-1.6+i*.4+.045),(.96,.008,.028),'Safety',.003)
assets['stairs']=current
current=[];prism('Ramp',[(-1.6,0),(1.6,0),(1.6,1.2)],2,'Concrete',.008);assets['ramp']=current
current=[];box('Platform',(0,.6,0),(1.3,.6,1.1),'Concrete',.012);assets['platform']=current
current=[];prism('Barrier',[(-.23,0),(.23,0),(.23,.3),(.10,.65),(.10,.9),(-.10,.9),(-.10,.65),(-.23,.3)],2.4,'Concrete',.015)
for x in [-.9,-.6,-.3,0,.3,.6,.9]:box('Reflector_'+str(x),(x,.84,.108),(.09,.035,.009),'Safety',.003)
assets['barrier']=current
current=[];box('Table_top',(0,.83,0),(1,.07,.55),'Wood',.015)
for x in [-.85,.85]:
 for z in [-.4,.4]:box('Leg_'+str(x)+str(z),(x,.4,z),(.055,.4,.055),'Steel',.008)
assets['table']=current
current=[];box('Wall',(0,1.1,0),(1.8,1.1,.16),'Concrete',.012);assets['wall']=current
# Export stable local geometry with RGB materials into this dependency-free renderer,
# plus standard GLB companions for reuse in other editors.
for objects in assets.values():
 for ob in objects:
  bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001);bm.to_mesh(ob.data);bm.free()
  for i in reversed(range(len(ob.data.materials))):
   if ob.data.materials[i] is None:ob.data.materials.pop(index=i)
  bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
  bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.025);bpy.ops.object.mode_set(mode='OBJECT')
  mod=ob.modifiers.new('Export_triangulation','TRIANGULATE')
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
ledger={}
for name,objects in assets.items():
 batches={};tris=0
 for ob in objects:
  ev=ob.evaluated_get(dg);mesh=ev.to_mesh();mesh.calc_loop_triangles()
  for tri in mesh.loop_triangles:
   mat=ob.data.materials[tri.material_index];wheelpart=ob.name if 'wheel_pivot' in ob else ''
   key=(mat.name,wheelpart)
   if key not in batches:batches[key]={'name':name+'_'+mat.name+('_'+wheelpart if wheelpart else ''),'color':list(mat.diffuse_color),'metallic':next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Metallic'].default_value,'vertices':[],'pivot':[ob['wheel_pivot'][0],ob['wheel_pivot'][2],-ob['wheel_pivot'][1]] if wheelpart else None,'front':wheelpart.endswith('F')}
   for li in tri.loops:
    p=ob.matrix_world@mesh.vertices[mesh.loops[li].vertex_index].co;n=mesh.corner_normals[li].vector
    batches[key]['vertices'].extend(round(float(v),5) for v in [p.x,p.z,-p.y,n.x,n.z,-n.y])
   tris+=1
  ev.to_mesh_clear()
 (OUT/(name+'.json')).write_text(json.dumps({'name':name,'parts':list(batches.values())},separators=(',',':')))
 bpy.ops.object.select_all(action='DESELECT')
 for ob in objects:ob.select_set(True)
 bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_animations=False)
 ledger[name]={'triangles':tris,'objects':len(objects),'drawCalls':len(batches),'materials':len({m for m,w in batches}),'glbBytes':(OUT/(name+'.glb')).stat().st_size,'jsonBytes':(OUT/(name+'.json')).stat().st_size}
# Save a clean editable library with one asset per named collection, not one piled scene.
for name,objects in assets.items():
 col=bpy.data.collections.new('Reflex_'+name);bpy.context.scene.collection.children.link(col)
 for ob in objects:
  for old in list(ob.users_collection):old.objects.unlink(ob)
  col.objects.link(ob)
  ob.hide_render=name!='sedan';ob.hide_set(name!='sedan')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'assets/blender/reflex-test-kit.blend'))
(ROOT/'assets/blender/asset-report.json').write_text(json.dumps(ledger,indent=2))
print('ASSET_REPORT',json.dumps(ledger))
