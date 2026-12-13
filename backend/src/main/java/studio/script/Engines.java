package studio.script;

import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Chọn thư mục của hai bộ công cụ gốc:
 * - Writer Pipeline v0.1 (bộ viết kịch bản của sếp): engines/writer-pipeline
 * - Omni-Flash-Pipeline Nhánh B 15s (bộ làm prompt video): engines/omni-flash-b
 * Cài đặt có đường dẫn riêng và thư mục đó hợp lệ → dùng nó; không thì dùng bản tích hợp sẵn trong thư mục app.
 */
public final class Engines {
    private Engines() {}

    public static final String WRITER = "writer-pipeline";
    public static final String OMNI = "omni-flash-b";
    /** Seedance25-Pipeline v4 + route happywan-45s (13/12/2026): hai nhánh Seedance 888API / Happywan */
    public static final String SEEDANCE = "seedance25";

    public static Path seedance(Settings s) {
        Path p = Paths2.engine(SEEDANCE).toAbsolutePath().normalize();
        // đường dẫn thật (bỏ junction / ổ subst): cli.mjs chỉ chạy khi argv[1] trùng đường dẫn thật của chính nó,
        // khác là thoát 0 mà không làm gì (tự kiểm 13/12/2026 qua thư mục junction)
        try { return p.toRealPath(); } catch (Exception e) { return p; }
    }

    public static boolean writerOk(Path p) {
        return p != null && Files.isRegularFile(p.resolve(WriterPipelineService.RUN_PROMPT))
                && Files.isRegularFile(p.resolve(WriterPipelineService.QC_STANDARD));
    }

    public static boolean omniOk(Path p) {
        return p != null && Files.isRegularFile(p.resolve("run-pipeline.mjs")) && Files.isRegularFile(p.resolve("CLAUDE.md"));
    }

    public static Path writer(Settings s) {
        Path custom = custom(s.writerDir);
        if (writerOk(custom)) return custom;
        Path bundled = Paths2.engine(WRITER).toAbsolutePath().normalize();
        return writerOk(bundled) || custom == null ? bundled : custom;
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
        if (dir == null || dir.isBlank()) return null;
        try {
            return Path.of(dir.trim()).toAbsolutePath().normalize();
        } catch (Exception e) {
            return null;
        }
    }
}
