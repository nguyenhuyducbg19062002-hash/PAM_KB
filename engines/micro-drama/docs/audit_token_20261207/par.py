import json, os, sys, glob
from collections import defaultdict
RD={'Read','Glob','Grep'}; WR={'Write','Edit'}
for slug in sys.argv[1:]:
    tot=defaultdict(lambda:[0,0])
    for f in glob.glob(f'D:/MICRO_DRAMA_DNA_TEST_LOGS/{slug}/*.jsonl'):
        n=os.path.basename(f)
        if '.load' in n: continue
        st='write' if n.startswith('write') else 'fix' if 'fix' in n else 'check' if n.startswith(('s3','s7','s4','s8')) else 'other'
        acts={}; order=[]
        for l in open(f,encoding='utf-8'):
            e=json.loads(l)
            if e.get('type')=='assistant':
                m=e['message']; u=m['usage']; mid=m['id']
                if mid not in acts: acts[mid]={'ctx':u['input_tokens']+u['cache_read_input_tokens']+u['cache_creation_input_tokens'],'t':set(),'n':0}; order.append(mid)
                for c in m.get('content',[]):
                    if c['type']=='tool_use': acts[mid]['t'].add(c['name']); acts[mid]['n']+=1
        for mid in order:
            a=acts[mid]; k='read-only' if a['t'] and a['t']<=RD else 'write-only' if a['t'] and a['t']<=WR else 'mixed' if a['t'] else 'no-tool'
            k+=('-single' if a['n']==1 else '-multi') if a['t'] else ''
            tot[(st,k)][0]+=1; tot[(st,k)][1]+=a['ctx']
    print('==',slug)
    for k,v in sorted(tot.items()): print(f"   {k[0]:6s} {k[1]:18s} req {v[0]:4d} tok {v[1]/1e6:6.1f}M avg {v[1]/v[0]/1e3:4.0f}k")
