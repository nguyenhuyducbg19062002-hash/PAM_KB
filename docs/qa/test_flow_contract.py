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

    def test_undeclared_id_used(self):
        make(self.dir, GOOD)
        p = os.path.join(self.dir, "FINAL_VIDEO_PROMPTS.txt")
        s = open(p, encoding="utf-8").read().replace("Action: @CHAR-ANNA-1 turns", "Action: @CHAR-ZED-1 turns", 1)
        open(p, "w", encoding="utf-8").write(s)
        errs = fc.check(self.dir, 4).errors
        self.assertTrue(any("nội dung prompt khác" in e for e in errs))  # txt ≠ xlsx

    def test_gap_in_numbering(self):
        make(self.dir, GOOD)
        p = os.path.join(self.dir, "FINAL_VIDEO_PROMPTS.txt")
        s = open(p, encoding="utf-8").read().replace("\n2. ", "\n5. ", 1)
        open(p, "w", encoding="utf-8").write(s)
        self.assertTrue(any("số thứ tự 5, cần 2" in e for e in fc.check(self.dir, 4).errors))

    def test_too_many_people(self):
        segs = GOOD + [(["CHAR-ANNA-1", "CHAR-BEN-1", "CHAR-CY-1", "CHAR-DEE-1", "LOC-1"], 10, True, "Wide shot")]
        self.assertTrue(any("4 nhân vật có ảnh" in e for e in self.errors(segs)))

    def test_typo_warnings(self):
        make(self.dir, GOOD)
        for f in ("FINAL_VIDEO_PROMPTS.txt",):
            p = os.path.join(self.dir, f)
            s = open(p, encoding="utf-8").read().replace("eye level Action", "high high eye level.Action", 1)
            open(p, "w", encoding="utf-8").write(s)
        import openpyxl as ox
        x = os.path.join(self.dir, "all-video-prompts.xlsx"); wb = ox.load_workbook(x); ws = wb.active
        ws.cell(2, 2).value = ws.cell(2, 2).value.replace("eye level Action", "high high eye level.Action", 1); wb.save(x)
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
        first = open(os.path.join(dest, "MANIFEST.sha256"), encoding="utf-8").read()
        self.assertEqual(fc.main([self.dir, "--expect", "4", "--deliver", dest]), 0)
        self.assertEqual(open(os.path.join(dest, "MANIFEST.sha256"), encoding="utf-8").read(), first)
        self.assertEqual(sorted(os.listdir(dest)), sorted(fc.FILES + ["MANIFEST.sha256"]))
        self.assertFalse(os.path.exists(dest + ".tmp"))
        self.assertEqual(fc.main([self.dir, "--expect", "30", "--deliver", os.path.join(self.tmp, "x")]), 1)
        self.assertFalse(os.path.exists(os.path.join(self.tmp, "x")))


if __name__ == "__main__":
    unittest.main(verbosity=2)
