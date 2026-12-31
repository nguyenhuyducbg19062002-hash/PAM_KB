"""Multi-DNA roles, per-role stage loads, namespaced binding, and the special-mechanism profile (05/12/2026).

Run: python -B -I -m unittest discover -s tests -v   (from the workflow root)
Structure only: these tests say nothing about whether a DNA role was well chosen or a mechanism well exploited.
"""
import hashlib
import importlib
import importlib.util
import json
import shutil
import sys
import unittest
from pathlib import Path

from test_tools import REAL_ROOT, copy_tree, run   # helpers only (no TestCase is imported, so none runs twice)

ROLES = {"genre": "HE_THONG", "mechanics": 1, "performance_map": 1,
         "dna_roles": [{"id": "SINH_TON_TAN_THE", "role": "co-dominant"}, {"id": "TRUNG_SINH", "role": "supporting"},
                       {"id": "BATCONG_QUABAO", "role": "shell"}]}
PLAN_HEAD = ("| Ep | Cụm / lượt | Mở bằng | Thay đổi chính | Kết bằng | DNA (mục) | Cơ chế | Phút dự kiến | Cam kết (ID) |\n"
             "|---|---|---|---|---|---|---|---|---|\n")


def manifest(root, gid):
    return json.loads((root / "genres" / gid / "manifest.json").read_text(encoding="utf-8"))


def dna_lines(root, gid):
    m = manifest(root, gid)
    return set((root / "genres" / gid / m["files"]["dna"]["path"]).read_text(encoding="utf-8").splitlines())


class MultiDna(unittest.TestCase):
    def setUp(self):
        self.root = copy_tree()
        self.runp = self.root / "runs/t-multi"
        self.runp.mkdir(parents=True)
        self.set_json(ROLES)

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def set_json(self, j):
        (self.runp / "run.json").write_text(json.dumps(j), encoding="utf-8")

    def files(self, stage):
        rc, out = run(self.root, "dna.py", "stage-files", str(self.runp), stage)
        self.assertEqual(rc, 0, out)
        return [Path(l) for l in out.splitlines() if l.strip()]

    def plan(self, rows):
        (self.runp / "02-episode-plan.md").write_text("# plan\n\n## 2. Episode table\n\n" + PLAN_HEAD + "\n".join(rows)
                                                      + "\n\n## 3. Totals\n| a | b |\n", encoding="utf-8")

    def design(self, body):
        (self.runp / "01-story-design.md").write_text("# design\n\nSpecial mechanism: no — none\n\n## DNA\n" + body + "\n",
                                                     encoding="utf-8")

    # ---- roles ----
    def test_roles_from_run_json_main_first(self):
        rc, out = run(self.root, "dna.py", "roles", str(self.runp))
        self.assertEqual(rc, 0, out)
        self.assertEqual(out.split(), ["HE_THONG", "main", "SINH_TON_TAN_THE", "co-dominant", "TRUNG_SINH", "supporting",
                                       "BATCONG_QUABAO", "shell"])

    def test_roles_from_intake_with_alias_and_no_cap(self):
        (self.runp / "run.json").unlink()
        (self.runp / "00-intake.md").write_text(
            "GENRE: HE_THONG\nTARGET: 30-40\nDNA-ROLE: SINH_TON co-dominant\nDNA-ROLE: DI_NANG co-dominant\n"
            "DNA-ROLE: TRUNG_SINH supporting\n", encoding="utf-8")
        rc, out = run(self.root, "dna.py", "roles", str(self.runp))
        self.assertEqual(rc, 0, out)
        self.assertIn("SINH_TON_TAN_THE\tco-dominant", out)     # alias canonicalised
        self.assertIn("DI_NANG\tco-dominant", out)              # two co-dominant DNAs: no hard cap

    def test_alias_resolves(self):
        rc, out = run(self.root, "dna.py", "resolve", "SINH_TON")
        self.assertEqual(rc, 0, out)
        self.assertIn("SINH_TON_TAN_THE", out)

    # ---- loads by role and stage ----
    def test_design_loads_by_role_and_never_outside_the_table(self):
        fs = self.files("design")
        names = " ".join(str(f) for f in fs)
        self.assertIn("HE_THONG_DNA", names)                     # main: full text
        st = [f for f in fs if "SINH_TON_TAN_THE" in str(f)]
        self.assertTrue(any(f.name == "ADAPTER.md" for f in st) and any("DNA" in f.name and f.parent.name == "SINH_TON_TAN_THE"
                                                                       for f in st), names)   # co-dominant: full text + adapter
        ts = [f for f in fs if "TRUNG_SINH" in str(f)]
        self.assertEqual([f.name for f in ts], ["ADAPTER.md", "TRUNG_SINH.design.md"])   # supporting: adapter + one excerpt file
        self.assertEqual(ts[1].parent, self.runp / ".runner" / "dna")
        for other in ("BATCONG", "DI_NANG", "XUYEN_KHONG"):                              # shell and absent DNAs: nothing
            self.assertNotIn(other, names)

    def test_supporting_excerpt_is_verbatim_identity_and_tiers(self):
        self.files("design")
        text = (self.runp / ".runner/dna/TRUNG_SINH.design.md").read_text(encoding="utf-8")
        m = manifest(self.root, "TRUNG_SINH")
        self.assertIn("Mục: " + ", ".join(dict.fromkeys(m["identity"] + m["tier_summary"])), text)
        src = dna_lines(self.root, "TRUNG_SINH")
        body = text.split("\n\n", 1)[1]
        cut = [l for l in body.splitlines() if l.strip() and not l.startswith("=== ")]
        self.assertGreater(len(cut), 20)
        for l in cut:
            self.assertIn(l, src)                                # every line cut from the hashed original, unchanged

    def test_write_loads_no_full_text_of_other_dnas(self):
        fs = self.files("write")
        self.assertEqual([f.name for f in fs], ["ADAPTER.md"])   # main HE_THONG: adapter; the rest comes by bind
        self.assertIn("HE_THONG", str(fs[0]))

    def test_checks_read_full_text_of_main_and_co_dominant(self):
        for stage in ("design_check", "script_qc"):
            names = " ".join(str(f) for f in self.files(stage))
            self.assertIn("HE_THONG_DNA", names)
            self.assertIn("SINH_TON_TAN_THE_DNA", names.replace("SINH_TON_TAN_THE\\", "").replace("SINH_TON_TAN_THE/", ""))
            self.assertIn(f"TRUNG_SINH.{stage}.md", names)

    def test_use_profile_and_plan_reach_the_supporting_excerpt(self):
        m = manifest(self.root, "TRUNG_SINH")
        extra = next(r[0] for r in m["sections"]["index"] if r[0] not in m["identity"] + m["tier_summary"]
                     and r[0] not in ("TITLE", "HEAD", "END") and r[1] >= 1)
        self.design(f"DNA-USE: HE_THONG I.2\nDNA-USE: TRUNG_SINH {extra}\n")
        self.files("episode_plan")
        text = (self.runp / ".runner/dna/TRUNG_SINH.episode_plan.md").read_text(encoding="utf-8")
        self.assertIn(extra, next(l for l in text.splitlines() if l.startswith("Mục: ")))

    def test_unknown_use_id_stops(self):
        self.design("DNA-USE: TRUNG_SINH ZZ.9\n")
        rc, out = run(self.root, "dna.py", "stage-files", str(self.runp), "episode_plan")
        self.assertEqual(rc, 7, out)
        self.assertIn("ZZ.9", out)

    # ---- namespaced bind ----
    def test_bind_namespaced_ids_and_always_of_main_and_co_dominant(self):
        hs, st, ts = (manifest(self.root, g) for g in ("HE_THONG", "SINH_TON_TAN_THE", "TRUNG_SINH"))
        self.plan([f"| 1 | C1 | a | b | c | I.2, TRUNG_SINH:{ts['identity'][0]} | — | 1.5 | M1 |",
                   "| 2 | C1 | a | b | c | — | — | 1.5 | — |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "2")
        self.assertEqual(rc, 0, out)
        self.assertIn("HE_THONG, vai trò main", out)
        self.assertIn("SINH_TON_TAN_THE, vai trò co-dominant", out)
        self.assertIn("TRUNG_SINH, vai trò supporting", out)
        self.assertIn("Áp cho mọi tập: " + ", ".join("SINH_TON_TAN_THE:" + a for a in st["bind_always"]["write"]), out)
        self.assertIn(f"Ep1: TRUNG_SINH:{ts['identity'][0]}", out)
        self.assertIn("Áp cho mọi tập: (không)", out)            # supporting: no always-on sections

    def test_bind_pack_outside_roles_stops(self):
        self.plan(["| 1 | C1 | a | b | c | DI_NANG:I.1 | — | 1.5 | M1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "1")
        self.assertEqual(rc, 7, out)
        self.assertIn("DI_NANG", out)

    def test_one_dna_bind_has_no_role_suffix(self):
        self.set_json({"genre": "BATCONG_QUABAO"})
        self.plan(["| 1 | C1 | a | b | c | 2.4 | — | 1.5 | M1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "1")
        self.assertEqual(rc, 0, out)
        self.assertNotIn("vai trò", out)

    # ---- gate, catalog, packs ----
    def test_seal_inputs_unchanged_for_one_dna_and_include_roles_for_many(self):
        sys.path.insert(0, str(self.root / "tools"))
        try:
            gate = importlib.reload(importlib.import_module("gate"))
            self.set_json({"genre": "BATCONG_QUABAO", "dna_files": {"dna": {"sha256": "ab"}}})
            one = gate.pseudo_values(self.runp)[gate.PSEUDO_DNA]
            self.assertEqual(one, "genre: BATCONG_QUABAO\ndna: ab\n")
            self.set_json(ROLES)
            many = gate.pseudo_values(self.runp)[gate.PSEUDO_DNA]
            self.assertIn("role: SINH_TON_TAN_THE co-dominant", many)
            self.assertIn("role: BATCONG_QUABAO shell", many)
        finally:
            sys.path.pop(0)

    # ---- DNA-USE must reach the writer (P4 fix 05/12/2026) ----
    def use_case(self, column):
        self.design("DNA-USE: HE_THONG A3 C1 I.3\nDNA-USE: TRUNG_SINH R4 TANG2 R8 I.3\n")
        self.plan([f"| 1 | C1 | a | b | c | {column} | — | 1.5 | — |"])
        return run(self.root, "dna.py", "lint-use", str(self.runp))

    def test_lint_use_reports_ids_no_episode_carries(self):
        rc, out = self.use_case("A3, TRUNG_SINH:A2")
        self.assertEqual(rc, 8, out)
        line = next(l for l in out.splitlines() if "TRUNG_SINH (supporting)" in l)
        self.assertIn("TRUNG_SINH:R4", line)
        self.assertIn("TRUNG_SINH:R8", line)        # a supporting DNA gets no bind_always: R8 must be placed
        self.assertNotIn("TANG2", line)              # parent of a placed child (A2) reaches the writer
        self.assertNotIn("I.3", out)                 # identity sections serve the role decision only
        self.assertNotIn("HE_THONG (main)", out)     # A3 placed; C1 inside TANG1 of the main DNA's bind_always

    def test_lint_use_ok_when_placed_and_old_runs_exempt(self):
        rc, out = self.use_case("A3, TRUNG_SINH:A2, TRUNG_SINH:R4 TRUNG_SINH:R8")
        self.assertEqual(rc, 0, out)
        self.assertIn("OK", out)
        self.set_json({k: v for k, v in ROLES.items() if k != "mechanics"})
        rc, out = self.use_case("")
        self.assertEqual(rc, 0, out)

    def test_gate_closes_on_dna_use_coverage(self):
        self.use_case("A3")
        sys.path.insert(0, str(self.root / "tools"))
        try:
            for name in ("dna", "mechanics"):       # modules cached by another test point at a deleted temp tree
                importlib.reload(importlib.import_module(name))
            gate = importlib.reload(importlib.import_module("gate"))
            reasons = gate.mechanics_reasons(self.runp)
            self.assertTrue(any(r.startswith("DNA-USE: ") and "TRUNG_SINH:R4" in r for r in reasons), reasons)
        finally:
            sys.path.pop(0)

    def test_map_items_are_in_scope_of_the_map_file(self):
        sys.path.insert(0, str(self.root / "tools"))
        try:
            gate = importlib.reload(importlib.import_module("gate"))
            tracked = {"episodes/ep05.md": 1, "performance/ep05.md": 1, "episodes/ep06.md": 1}
            self.assertEqual(gate.scope_keys({"where": "Ep5 Sc3 Map beat 1"}, {}, tracked, "script"),
                             ["episodes/ep05.md", "performance/ep05.md"])
            self.assertEqual(gate.scope_keys({"where": "Ep5 Sc3"}, {}, tracked, "script"), ["episodes/ep05.md"])
        finally:
            sys.path.pop(0)

    def test_header_items_are_in_scope_of_the_header(self):
        # r041: a header finding citing episodes as evidence must still count a change to script-header.md
        sys.path.insert(0, str(self.root / "tools"))
        try:
            gate = importlib.reload(importlib.import_module("gate"))
            tracked = {"episodes/ep01.md": 1, "script-header.md": 1}
            self.assertEqual(gate.scope_keys({"where": "script-header.md; Ep1 sc3"}, {}, tracked, "script"),
                             ["episodes/ep01.md", "script-header.md"])
            self.assertEqual(gate.scope_keys({"where": "Ep1 sc3"}, {}, tracked, "script"), ["episodes/ep01.md"])
        finally:
            sys.path.pop(0)

    def test_recheck_gets_only_its_own_fix_log_part(self):
        sys.path.insert(0, str(self.root / "tools"))
        try:
            spec = importlib.util.spec_from_file_location("wf_run_fixlog", self.root / "tools" / "run.py")
            m = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(m)
            (self.runp / "FIX-LOG.md").write_text("# FIX-LOG\n\n## Thiết kế\n- O1 fixed\n\n## Kịch bản\n- R1 fixed\n",
                                                  encoding="utf-8")
            self.assertEqual(m.fixlog_part(self.runp, "design"), "## Thiết kế\n- O1 fixed")
            self.assertEqual(m.fixlog_part(self.runp, "script"), "## Kịch bản\n- R1 fixed")
            (self.runp / "FIX-LOG.md").write_text("no headings\n", encoding="utf-8")
            self.assertEqual(m.fixlog_part(self.runp, "script"), "no headings\n")   # unknown layout: whole file
        finally:
            sys.path.pop(0)

    def test_catalog_and_identity(self):
        rc, out = run(self.root, "dna.py", "catalog")
        self.assertEqual(rc, 0, out)
        for g in ("BATCONG_QUABAO", "HE_THONG", "DI_NANG", "SINH_TON_TAN_THE", "XUYEN_KHONG", "TRUNG_SINH", "TINH_CAM"):
            self.assertIn(g, out)
        self.assertLess(len(out.encode("utf-8")), 20000)          # catalog stays a short recognition list (~14 KB, 05/12)
        rc, out = run(self.root, "dna.py", "identity", "XUYEN_KHONG")
        self.assertEqual(rc, 0, out)
        src = dna_lines(self.root, "XUYEN_KHONG")
        cut = [l for l in out.splitlines() if l.strip() and not l.startswith(("=== ", "#"))]
        self.assertTrue(cut and all(l in src for l in cut))

    def test_new_packs_hash_and_index(self):
        for g in ("HE_THONG", "DI_NANG", "SINH_TON_TAN_THE", "XUYEN_KHONG", "TRUNG_SINH"):
            rc, out = run(self.root, "dna.py", "resolve", g)
            self.assertEqual(rc, 0, out)
            m = manifest(self.root, g)
            p = REAL_ROOT / "genres" / g / m["files"]["dna"]["path"]
            self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(), m["files"]["dna"]["sha256"])
            rc, out = run(self.root, "dna.py", "index", str(p))
            self.assertEqual(rc, 0, out)
            self.assertEqual(json.loads(out), m["sections"]["index"], g)   # manifest index is the generator's output

    def test_lint_shared_covers_six_packs(self):
        rc, out = run(self.root, "dna.py", "lint-shared")
        self.assertEqual(rc, 0, out)
        self.assertIn("6 DNA", out)

    def test_design_fix_loads_design_files_when_fix_load_is_lighter(self):
        spec = importlib.util.spec_from_file_location("run_fixfiles", self.root / "tools/run.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        import types
        fake = types.SimpleNamespace(rel="runs/t-multi", run=self.runp, state={"genre": "HE_THONG"})
        fake.stage_files = lambda s: mod.Runner.stage_files(fake, s)
        self.assertEqual(mod.Runner.fix_files(fake, "design"), "design")    # HE_THONG: fix = adapter only
        self.assertEqual(mod.Runner.fix_files(fake, "script"), "fix")       # script fix: adapter + bind, as designed
        self.set_json({"genre": "BATCONG_QUABAO"})
        fake.state["genre"] = "BATCONG_QUABAO"
        self.assertEqual(mod.Runner.fix_files(fake, "design"), "fix")       # BC-QB: same files, prompt unchanged

    def test_runner_header_one_dna_unchanged_shape(self):
        """One DNA: the header keeps the one-DNA wording; several: roles and namespaced ids are announced."""
        spec = importlib.util.spec_from_file_location("run_mdna", self.root / "tools/run.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        import types
        fake = types.SimpleNamespace(rel="runs/t-multi", run=self.runp, state={"genre": "HE_THONG"})
        fake.stage_files = lambda s: mod.Runner.stage_files(fake, s)
        fake.roles = lambda: mod.Runner.roles(fake)
        h = mod.Runner.header(fake, "1", "writer", "design")
        self.assertIn("SINH_TON_TAN_THE: co-dominant", h)
        self.assertIn(".runner/dna/TRUNG_SINH.design.md", h)
        self.assertNotIn("genres/BATCONG", h)                    # shell: named, never loaded
        self.set_json({"genre": "BATCONG_QUABAO"})
        fake.state["genre"] = "BATCONG_QUABAO"
        h = mod.Runner.header(fake, "1", "writer", "design")
        self.assertIn("Thể loại: BATCONG_QUABAO. File thể loại phải đọc TOÀN VĂN", h)
        self.assertNotIn("vai trò", h)


MECH = """# Mechanics — test

## M1 — The Ledger
**Function.** Shows debts.
### Capabilities
| ID | Capability | Trigger | Output | Visible sign | Status | Seeded | Revealed |
|---|---|---|---|---|---|---|---|
| M1.K1 | Read debt | touch | number | glow | shown | Ep1 | Ep1 |
| M1.K2 | Rewrite debt | blood | change | red ink | hidden | Ep2 | Ep4 |
| M1.K3 | Unknown limit | — | — | — | open | — | — |
### Roadmap
| ID | Stage | Unlocked by | What opens | Ep |
|---|---|---|---|---|
| M1.S1 | second page | sacrifice | K2 | 4 |

## Exploitation map
| ID | Use / application | Mechanism | Viewer expects / feels | Seeded | Payoff | New vs earlier uses |
|---|---|---|---|---|---|---|
| X1 | expose the uncle | M1.K1 | glee | Ep1 | Ep2 | first |
| X2 | erase the debt | M1.K2 | awe | Ep3 | Ep4 | bigger |
"""


class Mechanics(unittest.TestCase):
    def setUp(self):
        self.root = copy_tree()
        self.runp = self.root / "runs/t-mech"
        self.runp.mkdir(parents=True)
        (self.runp / "run.json").write_text(json.dumps({"genre": "BATCONG_QUABAO", "mechanics": 1}), encoding="utf-8")
        (self.runp / "01-story-design.md").write_text("# d\n\nSpecial mechanism: yes — a ledger\n", encoding="utf-8")
        (self.runp / "mechanics.md").write_text(MECH, encoding="utf-8")
        self.plan()

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def plan(self, col4="M1.K2, X2"):
        (self.runp / "02-episode-plan.md").write_text(
            "# p\n\n" + PLAN_HEAD + "| 1 | C1 | a | b | c | 2.4 | M1.K1 | 1.5 | M1 |\n| 2 | C1 | a | b | c | — | X1 | 1.5 | — |\n"
            "| 3 | C2 | a | b | c | — | — | 1.5 | — |\n" f"| 4 | C2 | a | b | c | — | {col4} | 1.5 | — |\n", encoding="utf-8")

    def edit(self, old, new, f="mechanics.md"):
        p = self.runp / f
        t = p.read_text(encoding="utf-8")
        self.assertIn(old, t)
        p.write_text(t.replace(old, new, 1), encoding="utf-8")

    def lint(self):
        return run(self.root, "mechanics.py", "lint", str(self.runp))

    def assertProblem(self, needle):
        rc, out = self.lint()
        self.assertEqual(rc, 1, out)
        self.assertIn(needle, out)

    def test_clean_profile(self):
        rc, out = self.lint()
        self.assertEqual(rc, 0, out)
        self.assertIn("OK", out)
        rc, out = run(self.root, "mechanics.py", "ids", str(self.runp))
        self.assertEqual(rc, 0, out)
        for i in ("M1", "M1.K1", "M1.K3", "M1.S1", "X1", "X2"):
            self.assertIn(i + "\t", out)

    def test_old_run_is_not_checked(self):
        (self.runp / "run.json").write_text(json.dumps({"genre": "BATCONG_QUABAO"}), encoding="utf-8")
        (self.runp / "mechanics.md").write_text("garbage", encoding="utf-8")
        rc, out = self.lint()
        self.assertEqual(rc, 0, out)
        self.assertIn("không kiểm", out)

    def test_declaration_must_match_file(self):
        self.edit("Special mechanism: yes", "Special mechanism: no", "01-story-design.md")
        self.assertProblem("Special mechanism: no")
        (self.runp / "mechanics.md").unlink()
        rc, out = self.lint()
        self.assertEqual(rc, 0, out)                              # no + no file: fine (02 has no Cơ chế ids then)
        self.edit("Special mechanism: no", "Special mechanism: yes", "01-story-design.md")
        self.assertProblem("không có mechanics.md")
        (self.runp / "01-story-design.md").write_text("# d\n", encoding="utf-8")
        self.assertProblem("thiếu dòng 'Special mechanism")

    def test_hidden_needs_seed_before_reveal(self):
        self.edit("| hidden | Ep2 | Ep4 |", "| hidden | Ep4 | Ep4 |")
        self.assertProblem("M1.K2 hidden, lộ ở Ep4")
        self.edit("| hidden | Ep4 | Ep4 |", "| hidden | Ep2 | — |")
        self.assertProblem("M1.K2 hidden nhưng không ghi tập lộ")

    def test_bad_status(self):
        self.edit("| open |", "| maybe |")
        self.assertProblem("chỉ dùng shown / hidden / open")

    def test_exploitation_entries(self):
        self.edit("| shown | Ep1 | Ep1 |", "| shown | Ep2 | Ep2 |")
        self.edit("| glee | Ep1 | Ep2 |", "| glee | Ep1 | Ep1 |")
        self.assertProblem("X1 dùng M1.K1 ở Ep1, trước tập M1.K1 được gieo/lộ (Ep2)")
        self.edit("| glee | Ep1 | Ep1 |", "| glee | Ep1 | Ep2 |")
        self.edit("| X2 | erase the debt | M1.K2 | awe | Ep3 | Ep4 |", "| X2 | erase the debt | M1.K2 | awe | Ep3 | Ep3 |")
        rc, out = self.lint()                                     # used on screen before its reveal (seeded Ep2): a twist, allowed
        self.assertEqual(rc, 0, out)
        self.edit("| Ep3 | Ep3 |", "| Ep4 | Ep3 |")
        self.assertProblem("X2 trả ở Ep3 trước khi gieo")
        self.edit("| awe | Ep4 | Ep3 |", "| awe | Ep3 | — |")
        self.assertProblem("X2 không ghi tập trả")
        self.edit("| M1.K2 | awe |", "| M2.K1 | awe |")
        self.assertProblem("X2 trỏ tới M2.K1, chưa định nghĩa")

    def test_episode_out_of_range(self):
        self.edit("| Ep3 | Ep4 | bigger |", "| Ep3 | Ep9 | bigger |")
        self.assertProblem("Ep9 không có trong bảng tập")

    def test_plan_column_rules(self):
        self.plan(col4="M1.K2")
        self.assertProblem("X2 (bản đồ khai thác) không nằm ở tập nào")
        self.plan(col4="M1.K2, X2, M1.K7")
        self.assertProblem("Ep4 cột `Cơ chế` có M1.K7, chưa định nghĩa")
        (self.runp / "02-episode-plan.md").write_text(
            "| Ep | Cụm | Phút dự kiến | Cam kết |\n|---|---|---|---|\n| 1 | C1 | 1.5 | M1 |\n", encoding="utf-8")
        self.assertProblem("không có cột `Cơ chế`")

    def test_required_sections(self):
        self.edit("## Exploitation map", "## Uses")
        self.assertProblem("thiếu '## Exploitation map'")
        (self.runp / "mechanics.md").write_text("# m\n\n## Exploitation map\n", encoding="utf-8")
        self.assertProblem("không có mục '## M1")

    def test_duplicate_and_orphan_ids(self):
        self.edit("| M1.K3 | Unknown limit |", "| M1.K1 | Unknown limit |")
        self.assertProblem("M1.K1 defined twice")
        self.edit("| M1.K1 | Unknown limit |", "| M2.K1 | Unknown limit |")
        self.assertProblem("M2.K1 belongs to M2")

    def test_planned_minutes_still_read_with_mechanics_column(self):
        sys.path.insert(0, str(self.root / "tools"))
        try:
            gate = importlib.reload(importlib.import_module("gate"))
            self.assertEqual(gate.planned_minutes(self.runp), {1: 1.5, 2: 1.5, 3: 1.5, 4: 1.5})
            self.assertTrue(any(r.startswith("Mechanics: ") for r in gate.mechanics_reasons(self.runp)) is False)
            self.plan(col4="M1.K2")
            self.assertTrue(any(r.startswith("Mechanics: ") for r in gate.mechanics_reasons(self.runp)))
        finally:
            sys.path.pop(0)


class PerfMapMechTag(unittest.TestCase):
    """Performance Map Basis `[mech: id]` resolves against mechanics.md."""

    def setUp(self):
        self.root = copy_tree()
        self.run = self.root / "runs/pm"
        shutil.copytree(REAL_ROOT / "tests/fixtures/perfmap10", self.run)
        (self.run / "mechanics.md").write_text(MECH, encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def basis(self, tag):
        p = self.run / "performance/ep14.md"
        t = p.read_text(encoding="utf-8")
        p.write_text(t.replace('[design: "Neither he nor the viewer knows what that means."] [creative]',
                               f'[design: "Neither he nor the viewer knows what that means."] {tag}', 1), encoding="utf-8")
        return run(self.root, "perfmap.py", "lint", str(self.run))

    def test_known_id_passes(self):
        rc, out = self.basis("[mech: M1.K2]")
        self.assertEqual(rc, 0, out)

    def test_unknown_id_fails(self):
        rc, out = self.basis("[mech: M1.K9]")
        self.assertEqual(rc, 1, out)
        self.assertIn("[mech: M1.K9]", out)


class CostReport(unittest.TestCase):
    def test_counts_tokens_peak_and_genre_reads(self):
        import tempfile
        d = Path(tempfile.mkdtemp(prefix="wfcost-"))
        try:
            ev = [{"type": "assistant", "message": {"usage": {"input_tokens": 5, "cache_read_input_tokens": 100,
                                                              "cache_creation_input_tokens": 50},
                                                    "content": [{"type": "tool_use", "id": "a", "name": "Read",
                                                                 "input": {"file_path": r"D:\W\genres\HE_THONG\ADAPTER.md"}},
                                                                {"type": "tool_use", "id": "b", "name": "Read",
                                                                 "input": {"file_path": r"D:\W\runs\x\.runner\dna\TRUNG_SINH.design.md"}},
                                                                {"type": "tool_use", "id": "c", "name": "Read",
                                                                 "input": {"file_path": r"D:\W\runs\x\01-story-design.md"}}]}},
                  {"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "a", "content": "x" * 40},
                                                           {"type": "tool_result", "tool_use_id": "b",
                                                            "content": [{"type": "text", "text": "y" * 7}]},
                                                           {"type": "tool_result", "tool_use_id": "c", "content": "z" * 99}]}},
                  {"type": "assistant", "message": {"usage": {"input_tokens": 1, "cache_read_input_tokens": 400,
                                                              "cache_creation_input_tokens": 0}, "content": []}},
                  {"type": "result", "total_cost_usd": 1.5, "duration_ms": 120000,
                   "usage": {"input_tokens": 6, "cache_read_input_tokens": 500, "cache_creation_input_tokens": 50,
                             "output_tokens": 30}}]
            (d / "s1-design.jsonl").write_text("\n".join(json.dumps(e) for e in ev), encoding="utf-8")
            (d / "s1-design.prompt.txt").write_text("head\n## Đoạn DNA gắn với các tập này\nabc", encoding="utf-8")
            rc, out = run(REAL_ROOT, "cost_report.py", str(d), "--json")
            self.assertEqual(rc, 0, out)
            r = json.loads(out)
            self.assertEqual(r["totals"]["max_peak_context"], 401)
            self.assertEqual(r["totals"]["tokens_all"], 586)
            # P10: priced from the call's own requests (6×4 + 500×0.2 + 50×8 + 30×20 per million), not total_cost_usd
            self.assertEqual(r["calls"][0]["cost_usd"], 0.001124)
            self.assertEqual(r["dna_files"], {"genres/HE_THONG/ADAPTER.md": {"calls": 1, "bytes": 40},
                                              ".runner/dna/TRUNG_SINH.design.md": {"calls": 1, "bytes": 7}})
            self.assertEqual(r["totals"]["bound_dna_bytes"], len("## Đoạn DNA gắn với các tập này\nabc".encode("utf-8")))
        finally:
            shutil.rmtree(d, ignore_errors=True)

    def test_resume_fork_and_cut_calls_cost_their_own_requests(self):
        # total_cost_usd is cumulative over a session (and a fork starts with its parent's total): each call is priced
        # from its own requests; a call cut by a limit (aborted_*/, no result) is priced from the streamed requests
        import os
        import tempfile
        d = Path(tempfile.mkdtemp(prefix="wfcost-"))
        try:
            for i, (name, sid, total, cw) in enumerate((("s3-check", "A", 2.0, 250_000), ("s4b-recheck", "A", 5.0, 375_000),
                                                        ("write-ep01", "B", 1.25, 156_250), ("s4c-scoped", "A", 5.5, 62_500))):
                ev = {"type": "result", "session_id": sid, "total_cost_usd": total, "duration_ms": 60000,
                      "usage": {"cache_creation_input_tokens": cw}}
                f = d / f"{name}.jsonl"
                f.write_text(json.dumps(ev), encoding="utf-8")
                os.utime(f, (1_000_000 + i, 1_000_000 + i))
            (d / "aborted_1").mkdir()
            cut = [{"type": "assistant", "message": {"id": "m1", "usage": {"cache_read_input_tokens": 1_000_000}, "content": []}},
                   {"type": "assistant", "message": {"id": "m1", "usage": {"cache_read_input_tokens": 1_000_000}, "content": []}},
                   {"type": "rate_limit_event", "rate_limit_info": {"status": "rejected",
                    "unifiedWindows": {"five_hour": {"utilization": 1, "resetsAt": 9}}}}]
            f = d / "aborted_1" / "write-ep06.jsonl"
            f.write_text(chr(10).join(json.dumps(e) for e in cut), encoding="utf-8")
            os.utime(f, (1_000_010, 1_000_010))
            rc, out = run(REAL_ROOT, "cost_report.py", str(d), "--json")
            self.assertEqual(rc, 0, out)
            r = json.loads(out)
            self.assertEqual([c["cost_usd"] for c in r["calls"]], [2.0, 3.0, 1.25, 0.5, 0.2])
            self.assertEqual(r["totals"]["cost_usd"], 6.95)
            self.assertEqual((r["totals"]["aborted_calls"], r["totals"]["aborted_cost_usd"]), (1, 0.2))
        finally:
            shutil.rmtree(d, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
