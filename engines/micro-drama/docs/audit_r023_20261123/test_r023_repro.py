"""r023 audit: reproductions of the gate / runner failures seen in IDEA 23, plus valid flows that must keep opening.

Not part of the repo (owner asked for audit only). Uses the repo's own test helpers on temporary copies of the tree;
nothing in D:\\MICRO_DRAMA_WORKFLOW_DNA_DEV is written.

Group A asserts the DESIRED behaviour, so on today's code every A test is expected to FAIL (= bug reproduced).
Group B are valid flows (fix done properly, nothing changed) that must OPEN now and after any fix (no deadlock).

Run:  python -B -I <this file>
"""
import argparse
import importlib.util
import json
import shutil
import sys
import unittest
from pathlib import Path

REPO = Path(r"D:\MICRO_DRAMA_WORKFLOW_DNA_DEV")
sys.path.insert(0, str(REPO / "tests"))
import test_tools as T  # noqa: E402  (helpers only: copy_tree, run, report, EP1, EP2)

R1_MUST = ("R1", "1", "Ep1 sc1", "Câu của Vic mâu thuẫn con số. Hụt: G4", "phải sửa", "Sửa một câu. Tác dụng phụ: không", "—")
R1_FIXED = ("R1", "1", "Ep1 sc1", "Câu đã đổi", "đã sửa", "Phát hiện ở Ep1 → sửa ep01.md", "—")
R2_VERIFY = ("R2", "1", "toàn phim", "Ước lượng 43,3 phút so với đích 30–40", "cần xác minh",
             "Bằng chứng còn thiếu: quyết định của chủ dự án", "—")
R2_CLOSED_BY_NOTE = ("R2", "1", "toàn phim", "Quyết định của chủ dự án nay đã có: RUN-NOTES.md", "đã kiểm",
                     "Đã xác minh bằng quyết định của chủ dự án", "—")
R10_A = ("R10", "1", "toàn phim", "Thời lượng thật", "kiểm ở bước sau",
         "Phép kiểm: đo bản dựng. Tiêu chí: nằm trong đích 30–40. Vì sao bước này không đo được: chỉ có ở bản dựng", "dựng/video")
R10_B = ("R10", "1", "toàn phim", "Thời lượng thật", "kiểm ở bước sau",
         "Phép kiểm: đo bản dựng. Tiêu chí: khoảng 43 phút; lệch đáng kể thì báo. Vì sao bước này không đo được: chỉ có ở bản dựng",
         "dựng/video")


class Base(unittest.TestCase):
    def setUp(self):
        T.Gate.setUp(self)
        (self.run / "draft-1/episodes").mkdir(parents=True)
        for d in ("episodes", "draft-1/episodes"):
            (self.run / d / "ep01.md").write_text(T.EP1, encoding="utf-8")
            (self.run / d / "ep02.md").write_text(T.EP2, encoding="utf-8")
        (self.run / "input.md").write_text("IDEA: a widow keeps her water.\n", encoding="utf-8")
        (self.run / "00-intake.md").write_text("GENRE: BATCONG_QUABAO\nTARGET: 30-40\n", encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def w(self, name, text):
        (self.run / "qc" / name).write_text(text, encoding="utf-8")

    def seal(self, stage, name, rows, verdict="Đạt", n_open=0, **kw):
        prefix = "O" if stage.startswith("design") else "R"
        aux = not stage.endswith("recheck")
        self.w(name, T.report(rows, verdict, n_open, prefix=prefix, aux=aux, **kw))
        return T.run(self.root, "gate.py", "seal", str(self.run), stage, str(self.run / "qc" / name))

    def gate(self, fam):
        return T.run(self.root, "gate.py", "check", str(self.run), "--gate", fam)

    def edit(self, rel, text):
        p = self.run / rel
        p.write_text(p.read_text(encoding="utf-8") + text, encoding="utf-8")

    def design_ok(self):
        self.seal("design-check", "design-check.md", [])
        rc, out = self.gate("design")
        self.assertEqual(rc, 0, out)


class A_Reproductions(Base):
    def test_A1_design_edited_after_design_gate_is_sealed_into_script_gate_unread(self):
        """r023 step 8: writer synced 01-story-design.md / 02-episode-plan.md; no checker read them (logs:
        s8b-script-recheck Read only ep20, ep21); the script-recheck seal hashed them anyway and the script gate opened."""
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R1_MUST], "Sửa cục bộ", 1)
        self.edit("episodes/ep01.md", "\nVic: \"Gold for the spring, none for the men.\"\n")
        self.edit("01-story-design.md", "C10 t3: foreman throws the offer back (script fix R1)\n")   # step-8 design sync
        self.seal("script-recheck", "script-recheck-1.md", [R1_FIXED])
        rc, out = self.gate("script")
        self.assertEqual(rc, 1, "design changed after the design gate and nobody re-validated it, yet:\n" + out)

    def test_A2_runner_resume_deadlocks_on_stale_design_gate(self):
        """r023 17:57: resuming after the step-8 stop, checker_round('design') found the design gate stale, every design
        marker already .done, made no call and returned False → Stop 'owner decision needed'. Nothing can ever reopen it."""
        self.design_ok()
        m, r = load_runner(self.root)
        for n in ("design-check", "design-fix", "design-recheck"):
            r.finish(n)
        self.edit("02-episode-plan.md", "| 3 | a | b | c | d | 1.0 | — |\n")     # step-5 'Deviations' edit (card 05 allows it)
        calls = []
        r.call = lambda *a, **k: calls.append(a[0]) or "sid"
        ok = r.checker_round("design", "design_check", "03-design-check.md", "s3", "s4b", "04-design-fix.md", "fix", "")
        self.assertTrue(ok or calls, "runner returned False with no way forward (deadlock) and made no call")

    def test_A3_fixed_without_any_change(self):
        """'đã sửa' is accepted although no tracked file changed between the two seals."""
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R1_MUST], "Sửa cục bộ", 1)
        self.seal("script-recheck", "script-recheck-1.md", [R1_FIXED])   # nothing edited
        rc, out = self.gate("script")
        self.assertEqual(rc, 1, "'đã sửa' with no file changed opened the gate:\n" + out)

    def test_A4_owner_waiver_recorded_as_verified(self):
        """r023 R2: 'cần xác minh' closed as 'đã kiểm' on a note written by the orchestrator; run.json target untouched."""
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R2_VERIFY, R10_A], "Sửa cục bộ", 1)
        (self.run / "RUN-NOTES.md").write_text('QUYẾT ĐỊNH CỦA CHỦ DỰ ÁN: "Chấp nhận ~43 phút"\n', encoding="utf-8")
        self.seal("script-recheck", "script-recheck-1.md", [R2_CLOSED_BY_NOTE, R10_B])
        rc, out = self.gate("script")
        target = json.loads((self.run / "run.json").read_text(encoding="utf-8"))["target_minutes"]
        self.assertTrue(rc == 1 or target != "30-40",
                        f"waiver closed as 'đã kiểm' with no decision record; target still {target}:\n" + out)

    def test_A5_inputs_outside_the_tracked_set(self):
        """input.md (IDEA), 00-intake.md and run.json (target) can change after every seal without any gate noticing."""
        self.design_ok()
        (self.run / "input.md").write_text("IDEA: a widow sells her water.\n", encoding="utf-8")
        j = json.loads((self.run / "run.json").read_text(encoding="utf-8"))
        j["target_minutes"] = "45-60"
        (self.run / "run.json").write_text(json.dumps(j), encoding="utf-8")
        rc, out = self.gate("design")
        self.assertEqual(rc, 1, "IDEA and target changed after the design seal, gate still:\n" + out)

    def test_A6_criterion_of_handed_off_item_rewritten_silently(self):
        """r023 R10: the checker rewrote the criterion of a 'kiểm ở bước sau' item between seals; no trace in the gate."""
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R10_A])
        self.seal("script-recheck", "script-recheck-1.md", [R10_B])
        rc, out = self.gate("script")
        _, carry = T.run(self.root, "gate.py", "carry", str(self.run))
        self.assertIn("30–40", out + carry, "the original criterion vanished without a decision link:\n" + out + carry)


class B_ValidFlowsMustOpen(Base):
    def test_B1_design_fix_rechecked_opens(self):
        self.seal("design-check", "design-check.md", [("O1", "phải sửa")], "Sửa cục bộ", 1)
        self.edit("01-story-design.md", "fixed C3\n")
        self.seal("design-recheck", "design-recheck-1.md", [("O1", "1", "C3", "đã đổi", "đã sửa", "sửa C3", "—")])
        rc, out = self.gate("design")
        self.assertEqual(rc, 0, out)

    def test_B2_script_fix_in_episode_only_rechecked_opens(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R1_MUST], "Sửa cục bộ", 1)
        self.edit("episodes/ep01.md", "\nVic: \"Gold for the spring, none for the men.\"\n")
        self.seal("script-recheck", "script-recheck-1.md", [R1_FIXED])
        rc, out = self.gate("script")
        self.assertEqual(rc, 0, out)
        rc2, out2 = self.gate("script")
        self.assertEqual((rc, out), (rc2, out2), "check is not idempotent")

    def test_B3_runner_resume_with_nothing_changed_makes_no_call(self):
        self.design_ok()
        m, r = load_runner(self.root)
        for n in ("design-check", "design-fix", "design-recheck"):
            r.finish(n)
        calls = []
        r.call = lambda *a, **k: calls.append(a[0]) or "sid"
        ok = r.checker_round("design", "design_check", "03-design-check.md", "s3", "s4b", "04-design-fix.md", "fix", "")
        self.assertTrue(ok)
        self.assertEqual(calls, [])


def load_runner(root):
    spec = importlib.util.spec_from_file_location("wf_run_r023", root / "tools" / "run.py")
    m = importlib.util.module_from_spec(spec)
    sys.path.insert(0, str(root / "tools"))
    spec.loader.exec_module(m)
    m.LOG_ROOT = root / "_logs"
    return m, m.Runner(argparse.Namespace(slug="t", model="m", effort="e", idea="", minutes="", until="all"))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    unittest.main(verbosity=2)
