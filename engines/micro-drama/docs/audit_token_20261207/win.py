import json, os
from collections import defaultdict
rows=json.load(open('sessions.json',encoding='utf-8'))
def window(a,b,label):
    agg=defaultdict(lambda:[0,0])
    for r in rows:
        for h,v in r['hours'].items():
            if a<=h<b:
                name=os.path.basename(r['file'])[:13]
                if 'subagents' in r['file']: name='sub of '+os.path.basename(os.path.dirname(os.path.dirname(r['file'])))[:8]
                key=(r['kind'], 'runner-children' if r['kind']=='runner' else name, r['project'][:20])
                agg[key][0]+=v; agg[key][1]+=r['hours_req'][h]
    T=sum(v[0] for v in agg.values())
    print(f"== {label} [{a}..{b}) UTC total {T/1e6:.1f}M")
    for k,v in sorted(agg.items(),key=lambda kv:-kv[1][0]):
        if v[0]>1e5: print(f"   {k[0]:11s} {k[1]:18s} {k[2]:20s} {v[0]/1e6:7.1f}M {v[0]/T:5.1%} req {v[1]}")
window('2026-12-06T08','2026-12-07T19','r038 window to now (Dec6 15:00 local ->)')
window('2026-12-05T03','2026-12-05T05:20','r037 window (Dec5 10:00-12:20 local)')
window('2026-12-06T00','2026-12-07T01','24h Dec6 07:00 -> Dec7 08:00 local')
window('2026-12-01','2026-12-08','all since Dec 4 files')
