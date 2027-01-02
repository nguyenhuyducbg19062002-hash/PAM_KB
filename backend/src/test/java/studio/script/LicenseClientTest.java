package studio.script;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

/** Phiên và giấy phép offline chỉ mất khi máy chủ quản lý trả lời rõ là từ chối; trang lỗi / trang của nhà mạng không được tính. */
class LicenseClientTest {
    @TempDir Path dir;
    private FakeLicenseServer server;
    private LicenseClient client;
    private Path store;

    @BeforeEach
    void login() throws Exception {
        server = new FakeLicenseServer();
        store = dir.resolve("pam.json");
        client = new LicenseClient("pam", server.url(), server.publicKey(), "test", store);
        assertEquals(LicenseClient.State.OK, client.login("thu", "dung").state());
    }

    @AfterEach
    void stop() { server.close(); }

    @Test
    void brokenAnswersKeepTheSessionAndTheOfflineLease() throws Exception {
        for (FakeLicenseServer.Mode m : new FakeLicenseServer.Mode[]{FakeLicenseServer.Mode.HTML_200, FakeLicenseServer.Mode.ODD_CODE, FakeLicenseServer.Mode.HTML_403,
                FakeLicenseServer.Mode.ERROR_500, FakeLicenseServer.Mode.WRONG_KEY}) {
            String before = Files.readString(store);
            server.mode = m;
            assertEquals(LicenseClient.State.OFFLINE_OK, client.check().state(), m.name());
            assertEquals(before, Files.readString(store), m + ": không được đụng giấy phép đã lưu");
            server.mode = FakeLicenseServer.Mode.OK;
            assertEquals(LicenseClient.State.OK, client.check().state(), m + ": máy chủ tốt lại thì vào tiếp");
        }
    }

    /** giấy phép ký đúng nhưng đã hết hạn (phát lại câu trả lời cũ): không phải quyền mới, cũng không phải bị thu quyền */
    @Test
    void anExpiredLeaseIsNotAnAnswer() throws Exception {
        String before = Files.readString(store);
        server.leaseMs = -60_000;
        assertEquals(LicenseClient.State.OFFLINE_OK, client.check().state());
        assertThrows(IllegalStateException.class, () -> client.login("thu", "dung"));
        assertEquals(before, Files.readString(store));
    }

    /** lời báo cho người dùng: không có địa chỉ máy chủ, không có mã HTTP */
    @Test
    void loginErrorsAreInPlainWords() {
        for (int i = 0; i < 2; i++) {
            if (i == 0) server.mode = FakeLicenseServer.Mode.ERROR_500; else server.close();
            for (org.junit.jupiter.api.function.Executable x : new org.junit.jupiter.api.function.Executable[]{() -> client.login("thu", "dung"), () -> client.changePassword("thu", "dung", "mat-khau-moi")}) {
                String m = assertThrows(IllegalStateException.class, x).getMessage();
                assertFalse(m.contains("http") || m.contains("HTTP") || m.contains("127.0.0.1"), m);
            }
        }
    }

    /** máy có đồng hồ chạy sai vẫn vào được: hạn so với giờ của máy chủ */
    @Test
    void expiryIsJudgedByTheServersClock() {
        long server = 1_767_225_600_000L, exp = server + 3 * 24 * 3600_000L; // 01/01/2026 00:00 GMT
        String date = "Thu, 01 Jan 2026 00:00:00 GMT";
        for (long wrong : new long[]{server + 30L * 24 * 3600_000, 0, server}) {
            assertFalse(LicenseClient.expired(exp, date, wrong));
            assertTrue(LicenseClient.expired(server - 1000, date, wrong));
        }
        assertTrue(LicenseClient.expired(exp, null, exp + 1));
        assertFalse(LicenseClient.expired(exp, "khong phai ngay", exp - 1));
    }

    /** máy chủ treo hay app bị tắt giữa lúc đăng xuất thì phiên trên máy cũng đã xóa */
    @Test
    void logoutForgetsTheSessionBeforeTellingTheServer() {
        boolean[] gone = new boolean[2];
        server.onLogout = () -> { gone[0] = true; gone[1] = !Files.exists(store); };
        client.logout();
        assertArrayEquals(new boolean[]{true, true}, gone);
    }

    @Test
    void aClearRefusalEndsTheSession() {
        server.mode = FakeLicenseServer.Mode.DISABLED;
        LicenseClient.Status s = client.check();
        assertFalse(s.allowed());
        assertTrue(s.message().contains("bị khóa"), s.message());
        assertFalse(Files.exists(store));
    }

    @Test
    void aBadLoginAnswerDoesNotReplaceTheSavedSession() throws Exception {
        String before = Files.readString(store);
        for (FakeLicenseServer.Mode m : new FakeLicenseServer.Mode[]{FakeLicenseServer.Mode.WRONG_KEY, FakeLicenseServer.Mode.HTML_200}) {
            server.mode = m;
            assertThrows(IllegalStateException.class, () -> client.login("thu", "dung"), m.name());
            assertThrows(IllegalStateException.class, () -> client.changePassword("thu", "dung", "mat-khau-moi"), m.name());
            assertEquals(before, Files.readString(store), m.name());
        }
    }
}
