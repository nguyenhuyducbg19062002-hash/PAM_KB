"""one.py <slug> : one fresh checker, the normal runner code, stop before any fix."""
import argparse, importlib.util, json, sys, time
from pathlib import Path
S=Path(__file__).resolve().parent; slug=sys.argv[1]; L=S/'labs'/slug; sys.argv=['run.py']; sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0,str(L/'tools')); sp=importlib.util.spec_from_file_location('lr',L/'tools/run.py'); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
NOTE=("Đọc input.md, 00-intake.md, 01-story-design.md, 02-episode-plan.md, characters.md theo đúng thứ tự trong thẻ. "
      "Thiết kế này có thể mới ở mức cụm hoặc viết theo khuôn cũ: thiếu khối `## STORY BLUEPRINT`, thiếu bảng tập, hồ sơ nhân vật hay Facts "
      "chưa phải lỗi; chấm truyện mà thiết kế kể. ")     # A5/A6 wording for k29 and c74
READ="Đọc input.md, 00-intake.md, 01-story-design.md, 02-episode-plan.md, characters.md theo đúng thứ tự trong thẻ."
class Enough(Exception): pass
orig=m.Runner.call
def call(self,name,*a,**k):
    if not name.startswith(('s3','s7')): raise Enough
    return orig(self,name,*a,**k)
m.Runner.call=call
r=m.Runner(argparse.Namespace(slug=slug,idea=None,minutes='',until='all',model='claude-opus-5-5',effort='high',wait=False))
r.state['genre']=json.loads((r.run/'run.json').read_text(encoding='utf-8'))['genre']; r.save()
script=slug.startswith('qs')
if script: r.log(m.tool('gate.py','runtime',str(r.run))[1]); m.tool('gate.py','freeze',str(r.run))
if '--dry' in sys.argv or (S/'dry').exists(): print('dry',r.required_reads('checker','script_qc' if script else 'design_check')); sys.exit()
while True:
    try:
        if script: r.checker_round('script','script_qc','07-script-qc.md','s7-script-qc','s8b-script-recheck','08-script-fix.md','fix',f'Kịch bản chấm: {r.rel}/draft-1/episodes/ (từng file). Đọc theo đúng thứ tự trong thẻ.')
        else: r.checker_round('design','design_check','03-design-check.md','s3-design-check','s4b-design-recheck','04-design-fix.md','fix',NOTE if slug[3] in 'kc' else READ)
        break
    except Enough: break
    except m.QuotaWait as e:
        w=max(60,e.until-time.time()+120); r.log(f'quota wait {w/60:.0f} min'); r.state['quota']={}; r.state['replay']=True; r.save(); time.sleep(w)
print('DONE',slug,round(sum(c.get('cost_usd') or 0 for c in r.state['calls']),2))
