"""DNA V2 on the design side: versioned manifests, stage and role views, ANTI-DEFAULTS after the draft, the three gates and
the fingerprint portfolio (A5), and the script side (A6), 16/12/2026.

Run: python -B -I -X utf8 -m unittest discover -s tests -v   (from the workflow root)
Structure only. V2.1 is the library in use since 20/12/2026; V2.0 and V1 stay for the films that recorded them.
"""
import hashlib
import importlib.util
import json
import shutil
import sys
import types
import unittest
from pathlib import Path

from test_tools import REAL_ROOT, V1_INDEX, copy_tree, run

V20 = REAL_ROOT / "genres/V2"
V2 = REAL_ROOT / "genres/V2.1"                     # the packs in use
NAMES = ("BATCONG_QUABAO", "HE_THONG", "DI_NANG", "SINH_TON_TAN_THE", "XUYEN_KHONG", "TRUNG_SINH")


def v2_tree():
    """A copy of the workflow with the library as it is in use: the index names the six V2.1 DNAs."""
    return copy_tree(v1=False)


class V2Case(unittest.TestCase):
    def setUp(self):
        self.root = v2_tree()
        self.runp = self.root / "runs/r900-film"
        self.runp.mkdir(parents=True)

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def film(self, main, *others):
        (self.runp / "run.json").write_text(json.dumps(
            {"genre": main, "mechanics": 1, "dna_roles": [{"id": g, "role": r} for g, r in others]}), encoding="utf-8")

    def dna(self, *args, rc=0):
        got, out = run(self.root, "dna.py", *[str(a) for a in args])
        self.assertEqual(got, rc, out)
        return out

    def files(self, stage, rc=0):
        out = self.dna("stage-files", self.runp, stage, rc=rc)
        return [Path(l) for l in out.splitlines() if l.strip()] if rc == 0 else out

    def man(self, gid):
        return self.root / "genres/V2.1" / gid / "manifest.json"

    def text(self, gid, *ids):
        """The sections of the real draft, cut here by the manifest's own numbers."""
        m = json.loads((V2 / gid / "manifest.json").read_text(encoding="utf-8"))
        lines = (V2 / gid / m["files"]["dna"]["path"]).read_text(encoding="utf-8").splitlines()
        return ["\n".join(lines[a - 1:b]) for i in ids for s, a, b, _ in m["sections"]["index"] if s == i]

    def candidates(self, n=3):
        (self.runp / "candidates.md").write_text("\n".join(
            f"## {i}\nStory Engine: engine {i}\nClimax Action: act {i}\nVictory Mechanism: win {i}\n" for i in range(n)), encoding="utf-8")

    def runner(self, **state):
        spec = importlib.util.spec_from_file_location("run_v2", self.root / "tools/run.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        fake = types.SimpleNamespace(rel="runs/r900-film", run=self.runp, state=state, ROOT=self.root)
        for name in ("stage_files", "roles", "dna_lines", "source_idea", "source_owner", "fingerprint_lines"):
            setattr(fake, name, types.MethodType(getattr(mod.Runner, name), fake))
        return mod, fake


class Loader(V2Case):
    def test_the_six_are_in_use_with_their_hashes_and_ranges(self):
        index = (REAL_ROOT / "genres/DNA INDEX.md").read_text(encoding="utf-8")
        for gid in NAMES:
            m = json.loads((V2 / gid / "manifest.json").read_text(encoding="utf-8"))
            v1 = json.loads((REAL_ROOT / "genres" / gid / "manifest.json").read_text(encoding="utf-8"))
            self.assertTrue(m["approved"], gid)
            v20 = json.loads((V20 / gid / "manifest.json").read_text(encoding="utf-8"))
            self.assertIn(f"| 2.1 | V2.1/{gid}/{gid}_V2.1.md |", index)
            self.assertEqual(m["shared_lint_terms"], v1["shared_lint_terms"], gid)     # lint-shared keeps its words
            self.assertEqual(m["derived_from"]["sha256"], v20["files"]["dna"]["sha256"], gid)
            self.assertEqual(hashlib.sha256((V20 / gid / v20["files"]["dna"]["path"]).read_bytes()).hexdigest(),
                             v20["files"]["dna"]["sha256"], gid)                       # V2.0 untouched beside it
            self.assertEqual((list(m["files"]), "DIRECTOR" in m["stage_views"]), (["dna"], False), gid)
            for f in m["files"].values():
                self.assertEqual(hashlib.sha256((V2 / gid / f["path"]).read_bytes()).hexdigest(), f["sha256"], gid)
            self.dna("resolve", gid)                 # hash, headings, ranges, view ids and limits of the copy: all clean

    def test_wrong_hash_or_range_stops(self):
        f = self.man("HE_THONG")
        good = f.read_text(encoding="utf-8")
        for what in ("hash", "range", "limit"):
            m = json.loads(good)
            if what == "hash":
                m["files"]["dna"]["sha256"] = "0" * 64
            elif what == "range":
                m["sections"]["index"][2][2] -= 1
            else:
                m["role_views"]["supporting"]["max_chars"] = 10
            f.write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
            got, out = run(self.root, "dna.py", "resolve", "HE_THONG")
            self.assertNotEqual(got, 0, what)

    def test_unapproved_v2_is_refused(self):
        m = json.loads(self.man("HE_THONG").read_text(encoding="utf-8"))
        m["approved"] = False
        self.man("HE_THONG").write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
        self.film("HE_THONG")
        self.assertIn("NOT APPROVED", self.files("design", rc=5))

    def test_stage_views_are_verbatim_and_separate(self):
        self.film("TRUNG_SINH")
        core, anti = self.text("TRUNG_SINH", "1", "3"), self.text("TRUNG_SINH", "4")[0]
        fs = self.files("design")
        self.assertEqual([f.name for f in fs], ["TRUNG_SINH.design.core.md"])
        got = fs[0].read_text(encoding="utf-8")
        for part in core:
            self.assertIn(part.strip(), got)
        self.assertNotIn(anti.splitlines()[0], got)
        self.assertEqual(self.files("episode_plan"), [])
        fs = self.files("design_check")
        self.assertEqual([f.name for f in fs], ["TRUNG_SINH.design_check.core.md", "TRUNG_SINH.design_check.anti.md"])
        self.assertIn(anti.strip(), fs[1].read_text(encoding="utf-8"))
        fs = self.files("intake")
        self.assertIn(self.text("TRUNG_SINH", "2")[0].strip(), fs[0].read_text(encoding="utf-8"))

    def test_from_step_five_only_the_main_dna_and_only_its_view(self):
        self.film("TRUNG_SINH", ("HE_THONG", "co-dominant"), ("DI_NANG", "supporting"))
        want = {"write": ("3.4", "3.5"), "fix": ("3.4", "3.5"), "script_qc": ("1", "3")}
        for stage, ids in want.items():
            fs = self.files(stage)
            self.assertEqual([f.name for f in fs], [f"TRUNG_SINH.{'write' if stage == 'fix' else stage}.core.md"])
            got = fs[0].read_text(encoding="utf-8")
            for part in self.text("TRUNG_SINH", *ids):
                self.assertIn(part.strip(), got)
            self.assertNotIn(self.text("TRUNG_SINH", "4")[0].splitlines()[0], got)      # never ANTI-DEFAULTS
        self.film("NONE", ("DI_NANG", "supporting"))
        for stage in want:
            self.assertEqual(self.files(stage), [])

    def test_optional_never_loads_by_default(self):
        self.film("HE_THONG", ("DI_NANG", "co-dominant"), ("XUYEN_KHONG", "supporting"))
        for stage in ("intake", "design", "episode_plan", "design_check"):
            for f in self.files(stage):
                self.assertNotIn("optional", f.name.lower())
                self.assertNotIn("OPTIONAL_EXPRESSIONS", f.read_text(encoding="utf-8"))

    def test_anti_defaults_only_after_three_candidates(self):
        self.film("HE_THONG", ("DI_NANG", "co-dominant"))
        self.files("design")
        anti = self.runp / ".runner/dna/HE_THONG.design.anti.md"
        self.assertIn("CHƯA MỞ", self.dna("after-draft", self.runp, rc=2))
        self.candidates(2)
        self.assertIn("CHƯA MỞ", self.dna("after-draft", self.runp, rc=2))
        self.assertFalse(anti.exists())
        self.candidates(3)
        self.assertIn(anti.name, self.dna("after-draft", self.runp))
        self.assertIn(self.text("HE_THONG", "4")[0].strip(), anti.read_text(encoding="utf-8"))
        names = [f.name for f in (self.runp / ".runner/dna").iterdir()]
        self.assertFalse([n for n in names if "optional" in n or n.startswith("DI_NANG") and "anti" in n], names)

    def pin20(self, main, *others):
        """A film that recorded V2.0 before the library moved to V2.1."""
        def rec(g):
            m = json.loads((V20 / g / "manifest.json").read_text(encoding="utf-8"))
            return {"dna_version": "2.0", "files": {"dna": {"sha256": m["files"]["dna"]["sha256"]}}}
        r = rec(main)
        (self.runp / "run.json").write_text(json.dumps({"genre": main, "mechanics": 1, "dna_version": "2.0", "dna_files": r["files"],
            "dna_roles": [{"id": g, "role": role, **rec(g)} for g, role in others]}), encoding="utf-8")

    def test_a_v20_film_keeps_v20_at_every_stage(self):
        for main in NAMES:                  # XUYEN_KHONG: found by its pack even when a stray copy of the file lies beside it
            f = self.root / "genres/V2" / main / "DNA_V2.0.md"
            shutil.copy2(f, f.with_name("DNA_V2.0 - Copy.md"))
            self.pin20(main, ("DI_NANG" if main != "DI_NANG" else "HE_THONG", "co-dominant"))
            self.assertEqual(self.dna("ready", self.runp).strip(), "V2")
            for stage in ("intake", "design", "design_check", "write", "script_qc", "fix"):
                fs = self.files(stage)
                self.assertTrue(fs, stage)
                for p in fs:
                    self.assertIn("V2.0", p.read_text(encoding="utf-8").splitlines()[0])
        self.assertIn("một áp lực phụ", (self.runp / ".runner/dna/DI_NANG.design.role.md").read_text(encoding="utf-8"))

    def test_optional_is_only_for_films_that_recorded_v20(self):
        self.film("HE_THONG", ("DI_NANG", "co-dominant"))
        self.candidates()
        self.assertIn("không có phần OPTIONAL", self.dna("after-draft", self.runp, "--optional", "một lý do đủ dài", rc=2))
        self.pin20("HE_THONG", ("DI_NANG", "co-dominant"))
        self.dna("after-draft", self.runp, "--optional", "cho vui", rc=2)
        self.dna("after-draft", self.runp, "--optional", "chưa thấy được cách thể hiện luật")
        d = self.runp / ".runner/dna"
        self.assertEqual((d / "HE_THONG.design.optional.md").read_bytes(), (V20 / "HE_THONG/OPTIONAL_EXPRESSIONS.md").read_bytes())
        self.assertFalse(list(d.glob("DI_NANG*optional*")))
        self.assertIn("chưa thấy được cách", (d / "optional-opened.txt").read_text(encoding="utf-8"))

    def test_role_views(self):
        self.film("BATCONG_QUABAO", ("TRUNG_SINH", "co-dominant"), ("SINH_TON_TAN_THE", "supporting"))
        by = {f.name: f.read_text(encoding="utf-8") for f in self.files("design")}
        self.assertEqual(sorted(by), ["BATCONG_QUABAO.design.core.md", "SINH_TON_TAN_THE.design.role.md", "TRUNG_SINH.design.role.md"])
        self.assertIn(self.text("TRUNG_SINH", "5.1")[0].strip(), by["TRUNG_SINH.design.role.md"])
        self.assertNotIn(self.text("TRUNG_SINH", "1")[0].strip(), by["TRUNG_SINH.design.role.md"])
        self.assertIn(self.text("SINH_TON_TAN_THE", "5.2")[0].strip(), by["SINH_TON_TAN_THE.design.role.md"])
        self.assertLess(len(by["SINH_TON_TAN_THE.design.role.md"]), 1200)
        names = [f.name for f in self.files("design_check")]
        self.assertFalse([n for n in names if n.startswith("SINH_TON")], names)     # tone owes the checker nothing
        everything = " ".join(str(f) for s in ("design", "design_check") for f in self.files(s))
        self.assertNotIn("ADAPTER", everything)
        self.assertNotIn("QC_CRITERIA", everything)

    def test_no_main_dna(self):
        self.film("NONE")
        self.assertEqual(self.files("design"), [])
        self.assertEqual(self.files("design_check"), [])
        self.candidates()
        self.assertIn("NO MAIN DNA", self.dna("after-draft", self.runp))
        self.film("NONE", ("XUYEN_KHONG", "supporting"))
        self.assertEqual([f.name for f in self.files("design")], ["XUYEN_KHONG.design.role.md"])
        self.film("NONE", ("XUYEN_KHONG", "co-dominant"))
        self.assertIn("NO MAIN DNA", self.files("design", rc=5))
        self.assertIn("NO MAIN DNA", self.dna("ready", self.runp, rc=5))      # the same bad roles stop the runner too

    def test_catalog_shows_identity_tests_only(self):
        out = self.dna("catalog")
        for gid in NAMES:
            self.assertIn(self.text(gid, "2")[0].strip(), out)
            self.assertNotIn(self.text(gid, "4")[0].splitlines()[0], out.replace(self.text(gid, "2")[0], ""))
        self.assertNotIn("ANTI-DEFAULTS", out)

    def test_step_zero_keeps_the_choice_of_the_idea(self):
        """20/12/2026: an IDEA LAB header names its DNA files or NONE; step 0 reads only what that leaves to decide."""
        def idea(head, intake=None):
            (self.runp / "input.md").write_text(f"# IDEA\n{head}\n\n1. **Lõi truyện:** Her DNA: a match nobody expected.\n", encoding="utf-8")
            if intake:
                (self.runp / "00-intake.md").write_text(intake, encoding="utf-8")
            return self.dna("catalog", self.runp)
        for head in ("*Thông tin chung:* Drama | NONE | Boston | 30 phút", "**DNA:** NONE", "**Định hướng** | DNA NONE | Chế độ 1"):
            out = idea(head, "GENRE: NONE\nTARGET: 30\n")
            self.assertIn("IDEA chọn NONE", out)
            self.assertNotIn("IDENTITY TEST", out)
            self.dna("choice", self.runp)
        self.film("NONE")
        for stage in ("intake", "design", "design_check", "write", "script_qc", "fix"):
            self.assertEqual(self.files(stage), [])
        (self.runp / "00-intake.md").write_text("GENRE: NONE\nDNA-ROLE: HE_THONG supporting\n", encoding="utf-8")
        self.assertIn("DNA LỆCH IDEA", self.dna("choice", self.runp, rc=5))
        for head, ids in (("*Thông tin chung:* Drama | BATCONG_QUABAO_V2.1.md | Ohio | 30 phút", ["BATCONG_QUABAO"]),
                          ("**DNA:** `TRUNG_SINH_V2.1.md` + `DI_NANG_V2.1.md` | 30 phút", ["TRUNG_SINH", "DI_NANG"]),
                          ("DNA: Bất công – Quả báo · Detroit, Michigan · 40 phút", ["BATCONG_QUABAO"]),
                          ("DNA V2.1: Hệ thống, Sinh tồn", ["HE_THONG", "SINH_TON_TAN_THE"]),
                          ("GENRE: XUYEN_KHONG\nDNA-ROLE: HE_THONG supporting", ["XUYEN_KHONG", "HE_THONG"])):
            out = idea(head)
            for gid in NAMES:
                self.assertEqual(self.text(gid, "2")[0].strip() in out, gid in ids, (head, gid))
            rest = "".join(f"DNA-ROLE: {g} supporting\n" for g in ids[1:])
            idea(head, f"GENRE: {ids[0]}\n{rest}")
            self.dna("choice", self.runp)
            idea(head, "GENRE: NONE\n")
            self.dna("choice", self.runp, rc=5)
        def choice(head, intake, rc=0):
            idea(head, intake)
            return self.dna("choice", self.runp, rc=rc)
        two, lock = "**DNA:** `HE_THONG_V2.1.md` + `TRUNG_SINH_V2.1.md`", "GENRE: HE_THONG\nDNA-ROLE: DI_NANG co-dominant"
        choice(two, "GENRE: TRUNG_SINH\nDNA-ROLE: HE_THONG supporting\n")          # proposals: step 0 decides the roles
        self.assertIn("TRUNG_SINH; bước 0 không giao vai trò", choice(two, "GENRE: HE_THONG\n"))
        choice(two, "GENRE: HE_THONG\nDNA-ROLE: DI_NANG supporting\n", rc=5)        # never one the IDEA did not name
        choice("GENRE: HE_THONG", "GENRE: HE_THONG\nDNA-ROLE: DI_NANG supporting\n")   # only the main is locked
        choice(lock, lock + "\n")
        for other in ("GENRE: DI_NANG\nDNA-ROLE: HE_THONG co-dominant\n", "GENRE: HE_THONG\nDNA-ROLE: DI_NANG supporting\n", "GENRE: HE_THONG\n"):
            choice(lock, other, rc=5)                                             # locked roles hold
        choice("GENRE: NONE", "GENRE: NONE\nDNA-ROLE: DI_NANG supporting\n", rc=5)
        out = idea("**Định hướng** | DNA V2.1 | Chế độ 1")                        # says nothing about which: all six tests
        for gid in NAMES:
            self.assertIn(self.text(gid, "2")[0].strip(), out)
        self.dna("choice", self.runp)

    def test_ready(self):
        self.assertEqual(self.dna("ready", self.runp).strip(), "V2")
        self.assertEqual(run(REAL_ROOT, "dna.py", "ready", "runs/zz-not-there"), (0, "V2\n"))       # the library in use
        shutil.copy2(V1_INDEX, self.root / "genres/DNA INDEX.md")               # an index back on V1 closes these stages
        self.assertIn("checkpoint-post-p4-20261215", self.dna("ready", self.runp, rc=5))


class OldFilms(V2Case):
    def v1(self, gid):
        m = json.loads((self.root / "genres" / gid / "manifest.json").read_text(encoding="utf-8"))
        return {"version": m["dna_version"], "files": {"dna": {
            "path": f"genres/{gid}/{m['files']['dna']['path']}", "sha256": m["files"]["dna"]["sha256"]}}}

    def pinned(self, main, *others):
        p = {g: self.v1(g) for g in (main,) + tuple(o[0] for o in others)}
        (self.runp / "run.json").write_text(json.dumps({
            "genre": main, "dna_version": p[main]["version"], "dna_files": p[main]["files"], "mechanics": 1,
            "dna_roles": [{"id": g, "role": r, "dna_version": p[g]["version"], "files": p[g]["files"]} for g, r in others]}),
            encoding="utf-8")

    def test_v1_film_keeps_its_own_manifest_and_stops_on_the_design_side(self):
        self.pinned("HE_THONG")                                  # the index now names V2 of the same DNA
        for stage in ("intake", "design", "episode_plan", "design_check"):
            out = self.files(stage, rc=5)
            self.assertIn("checkpoint-post-p4-20261215", out)
        names = " ".join(str(f) for f in self.files("script_qc"))
        self.assertIn("V1", names)                               # its own pack, by its own manifest
        self.assertNotIn("DNA_V2", names)

    def test_v1_file_without_its_manifest_never_borrows_another(self):
        self.pinned("HE_THONG")
        (self.root / "genres/HE_THONG/manifest.json").unlink()
        out = self.files("script_qc", rc=5)
        self.assertIn("Không mượn manifest", out)
        self.assertIn("checkpoint-post-p4-20261215", out)

    def test_an_older_v1_file_is_described_as_before_v2(self):
        """A9 regression: films that recorded a V1 older than the last one borrow the last V1 manifest, never lose it to V2."""
        old = "16863a58f3c8273e387f899ad8f8a2465a96f489ff74d70231a9502756fbad2a"                # BCQB V1.2
        ask = ("pack", "BATCONG_QUABAO", "--version", "1.2", "--sha", old)
        now = json.loads(self.dna(*ask))
        shutil.copy2(V1_INDEX, self.root / "genres/DNA INDEX.md")
        self.assertEqual(now, json.loads(self.dna(*ask)))
        self.assertTrue(now["index"])

    def test_v1_and_v2_never_meet_in_one_film(self):
        self.pinned("HE_THONG")
        j = json.loads((self.runp / "run.json").read_text(encoding="utf-8"))
        j["dna_roles"] = [{"id": "DI_NANG", "role": "co-dominant"}]            # unpinned: the index, V2
        (self.runp / "run.json").write_text(json.dumps(j), encoding="utf-8")
        self.assertIn("KHÔNG TRỘN", self.files("design", rc=5))


DIM = ("Opening mechanism", "Story Engine", "Conflict mechanism", "Reversal", "Climax action", "Victory mechanism",
       "Ending/payoff experience")


def seven(tag):
    return "\n".join(f"- **{d}:** {tag} {d.lower()}" for d in DIM)


class Portfolio(V2Case):
    def setUp(self):
        super().setUp()
        shutil.copy2(REAL_ROOT / "tests/fixtures/FINGERPRINTS_A3.md", self.root / "runs/FINGERPRINTS.md")
        self.book = self.root / "runs/FINGERPRINTS.md"
        self.src = self.root / "fp.md"

    def port(self, *args, rc=0):
        got, out = run(self.root, "portfolio.py", *[str(a) for a in args])
        self.assertEqual(got, rc, out)
        return out

    def up(self, fid, tag, *opt, rc=0):
        self.src.write_text(seven(tag), encoding="utf-8")
        return self.port("upsert", fid, "--from", self.src, *opt, rc=rc)

    def report(self, text):
        (self.runp / "qc").mkdir(exist_ok=True)
        (self.runp / "qc/design-check.md").write_text(text, encoding="utf-8")

    def test_one_record_per_film(self):
        n = self.book.read_text(encoding="utf-8").count("\n## ")
        self.up("r039-house-for-her", "first")
        self.up("r041-house-for-her", "second")                # a rerun of the same film
        text = self.book.read_text(encoding="utf-8")
        self.assertEqual(text.count("\n## "), n)
        self.assertEqual(text.count("## house-for-her"), 1)
        self.assertIn("second story engine", text)
        self.assertNotIn("first story engine", text)
        self.up("r050-new-film", "new")
        text = self.book.read_text(encoding="utf-8")
        self.assertEqual(text.count("\n## "), n + 1)
        self.assertLess(text.index("## new-film"), text.index("## million-dollar-junk"))
        self.assertIn("- STATUS: QC_FINAL_ONLY", text[text.index("## new-film"):text.index("## million")])

    def test_only_the_owner_moves_a_film_into_production(self):
        self.assertIn("chủ dự án", self.up("r050-x", "x", "--status", "RENDERED", rc=2))
        self.up("r050-x", "x", "--status", "RENDERED", "--owner", "đã render xong")
        self.up("r050-x", "y")                                  # a later update keeps the status
        self.assertIn("RENDERED                 x", self.port("list"))
        self.up("r050-x", "x", "--status", "DONE", rc=2)
        self.src.write_text("Story Engine: alone", encoding="utf-8")
        self.port("upsert", "r051-y", "--from", self.src, rc=2)

    def test_recent_waits_for_the_checkers_own_fingerprint(self):
        self.assertIn("CHƯA MỞ", self.port("recent", self.runp, rc=2))
        self.report("## Ba cổng\nStory Engine: only one\n")
        self.assertIn("CHƯA MỞ", self.port("recent", self.runp, rc=2))
        self.report(seven("mine"))
        self.assertIn("million-dollar-junk", self.port("recent", self.runp))

    def test_status_filter(self):
        self.up("r060-dropped", "gone", "--status", "ABANDONED")
        self.up("r900-film", "self")
        self.report(seven("mine"))
        out = self.port("recent", self.runp)
        prod, warn = out.split("# QC_FINAL_ONLY")
        self.assertEqual([l[3:] for l in prod.splitlines() if l.startswith("## ")],
                         ["million-dollar-junk", "house-gave-you", "jeweler-rescue"])
        self.assertEqual(len([l for l in warn.splitlines() if l.startswith("## ")]), 7)        # ten records at most
        for no in ("dropped\n", "## film", "gone ", "self "):
            self.assertNotIn(no, out)


ROW = "| O1 | 2 | Blueprint | {f} | {s} | Nơi sửa: Blueprint. Giữ: tone. Tác dụng phụ: không | — |"


class Gates(V2Case):
    def problems(self, rows, g=("PASS", "PASS", "PASS")):
        before = set(sys.modules)
        sys.path.insert(0, str(self.root / "tools"))
        try:
            spec = importlib.util.spec_from_file_location("gate_v2", self.root / "tools/gate.py")
            gate = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(gate)
        finally:
            sys.path.pop(0)
            for name in set(sys.modules) - before:      # the copy is deleted after the test; nobody may reuse its modules
                del sys.modules[name]
        (self.runp / "input.md").write_text("Maya wins when the judge reads the deed aloud.\n", encoding="utf-8")
        text = "## Ba cổng\n" + "\n".join(f"**GATE {i} — Story / x: {v}**" for i, v in enumerate(g, 1))
        rows = [{"code": f"O{i}", "finding": f, "status": s} for i, (f, s) in enumerate(rows, 1)]
        return gate.routing_problems(self.runp, text, rows)

    def test_clean_pass_and_clean_fails(self):
        self.assertEqual(self.problems([]), [])
        self.assertEqual(self.problems([("GATE=1 · SOURCE=DESIGN · \"x y z\" Hụt: stake", "phải sửa")], ("FAIL", "PASS", "PASS")), [])
        self.assertEqual(self.problems([("GATE=2,3 · SOURCE=IDEA · \"the judge reads the deed\" Hụt: x", "cần xác minh")],
                                       ("PASS", "FAIL", "FAIL")), [])

    def test_open_finding_needs_gate_and_source(self):
        self.assertTrue(self.problems([("SOURCE=DESIGN thiếu cổng", "phải sửa")], ("FAIL", "PASS", "PASS")))
        self.assertTrue(self.problems([("GATE=1 thiếu nguồn", "phải sửa")], ("FAIL", "PASS", "PASS")))

    def test_idea_source_must_quote_the_idea_and_stay_the_owners(self):
        f = ("PASS", "FAIL", "PASS")
        self.assertIn("không trích", " ".join(self.problems([("GATE=2 · SOURCE=IDEA · \"the clerk burns the will\"", "cần xác minh")], f)))
        self.assertIn("cần xác minh", " ".join(self.problems([("GATE=2 · SOURCE=IDEA · \"the judge reads the deed\"", "phải sửa")], f)))

    def test_gate_lines_agree_with_the_table(self):
        self.assertTrue(self.problems([("GATE=1 · SOURCE=DESIGN", "phải sửa")]))                 # PASS with an open row
        self.assertTrue(self.problems([], ("PASS", "FAIL", "PASS")))                             # FAIL without one
        self.assertTrue(self.problems([], ("PASS", "PASS")))                                     # a gate not answered

    def test_gate_one_asks_for_the_link_between_choice_result_and_stake(self):
        """Wording set by the Owner 16/12/2026: what the choice can change is fixed when it is made; who and how much may
        come out later when seeded and held back on purpose."""
        card = (self.root / "workflow/stages/03-design-check.md").read_text(encoding="utf-8")
        row = next(l for l in card.splitlines() if l.startswith("| 5 | Cao trào"))
        self.assertIn("Tại thời điểm nhân vật lựa chọn, thiết kế phải xác lập hành động đó có thể thay đổi kết quả nào và một "
                      "stake có ý nghĩa đang bị đặt vào nguy hiểm. Danh tính chính xác, quy mô hoặc toàn bộ hậu quả có thể được "
                      "tiết lộ sau nếu đã được gieo và sự trì hoãn có chủ đích.", row)
        self.assertNotIn("không tính)", row)

    def gate_three(self):
        card = (self.root / "workflow/stages/03-design-check.md").read_text(encoding="utf-8")
        return card.split("### GATE 3")[1].split("\n## ")[0]

    def test_gate_three_catches_a_minor_in_mortal_danger(self):
        """Owner's rule 18/12/2026 (A8: a boy of 7 about to drown passed Gate 3 because his danger had a causal role).
        This checks the instruction and the bookkeeping; whether a checker applies it is only seen in a real design check."""
        q3 = next(l for l in self.gate_three().splitlines() if l.startswith("3. "))
        self.assertIn("đặt người chưa thành niên vào nguy hiểm tính mạng làm nguồn kích thích cảm xúc là FAIL, kể cả khi có vai "
                      "trò nhân quả", q3)
        row = ("GATE=3 · SOURCE=DESIGN · \"Mateo, 7, who cannot swim, goes under at the door\" Hụt: YPP", "phải sửa")
        self.assertEqual(self.problems([row], ("PASS", "PASS", "FAIL")), [])
        self.assertTrue(self.problems([row]))                                # the gate cannot say PASS over it

    def test_gate_three_lets_a_minor_who_is_not_in_mortal_danger_pass(self):
        rest = next(l for l in self.gate_three().splitlines() if "tự thân không phải lỗi" in l)
        self.assertIn("trẻ em (trừ ngoại lệ ở câu 3)", rest)
        note = ("\"June, 9, hides the letter from her father\": a minor whose choice turns the scene, in no danger", "lựa chọn sáng tạo")
        self.assertEqual(self.problems([note]), [])


BP = "# Design\n\n## STORY BLUEPRINT\n- **Victory Mechanism:** {win}\n- **Story Fingerprint:**\n\n## Clusters\nC1 {c}\n"


class ScriptSide(V2Case):
    """A6: the Blueprint is locked to the version Design QC passed, and an open script finding says where it was made."""
    def setUp(self):
        super().setUp()
        sys.path.insert(0, str(self.root / "tools"))
        before = set(sys.modules)
        spec = importlib.util.spec_from_file_location("gate_a6", self.root / "tools/gate.py")
        self.g = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.g)
        sys.path.pop(0)
        for name in set(sys.modules) - before:
            del sys.modules[name]
        self.film("TRUNG_SINH")
        self.put("input.md", "Maya wins when the judge reads the deed aloud.\n")
        self.put("01-story-design.md", BP.format(win="she reads the deed", c="a"))
        self.seal("design", "design-check", rows=[])
        self.put("episodes/ep01.md", "# Ep 1\n")

    def put(self, rel, text):
        p = self.runp / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8", newline="\n")

    def seal(self, fam, stage, rows):
        """What cmd_seal stores, without a full report: every current input approved, with its snapshot."""
        seals = self.g.load_seals(self.runp)
        cur = self.g.tracked(self.runp, fam)
        self.g.snap_store(self.runp, str(len(seals)), cur)
        seals.append({"stage": stage, "family": fam, "report": f"qc/{stage}.md", "tracked": cur, "approved": cur,
                      "verdict": "Đạt", "rows": rows})
        (self.runp / ".gate/seals.json").write_text(json.dumps(seals, ensure_ascii=False), encoding="utf-8")

    def lock(self):
        return self.g.blueprint_reasons(self.runp)

    def test_design_notes_reach_the_writer_as_support_only(self):
        """20/12/2026: the checker's NOTE remarks go to the episode writer, without the reason it gave for passing them."""
        self.seal("design", "design-recheck", rows=[
            {"code": "O2", "status": "lựa chọn sáng tạo", "where": "Ep7", "finding": "NOTE · nhân vật trung tâm vắng gần trọn tập", "fix": "có chức năng"},
            {"code": "O3", "status": "phải sửa", "where": "Ep2", "finding": "Hụt: G4", "fix": "x"},
            {"code": "O4", "status": "lựa chọn sáng tạo", "where": "Ep9", "finding": "NOTE · cũ", "fix": "y"}])
        self.seal("design", "design-recheck", rows=[{"code": "O4", "status": "đã sửa", "where": "Ep9", "finding": "z", "fix": "y"},
            {"code": "O2", "status": "lựa chọn sáng tạo", "where": "Ep7", "finding": "không bị chạm", "fix": "y"}])
        rc, out = run(self.root, "gate.py", "notes", str(self.runp))
        self.assertEqual(rc, 0, out)
        self.assertIn("- O2 · Ep7: nhân vật trung tâm vắng gần trọn tập", out)
        for no in ("có chức năng", "O3", "O4"):
            self.assertNotIn(no, out)
        self.assertNotIn("O2", run(self.root, "gate.py", "carry", str(self.runp))[1])      # never an item to answer

    def test_only_the_blueprint_block_is_locked(self):
        self.assertEqual(self.lock(), [])
        self.put("01-story-design.md", BP.format(win="she reads  the deed", c="another turn of the cluster"))
        self.assertEqual(self.lock(), [])
        self.put("01-story-design.md", BP.format(win="a helper reads the deed", c="a"))
        self.assertIn("khác bản kiểm thiết kế đã duyệt", self.lock()[0])

    def test_the_script_checker_cannot_approve_a_new_blueprint(self):
        self.put("01-story-design.md", BP.format(win="a helper reads the deed", c="a"))
        self.seal("script", "script-recheck", rows=[{"code": "R1", "finding": "SOURCE=DESIGN · Blueprint: Victory", "fix": "", "status": "đã sửa"}])
        self.assertTrue(self.lock())
        (self.runp / ".gate/decisions.json").write_text(json.dumps([{"id": "D1", "codes": ["R1"], "quote": "x", "transcript": "nowhere"}]), encoding="utf-8")
        self.assertTrue(self.lock())                              # a decision nobody typed does not count
        self.g.decision_problem = lambda run, d: None
        self.assertEqual(self.lock(), [])

    def test_removing_the_blueprint_or_never_having_one(self):
        self.put("01-story-design.md", "# Design\n\n## Clusters\nC1 a\n")
        self.assertTrue(self.lock())
        (self.runp / ".gate/seals.json").unlink()
        self.seal("design", "design-check", rows=[])              # a film made before Blueprints: nothing to lock
        self.put("01-story-design.md", "# Design\n\n## Clusters\nC1 b\n")
        self.assertEqual(self.lock(), [])

    def script(self, finding, status, fp=seven("mine"), stage="script-qc"):
        text = "## Đánh giá\nx\n\n## Dấu vân tay từ kịch bản\n" + fp + "\n\n## So với Blueprint\n" + seven("design")
        rows = [{"code": "R1", "finding": finding, "status": status}] if finding else []
        return " ".join(self.g.script_source_problems(self.runp, stage, text, rows))

    def test_open_script_findings_name_their_source(self):
        self.assertEqual(self.script("SOURCE=WRITER · Hụt: G1", "phải sửa"), "")
        self.assertEqual(self.script("SOURCE=DESIGN · Hụt: G8", "phải sửa"), "")
        self.assertIn("phải ghi `SOURCE", self.script("Hụt: G1", "phải sửa"))
        self.assertIn("cần xác minh", self.script("SOURCE=DESIGN · Blueprint: Climax", "phải sửa"))
        self.assertIn("không trích", self.script("SOURCE=IDEA · \"the clerk burns the will\"", "cần xác minh"))
        self.assertEqual(self.script("SOURCE=IDEA · \"the judge reads the deed\"", "cần xác minh"), "")
        self.assertEqual(self.script("no label needed", "ghi nhận"), "")

    def test_fingerprint_of_the_script_is_the_checkers_own_and_the_last(self):
        self.assertIn("vân tay", self.script("", "", fp="x"))            # the design's lines quoted below do not count
        self.assertIn("vân tay", self.script("", "", fp="Không đổi sau khi sửa."))
        self.assertEqual(self.script("", "", fp="Không đổi sau khi sửa.", stage="script-recheck"), "")
        head = "## Dấu vân tay từ kịch bản\n"
        self.put("qc/script-qc.md", head + seven("first") + "\n## So với Blueprint\n" + seven("design"))
        self.put("qc/script-recheck-1.md", head + seven("fixed"))
        self.put("qc/script-recheck-2.md", head + "Không đổi sau khi sửa.\n")
        rc, out = run(self.root, "portfolio.py", "script", str(self.runp))
        self.assertEqual(rc, 0, out)
        self.assertIn("script-recheck-1.md", out)
        self.assertIn("fixed story engine", out)
        self.assertNotIn("design story engine", out)

    def test_co_dominant_is_not_asked_of_the_script_checker(self):
        (self.runp / "run.json").write_text(json.dumps({"genre": "TRUNG_SINH", "dna_files": {"dna": {"first_line": "MAIN"}}, "dna_roles": [
            {"id": "HE_THONG", "role": "co-dominant", "files": {"dna": {"first_line": "SECOND"}}}]}), encoding="utf-8")
        self.assertIn("SECOND", self.g.required_first_lines(self.runp, "design-check"))
        self.assertNotIn("SECOND", self.g.required_first_lines(self.runp, "script-qc"))


class RunnerSide(V2Case):
    def test_headers(self):
        self.film("TRUNG_SINH", ("HE_THONG", "co-dominant"))
        mod, fake = self.runner(genre="TRUNG_SINH")
        h = mod.Runner.header(fake, "1", "designer", "design")
        for word in ("workflow/RETENTION.md", "TRUNG_SINH.design.core.md", "HE_THONG: co-dominant", "HE_THONG.design.role.md"):
            self.assertIn(word, h)
        self.assertNotIn(".anti.md", h)
        h = mod.Runner.header(fake, "2", "writer", "episode_plan")
        self.assertIn("workflow/RETENTION.md", h)
        self.assertNotIn(".runner/dna/TRUNG", h)
        h = mod.Runner.header(fake, "3", "checker", "design_check")
        self.assertIn("TRUNG_SINH.design_check.anti.md", h)
        self.film("NONE")
        mod, fake = self.runner(genre="NONE")
        self.assertIn("NO MAIN DNA", mod.Runner.header(fake, "1", "designer", "design"))

    def test_writer_checker_and_fixer_headers(self):
        self.film("TRUNG_SINH", ("HE_THONG", "co-dominant"))
        mod, fake = self.runner(genre="TRUNG_SINH")
        for stage, f in (("write", "write"), ("script_qc", "script_qc"), ("fix", "write")):
            h = mod.Runner.header(fake, "x", "writer", stage)
            self.assertIn(f"TRUNG_SINH.{f}.core.md", h)
            self.assertIn("workflow/RETENTION.md", h)
            self.assertNotIn(".runner/dna/HE_THONG", h)
            self.assertNotIn("ADAPTER", h)
        self.film("NONE")
        mod, fake = self.runner(genre="NONE")
        for stage in ("write", "script_qc", "fix"):
            h = mod.Runner.header(fake, "x", "writer", stage)
            self.assertIn("NO MAIN DNA", h)
            self.assertNotIn(".runner/dna/", h.split("phải đọc toàn văn", 1)[1].split("\n", 1)[1])

    def test_rows_only_the_owner_may_settle(self):
        mod, fake = self.runner()
        (self.runp / "qc").mkdir(exist_ok=True)
        (self.runp / "qc/script-qc.md").write_text(
            "| R1 | 1 | Ep1 | SOURCE=WRITER · Hụt: G1 | phải sửa | x | — |\n"
            "| R2 | 1 | Ep2 | SOURCE=DESIGN · Hụt: G4 | phải sửa | x | — |\n"
            "| R3 | 1 | Ep3 | SOURCE=DESIGN · Blueprint: Victory Mechanism | cần xác minh | x | — |\n"
            "| R4 | 1 | Ep4 | SOURCE=IDEA · \"a b c\" | cần xác minh | x | — |\n", encoding="utf-8")
        self.assertEqual(fake.source_owner("qc/script-qc.md"), {"R3", "R4"})

    def test_fingerprints_are_out_of_reach_of_the_designer(self):
        mod, fake = self.runner()
        self.assertIn("Read(runs/FINGERPRINTS.md)", mod.Runner.other_runs(fake))
        self.assertIn("Read(genres/V2/**)", mod.out_of_scope())
        self.assertIn("Read(genres/V2.1/**)", mod.out_of_scope())
        self.assertFalse([t for t in mod.TOOLS["designer"][0] if "portfolio" in t])
        self.assertFalse([t for t in mod.TOOLS["writer"][0] if "after-draft" in t])       # only step 1 opens it

    def test_checker_is_told_where_the_designers_fingerprint_stands(self):
        (self.runp / "01-story-design.md").write_text(
            "# T\n## STORY BLUEPRINT\n- **Central Question:** q\n- **Story Fingerprint:**\n" + seven("d") + "\n\n## 3. Clusters\nx\n",
            encoding="utf-8")
        mod, fake = self.runner()
        self.assertIn("dòng 4–11", fake.fingerprint_lines())

    def test_idea_rows_are_found(self):
        (self.runp / "qc").mkdir()
        (self.runp / "qc/design-check.md").write_text(
            ROW.format(f="GATE=2 · SOURCE=IDEA · \"a b c\"", s="cần xác minh") + "\n"
            + ROW.replace("O1", "O2").format(f="GATE=1 · SOURCE=DESIGN", s="phải sửa") + "\n", encoding="utf-8")
        mod, fake = self.runner()
        self.assertEqual(fake.source_idea("qc/design-check.md"), {"O1"})


if __name__ == "__main__":
    unittest.main()
