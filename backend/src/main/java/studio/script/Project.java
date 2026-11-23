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
    /** tên series (để dùng chung Visual Bible: nhân vật + ảnh đã duyệt giữa các phim / tập) — trống = phim lẻ */
    public String series = "";

    /** Bộ quy chuẩn nội dung đã chọn (id trong data/rules.json) — quy chế làm video, nạp vào mọi bước viết/sửa/chạy */
    public List<String> ruleIds = new ArrayList<>(List.of(
            "platform-google-flow", "platform-byteplus-seedance", "genre-drama", "technique-screen-playback", "technique-i2v-space-lock"));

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
    /** đã giao 6 file vào đâu */
    public String deliveredTo = "";
    /** người dùng đã xác nhận dự báo khối lượng trước khi chạy Omni (số segment ước tính lúc xác nhận) */
    public int forecastAcceptedSegments = 0;
}
