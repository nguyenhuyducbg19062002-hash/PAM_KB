package studio.script;

import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Chọn thư mục của các bộ công cụ gốc của sếp:
 * - Omni-Flash-Pipeline Nhánh B 15s (bộ làm prompt video): engines/omni-flash-b
 * - Seedance 888API / Happywan: engines/seedance25, engines/seedance25-happywan
 * - bộ viết MICRO_DRAMA: engines/micro-drama (MicroDramaWriter.root())
 * Cài đặt có đường dẫn riêng và thư mục đó hợp lệ → dùng nó; không thì dùng bản tích hợp sẵn trong thư mục app.
 */
public final class Engines {
    private Engines() {}

    public static final String OMNI = "omni-flash-b";
    /** Seedance25-Pipeline của sếp, nhánh 888API (gói "Seedance25-Pipeline", 30/12/2026) */
    public static final String SEEDANCE = "seedance25";
    /** Seedance25-Pipeline-Happywan của sếp, nhánh Happywan 45 s (gói riêng từ 30/12/2026; trước đó dùng chung engines/seedance25) */
    public static final String SEEDANCE_HAPPYWAN = "seedance25-happywan";

    /** engine Seedance của một nhánh video (Seedance.S888 / Seedance.HAPPYWAN) */
    public static Path seedance(String videoEngine) {
        return realPath(Paths2.engine(Seedance.HAPPYWAN.equals(videoEngine) ? SEEDANCE_HAPPYWAN : SEEDANCE));
    }

    public static Path seedance(Project p) { return seedance(p == null ? null : p.videoEngine); }

    private static Path realPath(Path dir) {
        Path p = dir.toAbsolutePath().normalize();
        // đường dẫn thật (bỏ junction / ổ subst): cli.mjs chỉ chạy khi argv[1] trùng đường dẫn thật của chính nó,
        // khác là thoát 0 mà không làm gì (tự kiểm 13/12/2026 qua thư mục junction)
        try { return p.toRealPath(); } catch (Exception e) { return p; }
    }

    public static boolean omniOk(Path p) {
        return p != null && Files.isRegularFile(p.resolve("run-pipeline.mjs")) && Files.isRegularFile(p.resolve("CLAUDE.md"));
    }

    public static Path omni(Settings s) {
        Path custom = custom(s.pipelineDir);
        if (omniOk(custom)) return custom;
        Path bundled = Paths2.engine(OMNI).toAbsolutePath().normalize();
        return omniOk(bundled) || custom == null ? bundled : custom;
    }

    /** true nếu đang dùng bản tích hợp sẵn trong thư mục app */
    public static boolean isBundled(Path p, String name) {
        return p != null && p.equals(Paths2.engine(name).toAbsolutePath().normalize());
    }

    private static Path custom(String dir) {
        if (dir == null || !dir.trim().matches("[A-Za-z]:[\\\\/].*")) return null; // chỉ ổ đĩa của máy này, không nhận đường dẫn mạng
        try {
            return Path.of(dir.trim()).toAbsolutePath().normalize();
        } catch (Exception e) {
            return null;
        }
    }
}
