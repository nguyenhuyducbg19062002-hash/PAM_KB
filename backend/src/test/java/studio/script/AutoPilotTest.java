package studio.script;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Tối ưu Omni đợt 5 (04/12/2026): nút 🤖 Tự động hoàn toàn — tối bấm, sáng có bộ giao; máy chỉ thay người bấm, không bỏ bước kiểm tra. */
class AutoPilotTest {
    @TempDir
    Path tmp;

    @Test
    void readsWhyAJobStopped() {
        assertEquals(AutoPilot.Why.BUDGET, AutoPilot.why(Job.Status.PAUSED, "Đã chạm giới hạn chi phí $50.00 cho một lần chạy. Bấm Tiếp tục…"));
        assertEquals(AutoPilot.Why.RATE_LIMIT, AutoPilot.why(Job.Status.PAUSED, "Claude: You've hit your limit · resets 3am"));
        assertEquals(AutoPilot.Why.RATE_LIMIT, AutoPilot.why(Job.Status.PAUSED, "API báo giới hạn tốc độ (429) sau nhiều lần thử lại."));
        assertEquals(AutoPilot.Why.LOOP, AutoPilot.why(Job.Status.PAUSED, "Bước PLANS lặp lại 4 lần mà chưa qua. Xem log…"));
        assertEquals(AutoPilot.Why.LOOP, AutoPilot.why(Job.Status.PAUSED, "Đã chạy 40 vòng mà chưa xong. Bấm Tiếp tục để chạy tiếp."));
        assertEquals(AutoPilot.Why.FAILED, AutoPilot.why(Job.Status.FAILED, "IOException: x"));
        assertEquals(AutoPilot.Why.CANCELLED, AutoPilot.why(Job.Status.CANCELLED, "giới hạn chi phí"), "bấm Dừng thắng mọi lý do");
    }

    @Test
    void resumesWithLimitsAndNeverAfterAStop() {
        assertEquals(30 * 60_000L, AutoPilot.plan(AutoPilot.Why.RATE_LIMIT).delayMs());
        assertEquals(16, AutoPilot.plan(AutoPilot.Why.RATE_LIMIT).maxTries(), "8 giờ: hết một đêm");
        assertEquals(2, AutoPilot.plan(AutoPilot.Why.LOOP).maxTries());
        assertEquals(2, AutoPilot.plan(AutoPilot.Why.FAILED).maxTries());
        assertEquals(0, AutoPilot.plan(AutoPilot.Why.CANCELLED).maxTries(), "bấm Dừng: không bao giờ tự chạy tiếp");
    }

    @Test
    void theAnswerKeepsTheScriptAndTheGates() {
        assertTrue(AutoPilot.ANSWER.contains("giữ đúng kịch bản gốc"));
        assertTrue(AutoPilot.ANSWER.contains("không nới gate"));
        assertTrue(AutoPilot.ANSWER.contains("thiếu dữ liệu bắt buộc"));
    }

    @Test
    void morningReportListsDecisionsWarningsAndCost() {
        AutoPilot.note(tmp, "🤖 Bật Tự động hoàn toàn.");
        AutoPilot.note(tmp, "🔴 KỊCH BẢN CHƯA ĐẠT QC → tự chạy vòng sửa");
        String log = AutoPilot.readLog(tmp);
        assertEquals(2, log.lines().count());
        long now = System.currentTimeMillis();
        assertEquals(log, AutoPilot.logSince(log, now - 3_600_000, now), "dòng trong đêm nay được giữ");
        assertEquals("", AutoPilot.logSince(log, now + 3_600_000, now + 7_200_000), "dòng trước khi bật bị bỏ");
        Project p = new Project();
        p.name = "IDEA_03_12_01";
        p.fullAutoSince = now - 3_600_000;
        String r = AutoPilot.report(p, "✅ Xong.", log, 12.5, 60, "Phim đã chia khoảng 72.0 phút, biên kịch đặt mục tiêu 30.0 phút", true,
                tmp.resolve("KET QUA"), List.of("Kiểm tra/BAO-CAO.md"));
        assertTrue(r.contains("# Báo cáo sáng — IDEA_03_12_01"));
        assertTrue(r.contains("KỊCH BẢN CHƯA ĐẠT QC"));
        assertTrue(r.contains("72.0 phút"));
        assertTrue(r.contains("Kiểm tra/BAO-CAO.md"));
        assertTrue(r.contains("$12.50") && r.contains("ngân sách một đêm $60"));
        assertTrue(AutoPilot.report(p, "x", "", 0, 0, null, false, null, List.of()).contains("Không có cảnh báo"));
    }

    /** 23/12/2026 (IDEA_21_12_01): báo cáo ghi "mọi prompt đã qua toàn bộ gate" trong khi 5 clip Seedance HELD và độ phủ CHƯA ĐẠT */
    @Test
    void reportDoesNotClaimAllGatesPassedWhenClipsAreHeld() throws Exception {
        Path out = tmp.resolve("KET QUA HELD");
        Path sd = out.resolve(PipelineService.EXTRA_DIR).resolve("Seedance");
        Path ck = out.resolve(PipelineService.EXTRA_DIR).resolve(PipelineService.CHECKS_DIR);
        java.nio.file.Files.createDirectories(sd);
        java.nio.file.Files.createDirectories(ck);
        java.nio.file.Files.writeString(sd.resolve("clips.json"),
                "{\"clips\":[{\"clip\":\"EP01-S1-A\",\"gate\":\"PASS\"},{\"clip\":\"EP07-S6-A+EP07-S7-A\",\"gate\":\"HELD\"}]}");
        java.nio.file.Files.writeString(ck.resolve(FidelityCheck.MD), "# Độ phủ\n\n**CHƯA ĐẠT:** còn 2 chỗ\n");
        Project p = new Project();
        p.name = "IDEA_21_12_01";
        String r = AutoPilot.report(p, "✅ Xong.", "", 0, 0, null, false, out, List.of());
        assertFalse(r.contains("đã qua toàn bộ gate"));
        assertTrue(r.contains("EP07-S6-A+EP07-S7-A") && r.contains("HELD"));
        assertTrue(r.contains("Kiểm độ phủ kịch bản CHƯA ĐẠT"));
        assertFalse(r.contains("Không có cảnh báo"));
        // bộ giao sạch: câu cũ giữ nguyên
        assertTrue(AutoPilot.report(p, "x", "", 0, 0, null, false, tmp.resolve("sach"), List.of()).contains("đã qua toàn bộ gate"));
    }

    @Test
    void projectDefaultIsOff() {
        assertFalse(new Project().fullAuto, "dự án cũ không đổi hành vi");
        assertEquals(0, new Settings().nightBudget);
    }
}
