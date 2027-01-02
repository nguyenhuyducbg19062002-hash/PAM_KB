package studio.script;

import org.junit.jupiter.api.extension.AfterAllCallback;
import org.junit.jupiter.api.extension.BeforeAllCallback;
import org.junit.jupiter.api.extension.ExtensionContext;

import java.nio.file.Files;
import java.nio.file.Path;

/** Chạy cả lớp test với thư mục app riêng (data/ trống), xong trả lại như cũ: không ghi vào dữ liệu thật, không làm lệch test khác cùng JVM. */
final class TempHome implements BeforeAllCallback, AfterAllCallback {
    private Path before;

    private static void set(Path p) throws Exception {
        var f = Paths2.class.getDeclaredField("cached");
        f.setAccessible(true);
        f.set(null, p);
    }

    @Override
    public void beforeAll(ExtensionContext c) throws Exception {
        before = Paths2.home();
        set(Files.createTempDirectory("pam-test"));
    }

    @Override
    public void afterAll(ExtensionContext c) throws Exception { set(before); }
}
