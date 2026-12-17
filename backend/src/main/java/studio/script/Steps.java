package studio.script;

import java.util.List;

/**
 * Danh mục khóa bước của mọi lượt gọi Claude (luật R-BIZ-2). Mỗi lượt gọi phải mang một khóa ở đây để:
 * (1) Cài đặt chọn được model / effort riêng cho bước đó, (2) sổ chi phí gộp được theo bước.
 * Thêm bước mới: thêm hằng ở đây VÀ một dòng trong STEPS của frontend/src/components/SettingsDialog.vue
 * (ProjectRulesTest kiểm hai nơi khớp nhau).
 */
public final class Steps {
    private Steps() {}

    public static final String WRITER = "writer";
    public static final String READER = "reader";
    public static final String BRIDGE = "bridge";
    public static final String IDEA = "idea";
    public static final String META = "meta";
    /** kiểm độ phủ kịch bản (FidelityCheck): chấm prompt so với kịch bản gốc */
    public static final String FIDELITY = "fidelity";
    /** chuyển prompt Seedance (clip dài) sang Google Flow Omni ≤15s (FlowConvertService) */
    public static final String FLOW = "flow";

    /** Bước của app (chữ thường). */
    public static final List<String> APP = List.of(WRITER, READER, BRIDGE, IDEA, META, FIDELITY, FLOW);

    /** STAGE của Omni (chữ hoa, theo CLAUDE.md của engine) mà Cài đặt cho chọn model riêng. */
    public static final List<String> OMNI = List.of("SPEAKERS", "SPECS", "BRIEF", "STAGING", "PLANS", "FIX",
            "CONFLICTS", "VOICETAGS", "SUMMARIES", "TRANSLATE", "INPUT");

    /** Bước Claude của nhánh Seedance (theo PENDING.md của engine). */
    public static final List<String> SEEDANCE = List.of("REFS", "CONTRACTS", "RHYTHM", "SHOTS");

    /** Khóa hợp lệ: bước của app, hoặc một STAGE của Omni (engine có thể thêm STAGE mới — chấp nhận mọi tên chữ hoa). */
    public static boolean valid(String step) {
        return step != null && (APP.contains(step) || step.matches("[A-Z][A-Z_]*"));
    }
}
