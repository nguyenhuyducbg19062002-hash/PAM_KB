"""A6.1 check: one isolated lab per reading (no other film's report in reach). Inputs = exactly what A6's first checker read."""
import json, shutil
from pathlib import Path
S=Path(__file__).resolve().parent; REPO=Path('D:/MICRO_DRAMA_WORKFLOW_DNA_DEV')
A=Path('C:/Users/Grrr/AppData/Local/Temp/claude/s/150232642150/scratchpad/a6'); OLD=A/'lab'
C={'qd-flood':('design','a6-flood'),'qd-summer':('design','a6-summer'),'qs-flood':('script','a6-flood'),'qs-summer':('script','a6-summer'),
   'qd-k1':('case','a6r-k29'),'qd-k2':('case','a6r-k29'),'qd-k3':('case','a6r-k29'),'qd-c1':('case','a6r-c74')}
ig=shutil.ignore_patterns('__pycache__')
for slug,(kind,src) in C.items():
    L=S/'labs'/slug; assert not L.exists(),L; L.mkdir(parents=True)
    shutil.copytree(REPO/'tools',L/'tools',ignore=ig); shutil.copytree(REPO/'workflow',L/'workflow'); shutil.copytree(OLD/'genres',L/'genres'); shutil.copy2(OLD/'CLAUDE.md',L/'CLAUDE.md')
    (L/'runs').mkdir(); shutil.copy2(OLD/'runs/FINGERPRINTS.md',L/'runs/FINGERPRINTS.md'); d=L/'runs'/slug; o=OLD/'runs'/src
    if kind=='script':
        shutil.copytree(A/'pre'/src/'write-ep11-12',d); shutil.rmtree(d/'episodes'); shutil.copytree(o/'draft-1/episodes',d/'episodes'); shutil.copy2(o/'script-header.md',d/'script-header.md')
        sp=d/'.runner/state.json'; st=json.loads(sp.read_text(encoding='utf-8')); st.pop('write_base',None); st.update(calls=[],chains={},since_mark={},quota={},replay=False,total_eps=12)
        sp.write_text(json.dumps(st,ensure_ascii=False),encoding='utf-8'); (d/'.runner/write-ep11-12.done').write_text('')
    else:
        d.mkdir(); b=o/'backup-pre-design-fix' if kind=='design' else o
        for f in ('input.md','00-intake.md'): shutil.copy2(o/f,d/f)
        for f in ('01-story-design.md','02-episode-plan.md','characters.md','mechanics.md'):
            if (b/f).exists(): shutil.copy2(b/f,d/f)
        shutil.copy2(o/'run.json',d/'run.json')
    j=json.loads((d/'run.json').read_text(encoding='utf-8')); j['slug']=slug; j.pop('idea_source',None)
    for v in j.get('dna_files',{}).values(): v['path']=v['path'].replace(str(OLD),str(L)); assert Path(v['path']).exists()
    (d/'run.json').write_text(json.dumps(j,ensure_ascii=False,indent=2),encoding='utf-8')
    print(slug,sorted(p.name for p in d.iterdir()))
