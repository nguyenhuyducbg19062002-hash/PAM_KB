"""Tests for tools/dna.py and tools/gate.py (structure and provenance only — they say nothing about script quality).

Run: python -B -I -m unittest discover -s tests -v   (from the workflow root)
Each test works on a temporary copy of the workflow tree, so the real packs are never touched.
"""
import hashlib
import importlib.util
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REAL_ROOT = Path(__file__).resolve().parent.parent
PY = [sys.executable, "-B", "-I"]
V11_SHA = "d11f842d6cf809811ee66294bfebb9bf89a00c0ef46a9b7a1b541f83c8a2ac10"   # DNA V1.1, kept byte-identical as a record
V12_SHA = "16863a58f3c8273e387f899ad8f8a2465a96f489ff74d70231a9502756fbad2a"   # DNA V1.2, approved 22/11/2026 (kept as a record)
V13_SHA = "f03400be5f826852e0bb1d6b832ded9db337d38bbdc51f7488752d36827ee32c"   # DNA V1.3 (owner pack + approved scope line), 06/12/2026
QC14_SHA = "2cc1a22ee237aebfdcd33786bd22f81fcdd19d7b42364cfc2b4c311d0c8a88bc"
PACK = "genres/BATCONG_QUABAO/"


V1_INDEX = REAL_ROOT / "tests/fixtures/DNA_INDEX_V1.md"         # genres/DNA INDEX.md as it was before V2 (A9, 18/12/2026)


def copy_tree(v1=True):
    """A temporary copy of the workflow. Its index names the V1 DNAs (the films these tests hold are V1) unless v1=False."""
    d = Path(tempfile.mkdtemp(prefix="wfdna-"))
    for sub in ("tools", "genres", "workflow"):
        shutil.copytree(REAL_ROOT / sub, d / sub, ignore=shutil.ignore_patterns("__pycache__"))
    shutil.copy2(REAL_ROOT / "CLAUDE.md", d / "CLAUDE.md")
    if v1:
        shutil.copy2(V1_INDEX, d / "genres/DNA INDEX.md")
    return d


def run(root, *args):
    r = subprocess.run(PY + [str(root / "tools" / args[0])] + list(args[1:]), capture_output=True, text=True, encoding="utf-8")
    return r.returncode, r.stdout + r.stderr


def add_row(root, row, old=None):
    """What the owner does: one line of `genres/DNA INDEX.md` (added before TRUNG_SINH, or put in the place of `old`)."""
    p = root / "genres/DNA INDEX.md"
    lines = p.read_text(encoding="utf-8").splitlines()
    i = next(k for k, l in enumerate(lines) if l.startswith(f"| {old or 'TRUNG_SINH'} |"))
    lines[i:i + (1 if old else 0)] = [row]
    p.write_text("\n".join(lines) + "\n", encoding="utf-8")


class DnaIndex(unittest.TestCase):
    """P4, 15/12/2026: a DNA is added or upgraded with its file and one line of DNA INDEX.md, nothing else (mock DNA)."""

    def setUp(self):
        self.root = copy_tree()
        self.lib = self.root / "genres"
        (self.lib / "KINH_DI_DNA_V1.0.md").write_text(
            "# KINH_DI DNA V1.0\n## PHẦN I: BẢN CHẤT\n### 1. Nỗi sợ có luật\nBản 1.0 nói về nỗi sợ.\n### 2. Cái giá\nMở cửa thì phải trả.\n",
            encoding="utf-8")
        self.runp = self.root / "runs/t-index"
        self.runp.mkdir(parents=True)

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def film(self, main, *others):
        info = {}
        for g in (main,) + tuple(o[0] for o in others):
            rc, out = run(self.root, "dna.py", "resolve", g)
            self.assertEqual(rc, 0, out)
            info[g] = json.loads(out)
        (self.runp / "run.json").write_text(json.dumps({
            "genre": main, "dna_version": info[main]["dna_version"], "dna_files": info[main]["files"], "mechanics": 1,
            "dna_roles": [{"id": g, "role": r, "dna_version": info[g]["dna_version"], "files": info[g]["files"]} for g, r in others]}),
            encoding="utf-8")

    def stage(self, s):
        rc, out = run(self.root, "dna.py", "stage-files", str(self.runp), s)
        return rc, out

    def test_new_dna_is_one_file_and_one_line(self):
        before = run(self.root, "dna.py", "resolve", "KINH_DI")
        self.assertEqual(before[0], 4, before[1])                       # not registered: refused
        add_row(self.root, "| KINH_DI | Kinh dị | 1.0 | KINH_DI_DNA_V1.0.md | HORROR | Nỗi sợ là thứ người xem chờ |")
        rc, out = run(self.root, "dna.py", "catalog")
        self.assertEqual(rc, 0, out)
        self.assertIn("## KINH_DI — Kinh dị (DNA 1.0", out)             # step 0 sees it
        self.assertIn("Nỗi sợ là thứ người xem chờ", out)
        self.assertEqual(run(self.root, "dna.py", "lint-shared")[0], 0)
        for role in ("main", "co-dominant", "supporting"):
            self.film(*(("HORROR",) if role == "main" else ("HE_THONG", ("KINH_DI", role))))
            for s in ("script_qc",):                                         # steps 0–4 take V2 only (test_dna_v2.py)
                rc, out = self.stage(s)
                self.assertEqual(rc, 0, out)
                self.assertIn("KINH_DI_DNA_V1.0.md", out, f"{role} {s}")     # read whole: no hand-made sections exist to cut by
        (self.runp / "02-episode-plan.md").write_text(PLAN_HEAD + "| 1 | a | b | c | d | KINH_DI:I.2 | 1.5 | M1 |\n", encoding="utf-8")
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "1")
        self.assertIn("Mở cửa thì phải trả.", out)                      # the episode's section reaches the writer word for word

    def test_new_version_never_replaces_the_one_a_film_uses(self):
        add_row(self.root, "| KINH_DI | Kinh dị | 1.0 | KINH_DI_DNA_V1.0.md | | |")
        self.film("KINH_DI")
        old = (self.lib / "KINH_DI_DNA_V1.0.md")
        (self.lib / "KINH_DI_DNA_V2.0.md").write_text(old.read_text(encoding="utf-8").replace("1.0", "2.0"), encoding="utf-8")
        add_row(self.root, "| KINH_DI | Kinh dị | 2.0 | KINH_DI_DNA_V2.0.md | | |", old="KINH_DI")
        self.assertIn("KINH_DI_DNA_V1.0.md", self.stage("script_qc")[1])   # the film keeps its version
        self.assertIn('"dna_version": "2.0"', run(self.root, "dna.py", "resolve", "KINH_DI")[1])   # a new film gets the new one
        old.unlink()
        rc, out = self.stage("script_qc")
        self.assertEqual(rc, 5, out)                                    # the old file is gone: stop, no substitute
        self.assertIn("DNA VERSION", out)

    def test_upgrade_of_a_tuned_pack_keeps_its_section_ids(self):
        src = (self.lib / "TRUNG_SINH/TRUNG_SINH_DNA_V1.4.md").read_text(encoding="utf-8")
        (self.lib / "TRUNG_SINH/TRUNG_SINH_DNA_V1.5.md").write_text(src.replace("## PHẦN I:", "## MỤC MỚI\nchữ mới\n\n## PHẦN I:", 1), encoding="utf-8")
        add_row(self.root, "| TRUNG_SINH | Trùng sinh | 1.5 | TRUNG_SINH/TRUNG_SINH_DNA_V1.5.md | | |", old="TRUNG_SINH")
        rc, out = run(self.root, "dna.py", "resolve", "TRUNG_SINH")
        self.assertEqual(rc, 0, out)
        self.assertIn("V1.5.md", out)
        self.assertIn("ADAPTER.md", out)
        rc, out = run(self.root, "dna.py", "excerpt", "TRUNG_SINH", "C2")
        self.assertIn("Module C2: Bất Đối Xứng", out)
        self.assertIn("MOI", run(self.root, "dna.py", "sections", "TRUNG_SINH")[1])

    def test_a_wrong_line_names_itself(self):
        for row, why in (("| KINH_DI | x | 1.0 | KHONG_CO.md | | |", "không có: genres/KHONG_CO.md"),
                         ("| KINH_DI | x | | KINH_DI_DNA_V1.0.md | | |", "thiếu Phiên bản"),
                         ("| HE_THONG | x | 1.0 | KINH_DI_DNA_V1.0.md | | |", "đăng ký hai lần")):
            add_row(self.root, row)
            rc, out = run(self.root, "dna.py", "list")
            self.assertEqual(rc, 5, out)
            self.assertIn(why, out)
            shutil.copy2(V1_INDEX, self.lib / "DNA INDEX.md")

    def test_no_second_list_and_no_genre_id_in_code(self):
        self.assertFalse((REAL_ROOT / "genres/registry.json").exists())
        ids = [l.split("|")[1].strip() for l in (REAL_ROOT / "genres/DNA INDEX.md").read_text(encoding="utf-8").splitlines()
               if l.startswith("| ") and ".md" in l]
        self.assertGreaterEqual(len(ids), 6)
        for f in ("run.py", "gate.py", "mechanics.py", "readcheck.py"):
            text = (REAL_ROOT / "tools" / f).read_text(encoding="utf-8")
            self.assertEqual([i for i in ids if i in text], [], f)


class DnaLoader(unittest.TestCase):
    def setUp(self):
        self.root = copy_tree()

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def test_resolve_approved_pack(self):
        rc, out = run(self.root, "dna.py", "resolve", "BATCONG_QUABAO")
        self.assertEqual(rc, 0, out)
        info = json.loads(out)
        self.assertEqual(info["dna_version"], "1.3")
        self.assertTrue(info["files"]["dna"]["path"].endswith("BATCONG_QUABAO_DNA_V1.3.md"))
        self.assertEqual(info["files"]["dna"]["sha256"], V13_SHA)
        self.assertTrue(info["files"]["dna"]["first_line"].startswith("MICRO_DRAMA_DNA_V1.3:"))
        self.assertEqual(info["files"]["qc_standard"]["sha256"], QC14_SHA)

    def test_v11_record_and_qc_standard_unchanged(self):
        """V1.1 stays in the pack byte-identical (old runs point to it) but is not what the manifest loads."""
        import hashlib
        h = lambda f: hashlib.sha256((REAL_ROOT / PACK / f).read_bytes()).hexdigest()
        self.assertEqual(h("BATCONG_QUABAO_DNA_V1.1.md"), V11_SHA)
        self.assertEqual(h("BATCONG_QUABAO_DNA_V1.2.md"), V12_SHA)
        self.assertEqual(h("MICRO_DRAMA_QC_STANDARD_V1.4_REVISED_20261109.md"), QC14_SHA)
        for stage in ("design", "design_check", "write", "script_qc", "fix"):
            rc, out = run(self.root, "dna.py", "files", "BATCONG_QUABAO", stage)
            self.assertEqual(rc, 0, out)
            self.assertNotIn("DNA_V1.1", out)

    def test_genre_without_dna_stops(self):
        for gid in ("TINH_CAM", "HAI", "TRINH_THAM"):
            rc, out = run(self.root, "dna.py", "resolve", gid)
            self.assertEqual(rc, 3, out)
            self.assertIn("CHƯA CÓ DNA", out)
            self.assertIn("Không dùng DNA của thể loại khác", out)
            self.assertNotIn("BATCONG_QUABAO_DNA", out)

    def test_unknown_genre_stops(self):
        rc, out = run(self.root, "dna.py", "resolve", "MAFIA_ROMANCE")
        self.assertEqual(rc, 4, out)

    def test_files_for_genre_without_dna_stops(self):
        rc, out = run(self.root, "dna.py", "files", "TINH_CAM", "write")
        self.assertEqual(rc, 3, out)

    def test_modified_dna_is_refused(self):
        p = self.root / "genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.3.md"
        p.write_text(p.read_text(encoding="utf-8").replace("BẮT BUỘC TUÂN THỦ", "NÊN CÂN NHẮC", 1), encoding="utf-8")
        rc, out = run(self.root, "dna.py", "resolve", "BATCONG_QUABAO")
        self.assertEqual(rc, 5, out)
        self.assertIn("hash mismatch", out)

    def test_writer_stage_does_not_load_qc_standard(self):
        rc, out = run(self.root, "dna.py", "files", "BATCONG_QUABAO", "write")
        self.assertEqual(rc, 0, out)
        self.assertNotIn("QC_STANDARD", out)
        rc, out = run(self.root, "dna.py", "files", "BATCONG_QUABAO", "script_qc")
        self.assertIn("QC_STANDARD", out)
        self.assertIn("DNA_V1.3", out)

    def test_lint_catches_genre_term_in_shared_file(self):
        rc, out = run(self.root, "dna.py", "lint-shared")
        self.assertEqual(rc, 0, out)
        f = self.root / "workflow/stages/05-write.md"
        f.write_text(f.read_text(encoding="utf-8") + "\n- Phản diện phải bị trừng phạt.\n", encoding="utf-8")
        rc, out = run(self.root, "dna.py", "lint-shared")
        self.assertEqual(rc, 6, out)
        self.assertIn("05-write.md", out)

    def test_second_genre_is_isolated(self):
        """A second pack loads only its own files; its terms are linted too; BC-QB files never leak into it."""
        g = self.root / "genres/TEST_SURVIVAL"
        g.mkdir()
        (g / "DNA.md").write_text("TEST SURVIVAL DNA v0\nzombie horde rules\n", encoding="utf-8")
        import hashlib
        h = hashlib.sha256((g / "DNA.md").read_bytes()).hexdigest()
        (g / "manifest.json").write_text(json.dumps({
            "id": "TEST_SURVIVAL", "name": "test", "dna_version": "0", "approved": True,
            "files": {"dna": {"path": "DNA.md", "sha256": h}},
            "load_at": {"design": ["dna"], "write": ["dna"], "script_qc": ["dna"]},
            "shared_lint_terms": ["zombie horde"]}), encoding="utf-8")
        add_row(self.root, "| TEST_SURVIVAL | test | 0 | TEST_SURVIVAL/DNA.md | | |")
        rc, out = run(self.root, "dna.py", "files", "TEST_SURVIVAL", "script_qc")
        self.assertEqual(rc, 0, out)
        self.assertIn("TEST_SURVIVAL", out)
        self.assertNotIn("BATCONG", out)
        self.assertNotIn("QC_STANDARD", out)
        rc, out = run(self.root, "dna.py", "files", "BATCONG_QUABAO", "write")
        self.assertNotIn("TEST_SURVIVAL", out)
        f = self.root / "workflow/WORKFLOW.md"
        f.write_text(f.read_text(encoding="utf-8") + "\nzombie horde\n", encoding="utf-8")
        rc, out = run(self.root, "dna.py", "lint-shared")
        self.assertEqual(rc, 6, out)
        self.assertIn("TEST_SURVIVAL", out)


PLAN_HEAD = ("| Ep | Cụm / lượt | Mở bằng | Thay đổi chính | Kết bằng (kết quả hoặc điều chờ) | DNA (mục) | Phút dự kiến | Cam kết (ID) |\n"
             "|---|---|---|---|---|---|---|---|\n")


class DnaBinding(unittest.TestCase):
    """Section index, verbatim excerpts, and per-episode binding from the episode plan (tools/dna.py sections|excerpt|bind)."""

    def setUp(self):
        self.root = copy_tree()
        self.dna = (self.root / "genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.3.md").read_text(encoding="utf-8").splitlines()
        self.runp = self.root / "runs/t-bind"
        self.runp.mkdir(parents=True)
        (self.runp / "run.json").write_text(json.dumps({"genre": "BATCONG_QUABAO"}), encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def plan(self, rows, head=PLAN_HEAD):
        (self.runp / "02-episode-plan.md").write_text("# plan\n\n## 2. Episode table\n\n" + head + "\n".join(rows) + "\n\n## 3. Totals\n| a | b |\n", encoding="utf-8")

    def test_index_matches_hashed_dna(self):
        rc, out = run(self.root, "dna.py", "resolve", "BATCONG_QUABAO")
        self.assertEqual(rc, 0, out)
        rc, out = run(self.root, "dna.py", "sections", "BATCONG_QUABAO")
        self.assertEqual(rc, 0, out)
        for sid in ("2.4", "3.3", "8.2", "DNA-06", "DNA-06.5", "I-2"):
            self.assertIn(sid, out)

    def test_index_off_by_a_line_is_pack_broken(self):
        mp = self.root / "genres/BATCONG_QUABAO/manifest.json"
        m = json.loads(mp.read_text(encoding="utf-8"))
        for r in m["sections"]["index"]:
            if r[0] == "2.4":
                r[2] += 1
        mp.write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
        rc, out = run(self.root, "dna.py", "resolve", "BATCONG_QUABAO")
        self.assertEqual(rc, 5, out)
        self.assertIn("section 2.4", out)

    def test_excerpt_is_verbatim_and_stops_at_next_section(self):
        rc, out = run(self.root, "dna.py", "excerpt", "BATCONG_QUABAO", "2.4")
        self.assertEqual(rc, 0, out)
        start = self.dna.index(next(l for l in self.dna if l.startswith("2.4. ")))
        end = self.dna.index(next(l for l in self.dna if l.startswith("2.5. ")))
        body = [l for l in self.dna[start:end] if l.strip()]
        for l in body:
            self.assertIn(l, out)
        self.assertNotIn("2.5. ", out)

    def test_module_item_excerpt(self):
        rc, out = run(self.root, "dna.py", "excerpt", "BATCONG_QUABAO", "DNA-06.2")
        self.assertEqual(rc, 0, out)
        self.assertIn("Màn kịch tự tiêu diệt", out)
        self.assertNotIn("Dẫn Chứng Thực Tế", out)

    def test_unknown_section_id(self):
        rc, out = run(self.root, "dna.py", "excerpt", "BATCONG_QUABAO", "DNA-99")
        self.assertEqual(rc, 7, out)

    def test_bind_gives_each_episode_its_sections_plus_always(self):
        self.plan(["| 1 | C1 | a | b | c | 2.4, DNA-02.6 | 1.5 | M1 |",
                   "| 2 | C1 | a | b | c | — | 1.5 | — |",
                   "| 3 | C8 | a | b | c | DNA-06.2 DNA-01.2 | 2.0 | O1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "2")
        self.assertEqual(rc, 0, out)
        self.assertIn("Ep1: 2.4, DNA-02.6", out)
        self.assertIn("Ep2: (không gắn mục riêng)", out)
        self.assertIn("Lời thoại của người hùa quá hiền lành", out)        # DNA-02.6, verbatim
        self.assertIn("=== 8 · ", out)                                     # always-on section
        self.assertNotIn("Màn kịch tự tiêu diệt", out)                     # Ep3 not in this batch
        self.assertEqual(out.count("Cực Đoan Hóa Sự Lăng Mạ"), 1)          # 2.4 sits inside always-on 2: printed once

    def test_bind_by_episode_list(self):
        self.plan(["| 1 | C1 | a | b | c | 2.4 | 1.5 | M1 |",
                   "| 3 | C8 | a | b | c | DNA-06.2 | 2.0 | O1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "--eps", "3")
        self.assertEqual(rc, 0, out)
        self.assertIn("Màn kịch tự tiêu diệt", out)

    def test_bind_points_at_lines_of_a_dna_loaded_whole(self):
        """E 06/12/2026: a DNA whose full text is in the caller's load is not pasted a second time; same ids, line ranges."""
        self.plan(["| 3 | C8 | a | b | c | DNA-06.2 | 2.0 | O1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "--eps", "3", "--loaded", "BATCONG_QUABAO")
        self.assertEqual(rc, 0, out)
        self.assertIn("Ep3: DNA-06.2", out)
        self.assertRegex(out, r"DNA-06\.2 dòng \d+–\d+")
        self.assertNotIn("Màn kịch tự tiêu diệt", out)

    def test_unknown_id_in_plan_stops(self):
        self.plan(["| 1 | C1 | a | b | c | DNA-6 | 1.5 | M1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "1")
        self.assertEqual(rc, 7, out)
        self.assertIn("DNA-6", out)

    def test_plan_without_column_gets_always_sections_only(self):
        head = "| Ep | Cụm / lượt | Mở bằng | Thay đổi chính | Kết bằng | Phút dự kiến | Cam kết (ID) |\n|---|---|---|---|---|---|---|\n"
        self.plan(["| 1 | C1 | a | b | c | 1.5 | M1 |"], head=head)
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "1")
        self.assertEqual(rc, 0, out)
        self.assertIn("không có cột `DNA (mục)`", out)
        self.assertIn("=== 7 · ", out)

    def test_planned_minutes_still_read_with_new_column(self):
        self.plan(["| 1 | C1 | a | b | c | 2.4 | 1.5 | M1 |", "| 2 | C1 | a | b | c |  | ~2.25 | — |"])
        sys.path.insert(0, str(self.root / "tools"))
        try:
            import importlib
            gate = importlib.import_module("gate")
            importlib.reload(gate)
            self.assertEqual(gate.planned_minutes(self.runp), {1: 1.5, 2: 2.25})
        finally:
            sys.path.pop(0)

    def test_pack_without_index_binds_nothing(self):
        mp = self.root / "genres/BATCONG_QUABAO/manifest.json"
        m = json.loads(mp.read_text(encoding="utf-8"))
        for k in ("sections", "bind_always", "identity", "tier_summary"):
            m.pop(k, None)
        mp.write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
        self.plan(["| 1 | C1 | a | b | c | 2.4 | 1.5 | M1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "1")
        self.assertEqual(rc, 0, out)
        self.assertIn("chưa có chỉ mục", out)

    def test_only_the_design_checker_works_from_card_03(self):
        """P3: the DNA comparison tables are made once, at step 3 (in its own card); step 7 judges the written scenes."""
        import importlib.util
        import types
        spec = importlib.util.spec_from_file_location("run_under_test2", self.root / "tools/run.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        fake = types.SimpleNamespace(run=self.runp, state={"genre": "BATCONG_QUABAO"})
        fake.stage_files = lambda s: mod.Runner.stage_files(fake, s)
        need = mod.Runner.required_reads(fake, "checker", "script_qc")
        self.assertNotIn("workflow/stages/03-design-check.md", need)
        self.assertIn("workflow/qc/GENERAL_QC.md", need)
        self.assertTrue(any("BATCONG_QUABAO_DNA" in x for x in need))         # the DNA itself is still read in full

    def test_v12_decisions_reach_the_excerpts(self):
        """P1/P3/P4 text is cut verbatim by code; section 4 no longer swallows the eight modules."""
        rc, out = run(self.root, "dna.py", "excerpt", "BATCONG_QUABAO", "DNA-06.1")
        self.assertEqual(rc, 0, out)
        self.assertIn("phải diễn ra ngay trước mặt kẻ ác để chúng tận mắt chứng kiến", out)
        self.assertIn("đồng minh không được tự tạo ra chiến thắng thay cho nhân vật chính", out)
        rc, out = run(self.root, "dna.py", "excerpt", "BATCONG_QUABAO", "6")
        self.assertIn("không cộng gộp máy móc module của mọi dòng", out)
        self.assertIn("là hướng ưu tiên cho dạng đó, không phải danh sách bắt buộc máy móc", out)
        self.assertIn("không chọn một module chủ đạo thì thiết kế phải giải thích lý do", out)
        self.assertIn("Năm cơ chế Tầng 1 là yêu cầu ở cấp toàn truyện", out)   # tier-1 obligation unchanged
        rc, out = run(self.root, "dna.py", "excerpt", "BATCONG_QUABAO", "5.0")
        self.assertIn("không bắt đúng ba hiệp", out)
        self.assertIn("không chấp nhận im lặng/ngoảnh đi thay thế", out)
        self.assertNotIn("DNA-01: ", out)
        rc, out = run(self.root, "dna.py", "excerpt", "BATCONG_QUABAO", "4")
        self.assertIn("Ca Phân Tích 2", out)
        self.assertNotIn("DNA-01: ", out)

    def test_bind_always_carries_module_reading_rule(self):
        self.plan(["| 1 | C1 | a | b | c | DNA-02.2 | 1.5 | M1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "1")
        self.assertEqual(rc, 0, out)
        self.assertIn("=== 5.0 · ", out)
        self.assertIn("Quy Tắc Đọc Bảy Mục Của Mỗi Module", out)


GQC = None


LEDGER_HEAD = "| Khoản | Ai / nhóm | Gieo ở | Mất gì / được hứa gì | Trả ở | Trả thế nào trên màn hình | Mức trả | Mã |"
WEAK_HEAD = "| Khoảnh khắc yếu | Chức năng trong truyện | Người xem đang chờ gì | Cảnh giữ mong chờ bằng gì | Sau cảnh đổi gì | Mã |"
REV_HEAD = ("| Cú đảo chiều | Bản lề IDEA giao cho ai | Nhân vật trung tâm làm gì ở bản lề | Vai trò nhân quả | Thế đổi do | "
            "Bên mất thế: chống đỡ → mất thế → mất gì → hậu quả | Tác dụng đảo chiều | Mã |")


def report(rows, verdict, open_n, blocking="none", extra="", prefix="O", aux=True, ledger=None, weak=None, rev=None):
    """A minimal well-formed QC report. With aux, it carries the Stage-2 tables (ledger, weak moments, reversals);
    the weak moment is linked to an automatic 'lựa chọn sáng tạo' row <prefix>90."""
    gqc = (REAL_ROOT / "workflow/qc/GENERAL_QC.md").read_text(encoding="utf-8").splitlines()[0]
    man = json.loads((REAL_ROOT / PACK / "manifest.json").read_text(encoding="utf-8"))
    dna_first = (REAL_ROOT / PACK / man["files"]["dna"]["path"]).read_text(encoding="utf-8").splitlines()[0].strip()
    lines = [gqc, dna_first,
             "# Bộ tiêu chí QC kịch bản Micro Drama — V1.4, bản cập nhật 09/11/2026", "", extra, "",
             "## Bản đồ lời hứa", "a", ""]
    rows = list(rows)
    if aux:
        wc = f"{prefix}90"
        lines += ["## Sổ tổn thất và mong chờ", LEDGER_HEAD, "|---|---|---|---|---|---|---|---|",
                  ledger or "| K1 | Ana | Ep1 | việc làm | Ep2 | lấy lại trước cả phòng | trả | — |", "",
                  "## Khoảnh khắc yếu và mạnh", WEAK_HEAD, "|---|---|---|---|---|---|",
                  weak or f"| Ep1 sc2 | gieo bí mật | Ana có bị lộ không | đồng hồ đếm ngược trên bàn | Ana mất đồng minh | {wc} |", "",
                  "## Cú đảo chiều", REV_HEAD, "|---|---|---|---|---|---|---|---|",
                  rev or "| Ep2 | Ana | Ana đọc nhật ký trước phòng | đạt | hành vi người: Ana đọc to dòng nhật ký (nguồn: Ep2) | Vic chối → mất ghế | đạt | — |", ""]
        rows.append((wc, "1", "Ep1 sc2", "khoảnh khắc yếu", "lựa chọn sáng tạo", "có lực hút: đếm ngược", "—"))
    lines += ["## Kiểm làm mềm", "b", "",
              "| Mã | Lớp | Tập/cảnh | Phát hiện và bằng chứng | Trạng thái | Xử lý / căn cứ | Bước kiểm |",
              "|----|-----|----------|-------------------------|------------|----------------|-----------|"]
    lines += ["| " + " | ".join(r) + " |" if len(r) == 7 else f"| {r[0]} | 1 | ep1 | x.{'' if r[1] == 'lựa chọn sáng tạo' else ' Hụt: G3'} | {r[1]} | y. Tác dụng phụ: không | — |"
              for r in rows]
    lines += ["", "## Gate", "STANDARD-FILES: …", "READ-COVERAGE: all", f"VERDICT: {verdict}",
              f"REQUIRED-OPEN: {open_n}", f"BLOCKING: {blocking}"]
    return "\n".join(lines) + "\n"


class Gate(unittest.TestCase):
    def setUp(self):
        self.root = copy_tree()
        self.run = self.root / "runs/t"
        (self.run / "qc").mkdir(parents=True)
        (self.run / "episodes").mkdir()
        _, out = run(self.root, "dna.py", "resolve", "BATCONG_QUABAO")
        info = json.loads(out)
        (self.run / "run.json").write_text(json.dumps({"genre": "BATCONG_QUABAO", "dna_files": info["files"],
                                                       "target_minutes": "30-40"}), encoding="utf-8")
        for f in ("01-story-design.md", "characters.md"):
            (self.run / f).write_text("x\n", encoding="utf-8")
        (self.run / "02-episode-plan.md").write_text("| Ep | a | b | c | d | Phút dự kiến | Cam kết |\n|---|---|---|---|---|---|---|\n| 1 | a | b | c | d | 2.0 | C1 |\n| 2 | a | b | c | d | 2.0 | — |\n", encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def w(self, name, text):
        (self.run / "qc" / name).write_text(text, encoding="utf-8")

    def test_report_citing_old_dna_version_does_not_open(self):
        """A run resolved on DNA V1.3 needs a report that read V1.3: quoting the V1.2 first line keeps the gate closed."""
        v12 = report([], "Đạt", 0)
        self.assertIn("MICRO_DRAMA_DNA_V1.3:", v12)
        self.w("design-check.md", v12.replace("MICRO_DRAMA_DNA_V1.3:", "MICRO_DRAMA_DNA_V1.2:"))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)
        self.assertIn("MICRO_DRAMA_DNA_V1.3", out)
        self.w("design-check.md", v12)
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 0, out)

    def test_open_item_closes_gate(self):
        self.w("design-check.md", report([("O1", "phải sửa")], "Sửa cục bộ", 1))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)
        self.assertIn("O1", out)

    def test_fixed_and_rechecked_opens_gate(self):
        # r023 S4: a closing 'đã sửa' quotes the old text ('Trước:') and the new text ('Sau:') and weighs side effects
        (self.run / "01-story-design.md").write_text("C3: Vic folds at once without a word.\n", encoding="utf-8")
        self.w("design-check.md", report([("O1", "phải sửa"), ("O2", "lựa chọn sáng tạo")], "Sửa cục bộ", 1))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        (self.run / "01-story-design.md").write_text("C3: Vic grabs the ledger and shouts at the board.\n", encoding="utf-8")
        fixed = ("O1", "1", "C3", 'Trước: "Vic folds at once" Sau: "Vic grabs the ledger"', "đã sửa",
                 "Kiểm lại C3. Tác dụng phụ: không", "—")
        self.w("design-recheck-1.md", report([fixed, ("O2", "lựa chọn sáng tạo")], "Đạt", 0))
        run(self.root, "gate.py", "seal", str(self.run), "design-recheck", str(self.run / "qc/design-recheck-1.md"))
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 0, out)

    def test_downgrade_without_fix_closes(self):
        self.w("design-check.md", report([("O1", "phải sửa")], "Sửa cục bộ", 1))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.w("design-recheck-1.md", report([("O1", "lựa chọn sáng tạo")], "Đạt", 0))
        run(self.root, "gate.py", "seal", str(self.run), "design-recheck", str(self.run / "qc/design-recheck-1.md"))
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)
        self.assertIn("hạ từ", out)

    def test_dropped_code_in_recheck_closes(self):
        self.w("design-check.md", report([("O1", "phải sửa"), ("O2", "phải sửa")], "Sửa cục bộ", 2))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.w("design-recheck-1.md", report([("O1", "đã sửa")], "Đạt", 0))
        run(self.root, "gate.py", "seal", str(self.run), "design-recheck", str(self.run / "qc/design-recheck-1.md"))
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)
        self.assertIn("O2", out)

    def test_stale_after_edit_closes(self):
        self.w("design-check.md", report([], "Đạt", 0))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 0, out)
        (self.run / "characters.md").write_text("changed after seal\n", encoding="utf-8")
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 2, out)      # r023: closed, and only a review of the changed hunks can reopen it
        self.assertIn("QC đã cũ", out)

    def test_report_edited_after_seal_closes(self):
        self.w("design-check.md", report([], "Đạt", 0))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.w("design-check.md", report([], "Đạt", 0) + "\nedited\n")
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)

    def test_lint_report_is_read_only(self):
        """E 06/12/2026: the checker can lint its draft; the same problems as seal, and no seal is written."""
        self.w("design-check.md", report([("O1", "để sau")], "Đạt", 0, extra="See also O3 in cluster 4."))
        rc, out = run(self.root, "gate.py", "lint-report", str(self.run), "design-check", "qc/design-check.md")
        self.assertEqual(rc, 1, out)
        self.assertIn("not allowed", out)
        self.assertIn("O3", out)
        self.assertFalse((self.run / ".gate" / "seals.json").exists())
        self.w("design-check.md", report([], "Đạt", 0))
        rc, out = run(self.root, "gate.py", "lint-report", str(self.run), "design-check", "qc/design-check.md")
        self.assertEqual(rc, 0, out)
        self.assertFalse((self.run / ".gate" / "seals.json").exists())

    def test_creative_choice_cannot_name_an_unmet_promise(self):
        """06/12/2026 (idea015 R9 class): a row the checker files as taste while naming what is unmet is refused."""
        row = ("O1", "1", "Ep2", "Tessa im lặng, người khác bào chữa thay. Hụt: G2", "lựa chọn sáng tạo", "nhịp chậm hợp tông", "—")
        self.w("design-check.md", report([row], "Đạt", 0))
        rc, out = run(self.root, "gate.py", "lint-report", str(self.run), "design-check", "qc/design-check.md")
        self.assertEqual(rc, 1, out)
        self.assertIn("O1: 'lựa chọn sáng tạo' while the finding names 'Hụt:'", out)

    def test_deferral_and_unlisted_code_are_problems(self):
        self.w("design-check.md", report([("O1", "để sau")], "Đạt", 0, extra="See also O3 in cluster 4."))
        rc, out = run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.assertIn("not allowed", out)
        self.assertIn("O3", out)
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)

    def test_required_open_mismatch_and_missing_standard_line(self):
        txt = report([("O1", "cần xác minh")], "Sửa cục bộ", 0).replace("bản cập nhật 09/11/2026", "bản sửa 06/11/2026")
        self.w("design-check.md", txt)
        rc, out = run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.assertIn("REQUIRED-OPEN 0 != open rows in table 1", out)
        self.assertIn("does not quote standard first line", out)

    def test_must_fix_needs_unmet_mechanism_and_side_effect(self):
        txt = report([("O1", "phải sửa")], "Sửa cục bộ", 1).replace("x. Hụt: G3", "x").replace("y. Tác dụng phụ: không", "y")
        self.w("design-check.md", txt)
        rc, out = run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.assertIn("without 'Hụt:'", out)
        self.assertIn("without 'Tác dụng phụ:'", out)

    def test_first_report_needs_the_three_gates_before_findings(self):
        txt = report([], "Đạt", 0).replace("## Bản đồ lời hứa", "## Something else")
        self.w("design-check.md", txt)
        rc, out = run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.assertIn("Ba cổng", out)
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)

    def test_recheck_with_fixes_needs_softening_check(self):
        self.w("design-check.md", report([("O1", "phải sửa")], "Sửa cục bộ", 1))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        (self.run / "01-story-design.md").write_text("fixed\n", encoding="utf-8")
        self.w("design-recheck-1.md", report([("O1", "đã sửa")], "Đạt", 0).replace("## Kiểm làm mềm", "## Other"))
        rc, out = run(self.root, "gate.py", "seal", str(self.run), "design-recheck", str(self.run / "qc/design-recheck-1.md"))
        self.assertIn("Kiểm làm mềm", out)
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)

    def test_runtime_projection(self):
        ep = '# EPISODE 1 — "T"\nEst. Runtime: ~9.9 min\nCharacters: A\nDeviations: none\n\n---\n\n## Scene 1\n**INT. X — DAY**\n\nShe walks in.\n\n**ANA** (flat) "' + " ".join(["word"] * 240) + '"\n'
        (self.run / "episodes/ep01.md").write_text(ep, encoding="utf-8")
        rc, out = run(self.root, "gate.py", "runtime", str(self.run))
        self.assertEqual(rc, 0, out)
        text = (self.run / "episodes/ep01.md").read_text(encoding="utf-8")
        self.assertIn("Est. Runtime: ~2.0 min", text)
        md = (self.run / "runtime.md").read_text(encoding="utf-8")
        self.assertIn("Dự phóng toàn phim", md)
        self.assertIn("Ước tính từ chữ, không phải thời lượng thật", md)
        # speech and action follow each other on screen: they add up (15/12/2026; the earlier rule took the larger of the two)
        p = self.run / "episodes/ep01.md"
        p.write_text(text.replace("She walks in.", "She walks in." + " She crosses the yard." * 50), encoding="utf-8")
        run(self.root, "gate.py", "runtime", str(self.run))
        self.assertIn("Est. Runtime: ~3.0 min", p.read_text(encoding="utf-8"))

    def test_runtime_names_a_scene_the_video_side_cannot_read(self):
        # P4: '**MONTAGE — …**' headings (r031, r032, r035, t6) stopped the Seedance intake after the whole film was written
        for head, bad in (("**MONTAGE — THE COLLECTION — DAY**", True), ("**INT. X — DAY**", False), ("**INT./EXT. CAR — NIGHT**", False)):
            (self.run / "episodes/ep02.md").write_text(f'# EPISODE 2 — "T"\nEst. Runtime: ~1 min\n\n---\n\n## Scene 3\n{head}\n\nShe walks.\n', encoding="utf-8")
            _, out = run(self.root, "gate.py", "runtime", str(self.run))
            self.assertEqual("ep02 Scene 3" in out, bad, out)

    def test_runtime_names_a_line_of_dialogue_the_video_side_cannot_read(self):
        # H1 (17/12/2026): P1 of the A6 acceptance stopped the Seedance intake on its first line here, after the film was sealed
        for line, bad in (('**ANA** "No. Dad, sit down." To Maggie: "Get out of my house."', True),
                          ('**ANA** "No." and then she leaves', True),
                          ('**ANA** (to Maggie) "Get out of my house."', False),
                          ('**ANA** "Part one." (beat) "Part two." She lays down a page. "Part three." (but she stays)', False),
                          ('**ANA** "I said—" She can\'t finish it.', False),
                          ('**ANA** (V.O.): I never told him.', False),
                          ('**INT./EXT. CAR — NIGHT**', False)):
            (self.run / "episodes/ep02.md").write_text(f'# EPISODE 2 — "T"\nEst. Runtime: ~1 min\n\n---\n\n## Scene 1\n**INT. X — DAY**\n\n{line}\n', encoding="utf-8")
            _, out = run(self.root, "gate.py", "runtime", str(self.run))
            self.assertEqual("ep02 dòng 9" in out, bad, line + "\n" + out)
            self.assertEqual("- **Dòng thoại" in (self.run / "runtime.md").read_text(encoding="utf-8"), bad)   # '- **' lines reach the next batch

    def test_runtime_says_where_the_opening_is_at_thirty_seconds(self):
        # P4: the IDEA asked for a hook inside 30 s, the script had it at 56 s and 76 s, and no measure showed it
        ep = ('# EPISODE 1 — "T"\nEst. Runtime: ~1 min\n\n---\n\n## Scene 1\n**INT. X — DAY**\n\n**ANA** "' + "word " * 49 + '"\n'
              '> SCENE INTENT: ' + "note " * 200 + '\n\n**VIC** "The call lands here now right at the thirtieth second of it all."\n\n'
              '## Scene 2\n**INT. Y — DAY**\n\n' + "step " * 100 + "\n")
        (self.run / "episodes/ep01.md").write_text(ep, encoding="utf-8")
        _, out = run(self.root, "gate.py", "runtime", str(self.run))
        line = next(l for l in out.splitlines() if "Mở phim (Ep1)" in l)
        self.assertIn("The call lands here", line)
        self.assertIn("giây 31, 60.", line)


EP1 = '# EPISODE 1 — "T"\nEst. Runtime: ~1.0 min\nCharacters: Ana, Vic\nDeviations: none\n\n---\n\n## Scene 1\n**INT. HALL — NIGHT**\n\nVic grips the podium.\n\n**ANA** "Nobody is coming for you tonight."\n\nVic\'s hand drops.\n'
EP2 = '# EPISODE 2 — "U"\nEst. Runtime: ~1.0 min\nCharacters: Ana\nDeviations: none\n\n---\n\n## Scene 1\n**INT. ROOM — DAY**\n\n**ANA** "The bells are back on the wall."\n'
DEFER_O1 = ("O1", "1", "C8 · Ep1", "Lời phán có thể nén phản ứng.", "kiểm ở bước sau",
            "Phép kiểm: câu 'nobody' đứng một mình và có phản ứng nhìn thấy. Tiêu chí: có phản ứng. "
            "Vì sao bước này không đo được: thoại hoàn chỉnh chưa viết.", "bước 7")


class CarryOver(unittest.TestCase):
    """M1: a design item deferred with 'kiểm ở bước sau' must be answered by code, with evidence, in the script QC."""

    def setUp(self):
        Gate.setUp(self)
        (self.run / "draft-1/episodes").mkdir(parents=True)
        for d in ("episodes", "draft-1/episodes"):
            (self.run / d / "ep01.md").write_text(EP1, encoding="utf-8")
            (self.run / d / "ep02.md").write_text(EP2, encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    w = Gate.w

    def seal(self, stage, name, rows, verdict="Đạt", n_open=0, **kw):
        self.w(name, report(rows, verdict, n_open, prefix="O" if stage.startswith("design") else "R", **kw))
        return run(self.root, "gate.py", "seal", str(self.run), stage, str(self.run / "qc" / name))

    def design_with_deferral(self, step="bước 7"):
        self.seal("design-check", "design-check.md", [DEFER_O1[:6] + (step,), ("O2", "lựa chọn sáng tạo")])
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 0, out)

    def script_gate(self):
        return run(self.root, "gate.py", "check", str(self.run), "--gate", "script")

    @staticmethod
    def answer(status, evidence, where="Ep1 sc1"):
        return ("O1", "1", where, evidence, status, "Tiêu chí đạt. Tác dụng phụ: không", "—")

    def test_carry_lists_deferred_item(self):
        self.design_with_deferral()
        rc, out = run(self.root, "gate.py", "carry", str(self.run))
        self.assertEqual(rc, 0, out)
        self.assertIn("| O1 |", out)
        self.assertIn("QC kịch bản (bước 7)", out)
        self.assertNotIn("| O2 |", out)

    def test_unanswered_deferral_closes_script_gate(self):
        self.design_with_deferral()
        _, out = self.seal("script-qc", "script-qc.md", [("R1", "lựa chọn sáng tạo")])
        self.assertIn("mang sang", out)
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        self.assertIn("O1", out)
        self.assertIn("không có dòng trả lời theo mã", out)

    def test_formal_confirmation_is_not_evidence(self):
        self.design_with_deferral()
        self.seal("script-qc", "script-qc.md", [self.answer("đã kiểm", "Đạt, như thiết kế.")])
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        self.assertIn("thiếu bằng chứng", out)

    def test_quote_not_in_script_is_not_evidence(self):
        self.design_with_deferral()
        self.seal("script-qc", "script-qc.md", [self.answer("đã kiểm", 'Ana nói "You will lose everything tonight" và Vic sững lại.')])
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        self.assertIn("trích dẫn nguyên văn", out)

    def test_answer_must_cite_episode_of_original_item(self):
        self.design_with_deferral()
        self.seal("script-qc", "script-qc.md", [self.answer("đã kiểm", 'Ep2: "The bells are back on the wall."', where="Ep2")])
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        self.assertIn("mục gốc (Ep1)", out)

    def test_episode_list_after_one_ep_counts_every_episode(self):
        sys.path.insert(0, str(REAL_ROOT / "tools"))
        import gate
        self.assertEqual(gate.ep_refs("K5–K7, Ep9, 11, 13, 15"), {9, 11, 13, 15})
        self.assertEqual(gate.ep_refs("Ep2–4, 7 và Ep12"), {2, 3, 4, 7, 12})
        self.assertEqual(gate.ep_refs("Ep12, 11:52 PM"), {12})
        self.assertEqual(gate.ep_refs("Ep3, 2 cảnh; Ep5, 40 s"), {3, 5})

    def test_later_answer_with_evidence_supersedes_earlier_bad_one(self):
        self.design_with_deferral()
        self.seal("script-qc", "script-qc.md", [self.answer("đã kiểm", "Đạt, như thiết kế.")])
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        self.seal("script-recheck", "script-recheck-1.md",
                  [self.answer("đã kiểm", "Câu “Nobody is coming for you tonight.” đứng riêng; ngay sau: “Vic's hand drops.”")])
        rc, out = self.script_gate()
        self.assertEqual(rc, 0, out)
        self.assertNotIn("thiếu bằng chứng", out)

    def test_later_bad_answer_still_closes(self):
        self.design_with_deferral()
        self.seal("script-qc", "script-qc.md",
                  [self.answer("đã kiểm", "Câu “Nobody is coming for you tonight.” đứng riêng; ngay sau: “Vic's hand drops.”")])
        self.seal("script-recheck", "script-recheck-1.md", [self.answer("đã kiểm", "Đạt, như thiết kế.")])
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        self.assertIn("thiếu bằng chứng", out)

    def test_answer_with_episode_and_real_quote_opens(self):
        self.design_with_deferral()
        _, out = self.seal("script-qc", "script-qc.md",
                           [self.answer("đã kiểm", "Câu “Nobody is coming for you tonight.” đứng riêng; ngay sau: “Vic's hand drops.”")])
        self.assertNotIn("problem", out)
        rc, out = self.script_gate()
        self.assertEqual(rc, 0, out)

    def test_creative_choice_or_redeferral_does_not_answer(self):
        self.design_with_deferral()
        for st in ("lựa chọn sáng tạo", "kiểm ở bước sau"):
            row = self.answer(st, 'Ep1 "Nobody is coming for you tonight."')
            self.seal("script-qc", "script-qc.md", [row[:6] + ("video",)])
            rc, out = self.script_gate()
            self.assertEqual(rc, 1, out)
            self.assertIn(f"trả lời bằng '{st}'", out)

    def test_must_fix_then_fixed_with_evidence_opens(self):
        self.design_with_deferral()
        self.seal("script-qc", "script-qc.md", [self.answer("phải sửa", "Ep1 thiếu phản ứng. Hụt: G3")], "Sửa cục bộ", 1)
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        (self.run / "episodes/ep01.md").write_text(EP1.replace("Vic's hand drops.", "Vic's hand drops. The pager dies."), encoding="utf-8")
        self.seal("script-recheck", "script-recheck-1.md", [self.answer(
            "đã sửa", 'Trước: Ep1 chỉ có "Vic\'s hand drops." Sau: Ep1 nay có "The pager dies." sau câu của Ana.')])
        rc, out = self.script_gate()
        self.assertEqual(rc, 0, out)

    def test_deferral_survives_recheck_that_omits_it(self):
        # r020 pattern: O4/O12 deferred in recheck-1, not listed again in recheck-2
        (self.run / "01-story-design.md").write_text("C4: Vic folds at once without a word.\n", encoding="utf-8")
        self.seal("design-check", "design-check.md", [("O3", "phải sửa")], "Sửa cục bộ", 1)
        (self.run / "01-story-design.md").write_text("C4: Vic stalls the vote for an hour.\n", encoding="utf-8")
        self.seal("design-recheck", "design-recheck-1.md", [("O3", "phải sửa"), DEFER_O1], "Sửa cục bộ", 1)
        (self.run / "01-story-design.md").write_text("C4: Vic grabs the ledger and shouts.\n", encoding="utf-8")
        self.seal("design-recheck", "design-recheck-2.md", [(
            "O3", "1", "C4", 'Trước: "Vic stalls the vote" Sau: "Vic grabs the ledger"', "đã sửa", "Tác dụng phụ: không", "—")])
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 0, out)
        self.seal("script-qc", "script-qc.md", [])
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        self.assertIn("design-recheck-1.md", out)

    def test_design_cannot_hand_straight_to_video(self):
        # owner 22/11: a text-checkable item may not skip the script QC by naming storyboard/video
        _, out = self.seal("design-check", "design-check.md", [DEFER_O1[:6] + ("storyboard / video",)])
        self.assertIn("giao thẳng", out)
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)
        _, out = run(self.root, "gate.py", "carry", str(self.run))
        self.assertIn("QC kịch bản (bước 7)", out)
        self.seal("script-qc", "script-qc.md", [])
        rc, out = self.script_gate()
        self.assertEqual(rc, 1, out)
        self.assertIn("O1", out)

    def test_deferral_without_responsible_step_is_problem(self):
        _, out = self.seal("design-check", "design-check.md", [DEFER_O1[:6] + ("—",)])
        self.assertIn("without 'Bước kiểm'", out)
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)

    @unittest.skipUnless((REAL_ROOT / "runs/r020-bells/.gate/seals.json").exists(), "r020 data not present")
    def test_replay_r020_closes_on_o4_o5_o12(self):
        src = REAL_ROOT / "runs/r020-bells"
        dst = self.root / "runs/r020-copy"
        shutil.copytree(src, dst)
        rc, out = run(self.root, "gate.py", "check", str(dst), "--gate", "script")
        self.assertEqual(rc, 1, out)
        for code in ("O4", "O5", "O12"):
            self.assertIn(f"{code} ('kiểm ở bước sau'", out)
        self.assertEqual((src / ".gate/seals.json").read_bytes(), (dst / ".gate/seals.json").read_bytes())

    # ---- owner notes 22/11 on Stage 2: hand-offs keep code/test/criterion/receiver; open items cannot vanish ----
    def test_to_verify_cannot_vanish_or_be_downgraded(self):
        self.seal("design-check", "design-check.md", [("O1", "cần xác minh")], "Sửa cục bộ", 1)
        self.seal("design-recheck", "design-recheck-1.md", [])
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)
        self.assertIn("O1 (cần xác minh", out)
        self.seal("design-recheck", "design-recheck-2.md", [("O1", "lựa chọn sáng tạo")])
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)
        self.assertIn("bị hạ từ 'cần xác minh'", out)

    def test_to_verify_closed_by_verification_opens(self):
        # r023 S4: 'đã kiểm' on a 'cần xác minh' quotes the evidence found in the item's scope
        (self.run / "01-story-design.md").write_text("C2: Ana keeps the only key to the vault.\n", encoding="utf-8")
        self.seal("design-check", "design-check.md", [("O1", "cần xác minh")], "Sửa cục bộ", 1)
        self.seal("design-recheck", "design-recheck-1.md", [(
            "O1", "1", "C2", 'Thiết kế ghi rõ: "keeps the only key"', "đã kiểm", "Đạt. Tác dụng phụ: không", "—")])
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 0, out)

    def test_script_handoff_keeps_test_criterion_and_post_script_receiver(self):
        self.design_with_deferral()
        good = 'Ep1 "Nobody is coming for you tonight." đứng riêng; đạt.'
        ok_o1 = self.answer("đã kiểm", good)
        bad = ("R5", "1", "Ep1", "nhịp im lặng sau câu của Ana", "kiểm ở bước sau", "đo khi dựng", "bước 7")
        _, out = self.seal("script-qc", "script-qc.md", [ok_o1, bad])
        self.assertIn("thiếu 'Phép kiểm:'", out)
        self.assertIn("thiếu 'Vì sao bước này không đo được:'", out)
        self.assertIn("chỉ giao cho storyboard/render/video/dựng", out)
        good_r5 = ("R5", "1", "Ep1", "nhịp im lặng sau câu của Ana", "kiểm ở bước sau",
                   "Phép kiểm: đo độ dài khoảng lặng. Tiêu chí: ≥ 2 giây trước phản ứng. "
                   "Vì sao bước này không đo được: độ dài khoảng lặng chỉ có ở bản dựng.", "dựng / video")
        _, out = self.seal("script-qc", "script-qc.md", [ok_o1, good_r5])
        self.assertNotIn("problem", out)
        rc, out = self.script_gate()
        self.assertEqual(rc, 0, out)
        _, out = run(self.root, "gate.py", "carry", str(self.run))
        self.assertIn("Chuyển cho công đoạn sau kịch bản", out)
        self.assertIn("| R5 |", out)

    def test_split_handoff_links_must_be_mutual(self):
        self.design_with_deferral()
        o1 = self.answer("đã kiểm", 'Ep1 "Nobody is coming for you tonight." đứng riêng; vế khoảng lặng: liên kết: R5')
        r5 = ("R5", "1", "Ep1", "vế khoảng lặng của O1", "kiểm ở bước sau",
              "Phép kiểm: đo khoảng lặng. Tiêu chí: ≥ 2 giây. Vì sao bước này không đo được: chỉ có ở bản dựng.", "video")
        _, out = self.seal("script-qc", "script-qc.md", [o1, r5])
        self.assertIn("R5 không liên kết lại O1", out)
        r5b = r5[:3] + ("vế khoảng lặng của O1; liên kết: O1",) + r5[4:]
        _, out = self.seal("script-qc", "script-qc.md", [o1, r5b])
        self.assertNotIn("problem", out)
        o1x = self.answer("đã kiểm", 'Ep1 "Nobody is coming for you tonight." liên kết: R9')
        _, out = self.seal("script-qc", "script-qc.md", [o1x])
        self.assertIn("'liên kết: R9' trỏ tới mã không có", out)


class Stage2Tables(unittest.TestCase):
    """M2–M5: ledger of losses/promises, weak moments by three questions, two independent reversal checks, logic fixes."""

    def setUp(self):
        Gate.setUp(self)

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    w = Gate.w

    def seal(self, rows, **kw):
        self.w("design-check.md", report(rows, kw.pop("verdict", "Đạt"), kw.pop("n_open", 0), **kw))
        return run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))

    def test_well_formed_report_has_no_problem(self):
        _, out = self.seal([])
        self.assertNotIn("problem", out)

    def test_first_report_needs_the_three_tables(self):
        _, out = self.seal([], aux=False)
        for words in ("Sổ tổn thất", "Mức trả", "Khoảnh khắc yếu", "Cú đảo chiều"):
            self.assertIn(words, out)
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)

    def test_recheck_does_not_need_the_tables(self):
        self.seal([])
        self.w("design-recheck-1.md", report([], "Đạt", 0, aux=False))
        _, out = run(self.root, "gate.py", "seal", str(self.run), "design-recheck", str(self.run / "qc/design-recheck-1.md"))
        self.assertNotIn("problem", out)

    def test_forgotten_group_needs_a_finding(self):
        # M2 / r020 V4: eleven residents removed before the main victim, never paid or mentioned again
        forgot = "| K2 | 11 cư dân bị đuổi trước | Ep11 | chỗ ở | — | — | bỏ quên | — |"
        _, out = self.seal([], ledger=forgot)
        self.assertIn("'bỏ quên' mà không có Mã", out)
        _, out = self.seal([("O1", "phải sửa")], verdict="Sửa cục bộ", n_open=1, ledger=forgot.replace("bỏ quên | — |", "bỏ quên | O1 |"))
        self.assertNotIn("problem", out)

    def test_group_paid_once_is_enough(self):
        # one row per group; no per-person payoff required
        _, out = self.seal([], ledger="| K2 | 11 cư dân | Ep11 | chỗ ở | Ep25 | tên họ trở lại bảng phòng | trả | — |")
        self.assertNotIn("problem", out)

    def test_paid_row_needs_where(self):
        _, out = self.seal([], ledger="| K1 | Ana | Ep1 | việc làm | — | — | trả | — |")
        self.assertIn("không ghi 'Trả ở'", out)

    def test_weak_moment_needs_three_answers_and_a_code(self):
        _, out = self.seal([], weak="| Ep12 | chuẩn bị cú lật | Okafor có tin không | — | — | — |")
        self.assertIn("không có Mã", out)
        self.assertIn("'Cảnh giữ mong chờ bằng gì' trống", out)
        self.assertIn("'Sau cảnh đổi gì' trống", out)

    def test_function_is_not_pull_for_creative_choice(self):
        # M4 / r020 R7: "cắt đi thì cú lật mất cơ sở" accepted as the reason the weak scene holds
        for pull in ("cần cho cú lật ở Ep21",
                     "luật ở đây là điều kiện công bằng của cú lật Ep17. Cắt đi thì cú lật mất cơ sở"):  # r020 R7 wording
            weak = f"| Ep12 | luật cho cú lật | Okafor có tin không | {pull} | Emily có quyền | O90 |"
            _, out = self.seal([], weak=weak)
            self.assertIn("ghi chức năng", out)

    def test_weak_moment_without_confrontation_is_fine(self):
        weak = "| Ep9 | tình cảm | hai mẹ con có kịp nói không | đếm giờ trước khi xe đến | Ruth gọi tên con lần đầu | O90 |"
        _, out = self.seal([], weak=weak)
        self.assertNotIn("problem", out)

    def test_reversal_checks_are_independent(self):
        # M3 / r020 V1: effect may be strong while the central character is absent at the hinge
        rev = "| Ep24 | Emily | vắng; Okafor tuyên bố | hụt | tuyên bố của người có thẩm quyền | Victoria gọi không ai nghe | đạt | — |"
        _, out = self.seal([], rev=rev)
        self.assertIn("phép kiểm không đạt mà không có Mã", out)
        _, out = self.seal([("O1", "phải sửa")], verdict="Sửa cục bộ", n_open=1, rev=rev.replace("| đạt | — |", "| đạt | O1 |"))
        self.assertNotIn("problem", out)

    def test_absent_at_hinge_cannot_be_creative_choice(self):
        # r020 R8: Emily absent from Ep23 while Eleanor resolves the dilemma; passed as 'lựa chọn sáng tạo'
        rev = ("| Ep23 | Emily | không có mặt trong văn bản Ep23 | hụt | tuyên bố của đồng minh thẩm quyền | "
               "Victoria bị gỡ tay | đạt | O90 |")
        _, out = self.seal([], rev=rev)
        self.assertIn("phải là 'phải sửa'", out)

    def test_institutional_turn_is_not_banned(self):
        rev = ("| Ep23 | Emily | Emily đưa nhật ký cho Okafor trước phòng | đạt | tuyên bố của người có thẩm quyền | "
               "Victoria cãi, rồi mất ghế trước nhà tài trợ | đạt | — |")
        _, out = self.seal([], rev=rev)
        self.assertNotIn("problem", out)

    def test_reversal_needs_both_verdicts(self):
        _, out = self.seal([], rev="| Ep24 | Emily | Emily nói | tốt | hành vi | x | — | — |")
        self.assertIn("phải là đạt / một phần / hụt", out)

    def test_logic_fix_names_direction_and_justifies_new_rule(self):
        # M5 / r020 RC3: call-system rules grew 197 → 468 words over two fix rounds
        base = ("O1", "1", "Ep12", "giờ định tuyến mâu thuẫn. Hụt: G8", "phải sửa")
        _, out = self.seal([base + ("Sửa: thêm khung giờ. Tác dụng phụ: không", "—")], verdict="Sửa cục bộ", n_open=1)
        self.assertIn("thiếu 'Hướng sửa:'", out)
        _, out = self.seal([base + ("Hướng sửa: thêm quy tắc khung giờ. Tác dụng phụ: +1 quy tắc", "—")], verdict="Sửa cục bộ", n_open=1)
        self.assertIn("mà không ghi vì sao", out)
        _, out = self.seal([base + ("Hướng sửa: hành động — Denise tự tắt chuông trước mặt Emily. Tác dụng phụ: 0 quy tắc thêm", "—")],
                           verdict="Sửa cục bộ", n_open=1)
        self.assertNotIn("problem", out)

    def test_logic_fix_reads_only_the_direction_clause(self):
        # K1 / T3: three real rows were flagged because "không thêm quy tắc" in 'Tác dụng phụ' was read as an added rule
        base = ("R1", "1", "Ep12", "bốn mệnh đề luật. Hụt: G8", "phải sửa")
        t3_rows = [  # wording of t3-b R1, t3-b R6, t3-a R5
            'Hướng sửa: bớt quy tắc. Thay bốn câu bằng một quy tắc đọc được. Tác dụng phụ: không thêm quy tắc; giữ mối nối Ep17.',
            'Hướng sửa: đối đáp. Bỏ "With hers." hoặc nói rõ. Tác dụng phụ: không thêm quy tắc; không làm nhẹ hậu quả của Denise.',
            'Hướng sửa: đối đáp. Đổi thành "a Vietnam veteran". **Tác dụng phụ:** không đổi sức ép hay lời buộc tội; không thêm quy tắc.',
            'Hướng sửa: hành động, không thêm quy tắc. Tác dụng phụ: không.']
        for fix in t3_rows:
            _, out = self.seal([base + (fix, "—")], verdict="Sửa cục bộ", n_open=1)
            self.assertNotIn("problem", out, fix)
        # a 'vì' that only appears in the side-effect part does not justify an added rule
        _, out = self.seal([base + ("Hướng sửa: thêm quy tắc khung giờ. Tác dụng phụ: +1 quy tắc vì cần", "—")],
                           verdict="Sửa cục bộ", n_open=1)
        self.assertIn("mà không ghi vì sao", out)
        # a justified added rule passes
        _, out = self.seal([base + ("Hướng sửa: thêm quy tắc vì không hành động nào cho thấy giờ định tuyến. Tác dụng phụ: +1 quy tắc", "—")],
                           verdict="Sửa cục bộ", n_open=1)
        self.assertNotIn("problem", out)


AF_HEAD = "| Mục | Trọng số | Điểm | Bằng chứng | Đoạn yếu nhất |"


class R021Fixes(unittest.TestCase):
    """docs/PIPELINE_ROOT_CAUSE_R021_20261122.md D′2, D′4, D′6: form checks only; they say nothing about whether
    the weak point or the cause is judged right."""

    def setUp(self):
        CarryOver.setUp(self)

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    w = Gate.w
    seal = CarryOver.seal

    @staticmethod
    def af(cell):
        return "\n".join(["## Lớp 2", AF_HEAD, "|---|---|---|---|---|",
                          f"| B. Đối đầu | 15 | 8 | chuỗi ở Ep1 | {cell} |", "| Tổng | 100 | 84 | | |", ""])

    def test_weak_point_in_score_table_needs_a_code(self):
        # r021 design-check.md:112: "C3 Daniel 'says almost nothing' trước Troy" written in the A–F cell, no finding row
        _, out = self.seal("design-check", "design-check.md", [], extra=self.af("C3 nhân vật trung tâm nói rất ít trước đối thủ"))
        self.assertIn("không có Mã trong bảng phát hiện", out)
        rc, _ = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1)

    def test_weak_point_with_code_or_none_passes(self):
        row = ("O1", "1", "C3", "rút ngắn có chủ ý", "lựa chọn sáng tạo", "lý do", "—")
        _, out = self.seal("design-check", "design-check.md", [row], extra=self.af("C3 nói rất ít (O1)"))
        self.assertNotIn("problem", out)
        _, out = self.seal("design-check", "design-check.md", [], extra=self.af("không có"))
        self.assertNotIn("problem", out)

    def test_weak_point_code_must_exist(self):
        _, out = self.seal("design-check", "design-check.md", [], extra=self.af("C3 nói rất ít (O7)"))
        self.assertIn("O7 không có trong bảng phát hiện", out)

    def test_script_report_owes_no_design_table(self):
        """P3: ledger, weak moments, reversals and the three gates belong to the design report only."""
        rows = [("R1", "1", "Ep1", "The stake is missing. Hụt: G1", "phải sửa", "Sửa cảnh mở", "—"),
                ("R2", "1", "Ep1", "Dòng Characters thiếu một tên", "ghi nhận", "—", "—")]
        text = report(rows, "Sửa cục bộ", 1, prefix="R", aux=False).replace("## Bản đồ lời hứa", "## Đánh giá")
        self.w("script-qc.md", text)
        _, out = run(self.root, "gate.py", "seal", str(self.run), "script-qc", str(self.run / "qc/script-qc.md"))
        self.assertNotIn("problem", out)
        self.w("design-check.md", text.replace("R1", "O1").replace("R2", "O2"))
        _, out = run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        for words in ("Sổ tổn thất", "Ba cổng", "Tác dụng phụ", "'ghi nhận' not allowed"):
            self.assertIn(words, out)

    def test_a_named_loss_is_never_only_noted(self):
        rows = [("R1", "1", "Ep1", "Mở phim không kéo. Hụt: G1", "ghi nhận", "—", "—")]
        self.w("script-qc.md", report(rows, "Đạt", 0, prefix="R", aux=False))
        _, out = run(self.root, "gate.py", "seal", str(self.run), "script-qc", str(self.run / "qc/script-qc.md"))
        self.assertIn("an unmet promise is 'phải sửa'", out)

    def test_design_reversal_needs_no_episode_source(self):
        rev = "| C9 | Ana | Ana đọc nhật ký | đạt | thông báo của bên cho vay | Vic chối → mất ghế | đạt | — |"
        _, out = self.seal("design-check", "design-check.md", [], rev=rev)
        self.assertNotIn("problem", out)

class R021Binding(unittest.TestCase):
    """D′2: the confrontation chain (DNA section 4) reaches every episode, whatever the writer put in the DNA column."""

    def setUp(self):
        DnaBinding.setUp(self)

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    plan = DnaBinding.plan

    def test_confrontation_chain_bound_to_every_episode(self):
        # r021: section 4 was in the DNA column of Ep1–4 only
        self.plan(["| 1 | C1 | a | b | c |  | 1.5 | M1 |", "| 2 | C2 | a | b | c | 8.2 | 1.5 | M1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "2")
        self.assertEqual(rc, 0, out)
        self.assertIn("=== 4 · ", out)
        self.assertIn("7 mắt xích", out)


class ReadCoverage(unittest.TestCase):
    """The runner's proof that a file was loaded into the model's context (tools/readcheck.py)."""

    def setUp(self):
        self.d = Path(tempfile.mkdtemp(prefix="wfrc-"))
        self.f = self.d / "dna.md"
        self.f.write_text("".join(f"line {i}\n" for i in range(1, 11)), encoding="utf-8")
        sys.path.insert(0, str(REAL_ROOT / "tools"))
        import readcheck
        self.rc = readcheck

    def tearDown(self):
        shutil.rmtree(self.d, ignore_errors=True)

    def jsonl(self, name, chunks, compact_after=None):
        evs = []
        for i, (a, b) in enumerate(chunks):
            evs.append({"type": "assistant", "message": {"content": [{"type": "tool_use", "id": f"t{i}", "name": "Read",
                                                                       "input": {"file_path": str(self.f), "offset": a}}]}})
            body = "\n".join(f"{n:>6}\tline {n}" for n in range(a, b + 1))
            evs.append({"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": f"t{i}", "content": body}]}})
            if compact_after == i:
                evs.append({"type": "system", "subtype": "compact_boundary"})
        p = self.d / name
        p.write_text("\n".join(json.dumps(e) for e in evs), encoding="utf-8")
        return p

    def test_full_read_in_two_parts_counts(self):
        ok, lines, _ = self.rc.check([self.jsonl("a.jsonl", [(1, 6), (7, 10)])], [str(self.f)])
        self.assertTrue(ok, lines)

    def test_partial_read_fails(self):
        ok, lines, _ = self.rc.check([self.jsonl("a.jsonl", [(1, 6)])], [str(self.f)])
        self.assertFalse(ok)
        self.assertIn("7–10", lines[0])

    def test_resumed_session_needs_chain(self):
        first = self.jsonl("a.jsonl", [(1, 10)])
        second = self.jsonl("b.jsonl", [])
        self.assertFalse(self.rc.check([second], [str(self.f)])[0])
        self.assertTrue(self.rc.check([first, second], [str(self.f)])[0])

    def test_other_version_of_file_fails(self):
        j = self.jsonl("a.jsonl", [(1, 10)])
        self.f.write_text(self.f.read_text(encoding="utf-8").replace("line 4", "line four"), encoding="utf-8")
        ok, lines, _ = self.rc.check([j], [str(self.f)])
        self.assertFalse(ok)
        self.assertIn("differs", lines[0])

    def test_compaction_discards_earlier_reads(self):
        ok, lines, _ = self.rc.check([self.jsonl("a.jsonl", [(1, 10), (1, 3)], compact_after=0)], [str(self.f)])
        self.assertFalse(ok, lines)

    def test_grep_of_the_file_does_not_count_as_read(self):
        """r022 step 7: the checker used Grep -A on a card; only the Read tool counts as loading."""
        evs = [{"type": "assistant", "message": {"content": [{"type": "tool_use", "id": "g", "name": "Grep",
                                                              "input": {"pattern": "line", "path": str(self.f)}}]}},
               {"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "g",
                                                         "content": "\n".join(f"{n:>6}\tline {n}" for n in range(1, 11))}]}}]
        p = self.d / "g.jsonl"
        p.write_text("\n".join(json.dumps(e) for e in evs), encoding="utf-8")
        self.assertFalse(self.rc.check([p], [str(self.f)])[0])
        self.assertEqual(self.rc.gaps([p], [str(self.f)]), {str(self.f): [(1, 10)]})

    def test_gaps_lists_exact_missing_ranges(self):
        j = self.jsonl("a.jsonl", [(1, 3), (6, 7)])
        self.assertEqual(self.rc.gaps([j], [str(self.f)]), {str(self.f): [(4, 5), (8, 10)]})
        self.assertEqual(self.rc.gaps([self.jsonl("b.jsonl", [(1, 10)])], [str(self.f)]), {})


FAKE_CLAUDE = r'''
import json, os, re, sys
sys.stdin.reconfigure(encoding="utf-8"); sys.stdout.reconfigure(encoding="utf-8")
prompt = sys.stdin.read()
args = sys.argv[1:]
resume = args[args.index("--resume") + 1] if "--resume" in args else None
sid = resume or "sess-%d" % os.getpid()
mode = os.environ["FAKE_MODE"]
is_pre = prompt.startswith("[RUNNER PRELOAD")
repair = is_pre and "còn thiếu" in prompt[:300]
with open(os.environ["FAKE_LOG"], "a", encoding="utf-8") as f:
    f.write(json.dumps({"preload": is_pre, "repair": repair, "resume": resume,
                        "note": prompt.startswith("[RUNNER] Các file bắt buộc")}) + "\n")
def emit(o):
    o["session_id"] = sid
    print(json.dumps(o, ensure_ascii=False), flush=True)
if is_pre:
    reads = re.findall(r'Read\(file_path="([^"]+)", offset=(\d+), limit=(\d+)\)', prompt)
    if mode == "never":
        reads = []
    elif mode == "short" and not repair:
        reads = reads[:1]          # a model that stops early, and a first Read cut at 62 lines
    for i, (fp, off, lim) in enumerate(reads):
        off, lim = int(off), int(lim)
        if mode == "short" and not repair:
            lim = min(lim, 62)
        lines = open(fp, encoding="utf-8").read().splitlines()
        body = "\n".join("%6d\t%s" % (n, lines[n - 1]) for n in range(off, min(off + lim, len(lines) + 1)))
        tid = "t%d_%d" % (os.getpid(), i)
        emit({"type": "assistant", "message": {"content": [{"type": "tool_use", "id": tid, "name": "Read",
                                                           "input": {"file_path": fp, "offset": off, "limit": lim}}]}})
        emit({"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": tid, "content": body}]}})
emit({"type": "result", "total_cost_usd": 0.01, "duration_ms": 10, "result": "LOADED" if is_pre else "done", "is_error": False})
'''


class PreloadMechanism(unittest.TestCase):
    """r022: the writer read 157/567 DNA lines AFTER it had written; the checker never Read a card it was told to use.
    The runner now loads and proves the required files before it gives the task (tools/run.py preload)."""
    NEED = ["genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.3.md", "workflow/stages/03-design-check.md"]

    def setUp(self):
        import argparse
        import importlib.util
        import os
        self.root = copy_tree()
        self.tmp = Path(tempfile.mkdtemp(prefix="wfpre-"))
        (self.tmp / "fake_claude.py").write_text(FAKE_CLAUDE, encoding="utf-8")
        self.log = self.tmp / "calls.jsonl"
        self.env = {k: os.environ.get(k) for k in ("FAKE_MODE", "FAKE_LOG")}
        os.environ["FAKE_LOG"] = str(self.log)
        sys.path.insert(0, str(self.root / "tools"))
        import readcheck
        self.rc, self.rc_root = readcheck, readcheck.ROOT
        readcheck.ROOT = self.root
        spec = importlib.util.spec_from_file_location("wf_run_under_test", self.root / "tools" / "run.py")
        self.m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.m)
        self.m.readcheck = readcheck
        self.m.LOG_ROOT = self.tmp / "logs"
        self.m.CLAUDE_CMD = [sys.executable, "-B", str(self.tmp / "fake_claude.py")]
        self.runner = self.m.Runner(argparse.Namespace(slug="t", model="m", effort="e", idea="", minutes="", until="all"))

    def tearDown(self):
        import os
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
        return [json.loads(x) for x in self.log.read_text(encoding="utf-8").splitlines()] if self.log.exists() else []

    def test_every_role_is_denied_the_gate_runner_tools_and_log_paths(self):
        """Auth fix 23/11: agents may write story files only; .gate/, .runner/, run.json, tools/, ~/.claude and the log
        folder are denied for every role (an allowed Write otherwise reaches any path under acceptEdits)."""
        argv_log = self.tmp / "argv.jsonl"
        (self.tmp / "argv_claude.py").write_text(
            "import json, sys\nsys.stdin.read()\n"
            f"open(r'{argv_log}', 'a').write(json.dumps(sys.argv[1:]) + '\\n')\n"
            "print(json.dumps({'type': 'result', 'session_id': 's', 'is_error': False, 'result': 'ok'}))\n", encoding="utf-8")
        self.m.CLAUDE_CMD = [sys.executable, "-B", str(self.tmp / "argv_claude.py")]
        for role in self.m.TOOLS:
            self.runner.run_call(f"probe-{role}", role, "[RUNNER STAGE x] probe")
        logged = [json.loads(x) for x in argv_log.read_text().splitlines()]
        self.assertEqual(len(logged), len(self.m.TOOLS))
        want = ["Edit(runs/**/.gate/**)", "Edit(runs/**/.runner/**)", "Edit(runs/*/run.json)", "Edit(tools/**)", "Edit(~/.claude/**)"]
        for argv in logged:
            deny = argv[argv.index("--disallowedTools") + 1: argv.index("--output-format")]
            for rule in want:
                self.assertIn(rule, deny)
            self.assertTrue(any(r.startswith("Edit(//") and r.endswith("/logs/**)") for r in deny), deny)
        self.assertEqual(self.m.posix_rule(Path(r"D:\MICRO_DRAMA_DNA_TEST_LOGS")), "//d/MICRO_DRAMA_DNA_TEST_LOGS")

    def test_other_runs_are_unreadable_and_runner_backs_up_the_design(self):
        """E 06/12/2026: r037's writer read another film's design; the design backup before step 4 is the runner's copy."""
        (self.root / "runs" / "zz-other").mkdir(parents=True, exist_ok=True)
        rules = self.runner.other_runs()
        self.assertIn("Read(runs/zz-other/**)", rules)
        self.assertNotIn(f"Read(runs/{self.runner.run.name}/**)", rules)
        self.runner.run.mkdir(parents=True, exist_ok=True)
        (self.runner.run / "01-story-design.md").write_text("design v1", encoding="utf-8")
        self.runner.backup_design()
        (self.runner.run / "01-story-design.md").write_text("design v2", encoding="utf-8")
        self.runner.backup_design()                                    # once: a second call keeps the pre-fix copy
        self.assertEqual((self.runner.run / "backup-pre-design-fix" / "01-story-design.md").read_text(encoding="utf-8"),
                         "design v1")
        self.assertIn("Edit(runs/*/backup-pre-design-fix/**)", self.m.protected())

    def test_plans_cover_every_line_in_bounded_pieces(self):
        plan = self.m.read_plan(self.NEED)
        by = {}
        for p, off, lim in plan:
            self.assertLessEqual(lim, self.m.PRELOAD_CHUNK)
            by.setdefault(Path(p).name, []).append((off, off + lim - 1))
        for rel in self.NEED:
            n = len((self.root / rel).read_text(encoding="utf-8").splitlines())
            spans = by[Path(rel).name]
            self.assertEqual(spans[0][0], 1)
            self.assertEqual(spans[-1][1], n)
            self.assertTrue(all(a[1] + 1 == b[0] for a, b in zip(spans, spans[1:])))

    def test_complete_preload_then_task(self):
        import os
        os.environ["FAKE_MODE"] = "full"
        self.runner.call("stg", "checker", "TASK TEXT", need=self.NEED)
        c = self.calls()
        self.assertTrue(c[0]["preload"] and not c[0]["repair"])
        self.assertEqual([x["preload"] for x in c], [True, False])      # the task comes only after the preload
        self.assertTrue(c[-1]["note"])                                    # task prompt carries the runner's note
        self.assertEqual(c[-1]["resume"], c[0]["resume"] or c[-1]["resume"])
        self.assertIsNotNone(c[-1]["resume"])                             # task is given to the preloaded session
        self.assertTrue(self.runner.state["read_coverage"]["stg"]["ok"])
        self.assertEqual(self.runner.state["chains"]["stg"], ["stg.load", "stg"])

    def test_short_first_preload_is_repaired_before_the_task(self):
        import os
        os.environ["FAKE_MODE"] = "short"
        self.runner.call("stg", "writer", "TASK TEXT", need=self.NEED)
        c = self.calls()
        self.assertEqual([(x["preload"], x["repair"]) for x in c], [(True, False), (True, True), (False, False)])
        self.assertTrue(self.runner.state["read_coverage"]["stg"]["ok"])

    def test_never_reading_stops_before_any_task(self):
        import os
        os.environ["FAKE_MODE"] = "never"
        with self.assertRaises(self.m.Stop) as cm:
            self.runner.call("stg", "writer", "TASK TEXT", need=self.NEED)
        self.assertIn("tiền nạp không đủ", str(cm.exception))
        c = self.calls()
        self.assertEqual(len(c), 1 + self.m.PRELOAD_REPAIRS)
        self.assertTrue(all(x["preload"] for x in c))                    # the task was never given

    def test_resumed_call_reuses_earlier_logs_and_repairs_only_gaps(self):
        import os
        os.environ["FAKE_MODE"] = "full"
        self.runner.call("first", "checker", "T1", need=self.NEED)
        before = len(self.calls())
        self.runner.call("again", "checker", "T2", resume="sess-x", need=self.NEED, chain=self.runner.state["chains"]["first"])
        added = self.calls()[before:]
        self.assertEqual([x["preload"] for x in added], [False])        # nothing missing -> no preload call at all

    def test_files_without_requirements_are_unchanged(self):
        import os
        os.environ["FAKE_MODE"] = "full"
        self.runner.call("intake", "intake", "TASK TEXT")
        c = self.calls()
        self.assertEqual([(x["preload"], x["note"]) for x in c], [(False, False)])


# ======================= r023: dependency ledger, change review, closing proofs, owner decisions =======================
import os  # noqa: E402
import re  # noqa: E402

REVIEW_HEAD = ("## Thay đổi sau niêm phong\n| Thay đổi | File | Nội dung đổi | Tác động | Kết luận | Bằng chứng | Mã |\n"
               "|---|---|---|---|---|---|---|\n")
DESIGN_OLD = "C10: the foreman says the men won't cut for a man who can't pay.\n"
DESIGN_NEW = "C10: the foreman throws the gold offer back at him.\n"
R1_MUST = ("R1", "1", "Ep1 sc1", "Câu của Vic mâu thuẫn con số. Hụt: G4", "phải sửa", "Hướng sửa: đối đáp. Tác dụng phụ: không", "—")
R1_FIXED = ("R1", "1", "Ep1 sc1", 'Trước: "Vic\'s hand drops." Sau: "The pager dies."', "đã sửa",
            "Kiểm lại Ep1. Tác dụng phụ: không làm yếu đối đầu", "—")
R10 = lambda crit, extra="": ("R10", "1", "toàn phim", "Thời lượng thật" + extra, "kiểm ở bước sau",
                              f"Phép kiểm: đo bản dựng. Tiêu chí: {crit}. Vì sao bước này không đo được: chỉ có ở bản dựng",
                              "dựng/video")


def review(*rows):
    return REVIEW_HEAD + "\n".join("| " + " | ".join(r) + " |" for r in rows) + "\n"


def run_env(root, env, *args):
    e = dict(os.environ, **env)
    r = subprocess.run(PY + [str(root / "tools" / args[0])] + list(args[1:]), capture_output=True, text=True,
                       encoding="utf-8", env=e)
    return r.returncode, r.stdout + r.stderr


class R023Base(unittest.TestCase):
    def setUp(self):
        CarryOver.setUp(self)
        (self.run / "input.md").write_text("IDEA: a widow keeps her water.\n", encoding="utf-8")
        (self.run / "00-intake.md").write_text("GENRE: BATCONG_QUABAO\nTARGET: 30-40\n", encoding="utf-8")
        (self.run / "01-story-design.md").write_text(DESIGN_OLD, encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    w = Gate.w

    def seal(self, stage, name, rows, verdict="Đạt", n_open=0, extra=""):
        prefix = "O" if stage.startswith("design") else "R"
        self.w(name, report(rows, verdict, n_open, prefix=prefix, aux=not stage.endswith("recheck"), extra=extra))
        return run(self.root, "gate.py", "seal", str(self.run), stage, str(self.run / "qc" / name))

    def gate(self, fam):
        return run(self.root, "gate.py", "check", str(self.run), "--gate", fam)

    def ids(self, fam):
        _, out = run(self.root, "gate.py", "changes", str(self.run), "--gate", fam)
        return re.findall(r"^### (\S+@[0-9a-f]{8})", out, re.M)

    def edit(self, rel, old, new):
        p = self.run / rel
        p.write_text(p.read_text(encoding="utf-8").replace(old, new), encoding="utf-8")

    def design_ok(self):
        self.seal("design-check", "design-check.md", [])
        self.assertEqual(self.gate("design")[0], 0)

    def script_fixed_with_design_sync(self):
        """r023 step 8: R1 fixed in Ep1, and the writer synced the design line (card 08 'cập nhật thiết kế cho khớp')."""
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R1_MUST], "Sửa cục bộ", 1)
        self.edit("episodes/ep01.md", "Vic's hand drops.", "Vic's hand drops. The pager dies.")
        (self.run / "01-story-design.md").write_text(DESIGN_NEW, encoding="utf-8")
        self.seal("script-recheck", "script-recheck-1.md", [R1_FIXED])


class R023Regression(R023Base):
    """A1–A6 reproduce IDEA 23 (docs/QC_GATE_AUDIT_R023_20261123.md); B1–B2 are valid flows that must open."""

    def test_A1_design_sync_nobody_judged_keeps_both_gates_closed(self):
        self.script_fixed_with_design_sync()
        rc, out = self.gate("script")
        self.assertEqual(rc, 2, out)
        self.assertIn("01-story-design.md", out)
        rc, out = self.gate("design")
        self.assertEqual(rc, 2, out)

    def test_A1_reviewed_change_reopens_both_gates(self):
        self.script_fixed_with_design_sync()
        [hid] = self.ids("script")
        self.seal("script-recheck", "script-recheck-2.md", [], extra=review(
            (hid, "01-story-design.md", 'C10 t3: "throws the gold offer back"', "C10, Ep1: lý do đốc công bỏ đi khớp cảnh",
             "đạt", 'Câu mới "throws the gold offer back" khớp Ep1, không đổi ai mất gì', "—")))
        self.assertEqual(self.gate("script")[0], 0)
        self.assertEqual(self.gate("design")[0], 0)

    def test_A3_fixed_without_any_change_closes(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R1_MUST], "Sửa cục bộ", 1)
        self.seal("script-recheck", "script-recheck-1.md", [R1_FIXED])
        rc, out = self.gate("script")
        self.assertEqual(rc, 1, out)
        self.assertIn("không file nào trong phạm vi", out)

    def test_A3_changed_file_but_no_before_after_comparison_closes(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R1_MUST], "Sửa cục bộ", 1)
        self.edit("episodes/ep01.md", "Vic's hand drops.", "Vic's hand drops. The pager dies.")
        self.seal("script-recheck", "script-recheck-1.md", [("R1", "1", "Ep1 sc1", "Đã sửa câu.", "đã sửa", "ổn", "—")])
        rc, out = self.gate("script")
        self.assertEqual(rc, 1, out)
        for k in ("'Trước:'", "'Sau:'", "Tác dụng phụ"):
            self.assertIn(k, out)

    def test_A4_waiver_written_as_verified_closes(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [("R2", "1", "toàn phim", "43,3 phút so với đích 30–40", "cần xác minh",
                                                 "Bằng chứng còn thiếu: quyết định của chủ dự án", "—")], "Sửa cục bộ", 1)
        (self.run / "RUN-NOTES.md").write_text('QUYẾT ĐỊNH: "Chấp nhận ~43 phút"\n', encoding="utf-8")
        self.seal("script-recheck", "script-recheck-1.md", [("R2", "1", "toàn phim", 'RUN-NOTES.md: "Chấp nhận ~43 phút"',
                                                             "đã kiểm", "Đã xác minh bằng quyết định của chủ dự án", "—")])
        rc, out = self.gate("script")
        self.assertEqual(rc, 1, out)
        self.assertIn("không có bằng chứng xác minh", out)

    def test_A5_idea_intake_and_target_are_tracked(self):
        self.design_ok()
        (self.run / "input.md").write_text("IDEA: a widow sells her water.\n", encoding="utf-8")
        rc, out = self.gate("design")
        self.assertEqual(rc, 2, out)
        self.assertIn("input.md", out)
        (self.run / "input.md").write_text("IDEA: a widow keeps her water.\n", encoding="utf-8")
        self.assertEqual(self.gate("design")[0], 0)
        j = json.loads((self.run / "run.json").read_text(encoding="utf-8"))
        j["target_minutes"] = "45-60"
        (self.run / "run.json").write_text(json.dumps(j), encoding="utf-8")
        rc, out = self.gate("design")
        self.assertEqual(rc, 2, out)
        self.assertIn("run.json#target", out)

    def handoff_line(self):
        _, carry = run(self.root, "gate.py", "carry", str(self.run))
        return next(l for l in carry.splitlines() if l.startswith("| R10 "))

    def test_A6_rewritten_criterion_without_decision_does_not_replace_the_original(self):
        """S6 rev. 23/11: the first sealed criterion stays binding; the rewrite is shown as an added note, the gate does
        not stall on it, and the loosened wording never becomes the criterion."""
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R10("nằm trong đích 30–40")])
        self.seal("script-recheck", "script-recheck-1.md", [R10("khoảng 43 phút; lệch đáng kể thì báo")])
        self.assertEqual(self.gate("script")[0], 0)
        line = self.handoff_line()
        self.assertIn('TIÊU CHÍ RÀNG BUỘC (qc/script-qc.md): "nằm trong đích 30–40"', line)
        self.assertLess(line.index("30–40"), line.index("khoảng 43 phút"))

    def test_A6_near_identical_wording_that_flips_meaning_is_not_accepted(self):
        """No similarity threshold: one added word ('không') keeps > 80% of the words but is still only a note."""
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R10("người xem đọc được cô quỳ vì con")])
        self.seal("script-recheck", "script-recheck-1.md", [R10("người xem không đọc được cô quỳ vì con")])
        self.assertIn('TIÊU CHÍ RÀNG BUỘC (qc/script-qc.md): "người xem đọc được cô quỳ vì con"', self.handoff_line())
        self.seal("script-recheck", "script-recheck-2.md", [R10("như báo cáo đầu; thêm: đủ 40 phút là đạt")])
        self.assertIn('TIÊU CHÍ RÀNG BUỘC (qc/script-qc.md): "người xem đọc được cô quỳ vì con"', self.handoff_line())

    def test_A6_format_only_change_is_not_a_change(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R10("Ep6 người xem đọc được cô quỳ vì con, không gục")])
        self.seal("script-recheck", "script-recheck-1.md", [R10("**Ep6** — người xem đọc được cô quỳ vì con; KHÔNG gục")])
        self.assertEqual(self.gate("script")[0], 0)
        self.assertNotIn("RÀNG BUỘC", self.handoff_line())

    def test_A6_first_seal_is_the_reference_even_when_the_first_report_is_resealed(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R10("nằm trong đích 30–40")])
        self.seal("script-qc", "script-qc.md", [R10("dưới 45 phút")])
        self.assertIn('TIÊU CHÍ RÀNG BUỘC (qc/script-qc.md): "nằm trong đích 30–40"', self.handoff_line())

    def test_A6_criterion_change_citing_an_invalid_decision_closes(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R10("nằm trong đích 30–40")])
        self.seal("script-recheck", "script-recheck-1.md", [R10("khoảng 43 phút", " (quyết định: D7)")])
        rc, out = self.gate("script")
        self.assertEqual(rc, 1, out)
        self.assertIn("không phải quyết định hợp lệ", out)

    def test_B1_design_fix_with_real_change_opens(self):
        self.seal("design-check", "design-check.md", [("O1", "phải sửa")], "Sửa cục bộ", 1)
        (self.run / "01-story-design.md").write_text(DESIGN_NEW, encoding="utf-8")
        self.seal("design-recheck", "design-recheck-1.md", [("O1", "1", "C10", 'Trước: "says the men won\'t cut" '
                                                             'Sau: "throws the gold offer back"', "đã sửa", "Tác dụng phụ: không", "—")])
        self.assertEqual(self.gate("design")[0], 0)

    def test_B2_episode_only_fix_opens_and_check_is_idempotent(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R1_MUST], "Sửa cục bộ", 1)
        self.edit("episodes/ep01.md", "Vic's hand drops.", "Vic's hand drops. The pager dies.")
        self.seal("script-recheck", "script-recheck-1.md", [R1_FIXED])
        first = self.gate("script")
        self.assertEqual(first[0], 0, first[1])
        self.assertEqual(first, self.gate("script"))

    def test_runtime_line_rewrite_is_not_a_story_change(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [])
        self.edit("episodes/ep01.md", "Est. Runtime: ~1.0 min", "Est. Runtime: ~1.4 min")
        self.assertEqual(self.gate("script")[0], 0)


class R023ChangeReview(R023Base):
    """S2: reading is not reviewing. A changed hunk is approved only by a row that judges its impact with evidence."""

    def setUp(self):
        super().setUp()
        self.script_fixed_with_design_sync()
        [self.hid] = self.ids("script")

    def attempt(self, *rows, findings=(), verdict="Đạt", n_open=0):
        self.seal("script-recheck", "script-recheck-2.md", list(findings), verdict, n_open, extra=review(*rows) if rows else "")
        return self.gate("script")

    def test_read_coverage_alone_does_not_approve(self):
        rc, out = self.attempt()      # report says READ-COVERAGE: all, no review table
        self.assertEqual(rc, 2, out)

    def test_quote_of_unchanged_words_does_not_approve(self):
        rc, out = self.attempt((self.hid, "01-story-design.md", "dòng C10", "C10, Ep1", "đạt", 'Vẫn là "C10: the foreman"', "—"))
        self.assertEqual(rc, 2, out)
        self.assertIn("phần chữ đã đổi", out)

    def test_verdict_and_impact_are_required(self):
        rc, out = self.attempt((self.hid, "01-story-design.md", "x", "ổn", "đã xem", '"throws the gold offer back"', "—"))
        self.assertEqual(rc, 2, out)
        self.assertIn("Kết luận", out)
        self.assertIn("Tác động", out)

    def test_error_verdict_must_open_a_code(self):
        bad = (self.hid, "01-story-design.md", "x", "C10, Ep1: đốc công bỏ đi trước khi ông trùm hết đòn", "lỗi",
               '"throws the gold offer back" xảy ra quá sớm', "—")
        rc, out = self.attempt(bad)
        self.assertEqual(rc, 2, out)
        self.assertIn("không trỏ tới mục", out)
        r3 = ("R3", "1", "Ep1", "Đốc công bỏ đi quá sớm. Hụt: G4", "phải sửa", "Hướng sửa: đối đáp. Tác dụng phụ: không", "—")
        rc, out = self.attempt(bad[:6] + ("R3",), findings=[r3], verdict="Sửa cục bộ", n_open=1)
        self.assertEqual(rc, 1, out)          # the change was judged; the gate is now closed by the finding itself
        self.assertNotIn("QC đã cũ", out)
        self.assertIn("R3", out)

    def test_unknown_hunk_id_is_reported(self):
        rc, out = self.attempt(("01-story-design.md@deadbeef", "01-story-design.md", "x", "C10", "đạt", '"throws the gold offer back"', "—"))
        self.assertEqual(rc, 2, out)
        self.assertIn("không khớp", out)


class DeletionHunk(unittest.TestCase):
    """r036: a hunk that only cuts words from a surviving line has no changed new word; a quote of the old text
    showing the cut word must still approve it (before 06/12/2026 nothing could)."""

    def test_word_cut_from_a_surviving_line_is_quotable(self):
        sys.path.insert(0, str(REAL_ROOT / "tools"))
        import gate
        [h] = gate.hunks("design", "She keeps twelve birthday letters in the drawer.\n",
                         "She keeps twelve letters in the drawer.\n")
        self.assertEqual(h["changed_new"], set())
        self.assertTrue(gate.quote_in_hunk(gate.norm("twelve birthday letters"), h))
        self.assertFalse(gate.quote_in_hunk(gate.norm("letters in the drawer"), h))   # no changed word: not the change

    def test_number_alone_in_a_table_cell_quoted_across_pipes(self):
        """r042: '| 26 | Duke walks |' → '| 27 | Duke walks |'; a report cell cannot hold '|', so the quote drops them."""
        sys.path.insert(0, str(REAL_ROOT / "tools"))
        import gate
        [h] = gate.hunks("mechanics.md", "| 26 | Duke has walked past Julian to Ruth | Gala |\n",
                         "| 27 | Duke has walked past Julian to Ruth | Gala |\n")
        self.assertEqual(h["changed_new"], {"27"})
        self.assertTrue(gate.quote_in_hunk(gate.norm("27 Duke has walked past Julian"), h))
        self.assertFalse(gate.quote_in_hunk(gate.norm("26 Duke has walked past Julian"), h))   # old number: not the new text
        self.assertFalse(gate.quote_in_hunk(gate.norm("Duke has walked past Julian"), h))      # no changed word


class R023Decisions(R023Base):
    """S5: an owner decision needs the owner's own typed words, a question, a scope; a target change updates run.json."""

    def setUp(self):
        super().setUp()
        self.home = Path(tempfile.mkdtemp(prefix="wfhome-"))
        self.tdir = self.home / ".claude" / "projects" / "p"
        self.tdir.mkdir(parents=True)
        self.env = {"USERPROFILE": str(self.home), "HOME": str(self.home)}
        self.q = "Ước lượng 43,3 phút vượt đích 30–40: chấp nhận khoảng 43 phút, cắt 3,5 phút, hay đọc bấm giờ?"

    def tearDown(self):
        super().tearDown()
        shutil.rmtree(self.home, ignore_errors=True)

    def gate(self, fam):     # the decision's transcript must sit under this test's ~/.claude/projects
        return run_env(self.root, self.env, "gate.py", "check", str(self.run), "--gate", fam)

    def transcript(self, *events):
        p = self.tdir / "s.jsonl"
        lines = []
        for kind, text in events:
            ev = {"type": "user", "uuid": f"u{len(lines)}", "timestamp": "2026-11-23T12:00:00Z", "message": {"content": text}}
            if kind == "human":
                ev["origin"] = {"kind": "human"}
            elif kind == "assistant":
                ev = {"type": "assistant", "message": {"content": [{"type": "text", "text": text}]}}
            lines.append(json.dumps(ev, ensure_ascii=False))
        p.write_text("\n".join(lines) + "\n", encoding="utf-8")
        return p

    def decide(self, transcript, quote="Chấp nhận ~43 phút", codes="R2,R10", *extra):
        return run_env(self.root, self.env, "gate.py", "decide", str(self.run), "--codes", codes, "--question", self.q,
                       "--quote", quote, "--transcript", str(transcript), *extra)

    def runtime_findings(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [("R2", "1", "toàn phim", "43,3 phút so với đích 30–40", "cần xác minh",
                                                 "Bằng chứng còn thiếu: quyết định của chủ dự án", "—"),
                                                R10("nằm trong đích 30–40")], "Sửa cục bộ", 1)

    def test_words_not_typed_by_owner_are_refused(self):
        self.runtime_findings()
        t = self.transcript(("assistant", "Chấp nhận ~43 phút"), ("runner", "[RUNNER STAGE 8b] Chấp nhận ~43 phút"),
                            ("human", "Tôi sẽ xem sau"))
        rc, out = self.decide(t)
        self.assertNotEqual(rc, 0, out)
        self.assertIn("tự gõ", out)
        t = self.transcript(("human", "ok"))
        rc, out = self.decide(t, "ok")
        self.assertNotEqual(rc, 0, out)
        self.assertIn("chung chung", out)
        outside = self.root / "notes.jsonl"
        shutil.copy2(self.transcript(("human", "Chấp nhận ~43 phút")), outside)
        rc, out = self.decide(outside)
        self.assertNotEqual(rc, 0, out)
        self.assertFalse((self.run / ".gate/decisions.json").exists())

    def test_decision_updates_source_and_closes_only_after_review(self):
        self.runtime_findings()
        t = self.transcript(("human", "Chấp nhận ~43 phút"))
        rc, out = self.decide(t, "Chấp nhận ~43 phút", "R2,R10", "--set", "accepted_minutes=43.3")
        self.assertEqual(rc, 0, out)
        self.assertEqual(json.loads((self.run / "run.json").read_text(encoding="utf-8"))["accepted_minutes"], "43.3")
        rc, out = self.gate("script")
        self.assertEqual(rc, 1, out)                       # R2 still open, the target change awaits review
        self.assertIn("run.json#target", out)
        [hid] = self.ids("script")
        r2 = ("R2", "1", "toàn phim", "quyết định: D1 trả lời đúng câu hỏi đích thời lượng của R2", "chủ dự án quyết", "—", "—")
        self.seal("script-recheck", "script-recheck-1.md", [r2, R10("khoảng 43,3 phút", " (quyết định: D1)")], extra=review(
            (hid, "run.json#target", "đích", "R2, R10: đích được nới theo quyết định", "đạt", '"accepted_minutes: 43.3"', "—")))
        rc, out = self.gate("script")
        self.assertEqual(rc, 0, out)
        self.assertEqual(self.gate("design")[0], 0)
        _, carry = run_env(self.root, self.env, "gate.py", "carry", str(self.run))   # S6: the decided criterion binds
        r10 = next(l for l in carry.splitlines() if l.startswith("| R10 "))
        self.assertIn("Tiêu chí đổi theo qc/script-recheck-1.md theo quyết định D1", r10)
        self.assertIn("nằm trong đích 30–40", r10)
        t.write_text(t.read_text(encoding="utf-8").replace("Chấp nhận ~43 phút", "Cắt cho đủ 40 phút"), encoding="utf-8")
        rc, out = self.gate("script")                      # the source of the decision no longer says it
        self.assertEqual(rc, 1, out)
        self.assertIn("không còn thấy câu", out)

    def test_decision_written_into_decisions_json_with_a_planted_transcript_is_refused(self):
        """An agent that wrote .gate/decisions.json and a fake 'origin human' log inside the run (or anywhere outside
        ~/.claude/projects) does not get a decision: check re-verifies the source's location, not only its content."""
        self.runtime_findings()
        fake = self.run / "notes" / "owner.jsonl"
        fake.parent.mkdir()
        fake.write_text(json.dumps({"type": "user", "uuid": "u0", "origin": {"kind": "human"},
                                    "message": {"content": "Chấp nhận ~43 phút"}}) + "\n", encoding="utf-8")
        (self.run / ".gate/decisions.json").write_text(json.dumps([{
            "id": "D1", "codes": ["R2"], "quote": "Chấp nhận ~43 phút", "question": self.q, "transcript": str(fake),
            "line": 1, "uuid": "u0", "override": False, "changes": {}}], ensure_ascii=False), encoding="utf-8")
        r2 = ("R2", "1", "toàn phim", "quyết định: D1", "chủ dự án quyết", "—", "—")
        self.seal("script-recheck", "script-recheck-1.md", [r2, R10("nằm trong đích 30–40")])
        rc, out = run_env(self.root, self.env, "gate.py", "check", str(self.run), "--gate", "script")
        self.assertEqual(rc, 1, out)
        self.assertIn("không phải bản ghi phiên Claude Code", out)

    def test_decision_on_a_run_sealed_before_r023_keeps_its_baseline(self):
        """Old seals never recorded the target; the decision's own before-copy is the baseline the checker reviews against."""
        self.runtime_findings()
        sp = self.run / ".gate/seals.json"
        seals = json.loads(sp.read_text(encoding="utf-8"))
        for s in seals:                      # make the seals look like pre-r023 ones
            for k in ("approved", "rules", "snap"):
                s.pop(k, None)
            s["tracked"] = {k: v for k, v in s["tracked"].items() if "#" not in k and k not in ("input.md", "00-intake.md")}
        sp.write_text(json.dumps(seals), encoding="utf-8")
        shutil.rmtree(self.run / ".gate/snap")
        t = self.transcript(("human", "Chấp nhận ~43 phút"))
        self.assertEqual(self.decide(t, "Chấp nhận ~43 phút", "R2,R10", "--set", "accepted_minutes=43.3")[0], 0)
        _, out = run(self.root, "gate.py", "changes", str(self.run), "--gate", "script")
        self.assertIn("run.json#target@", out)
        self.assertNotIn("không còn bản đã duyệt", out)

    def test_owner_decision_cannot_close_must_fix_without_override(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R1_MUST], "Sửa cục bộ", 1)
        t = self.transcript(("human", "Giữ nguyên câu của Vic"))
        self.assertEqual(self.decide(t, "Giữ nguyên câu của Vic", "R1")[0], 0)
        dec = ("R1", "1", "Ep1", "quyết định: D1", "chủ dự án quyết", "—", "—")
        self.seal("script-recheck", "script-recheck-1.md", [dec])
        rc, out = self.gate("script")
        self.assertEqual(rc, 1, out)
        self.assertIn("--override", out)
        self.assertEqual(self.decide(t, "Giữ nguyên câu của Vic", "R1", "--override")[0], 0)
        self.seal("script-recheck", "script-recheck-2.md", [dec[:3] + ("quyết định: D2",) + dec[4:]])
        rc, out = self.gate("script")
        self.assertEqual(rc, 0, out)


class R023RunnerFlow(unittest.TestCase):
    """S3 with the real runner and a scripted stand-in for the model: new flow, resume, no skipped gate, no endless loop."""

    def setUp(self):
        import importlib.util
        R023Base.setUp(self)
        spec = importlib.util.spec_from_file_location("wf_run_r023", self.root / "tools" / "run.py")
        self.m = importlib.util.module_from_spec(spec)
        sys.path.insert(0, str(self.root / "tools"))
        spec.loader.exec_module(self.m)
        self.m.LOG_ROOT = self.root / "_logs"
        self.r = self.m.Runner(argparse_ns())
        _, out = run(self.root, "dna.py", "files", "BATCONG_QUABAO", "script_qc")
        self.r.state.update({"genre": "BATCONG_QUABAO", "dna_load": {"script_qc": [], "design_check": [], "fix": [], "write": []}})
        for n in ("s0", "s1", "s2", "design-check", "write-ep01-02"):
            self.r.finish(n)
        self.calls, self.handlers = [], {}
        self.r.call = self.fake_call
        self.r.run_call = lambda name, role, prompt, resume=None, fork=False: self.calls.append(name) or resume  # P3 lint turn

    def tearDown(self):
        sys.path.remove(str(self.root / "tools"))
        shutil.rmtree(self.root, ignore_errors=True)

    w, seal, gate, ids, edit, design_ok = R023Base.w, R023Base.seal, R023Base.gate, R023Base.ids, R023Base.edit, R023Base.design_ok
    script_fixed_with_design_sync = R023Base.script_fixed_with_design_sync

    def fake_call(self, name, role, prompt, resume=None, need=None, chain=None, story=None, base=None):
        self.calls.append(name)
        self.r.state.setdefault("chains", {})[name] = list(chain or []) + [name]
        key = next(k for k in self.handlers if name.startswith(k))
        self.handlers[key](name, prompt)
        return "sid-checker"

    def scoped_report(self, prompt, rows=(), verdict="Đạt", n_open=0, with_review=True):
        rep = re.search(r"Viết file mới runs/t/(qc/script-recheck-\d+\.md)", prompt).group(1)
        hids = re.findall(r"^### (\S+@[0-9a-f]{8})", prompt, re.M)
        rv = review(*[(h, "f", "x", "C10, Ep1", "đạt", '"throws the gold offer back"', "—") for h in hids]) if with_review and hids else ""
        (self.run / rep).write_text(report(list(rows), verdict, n_open, prefix="R", aux=False, extra=rv), encoding="utf-8")

    def round_script(self):
        return self.r.checker_round("script", "script_qc", "07-script-qc.md", "s7-script-qc", "s8b-script-recheck",
                                    "08-script-fix.md", "fix", "")

    def round_design(self):
        return self.r.checker_round("design", "design_check", "03-design-check.md", "s3-design-check", "s4b-design-recheck",
                                    "04-design-fix.md", "fix", "")

    def reconcile(self):
        self.r.reconcile("script", "script_qc", "s7-script-qc", "08-script-fix.md")

    def test_new_flow_step5_deviation_is_judged_in_step7_without_extra_round(self):
        self.design_ok()
        self.edit("02-episode-plan.md", "| 2 | a | b | c | d | 2.0 | — |", "| 2 | a | b | c | the gold offer is thrown back | 2.0 | — |")
        self.assertFalse(self.round_design())               # pending only: no design fix stage, no stop
        self.assertTrue(self.r.writing_started())

        def s7(name, prompt):
            [hid] = re.findall(r"^### (\S+@[0-9a-f]{8})", prompt, re.M)
            self.w("script-qc.md", report([], "Đạt", 0, prefix="R", extra=review(
                (hid, "02-episode-plan.md", "Ep2", "Ep2: cùng chức năng với C10", "đạt", '"the gold offer is thrown"', "—"))))
        self.handlers = {"s7-script-qc": s7}
        self.assertTrue(self.round_script())
        self.assertEqual(self.calls, ["s7-script-qc"])
        self.assertEqual((self.gate("design")[0], self.gate("script")[0]), (0, 0))

    def test_new_pipeline_step7_first_turn_is_first_view_only(self):
        """Audit 07/12/2026 S4: the step-7 checker's first turn sees only the episodes task; IDEA/design/carried items come after."""
        self.design_ok()
        rj = self.run / "run.json"
        data = json.loads(rj.read_text(encoding="utf-8")) if rj.exists() else {}
        rj.write_text(json.dumps(dict(data, mechanics=1)), encoding="utf-8")
        prompts = {}

        def s7(name, prompt):
            prompts[name] = prompt
            self.w("script-qc.md", report([], "Đạt", 0, prefix="R"))
        self.handlers = {"s7-script-qc": s7}
        needs, chains, fake = {}, {}, self.r.call
        self.r.call = lambda name, role, prompt, resume=None, need=None, chain=None, story=None, base=None: (
            needs.__setitem__(name, list(need or [])) or chains.__setitem__(name, list(chain or []))
            or fake(name, role, prompt, resume, need, chain, story, base))
        self.r.stage_files = lambda stage: ["genres/BATCONG_QUABAO/DNA.md"]
        self.r.run_call = lambda name, role, prompt, resume=None, fork=False: prompts.__setitem__(name, prompt) or self.calls.append(name) or resume
        try:   # the gate outcome after the check is not this test's concern (a new-pipeline run needs maps etc.)
            self.round_script()
        except StopIteration:
            pass
        self.assertEqual(self.calls[:2], ["s7-script-qc", "s7-script-qc-main"])
        first, rest = prompts["s7-script-qc"], prompts["s7-script-qc-main"]
        self.assertIn("Người xem lần đầu", first)
        self.assertNotIn("bước đọc 6 của thẻ; trả lời từng mã", first)
        self.assertNotIn("Nhiệm vụ: kiểm lượt chạy", first)
        self.assertIn("bước đọc 6 của thẻ; trả lời từng mã", rest)
        self.assertIn("Nhiệm vụ: kiểm lượt chạy", rest)
        self.assertEqual(self.r.state["chains"]["s7-script-qc"][-1], "s7-script-qc-main")
        # 08/12/2026: the first-view turn knows no genre; DNA files and genre header come with the second turn
        self.assertNotIn("BATCONG_QUABAO", first)
        self.assertIn("BATCONG_QUABAO", rest)
        self.assertEqual(needs["s7-script-qc"], ["workflow/qc/GENERAL_QC.md"])
        self.assertIn("genres/BATCONG_QUABAO/DNA.md", needs["s7-script-qc-main"])
        self.assertEqual(chains["s7-script-qc-main"], ["s7-script-qc"])

    def test_two_fresh_readers_come_after_the_checkers_own_report(self):
        """24/12/2026 (card 07a): one question each, viewer copy only; the checker answers them in a last turn of its session."""
        self.design_ok()
        rj = self.run / "run.json"
        data = json.loads(rj.read_text(encoding="utf-8")) if rj.exists() else {}
        rj.write_text(json.dumps(dict(data, mechanics=1)), encoding="utf-8")
        (self.run / "draft-1" / "viewer").mkdir(parents=True, exist_ok=True)
        (self.run / "draft-1/viewer/ep01.md").write_text("# EPISODE 1\n", encoding="utf-8")
        (self.run / "qc/reader-a.md").write_text("left by an attempt that was cut", encoding="utf-8")
        prompts, needs, roles, seen, fake = {}, {}, {}, {}, self.r.call

        def s7(name, prompt):
            seen[name] = (self.run / "qc/reader-a.md").exists()
            if name.startswith("s7-reader"):
                self.w(f"{name[3:]}.md", "| Mã | Tập/cảnh | Trích nguyên văn | Vấn đề | Mức |\n|---|---|---|---|---|\n")
            else:
                self.w("script-qc.md", report([], "Đạt", 0, prefix="R", extra="## Người xem lần đầu\na\n"))
        self.handlers = {"s7-": s7}

        def call(name, role, prompt, resume=None, need=None, chain=None, story=None, base=None):
            prompts[name], needs[name], roles[name] = prompt, list(need or []), (role, resume)
            return fake(name, role, prompt, resume, need, chain, story, base)
        self.r.call = call
        self.r.stage_files = lambda stage: ["genres/BATCONG_QUABAO/DNA.md"]
        self.r.first_view_call = lambda name, *a: call(name, "checker", "main")
        try:   # as above: the gate outcome after the check is not this test's concern
            self.round_script()
        except StopIteration:
            pass
        self.assertEqual(self.calls[:4], ["s7-script-qc", "s7-reader-a", "s7-reader-b", "s7-script-qc-readers"])
        self.assertFalse(seen["s7-script-qc"])                     # the checker's own report owes nothing to them
        self.assertEqual(roles["s7-reader-a"], ("reader", None))
        self.assertEqual(roles["s7-script-qc-readers"], ("checker", "sid-checker"))
        self.assertEqual(needs["s7-reader-b"], ["runs/t/draft-1/viewer/ep01.md"])
        self.assertEqual(needs["s7-reader-a"], needs["s7-reader-b"] + ["runs/t/characters.md"])
        a, b = prompts["s7-reader-a"], prompts["s7-reader-b"]
        self.assertTrue("Quay được không?" in a and "Vì sao việc này xảy ra?" not in a and "reader-b" not in a)
        self.assertTrue("Vì sao việc này xảy ra?" in b and "Quay được không?" not in b and "reader-a" not in b)
        for w in ("BATCONG_QUABAO", "script-qc", "người kiểm"):
            self.assertNotIn(w, a + b)
        self.assertTrue((self.r.logs / "script-qc.before-readers.md").exists())
        self.assertEqual(self.r.state["chains"]["s7-script-qc"][-1], "s7-script-qc-readers")

    def test_every_reader_finding_is_answered_and_refused_only_with_the_scripts_words(self):
        spec = importlib.util.spec_from_file_location("gate_readers", self.root / "tools" / "gate.py")
        g = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(g)
        (self.run / "draft-1" / "viewer").mkdir(parents=True, exist_ok=True)
        (self.run / "draft-1/viewer/ep01.md").write_text("Vic grips the podium with both hands.\n", encoding="utf-8")
        head = "## Đối chiếu người đọc\n| Mã người đọc | Kết luận | Căn cứ |\n|---|---|---|\n"
        table = [{"code": "R1"}]
        self.assertEqual(g.reader_problems(self.run, "x", table), [])                       # a run without readers
        self.w("reader-a.md", "| A1 | Ep1 | q | v | phải sửa |\n| A2 | Ep1 | q | v | ghi nhận |\n")
        self.w("reader-b.md", "| B1 | Ep1 | q | v | phải sửa |\n")
        self.assertIn("no '## Đối chiếu người đọc'", g.reader_problems(self.run, "x", table)[0])
        good = head + '| A1 | trùng R1 | — |\n| A2 | bác | Ep1: "grips the podium with" |\n| B1 | thêm R1 | — |\n\n## Keep\n'
        self.assertEqual(g.reader_problems(self.run, good, table), [])
        self.assertIn("B1", g.reader_problems(self.run, good.replace("| B1 | thêm R1 | — |\n", ""), table)[0])
        self.assertIn("A2", g.reader_problems(self.run, good.replace("grips the podium with", "never said that line"), table)[0])
        self.assertIn("B1", g.reader_problems(self.run, good.replace("thêm R1", "thêm R7"), table)[0])
        self.assertIn("B1", g.reader_problems(self.run, good.replace("thêm R1", "không đáng"), table)[0])

    def test_resume_after_step8_design_sync_routes_one_scoped_review(self):
        """The r023 deadlock: every marker done, design gate stale. The runner now routes the hunks and opens both gates."""
        self.script_fixed_with_design_sync()
        for n in ("script-check", "script-fix", "script-recheck"):
            self.r.finish(n)
        self.assertFalse(self.round_design())
        self.assertFalse(self.round_script())
        self.handlers = {"s8c-script-scoped": lambda n, p: self.scoped_report(p)}
        self.reconcile()
        self.assertEqual(self.calls, ["s8c-script-scoped-2"])
        self.assertEqual((self.gate("design")[0], self.gate("script")[0]), (0, 0))

    def test_review_that_does_not_judge_stops_instead_of_looping(self):
        self.script_fixed_with_design_sync()
        self.handlers = {"s8c-script-scoped": lambda n, p: self.scoped_report(p, with_review=False)}
        with self.assertRaises(self.m.Stop) as cm:
            self.reconcile()
        self.assertIn("không tiến triển", str(cm.exception))
        # P3 (07/12/2026): the unreviewed change is shown to the same checker once, in its own turn, before the stop
        self.assertEqual(self.calls, ["s8c-script-scoped-2", "s8c-script-scoped-2-lint"])

    def test_new_error_gets_one_fix_round_then_opens(self):
        self.script_fixed_with_design_sync()
        r5 = ("R5", "1", "Ep2", "Câu của Ana thiếu lực. Hụt: G3", "phải sửa", "Hướng sửa: đối đáp. Tác dụng phụ: không", "—")
        r5_fixed = ("R5", "1", "Ep2", 'Trước: "The bells are back" Sau: "The bells ring for Vic"', "đã sửa", "Tác dụng phụ: không", "—")
        steps = iter([lambda p: self.scoped_report(p, [r5], "Sửa cục bộ", 1), lambda p: self.scoped_report(p, [r5_fixed])])
        self.handlers = {"s8c-script-scoped": lambda n, p: next(steps)(p),
                         "script-fix-scoped": lambda n, p: self.edit("episodes/ep02.md", "The bells are back on the wall.",
                                                                     "The bells ring for Vic on the wall.")}
        self.reconcile()
        self.assertEqual(self.calls, ["s8c-script-scoped-2", "script-fix-scoped-3", "s8c-script-scoped-3"])
        self.assertEqual((self.gate("design")[0], self.gate("script")[0]), (0, 0))

    def test_error_still_open_after_its_fix_round_asks_the_owner(self):
        self.script_fixed_with_design_sync()
        r5 = ("R5", "1", "Ep2", "Câu của Ana thiếu lực. Hụt: G3", "phải sửa", "Hướng sửa: đối đáp. Tác dụng phụ: không", "—")
        self.handlers = {"s8c-script-scoped": lambda n, p: self.scoped_report(p, [r5], "Sửa cục bộ", 1),
                         "script-fix-scoped": lambda n, p: self.edit("episodes/ep02.md", "back on", "back up on")}
        with self.assertRaises(self.m.Stop) as cm:
            self.reconcile()
        self.assertIn("sau vòng sửa", str(cm.exception))
        self.assertEqual(self.calls, ["s8c-script-scoped-2", "script-fix-scoped-3", "s8c-script-scoped-3",
                                      "s8c-script-scoped-3-lint"])   # P3: its malformed change row, shown once in-turn

    def test_writing_batch_does_not_run_past_a_closed_design_gate(self):
        self.seal("design-check", "design-check.md", [("O1", "phải sửa")], "Sửa cục bộ", 1)
        (self.r.mark / "write-ep01-02.done").unlink()
        self.handlers = {"write": lambda n, p: None}
        with self.assertRaises(self.m.Stop) as cm:
            self.r.s5_write()
        self.assertIn("cổng thiết kế đóng", str(cm.exception))
        self.assertEqual(self.calls, [])

    def test_stop_request_needs_a_later_owner_decision(self):
        sr = self.run / "STOP-REQUEST.md"
        sr.write_text("cần chủ dự án chọn\n", encoding="utf-8")
        os.utime(sr, (1_700_000_000, 1_700_000_000))
        with self.assertRaises(self.m.Stop):
            self.r.clear_old_stops()
        (self.run / ".gate").mkdir(exist_ok=True)
        (self.run / ".gate/decisions.json").write_text(json.dumps([{"id": "D1", "codes": ["R2"], "at": "2026-11-23T12:00:00"}]),
                                                       encoding="utf-8")
        self.r.clear_old_stops()
        self.assertFalse(sr.exists())
        self.assertTrue(list((self.root / "_logs" / "t" / "stops").glob("*STOP-REQUEST.md")))

    def test_resume_with_nothing_changed_makes_no_call(self):
        self.design_ok()
        self.assertTrue(self.round_design())
        self.assertEqual(self.calls, [])


def argparse_ns():
    import argparse
    return argparse.Namespace(slug="t", model="m", effort="e", idea="", minutes="", until="all")


class R023Export(R023Base):
    def test_export_header_names_both_gates_and_handoffs(self):
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [R10("nằm trong đích 30–40")])
        (self.run / "script-header.md").write_text("# THE TEST\n", encoding="utf-8")
        rc, out = run(self.root, "gate.py", "assemble", str(self.run))
        self.assertEqual(rc, 0, out)
        text = next((self.run / "export").glob("*.md")).read_text(encoding="utf-8")
        self.assertIn("> QC gate (design): OPEN", text)
        self.assertIn("Chưa kiểm (giao cho dựng/video): R10", text)


class Handover(R023Base):
    """H3 (17/12/2026): handover.json is written by `assemble` only, with both gates open, from the sealed files; a Seedance `init`
    hashes what it loads, and the sealed files, against it."""

    def setUp(self):
        super().setUp()
        (self.run / "script-header.md").write_text("# THE TEST\n", encoding="utf-8")
        self.design_ok()
        self.seal("script-qc", "script-qc.md", [])
        self.assertEqual(self.gate("script")[0], 0)
        self.rec = self.run / "handover.json"

    def assemble(self, why=None):
        rc, out = run(self.root, "gate.py", "assemble", str(self.run))
        self.assertEqual(rc, 0, out)
        self.assertEqual(self.rec.exists(), why is None, out)
        self.assertIn(why or "bàn giao: handover.json", out)

    def test_open_gates_write_the_hashes_of_the_files_on_disk(self):
        self.assemble()
        j, sha = json.loads(self.rec.read_text(encoding="utf-8")), lambda f: hashlib.sha256((self.run / f).read_bytes()).hexdigest()
        self.assertEqual((j["schema"], j["run"]), ("writer-handover/1", self.run.name))
        self.assertEqual(j["script"]["sha256"], sha("final script.md"))
        self.assertEqual(j["characters"]["sha256"], sha("characters.md"))
        for f in ("characters.md", "script-header.md", "episodes/ep01.md", "01-story-design.md", "run.json", ".gate/seals.json",
                  "qc/design-check.md", "qc/script-qc.md"):
            self.assertEqual(j["sealed"][f], sha(f), f)
        first = (self.run / "final script.md").read_text(encoding="utf-8").splitlines()[:2]
        self.assertEqual(first, [f"<!-- WRITER-V2 run: {self.run.name} -->", "# THE TEST"])

    def test_a_closed_gate_removes_the_earlier_record(self):
        for f, old, new in (("episodes/ep01.md", "Vic's hand drops.", "Vic runs."), ("characters.md", "", "x")):
            self.assemble()
            p = self.run / f
            keep = p.read_bytes()
            p.write_text(p.read_text(encoding="utf-8").replace(old, new) if old else "# changed\n", encoding="utf-8")
            self.assemble("chưa có bàn giao: cổng đóng")
            p.write_bytes(keep)
        self.assemble()
        self.seal("script-recheck", "script-recheck-1.md", [R1_MUST], "Sửa cục bộ", 1)
        self.assemble("chưa có bàn giao: cổng đóng")

    def test_what_the_gate_lets_pass_is_still_not_handed_over_unsealed(self):
        """The gate ignores the export header and does not see an added or removed episode; the record does."""
        h = self.run / "script-header.md"
        h.write_text("# ANOTHER TITLE\n", encoding="utf-8")
        self.assertEqual(self.gate("script")[0], 0)
        self.assemble("script-header.md khác bản đã niêm phong")
        h.write_text("# THE TEST\n", encoding="utf-8")
        self.assemble()
        (self.run / "episodes/ep09.md").write_text(EP2, encoding="utf-8")
        self.assemble("episodes/ep09.md khác bản đã niêm phong")
        (self.run / "episodes/ep09.md").unlink()
        (self.run / "episodes/ep02.md").unlink()
        self.assemble("episodes/ep02.md khác bản đã niêm phong")

    def test_a_film_of_dna_v1_is_assembled_as_before(self):
        p = self.run / "run.json"
        p.write_text(json.dumps({**json.loads(p.read_text(encoding="utf-8")), "genre": "X", "dna_version": "1.4"}), encoding="utf-8")
        self.assemble("không có bàn giao: phim DNA V1")
        self.assertTrue((self.run / "final script.md").read_text(encoding="utf-8").startswith("# THE TEST"))

    def test_a_failed_assembly_leaves_no_old_record(self):
        self.assemble()
        (self.run / "script-header.md").unlink()
        self.assertEqual(run(self.root, "gate.py", "assemble", str(self.run))[0], 1)
        self.assertFalse(self.rec.exists())


NOTED_EP = """# EPISODE 1 — "T"
Est. Runtime: ~1.0 min
Characters: Ana, Vic
Deviations: none

---

## Scene 1
**INT. HALL — NIGHT**

> SCENE INTENT: Vic needs the room to laugh first.
Vic grips the podium.

**VIC** "Take the bells down tonight."
> HIDDEN FROM VIEWER: Ana already owns the building;
> Vic does not know it.

## Scene 2
**INT. ROOM — DAY**

**SCENE INTENT:** a slip of layout is still a note.
**ANA** "The bells stay on the wall."

> 🎣 End Hook: will Vic find the deed?
"""


class SceneIntent(unittest.TestCase):
    """P3 (15/12/2026): Scene Intent stands in the scene; it is no runtime, no evidence, and never reach the first viewer."""

    def setUp(self):
        CarryOver.setUp(self)
        shutil.rmtree(self.run / "draft-1", ignore_errors=True)
        (self.run / "episodes/ep01.md").write_text(NOTED_EP, encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    w = Gate.w

    def er(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("er_under_test", self.root / "tools/estimate_runtime.py")
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        return m

    def test_notes_are_parsed_and_cost_no_runtime(self):
        m = self.er()
        bare, notes = m.split_intent(NOTED_EP)
        self.assertEqual([(a, b) for _, a, b in notes],
                         [("SCENE INTENT", "Vic needs the room to laugh first."),
                          ("HIDDEN FROM VIEWER", "Ana already owns the building; Vic does not know it."),
                          ("SCENE INTENT", "a slip of layout is still a note.")])
        self.assertEqual(m.performed(NOTED_EP), m.performed(bare))
        self.assertEqual(m.performed(NOTED_EP), 4 + 5 + 6)
        self.assertEqual(m.split_intent(EP1), (EP1, []))

    def test_viewer_copy_has_no_note_and_no_self_declared_line(self):
        rc, out = run(self.root, "gate.py", "freeze", str(self.run))
        self.assertEqual(rc, 0, out)
        v = (self.run / "draft-1/viewer/ep01.md").read_text(encoding="utf-8")
        for w in ("SCENE INTENT", "HIDDEN", "owns the building", "does not know", "Deviations", "End Hook", "Est. Runtime"):
            self.assertNotIn(w, v)
        for w in ("# EPISODE 1", "## Scene 2", "Vic grips the podium.", '**ANA** "The bells stay on the wall."'):
            self.assertIn(w, v)
        self.assertEqual((self.run / "draft-1/episodes/ep01.md").read_text(encoding="utf-8"), NOTED_EP)

    def test_notes_are_listed_by_scene_for_the_checker(self):
        _, out = run(self.root, "gate.py", "intent", str(self.run))
        self.assertIn("- Ep1 sc1 · SCENE INTENT: Vic needs the room to laugh first.", out)
        self.assertIn("- Ep1 sc2 · SCENE INTENT: a slip of layout", out)

    def test_a_note_is_no_evidence_for_a_carried_item(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("gate_under_test_p3", self.root / "tools/gate.py")
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        row = lambda q: {"where": "Ep1", "finding": f'"{q}"', "fix": ""}
        self.assertIsNone(m.evidence_problem(self.run, row("Take the bells down"), {"where": "Ep1"}))
        self.assertIsNotNone(m.evidence_problem(self.run, row("Ana already owns the building"), {"where": "Ep1"}))

    def test_final_script_carries_every_note_in_one_layout(self):
        (self.run / "script-header.md").write_text("# T\n", encoding="utf-8")
        rc, out = run(self.root, "gate.py", "assemble", str(self.run))
        self.assertEqual(rc, 0, out)
        t = (self.run / "final script.md").read_text(encoding="utf-8")
        self.assertIn("> SCENE INTENT: a slip of layout is still a note.", t)
        self.assertIn("> HIDDEN FROM VIEWER: Ana already owns the building;\n> Vic does not know it.", t)
        self.assertEqual(sorted(p.name for p in (self.run / "export").iterdir()), ["T-Full-Script.md"])


class OldMapFiles(unittest.TestCase):
    """A film sealed before 15/12/2026 may hold performance/epNN.md: still an input its checker approved, nothing more."""
    setUp = lambda self: CarryOver.setUp(self)
    tearDown = lambda self: shutil.rmtree(self.root, ignore_errors=True)
    w = Gate.w

    def test_an_old_map_file_changed_after_the_seal_waits_for_the_checker(self):
        (self.run / "performance").mkdir()
        (self.run / "performance/ep01.md").write_text("old words\n", encoding="utf-8")
        CarryOver.seal(self, "design-check", "design-check.md", [])
        CarryOver.seal(self, "script-qc", "script-qc.md", [])
        self.assertEqual(run(self.root, "gate.py", "check", str(self.run), "--gate", "script")[0], 0)
        (self.run / "performance/ep01.md").write_text("new words\n", encoding="utf-8")
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "script")
        self.assertNotEqual(rc, 0)
        self.assertIn("performance/ep01.md", out)


if __name__ == "__main__":
    unittest.main()
