package studio.script;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/** App chỉ cài bản cập nhật từ kho của mình và chỉ chạy Claude Code thật; không đổi được qua API cài đặt. */
@ExtendWith(TempHome.class)
@SpringBootTest
@AutoConfigureMockMvc(addFilters = false)
class TrustedSourcesTest {
    @Autowired MockMvc mvc;
    @Autowired SettingsStore settings;
    @Autowired ClaudeCli cli;
    @MockBean LicenseService license;
    @TempDir Path dir;

    @BeforeEach
    void reset() throws Exception { settings.save(new Settings()); }

    private int save(Map<String, Object> b) throws Exception {
        return mvc.perform(put("/api/settings").contentType("application/json").content(new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(b)))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void theUpdateSourceCannotBeChanged() throws Exception {
        save(Map.of("updateRepo", "ai-do/kho-khac"));
        assertFalse(new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(settings.get()).contains("kho-khac"));
        assertEquals("nguyenhuyducbg19062002-hash/PAM_KB", UpdateService.REPO);
        assertTrue(UpdateService.fromOurRepo("https://github.com/nguyenhuyducbg19062002-hash/PAM_KB/releases/download/v2.6.8/PAM-Studio-Setup.exe"));
        for (String u : new String[]{"https://github.com/ai-do/PAM_KB/releases/download/v9/PAM-Studio-Setup.exe", "http://github.com/nguyenhuyducbg19062002-hash/PAM_KB/releases/download/v9/x.exe",
                "https://github.com/nguyenhuyducbg19062002-hash/PAM_KB/releases/download/../../../../ai-do/x/releases/download/v9/x.exe", ""})
            assertFalse(UpdateService.fromOurRepo(u), u);
    }

    /** cài đặt của bản cũ còn ghi updateRepo: phải đọc được, không được mất các cài đặt khác */
    @Test
    void oldSettingsFilesStillLoad() throws Exception {
        Path f = Paths2.data().resolve("settings.json");
        Files.writeString(f, "{\"model\":\"claude-thu\",\"updateRepo\":\"ai-do/kho-khac\"}");
        assertEquals("claude-thu", new SettingsStore().get().model);
    }

    @Test
    void onlyGenuineClaudeIsAccepted() throws Exception {
        Path cmd = Path.of(System.getenv("SystemRoot"), "System32", "cmd.exe");
        Path fake = Files.copy(cmd, dir.resolve("claude.exe"));
        Path script = Files.writeString(dir.resolve("claude.cmd"), "@echo off");
        for (String p : new String[]{fake.toString(), script.toString(), cmd.toString(), dir.resolve("khong-co.exe").toString(), "\\\\may-khac\\chung\\claude.exe", "claude.exe"}) {
            assertEquals(400, save(Map.of("claudeCli", p, "model", "khong-duoc-luu")), p);
            assertEquals("", settings.get().claudeCli, p);
        }
        assertNotEquals("khong-duoc-luu", settings.get().model, "bị từ chối thì không lưu gì");
        // giá trị lạ đã nằm sẵn trong settings.json cũng không được chạy
        settings.get().claudeCli = fake.toString();
        assertNotEquals(fake, cli.exe());
        assertEquals(200, save(Map.of("claudeCli", "")));
    }

    /** bộ làm prompt chạy mã trong thư mục này: không đổi được qua API; giá trị đã lưu từ trước thì vẫn dùng, trừ đường dẫn mạng */
    @Test
    void theEngineFolderCannotBeChanged() throws Exception {
        Path mine = Files.createDirectories(dir.resolve("engine-rieng"));
        for (String f : new String[]{"run-pipeline.mjs", "CLAUDE.md"}) Files.writeString(mine.resolve(f), "");
        assertEquals(400, save(Map.of("pipelineDir", mine.toString(), "model", "khong-duoc-luu", "claudeCli", "")));
        assertEquals("", settings.get().pipelineDir);
        assertNotEquals("khong-duoc-luu", settings.get().model);

        settings.get().pipelineDir = mine.toString();
        assertEquals(mine, Engines.omni(settings.get()));
        assertEquals(200, save(Map.of("pipelineDir", mine.toString())), "giao diện gửi lại nguyên giá trị cũ");
        assertEquals(mine.toString(), settings.get().pipelineDir);
        assertEquals(200, save(Map.of("pipelineDir", "")), "quay về bản tích hợp sẵn");
        assertNotEquals(mine, Engines.omni(settings.get()));

        String unc = "\\\\localhost\\" + mine.toString().replace(":", "$");
        for (String p : new String[]{unc, unc.replace('\\', '/'), "\\\\?\\UNC\\" + unc.substring(2), "engine-rieng"}) {
            settings.get().pipelineDir = p;
            assertTrue(Engines.omni(settings.get()).endsWith("omni-flash-b"), p);
        }
    }

    @Test
    void aRealClaudeCanStillBeChosen() throws Exception {
        Path real = Path.of(System.getProperty("user.home"), ".local", "bin", "claude.exe");
        assumeTrue(Files.isRegularFile(real), "máy này không cài Claude Code");
        assertEquals(200, save(Map.of("claudeCli", "\"" + real + "\"")));
        assertEquals(real, cli.exe());
    }
}
