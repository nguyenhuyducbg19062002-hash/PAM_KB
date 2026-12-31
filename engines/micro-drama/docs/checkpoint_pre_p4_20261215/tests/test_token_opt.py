"""Token/quota optimisation (audit 07/12/2026, P1–P10): runtime budget at write time, closing-evidence lint before the
seal, quota-aware runner, preloaded story files, forked write base, slim child sessions, out-of-scope reads."""
import argparse
import contextlib
import importlib.util
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_tools as T  # noqa: E402

EP = '# EPISODE {n} — "T"\nEst. Runtime: ~9.9 min\nCharacters: A\nDeviations: none\n\n---\n\n## Scene 1\n**INT. X — DAY**\n\nShe walks in.\n\n**ANA** (flat) "{words}"\n'


class RuntimeBudget(unittest.TestCase):
    """P1: the write-time line is the ceiling QC judges (r038: 41.8 and 43.4 raised nothing because the line was 44), and
    runtime.md shares the minutes left under it over the remaining episodes."""

    def setUp(self):
        self.root = T.copy_tree()
        self.run = self.root / "runs/t"
        (self.run / "episodes").mkdir(parents=True)
        (self.run / "run.json").write_text(json.dumps({"target_minutes": "2-3"}), encoding="utf-8")
        (self.run / "02-episode-plan.md").write_text(
            "| Ep | a | Phút dự kiến | Cam kết |\n|---|---|---|---|\n" + "".join(f"| {n} | a | 1.0 | K1 |\n" for n in (1, 2, 3)),
            encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def ep1(self, spoken):
        (self.run / "episodes/ep01.md").write_text(EP.format(n=1, words=" ".join(["word"] * spoken)), encoding="utf-8")
        rc, out = T.run(self.root, "gate.py", "runtime", str(self.run))
        self.assertEqual(rc, 0, out)
        return out, (self.run / "runtime.md").read_text(encoding="utf-8")

    def test_over_the_ceiling_itself_flags_and_budgets(self):
        out, md = self.ep1(240)             # 2.0 min written + 2.0 planned = 4.0 > 3.3 (target 3 + 10%)
        self.assertIn("VƯỢT: dự phóng 4.0 > 3.3 (đích 3 + sai số)", out)
        self.assertIn("Các tập còn lại có 1.0 phút", out)
        self.assertIn("| ep02 | 1 | 0.0 | 0.5 |", md)
        self.assertIn("| ep03 | 1 | 0.0 | 0.5 |", md)

    def test_inside_the_error_of_the_ruler_nothing_is_flagged_but_the_budget_stays(self):
        # P3: the ruler is ±10%; writer and step-7 QC share one line at target + 10% (r042 lost a reaction over 30.0 > 30)
        (self.run / "run.json").write_text(json.dumps({"target_minutes": "2-3.1"}), encoding="utf-8")
        out, md = self.ep1(132)              # 1.1 written + 2.0 planned = 3.1; at 1.1× plan → 3.3 ≤ 3.41
        self.assertNotIn("VƯỢT", out)
        self.assertIn("| ep02 | 1 |", md)

    def test_budget_shares_the_target_itself(self):
        out, md = self.ep1(144)             # 1.2 written; the target 3, not the line 3.3, is shared
        self.assertIn("| ep02 | 1 | 0.3 | 0.9 |", md)

    def test_trend_flags_before_the_projection_does(self):
        (self.run / "run.json").write_text(json.dumps({"target_minutes": "2-3.0"}), encoding="utf-8")
        out, md = self.ep1(149)             # 1.24 written + 2.0 planned = 3.24 ≤ 3.3; at 1.24× plan → 3.7 > 3.3
        self.assertIn("XU HƯỚNG VƯỢT", out)
        self.assertIn("| ep02 | 1 | 0.3 | 0.9 |", md)

    def test_on_plan_shows_floor_and_budget_without_flag(self):
        out, md = self.ep1(120)             # 1.0 written = plan → 3.0 ≤ 3; floor 2 × 0.9 = 1.8
        self.assertNotIn("**", out)
        self.assertIn("| ep02 | 1 | 0.4 | 1.0 |", md)
        self.assertIn("sàn 1.8 − đã viết = 0.8 phút", md)

    def test_trend_under_the_floor_flags_before_the_film_is_short(self):
        out, md = self.ep1(60)              # 0.5 written → 2.5 ≥ floor 1.8, but at 0.5× plan → 1.5 < 1.8
        self.assertIn("XU HƯỚNG HỤT", out)
        self.assertIn("không thêm tình tiết lấp chỗ", out)
        self.assertIn("| ep02 | 1 | 0.6 | 1.2 |", md)


class LintReportClosing(T.R023Base):
    """P3: lint-report runs the closing-evidence rules `check` applies after the seal (r038 s8c-3: one scoped recheck
    only for R17's missing verbatim 'Trước:')."""

    def draft(self, rows):
        self.w("script-recheck-1.md", T.report(rows, "Đạt", 0, prefix="R", aux=False))
        return T.run(self.root, "gate.py", "lint-report", str(self.run), "script-recheck", str(self.run / "qc/script-recheck-1.md"))

    def setUp(self):
        super().setUp()
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [T.R1_MUST], "Sửa cục bộ", 1)
        self.edit("episodes/ep01.md", "Vic's hand drops.", "Vic's hand drops. The pager dies.")

    def test_missing_quotes_are_reported_before_the_seal(self):
        rc, out = self.draft([("R1", "1", "Ep1 sc1", "Đã sửa câu.", "đã sửa", "ổn", "—")])
        self.assertEqual(rc, 1, out)
        for k in ("'Trước:'", "'Sau:'", "Tác dụng phụ"):
            self.assertIn(k, out)

    def test_supported_closing_lints_clean_and_the_gate_agrees(self):
        rc, out = self.draft([T.R1_FIXED])
        self.assertEqual(rc, 0, out)
        T.run(self.root, "gate.py", "seal", str(self.run), "script-recheck", str(self.run / "qc/script-recheck-1.md"))
        rc, out = self.gate("script")
        self.assertNotIn("chưa đủ căn cứ", out)

    def test_dropped_open_code_is_reported(self):
        rc, out = self.draft([])
        self.assertEqual(rc, 1, out)
        self.assertIn("R1 (phải sửa ở qc/script-qc.md) không có trong bảng", out)

    def test_downgrade_is_reported(self):
        rc, out = self.draft([("R1", "1", "Ep1", "x", "lựa chọn sáng tạo", "y", "—")])
        self.assertIn("hạ từ 'phải sửa'", out)

    def test_sealed_report_is_judged_against_the_seals_before_it(self):
        self.draft([("R1", "1", "Ep1 sc1", "Đã sửa câu.", "đã sửa", "ổn", "—")])
        T.run(self.root, "gate.py", "seal", str(self.run), "script-recheck", str(self.run / "qc/script-recheck-1.md"))
        rc, out = T.run(self.root, "gate.py", "lint-report", str(self.run), "script-recheck", str(self.run / "qc/script-recheck-1.md"))
        self.assertIn("'Trước:'", out)


class LintReportChanges(T.R023Base):
    """P3: lint-report also shows what the seal would leave unreviewed in `## Thay đổi sau niêm phong`."""

    def lint(self, extra):
        self.w("script-recheck-2.md", T.report([], "Đạt", 0, prefix="R", aux=False, extra=extra))
        return T.run(self.root, "gate.py", "lint-report", str(self.run), "script-recheck", str(self.run / "qc/script-recheck-2.md"))

    def test_unreviewed_and_malformed_change_rows_are_reported(self):
        self.script_fixed_with_design_sync()
        [hid] = self.ids("script")
        rc, out = self.lint("")
        self.assertIn("1 đoạn đổi chưa có dòng đánh giá hợp lệ", out)
        self.assertIn(hid, out)
        rc, out = self.lint(T.review((hid, "01-story-design.md", "đổi", "C10", "đạt", "khớp", "—")))
        self.assertIn("thay đổi chưa duyệt", out)
        self.assertIn("không trích nguyên văn", out)
        rc, out = self.lint(T.review((hid, "01-story-design.md", 'C10 t3: "throws the gold offer back"',
                                      "C10, Ep1: lý do đốc công bỏ đi khớp cảnh", "đạt",
                                      'Câu mới "throws the gold offer back" khớp Ep1, không đổi ai mất gì', "—")))
        self.assertEqual(rc, 0, out)


FAKE = r'''
import json, os, re, sys, time
sys.stdin.reconfigure(encoding="utf-8"); sys.stdout.reconfigure(encoding="utf-8")
prompt = sys.stdin.read()
args = sys.argv[1:]
resume = args[args.index("--resume") + 1] if "--resume" in args else None
fork = "--fork-session" in args
sid = ("fork-%d" % os.getpid()) if fork else (resume or "sess-%d" % os.getpid())
is_pre = prompt.startswith("[RUNNER PRELOAD")
with open(os.environ["FAKE_LOG"], "a", encoding="utf-8") as f:
    f.write(json.dumps({"preload": is_pre, "resume": resume, "fork": fork, "args": args, "prompt": prompt[:3000],
                        "mem_off": os.environ.get("CLAUDE_CODE_DISABLE_AUTO_MEMORY")}, ensure_ascii=False) + "\n")
def emit(o):
    o["session_id"] = sid
    print(json.dumps(o, ensure_ascii=False), flush=True)
mode = os.environ.get("FAKE_MODE", "full")
if mode == "limit":
    emit({"type": "rate_limit_event", "rate_limit_info": {"status": "rejected", "rateLimitType": "five_hour",
          "resetsAt": int(time.time()) + 600, "unifiedWindows": {"five_hour": {"utilization": 1, "resetsAt": int(time.time()) + 600}}}})
    emit({"type": "result", "total_cost_usd": 0.5, "duration_ms": 10, "result": "You've hit your session limit", "is_error": True})
    sys.exit(1)
if is_pre:
    for i, (fp, off, lim) in enumerate(re.findall(r'Read\(file_path="([^"]+)", offset=(\d+), limit=(\d+)\)', prompt)):
        off, lim = int(off), int(lim)
        lines = open(fp, encoding="utf-8").read().splitlines()
        body = "\n".join("%6d\t%s" % (n, lines[n - 1]) for n in range(off, min(off + lim, len(lines) + 1)))
        tid = "t%d_%d" % (os.getpid(), i)
        emit({"type": "assistant", "message": {"id": tid, "content": [{"type": "tool_use", "id": tid, "name": "Read",
              "input": {"file_path": fp, "offset": off, "limit": lim}}]}})
        emit({"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": tid, "content": body}]}})
elif os.environ.get("FAKE_EDIT"):
    with open(os.environ["FAKE_EDIT"], "a", encoding="utf-8") as f:
        f.write("edited by the writer\n")
emit({"type": "rate_limit_event", "rate_limit_info": {"status": "allowed", "rateLimitType": "five_hour",
      "unifiedWindows": {"five_hour": {"utilization": float(os.environ.get("FAKE_U", "0.2")), "resetsAt": int(time.time()) + 3600},
                         "seven_day": {"utilization": 0.3, "resetsAt": int(time.time()) + 86400 * 3}}}})
emit({"type": "result", "total_cost_usd": float(os.environ.get("FAKE_COST", "0.01")), "duration_ms": 10,
      "result": "LOADED" if is_pre else "done", "is_error": False})
'''


class RunnerBase(unittest.TestCase):
    NEED = ["genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.3.md", "workflow/stages/03-design-check.md"]

    def setUp(self):
        self.root = T.copy_tree()
        self.tmp = Path(tempfile.mkdtemp(prefix="wftok-"))
        (self.tmp / "fake.py").write_text(FAKE, encoding="utf-8")
        self.log = self.tmp / "calls.jsonl"
        self.env = {k: os.environ.get(k) for k in ("FAKE_MODE", "FAKE_LOG", "FAKE_EDIT", "FAKE_COST", "FAKE_U")}
        os.environ.update(FAKE_LOG=str(self.log), FAKE_MODE="full")
        for k in ("FAKE_EDIT", "FAKE_COST", "FAKE_U"):
            os.environ.pop(k, None)
        sys.path.insert(0, str(self.root / "tools"))
        import readcheck
        self.rc, self.rc_root = readcheck, readcheck.ROOT
        readcheck.ROOT = self.root
        spec = importlib.util.spec_from_file_location("wf_run_tok", self.root / "tools" / "run.py")
        self.m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.m)
        self.m.readcheck = readcheck
        self.m.LOG_ROOT = self.tmp / "logs"
        self.m.CLAUDE_CMD = [sys.executable, "-B", str(self.tmp / "fake.py")]
        self.r = self.m.Runner(argparse.Namespace(slug="t", model="m", effort="e", idea="", minutes="", until="all"))
        self.r.log = lambda msg: None

    def tearDown(self):
        self.rc.ROOT = self.rc_root
        sys.path.remove(str(self.root / "tools"))
        for k, v in self.env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        shutil.rmtree(self.root, ignore_errors=True)
        shutil.rmtree(self.tmp, ignore_errors=True)

    def calls(self):
        return [json.loads(l) for l in self.log.read_text(encoding="utf-8").splitlines()]


class SlimChild(RunnerBase):
    def test_child_flags_scope_and_memory(self):
        """P7/P9: no MCP, no skills, only the role's tools; auto-memory off; tools/, tests/, docs/ unreadable."""
        self.r.run_call("x", "checker", "TASK")
        a = self.calls()[0]
        for flag in ("--strict-mcp-config", "--disable-slash-commands", "Read(tools/**)", "Read(tests/**)", "Read(docs/**)"):
            self.assertIn(flag, a["args"])
        self.assertEqual(a["args"][a["args"].index("--tools") + 1], "Read,Write,Glob,Grep,Bash")
        self.assertIn("Bash(python -B -I tools/gate.py lint-report:*)", a["args"])
        self.assertEqual(a["mem_off"], "1")
        self.r.run_call("y", "writer", "TASK")
        w = self.calls()[1]
        self.assertEqual(w["args"][w["args"].index("--tools") + 1], "Read,Write,Edit,Glob,Grep,Bash")
        self.assertEqual([a for a in w["args"] if a.startswith("Bash(")], ["Bash(python -B -I tools/gate.py runtime:*)"])


class Quota(RunnerBase):
    """P2: quota windows from rate_limit_event; the next call is weighed before it starts."""

    def test_quota_is_recorded_per_call(self):
        self.r.run_call("x", "writer", "TASK")
        self.assertEqual(self.r.state["calls"][-1]["quota"]["five_hour"][0], 0.2)
        self.assertIn("five_hour", self.r.state["quota"]["windows"])

    def test_rate_prior_then_measured(self):
        self.assertEqual(self.r.quota_rate("five_hour"), self.m.QUOTA_RATE_PRIOR["five_hour"])
        r = int(time.time()) + 3600
        self.r.state["calls"] = [{"name": "a", "cost_usd": 1, "quota": {"five_hour": [0.10, r]}},
                                 {"name": "b", "cost_usd": 2, "quota": {"five_hour": [0.14, r]}},
                                 {"name": "c", "cost_usd": 2, "quota": {"five_hour": [0.18, r]}}]
        self.assertAlmostEqual(self.r.quota_rate("five_hour"), 0.02)     # 0.08 over $4 measured
        self.r.state["calls"][2]["quota"]["five_hour"][1] = r + 18000    # window reset between b and c: not a rise
        self.assertEqual(self.r.quota_rate("five_hour"), self.m.QUOTA_RATE_PRIOR["five_hour"])  # only $2 measured

    def test_cost_estimate_same_kind_then_prior(self):
        self.r.state["calls"] = [{"name": "write-ep01-05", "cost_usd": 3.2}, {"name": "write-ep06-10", "cost_usd": 4.1}]
        self.assertEqual(self.r.est_cost("write-ep11-15"), 4.1)
        self.assertEqual(self.r.est_cost("s7-script-qc"), 8.5)
        self.assertEqual(self.r.est_cost("s7-script-qc.load"), 2.0)

    def test_five_hour_waits_seven_day_stops_room_goes(self):
        now = time.time()
        self.r.state["quota"] = {"windows": {"five_hour": [0.92, now + 3000]}}
        with self.assertRaises(self.m.QuotaWait):
            self.r.quota_check("s7-script-qc")                # 0.92 + 8.5 × 0.014 ≥ 1
        self.r.quota_check("write-ep01-05.load")              # 0.92 + 2.0 × 0.014 < 1: fits
        self.r.state["quota"] = {"windows": {"seven_day": [0.995, now + 3 * 86400]}}
        with self.assertRaises(self.m.Stop):
            self.r.quota_check("write-ep01-05")
        self.r.state["quota"] = {"windows": {"five_hour": [0.99, now - 5]}}   # already reset
        self.r.quota_check("s7-script-qc")

    def test_refused_call_moves_logs_and_waits(self):
        os.environ["FAKE_MODE"] = "limit"
        with self.assertRaises(self.m.QuotaWait):
            self.r.run_call("write-ep06-10", "writer", "TASK")
        self.assertFalse((self.r.logs / "write-ep06-10.jsonl").exists())
        self.assertTrue(list(self.r.logs.glob("aborted_*/write-ep06-10.jsonl")))
        self.assertEqual(self.r.state["calls"][-1]["cost_usd"], 0.5)        # spent, and counted

    def test_go_sleeps_then_runs_on_and_gives_up_without_progress(self):
        slept, n = [], {"k": 0}
        self.m.SLEEP = slept.append

        def stages():
            n["k"] += 1
            if n["k"] == 1:
                raise self.m.QuotaWait(time.time() + 100, "five_hour full")
        self.r.stages = stages
        self.r.go()
        self.assertEqual(n["k"], 2)
        self.assertEqual(len(slept), 1)
        self.assertEqual(json.loads((self.r.logs / "status.json").read_text(encoding="utf-8"))["state"], "running")

        def never():
            raise self.m.QuotaWait(time.time() + 100, "five_hour full")
        self.r.stages = never
        with self.assertRaises(SystemExit):
            self.r.go()
        self.assertEqual(json.loads((self.r.logs / "status.json").read_text(encoding="utf-8"))["state"], "stopped")


class ResumeAfterQuota(RunnerBase):
    """Owner 07/12/2026 (P2): a quota wait or stop re-runs the unfinished stage without sending its finished calls again."""

    def stage(self, cut, r=None):
        r = r or self.r
        r.run_call("a", "writer", "TASK A")
        if cut:
            raise cut
        r.run_call("b", "writer", "TASK B")
        r.finish("st")

    def names(self):
        return [c["prompt"] for c in self.calls()]

    def test_wait_replays_the_stage_without_repeating_finished_calls(self):
        self.m.SLEEP = lambda s: None
        cuts = [self.m.QuotaWait(time.time() + 100, "five_hour full")]
        self.r.stages = lambda: self.stage(cuts.pop() if cuts else None)
        self.r.go()
        self.assertEqual(self.names(), ["TASK A", "TASK B"])
        self.assertEqual(self.r.state["since_mark"], {})
        self.assertFalse(self.r.state["replay"])
        self.assertTrue((self.r.logs / "a.jsonl").exists())

    def test_seven_day_stop_replays_on_the_owners_rerun(self):
        self.r.stages = lambda: self.stage(self.m.QuotaStop("seven_day full"))
        with self.assertRaises(SystemExit):
            self.r.go()
        r2 = self.m.Runner(self.r.a)
        r2.log = lambda msg: None
        r2.stages = lambda: self.stage(None, r2)
        r2.go()
        self.assertEqual(self.names(), ["TASK A", "TASK B"])

    def test_any_other_stop_redoes_the_stage_as_before(self):
        self.r.stages = lambda: self.stage(self.m.Stop("readcheck failed"))
        with self.assertRaises(SystemExit):
            self.r.go()
        self.assertEqual(self.r.state["since_mark"], {})
        self.r.stages = lambda: self.stage(None)
        self.r.go()
        self.assertEqual(self.names(), ["TASK A", "TASK A", "TASK B"])


class WaitStatus(RunnerBase):
    """Owner 07/12/2026 (P8): the background wait is silent until the run needs someone, then prints one line."""

    def status(self, state, pid):
        (self.r.logs / "status.json").write_text(json.dumps({"state": state, "pid": pid, "calls": 3, "cost_usd": 1.5}),
                                                encoding="utf-8")

    def wait(self, flips=()):
        flips, out = list(flips), io.StringIO()
        self.m.SLEEP = lambda s: self.status(*flips.pop(0))
        with contextlib.redirect_stdout(out):
            code = self.m.wait_status("t", every=0)
        return code, out.getvalue().strip().splitlines()

    def test_silent_while_running_or_waiting_then_one_line(self):
        self.status("running", os.getpid())
        code, lines = self.wait([("waiting", os.getpid()), ("running", os.getpid()), ("complete", os.getpid())])
        self.assertEqual(code, 0)
        self.assertEqual(len(lines), 1)
        self.assertIn("complete", lines[0])

    def test_stopped_and_dead_runner_wake_once(self):
        self.status("stopped", os.getpid())
        self.assertEqual(self.wait()[0], 3)
        p = subprocess.run([sys.executable, "-c", "import os; print(os.getpid())"], capture_output=True, text=True)
        self.status("running", int(p.stdout))
        code, lines = self.wait()
        self.assertEqual((code, len(lines)), (4, 1))

    def test_crash_does_not_leave_running(self):
        def boom(self_):
            self_.status("running")
            raise RuntimeError("boom")
        self.m.Runner.go = boom
        argv = sys.argv
        sys.argv = ["run.py", "t", "--idea", "x"]
        try:
            with self.assertRaises(RuntimeError):
                self.m.main()
        finally:
            sys.argv = argv
        st = json.loads((self.r.logs / "status.json").read_text(encoding="utf-8"))
        self.assertEqual(st["state"], "stopped")
        self.assertIn("boom", st["message"])


class StoryAndBase(RunnerBase):
    """P5/P6: story files preloaded with the genre files; batches fork one base session."""

    def story(self):
        p = self.root / "runs/t/02-episode-plan.md"
        p.write_text("| 1 | a | 1.0 | K1 |\n", encoding="utf-8")
        return [str(p.relative_to(self.root)).replace("\\", "/")]

    def test_story_is_preloaded_and_not_rechecked_after_the_writer_edits_it(self):
        st = self.story()
        os.environ["FAKE_EDIT"] = str(self.root / st[0])
        self.r.call("write-ep01-05", "writer", "TASK", need=self.NEED, story=st)
        pre = self.calls()[0]
        self.assertIn("02-episode-plan.md", pre["prompt"])
        self.assertTrue(self.calls()[-1]["prompt"].startswith("[RUNNER] Các file bắt buộc"))
        self.assertIn("TOÀN BỘ các tập", self.calls()[-1]["prompt"])
        self.assertTrue(self.r.state["read_coverage"]["write-ep01-05"]["ok"])   # need still verified after the task

    def test_batch_forks_the_base_and_reads_only_what_it_lacks(self):
        base = (self.r.run_call("write-base-1.load", "writer", self.m.preload_prompt("write-base-1", self.m.read_plan(self.NEED[:1]))),
                ["write-base-1.load"])
        os.environ["FAKE_COST"] = "0.05"
        self.r.call("write-ep01-05", "writer", "TASK", need=self.NEED, story=self.story(), base=base)
        load = self.calls()[1]
        self.assertTrue(load["fork"])
        self.assertEqual(load["resume"], base[0])
        self.assertNotIn("BATCONG_QUABAO_DNA", load["prompt"])          # already in the base: not read again
        self.assertIn("03-design-check.md", load["prompt"])
        self.assertIn("02-episode-plan.md", load["prompt"])
        self.assertEqual(self.r.state["chains"]["write-ep01-05"], ["write-base-1.load", "write-ep01-05.load", "write-ep01-05"])
        fk = [c for c in self.r.state["calls"] if c["name"] == "write-ep01-05.load"][0]
        self.assertAlmostEqual(fk["cost_usd"], 0.04)                     # fork total 0.05 includes the base's 0.01
        self.assertTrue(self.r.state["read_coverage"]["write-ep01-05"]["ok"])

    def test_write_base_is_reused_until_its_files_change(self):
        self.r.required_reads = lambda role, st: self.NEED[:1]
        b1 = self.r.write_base()
        self.assertEqual(self.r.write_base(), b1)
        p = self.root / self.NEED[0]
        orig = p.read_bytes()
        try:
            p.write_bytes(orig + b"\n")
            b2 = self.r.write_base()
        finally:
            p.write_bytes(orig)
        self.assertNotEqual(b2[1], b1[1])
        self.assertEqual(b2[1], ["write-base-2.load"])


class BaseIsPerFilm(RunnerBase):
    """Owner 07/12/2026 (P6): a film's write base, its forks and its logs never serve another film."""

    def test_two_films_build_and_fork_their_own_base(self):
        r2 = self.m.Runner(argparse.Namespace(slug="t2", model="m", effort="e", idea="", minutes="", until="all"))
        r2.log = lambda msg: None
        for r in (self.r, r2):
            (r.run / "input.md").write_text(f"IDEA of {r.slug}\n", encoding="utf-8")
            r.required_reads = lambda role, st: self.NEED[:1]
        b1, b2 = self.r.write_base(), r2.write_base()
        self.assertNotEqual(b1[0], b2[0])                              # two preload sessions, one per film
        self.assertNotEqual(self.r.state_p, r2.state_p)                # state under runs/<slug>/.runner/
        self.assertNotEqual(self.r.logs, r2.logs)                      # logs (readcheck chains) under LOG_ROOT/<slug>/
        pre = [c for c in self.calls() if c["preload"]]
        self.assertIn(str(self.r.run / "input.md"), pre[0]["prompt"])
        self.assertNotIn(str(r2.run), pre[0]["prompt"])
        self.assertIn(str(r2.run / "input.md"), pre[1]["prompt"])
        self.assertIn("Read(runs/t/**)", pre[1]["args"])               # the other film is unreadable
        self.r.call("write-ep01-05", "writer", "TASK", need=self.NEED[:1], base=b1)
        self.assertEqual(self.calls()[-2]["resume"], b1[0])            # the fork comes from this film's own base


class CostSplit(unittest.TestCase):
    """Owner 07/12/2026 (P10): finished, interrupted and orchestration cost apart."""

    def test_three_figures(self):
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
        import cost_report as C
        d = Path(tempfile.mkdtemp(prefix="wfcost-")) / "film"
        (d / "aborted_1").mkdir(parents=True)
        u = {"input_tokens": 0, "cache_read_input_tokens": 1_000_000, "cache_creation_input_tokens": 0, "output_tokens": 0}
        a = lambda i: json.dumps({"type": "assistant", "message": {"id": i, "usage": u, "content": []}})
        res = lambda err: json.dumps({"type": "result", "usage": u, "is_error": err, "duration_ms": 1})
        (d / "ok.jsonl").write_text(a("m1") + "\n" + res(False) + "\n", encoding="utf-8")
        (d / "failed.jsonl").write_text(a("m2") + "\n" + res(True) + "\n", encoding="utf-8")
        (d / "noresult.jsonl").write_text(a("m3") + "\n", encoding="utf-8")
        (d / "aborted_1" / "cut.jsonl").write_text(a("m4") + "\n", encoding="utf-8")
        outer = d.parent / "outer.jsonl"
        outer.write_text("\n".join([a("o1"), a("o1"), a("o2"), json.dumps({"type": "user", "message": {"content": "x"}})]),
                         encoding="utf-8")
        t = C.report(d, [str(outer)])["totals"]
        self.assertEqual((t["finished_calls"], t["finished_cost_usd"]), (1, 0.2))
        self.assertEqual((t["interrupted_calls"], t["interrupted_cost_usd"]), (3, 0.6))
        self.assertEqual((t["outer"]["requests"], t["outer"]["cost_usd"]), (2, 0.4))
        self.assertIn("phiên điều phối $0.4", C.markdown(C.report(d, [str(outer)])))
        self.assertIn("không đo", C.markdown(C.report(d)))
        shutil.rmtree(d.parent, ignore_errors=True)


class LintFix(RunnerBase):
    def test_lint_problems_get_one_resumed_turn_of_the_same_checker(self):
        outs = [(1, "  problem: R17: 'đã sửa' chưa đủ căn cứ: 'Trước:' …\nlint-report script-recheck: 1 problem(s)"),
                (0, "lint-report script-recheck: 0 problem(s)")]
        self.m.tool = lambda *a: outs.pop(0)
        seen = []
        self.r.run_call = lambda name, role, prompt, resume=None, fork=False: seen.append((name, role, resume, prompt)) or resume
        self.r.state["chains"] = {"s8c-script-scoped-2": ["s8c-script-scoped-2"]}
        sid = self.r.lint_fix("s8c-script-scoped-2", "sess-1", "script-recheck", "qc/script-recheck-2.md")
        self.assertEqual(sid, "sess-1")
        self.assertEqual([(n, r, s) for n, r, s, _ in seen], [("s8c-script-scoped-2-lint", "checker", "sess-1")])
        self.assertIn("'Trước:'", seen[0][3])
        self.assertEqual(self.r.state["chains"]["s8c-script-scoped-2"], ["s8c-script-scoped-2", "s8c-script-scoped-2-lint"])

    def test_clean_report_makes_no_call(self):
        self.m.tool = lambda *a: (0, "lint-report script-qc: 0 problem(s)")
        self.r.run_call = lambda *a, **k: self.fail("no call expected")
        self.assertEqual(self.r.lint_fix("s7-script-qc", "sess-1", "script-qc", "qc/script-qc.md"), "sess-1")

    def test_runtime_budget_goes_into_the_batch_prompt(self):
        (self.r.run / "runtime.md").write_text("# Runtime\n\n- Dự phóng 41.5\n- **XU HƯỚNG VƯỢT: …**\n\n## Ngân sách các tập còn lại (trần 40)\n\n| ep16 | 1.1 | 1.1 | 222 | 100 |\n", encoding="utf-8")
        t = self.r.runtime_budget()
        self.assertIn("XU HƯỚNG VƯỢT", t)
        self.assertIn("| ep16 | 1.1 | 1.1 | 222 | 100 |", t)
        (self.r.run / "runtime.md").write_text("# Runtime\n\n- Dự phóng 30\n", encoding="utf-8")
        self.assertEqual(self.r.runtime_budget(), "")


if __name__ == "__main__":
    unittest.main()
