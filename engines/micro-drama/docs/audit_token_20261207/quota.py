import json, glob, os, sys
from datetime import datetime
P=(0.2,8.0,20.0)
for slug in sys.argv[1:]:
    files=sorted(glob.glob(f'D:/MICRO_DRAMA_DNA_TEST_LOGS/{slug}/**/*.jsonl',recursive=True), key=os.path.getmtime)
    print('==',slug)
    rows=[]
    for f in files:
        ev=[]; usage=None; seen={}
        for l in open(f,encoding='utf-8'):
            try: e=json.loads(l)
            except: continue
            if e.get('type')=='rate_limit_event':
                w=e['rate_limit_info'].get('unifiedWindows',{})
                ev.append((w.get('five_hour',{}).get('utilization'),w.get('five_hour',{}).get('resetsAt'),w.get('seven_day',{}).get('utilization'),w.get('seven_day',{}).get('resetsAt'),e['rate_limit_info'].get('status')))
            if e.get('type')=='assistant':
                m=e['message']; u=m['usage']
                if m['id'] not in seen: seen[m['id']]=u
            if e.get('type')=='result': usage=e.get('usage')
        if usage is None:
            usage={k:sum(int(u.get(k) or 0) for u in seen.values()) for k in ('cache_read_input_tokens','cache_creation_input_tokens','output_tokens','input_tokens')}
        usd=usage.get('cache_read_input_tokens',0)/1e6*P[0]+usage.get('cache_creation_input_tokens',0)/1e6*P[1]+usage.get('output_tokens',0)/1e6*P[2]
        tok=sum(int(usage.get(k) or 0) for k in ('cache_read_input_tokens','cache_creation_input_tokens','output_tokens','input_tokens'))
        rows.append((os.path.relpath(f,f'D:/MICRO_DRAMA_DNA_TEST_LOGS/{slug}'),ev,usd,tok,usage))
    for name,ev,usd,tok,u in rows:
        if ev:
            a,b=ev[0],ev[-1]
            print(f"  {name:45s} n_ev {len(ev):3d} 5h {a[0]}→{b[0]} (reset {datetime.fromtimestamp(a[1] or 0):%m-%d %H:%M}) 7d {a[2]}→{b[2]} (reset {datetime.fromtimestamp(a[3] or 0):%m-%d %H:%M}) ${usd:5.2f} tok {tok/1e6:5.1f}M {b[4]}")
        else:
            print(f"  {name:45s} no rate events ${usd:5.2f} tok {tok/1e6:5.1f}M")
