import bpy,sys,json,os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
SKILLS=Path(os.environ.get('REFLEX_BLENDER_SKILLS',str(Path.home()/'.codex/skills')))
sys.path.insert(0,str(SKILLS/'blender-asset-qa/scripts'))
import qa_check,review_shots
results={}
for name in ['sedan','stairs','ramp','platform','barrier','table','wall']:
 objects=[o.name for o in bpy.data.collections['Reflex_'+name].objects]
 for ob in bpy.data.objects:ob.hide_set(False)
 results[name]=qa_check.run(objects=objects,profile='game')
(ROOT/'assets/blender/qa-report.json').write_text(json.dumps(results,indent=2,default=str))
for mode in ['material','wire']:
 review_shots.run(objects=[o.name for o in bpy.data.collections['Reflex_sedan'].objects],out=str(ROOT/f'assets/blender/sedan-{mode}.png'),mode=mode,res=512)
# Yard kit as spaced objects for a useful single review sheet.
kit=[]
for i,name in enumerate(['stairs','ramp','platform','barrier','table','wall']):
 for ob in bpy.data.collections['Reflex_'+name].objects:ob.location.x+=(i%3)*4;ob.location.y+=(i//3)*5;kit.append(ob.name)
for mode in ['material','wire']:review_shots.run(objects=kit,out=str(ROOT/f'assets/blender/kit-{mode}.png'),mode=mode,res=512)
print('QA_SUMMARY',json.dumps({k:{'pass':v['pass'],'errors':v['errors'],'warnings':v['warnings']}for k,v in results.items()},default=str))
