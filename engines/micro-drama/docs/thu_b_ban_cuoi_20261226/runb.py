import sys,json,subprocess
from pathlib import Path
R=Path(r"D:\MICRO_DRAMA_WORKFLOW_DNA_DEV"); L=Path(r"D:\MICRO_DRAMA_LAB_BFINAL_20261226"); CAP=3.0
sys.path.insert(0,str(R/"tools")); import run,readcheck
card=(R/"workflow/stages/07a-readers.md").read_text(encoding="utf-8")
A,B=run.READERS["a"],run.READERS["b"]
common=card[card.index("## Phần chung"):card.index(A)]; part=card[card.index(B):].split("\n## ")[0]
allow,deny=run.TOOLS["reader"]
block=[f"Read({run.posix_rule(p)}/**)" for p in (R,run.LOG_ROOT,Path(r"D:\MICRO_DRAMA_LAB_B2_20261226"))]
total=0.0
def call(cwd,name,prompt,resume=None):
    (L/f"{name}.prompt.txt").write_text(prompt,encoding="utf-8")
    cmd=[*run.CLAUDE_CMD,"-p","--model",run.READER_MODEL,"--effort","high","--permission-mode","acceptEdits",*run.SLIM,
         "--tools",",".join(allow),"--allowedTools",*allow,"--disallowedTools",*deny,*block,"--output-format","stream-json","--verbose"]
    if resume: cmd+=["--resume",resume]
    with open(L/f"{name}.prompt.txt",encoding="utf-8") as i,open(L/f"{name}.jsonl","w",encoding="utf-8") as o,open(L/f"{name}.err","w",encoding="utf-8") as e:
        rc=subprocess.run(cmd,stdin=i,stdout=o,stderr=e,cwd=cwd,env=run.child_env()).returncode
    sid=res=None
    for l in (L/f"{name}.jsonl").read_text(encoding="utf-8").splitlines():
        try: ev=json.loads(l)
        except ValueError: continue
        sid=ev.get("session_id") or sid
        if ev.get("type")=="result": res=ev
    if rc or not res or res.get("is_error"): sys.exit(f"STOP {name} rc={rc} {str(res)[:300]}")
    return sid,res["total_cost_usd"]
for k in ("r113","r118","r120"):
    if total+0.9>CAP: sys.exit("STOP: tran 3 USD")
    cwd=L/k; d=next((cwd/"runs").iterdir()); rel=f"runs/{d.name}"
    files=[str(p) for p in sorted((d/"draft-1/viewer").glob("ep*.md"))]
    sid,c=call(cwd,f"{k}.load",run.preload_prompt("s7-reader-b",run.read_plan(files)))
    g=readcheck.gaps([L/f"{k}.load.jsonl"],files)
    if g: total+=c; sys.exit(f"STOP {k}: preload gaps {g} cost {c}")
    p=run.PRELOADED_NOTE+(f"[RUNNER STAGE 7a — người đọc mới] Phiên tự động, không có người trả lời. Làm đúng việc dưới đây rồi dừng.\n"
      f"Thư mục phim: {rel}/ (mọi đường dẫn dưới đây nằm trong đó). Chỉ các file đã nạp là được giao; không mở file nào khác.\n\n{common}{part}")
    if k=="r120":
        old=(next(run.LOG_ROOT.glob("r120*"))/"s7-reader-b.prompt.txt").read_text(encoding="utf-8")
        print("prompt == production r120:",old.strip()==p.strip(),flush=True)
    sid,c=call(cwd,k,p,sid); total+=c
    print(k,"cost",round(c,4),"total",round(total,4),"report",(d/"qc/reader-b.md").exists(),flush=True)
