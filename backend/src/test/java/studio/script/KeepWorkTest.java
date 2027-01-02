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
        org.mockito.Mockito.when(license.allowedCached()).thenReturn(true);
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

        assertEquals(409, status(p.id, "idea", "gửi muộn từ cửa sổ khác", 5), "không lưu thì không báo ok");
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
        assertEquals(409, status("du-an-da-xoa", "idea", "x", 1), "dự án vừa bị xóa: không dựng lại thư mục");
        assertFalse(java.nio.file.Files.exists(store.dir("du-an-da-xoa")));
    }

    /** giờ ghi ở tương lai (đồng hồ sai, lời gọi lạ) từng làm mọi nháp sau đó bị bỏ qua */
    @Test
    void aDraftFromTheFutureDoesNotBlockLaterOnes() throws Exception {
        assertEquals(409, status(p.id, "idea", "x", Long.MAX_VALUE));
        long now = System.currentTimeMillis();
        draft(p.id, "idea", "máy chạy nhanh một chút", now + 60_000);
        // nháp ghi lúc đồng hồ máy còn sai, nay đã chỉnh lại
        ProjectStore.writeJson(M, store.dir(p.id).resolve("drafts.json"), Map.of("idea", new DraftStore.Draft("cũ", "", now + 86_400_000, "")));
        draft(p.id, "idea", "mới", now);
        assertEquals("mới", drafts(p.id).path("idea").path("text").asText());
    }

    @Test
    void draftsOfOneProjectHaveATotalLimit() throws Exception {
        String big = "x".repeat(4_000_000);
        draft(p.id, "idea", big, 1);
        draft(p.id, "script", big, 1);
        assertEquals(409, status(p.id, "characters", big, 1));
        assertEquals(400, mvc.perform(put("/api/drafts").contentType("application/json").content(M.writeValueAsString(Map.of("project", p.id, "key", "note", "text", "x", "base", big, "at", 1)))).andReturn().getResponse().getStatus());
        draft(p.id, "script", "ngắn lại", 2);
        draft(p.id, "characters", big, 2);
        assertEquals(big.length(), drafts(p.id).path("idea").path("text").asText().length(), "nháp đang có không bị bỏ");
        for (int i = 0; i < 70; i++) draft(p.id, "reply-omni-" + i, "x", 0);
        assertEquals("x", drafts(p.id).path("reply-omni-69").path("text").asText(), "báo ok thì phải có thật");
    }

    private boolean typed(String tab, String text, long at, long prev) throws Exception {
        Map<String, Object> b = new java.util.HashMap<>(Map.of("project", p.id, "key", "idea", "base", "h", "at", at, "prev", prev, "tab", tab));
        b.put("text", text);
        JsonNode r = call(put("/api/drafts"), b);
        assertEquals(at, r.path("at").asLong());
        return r.path("other").asBoolean();
    }

    private List<String> texts() throws Exception {
        List<String> r = new java.util.ArrayList<>();
        drafts(p.id).forEach(d -> r.add(d.path("text").asText()));
        return r.stream().sorted().toList();
    }

    /** đồng hồ máy vừa lùi: cửa sổ đang gõ tiếp đúng bản của mình vẫn ghi được */
    @Test
    void theClockMayGoBack() throws Exception {
        long now = System.currentTimeMillis();
        typed("a", "trước", now, 0);
        typed("a", "sau", now - 180_000, now);
        assertEquals(List.of("sau"), texts());
    }

    /** hai cửa sổ cùng gõ một ô: bản gõ sau cùng nằm trong ô, bản kia được cất, không bản nào mất */
    @Test
    void twoWindowsKeepBothDrafts() throws Exception {
        assertFalse(typed("a", "A1", 10, 0));
        assertFalse(typed("a", "A2", 11, 10));
        assertTrue(typed("b", "B1", 12, 0));
        assertEquals(List.of("A2", "B1"), texts());
        assertTrue(typed("a", "A3", 13, 11));
        assertTrue(typed("b", "B2", 14, 12));
        assertEquals(List.of("A3", "B2"), texts(), "gõ xen kẽ không đẻ thêm bản");
        assertEquals("B2", drafts(p.id).path("idea").path("text").asText());
        assertTrue(typed("a", "A gửi muộn", 9, 13));
        assertEquals(List.of("A gửi muộn", "B2"), texts());
        assertFalse(typed("a", null, 15, 13)); // cửa sổ A bấm Lưu: bỏ bản của A, không bỏ bản của B
        assertEquals(List.of("B2"), texts());
        assertFalse(typed("c", "B2 sửa", 16, 14), "mở lại và sửa tiếp đúng bản đang có thì không phải xung đột");
        assertEquals(List.of("B2 sửa"), texts());
    }

    /** chữ bị app thay (Dùng IDEA này…) được cất sang bên, lưu hay bỏ nháp của ô không làm mất */
    @Test
    void shelvedTextSurvives() throws Exception {
        for (int i = 1; i <= 9; i++) call(put("/api/drafts"), Map.of("project", p.id, "key", "idea", "text", "cũ " + i, "at", i, "tab", "a", "shelve", true));
        assertEquals(409, mvc.perform(put("/api/drafts").contentType("application/json").content(M.writeValueAsString(Map.of("project", p.id, "key", "idea", "text", "cũ 10", "at", 10, "shelve", true)))).andReturn().getResponse().getStatus(), "hết chỗ thì từ chối, không tự bỏ bản nào");
        typed("a", "đang gõ", 10, 0);
        typed("a", null, 11, 10);
        assertEquals(java.util.stream.IntStream.rangeClosed(1, 9).mapToObj(i -> "cũ " + i).toList(), texts());
    }

    private int delete(String key, long at) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/drafts").param("project", p.id).param("key", key).param("at", "" + at).header("Host", "localhost:8097")).andReturn().getResponse().getStatus();
    }

    /** "Xóa bản này": đúng bản đã chọn, báo lỗi khi không xóa; đầy 9 bản thì xóa một là cất được tiếp */
    @Test
    void aChosenDraftIsReallyDeleted() throws Exception {
        for (int i = 1; i <= 9; i++) call(put("/api/drafts"), Map.of("project", p.id, "key", "idea", "text", "cũ " + i, "at", i, "tab", "a", "shelve", true));
        assertEquals(200, delete("idea-cu2", 2));
        assertFalse(texts().contains("cũ 2"));
        assertEquals(8, texts().size());
        call(put("/api/drafts"), Map.of("project", p.id, "key", "idea", "text", "cũ 10", "at", 10, "tab", "a", "shelve", true));
        assertEquals(409, delete("idea-cu2", 2), "chỗ đó nay là bản khác: không xóa nhầm, không báo ok");
        assertTrue(texts().contains("cũ 10"));
        assertEquals(200, delete("idea-cu2", 10));
        assertEquals(200, delete("idea-cu2", 10), "bản đã xóa rồi thì thôi");
        typed("b", "B mới", 20, 0);
        assertEquals(409, delete("idea", 15), "cửa sổ cũ không xóa được bản mới hơn của cửa sổ khác");
        assertTrue(texts().contains("B mới"));
        assertEquals(400, delete("password", 1));
    }

    private int status(String project, String key, String text, long at) throws Exception {
        return mvc.perform(put("/api/drafts").contentType("application/json").content(M.writeValueAsString(Map.of("project", project, "key", key, "text", text, "at", at)))).andReturn().getResponse().getStatus();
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
