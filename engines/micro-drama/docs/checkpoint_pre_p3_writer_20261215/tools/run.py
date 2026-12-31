"""Headless runner for the shared workflow: every stage is a fresh Claude Code call (independent context).

  python -B -I tools/run.py <slug> --idea <idea-file> [--minutes 30-40] [--until design|script|all]
                            [--model claude-opus-5-5] [--effort high]

Resumable: a stage whose marker exists in runs/<slug>/.runner/ is skipped.
The runner (not the model) resolves the DNA, seals checker reports right after the checker's turn,
measures runtime after each batch, freezes draft-1 and assembles. Logs go to LOG_ROOT (outside the workflow
folder so checkers cannot read writer transcripts).
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import readcheck  # noqa: E402
import perfmap  # noqa: E402
LOG_ROOT = Path(r"D:\MICRO_DRAMA_DNA_TEST_LOGS")
STAGES = ROOT / "workflow" / "stages"
PY = [sys.executable, "-B", "-I"]
CLAUDE = shutil.which("claude") or r"C:\Users\Grrr\.local\bin\claude.exe"
CLAUDE_CMD = [CLAUDE]   # command prefix for a headless call (tests replace it with a fake)
PRELOAD_CHUNK = 250     # lines per Read call in the preload prompt (a longer Read can be cut by the tool's token cap)
PRELOAD_REPAIRS = 3     # extra "read exactly these ranges" rounds before the stage is stopped (before any work is done)
PERFMAP_SPEC = "workflow/PERFORMANCE_MAP.md"
EXIT_PENDING = 2        # gate.py check: closed only because changed inputs wait for the checker's review
TOOLS = {
    "writer": (["Read", "Write", "Edit", "Glob", "Grep"], ["Agent", "Skill", "WebSearch", "WebFetch", "Bash", "PowerShell", "NotebookEdit"]),
    "intake": (["Read", "Write", "Edit", "Glob", "Grep", "Bash(python -B -I tools/dna.py:*)"],
               ["Agent", "Skill", "WebSearch", "WebFetch", "PowerShell", "NotebookEdit"]),
    "checker": (["Read", "Write", "Glob", "Grep", "Bash(python -B -I tools/gate.py lint-report:*)"],
                ["Agent", "Skill", "WebSearch", "WebFetch", "PowerShell", "Edit", "NotebookEdit"]),
}


def posix_rule(p: Path):
    """D:\\x\\y -> //d/x/y (Claude Code permission-rule form of an absolute Windows path)."""
    s = p.resolve().as_posix()
    return f"//{s[0].lower()}{s[2:]}" if len(s) > 1 and s[1] == ":" else f"/{s}"


# r023 auth fix (23/11): what only the runner, gate.py or the owner may write. Under --permission-mode acceptEdits an
# allowed Write/Edit reaches any path (probe 23/11: .gate/, run.json, .runner/, tools/ and the log folder were all written),
# so an agent could forge decisions.json + a transcript, seals, stage markers, read logs, or gate.py itself. Edit(...) deny
# rules cover Write too (same probe: all blocked, story files still written). ~/.claude is already refused by Claude Code;
# the rule keeps it so.
def protected():
    return ["Edit(runs/**/.gate/**)", "Edit(runs/**/.runner/**)", "Edit(runs/*/run.json)", "Edit(tools/**)",
            "Edit(runs/*/backup-pre-design-fix/**)", "Edit(~/.claude/**)", f"Edit({posix_rule(LOG_ROOT)}/**)"]


def out_of_scope():
    """Audit 07/12/2026 (P9): what no stage of a film needs to read. r038: the step-1 writer read another film's design in
    tests/fixtures/ and writers read tools/*.py to guess the runtime and Map rules (now in runtime.md and the spec).
    Read rules also cover Grep/Glob; the tools stay runnable where a role may run them (Bash(python -B -I tools/…))."""
    return ["Read(tools/**)", "Read(tests/**)", "Read(docs/**)", "Read(incoming_dna/**)", "Read(_run/**)"]


# Audit 07/12/2026 (P7): a child session loads only what a stage uses. r038 children carried 50 tools (MCP connectors of
# the desktop account), 45 skills and the owner's auto-memory index in every request (~36–43k tokens before the task).
SLIM = ["--strict-mcp-config", "--disable-slash-commands"]


def child_env():
    """The owner's auto-memory is about the owner's sessions, not the film; a checker must not see it (independence)."""
    return {**os.environ, "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1"}


class Stop(Exception):
    pass


class QuotaStop(Stop):
    """Stopped by the seven-day window: the rerun of the same command replays the calls of the unfinished stage that had
    already finished (Runner.run_call), like a five-hour wait does."""


class QuotaWait(Exception):
    """The next call does not fit in the five-hour window (or a call was refused by it): wait until it resets, then run
    on from the stage markers, exactly as a manual rerun would."""
    def __init__(self, until, msg):
        super().__init__(msg)
        self.until = until


# Audit 07/12/2026 (P2). Max quota follows API-equivalent $ (rate_limit_event.unifiedWindows, logged with every call).
# Utilization per $ until this run has measured its own: r038, five-hour window ~1.4 points per $ (s7 and script-fix:
# ~10 points at ~$7.8); seven-day window ~0.13 points per $ (the higher of the two accounts seen).
QUOTA_RATE_PRIOR = {"five_hour": 0.014, "seven_day": 0.0013}
QUOTA_RATE_MIN_COST = 3.0   # $ of this run's own calls inside one window before its measured rate replaces the prior
                            # (utilization comes in steps of 0.01: ~$3 at 1.4 points/$ resolves the rate to ~25%)
FIVE_HOURS = 5 * 3600
SLEEP = time.sleep          # tests replace it
# Largest cost of one call of each kind in r037/r038 (state.json); used until this run has made a call of that kind.
COST_PRIOR = [(r"\.load\d*$", 2.0), (r"-(map|mech)fix$", 1.0), (r"-lint$|-maps$", 1.0), (r"^s0", 1.8), (r"^s1", 6.5),
              (r"^s2", 3.7), (r"^s3|^s7", 8.5), (r"recheck", 10.2), (r"scoped", 8.0), (r"fix", 9.0), (r"^write", 4.7),
              (r"^s9", 1.2)]
LIMIT_TEXT = re.compile(r"hit your [\w -]*limit|usage limit", re.I)


def call_kind(name):
    """Calls of the same kind cost alike: write-ep06-10 ~ write-ep11-15, s8c-script-scoped-2 ~ -3."""
    return re.sub(r"\d+", "#", name)


def fixlog_part(run: Path, fam: str):
    """The FIX-LOG.md sections of this fix family ('## Thiết kế…' / '## Kịch bản…', cards 04 and 08) for the recheck prompt.
    The other family's sections were judged by another checker; sending them only grew the checker's context (P4 T3).
    A log without those headings is sent whole."""
    p = run / "FIX-LOG.md"
    if not p.exists():
        return "(không có FIX-LOG.md)"
    text = p.read_text(encoding="utf-8")
    head = "## Thiết kế" if fam == "design" else "## Kịch bản"
    parts = re.split(r"(?m)^(?=## )", text)
    keep = [s for s in parts if s.startswith(head)]
    return "".join(keep).strip() if keep else text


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
PRELOADED_STORY = ("[RUNNER] workflow/WORKFLOW.md, hồ sơ truyện mà thẻ bước bắt đọc (input.md, 00-intake.md, 01-story-design.md, "
                   "characters.md, mechanics.md nếu có, 02-episode-plan.md, runtime.md nếu có; ở bước sửa: cả báo cáo kiểm) và TOÀN BỘ "
                   "các tập đã viết cũng đã được nạp toàn văn, bản hiện hành, và xác minh như trên. Đọc từ ngữ cảnh; Read lại một file "
                   "chỉ khi cần Edit nó (công cụ Edit đòi đã đọc) hoặc tra đúng chữ. Có thể ghi một tập và Performance Map của nó trong "
                   "cùng một lượt công cụ.\n\n")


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
        self.state["since_mark"], self.state["replay"] = {}, False   # a finished stage is never replayed
        self.save()

    def stage_files(self, files_stage):
        """Genre files of a stage for every DNA role of the run (tools/dna.py stage-files: full texts by role, verbatim
        excerpts cut into .runner/dna/). Computed at call time, because excerpts follow the film's DNA-USE profile and plan.
        A run without run.json yet (or an old state) falls back to what step 0 stored."""
        if not files_stage or not self.state.get("genre"):
            return []
        rc, out = tool("dna.py", "stage-files", str(self.run), files_stage)
        if rc != 0:
            raise Stop(f"dna.py stage-files {files_stage} rc={rc}: {out[:400]}")
        return [str(Path(f).relative_to(ROOT)).replace("\\", "/") for f in out.splitlines() if f.strip()]

    def fix_files(self, fam):
        """Genre files of a fix call. Step 4 rewrites the design, so it loads what step 1 loaded whenever the pack's 'fix'
        load is lighter (packs whose writer gets the DNA by bind). One-DNA BCQB: both loads are equal → 'fix', as before."""
        if fam == "design" and self.stage_files("fix") != self.stage_files("design"):
            return "design"
        return "fix"

    def roles(self):
        rc, out = tool("dna.py", "roles", str(self.run))
        return [tuple(l.split("\t")) for l in out.splitlines() if "\t" in l] if rc == 0 else []

    def multi(self):
        return len(self.roles()) > 1

    def new_pipeline(self):
        """Runs started under the multi-DNA / mechanics release (run.json "mechanics": 1). Old runs: prompts as before."""
        rj = self.run / "run.json"
        return rj.exists() and bool(json.loads(rj.read_text(encoding="utf-8")).get("mechanics"))

    def required_reads(self, role, files_stage):
        """Files that must be in the model's context for this call (genre files of the stage; QC standards for checkers)."""
        need = self.stage_files(files_stage) if files_stage else []
        if role == "checker":
            need = ["workflow/qc/GENERAL_QC.md", "workflow/qc/STATUS_AND_GATES.md"] + need
            if files_stage == "script_qc":  # ADAPTER F (shared by steps 3 and 7) points to card 03 "Đối chiếu DNA"; card 07 item 5
                need.append("workflow/stages/03-design-check.md")
        run = getattr(self, "run", None)
        if run is not None and perfmap.requirement(run)[0] and (
                files_stage in ("write", "script_qc") or (files_stage == "fix" and any((run / "episodes").glob("ep*.md")))):
            need.append(PERFMAP_SPEC)       # Performance Map: writer of steps 5/8 and checker of step 7
        return need

    def perf(self):
        """Does this run carry a Performance Map (workflow/PERFORMANCE_MAP.md)? Old runs: no, and nothing changes for them."""
        return perfmap.requirement(self.run)[0]

    def map_reads(self, name, sid, report):
        """r037 (E5): the step-7 checker judged two episodes' maps from the report hints only. The maps are read after the
        episodes (card 07), so they are not preloaded; after the call, any map the checker never opened is asked for once."""
        maps = sorted((self.run / "draft-1" / "performance").glob("ep*.md"))
        chain = self.state["chains"][name]
        _, _, summary = readcheck.check([self.logs / f"{c}.jsonl" for c in chain], [str(m) for m in maps])
        unread = [m for m in maps if summary[str(m)]["read"] == 0]
        if not unread:
            return sid
        self.log(f"  {name}: Performance Map chưa đọc: {', '.join(m.name for m in unread)}")
        p = (f"[RUNNER] Bạn chưa mở các Performance Map sau (thẻ 07 bước đọc 4b): "
             + ", ".join(f"{self.rel}/draft-1/performance/{m.name}" for m in unread)
             + f". Đọc chúng, đối chiếu với tập tương ứng như với các Map khác, rồi cập nhật {self.rel}/{report} nếu có phát hiện mới. "
               "Không đọc lại gì khác.")
        sid = self.run_call(f"{name}-maps", "checker", p, resume=sid)
        self.state["chains"][name] = chain + [f"{name}-maps"]
        self.save()
        _, _, summary = readcheck.check([self.logs / f"{c}.jsonl" for c in self.state["chains"][name]], [str(m) for m in unread])
        still = [m.name for m in unread if summary[str(m)]["read"] == 0]
        if still:
            raise Stop(f"{name}: người kiểm vẫn chưa đọc Performance Map {', '.join(still)}")
        return sid

    def perfmap_repair(self, name, eps=None):
        """Structural map errors are certain (tools/perfmap.py lint): one writer call to fix exactly those, then stop if any remain."""
        if not self.perf():
            return
        args = ["lint", str(self.run)] + (["--eps", f"{min(eps)}-{max(eps)}"] if eps else [])
        code, out = tool("perfmap.py", *args)
        self.log(out.splitlines()[-1] if out else "perfmap lint: no output")
        if code == 0:
            return
        p = self.header("5 — Sửa lỗi cấu trúc của Performance Map", "writer") + (
            f"Nhiệm vụ: sửa ĐÚNG các lỗi cấu trúc dưới đây trong {self.rel}/performance/ theo {PERFMAP_SPEC} "
            "(đọc file đó trước). Không sửa tập, không đổi ý nghĩa đã ghi trừ khi lỗi đòi; Basis phải trỏ được tới điều đã có "
            f"(hồ sơ, thiết kế, tập này hoặc tập trước).\n```\n{out}\n```")
        self.call(f"{name}-mapfix", "writer", p, need=[PERFMAP_SPEC])
        code, out = tool("perfmap.py", *args)
        self.log(out.splitlines()[-1] if out else "")
        if code != 0:
            raise Stop(f"{name}: Performance Map còn lỗi cấu trúc sau một lượt sửa:\n{out[:1500]}")

    def mechanics_repair(self, name):
        """Structural errors of the special-mechanism profile are certain (tools/mechanics.py lint): one writer call to fix
        exactly those, then stop if any remain. Old runs (no "mechanics": 1) are never checked."""
        code, out = self.profile_lint()
        if code == 0:
            return
        p = self.header("2 — Sửa lỗi cấu trúc của hồ sơ cơ chế / hồ sơ DNA", "writer") + (
            f"Nhiệm vụ: sửa ĐÚNG các lỗi cấu trúc dưới đây trong {self.rel}/mechanics.md, {self.rel}/02-episode-plan.md "
            f"(cột `Cơ chế`, cột `DNA (mục)`) hoặc dòng `Special mechanism:` / `DNA-USE:` của {self.rel}/01-story-design.md, "
            "theo workflow/stages/01-design.md mục 2b và phần thể loại, và workflow/stages/02-episode-plan.md (đọc hai thẻ trước). "
            "Không đổi điều xảy ra trong truyện, trừ khi lỗi đòi "
            "(ví dụ một năng lực ẩn lộ ra mà chưa có gợi ý gieo trước: thêm gợi ý ở một tập trước đó, ghi vào bảng).\n```\n" + out + "\n```")
        self.call(f"{name}-mechfix", "writer", p)
        code, out = self.profile_lint()
        if code != 0:
            raise Stop(f"{name}: hồ sơ cơ chế / hồ sơ DNA còn lỗi cấu trúc sau một lượt sửa:\n{out[:1500]}")

    def profile_lint(self):
        """Both certain checks of the film's profiles, one repair call for both: mechanics.md (tools/mechanics.py lint)
        and DNA-USE → episode plan coverage (tools/dna.py lint-use). Old runs (no "mechanics": 1) pass both."""
        c1, o1 = tool("mechanics.py", "lint", str(self.run))
        c2, o2 = tool("dna.py", "lint-use", str(self.run))
        for o in (o1, o2):
            self.log(o.splitlines()[-1] if o else "lint: no output")
        return (0 if c1 == 0 and c2 == 0 else 1), "\n".join(o for c, o in ((c1, o1), (c2, o2)) if c != 0)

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

    def preload(self, name, role, need, resume, chain, base=None):
        """Load the required files into the session and prove it from the Read transcript BEFORE the task is given.
        Fresh session: one preload call that Reads every file in `PRELOAD_CHUNK`-line pieces. Then, while readcheck still finds
        missing or stale lines, resume the same session and ask for exactly those ranges (at most PRELOAD_REPAIRS rounds).
        Still short: Stop here, before any file of the story is written. Returns (session id, chain incl. the preload logs).
        `base` = (session id, chain) of a session that already holds part of `need`: the call forks it (P6, audit
        07/12/2026: the forked history is read from the prompt cache instead of being written again) and reads only what
        the base lacks or holds in another version."""
        chain, sid, k = list(chain), resume, 0
        if not sid and base:
            k = 1
            chain = list(base[1])
            g = readcheck.gaps([self.logs / f"{c}.jsonl" for c in chain], need)
            sid = self.run_call(f"{name}.load", role, preload_prompt(name, gap_plan(g)) if g else
                                f"[RUNNER PRELOAD {name}] Các file cần cho bước này đã ở trong ngữ cảnh. Trả lời đúng một dòng: LOADED.",
                                resume=base[0], fork=True)
            chain.append(f"{name}.load")
        elif not sid:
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

    def call(self, name, role, prompt, resume=None, need=None, chain=None, story=None, base=None):
        """One task call. When files are required they are preloaded and verified first (see preload); the task is then given
        to that same session, so the model starts with them in context. After the task, verify_reads still re-checks the whole
        chain (it catches a context compaction in the task call that would drop what was loaded).
        `story` (P5, audit 07/12/2026): the story files the writer's card makes it read every batch, preloaded and verified
        with `need` before the task; after the task they are not re-checked, since the writer itself edits them (Deviations,
        a fact fixed in an earlier episode)."""
        chain = list(chain or [])
        if need or story:
            resume, chain = self.preload(name, role, list(need or []) + list(story or []), resume, chain, base)
            prompt = (PRELOADED_NOTE + (PRELOADED_STORY if story else "")) + prompt
        sid = self.run_call(name, role, prompt, resume=resume)
        self.state.setdefault("chains", {})[name] = chain + [name]   # a later --resume of this session counts these logs too
        self.save()
        self.verify_reads(name, need or [], chain + [name])
        return sid

    # ---------- quota (audit 07/12/2026, P2) ----------
    def quota_rate(self, window):
        """Utilization per $ of `window`, measured on this run's own consecutive calls inside one window (the rise also
        counts other Claude sessions on the same account in between, which is what the next call will meet too).
        The prior of QUOTA_RATE_PRIOR until QUOTA_RATE_MIN_COST $ have been measured."""
        du = dc = 0.0
        prev = None
        for c in self.state["calls"]:
            q = (c.get("quota") or {}).get(window)
            if q and prev and q[1] == prev[1] and q[0] >= prev[0] and (c.get("cost_usd") or 0) > 0:
                du, dc = du + q[0] - prev[0], dc + c["cost_usd"]
            prev = q or prev
        return du / dc if dc >= QUOTA_RATE_MIN_COST else QUOTA_RATE_PRIOR.get(window, 0.014)

    def est_cost(self, name):
        """The largest cost of a call of the same kind in this run, else the r037/r038 maximum for that kind."""
        seen = [c.get("cost_usd") or 0 for c in self.state["calls"] if call_kind(c["name"]) == call_kind(name)]
        if seen:
            return max(seen)
        return next((v for pat, v in COST_PRIOR if re.search(pat, name)), 5.0)

    def quota_check(self, name):
        """Before a call: does it fit in what is left of each window, at this run's own rate? The five-hour window waits
        for its reset (≤ 5 h) and the run goes on by itself; the seven-day window stops for the owner (its reset can be days
        away, and the owner may switch accounts). No data yet (first call, or a window that has reset): go."""
        wins = (self.state.get("quota") or {}).get("windows") or {}
        now = time.time()
        for w, (u, reset) in sorted(wins.items()):
            if reset and reset <= now:
                continue
            need = self.est_cost(name) * self.quota_rate(w)
            if u + need < 1.0:
                continue
            msg = (f"{name}: hạn mức {w} đang {u:.0%}; lượt này ước ${self.est_cost(name):.1f} ≈ {need:.0%} → không đủ chỗ"
                   + (f" (đặt lại lúc {datetime.fromtimestamp(reset):%d/%m %H:%M})" if reset else ""))
            if reset and reset - now <= FIVE_HOURS + 600:
                raise QuotaWait(reset, msg)
            raise QuotaStop(msg + " — chờ hạn mức hoặc đổi tài khoản CLI, rồi chạy lại đúng lệnh này")

    def abort_logs(self, name):
        """A call cut by a limit did no usable work: its logs go to aborted_<time>/ (cost kept in state.json)."""
        d = self.logs / f"aborted_{datetime.now():%Y%m%d_%H%M%S}"
        d.mkdir(exist_ok=True)
        for ext in (".jsonl", ".err", ".prompt.txt"):
            if (self.logs / f"{name}{ext}").exists():
                shutil.move(str(self.logs / f"{name}{ext}"), str(d / f"{name}{ext}"))
        return d

    def run_call(self, name, role, prompt, resume=None, fork=False):
        # Owner 07/12/2026 (P2): after a quota wait or stop the unfinished stage runs again from its start; the calls of it
        # that had already finished are not sent again (no repeated work, their logs are not overwritten): the same name
        # gets the same session back, so the stage's code walks the same path to the call that was cut.
        done = self.state.get("since_mark", {}).get(name)
        if self.state.get("replay") and done:
            self.log(f"call {name}: đã xong trước lần chờ/dừng hạn mức — dùng lại phiên {done}, không gọi lại")
            return done
        self.quota_check(name)
        allow, deny = TOOLS[role]
        pf = self.logs / f"{name}.prompt.txt"
        pf.write_text(prompt, encoding="utf-8")
        cmd = [*CLAUDE_CMD, "-p", "--model", self.a.model, "--effort", self.a.effort, "--permission-mode", "acceptEdits",
               *SLIM, "--tools", ",".join(t for t in allow if "(" not in t) + (",Bash" if any(t.startswith("Bash(") for t in allow) else ""),
               "--allowedTools", *allow, "--disallowedTools", *deny, *protected(), *self.other_runs(), *out_of_scope(),
               "--output-format", "stream-json", "--verbose"]
        if resume:
            cmd += ["--resume", resume] + (["--fork-session"] if fork else [])
        self.log(f"call {name} ({role}{' fork' if fork else ' resume' if resume else ''})")
        with open(pf, encoding="utf-8") as fin, open(self.logs / f"{name}.jsonl", "w", encoding="utf-8") as fout, \
                open(self.logs / f"{name}.err", "w", encoding="utf-8") as ferr:
            rc = subprocess.run(cmd, stdin=fin, stdout=fout, stderr=ferr, cwd=ROOT, env=child_env()).returncode
        sid, cost, dur, result, is_err, usage, peak, rl = None, None, None, "", False, {}, 0, None
        for line in (self.logs / f"{name}.jsonl").read_text(encoding="utf-8", errors="replace").splitlines():
            try:
                ev = json.loads(line)
            except json.JSONDecodeError:
                continue
            sid = ev.get("session_id") or sid
            if ev.get("type") == "assistant":     # context of one model turn = fresh + cache-read + cache-write input tokens
                u = (ev.get("message") or {}).get("usage") or {}
                peak = max(peak, sum(int(u.get(k) or 0) for k in ("input_tokens", "cache_read_input_tokens",
                                                                  "cache_creation_input_tokens")))
            if ev.get("type") == "rate_limit_event":
                rl = ev.get("rate_limit_info") or rl
            if ev.get("type") == "result":
                cost, dur, result, is_err = ev.get("total_cost_usd"), ev.get("duration_ms"), ev.get("result", ""), ev.get("is_error", False)
                usage = {k: v for k, v in (ev.get("usage") or {}).items() if isinstance(v, (int, float))}
        # total_cost_usd is cumulative over a --resume'd session: this call's cost is the rise since its last call.
        # A forked session starts with its parent's total (probe 07/12/2026: fork of a $0.27 session reported $0.28).
        session_total = cost
        prev = max((c.get("cost_session_usd", c.get("cost_usd")) or 0 for c in self.state["calls"]
                    if c.get("session_id") in ({sid} | ({resume} if fork else set())) and c.get("session_id")), default=0)
        if cost is not None and cost >= prev:
            cost = round(cost - prev, 6)
        quota = {}
        if rl:
            quota = {w: [v.get("utilization"), v.get("resetsAt")] for w, v in (rl.get("unifiedWindows") or {}).items()
                     if v.get("utilization") is not None}
            if not quota and rl.get("rateLimitType") and rl.get("utilization") is not None:
                quota = {rl["rateLimitType"]: [rl["utilization"], rl.get("resetsAt")]}
            if quota:
                self.state["quota"] = {"windows": quota, "at": time.time()}
        self.state["calls"].append({"name": name, "role": role, "rc": rc, "session_id": sid, "cost_usd": cost,
                                    "cost_session_usd": session_total, "duration_ms": dur, "is_error": is_err, "at": datetime.now().isoformat(timespec="seconds"),
                                    "usage": usage, "peak_context": peak, "quota": quota, **({"fork_of": resume} if fork else {})})
        self.save()
        self.log(f"  rc={rc} cost=${cost} dur={round((dur or 0) / 60000, 1)}min peak_context={peak}"
                 + "".join(f" {w}={u:.0%}" for w, (u, _) in sorted(quota.items())))
        refused = (rl or {}).get("status") == "rejected" or LIMIT_TEXT.search(result or "")
        if (rc != 0 or is_err) and refused:
            d = self.abort_logs(name)
            w, reset = (rl or {}).get("rateLimitType"), (rl or {}).get("resetsAt")
            msg = f"call {name} bị hạn mức {w or '?'} cắt: {(result or '')[:200]} (log → {d.name}/)"
            if reset and reset - time.time() <= FIVE_HOURS + 600:
                raise QuotaWait(reset, msg)
            raise QuotaStop(msg)
        if rc != 0 or is_err:
            raise Stop(f"call {name} failed rc={rc}: {result[:300]}")
        self.state.setdefault("since_mark", {})[name] = sid
        self.save()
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
            files = self.stage_files(files_stage)
            roles = self.roles()
            use = {"design_check": "đối chiếu nguyên văn từng vế với thiết kế, thẻ 03 mục 'Đối chiếu DNA'",
                   "script_qc": "đối chiếu nguyên văn từng vế với cảnh đã viết, ADAPTER mục F và thẻ 03 mục 'Đối chiếu DNA'",
                   }.get(files_stage, "dùng trong `## DNA` của thiết kế và cột `DNA (mục)` của bảng tập")
            if len(roles) <= 1:      # one DNA: exactly the header of the one-DNA pipeline
                h.append(f"Thể loại: {g}. File thể loại phải đọc TOÀN VĂN ở bước này (đọc tiếp bằng offset nếu bị cắt):")
                h += [f"- {f}" for f in files]
                if files_stage in ("design", "episode_plan", "design_check", "script_qc"):
                    rc, out = tool("dna.py", "sections", g)
                    if rc == 0:
                        h.append(f"Mã mục của DNA ({use}; nguyên văn từng mục nằm ở đúng các dòng này trong file DNA ở trên):\n```\n"
                                 + out.strip() + "\n```")
            else:
                h.append("DNA của lượt chạy theo vai trò (run.json `dna_roles`; WORKFLOW §1b). DNA chính: " + g + ". "
                         + "; ".join(f"{i}: {r}" for i, r in roles[1:]) + ". Mã mục của DNA khác DNA chính viết có tiền tố `MÃ:`.")
                h.append("File thể loại phải đọc TOÀN VĂN ở bước này (file trong .runner/dna/ là trích NGUYÊN VĂN theo vai trò "
                         "và hồ sơ DNA-USE của phim; đọc tiếp bằng offset nếu bị cắt):")
                h += [f"- {f}" for f in files]
                if files_stage in ("design", "episode_plan", "design_check", "script_qc"):
                    for i, r in roles:
                        if r == "shell":
                            continue
                        rc, out = tool("dna.py", "sections", i)
                        if rc == 0:
                            h.append(f"Mã mục của {i} ({r}; {use}). Mục không có trong file đã nạp: đọc đúng dòng của file DNA "
                                     f"`genres/{i}/` theo chỉ mục này khi cần:\n```\n" + out.strip() + "\n```")
        return "\n".join(h) + "\n\n"

    def other_runs(self):
        """r037 (audit 06/12/2026): the writer read another film's design as a model. Every other run folder is unreadable."""
        return [f"Read(runs/{d.name}/**)" for d in sorted((ROOT / "runs").glob("*/")) if d.name != self.run.name]

    def backup_design(self):
        """Card 04 step 1, done by the runner (E 06/12/2026): the pre-fix design, byte for byte, once. The recheck's
        softening check compares against it; a model-written copy could differ from what the checker judged."""
        dst = self.run / "backup-pre-design-fix"
        if dst.exists():
            return
        dst.mkdir()
        for f in ("01-story-design.md", "characters.md", "02-episode-plan.md", "mechanics.md"):
            if (self.run / f).exists():
                shutil.copyfile(self.run / f, dst / f)
        self.log(f"  sao lưu thiết kế trước khi sửa → {dst.name}/")

    def bound_dna(self, args, name, files_stage):
        """Verbatim DNA sections bound to these episodes (tools/dna.py bind). Unknown ids in the plan stop the run.
        A DNA whose whole text is already in this call's load gets line pointers instead of a second copy (E 06/12/2026)."""
        loaded = sorted({Path(f).parts[1] for f in self.stage_files(files_stage)
                         if f.startswith("genres/") and "_DNA_" in Path(f).name})
        rc, out = tool("dna.py", "bind", str(self.run), *args, *(["--loaded", ",".join(loaded)] if loaded else []))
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
            f"Bắt buộc: dòng đầu tiên của {self.rel}/00-intake.md có dạng `GENRE: <MÃ>` (mã DNA chính trong genres/registry.json), "
            "dòng thứ hai `TARGET: <a>-<b>` (phút), rồi một dòng `DNA-ROLE: <MÃ> <co-dominant|supporting|shell>` cho mỗi DNA khác "
            "mà thẻ bước xác định (không có thì không ghi). Danh mục nhận diện: `python -B -I tools/dna.py catalog`; phép thử bản sắc "
            "nguyên văn: `python -B -I tools/dna.py identity <MÃ> …` (chỉ đọc các DNA ứng viên, không đọc toàn văn DNA ở bước này). "
            "Chạy `python -B -I tools/dna.py resolve <MÃ>` cho từng DNA được nạp và chép kết quả vào 00-intake.md. "
            "Nếu công cụ trả mã khác 0: ghi nguyên văn thông báo vào 00-intake.md và kết thúc; không làm gì thêm. Không viết run.json (runner viết).")
        self.call("s0-intake", "intake", p)
        text = (self.run / "00-intake.md").read_text(encoding="utf-8")
        m = re.search(r"^GENRE:\s*([A-Z_]+)", text, re.M)
        t = re.search(r"^TARGET:\s*([0-9]+(?:\s*-\s*[0-9]+)?)", text, re.M)
        if not m:
            raise Stop("00-intake.md has no GENRE line")
        infos = {}
        for gid, role in self.roles():
            if role == "shell":
                continue
            rc, out = tool("dna.py", "resolve", gid)
            self.log(f"dna.py resolve {gid} ({role}) → rc={rc}")
            if rc != 0:
                (self.run / "STOPPED.md").write_text(f"# Dừng ở bước nạp\n\nGENRE: {m.group(1)}\nDNA {gid} ({role})\n\n```\n{out}\n```\n",
                                                     encoding="utf-8")
                raise Stop(f"DNA not loaded for {gid} ({role}, rc={rc}): {out.splitlines()[0]}")
            infos[gid] = json.loads(out)
        roles = self.roles()
        gid = roles[0][0]
        info = infos[gid]
        self.state.update({"genre": gid})
        target = (t.group(1).replace(" ", "") if t else (self.a.minutes or "30-40"))
        rj = {"slug": self.slug, "genre": gid, "dna_version": info["dna_version"], "dna_files": info["files"],
              "target_minutes": target, "model": self.a.model, "effort": self.a.effort, "idea_source": str(self.a.idea),
              "started": datetime.now().isoformat(timespec="seconds"),
              "performance_map": 1,         # workflow/PERFORMANCE_MAP.md: new runs carry a map (old runs have no key)
              "mechanics": 1}               # workflow/stages/01-design.md §2b: the design declares its special mechanism
        if len(roles) > 1:                  # WORKFLOW §1b: the other DNAs and their roles (absent in one-DNA runs)
            rj["dna_roles"] = [{"id": i, "role": r, "dna_version": infos[i]["dna_version"] if i in infos else None,
                                "files": infos[i]["files"] if i in infos else {}} for i, r in roles[1:]]
        (self.run / "run.json").write_text(json.dumps(rj, ensure_ascii=False, indent=2), encoding="utf-8")
        self.save()
        self.finish("s0")

    def s1_design(self):
        if self.done("s1"):
            return
        p = self.header("1 — Thiết kế truyện", "writer", "design") + self.card("01-design.md") + (
            f"\n\nNhiệm vụ: viết {self.rel}/01-story-design.md và {self.rel}/characters.md (tiếng Anh cho nội dung truyện; "
            "ghi chú phương pháp có thể tiếng Việt). Đọc input.md, 00-intake.md, run.json trước."
            + (f" Thiết kế có dòng `Special mechanism: yes — …` hoặc `no — …`; có cơ chế đặc biệt thì viết thêm {self.rel}/mechanics.md "
               "(thẻ mục 2b). `## DNA` có một dòng `DNA-USE:` cho mỗi DNA được nạp." if self.new_pipeline() else ""))
        self.call("s1-design", "writer", p, need=self.required_reads("writer", "design"))
        self.finish("s1")

    def s2_plan(self):
        if self.done("s2"):
            return
        p = self.header("2 — Chia tập", "writer", "episode_plan") + self.card("02-episode-plan.md") + (
            f"\n\nNhiệm vụ: viết {self.rel}/02-episode-plan.md. Thời lượng đích: xem run.json (target_minutes). "
            "Bảng tập phải có đúng các cột ghi trong thẻ, mỗi tập một dòng, cột 'Phút dự kiến' là một con số.")
        self.call("s2-plan", "writer", p, need=self.required_reads("writer", "episode_plan"))
        self.mechanics_repair("s2-plan")
        self.finish("s2")

    def first_view_call(self, name, stage, card, files_stage, task):
        """Step 7 (audit 07/12/2026, S4): the checker's first turn is only the first-time-viewer pass over the episodes
        (card 07 reading step 0), written before any text that names the IDEA, the design or carried items reaches the
        session; the rest of the task follows in the same session (cached context).
        08/12/2026: that first turn also gets no genre names and no DNA text (header without files_stage, only GENERAL_QC
        preloaded). A checker primed with the genre decoded a premise cue that a blind viewer could not (r038 Ep1 test); the
        DNA files and the genre header are loaded in the second turn."""
        base = self.header(stage, "checker")
        full = self.header(stage, "checker", files_stage)
        genre = full[len(base) - 2:].strip("\n")
        p1 = base + self.card(card) + (f"\n\nNhiệm vụ lượt này: CHỈ bước đọc 0 của thẻ 07 (lượt người xem lần đầu). Đọc trọn từng file "
                     f"{self.rel}/draft-1/episodes/epNN.md từ tập đầu đến tập cuối; chưa mở file nào khác của lượt chạy "
                     f"(input.md, 00-intake.md, thiết kế, mechanics.md, Map, qc/). Viết {self.rel}/qc/script-qc.md chỉ gồm mục "
                     "`## Người xem lần đầu` (GENERAL_QC §0 bước 2, phép người xem lần đầu ở G6). Xong thì dừng; runner gửi phần "
                     "còn lại của nhiệm vụ trong cùng phiên.")
        sid = self.call(name, "checker", p1, need=["workflow/qc/GENERAL_QC.md"])
        p2 = ("[RUNNER] Phần còn lại của nhiệm vụ bước 7, cùng phiên. Giữ nguyên mục `## Người xem lần đầu` đã ghi (không sửa nó "
              "sau khi đọc IDEA; đối chiếu ghi ở G6). Các tập đã đọc ở lượt trước tính cho bước đọc 2.\n\n" + genre + task)
        sid = self.call(f"{name}-main", "checker", p2, resume=sid, chain=self.state["chains"][name],
                        need=self.required_reads("checker", files_stage))
        self.state["chains"][name] = self.state["chains"][f"{name}-main"]
        self.save()
        return sid

    def checker_round(self, fam, first_stage, card, first_name, recheck_name, fix_card, fix_files_stage, read_list):
        report = f"qc/{'design-check' if fam == 'design' else 'script-qc'}.md"
        rc_report = f"qc/{'design-recheck-1' if fam == 'design' else 'script-recheck-1'}.md"
        (self.run / "qc").mkdir(exist_ok=True)
        if not self.done(f"{fam}-check"):
            head = self.header(f"{'3 — Kiểm thiết kế' if fam == 'design' else '7 — QC kịch bản'} (người kiểm độc lập)", "checker",
                               first_stage) + self.card(card)
            p = (
                f"\n\nNhiệm vụ: kiểm lượt chạy {self.rel}/. {read_list}\nViết báo cáo vào {self.rel}/{report}. "
                "Chuẩn kiểm: workflow/qc/GENERAL_QC.md và workflow/qc/STATUS_AND_GATES.md (đọc toàn văn) cùng các file thể loại ở trên.")
            if self.new_pipeline() and fam == "design":   # step 7 takes the roles the step-3 checker verified (E 06/12/2026)
                p += ("\n\nDanh mục DNA đã duyệt (tools/dna.py catalog) — dùng để tự xác định vai trò DNA từ IDEA TRƯỚC KHI đọc bảng "
                      "vai trò của 00-intake.md (thẻ bước, mục đọc 1; GENERAL_QC §0 bước 3 mục (f)). Phép thử nguyên văn của DNA đã nạp "
                      "nằm trong file thể loại ở trên; DNA chưa nạp: đọc đúng mục `identity` trong file DNA của nó khi cần.\n```\n"
                      + tool("dna.py", "catalog")[1] + "\n```")
            if fam == "script":
                p += ("\n\nMục mang sang từ kiểm thiết kế (bước đọc 6 của thẻ; trả lời từng mã trong bảng phát hiện):\n"
                      + tool("gate.py", "carry", str(self.run))[1])
            if fam == "script":   # r023 S2/S3: design changed after the design gate (step 5 'Deviations') is judged here
                p += self.changes_note("script", "thiết kế đổi sau cổng thiết kế (người viết ghi Deviations ở bước 5)")
            if fam == "script" and self.perf():
                p += (f"\n\nPerformance Map: {self.rel}/draft-1/performance/ (đọc SAU khi đã chấm tập, như nhãn tự khai; "
                      f"thẻ 07 bước đọc 4b, GENERAL_QC §1c, {PERFMAP_SPEC}). Gợi ý của tools/perfmap.py report — không phải kết luận; "
                      "bạn phán từng điểm trong ngữ cảnh:\n```\n" + tool("perfmap.py", "report", str(self.run), "--draft")[1][:12000]
                      + "\n```")
            if (self.run / "mechanics.md").exists():
                p += (f"\n\nHồ sơ cơ chế đặc biệt: {self.rel}/mechanics.md (thẻ 01 mục 2b) — đọc cùng thiết kế, đúng thứ tự thẻ bước "
                      "(là nhãn tự khai của người viết: chỉ thêm hoặc nâng phát hiện).")
            if fam == "script" and self.new_pipeline():
                sid = self.first_view_call(first_name, "7 — QC kịch bản (người kiểm độc lập)", card, first_stage, p)
            else:
                sid = self.call(first_name, "checker", head + p, need=self.required_reads("checker", first_stage))
            if fam == "script" and self.perf():
                sid = self.map_reads(first_name, sid, report)
            sid = self.lint_fix(first_name, sid, "design-check" if fam == "design" else "script-qc", report)
            self.state[f"{fam}_checker_sid"] = sid
            self.state[f"{fam}_checker_chain"] = self.state["chains"][first_name]
            self.save()
            code, out = tool("gate.py", "seal", str(self.run), "design-check" if fam == "design" else "script-qc", str(self.run / report))
            self.log(out)
            self.finish(f"{fam}-check")
        code, out = tool("gate.py", "check", str(self.run), "--gate", fam)
        self.log(out)
        if code == 0:
            return True
        if code == EXIT_PENDING:      # nothing to fix: changed inputs wait for the checker (reconcile routes them)
            return False
        if not self.done(f"{fam}-fix"):
            self.state[f"{fam}_fixed_codes"] = sorted(self.gate_state(fam)["open_rows"])   # their one fix round is this one
            self.save()
        if not self.done(f"{fam}-fix"):
            if fam == "design":
                self.backup_design()
            if fix_files_stage == "fix":
                fix_files_stage = self.fix_files(fam)
            p = self.header(f"{'4 — Sửa thiết kế' if fam == 'design' else '8 — Sửa kịch bản'}", "writer", fix_files_stage) + \
                self.card(fix_card) + (f"\n\nNhiệm vụ: sửa lượt chạy {self.rel}/ theo {self.rel}/{report}. "
                                       f"Kết quả cổng hiện tại:\n```\n{out}\n```\n"
                                       "Ghi FIX-LOG.md như thẻ bước yêu cầu. Không gửi gì cho người kiểm (runner làm). "
                                       "Kết thúc lượt bằng danh sách: mã → tập/cụm đã đổi → các tập/cụm chịu ảnh hưởng.")
            if fam == "script":
                eps = self.must_fix_eps(report)
                if eps:
                    p += self.bound_dna(["--eps", ",".join(map(str, eps))], f"{fam}-fix", fix_files_stage)
            self.call(f"{fam}-fix", "writer", p, need=self.required_reads("writer", fix_files_stage), story=self.fix_story(fam, report))
            if fam == "script":
                self.log(tool("gate.py", "runtime", str(self.run))[1])
                self.perfmap_repair(f"{fam}-fix")
            self.mechanics_repair(f"{fam}-fix")
            self.finish(f"{fam}-fix")
        if not self.done(f"{fam}-recheck"):
            fixlog = fixlog_part(self.run, fam)
            p = (f"[RUNNER STAGE {'4b' if fam == 'design' else '8b'} — kiểm lại] Người viết đã sửa theo báo cáo của bạn. "
                 f"Đây là FIX-LOG.md của người viết (chỉ để biết đã sửa ở đâu, không phải bằng chứng):\n\n{fixlog}\n\n"
                 f"Làm đúng mục 'Khi được gửi lại để kiểm lại' trong thẻ bước của bạn: đọc lại TỪ FILE các phần đã sửa và các phần chịu ảnh hưởng "
                 f"trong {self.rel}/, viết file mới {self.rel}/{rc_report}. Bảng phát hiện liệt kê MỌI mã cũ của bạn (giữ mã) với trạng thái mới, "
                 "cộng mọi phát hiện mới do tác dụng phụ; mục `## Kiểm làm mềm` so bản trước sửa "
                 f"({self.rel}/{'backup-pre-design-fix/' if fam == 'design' else 'draft-1/episodes/'}) với bản sau ở đúng các chỗ đã sửa; "
                 "khối Gate mới (STANDARD-FILES chép lại dòng đầu các file chuẩn như báo cáo đầu).")
            p += self.changes_note(fam, "phần thuộc bước khác mà người viết đã đổi trong vòng sửa này, ví dụ thiết kế cập nhật cho khớp",
                                   foreign=True)
            sid = self.call(recheck_name, "checker", p, resume=self.state.get(f"{fam}_checker_sid"),
                            need=self.required_reads("checker", first_stage),
                            chain=self.checker_chain(fam, first_name))
            self.lint_fix(recheck_name, sid, f"{fam}-recheck", rc_report)
            self.state[f"{fam}_checker_chain"] = self.state["chains"][recheck_name]
            self.save()
            code, out = tool("gate.py", "seal", str(self.run), "design-recheck" if fam == "design" else "script-recheck", str(self.run / rc_report))
            self.log(out)
            self.finish(f"{fam}-recheck")
        code, out = tool("gate.py", "check", str(self.run), "--gate", fam)
        self.log(out)
        return code == 0

    # ---------- r023 S3: gates are re-read before every stage; changes and owner decisions go to the checker who signed ----------
    def gate_state(self, fam):
        _, out = tool("gate.py", "check", str(self.run), "--gate", fam, "--json")
        try:
            return json.loads(out.strip().splitlines()[-1])
        except (json.JSONDecodeError, IndexError):
            raise Stop(f"gate.py check --gate {fam} --json không trả dữ liệu: {out[:300]}")

    def changes_note(self, fam, what, foreign=False):
        _, out = tool("gate.py", "changes", str(self.run), "--gate", fam, *(["--foreign"] if foreign else []))
        if out.startswith("Không có thay đổi"):
            return ""
        return (f"\n\nThay đổi chờ bạn đánh giá ({what}). Với MỖI mã đoạn: đánh giá tác động lên truyện (cảnh, cam kết, phát hiện "
                "nào bị chạm, có làm yếu đối đầu, nhân quả, khoản trả không), ghi một dòng ở bảng `## Thay đổi sau niêm phong` "
                "(STATUS_AND_GATES.md §6): Kết luận `không ảnh hưởng` / `đạt` / `lỗi`, Tác động nêu Ep/C/K/P/O/R/G, Bằng chứng trích "
                "nguyên văn phần chữ đã đổi. `lỗi` thì mở mã trong bảng phát hiện. Đọc xong mà không đánh giá thì đoạn đó chưa được duyệt.\n"
                f"```\n{out}\n```")

    def decisions(self):
        p = self.run / ".gate" / "decisions.json"
        return json.loads(p.read_text(encoding="utf-8")) if p.exists() else []

    def checker_chain(self, fam, first_name):
        ch = self.state.get(f"{fam}_checker_chain")
        if ch:
            return list(ch)
        cands = [c for c in self.state.get("chains", {}).values() if c and c[0].startswith(first_name)]
        return max(cands, key=len) if cands else [first_name]

    def next_recheck(self, fam):
        ks = [int(m.group(1)) for p in (self.run / "qc").glob(f"{fam}-recheck-*.md") for m in [re.search(r"-(\d+)\.md$", p.name)] if m]
        return max(ks, default=0) + 1

    def latest_report(self, fam):
        seals = json.loads((self.run / ".gate" / "seals.json").read_text(encoding="utf-8"))
        return [s["report"] for s in seals if s["family"] == fam][-1]

    def writing_started(self):
        return any(self.mark.glob("write-ep*.done"))

    def scoped_review(self, fam, first_stage, first_name, reasons):
        """One call to the checker who signed this family's reports (resumed session): judge exactly what the gate lists."""
        k = self.next_recheck(fam)
        rep = f"qc/{fam}-recheck-{k}.md"
        name = f"{'s4c' if fam == 'design' else 's8c'}-{fam}-scoped-{k}"
        decs = self.decisions()
        p = (f"[RUNNER STAGE {'4c' if fam == 'design' else '8c'} — kiểm có phạm vi] Cổng đang đóng vì các lý do dưới đây (chép nguyên từ "
             "tools/gate.py). Đây không phải vòng QC mới: bạn là người kiểm đã ký các báo cáo trước; làm đúng mục 'Kiểm có phạm vi' "
             "trong thẻ bước của bạn và STATUS_AND_GATES.md §6, chỉ trên phạm vi này. Đọc lại TỪ FILE những gì cần để kết luận.\n\n"
             f"Lý do cổng đóng:\n```\n{reasons}\n```"
             + self.changes_note(fam, "file đổi sau lần duyệt cuối")
             + ("\n\nQuyết định của chủ dự án (ghi bằng tools/gate.py decide; câu trích đã được đối chiếu với tin nhắn chủ dự án tự gõ "
                f"trong transcript):\n```\n{json.dumps(decs, ensure_ascii=False, indent=2)}\n```\n"
                "Một quyết định chỉ đóng một mã khi nó trả lời đúng câu hỏi của mã đó, rõ ràng và đúng phạm vi: khi đó ghi "
                "`chủ dự án quyết` kèm `quyết định: D#` và nêu nó trả lời câu hỏi nào. Quyết định mơ hồ hoặc lệch phạm vi: giữ trạng thái, "
                "ghi lý do (nếu cần chủ dự án trả lời lại thì ghi STOP-REQUEST.md). Tiêu chí của mục `kiểm ở bước sau` chỉ đổi khi có "
                "quyết định về đúng mã đó, ghi `quyết định: D#`." if decs else "")
             + f"\n\nViết file mới {self.rel}/{rep}: bảng `## Thay đổi sau niêm phong` cho mọi mã đoạn ở trên (nếu có); bảng phát hiện "
             "gồm mọi mã mà lý do cổng nêu, mọi mã mà thay đổi hay quyết định chạm tới, và mọi mã còn mở (giữ mã; mục mới tiếp số); "
             "`đã sửa` ghi `Trước:` / `Sau:` trích nguyên văn và `Tác dụng phụ:`; `đã kiểm` cho mục `cần xác minh` trích bằng chứng; "
             "nếu có dòng `đã sửa` thì có `## Kiểm làm mềm`; khối Gate mới. Không sửa file truyện, không sửa báo cáo cũ.")
        sid = self.call(name, "checker", p, resume=self.state.get(f"{fam}_checker_sid"), need=self.required_reads("checker", first_stage),
                        chain=self.checker_chain(fam, first_name))
        self.lint_fix(name, sid, f"{fam}-recheck", rep)
        self.state[f"{fam}_checker_chain"] = self.state["chains"][name]
        self.save()
        code, out = tool("gate.py", "seal", str(self.run), f"{fam}-recheck", str(self.run / rep))
        self.log(out)

    def fix_round(self, fam, codes, fix_card):
        k = self.next_recheck(fam)
        rep = self.latest_report(fam)
        name = f"{fam}-fix-scoped-{k}"
        fs = self.fix_files(fam)
        p = self.header(f"{'4' if fam == 'design' else '8'} — Sửa (mục mới: {', '.join(codes)})", "writer", fs) + self.card(fix_card) + (
            f"\n\nNhiệm vụ: sửa đúng các mã {', '.join(codes)} theo {self.rel}/{rep} (mục mới, chưa có vòng sửa nào). "
            "Ghi thêm một mục vào FIX-LOG.md như thẻ bước yêu cầu. Không gửi gì cho người kiểm (runner làm).")
        if fam == "script":
            eps = self.must_fix_eps(rep)
            if eps:
                p += self.bound_dna(["--eps", ",".join(map(str, eps))], name, fs)
        self.call(name, "writer", p, need=self.required_reads("writer", fs), story=self.fix_story(fam, rep))
        if fam == "script":
            self.log(tool("gate.py", "runtime", str(self.run))[1])
            self.perfmap_repair(name)
        self.mechanics_repair(name)

    def reconcile(self, fam, first_stage, first_name, fix_card):
        """Bring the gates of `fam` (and the design gate it depends on) to OPEN without skipping anything and without looping.
        Changes and owner decisions go to the checker; a new 'phải sửa' gets its one fix round (STATUS_AND_GATES §4); an item
        still open after its fix round, a 'cần xác minh' with no decision, or no progress after a round stops for the owner."""
        fams = ["design"] if fam == "design" else ["design", "script"]
        fixed = set(self.state.get(f"{fam}_fixed_codes", []))
        last_sig = None
        while True:
            sts = {f: self.gate_state(f) for f in fams}
            if all(s["exit"] == 0 for s in sts.values()):
                return
            hard = [h for s in sts.values() for h in s["hard"]]
            if hard:
                raise Stop("cổng đóng vì lỗi nguồn gốc, cần người vận hành: " + "; ".join(hard))
            if fam == "script" and sts["design"]["exit"] == 1:
                raise Stop("cổng thiết kế đóng (không chỉ vì thay đổi chờ đánh giá): " + "; ".join(sts["design"]["blocking"]))
            if fam == "script" and any(b.startswith("Performance Map: ") for b in sts["script"]["blocking"]):
                self.perfmap_repair("reconcile")      # Stop if one repair call does not clear them
                continue
            if any(b.startswith("Mechanics: ") for s in sts.values() for b in s["blocking"]):
                self.mechanics_repair("reconcile")    # Stop if one repair call does not clear them
                continue
            st, decided = sts[fam], set(sts[fam]["decided"])
            rows = st["open_rows"]
            refix = [c for c, s in rows.items() if s == "phải sửa" and c in fixed and c not in decided]
            if refix:
                raise Stop(f"{', '.join(refix)} vẫn 'phải sửa' sau vòng sửa của mục đó — cần chủ dự án quyết (STATUS_AND_GATES §4)")
            ask = [c for c, s in rows.items() if s == "cần xác minh" and c not in decided]
            if ask:
                raise Stop(f"{', '.join(ask)} 'cần xác minh' — cần quyết định của chủ dự án (tools/gate.py decide)")
            to_fix = [c for c, s in rows.items() if s == "phải sửa" and c not in decided]
            sig = (tuple(sorted(h for s in sts.values() for h in s["pending_hunks"])),
                   tuple(sorted(b for s in sts.values() for b in s["blocking"])), tuple(to_fix))
            if sig == last_sig:
                raise Stop("không tiến triển sau lượt kiểm có phạm vi; cổng vẫn đóng: "
                           + "; ".join(b for s in sts.values() for b in s["blocking"] + s["pending"]))
            last_sig = sig
            if to_fix:
                self.fix_round(fam, to_fix, fix_card)
                fixed |= set(to_fix)
                self.state[f"{fam}_fixed_codes"] = sorted(fixed)
                self.save()
            reasons = "\n".join(f"[cổng {f}] {r}" for f, s in sts.items() for r in s["blocking"] + s["pending"])
            if to_fix:
                reasons += f"\n[runner] người viết vừa sửa {', '.join(to_fix)} (xem mục cuối của FIX-LOG.md)."
            self.scoped_review(fam, first_stage, first_name, reasons)

    def clear_old_stops(self):
        """A STOP-REQUEST is answered only by an owner decision recorded after it; old stop notes are archived, not deleted."""
        sr = self.run / "STOP-REQUEST.md"
        if sr.exists():
            t = datetime.fromtimestamp(sr.stat().st_mtime).isoformat(timespec="seconds")
            if not [d for d in self.decisions() if d.get("at", "") > t]:
                raise Stop("STOP-REQUEST.md chưa có quyết định nào của chủ dự án ghi sau nó (tools/gate.py decide) — không chạy tiếp")
            self.archive(sr)
        if (self.run / "RUNNER-STOP.md").exists():
            self.archive(self.run / "RUNNER-STOP.md")

    def archive(self, p):
        d = self.logs / "stops"
        d.mkdir(parents=True, exist_ok=True)
        dst = d / f"{datetime.now():%Y%m%d-%H%M%S}-{p.name}"
        shutil.move(str(p), str(dst))
        self.log(f"archived {p.name} → {dst}")

    def total_eps(self):
        plan = (self.run / "02-episode-plan.md").read_text(encoding="utf-8")
        eps = [int(m.group(1)) for m in re.finditer(r"^\|\s*(\d+)\s*\|", plan, re.M)]
        if not eps:
            raise Stop("cannot read episode count from 02-episode-plan.md")
        return max(eps)

    STORY = ("input.md", "00-intake.md", "01-story-design.md", "characters.md", "mechanics.md", "02-episode-plan.md", "runtime.md")
    BASE_STORY = ("input.md", "00-intake.md", "01-story-design.md", "characters.md", "mechanics.md")   # stay put while writing

    def story_files(self, first):
        """P5: what card 05 makes the writer read for every batch: the shared rules (the header's first read), the story
        profile and every episode already written (r038: 10–17 of a batch's 15–29 requests only read these)."""
        return ["workflow/WORKFLOW.md"] + [f"{self.rel}/{n}" for n in self.STORY if (self.run / n).exists()] + \
            [f"{self.rel}/episodes/ep{n:02d}.md" for n in range(1, first) if (self.run / "episodes" / f"ep{n:02d}.md").exists()]

    def fix_story(self, fam, report):
        """P5 for the fix steps (cards 04/08 'Đọc'): the checker's report, the design and, for the script, runtime.md and
        every episode (r038 script-fix: 28 of 58 requests only read, each re-sending ~300k tokens of context)."""
        files = ["workflow/WORKFLOW.md", f"{self.rel}/{report}"] + \
            [f"{self.rel}/{n}" for n in self.STORY[:6] if (self.run / n).exists()]
        if fam == "script":
            files += ([f"{self.rel}/runtime.md"] if (self.run / "runtime.md").exists() else []) + \
                [f"{self.rel}/episodes/{p.name}" for p in sorted((self.run / "episodes").glob("ep*.md"))]
        return files

    def write_base(self):
        """P6 (audit 07/12/2026; fork probe: a fork read 37.7k tokens from the cache and wrote 0.7k): one preload session
        with what every batch reads and what stays put while writing (genre files and spec of step 5, the story profile).
        Each batch forks it, so that part is a cache read, not a fresh cache write per batch. A base whose files changed is
        rebuilt; lines the base lacks are read by the batch's own preload (readcheck)."""
        files = self.required_reads("writer", "write") + ["workflow/WORKFLOW.md"] + \
            [f"{self.rel}/{n}" for n in self.BASE_STORY if (self.run / n).exists()]
        digest = {f: hashlib.sha256((ROOT / f).read_bytes()).hexdigest() for f in files}
        b = self.state.get("write_base")
        if b and b.get("files") == digest:
            return b["sid"], b["chain"]
        name = f"write-base-{sum(1 for c in self.state['calls'] if c['name'].startswith('write-base')) + 1}.load"
        sid = self.run_call(name, "writer", preload_prompt(name[:-5], read_plan(files)))
        self.state["write_base"] = {"sid": sid, "chain": [name[:-5] + ".load"], "files": digest}
        self.save()
        return sid, self.state["write_base"]["chain"]

    def runtime_budget(self):
        """P1: the ceiling, the trend and the per-episode budget of runtime.md, put in the batch prompt."""
        p = self.run / "runtime.md"
        if not p.exists():
            return ""
        t = p.read_text(encoding="utf-8")
        flag = [l for l in t.splitlines() if l.startswith("- **")]
        i = t.find("## Ngân sách các tập còn lại")
        if not flag and i < 0:
            return ""
        return ("\n\nThời lượng sau lô trước (tools/gate.py runtime; trần là đúng con số QC bước 7 chấm):\n"
                + "\n".join(flag) + ("\n\n" + t[i:].strip() if i >= 0 else "") + "\n\n")

    def lint_fix(self, name, sid, stage, report):
        """P3 (audit 07/12/2026): before the seal, the checker's report goes through gate.py lint-report, which now also runs
        the closing-evidence rules of `check`. Problems left: one resumed turn of the same checker fixes exactly those in its
        report (r038 s8c-3 and r037 s4c: a whole scoped recheck only for a missing verbatim 'Trước:' / 'Sau:')."""
        code, out = tool("gate.py", "lint-report", str(self.run), stage, str(self.run / report))
        if code == 0:
            return sid
        self.log(f"  {name}: lint-report: {out.splitlines()[-1] if out else ''}")
        p = (f"[RUNNER] tools/gate.py lint-report báo các lỗi dưới đây trong {self.rel}/{report} (chép nguyên):\n```\n{out}\n```\n"
             "Sửa đúng các lỗi đó trong file báo cáo: trích dẫn nguyên văn từ file truyện (đọc lại TỪ FILE đúng chỗ cần trích; "
             "`Trước:` lấy ở bản trước sửa, `Sau:` ở bản hiện hành), thêm mục hay dòng còn thiếu. Không đổi kết luận, mức hay "
             "trạng thái chỉ để qua lint; nếu một lỗi cho thấy kết luận chưa có căn cứ thì sửa kết luận và ghi lý do. Không sửa "
             "file truyện, không sửa báo cáo cũ.")
        sid = self.run_call(f"{name}-lint", "checker", p, resume=sid)
        self.state["chains"][name] = self.state["chains"][name] + [f"{name}-lint"]
        self.save()
        code, out = tool("gate.py", "lint-report", str(self.run), stage, str(self.run / report))
        self.log(f"  {name}: lint-report sau lượt sửa: {out.splitlines()[-1] if out else ''}")
        return sid

    def s5_write(self):
        total = self.total_eps()
        self.state["total_eps"] = total
        self.save()
        for first in range(1, total + 1, 5):
            last = min(first + 4, total)
            name = f"write-ep{first:02d}-{last:02d}"
            if self.done(name):
                continue
            st = self.gate_state("design")      # r023 S3: checked before every batch; step-5 Deviations alone only wait for review
            if st["exit"] == 1:
                raise Stop(f"{name}: cổng thiết kế đóng: " + "; ".join(st["blocking"]))
            extra = (f"\nĐây là lô cuối: viết thêm {self.rel}/script-header.md (dòng đầu `# <TITLE>`, rồi thể loại, logline tiếng Anh, "
                     "danh sách nhân vật chính một dòng mỗi người).") if last == total else ""
            p = self.header(f"5 — Viết tập {first}–{last}/{total}", "writer", "write") + self.card("05-write.md") + (
                f"\n\nNhiệm vụ: viết {self.rel}/episodes/ep{first:02d}.md … ep{last:02d}.md (tổng {total} tập). "
                f"Mọi tập đã có trong {self.rel}/episodes/ và {self.rel}/runtime.md (nếu có) đã được runner nạp (xem trên). "
                "Runner sẽ chạy công cụ đo thời lượng sau lô này; bạn không chạy được Bash, hãy tự giữ ngân sách theo 02-episode-plan.md và runtime.md. "
                + self.runtime_budget() +
                "Mục `kiểm ở bước sau` của kiểm thiết kế (QC kịch bản sẽ chấm từng mã):\n"
                + tool("gate.py", "carry", str(self.run))[1] + extra)
            if self.perf():
                p += (f"\n\nPerformance Map ({PERFMAP_SPEC}, đọc trọn): ngay sau khi viết xong mỗi tập, viết "
                      f"{self.rel}/performance/epNN.md cho chính tập đó (mỗi cảnh: một khối Map hoặc một mục 'No map:'). "
                      "Basis chỉ được trỏ tới IDEA, hồ sơ, thiết kế, tập đang viết và các tập trước. Ngắn (spec §7): phần lớn cảnh "
                      "1–2 beat, khoảng ≤120 từ nội dung mỗi cảnh. Trước lô này, đọc Map các tập "
                      "trước có cùng nhân vật / quan hệ (ưu tiên EXIT gần nhất của họ). Runner chạy tools/perfmap.py lint sau lô.")
            if (self.run / "mechanics.md").exists():
                p += (f"\n\nHồ sơ cơ chế đặc biệt: {self.rel}/mechanics.md (đọc trọn mỗi lô; thẻ 05 mục 'Cơ chế đặc biệt'): quy luật, "
                      "hình dạng và biểu hiện, trạng thái sau từng tập, mục khai thác của các tập trong lô (cột `Cơ chế` của bảng tập).")
            p += self.bound_dna([str(first), str(last)], name, "write")
            self.call(name, "writer", p, need=self.required_reads("writer", "write"), story=self.story_files(first),
                      base=self.write_base())
            missing = [n for n in range(first, last + 1) if not (self.run / "episodes" / f"ep{n:02d}.md").exists()]
            if missing:
                raise Stop(f"{name}: missing episodes {missing}")
            self.perfmap_repair(name, range(first, last + 1))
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
            f"Đường dẫn tuyệt đối của lượt chạy: {self.run}\nSố lần gọi AI: {len(self.state['calls'])}, chi phí API quy đổi ≈ ${cost:.2f} (không phải tiền thực trả; chi tiết: tools/cost_report.py).\n"
            f"Nhiệm vụ: viết {self.rel}/REPORT.md theo thẻ bước. Đọc qc/*.md, FIX-LOG.md, runtime.md, run.json. Không sửa file truyện.")
        self.call("s9-report", "writer", p)
        self.finish("s9")

    def status(self, state, msg=""):
        """Audit 07/12/2026 (P8): the runner reports itself; nobody needs to watch runner.log with an AI session.
        LOG_ROOT/<slug>/status.json: running / waiting / stopped / complete, last call, cost and quota so far."""
        calls = self.state.get("calls", [])
        st = {"state": state, "message": msg, "at": datetime.now().isoformat(timespec="seconds"), "pid": os.getpid(),
              "last_call": calls[-1]["name"] if calls else None, "calls": len(calls),
              "cost_usd": round(sum(c.get("cost_usd") or 0 for c in calls), 2),
              "quota": (self.state.get("quota") or {}).get("windows")}
        (self.logs / "status.json").write_text(json.dumps(st, ensure_ascii=False, indent=2), encoding="utf-8")

    def go(self):
        """Run the stages; a QuotaWait sleeps until the five-hour window resets and runs on from the stage markers.
        Two waits in a row with no call finished in between stop the run (the window did not free what it should)."""
        waits, done_at_wait = 0, -1
        while True:
            try:
                self.status("running")
                self.stages()
                return
            except Stop as e:
                self.fail(str(e), quota=isinstance(e, QuotaStop))
            except QuotaWait as w:
                self.state["replay"] = True
                ok = sum(1 for c in self.state["calls"] if c.get("rc") == 0 and not c.get("is_error"))
                waits, done_at_wait = (waits + 1 if ok == done_at_wait else 1), ok
                if waits > 2:
                    self.fail(f"{w} — vẫn không đủ hạn mức sau hai lần chờ", quota=True)
                until = w.until + 120
                self.log(f"QUOTA WAIT: {w}; chờ tới {datetime.fromtimestamp(until):%d/%m %H:%M} rồi chạy tiếp từ bước đang dở")
                self.status("waiting", f"{w}; tới {datetime.fromtimestamp(until):%d/%m %H:%M}")
                self.state["quota"] = {}           # stale once the window has reset; the next call reports it again
                self.save()
                SLEEP(max(60, until - time.time()))

    def fail(self, msg, quota=False):
        if not quota:      # any other stop: the owner's rerun redoes the stage from scratch, as before
            self.state["since_mark"], self.state["replay"] = {}, False
        else:
            self.state["replay"] = True
        self.save()
        self.log(f"STOP: {msg}")
        (self.run / "RUNNER-STOP.md").write_text(f"# Runner dừng\n\n{msg}\n\n{datetime.now().isoformat()}\n", encoding="utf-8")
        self.status("stopped", msg)
        sys.exit(3)

    def stages(self):
        self.clear_old_stops()
        self.s0_intake()
        self.s1_design()
        self.s2_plan()
        ok = self.checker_round("design", "design_check", "03-design-check.md", "s3-design-check", "s4b-design-recheck",
                                "04-design-fix.md", "fix",
                                "Đọc input.md, 00-intake.md, 01-story-design.md, 02-episode-plan.md, characters.md theo đúng thứ tự trong thẻ.")
        if not ok:
            st = self.gate_state("design")
            if not (st["exit"] == EXIT_PENDING and self.writing_started()):
                # before writing: the design checker reviews; after: step-5 changes go to the script checker (step 7/8c)
                self.reconcile("design", "design_check", "s3-design-check", "04-design-fix.md")
        if self.a.until == "design":
            self.log("stopped after design gate (--until design)")
            self.status("complete", "--until design")
            return
        self.s5_write()
        ok = self.checker_round("script", "script_qc", "07-script-qc.md", "s7-script-qc", "s8b-script-recheck",
                                "08-script-fix.md", "fix",
                                f"Kịch bản chấm: {self.rel}/draft-1/episodes/ (từng file). Đọc theo đúng thứ tự trong thẻ.")
        if not ok:
            self.reconcile("script", "script_qc", "s7-script-qc", "08-script-fix.md")
        for fam in ("design", "script"):           # r023 S3/S7: nothing is exported past a closed gate
            st = self.gate_state(fam)
            if st["exit"] != 0:
                raise Stop(f"cổng {fam} chưa mở — không xuất bản: " + "; ".join(st["blocking"] + st["pending"]))
        self.s9_report()
        self.log("RUN COMPLETE")
        self.status("complete")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--idea")
    ap.add_argument("--minutes", default="")
    ap.add_argument("--until", default="all", choices=["design", "all"])
    ap.add_argument("--model", default="claude-opus-5-5")
    ap.add_argument("--effort", default="high")
    ap.add_argument("--wait", action="store_true", help="wait silently; exit once when the run is stopped or complete")
    a = ap.parse_args()
    if a.wait:
        sys.exit(wait_status(a.slug))
    if not a.idea:
        ap.error("--idea is required")
    r = Runner(a)
    try:
        r.go()
    except (Exception, KeyboardInterrupt) as e:     # SystemExit (fail) passes; anything else must not leave 'running'
        r.state["since_mark"], r.state["replay"] = {}, False
        r.save()
        r.log(f"STOP: runner lỗi {type(e).__name__}: {e}")
        r.status("stopped", f"runner lỗi {type(e).__name__}: {e}")
        raise


def alive(pid):
    """Is the runner process still there? (Windows: OpenProcess + GetExitCodeProcess; os.kill would terminate it.)"""
    if not pid:
        return True
    if os.name == "nt":
        import ctypes
        k = ctypes.windll.kernel32
        h = k.OpenProcess(0x1000, False, int(pid))
        if not h:
            return False
        code = ctypes.c_ulong()
        ok = k.GetExitCodeProcess(h, ctypes.byref(code))
        k.CloseHandle(h)
        return bool(ok) and code.value == 259
    try:
        os.kill(int(pid), 0)
        return True
    except OSError:
        return False


def wait_status(slug, every=60):
    """Owner 07/12/2026 (P8): what an AI session runs in the background instead of watching the log. Prints nothing while
    the run is running or waiting for the quota; one line and exit when status.json says stopped or complete, or the
    runner process is gone without saying so (window closed). A session that waits on it is woken once."""
    p = LOG_ROOT / slug / "status.json"
    missing = 0
    while True:
        try:
            st = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            st, missing = None, missing + 1
            if missing * every >= 600:
                print(f"{slug}: không có status.json sau 10 phút ({p})", flush=True)
                return 1
        if st and st.get("state") in ("stopped", "complete"):
            print(f"{slug}: {st['state']} — {st.get('message') or ''} (lượt gọi {st.get('calls')}, ${st.get('cost_usd')})", flush=True)
            return 0 if st["state"] == "complete" else 3
        if st and not alive(st.get("pid")):
            print(f"{slug}: tiến trình runner (pid {st.get('pid')}) không còn chạy; status.json vẫn ghi {st.get('state')} — xem runner.log", flush=True)
            return 4
        SLEEP(every)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
