import json, glob, os
P=(0.2,8.0,20.0)
files=sorted(glob.glob('D:/MICRO_DRAMA_DNA_TEST_LOGS/r038-stolen-talents/**/*.jsonl',recursive=True), key=os.path.getmtime)
pts=[]; prev=None
for f in files:
    ev=[]; usage=None; seen={}
    for l in open(f,encoding='utf-8'):
        e=json.loads(l)
        if e.get('type')=='rate_limit_event':
            w=e['rate_limit_info'].get('unifiedWindows',{}).get('five_hour',{})
            if w.get('utilization') is not None: ev.append((w['utilization'],w['resetsAt']))
        if e.get('type')=='assistant':
            m=e['message']
            if m['id'] not in seen: seen[m['id']]=m['usage']
        if e.get('type')=='result': usage=e['usage']
    if usage is None: usage={k:sum(int(u.get(k) or 0) for u in seen.values()) for k in ('cache_read_input_tokens','cache_creation_input_tokens','output_tokens')}
    if not ev: continue
    last=ev[-1]
    cr,cw,out=usage['cache_read_input_tokens'],usage['cache_creation_input_tokens'],usage['output_tokens']
    if prev and prev[1]==last[1]:
        d=last[0]-prev[0]
    elif prev is None or prev[1]!=last[1]:
        d=last[0]  # new window starts at 0
    pts.append((os.path.basename(f),d,cr,cw,out))
    prev=last
# merge load into following task
merged=[]
for p in pts:
    if merged and '.load' in merged[-1][0] and p[0].startswith(merged[-1][0].split('.load')[0]):
        q=merged.pop(); p=(p[0],p[1]+q[1],p[2]+q[2],p[3]+q[3],p[4]+q[4])
    merged.append(p)
for p in merged:
    usd=p[2]/1e6*P[0]+p[3]/1e6*P[1]+p[4]/1e6*P[2]; tok=p[2]+p[3]+p[4]
    print(f"{p[0]:32s} d5h {p[1]*100:5.1f}pt  ${usd:5.2f} ({p[1]*100/usd:4.2f}pt/$)  {tok/1e6:5.1f}Mtok ({p[1]*100/(tok/1e6):4.2f}pt/M)  cr {p[2]/1e6:5.1f}M cw {p[3]/1e6:4.2f}M out {p[4]/1e3:4.0f}k")
big=[p for p in merged if p[1]>=0.04]
import statistics as s
r1=[p[1]*100/(p[2]/1e6*P[0]+p[3]/1e6*P[1]+p[4]/1e6*P[2]) for p in big]; r2=[p[1]*100/((p[2]+p[3]+p[4])/1e6) for p in big]
print('calls with >=4pt: pt/$ mean %.2f cv %.0f%% | pt/Mtok mean %.2f cv %.0f%%'%(s.mean(r1),100*s.stdev(r1)/s.mean(r1),s.mean(r2),100*s.stdev(r2)/s.mean(r2)))
