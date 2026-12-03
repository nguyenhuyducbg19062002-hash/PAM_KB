package studio.script;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** KB Tes 3 (03/12/2026): STAGING song song phải gộp cả prop-persistence, scene-presence, background-cast (mục "scene" hoặc "scenes"). */
class StagingMergeTest {
    private static final ObjectMapper M = new ObjectMapper();

    @Test
    void singleSceneEntriesReplaceOnlyTheGroupsScenes() throws Exception {
        JsonNode main = M.readTree("[{\"scene\":\"S1\",\"id\":\"old1\"},{\"scene\":\"S2\",\"id\":\"keep\"},{\"id\":\"noscene\"}]");
        JsonNode copy = M.readTree("[{\"scene\":\"S1\",\"id\":\"new1\"},{\"scene\":\"S2\",\"id\":\"other\"},{\"scene\":\"S3\",\"id\":\"new3\"}]");
        Set<String> got = new LinkedHashSet<>();
        JsonNode out = PipelineService.mergeList(main, copy, List.of("S1", "S3"), got);
        assertEquals("[{\"scene\":\"S2\",\"id\":\"keep\"},{\"id\":\"noscene\"},{\"scene\":\"S1\",\"id\":\"new1\"},{\"scene\":\"S3\",\"id\":\"new3\"}]", out.toString());
        assertEquals(Set.of("S1", "S3"), got);
    }

    @Test
    void multiSceneEntriesAreMergedOnceAndNewFilesStartClean() throws Exception {
        // prop-persistence / scene-presence: "scenes": [...]; two workers may both copy an entry spanning their scenes
        JsonNode main = M.readTree("[{\"id\":\"PROP-JAR\",\"scenes\":[\"S1\",\"S4\"]}]");
        JsonNode copyA = M.readTree("[{\"id\":\"PROP-JAR\",\"scenes\":[\"S1\",\"S4\"]},{\"id\":\"PROP-BOX\",\"scenes\":[\"S2\"]}]");
        Set<String> got = new LinkedHashSet<>();
        JsonNode out = PipelineService.mergeList(main, copyA, List.of("S1", "S2"), got);
        assertEquals(2, out.size(), out.toString());
        assertTrue(out.toString().contains("PROP-BOX"));
        // no file yet in the main film: only this group's entries are taken from the copy
        JsonNode fresh = PipelineService.mergeList(null, M.readTree("[{\"scene\":\"S9\",\"id\":\"x\"},{\"scene\":\"S2\",\"id\":\"BG-STREET\"}]"), List.of("S2"), new LinkedHashSet<>());
        assertEquals("[{\"scene\":\"S2\",\"id\":\"BG-STREET\"}]", fresh.toString());
    }
}
