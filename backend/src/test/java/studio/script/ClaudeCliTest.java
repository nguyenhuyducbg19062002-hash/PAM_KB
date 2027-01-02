package studio.script;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(TempHome.class)
class ClaudeCliTest {
    /** bấm Dừng giữa chừng: Claude chưa kịp báo tổng, nhưng token đã dùng vẫn phải vào sổ chi phí */
    @Test
    void aStoppedRunStillCosts() throws Exception {
        ProjectStore store = new ProjectStore();
        Job job = new Job("1", "p", "omni", new CostLedger(store), java.nio.file.Files.createTempDirectory("so"));
        ClaudeCli.Spent spent = new ClaudeCli.Spent();
        for (String line : List.of(
                "{'type':'system','subtype':'init'}",
                "{'type':'stream_event','event':{'type':'message_start','message':{'id':'m1','model':'claude-opus-5-5','usage':{'input_tokens':10,'cache_read_input_tokens':1000,'cache_creation_input_tokens':200,'output_tokens':1}}}}",
                "{'type':'assistant','message':{'id':'m1','model':'claude-opus-5-5','usage':{'input_tokens':10,'cache_read_input_tokens':1000,'cache_creation_input_tokens':200,'output_tokens':1},'content':[]}}",
                "{'type':'stream_event','event':{'type':'message_delta','delta':{},'usage':{'output_tokens':500}}}",
                "{'type':'assistant','parent_tool_use_id':'t1','message':{'id':'m2','model':'claude-haiku-5-5','usage':{'input_tokens':7,'output_tokens':30},'content':[]}}",
                "{'type':'assistant','message':{'id':'m1','model':'claude-opus-5-5','usage':{'input_tokens':10,'cache_read_input_tokens':1000,'cache_creation_input_tokens':200,'output_tokens':1},'content':[]}}"))
            spent.see(new ObjectMapper().readTree(line.replace('\'', '"')));
        spent.addTo(job, "thợ 1");
        assertEquals(530, job.outputTokens, "một lượt báo nhiều lần chỉ tính một lần");
        assertEquals(1000, job.cacheReadTokens);
        assertEquals(217, job.inputTokens);
        job.closeLog();
        assertTrue(job.cost > 0);
    }

    /** lời từ chối dài: đầu câu nói lệnh nào bị chặn, không được cắt */
    @Test
    void longTextKeepsItsBeginning() {
        String s = AgentTools.clip("cat khoa.txt was blocked " + "x".repeat(5000) + " het", 600);
        assertTrue(s.startsWith("cat khoa.txt was blocked") && s.endsWith(" het") && s.length() < 700, s);
        assertEquals("ngắn", AgentTools.clip("ngắn", 600));
    }

    /** Git cài ở chỗ riêng và không vào PATH: bộ cài Git ghi chỗ đó trong registry */
    @Test
    void readsPathAndGitFoldersFromTheRegistryAnswer() {
        Env.Registry r = Env.registry("C:\\a;C:\\b\r\nD:\\Xưởng\\Git\r\n\r\n");
        assertEquals("C:\\a;C:\\b", r.path());
        assertEquals(List.of(Path.of("D:\\Xưởng\\Git")), r.git());
        assertEquals(new Env.Registry("", List.of()), Env.registry(""));
    }

    /** các chỗ Git for Windows đặt bash.exe, tính từ git.exe thấy trong PATH */
    @Test
    void findsGitBashOrSaysItIsMissing(@TempDir Path tmp) throws Exception {
        Path git = Files.createDirectories(tmp.resolve("Git/cmd")).resolve("git.exe"), bash = Files.createDirectories(tmp.resolve("Git/bin")).resolve("bash.exe");
        Files.writeString(git, "");
        assertNull(Env.gitBash(null, git, List.of(tmp.resolve("khong"))));
        Files.writeString(bash, "");
        assertEquals(bash, Env.gitBash(null, git, List.of()));
        assertEquals(bash, Env.gitBash(tmp.resolve("da-go.exe").toString(), null, List.of(tmp.resolve("Git"))), "biến trỏ tới file không còn thì tìm tiếp");
        assertEquals(bash, Env.gitBash(bash.toString(), null, List.of()));
        assertNull(Env.gitBash(null, null, List.of()));
        assertEquals(bash, Env.gitBash('"' + bash.toString() + '"', null, List.of()), "biến môi trường hay được đặt kèm dấu nháy");
        assertEquals(bash, Env.gitBash("C:\\a|b?\\bash.exe", git, List.of()), "đường dẫn hỏng thì tìm tiếp");
    }
}
