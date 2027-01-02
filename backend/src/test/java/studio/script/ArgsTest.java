package studio.script;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Tham số tới tiến trình con phải đúng từng chữ, qua ProcessBuilder thật của Java (Java trên Windows không thoát dấu nháy nằm trong tham số). */
class ArgsTest {
    @TempDir Path tmp;

    /** chương trình con in lại đúng những gì nó nhận */
    private List<String> received(List<String> args) throws Exception {
        Path echo = Files.writeString(tmp.resolve("in lai.mjs"), "process.stdout.write(JSON.stringify(process.argv.slice(2)))");
        List<String> cmd = new ArrayList<>(List.of(PipelineService.findNode(), echo.toString()));
        cmd.addAll(args);
        Process p = new ProcessBuilder(Env.args(cmd)).redirectErrorStream(true).start();
        String out = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        assertTrue(out.startsWith("["), out);
        return List.of(new ObjectMapper().readValue(out, String[].class));
    }

    @Test
    void oddArgumentsArriveUnchanged() throws Exception {
        List<String> a = List.of("", "a", "a b", "\"", "\"\"", "\"a\"", "\"a b\" c", "a \"b c\"", "x\\", "x y\\", "x y\\\\", "x y\\\n", "\\\"", "a\\\\\"b", "\"x y\\\"", "\"kết thúc\\", "{\"k\":\"v w\\\\\"}",
                "a\tb", "%PATH%", "a&b|c>d^e", "*", "(a) b", "ké 'nháy' \"ưở\"");
        assertEquals(a, received(a));
    }

    /** thư mục cài mặc định nằm dưới tên tài khoản Windows, thường có dấu cách */
    @Test
    void claudeGetsEveryRuleWholeWhateverTheFolderName() throws Exception {
        for (String folder : List.of("thuong", "Nguyen Van A", "Phim bà Hàn é", "Xưởng phim của Đức", "O'Brien nha", "App (1) x")) {
            Path root = tmp.resolve(folder).resolve("PAM Studio/engines/omni-flash-b");
            for (AgentRules r : List.of(new AgentRules(root, "phim", null), new AgentRules(root, "phim", "work/phim-tho/production-phim"))) {
                List<String> all = new ArrayList<>(List.of("--allowedTools"));
                all.addAll(r.allowed());
                all.add("--disallowedTools");
                all.addAll(r.disallowed());
                assertEquals(all, received(all), folder);
                assertTrue(all.stream().anyMatch(x -> x.startsWith("Bash(node \"")), "phải có luật mang dấu nháy, không thì test này vô nghĩa");
            }
        }
    }

    /** file .cmd / .bat chạy qua cmd.exe: ký tự trong tham số thành lệnh được, nên không bao giờ mở */
    @Test
    void batchFilesAreNeverStartedThisWay() {
        for (String f : List.of("claude.cmd", "C:\\x y\\claude.BAT", "claude.cmd ", "claude.bat."))
            assertThrows(IllegalArgumentException.class, () -> Env.args(List.of(f, "a")), f);
    }
}
