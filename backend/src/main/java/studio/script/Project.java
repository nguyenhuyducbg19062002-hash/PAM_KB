package studio.script;

import java.util.ArrayList;
import java.util.List;

/** Một dự án phim. Lưu ở data/projects/&lt;id&gt;/project.json. */
public class Project {
    /** FULL = IDEA → Writer Pipeline → duyệt → cầu nối → Omni → 6 file · WRITER = chỉ viết kịch bản · SCRIPT = kịch bản có sẵn → Omni */
    public static final List<String> MODES = List.of("FULL", "WRITER", "SCRIPT");

    public String id;
    public String name;
    public long createdAt;
    public long updatedAt;
    public String mode = "FULL";
    /** Tự chạy bước tiếp: duyệt xong → cầu nối → Omni (tự xác nhận dự báo), không chờ bấm */
    public boolean autoRun = false;
    /** Tự duyệt kịch bản theo quyết định QC: Đạt → duyệt draft-1; Sửa cục bộ / Sửa cấu trúc → chạy 1 vòng sửa rồi duyệt draft-2; Chưa đủ dữ liệu → dừng chờ người */
    public boolean autoApprove = false;
    /** tên series (để dùng chung Visual Bible: nhân vật + ảnh đã duyệt giữa các phim / tập) — trống = phim lẻ */
    public String series = "";

    /** Bộ quy chuẩn nội dung đã chọn (id trong data/rules.json) — quy chế làm video, nạp vào mọi bước viết/sửa/chạy */
    public List<String> ruleIds = new ArrayList<>(List.of(
            "platform-google-flow", "platform-byteplus-seedance", "genre-drama", "technique-screen-playback", CastLook.MARKET_US)); // technique-i2v-space-lock: luôn áp dụng ở Omni (RulesStore.OMNI_ALWAYS), không nạp vào khâu viết

    // ---- Writer Pipeline v0.1 ----
    /** IDEA hoàn chỉnh (nguyên văn) */
    public String writerIdea = "";
    /** TARGET_DURATION; trống = lấy từ IDEA, IDEA không ghi = 30–40 phút */
    public String writerTarget = "";
    /** số cảnh mong muốn cho cả phim (0 = để phương pháp tự quyết theo thời lượng) — ràng buộc của chủ dự án */
    public int writerScenes = 0;

    // ---- Omni Nhánh B ----
    /** tên phim trong engine (production-&lt;film&gt;), có sau lần chạy đầu */
    public String film = "";
    /** STAGE gần nhất của Omni, hoặc DONE */
    public String omniStage = "";
    /** "narrative" = giữ ghim của bản gốc (văn xuôi Nhánh B, mặc định của sếp 10/11) · "timeline" = bỏ ghim (prompt có mốc theo shot) */
    public String promptStyle = "narrative";
    /** Độ dài tối đa của MỘT prompt video (giây, 10–15; mặc định 15 = ghim của bản gốc). Ghi vào production-<phim>/source/segment-length.json, chỉ đổi được trước khi viết plan. */
    public int segmentSeconds = 15;
    /** đã giao 6 file vào đâu */
    public String deliveredTo = "";
    /** thư mục lưu kết quả người dùng chọn; trống = mặc định (xem deliverDest) */
    public String deliverDir = "";
    /** thư mục IDEA / kịch bản đã nhập (để mặc định lưu kết quả ngay trong đó) */
    public String sourceDir = "";

    /**
     * Thư mục giao 6 file: đã chọn → dùng đúng thư mục đó; trống + có thư mục IDEA đã nhập → <IDEA>\KET QUA - <tên dự án>;
     * không có cả hai → <Cài đặt: thư mục giao>\KB <tên dự án>.
     */
    public java.nio.file.Path deliverDest(String deliverRoot) {
        String safe = name == null ? "du-an" : name.replaceAll("[\\\\/:*?\"<>|]", "-").trim();
        if (deliverDir != null && !deliverDir.isBlank()) return java.nio.file.Path.of(deliverDir.trim());
        if (sourceDir != null && !sourceDir.isBlank()) return java.nio.file.Path.of(sourceDir.trim()).resolve("KET QUA - " + safe);
        return java.nio.file.Path.of(deliverRoot).resolve("KB " + safe);
    }
    /** người dùng đã xác nhận dự báo khối lượng trước khi chạy Omni (số segment ước tính lúc xác nhận) */
    public int forecastAcceptedSegments = 0;
}
