"""Tests for tools/dna.py and tools/gate.py (structure and provenance only — they say nothing about script quality).

Run: python -B -I -m unittest discover -s tests -v   (from the workflow root)
Each test works on a temporary copy of the workflow tree, so the real packs are never touched.
"""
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
V12_SHA = "16863a58f3c8273e387f899ad8f8a2465a96f489ff74d70231a9502756fbad2a"   # DNA V1.2, approved 22/11/2026
QC14_SHA = "2cc1a22ee237aebfdcd33786bd22f81fcdd19d7b42364cfc2b4c311d0c8a88bc"
PACK = "genres/BATCONG_QUABAO/"


def copy_tree():
    d = Path(tempfile.mkdtemp(prefix="wfdna-"))
    for sub in ("tools", "genres", "workflow"):
        shutil.copytree(REAL_ROOT / sub, d / sub, ignore=shutil.ignore_patterns("__pycache__"))
    shutil.copy2(REAL_ROOT / "CLAUDE.md", d / "CLAUDE.md")
    return d


def run(root, *args):
    r = subprocess.run(PY + [str(root / "tools" / args[0])] + list(args[1:]), capture_output=True, text=True, encoding="utf-8")
    return r.returncode, r.stdout + r.stderr


class DnaLoader(unittest.TestCase):
    def setUp(self):
        self.root = copy_tree()

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def test_resolve_approved_pack(self):
        rc, out = run(self.root, "dna.py", "resolve", "BATCONG_QUABAO")
        self.assertEqual(rc, 0, out)
        info = json.loads(out)
        self.assertEqual(info["dna_version"], "1.2")
        self.assertTrue(info["files"]["dna"]["path"].endswith("BATCONG_QUABAO_DNA_V1.2.md"))
        self.assertEqual(info["files"]["dna"]["sha256"], V12_SHA)
        self.assertTrue(info["files"]["dna"]["first_line"].startswith("MICRO_DRAMA_DNA_V1.2:"))
        self.assertEqual(info["files"]["qc_standard"]["sha256"], QC14_SHA)

    def test_v11_record_and_qc_standard_unchanged(self):
        """V1.1 stays in the pack byte-identical (old runs point to it) but is not what the manifest loads."""
        import hashlib
        h = lambda f: hashlib.sha256((REAL_ROOT / PACK / f).read_bytes()).hexdigest()
        self.assertEqual(h("BATCONG_QUABAO_DNA_V1.1.md"), V11_SHA)
        self.assertEqual(h("MICRO_DRAMA_QC_STANDARD_V1.4_REVISED_20261109.md"), QC14_SHA)
        for stage in ("design", "design_check", "write", "script_qc", "fix"):
            rc, out = run(self.root, "dna.py", "files", "BATCONG_QUABAO", stage)
            self.assertEqual(rc, 0, out)
            self.assertNotIn("DNA_V1.1", out)

    def test_genre_without_dna_stops(self):
        for gid in ("TRUNG_SINH", "SINH_TON", "XUYEN_KHONG"):
            rc, out = run(self.root, "dna.py", "resolve", gid)
            self.assertEqual(rc, 3, out)
            self.assertIn("CHƯA CÓ DNA", out)
            self.assertIn("Không dùng DNA của thể loại khác", out)
            self.assertNotIn("BATCONG_QUABAO_DNA", out)

    def test_unknown_genre_stops(self):
        rc, out = run(self.root, "dna.py", "resolve", "MAFIA_ROMANCE")
        self.assertEqual(rc, 4, out)

    def test_files_for_genre_without_dna_stops(self):
        rc, out = run(self.root, "dna.py", "files", "SINH_TON", "write")
        self.assertEqual(rc, 3, out)

    def test_modified_dna_is_refused(self):
        p = self.root / "genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.2.md"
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
        self.assertIn("DNA_V1.2", out)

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
        reg = json.loads((self.root / "genres/registry.json").read_text(encoding="utf-8"))
        reg["genres"]["TEST_SURVIVAL"] = {"name": "test", "manifest": "TEST_SURVIVAL/manifest.json"}
        (self.root / "genres/registry.json").write_text(json.dumps(reg), encoding="utf-8")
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
        self.dna = (self.root / "genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.2.md").read_text(encoding="utf-8").splitlines()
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
        m.pop("sections"); m.pop("bind_always")
        mp.write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
        self.plan(["| 1 | C1 | a | b | c | 2.4 | 1.5 | M1 |"])
        rc, out = run(self.root, "dna.py", "bind", str(self.runp), "1", "1")
        self.assertEqual(rc, 0, out)
        self.assertIn("chưa có chỉ mục", out)

    def test_design_checker_gets_section_index(self):
        """Step 3 prompt carries the section index (line ranges) so the checker can quote each clause verbatim."""
        import importlib.util
        import types
        spec = importlib.util.spec_from_file_location("run_under_test", self.root / "tools/run.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        fake = types.SimpleNamespace(rel="runs/t-bind", state={"genre": "BATCONG_QUABAO", "dna_load": {
            "design_check": ["dna"], "write": ["dna"], "script_qc": ["dna"]}})
        h = mod.Runner.header(fake, "3", "checker", "design_check")
        self.assertIn("DNA-02.2", h)
        self.assertIn("Đối chiếu DNA", h)
        h7 = mod.Runner.header(fake, "7", "checker", "script_qc")
        self.assertIn("DNA-02.2", h7)
        self.assertIn("5.0", h7)
        self.assertIn("cảnh đã viết", h7)
        for stage in ("write", "fix"):
            self.assertNotIn("DNA-02.2", mod.Runner.header(fake, "x", "writer", stage))

    def test_script_checker_must_read_card_03(self):
        """ADAPTER F (steps 3 and 7) points to card 03 'Đối chiếu DNA'; the runner checks step 7 loaded it."""
        import importlib.util
        import types
        spec = importlib.util.spec_from_file_location("run_under_test2", self.root / "tools/run.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        fake = types.SimpleNamespace(state={"dna_load": {"script_qc": ["dna"], "design_check": ["dna"]}})
        self.assertIn("workflow/stages/03-design-check.md", mod.Runner.required_reads(fake, "checker", "script_qc"))
        self.assertNotIn("workflow/stages/03-design-check.md", mod.Runner.required_reads(fake, "checker", "design_check"))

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
    lines += ["| " + " | ".join(r) + " |" if len(r) == 7 else f"| {r[0]} | 1 | ep1 | x. Hụt: G3 | {r[1]} | y. Tác dụng phụ: không | — |"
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
        """A run resolved on DNA V1.2 needs a report that read V1.2: quoting the V1.1 first line keeps the gate closed."""
        v12 = report([], "Đạt", 0)
        self.assertIn("MICRO_DRAMA_DNA_V1.2:", v12)
        self.w("design-check.md", v12.replace("MICRO_DRAMA_DNA_V1.2:", "MICRO_DRAMA_DNA_V1.1:"))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)
        self.assertIn("MICRO_DRAMA_DNA_V1.2", out)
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
        self.w("design-check.md", report([("O1", "phải sửa"), ("O2", "lựa chọn sáng tạo")], "Sửa cục bộ", 1))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        (self.run / "01-story-design.md").write_text("fixed\n", encoding="utf-8")
        self.w("design-recheck-1.md", report([("O1", "đã sửa"), ("O2", "lựa chọn sáng tạo")], "Đạt", 0))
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
        self.assertEqual(rc, 1, out)
        self.assertIn("QC đã cũ", out)

    def test_report_edited_after_seal_closes(self):
        self.w("design-check.md", report([], "Đạt", 0))
        run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.w("design-check.md", report([], "Đạt", 0) + "\nedited\n")
        rc, out = run(self.root, "gate.py", "check", str(self.run), "--gate", "design")
        self.assertEqual(rc, 1, out)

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

    def test_first_report_needs_promise_map_before_findings(self):
        txt = report([], "Đạt", 0).replace("## Bản đồ lời hứa", "## Something else")
        self.w("design-check.md", txt)
        rc, out = run(self.root, "gate.py", "seal", str(self.run), "design-check", str(self.run / "qc/design-check.md"))
        self.assertIn("Bản đồ lời hứa", out)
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
        ep = '# EPISODE 1 — "T"\nEst. Runtime: ~9.9 min\nCharacters: A\nDeviations: none\n\n---\n\n## Scene 1\n**INT. X — DAY**\n\nShe walks in.\n\n**ANA** (flat) "' + " ".join(["word"] * 180) + '"\n'
        (self.run / "episodes/ep01.md").write_text(ep, encoding="utf-8")
        rc, out = run(self.root, "gate.py", "runtime", str(self.run))
        self.assertEqual(rc, 0, out)
        text = (self.run / "episodes/ep01.md").read_text(encoding="utf-8")
        self.assertIn("Est. Runtime: ~2.0 min", text)
        self.assertIn("Dự phóng toàn phim", (self.run / "runtime.md").read_text(encoding="utf-8"))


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
        self.seal("script-recheck", "script-recheck-1.md", [self.answer("đã sửa", 'Ep1 nay có "The pager dies." sau câu của Ana.')])
        rc, out = self.script_gate()
        self.assertEqual(rc, 0, out)

    def test_deferral_survives_recheck_that_omits_it(self):
        # r020 pattern: O4/O12 deferred in recheck-1, not listed again in recheck-2
        self.seal("design-check", "design-check.md", [("O3", "phải sửa")], "Sửa cục bộ", 1)
        (self.run / "01-story-design.md").write_text("fixed\n", encoding="utf-8")
        self.seal("design-recheck", "design-recheck-1.md", [("O3", "phải sửa"), DEFER_O1], "Sửa cục bộ", 1)
        (self.run / "01-story-design.md").write_text("fixed again\n", encoding="utf-8")
        self.seal("design-recheck", "design-recheck-2.md", [("O3", "đã sửa")])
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
        self.seal("design-check", "design-check.md", [("O1", "cần xác minh")], "Sửa cục bộ", 1)
        self.seal("design-recheck", "design-recheck-1.md", [("O1", "đã kiểm")])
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

    def test_script_reversal_cause_needs_on_screen_source(self):
        # r021 Ep22: "NOTICE OF ACCELERATION … DUE IMMEDIATELY" with no on-screen link to the lease
        rev = "| Ep22 | Ana | Ana đọc nhật ký | đạt | thông báo của bên cho vay | Vic chối → mất ghế | đạt | — |"
        _, out = self.seal("script-qc", "script-qc.md", [], rev=rev)
        self.assertIn("'nguồn: EpN'", out)
        _, out = self.seal("script-qc", "script-qc.md", [], rev=rev.replace("bên cho vay |", "bên cho vay: \"lease tonight\" (nguồn: Ep2) |"))
        self.assertNotIn("problem", out)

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
    NEED = ["genres/BATCONG_QUABAO/BATCONG_QUABAO_DNA_V1.2.md", "workflow/stages/03-design-check.md"]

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


if __name__ == "__main__":
    unittest.main()
