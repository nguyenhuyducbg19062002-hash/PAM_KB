package studio.script;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.LinkedHashMap;
import java.util.Map;

/** Khóa lạ trong settings.json (cài đặt của bản cũ) thì bỏ qua: báo lỗi là mất cả API key và các cài đặt khác. */
@JsonIgnoreProperties(ignoreUnknown = true)
public class Settings {
    /** cli = gọi qua Claude Code (gói Claude đã đăng nhập, không cần key) · api = gọi API bằng apiKey */
    public String engine = "cli";
    /** đường dẫn claude.exe; trống = tự tìm */
    public String claudeCli = "";
    public String apiKey = "";
    /** model chính (mọi bước không có model riêng) */
    public String model = "claude-opus-5-5";
    /** low | medium | high | xhigh | max */
    public String effort = "high";
    /**
     * Model riêng theo bước. Khóa: "writer", "reader" (người đọc QC độc lập), "bridge", và tên STAGE của Omni
     * (SPEAKERS, SPECS, BRIEF, STAGING, PLANS, FIX, CONFLICTS, VOICETAGS, SUMMARIES, TRANSLATE, INPUT…). Trống = model chính.
     */
    public Map<String, String> stageModels = new LinkedHashMap<>();
    /** Effort riêng theo bước (cùng khóa như stageModels). Trống = effort chính. */
    public Map<String, String> stageEffort = new LinkedHashMap<>();
    /** Omni-Flash-Pipeline Nhánh B 15s; trống hoặc không hợp lệ = bản gốc tích hợp sẵn engines/omni-flash-b */
    public String pipelineDir = "";
    /** Thư mục mặc định để giao 6 file (mỗi dự án một thư mục con "PAM <tên>") */
    public String deliverRoot = System.getProperty("user.home") + "/Desktop";
    /** Giới hạn chi phí (USD quy đổi) cho MỘT lần chạy; 0 = không giới hạn */
    public double maxCostPerRun = 50;
    /** Ngân sách một đêm (USD) cho chế độ Tự động hoàn toàn: còn trong ngân sách thì chạm giới hạn mỗi lần chạy vẫn tự chạy tiếp; 0 = dừng như cũ */
    public double nightBudget = 0;
    /** Bật fallback phía server khi model từ chối (refusal) — chỉ chế độ API */
    public boolean serverFallback = true;
    /** Số Claude chạy song song ở bước PLANS (CLAUDE.md của Omni: đợt 5–8 agent; 1 = tuần tự) */
    public int parallelWorkers = 6;
    /** Giá 1 credit render (USD) của Google Flow / nền tảng video — để tính chi phí render trên phút phim; 0 = chưa nhập */
    public double renderCreditUsd = 0;
    /** Kiểm độ phủ kịch bản trước khi giao (FidelityCheck, 13/12/2026): chữ trên màn hình bằng máy + Claude chấm hành động / diễn xuất, tự sửa tối đa 2 vòng */
    public boolean fidelityCheck = true;
    /**
     * Cập nhật (31/12/2026): có bản phát hành mới trên GitHub (mỗi lần dev đẩy lên main) thì app luôn thông báo + nút Cập nhật.
     * true = khỏi bấm: tự tải + cài khi không có tác vụ chạy. Mặc định false (người dùng: "thông báo rồi cập nhật").
     */
    public boolean autoUpdate = false;

    public String modelFor(String step) {
        String m = step == null ? null : stageModels.get(step);
        return m == null || m.isBlank() ? model : m;
    }

    public String effortFor(String step) {
        String e = step == null ? null : stageEffort.get(step);
        return e == null || e.isBlank() ? (effort == null || effort.isBlank() ? "high" : effort) : e;
    }
}
