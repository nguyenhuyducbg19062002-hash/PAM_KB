import sys,shutil,hashlib,re
from pathlib import Path
R=Path(r"D:\MICRO_DRAMA_WORKFLOW_DNA_DEV"); L=Path(r"D:\MICRO_DRAMA_LAB_BFINAL_20261226")
sys.path.insert(0,str(R/"tools")); import gate
n=lambda s:re.sub(r"\s+"," ",s)
for s in ["r113-bus-that-never-stopped","r118-price-of-dad","r120-baby-shower-i-paid-for"]:
    d=L/s[:4]/"runs"/s; v=d/"draft-1"/"viewer"; v.mkdir(parents=True); (d/"qc").mkdir()
    shutil.copyfile(R/"CLAUDE.md",L/s[:4]/"CLAUDE.md")
    fin=n((R/"runs"/s/"final script.md").read_text(encoding="utf-8")); miss=tot=0
    h=hashlib.sha256()
    for p in sorted((R/"runs"/s/"episodes").glob("ep*.md")):
        t=gate.viewer_text(p.read_text(encoding="utf-8")); (v/p.name).write_bytes(t.encode()); h.update(t.encode())
        for l in t.splitlines():
            if l.strip() and not l.startswith(("#","---")):
                tot+=1
                if n(l) not in fin: miss+=1; print("  not in final:",s[:4],p.name,l[:100])
    print(s,len(list(v.iterdir())),"files; lines",tot,"missing in final",miss,h.hexdigest()[:16])
