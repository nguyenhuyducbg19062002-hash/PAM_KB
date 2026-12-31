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
    /** Tự động hoàn toàn (04/12/2026, chạy qua đêm): bật cả autoRun + autoApprove; Claude hỏi thì tự trả lời theo phương án an toàn; tạm dừng vì hạn mức / ngân sách /
     *  lặp / lỗi thì tự chạy tiếp có giới hạn; mọi quyết định ghi vào BAO-CAO-SANG.md. Không bỏ bước kiểm tra nào. */
    public boolean fullAuto = false;
    /** lúc bật Tự động hoàn toàn (ms) — ngân sách một đêm tính từ đây */
    public long fullAutoSince = 0;
    /** tên series (để dùng chung Visual Bible: nhân vật + ảnh đã duyệt giữa các phim / tập) — trống = phim lẻ */
    public String series = "";

    /** Bộ quy chuẩn nội dung đã chọn (id trong data/rules.json) — quy chế làm video, nạp vào mọi bước viết/sửa/chạy */
    public List<String> ruleIds = new ArrayList<>(List.of(
            "platform-google-flow", "platform-byteplus-seedance", "genre-drama", "technique-screen-playback", CastLook.MARKET_US)); // technique-i2v-space-lock: luôn áp dụng ở Omni (RulesStore.OMNI_ALWAYS), không nạp vào khâu viết

    // ---- Bộ viết MICRO_DRAMA v2.0-dev ----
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
    /**
     * Tạo hình nhân vật (nâng cấp N3, 03/12/2026): "market" = áp quy chuẩn thị trường đã chọn (Thị trường Mỹ…: vai chính theo nhóm người của thị trường,
     * như trước); "script" = giữ đúng tạo hình kịch bản / biên kịch ghi (sắc tộc, màu da, kiểu tóc), quy chuẩn thị trường không nạp vào bước nào.
     * Trước đây luật thị trường chỉ áp "mềm" nên kết quả khác nhau giữa các bộ (KB Tes 3 đổi Hattie sang da trắng, IDEA01 giữ Grace gốc Phi).
     */
    public String casting = "market";
    public static final List<String> CASTINGS = List.of("market", "script");

    /** Quy chuẩn thật sự nạp vào các bước: casting = "script" thì bỏ quy chuẩn thị trường (CastLook.MARKETS). Ghi vào ruleIds, đọc qua đây. */
    public List<String> rules() {
        if (!"script".equals(casting)) return ruleIds;
        java.util.Set<String> markets = new java.util.HashSet<>();
        for (CastLook.Market m : CastLook.MARKETS) markets.add(m.id());
        return ruleIds.stream().filter(id -> !markets.contains(id)).toList();
    }
    /** đã giao 6 file vào đâu */
    public String deliveredTo = "";
    /** thư mục lưu kết quả người dùng chọn; trống = mặc định (xem deliverDest) */
    public String deliverDir = "";
    /** Omni / Seedance xong thì tự viết lại prompt theo khuôn ngắn đã test (FlowConvertService) vào "<thư mục giao> - FLOW" */
    public boolean flowAfterOmni = true;
    /** thư mục IDEA / kịch bản đã nhập (để mặc định lưu kết quả ngay trong đó) */
    public String sourceDir = "";

    /**
     * Thư mục giao 6 file: đã chọn → dùng đúng thư mục đó; trống + có thư mục IDEA đã nhập → <IDEA>\KET QUA PAM - <tên dự án>;
     * không có cả hai → <Cài đặt: thư mục giao>\PAM <tên dự án>.
     * Tên mặc định có chữ PAM để không trùng thư mục giao của Script-Studio-2 ("KET QUA - …", "KB …") khi hai app chạy cùng một IDEA (R-DEV-10).
     */
    public java.nio.file.Path deliverDest(String deliverRoot) {
        String safe = name == null ? "du-an" : name.replaceAll("[\\\\/:*?\"<>|]", "-").trim();
        if (deliverDir != null && !deliverDir.isBlank()) return java.nio.file.Path.of(deliverDir.trim());
        if (sourceDir != null && !sourceDir.isBlank()) return java.nio.file.Path.of(sourceDir.trim()).resolve("KET QUA PAM - " + safe);
        return java.nio.file.Path.of(deliverRoot).resolve("PAM " + safe);
    }
    /** người dùng đã xác nhận dự báo khối lượng trước khi chạy Omni (số segment ước tính lúc xác nhận) */
    public int forecastAcceptedSegments = 0;
    /** Kịch bản có sẵn: sau các vòng sửa độ phủ vẫn còn chỗ lệch thì vẫn giao (người dùng chấp nhận, xem KIEM-TRA-DO-PHU.md). Mặc định: dừng chờ. */
    public boolean fidelityAccept = false;
    /** Nhánh video (13/12/2026): OMNI · SEEDANCE_888 (30 ảnh, ≤30 s) · SEEDANCE_HAPPYWAN (50 ảnh, ≤45 s). Dự án cũ = OMNI. */
    public String videoEngine = Seedance.OMNI;
    /** Seedance: thời lượng tối đa một clip (giây); 0 = mức trần của nhánh. Omni dùng segmentSeconds. */
    public int clipSeconds = 0;
    /** Ngày chạy (yyyy-MM-dd) để gom dự án theo ngày trong danh sách (14/12/2026). Rỗng = ngày tạo. */
    public String day = "";

    /** ngày dùng để gom nhóm: day, không có thì ngày tạo (giờ máy) */
    public String dayOrCreated() {
        if (day != null && day.matches("\\d{4}-\\d{2}-\\d{2}")) return day;
        return java.time.Instant.ofEpochMilli(createdAt).atZone(java.time.ZoneId.systemDefault()).toLocalDate().toString();
    }
}
