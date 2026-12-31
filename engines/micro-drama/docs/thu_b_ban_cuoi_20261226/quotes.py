import re,glob
from pathlib import Path
n=lambda s:re.sub(r"\s+"," ",s.replace("’","'").replace("“",'"').replace("”",'"').replace("*","").replace('\\"','"')).lower()
for k in("r113","r118","r120"):
    t=n("\n".join(Path(p).read_text(encoding="utf-8") for p in sorted(glob.glob(f"{k}/runs/*/draft-1/viewer/*.md"))))
    r=Path(glob.glob(f"{k}/runs/*/qc/reader-b.md")[0]).read_text(encoding="utf-8")
    for l in r.splitlines():
        if re.match(r"\| B\d",l):
            c=[x.strip() for x in l.split("|")]
            for q in re.split(r'"\s*/\s*(?:\([^)]*\)\s*)?"|"\s*/\s*(?:\([^)]*\)\s*)"',c[3]):
                q=n(re.sub(r"^\([^)]*\)\s*","",q)).strip(' "')
                parts=[p.strip(' ".') for p in q.split("...") if len(p.strip(' ".'))>3]
                bad=[p for p in parts if p not in t]
                if bad: print(k,c[1],"NOT FOUND:",bad)
print("done")
