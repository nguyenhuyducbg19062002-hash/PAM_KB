"""python -I docs/qa/test_flow_contract.py  — test cho flow_contract.py (không cần mạng, chỉ openpyxl)."""
import os, shutil, sys, tempfile, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import openpyxl
import flow_contract as fc

IDS = ["CHAR-ANNA-1", "CHAR-BEN-1", "CHAR-CY-1", "CHAR-DEE-1", "LOC-1", "LOC-2", "PROP-1"]


def prompt(n, refs, dur=10, dialogue=True, first="Wide shot"):
    binding = " ".join(f"@{r} = thing {r}." for r in refs)
    dlg = ' Dialogue: - Anna, voice low: "Stay."' if dialogue else ""
    return (f"GENERATION GOAL drama. Requested duration: {dur} seconds. REFERENCE BINDING {binding} SCENE STATE In room. "
            f"TIMELINE [0-4s] Shot size: {first} Camera position: eye level Action: @{refs[0]} turns.{dlg} "
            f"[4-{dur - 1}s] Shot size: Close-up Camera position: eye level Action: @{refs[0]} looks down. "
            f"[final hold] Held composition: same. CONSTRAINTS keep faces.")


def make(folder, segs):
    """segs: list (refs, dur, dialogue, first) → bộ 6 file hợp lệ theo định dạng engine."""
    os.makedirs(folder, exist_ok=True)
    texts = [prompt(i + 1, *s) for i, s in enumerate(segs)]
    with open(os.path.join(folder, "FINAL_VIDEO_PROMPTS.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(f"{i}. {t}" for i, t in enumerate(texts, 1)) + "\n")
    with open(os.path.join(folder, "reference-id-list.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(f"{i}. {x}" for i, x in enumerate(IDS, 1)) + "\n")
    refp = [f"Reference sheet for {x}." for x in IDS]
    with open(os.path.join(folder, "reference-prompts.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(f"{i}. {t}" for i, t in enumerate(refp, 1)) + "\n")
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = "video-prompts"
    ws.append(fc.VIDEO_HEADER + ["Chú thích ID nhân vật"])
    for i, (t, s) in enumerate(zip(texts, segs), 1):
        ws.append([str(i), f"{i}. {t}", "; ".join(s[0]), str(s[1]), "Tóm tắt", ""])
    wb.save(os.path.join(folder, "all-video-prompts.xlsx"))
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = "reference-prompts"
    ws.append(fc.REF_HEADER + ["Chú thích ID nhân vật"])
    for i, (x, t) in enumerate(zip(IDS, refp), 1):
        ws.append([str(i), x, f"{i}. {t}", ""])
    wb.save(os.path.join(folder, "reference-prompts.xlsx"))
    wb = openpyxl.Workbook(); wb.active.title = "voice-overlay"; wb.active.append(["ID segment", "Nội dung thoại tạo ngoài"])
    wb.save(os.path.join(folder, "voice-overlay.xlsx"))


GOOD = [(["CHAR-ANNA-1", "LOC-1"], 10, True, "Wide shot"),
        (["CHAR-BEN-1", "LOC-1", "PROP-1"], 15, False, "Close-up"),
        (["CHAR-ANNA-1", "CHAR-BEN-1", "LOC-2"], 8, True, "Wide shot"),
        (["CHAR-CY-1", "CHAR-DEE-1", "LOC-2"], 6, True, "Wide shot")]


class FlowContractTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.dir = os.path.join(self.tmp, "out")

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def errors(self, segs, expect=0):
        make(self.dir, segs)
        return fc.check(self.dir, expect).errors

    def test_valid_set_passes(self):
        self.assertEqual(self.errors(GOOD, expect=4), [])

    def test_wrong_count(self):
        self.assertTrue(any("cần đúng 30" in e for e in self.errors(GOOD, expect=30)))

    def test_missing_file(self):
        make(self.dir, GOOD)
        os.remove(os.path.join(self.dir, "voice-overlay.xlsx"))
        self.assertIn("voice-overlay.xlsx: thiếu file", fc.check(self.dir, 4).errors)

    def test_duration_not_renderable(self):
        self.assertTrue(any("không thuộc" in e for e in self.errors([(["CHAR-ANNA-1", "LOC-1"], 12, True, "Wide shot")] + GOOD[1:])))

    def test_orphan_reference_image(self):
        segs = [s for s in GOOD if "PROP-1" not in s[0]]
        self.assertTrue(any("PROP-1 không segment nào dùng" in e for e in self.errors(segs)))

    def test_no_location_anchor(self):
        segs = [(["CHAR-ANNA-1"], 10, True, "Wide shot")] + GOOD
        self.assertTrue(any("không có ảnh bối cảnh" in e for e in self.errors(segs)))

    def _edit_prompt(self, n, old, new):
        """sửa prompt n ở CẢ txt và xlsx (để chỉ luật cần thử bị vi phạm)"""
        p = os.path.join(self.dir, "FINAL_VIDEO_PROMPTS.txt")
        with open(p, encoding="utf-8") as f:
            lines = f.read().split("\n")
        lines[n - 1] = lines[n - 1].replace(old, new, 1)
        with open(p, "w", encoding="utf-8") as f:
            f.write("\n".join(lines))
        x = os.path.join(self.dir, "all-video-prompts.xlsx")
        wb = openpyxl.load_workbook(x); ws = wb.active
        ws.cell(n + 1, 2).value = ws.cell(n + 1, 2).value.replace(old, new, 1); wb.save(x)

    def _replace_txt(self, old, new):
        p = os.path.join(self.dir, "FINAL_VIDEO_PROMPTS.txt")
        with open(p, encoding="utf-8") as f:
            s = f.read()
        with open(p, "w", encoding="utf-8") as f:
            f.write(s.replace(old, new, 1))

    def _set_cell(self, f, row, col, value):
        x = os.path.join(self.dir, f)
        wb = openpyxl.load_workbook(x); ws = wb.active
        ws.cell(row, col).value = value; wb.save(x)

    def test_used_but_not_declared(self):
        make(self.dir, GOOD)
        self._edit_prompt(1, "Action: @CHAR-ANNA-1 turns", "Action: @CHAR-ZED-1 turns")
        errs = fc.check(self.dir, 4).errors
        self.assertTrue(any("@CHAR-ZED-1 được dùng nhưng không khai báo" in e for e in errs), errs)

    def test_lowercase_id(self):
        make(self.dir, GOOD)
        self._edit_prompt(1, "Action: @CHAR-ANNA-1 turns", "Action: @CHAR-Anna-1 turns")
        self.assertTrue(any("@CHAR-Anna-1 có chữ thường" in e for e in fc.check(self.dir, 4).errors))

    def test_declared_not_attached_and_duplicate_ref(self):
        make(self.dir, GOOD)
        self._set_cell("all-video-prompts.xlsx", 2, 3, "LOC-1; LOC-1")
        errs = " | ".join(fc.check(self.dir, 4).errors)
        self.assertIn("có mã lặp", errs)
        self.assertIn("@CHAR-ANNA-1 khai báo nhưng không có trong cột Reference IDs", errs)

    def test_too_many_refs(self):
        many = ["CHAR-ANNA-1", "LOC-1"] + [f"PROP-{i}" for i in range(1, 10)]
        global IDS
        saved = IDS[:]
        IDS[:] = ["CHAR-ANNA-1", "LOC-1"] + [f"PROP-{i}" for i in range(1, 10)]
        try:
            errs = self.errors([(many, 10, True, "Wide shot")])
        finally:
            IDS[:] = saved
        self.assertTrue(any("11 ảnh đính kèm" in e for e in errs), errs)

    def test_duration_mismatch_and_timeline(self):
        make(self.dir, GOOD)
        self._edit_prompt(1, "Requested duration: 10 seconds", "Requested duration: 15 seconds")
        self._edit_prompt(2, "[4-14s]", "[5-14s]")
        self._edit_prompt(3, "[final hold]", "[end]")
        self._edit_prompt(4, "Shot size: Close-up", "Size: Close-up")
        self._edit_prompt(4, "Action: @CHAR-CY-1 looks down", "@CHAR-CY-1 looks down")
        errs = " | ".join(fc.check(self.dir, 4).errors)
        for want in ("khác cột Thời lượng", "không nối liền", "thiếu [final hold]", "thiếu 'Shot size:'", "thiếu 'Action:'"):
            self.assertIn(want, errs)

    def test_header_and_voice_sheet(self):
        make(self.dir, GOOD)
        self._set_cell("all-video-prompts.xlsx", 1, 3, "Refs")
        x = os.path.join(self.dir, "voice-overlay.xlsx")
        wb = openpyxl.load_workbook(x); wb.active.title = "khac"; wb.save(x)
        errs = " | ".join(fc.check(self.dir, 4).errors)
        self.assertIn("tiêu đề cột", errs)
        self.assertIn("thiếu sheet 'voice-overlay'", errs)

    def test_too_few_closeups(self):
        make(self.dir, GOOD)
        for n in range(1, 5):
            for _ in range(2):  # prompt 2 có 2 block cận cảnh
                self._edit_prompt(n, "Shot size: Close-up", "Shot size: Wide shot")
        self.assertTrue(any("segment có cận mặt" in e for e in fc.check(self.dir, 4).errors))

    def test_deliver_refuses_foreign_content_and_nesting(self):
        make(self.dir, GOOD)
        dest = os.path.join(self.tmp, "giao")
        os.makedirs(os.path.join(dest, "Ảnh tham chiếu"))
        with open(os.path.join(dest, "Ảnh tham chiếu", "CHAR-ANNA-1.jpg"), "wb") as f:
            f.write(b"x")
        self.assertEqual(fc.main([self.dir, "--expect", "4", "--deliver", dest]), 3)
        self.assertTrue(os.path.isfile(os.path.join(dest, "Ảnh tham chiếu", "CHAR-ANNA-1.jpg")))
        self.assertEqual(fc.main([self.dir, "--expect", "4", "--deliver", self.dir]), 3)
        self.assertEqual(fc.main([self.dir, "--expect", "4", "--deliver", os.path.join(self.dir, "con")]), 3)
        self.assertTrue(os.path.isfile(os.path.join(self.dir, "voice-overlay.xlsx")))

    def test_txt_differs_from_xlsx(self):
        make(self.dir, GOOD)
        self._replace_txt("Action: @CHAR-ANNA-1 turns", "Action: @CHAR-ZED-1 turns")
        errs = fc.check(self.dir, 4).errors
        self.assertTrue(any("nội dung prompt khác" in e for e in errs))  # txt ≠ xlsx

    def test_gap_in_numbering(self):
        make(self.dir, GOOD)
        self._replace_txt("\n2. ", "\n5. ")
        self.assertTrue(any("số thứ tự 5, cần 2" in e for e in fc.check(self.dir, 4).errors))

    def test_too_many_people(self):
        segs = GOOD + [(["CHAR-ANNA-1", "CHAR-BEN-1", "CHAR-CY-1", "CHAR-DEE-1", "LOC-1"], 10, True, "Wide shot")]
        self.assertTrue(any("4 nhân vật có ảnh" in e for e in self.errors(segs)))

    def test_typo_warnings(self):
        make(self.dir, GOOD)
        self._edit_prompt(1, "eye level Action", "high high eye level.Action")
        w = " | ".join(fc.check(self.dir, 4).warnings)
        self.assertIn("lặp chữ: 'high high'", w)
        self.assertIn("thiếu dấu cách", w)

    def test_near_repeat_engine_slim_bug(self):
        bug = "the oak table, the gold ring with a small green stone gold with its small green stone glinting"
        self.assertEqual(fc.near_repeat(bug), "small green stone gold with its small green stone")
        self.assertIsNone(fc.near_repeat("@LOC-ROWE-FARMHOUSE-KITCHEN = Rowe farmhouse kitchen. In Rowe farmhouse kitchen at night."))
        self.assertIsNone(fc.near_repeat("Maeve goes to the porch door and reaches the porch door before the shot ends"))

    def test_scene_opener_close_up_warns(self):
        make(self.dir, [(["CHAR-ANNA-1", "LOC-1"], 10, True, "Close-up")] + GOOD[1:])
        self.assertTrue(any("không phải cỡ rộng" in w for w in fc.check(self.dir, 0).warnings))

    def test_stats_silent_and_closeups(self):
        make(self.dir, GOOD)
        st = fc.check(self.dir, 4).stats
        self.assertEqual(st["silent_segments"], [2])
        self.assertEqual(st["closeup_segments"], 4)

    def test_deliver_is_idempotent_and_blocked_on_error(self):
        make(self.dir, GOOD)
        dest = os.path.join(self.tmp, "giao")
        self.assertEqual(fc.main([self.dir, "--expect", "4", "--deliver", dest]), 0)
        first = fc.sha256(os.path.join(dest, "MANIFEST.sha256"))
        self.assertEqual(fc.main([self.dir, "--expect", "4", "--deliver", dest]), 0)
        self.assertEqual(fc.sha256(os.path.join(dest, "MANIFEST.sha256")), first)
        self.assertEqual(sorted(os.listdir(dest)), sorted(fc.FILES + ["MANIFEST.sha256"]))
        self.assertFalse(os.path.exists(dest + ".tmp"))
        self.assertEqual(fc.main([self.dir, "--expect", "30", "--deliver", os.path.join(self.tmp, "x")]), 1)
        self.assertFalse(os.path.exists(os.path.join(self.tmp, "x")))


if __name__ == "__main__":
    unittest.main(verbosity=2)
