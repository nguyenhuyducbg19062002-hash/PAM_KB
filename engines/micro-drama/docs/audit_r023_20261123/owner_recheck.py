"""Deliver the owner's decision on R2 to the same script checker (resume its session), seal its rewritten recheck report.
Uses tools/run.py's own Runner.call (preload + readcheck + logs) so provenance matches a normal runner stage."""
import argparse
import sys
from pathlib import Path

ROOT = Path(r"D:\MICRO_DRAMA_WORKFLOW_DNA_DEV")
sys.path.insert(0, str(ROOT / "tools"))
import run  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")
a = argparse.Namespace(slug="r023-widow-bullet", idea="D:/GEPA STUDIO AI/LIST IDEA/IDEA 23.txt", minutes="",
                       until="all", model="claude-opus-5-5", effort="high")
r = run.Runner(a)
if r.done("script-recheck"):
    sys.exit("script-recheck already done")
_, gate_out = run.tool("gate.py", "check", str(r.run), "--gate", "script")
name = "s8b-script-recheck-owner1"
p = (f"[RUNNER STAGE 8b — kiểm lại, tiếp sau quyết định của chủ dự án] Lượt trước bạn dừng bằng {r.rel}/STOP-REQUEST.md "
     "và hỏi chủ dự án về R2 (thời lượng ước lượng 43,3 phút so với đích mặc định 30–40). Runner đã chuyển STOP-REQUEST.md ra ngoài lượt chạy.\n\n"
     "Quyết định của chủ dự án (trả lời trong phiên, 2026-11-23), nguyên văn: \"Chấp nhận ~43 phút\". "
     "Đây là phương án 1 trong STOP-REQUEST của bạn. Không có tập nào bị sửa thêm sau lượt kiểm lại trước của bạn; "
     f"quyết định được ghi ở {r.rel}/RUN-NOTES.md.\n\n"
     f"Nhiệm vụ: viết lại {r.rel}/qc/script-recheck-1.md (bản đầy đủ, thay bản chưa niêm phong hiện có), áp quyết định này cho R2 "
     "và cho mọi dòng liên kết với R2, theo đúng workflow/qc/STATUS_AND_GATES.md. Các mã khác giữ nguyên nhận định của bạn trừ khi quyết định này làm đổi chúng. "
     "Khối Gate mới (STANDARD-FILES chép lại dòng đầu các file chuẩn như báo cáo đầu). Không sửa file truyện. "
     "Chỉ ghi STOP-REQUEST.md nếu còn một mục mở mà bạn và người viết không tự đóng được.\n\n"
     f"Kết quả cổng hiện tại (tools/gate.py check --gate script, trước khi niêm phong bản mới):\n```\n{gate_out}\n```")
chain = r.state.get("chains", {}).get("s7-script-qc", ["s7-script-qc"]) + ["s8b-script-recheck"]
try:
    r.call(name, "checker", p, resume=r.state.get("script_checker_sid"), need=r.required_reads("checker", "script_qc"), chain=chain)
except run.Stop as e:
    r.log(f"STOP: {e}")
    (r.run / "RUNNER-STOP.md").write_text(f"# Runner dừng\n\n{e}\n", encoding="utf-8")
    sys.exit(3)
code, out = run.tool("gate.py", "seal", str(r.run), "script-recheck", str(r.run / "qc/script-recheck-1.md"))
r.log(out)
r.finish("script-recheck")
code, out = run.tool("gate.py", "check", str(r.run), "--gate", "script")
r.log(out)
