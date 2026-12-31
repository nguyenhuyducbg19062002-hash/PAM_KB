"""Headless runner for the shared workflow: every stage is a fresh Claude Code call (independent context).

  python -B -I tools/run.py <slug> --idea <idea-file> [--minutes 30-40] [--until design|script|all]
                            [--model claude-opus-5-5] [--effort high]

Resumable: a stage whose marker exists in runs/<slug>/.runner/ is skipped.
The runner (not the model) resolves the DNA, seals checker reports right after the checker's turn,
measures runtime after each batch, freezes draft-1 and assembles. Logs go to LOG_ROOT (outside the workflow
folder so checkers cannot read writer transcripts).
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import readcheck  # noqa: E402
LOG_ROOT = Path(r"D:\MICRO_DRAMA_DNA_TEST_LOGS")
STAGES = ROOT / "workflow" / "stages"
PY = [sys.executable, "-B", "-I"]
CLAUDE = shutil.which("claude") or r"C:\Users\Grrr\.local\bin\claude.exe"
CLAUDE_CMD = [CLAUDE]   # command prefix for a headless call (tests replace it with a fake)
PRELOAD_CHUNK = 250     # lines per Read call in the preload prompt (a longer Read can be cut by the tool's token cap)
PRELOAD_REPAIRS = 3     # extra "read exactly these ranges" rounds before the stage is stopped (before any work is done)
TOOLS = {
    "writer": (["Read", "Write", "Edit", "Glob", "Grep"], ["Agent", "Skill", "WebSearch", "WebFetch", "Bash", "PowerShell", "NotebookEdit"]),
    "intake": (["Read", "Write", "Edit", "Glob", "Grep", "Bash(python -B -I tools/dna.py:*)"],
               ["Agent", "Skill", "WebSearch", "WebFetch", "PowerShell", "NotebookEdit"]),
    "checker": (["Read", "Write", "Glob", "Grep"], ["Agent", "Skill", "WebSearch", "WebFetch", "Bash", "PowerShell", "Edit", "NotebookEdit"]),
}


class Stop(Exception):
    pass


def tool(*args):
    r = subprocess.run(PY + [str(ROOT / "tools" / args[0])] + list(args[1:]), capture_output=True, text=True,
                       encoding="utf-8", cwd=ROOT)
    return r.returncode, (r.stdout + r.stderr).strip()


def read_plan(files, chunk=PRELOAD_CHUNK):
    """[(abs path, offset, limit)] covering every line of every file, `chunk` lines per Read call."""
    plan = []
    for f in files:
        p = Path(f) if Path(f).is_absolute() else ROOT / f
        n = len(p.read_text(encoding="utf-8").splitlines())
        for off in range(1, max(n, 1) + 1, chunk):
            plan.append((str(p), off, min(chunk, n - off + 1)))
    return plan


def gap_plan(gaps, chunk=PRELOAD_CHUNK):
    """readcheck.gaps() output -> [(abs path, offset, limit)] asking for exactly the missing ranges."""
    plan = []
    for f, ranges in gaps.items():
        p = Path(f) if Path(f).is_absolute() else ROOT / f
        for a, b in ranges:
            for off in range(a, b + 1, chunk):
                plan.append((str(p), off, min(chunk, b - off + 1)))
    return plan


def fmt_gaps(gaps):
    return "; ".join(f"{Path(f).name} {', '.join(str(a) if a == b else f'{a}–{b}' for a, b in rg)}" for f, rg in gaps.items())


def preload_prompt(name, plan, repair=False):
    head = (f"[RUNNER PRELOAD {name}] " + ("Một số đoạn còn thiếu trong ngữ cảnh của bạn. Đọc đúng các đoạn dưới đây, không đọc gì khác."
                                           if repair else "Đây là bước nạp tài liệu, chưa phải nhiệm vụ của bạn."))
    lines = [head,
             "Dùng công cụ Read, mỗi dòng dưới đây là một lần gọi (file_path tuyệt đối, đúng offset và limit). "
             "Không dùng Grep/Glob để thay Read (chúng không được tính là đã đọc), không viết hay sửa file, không làm gì khác. "
             "Nếu một lần Read bị cắt, đọc tiếp từ dòng ngay sau chỗ bị cắt cho đến hết đoạn. "
             "Xong thì trả lời đúng một dòng: LOADED."]
    lines += [f"- Read(file_path=\"{p}\", offset={o}, limit={l})" for p, o, l in plan]
    return "\n".join(lines)


PRELOADED_NOTE = ("[RUNNER] Các file bắt buộc của bước này (thể loại/DNA, chuẩn kiểm, thẻ bước được chỉ định) đã được runner nạp TOÀN VĂN "
                  "vào phiên này và xác minh bằng bản ghi công cụ Read trước khi bạn nhận nhiệm vụ. Đọc chúng từ ngữ cảnh; chỉ Read lại "
                  "một đoạn khi cần tra đúng chữ. Các câu 'đọc toàn văn' bên dưới đã được thực hiện; phần còn lại của lời giao việc giữ nguyên.\n\n")


class Runner:
    def __init__(self, a):
        self.a = a
        self.slug = a.slug
        self.run = ROOT / "runs" / a.slug
        self.rel = f"runs/{a.slug}"
        self.mark = self.run / ".runner"
        self.logs = LOG_ROOT / a.slug
        self.run.mkdir(parents=True, exist_ok=True)
        self.mark.mkdir(exist_ok=True)
        self.logs.mkdir(parents=True, exist_ok=True)
        self.state_p = self.mark / "state.json"
        self.state = json.loads(self.state_p.read_text(encoding="utf-8")) if self.state_p.exists() else {"calls": []}

    # ---------- infra ----------
    def save(self):
        self.state_p.write_text(json.dumps(self.state, ensure_ascii=False, indent=2), encoding="utf-8")

    def log(self, msg):
        line = f"[{datetime.now():%H:%M:%S}] {msg}"
        print(line, flush=True)
        with open(self.logs / "runner.log", "a", encoding="utf-8") as f:
            f.write(line + "\n")

    def done(self, name):
        return (self.mark / f"{name}.done").exists()

    def finish(self, name):
        (self.mark / f"{name}.done").write_text(datetime.now().isoformat(), encoding="utf-8")

    def required_reads(self, role, files_stage):
        """Files that must be in the model's context for this call (genre files of the stage; QC standards for checkers)."""
        need = list(self.state.get("dna_load", {}).get(files_stage, [])) if files_stage else []
        if role == "checker":
            need = ["workflow/qc/GENERAL_QC.md", "workflow/qc/STATUS_AND_GATES.md"] + need
            if files_stage == "script_qc":  # ADAPTER F (shared by steps 3 and 7) points to card 03 "Đối chiếu DNA"; card 07 item 5
                need.append("workflow/stages/03-design-check.md")
        return need

    def verify_reads(self, name, need, chain):
        """Runner-side proof that the files were loaded (Read returned every line, after the last compaction)."""
        if not need:
            return
        ok, lines, summary = readcheck.check([self.logs / f"{c}.jsonl" for c in chain], need)
        self.state.setdefault("read_coverage", {})[name] = {"ok": ok, "files": summary, "chain": list(chain)}
        self.save()
        for ln in lines:
            self.log(f"  {ln}")
        if not ok:
            raise Stop(f"{name}: file bắt buộc chưa được nạp trọn vào ngữ cảnh — " + "; ".join(l for l in lines if l.startswith("NOT")))

    def preload(self, name, role, need, resume, chain):
        """Load the required files into the session and prove it from the Read transcript BEFORE the task is given.
        Fresh session: one preload call that Reads every file in `PRELOAD_CHUNK`-line pieces. Then, while readcheck still finds
        missing or stale lines, resume the same session and ask for exactly those ranges (at most PRELOAD_REPAIRS rounds).
        Still short: Stop here, before any file of the story is written. Returns (session id, chain incl. the preload logs)."""
        chain, sid, k = list(chain), resume, 0
        if not sid:
            k = 1
            sid = self.run_call(f"{name}.load", role, preload_prompt(name, read_plan(need)))
            chain.append(f"{name}.load")
        for r in range(PRELOAD_REPAIRS + 1):
            g = readcheck.gaps([self.logs / f"{c}.jsonl" for c in chain], need)
            if not g:
                self.log(f"  preload {name}: all required files in context ({len(need)} files)")
                return sid, chain
            self.log(f"  preload {name}: missing {fmt_gaps(g)}")
            if r == PRELOAD_REPAIRS:
                break
            k += 1
            sub = f"{name}.load{k}"
            sid = self.run_call(sub, role, preload_prompt(name, gap_plan(g), repair=True), resume=sid)
            chain.append(sub)
        raise Stop(f"{name}: tiền nạp không đủ sau {PRELOAD_REPAIRS} lần yêu cầu đọc đúng đoạn thiếu — chưa giao nhiệm vụ, chưa ghi file nào: "
                   + fmt_gaps(g))

    def call(self, name, role, prompt, resume=None, need=None, chain=None):
        """One task call. When files are required they are preloaded and verified first (see preload); the task is then given
        to that same session, so the model starts with them in context. After the task, verify_reads still re-checks the whole
        chain (it catches a context compaction in the task call that would drop what was loaded)."""
        chain = list(chain or [])
        if need:
            resume, chain = self.preload(name, role, need, resume, chain)
            prompt = PRELOADED_NOTE + prompt
        sid = self.run_call(name, role, prompt, resume=resume)
        self.state.setdefault("chains", {})[name] = chain + [name]   # a later --resume of this session counts these logs too
        self.save()
        self.verify_reads(name, need or [], chain + [name])
        return sid

    def run_call(self, name, role, prompt, resume=None):
        allow, deny = TOOLS[role]
        pf = self.logs / f"{name}.prompt.txt"
        pf.write_text(prompt, encoding="utf-8")
        cmd = [*CLAUDE_CMD, "-p", "--model", self.a.model, "--effort", self.a.effort, "--permission-mode", "acceptEdits",
               "--allowedTools", *allow, "--disallowedTools", *deny, "--output-format", "stream-json", "--verbose"]
        if resume:
            cmd += ["--resume", resume]
        self.log(f"call {name} ({role}{' resume' if resume else ''})")
        with open(pf, encoding="utf-8") as fin, open(self.logs / f"{name}.jsonl", "w", encoding="utf-8") as fout, \
                open(self.logs / f"{name}.err", "w", encoding="utf-8") as ferr:
            rc = subprocess.run(cmd, stdin=fin, stdout=fout, stderr=ferr, cwd=ROOT).returncode
        sid, cost, dur, result, is_err = None, None, None, "", False
        for line in (self.logs / f"{name}.jsonl").read_text(encoding="utf-8", errors="replace").splitlines():
            try:
                ev = json.loads(line)
            except json.JSONDecodeError:
                continue
            sid = ev.get("session_id") or sid
            if ev.get("type") == "result":
                cost, dur, result, is_err = ev.get("total_cost_usd"), ev.get("duration_ms"), ev.get("result", ""), ev.get("is_error", False)
        self.state["calls"].append({"name": name, "role": role, "rc": rc, "session_id": sid, "cost_usd": cost,
                                    "duration_ms": dur, "is_error": is_err, "at": datetime.now().isoformat(timespec="seconds")})
        self.save()
        self.log(f"  rc={rc} cost=${cost} dur={round((dur or 0) / 60000, 1)}min")
        if rc != 0 or is_err:
            raise Stop(f"call {name} failed rc={rc}: {result[:300]}")
        if (self.run / "STOP-REQUEST.md").exists():
            raise Stop(f"{name}: model wrote STOP-REQUEST.md")
        return sid

    def header(self, stage, role, files_stage=None):
        h = [f"[RUNNER STAGE {stage}] Phiên tự động, không có người trả lời. Làm ĐÚNG bước này rồi dừng; không làm bước khác.",
             f"Thư mục workflow (thư mục làm việc): {ROOT}",
             f"Thư mục lượt chạy: {self.rel}/ — mọi file truyện đọc/ghi ở đây.",
             "Nếu thẻ bước bảo 'dừng, hỏi chủ dự án': ghi vấn đề vào "
             f"{self.rel}/STOP-REQUEST.md rồi kết thúc lượt.",
             "Đọc workflow/WORKFLOW.md trước (luật chung), rồi thẻ bước bên dưới."]
        g = self.state.get("genre")
        if g and files_stage:
            files = [f for f in self.state["dna_load"].get(files_stage, [])]
            h.append(f"Thể loại: {g}. File thể loại phải đọc TOÀN VĂN ở bước này (đọc tiếp bằng offset nếu bị cắt):")
            h += [f"- {f}" for f in files]
            if files_stage in ("design", "episode_plan", "design_check", "script_qc"):
                rc, out = tool("dna.py", "sections", g)
                if rc == 0:
                    use = {"design_check": "đối chiếu nguyên văn từng vế với thiết kế, thẻ 03 mục 'Đối chiếu DNA'",
                           "script_qc": "đối chiếu nguyên văn từng vế với cảnh đã viết, ADAPTER mục F và thẻ 03 mục 'Đối chiếu DNA'",
                           }.get(files_stage, "dùng trong `## DNA` của thiết kế và cột `DNA (mục)` của bảng tập")
                    h.append(f"Mã mục của DNA ({use}; nguyên văn từng mục nằm ở đúng các dòng này trong file DNA ở trên):\n```\n"
                             + out.strip() + "\n```")
        return "\n".join(h) + "\n\n"

    def bound_dna(self, args, name):
        """Verbatim DNA sections bound to these episodes (tools/dna.py bind). Unknown ids in the plan stop the run."""
        rc, out = tool("dna.py", "bind", str(self.run), *args)
        if rc == 7:
            raise Stop(f"{name}: {out.strip()}")
        if rc != 0:
            raise Stop(f"{name}: dna.py bind failed rc={rc}: {out[:300]}")
        return ("\n\n## Đoạn DNA gắn với các tập này (nguyên văn, runner trích bằng tools/dna.py bind)\n"
                "Đọc lại đoạn của từng tập ngay trước khi viết/sửa tập đó. Khi luật chung của thẻ bước và đoạn DNA nói khác nhau "
                "về cùng một việc, đoạn DNA thắng (WORKFLOW §1).\n\n" + out.strip() + "\n")

    def must_fix_eps(self, report):
        """Episodes in the `Tập/cảnh` cell of `phải sửa` rows of the findings table (for the fix stage's DNA excerpts)."""
        p = self.run / report
        eps, col = set(), None
        if p.exists():
            for line in p.read_text(encoding="utf-8").splitlines():
                cells = [c.strip() for c in line.strip().strip("|").split("|")]
                if line.startswith("| Mã |"):
                    col = next((i for i, c in enumerate(cells) if c.lower().startswith("tập")), None)
                    status = next((i for i, c in enumerate(cells) if c.lower().startswith("trạng thái")), None)
                elif col is not None and re.match(r"^[RO]\d+$", cells[0]) and status is not None and len(cells) > max(col, status) \
                        and cells[status].startswith("phải sửa"):
                    eps.update(int(n) for n in re.findall(r"\bEp\s?(\d{1,3})\b", cells[col]))
        return sorted(eps)

    def card(self, name):
        return (STAGES / name).read_text(encoding="utf-8")

    # ---------- stages ----------
    def s0_intake(self):
        if self.done("s0"):
            return
        src = Path(self.a.idea).read_text(encoding="utf-8")
        if not (self.run / "input.md").exists():
            (self.run / "input.md").write_text(src, encoding="utf-8")
        p = self.header("0 — Nạp", "intake") + self.card("00-intake.md") + (
            f"\n\nNhiệm vụ: làm bước 0 cho {self.rel}/input.md. Thời lượng đích do runner truyền: {self.a.minutes or 'không có — dùng IDEA, nếu IDEA không ghi thì 30–40 phút'}.\n"
            f"Bắt buộc: dòng đầu tiên của {self.rel}/00-intake.md có dạng `GENRE: <MÃ>` (mã trong genres/registry.json) "
            "và dòng thứ hai `TARGET: <a>-<b>` (phút). Chạy `python -B -I tools/dna.py resolve <MÃ>` và chép kết quả vào 00-intake.md. "
            "Nếu công cụ trả mã khác 0: ghi nguyên văn thông báo vào 00-intake.md và kết thúc; không làm gì thêm. Không viết run.json (runner viết).")
        self.call("s0-intake", "intake", p)
        text = (self.run / "00-intake.md").read_text(encoding="utf-8")
        m = re.search(r"^GENRE:\s*([A-Z_]+)", text, re.M)
        t = re.search(r"^TARGET:\s*([0-9]+(?:\s*-\s*[0-9]+)?)", text, re.M)
        if not m:
            raise Stop("00-intake.md has no GENRE line")
        gid = m.group(1)
        rc, out = tool("dna.py", "resolve", gid)
        self.log(f"dna.py resolve {gid} → rc={rc}")
        if rc != 0:
            (self.run / "STOPPED.md").write_text(f"# Dừng ở bước nạp\n\nGENRE: {gid}\n\n```\n{out}\n```\n", encoding="utf-8")
            raise Stop(f"DNA not loaded for {gid} (rc={rc}): {out.splitlines()[0]}")
        info = json.loads(out)
        load = {}
        for stage in info["load_at"]:
            _, files = tool("dna.py", "files", gid, stage)
            load[stage] = [str(Path(f).relative_to(ROOT)).replace("\\", "/") for f in files.splitlines() if f.strip()]
        self.state.update({"genre": gid, "dna_load": load})
        target = (t.group(1).replace(" ", "") if t else (self.a.minutes or "30-40"))
        rj = {"slug": self.slug, "genre": gid, "dna_version": info["dna_version"], "dna_files": info["files"],
              "target_minutes": target, "model": self.a.model, "effort": self.a.effort, "idea_source": str(self.a.idea),
              "started": datetime.now().isoformat(timespec="seconds")}
        (self.run / "run.json").write_text(json.dumps(rj, ensure_ascii=False, indent=2), encoding="utf-8")
        self.save()
        self.finish("s0")

    def s1_design(self):
        if self.done("s1"):
            return
        p = self.header("1 — Thiết kế truyện", "writer", "design") + self.card("01-design.md") + (
            f"\n\nNhiệm vụ: viết {self.rel}/01-story-design.md và {self.rel}/characters.md (tiếng Anh cho nội dung truyện; "
            "ghi chú phương pháp có thể tiếng Việt). Đọc input.md, 00-intake.md, run.json trước.")
        self.call("s1-design", "writer", p, need=self.required_reads("writer", "design"))
        self.finish("s1")

    def s2_plan(self):
        if self.done("s2"):
            return
        p = self.header("2 — Chia tập", "writer", "episode_plan") + self.card("02-episode-plan.md") + (
            f"\n\nNhiệm vụ: viết {self.rel}/02-episode-plan.md. Thời lượng đích: xem run.json (target_minutes). "
            "Bảng tập phải có đúng các cột ghi trong thẻ, mỗi tập một dòng, cột 'Phút dự kiến' là một con số.")
        self.call("s2-plan", "writer", p, need=self.required_reads("writer", "episode_plan"))
        self.finish("s2")

    def checker_round(self, fam, first_stage, card, first_name, recheck_name, fix_card, fix_files_stage, read_list):
        report = f"qc/{'design-check' if fam == 'design' else 'script-qc'}.md"
        rc_report = f"qc/{'design-recheck-1' if fam == 'design' else 'script-recheck-1'}.md"
        (self.run / "qc").mkdir(exist_ok=True)
        if not self.done(f"{fam}-check"):
            p = self.header(f"{'3 — Kiểm thiết kế' if fam == 'design' else '7 — QC kịch bản'} (người kiểm độc lập)", "checker",
                            first_stage) + self.card(card) + (
                f"\n\nNhiệm vụ: kiểm lượt chạy {self.rel}/. {read_list}\nViết báo cáo vào {self.rel}/{report}. "
                "Chuẩn kiểm: workflow/qc/GENERAL_QC.md và workflow/qc/STATUS_AND_GATES.md (đọc toàn văn) cùng các file thể loại ở trên.")
            if fam == "script":
                p += ("\n\nMục mang sang từ kiểm thiết kế (bước đọc 6 của thẻ; trả lời từng mã trong bảng phát hiện):\n"
                      + tool("gate.py", "carry", str(self.run))[1])
            sid = self.call(first_name, "checker", p, need=self.required_reads("checker", first_stage))
            self.state[f"{fam}_checker_sid"] = sid
            self.save()
            code, out = tool("gate.py", "seal", str(self.run), "design-check" if fam == "design" else "script-qc", str(self.run / report))
            self.log(out)
            self.finish(f"{fam}-check")
        code, out = tool("gate.py", "check", str(self.run), "--gate", fam)
        self.log(out)
        if code == 0:
            return True
        if not self.done(f"{fam}-fix"):
            p = self.header(f"{'4 — Sửa thiết kế' if fam == 'design' else '8 — Sửa kịch bản'}", "writer", fix_files_stage) + \
                self.card(fix_card) + (f"\n\nNhiệm vụ: sửa lượt chạy {self.rel}/ theo {self.rel}/{report}. "
                                       f"Kết quả cổng hiện tại:\n```\n{out}\n```\n"
                                       "Ghi FIX-LOG.md như thẻ bước yêu cầu. Không gửi gì cho người kiểm (runner làm). "
                                       "Kết thúc lượt bằng danh sách: mã → tập/cụm đã đổi → các tập/cụm chịu ảnh hưởng.")
            if fam == "script":
                eps = self.must_fix_eps(report)
                if eps:
                    p += self.bound_dna(["--eps", ",".join(map(str, eps))], f"{fam}-fix")
            self.call(f"{fam}-fix", "writer", p, need=self.required_reads("writer", fix_files_stage))
            if fam == "script":
                self.log(tool("gate.py", "runtime", str(self.run))[1])
            self.finish(f"{fam}-fix")
        if not self.done(f"{fam}-recheck"):
            fixlog = (self.run / "FIX-LOG.md").read_text(encoding="utf-8") if (self.run / "FIX-LOG.md").exists() else "(không có FIX-LOG.md)"
            p = (f"[RUNNER STAGE {'4b' if fam == 'design' else '8b'} — kiểm lại] Người viết đã sửa theo báo cáo của bạn. "
                 f"Đây là FIX-LOG.md của người viết (chỉ để biết đã sửa ở đâu, không phải bằng chứng):\n\n{fixlog}\n\n"
                 f"Làm đúng mục 'Khi được gửi lại để kiểm lại' trong thẻ bước của bạn: đọc lại TỪ FILE các phần đã sửa và các phần chịu ảnh hưởng "
                 f"trong {self.rel}/, viết file mới {self.rel}/{rc_report}. Bảng phát hiện liệt kê MỌI mã cũ của bạn (giữ mã) với trạng thái mới, "
                 "cộng mọi phát hiện mới do tác dụng phụ; mục `## Kiểm làm mềm` so bản trước sửa "
                 f"({self.rel}/{'backup-pre-design-fix/' if fam == 'design' else 'draft-1/episodes/'}) với bản sau ở đúng các chỗ đã sửa; "
                 "khối Gate mới (STANDARD-FILES chép lại dòng đầu các file chuẩn như báo cáo đầu).")
            self.call(recheck_name, "checker", p, resume=self.state.get(f"{fam}_checker_sid"),
                      need=self.required_reads("checker", first_stage),
                      chain=self.state.get("chains", {}).get(first_name, [first_name]))
            code, out = tool("gate.py", "seal", str(self.run), "design-recheck" if fam == "design" else "script-recheck", str(self.run / rc_report))
            self.log(out)
            self.finish(f"{fam}-recheck")
        code, out = tool("gate.py", "check", str(self.run), "--gate", fam)
        self.log(out)
        return code == 0

    def total_eps(self):
        plan = (self.run / "02-episode-plan.md").read_text(encoding="utf-8")
        eps = [int(m.group(1)) for m in re.finditer(r"^\|\s*(\d+)\s*\|", plan, re.M)]
        if not eps:
            raise Stop("cannot read episode count from 02-episode-plan.md")
        return max(eps)

    def s5_write(self):
        total = self.total_eps()
        self.state["total_eps"] = total
        self.save()
        for first in range(1, total + 1, 5):
            last = min(first + 4, total)
            name = f"write-ep{first:02d}-{last:02d}"
            if self.done(name):
                continue
            extra = (f"\nĐây là lô cuối: viết thêm {self.rel}/script-header.md (dòng đầu `# <TITLE>`, rồi thể loại, logline tiếng Anh, "
                     "danh sách nhân vật chính một dòng mỗi người).") if last == total else ""
            p = self.header(f"5 — Viết tập {first}–{last}/{total}", "writer", "write") + self.card("05-write.md") + (
                f"\n\nNhiệm vụ: viết {self.rel}/episodes/ep{first:02d}.md … ep{last:02d}.md (tổng {total} tập). "
                f"Đọc từ file mọi tập đã có trong {self.rel}/episodes/ và {self.rel}/runtime.md (nếu có). "
                "Runner sẽ chạy công cụ đo thời lượng sau lô này; bạn không chạy được Bash, hãy tự giữ ngân sách theo 02-episode-plan.md và runtime.md. "
                "Mục `kiểm ở bước sau` của kiểm thiết kế (QC kịch bản sẽ chấm từng mã):\n"
                + tool("gate.py", "carry", str(self.run))[1] + extra)
            p += self.bound_dna([str(first), str(last)], name)
            self.call(name, "writer", p, need=self.required_reads("writer", "write"))
            missing = [n for n in range(first, last + 1) if not (self.run / "episodes" / f"ep{n:02d}.md").exists()]
            if missing:
                raise Stop(f"{name}: missing episodes {missing}")
            self.log(tool("gate.py", "runtime", str(self.run))[1])
            self.finish(name)
        tool("gate.py", "freeze", str(self.run))

    def s9_report(self):
        if self.done("s9"):
            return
        code, gate_out = tool("gate.py", "check", str(self.run), "--gate", "script")
        _, asm = tool("gate.py", "assemble", str(self.run))
        self.log(asm)
        cost = sum(c.get("cost_usd") or 0 for c in self.state["calls"])
        p = self.header("9 — Xuất và báo cáo", "writer") + self.card("09-export.md") + (
            f"\n\nRunner đã chạy cổng và ghép file:\n```\n{gate_out}\n{asm}\n```\n"
            f"Mục `kiểm ở bước sau` (tools/gate.py carry):\n{tool('gate.py', 'carry', str(self.run))[1]}\n"
            f"Đường dẫn tuyệt đối của lượt chạy: {self.run}\nSố lần gọi AI: {len(self.state['calls'])}, chi phí cộng dồn ≈ ${cost:.2f}.\n"
            f"Nhiệm vụ: viết {self.rel}/REPORT.md theo thẻ bước. Đọc qc/*.md, FIX-LOG.md, runtime.md, run.json. Không sửa file truyện.")
        self.call("s9-report", "writer", p)
        self.finish("s9")

    def go(self):
        try:
            self.s0_intake()
            self.s1_design()
            self.s2_plan()
            ok = self.checker_round("design", "design_check", "03-design-check.md", "s3-design-check", "s4b-design-recheck",
                                    "04-design-fix.md", "fix",
                                    "Đọc input.md, 00-intake.md, 01-story-design.md, 02-episode-plan.md, characters.md theo đúng thứ tự trong thẻ.")
            if not ok:
                raise Stop("design gate CLOSED after one fix round — owner decision needed")
            if self.a.until == "design":
                self.log("stopped after design gate (--until design)")
                return
            self.s5_write()
            ok = self.checker_round("script", "script_qc", "07-script-qc.md", "s7-script-qc", "s8b-script-recheck",
                                    "08-script-fix.md", "fix",
                                    f"Kịch bản chấm: {self.rel}/draft-1/episodes/ (từng file). Đọc theo đúng thứ tự trong thẻ.")
            if not ok:
                self.log("script gate CLOSED after one fix round — exporting anyway as NOT APPROVED")
            self.s9_report()
            self.log("RUN COMPLETE")
        except Stop as e:
            self.log(f"STOP: {e}")
            (self.run / "RUNNER-STOP.md").write_text(f"# Runner dừng\n\n{e}\n\n{datetime.now().isoformat()}\n", encoding="utf-8")
            sys.exit(3)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--idea", required=True)
    ap.add_argument("--minutes", default="")
    ap.add_argument("--until", default="all", choices=["design", "all"])
    ap.add_argument("--model", default="claude-opus-5-5")
    ap.add_argument("--effort", default="high")
    Runner(ap.parse_args()).go()


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
