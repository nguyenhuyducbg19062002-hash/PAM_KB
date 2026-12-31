import json,re,sys,pathlib
sys.path.insert(0,'tools'); import estimate_runtime as er
# e = the rule used until 15/12/2026 (max of the two); the new rule is 0.5 s x spoken + 0.29 s x other
F=pathlib.Path('D:/Seedance25-Pipeline/films'); rows=[]
for film in ['the-dropped-pen','the-empty-chair','the-thiefs-daughter','the-house-i-gave-you-p2']:
    d=F/film; sec={}
    for x in json.loads((d/'clips.json').read_text(encoding='utf-8'))['clips']: sec[x['episode']]=sec.get(x['episode'],0)+x['duration_s']
    sp={}; 
    parts=[]
    for p in (d/'input').glob('*.md'):
        t=p.read_text(encoding='utf-8'); q=[(int(m.group(1)),m.start()) for m in re.finditer(r'(?mi)^#+\s*EPISODE\s+(\d+)',t)]
        if len(q)>3 and len(re.findall(r'(?m)^\*\*(?:INT|EXT)',t))>10: parts=[(n,t[a:(q[i+1][1] if i+1<len(q) else len(t))]) for i,(n,a) in enumerate(q)]
    T=[0,0,0]
    for n,t in parts:
        k=f'EP{n:02d}'
        if k not in sec: continue
        tot,s=er.count(t); pf=er.performed(t); e=max(s/90,pf/200); sc=len(re.findall(r'(?m)^\*\*(INT|EXT)',t)); ln=sum(1 for l in er.body_of(er.split_intent(t)[0]).splitlines() if er.DIALOGUE_LINE.match(l))
        rows.append((film,k,e,sec[k]/60,s,pf-s,sc,ln)); T[0]+=e;T[1]+=sec[k]/60
    print(film,'eps',sum(r[0]==film for r in rows),'writer est %.1f  seedance %.1f  ratio %.2f'%(T[0],T[1],T[1]/T[0]))
import numpy as np
for name,sel in [('all',rows)]+[(f,[r for r in rows if r[0]==f]) for f in sorted({r[0] for r in rows})]:
    y=np.array([r[3]*60 for r in sel]); A=np.array([[r[4],r[5]] for r in sel],float); c,*_=np.linalg.lstsq(A,y,rcond=None); p=A@c
    B=np.array([[r[4],r[5],r[6]] for r in sel],float); c2,*_=np.linalg.lstsq(B,y,rcond=None); q=B@c2
    e=np.array([r[2]*60 for r in sel]); print(name,'s/spoken word %.2f  s/action word %.2f  MAPE %.0f%% | +scene %s MAPE %.0f%% | old formula ratio %.2f MAPE %.0f%%'%(c[0],c[1],100*np.mean(abs(p-y)/y),np.round(c2,2),100*np.mean(abs(q-y)/y),y.sum()/e.sum(),100*np.mean(abs(e-y)/y)))
for r in rows:
    if 'gave' in r[0]: print(r[1],'writer %.1f seedance %.1f spoken %d action %d scenes %d lines %d'%r[2:])

print('--- fixed constants')
fl=sorted({r[0] for r in rows})
for a,b in ((.5,.29),(.5,.3),(.5,.25)):
    print(a,b,{f[:14]:(round(sum((a*r[4]+b*r[5]) for r in rows if r[0]==f)/60,1),round(sum(r[3] for r in rows if r[0]==f),1),'ep MAPE %.0f%%'%(100*np.mean([abs((a*r[4]+b*r[5])/60-r[3])/r[3] for r in rows if r[0]==f]))) for f in fl})
for f in fl:
    tr=[r for r in rows if r[0]!=f]; te=[r for r in rows if r[0]==f]; c,*_=np.linalg.lstsq(np.array([[r[4],r[5]] for r in tr],float),np.array([r[3]*60 for r in tr]),rcond=None)
    print('held out',f,np.round(c,2),'pred %.1f actual-plan %.1f old %.1f'%(sum(c[0]*r[4]+c[1]*r[5] for r in te)/60,sum(r[3] for r in te),sum(r[2] for r in te)))
