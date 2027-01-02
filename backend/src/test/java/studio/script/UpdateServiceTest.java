package studio.script;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Tự cập nhật (31/12/2026): so số bản, lệnh cài im lặng, bộ cài và CI khớp nhau. Không gọi mạng. */
class UpdateServiceTest {

    @Test
    void versionCompare() {
        assertTrue(UpdateService.newer("v2.6.12", "2.6.11"));
        assertTrue(UpdateService.newer("v2.6.10", "2.6.9"));      // so số, không so chữ
        assertTrue(UpdateService.newer("v2.6.1", "0.0.0"));       // bản cài cũ chưa có số bản nhận bản đầu tiên
        assertFalse(UpdateService.newer("v2.6.11", "2.6.11"));
        assertFalse(UpdateService.newer("v2.6.3", "2.6.11"));
        assertFalse(UpdateService.newer("latest", "2.6.1"));      // tag lạ không bao giờ là mới
        assertFalse(UpdateService.newer("v2.6.2", "dev"));
    }

    @Test
    void silentInstallIntoTheAppFolderAndRelaunch() {
        List<String> c = UpdateService.command(Path.of("x", "PAM-Studio-Setup-v2.6.3.exe"), Path.of("D:", "app"));
        assertTrue(c.containsAll(List.of("/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART", "/RELAUNCH")));
        assertTrue(c.stream().anyMatch(a -> a.startsWith("/DIR=")));
    }

    /** chạy từ mã nguồn (không có thư mục cài) → không cài đè được; không có pam-version.properties (build tay) → bản dev */
    @Test
    void sourceBuildNeverUpdatesItself() {
        assertFalse(UpdateService.installed());
        if (UpdateService.class.getResource("/pam-version.properties") == null) assertNull(UpdateService.current());
        else assertNotNull(UpdateService.current()); // trên CI: jar mang số bản thật
    }

    /** bộ cài mở lại app khi có /RELAUNCH; CI đăng đúng tên file app tải, và ghi số bản cho jar */
    @Test
    void installerAndWorkflowMatchTheApp() throws Exception {
        String iss = Files.readString(Path.of("..", "packaging", "pam-studio.iss"));
        assertTrue(iss.contains("Check: IsRelaunch") && iss.contains("'/RELAUNCH'"));
        String ci = Files.readString(Path.of("..", ".github", "workflows", "release.yml"));
        assertTrue(ci.contains("dist/" + UpdateService.ASSET));
        assertTrue(ci.contains("pam-version.properties") && ci.contains("PAM_VERSION"));
        assertTrue(Files.readString(Path.of("..", "packaging", "make-package.mjs")).contains("/DAppVersion="));
    }

    @Test
    void saysWhyAnUpdateCannotGoIntoThisFolder() {
        assertTrue(UpdateService.refusedFolder(java.nio.file.Path.of("C:/App (1) x")));
        assertFalse(UpdateService.refusedFolder(java.nio.file.Path.of("C:/Program Files (x86)/PAM Studio")));
    }
}
