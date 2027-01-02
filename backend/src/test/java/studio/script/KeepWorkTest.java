package studio.script;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Bị khóa, đăng xuất, app tự tắt: chữ đang gõ, kết quả AI và trạng thái việc dở vẫn còn khi vào lại. */
@ExtendWith(TempHome.class)
@SpringBootTest
@AutoConfigureMockMvc(addFilters = false)
class KeepWorkTest {
    private static final ObjectMapper M = new ObjectMapper();
    @Autowired MockMvc mvc;
    @Autowired ProjectStore store;
    @Autowired JobRegistry jobs;
    @MockBean LicenseService license;
    @MockBean IdeaService ideas;
    private Project p;

    @BeforeEach
    void project() throws Exception {
        p = store.create("Giữ việc " + System.nanoTime());
        p.mode = "SCRIPT";
        store.save(p);
    }

    private JsonNode call(MockHttpServletRequestBuilder r, Object body) throws Exception {
        var res = mvc.perform((body == null ? r : r.contentType("application/json").content(M.writeValueAsString(body))).header("Host", "localhost:8097")).andReturn().getResponse();
        String s = res.getContentAsString(StandardCharsets.UTF_8);
        assertEquals(200, res.getStatus(), s);
        return s.isBlank() ? M.createObjectNode() : M.readTree(s);
    }

    private void draft(String project, String key, String text, long at) throws Exception {
        Map<String, Object> b = new java.util.HashMap<>(Map.of("project", project, "key", key, "base", "h1", "at", at));
        b.put("text", text);
        call(put("/api/drafts"), b);
    }

    private JsonNode drafts(String project) throws Exception { return call(get("/api/drafts").param("project", project), null); }

    private void waitFor(java.util.function.BooleanSupplier ok) throws Exception {
        for (int i = 0; i < 250 && !ok.getAsBoolean(); i++) Thread.sleep(20);
        assertTrue(ok.getAsBoolean(), "quá giờ chờ");
    }

    /** như mở lại app: các việc trong bộ nhớ đã mất */
    private void restart() throws Exception {
        for (String f : List.of("jobs", "lastByProjectKind")) {
            var x = JobRegistry.class.getDeclaredField(f);
            x.setAccessible(true);
            ((Map<?, ?>) x.get(jobs)).clear();
        }
    }

    @Test
    void draftsArePerProjectAndField() throws Exception {
        draft(p.id, "idea", "đang gõ dở", 10);
        draft(p.id, "script", "# Tập 1", 10);
        draft("", "rules", "[]", 10);
        assertEquals("đang gõ dở", drafts(p.id).path("idea").path("text").asText());
        assertEquals("h1", drafts(p.id).path("idea").path("base").asText());
        assertEquals("# Tập 1", drafts(p.id).path("script").path("text").asText());
        assertEquals(1, drafts("").size());

        draft(p.id, "idea", "gửi muộn từ cửa sổ khác", 5);
        assertEquals("đang gõ dở", drafts(p.id).path("idea").path("text").asText(), "nháp cũ không đè nháp mới");
        draft(p.id, "idea", null, 20);
        assertFalse(drafts(p.id).has("idea"), "đã lưu thật thì bỏ nháp");
    }

    @Test
    void onlyKnownFieldsAreKept() throws Exception {
        for (String k : List.of("password", "apiKey", "../x", "")) {
            int st = mvc.perform(put("/api/drafts").contentType("application/json").content(M.writeValueAsString(Map.of("project", p.id, "key", k, "text", "x", "at", 1)))).andReturn().getResponse().getStatus();
            assertEquals(400, st, k);
        }
        draft("du-an-da-xoa", "idea", "x", 1); // dự án vừa bị xóa: bỏ qua, không dựng lại thư mục
        assertFalse(java.nio.file.Files.exists(store.dir("du-an-da-xoa")));
    }

    @Test
    void aWaitingIdeaCallIsAJobAndItsResultIsKept() throws Exception {
        CountDownLatch answer = new CountDownLatch(1);
        when(ideas.brainstorm(any(), any(), any(), any(), any(), any())).thenAnswer(x -> {
            answer.await(5, java.util.concurrent.TimeUnit.SECONDS);
            return List.of(new IdeaService.IdeaOption("1", "Phim A", "", "", "", "", "IDEA đủ"));
        });
        call(post("/api/projects/" + p.id + "/idea/brainstorm"), Map.of("topic", "x"));
        assertTrue(jobs.anyRunning(), "hộp đăng xuất / màn khóa phải biết đang có việc");
        assertTrue(call(get("/api/projects/" + p.id + "/idea"), null).path("running").asBoolean());
        answer.countDown(); // kết quả về lúc không ai xem
        waitFor(() -> !jobs.anyRunning());
        restart();
        JsonNode r = call(get("/api/projects/" + p.id + "/idea"), null);
        assertFalse(r.path("running").asBoolean());
        assertEquals("IDEA đủ", r.path("ideas").path(0).path("fullIdea").asText());
    }

    @Test
    void aFailedIdeaCallSaysWhy() throws Exception {
        when(ideas.remixCompetitor(any(), any(), any(), any(), any())).thenThrow(new IllegalStateException("Claude từ chối cải biên nội dung này."));
        call(post("/api/projects/" + p.id + "/idea/remix"), Map.of("competitorText", "x"));
        waitFor(() -> !jobs.anyRunning());
        assertTrue(call(get("/api/projects/" + p.id + "/idea"), null).path("error").asText().contains("từ chối"));
    }

    @Test
    void anInterruptedJobCanBeResumedAfterRestart() throws Exception {
        Job j = jobs.start(p.id, "omni", x -> { while (!x.cancelRequested) Thread.sleep(10); throw new ClaudeService.CancelledException(); });
        j.stop("App đã tắt khi việc này đang chạy.");
        waitFor(() -> jobs.latestFor(p.id, "omni").endedAt > 0);
        restart();
        JsonNode r = call(get("/api/projects/" + p.id + "/progress"), null);
        assertEquals("omni", r.path("next").path("action").asText(), r.toString());
        assertTrue(r.path("next").path("label").asText().contains("Chạy tiếp Omni"));
        assertEquals("PAUSED", r.path("job").path("status").asText());
        assertTrue(r.path("next").path("why").asText().contains("App đã tắt"));
    }

    /** mất điện: không kịp ghi gì khi tắt */
    @Test
    void aJobCutOffByPowerLossIsAlsoPaused() throws Exception {
        CountDownLatch end = new CountDownLatch(1);
        jobs.start(p.id, "omni", x -> end.await());
        restart();
        JsonNode r = call(get("/api/projects/" + p.id + "/progress"), null);
        assertEquals("PAUSED", r.path("job").path("status").asText());
        assertEquals("omni", r.path("next").path("action").asText());
        end.countDown();
    }

    @Test
    void aMissingClaudeFileIsCalledMissing() throws Exception {
        var res = mvc.perform(put("/api/settings").contentType("application/json").content(M.writeValueAsString(Map.of("claudeCli", "C:\\khong\\co\\claude.exe")))).andReturn().getResponse();
        assertEquals(400, res.getStatus());
        assertTrue(res.getContentAsString(StandardCharsets.UTF_8).contains("Không thấy file này"), res.getContentAsString(StandardCharsets.UTF_8));
    }
}
